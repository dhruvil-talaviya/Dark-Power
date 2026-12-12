import { Request, Response } from 'express';
import * as XLSX from 'xlsx';
import {
  Address,
  AdminAuditLog,
  Banner,
  Category,
  Coupon,
  FAQ,
  InventoryLog,
  Notification,
  Order,
  OrderItem,
  Page,
  Payment,
  Product,
  ProductVariant,
  Refund,
  SEOSettings,
  Shipment,
  User,
  WebsiteSettings,
} from '../models';
import { AppError } from '../utils/AppError';
import { invalidateAuthCache } from '../middleware/auth';
import { asyncHandler, slugify } from '../utils/helpers';
import { recordAdminAudit } from '../services/auditService';
import { invalidateBootstrapCache } from '../utils/bootstrapCache';
import { razorpayService } from '../integrations/razorpay/razorpayService';
import { notificationService } from '../services/notificationService';
import { generateGstInvoicePdf } from '../services/invoiceService';
import { uploadProductImage } from '../services/mediaService';

function withoutSystemFields(payload: Record<string, unknown>) {
  const { _id, key, createdAt, updatedAt, __v, ...editableFields } = payload;
  return editableFields;
}

// ======================== DASHBOARD OVERVIEW ========================

export const getDashboardOverview = asyncHandler(async (_req: Request, res: Response) => {
  const [
    revenueAgg,
    totalOrders,
    pendingOrders,
    deliveredOrders,
    cancelledOrders,
    totalCustomers,
    totalProducts,
    lowStockVariants,
    recentOrders,
    monthlyRevenueRaw,
    dailySalesRaw,
    bestSellers,
  ] = await Promise.all([
    Order.aggregate([
      { $match: { paymentStatus: 'paid', orderStatus: { $ne: 'Cancelled' } } },
      { $group: { _id: null, totalRevenue: { $sum: '$pricing.totalAmount' } } },
    ]),
    Order.countDocuments(),
    Order.countDocuments({
      orderStatus: { $in: ['Order Placed', 'Payment Confirmed', 'Processing', 'Packed', 'Ready for Pickup'] },
    }),
    Order.countDocuments({ orderStatus: 'Delivered' }),
    Order.countDocuments({ orderStatus: 'Cancelled' }),
    User.countDocuments(),
    Product.countDocuments(),
    ProductVariant.find({ $expr: { $lte: ['$stock', '$lowStockThreshold'] }, isActive: true })
      .populate('product', 'name slug')
      .limit(10)
      .lean(),
    Order.find()
      .select('orderNumber customerName customerEmail pricing.totalAmount orderStatus paymentStatus createdAt')
      .sort({ createdAt: -1 })
      .limit(8)
      .lean(),
    Order.aggregate([
      { $match: { orderStatus: { $ne: 'Cancelled' } } },
      {
        $group: {
          _id: { year: { $year: '$createdAt' }, month: { $month: '$createdAt' } },
          revenue: { $sum: '$pricing.totalAmount' },
          orders: { $sum: 1 },
        },
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } },
      { $limit: 12 },
    ]),
    Order.aggregate([
      {
        $match: {
          createdAt: { $gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) },
          orderStatus: { $ne: 'Cancelled' },
        },
      },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          sales: { $sum: '$pricing.totalAmount' },
          orders: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    Product.find({ status: 'published' })
      .sort({ salesCount: -1 })
      .limit(5)
      .select('name slug basePrice discountPrice salesCount averageRating images')
      .lean(),
  ]);

  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  res.json({
    success: true,
    data: {
      kpis: {
        totalRevenue: revenueAgg[0]?.totalRevenue || 0,
        totalOrders,
        pendingOrders,
        deliveredOrders,
        cancelledOrders,
        totalCustomers,
        totalProducts,
        lowStockCount: lowStockVariants.length,
      },
      lowStockProducts: lowStockVariants,
      recentOrders,
      monthlyRevenueChart: monthlyRevenueRaw.map((m) => ({
        label: `${monthNames[(m._id.month || 1) - 1]} ${m._id.year}`,
        revenue: Math.round(m.revenue),
        orders: m.orders,
      })),
      salesChart: dailySalesRaw.map((d) => ({
        date: d._id,
        sales: Math.round(d.sales),
        orders: d.orders,
      })),
      bestSellers,
    },
  });
});

