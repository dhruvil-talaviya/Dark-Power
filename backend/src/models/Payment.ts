import mongoose, { Schema, Document, Types } from 'mongoose';

export interface IPayment extends Document {
  order: Types.ObjectId;
  user?: Types.ObjectId;
  gateway: 'razorpay' | 'cod';
  gatewayOrderId?: string;
  gatewayPaymentId?: string;
  gatewaySignature?: string;
  signatureVerified: boolean;
  amount: number;
  currency: string;
  method?: string;
  status: 'pending' | 'paid' | 'failed' | 'refunded';
  failureReason?: string;
  receiptNumber: string;
  rawPayload?: Record<string, unknown>;
  paidAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const paymentSchema = new Schema<IPayment>(
  {
    order: { type: Schema.Types.ObjectId, ref: 'Order', required: true, index: true },
    user: { type: Schema.Types.ObjectId, ref: 'User', index: true },
    gateway: { type: String, enum: ['razorpay', 'cod'], required: true },
    gatewayOrderId: { type: String, sparse: true, index: true },
    gatewayPaymentId: { type: String, sparse: true, unique: true, index: true },
    gatewaySignature: String,
    signatureVerified: { type: Boolean, default: false },
    amount: { type: Number, required: true, min: 0 },
    currency: { type: String, default: 'INR' },
    method: String,
    status: {
      type: String,
      enum: ['pending', 'paid', 'failed', 'refunded'],
      default: 'pending',
      index: true,
    },
    failureReason: String,
    receiptNumber: { type: String, required: true },
    rawPayload: Schema.Types.Mixed,
    paidAt: Date,
  },
  { timestamps: true }
);

export const Payment = mongoose.model<IPayment>('Payment', paymentSchema);
