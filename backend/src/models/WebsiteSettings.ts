import mongoose, { Schema, Document } from 'mongoose';

export interface IWebsiteSettings extends Document {
  key: string;
  brandName: string;
  slogan: string;
  logoUrl: string;
  faviconUrl: string;
  contactEmail: string;
  contactPhone: string;
  supportHours: string;
  atelierAddress: string;
  gstNumber: string;
  legalEntityName: string;
  invoicePrefix: string;
  invoiceFooterNote: string;
  currency: 'INR';
  timezone: 'Asia/Kolkata';

  // Payment & Checkout rules
  codEnabled: boolean;
  codMaxOrderValue: number;
  razorpayEnabled: boolean;
  razorpayMode: 'sandbox' | 'live';
  razorpayKeyIdDisplay: string;

  // Shipping & Tax rules
  shiprocketEnabled: boolean;
  shiprocketMode: 'sandbox' | 'live';
  originPincode: string;
  freeShippingThreshold: number;
  standardShippingCharge: number;
  expressShippingCharge: number;
  gstRatePercent: number;
  pricesIncludeGst: boolean;
  cancellationWindowHours: number;
  returnWindowDays: number;

  // Storefront feature visibility controls (Admin-managed)
  storefrontControls: {
    enableCustomerAuth: boolean;
    enableCart: boolean;
    whatsappOrderNumber: string;
  };

  // Notifications
  emailNotificationsEnabled: boolean;
  smsNotificationsEnabled: boolean;
  adminAlertEmail: string;

  // CMS Content Blocks
  announcementBar: {
    enabled: boolean;
    text: string;
    linkText?: string;
    linkHref?: string;
  };
  navigationMenu: Array<{
    label: string;
    href: string;
    order: number;
  }>;
  footer: {
    aboutText: string;
    copyrightText: string;
    links: Array<{ label: string; href: string; group: 'shop' | 'company' | 'policies' }>;
  };
  socialLinks: {
    instagram?: string;
    facebook?: string;
    youtube?: string;
    twitter?: string;
    linkedin?: string;
    whatsapp?: string;
    pinterest?: string;
  };
  testimonials: Array<{
    name: string;
    city: string;
    quote: string;
    rating: number;
    productName?: string;
  }>;
  instagramGallery: Array<{
    imageUrl: string;
    caption: string;
    handle: string;
  }>;
  homepageSections: {
    showBestSellers: boolean;
    showCollections: boolean;
    showWhyChooseUs: boolean;
    showIngredients: boolean;
    showBrandStory: boolean;
    showHowWeStarted: boolean;
    showCraftsmanship: boolean;
    showGifting: boolean;
    showTestimonials: boolean;
    showInstagramGallery: boolean;
    showNewsletter: boolean;
    showContactCta: boolean;
    showFaqs: boolean;
  };
  editorialContent: {
    brandStoryHeading: string;
    brandStoryBody: string;
    howWeStartedHeading: string;
    howWeStartedBody: string;
    craftsmanshipHeading: string;
    craftsmanshipBody: string;
    giftingHeading: string;
    giftingBody: string;
    giftingCtaLabel: string;
  };
  heroCarousel?: {
    enabled: boolean;
    autoPlayMs: number;
    animationStyle: 'kenburns' | 'crossfade' | 'slide';
    carouselSize?: 'compact' | 'standard' | 'grand';
    backgroundOpacity: number;
    slides: Array<{
      imageUrl: string;
      mobileImageUrl?: string;
      caption?: string;
    }>;
  };
  tastingLookbook?: {
    eyebrow: string;
    heading: string;
    subtitle: string;
    marqueeEnabled?: boolean;
    marqueeItems?: Array<{
      text: string;
      tone?: 'ivory' | 'rose' | 'gold';
    }>;
    items: Array<{
      key: string;
      shortLabel: string;
      label: string;
      chapter: string;
      headline: string;
      productSlug: string;
      image: string;
      description: string;
      ctaLabel?: string;
      specs: Array<{ label: string; value: string }>;
    }>;
  };
  inquirySubjects: string[];
  updatedAt: Date;
  createdAt: Date;
}

