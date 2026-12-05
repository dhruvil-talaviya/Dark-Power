import mongoose, { Schema, Document, Types } from 'mongoose';

export interface ICoupon extends Document {
  code: string;
  description: string;
  discountType: 'percentage' | 'fixed';
  discountValue: number;
  minOrderValue: number;
  maxDiscountAmount?: number;
  startsAt?: Date;
  expiresAt: Date;
  usageLimit?: number;
  usedCount: number;
  perUserLimit: number;
  firstOrderOnly: boolean;
  applicableProducts: Types.ObjectId[];
  isActive: boolean;
  totalDiscountGiven: number;
  createdAt: Date;
  updatedAt: Date;
}

const couponSchema = new Schema<ICoupon>(
  {
    code: { type: String, required: true, unique: true, uppercase: true, trim: true, index: true },
    description: { type: String, default: '' },
    discountType: { type: String, enum: ['percentage', 'fixed'], required: true },
    discountValue: { type: Number, required: true, min: 1 },
    minOrderValue: { type: Number, default: 0, min: 0 },
    maxDiscountAmount: { type: Number, min: 0 },
    startsAt: { type: Date },
    expiresAt: { type: Date, required: true, index: true },
    usageLimit: { type: Number, min: 1 },
    usedCount: { type: Number, default: 0, min: 0 },
    perUserLimit: { type: Number, default: 1, min: 1 },
    firstOrderOnly: { type: Boolean, default: false },
    applicableProducts: [{ type: Schema.Types.ObjectId, ref: 'Product' }],
    isActive: { type: Boolean, default: true, index: true },
    totalDiscountGiven: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true }
);

export const Coupon = mongoose.model<ICoupon>('Coupon', couponSchema);
