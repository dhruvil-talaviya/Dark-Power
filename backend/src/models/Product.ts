import mongoose, { Schema, Document, Types } from 'mongoose';

export interface IProductImage {
  url: string;
  alt: string;
  isPrimary: boolean;
}

export interface IProductFAQ {
  question: string;
  answer: string;
}

export interface INutritionInfo {
  servingSize: string;
  energyKcal: number;
  proteinG: number;
  carbohydratesG: number;
  naturalSugarsG: number;
  addedSugarG: number;
  dietaryFiberG: number;
  totalFatG: number;
}

export interface IProductSpecification {
  label: string;
  value: string;
}

export interface IProduct extends Document {
  name: string;
  slug: string;
  flavour: 'mango' | 'vanilla' | 'rose' | 'assorted';
  shortDescription: string;
  description: string;
  category: Types.ObjectId;
  chocolateType: 'dark' | 'milk' | 'white' | 'ruby' | 'assorted';
  dateVariety: string;
  cacaoPercentage?: number;
  images: IProductImage[];
  ingredients: string[];
  allergens: string[];
  highlights: string[];
  specifications: IProductSpecification[];
  nutrition: INutritionInfo;
  faqs: IProductFAQ[];
  basePrice: number;
  discountPrice?: number;
  isFeatured: boolean;
  isBestSeller: boolean;
  status: 'draft' | 'published';
  averageRating: number;
  reviewCount: number;
  salesCount: number;
  shelfLifeDays: number;
  seo: {
    title?: string;
    description?: string;
    canonicalUrl?: string;
    ogImage?: string;
    noIndex?: boolean;
    keywords?: string[];
  };
  createdAt: Date;
  updatedAt: Date;
}

const productSchema = new Schema<IProduct>(
  {
    name: { type: String, required: true, trim: true, maxlength: 180 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    flavour: {
      type: String,
      enum: ['mango', 'vanilla', 'rose', 'assorted'],
      default: 'vanilla',
      index: true,
    },
    shortDescription: { type: String, required: true, maxlength: 360 },
    description: { type: String, required: true },
    category: { type: Schema.Types.ObjectId, ref: 'Category', required: true, index: true },
    chocolateType: {
      type: String,
      enum: ['dark', 'milk', 'white', 'ruby', 'assorted'],
      required: true,
      index: true,
    },
    dateVariety: { type: String, default: 'Royal Medjool' },
    cacaoPercentage: { type: Number, min: 0, max: 100 },
    images: [
      {
        url: { type: String, required: true },
        alt: { type: String, default: '' },
        isPrimary: { type: Boolean, default: false },
      },
    ],
    ingredients: { type: [String], default: [], index: true },
    allergens: { type: [String], default: [] },
    highlights: { type: [String], default: [] },
    specifications: [
      {
        label: { type: String, required: true },
        value: { type: String, required: true },
      },
    ],
    nutrition: {
      servingSize: { type: String, default: '30g (2 pieces)' },
      energyKcal: { type: Number, default: 138 },
      proteinG: { type: Number, default: 2.1 },
      carbohydratesG: { type: Number, default: 18.4 },
      naturalSugarsG: { type: Number, default: 14.2 },
      addedSugarG: { type: Number, default: 0 },
      dietaryFiberG: { type: Number, default: 2.8 },
      totalFatG: { type: Number, default: 6.2 },
    },
    faqs: [
      {
        question: { type: String, required: true },
        answer: { type: String, required: true },
      },
    ],
    basePrice: { type: Number, required: true, min: 0, index: true },
    discountPrice: { type: Number, min: 0 },
    isFeatured: { type: Boolean, default: false, index: true },
    isBestSeller: { type: Boolean, default: false, index: true },
    status: { type: String, enum: ['draft', 'published'], default: 'published', index: true },
    averageRating: { type: Number, default: 0, min: 0, max: 5 },
    reviewCount: { type: Number, default: 0, min: 0 },
    salesCount: { type: Number, default: 0, min: 0, index: true },
    shelfLifeDays: { type: Number, default: 90 },
    seo: {
      title: String,
      description: String,
      canonicalUrl: String,
      ogImage: String,
      noIndex: { type: Boolean, default: false },
      keywords: [String],
    },
  },
  { timestamps: true }
);

productSchema.index({ name: 'text', shortDescription: 'text', ingredients: 'text' });
productSchema.index({ status: 1, salesCount: -1, isBestSeller: -1, createdAt: -1 });
productSchema.index({ status: 1, category: 1, salesCount: -1 });
productSchema.index({ status: 1, isBestSeller: 1 });
productSchema.index({ status: 1, isFeatured: 1 });
productSchema.index({ status: 1, flavour: 1, basePrice: 1 });

export const Product = mongoose.model<IProduct>('Product', productSchema);
