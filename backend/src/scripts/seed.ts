import bcrypt from 'bcryptjs';
import { connectDatabase, disconnectDatabase } from '../config/database';
import { env } from '../config/env';
import {
  Admin,
  Banner,
  Category,
  Coupon,
  FAQ,
  Page,
  Product,
  ProductVariant,
  Review,
  SEOSettings,
  WebsiteSettings,
} from '../models';

export async function ensureDefaultSeed(options: { reset?: boolean } = {}) {
  try {
    await Review.collection.dropIndex('product_1_user_1');
  } catch {
    // ignore if index does not exist
  }

  if (options.reset) {
    await Promise.all([
      Category.deleteMany({}),
      Product.deleteMany({}),
      ProductVariant.deleteMany({}),
      Review.deleteMany({}),
      Banner.deleteMany({}),
      FAQ.deleteMany({}),
      Page.deleteMany({}),
      Coupon.deleteMany({}),
      WebsiteSettings.deleteMany({ key: 'global' }),
      SEOSettings.deleteMany({ key: 'global' }),
    ]);
  }

  const adminCount = await Admin.countDocuments();
  if (adminCount === 0) {
    const passwordHash = await bcrypt.hash(env.seedAdmin.password, 12);
    await Admin.create({
      name: 'Dark Power Director',
      email: env.seedAdmin.email,
      passwordHash,
      role: 'super_admin',
      permissions: ['*'],
      isActive: true,
    });
  }

  await WebsiteSettings.findOneAndUpdate(
    { key: 'global' },
    { $setOnInsert: { key: 'global' } },
    { upsert: true, new: true }
  );

  await SEOSettings.findOneAndUpdate(
    { key: 'global' },
    { $setOnInsert: { key: 'global' } },
    { upsert: true, new: true }
  );

  const catCount = await Category.countDocuments();
  if (catCount === 0) {
    const categories = await Category.insertMany([
      {
        name: 'Mango Chocolate Dates',
        slug: 'mango',
        description:
          'Premium dates covered in rich dark chocolate with delicious mango flavour.',
        image: '/images/products/darkpower-mango-box.jpg',
        imageAlt: 'Mango Chocolate Dates Collection',
        displayOrder: 1,
        isFeatured: true,
      },
      {
        name: 'Vanilla Chocolate Dates',
        slug: 'vanilla',
        description:
          'Premium dates wrapped in rich dark chocolate with smooth vanilla flavour.',
        image: '/images/products/darkpower-vanilla-box.jpg',
        imageAlt: 'Vanilla Chocolate Dates Collection',
        displayOrder: 2,
        isFeatured: true,
      },
      {
        name: 'Rose Chocolate Dates',
        slug: 'rose',
        description:
          'Premium dates covered in delicious dark chocolate with fragrant rose flavour.',
        image: '/images/products/darkpower-rose-box.jpg',
        imageAlt: 'Rose Chocolate Dates Collection',
        displayOrder: 3,
        isFeatured: true,
      },
    ]);

    const [mangoCat, vanillaCat, roseCat] = categories;

    const productSpecs = [
      {
        name: 'Mango Chocolate Dates',
        slug: 'mango-chocolate-dates',
        flavour: 'mango' as const,
        shortDescription:
          'Premium dates wrapped in rich dark chocolate with a smooth mango flavour for a sweet, satisfying bite.',
        description:
          'Discover the rich taste of premium dates covered in delicious dark chocolate and layered with mango flavour. Carefully prepared for a smooth and enjoyable chocolate experience, it brings together natural date sweetness and mango notes for everyday moments and gifting.',
        category: mangoCat._id,
        chocolateType: 'dark' as const,
        dateVariety: 'Premium Dates',
        images: [
          {
            url: '/images/products/darkpower-mango-box.jpg',
            alt: 'Dark Power Mango Chocolate Dates packaging box',
            isPrimary: true,
          },
          {
            url: '/images/products/darkpower-mango.jpg',
            alt: 'Mango Chocolate Dates piece',
            isPrimary: false,
          },
          {
            url: '/images/hero/hero-dates-chocolate.jpg',
            alt: 'Dark Power Mango Chocolate Dates presentation',
            isPrimary: false,
          },
        ],
        ingredients: ['Premium Dates', 'Dark Chocolate', 'Mango Flavour'],
        allergens: [],
        highlights: ['Mango Flavour', 'Premium Dates', 'Rich Dark Chocolate'],
        specifications: [
          { label: 'Flavour', value: 'Mango' },
          { label: 'Ingredients Base', value: 'Premium Dates & Dark Chocolate' },
          { label: 'Storage', value: 'Keep cool & dry (16°C–20°C)' },
        ],
        basePrice: 1350,
        discountPrice: 1190,
        isFeatured: true,
        isBestSeller: true,
        averageRating: 0,
        reviewCount: 0,
        salesCount: 0,
        seo: {
          title: 'Mango Chocolate Dates | Dark Power Chocolate',
          description:
            'Discover Mango Chocolate Dates — premium dates covered in rich dark chocolate with delicious mango flavour.',
        },
        faqs: [
          {
            question: 'How should Mango Chocolate Dates be stored?',
            answer: 'Keep in a cool, dry place between 16°C and 20°C away from direct sunlight.',
          },
        ],
        variants: [
          { label: '250g Box (25 Pcs)', weightGrams: 250, piecesCount: 25, sku: 'DP-MNG-250', price: 500, discountPrice: 449, stock: 58, isDefault: true },
        ],
      },
      {
        name: 'Vanilla Chocolate Dates',
        slug: 'vanilla-chocolate-dates',
        flavour: 'vanilla' as const,
        shortDescription:
          'Premium dates wrapped in rich dark chocolate with a smooth vanilla flavour for a sweet, satisfying bite.',
        description:
          'Enjoy the smooth combination of premium dates covered in rich dark chocolate with delicate vanilla flavour. Carefully prepared for a delightful balance of natural date sweetness and classic chocolate richness — a thoughtful treat for everyday moments and special occasions.',
        category: vanillaCat._id,
        chocolateType: 'dark' as const,
        dateVariety: 'Premium Dates',
        images: [
          {
            url: '/images/products/darkpower-vanilla-box.jpg',
            alt: 'Dark Power Vanilla Chocolate Dates packaging box',
            isPrimary: true,
          },
          {
            url: '/images/products/darkpower-vanilla.jpg',
            alt: 'Vanilla Chocolate Dates piece',
            isPrimary: false,
          },
          {
            url: '/images/products/medjool-gold-truffle.jpg',
            alt: 'Vanilla Chocolate Dates cross section',
            isPrimary: false,
          },
        ],
        ingredients: ['Premium Dates', 'Dark Chocolate', 'Vanilla Flavour'],
        allergens: [],
        highlights: ['Vanilla Flavour', 'Premium Dates', 'Rich Dark Chocolate'],
        specifications: [
          { label: 'Flavour', value: 'Vanilla' },
          { label: 'Ingredients Base', value: 'Premium Dates & Dark Chocolate' },
          { label: 'Storage', value: 'Keep cool & dry (16°C–20°C)' },
        ],
        basePrice: 1290,
        discountPrice: 1150,
        isFeatured: true,
        isBestSeller: true,
        averageRating: 0,
        reviewCount: 0,
        salesCount: 0,
        seo: {
          title: 'Vanilla Chocolate Dates | Dark Power Chocolate',
          description:
            'Discover Vanilla Chocolate Dates — premium dates covered in rich dark chocolate with smooth vanilla flavour.',
        },
        faqs: [
          {
            question: 'How should Vanilla Chocolate Dates be stored?',
            answer: 'Store in a cool, dry place between 16°C and 20°C away from direct sunlight.',
          },
        ],
        variants: [
          { label: '250g Box (25 Pcs)', weightGrams: 250, piecesCount: 25, sku: 'DP-VAN-250', price: 500, discountPrice: 449, stock: 65, isDefault: true },
        ],
      },
      {
        name: 'Rose Chocolate Dates',
        slug: 'rose-chocolate-dates',
        flavour: 'rose' as const,
        shortDescription:
          'Premium dates wrapped in rich dark chocolate with a fragrant rose flavour for an elegant, enjoyable bite.',
        description:
          'Savour premium dates covered in delicious dark chocolate with gentle rose flavour. Bringing together the natural sweetness of dates and smooth dark chocolate richness, each piece makes a memorable treat for everyday cravings and gifting.',
        category: roseCat._id,
        chocolateType: 'dark' as const,
        dateVariety: 'Premium Dates',
        images: [
          {
            url: '/images/products/darkpower-rose-box.jpg',
            alt: 'Dark Power Rose Chocolate Dates packaging box',
            isPrimary: true,
          },
          {
            url: '/images/products/medjool-gold-truffle.jpg',
            alt: 'Rose Chocolate Dates presentation',
            isPrimary: false,
          },
        ],
        ingredients: ['Premium Dates', 'Dark Chocolate', 'Rose Flavour'],
        allergens: [],
        highlights: ['Rose Flavour', 'Premium Dates', 'Rich Dark Chocolate'],
        specifications: [
          { label: 'Flavour', value: 'Rose' },
          { label: 'Ingredients Base', value: 'Premium Dates & Dark Chocolate' },
          { label: 'Storage', value: 'Keep cool & dry (16°C–20°C)' },
        ],
        basePrice: 1350,
        discountPrice: 1190,
        isFeatured: true,
        isBestSeller: true,
        averageRating: 0,
        reviewCount: 0,
        salesCount: 0,
        seo: {
          title: 'Rose Chocolate Dates | Dark Power Chocolate',
          description:
            'Discover Rose Chocolate Dates — premium dates covered in rich dark chocolate with fragrant rose flavour.',
        },
        faqs: [
          {
            question: 'Is Rose Chocolate Dates suitable for gifting?',
            answer: 'Yes, Rose Chocolate Dates make a thoughtful gift for celebrations and special occasions.',
          },
        ],
        variants: [
          { label: '250g Box (25 Pcs)', weightGrams: 250, piecesCount: 25, sku: 'DP-ROS-250', price: 500, discountPrice: 449, stock: 60, isDefault: true },
        ],
      },
    ];

    for (const spec of productSpecs) {
      const { variants, ...prodData } = spec;
      const product = await Product.create(prodData);
      await ProductVariant.insertMany(
        variants.map((v) => ({
          ...v,
          product: product._id,
          isDefault: Boolean(v.isDefault),
        }))
      );
    }
  }

  const bannerCount = await Banner.countDocuments();
  if (bannerCount === 0) {
    await Banner.insertMany([
      {
        title: 'Premium Chocolate-Covered Dates in Three Signature Flavours.',
        subtitle:
          'Discover the rich taste of premium dates wrapped in delicious dark chocolate. Available in three delightful flavours — Mango, Vanilla, and Rose — each creation brings together the natural sweetness of dates and the indulgent richness of chocolate.',
        ctaLabel: 'Explore Products',
        ctaHref: '/products',
        secondaryCtaLabel: 'Our Story',
        secondaryCtaHref: '/about',
        imageUrl: '/images/hero/hero-dates-chocolate.jpg',
        imageAlt: 'Dark Power Chocolate-Covered Dates',
        placement: 'hero',
        displayOrder: 1,
        isActive: true,
      },
    ]);
  }

  const faqCount = await FAQ.countDocuments();
  if (faqCount === 0) {
    await FAQ.insertMany([
      {
        question: 'What signature flavours does Dark Power craft?',
        answer:
          'Dark Power specializes in three signature chocolate date collections: Mango Chocolate Dates, Vanilla Chocolate Dates, and Rose Chocolate Dates.',
        category: 'general',
        showOnHome: true,
        displayOrder: 1,
      },
      {
        question: 'How are orders delivered across India?',
        answer:
          'We pack every order carefully and deliver across India through trusted delivery partners.',
        category: 'shipping',
        showOnHome: true,
        displayOrder: 2,
      },
      {
        question: 'What packaging sizes are available?',
        answer:
          'Each single flavour comes in a 250g box with 25 chocolate dates, and our combo includes 3 boxes (750g total, 75 pieces).',
        category: 'gifting',
        showOnHome: true,
        displayOrder: 3,
      },
      {
        question: 'How should I store Dark Power Chocolate Dates?',
        answer:
          'Store in a cool, dry place between 16°C and 20°C away from direct sunlight for optimal snap and texture.',
        category: 'storage',
        showOnHome: true,
        displayOrder: 4,
      },
    ]);
  }

  const couponCount = await Coupon.countDocuments();
  if (couponCount === 0) {
    await Coupon.insertMany([
      {
        code: 'DARKPOWER10',
        description: '10% welcome privilege on orders above ₹999',
        discountType: 'percentage',
        discountValue: 10,
        minOrderValue: 999,
        maxDiscountAmount: 500,
        expiresAt: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
        perUserLimit: 3,
        firstOrderOnly: false,
        isActive: true,
      },
      {
        code: 'TAMRA10',
        description: '10% privilege on orders above ₹999',
        discountType: 'percentage',
        discountValue: 10,
        minOrderValue: 999,
        maxDiscountAmount: 500,
        expiresAt: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
        perUserLimit: 3,
        firstOrderOnly: false,
        isActive: true,
      },
    ]);
  }

  const pageCount = await Page.countDocuments();
  if (pageCount === 0) {
    await Page.insertMany([
      {
        slug: 'about',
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
        isPublished: true,
      },
      {
        slug: 'ingredients',
        title: 'Our Ingredients',
        subtitle: 'Premium dates, rich dark chocolate, and Mango, Vanilla & Rose flavours.',
        heroImage: '/images/hero/hero-trio-flavours.jpg',
        content:
          'Discover the rich taste of premium dates wrapped in delicious dark chocolate across our three delightful flavours — Mango Chocolate Dates, Vanilla Chocolate Dates, and Rose Chocolate Dates.',
        isPublished: true,
      },
      {
        slug: 'process',
        title: 'Our Craftsmanship & Process',
        subtitle: 'Homemade preparation with attention to quality and presentation.',
        heroImage: '/images/hero/hero-tempering-craft.jpg',
        content:
          'Carefully selected dates, smooth dark chocolate coating, Mango, Vanilla, and Rose flavours, clean preparation, and thoughtful gift-ready presentation.',
        isPublished: true,
      },
      {
        slug: 'brand-policy',
        title: 'Chocolate Care & Brand Policy',
        subtitle: 'Freshness care, storage tips & privacy assurance for Dark Power.',
        content:
          '**Storage & Freshness Care**\nOur Mango, Vanilla, and Rose Chocolate Dates are carefully prepared and packed to maintain their taste and freshness. Keep boxed chocolates in a cool, dry place between 16°C and 20°C away from direct sunlight. In warmer climates, refrigerate inside an airtight container and let them rest for a few minutes before eating.\n\n**Ingredients & Product Information**\nEach flavour is crafted with premium dates and delicious dark chocolate. Full ingredient details appear on every product page.\n\n**Privacy & Data Care**\nContact, feedback, and inquiry details shared on darkpowerchocolate.com are used strictly to fulfil orders and answer support requests.',
        isPublished: true,
      },
    ]);
  }
}

if (require.main === module) {
  const reset = process.argv.includes('--reset');
  connectDatabase()
    .then(() => ensureDefaultSeed({ reset }))
    .then(() => {
      console.log(`[Seed] Dark Power 3-flavour catalog seeded (reset=${reset}).`);
      return disconnectDatabase();
    })
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('[Seed] Failed:', err);
      process.exit(1);
    });
}
