import crypto from 'crypto';
import { Request, Response } from 'express';
import {
  Cart,
  Coupon,
  InventoryLog,
  Order,
  OrderItem,
  Payment,
  Product,
  ProductVariant,
  Refund,
  Shipment,
  User,
  WebsiteSettings,
} from '../models';
import { AppError } from '../utils/AppError';
import { invalidateCachePrefix } from '../utils/bootstrapCache';
import { asyncHandler, generateInvoiceNumber, generateOrderNumber } from '../utils/helpers';
import { calculateOrderPricing } from '../services/pricingService';
import { razorpayService } from '../integrations/razorpay/razorpayService';
import { notificationService } from '../services/notificationService';
import { env } from '../config/env';

async function finalizeSuccessfulPayment(params: {
  order: InstanceType<typeof Order>;
  payment: InstanceType<typeof Payment>;
  razorpayPaymentId: string;
  razorpaySignature: string;
  method?: string;
  rawPayload?: Record<string, unknown>;
}) {
  const { order, payment, razorpayPaymentId, razorpaySignature, method, rawPayload } = params;

  if (payment.status === 'paid') {
    return { alreadyProcessed: true };
  }

  payment.gatewayPaymentId = razorpayPaymentId;
  payment.gatewaySignature = razorpaySignature;
  payment.signatureVerified = true;
  payment.status = 'paid';
  payment.method = method || 'razorpay';
  payment.paidAt = new Date();
  if (rawPayload) payment.rawPayload = rawPayload;
  await payment.save();

  order.paymentStatus = 'paid';
  if (order.orderStatus === 'Order Placed') {
    order.orderStatus = 'Payment Confirmed';
    order.statusHistory.push({
      status: 'Payment Confirmed',
      timestamp: new Date(),
      note: `Razorpay payment verified (${razorpayPaymentId})`,
      updatedBy: 'Payment Gateway',
    });
  }
  await order.save();

  // Increment product salesCount, coupon usage, and user lifetime metrics
  const items = await OrderItem.find({ order: order._id }).select('product quantity').lean();
  const stockBulkOps = items.map((item) => ({
    updateOne: {
      filter: { _id: item.product },
      update: { $inc: { salesCount: item.quantity } },
    },
  }));
  await Promise.all([
    stockBulkOps.length > 0 ? Product.bulkWrite(stockBulkOps, { ordered: false }) : Promise.resolve(),
    order.pricing.couponCode
      ? Coupon.findOneAndUpdate(
          { code: order.pricing.couponCode },
          { $inc: { usedCount: 1, totalDiscountGiven: order.pricing.discount } }
        )
      : Promise.resolve(),
    order.user
      ? User.findByIdAndUpdate(order.user, {
          $inc: { totalSpent: order.pricing.totalAmount, ordersCount: 1 },
        })
      : Promise.resolve(),
    order.user
      ? Cart.findOneAndUpdate({ user: order.user }, { items: [], $unset: { couponCode: '' } })
      : Promise.resolve(),
  ]);
  invalidateCachePrefix('product');
  invalidateCachePrefix('storefront:bootstrap');

  await Promise.all([
    notificationService.notify({
      audience: 'customer',
      userId: order.user ? String(order.user) : undefined,
      eventType: 'payment_confirmed',
      title: `Payment Confirmed — Order ${order.orderNumber}`,
      message: `Thank you ${order.customerName}! We received ₹${order.pricing.totalAmount.toFixed(2)} for order ${order.orderNumber}. Your artisanal dates chocolates are now entering small-batch preparation.`,
      recipientEmail: order.customerEmail,
      recipientPhone: order.customerPhone,
      metadata: { orderId: order._id, orderNumber: order.orderNumber },
    }),
    notificationService.notifyAdminAlert(
      'payment_received',
      `New Paid Order ${order.orderNumber} (₹${order.pricing.totalAmount})`,
      `${order.customerName} (${order.shippingAddress.city}, ${order.shippingAddress.pincode}) completed Razorpay payment.`,
      { orderId: order._id, orderNumber: order.orderNumber }
    ),
  ]);

  return { alreadyProcessed: false };
}

