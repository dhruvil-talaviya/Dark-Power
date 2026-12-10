import mongoose, { Schema, Document } from 'mongoose';

export interface IBanner extends Document {
  title: string;
  subtitle: string;
  ctaLabel: string;
  ctaHref: string;
  secondaryCtaLabel?: string;
  secondaryCtaHref?: string;
  imageUrl: string;
  imageAlt: string;
  placement: 'hero' | 'promo' | 'collection';
  displayOrder: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const bannerSchema = new Schema<IBanner>(
  {
    title: { type: String, required: true },
    subtitle: { type: String, default: '' },
    ctaLabel: { type: String, default: 'Explore Products' },
    ctaHref: { type: String, default: '/products' },
    secondaryCtaLabel: String,
    secondaryCtaHref: String,
    imageUrl: { type: String, required: true },
    imageAlt: { type: String, default: 'Dark Power Luxury Dates Chocolates' },
    placement: { type: String, enum: ['hero', 'promo', 'collection'], default: 'promo', index: true },
    displayOrder: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true, index: true },
  },
  { timestamps: true }
);

bannerSchema.index({ isActive: 1, displayOrder: 1 });

export const Banner = mongoose.model<IBanner>('Banner', bannerSchema);
