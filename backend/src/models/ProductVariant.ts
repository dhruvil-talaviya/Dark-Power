import mongoose, { Schema, Document, Types } from 'mongoose';

export interface IProductVariant extends Document {
  product: Types.ObjectId;
  label: string;
  weightGrams: number;
  piecesCount?: number;
  sku: string;
  price: number;
  discountPrice?: number;
  stock: number;
  lowStockThreshold: number;
  isDefault: boolean;
  isActive: boolean;
  dimensionsCm?: {
    length: number;
    breadth: number;
    height: number;
  };
  createdAt: Date;
  updatedAt: Date;
}

const productVariantSchema = new Schema<IProductVariant>(
  {
    product: { type: Schema.Types.ObjectId, ref: 'Product', required: true, index: true },
    label: { type: String, required: true, trim: true },
    weightGrams: { type: Number, required: true, min: 10 },
    piecesCount: { type: Number, min: 1 },
    sku: { type: String, required: true, unique: true, uppercase: true, trim: true, index: true },
    price: { type: Number, required: true, min: 0 },
    discountPrice: { type: Number, min: 0 },
    stock: { type: Number, required: true, min: 0, default: 0, index: true },
    lowStockThreshold: { type: Number, default: 10, min: 0 },
    isDefault: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true, index: true },
    dimensionsCm: {
      length: { type: Number, default: 20 },
      breadth: { type: Number, default: 15 },
      height: { type: Number, default: 6 },
    },
  },
  { timestamps: true }
);

productVariantSchema.index({ product: 1, isActive: 1, weightGrams: 1 });
productVariantSchema.index({ isActive: 1, stock: 1 });

export const ProductVariant = mongoose.model<IProductVariant>('ProductVariant', productVariantSchema);