export const createCheckoutOrder = asyncHandler(async (req: Request, res: Response) => {
  const settings = await WebsiteSettings.findOne({ key: 'global' }).lean();
  const {
    customerName,
    customerEmail,
    customerPhone,
    shippingAddress,
    deliveryMethod,
    courierPreference,
    paymentMethod,
    couponCode,
    giftNote,
    items,
  } = req.body;

  if (paymentMethod === 'cod') {
    if (!settings?.codEnabled) {
      throw new AppError(
        'Cash on Delivery is currently disabled. Please complete checkout via UPI, Card, or NetBanking.',
        400,
        'COD_DISABLED'
      );
    }
  }

  const pricing = await calculateOrderPricing({
    rawItems: items,
    couponCode,
    deliveryMethod,
    userId: req.currentUser?.id,
  });

  if (paymentMethod === 'cod' && settings?.codMaxOrderValue && pricing.totalAmount > settings.codMaxOrderValue) {
    throw new AppError(
      `Cash on Delivery is available for orders up to ₹${settings.codMaxOrderValue} only.`,
      400,
      'COD_LIMIT_EXCEEDED'
    );
  }

  const orderNumber = generateOrderNumber();
  const invoiceNumber = generateInvoiceNumber();

  // Atomically reserve/deduct stock
  const deducted: Array<{ variantId: string; quantity: number; sku: string; productId: string; prev: number }> = [];
  try {
    for (const item of pricing.items) {
      const updated = await ProductVariant.findOneAndUpdate(
        { _id: item.variantId, stock: { $gte: item.quantity } },
        { $inc: { stock: -item.quantity } },
        { new: true }
      );
      if (!updated) {
        throw new AppError(`Insufficient stock for ${item.productName}.`, 400, 'OUT_OF_STOCK');
      }
      const prev = updated.stock + item.quantity;
      deducted.push({
        variantId: item.variantId,
        quantity: item.quantity,
        sku: updated.sku,
        productId: item.productId,
        prev,
      });

      if (updated.stock <= updated.lowStockThreshold) {
        void notificationService.notifyAdminAlert(
          'low_inventory',
          `Low Inventory Alert: ${item.productName} (${updated.sku})`,
          `Remaining stock is ${updated.stock} units (threshold: ${updated.lowStockThreshold}).`
        );
      }
    }
  } catch (err) {
    for (const d of deducted) {
      await ProductVariant.findByIdAndUpdate(d.variantId, { $inc: { stock: d.quantity } });
    }
    throw err;
  }

  const order = await Order.create({
    orderNumber,
    invoiceNumber,
    user: req.currentUser?.id,
    customerEmail: customerEmail.toLowerCase(),
    customerName,
    customerPhone,
    shippingAddress,
    deliveryMethod,
    courierPreference,
    pricing: {
      subtotal: pricing.subtotal,
      discount: pricing.discount,
      couponCode: pricing.couponCode,
      shippingCharge: pricing.shippingCharge,
      taxRatePercent: pricing.taxRatePercent,
      taxAmount: pricing.taxAmount,
      totalAmount: pricing.totalAmount,
    },
    paymentMethod,
    paymentStatus: 'pending',
    orderStatus: 'Order Placed',
    statusHistory: [
      {
        status: 'Order Placed',
        timestamp: new Date(),
        note: 'Order initialized by customer',
        updatedBy: customerName,
      },
    ],
    giftNote,
  });

  const orderItemDocs = await OrderItem.insertMany(
    pricing.items.map((i) => ({
      order: order._id,
      product: i.productId,
      variant: i.variantId,
      productName: i.productName,
      productSlug: i.productSlug,
      productImage: i.productImage,
      variantLabel: i.variantLabel,
      sku: i.sku,
      weightGrams: i.weightGrams,
      unitPrice: i.unitPrice,
      quantity: i.quantity,
      lineTotal: i.lineTotal,
      giftMessage: i.giftMessage,
    }))
  );

  order.items = orderItemDocs.map((d) => d._id);
  await order.save();

  await InventoryLog.insertMany(
    deducted.map((d) => ({
      product: d.productId,
      variant: d.variantId,
      sku: d.sku,
      changeType: 'sale',
      delta: -d.quantity,
      previousStock: d.prev,
      newStock: d.prev - d.quantity,
      reason: `Order ${orderNumber} created`,
      referenceId: orderNumber,
    }))
  );
  invalidateCachePrefix('product');
  invalidateCachePrefix('storefront:bootstrap');

  await Shipment.create({
    order: order._id,
    provider: 'shiprocket',
    shippingStatus: 'Pending Creation',
  });

  if (paymentMethod === 'cod') {
    await Payment.create({
      order: order._id,
      user: req.currentUser?.id,
      gateway: 'cod',
      signatureVerified: true,
      amount: pricing.totalAmount,
      currency: 'INR',
      method: 'cod',
      status: 'pending',
      receiptNumber: `RCPT-${orderNumber}`,
    });

    if (req.currentUser) {
      await Cart.findOneAndUpdate({ user: req.currentUser.id }, { items: [], $unset: { couponCode: '' } });
      await User.findByIdAndUpdate(req.currentUser.id, {
        $inc: { totalSpent: pricing.totalAmount, ordersCount: 1 },
      });
    }

    await notificationService.notify({
      audience: 'customer',
      userId: req.currentUser?.id,
      eventType: 'order_confirmed',
      title: `Order Placed — ${orderNumber}`,
      message: `Your Cash on Delivery order ${orderNumber} for ₹${pricing.totalAmount.toFixed(2)} has been confirmed.`,
      recipientEmail: order.customerEmail,
      recipientPhone: order.customerPhone,
    });

    await notificationService.notifyAdminAlert(
      'new_order',
      `New COD Order ${orderNumber}`,
      `${customerName} placed a COD order for ₹${pricing.totalAmount.toFixed(2)}.`
    );

    return res.status(201).json({
      success: true,
      data: {
        order,
        paymentMethod: 'cod',
        razorpay: null,
      },
    });
  }

  // Create Razorpay order on backend
  const rzpOrder = await razorpayService.createOrder(pricing.totalAmount, orderNumber, {
    orderId: String(order._id),
    orderNumber,
    customerEmail: order.customerEmail,
  });

  await Payment.create({
    order: order._id,
    user: req.currentUser?.id,
    gateway: 'razorpay',
    gatewayOrderId: rzpOrder.id,
    amount: pricing.totalAmount,
    currency: 'INR',
    status: 'pending',
    receiptNumber: `RCPT-${orderNumber}`,
  });

  res.status(201).json({
    success: true,
    data: {
      order,
      paymentMethod: 'razorpay',
      razorpay: {
        orderId: rzpOrder.id,
        amount: rzpOrder.amount,
        currency: rzpOrder.currency,
        keyId: rzpOrder.keyId,
        mode: rzpOrder.mode,
      },
    },
  });
});

