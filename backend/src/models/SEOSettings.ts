import mongoose, { Schema, Document } from 'mongoose';

export interface IRedirectRule {
  fromPath: string;
  toPath: string;
  statusCode: 301 | 302;
  isActive: boolean;
}

export interface ISEOSettings extends Document {
  key: string;
  siteTitleTemplate: string;
  homepageTitle: string;
  homepageDescription: string;
  homepageKeywords: string[];
  canonicalBaseUrl: string;
  defaultOgImage: string;
  twitterHandle: string;
  robotsAllowAll: boolean;
  robotsCustomRules?: string;
  enableOrganizationSchema: boolean;
  enableWebsiteSchema: boolean;
  enableProductSchema: boolean;
  enableReviewSchema: boolean;
  googleAnalyticsId?: string;
  googleTagManagerId?: string;
  googleSearchConsoleVerification?: string;
  metaPixelId?: string;
  redirects: IRedirectRule[];
  updatedAt: Date;
  createdAt: Date;
}

const seoSettingsSchema = new Schema<ISEOSettings>(
  {
    key: { type: String, default: 'global', unique: true },
    siteTitleTemplate: { type: String, default: '%s | Dark Power — Dates Chocolates' },
    homepageTitle: {
      type: String,
      default: 'Dark Power | Dates Chocolate Online India — Vanilla, Mango & Rose',
    },
    homepageDescription: {
      type: String,
      default:
        'Discover Dark Power Belgian chocolate coated Royal Medjool dates in Vanilla, Mango, and Rose flavours. Zero refined sugar, delivered chilled across All India.',
    },
    homepageKeywords: {
      type: [String],
      default: [
        'Dark Power chocolate',
        'Dark Power dates chocolate',
        'buy dates chocolate online',
        'vanilla dates chocolate',
        'mango dates chocolate',
        'rose dates chocolate',
        'natural dates chocolates',
      ],
    },
    canonicalBaseUrl: { type: String, default: 'https://www.darkpowerchocolate.com' },
    defaultOgImage: { type: String, default: '/images/hero/hero-dates-chocolate.jpg' },
    twitterHandle: { type: String, default: '@darkpower' },
    robotsAllowAll: { type: Boolean, default: true },
    robotsCustomRules: { type: String, default: '' },
    enableOrganizationSchema: { type: Boolean, default: true },
    enableWebsiteSchema: { type: Boolean, default: true },
    enableProductSchema: { type: Boolean, default: true },
    enableReviewSchema: { type: Boolean, default: true },
    googleAnalyticsId: { type: String, default: '' },
    googleTagManagerId: { type: String, default: 'GTM-559CGKPG' },
    googleSearchConsoleVerification: { type: String, default: '' },
    metaPixelId: { type: String, default: '' },
    redirects: [
      {
        fromPath: { type: String, required: true },
        toPath: { type: String, required: true },
        statusCode: { type: Number, enum: [301, 302], default: 301 },
        isActive: { type: Boolean, default: true },
      },
    ],
  },
  { timestamps: true }
);

export const SEOSettings = mongoose.model<ISEOSettings>('SEOSettings', seoSettingsSchema);
