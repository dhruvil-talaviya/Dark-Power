'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ChevronRight,
  Heart,
  MessageCircle,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Star,
} from 'lucide-react';
import { Product, ProductVariant, Review } from '@/types';
import { apiFetch, formatINR, isRemoteImageUrl, resolveProductFlavour } from '@/lib/api';
import { useStore } from '@/context/StoreContext';
import { ProductCard } from './ProductCard';
import { BrandLoader } from './BrandLoader';
import { LuxurySelect } from '@/components/ui/LuxurySelect';

const FLAVOUR_THEME: Record<string, { bannerBg: string; border: string; pill: string; label: string }> = {
  mango: {
    bannerBg: 'bg-[#E9B84A]/20',
    border: 'border-[#E9B84A]',
    pill: 'bg-[#E9B84A] text-[#472807]',
    label: 'Mango Flavour',
  },
  vanilla: {
    bannerBg: 'bg-[#E3BE9E]/60',
    border: 'border-[#946B4A]',
    pill: 'bg-[#E3BE9E] text-[#472807]',
    label: 'Vanilla Flavour',
  },
  rose: {
    bannerBg: 'bg-[#FF8AA2]/25',
    border: 'border-[#FF8AA2]',
    pill: 'bg-[#FF8AA2] text-[#472807]',
    label: 'Rose Flavour',
  },
  assorted: {
    bannerBg: 'bg-[#FFDEC1]/50',
    border: 'border-[#946B4A]',
    pill: 'bg-[#FFDEC1] text-[#472807]',
    label: 'Assorted Collection',
  },
};

export function ProductDetailFallbackLoader({ slug }: { slug: string }) {
  const [data, setData] = useState<{
    product: Product;
    reviews: Review[];
    relatedProducts: Product[];
  } | null>(null);
  const [notFoundState, setNotFoundState] = useState(false);
  const [errorState, setErrorState] = useState(false);

  const load = React.useCallback(async () => {
    setErrorState(false);
    setNotFoundState(false);
    try {
      const res = await apiFetch<{
        product: Product;
        reviews: Review[];
        relatedProducts: Product[];
      }>(`/products/${encodeURIComponent(slug)}`, { cache: 'no-store' });
      if (!res?.product) {
        setNotFoundState(true);
        return;
      }
      setData(res);
    } catch (err) {
      const msg = err instanceof Error ? err.message.toLowerCase() : '';
      if (msg.includes('not found')) {
        setNotFoundState(true);
      } else {
        setErrorState(true);
      }
    }
  }, [slug]);

  React.useEffect(() => {
    void load();
  }, [load]);

  if (notFoundState) {
    return (
      <div className="luxury-container py-20 text-center space-y-5">
        <p className="text-xs uppercase tracking-[0.28em] text-[#946B4A] font-semibold">
          404 — Dark Power
        </p>
        <h1 className="font-serif text-4xl text-[#472807]">Flavour Not Found</h1>
        <p className="text-sm text-[#946B4A] max-w-md mx-auto">
          The creation or tasting box you are looking for may have moved or is currently unavailable.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Link
            href="/"
            className="px-6 py-2.5 bg-[#472807] text-[#FFFDF9] rounded-full text-xs uppercase tracking-[0.16em] font-semibold"
          >
            Return Home
          </Link>
          <Link
            href="/products"
            className="px-6 py-2.5 border border-[#472807] text-[#472807] rounded-full text-xs uppercase tracking-[0.16em] font-semibold"
          >
            Browse Products
          </Link>
        </div>
      </div>
    );
  }

  if (errorState) {
    return (
      <div className="luxury-container py-20 text-center space-y-4">
        <h1 className="font-serif text-3xl text-[#472807]">Unable to Load Product</h1>
        <p className="text-sm text-[#946B4A]">Please check your connection and try again.</p>
        <button
          type="button"
          onClick={() => void load()}
          className="px-6 py-2.5 bg-[#7A2326] text-[#FFFDF9] rounded-full text-xs font-semibold uppercase tracking-wider"
        >
          Retry
        </button>
      </div>
    );
  }

  if (!data) {
    return <BrandLoader label="Loading Dark Power creation" />;
  }

  return (
    <ProductDetailClient
      product={data.product}
      initialReviews={data.reviews || []}
      relatedProducts={data.relatedProducts || []}
    />
  );
}