export const verifyRazorpayPayment = asyncHandler(async (req: Request, res: Response) => {
  const { orderId, razorpayOrderId, razorpayPaymentId, razorpaySignature, method } = req.body as {
    orderId: string;
    razorpayOrderId: string;
    razorpayPaymentId: string;
    razorpaySignature: string;
    method?: string;
  };

  const order = await Order.findById(orderId);
  if (!order) throw new AppError('Order not found.', 404, 'ORDER_NOT_FOUND');

  const payment = await Payment.findOne({ order: order._id, gatewayOrderId: razorpayOrderId });
  if (!payment) throw new AppError('Payment transaction not found.', 404, 'PAYMENT_NOT_FOUND');

  if (payment.status === 'paid') {
    return res.json({
      success: true,
      data: { order, payment, idempotent: true },
    });
  }

  const isValid = razorpayService.verifyPaymentSignature(
    razorpayOrderId,
    razorpayPaymentId,
    razorpaySignature
  );

  if (!isValid) {
    payment.status = 'failed';
    payment.failureReason = 'Invalid Razorpay signature';
    await payment.save();

    order.paymentStatus = 'failed';
    await order.save();

    await notificationService.notifyAdminAlert(
      'failed_payment',
      `Signature Verification Failed: ${order.orderNumber}`,
      `Razorpay payment signature verification failed for order ${order.orderNumber}.`
    );

    throw new AppError('Payment verification failed. Invalid signature.', 400, 'INVALID_SIGNATURE');
  }

  await finalizeSuccessfulPayment({
    order,
    payment,
    razorpayPaymentId,
    razorpaySignature,
    method,
  });

  res.json({
    success: true,
    data: { order, payment },
  });
});

