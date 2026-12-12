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
      default: 'Fort, Mumbai 400001, Maharashtra',
    },
    gstNumber: { type: String, default: '27AABCD8942K1Z5' },
    legalEntityName: { type: String, default: 'Dark Power Confectionery Pvt. Ltd.' },
    invoicePrefix: { type: String, default: 'INV/DP' },
    invoiceFooterNote: {
      type: String,
      default: 'Crafted in small batches in Mumbai. Store in a cool, dry place between 16°C–20°C.',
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
        default: 'Free Chilled All-India Delivery on Orders Above ₹1,499 • Use DARKPOWER10',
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
          'Dark Power pairs hand-selected Royal Medjool dates with rich Belgian chocolate in three signature flavours—Vanilla, Mango, and Rose—crafted without refined sugar.',
      },
      copyrightText: {
        type: String,
        default: '© 2026 Dark Power Confectionery Pvt. Ltd. All rights reserved.',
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
      default: [
        {
          name: 'Ananya Deshmukh',
          city: 'Mumbai',
          quote:
            'Dark Power Vanilla tastes like a fine Belgian truffle without the heavy sugar crash. Rich Medjool sweetness balanced by pure dark cacao.',
          rating: 5,
          productName: 'Dark Power Vanilla',
        },
        {
          name: 'Rohan Malhotra',
          city: 'New Delhi',
          quote:
            'Dark Power Mango arrived chilled in insulated packaging even in peak heat. The Alphonso mango caramel center inside the date is extraordinary.',
          rating: 5,
          productName: 'Dark Power Mango',
        },
        {
          name: 'Meera Krishnan',
          city: 'Bengaluru',
          quote:
            'Dark Power Rose is effortlessly elegant—fragrant Damask rose petals, pistachios, and zero refined sugar.',
          rating: 5,
          productName: 'Dark Power Rose',
        },
      ],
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
          caption: 'Dark Power Vanilla — Madagascar bourbon vanilla bean cream inside Royal Medjool dates.',
          handle: '@darkpowerchocolates',
        },
        {
          imageUrl: '/images/products/darkpower-mango.jpg',
          caption: 'Dark Power Mango — Ratnagiri Alphonso mango core wrapped in 72% Belgian dark chocolate.',
          handle: '@darkpowerchocolates',
        },
        {
          imageUrl: '/images/products/rose-pistachio-dates.jpg',
          caption: 'Dark Power Rose — Kannauj Damask rose petals meet roasted pistachios & silky chocolate.',
          handle: '@darkpowerchocolates',
        },
        {
          imageUrl: '/images/story/cacao-craftsmanship.jpg',
          caption: 'Tempered on marble slabs in small morning batches at our Mumbai kitchen.',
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
        default: 'Dedicated to Crafting Chocolate-Coated Dates',
      },
      brandStoryBody: {
        type: String,
        default:
          'Dark Power began with a simple idea—pairing soft Medjool dates with smooth tempered chocolate and natural flavours. Every box is made to feel special at a quiet evening table or family celebration.',
      },
      howWeStartedHeading: {
        type: String,
        default: 'From One Copper Tempering Bowl to Three Signature Flavours',
      },
      howWeStartedBody: {
        type: String,
        default:
          'What started as weekend tastings among family in Mumbai quickly showed how delicious whole dates taste when paired with pure chocolate instead of heavy sugar syrups. We perfected three signature flavours—Mango, Vanilla, and Rose—and built our dedicated kitchen around them.',
      },
      craftsmanshipHeading: {
        type: String,
        default: 'Small-Batch Tempering & Hand-Selected Harvests',
      },
      craftsmanshipBody: {
        type: String,
        default:
          'Each date is graded by hand, pitted individually, filled with slow-prepared centres, and dipped in marble-tempered chocolate. Chilled packaging protects the crisp finish and aroma on every delivery across All India.',
      },
      giftingHeading: {
        type: String,
        default: 'Gift Boxes for Every Occasion',
      },
      giftingBody: {
        type: String,
        default:
          'Choose from 180g Tasting Boxes, 360g Signature Boxes, and 720g Grand Presentation Boxes across Mango, Vanilla, and Rose—finished with gold-foil detailing and personalized message cards.',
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
            caption: 'Hand-Pitted Royal Medjool Chocolate Dates',
          },
          {
            imageUrl: '/images/hero/hero-trio-flavours.jpg',
            caption: 'Three Signature Flavours — Mango, Vanilla & Rose',
          },
          {
            imageUrl: '/images/hero/hero-tempering-craft.jpg',
            caption: 'Small-Batch Marble Tempering Craftsmanship',
          },
          {
            imageUrl: '/images/hero/hero-royal-gifting.jpg',
            caption: 'Custom Gift Boxes & Hampers',
          },
        ],
      },
    },
    tastingLookbook: {
      eyebrow: { type: String, default: 'Flavour Tasting Guide' },
      heading: { type: String, default: 'Crafted Layer by Layer' },
      subtitle: {
        type: String,
        default: 'Select a flavour to explore its ingredients and chocolate layers.',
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
          { text: 'Small-Batch Marble Tempered', tone: 'rose' },
          { text: 'Hand-Pitted Royal Medjool Dates', tone: 'ivory' },
          { text: 'Zero Refined Sugar Added', tone: 'gold' },
          { text: 'Mango • Vanilla • Rose', tone: 'ivory' },
          { text: 'Chilled All-India Delivery', tone: 'ivory' },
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
            label: 'Alphonso Mango',
            chapter: 'Flavour I • Ratnagiri Harvest',
            headline: 'Alphonso Mango & Dark Chocolate',
            productSlug: 'mango-chocolate-dates',
            image: '/images/products/darkpower-mango.jpg',
            description:
              'Sun-ripened Ratnagiri Alphonso mango cream folded into hand-pitted Royal Medjool dates and finished beneath a satin dark chocolate coat.',
            ctaLabel: 'Discover Alphonso Mango',
            specs: [
              { label: 'Outer Shell', value: 'Single-origin marble-tempered dark chocolate' },
              { label: 'Fruit Heart', value: 'Whole hand-pitted Royal Medjool date' },
              { label: 'Signature Filling', value: 'Silky Alphonso mango ganache, zero sugar syrup' },
              { label: 'Serving & Boxes', value: 'Serve cool (16°C–20°C) • 180g, 360g & 720g' },
            ],
          },
          {
            key: 'vanilla',
            shortLabel: 'Vanilla',
            label: 'Ivory Vanilla',
            chapter: 'Flavour II • Madagascar Bourbon',
            headline: 'Vanilla Bean & Roasted Almond Praline',
            productSlug: 'vanilla-chocolate-dates',
            image: '/images/products/darkpower-vanilla.jpg',
            description:
              'Fragrant Madagascar vanilla bean cream and slow-roasted almond praline tucked inside tender Medjool dates, cloaked in smooth chocolate.',
            ctaLabel: 'Discover Ivory Vanilla',
            specs: [
              { label: 'Outer Shell', value: 'Silky chocolate with signature white drizzle' },
              { label: 'Fruit Heart', value: 'Whole hand-pitted Royal Medjool date' },
              { label: 'Signature Filling', value: 'Vanilla bean cremeux & crushed roasted almonds' },
              { label: 'Serving & Boxes', value: 'Pair with espresso • 180g, 360g & 720g' },
            ],
          },
          {
            key: 'rose',
            shortLabel: 'Rose',
            label: 'Damask Rose',
            chapter: 'Flavour III • Kannauj Floral',
            headline: 'Damask Rose & Green Pistachio',
            productSlug: 'rose-chocolate-dates',
            image: '/images/products/rose-pistachio-dates.jpg',
            description:
              'Aromatic Damask rose ganache and crisp roasted pistachios wrapped in plump Medjool dates and crowned with dried rose petals.',
            ctaLabel: 'Discover Damask Rose',
            specs: [
              { label: 'Outer Shell', value: 'Silky chocolate topped with crimson rose petals' },
              { label: 'Fruit Heart', value: 'Whole hand-pitted Royal Medjool date' },
              { label: 'Signature Filling', value: 'Kannauj rose cream & roasted green pistachios' },
              { label: 'Serving & Boxes', value: 'Festive & hospitality gifting • 180g, 360g & 720g' },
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
