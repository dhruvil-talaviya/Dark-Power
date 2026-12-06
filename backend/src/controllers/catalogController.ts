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
import { getCachedBootstrap, setCachedBootstrap } from '../utils/bootstrapCache';
import { asyncHandler } from '../utils/helpers';
import { notificationService } from '../services/notificationService';

export const getStorefrontBootstrap = asyncHandler(async (_req: Request, res: Response) => {
  const cachedData = getCachedBootstrap<Record<string, unknown>>();
  if (cachedData) {
    res.setHeader('Cache-Control', 'public, max-age=10, stale-while-revalidate=30');
    res.json({ success: true, data: cachedData });
    return;
  }

  const [settings, seo, banners, categories, faqs, bestSellers, featured, topReviews, totalReviewsCount] =
    await Promise.all([
      WebsiteSettings.findOne({ key: 'global' }).lean(),
      SEOSettings.findOne({ key: 'global' }).lean(),
      Banner.find({ isActive: true }).sort({ displayOrder: 1 }).lean(),
      Category.find({ isActive: true }).sort({ displayOrder: 1 }).lean(),
      FAQ.find({ isActive: true, showOnHome: true }).sort({ displayOrder: 1 }).lean(),
      Product.find({ status: 'published', isBestSeller: true })
        .populate('category', 'name slug')
        .limit(8)
        .lean(),
      Product.find({ status: 'published', isFeatured: true })
        .populate('category', 'name slug')
        .limit(8)
        .lean(),
      Review.find({ status: 'approved', rating: { $gte: 4 } })
        .sort({ isVerifiedPurchase: -1, rating: -1, createdAt: -1 })
        .populate('product', 'name slug')
        .limit(12)
        .lean(),
      Review.countDocuments({ status: 'approved' }),
    ]);

  const productIds = [...new Set([...bestSellers, ...featured].map((p) => String(p._id)))];
  const variants = await ProductVariant.find({
    product: { $in: productIds },
    isActive: true,
  })
    .sort({ weightGrams: 1 })
    .lean();

  const variantsByProduct = new Map<string, typeof variants>();
  for (const v of variants) {
    const pid = String(v.product);
    if (!variantsByProduct.has(pid)) variantsByProduct.set(pid, []);
    variantsByProduct.get(pid)!.push(v);
  }

  const attachVariants = (list: typeof bestSellers) =>
    list.map((p) => ({
      ...p,
      variants: variantsByProduct.get(String(p._id)) || [],
    }));

  const responseData = {
    settings,
    seo,
    banners,
    categories,
    faqs,
    bestSellers: attachVariants(bestSellers),
    featured: attachVariants(featured),
    topReviews,
    totalReviewsCount,
  };

  setCachedBootstrap(responseData);
  res.setHeader('Cache-Control', 'public, max-age=10, stale-while-revalidate=30');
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
    minPrice,
    maxPrice,
    bestSeller,
    featured,
    sort = 'popularity',
    page = '1',
    limit = '12',
  } = req.query as Record<string, string>;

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
            { description: regex },
            { dateVariety: regex },
            { chocolateType: regex },
            { ingredients: regex },
            { highlights: regex },
            { 'seo.keywords': regex },
          ],
        };
      });
    }
  }

  if (category) {
    const cat = await Category.findOne({ slug: category.toLowerCase(), isActive: true }).lean();
    if (cat) {
      filter.category = cat._id;
    } else {
      return res.json({
        success: true,
        data: { products: [], pagination: { page: 1, limit: 12, total: 0, totalPages: 0 } },
      });
    }
  }

  if (chocolateType) {
    filter.chocolateType = { $in: chocolateType.split(',').map((s) => s.trim()) };
  }

  if (ingredient) {
    filter.ingredients = { $regex: ingredient.trim(), $options: 'i' };
  }

  if (req.query.flavour) {
    filter.flavour = String(req.query.flavour).toLowerCase();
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

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(48, Math.max(1, parseInt(limit, 10) || 12));
  const skip = (pageNum - 1) * limitNum;

  const [products, total] = await Promise.all([
    Product.find(filter)
      .populate('category', 'name slug')
      .sort(sortCriteria)
      .skip(skip)
      .limit(limitNum)
      .lean(),
    Product.countDocuments(filter),
  ]);

  const variants = await ProductVariant.find({
    product: { $in: products.map((p) => p._id) },
    isActive: true,
  })
    .sort({ weightGrams: 1 })
    .lean();

  const variantsByProduct = new Map<string, typeof variants>();
  for (const v of variants) {
    const pid = String(v.product);
    if (!variantsByProduct.has(pid)) variantsByProduct.set(pid, []);
    variantsByProduct.get(pid)!.push(v);
  }

  const enriched = products.map((p) => ({
    ...p,
    variants: variantsByProduct.get(String(p._id)) || [],
  }));

  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  res.json({
    success: true,
    data: {
      products: enriched,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.ceil(total / limitNum),
      },
    },
  });
});

