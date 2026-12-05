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
          'Sun-ripened Alphonso mango ganache nestled inside soft Royal Medjool dates and enrobed in satin chocolate with a mango gold finish.',
        image: '/images/products/darkpower-mango-box.jpg',
        imageAlt: 'Mango Chocolate Dates Collection',
        displayOrder: 1,
        isFeatured: true,
      },
      {
        name: 'Vanilla Chocolate Dates',
        slug: 'vanilla',
        description:
          'Velvety Madagascar vanilla bean cream paired with roasted almond praline inside whole Medjool dates and wrapped in tempered chocolate.',
        image: '/images/products/darkpower-vanilla-box.jpg',
        imageAlt: 'Vanilla Chocolate Dates Collection',
        displayOrder: 2,
        isFeatured: true,
      },
      {
        name: 'Rose Chocolate Dates',
        slug: 'rose',
        description:
          'Delicate Damask rose petal infusion and roasted pistachios folded into whole Medjool dates and finished in rose-ivory couverture.',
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
          'Whole Royal Medjool dates filled with silky Alphonso mango ganache and wrapped in tempered dark chocolate with champagne gold accents.',
        description:
          'Crafted around vibrant Alphonso mango notes, each plump Medjool date is hand-pitted, filled with a smooth mango-almond ganache, and coated in richly tempered chocolate. Presented in mango-yellow and champagne gold rigid packaging.',
        category: mangoCat._id,
        chocolateType: 'dark' as const,
        dateVariety: 'Royal Medjool',
        cacaoPercentage: 70,
        images: [
          {
            url: '/images/products/darkpower-mango-box.jpg',
            alt: 'Dark Power Mango Choco Dates packaging box',
            isPrimary: true,
          },
          {
            url: '/images/products/darkpower-mango.jpg',
            alt: 'Mango Chocolate Dates cut-open truffle interior',
            isPrimary: false,
          },
          {
            url: '/images/hero/hero-dates-chocolate.jpg',
            alt: 'Dark Power Mango Chocolate Dates studio view',
            isPrimary: false,
          },
        ],
        ingredients: [
          'Royal Medjool Dates',
          'Dark Chocolate Couverture',
          'Alphonso Mango Puree',
          'Roasted Almonds',
          'Cocoa Butter',
        ],
        allergens: ['Tree Nuts (Almonds)'],
        highlights: ['Signature Mango Flavour', 'Hand-Tempered Chocolate', 'Champagne Gold Box'],
        specifications: [
          { label: 'Flavour Profile', value: 'Alphonso Mango & Dark Chocolate' },
          { label: 'Date Origin', value: 'Whole Pitted Royal Medjool' },
          { label: 'Packaging Identity', value: 'Mango Yellow & Champagne Gold Box' },
          { label: 'Available Box Sizes', value: '180g (8 Pcs) / 360g (16 Pcs) / 720g (32 Pcs)' },
          { label: 'Storage', value: 'Keep cool & dry (16°C–20°C)' },
        ],
        basePrice: 1350,
        discountPrice: 1190,
        isFeatured: true,
        isBestSeller: true,
        averageRating: 4.9,
        reviewCount: 39,
        salesCount: 310,
        seo: {
          title: 'Mango Chocolate Dates | Dark Power Signature Flavour',
          description:
            'Shop Mango Chocolate Dates crafted with Royal Medjool dates, Alphonso mango ganache, and tempered chocolate. Delivered chilled across India.',
        },
        faqs: [
          {
            question: 'What box sizes are available for Mango Chocolate Dates?',
            answer: 'Available in 180g Tasting Box (8 pieces), 360g Signature Box (16 pieces), and 720g Grand Box (32 pieces).',
          },
        ],
        variants: [
          { label: '180g Tasting Box (8 Pcs)', weightGrams: 180, piecesCount: 8, sku: 'DP-MNG-180', price: 920, discountPrice: 820, stock: 58 },
          { label: '360g Signature Box (16 Pcs)', weightGrams: 360, piecesCount: 16, sku: 'DP-MNG-360', price: 1350, discountPrice: 1190, stock: 46, isDefault: true },
          { label: '720g Grand Box (32 Pcs)', weightGrams: 720, piecesCount: 32, sku: 'DP-MNG-720', price: 2590, discountPrice: 2290, stock: 20 },
        ],
      },
      {
        name: 'Vanilla Chocolate Dates',
        slug: 'vanilla-chocolate-dates',
        flavour: 'vanilla' as const,
        shortDescription:
          'Whole Royal Medjool dates filled with aromatic vanilla bean cream and roasted almond praline, draped in smooth chocolate.',
        description:
          'A timeless study in elegance. Soft Royal Medjool dates are filled with fragrant vanilla bean cream and delicate almond praline, then coated in glossy tempered chocolate and presented in ivory, cream, and champagne gold packaging.',
        category: vanillaCat._id,
        chocolateType: 'dark' as const,
        dateVariety: 'Royal Medjool',
        cacaoPercentage: 70,
        images: [
          {
            url: '/images/products/darkpower-vanilla-box.jpg',
            alt: 'Dark Power Vanilla Choco Dates packaging box',
            isPrimary: true,
          },
          {
            url: '/images/products/darkpower-vanilla.jpg',
            alt: 'Vanilla Chocolate Dates with vanilla bean detail',
            isPrimary: false,
          },
          {
            url: '/images/products/medjool-gold-truffle.jpg',
            alt: 'Vanilla Chocolate Dates halved cross section',
            isPrimary: false,
          },
        ],
        ingredients: [
          'Royal Medjool Dates',
          'Chocolate Couverture',
          'Vanilla Bean Infusion',
          'Roasted Almonds',
          'Cocoa Butter',
        ],
        allergens: ['Tree Nuts (Almonds)', 'Milk Solids'],
        highlights: ['Signature Vanilla Flavour', 'Ivory & Champagne Box', 'Small-Batch Tempered'],
        specifications: [
          { label: 'Flavour Profile', value: 'Aromatic Vanilla Bean & Chocolate' },
          { label: 'Date Origin', value: 'Whole Pitted Royal Medjool' },
          { label: 'Packaging Identity', value: 'Ivory, Cream & Champagne Gold Box' },
          { label: 'Available Box Sizes', value: '180g (8 Pcs) / 360g (16 Pcs) / 720g (32 Pcs)' },
          { label: 'Storage', value: 'Keep cool & dry (16°C–20°C)' },
        ],
        basePrice: 1290,
        discountPrice: 1150,
        isFeatured: true,
        isBestSeller: true,
        averageRating: 4.9,
        reviewCount: 48,
        salesCount: 340,
        seo: {
          title: 'Vanilla Chocolate Dates | Dark Power Signature Flavour',
          description:
            'Discover Vanilla Chocolate Dates filled with fragrant vanilla bean cream and almond praline inside Royal Medjool dates.',
        },
        faqs: [
          {
            question: 'How should Vanilla Chocolate Dates be stored?',
            answer: 'Store in a cool, dry place between 16°C and 20°C away from direct sunlight.',
          },
        ],
        variants: [
          { label: '180g Tasting Box (8 Pcs)', weightGrams: 180, piecesCount: 8, sku: 'DP-VAN-180', price: 890, discountPrice: 790, stock: 65 },
          { label: '360g Signature Box (16 Pcs)', weightGrams: 360, piecesCount: 16, sku: 'DP-VAN-360', price: 1290, discountPrice: 1150, stock: 52, isDefault: true },
          { label: '720g Grand Box (32 Pcs)', weightGrams: 720, piecesCount: 32, sku: 'DP-VAN-720', price: 2490, discountPrice: 2190, stock: 24 },
        ],
      },
      {
        name: 'Rose Chocolate Dates',
        slug: 'rose-chocolate-dates',
        flavour: 'rose' as const,
        shortDescription:
          'Whole Royal Medjool dates stuffed with pistachios, coated in velvet couverture, and garnished with delicate rose petals.',
        description:
          'Floral, refined, and unforgettable. Plump Medjool dates stuffed with lightly roasted pistachios are coated in smooth couverture chocolate and adorned with fragrant dried rose petals inside a dusty pink and rose gold keepsake box.',
        category: roseCat._id,
        chocolateType: 'white' as const,
        dateVariety: 'Royal Medjool',
        cacaoPercentage: 36,
        images: [
          {
            url: '/images/products/darkpower-rose-box.jpg',
            alt: 'Dark Power Rose Choco Dates packaging box',
            isPrimary: true,
          },
          {
            url: '/images/products/rose-pistachio-dates.jpg',
            alt: 'Rose Chocolate Dates with dried rose petals and pistachios',
            isPrimary: false,
          },
          {
            url: '/images/products/medjool-gold-truffle.jpg',
            alt: 'Rose Chocolate Dates studio presentation',
            isPrimary: false,
          },
        ],
        ingredients: [
          'Royal Medjool Dates',
          'White & Ruby Couverture',
          'Roasted Pistachios',
          'Dried Rose Petals',
          'Cocoa Butter',
        ],
        allergens: ['Tree Nuts (Pistachios)', 'Milk Solids'],
        highlights: ['Signature Rose Flavour', 'Dusty Pink & Rose Gold Box', 'Rose Petal Garnish'],
        specifications: [
          { label: 'Flavour Profile', value: 'Damask Rose Petal & Pistachio' },
          { label: 'Date Origin', value: 'Whole Pitted Royal Medjool' },
          { label: 'Packaging Identity', value: 'Dusty Pink & Rose Gold Box' },
          { label: 'Available Box Sizes', value: '180g (8 Pcs) / 360g (16 Pcs) / 720g (32 Pcs)' },
          { label: 'Storage', value: 'Keep cool & dry (16°C–20°C)' },
        ],
        basePrice: 1350,
        discountPrice: 1190,
        isFeatured: true,
        isBestSeller: true,
        averageRating: 4.9,
        reviewCount: 44,
        salesCount: 312,
        seo: {
          title: 'Rose Chocolate Dates | Dark Power Signature Flavour',
          description:
            'Indulge in Rose Chocolate Dates—Royal Medjool dates with roasted pistachios, velvety chocolate, and delicate rose petals.',
        },
        faqs: [
          {
            question: 'Is Rose Chocolate Dates suitable for gifting?',
            answer: 'Yes, it arrives in our dusty pink and rose gold keepsake box with optional gift messaging at checkout.',
          },
        ],
        variants: [
          { label: '180g Tasting Box (8 Pcs)', weightGrams: 180, piecesCount: 8, sku: 'DP-ROS-180', price: 920, discountPrice: 820, stock: 60 },
          { label: '360g Signature Box (16 Pcs)', weightGrams: 360, piecesCount: 16, sku: 'DP-ROS-360', price: 1350, discountPrice: 1190, stock: 44, isDefault: true },
          { label: '720g Grand Box (32 Pcs)', weightGrams: 720, piecesCount: 32, sku: 'DP-ROS-720', price: 2590, discountPrice: 2290, stock: 19 },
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
        title: 'Luxury Chocolate Dates, Perfected in Three Signature Flavours.',
        subtitle:
          'Discover Dark Power—hand-pitted Royal Medjool dates wrapped in velvet couverture across Mango, Vanilla, and Rose. Crafted for refined indulgence and thoughtful gifting across India.',
        ctaLabel: 'Explore Products',
        ctaHref: '/products',
        secondaryCtaLabel: 'Our Story',
        secondaryCtaHref: '/about',
        imageUrl: '/images/hero/hero-dates-chocolate.jpg',
        imageAlt: 'Dark Power Luxury Chocolate Dates',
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
        question: 'How are orders protected during transit across India?',
        answer:
          'Each order is dispatched in temperature-insulated liners with food-grade cooling packs via air-priority courier partners across serviceable Indian PIN codes.',
        category: 'shipping',
        showOnHome: true,
        displayOrder: 2,
      },
      {
        question: 'What packaging sizes are available?',
        answer:
          'Every flavour is available in 180g (8 pieces), 360g (16 pieces), and 720g (32 pieces) presentation boxes.',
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
          'An editorial Indian chocolaterie uniting hand-selected Medjool dates with finely tempered couverture.',
        heroImage: '/images/story/cacao-craftsmanship.jpg',
        content:
          'Dark Power was founded with a singular focus: elevating whole dates into a memorable luxury confection through three deeply expressive flavours—Mango, Vanilla, and Rose.',
        sections: [
          {
            key: 'who_we_are',
            heading: 'Who We Are',
            body: 'Dark Power is an independent luxury confectionery house based in Mumbai, specializing exclusively in artisanal chocolate-covered dates crafted in small batches.',
          },
          {
            key: 'our_beginning',
            heading: 'Our Beginning',
            body: 'Our story began with a simple curiosity—what happens when whole Royal Medjool dates are treated with the same reverence as fine European pralines.',
          },
          {
            key: 'how_we_started',
            heading: 'How We Started',
            body: 'Starting from a single marble tempering table and small family tastings in 2023, word-of-mouth demand for our Mango, Vanilla, and Rose boxes shaped our flagship atelier.',
          },
          {
            key: 'our_mission',
            heading: 'Our Mission',
            body: 'To craft thoughtfully balanced, honest chocolate dates using whole fruit, roasted nuts, and disciplined tempering techniques for everyday rituals and special occasions.',
          },
          {
            key: 'our_vision',
            heading: 'Our Vision',
            body: 'To become India’s most admired luxury chocolate-date house, celebrated for purity of flavour, design restraint, and memorable presentation.',
          },
          {
            key: 'our_values',
            heading: 'Our Values',
            body: 'Ingredient transparency, patient small-batch craftsmanship, warm hospitality, and packaging worthy of the moment being celebrated.',
          },
          {
            key: 'our_philosophy',
            heading: 'Our Brand Philosophy',
            body: 'Instead of overwhelming menus, we focus on three perfected expressions—Mango, Vanilla, and Rose—so every piece reflects quiet precision.',
          },
          {
            key: 'future_goals',
            heading: 'Our Future Goals',
            body: 'Expanding our temperature-controlled delivery network across every Indian city, introducing tasting salons, and launching seasonal reserve harvests.',
          },
        ],
        timeline: [
          {
            year: '2023',
            title: 'The First Tempering Table',
            description:
              'Small-batch trials began in Mumbai pairing Medjool dates with pure couverture and hand-roasted nut centres.',
          },
          {
            year: '2024',
            title: 'The Signature Trio Born',
            description:
              'Perfected our three distinct flavour collections: Mango Chocolate Dates, Vanilla Chocolate Dates, and Rose Chocolate Dates.',
          },
          {
            year: '2025',
            title: 'Fort Atelier & Cold-Chain Launch',
            description:
              'Opened our dedicated Mumbai chocolaterie and introduced insulated pan-India express shipping.',
          },
          {
            year: '2026',
            title: 'Dark Power Digital Flagship',
            description:
              'Launched our direct-to-connoisseur storefront with real-time PIN serviceability and bespoke presentation boxes.',
          },
        ],
        isPublished: true,
      },
      {
        slug: 'ingredients',
        title: 'Our Ingredients',
        subtitle: 'Whole Royal Medjool dates, finely tempered chocolate, and aromatic botanicals.',
        heroImage: '/images/products/rose-pistachio-dates.jpg',
        content:
          'Every Dark Power collection pairs hand-graded Royal Medjool dates with Alphonso mango puree, vanilla bean infusion, dried rose petals, roasted almonds, and pistachios.',
        isPublished: true,
      },
      {
        slug: 'process',
        title: 'Our Craftsmanship & Process',
        subtitle: 'Five careful stages from date grading to insulated delivery.',
        heroImage: '/images/story/cacao-craftsmanship.jpg',
        content:
          '1. Hand-Grading & Pitting. 2. Flavour Centre Preparation. 3. Marble Slab Tempering. 4. Hand Enrobing & Garnishing. 5. Temperature-Insulated Pan-India Dispatch.',
        isPublished: true,
      },
      {
        slug: 'brand-policy',
        title: 'Chocolate Care & Brand Policy',
        subtitle: 'Freshness preservation, storage care, allergen notice & privacy assurance for Dark Power.',
        content:
          'STORAGE & FRESHNESS CARE\nEvery batch of Dark Power Mango, Vanilla, and Rose Chocolate Dates is small-batch tempered and sealed to preserve its natural shine and aroma. Keep boxed chocolates in a cool, dry place between 16°C and 20°C away from direct sunlight. In warmer climates, refrigerate inside an airtight container and bring to room temperature for 10 minutes before serving.\n\nINSULATED DELIVERY & QUALITY ASSURANCE\nAll dispatches travel with insulated thermal protection. If any unopened box arrives heat-affected or damaged in transit, reach out to our concierge within 48 hours with your order photo for priority assistance.\n\nALLERGEN & INGREDIENT TRANSPARENCY\nDark Power Chocolate Dates are 100% vegetarian and crafted in a facility handling tree nuts (almonds, pistachios) and milk solids. Full ingredient disclosures appear on every product page.\n\nPRIVACY & DATA CARE\nContact, feedback, and inquiry details shared on darkpower.in are used strictly to fulfill orders and answer concierge requests.',
        isPublished: true,
      },
    ]);
  }

  const reviewCount = await Review.countDocuments();
  if (reviewCount === 0) {
    const [mangoProd, vanillaProd, roseProd] = await Promise.all([
      Product.findOne({ slug: 'mango-chocolate-dates' }).lean(),
      Product.findOne({ slug: 'vanilla-chocolate-dates' }).lean(),
      Product.findOne({ slug: 'rose-chocolate-dates' }).lean(),
    ]);

    const seedReviews = [
      mangoProd && {
        product: mangoProd._id,
        authorName: 'Rohan Malhotra',
        city: 'New Delhi',
        rating: 5,
        title: 'Authentic Alphonso Mango meets rich dark chocolate',
        comment:
          'The Mango Choco Dates arrived well chilled in insulated packaging. The Alphonso mango centre inside soft Royal Medjool dates balances deep dark chocolate effortlessly.',
        isVerifiedPurchase: true,
        status: 'approved',
      },
      vanillaProd && {
        product: vanillaProd._id,
        authorName: 'Ananya Deshmukh',
        city: 'Mumbai',
        rating: 5,
        title: 'Silky vanilla bean cream without cloying sweetness',
        comment:
          'Ordered the 360g box for our weekend dinner hosts. Smooth Madagascar vanilla ganache paired with roasted almond crunch makes every piece memorable.',
        isVerifiedPurchase: true,
        status: 'approved',
      },
      roseProd && {
        product: roseProd._id,
        authorName: 'Meera Krishnan',
        city: 'Bengaluru',
        rating: 5,
        title: 'Elegant packaging & fragrant Damask rose finish',
        comment:
          'Dark Power Rose is our new gifting staple. Delicate floral rose aroma, crunchy roasted pistachios, and presentation boxes worthy of celebrations.',
        isVerifiedPurchase: true,
        status: 'approved',
      },
    ].filter(Boolean);

    if (seedReviews.length > 0) {
      await Review.insertMany(seedReviews);
      for (const p of [mangoProd, vanillaProd, roseProd]) {
        if (!p) continue;
        await Product.findByIdAndUpdate(p._id, {
          averageRating: 5,
          reviewCount: 1,
        });
      }
    }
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
