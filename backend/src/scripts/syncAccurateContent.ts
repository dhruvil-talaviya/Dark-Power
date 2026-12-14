import { connectDatabase, disconnectDatabase } from '../config/database';
import {
  Banner,
  Category,
  Page,
  Product,
  ProductVariant,
  Review,
  SEOSettings,
  WebsiteSettings,
} from '../models';
import { invalidateBootstrapCache } from '../utils/bootstrapCache';

const PRODUCT_UPDATES: Array<{
  slug: string;
  shortDescription: string;
  description: string;
  ingredients: string[];
  highlights: string[];
  specifications: Array<{ label: string; value: string }>;
  seo: { title: string; description: string; keywords: string[]; noIndex: boolean };
  altText: string;
  faqQuestion: string;
  faqAnswer: string;
}> = [
  {
    slug: 'mango-chocolate-dates',
    shortDescription:
      'Premium dates wrapped in rich dark chocolate with a smooth mango flavour for a sweet, satisfying bite.',
    description:
      'Discover the rich taste of premium dates covered in delicious dark chocolate and layered with mango flavour. Carefully prepared for a smooth and enjoyable chocolate experience, it brings together natural date sweetness and vibrant mango notes for everyday moments and thoughtful gifting.',
    ingredients: ['Premium Dates', 'Dark Chocolate', 'Mango Flavour'],
    highlights: ['Mango Flavour', 'Premium Dates', 'Rich Dark Chocolate'],
    specifications: [
      { label: 'Flavour', value: 'Mango' },
      { label: 'Box Size', value: '250g (25 Pieces)' },
      { label: 'Ingredients Base', value: 'Premium Dates & Dark Chocolate' },
      { label: 'Storage', value: 'Keep cool & dry (16°C–20°C)' },
    ],
    seo: {
      title: 'Mango Chocolate Dates | Dark Power Chocolate',
      description:
        'Discover Mango Chocolate Dates — premium dates covered in rich dark chocolate with delicious mango flavour.',
      keywords: ['Mango Chocolate Dates', 'Dark Power Chocolate', 'chocolate covered dates'],
      noIndex: false,
    },
    altText: 'Dark Power Mango Chocolate Dates',
    faqQuestion: 'How should Mango Chocolate Dates be stored?',
    faqAnswer: 'Keep in a cool, dry place between 16°C and 20°C away from direct sunlight.',
  },
  {
    slug: 'vanilla-chocolate-dates',
    shortDescription:
      'Premium dates wrapped in rich dark chocolate with a smooth vanilla flavour for a sweet, satisfying bite.',
    description:
      'Enjoy the smooth combination of premium dates covered in rich dark chocolate with delicate vanilla flavour. Carefully prepared for a delightful balance of natural date sweetness and classic chocolate richness — a thoughtful treat for everyday moments and special occasions.',
    ingredients: ['Premium Dates', 'Dark Chocolate', 'Vanilla Flavour'],
    highlights: ['Vanilla Flavour', 'Premium Dates', 'Rich Dark Chocolate'],
    specifications: [
      { label: 'Flavour', value: 'Vanilla' },
      { label: 'Box Size', value: '250g (25 Pieces)' },
      { label: 'Ingredients Base', value: 'Premium Dates & Dark Chocolate' },
      { label: 'Storage', value: 'Keep cool & dry (16°C–20°C)' },
    ],
    seo: {
      title: 'Vanilla Chocolate Dates | Dark Power Chocolate',
      description:
        'Discover Vanilla Chocolate Dates — premium dates covered in rich dark chocolate with smooth vanilla flavour.',
      keywords: ['Vanilla Chocolate Dates', 'Dark Power Chocolate', 'chocolate covered dates'],
      noIndex: false,
    },
    altText: 'Dark Power Vanilla Chocolate Dates',
    faqQuestion: 'How should Vanilla Chocolate Dates be stored?',
    faqAnswer: 'Store in a cool, dry place between 16°C and 20°C away from direct sunlight.',
  },
  {
    slug: 'rose-chocolate-dates',
    shortDescription:
      'Premium dates wrapped in rich dark chocolate with a fragrant rose flavour for an elegant, enjoyable bite.',
    description:
      'Savour premium dates covered in delicious dark chocolate with gentle rose flavour. Bringing together the natural sweetness of dates and smooth dark chocolate richness, each piece makes a memorable treat for everyday cravings and gifting.',
    ingredients: ['Premium Dates', 'Dark Chocolate', 'Rose Flavour'],
    highlights: ['Rose Flavour', 'Premium Dates', 'Rich Dark Chocolate'],
    specifications: [
      { label: 'Flavour', value: 'Rose' },
      { label: 'Box Size', value: '250g (25 Pieces)' },
      { label: 'Ingredients Base', value: 'Premium Dates & Dark Chocolate' },
      { label: 'Storage', value: 'Keep cool & dry (16°C–20°C)' },
    ],
    seo: {
      title: 'Rose Chocolate Dates | Dark Power Chocolate',
      description:
        'Discover Rose Chocolate Dates — premium dates covered in rich dark chocolate with fragrant rose flavour.',
      keywords: ['Rose Chocolate Dates', 'Dark Power Chocolate', 'chocolate covered dates'],
      noIndex: false,
    },
    altText: 'Dark Power Rose Chocolate Dates',
    faqQuestion: 'Is Rose Chocolate Dates suitable for gifting?',
    faqAnswer: 'Yes, Rose Chocolate Dates make a thoughtful gift for celebrations and special occasions.',
  },
  {
    slug: 'combo-of-all-three-flavors',
    shortDescription:
      'All three signature flavours — Mango Chocolate Dates, Vanilla Chocolate Dates, and Rose Chocolate Dates — in one box.',
    description:
      'Discover the rich taste of premium dates wrapped in delicious dark chocolate across all three signature flavours — Mango Chocolate Dates, Vanilla Chocolate Dates, and Rose Chocolate Dates. Ideal for sharing with family or thoughtful gifting.',
    ingredients: [
      'Premium Dates',
      'Dark Chocolate',
      'Mango Flavour',
      'Vanilla Flavour',
      'Rose Flavour',
    ],
    highlights: ['Mango, Vanilla & Rose', 'Premium Dates', 'Rich Dark Chocolate'],
    specifications: [
      { label: 'Flavours Included', value: 'Mango, Vanilla & Rose' },
      { label: 'Box Size', value: '3 Boxes • 750g (75 Pieces)' },
      { label: 'Ingredients Base', value: 'Premium Dates & Dark Chocolate' },
      { label: 'Storage', value: 'Keep cool & dry (16°C–20°C)' },
    ],
    seo: {
      title: 'Combo of All Three Flavours | Dark Power Chocolate',
      description:
        'Discover Mango Chocolate Dates, Vanilla Chocolate Dates, and Rose Chocolate Dates together in one assorted box.',
      keywords: ['Dark Power Combos', 'Mango Vanilla Rose Chocolate Dates'],
      noIndex: false,
    },
    altText: 'Dark Power Combo of All Three Flavours',
    faqQuestion: 'How should Dark Power Combo boxes be stored?',
    faqAnswer: 'Store in a cool, dry place between 16°C and 20°C away from direct sunlight.',
  },
];