export const getProductBySlug = asyncHandler(async (req: Request, res: Response) => {
  const slug = String(req.params.slug);
  const product = await Product.findOne({ slug: slug.toLowerCase(), status: 'published' })
    .populate('category', 'name slug description')
    .lean();

  if (!product) {
    throw new AppError('Chocolate creation not found.', 404, 'PRODUCT_NOT_FOUND');
  }

  const [variants, reviews, relatedRaw] = await Promise.all([
    ProductVariant.find({ product: product._id, isActive: true }).sort({ weightGrams: 1 }).lean(),
    Review.find({ product: product._id, status: 'approved' }).sort({ createdAt: -1 }).limit(20).lean(),
    Product.find({
      _id: { $ne: product._id },
      status: 'published',
      $or: [{ category: product.category }, { chocolateType: product.chocolateType }],
    })
      .populate('category', 'name slug')
      .limit(4)
      .lean(),
  ]);

  const relatedVariants = await ProductVariant.find({
    product: { $in: relatedRaw.map((r) => r._id) },
    isActive: true,
  }).lean();
  const relVarMap = new Map<string, typeof relatedVariants>();
  for (const rv of relatedVariants) {
    const pid = String(rv.product);
    if (!relVarMap.has(pid)) relVarMap.set(pid, []);
    relVarMap.get(pid)!.push(rv);
  }

  const relatedProducts = relatedRaw.map((rp) => ({
    ...rp,
    variants: relVarMap.get(String(rp._id)) || [],
  }));

  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  res.json({
    success: true,
    data: {
      product: { ...product, variants },
      reviews,
      relatedProducts,
    },
  });
});

export const listCategories = asyncHandler(async (_req: Request, res: Response) => {
  const categories = await Category.find({ isActive: true }).sort({ displayOrder: 1 }).lean();
  res.json({ success: true, data: categories });
});

export const getCategoryBySlug = asyncHandler(async (req: Request, res: Response) => {
  const category = await Category.findOne({
    slug: String(req.params.slug).toLowerCase(),
    isActive: true,
  }).lean();
  if (!category) throw new AppError('Collection not found.', 404, 'CATEGORY_NOT_FOUND');

  const products = await Product.find({ category: category._id, status: 'published' })
    .populate('category', 'name slug')
    .sort({ salesCount: -1 })
    .lean();

  const variants = await ProductVariant.find({
    product: { $in: products.map((p) => p._id) },
    isActive: true,
  }).lean();
  const varMap = new Map<string, typeof variants>();
  for (const v of variants) {
    const pid = String(v.product);
    if (!varMap.has(pid)) varMap.set(pid, []);
    varMap.get(pid)!.push(v);
  }

  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  res.json({
    success: true,
    data: {
      category,
      products: products.map((p) => ({ ...p, variants: varMap.get(String(p._id)) || [] })),
    },
  });
});

export const getPageBySlug = asyncHandler(async (req: Request, res: Response) => {
  const page = await Page.findOne({ slug: String(req.params.slug).toLowerCase(), isPublished: true }).lean();
  if (!page) throw new AppError('Page not found.', 404, 'PAGE_NOT_FOUND');
  res.json({ success: true, data: page });
});

export const listFaqs = asyncHandler(async (req: Request, res: Response) => {
  const filter: Record<string, unknown> = { isActive: true };
  if (req.query.category) filter.category = req.query.category;
  const faqs = await FAQ.find(filter).sort({ displayOrder: 1 }).lean();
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
    'Welcome to the Dark Power Atelier List',
    'Thank you for joining Dark Power. Enjoy priority updates on fresh batches of Mango, Vanilla, and Rose Chocolate Dates.'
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
    `New Concierge Inquiry: ${subject || 'General'}`,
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
    message: 'Your message has been received by our concierge. We will respond within 1 business day.',
  });
});

export const listPublicReviews = asyncHandler(async (req: Request, res: Response) => {
  const { productId, flavour } = req.query as Record<string, string>;
  const filter: Record<string, unknown> = { status: 'approved' };

  if (productId) {
    filter.product = productId;
  } else if (flavour) {
    const matchingProducts = await Product.find({ flavour: flavour.toLowerCase() })
      .select('_id')
      .lean();
    filter.product = { $in: matchingProducts.map((p) => p._id) };
  }

  const [reviews, allApproved] = await Promise.all([
    Review.find(filter)
      .populate('product', 'name slug flavour images')
      .sort({ createdAt: -1 })
      .limit(100)
      .lean(),
    Review.find({ status: 'approved' }).select('rating').lean(),
  ]);

  const totalReviews = allApproved.length;
  const averageRating =
    totalReviews > 0
      ? Math.round((allApproved.reduce((s, r) => s + r.rating, 0) / totalReviews) * 10) / 10
      : 5.0;

  const breakdown = [5, 4, 3, 2, 1].map((stars) => ({
    stars,
    count: allApproved.filter((r) => r.rating === stars).length,
  }));

  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  res.json({
    success: true,
    data: {
      reviews,
      summary: { totalReviews, averageRating, breakdown },
    },
  });
});

export const getSitemapData = asyncHandler(async (_req: Request, res: Response) => {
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
    SEOSettings.findOne({ key: 'global' }).lean(),
  ]);
  res.json({ success: true, data: { products, categories, pages, seo } });
});
