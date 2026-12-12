import { Request, Response } from 'express';
import {
  Banner,
  Category,
  FAQ,
  NewsletterSubscriber,
  Page,
  Product,
  ProductVariant,
  Review,
  SEOSettings,
  WebsiteSettings,
} from '../models';
import { AppError } from '../utils/AppError';
import { getOrComputeCached } from '../utils/bootstrapCache';
import { asyncHandler } from '../utils/helpers';
import { notificationService } from '../services/notificationService';

const PRODUCT_CARD_SELECT =
  'name slug flavour shortDescription category chocolateType dateVariety cacaoPercentage images highlights basePrice discountPrice isFeatured isBestSeller status averageRating reviewCount salesCount shelfLifeDays';

const VARIANT_PUBLIC_SELECT =
  'product label weightGrams piecesCount sku price discountPrice stock isDefault isActive';

const COMBO_PRODUCT_CONDITIONS = [
  { flavour: 'assorted' },
  { name: { $regex: '\\b(combo|assorted|trio|hamper)\\b', $options: 'i' } },
  { slug: { $regex: 'combo|assorted|trio|hamper', $options: 'i' } },
];

async function attachVariants<T extends { _id: unknown }>(
  products: T[]
): Promise<Array<T & { variants: unknown[] }>> {
  if (products.length === 0) return [];
  const productIds = [...new Set(products.map((p) => String(p._id)))];
  const variants = await ProductVariant.find({
    product: { $in: productIds },
    isActive: true,
  })
    .select(VARIANT_PUBLIC_SELECT)
    .sort({ weightGrams: 1 })
    .lean();

  const variantsByProduct = new Map<string, typeof variants>();
  for (const v of variants) {
    const pid = String(v.product);
    if (!variantsByProduct.has(pid)) variantsByProduct.set(pid, []);
    variantsByProduct.get(pid)!.push(v);
  }

  return products.map((p) => ({
    ...p,
    variants: variantsByProduct.get(String(p._id)) || [],
  }));
}

export const getStorefrontBootstrap = asyncHandler(async (_req: Request, res: Response) => {
  const responseData = await getOrComputeCached('storefront:bootstrap', 30_000, async () => {
    const [
      settings,
      seo,
      banners,
      categories,
      faqs,
      bestSellers,
      featured,
      topReviews,
      totalReviewsCount,
    ] = await Promise.all([
      WebsiteSettings.findOne({ key: 'global' }).select('-adminAlertEmail -__v').lean(),
      SEOSettings.findOne({ key: 'global' }).select('-__v').lean(),
      Banner.find({ isActive: true }).select('-__v').sort({ displayOrder: 1 }).lean(),
      Category.find({ isActive: true }).select('-__v').sort({ displayOrder: 1 }).lean(),
      FAQ.find({ isActive: true, showOnHome: true }).select('-__v').sort({ displayOrder: 1 }).lean(),
      Product.find({ status: 'published', isBestSeller: true })
        .select(PRODUCT_CARD_SELECT)
        .populate('category', 'name slug')
        .limit(8)
        .lean(),
      Product.find({ status: 'published', isFeatured: true })
        .select(PRODUCT_CARD_SELECT)
        .populate('category', 'name slug')
        .limit(8)
        .lean(),
      Review.find({ status: 'approved', rating: { $gte: 4 } })
        .select('product authorName city rating title comment isVerifiedPurchase createdAt')
        .sort({ isVerifiedPurchase: -1, rating: -1, createdAt: -1 })
        .populate('product', 'name slug')
        .limit(12)
        .lean(),
      Review.countDocuments({ status: 'approved' }),
    ]);

    const combined = [...bestSellers, ...featured];
    const enrichedCombined = await attachVariants(combined);
    const enrichedById = new Map(enrichedCombined.map((p) => [String(p._id), p]));

    return {
      settings,
      seo,
      banners,
      categories,
      faqs,
      bestSellers: bestSellers.map((p) => enrichedById.get(String(p._id)) || p),
      featured: featured.map((p) => enrichedById.get(String(p._id)) || p),
      topReviews,
      totalReviewsCount,
    };
  });

  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');
  res.json({
    success: true,
    data: responseData,
  });
});