export const completeSandboxPayment = asyncHandler(async (req: Request, res: Response) => {
  if (env.razorpay.mode === 'live') {
    throw new AppError('Sandbox payment helper is disabled in live mode.', 403, 'FORBIDDEN');
  }
  const { orderId, razorpayOrderId, outcome = 'paid', method = 'upi' } = req.body as {
    orderId: string;
    razorpayOrderId: string;
    outcome?: 'paid' | 'failed';
    method?: string;
  };

  const order = await Order.findById(orderId);
  if (!order) throw new AppError('Order not found.', 404, 'ORDER_NOT_FOUND');
  const payment = await Payment.findOne({ order: order._id, gatewayOrderId: razorpayOrderId });
  if (!payment) throw new AppError('Payment record not found.', 404, 'PAYMENT_NOT_FOUND');

  if (outcome === 'failed') {
    payment.status = 'failed';
    payment.failureReason = 'Customer cancelled or bank declined in sandbox';
    await payment.save();
    order.paymentStatus = 'failed';
    await order.save();
    return res.json({ success: true, data: { order, payment } });
  }

  const fakePaymentId = `pay_sbx_${crypto.randomBytes(6).toString('hex')}`;
  const signature = razorpayService.generateSandboxSignature(razorpayOrderId, fakePaymentId);

  await finalizeSuccessfulPayment({
    order,
    payment,
    razorpayPaymentId: fakePaymentId,
    razorpaySignature: signature,
    method,
  });

  res.json({ success: true, data: { order, payment } });
});

export const markPaymentFailed = asyncHandler(async (req: Request, res: Response) => {
  const { orderId, reason } = req.body as { orderId: string; reason?: string };
  const order = await Order.findById(orderId);
  if (!order) throw new AppError('Order not found.', 404, 'ORDER_NOT_FOUND');

  const payment = await Payment.findOne({ order: order._id });
  if (payment && payment.status !== 'paid') {
    payment.status = 'failed';
    payment.failureReason = reason || 'Payment cancelled or declined';
    await payment.save();
  }
  if (order.paymentStatus !== 'paid') {
    order.paymentStatus = 'failed';
    await order.save();
  }

  await notificationService.notifyAdminAlert(
    'failed_payment',
    `Payment Failed: ${order.orderNumber}`,
    `Order ${order.orderNumber} payment failed. Reason: ${reason || 'Gateway declined'}`
  );

  res.json({ success: true, data: { order, payment } });
});

export const handleRazorpayWebhook = asyncHandler(async (req: Request, res: Response) => {
  const signature = String(req.headers['x-razorpay-signature'] || '');
  const rawBody = (req as Request & { rawBody?: Buffer }).rawBody || JSON.stringify(req.body);

  if (!razorpayService.verifyWebhookSignature(rawBody, signature)) {
    throw new AppError('Invalid Razorpay webhook signature.', 401, 'INVALID_WEBHOOK_SIGNATURE');
  }

  const event = req.body as {
    event: string;
    payload?: {
      payment?: { entity?: { id: string; order_id: string; method?: string; error_description?: string } };
      refund?: { entity?: { id: string; payment_id: string; amount: number } };
    };
  };

  if (event.event === 'payment.captured' && event.payload?.payment?.entity) {
    const entity = event.payload.payment.entity;
    const payment = await Payment.findOne({ gatewayOrderId: entity.order_id });
    if (payment && payment.status !== 'paid') {
      const order = await Order.findById(payment.order);
      if (order) {
        await finalizeSuccessfulPayment({
          order,
          payment,
          razorpayPaymentId: entity.id,
          razorpaySignature: signature,
          method: entity.method,
          rawPayload: req.body,
        });
      }
    }
  } else if (event.event === 'payment.failed' && event.payload?.payment?.entity) {
    const entity = event.payload.payment.entity;
    const payment = await Payment.findOne({ gatewayOrderId: entity.order_id });
    if (payment && payment.status !== 'paid') {
      payment.status = 'failed';
      payment.failureReason = entity.error_description || 'Webhook payment failed';
      await payment.save();
      await Order.findByIdAndUpdate(payment.order, { paymentStatus: 'failed' });
    }
  } else if (event.event === 'refund.processed' && event.payload?.refund?.entity) {
    const entity = event.payload.refund.entity;
    await Refund.findOneAndUpdate(
      { gatewayRefundId: entity.id },
      { status: 'processed', processedAt: new Date() }
    );
  }

  res.json({ received: true });
});
