import mongoose, { Schema, Document, Types } from 'mongoose';

export interface IRefund extends Document {
  order: Types.ObjectId;
  payment: Types.ObjectId;
  user?: Types.ObjectId;
  amount: number;
  reason: string;
  requestType: 'cancellation' | 'return';
  status: 'requested' | 'approved' | 'processed' | 'rejected';
  gatewayRefundId?: string;
  adminNote?: string;
  processedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const refundSchema = new Schema<IRefund>(
  {
    order: { type: Schema.Types.ObjectId, ref: 'Order', required: true, index: true },
    payment: { type: Schema.Types.ObjectId, ref: 'Payment', required: true },
    user: { type: Schema.Types.ObjectId, ref: 'User', index: true },
    amount: { type: Number, required: true, min: 0 },
    reason: { type: String, required: true },
    requestType: { type: String, enum: ['cancellation', 'return'], default: 'return' },
    status: {
      type: String,
      enum: ['requested', 'approved', 'processed', 'rejected'],
      default: 'requested',
      index: true,
    },
    gatewayRefundId: String,
    adminNote: String,
    processedAt: Date,
  },
  { timestamps: true }
);

export const Refund = mongoose.model<IRefund>('Refund', refundSchema);