export const listProducts = asyncHandler(async (req: Request, res: Response) => {
  const {
    search,
    category,
    chocolateType,
    ingredient,
    flavour,
    minPrice,
    maxPrice,
    bestSeller,
    featured,
    sort = 'popularity',
    page = '1',
    limit = '12',
  } = req.query as Record<string, string>;

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(48, Math.max(1, parseInt(limit, 10) || 12));
  const cacheKey = `products:list:${JSON.stringify({
    search: search?.trim().toLowerCase() || '',
    category: category?.toLowerCase() || '',
    chocolateType: chocolateType || '',
    ingredient: ingredient?.trim().toLowerCase() || '',
    flavour: flavour?.toLowerCase() || '',
    minPrice: minPrice || '',
    maxPrice: maxPrice || '',
    bestSeller: bestSeller || '',
    featured: featured || '',
    sort,
    pageNum,
    limitNum,
  })}`;

  const data = await getOrComputeCached(cacheKey, 20_000, async () => {
    const filter: Record<string, unknown> = { status: 'published' };

    if (search && search.trim()) {
      const terms = search
        .trim()
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 6);
      if (terms.length > 0) {
        filter.$and = terms.map((term) => {
          const regex = new RegExp(term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
          return {
            $or: [
              { name: regex },
              { slug: regex },
              { flavour: regex },
              { shortDescription: regex },
              { dateVariety: regex },
              { chocolateType: regex },
              { ingredients: regex },
              { highlights: regex },
            ],
          };
        });
      }
    }

    if (category) {
      const cat = await Category.findOne({ slug: category.toLowerCase(), isActive: true })
        .select('_id')
        .lean();
      if (cat) {
        filter.category = cat._id;
      } else {
        return {
          products: [],
          pagination: { page: 1, limit: limitNum, total: 0, totalPages: 0 },
        };
      }
    }

    if (chocolateType) {
      filter.chocolateType = { $in: chocolateType.split(',').map((s) => s.trim()) };
    }

    if (ingredient) {
      filter.ingredients = { $regex: ingredient.trim(), $options: 'i' };
    }

    if (flavour) {
      const normFlavour = String(flavour).toLowerCase();
      if (normFlavour === 'assorted') {
        filter.$and = [
          ...(Array.isArray(filter.$and) ? filter.$and : []),
          { $or: COMBO_PRODUCT_CONDITIONS },
        ];
      } else {
        filter.flavour = normFlavour;
        filter.$nor = COMBO_PRODUCT_CONDITIONS;
      }
    }

    if (bestSeller === 'true') filter.isBestSeller = true;
    if (featured === 'true') filter.isFeatured = true;

    if (minPrice || maxPrice) {
      const priceQuery: Record<string, number> = {};
      if (minPrice) priceQuery.$gte = Number(minPrice);
      if (maxPrice) priceQuery.$lte = Number(maxPrice);
      filter.basePrice = priceQuery;
    }

    const sortMap: Record<string, Record<string, 1 | -1>> = {
      popularity: { salesCount: -1, isBestSeller: -1, createdAt: -1 },
      newest: { createdAt: -1 },
      price_asc: { basePrice: 1 },
      price_desc: { basePrice: -1 },
      rating: { averageRating: -1 },
    };
    const sortCriteria = sortMap[sort] || sortMap.popularity;
    const skip = (pageNum - 1) * limitNum;

    const [products, total] = await Promise.all([
      Product.find(filter)
        .select(PRODUCT_CARD_SELECT)
        .populate('category', 'name slug')
        .sort(sortCriteria)
        .skip(skip)
        .limit(limitNum)
        .lean(),
      Product.countDocuments(filter),
    ]);

    const enriched = await attachVariants(products);

    return {
      products: enriched,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.ceil(total / limitNum),
      },
    };
  });

  res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate');
  res.json({ success: true, data });
});

