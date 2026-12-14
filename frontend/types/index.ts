export interface Category {
  _id: string;
  name: string;
  slug: string;
  description: string;
  image: string;
  imageAlt: string;
  displayOrder: number;
  isFeatured: boolean;
  isActive: boolean;
  seo?: {
    title?: string;
    description?: string;
    canonicalUrl?: string;
    ogImage?: string;
    noIndex?: boolean;
  };
}

export interface ProductVariant {
  _id: string;
  product: string;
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
}

export interface Product {
  _id: string;
  name: string;
  slug: string;
  flavour?: 'mango' | 'vanilla' | 'rose' | 'assorted';
  shortDescription: string;
  description: string;
  category: Category | string;
  chocolateType: 'dark' | 'milk' | 'white' | 'ruby' | 'assorted';
  dateVariety: string;
  cacaoPercentage?: number;
  images: Array<{ url: string; alt: string; isPrimary: boolean }>;
  ingredients: string[];
  allergens: string[];
  highlights: string[];
  specifications?: Array<{ label: string; value: string }>;
  nutrition: {
    servingSize: string;
    energyKcal: number;
    proteinG: number;
    carbohydratesG: number;
    naturalSugarsG: number;
    addedSugarG: number;
    dietaryFiberG: number;
    totalFatG: number;
  };
  faqs: Array<{ question: string; answer: string }>;
  basePrice: number;
  discountPrice?: number;
  isFeatured: boolean;
  isBestSeller: boolean;
  status: 'draft' | 'published';
  averageRating: number;
  reviewCount: number;
  salesCount: number;
  shelfLifeDays: number;
  variants: ProductVariant[];
  seo?: {
    title?: string;
    description?: string;
    canonicalUrl?: string;
    ogImage?: string;
    noIndex?: boolean;
    keywords?: string[];
  };
}

export interface Review {
  _id: string;
  product:
    | string
    | {
        _id: string;
        name: string;
        slug: string;
        flavour?: string;
        images?: Array<{ url: string; alt: string; isPrimary: boolean }>;
      };
  authorName: string;
  city?: string;
  rating: number;
  title: string;
  comment: string;
  isVerifiedPurchase: boolean;
  createdAt: string;
}

export interface Banner {
  _id: string;
  title: string;
  subtitle: string;
  ctaLabel: string;
  ctaHref: string;
  secondaryCtaLabel?: string;
  secondaryCtaHref?: string;
  imageUrl: string;
  imageAlt: string;
  placement: 'hero' | 'promo' | 'collection';
  isActive: boolean;
}

export interface FAQ {
  _id: string;
  question: string;
  answer: string;
  category: string;
  showOnHome: boolean;
}

export interface TastingLookbookSpec {
  label: string;
  value: string;
}

export interface TastingLookbookItem {
  key: string;
  shortLabel: string;
  label: string;
  chapter: string;
  headline: string;
  productSlug: string;
  image: string;
  description: string;
  ctaLabel?: string;
  specs: TastingLookbookSpec[];
}

export interface MarqueeItem {
  text: string;
  tone?: 'ivory' | 'rose' | 'gold';
}

export interface TastingLookbookConfig {
  eyebrow: string;
  heading: string;
  subtitle: string;
  marqueeEnabled?: boolean;
  marqueeItems?: MarqueeItem[];
  items: TastingLookbookItem[];
}

