import { Request, Response } from 'express';
import {
  Address,
  InventoryLog,
  Order,
  OrderItem,
  Payment,
  Product,
  ProductVariant,
  Refund,
  Review,
  Shipment,
  WebsiteSettings,
} from '../models';
import { AppError } from '../utils/AppError';
import { invalidateCachePrefix } from '../utils/bootstrapCache';
import { asyncHandler } from '../utils/helpers';
import { generateGstInvoicePdf } from '../services/invoiceService';
import { notificationService } from '../services/notificationService';

export const listAddresses = asyncHandler(async (req: Request, res: Response) => {
  const addresses = await Address.find({ user: req.currentUser!.id })
    .sort({ isDefault: -1, createdAt: -1 })
    .lean();
  res.json({ success: true, data: addresses });
});

export const createAddress = asyncHandler(async (req: Request, res: Response) => {
  if (req.body.isDefault) {
    await Address.updateMany({ user: req.currentUser!.id }, { isDefault: false });
  }
  const count = await Address.countDocuments({ user: req.currentUser!.id });
  const address = await Address.create({
    ...req.body,
    user: req.currentUser!.id,
    isDefault: req.body.isDefault ?? count === 0,
  });
  res.status(201).json({ success: true, data: address });
});

export const updateAddress = asyncHandler(async (req: Request, res: Response) => {
  if (req.body.isDefault) {
    await Address.updateMany({ user: req.currentUser!.id }, { isDefault: false });
  }
  const address = await Address.findOneAndUpdate(
    { _id: req.params.id, user: req.currentUser!.id },
    req.body,
    { new: true }
  );
  if (!address) throw new AppError('Address not found.', 404, 'NOT_FOUND');
  res.json({ success: true, data: address });
});

export const deleteAddress = asyncHandler(async (req: Request, res: Response) => {
  const deleted = await Address.findOneAndDelete({ _id: req.params.id, user: req.currentUser!.id });
  if (!deleted) throw new AppError('Address not found.', 404, 'NOT_FOUND');
  res.json({ success: true, message: 'Address removed.' });
});

export const listCustomerOrders = asyncHandler(async (req: Request, res: Response) => {
  const orders = await Order.find({ user: req.currentUser!.id })
    .populate('items')
    .sort({ createdAt: -1 })
    .lean();
  res.json({ success: true, data: orders });
});

export const getCustomerOrderDetails = asyncHandler(async (req: Request, res: Response) => {
  const order = await Order.findOne({
    _id: req.params.id,
    user: req.currentUser!.id,
  })
    .populate('items')
    .lean();
  if (!order) throw new AppError('Order not found.', 404, 'ORDER_NOT_FOUND');

  const [payment, shipment, refunds] = await Promise.all([
    Payment.findOne({ order: order._id }).lean(),
    Shipment.findOne({ order: order._id }).lean(),
    Refund.find({ order: order._id }).lean(),
  ]);

  res.json({ success: true, data: { order, payment, shipment, refunds } });
});

export const trackOrderPublic = asyncHandler(async (req: Request, res: Response) => {
  const { orderNumber, email } = req.query as { orderNumber?: string; email?: string };
  if (!orderNumber || !email) {
    throw new AppError('Order number and email are required to track your order.', 400, 'INVALID_INPUT');
  }
  const order = await Order.findOne({
    orderNumber: orderNumber.trim().toUpperCase(),
    customerEmail: email.trim().toLowerCase(),
  })
    .populate('items')
    .lean();

  if (!order) {
    throw new AppError('No order found matching that order number and email.', 404, 'ORDER_NOT_FOUND');
  }

  const shipment = await Shipment.findOne({ order: order._id }).lean();
  res.json({
    success: true,
    data: {
      order: {
        _id: order._id,
        orderNumber: order.orderNumber,
        orderStatus: order.orderStatus,
        paymentStatus: order.paymentStatus,
        statusHistory: order.statusHistory,
        pricing: order.pricing,
        shippingAddress: {
          city: order.shippingAddress.city,
          state: order.shippingAddress.state,
          pincode: order.shippingAddress.pincode,
        },
        items: order.items,
        createdAt: order.createdAt,
      },
      shipment,
    },
  });
});