export const getProductBySlug = asyncHandler(async (req: Request, res: Response) => {
  const slug = String(req.params.slug).toLowerCase();

  const data = await getOrComputeCached(`product:slug:${slug}`, 20_000, async () => {
    const product = await Product.findOne({ slug, status: 'published' })
      .populate('category', 'name slug description')
      .lean();

    if (!product) {
      return null;
    }

    const [variants, reviews, relatedRaw] = await Promise.all([
      ProductVariant.find({ product: product._id, isActive: true })
        .select(VARIANT_PUBLIC_SELECT)
        .sort({ weightGrams: 1 })
        .lean(),
      Review.find({ product: product._id, status: 'approved' })
        .select('authorName city rating title comment isVerifiedPurchase createdAt')
        .sort({ createdAt: -1 })
        .limit(20)
        .lean(),
      Product.find({
        _id: { $ne: product._id },
        status: 'published',
        $or: [{ category: product.category }, { chocolateType: product.chocolateType }],
      })
        .select(PRODUCT_CARD_SELECT)
        .populate('category', 'name slug')
        .limit(4)
        .lean(),
    ]);

    const relatedProducts = await attachVariants(relatedRaw);

    return {
      product: { ...product, variants },
      reviews,
      relatedProducts,
    };
  });

  if (!data) {
    throw new AppError('Chocolate creation not found.', 404, 'PRODUCT_NOT_FOUND');
  }

  res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate');
  res.json({ success: true, data });
});

export const listCategories = asyncHandler(async (_req: Request, res: Response) => {
  const categories = await getOrComputeCached('categories:list', 60_000, async () =>
    Category.find({ isActive: true }).select('-__v').sort({ displayOrder: 1 }).lean()
  );
  res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate');
  res.json({ success: true, data: categories });
});

export const getCategoryBySlug = asyncHandler(async (req: Request, res: Response) => {
  const slug = String(req.params.slug).toLowerCase();

  const data = await getOrComputeCached(`category:slug:${slug}`, 20_000, async () => {
    const category = await Category.findOne({ slug, isActive: true }).select('-__v').lean();
    if (!category) return null;

    const isSingleFlavourSlug = ['mango', 'vanilla', 'rose'].includes(slug);
    const isComboCollection = ['combos', 'combo', 'assorted'].includes(slug);

    const productQuery: Record<string, unknown> = isComboCollection
      ? { status: 'published', $or: COMBO_PRODUCT_CONDITIONS }
      : isSingleFlavourSlug
        ? {
            status: 'published',
            $or: [{ category: category._id }, { flavour: slug }],
            $nor: COMBO_PRODUCT_CONDITIONS,
          }
        : { category: category._id, status: 'published' };

    const products = await Product.find(productQuery)
      .select(PRODUCT_CARD_SELECT)
      .populate('category', 'name slug')
      .sort({ salesCount: -1 })
      .lean();

    const enriched = await attachVariants(products);
    return { category, products: enriched };
  });

  if (!data) {
    throw new AppError('Collection not found.', 404, 'CATEGORY_NOT_FOUND');
  }

  res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate');
  res.json({ success: true, data });
});

export const getPageBySlug = asyncHandler(async (req: Request, res: Response) => {
  const slug = String(req.params.slug).toLowerCase();
  const page = await getOrComputeCached(`page:slug:${slug}`, 60_000, async () =>
    Page.findOne({ slug, isPublished: true }).select('-__v').lean()
  );
  if (!page) throw new AppError('Page not found.', 404, 'PAGE_NOT_FOUND');
  res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate');
  res.json({ success: true, data: page });
});

export const listFaqs = asyncHandler(async (req: Request, res: Response) => {
  const category = req.query.category ? String(req.query.category) : '';
  const faqs = await getOrComputeCached(`faqs:list:${category || 'all'}`, 60_000, async () => {
    const filter: Record<string, unknown> = { isActive: true };
    if (category) filter.category = category;
    return FAQ.find(filter).select('-__v').sort({ displayOrder: 1 }).lean();
  });
  res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate');
  res.json({ success: true, data: faqs });
});

export const subscribeNewsletter = asyncHandler(async (req: Request, res: Response) => {
  const { email, source = 'home' } = req.body as { email: string; source?: string };
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new AppError('Please enter a valid email address.', 400, 'INVALID_EMAIL');
  }
  await NewsletterSubscriber.findOneAndUpdate(
    { email: email.toLowerCase() },
    { email: email.toLowerCase(), isActive: true, source },
    { upsert: true, new: true }
  );
  await notificationService.sendEmail(
    email,
    'Welcome to Dark Power Updates',
    'Thank you for joining Dark Power. Enjoy early updates on fresh batches of Mango, Vanilla, and Rose Chocolate Dates.'
  );
  res.status(201).json({ success: true, message: 'Thank you for subscribing to Dark Power.' });
});

