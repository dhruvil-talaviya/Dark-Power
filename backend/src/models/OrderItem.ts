import mongoose, { Schema, Document, Types } from 'mongoose';

export interface IOrderItem extends Document {
  order: Types.ObjectId;
  product: Types.ObjectId;
  variant: Types.ObjectId;
  productName: string;
  productSlug: string;
  productImage: string;
  variantLabel: string;
  sku: string;
  weightGrams: number;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
  giftMessage?: string;
  createdAt: Date;
  updatedAt: Date;
}

const orderItemSchema = new Schema<IOrderItem>(
  {
    order: { type: Schema.Types.ObjectId, ref: 'Order', required: true, index: true },
    product: { type: Schema.Types.ObjectId, ref: 'Product', required: true, index: true },
    variant: { type: Schema.Types.ObjectId, ref: 'ProductVariant', required: true },
    productName: { type: String, required: true },
    productSlug: { type: String, required: true },
    productImage: { type: String, default: '' },
    variantLabel: { type: String, required: true },
    sku: { type: String, required: true },
    weightGrams: { type: Number, required: true },
    unitPrice: { type: Number, required: true, min: 0 },
    quantity: { type: Number, required: true, min: 1 },
    lineTotal: { type: Number, required: true, min: 0 },
    giftMessage: String,
  },
  { timestamps: true }
);

export const OrderItem = mongoose.model<IOrderItem>('OrderItem', orderItemSchema);