async function runSync() {
  await connectDatabase();

  // 1. Update products without touching prices, variants, SKUs, or stock
  for (const item of PRODUCT_UPDATES) {
    const existing = await Product.findOne({ slug: item.slug });
    if (!existing) continue;

    existing.shortDescription = item.shortDescription;
    existing.description = item.description;
    existing.chocolateType = 'dark';
    existing.dateVariety = 'Premium Dates';
    existing.cacaoPercentage = undefined;
    existing.ingredients = item.ingredients;
    existing.allergens = [];
    existing.highlights = item.highlights;
    existing.specifications = item.specifications;
    existing.seo = item.seo;
    existing.faqs = [{ question: item.faqQuestion, answer: item.faqAnswer }];
    if (Array.isArray(existing.images)) {
      existing.images = existing.images.map((img, idx) => ({
        url: img.url,
        alt: idx === 0 ? `${item.altText} box` : item.altText,
        isPrimary: Boolean(img.isPrimary),
      }));
    }
    await existing.save();

    // Fix weightGrams, piecesCount & box label on variants without altering SKU, price, or stock
    if (item.slug === 'combo-of-all-three-flavors') {
      await ProductVariant.updateMany(
        { product: existing._id },
        {
          $set: {
            label: '3 Boxes Combo • 750g (75 Pcs)',
            weightGrams: 750,
            piecesCount: 75,
          },
        }
      );
    } else {
      await ProductVariant.updateMany(
        { product: existing._id },
        {
          $set: {
            label: '250g Box (25 Pcs)',
            weightGrams: 250,
            piecesCount: 25,
          },
        }
      );
    }
  }

  // 2. Update Categories
  await Promise.all([
    Category.findOneAndUpdate(
      { slug: 'mango' },
      {
        $set: {
          name: 'Mango Chocolate Dates',
          description: 'Premium dates covered in rich dark chocolate with delicious mango flavour.',
          imageAlt: 'Mango Chocolate Dates Collection',
        },
      }
    ),
    Category.findOneAndUpdate(
      { slug: 'vanilla' },
      {
        $set: {
          name: 'Vanilla Chocolate Dates',
          description: 'Premium dates wrapped in rich dark chocolate with smooth vanilla flavour.',
          imageAlt: 'Vanilla Chocolate Dates Collection',
        },
      }
    ),
    Category.findOneAndUpdate(
      { slug: 'rose' },
      {
        $set: {
          name: 'Rose Chocolate Dates',
          description: 'Premium dates covered in delicious dark chocolate with fragrant rose flavour.',
          imageAlt: 'Rose Chocolate Dates Collection',
        },
      }
    ),
  ]);

  // 3. Update SEO Settings copy cleanly (preserving tracking IDs & custom redirects)
  await SEOSettings.findOneAndUpdate(
    { key: 'global' },
    {
      $set: {
        canonicalBaseUrl: 'https://www.darkpowerchocolate.com',
        homepageDescription:
          'Discover the rich taste of premium dates wrapped in delicious dark chocolate. Available in three delightful flavours — Mango, Vanilla, and Rose.',
        homepageKeywords: [
          'Dark Power chocolate',
          'Dark Power dates chocolate',
          'chocolate covered dates',
          'Mango Chocolate Dates',
          'Vanilla Chocolate Dates',
          'Rose Chocolate Dates',
          'premium dates chocolate India',
        ],
      },
    }
  );

  // 4. Update WebsiteSettings legacy defaults cleanly (preserving shipping, Razorpay, Shiprocket, socialLinks, phone, email, address)
  await WebsiteSettings.findOneAndUpdate(
    { key: 'global' },
    {
      $set: {
        legalEntityName: 'Dark Power Chocolate',
        invoiceFooterNote:
          'Homemade in Surat, Gujarat. Store in a cool, dry place between 16°C–20°C.',
        'announcementBar.text':
          'Premium Chocolate-Covered Dates — Mango, Vanilla & Rose • Free Delivery Across India',
        'footer.copyrightText': '© 2026 Dark Power Chocolate. All rights reserved.',
        'editorialContent.giftingBody':
          'Thoughtfully packed boxes of Mango Chocolate Dates, Vanilla Chocolate Dates, and Rose Chocolate Dates — made for sharing and special occasions.',
        testimonials: [],
        instagramGallery: [
          {
            imageUrl: '/images/products/darkpower-vanilla.jpg',
            caption:
              'Vanilla Chocolate Dates — Premium dates covered in rich dark chocolate with smooth vanilla flavour.',
            handle: '@darkpowerchocolates',
          },
          {
            imageUrl: '/images/products/darkpower-mango.jpg',
            caption:
              'Mango Chocolate Dates — Premium dates coated in delicious dark chocolate with vibrant mango flavour.',
            handle: '@darkpowerchocolates',
          },
          {
            imageUrl: '/images/products/darkpower-rose-box.jpg',
            caption:
              'Rose Chocolate Dates — Natural date sweetness paired with dark chocolate and fragrant rose flavour.',
            handle: '@darkpowerchocolates',
          },
          {
            imageUrl: '/images/hero/hero-tempering-craft.jpg',
            caption:
              'Homemade chocolate-covered dates prepared in small batches in Surat, Gujarat.',
            handle: '@darkpowerchocolates',
          },
        ],
        'tastingLookbook.eyebrow': 'Flavour Tasting Guide',
        'tastingLookbook.heading': 'Three Signature Flavours',
        'tastingLookbook.subtitle':
          'Explore Mango Chocolate Dates, Vanilla Chocolate Dates, and Rose Chocolate Dates.',
        'tastingLookbook.marqueeItems': [
          { text: 'Premium Chocolate-Covered Dates', tone: 'rose' },
          { text: 'Mango • Vanilla • Rose', tone: 'ivory' },
          { text: 'Homemade in Surat, Gujarat', tone: 'gold' },
          { text: 'Rich Dark Chocolate', tone: 'ivory' },
          { text: 'Thoughtful Everyday Gifting', tone: 'ivory' },
        ],
        'tastingLookbook.items': [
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
    }
  );

  // 5. Update seeded Hero Banner if still holding legacy couverture/Medjool subtitle
  await Banner.updateMany(
    { placement: 'hero' },
    {
      $set: {
        title: 'Premium Chocolate-Covered Dates in Three Signature Flavours.',
        subtitle:
          'Discover the rich taste of premium dates wrapped in delicious dark chocolate. Available in three delightful flavours — Mango, Vanilla, and Rose — each creation brings together the natural sweetness of dates and the indulgent richness of chocolate.',
        imageAlt: 'Dark Power Chocolate-Covered Dates',
      },
    }
  );

  // 6. Update About, Ingredients, and Process CMS pages (leaving user's custom brand-policy intact)
  await Page.findOneAndUpdate(
    { slug: 'about' },
    {
      $set: {
        title: 'About Dark Power',
        subtitle:
          'An Indian homemade premium chocolate-covered dates brand, founded by Sanjaybhai Hapani in Surat, Gujarat.',
        heroImage: '/images/hero/hero-tempering-craft.jpg',
        content:
          'Dark Power is not just a chocolate brand. It is the journey of one person who decided to turn his dream into his own business, starting from home with dedication, passion, and a belief in creating something special.',
        sections: [
          {
            key: 'our_story',
            heading: 'Our Story',
            image: '/images/hero/hero-dates-chocolate.jpg',
            body: 'Dark Power began with a heartfelt idea in Surat, Gujarat: bringing together the natural sweetness of carefully selected dates and the smooth richness of good chocolate. Made in small homemade batches rather than a large factory, every box reflects personal attention, honest taste, and pride in crafting something people genuinely enjoy sharing with their families.',
          },
          {
            key: 'founder_story',
            heading: 'The Founder Behind Dark Power',
            body: 'Behind Dark Power is Sanjaybhai Hapani, an entrepreneur from Surat, Gujarat. Before starting this brand, Sanjaybhai worked in Surat’s diamond industry. Even though he had a good job and a stable professional life, he always carried a quiet desire to build something of his own. Around mid-2024, he chose courage over comfort and began experimenting with chocolate-covered dates from his own home.',
          },
          {
            key: 'home_setup_growth',
            heading: 'From a Small Home Setup to a Growing Brand',
            image: '/images/hero/hero-trio-flavours.jpg',
            body: 'Dark Power started at home with a modest setup, carefully chosen dates, good chocolate, and relentless patience. Batch after batch, Sanjaybhai tested flavour balance, texture, and packaging himself—turning a small home experiment into a growing brand.',
          },
          {
            key: 'our_craftsmanship',
            heading: 'Our Craftsmanship',
            image: '/images/hero/hero-royal-gifting.jpg',
            body: 'Great taste comes from respecting simple fundamentals. We focus on carefully selected dates, quality chocolate, clean home-based preparation, and neat presentation that feels worthy of gifting.',
          },
          {
            key: 'our_mission',
            heading: 'Our Mission',
            body: 'Our mission is to make premium chocolate-covered dates accessible to people who appreciate quality, taste, and thoughtful gifting.',
          },
          {
            key: 'our_vision',
            heading: 'Our Vision',
            body: 'To grow Dark Power into a recognised Indian premium chocolate-date brand through quality products, customer trust, and consistent innovation.',
          },
        ],
        timeline: [
          {
            year: 'Mid-2024',
            title: 'The Idea of Starting a Chocolate-Date Business',
            description:
              'While working in Surat’s diamond industry, Sanjaybhai Hapani decided to follow his dream of building a brand of his own around chocolate-covered dates.',
          },
          {
            year: '2024',
            title: 'Initial Home-Based Manufacturing & Experimentation',
            description:
              'Started small from home with carefully selected dates and quality chocolate, testing recipes, preparation methods, and taste combinations by hand.',
          },
          {
            year: '2025',
            title: 'Product Development, Marketing & Customer Relationships',
            description:
              'Refined product quality and box presentation while introducing Dark Power directly to customers and building trust through honest taste.',
          },
          {
            year: '2026',
            title: 'Business Seminars, Startup Events & Brand Growth',
            description:
              'Actively participating in business seminars, startup events, networking, and online marketing to bring Dark Power to more homes across India.',
          },
        ],
      },
    }
  );

  await Page.findOneAndUpdate(
    { slug: 'ingredients' },
    {
      $set: {
        title: 'Our Ingredients',
        subtitle: 'Premium dates, rich dark chocolate, and Mango, Vanilla & Rose flavours.',
        heroImage: '/images/hero/hero-trio-flavours.jpg',
        content:
          'Discover the rich taste of premium dates wrapped in delicious dark chocolate across our three delightful flavours — Mango Chocolate Dates, Vanilla Chocolate Dates, and Rose Chocolate Dates.',
      },
    }
  );

  await Page.findOneAndUpdate(
    { slug: 'process' },
    {
      $set: {
        title: 'Our Craftsmanship & Process',
        subtitle: 'Homemade preparation with attention to quality and presentation.',
        heroImage: '/images/hero/hero-tempering-craft.jpg',
        content:
          'Carefully selected dates, smooth dark chocolate coating, Mango, Vanilla, and Rose flavours, clean preparation, and thoughtful gift-ready presentation.',
      },
    }
  );

  // 7. Remove legacy fabricated seed reviews mentioning almonds/pistachios/chilled insulated liners
  const legacyReviewIds = [
    '6b1148ffb11862bc3fcad061',
    '6b1148ffb11862bc3fcad062',
    '6b1148ffb11862bc3fcad063',
  ];
  await Review.deleteMany({ _id: { $in: legacyReviewIds } });

  // Recalculate product ratings from remaining genuine reviews
  const products = await Product.find({}).select('_id').lean();
  for (const p of products) {
    const agg = await Review.aggregate<{ avg: number; count: number }>([
      { $match: { product: p._id, status: 'approved' } },
      { $group: { _id: null, avg: { $avg: '$rating' }, count: { $sum: 1 } } },
    ]);
    const stats = agg[0];
    await Product.findByIdAndUpdate(p._id, {
      averageRating: stats ? Number(stats.avg.toFixed(1)) : 0,
      reviewCount: stats ? stats.count : 0,
    });
  }

  invalidateBootstrapCache();
  console.log('[Sync] Accurate Dark Power product, brand & SEO content synced cleanly.');
  await disconnectDatabase();
}

runSync()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('[Sync] Failed:', err);
    process.exit(1);
  });
