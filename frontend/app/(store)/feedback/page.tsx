'use client';

import React, { Suspense, useCallback, useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  ArrowRight,
  CheckCircle2,
  Clock3,
  LoaderCircle,
  MapPin,
  MessageSquarePlus,
  RefreshCcw,
  ShieldCheck,
  Sparkles,
  Star,
} from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { Product, Review } from '@/types';
import { useStore } from '@/context/StoreContext';
import { LuxurySelect } from '@/components/ui/LuxurySelect';

interface ReviewSummary {
  totalReviews: number;
  averageRating: number;
  breakdown: Array<{ stars: number; count: number }>;
}

function getFlavourPillClass(flavour?: string) {
  if (flavour === 'mango') return 'bg-[#E9B84A]/25 border-[#E9B84A] text-[#472807]';
  if (flavour === 'rose') return 'bg-[#FF8AA2]/25 border-[#FF8AA2] text-[#472807]';
  return 'bg-[#FFDEC1] border-[#946B4A]/40 text-[#472807]';
}

function formatReviewDate(value: string) {
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(value));
}

function getInitials(name: string) {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('');
}

const fieldClassName =
  'w-full rounded-2xl border border-[#E3BE9E] bg-[#FFDEC1]/25 px-4 py-3 text-sm text-[#472807] placeholder:text-[#946B4A]/70 transition-colors focus:border-[#7A2326]';