// ======================== MEDIA UPLOAD ========================

export const adminUploadImages = asyncHandler(async (req: Request, res: Response) => {
  const files = (req.files as Express.Multer.File[]) || [];
  if (!files.length) throw new AppError('No image files provided.', 400, 'NO_FILES');

  const uploaded = await Promise.all(files.map((f) => uploadProductImage(f)));
  res.status(201).json({ success: true, data: uploaded });
});

// ======================== PRODUCTS & VARIANTS ========================

export const adminListProducts = asyncHandler(async (req: Request, res: Response) => {
  const { search, status } = req.query as { search?: string; status?: string };
  const filter: Record<string, unknown> = {};
  if (status) filter.status = status;
  if (search) filter.name = { $regex: search, $options: 'i' };

  const products = await Product.find(filter)
    .populate('category', 'name slug')
    .sort({ createdAt: -1 })
    .lean();

  const variants = await ProductVariant.find({ product: { $in: products.map((p) => p._id) } })
    .sort({ weightGrams: 1 })
    .lean();
  const varMap = new Map<string, typeof variants>();
  for (const v of variants) {
    const pid = String(v.product);
    if (!varMap.has(pid)) varMap.set(pid, []);
    varMap.get(pid)!.push(v);
  }

  res.json({
    success: true,
    data: products.map((p) => ({ ...p, variants: varMap.get(String(p._id)) || [] })),
  });
});

function normalizeProductImages(
  images: Array<{ url?: string; alt?: string; isPrimary?: boolean }> | undefined
) {
  if (!Array.isArray(images)) return undefined;
  const cleaned = images
    .map((img) => ({
      url: String(img.url || '').trim(),
      alt: String(img.alt || '').trim(),
      isPrimary: Boolean(img.isPrimary),
    }))
    .filter((img) => img.url.length > 0);
  if (cleaned.length === 0) return [];
  const primaryIdx = cleaned.findIndex((img) => img.isPrimary);
  const resolvedPrimary = primaryIdx >= 0 ? primaryIdx : 0;
  return cleaned.map((img, idx) => ({
    ...img,
    isPrimary: idx === resolvedPrimary,
  }));
}

export const adminCreateProduct = asyncHandler(async (req: Request, res: Response) => {
  const { variants = [], ...productData } = req.body;
  const slug = productData.slug ? slugify(productData.slug) : slugify(productData.name);
  if (Array.isArray(productData.images)) {
    productData.images = normalizeProductImages(productData.images);
  }

  const product = await Product.create({ ...productData, slug });

  const createdVariants = [];
  if (Array.isArray(variants) && variants.length > 0) {
    const requestedDefaultIndex = variants.findIndex((variant: { isDefault?: boolean }) => variant.isDefault);
    const defaultIndex = requestedDefaultIndex >= 0 ? requestedDefaultIndex : 0;
    for (let i = 0; i < variants.length; i++) {
      const v = variants[i];
      const createdV = await ProductVariant.create({
        ...v,
        product: product._id,
        sku: (v.sku || `${slug.toUpperCase().slice(0, 8)}-${v.weightGrams || 250}G-${i + 1}`).toUpperCase(),
        isDefault: i === defaultIndex,
      });
      createdVariants.push(createdV);
    }
  } else {
    const defaultV = await ProductVariant.create({
      product: product._id,
      label: '250g Signature Box',
      weightGrams: 250,
      piecesCount: 12,
      sku: `${slug.toUpperCase().slice(0, 10)}-250G`,
      price: product.basePrice,
      discountPrice: product.discountPrice,
      stock: 50,
      isDefault: true,
    });
    createdVariants.push(defaultV);
  }

  const defaultVariant = createdVariants.find((variant) => variant.isDefault) || createdVariants[0];
  if (defaultVariant) {
    product.basePrice = defaultVariant.price;
    product.discountPrice = defaultVariant.discountPrice || undefined;
    await product.save();
  }

  await recordAdminAudit(req, 'CREATE_PRODUCT', 'Product', String(product._id), { name: product.name });
  res.status(201).json({ success: true, data: { ...product.toObject(), variants: createdVariants } });
});

