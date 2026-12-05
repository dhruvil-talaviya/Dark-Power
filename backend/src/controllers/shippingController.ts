import { Request, Response } from 'express';
import { Order, OrderItem, Shipment, WebsiteSettings } from '../models';
import { shippingProvider } from '../integrations/shiprocket/shiprocketService';
import { AppError } from '../utils/AppError';
import { asyncHandler } from '../utils/helpers';
import { env } from '../config/env';
import { recordAdminAudit } from '../services/auditService';
import { notificationService } from '../services/notificationService';

export const checkPincodeServiceability = asyncHandler(async (req: Request, res: Response) => {
  const pincode = String(req.query.pincode || '').trim();
  const weight = Number(req.query.weight || 0.5);
  const settings = await WebsiteSettings.findOne({ key: 'global' }).lean();
  const originPincode = settings?.originPincode || env.shiprocket.originPincode;

  const result = await shippingProvider.checkServiceability({
    pickupPincode: originPincode,
    deliveryPincode: pincode,
    weightKg: weight,
    cod: settings?.codEnabled ?? false,
  });

  res.json({ success: true, data: result });
});

export const adminCreateShipment = asyncHandler(async (req: Request, res: Response) => {
  const { orderId } = req.params;
  const { courierCompanyId } = req.body as { courierCompanyId?: number };

  const order = await Order.findById(orderId);
  if (!order) throw new AppError('Order not found.', 404, 'ORDER_NOT_FOUND');

  const items = await OrderItem.find({ order: order._id }).lean();
  const totalWeightKg = Math.max(
    0.25,
    items.reduce((sum, i) => sum + (i.weightGrams * i.quantity) / 1000, 0)
  );

  const created = await shippingProvider.createShipment({
    orderNumber: order.orderNumber,
    orderDate: order.createdAt.toISOString().slice(0, 16).replace('T', ' '),
    customerName: order.shippingAddress.fullName,
    customerEmail: order.customerEmail,
    customerPhone: order.shippingAddress.mobile,
    address: `${order.shippingAddress.houseNumber}, ${order.shippingAddress.street}`,
    city: order.shippingAddress.city,
    state: order.shippingAddress.state,
    pincode: order.shippingAddress.pincode,
    weightKg: totalWeightKg,
    lengthCm: 24,
    breadthCm: 18,
    heightCm: 8,
    subTotal: order.pricing.totalAmount,
    paymentMethod: order.paymentMethod === 'cod' ? 'COD' : 'Prepaid',
    items: items.map((i) => ({
      name: `${i.productName} (${i.variantLabel})`,
      sku: i.sku,
      units: i.quantity,
      sellingPrice: i.unitPrice,
    })),
  });

  const awb = await shippingProvider.assignAwb(created.providerShipmentId, courierCompanyId);

  const shipment = await Shipment.findOneAndUpdate(
    { order: order._id },
    {
      provider: shippingProvider.providerName,
      providerOrderId: created.providerOrderId,
      providerShipmentId: created.providerShipmentId,
      awbCode: awb.awbCode,
      courierCompanyId: awb.courierCompanyId,
      courierName: awb.courierName,
      trackingUrl: awb.trackingUrl,
      shippingStatus: 'AWB Assigned',
      lastSyncedAt: new Date(),
    },
    { upsert: true, new: true }
  );

  if (['Order Placed', 'Payment Confirmed', 'Processing', 'Packed'].includes(order.orderStatus)) {
    order.orderStatus = 'Ready for Pickup';
    order.statusHistory.push({
      status: 'Ready for Pickup',
      timestamp: new Date(),
      note: `Shiprocket AWB ${awb.awbCode} assigned (${awb.courierName})`,
      updatedBy: req.currentAdmin?.name || 'Admin',
    });
    await order.save();
  }

  await recordAdminAudit(req, 'CREATE_SHIPMENT', 'Shipment', String(shipment._id), {
    orderNumber: order.orderNumber,
    awbCode: awb.awbCode,
  });

  res.status(201).json({ success: true, data: shipment });
});