export interface WebsiteSettings {
  brandName: string;
  slogan: string;
  logoUrl: string;
  faviconUrl: string;
  contactEmail: string;
  contactPhone: string;
  supportHours: string;
  atelierAddress: string;
  gstNumber: string;
  legalEntityName?: string;
  invoicePrefix?: string;
  invoiceFooterNote?: string;
  originPincode?: string;
  adminAlertEmail?: string;
  emailNotificationsEnabled?: boolean;
  smsNotificationsEnabled?: boolean;
  pricesIncludeGst?: boolean;
  codEnabled: boolean;
  codMaxOrderValue: number;
  razorpayEnabled: boolean;
  razorpayMode: 'sandbox' | 'live';
  shiprocketEnabled: boolean;
  shiprocketMode: 'sandbox' | 'live';
  storefrontControls?: {
    enableCustomerAuth: boolean;
    enableCart: boolean;
    whatsappOrderNumber?: string;
  };
  freeShippingThreshold: number;
  standardShippingCharge: number;
  expressShippingCharge: number;
  gstRatePercent: number;
  announcementBar: {
    enabled: boolean;
    text: string;
    linkText?: string;
    linkHref?: string;
  };
  navigationMenu: Array<{ label: string; href: string; order: number }>;
  footer: {
    aboutText: string;
    copyrightText: string;
    links: Array<{ label: string; href: string; group: 'shop' | 'company' | 'policies' }>;
  };
  socialLinks: Record<string, string>;
  testimonials: Array<{
    name: string;
    city: string;
    quote: string;
    rating: number;
    productName?: string;
  }>;
  instagramGallery: Array<{ imageUrl: string; caption: string; handle: string }>;
  homepageSections: Record<string, boolean>;
  editorialContent?: {
    brandStoryHeading?: string;
    brandStoryBody?: string;
    howWeStartedHeading?: string;
    howWeStartedBody?: string;
    craftsmanshipHeading?: string;
    craftsmanshipBody?: string;
    giftingHeading?: string;
    giftingBody?: string;
    giftingCtaLabel?: string;
  };
  heroCarousel?: {
    enabled: boolean;
    autoPlayMs: number;
    animationStyle: 'kenburns' | 'crossfade' | 'slide';
    carouselSize?: 'compact' | 'standard' | 'grand';
    backgroundOpacity: number;
    slides: Array<{
      _id?: string;
      imageUrl: string;
      mobileImageUrl?: string;
      caption?: string;
    }>;
  };
  tastingLookbook?: TastingLookbookConfig;
  inquirySubjects?: string[];
}

export interface CmsPageSection {
  key?: string;
  heading: string;
  body: string;
  image?: string;
}

export interface CmsTimelineItem {
  year: string;
  title: string;
  description: string;
}

export interface CmsPageData {
  _id?: string;
  slug: string;
  title: string;
  subtitle?: string;
  content: string;
  heroImage?: string;
  sections?: CmsPageSection[];
  timeline?: CmsTimelineItem[];
  seo?: {
    title?: string;
    description?: string;
    canonicalUrl?: string;
    ogImage?: string;
    noIndex?: boolean;
  };
}

export interface SEOSettings {
  siteTitleTemplate: string;
  homepageTitle: string;
  homepageDescription: string;
  homepageKeywords: string[];
  canonicalBaseUrl: string;
  defaultOgImage: string;
  twitterHandle: string;
  robotsAllowAll: boolean;
  enableOrganizationSchema: boolean;
  enableWebsiteSchema: boolean;
  enableProductSchema: boolean;
  enableReviewSchema: boolean;
  googleAnalyticsId?: string;
  googleTagManagerId?: string;
  googleSearchConsoleVerification?: string;
  metaPixelId?: string;
}

export interface PricedCartItem {
  productId: string;
  variantId: string;
  productName: string;
  productSlug: string;
  productImage: string;
  variantLabel: string;
  sku: string;
  weightGrams: number;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
  stock: number;
  giftMessage?: string;
}

export interface PricingSummary {
  items: PricedCartItem[];
  totalWeightKg: number;
  subtotal: number;
  discount: number;
  couponCode?: string;
  shippingCharge: number;
  taxRatePercent: number;
  taxAmount: number;
  totalAmount: number;
}

export interface UserProfile {
  id: string;
  _id?: string;
  name: string;
  email: string;
  phone?: string;
  avatar?: string;
}

export interface Address {
  _id: string;
  fullName: string;
  mobile: string;
  pincode: string;
  state: string;
  city: string;
  houseNumber: string;
  street: string;
  landmark?: string;
  addressType: 'Home' | 'Work' | 'Gift' | 'Other';
  isDefault: boolean;
}