export const adminUpdateProduct = asyncHandler(async (req: Request, res: Response) => {
  const { variants, ...productData } = req.body;
  if (productData.slug) productData.slug = slugify(productData.slug);
  if (Array.isArray(productData.images)) {
    productData.images = normalizeProductImages(productData.images);
  }

  const product = await Product.findByIdAndUpdate(req.params.id, productData, { new: true });
  if (!product) throw new AppError('Product not found.', 404, 'NOT_FOUND');

  if (Array.isArray(variants)) {
    const requestedDefaultIndex = variants.findIndex((variant: { isDefault?: boolean }) => variant.isDefault);
    const defaultIndex = requestedDefaultIndex >= 0 ? requestedDefaultIndex : 0;
    const normalizedVariants = variants.map((variant, index) => ({
      ...variant,
      isDefault: index === defaultIndex,
    }));
    const incomingIds = normalizedVariants.filter((v) => v._id).map((v) => String(v._id));
    await ProductVariant.deleteMany({
      product: product._id,
      ...(incomingIds.length > 0 ? { _id: { $nin: incomingIds } } : {}),
    });

    for (const v of normalizedVariants) {
      if (v._id) {
        const existing = await ProductVariant.findById(v._id);
        if (existing) {
          const prevStock = existing.stock;
          Object.assign(existing, v);
          await existing.save();
          if (typeof v.stock === 'number' && v.stock !== prevStock) {
            await InventoryLog.create({
              product: product._id,
              variant: existing._id,
              sku: existing.sku,
              changeType: 'manual_adjustment',
              delta: v.stock - prevStock,
              previousStock: prevStock,
              newStock: v.stock,
              reason: 'Admin product update',
              actorName: req.currentAdmin?.name,
            });
          }
        }
      } else {
        await ProductVariant.create({
          ...v,
          product: product._id,
          sku: String(v.sku || `${product.slug.toUpperCase().slice(0, 8)}-${Date.now()}`).toUpperCase(),
        });
      }
    }
  }

  const updatedVariants = await ProductVariant.find({ product: product._id }).lean();
  const defaultVariant = updatedVariants.find((variant) => variant.isDefault) || updatedVariants[0];
  if (defaultVariant) {
    product.basePrice = defaultVariant.price;
    product.discountPrice = defaultVariant.discountPrice || undefined;
    await product.save();
  }
  await recordAdminAudit(req, 'UPDATE_PRODUCT', 'Product', String(product._id), { name: product.name });
  res.json({ success: true, data: { ...product.toObject(), variants: updatedVariants } });
});

export const adminDeleteProduct = asyncHandler(async (req: Request, res: Response) => {
  const product = await Product.findByIdAndDelete(req.params.id);
  if (!product) throw new AppError('Product not found.', 404, 'NOT_FOUND');
  await ProductVariant.deleteMany({ product: product._id });
  await recordAdminAudit(req, 'DELETE_PRODUCT', 'Product', String(product._id), { name: product.name });
  res.json({ success: true, message: 'Product deleted.' });
});

// ======================== CATEGORIES ========================

export const adminListCategories = asyncHandler(async (_req: Request, res: Response) => {
  const categories = await Category.find().sort({ displayOrder: 1 }).lean();
  res.json({ success: true, data: categories });
});

export const adminCreateCategory = asyncHandler(async (req: Request, res: Response) => {
  const slug = req.body.slug ? slugify(req.body.slug) : slugify(req.body.name);
  const category = await Category.create({ ...req.body, slug });
  await recordAdminAudit(req, 'CREATE_CATEGORY', 'Category', String(category._id));
  res.status(201).json({ success: true, data: category });
});

export const adminUpdateCategory = asyncHandler(async (req: Request, res: Response) => {
  if (req.body.slug) req.body.slug = slugify(req.body.slug);
  const category = await Category.findByIdAndUpdate(req.params.id, req.body, { new: true });
  if (!category) throw new AppError('Category not found.', 404, 'NOT_FOUND');
  await recordAdminAudit(req, 'UPDATE_CATEGORY', 'Category', String(category._id));
  res.json({ success: true, data: category });
});

