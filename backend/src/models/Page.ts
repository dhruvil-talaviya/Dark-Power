import mongoose, { Schema, Document } from 'mongoose';

export interface IPageTimelineItem {
  year: string;
  title: string;
  description: string;
}

export interface IPage extends Document {
  slug: string;
  title: string;
  subtitle?: string;
  content: string;
  heroImage?: string;
  sections?: Array<{
    key?: string;
    heading: string;
    body: string;
    image?: string;
  }>;
  timeline?: IPageTimelineItem[];
  isPublished: boolean;
  seo: {
    title?: string;
    description?: string;
    canonicalUrl?: string;
    ogImage?: string;
    noIndex?: boolean;
  };
  createdAt: Date;
  updatedAt: Date;
}

const pageSchema = new Schema<IPage>(
  {
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    title: { type: String, required: true },
    subtitle: String,
    content: { type: String, required: true },
    heroImage: String,
    sections: [
      {
        key: String,
        heading: String,
        body: String,
        image: String,
      },
    ],
    timeline: [
      {
        year: { type: String, required: true },
        title: { type: String, required: true },
        description: { type: String, required: true },
      },
    ],
    isPublished: { type: Boolean, default: true },
    seo: {
      title: String,
      description: String,
      canonicalUrl: String,
      ogImage: String,
      noIndex: { type: Boolean, default: false },
    },
  },
  { timestamps: true }
);

pageSchema.index({ slug: 1, isPublished: 1 });
pageSchema.index({ isPublished: 1 });

export const Page = mongoose.model<IPage>('Page', pageSchema);
