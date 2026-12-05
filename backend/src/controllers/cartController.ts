import { Request, Response } from 'express';
import { Cart, Wishlist } from '../models';
import { asyncHandler } from '../utils/helpers';
import { calculateOrderPricing } from '../services/pricingService';
import { AppError } from '../utils/AppError';

function getCartQuery(req: Request): Record<string, unknown> {
  if (req.currentUser) {
    return { user: req.currentUser.id };
  }
  const sessionId = String(req.headers['x-cart-session'] || req.cookies?.mt_cart_session || '');
  if (!sessionId) {
    throw new AppError('Cart session identifier missing.', 400, 'MISSING_SESSION');
  }
  return { sessionId };
}

export const getCart = asyncHandler(async (req: Request, res: Response) => {
  let cart = null;
  if (req.currentUser) {
    cart = await Cart.findOne({ user: req.currentUser.id }).lean();
  } else {
    const sessionId = String(req.headers['x-cart-session'] || req.cookies?.mt_cart_session || '');
    if (sessionId) {
      cart = await Cart.findOne({ sessionId }).lean();
    }
  }

  if (!cart || !cart.items.length) {
    const emptyPricing = await calculateOrderPricing({ rawItems: [] });
    return res.json({ success: true, data: emptyPricing });
  }

  let pricing;
  try {
    pricing = await calculateOrderPricing({
      rawItems: cart.items.map((i) => ({
        productId: String(i.product),
        variantId: String(i.variant),
        quantity: i.quantity,
        giftMessage: i.giftMessage,
      })),
      couponCode: cart.couponCode,
      deliveryMethod: (req.query.deliveryMethod as 'standard' | 'express') || 'standard',
      userId: req.currentUser?.id,
    });
  } catch {
    // Clear stale coupon or invalid/deleted product items from session cart cleanly
    try {
      await Cart.findByIdAndUpdate(cart._id, { $unset: { couponCode: '' } });
      pricing = await calculateOrderPricing({
        rawItems: cart.items.map((i) => ({
          productId: String(i.product),
          variantId: String(i.variant),
          quantity: i.quantity,
          giftMessage: i.giftMessage,
        })),
        deliveryMethod: (req.query.deliveryMethod as 'standard' | 'express') || 'standard',
        userId: req.currentUser?.id,
      });
    } catch {
      await Cart.findByIdAndUpdate(cart._id, { $set: { items: [] }, $unset: { couponCode: '' } });
      pricing = await calculateOrderPricing({ rawItems: [] });
    }
  }

  res.json({ success: true, data: pricing });
});

export const calculateCartPreview = asyncHandler(async (req: Request, res: Response) => {
  const { items, couponCode, deliveryMethod } = req.body as {
    items: Array<{ productId?: string; variantId: string; quantity: number; giftMessage?: string }>;
    couponCode?: string;
    deliveryMethod?: 'standard' | 'express';
  };
  const pricing = await calculateOrderPricing({
    rawItems: items || [],
    couponCode,
    deliveryMethod,
    userId: req.currentUser?.id,
  });
  res.json({ success: true, data: pricing });
});

export const upsertCartItem = asyncHandler(async (req: Request, res: Response) => {
  const query = getCartQuery(req);
  const { productId, variantId, quantity, giftMessage } = req.body as {
    productId: string;
    variantId: string;
    quantity: number;
    giftMessage?: string;
  };

  let cart = await Cart.findOne(query);
  if (!cart) {
    cart = new Cart({ ...query, items: [] });
  }

  const idx = cart.items.findIndex((i) => String(i.variant) === String(variantId));
  if (idx >= 0) {
    cart.items[idx].quantity = quantity;
    if (giftMessage !== undefined) cart.items[idx].giftMessage = giftMessage;
  } else {
    cart.items.push({
      product: productId as unknown as typeof cart.items[0]['product'],
      variant: variantId as unknown as typeof cart.items[0]['variant'],
      quantity,
      giftMessage,
    });
  }
  await cart.save();

  const pricing = await calculateOrderPricing({
    rawItems: cart.items.map((i) => ({
      productId: String(i.product),
      variantId: String(i.variant),
      quantity: i.quantity,
      giftMessage: i.giftMessage,
    })),
    couponCode: cart.couponCode,
    userId: req.currentUser?.id,
  });
  res.json({ success: true, data: pricing });
});