export const adminDeleteCategory = asyncHandler(async (req: Request, res: Response) => {
  await Category.findByIdAndDelete(req.params.id);
  await recordAdminAudit(req, 'DELETE_CATEGORY', 'Category', String(req.params.id));
  res.json({ success: true, message: 'Category deleted.' });
});

// ======================== ORDERS MANAGEMENT ========================

export const adminListOrders = asyncHandler(async (req: Request, res: Response) => {
  const { search, orderStatus, paymentStatus, dateFrom, dateTo } = req.query as Record<string, string>;
  const filter: Record<string, unknown> = {};

  if (search) {
    const regex = new RegExp(search.trim(), 'i');
    filter.$or = [{ orderNumber: regex }, { customerName: regex }, { customerEmail: regex }, { customerPhone: regex }];
  }
  if (orderStatus) filter.orderStatus = orderStatus;
  if (paymentStatus) filter.paymentStatus = paymentStatus;
  if (dateFrom || dateTo) {
    const range: Record<string, Date> = {};
    if (dateFrom) range.$gte = new Date(dateFrom);
    if (dateTo) range.$lte = new Date(dateTo);
    filter.createdAt = range;
  }

  const orders = await Order.find(filter)
    .populate('items')
    .sort({ createdAt: -1 })
    .limit(200)
    .lean();

  const shipments = await Shipment.find({ order: { $in: orders.map((o) => o._id) } }).lean();
  const shipMap = new Map(shipments.map((s) => [String(s.order), s]));

  res.json({
    success: true,
    data: orders.map((o) => ({ ...o, shipment: shipMap.get(String(o._id)) || null })),
  });
});

export const adminGetOrderDetails = asyncHandler(async (req: Request, res: Response) => {
  const order = await Order.findById(req.params.id).populate('items').populate('user', 'name email phone totalSpent ordersCount').lean();
  if (!order) throw new AppError('Order not found.', 404, 'ORDER_NOT_FOUND');

  const [payment, shipment, refunds] = await Promise.all([
    Payment.findOne({ order: order._id }).lean(),
    Shipment.findOne({ order: order._id }).lean(),
    Refund.find({ order: order._id }).lean(),
  ]);

  res.json({ success: true, data: { order, payment, shipment, refunds } });
});

export const adminUpdateOrderStatus = asyncHandler(async (req: Request, res: Response) => {
  const { status, note } = req.body as { status: typeof Order.prototype.orderStatus; note?: string };
  const order = await Order.findById(req.params.id);
  if (!order) throw new AppError('Order not found.', 404, 'ORDER_NOT_FOUND');

  order.orderStatus = status;
  if (status === 'Delivered') order.deliveredAt = new Date();
  if (status === 'Cancelled') order.cancelledAt = new Date();
  order.statusHistory.push({
    status,
    timestamp: new Date(),
    note: note || `Status updated to ${status}`,
    updatedBy: req.currentAdmin?.name || 'Admin',
  });
  await order.save();

  await notificationService.notify({
    audience: 'customer',
    userId: order.user ? String(order.user) : undefined,
    eventType: 'order_status_updated',
    title: `Order ${order.orderNumber} — ${status}`,
    message: note || `Your Dark Power order ${order.orderNumber} is now ${status}.`,
    recipientEmail: order.customerEmail,
    recipientPhone: order.customerPhone,
  });

  await recordAdminAudit(req, 'UPDATE_ORDER_STATUS', 'Order', String(order._id), { status, note });
  res.json({ success: true, data: order });
});

export const adminAddOrderNote = asyncHandler(async (req: Request, res: Response) => {
  const { note } = req.body as { note: string };
  if (!note?.trim()) throw new AppError('Note text is required.', 400, 'INVALID_INPUT');
  const order = await Order.findByIdAndUpdate(
    req.params.id,
    {
      $push: {
        internalNotes: {
          note: note.trim(),
          authorName: req.currentAdmin?.name || 'Admin',
          createdAt: new Date(),
        },
      },
    },
    { new: true }
  );
  if (!order) throw new AppError('Order not found.', 404, 'ORDER_NOT_FOUND');
  res.json({ success: true, data: order });
});

