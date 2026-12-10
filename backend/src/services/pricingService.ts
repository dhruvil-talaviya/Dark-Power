import { Coupon, Order, ProductVariant, WebsiteSettings } from '../models';
import { AppError } from '../utils/AppError';
import { getOrComputeCached } from '../utils/bootstrapCache';

export interface PricedCartItem {
  productId: string;
  variantId: string;
  productName: string;
  productSlug: string;
  productImage: string;
  variantLabel: string;
  sku: string;
  weightGrams: number;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
  stock: number;
  giftMessage?: string;
}

export interface PricingSummary {
  items: PricedCartItem[];
  totalWeightKg: number;
  subtotal: number;
  discount: number;
  couponCode?: string;
  shippingCharge: number;
  taxRatePercent: number;
  taxAmount: number;
  totalAmount: number;
}

export async function calculateOrderPricing(params: {
  rawItems: Array<{ productId?: string; variantId: string; quantity: number; giftMessage?: string }>;
  couponCode?: string;
  deliveryMethod?: 'standard' | 'express';
  userId?: string;
}): Promise<PricingSummary> {
  const settings = await getOrComputeCached('settings:global', 30_000, async () =>
    WebsiteSettings.findOne({ key: 'global' })
      .select(
        'freeShippingThreshold standardShippingCharge expressShippingCharge gstRatePercent pricesIncludeGst'
      )
      .lean()
  );
  const freeThreshold = settings?.freeShippingThreshold ?? 1499;
  const standardCharge = settings?.standardShippingCharge ?? 99;
  const expressCharge = settings?.expressShippingCharge ?? 199;
  const gstRatePercent = settings?.gstRatePercent ?? 18;
  const pricesIncludeGst = settings?.pricesIncludeGst ?? false;

  if (!params.rawItems.length) {
    return {
      items: [],
      totalWeightKg: 0,
      subtotal: 0,
      discount: 0,
      shippingCharge: 0,
      taxRatePercent: gstRatePercent,
      taxAmount: 0,
      totalAmount: 0,
    };
  }

  const variantIds = params.rawItems.map((i) => i.variantId);
  const variants = await ProductVariant.find({ _id: { $in: variantIds }, isActive: true })
    .populate('product')
    .lean();

  const variantMap = new Map(variants.map((v) => [String(v._id), v]));
  const items: PricedCartItem[] = [];
  let subtotal = 0;
  let totalWeightGrams = 0;

  for (const reqItem of params.rawItems) {
    const variant = variantMap.get(String(reqItem.variantId));
    if (!variant || !variant.product) {
      throw new AppError('One or more selected chocolate variants are unavailable.', 400, 'VARIANT_UNAVAILABLE');
    }

    const product = variant.product as unknown as {
      _id: string;
      name: string;
      slug: string;
      status: string;
      images: Array<{ url: string; isPrimary: boolean }>;
    };

    if (product.status !== 'published') {
      throw new AppError(`${product.name} is currently unavailable.`, 400, 'PRODUCT_UNAVAILABLE');
    }

    if (variant.stock < reqItem.quantity) {
      throw new AppError(
        `Insufficient stock for ${product.name} (${variant.label}). Available: ${variant.stock}.`,
        400,
        'OUT_OF_STOCK'
      );
    }

    const unitPrice =
      variant.discountPrice && variant.discountPrice > 0 && variant.discountPrice < variant.price
        ? variant.discountPrice
        : variant.price;
    const lineTotal = Math.round(unitPrice * reqItem.quantity * 100) / 100;
    const primaryImage =
      product.images?.find((img) => img.isPrimary)?.url || product.images?.[0]?.url || '';

    items.push({
      productId: String(product._id),
      variantId: String(variant._id),
      productName: product.name,
      productSlug: product.slug,
      productImage: primaryImage,
      variantLabel: variant.label,
      sku: variant.sku,
      weightGrams: variant.weightGrams,
      unitPrice,
      quantity: reqItem.quantity,
      lineTotal,
      stock: variant.stock,
      giftMessage: reqItem.giftMessage,
    });

    subtotal += lineTotal;
    totalWeightGrams += variant.weightGrams * reqItem.quantity;
  }

  let discount = 0;
  let appliedCouponCode: string | undefined;

  if (params.couponCode) {
    const code = params.couponCode.trim().toUpperCase();
    const coupon = await Coupon.findOne({ code, isActive: true }).lean();
    if (!coupon) {
      throw new AppError('Invalid or inactive coupon code.', 400, 'INVALID_COUPON');
    }
    const now = new Date();
    if (coupon.startsAt && coupon.startsAt > now) {
      throw new AppError('This coupon is not active yet.', 400, 'COUPON_NOT_STARTED');
    }
    if (coupon.expiresAt < now) {
      throw new AppError('This coupon has expired.', 400, 'COUPON_EXPIRED');
    }
    if (coupon.usageLimit && coupon.usedCount >= coupon.usageLimit) {
      throw new AppError('Coupon usage limit has been reached.', 400, 'COUPON_EXHAUSTED');
    }
    if (subtotal < coupon.minOrderValue) {
      throw new AppError(
        `Minimum order value of ₹${coupon.minOrderValue} required for ${coupon.code}.`,
        400,
        'COUPON_MIN_ORDER'
      );
    }

    if (coupon.firstOrderOnly && params.userId) {
      const priorOrders = await Order.countDocuments({
        user: params.userId,
        orderStatus: { $ne: 'Cancelled' },
      });
      if (priorOrders > 0) {
        throw new AppError('This coupon is valid on your first order only.', 400, 'COUPON_FIRST_ORDER');
      }
    }

    if (params.userId && coupon.perUserLimit) {
      const userUses = await Order.countDocuments({
        user: params.userId,
        'pricing.couponCode': code,
        orderStatus: { $ne: 'Cancelled' },
      });
      if (userUses >= coupon.perUserLimit) {
        throw new AppError('You have already used this coupon the maximum number of times.', 400, 'COUPON_USER_LIMIT');
      }
    }

    let eligibleAmount = subtotal;
    if (coupon.applicableProducts && coupon.applicableProducts.length > 0) {
      const allowedSet = new Set(coupon.applicableProducts.map((id) => String(id)));
      eligibleAmount = items
        .filter((i) => allowedSet.has(i.productId))
        .reduce((sum, i) => sum + i.lineTotal, 0);
      if (eligibleAmount === 0) {
        throw new AppError('This coupon does not apply to the items in your bag.', 400, 'COUPON_NOT_APPLICABLE');
      }
    }

    if (coupon.discountType === 'percentage') {
      discount = Math.round((eligibleAmount * coupon.discountValue) / 100);
      if (coupon.maxDiscountAmount && discount > coupon.maxDiscountAmount) {
        discount = coupon.maxDiscountAmount;
      }
    } else {
      discount = Math.min(eligibleAmount, coupon.discountValue);
    }
    appliedCouponCode = code;
  }

  const discountedSubtotal = Math.max(0, subtotal - discount);
  const method = params.deliveryMethod || 'standard';
  const shippingCharge =
    method === 'express'
      ? expressCharge
      : discountedSubtotal >= freeThreshold
      ? 0
      : standardCharge;

  const taxAmount = pricesIncludeGst
    ? Math.round((discountedSubtotal - discountedSubtotal / (1 + gstRatePercent / 100)) * 100) / 100
    : Math.round(((discountedSubtotal * gstRatePercent) / 100) * 100) / 100;

  const totalAmount = pricesIncludeGst
    ? Math.round((discountedSubtotal + shippingCharge) * 100) / 100
    : Math.round((discountedSubtotal + taxAmount + shippingCharge) * 100) / 100;

  return {
    items,
    totalWeightKg: Math.max(0.25, Math.round((totalWeightGrams / 1000) * 100) / 100),
    subtotal,
    discount,
    couponCode: appliedCouponCode,
    shippingCharge,
    taxRatePercent: gstRatePercent,
    taxAmount,
    totalAmount,
  };
}