const websiteSettingsSchema = new Schema<IWebsiteSettings>(
  {
    key: { type: String, default: 'global', unique: true },
    brandName: { type: String, default: 'Dark Power' },
    slogan: { type: String, default: 'A Little Luxury, Naturally Sweet.' },
    logoUrl: { type: String, default: '/brand/logo.svg' },
    faviconUrl: { type: String, default: '/brand/favicon.svg' },
    contactEmail: { type: String, default: 'concierge@darkpower.in' },
    contactPhone: { type: String, default: '+91 22 4890 2710' },
    supportHours: { type: String, default: 'Mon–Sat, 10:00 AM – 7:00 PM IST' },
    atelierAddress: {
      type: String,
      default: 'Surat, Gujarat, India',
    },
    gstNumber: { type: String, default: '' },
    legalEntityName: { type: String, default: 'Dark Power Chocolate' },
    invoicePrefix: { type: String, default: 'INV/DP' },
    invoiceFooterNote: {
      type: String,
      default: 'Homemade with care in Surat, Gujarat. Store in a cool, dry place between 16°C–20°C.',
    },
    currency: { type: String, default: 'INR' },
    timezone: { type: String, default: 'Asia/Kolkata' },

    codEnabled: { type: Boolean, default: false },
    codMaxOrderValue: { type: Number, default: 5000 },
    razorpayEnabled: { type: Boolean, default: true },
    razorpayMode: { type: String, enum: ['sandbox', 'live'], default: 'sandbox' },
    razorpayKeyIdDisplay: { type: String, default: '' },

    storefrontControls: {
      enableCustomerAuth: { type: Boolean, default: false },
      enableCart: { type: Boolean, default: false },
      whatsappOrderNumber: { type: String, default: '919800000000' },
    },

    shiprocketEnabled: { type: Boolean, default: true },
    shiprocketMode: { type: String, enum: ['sandbox', 'live'], default: 'sandbox' },
    originPincode: { type: String, default: '400001' },
    freeShippingThreshold: { type: Number, default: 1499 },
    standardShippingCharge: { type: Number, default: 99 },
    expressShippingCharge: { type: Number, default: 199 },
    gstRatePercent: { type: Number, default: 18 },
    pricesIncludeGst: { type: Boolean, default: false },
    cancellationWindowHours: { type: Number, default: 6 },
    returnWindowDays: { type: Number, default: 7 },

    emailNotificationsEnabled: { type: Boolean, default: true },
    smsNotificationsEnabled: { type: Boolean, default: true },
    adminAlertEmail: { type: String, default: 'operations@maisontamra.in' },

    announcementBar: {
      enabled: { type: Boolean, default: false },
      text: {
        type: String,
        default: 'Premium Chocolate-Covered Dates — Mango, Vanilla & Rose • Free Delivery Across India',
      },
      linkText: { type: String, default: 'Explore Products' },
      linkHref: { type: String, default: '/products' },
    },
    navigationMenu: {
      type: [
        {
          label: String,
          href: String,
          order: Number,
        },
      ],
      default: [
        { label: 'Home', href: '/', order: 1 },
        { label: 'Products', href: '/products', order: 2 },
        { label: 'About', href: '/about', order: 3 },
        { label: 'Feedback', href: '/feedback', order: 4 },
        { label: 'Contact', href: '/contact', order: 5 },
      ],
    },
    footer: {
      aboutText: {
        type: String,
        default:
          'Discover the rich taste of premium dates wrapped in delicious dark chocolate. Available in three delightful flavours — Mango, Vanilla, and Rose.',
      },
      copyrightText: {
        type: String,
        default: '© 2026 Dark Power Chocolate. All rights reserved.',
      },
      links: {
        type: [
          {
            label: String,
            href: String,
            group: { type: String, enum: ['shop', 'company', 'policies'] },
          },
        ],
        default: [
          { label: 'Home', href: '/', group: 'shop' },
          { label: 'Products', href: '/products', group: 'shop' },
          { label: 'Mango Chocolate Dates', href: '/products?flavour=mango', group: 'shop' },
          { label: 'Vanilla Chocolate Dates', href: '/products?flavour=vanilla', group: 'shop' },
          { label: 'Rose Chocolate Dates', href: '/products?flavour=rose', group: 'shop' },
          { label: 'About', href: '/about', group: 'company' },
          { label: 'Feedback', href: '/feedback', group: 'company' },
          { label: 'Contact', href: '/contact', group: 'company' },
          { label: 'Chocolate Care & Brand Policy', href: '/policies/brand-policy', group: 'policies' },
        ],
      },
    },
    socialLinks: {
      instagram: { type: String, default: '' },
      facebook: { type: String, default: '' },
      youtube: { type: String, default: '' },
      twitter: { type: String, default: '' },
      linkedin: { type: String, default: '' },
      whatsapp: { type: String, default: '' },
      pinterest: { type: String, default: '' },
    },
    testimonials: {
      type: [
        {
          name: String,
          city: String,
          quote: String,
          rating: Number,
          productName: String,
        },
      ],
      default: [],
    },
    instagramGallery: {
      type: [
        {
          imageUrl: String,
          caption: String,
          handle: String,
        },
      ],
      default: [
        {
          imageUrl: '/images/products/darkpower-vanilla.jpg',
          caption: 'Vanilla Chocolate Dates — Premium dates covered in rich dark chocolate with smooth vanilla flavour.',
          handle: '@darkpowerchocolates',
        },
        {
          imageUrl: '/images/products/darkpower-mango.jpg',
          caption: 'Mango Chocolate Dates — Premium dates coated in delicious dark chocolate with vibrant mango flavour.',
          handle: '@darkpowerchocolates',
        },
        {
          imageUrl: '/images/products/darkpower-rose-box.jpg',
          caption: 'Rose Chocolate Dates — Natural date sweetness paired with dark chocolate and fragrant rose flavour.',
          handle: '@darkpowerchocolates',
        },
        {
          imageUrl: '/images/hero/hero-tempering-craft.jpg',
          caption: 'Homemade chocolate-covered dates prepared in small batches in Surat, Gujarat.',
          handle: '@darkpowerchocolates',
        },
      ],
    },
    homepageSections: {
      showBestSellers: { type: Boolean, default: true },
      showCollections: { type: Boolean, default: true },
      showWhyChooseUs: { type: Boolean, default: true },
      showIngredients: { type: Boolean, default: true },
      showBrandStory: { type: Boolean, default: true },
      showHowWeStarted: { type: Boolean, default: true },
      showCraftsmanship: { type: Boolean, default: true },
      showGifting: { type: Boolean, default: true },
      showTestimonials: { type: Boolean, default: true },
      showInstagramGallery: { type: Boolean, default: true },
      showNewsletter: { type: Boolean, default: true },
      showContactCta: { type: Boolean, default: true },
      showFaqs: { type: Boolean, default: true },
    },
    editorialContent: {
      brandStoryHeading: {
        type: String,
        default: 'Started From Home With Passion & Belief',
      },
      brandStoryBody: {
        type: String,
        default:
          'Founded by Sanjaybhai Hapani in Surat, Gujarat, Dark Power began in mid-2024 as a small homemade dream—pairing carefully selected dates with rich chocolate across Mango, Vanilla, and Rose.',
      },
      howWeStartedHeading: {
        type: String,
        default: 'From a Small Home Setup to a Growing Brand',
      },
      howWeStartedBody: {
        type: String,
        default:
          'Leaving the comfort of Surat’s diamond industry to pursue entrepreneurship from home, Sanjaybhai personally crafts, tests, and presents every Dark Power batch with honest ingredients and care.',
      },
      craftsmanshipHeading: {
        type: String,
        default: 'Carefully Selected Dates & Rich Chocolate',
      },
      craftsmanshipBody: {
        type: String,
        default:
          'Every batch begins with quality dates, smooth chocolate, clean preparation, and thoughtful gift-ready presentation.',
      },
      giftingHeading: {
        type: String,
        default: 'Gift Boxes for Every Occasion',
      },
      giftingBody: {
        type: String,
        default:
          'Choose from 250g boxes (25 pieces each) across Mango, Vanilla, and Rose, or our 750g 3-box combo (75 pieces).',
      },
      giftingCtaLabel: {
        type: String,
        default: 'Explore Gifting Boxes',
      },
    },
    heroCarousel: {
      enabled: { type: Boolean, default: true },
      autoPlayMs: { type: Number, default: 4500 },
      animationStyle: {
        type: String,
        enum: ['kenburns', 'crossfade', 'slide'],
        default: 'kenburns',
      },
      carouselSize: {
        type: String,
        enum: ['compact', 'standard', 'grand'],
        default: 'standard',
      },
      backgroundOpacity: { type: Number, default: 0.16 },
      slides: {
        type: [
          {
            imageUrl: { type: String, required: true },
            mobileImageUrl: { type: String, default: '' },
            caption: { type: String, default: '' },
          },
        ],
        default: [
          {
            imageUrl: '/images/hero/hero-dates-chocolate.jpg',
            caption: 'Premium Dates Covered in Rich Dark Chocolate',
          },
          {
            imageUrl: '/images/hero/hero-trio-flavours.jpg',
            caption: 'Three Signature Flavours — Mango, Vanilla & Rose',
          },
          {
            imageUrl: '/images/hero/hero-tempering-craft.jpg',
            caption: 'Homemade Craftsmanship in Small Batches',
          },
          {
            imageUrl: '/images/hero/hero-royal-gifting.jpg',
            caption: 'Thoughtful Gift Boxes & Assortments',
          },
        ],
      },
    },
    tastingLookbook: {
      eyebrow: { type: String, default: 'Flavour Tasting Guide' },
      heading: { type: String, default: 'Three Signature Flavours' },
      subtitle: {
        type: String,
        default: 'Explore Mango Chocolate Dates, Vanilla Chocolate Dates, and Rose Chocolate Dates.',
      },
      marqueeEnabled: { type: Boolean, default: true },
      marqueeItems: {
        type: [
          {
            text: { type: String, required: true },
            tone: { type: String, enum: ['ivory', 'rose', 'gold'], default: 'ivory' },
          },
        ],
        default: [
          { text: 'Premium Chocolate-Covered Dates', tone: 'rose' },
          { text: 'Mango • Vanilla • Rose', tone: 'ivory' },
          { text: 'Homemade in Surat, Gujarat', tone: 'gold' },
          { text: 'Rich Dark Chocolate', tone: 'ivory' },
          { text: 'Thoughtful Everyday Gifting', tone: 'ivory' },
        ],
      },
      items: {
        type: [
          {
            key: { type: String, required: true },
            shortLabel: { type: String, required: true },
            label: { type: String, default: '' },
            chapter: { type: String, default: '' },
            headline: { type: String, required: true },
            productSlug: { type: String, default: 'mango-chocolate-dates' },
            image: { type: String, required: true },
            description: { type: String, default: '' },
            ctaLabel: { type: String, default: '' },
            specs: {
              type: [
                {
                  label: { type: String, default: '' },
                  value: { type: String, default: '' },
                },
              ],
              default: [],
            },
          },
        ],
        default: [
          {
            key: 'mango',
            shortLabel: 'Mango',
            label: 'Mango Flavour',
            chapter: 'Flavour I • Mango Chocolate Dates',
            headline: 'Mango Chocolate Dates',
            productSlug: 'mango-chocolate-dates',
            image: '/images/products/darkpower-mango.jpg',
            description:
              'Premium dates covered in rich dark chocolate with delicious mango flavour — pairing natural date sweetness with smooth mango notes.',
            ctaLabel: 'Discover Mango Chocolate Dates',
            specs: [
              { label: 'Product', value: 'Mango Chocolate Dates' },
              { label: 'Core Ingredients', value: 'Premium Dates, Dark Chocolate, Mango Flavour' },
              { label: 'Experience', value: 'Sweet, smooth, and satisfying chocolate bite' },
              { label: 'Storage', value: 'Store cool & dry (16°C–20°C)' },
            ],
          },
          {
            key: 'vanilla',
            shortLabel: 'Vanilla',
            label: 'Vanilla Flavour',
            chapter: 'Flavour II • Vanilla Chocolate Dates',
            headline: 'Vanilla Chocolate Dates',
            productSlug: 'vanilla-chocolate-dates',
            image: '/images/products/darkpower-vanilla.jpg',
            description:
              'Premium dates wrapped in delicious dark chocolate with gentle vanilla flavour for a classic, smooth chocolate treat.',
            ctaLabel: 'Discover Vanilla Chocolate Dates',
            specs: [
              { label: 'Product', value: 'Vanilla Chocolate Dates' },
              { label: 'Core Ingredients', value: 'Premium Dates, Dark Chocolate, Vanilla Flavour' },
              { label: 'Experience', value: 'Balanced date sweetness and rich dark chocolate' },
              { label: 'Storage', value: 'Store cool & dry (16°C–20°C)' },
            ],
          },
          {
            key: 'rose',
            shortLabel: 'Rose',
            label: 'Rose Flavour',
            chapter: 'Flavour III • Rose Chocolate Dates',
            headline: 'Rose Chocolate Dates',
            productSlug: 'rose-chocolate-dates',
            image: '/images/products/darkpower-rose-box.jpg',
            description:
              'Premium dates covered in smooth dark chocolate with delicate rose flavour, crafted for everyday cravings and gifting.',
            ctaLabel: 'Discover Rose Chocolate Dates',
            specs: [
              { label: 'Product', value: 'Rose Chocolate Dates' },
              { label: 'Core Ingredients', value: 'Premium Dates, Dark Chocolate, Rose Flavour' },
              { label: 'Experience', value: 'Floral rose notes with rich dark chocolate' },
              { label: 'Storage', value: 'Store cool & dry (16°C–20°C)' },
            ],
          },
        ],
      },
    },
    inquirySubjects: {
      type: [String],
      default: [
        'Order & Delivery Support',
        'Vanilla / Mango / Rose Flavour Inquiry',
        'Bulk Orders',
        'Corporate & Festive Gifting',
        'Press & Media',
      ],
    },
  },
  { timestamps: true }
);

export const WebsiteSettings = mongoose.model<IWebsiteSettings>(
  'WebsiteSettings',
  websiteSettingsSchema
);