export const adminProcessRefund = asyncHandler(async (req: Request, res: Response) => {
  const { amount, reason } = req.body as { amount?: number; reason?: string };
  const order = await Order.findById(req.params.id);
  if (!order) throw new AppError('Order not found.', 404, 'ORDER_NOT_FOUND');

  const payment = await Payment.findOne({ order: order._id });
  if (!payment || payment.status !== 'paid') {
    throw new AppError('Only paid orders can be refunded via payment gateway.', 400, 'NOT_PAID');
  }

  const refundAmount = amount || order.pricing.totalAmount;
  const rzpRefund = await razorpayService.initiateRefund(
    payment.gatewayPaymentId || 'pay_sbx_fallback',
    refundAmount,
    { orderNumber: order.orderNumber }
  );

  const refund = await Refund.create({
    order: order._id,
    payment: payment._id,
    user: order.user,
    amount: refundAmount,
    reason: reason || 'Processed by administrator',
    requestType: 'return',
    status: 'processed',
    gatewayRefundId: rzpRefund.id,
    adminNote: `Processed by ${req.currentAdmin?.name}`,
    processedAt: new Date(),
  });

  payment.status = 'refunded';
  await payment.save();

  order.paymentStatus = refundAmount >= order.pricing.totalAmount ? 'refunded' : 'partially_refunded';
  order.orderStatus = 'Refunded';
  order.statusHistory.push({
    status: 'Refunded',
    timestamp: new Date(),
    note: `Refund of ₹${refundAmount} processed (${rzpRefund.id})`,
    updatedBy: req.currentAdmin?.name || 'Admin',
  });
  await order.save();

  await notificationService.notify({
    audience: 'customer',
    userId: order.user ? String(order.user) : undefined,
    eventType: 'refund_confirmed',
    title: `Refund Processed — ${order.orderNumber}`,
    message: `A refund of ₹${refundAmount.toFixed(2)} for order ${order.orderNumber} has been initiated (Ref: ${rzpRefund.id}).`,
    recipientEmail: order.customerEmail,
    recipientPhone: order.customerPhone,
  });

  await recordAdminAudit(req, 'PROCESS_REFUND', 'Order', String(order._id), {
    refundAmount,
    gatewayRefundId: rzpRefund.id,
  });

  res.json({ success: true, data: { order, refund } });
});

