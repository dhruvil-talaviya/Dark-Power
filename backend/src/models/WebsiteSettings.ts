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
      default: 'Atelier 14, Kala Ghoda Heritage Precinct, Fort, Mumbai 400001, Maharashtra',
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
        default: 'Complimentary Insulated Pan-India Delivery on Orders Above ₹1,499 • Use DARKPOWER10',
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
          'Dark Power pairs hand-harvested Royal Medjool dates with single-origin Belgian couverture chocolate in three signature flavors—Vanilla, Mango, and Rose—crafted without refined sugar.',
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
      instagram: { type: String, default: 'https://instagram.com/darkpowerchocolates' },
      facebook: { type: String, default: 'https://facebook.com/darkpowerchocolates' },
      youtube: { type: String, default: 'https://youtube.com/@darkpowerchocolates' },
      twitter: { type: String, default: 'https://x.com/darkpowerchoco' },
      linkedin: { type: String, default: 'https://linkedin.com/company/darkpowerchocolates' },
      whatsapp: { type: String, default: 'https://wa.me/919800000000' },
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
          caption: 'Dark Power Rose — Kannauj Damask rose petals meet roasted pistachios & silky couverture.',
          handle: '@darkpowerchocolates',
        },
        {
          imageUrl: '/images/story/cacao-craftsmanship.jpg',
          caption: 'Tempered on marble slabs in small morning batches at our Fort atelier.',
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
        default: 'An Atelier Devoted to the Art of Chocolate-Coated Dates',
      },
      brandStoryBody: {
        type: String,
        default:
          'Dark Power began with a pursuit of balance—pairing velvet Medjool dates with finely tempered chocolate and delicate botanicals. Every box is composed to feel effortless at a quiet evening table or an unforgettable celebration.',
      },
      howWeStartedHeading: {
        type: String,
        default: 'From One Copper Tempering Bowl to Three Signature Flavours',
      },
      howWeStartedBody: {
        type: String,
        default:
          'What started as weekend tastings among family in Mumbai quickly revealed how extraordinary whole dates taste when paired with pure couverture instead of heavy sugar syrups. We refined three signature expressions—Mango, Vanilla, and Rose—and built our dedicated chocolaterie around them.',
      },
      craftsmanshipHeading: {
        type: String,
        default: 'Small-Batch Tempering & Hand-Selected Harvests',
      },
      craftsmanshipBody: {
        type: String,
        default:
          'Each date is graded by hand, pitted individually, filled with slow-prepared centres, and enrobed in marble-tempered couverture. Insulated packaging protects the satin snap and aroma on every journey across India.',
      },
      giftingHeading: {
        type: String,
        default: 'Curated Boxes for Thoughtful Gifting',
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
            caption: 'Bespoke Gifting & Presentation Boxes',
          },
        ],
      },
    },
    inquirySubjects: {
      type: [String],
      default: [
        'Order & Delivery Concierge',
        'Vanilla / Mango / Rose Tasting Inquiry',
        'Bulk Tasting Orders',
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