export const cancelCustomerOrder = asyncHandler(async (req: Request, res: Response) => {
  const { reason } = req.body as { reason?: string };
  const order = await Order.findOne({ _id: req.params.id, user: req.currentUser!.id });
  if (!order) throw new AppError('Order not found.', 404, 'ORDER_NOT_FOUND');

  const cancellable = ['Order Placed', 'Payment Confirmed', 'Processing'];
  if (!cancellable.includes(order.orderStatus)) {
    throw new AppError(
      'Orders already packed or dispatched cannot be cancelled directly. Please request a return after delivery.',
      400,
      'CANCELLATION_WINDOW_CLOSED'
    );
  }

  const settings = await WebsiteSettings.findOne({ key: 'global' }).lean();
  const windowHours = settings?.cancellationWindowHours ?? 6;
  const elapsedHours = (Date.now() - order.createdAt.getTime()) / (1000 * 60 * 60);
  if (elapsedHours > windowHours && order.orderStatus === 'Processing') {
    throw new AppError(
      `Cancellation window (${windowHours} hours) has elapsed.`,
      400,
      'CANCELLATION_WINDOW_EXPIRED'
    );
  }

  order.orderStatus = 'Cancelled';
  order.cancellationReason = reason || 'Cancelled by customer';
  order.cancelledAt = new Date();
  order.statusHistory.push({
    status: 'Cancelled',
    timestamp: new Date(),
    note: order.cancellationReason,
    updatedBy: 'Customer',
  });
  await order.save();

  // Restore inventory
  const orderItems = await OrderItem.find({ order: order._id }).lean();
  const invLogs: Array<Record<string, unknown>> = [];
  for (const item of orderItems) {
    const variant = await ProductVariant.findByIdAndUpdate(
      item.variant,
      { $inc: { stock: item.quantity } },
      { new: true }
    ).lean();
    if (variant) {
      invLogs.push({
        product: item.product,
        variant: variant._id,
        sku: variant.sku,
        changeType: 'cancellation',
        delta: item.quantity,
        previousStock: variant.stock - item.quantity,
        newStock: variant.stock,
        reason: `Order ${order.orderNumber} cancelled`,
        referenceId: order.orderNumber,
      });
    }
  }
  if (invLogs.length > 0) {
    await InventoryLog.insertMany(invLogs);
  }
  invalidateCachePrefix('product');
  invalidateCachePrefix('storefront:bootstrap');

  const payment = await Payment.findOne({ order: order._id });
  if (payment && payment.status === 'paid') {
    await Refund.create({
      order: order._id,
      payment: payment._id,
      user: order.user,
      amount: order.pricing.totalAmount,
      reason: order.cancellationReason,
      requestType: 'cancellation',
      status: 'requested',
    });
  }

  await notificationService.notify({
    audience: 'customer',
    userId: String(order.user),
    eventType: 'order_cancelled',
    title: `Order ${order.orderNumber} Cancelled`,
    message: `Your order ${order.orderNumber} has been cancelled. If prepaid, a refund request has been queued.`,
    recipientEmail: order.customerEmail,
    recipientPhone: order.customerPhone,
  });

  res.json({ success: true, data: order });
});