export function ProductDetailClient({
  product,
  initialReviews,
  relatedProducts,
}: {
  product: Product;
  initialReviews: Review[];
  relatedProducts: Product[];
}) {
  const router = useRouter();
  const { settings, addToCart, toggleWishlist, wishlistIds, user, showToast } = useStore();
  const allowAuth = Boolean(settings?.storefrontControls?.enableCustomerAuth);
  const allowCart = Boolean(settings?.storefrontControls?.enableCart);
  const waNum = (settings?.storefrontControls?.whatsappOrderNumber || '919800000000').replace(
    /[^0-9]/g,
    ''
  );

  const primaryImageIndex = Math.max(
    0,
    (product.images || []).findIndex((img) => img.isPrimary)
  );
  const [selectedImageIdx, setSelectedImageIdx] = useState(primaryImageIndex);
  const [zoomActive, setZoomActive] = useState(false);
  const [zoomOrigin, setZoomOrigin] = useState({ x: 50, y: 50 });

  React.useEffect(() => {
    setSelectedImageIdx(
      Math.max(0, (product.images || []).findIndex((img) => img.isPrimary))
    );
  }, [product._id, product.images]);

  const defaultVariant =
    product.variants?.find((v) => v.isDefault) || product.variants?.[0];
  const [selectedVariant, setSelectedVariant] = useState<ProductVariant | undefined>(
    defaultVariant
  );
  const [quantity, setQuantity] = useState(1);
  const [giftMessage, setGiftMessage] = useState('');
  const [adding, setAdding] = useState(false);

  const [reviews, setReviews] = useState<Review[]>(initialReviews);
  const [reviewAuthorName, setReviewAuthorName] = useState('');
  const [reviewCity, setReviewCity] = useState('');
  const [reviewRating, setReviewRating] = useState('5');
  const [reviewTitle, setReviewTitle] = useState('');
  const [reviewComment, setReviewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  const activeImage =
    product.images?.[selectedImageIdx]?.url ||
    product.images?.[0]?.url ||
    '/images/products/darkpower-vanilla.jpg';

  const price = selectedVariant?.price ?? product.basePrice;
  const discountPrice = selectedVariant?.discountPrice ?? product.discountPrice;
  const effectivePrice =
    discountPrice && discountPrice > 0 && discountPrice < price ? discountPrice : price;
  const isWishlisted = wishlistIds.includes(product._id);
  const categoryObj = typeof product.category === 'object' ? product.category : null;

  const flavourKey = resolveProductFlavour(product);
  const fTheme = FLAVOUR_THEME[flavourKey] || FLAVOUR_THEME.vanilla;

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setZoomOrigin({ x, y });
  };

  const handleAddToCart = async (goToCheckout = false) => {
    if (!selectedVariant) return;
    setAdding(true);
    try {
      await addToCart(product._id, selectedVariant._id, quantity, giftMessage || undefined);
      if (goToCheckout) {
        router.push('/checkout');
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to add item', 'error');
    } finally {
      setAdding(false);
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const resolvedName = (user?.name || reviewAuthorName).trim();
    if (resolvedName.length < 2) {
      showToast('Please enter your name to submit a review', 'error');
      return;
    }
    setSubmittingReview(true);
    try {
      const created = await apiFetch<Review>('/reviews', {
        method: 'POST',
        body: JSON.stringify({
          productId: product._id,
          authorName: resolvedName,
          city: reviewCity.trim() || undefined,
          rating: Number(reviewRating),
          title: reviewTitle.trim(),
          comment: reviewComment.trim(),
        }),
      });
      setReviews((prev) => [created, ...prev.filter((r) => r._id !== created._id)]);
      if (!user) setReviewAuthorName('');
      setReviewCity('');
      setReviewTitle('');
      setReviewComment('');
      showToast('Thank you! Your review is now live.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not post review', 'error');
    } finally {
      setSubmittingReview(false);
    }
  };

  return (
    <div className="luxury-container space-y-12 py-8 sm:space-y-24 sm:py-14">
      {/* Breadcrumb Navigation */}
      <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-[#946B4A] overflow-x-auto whitespace-nowrap pb-1">
        <Link href="/" className="hover:text-[#472807]">
          Home
        </Link>
        <ChevronRight className="w-3.5 h-3.5 shrink-0" />
        <Link href="/products" className="hover:text-[#472807]">
          Products
        </Link>
        {flavourKey === 'assorted' ? (
          <>
            <ChevronRight className="w-3.5 h-3.5 shrink-0" />
            <Link href="/combos" className="hover:text-[#472807]">
              Combos
            </Link>
          </>
        ) : categoryObj ? (
          <>
            <ChevronRight className="w-3.5 h-3.5 shrink-0" />
            <Link href={`/collections/${categoryObj.slug}`} className="hover:text-[#472807]">
              {categoryObj.name}
            </Link>
          </>
        ) : null}
        <ChevronRight className="w-3.5 h-3.5 shrink-0" />
        <span className="text-[#472807] font-medium truncate">{product.name}</span>
      </nav>

      {/* Product Main Section */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 sm:gap-10 lg:gap-12">
        {/* Images + Zoom */}
        <div className="lg:col-span-6 space-y-4">
          <div
            onMouseEnter={() => setZoomActive(true)}
            onMouseLeave={() => setZoomActive(false)}
            onMouseMove={handleMouseMove}
            className="relative aspect-[4/5] bg-[#FFFDF9] border border-[#E3BE9E] overflow-hidden cursor-zoom-in rounded-2xl"
          >
            <Image
              src={activeImage}
              alt={product.images?.[selectedImageIdx]?.alt || product.name}
              fill
              priority
              unoptimized={isRemoteImageUrl(activeImage)}
              sizes="(max-width: 1024px) 100vw, 50vw"
              style={
                zoomActive
                  ? {
                      transform: 'scale(1.55)',
                      transformOrigin: `${zoomOrigin.x}% ${zoomOrigin.y}%`,
                    }
                  : undefined
              }
              className="object-cover object-center transition-transform duration-200"
            />
          </div>

          {product.images?.length > 1 && (
            <div className="grid grid-cols-4 gap-3">
              {product.images.map((img, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setSelectedImageIdx(idx)}
                  className={`relative aspect-square bg-[#FFFDF9] rounded-xl border overflow-hidden ${
                    selectedImageIdx === idx
                      ? 'border-[#7A2326] ring-2 ring-[#946B4A]/60'
                      : 'border-[#E3BE9E]'
                  }`}
                >
                  <Image
                    src={img.url}
                    alt={img.alt || product.name}
                    fill
                    unoptimized={isRemoteImageUrl(img.url)}
                    className="object-contain object-center p-1"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Details & Actions */}
        <div className="lg:col-span-6 space-y-6">
          <div className="space-y-3 border-b border-[#E3BE9E] pb-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span
                className={`px-3.5 py-1 rounded-full text-[11px] uppercase tracking-[0.18em] font-semibold ${fTheme.pill}`}
              >
                {fTheme.label}
              </span>
              {product.reviewCount > 0 && (
                <span className="inline-flex items-center gap-1 text-xs font-medium text-[#472807]">
                  <Star className="w-3.5 h-3.5 fill-[#946B4A] text-[#946B4A]" />
                  {product.averageRating.toFixed(1)} ({product.reviewCount} reviews)
                </span>
              )}
            </div>

            <h1 className="font-serif text-4xl leading-[0.95] text-[#29150F] sm:text-6xl">{product.name}</h1>
            <p className="text-sm text-[#946B4A]">{product.shortDescription}</p>

            <div className="flex items-baseline gap-3 pt-1">
              <span className="text-2xl font-semibold text-[#472807]">
                {formatINR(effectivePrice)}
              </span>
              {effectivePrice < price && (
                <>
                  <span className="text-base text-[#946B4A]/60 line-through">
                    {formatINR(price)}
                  </span>
                  <span className="text-xs uppercase tracking-wider px-3 py-0.5 rounded-full bg-[#946B4A]/25 text-[#472807] font-medium">
                    Save {Math.round(((price - effectivePrice) / price) * 100)}%
                  </span>
                </>
              )}
            </div>
            {selectedVariant && (
              <p className="text-xs text-[#946B4A]">
                Net Weight: {selectedVariant.weightGrams}g
              </p>
            )}
          </div>

          <p className="text-sm sm:text-base text-[#7A2326] leading-relaxed">
            {product.description}
          </p>

          {/* Editable Highlights & Craft Quick Facts */}
          {product.highlights?.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {product.highlights.map((hl) => (
                <span
                  key={hl}
                  className="text-[11px] px-3 py-1 rounded-full bg-[#FFFDF9] border border-[#E3BE9E] text-[#7A2326] font-medium"
                >
                  {hl}
                </span>
              ))}
            </div>
          )}

          <div className="grid grid-cols-3 gap-2.5 border-y border-[#3B2118]/15 py-4 text-center">
            <div className="border-r border-[#3B2118]/10 px-2.5">
              <p className="text-[10px] uppercase tracking-wider text-[#946B4A]">Date Variety</p>
              <p className="text-xs font-semibold text-[#472807] mt-0.5">
                {product.dateVariety || 'Royal Medjool'}
              </p>
            </div>
            <div className="border-r border-[#3B2118]/10 px-2.5">
              <p className="text-[10px] uppercase tracking-wider text-[#946B4A]">Chocolate Base</p>
              <p className="text-xs font-semibold text-[#472807] capitalize mt-0.5">
                {product.chocolateType} {product.cacaoPercentage ? `(${product.cacaoPercentage}%)` : ''}
              </p>
            </div>
            <div className="px-2.5">
              <p className="text-[10px] uppercase tracking-wider text-[#946B4A]">Best Before</p>
              <p className="text-xs font-semibold text-[#472807] mt-0.5">
                {product.shelfLifeDays || 45} Days
              </p>
            </div>
          </div>

          {/* Weight / Box Size Selector */}
          {product.variants?.length > 0 && (
            <div className="space-y-2.5">
              <label className="text-xs uppercase tracking-[0.18em] text-[#472807] font-semibold block">
                Available Packaging Sizes
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {product.variants.map((v) => {
                  const active = selectedVariant?._id === v._id;
                  const vPrice =
                    v.discountPrice && v.discountPrice > 0 && v.discountPrice < v.price
                      ? v.discountPrice
                      : v.price;
                  return (
                    <button
                      key={v._id}
                      type="button"
                      onClick={() => setSelectedVariant(v)}
                        className={`p-3.5 text-left border transition-colors ${
                        active
                          ? 'bg-[#7A2326] text-[#FFFDF9] border-[#7A2326]'
                          : 'bg-[#FFFDF9] text-[#472807] border-[#E3BE9E] hover:border-[#946B4A]'
                      }`}
                    >
                      <div className="flex justify-between items-center text-sm font-medium">
                        <span>{v.label}</span>
                        <span>{formatINR(vPrice)}</span>
                      </div>
                      <p
                        className={`text-[11px] mt-1 ${
                          active ? 'text-[#E3BE9E]' : 'text-[#946B4A]'
                        }`}
                      >
                        {v.weightGrams}g
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Optional Gift Message & Actions */}
          {allowCart ? (
            <>
              <div>
                <label className="text-xs uppercase tracking-[0.16em] text-[#946B4A] block mb-1.5">
                  Complimentary Gift Card Message (Optional)
                </label>
                <input
                  type="text"
                  maxLength={250}
                  value={giftMessage}
                  onChange={(e) => setGiftMessage(e.target.value)}
                  placeholder="Write a personal note for your box..."
                  className="w-full px-4 py-2.5 bg-[#FFFDF9] border border-[#E3BE9E] rounded-xl text-sm focus:outline-none focus:border-[#946B4A]"
                />
              </div>

              <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3 pt-2">
                <div className="flex items-center gap-3">
                  <div className="inline-flex items-center border border-[#E3BE9E] rounded-full bg-[#FFFDF9] h-12">
                    <button
                      type="button"
                      aria-label="Decrease quantity"
                      onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                      className="px-4 h-full hover:text-[#7A2326]"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <span className="px-4 text-sm font-medium">{quantity}</span>
                    <button
                      type="button"
                      aria-label="Increase quantity"
                      onClick={() =>
                        setQuantity((q) => Math.min(selectedVariant?.stock || 20, q + 1))
                      }
                      className="px-4 h-full hover:text-[#7A2326]"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>

                  {allowAuth && (
                    <button
                      type="button"
                      onClick={() => toggleWishlist(product._id)}
                      aria-label="Save to wishlist"
                      className="sm:hidden w-12 h-12 border border-[#E3BE9E] rounded-full bg-[#FFFDF9] flex items-center justify-center hover:border-[#946B4A]"
                    >
                      <Heart className={`w-5 h-5 ${isWishlisted ? 'fill-[#946B4A] text-[#946B4A]' : 'text-[#472807]'}`} />
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  disabled={adding || !selectedVariant || selectedVariant.stock <= 0}
                  onClick={() => handleAddToCart(false)}
                  className="w-full sm:w-auto sm:flex-1 min-w-[160px] min-h-[48px] px-6 py-3 bg-[#7A2326] text-[#FFFDF9] rounded-full text-sm tracking-wide font-semibold hover:bg-[#472807] transition-colors inline-flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  <ShoppingBag className="w-4 h-4 shrink-0" />
                  {adding ? 'Adding...' : 'Add to Bag'}
                </button>

                <button
                  type="button"
                  disabled={adding || !selectedVariant || selectedVariant.stock <= 0}
                  onClick={() => handleAddToCart(true)}
                  className="w-full sm:w-auto min-h-[48px] px-7 py-3 bg-[#946B4A] text-[#472807] rounded-full text-sm tracking-wide font-semibold hover:bg-[#472807] hover:text-[#FFFDF9] transition-colors disabled:opacity-50"
                >
                  Buy Now
                </button>

                {allowAuth && (
                  <button
                    type="button"
                    onClick={() => toggleWishlist(product._id)}
                    aria-label="Save to wishlist"
                    className="hidden sm:flex w-12 h-12 border border-[#E3BE9E] rounded-full bg-[#FFFDF9] items-center justify-center hover:border-[#946B4A]"
                  >
                    <Heart className={`w-5 h-5 ${isWishlisted ? 'fill-[#946B4A] text-[#946B4A]' : 'text-[#472807]'}`} />
                  </button>
                )}
              </div>
            </>
          ) : (
            <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3 pt-2">
              <a
                href={`https://wa.me/${waNum}?text=${encodeURIComponent(
                  `Hi Dark Power, I would like to order / enquire about ${product.name} (${selectedVariant?.label || 'Standard Box'} - ${formatINR(effectivePrice)}).`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full sm:w-auto sm:flex-1 min-h-[48px] px-7 py-3 bg-[#7A2326] text-[#FFFDF9] rounded-full text-sm tracking-wide font-semibold hover:bg-[#472807] transition-colors inline-flex items-center justify-center gap-2 shadow-sm"
              >
                <MessageCircle className="w-4 h-4 shrink-0" />
                <span>Order on WhatsApp</span>
              </a>
              {allowAuth && (
                <button
                  type="button"
                  onClick={() => toggleWishlist(product._id)}
                  aria-label="Save to wishlist"
                  className="w-12 h-12 border border-[#E3BE9E] rounded-full bg-[#FFFDF9] inline-flex items-center justify-center hover:border-[#946B4A]"
                >
                  <Heart className={`w-5 h-5 ${isWishlisted ? 'fill-[#946B4A] text-[#946B4A]' : 'text-[#472807]'}`} />
                </button>
              )}
            </div>
          )}

          {/* Ingredients & Editable Product Specifications (no fabricated claims) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            <div className="p-5 bg-[#FFFDF9] border border-[#E3BE9E] rounded-2xl space-y-2.5">
              <h2 className="font-serif text-lg text-[#472807]">Ingredients</h2>
              <ul className="text-xs text-[#946B4A] space-y-1.5 list-disc list-inside">
                {product.ingredients.map((ing) => (
                  <li key={ing}>{ing}</li>
                ))}
              </ul>
              {product.allergens?.length > 0 && (
                <p className="text-[11px] text-[#472807] pt-2 border-t border-[#FFDEC1]">
                  <strong>Allergens:</strong> {product.allergens.join(', ')}
                </p>
              )}
            </div>

            <div className="p-5 bg-[#FFFDF9] border border-[#E3BE9E] rounded-2xl space-y-2.5">
              <h2 className="font-serif text-lg text-[#472807]">Product Specifications</h2>
              <div className="text-xs text-[#946B4A] space-y-1.5">
                {product.specifications?.length ? (
                  product.specifications.map((spec, idx) => (
                    <div key={idx} className="flex justify-between gap-2 border-b border-[#FFDEC1] pb-1 last:border-none">
                      <span>{spec.label}</span>
                      <span className="text-[#472807] font-medium text-right">{spec.value}</span>
                    </div>
                  ))
                ) : (
                  <>
                    <div className="flex justify-between">
                      <span>Flavour</span>
                      <span className="text-[#472807] capitalize">{flavourKey}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Date Variety</span>
                      <span className="text-[#472807]">{product.dateVariety}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Selected Weight</span>
                      <span className="text-[#472807]">
                        {selectedVariant?.weightGrams || 360}g
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>Shelf Life</span>
                      <span className="text-[#472807]">{product.shelfLifeDays} days</span>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5 text-xs text-[#946B4A]">
            <ShieldCheck className="w-4 h-4 text-[#946B4A]" />
            <span>Store in a cool, dry place between 16°C and 20°C</span>
          </div>
        </div>
      </div>

      {/* Product FAQs */}
      {product.faqs?.length > 0 && (
        <section className="border-t border-[#E3BE9E] pt-14">
          <h2 className="font-serif text-2xl text-[#472807] mb-6">Product Questions</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {product.faqs.map((faq, idx) => (
              <div key={idx} className="p-6 bg-[#FFFDF9] border border-[#E3BE9E] rounded-2xl">
                <h3 className="font-serif text-lg text-[#472807]">{faq.question}</h3>
                <p className="text-sm text-[#946B4A] mt-2 leading-relaxed">{faq.answer}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Customer Reviews */}
      <section className="border-t border-[#E3BE9E] pt-14 grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-7 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-serif text-2xl sm:text-3xl text-[#472807]">
              Customer Reviews ({reviews.length})
            </h2>
            <Link
              href={`/feedback?productId=${product._id}`}
              className="text-xs uppercase tracking-[0.16em] font-semibold text-[#7A2326] underline underline-offset-4 hover:text-[#472807]"
            >
              See All Customer Feedback
            </Link>
          </div>
          {reviews.length === 0 ? (
            <p className="text-sm text-[#946B4A]">
              Be the first connoisseur to share your impressions of {product.name}.
            </p>
          ) : (
            <div className="space-y-4">
              {reviews.map((rev) => (
                <div key={rev._id} className="p-6 bg-[#FFFDF9] border border-[#E3BE9E] rounded-2xl space-y-2.5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1">
                      {Array.from({ length: rev.rating }).map((_, i) => (
                        <Star key={i} className="w-3.5 h-3.5 fill-[#FF8AA2] text-[#7A2326]" />
                      ))}
                    </div>
                    {rev.isVerifiedPurchase && (
                      <span className="text-[10px] uppercase tracking-widest text-emerald-800 bg-emerald-50 px-2.5 py-0.5 rounded-full">
                        Verified Purchase
                      </span>
                    )}
                  </div>
                  <h3 className="font-serif text-lg text-[#472807]">{rev.title}</h3>
                  <p className="text-sm text-[#472807]/80 leading-relaxed">{rev.comment}</p>
                  <p className="text-xs text-[#946B4A] pt-1">
                    {rev.authorName}
                    {rev.city ? ` • ${rev.city}` : ''} •{' '}
                    {new Date(rev.createdAt).toLocaleDateString('en-IN')}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-5">
          <form
            onSubmit={handleReviewSubmit}
            className="p-6 sm:p-7 bg-[#FFFDF9] border border-[#E3BE9E] rounded-2xl space-y-4"
          >
            <div>
              <p className="text-[11px] uppercase tracking-[0.2em] text-[#7A2326] font-semibold">
                Product Feedback
              </p>
              <h3 className="font-serif text-2xl text-[#472807] mt-1">
                Write a Review for {product.name}
              </h3>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs uppercase tracking-wider text-[#946B4A] block mb-1 font-semibold">
                  Your Name *
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  value={user?.name || reviewAuthorName}
                  readOnly={Boolean(user?.name)}
                  onChange={(e) => setReviewAuthorName(e.target.value)}
                  placeholder="Full Name"
                  className="w-full px-3.5 py-2.5 bg-[#FFDEC1]/30 border border-[#E3BE9E] rounded-xl text-sm text-[#472807]"
                />
              </div>
              <div>
                <label className="text-xs uppercase tracking-wider text-[#946B4A] block mb-1 font-semibold">
                  City (Optional)
                </label>
                <input
                  type="text"
                  value={reviewCity}
                  onChange={(e) => setReviewCity(e.target.value)}
                  placeholder="Mumbai, Delhi..."
                  className="w-full px-3.5 py-2.5 bg-[#FFDEC1]/30 border border-[#E3BE9E] rounded-xl text-sm text-[#472807]"
                />
              </div>
            </div>
            <div>
              <label className="text-xs uppercase tracking-wider text-[#946B4A] block mb-1 font-semibold">
                Rating *
              </label>
              <LuxurySelect
                variant="field"
                value={reviewRating}
                onChange={setReviewRating}
                ariaLabel="Product Rating"
                options={[
                  { value: '5', label: '5 Stars — Exceptional' },
                  { value: '4', label: '4 Stars — Very Good' },
                  { value: '3', label: '3 Stars — Enjoyable' },
                  { value: '2', label: '2 Stars — Fair' },
                  { value: '1', label: '1 Star — Needs Improvement' },
                ]}
              />
            </div>
            <div>
              <label className="text-xs uppercase tracking-wider text-[#946B4A] block mb-1 font-semibold">
                Headline *
              </label>
              <input
                type="text"
                required
                minLength={3}
                value={reviewTitle}
                onChange={(e) => setReviewTitle(e.target.value)}
                placeholder="Refined texture & balanced sweetness..."
                className="w-full px-3.5 py-2.5 bg-[#FFDEC1]/30 border border-[#E3BE9E] rounded-xl text-sm text-[#472807]"
              />
            </div>
            <div>
              <label className="text-xs uppercase tracking-wider text-[#946B4A] block mb-1 font-semibold">
                Your Review *
              </label>
              <textarea
                rows={3}
                required
                minLength={10}
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                placeholder="Share your thoughts on flavour, packaging, and delivery..."
                className="w-full px-3.5 py-2.5 bg-[#FFDEC1]/30 border border-[#E3BE9E] rounded-xl text-sm text-[#472807]"
              />
            </div>
            <button
              type="submit"
              disabled={submittingReview}
              className="w-full py-3.5 bg-[#7A2326] text-[#FFFDF9] rounded-full text-sm tracking-wide font-semibold hover:bg-[#472807] transition-colors"
            >
              {submittingReview ? 'Submitting...' : 'Submit Review'}
            </button>
          </form>
        </div>
      </section>

      {/* Related Products */}
      {relatedProducts.length > 0 && (
        <section className="border-t border-[#E3BE9E] pt-14">
          <h2 className="font-serif text-2xl sm:text-3xl text-[#472807] mb-8">
            Explore Other Signature Flavours
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {relatedProducts.slice(0, 3).map((rp) => (
              <ProductCard key={rp._id} product={rp} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
