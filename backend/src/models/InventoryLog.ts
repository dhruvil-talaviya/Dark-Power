import mongoose, { Schema, Document, Types } from 'mongoose';

export interface IInventoryLog extends Document {
  product: Types.ObjectId;
  variant: Types.ObjectId;
  sku: string;
  changeType: 'sale' | 'restock' | 'manual_adjustment' | 'return' | 'cancellation';
  delta: number;
  previousStock: number;
  newStock: number;
  reason?: string;
  referenceId?: string;
  actorName?: string;
  createdAt: Date;
}

const inventoryLogSchema = new Schema<IInventoryLog>(
  {
    product: { type: Schema.Types.ObjectId, ref: 'Product', required: true, index: true },
    variant: { type: Schema.Types.ObjectId, ref: 'ProductVariant', required: true, index: true },
    sku: { type: String, required: true },
    changeType: {
      type: String,
      enum: ['sale', 'restock', 'manual_adjustment', 'return', 'cancellation'],
      required: true,
    },
    delta: { type: Number, required: true },
    previousStock: { type: Number, required: true },
    newStock: { type: Number, required: true },
    reason: String,
    referenceId: String,
    actorName: String,
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

export const InventoryLog = mongoose.model<IInventoryLog>('InventoryLog', inventoryLogSchema);