export const adminSchedulePickup = asyncHandler(async (req: Request, res: Response) => {
  const { orderId } = req.params;
  const { pickupDate } = req.body as { pickupDate?: string };
  const shipment = await Shipment.findOne({ order: orderId });
  if (!shipment?.providerShipmentId) {
    throw new AppError('Create shipment before scheduling pickup.', 400, 'SHIPMENT_MISSING');
  }

  const result = await shippingProvider.schedulePickup(shipment.providerShipmentId, pickupDate);
  shipment.pickupScheduledDate = result.scheduledDate;
  shipment.pickupTokenNumber = result.pickupToken;
  shipment.shippingStatus = 'Pickup Scheduled';
  await shipment.save();

  await recordAdminAudit(req, 'SCHEDULE_PICKUP', 'Shipment', String(shipment._id), result);
  res.json({ success: true, data: shipment });
});

export const adminGenerateLabelAndManifest = asyncHandler(async (req: Request, res: Response) => {
  const { orderId } = req.params;
  const shipment = await Shipment.findOne({ order: orderId });
  if (!shipment?.providerShipmentId) {
    throw new AppError('Shipment not created yet.', 400, 'SHIPMENT_MISSING');
  }

  const [label, manifest] = await Promise.all([
    shippingProvider.generateLabel([shipment.providerShipmentId]),
    shippingProvider.generateManifest([shipment.providerShipmentId]),
  ]);

  shipment.labelUrl = label.labelUrl;
  shipment.manifestUrl = manifest.manifestUrl;
  await shipment.save();

  res.json({ success: true, data: shipment });
});

export const adminSyncTracking = asyncHandler(async (req: Request, res: Response) => {
  const { orderId } = req.params;
  const shipment = await Shipment.findOne({ order: orderId });
  if (!shipment?.awbCode) {
    throw new AppError('AWB not assigned for this shipment yet.', 400, 'AWB_MISSING');
  }

  const tracking = await shippingProvider.trackByAwb(shipment.awbCode);
  shipment.shippingStatus = tracking.currentStatus;
  shipment.estimatedDeliveryDate = tracking.estimatedDeliveryDate;
  shipment.trackingEvents = tracking.events;
  shipment.lastSyncedAt = new Date();
  await shipment.save();

  res.json({ success: true, data: shipment });
});

export const adminHandleNdr = asyncHandler(async (req: Request, res: Response) => {
  const { orderId } = req.params;
  const { action, comments } = req.body as { action: 're-attempt' | 'return'; comments?: string };
  const shipment = await Shipment.findOne({ order: orderId });
  if (!shipment?.awbCode) throw new AppError('AWB missing.', 400, 'AWB_MISSING');

  const resNdr = await shippingProvider.handleNdr(shipment.awbCode, action, comments);
  shipment.isNdr = action === 're-attempt';
  shipment.ndrActionTaken = resNdr.status;
  shipment.shippingStatus = resNdr.status;
  await shipment.save();

  await recordAdminAudit(req, 'HANDLE_NDR', 'Shipment', String(shipment._id), { action, comments });
  res.json({ success: true, data: shipment });
});

export const adminInitiateReversePickup = asyncHandler(async (req: Request, res: Response) => {
  const { orderId } = req.params;
  const order = await Order.findById(orderId);
  if (!order) throw new AppError('Order not found.', 404, 'ORDER_NOT_FOUND');

  const items = await OrderItem.find({ order: order._id }).lean();
  const reverse = await shippingProvider.createReversePickup({
    orderNumber: `${order.orderNumber}-RET`,
    orderDate: new Date().toISOString().slice(0, 10),
    customerName: order.shippingAddress.fullName,
    customerEmail: order.customerEmail,
    customerPhone: order.shippingAddress.mobile,
    address: `${order.shippingAddress.houseNumber}, ${order.shippingAddress.street}`,
    city: order.shippingAddress.city,
    state: order.shippingAddress.state,
    pincode: order.shippingAddress.pincode,
    weightKg: 0.5,
    lengthCm: 24,
    breadthCm: 18,
    heightCm: 8,
    subTotal: order.pricing.totalAmount,
    paymentMethod: 'Prepaid',
    items: items.map((i) => ({
      name: i.productName,
      sku: i.sku,
      units: i.quantity,
      sellingPrice: i.unitPrice,
    })),
  });

  const shipment = await Shipment.findOneAndUpdate(
    { order: order._id },
    {
      isReversePickup: true,
      reverseShipmentId: reverse.providerShipmentId,
      reverseAwbCode: reverse.awbCode,
      shippingStatus: 'Reverse Pickup Scheduled',
    },
    { new: true }
  );

  await recordAdminAudit(req, 'REVERSE_PICKUP', 'Shipment', String(shipment?._id), {
    reverseAwbCode: reverse.awbCode,
  });
  res.json({ success: true, data: shipment });
});