export const submitContactInquiry = asyncHandler(async (req: Request, res: Response) => {
  const { name, email, phone, subject, message } = req.body as {
    name: string;
    email: string;
    phone: string;
    subject: string;
    message: string;
  };
  await notificationService.notifyAdminAlert(
    'contact_inquiry',
    `New Customer Inquiry: ${subject || 'General'}`,
    `From ${name} (${email}, ${phone}): ${message}`,
    {
      name,
      email,
      phone,
      subject,
      message,
    }
  );
  res.status(201).json({
    success: true,
    message: 'Your message has been received by our support team. We will respond within 1 business day.',
  });
});

export const listPublicReviews = asyncHandler(async (req: Request, res: Response) => {
  const { productId, flavour } = req.query as Record<string, string>;
  const cacheKey = `reviews:list:${productId || 'all'}:${flavour?.toLowerCase() || 'all'}`;

  const data = await getOrComputeCached(cacheKey, 15_000, async () => {
    const filter: Record<string, unknown> = { status: 'approved' };

    if (productId) {
      filter.product = productId;
    } else if (flavour) {
      const matchingProducts = await Product.find({ flavour: flavour.toLowerCase() })
        .select('_id')
        .lean();
      filter.product = { $in: matchingProducts.map((p) => p._id) };
    }

    const [rawReviews, ratingStats] = await Promise.all([
      Review.find(filter)
        .select('product authorName city rating title comment isVerifiedPurchase createdAt')
        .populate('product', 'name slug flavour images')
        .sort({ createdAt: -1 })
        .limit(100)
        .lean(),
      Review.aggregate<{ _id: number; count: number }>([
        { $match: { status: 'approved' } },
        { $group: { _id: '$rating', count: { $sum: 1 } } },
      ]),
    ]);

    const reviews = rawReviews.map((rev) => {
      const prod = rev.product as unknown as
        | {
            _id: unknown;
            name: string;
            slug: string;
            flavour?: string;
            images?: Array<{ url: string; alt?: string; isPrimary?: boolean }>;
          }
        | undefined;
      if (prod && Array.isArray(prod.images) && prod.images.length > 1) {
        const primary = prod.images.find((i) => i.isPrimary) || prod.images[0];
        return {
          ...rev,
          product: { ...prod, images: primary ? [primary] : [] },
        };
      }
      return rev;
    });

    const countByStar = new Map(ratingStats.map((r) => [r._id, r.count]));
    const totalReviews = ratingStats.reduce((sum, r) => sum + r.count, 0);
    const ratingSum = ratingStats.reduce((sum, r) => sum + r._id * r.count, 0);
    const averageRating = totalReviews > 0 ? Math.round((ratingSum / totalReviews) * 10) / 10 : 5.0;
    const breakdown = [5, 4, 3, 2, 1].map((stars) => ({
      stars,
      count: countByStar.get(stars) || 0,
    }));

    return {
      reviews,
      summary: { totalReviews, averageRating, breakdown },
    };
  });

  res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate');
  res.json({ success: true, data });
});

export const getSitemapData = asyncHandler(async (_req: Request, res: Response) => {
  const data = await getOrComputeCached('storefront:sitemap', 120_000, async () => {
    const [products, categories, pages, seo] = await Promise.all([
      Product.find({ status: 'published', 'seo.noIndex': { $ne: true } })
        .select('slug updatedAt')
        .lean(),
      Category.find({ isActive: true, 'seo.noIndex': { $ne: true } })
        .select('slug updatedAt')
        .lean(),
      Page.find({ isPublished: true, 'seo.noIndex': { $ne: true } })
        .select('slug updatedAt')
        .lean(),
      SEOSettings.findOne({ key: 'global' }).select('-__v').lean(),
    ]);
    return { products, categories, pages, seo };
  });

  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  res.json({ success: true, data });
});
