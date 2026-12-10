import mongoose, { Schema, Document } from 'mongoose';

export interface IFAQ extends Document {
  question: string;
  answer: string;
  category: 'general' | 'ingredients' | 'shipping' | 'gifting' | 'storage';
  showOnHome: boolean;
  displayOrder: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const faqSchema = new Schema<IFAQ>(
  {
    question: { type: String, required: true },
    answer: { type: String, required: true },
    category: {
      type: String,
      enum: ['general', 'ingredients', 'shipping', 'gifting', 'storage'],
      default: 'general',
      index: true,
    },
    showOnHome: { type: Boolean, default: true, index: true },
    displayOrder: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

faqSchema.index({ isActive: 1, showOnHome: 1, displayOrder: 1 });
faqSchema.index({ isActive: 1, category: 1, displayOrder: 1 });

export const FAQ = mongoose.model<IFAQ>('FAQ', faqSchema);