function FeedbackContent() {
  const searchParams = useSearchParams();
  const initialProductId = searchParams.get('productId') || '';

  const { user, showToast } = useStore();
  const [products, setProducts] = useState<Product[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [summary, setSummary] = useState<ReviewSummary>({
    totalReviews: 0,
    averageRating: 5.0,
    breakdown: [5, 4, 3, 2, 1].map((stars) => ({ stars, count: 0 })),
  });
  const [loading, setLoading] = useState(true);
  const [productsLoading, setProductsLoading] = useState(true);
  const [productsError, setProductsError] = useState('');
  const [reviewError, setReviewError] = useState('');
  const [selectedProductFilter, setSelectedProductFilter] = useState(initialProductId);

  const [formProductId, setFormProductId] = useState(initialProductId);
  const [authorName, setAuthorName] = useState('');
  const [city, setCity] = useState('');
  const [rating, setRating] = useState('5');
  const [title, setTitle] = useState('');
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (user?.name && !authorName) {
      setAuthorName(user.name);
    }
  }, [user, authorName]);

  const loadProducts = useCallback(async () => {
    setProductsLoading(true);
    setProductsError('');
    try {
      const data = await apiFetch<{ products: Product[] }>('/products?limit=48');
      setProducts(data.products || []);
      if (data.products?.length > 0) {
        setFormProductId((prev) => prev || data.products[0]._id);
      }
    } catch {
      setProducts([]);
      setProductsError('Products are taking a moment to load.');
    } finally {
      setProductsLoading(false);
    }
  }, []);

  const loadReviews = useCallback(async () => {
    setLoading(true);
    setReviewError('');
    try {
      const qs = selectedProductFilter
        ? `?productId=${encodeURIComponent(selectedProductFilter)}`
        : '';
      const res = await apiFetch<{ reviews: Review[]; summary: ReviewSummary }>(`/reviews${qs}`);
      setReviews(res.reviews || []);
      setSummary(res.summary);
    } catch {
      setReviews([]);
      setReviewError('We could not load the tasting notes right now.');
    } finally {
      setLoading(false);
    }
  }, [selectedProductFilter]);

  useEffect(() => {
    void loadProducts();
  }, [loadProducts]);

  useEffect(() => {
    void loadReviews();
  }, [loadReviews]);

  const scrollToReviewForm = () => {
    document.getElementById('review-form')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formProductId) {
      showToast('Please select a Dark Power product', 'error');
      return;
    }
    setSubmitting(true);
    try {
      await apiFetch<Review>('/reviews', {
        method: 'POST',
        body: JSON.stringify({
          productId: formProductId,
          authorName: (user?.name || authorName).trim(),
          city: city.trim() || undefined,
          rating: Number(rating),
          title: title.trim(),
          comment: comment.trim(),
        }),
      });
      setTitle('');
      setComment('');
      if (!user) setAuthorName('');
      setCity('');
      showToast('Thank you! Your product review is now live.');
      await loadReviews();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to submit review', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="bg-[#FFDEC1] text-[#472807]">
      <section className="bg-[#FFFDF9] border-b border-[#E3BE9E]">
        <div className="luxury-container py-8 sm:py-14 lg:py-16 grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-10 items-center">
          <div className="lg:col-span-8 space-y-3 sm:space-y-4">
            <p className="text-[11px] sm:text-xs uppercase tracking-[0.24em] text-[#946B4A] font-semibold">
              Customer Reviews &amp; Tasting Notes
            </p>
            <h1 className="font-serif text-3xl sm:text-5xl lg:text-[52px] text-[#472807] leading-[1.12]">
              Stories Behind Every Box
            </h1>
            <p className="max-w-2xl text-xs sm:text-base leading-relaxed text-[#946B4A]">
              Read honest tasting notes from customers across India, or add your own impressions
              for our Mango, Vanilla, and Rose creations.
            </p>
            <div className="pt-1 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={scrollToReviewForm}
                className="inline-flex items-center gap-2 rounded-full bg-[#7A2326] px-6 py-3 text-xs sm:text-sm font-semibold text-[#FFFDF9] transition-colors hover:bg-[#472807]"
              >
                Share Your Tasting Note <ArrowRight className="h-4 w-4" />
              </button>
              <span className="text-xs text-[#946B4A]">No account required</span>
            </div>
          </div>

          <div className="lg:col-span-4">
            <div className="rounded-2xl border border-[#E3BE9E] bg-[#FFDEC1]/25 p-5 sm:p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-[#E3BE9E] pb-4">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#946B4A]">
                    Average Rating
                  </p>
                  <div className="mt-1 flex items-baseline gap-1.5">
                    <span className="font-serif text-4xl leading-none text-[#472807]">
                      {summary.averageRating.toFixed(1)}
                    </span>
                    <span className="text-xs text-[#946B4A]">/ 5.0</span>
                  </div>
                </div>
                <div
                  className="flex gap-1"
                  aria-label={`${summary.averageRating.toFixed(1)} out of 5 stars`}
                >
                  {Array.from({ length: 5 }).map((_, index) => (
                    <Star key={index} className="h-4 w-4 fill-[#7A2326] text-[#7A2326]" />
                  ))}
                </div>
              </div>

              <dl className="divide-y divide-[#E3BE9E]/70 text-xs sm:text-sm">
                <div className="flex items-center justify-between py-2">
                  <dt className="text-[#946B4A] font-medium">Published Notes</dt>
                  <dd className="font-serif text-base text-[#472807] font-semibold">
                    {summary.totalReviews}
                  </dd>
                </div>
                <div className="flex items-center justify-between pt-2">
                  <dt className="text-[#946B4A] font-medium">Collections</dt>
                  <dd className="text-[#472807] font-medium">Mango • Vanilla • Rose</dd>
                </div>
              </dl>
            </div>
          </div>
        </div>
      </section>

      <section className="luxury-container py-9 sm:py-14">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="atelier-eyebrow">Browse by collection</p>
            <h2 className="mt-2 font-serif text-3xl text-[#472807] sm:text-4xl">Find your flavour</h2>
          </div>
          <p className="max-w-sm text-xs leading-5 text-[#946B4A] sm:text-right">
            Filter the journal to discover notes on the box you are considering.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Filter reviews by product"
          className="mt-6 flex gap-2 overflow-x-auto pb-2 sm:flex-wrap sm:overflow-visible"
        >
          <button
            type="button"
            role="tab"
            aria-selected={selectedProductFilter === ''}
            onClick={() => setSelectedProductFilter('')}
            className={`shrink-0 rounded-full border px-4 py-2.5 text-xs font-semibold tracking-wide transition-all sm:px-5 sm:text-sm ${
              selectedProductFilter === ''
                ? 'border-[#472807] bg-[#472807] text-[#FFFDF9] shadow-[0_8px_18px_rgba(71,40,7,0.12)]'
                : 'border-[#E3BE9E] bg-[#FFFDF9] text-[#472807] hover:-translate-y-0.5 hover:border-[#7A2326]'
            }`}
          >
            All Products
          </button>
          {products.map((product) => (
            <button
              key={product._id}
              type="button"
              role="tab"
              aria-selected={selectedProductFilter === product._id}
              onClick={() => setSelectedProductFilter(product._id)}
              className={`shrink-0 rounded-full border px-4 py-2.5 text-xs font-semibold tracking-wide transition-all sm:px-5 sm:text-sm ${
                selectedProductFilter === product._id
                  ? 'border-[#472807] bg-[#472807] text-[#FFFDF9] shadow-[0_8px_18px_rgba(71,40,7,0.12)]'
                  : 'border-[#E3BE9E] bg-[#FFFDF9] text-[#472807] hover:-translate-y-0.5 hover:border-[#7A2326]'
              }`}
            >
              {product.name}
            </button>
          ))}
        </div>
      </section>

      <section className="luxury-container pb-14 sm:pb-24">
        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12 lg:gap-10">
          <div className="lg:col-span-7">
            <div className="mb-5 flex items-end justify-between gap-4">
              <div>
                <p className="atelier-eyebrow">From our community</p>
                <h2 className="mt-2 font-serif text-2xl text-[#472807] sm:text-3xl">Tasting notes</h2>
              </div>
              <span className="rounded-full border border-[#E3BE9E] bg-[#FFFDF9]/70 px-3 py-1.5 text-[11px] font-semibold text-[#946B4A]">
                {summary.totalReviews} {summary.totalReviews === 1 ? 'review' : 'reviews'}
              </span>
            </div>

            {loading ? (
              <div className="space-y-4" aria-busy="true" aria-label="Loading reviews">
                {[1, 2, 3].map((item) => (
                  <div
                    key={item}
                    className="h-56 animate-pulse rounded-[1.75rem] border border-[#E3BE9E] bg-[#FFFDF9]/60"
                  />
                ))}
              </div>
            ) : reviewError ? (
              <div className="rounded-[1.75rem] border border-[#E3BE9E] bg-[#FFFDF9] p-8 text-center sm:p-12">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#FFDEC1] text-[#7A2326]">
                  <RefreshCcw className="h-5 w-5" />
                </div>
                <h3 className="mt-4 font-serif text-2xl text-[#472807]">The journal is resting</h3>
                <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-[#946B4A]">{reviewError}</p>
                <button
                  type="button"
                  onClick={() => void loadReviews()}
                  className="mt-5 inline-flex items-center gap-2 rounded-full border border-[#7A2326] px-4 py-2 text-xs font-semibold text-[#7A2326] transition-colors hover:bg-[#7A2326] hover:text-[#FFFDF9]"
                >
                  Try again <RefreshCcw className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : reviews.length === 0 ? (
              <div className="rounded-[1.75rem] border border-[#E3BE9E] bg-[#FFFDF9] p-8 text-center sm:p-12">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#FFDEC1] text-[#7A2326]">
                  <MessageSquarePlus className="h-5 w-5" />
                </div>
                <h3 className="mt-4 font-serif text-2xl text-[#472807]">Be the first to leave a note</h3>
                <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-[#946B4A]">
                  This collection is waiting for its first tasting story. Your experience can help
                  the next customer choose with confidence.
                </p>
                <button
                  type="button"
                  onClick={scrollToReviewForm}
                  className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#472807] px-4 py-2.5 text-xs font-semibold text-[#FFFDF9] transition-transform hover:-translate-y-0.5"
                >
                  Share a review <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {reviews.map((review) => {
                  const product = typeof review.product === 'object' ? review.product : null;
                  const productImage =
                    product?.images?.find((image) => image.isPrimary)?.url || product?.images?.[0]?.url;

                  return (
                    <article
                      key={review._id}
                      className="group relative overflow-hidden rounded-[1.75rem] border border-[#E3BE9E] bg-[#FFFDF9] p-5 shadow-[0_10px_28px_rgba(71,40,7,0.04)] transition-transform hover:-translate-y-0.5 sm:p-7"
                    >
                      <div className="absolute left-0 top-0 h-1 w-24 bg-[#E9B84A] transition-all duration-300 group-hover:w-40" />
                      <div className="flex flex-wrap items-start justify-between gap-4">
                        <div>
                          <div
                            className="flex items-center gap-1"
                            aria-label={`${review.rating} out of 5 stars`}
                          >
                            {Array.from({ length: review.rating }).map((_, index) => (
                              <Star key={index} className="h-4 w-4 fill-[#FF8AA2] text-[#7A2326]" />
                            ))}
                          </div>
                          <p className="mt-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#946B4A]">
                            Tasting note
                          </p>
                        </div>

                        {product && (
                          <Link
                            href={`/products/${product.slug}`}
                            className={`inline-flex max-w-full items-center gap-2 rounded-full border px-3 py-1.5 text-[11px] font-semibold transition-transform hover:-translate-y-0.5 ${getFlavourPillClass(
                              product.flavour
                            )}`}
                          >
                            {productImage && (
                              <span className="relative h-5 w-5 shrink-0 overflow-hidden rounded-full border border-white/60">
                                <Image src={productImage} alt="" fill className="object-cover" />
                              </span>
                            )}
                            <span className="truncate">{product.name}</span>
                            <ArrowRight className="h-3.5 w-3.5 shrink-0" />
                          </Link>
                        )}
                      </div>

                      <div className="relative mt-5 pl-7 sm:pl-9">
                        <span className="absolute -left-1 -top-5 font-serif text-6xl leading-none text-[#E9B84A]/55">“</span>
                        <h3 className="font-serif text-2xl leading-tight text-[#472807] sm:text-3xl">{review.title}</h3>
                        <p className="mt-3 text-sm leading-7 text-[#946B4A] sm:text-base">{review.comment}</p>
                      </div>

                      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#FFDEC1] pt-4">
                        <div className="flex items-center gap-2.5">
                          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#472807] text-xs font-semibold text-[#E9B84A]">
                            {getInitials(review.authorName)}
                          </span>
                          <div className="text-xs">
                            <p className="font-semibold text-[#472807]">{review.authorName}</p>
                            <p className="mt-0.5 flex flex-wrap items-center gap-1 text-[#946B4A]">
                              {review.city && (
                                <>
                                  <MapPin className="h-3 w-3" /> {review.city} <span>•</span>
                                </>
                              )}
                              {formatReviewDate(review.createdAt)}
                            </p>
                          </div>
                        </div>
                        {review.isVerifiedPurchase && (
                          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-emerald-800">
                            <CheckCircle2 className="h-3.5 w-3.5" /> Verified purchase
                          </span>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>

          <aside id="review-form" className="scroll-mt-24 lg:col-span-5 lg:sticky lg:top-28">
            <form
              onSubmit={handleSubmit}
              aria-busy={submitting}
              className="overflow-hidden rounded-[1.75rem] border border-[#E3BE9E] bg-[#FFFDF9] shadow-[0_18px_42px_rgba(71,40,7,0.08)]"
            >
              <div className="bg-[#472807] px-5 py-6 text-[#FFFDF9] sm:px-7 sm:py-7">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#E9B84A]">
                      <MessageSquarePlus className="h-3.5 w-3.5" /> Add product feedback
                    </p>
                    <h2 className="mt-2 font-serif text-3xl text-[#FFFDF9]">Share your experience</h2>
                  </div>
                  <div className="hidden h-11 w-11 items-center justify-center rounded-full border border-[#FFFDF9]/20 bg-[#FFFDF9]/10 sm:flex">
                    <Sparkles className="h-5 w-5 text-[#E9B84A]" />
                  </div>
                </div>
                <p className="mt-3 max-w-md text-xs leading-5 text-[#FFDEC1]/75">
                  A few thoughtful words help others find their perfect Dark Power box.
                </p>
              </div>

              <div className="space-y-5 p-5 sm:p-7">
                <div className="flex items-center gap-3 rounded-2xl border border-[#FFDEC1] bg-[#FFDEC1]/25 px-3.5 py-3">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#E9B84A] text-xs font-bold text-[#472807]">01</span>
                  <div>
                    <p className="text-xs font-semibold text-[#472807]">Choose your box</p>
                    <p className="mt-0.5 text-[11px] text-[#946B4A]">Which flavour did you taste?</p>
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.16em] text-[#946B4A]">
                    Product <span className="text-[#7A2326]">*</span>
                  </label>
                  <LuxurySelect
                    variant="field"
                    value={formProductId}
                    onChange={setFormProductId}
                    ariaLabel="Select product"
                    options={products.map((product) => ({
                      value: product._id,
                      label: product.name,
                      badge: product.flavour,
                    }))}
                    placeholder={productsLoading ? 'Loading products...' : 'Choose a Chocolate Dates box'}
                  />
                  {productsError && (
                    <div className="mt-2 flex items-center justify-between gap-3 text-xs text-[#7A2326]">
                      <span>{productsError}</span>
                      <button type="button" onClick={() => void loadProducts()} className="font-semibold underline underline-offset-2">
                        Retry
                      </button>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="feedback-name" className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.16em] text-[#946B4A]">
                      Your name <span className="text-[#7A2326]">*</span>
                    </label>
                    <input
                      id="feedback-name"
                      type="text"
                      required
                      minLength={2}
                      maxLength={80}
                      autoComplete="name"
                      value={user?.name || authorName}
                      readOnly={Boolean(user?.name)}
                      onChange={(event) => setAuthorName(event.target.value)}
                      placeholder="Full name"
                      className={fieldClassName}
                    />
                  </div>
                  <div>
                    <label htmlFor="feedback-city" className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.16em] text-[#946B4A]">
                      City <span className="font-normal normal-case tracking-normal text-[#946B4A]/70">(optional)</span>
                    </label>
                    <input
                      id="feedback-city"
                      type="text"
                      maxLength={60}
                      autoComplete="address-level2"
                      value={city}
                      onChange={(event) => setCity(event.target.value)}
                      placeholder="Mumbai, Delhi..."
                      className={fieldClassName}
                    />
                  </div>
                </div>

                <div className="flex items-center gap-3 rounded-2xl border border-[#FFDEC1] bg-[#FFDEC1]/25 px-3.5 py-3">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#E9B84A] text-xs font-bold text-[#472807]">02</span>
                  <div>
                    <p className="text-xs font-semibold text-[#472807]">Tell us what stood out</p>
                    <p className="mt-0.5 text-[11px] text-[#946B4A]">Flavour, texture, presentation, or delivery.</p>
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.16em] text-[#946B4A]">
                    Rating <span className="text-[#7A2326]">*</span>
                  </label>
                  <LuxurySelect
                    variant="field"
                    value={rating}
                    onChange={setRating}
                    ariaLabel="Rating"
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
                  <label htmlFor="feedback-title" className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.16em] text-[#946B4A]">
                    Review headline <span className="text-[#7A2326]">*</span>
                  </label>
                  <input
                    id="feedback-title"
                    type="text"
                    required
                    minLength={3}
                    maxLength={120}
                    value={title}
                    onChange={(event) => setTitle(event.target.value)}
                    placeholder="Smooth chocolate snap & real mango core..."
                    className={fieldClassName}
                  />
                </div>

                <div>
                  <label htmlFor="feedback-comment" className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.16em] text-[#946B4A]">
                    Detailed review <span className="text-[#7A2326]">*</span>
                  </label>
                  <textarea
                    id="feedback-comment"
                    rows={5}
                    required
                    minLength={10}
                    maxLength={1200}
                    value={comment}
                    onChange={(event) => setComment(event.target.value)}
                    placeholder="Share what you loved about flavour balance, box presentation, and delivery..."
                    className={`${fieldClassName} resize-y leading-6`}
                  />
                  <p className="mt-1.5 text-right text-[10px] text-[#946B4A]">{comment.length}/1200</p>
                </div>

                <div className="flex items-start gap-2 text-[11px] leading-5 text-[#946B4A]">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#7A2326]" />
                  <span>Your review is published instantly and can be updated by our team if needed.</span>
                </div>

                <button
                  type="submit"
                  disabled={submitting || productsLoading || products.length === 0}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#472807] px-5 py-3.5 text-sm font-semibold tracking-wide text-[#FFFDF9] transition-all hover:-translate-y-0.5 hover:bg-[#7A2326] disabled:cursor-not-allowed disabled:opacity-55"
                >
                  {submitting ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <ArrowRight className="h-4 w-4" />}
                  {submitting ? 'Publishing feedback...' : 'Submit product review'}
                </button>

                <p className="flex items-center justify-center gap-1.5 text-center text-[10px] text-[#946B4A]">
                  <Clock3 className="h-3 w-3" /> Takes about 60 seconds
                </p>
              </div>
            </form>
          </aside>
        </div>
      </section>
    </main>
  );
}

export default function FeedbackPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[60vh] items-center justify-center bg-[#FFDEC1] px-6 text-sm text-[#946B4A]">
          Loading customer feedback...
        </div>
      }
    >
      <FeedbackContent />
    </Suspense>
  );
}