export const adminDownloadInvoice = asyncHandler(async (req: Request, res: Response) => {
  const order = await Order.findById(req.params.id).lean();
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

// ======================== CUSTOMERS ========================

export const adminListCustomers = asyncHandler(async (req: Request, res: Response) => {
  const { search, blocked } = req.query as { search?: string; blocked?: string };
  const filter: Record<string, unknown> = {};
  if (blocked === 'true') filter.isBlocked = true;
  if (blocked === 'false') filter.isBlocked = false;
  if (search) {
    const regex = new RegExp(search.trim(), 'i');
    filter.$or = [{ name: regex }, { email: regex }, { phone: regex }];
  }
  const customers = await User.find(filter).sort({ createdAt: -1 }).limit(500).lean();
  res.json({ success: true, data: customers });
});

export const adminGetCustomerDetail = asyncHandler(async (req: Request, res: Response) => {
  const [customer, orders, addresses] = await Promise.all([
    User.findById(req.params.id).lean(),
    Order.find({ user: req.params.id }).sort({ createdAt: -1 }).lean(),
    Address.find({ user: req.params.id }).lean(),
  ]);
  if (!customer) throw new AppError('Customer not found.', 404, 'NOT_FOUND');
  res.json({ success: true, data: { customer, orders, addresses } });
});

export const adminToggleBlockCustomer = asyncHandler(async (req: Request, res: Response) => {
  const { isBlocked, reason } = req.body as { isBlocked: boolean; reason?: string };
  const user = await User.findByIdAndUpdate(
    req.params.id,
    { isBlocked, blockReason: reason },
    { new: true }
  );
  if (!user) throw new AppError('Customer not found.', 404, 'NOT_FOUND');
  invalidateAuthCache(String(user._id));
  await recordAdminAudit(req, isBlocked ? 'BLOCK_CUSTOMER' : 'UNBLOCK_CUSTOMER', 'User', String(user._id));
  res.json({ success: true, data: user });
});

export const adminExportCustomersCsv = asyncHandler(async (_req: Request, res: Response) => {
  const customers = await User.find().sort({ createdAt: -1 }).lean();
  const rows = customers.map((c) => ({
    Name: c.name,
    Email: c.email,
    Phone: c.phone || '',
    OrdersCount: c.ordersCount,
    LifetimeValueINR: c.totalSpent,
    Status: c.isBlocked ? 'Blocked' : 'Active',
    JoinedAt: new Date(c.createdAt).toISOString(),
  }));
  const ws = XLSX.utils.json_to_sheet(rows);
  const csv = XLSX.utils.sheet_to_csv(ws);
  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', 'attachment; filename="maison-tamra-customers.csv"');
  res.send(csv);
});

// ======================== COUPONS ========================

export const adminListCoupons = asyncHandler(async (_req: Request, res: Response) => {
  const coupons = await Coupon.find().sort({ createdAt: -1 }).lean();
  res.json({ success: true, data: coupons });
});

export const adminCreateCoupon = asyncHandler(async (req: Request, res: Response) => {
  const coupon = await Coupon.create({
    ...req.body,
    code: req.body.code.toUpperCase(),
  });
  await recordAdminAudit(req, 'CREATE_COUPON', 'Coupon', String(coupon._id), { code: coupon.code });
  res.status(201).json({ success: true, data: coupon });
});

export const adminUpdateCoupon = asyncHandler(async (req: Request, res: Response) => {
  if (req.body.code) req.body.code = req.body.code.toUpperCase();
  const coupon = await Coupon.findByIdAndUpdate(req.params.id, req.body, { new: true });
  if (!coupon) throw new AppError('Coupon not found.', 404, 'NOT_FOUND');
  await recordAdminAudit(req, 'UPDATE_COUPON', 'Coupon', String(coupon._id));
  res.json({ success: true, data: coupon });
});

export const adminDeleteCoupon = asyncHandler(async (req: Request, res: Response) => {
  await Coupon.findByIdAndDelete(req.params.id);
  await recordAdminAudit(req, 'DELETE_COUPON', 'Coupon', String(req.params.id));
  res.json({ success: true, message: 'Coupon deleted.' });
});

// ======================== CMS, SETTINGS & SEO ========================

export const adminGetCmsState = asyncHandler(async (_req: Request, res: Response) => {
  const [settings, seo, banners, faqs, pages] = await Promise.all([
    WebsiteSettings.findOne({ key: 'global' }).lean(),
    SEOSettings.findOne({ key: 'global' }).lean(),
    Banner.find().sort({ displayOrder: 1 }).lean(),
    FAQ.find().sort({ displayOrder: 1 }).lean(),
    Page.find().sort({ slug: 1 }).lean(),
  ]);
  res.json({ success: true, data: { settings, seo, banners, faqs, pages } });
});

export const adminUpdateWebsiteSettings = asyncHandler(async (req: Request, res: Response) => {
  const editableFields = withoutSystemFields(req.body as Record<string, unknown>);
  const numericKeys = [
    'gstRatePercent',
    'freeShippingThreshold',
    'standardShippingCharge',
    'expressShippingCharge',
    'codMaxOrderValue',
    'cancellationWindowHours',
    'returnWindowDays',
  ];

  for (const numKey of numericKeys) {
    if (numKey in editableFields) {
      const parsed = Number(editableFields[numKey]);
      if (!Number.isFinite(parsed) || parsed < 0) {
        throw new AppError(`Invalid numeric value for ${numKey}.`, 400, 'VALIDATION_ERROR');
      }
      editableFields[numKey] = parsed;
    }
  }

  if (
    editableFields.heroCarousel &&
    typeof editableFields.heroCarousel === 'object' &&
    !Array.isArray(editableFields.heroCarousel)
  ) {
    const hc = editableFields.heroCarousel as Record<string, unknown>;
    if (Array.isArray(hc.slides)) {
      hc.slides = hc.slides
        .map((s) => {
          const item = (s || {}) as {
            imageUrl?: string;
            mobileImageUrl?: string;
            caption?: string;
          };
          return {
            imageUrl: String(item.imageUrl || '').trim(),
            mobileImageUrl: String(item.mobileImageUrl || '').trim(),
            caption: String(item.caption || '').trim(),
          };
        })
        .filter((s) => s.imageUrl.length > 0);
    }
  }

  if (
    editableFields.tastingLookbook &&
    typeof editableFields.tastingLookbook === 'object' &&
    !Array.isArray(editableFields.tastingLookbook)
  ) {
    const tl = editableFields.tastingLookbook as Record<string, unknown>;
    const rawItems = Array.isArray(tl.items) ? tl.items : [];
    const rawMarquee = Array.isArray(tl.marqueeItems) ? tl.marqueeItems : [];
    editableFields.tastingLookbook = {
      eyebrow: String(tl.eyebrow || '').trim() || 'Flavour Tasting Guide',
      heading: String(tl.heading || '').trim() || 'Crafted Layer by Layer',
      subtitle:
        String(tl.subtitle || '').trim() ||
        'Select a flavour to explore its ingredients and chocolate layers.',
      marqueeEnabled: tl.marqueeEnabled !== false,
      marqueeItems: rawMarquee
        .map((raw) => {
          const item = (raw || {}) as { text?: string; tone?: string };
          return {
            text: String(item.text || '').trim(),
            tone: item.tone === 'rose' || item.tone === 'gold' ? item.tone : 'ivory',
          };
        })
        .filter((m) => m.text.length > 0),
      items: rawItems
        .map((raw, idx) => {
          const item = (raw || {}) as {
            key?: string;
            shortLabel?: string;
            label?: string;
            chapter?: string;
            headline?: string;
            productSlug?: string;
            image?: string;
            description?: string;
            ctaLabel?: string;
            specs?: Array<{ label?: string; value?: string }>;
          };
          const shortLabel = String(item.shortLabel || '').trim() || `Flavour ${idx + 1}`;
          const key =
            String(item.key || '')
              .trim()
              .toLowerCase()
              .replace(/[^a-z0-9_-]+/g, '-') || `flavour-${idx + 1}`;
          const label = String(item.label || '').trim() || shortLabel;
          const specs = Array.isArray(item.specs)
            ? item.specs
                .map((sp) => ({
                  label: String(sp?.label || '').trim(),
                  value: String(sp?.value || '').trim(),
                }))
                .filter((sp) => sp.label || sp.value)
            : [];
          return {
            key,
            shortLabel,
            label,
            chapter: String(item.chapter || '').trim(),
            headline: String(item.headline || '').trim() || shortLabel,
            productSlug: String(item.productSlug || '').trim() || 'mango-chocolate-dates',
            image: String(item.image || '').trim() || '/images/products/darkpower-mango.jpg',
            description: String(item.description || '').trim(),
            ctaLabel: String(item.ctaLabel || '').trim(),
            specs,
          };
        })
        .filter((it) => it.shortLabel && it.image),
    };
  }

  const settings = await WebsiteSettings.findOneAndUpdate(
    { key: 'global' },
    { $set: editableFields },
    { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true }
  );
  invalidateBootstrapCache();
  await recordAdminAudit(req, 'UPDATE_SETTINGS', 'WebsiteSettings', String(settings._id));
  res.json({ success: true, data: settings });
});

export const adminUpdateSeoSettings = asyncHandler(async (req: Request, res: Response) => {
  const editableFields = withoutSystemFields(req.body as Record<string, unknown>);
  const trimKeys = [
    'siteTitleTemplate',
    'homepageTitle',
    'homepageDescription',
    'canonicalBaseUrl',
    'defaultOgImage',
    'twitterHandle',
    'robotsCustomRules',
    'googleAnalyticsId',
    'googleTagManagerId',
    'googleSearchConsoleVerification',
    'metaPixelId',
  ];
  for (const key of trimKeys) {
    if (key in editableFields && typeof editableFields[key] === 'string') {
      editableFields[key] = (editableFields[key] as string).trim();
    }
  }
  if (Array.isArray(editableFields.redirects)) {
    editableFields.redirects = editableFields.redirects
      .map((r) => {
        const rule = (r || {}) as {
          fromPath?: string;
          toPath?: string;
          statusCode?: number;
          isActive?: boolean;
        };
        const fromRaw = String(rule.fromPath || '').trim();
        const toRaw = String(rule.toPath || '').trim();
        return {
          fromPath: fromRaw ? (fromRaw.startsWith('/') ? fromRaw : `/${fromRaw}`) : '',
          toPath: toRaw
            ? toRaw.startsWith('/') || /^https?:\/\//i.test(toRaw)
              ? toRaw
              : `/${toRaw}`
            : '',
          statusCode: rule.statusCode === 302 ? 302 : 301,
          isActive: rule.isActive !== false,
        };
      })
      .filter((r) => r.fromPath && r.toPath);
  }

  const seo = await SEOSettings.findOneAndUpdate(
    { key: 'global' },
    { $set: editableFields },
    { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true }
  );
  invalidateBootstrapCache();
  await recordAdminAudit(req, 'UPDATE_SEO', 'SEOSettings', String(seo._id));
  res.json({ success: true, data: seo });
});

export const adminUpsertBanner = asyncHandler(async (req: Request, res: Response) => {
  const banner = req.params.id
    ? await Banner.findByIdAndUpdate(req.params.id, req.body, { new: true })
    : await Banner.create(req.body);
  await recordAdminAudit(req, 'UPSERT_BANNER', 'Banner', String(banner?._id));
  res.json({ success: true, data: banner });
});

export const adminDeleteBanner = asyncHandler(async (req: Request, res: Response) => {
  await Banner.findByIdAndDelete(req.params.id);
  res.json({ success: true, message: 'Banner removed.' });
});

export const adminUpsertFaq = asyncHandler(async (req: Request, res: Response) => {
  const faq = req.params.id
    ? await FAQ.findByIdAndUpdate(req.params.id, req.body, { new: true })
    : await FAQ.create(req.body);
  res.json({ success: true, data: faq });
});

export const adminDeleteFaq = asyncHandler(async (req: Request, res: Response) => {
  await FAQ.findByIdAndDelete(req.params.id);
  res.json({ success: true, message: 'FAQ removed.' });
});

export const adminUpsertPage = asyncHandler(async (req: Request, res: Response) => {
  const editableFields = withoutSystemFields(req.body as Record<string, unknown>);
  const slug = slugify(String(editableFields.slug || editableFields.title || 'page'));
  const update = { ...editableFields, slug };
  const page = req.params.id
    ? await Page.findByIdAndUpdate(req.params.id, { $set: update }, { new: true, runValidators: true })
    : await Page.findOneAndUpdate({ slug }, { $set: update }, { upsert: true, new: true, runValidators: true });
  res.json({ success: true, data: page });
});

export const adminListNotifications = asyncHandler(async (_req: Request, res: Response) => {
  const [notifications, auditLogs] = await Promise.all([
    Notification.find({ audience: 'admin' }).sort({ createdAt: -1 }).limit(50).lean(),
    AdminAuditLog.find().sort({ createdAt: -1 }).limit(50).lean(),
  ]);
  res.json({ success: true, data: { notifications, auditLogs } });
});

export const adminListInquiries = asyncHandler(async (_req: Request, res: Response) => {
  const inquiries = await Notification.find({
    audience: 'admin',
    eventType: 'contact_inquiry',
  })
    .sort({ createdAt: -1 })
    .limit(100)
    .lean();

  res.json({
    success: true,
    data: {
      inquiries,
      unreadCount: inquiries.filter((inquiry) => !inquiry.isRead).length,
    },
  });
});

export const adminMarkInquiryRead = asyncHandler(async (req: Request, res: Response) => {
  const inquiry = await Notification.findOneAndUpdate(
    {
      _id: req.params.id,
      audience: 'admin',
      eventType: 'contact_inquiry',
    },
    { $set: { isRead: true } },
    { new: true }
  ).lean();

  if (!inquiry) throw new AppError('Inquiry not found.', 404, 'NOT_FOUND');
  await recordAdminAudit(req, 'READ_INQUIRY', 'Notification', String(inquiry._id));
  res.json({ success: true, data: inquiry });
});