export const handleShiprocketWebhook = asyncHandler(async (req: Request, res: Response) => {
  const token = String(req.headers['x-api-key'] || '');
  if (token !== env.shiprocket.webhookToken) {
    throw new AppError('Invalid Shiprocket webhook token.', 401, 'UNAUTHORIZED');
  }

  const { awb, current_status, scans, etd } = req.body as {
    awb?: string;
    current_status?: string;
    etd?: string;
    scans?: Array<{ date: string; status: string; activity: string; location: string }>;
  };

  if (!awb) return res.json({ received: true });

  const shipment = await Shipment.findOne({ awbCode: awb });
  if (!shipment) return res.json({ received: true });

  const statusNormalized = (current_status || '').toLowerCase();
  shipment.shippingStatus = current_status || shipment.shippingStatus;
  if (etd) shipment.estimatedDeliveryDate = etd;
  if (scans) shipment.trackingEvents = scans;
  shipment.lastSyncedAt = new Date();

  const order = await Order.findById(shipment.order);
  if (order) {
    let nextOrderStatus: typeof order.orderStatus | null = null;
    if (statusNormalized.includes('delivered')) nextOrderStatus = 'Delivered';
    else if (statusNormalized.includes('out for delivery')) nextOrderStatus = 'Out for Delivery';
    else if (statusNormalized.includes('in transit')) nextOrderStatus = 'In Transit';
    else if (statusNormalized.includes('picked up') || statusNormalized.includes('shipped'))
      nextOrderStatus = 'Shipped';
    else if (statusNormalized.includes('ndr') || statusNormalized.includes('undelivered')) {
      shipment.isNdr = true;
      shipment.ndrReason = current_status;
      await notificationService.notifyAdminAlert(
        'shipping_exception',
        `NDR Exception on Order ${order.orderNumber}`,
        `AWB ${awb} reported status: ${current_status}`
      );
    }

    if (nextOrderStatus && order.orderStatus !== nextOrderStatus) {
      order.orderStatus = nextOrderStatus;
      if (nextOrderStatus === 'Delivered') order.deliveredAt = new Date();
      order.statusHistory.push({
        status: nextOrderStatus,
        timestamp: new Date(),
        note: `Synced from courier (${current_status})`,
        updatedBy: 'Shiprocket Webhook',
      });
      await order.save();

      await notificationService.notify({
        audience: 'customer',
        userId: order.user ? String(order.user) : undefined,
        eventType: `order_${nextOrderStatus.toLowerCase().replace(/\s+/g, '_')}`,
        title: `Order ${order.orderNumber}: ${nextOrderStatus}`,
        message: `Your Dark Power parcel (AWB ${awb}) is now ${nextOrderStatus}.`,
        recipientEmail: order.customerEmail,
        recipientPhone: order.customerPhone,
      });
    }
  }

  await shipment.save();
  res.json({ received: true });
});

export const getSandboxShippingDocument = asyncHandler(async (req: Request, res: Response) => {
  const docType = String(req.params.docType);
  const ids = String(req.params.ids);
  res.setHeader('Content-Type', 'text/html');
  res.send(`
    <!doctype html>
    <html>
      <head><title>Dark Power ${docType.toUpperCase()}</title></head>
      <body style="font-family:Inter,Arial,sans-serif;padding:32px;background:#FFF8EE;color:#351B16;">
        <div style="max-width:560px;margin:0 auto;background:#fff;border:2px solid #351B16;padding:24px;">
          <h1 style="margin:0 0 8px;">MAISON TAMRA — ${docType.toUpperCase()}</h1>
          <p style="margin:0 0 16px;color:#5B352B;">Shiprocket Sandbox Logistics Document</p>
          <p><strong>Shipment ID(s):</strong> ${ids}</p>
          <p><strong>Pickup Origin:</strong> Fort Heritage Atelier, Mumbai 400001</p>
          <p><strong>Handling Instruction:</strong> Perishable Luxury Confectionery — Keep Cool (16°C–20°C)</p>
        </div>
      </body>
    </html>
  `);
});
