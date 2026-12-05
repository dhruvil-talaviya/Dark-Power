import { z } from 'zod';
import { ORDER_STATUSES } from '../models';

export const registerSchema = z.object({
  name: z.string().min(2).max(120),
  email: z.string().email(),
  phone: z.string().min(10).max(15).optional(),
  password: z.string().min(8).max(100),
});

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export const contactInquirySchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(254),
  phone: z.string().trim().regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit Indian mobile number'),
  subject: z.string().trim().min(2).max(120),
  message: z.string().trim().min(10).max(2000),
});

export const googleAuthSchema = z.object({
  credential: z.string().min(10),
});

export const addressSchema = z.object({
  fullName: z.string().min(2).max(120),
  mobile: z.string().regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit Indian mobile number'),
  pincode: z.string().regex(/^[1-9][0-9]{5}$/, 'Enter a valid 6-digit Indian PIN code'),
  state: z.string().min(2).max(80),
  city: z.string().min(2).max(80),
  houseNumber: z.string().min(1).max(120),
  street: z.string().min(2).max(200),
  landmark: z.string().max(150).optional(),
  addressType: z.enum(['Home', 'Work', 'Gift', 'Other']).default('Home'),
  isDefault: z.boolean().optional(),
});

export const cartItemSchema = z.object({
  productId: z.string().min(1),
  variantId: z.string().min(1),
  quantity: z.number().int().min(1).max(50),
  giftMessage: z.string().max(250).optional(),
});

export const checkoutCreateOrderSchema = z.object({
  customerName: z.string().min(2).max(120),
  customerEmail: z.string().email(),
  customerPhone: z.string().regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit Indian mobile number'),
  shippingAddress: addressSchema.omit({ isDefault: true }),
  deliveryMethod: z.enum(['standard', 'express']).default('standard'),
  courierPreference: z.string().optional(),
  paymentMethod: z.enum(['razorpay', 'cod']).default('razorpay'),
  couponCode: z.string().optional(),
  giftNote: z.string().max(300).optional(),
  items: z
    .array(
      z.object({
        productId: z.string().optional(),
        variantId: z.string().min(1),
        quantity: z.number().int().min(1).max(50),
        giftMessage: z.string().max(250).optional(),
      })
    )
    .min(1),
});

export const verifyPaymentSchema = z.object({
  orderId: z.string().min(1),
  razorpayOrderId: z.string().min(1),
  razorpayPaymentId: z.string().min(1),
  razorpaySignature: z.string().min(1),
  method: z.string().optional(),
});

export const updateOrderStatusSchema = z.object({
  status: z.enum(ORDER_STATUSES),
  note: z.string().max(500).optional(),
});

export const reviewSchema = z.object({
  productId: z.string().min(1),
  authorName: z.string().trim().min(2).max(80).optional(),
  city: z.string().trim().max(80).optional(),
  rating: z.number().int().min(1).max(5),
  title: z.string().min(3).max(140),
  comment: z.string().min(10).max(1500),
});

export const couponSchema = z.object({
  code: z.string().min(3).max(30),
  description: z.string().max(300).optional(),
  discountType: z.enum(['percentage', 'fixed']),
  discountValue: z.number().min(1),
  minOrderValue: z.number().min(0).default(0),
  maxDiscountAmount: z.number().min(0).optional(),
  startsAt: z.string().optional(),
  expiresAt: z.string().min(1),
  usageLimit: z.number().int().min(1).optional(),
  perUserLimit: z.number().int().min(1).default(1),
  firstOrderOnly: z.boolean().default(false),
  applicableProducts: z.array(z.string()).default([]),
  isActive: z.boolean().default(true),
});