export const removeCartItem = asyncHandler(async (req: Request, res: Response) => {
  const query = getCartQuery(req);
  const { variantId } = req.params;
  const cart = await Cart.findOne(query);
  if (cart) {
    cart.items = cart.items.filter((i) => String(i.variant) !== variantId);
    await cart.save();
  }
  const pricing = await calculateOrderPricing({
    rawItems:
      cart?.items.map((i) => ({
        productId: String(i.product),
        variantId: String(i.variant),
        quantity: i.quantity,
      })) || [],
    couponCode: cart?.couponCode,
    userId: req.currentUser?.id,
  });
  res.json({ success: true, data: pricing });
});

export const applyCartCoupon = asyncHandler(async (req: Request, res: Response) => {
  const { couponCode, items } = req.body as {
    couponCode?: string;
    items?: Array<{ productId?: string; variantId: string; quantity: number }>;
  };

  if (items && items.length > 0) {
    const pricing = await calculateOrderPricing({
      rawItems: items,
      couponCode,
      userId: req.currentUser?.id,
    });
    return res.json({ success: true, data: pricing });
  }

  const query = getCartQuery(req);
  const cart = await Cart.findOne(query);
  if (!cart || !cart.items.length) {
    throw new AppError('Your shopping bag is empty.', 400, 'EMPTY_CART');
  }

  const pricing = await calculateOrderPricing({
    rawItems: cart.items.map((i) => ({
      productId: String(i.product),
      variantId: String(i.variant),
      quantity: i.quantity,
    })),
    couponCode,
    userId: req.currentUser?.id,
  });

  cart.couponCode = pricing.couponCode;
  await cart.save();
  res.json({ success: true, data: pricing });
});

export const syncCartFromLocal = asyncHandler(async (req: Request, res: Response) => {
  const { items, couponCode } = req.body as {
    items: Array<{ productId: string; variantId: string; quantity: number; giftMessage?: string }>;
    couponCode?: string;
  };
  const query = getCartQuery(req);
  let cart = await Cart.findOne(query);
  if (!cart) cart = new Cart({ ...query, items: [] });

  cart.items = (items || []).map((i) => ({
    product: i.productId as unknown as typeof cart.items[0]['product'],
    variant: i.variantId as unknown as typeof cart.items[0]['variant'],
    quantity: i.quantity,
    giftMessage: i.giftMessage,
  }));
  if (couponCode !== undefined) cart.couponCode = couponCode || undefined;
  await cart.save();

  const pricing = await calculateOrderPricing({
    rawItems: cart.items.map((i) => ({
      productId: String(i.product),
      variantId: String(i.variant),
      quantity: i.quantity,
      giftMessage: i.giftMessage,
    })),
    couponCode: cart.couponCode,
    userId: req.currentUser?.id,
  });
  res.json({ success: true, data: pricing });
});

export const getWishlist = asyncHandler(async (req: Request, res: Response) => {
  const wishlist = await Wishlist.findOne({ user: req.currentUser!.id })
    .populate({
      path: 'products',
      match: { status: 'published' },
      populate: { path: 'category', select: 'name slug' },
    })
    .lean();
  res.json({ success: true, data: wishlist?.products || [] });
});

export const toggleWishlist = asyncHandler(async (req: Request, res: Response) => {
  const { productId } = req.body as { productId: string };
  let wishlist = await Wishlist.findOne({ user: req.currentUser!.id });
  if (!wishlist) {
    wishlist = await Wishlist.create({ user: req.currentUser!.id, products: [productId] });
    return res.json({ success: true, data: { added: true, products: wishlist.products } });
  }
  const exists = wishlist.products.some((p) => String(p) === productId);
  if (exists) {
    wishlist.products = wishlist.products.filter((p) => String(p) !== productId);
  } else {
    wishlist.products.push(productId as unknown as typeof wishlist.products[0]);
  }
  await wishlist.save();
  res.json({ success: true, data: { added: !exists, products: wishlist.products } });
});