export const requestOrderReturn = asyncHandler(async (req: Request, res: Response) => {
  const { reason } = req.body as { reason: string };
  if (!reason || reason.trim().length < 5) {
    throw new AppError('Please provide a reason for your return/refund request.', 400, 'INVALID_INPUT');
  }
  const order = await Order.findOne({ _id: req.params.id, user: req.currentUser!.id });
  if (!order) throw new AppError('Order not found.', 404, 'ORDER_NOT_FOUND');

  if (order.orderStatus !== 'Delivered') {
    throw new AppError('Returns can only be requested for delivered orders.', 400, 'NOT_DELIVERED');
  }

  const payment = await Payment.findOne({ order: order._id });
  if (!payment) throw new AppError('Payment record not found.', 404, 'PAYMENT_NOT_FOUND');

  order.orderStatus = 'Return Requested';
  order.statusHistory.push({
    status: 'Return Requested',
    timestamp: new Date(),
    note: reason,
    updatedBy: 'Customer',
  });
  await order.save();

  const refund = await Refund.create({
    order: order._id,
    payment: payment._id,
    user: order.user,
    amount: order.pricing.totalAmount,
    reason,
    requestType: 'return',
    status: 'requested',
  });

  await notificationService.notifyAdminAlert(
    'refund_request',
    `Return & Refund Requested: ${order.orderNumber}`,
    `Customer ${order.customerName} requested a return/refund of ₹${order.pricing.totalAmount}. Reason: ${reason}`
  );

  res.status(201).json({ success: true, data: refund });
});

export const downloadCustomerInvoice = asyncHandler(async (req: Request, res: Response) => {
  const order = await Order.findOne({ _id: req.params.id, user: req.currentUser!.id }).lean();
  if (!order) throw new AppError('Order not found.', 404, 'ORDER_NOT_FOUND');

  const [items, settings] = await Promise.all([
    OrderItem.find({ order: order._id }).lean(),
    WebsiteSettings.findOne({ key: 'global' }).lean(),
  ]);

  const pdfBuffer = await generateGstInvoicePdf(order, items, settings);
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${order.orderNumber}-invoice.pdf"`);
  res.send(pdfBuffer);
});

export const submitProductReview = asyncHandler(async (req: Request, res: Response) => {
  const { productId, authorName, city, rating, title, comment } = req.body as {
    productId: string;
    authorName?: string;
    city?: string;
    rating: number;
    title: string;
    comment: string;
  };

  const product = await Product.findById(productId);
  if (!product) throw new AppError('Product not found.', 404, 'NOT_FOUND');

  let review;
  if (req.currentUser) {
    const deliveredOrder = await Order.findOne({
      user: req.currentUser.id,
      orderStatus: 'Delivered',
    })
      .populate('items')
      .lean();

    const isVerifiedPurchase = Boolean(
      deliveredOrder?.items?.some((item) => {
        const oi = item as unknown as { product: unknown };
        return String(oi.product) === String(productId);
      })
    );

    review = await Review.findOneAndUpdate(
      { product: productId, user: req.currentUser.id },
      {
        product: productId,
        user: req.currentUser.id,
        order: deliveredOrder?._id,
        authorName: req.currentUser.name,
        city: city?.trim() || undefined,
        rating,
        title,
        comment,
        isVerifiedPurchase,
        status: 'approved',
      },
      { upsert: true, new: true }
    ).populate('product', 'name slug flavour images');
  } else {
    const resolvedName = authorName?.trim();
    if (!resolvedName || resolvedName.length < 2) {
      throw new AppError('Please enter your name (at least 2 characters) to submit a review.', 400, 'INVALID_INPUT');
    }
    const created = await Review.create({
      product: productId,
      authorName: resolvedName,
      city: city?.trim() || undefined,
      rating,
      title,
      comment,
      isVerifiedPurchase: false,
      status: 'approved',
    });
    review = await Review.findById(created._id).populate('product', 'name slug flavour images');
  }

  const agg = await Review.aggregate([
    { $match: { product: product._id, status: 'approved' } },
    {
      $group: {
        _id: '$product',
        avg: { $avg: '$rating' },
        count: { $sum: 1 },
      },
    },
  ]);

  if (agg[0]) {
    product.averageRating = Math.round(agg[0].avg * 10) / 10;
    product.reviewCount = agg[0].count;
    await product.save();
  }

  invalidateCachePrefix('reviews:');
  invalidateCachePrefix('product');
  invalidateCachePrefix('storefront:bootstrap');

  res.status(201).json({ success: true, data: review });
});
