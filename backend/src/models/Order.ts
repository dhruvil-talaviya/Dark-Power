import mongoose, { Schema, Document, Types } from 'mongoose';

export const ORDER_STATUSES = [
  'Order Placed',
  'Payment Confirmed',
  'Processing',
  'Packed',
  'Ready for Pickup',
  'Shipped',
  'In Transit',
  'Out for Delivery',
  'Delivered',
  'Cancelled',
  'Return Requested',
  'Returned',
  'Refunded',
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

export interface IOrderStatusEvent {
  status: OrderStatus;
  timestamp: Date;
  note?: string;
  updatedBy?: string;
}

export interface IInternalNote {
  note: string;
  authorName: string;
  createdAt: Date;
}

export interface IOrder extends Document {
  orderNumber: string;
  invoiceNumber: string;
  user?: Types.ObjectId;
  customerEmail: string;
  customerName: string;
  customerPhone: string;
  shippingAddress: {
    fullName: string;
    mobile: string;
    pincode: string;
    state: string;
    city: string;
    houseNumber: string;
    street: string;
    landmark?: string;
    addressType: 'Home' | 'Work' | 'Gift' | 'Other';
  };
  deliveryMethod: 'standard' | 'express';
  courierPreference?: string;
  items: Types.ObjectId[];
  pricing: {
    subtotal: number;
    discount: number;
    couponCode?: string;
    shippingCharge: number;
    taxRatePercent: number;
    taxAmount: number;
    totalAmount: number;
  };
  paymentMethod: 'razorpay' | 'cod';
  paymentStatus: 'pending' | 'paid' | 'failed' | 'refunded' | 'partially_refunded';
  orderStatus: OrderStatus;
  statusHistory: IOrderStatusEvent[];
  internalNotes: IInternalNote[];
  cancellationReason?: string;
  cancelledAt?: Date;
  deliveredAt?: Date;
  giftNote?: string;
  createdAt: Date;
  updatedAt: Date;
}

const orderSchema = new Schema<IOrder>(
  {
    orderNumber: { type: String, required: true, unique: true, index: true },
    invoiceNumber: { type: String, required: true, unique: true },
    user: { type: Schema.Types.ObjectId, ref: 'User', index: true },
    customerEmail: { type: String, required: true, lowercase: true, trim: true, index: true },
    customerName: { type: String, required: true, trim: true },
    customerPhone: { type: String, required: true, trim: true },
    shippingAddress: {
      fullName: { type: String, required: true },
      mobile: { type: String, required: true },
      pincode: { type: String, required: true },
      state: { type: String, required: true },
      city: { type: String, required: true },
      houseNumber: { type: String, required: true },
      street: { type: String, required: true },
      landmark: String,
      addressType: { type: String, enum: ['Home', 'Work', 'Gift', 'Other'], default: 'Home' },
    },
    deliveryMethod: { type: String, enum: ['standard', 'express'], default: 'standard' },
    courierPreference: String,
    items: [{ type: Schema.Types.ObjectId, ref: 'OrderItem' }],
    pricing: {
      subtotal: { type: Number, required: true, min: 0 },
      discount: { type: Number, default: 0, min: 0 },
      couponCode: String,
      shippingCharge: { type: Number, default: 0, min: 0 },
      taxRatePercent: { type: Number, default: 18 },
      taxAmount: { type: Number, required: true, min: 0 },
      totalAmount: { type: Number, required: true, min: 0 },
    },
    paymentMethod: { type: String, enum: ['razorpay', 'cod'], default: 'razorpay' },
    paymentStatus: {
      type: String,
      enum: ['pending', 'paid', 'failed', 'refunded', 'partially_refunded'],
      default: 'pending',
      index: true,
    },
    orderStatus: {
      type: String,
      enum: ORDER_STATUSES,
      default: 'Order Placed',
      index: true,
    },
    statusHistory: [
      {
        status: { type: String, enum: ORDER_STATUSES, required: true },
        timestamp: { type: Date, default: Date.now },
        note: String,
        updatedBy: String,
      },
    ],
    internalNotes: [
      {
        note: { type: String, required: true },
        authorName: { type: String, required: true },
        createdAt: { type: Date, default: Date.now },
      },
    ],
    cancellationReason: String,
    cancelledAt: Date,
    deliveredAt: Date,
    giftNote: String,
  },
  { timestamps: true }
);

orderSchema.index({ createdAt: -1, orderStatus: 1, paymentStatus: 1 });
orderSchema.index({ user: 1, createdAt: -1 });
orderSchema.index({ user: 1, 'pricing.couponCode': 1, orderStatus: 1 });
orderSchema.index({ orderNumber: 1, customerEmail: 1 });

export const Order = mongoose.model<IOrder>('Order', orderSchema);
