'use client';

import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  CheckCircle2,
  Mail,
  MessageSquareQuote,
  Star,
} from 'lucide-react';
import { Banner, Category, FAQ, Product, Review, WebsiteSettings } from '@/types';
import { apiFetch, formatINR, isRemoteImageUrl } from '@/lib/api';
import { useStore } from '@/context/StoreContext';
import { LazyVideo } from '@/components/ui/LazyVideo';
import { AnimatedLuxuryButton } from '@/components/ui/AnimatedLuxuryButton';

interface HomeClientProps {
  settings: WebsiteSettings | null;
  banners: Banner[];
  categories: Category[];
  featured: Product[];
  bestSellers: Product[];
  faqs: FAQ[];
  topReviews?: Review[];
  totalReviewsCount?: number;
}

const COLLECTION_IDENTITIES = [
  {
    slug: 'mango',
    productSlug: 'mango-chocolate-dates',
    title: 'Mango Chocolate Dates',
    eyebrow: 'Collection I • Alphonso Mango',
    description:
      'Sun-ripened Alphonso mango ganache nestled inside soft Royal Medjool dates and coated in satin chocolate with a mango-yellow and champagne gold identity.',
    image: '/images/products/darkpower-mango-box.jpg',
    accentBg: 'bg-[#E9B84A]/18',
    accentBorder: 'border-[#E9B84A]/60',
    accentTag: 'bg-[#E9B84A] text-[#472807]',
    notes: ['Alphonso Mango Ganache', 'Royal Medjool Dates', 'Mango Gold Box'],
  },
  {
    slug: 'vanilla',
    productSlug: 'vanilla-chocolate-dates',
    title: 'Vanilla Chocolate Dates',
    eyebrow: 'Collection II • Ivory Vanilla Bean',
    description:
      'Velvety vanilla bean cream paired with roasted almond praline inside whole Medjool dates, draped in smooth chocolate inside an ivory & champagne gold box.',
    image: '/images/products/darkpower-vanilla-box.jpg',
    accentBg: 'bg-[#E3BE9E]/45',
    accentBorder: 'border-[#946B4A]/60',
    accentTag: 'bg-[#E3BE9E] text-[#472807]',
    notes: ['Vanilla Bean Infusion', 'Roasted Almond Praline', 'Ivory & Champagne Box'],
  },
  {
    slug: 'rose',
    productSlug: 'rose-chocolate-dates',
    title: 'Rose Chocolate Dates',
    eyebrow: 'Collection III • Damask Rose',
    description:
      'Delicate Damask rose petals and roasted pistachios folded into whole Medjool dates and finished in rose-ivory couverture inside a dusty pink & rose gold box.',
    image: '/images/products/darkpower-rose-box.jpg',
    accentBg: 'bg-[#FF8AA2]/20',
    accentBorder: 'border-[#FF8AA2]/70',
    accentTag: 'bg-[#FF8AA2] text-[#472807]',
    notes: ['Dried Rose Petals', 'Roasted Pistachios', 'Dusty Pink & Rose Gold Box'],
  },
];

const TASTING_LOOKBOOK = [
  {
    key: 'mango',
    shortLabel: 'Mango',
    label: 'Alphonso Mango',
    chapter: 'Expression I • Ratnagiri Harvest',
    headline: 'Alphonso Mango & Dark Couverture',
    productSlug: 'mango-chocolate-dates',
    image: '/images/products/darkpower-mango.jpg',
    description:
      'Sun-ripened Ratnagiri Alphonso mango cream folded into hand-pitted Royal Medjool dates and finished beneath a satin dark chocolate coat.',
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
    chapter: 'Expression II • Madagascar Bourbon',
    headline: 'Vanilla Bean & Roasted Almond Praline',
    productSlug: 'vanilla-chocolate-dates',
    image: '/images/products/darkpower-vanilla.jpg',
    description:
      'Fragrant Madagascar vanilla bean cream and slow-roasted almond praline tucked inside tender Medjool dates, cloaked in smooth chocolate.',
    specs: [
      { label: 'Outer Shell', value: 'Velvet couverture with signature ivory drizzle' },
      { label: 'Fruit Heart', value: 'Whole hand-pitted Royal Medjool date' },
      { label: 'Signature Filling', value: 'Vanilla bean cremeux & crushed roasted almonds' },
      { label: 'Serving & Boxes', value: 'Pair with espresso • 180g, 360g & 720g' },
    ],
  },
  {
    key: 'rose',
    shortLabel: 'Rose',
    label: 'Damask Rose',
    chapter: 'Expression III • Kannauj Floral',
    headline: 'Damask Rose & Green Pistachio',
    productSlug: 'rose-chocolate-dates',
    image: '/images/products/rose-pistachio-dates.jpg',
    description:
      'Aromatic Damask rose ganache and crisp roasted pistachios wrapped in plump Medjool dates and crowned with dried rose petals.',
    specs: [
      { label: 'Outer Shell', value: 'Silky couverture dusted with crimson rose petals' },
      { label: 'Fruit Heart', value: 'Whole hand-pitted Royal Medjool date' },
      { label: 'Signature Filling', value: 'Kannauj rose cream & roasted green pistachios' },
      { label: 'Serving & Boxes', value: 'Festive & hospitality gifting • 180g, 360g & 720g' },
    ],
  },
];

export function HomeClient({
  settings,
  banners: initialBanners,
  featured: initialFeatured = [],
  bestSellers: initialBestSellers = [],
  topReviews: initialTopReviews = [],
  totalReviewsCount: initialTotalReviewsCount = 0,
}: HomeClientProps) {
  const { settings: liveSettings, settingsLoaded, storefrontVersion } = useStore();
  const resolvedSettings = liveSettings || settings;
  const awaitingLiveSettings = !resolvedSettings && !settingsLoaded;

  const [banners, setBanners] = useState<Banner[]>(initialBanners);
  const [featured, setFeatured] = useState<Product[]>(initialFeatured);
  const [bestSellers, setBestSellers] = useState<Product[]>(initialBestSellers);
  const [topReviews, setTopReviews] = useState<Review[]>(initialTopReviews);
  const [totalReviewsCount, setTotalReviewsCount] = useState<number>(initialTotalReviewsCount);

  useEffect(() => {
    setBanners(initialBanners);
    setFeatured(initialFeatured);
    setBestSellers(initialBestSellers);
    setTopReviews(initialTopReviews);
    setTotalReviewsCount(initialTotalReviewsCount);
  }, [initialBanners, initialFeatured, initialBestSellers, initialTopReviews, initialTotalReviewsCount]);

  useEffect(() => {
    if (storefrontVersion === 0) return;
    let active = true;
    apiFetch<{
      banners?: Banner[];
      featured?: Product[];
      bestSellers?: Product[];
      topReviews?: Review[];
      totalReviewsCount?: number;
    }>('/storefront/bootstrap', { cache: 'no-store' })
      .then((res) => {
        if (!active || !res) return;
        if (Array.isArray(res.banners)) setBanners(res.banners);
        if (Array.isArray(res.featured)) setFeatured(res.featured);
        if (Array.isArray(res.bestSellers)) setBestSellers(res.bestSellers);
        if (Array.isArray(res.topReviews)) setTopReviews(res.topReviews);
        if (typeof res.totalReviewsCount === 'number') setTotalReviewsCount(res.totalReviewsCount);
      })
      .catch(() => {
        // Keep currently rendered content if background refresh fails
      });
    return () => {
      active = false;
    };
  }, [storefrontVersion]);

  const [activeTastingKey, setActiveTastingKey] = useState<'mango' | 'vanilla' | 'rose'>('mango');
  const [reviewsPaused, setReviewsPaused] = useState(false);

  const heroBanner = banners.find((b) => b.placement === 'hero') || {
    title: 'Luxury Chocolate Dates, Perfected in Three Signature Flavours.',
    subtitle:
      'Discover Dark Power—hand-pitted Royal Medjool dates wrapped in velvet couverture across Mango, Vanilla, and Rose. Crafted for refined indulgence and thoughtful gifting across India.',
    ctaLabel: 'Explore Products',
    ctaHref: '/products',
    secondaryCtaLabel: 'Our Story',
    secondaryCtaHref: '/about',
    imageUrl: '/images/hero/hero-dates-chocolate.jpg',
    imageAlt: 'Dark Power Luxury Chocolate Dates',
  };

  const sections = resolvedSettings?.homepageSections || {};
  const editorial = resolvedSettings?.editorialContent || {};
  const activeTaste =
    TASTING_LOOKBOOK.find((t) => t.key === activeTastingKey) || TASTING_LOOKBOOK[0];

  const carouselCfg = resolvedSettings?.heroCarousel;
  const carouselEnabled = carouselCfg?.enabled !== false;
  const autoPlayMs = Math.max(1000, Number(carouselCfg?.autoPlayMs || 4500));
  const animationStyle = carouselCfg?.animationStyle || 'kenburns';
  const carouselSize = carouselCfg?.carouselSize || 'standard';
  const heroHeightClass =
    carouselSize === 'compact'
      ? 'w-full h-[240px] sm:aspect-[2/1] sm:h-auto lg:h-[420px]'
      : carouselSize === 'grand'
        ? 'w-full aspect-[4/5] sm:aspect-[4/3] md:aspect-[16/9]'
        : 'w-full aspect-square sm:aspect-[4/3] md:aspect-[2/1]';

  const fallbackSlides: Array<{
    imageUrl: string;
    mobileImageUrl?: string;
    caption?: string;
  }> = [
    {
      imageUrl: heroBanner.imageUrl || '/images/hero/hero-dates-chocolate.jpg',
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
  ];

  const heroSlides =
    carouselCfg?.slides && carouselCfg.slides.length > 0
      ? carouselCfg.slides.filter((s) => Boolean(s.imageUrl && s.imageUrl.trim()))
      : fallbackSlides;

  const effectiveSlides = heroSlides.length > 0 ? heroSlides : fallbackSlides;
  const [slideIdx, setSlideIdx] = useState(0);
  const [carouselPaused, setCarouselPaused] = useState(false);
  const touchStartXRef = React.useRef<number | null>(null);

  useEffect(() => {
    setSlideIdx(0);
  }, [effectiveSlides.length]);

  const activeSlideIndex = slideIdx % effectiveSlides.length;

  useEffect(() => {
    if (!carouselEnabled || carouselPaused || effectiveSlides.length <= 1) return;
    const timer = setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % effectiveSlides.length);
    }, autoPlayMs);
    return () => clearInterval(timer);
  }, [carouselEnabled, carouselPaused, effectiveSlides.length, autoPlayMs]);

  const handleCarouselTouchStart = (e: React.TouchEvent<HTMLElement>) => {
    touchStartXRef.current = e.touches[0]?.clientX ?? null;
    setCarouselPaused(true);
  };

  const handleCarouselTouchEnd = (e: React.TouchEvent<HTMLElement>) => {
    const startX = touchStartXRef.current;
    touchStartXRef.current = null;
    setCarouselPaused(false);
    if (startX === null || !carouselEnabled || effectiveSlides.length <= 1) return;
    const endX = e.changedTouches[0]?.clientX;
    if (typeof endX !== 'number') return;
    const deltaX = endX - startX;
    if (Math.abs(deltaX) < 40) return;
    setSlideIdx((prev) =>
      deltaX < 0
        ? (prev + 1) % effectiveSlides.length
        : (prev - 1 + effectiveSlides.length) % effectiveSlides.length
    );
  };

  return (
    <div className="bg-[#FFDEC1] text-[#472807]">
      {/* 3. PURE AUTOMATED FULL-WIDTH HERO CAROUSEL (Zero Overlay Text, Zero Buttons — Auto-Cycles by Seconds + Mobile Swipe) */}
      <section
        className="relative w-full overflow-hidden bg-[#FFFDF9] border-b border-[#E3BE9E]"
        onMouseEnter={() => setCarouselPaused(true)}
        onMouseLeave={() => setCarouselPaused(false)}
        onTouchStart={handleCarouselTouchStart}
        onTouchEnd={handleCarouselTouchEnd}
      >
        <div className={`relative w-full ${heroHeightClass} overflow-hidden bg-[#FFFDF9]`}>
          {awaitingLiveSettings ? (
            <div
              aria-hidden="true"
              className="w-full h-full animate-pulse bg-gradient-to-r from-[#F1E8DA] via-[#FBF8F1] to-[#F1E8DA]"
            />
          ) : (() => {
            const visibleSlides = carouselEnabled ? effectiveSlides : [effectiveSlides[0]];
            const len = visibleSlides.length;
            const nextSlideIdx = (activeSlideIndex + 1) % len;
            const prevSlideIdx = (activeSlideIndex - 1 + len) % len;

            return visibleSlides.map((slide, idx) => {
              const isActive = idx === activeSlideIndex;
              const shouldRenderMedia =
                idx === 0 || isActive || idx === nextSlideIdx || idx === prevSlideIdx;
              const isVideoSlide = /\.(mp4|webm|ogg|mov)(\?|$)/i.test(slide.imageUrl || '');
              const slideOffset =
                animationStyle === 'slide'
                  ? isActive
                    ? '0%'
                    : idx === prevSlideIdx
                      ? '-100%'
                      : '100%'
                  : '0%';

              return (
                <motion.div
                  key={`${slide.imageUrl}-${idx}`}
                  initial={false}
                  animate={{
                    opacity: isActive ? 1 : 0,
                    scale: 1,
                    x: slideOffset,
                  }}
                  transition={{
                    opacity: { duration: 0.85, ease: 'easeInOut' },
                    x: { duration: 0.8, ease: 'easeOut' },
                  }}
                  style={{ zIndex: isActive ? 2 : 1 }}
                  className="absolute inset-0 w-full h-full pointer-events-none select-none overflow-hidden bg-[#FFFDF9]"
                >
                  {shouldRenderMedia &&
                    (isVideoSlide ? (
                      <LazyVideo
                        src={slide.imageUrl}
                        eager={idx === 0}
                        aria-label={slide.caption || 'Dark Power Luxury Chocolate Dates'}
                        className="w-full h-full object-cover object-center block"
                      />
                    ) : (
                      <>
                        <Image
                          src={slide.imageUrl}
                          alt={slide.caption || 'Dark Power Luxury Chocolate Dates'}
                          fill
                          priority={idx === 0}
                          loading={idx === 0 ? 'eager' : 'lazy'}
                          unoptimized={isRemoteImageUrl(slide.imageUrl)}
                          sizes="100vw"
                          className="hidden md:block object-cover object-center"
                        />
                        <Image
                          src={slide.mobileImageUrl?.trim() || slide.imageUrl}
                          alt={slide.caption || 'Dark Power Luxury Chocolate Dates'}
                          fill
                          priority={idx === 0}
                          loading={idx === 0 ? 'eager' : 'lazy'}
                          unoptimized={isRemoteImageUrl(slide.mobileImageUrl?.trim() || slide.imageUrl)}
                          sizes="100vw"
                          className="md:hidden object-cover object-center"
                        />
                      </>
                    ))}
                </motion.div>
              );
            });
          })()}
        </div>
      </section>

      {/* 4, 5. ABOUT DARK POWER & SIGNATURE INTRODUCTION (Clean Mobile & Desktop Spacing) */}
      <section className="bg-[#FFFDF9] border-b border-[#E3BE9E]">
        <div className="luxury-container py-7 sm:py-12 lg:py-14">
          <div className="max-w-4xl mx-auto text-center space-y-4 sm:space-y-6">
            <p className="text-[10px] sm:text-xs uppercase tracking-[0.22em] text-[#946B4A] font-semibold">
              About Dark Power Chocolates
            </p>
            <h1 className="font-serif text-[26px] sm:text-5xl lg:text-[54px] leading-[1.15] sm:leading-[1.1] text-[#472807]">
              {heroBanner.title}
            </h1>
            <p className="text-xs sm:text-lg text-[#946B4A] leading-relaxed max-w-2xl mx-auto">
              {heroBanner.subtitle}
            </p>

            <div className="flex items-center justify-center pt-1">
              <AnimatedLuxuryButton
                href={heroBanner.ctaHref || '/products'}
                label={heroBanner.ctaLabel || 'Explore Products'}
                size="lg"
              />
            </div>
          </div>
        </div>
      </section>

      {/* 6. THREE SIGNATURE PRODUCT COLLECTION SECTIONS (MANGO, VANILLA, ROSE) */}
      {sections.showCollections !== false && (
        <section id="collections" className="py-8 sm:py-14 bg-[#FFDEC1]">
          <div className="luxury-container space-y-6 sm:space-y-9">
            <div className="text-center max-w-2xl mx-auto space-y-2">
              <p className="text-[11px] sm:text-xs uppercase tracking-[0.24em] text-[#946B4A] font-semibold">
                Three Signature Flavour Collections
              </p>
              <h2 className="font-serif text-2xl sm:text-4xl text-[#472807]">
                Mango, Vanilla &amp; Rose
              </h2>
              <p className="text-xs sm:text-base text-[#946B4A]">
                Each collection carries its own visual identity, bespoke packaging palette, and
                calibrated balance of date and couverture.
              </p>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-6 lg:gap-8">
              {COLLECTION_IDENTITIES.map((col) => {
                const matchedProduct = [...featured, ...bestSellers].find(
                  (p) => p.slug === col.productSlug
                );
                const collectionImage =
                  matchedProduct?.images?.find((img) => img.isPrimary)?.url ||
                  matchedProduct?.images?.[0]?.url ||
                  col.image;
                const defaultVariant =
                  matchedProduct?.variants?.find((v) => v.isDefault) ||
                  matchedProduct?.variants?.[0];
                const rawPrice = defaultVariant?.price ?? matchedProduct?.basePrice;
                const rawDiscount =
                  defaultVariant?.discountPrice ?? matchedProduct?.discountPrice;
                const displayPrice =
                  rawDiscount && rawPrice && rawDiscount > 0 && rawDiscount < rawPrice
                    ? rawDiscount
                    : rawPrice;
                const hasDiscount = Boolean(
                  rawPrice && displayPrice && displayPrice < rawPrice
                );

                return (
                  <motion.article
                    key={col.slug}
                    whileHover={{ y: -4 }}
                    transition={{ duration: 0.2, ease: 'easeOut' }}
                    className={`group flex flex-col overflow-hidden rounded-xl sm:rounded-2xl border ${col.accentBorder} bg-[#FFFDF9] shadow-[0_8px_24px_rgba(71,40,7,0.06)]`}
                  >
                    <Link
                      href={`/products/${col.productSlug}`}
                      className="relative block w-full aspect-[4/5] overflow-hidden bg-[#FFFDF9]"
                    >
                      <Image
                        src={collectionImage}
                        alt={col.title}
                        fill
                        unoptimized={isRemoteImageUrl(collectionImage)}
                        sizes="(max-width: 1024px) 50vw, 33vw"
                        className="object-cover object-center transition-transform duration-500 ease-out group-hover:scale-105"
                      />
                      <span
                        className={`absolute top-2 left-2 sm:top-3.5 sm:left-3.5 text-[9px] sm:text-[10px] uppercase tracking-[0.14em] font-semibold px-2 py-0.5 sm:px-3 sm:py-1 rounded-full ${col.accentTag}`}
                      >
                        {col.slug}
                      </span>
                      {hasDiscount && rawPrice && displayPrice && (
                        <span className="absolute top-2 right-2 sm:top-3.5 sm:right-3.5 bg-[#7A2326] text-[#FFFDF9] text-[9px] sm:text-[10px] tracking-wide px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-full font-medium">
                          Save {Math.round(((rawPrice - displayPrice) / rawPrice) * 100)}%
                        </span>
                      )}
                    </Link>

                    <div className="p-3 sm:p-5 flex-1 flex flex-col justify-between gap-2.5 sm:gap-4">
                      <div className="space-y-1 sm:space-y-2">
                        <p className="text-[9px] sm:text-[11px] uppercase tracking-[0.14em] text-[#946B4A] font-medium truncate">
                          Royal Medjool
                        </p>
                        <Link href={`/products/${col.productSlug}`} className="block">
                          <h3 className="font-serif text-base sm:text-xl lg:text-2xl text-[#472807] group-hover:text-[#7A2326] transition-colors leading-snug line-clamp-2">
                            {col.title}
                          </h3>
                        </Link>
                        <p className="hidden sm:line-clamp-2 text-xs sm:text-sm text-[#472807]/75 leading-relaxed">
                          {col.description}
                        </p>
                        <div className="flex flex-wrap gap-1 pt-0.5">
                          {['180g', '360g', '720g'].map((size) => (
                            <span
                              key={size}
                              className="text-[9px] sm:text-[10px] px-1.5 sm:px-2.5 py-0.5 rounded-full bg-[#FFDEC1]/60 border border-[#E3BE9E] text-[#7A2326] font-medium"
                            >
                              {size}
                            </span>
                          ))}
                        </div>
                      </div>

                      <div className="pt-2.5 border-t border-[#E3BE9E]/70 flex items-center justify-between gap-1.5 sm:gap-2">
                        <div className="min-w-0">
                          {displayPrice ? (
                            <div className="flex items-baseline gap-1.5 flex-wrap">
                              <span className="text-sm sm:text-lg font-semibold text-[#472807]">
                                {formatINR(displayPrice)}
                              </span>
                              {hasDiscount && rawPrice && (
                                <span className="text-[10px] sm:text-xs text-[#946B4A]/70 line-through">
                                  {formatINR(rawPrice)}
                                </span>
                              )}
                            </div>
                          ) : (
                            <span className="text-[11px] sm:text-xs text-[#946B4A] font-medium">
                              3 Box Sizes
                            </span>
                          )}
                        </div>

                        <Link
                          href={`/products/${col.productSlug}`}
                          className="group/shop inline-flex items-center justify-center gap-1 px-3 py-1.5 sm:px-4 sm:py-2 bg-[#7A2326] text-[#FFFDF9] rounded-full text-[11px] sm:text-xs font-semibold hover:bg-[#472807] transition-all shrink-0 whitespace-nowrap"
                        >
                          Shop <ArrowRight className="w-3 h-3 sm:w-3.5 sm:h-3.5 transition-transform duration-300 group-hover/shop:translate-x-0.5" />
                        </Link>
                      </div>
                    </div>
                  </motion.article>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* 7. ANIMATED MARQUEE & INTERACTIVE THREE-LAYER TASTING TEMPLATE */}
      {sections.showBestSellers !== false && (
        <section className="bg-[#FFFDF9] border-y border-[#E3BE9E] overflow-hidden">
          {/* Smooth Infinite Scrolling Luxury Ribbon */}
          <div className="bg-[#472807] text-[#FFDEC1] py-3.5 border-b border-[#946B4A]/35 overflow-hidden select-none">
            <motion.div
              animate={{ x: ['0%', '-50%'] }}
              transition={{ duration: 24, ease: 'linear', repeat: Infinity }}
              className="flex items-center gap-8 whitespace-nowrap w-max text-xs sm:text-sm tracking-wide font-medium"
            >
              {[0, 1].map((dup) => (
                <div key={dup} className="flex items-center gap-8 pr-8">
                  <span className="text-[#FF8AA2]">
                    Small-Batch Marble Tempered
                  </span>
                  <span>•</span>
                  <span>Hand-Pitted Royal Medjool Dates</span>
                  <span>•</span>
                  <span className="text-[#E9B84A]">
                    Zero Refined Sugar Added
                  </span>
                  <span>•</span>
                  <span>Mango • Vanilla • Rose</span>
                  <span>•</span>
                  <span>Chilled Insulated Delivery Across India</span>
                  <span>•</span>
                </div>
              ))}
            </motion.div>
          </div>

          <div className="luxury-container py-8 sm:py-14 space-y-6 sm:space-y-10">
            {/* Editorial Header + Clean Single-Row Underline Tabs (Zero Wrapping on Mobile) */}
            <div className="text-center max-w-2xl mx-auto space-y-3">
              <p className="text-[11px] uppercase tracking-[0.26em] text-[#946B4A] font-semibold">
                The Tasting Lookbook
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl text-[#472807]">
                Crafted Layer by Layer
              </h2>
              <p className="text-xs sm:text-base text-[#946B4A]">
                Select a signature flavour to inspect its chocolatier composition.
              </p>

              <div className="pt-3 border-b border-[#E3BE9E] flex items-center justify-center gap-6 sm:gap-12">
                {TASTING_LOOKBOOK.map((item) => {
                  const selected = activeTaste.key === item.key;
                  return (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() =>
                        setActiveTastingKey(item.key as 'mango' | 'vanilla' | 'rose')
                      }
                      className={`relative pb-3 text-sm sm:text-base font-serif tracking-wide transition-colors whitespace-nowrap ${selected ? 'text-[#7A2326] font-semibold' : 'text-[#946B4A] hover:text-[#472807]'
                        }`}
                    >
                      {item.shortLabel}
                      {selected && (
                        <motion.span
                          layoutId="lookbookUnderline"
                          transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                          className="absolute inset-x-0 -bottom-px h-0.5 bg-[#7A2326]"
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Clean Framed Two-Column Editorial Monograph (Zero Floating Overlay Badges) */}
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={activeTaste.key}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.38, ease: 'easeOut' }}
                className="rounded-2xl sm:rounded-3xl border border-[#E3BE9E] bg-[#FFFDF9] overflow-hidden grid grid-cols-1 lg:grid-cols-12 shadow-[0_14px_40px_rgba(71,40,7,0.05)]"
              >
                {/* Unobstructed Full-Bleed Photo Panel */}
                <div className="lg:col-span-6 relative aspect-square lg:aspect-auto lg:min-h-[460px] lg:h-full bg-[#FFDEC1]/25 overflow-hidden">
                  <motion.div
                    key={activeTaste.image}
                    initial={{ scale: 1.03 }}
                    animate={{ scale: 1 }}
                    transition={{ duration: 0.7, ease: 'easeOut' }}
                    className="relative w-full h-full"
                  >
                    <Image
                      src={activeTaste.image}
                      alt={activeTaste.headline}
                      fill
                      sizes="(max-width: 1024px) 100vw, 50vw"
                      className="object-cover object-center"
                    />
                  </motion.div>
                </div>

                {/* Bespoke Chocolatier Specification Panel */}
                <div className="lg:col-span-6 p-6 sm:p-10 lg:p-12 flex flex-col justify-center space-y-6">
                  <div className="space-y-2.5">
                    <p className="text-[11px] uppercase tracking-[0.22em] text-[#946B4A] font-semibold">
                      {activeTaste.chapter}
                    </p>
                    <h3 className="font-serif text-2xl sm:text-3xl lg:text-4xl text-[#472807] leading-tight">
                      {activeTaste.headline}
                    </h3>
                    <p className="text-xs sm:text-base text-[#946B4A] leading-relaxed">
                      {activeTaste.description}
                    </p>
                  </div>

                  {/* Editorial Hairline Specification Rows */}
                  <dl className="border-t border-[#E3BE9E] divide-y divide-[#E3BE9E]/75 text-xs sm:text-sm">
                    {activeTaste.specs.map((spec) => (
                      <div
                        key={spec.label}
                        className="py-3 flex flex-col sm:flex-row sm:items-baseline justify-between gap-1 sm:gap-4"
                      >
                        <dt className="text-[#946B4A] font-medium shrink-0">{spec.label}</dt>
                        <dd className="text-[#472807] font-medium sm:text-right">{spec.value}</dd>
                      </div>
                    ))}
                  </dl>

                  <div className="pt-2">
                    <AnimatedLuxuryButton
                      href={`/products/${activeTaste.productSlug}`}
                      label={`Discover ${activeTaste.label}`}
                      flavour={activeTaste.key as 'mango' | 'vanilla' | 'rose'}
                      fullWidthOnMobile
                    />
                  </div>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </section>
      )}

      {/* 8. CONCISE OUR STORY */}
      {sections.showBrandStory !== false && (
        <section className="py-8 sm:py-14 bg-[#FFDEC1]">
          <div className="luxury-container grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-10 items-center">
            <div className="lg:col-span-5">
              <div className="relative aspect-[16/10] sm:aspect-[4/3] rounded-2xl overflow-hidden border border-[#E3BE9E]">
                <Image
                  src="/images/story/cacao-craftsmanship.jpg"
                  alt="Dark Power chocolatiers tempering couverture"
                  fill
                  sizes="(max-width: 1024px) 100vw, 42vw"
                  className="object-cover object-center"
                />
              </div>
            </div>
            <div className="lg:col-span-7 space-y-4">
              <p className="text-[11px] sm:text-xs uppercase tracking-[0.22em] text-[#946B4A] font-semibold">
                Our Story
              </p>
              <h2 className="font-serif text-2xl sm:text-3xl lg:text-4xl text-[#472807] leading-tight">
                {editorial.brandStoryHeading ||
                  'An Atelier Devoted to Chocolate-Coated Dates'}
              </h2>
              <p className="text-xs sm:text-base text-[#472807]/80 leading-relaxed max-w-2xl line-clamp-3">
                {editorial.brandStoryBody ||
                  'Dark Power pairs hand-pitted Royal Medjool dates with marble-tempered chocolate across three perfected flavours—Mango, Vanilla, and Rose.'}
              </p>
              <div className="flex flex-wrap gap-2 pt-0.5 text-[11px] sm:text-xs text-[#7A2326] font-medium">
                <span className="px-3 py-1 rounded-full bg-[#FFFDF9] border border-[#E3BE9E]">
                  Hand-Pitted Royal Medjool
                </span>
                <span className="px-3 py-1 rounded-full bg-[#FFFDF9] border border-[#E3BE9E]">
                  Small-Batch Couverture
                </span>
                <span className="px-3 py-1 rounded-full bg-[#FFFDF9] border border-[#E3BE9E]">
                  Chilled Pan-India Dispatch
                </span>
              </div>
              <div className="pt-2">
                <AnimatedLuxuryButton
                  href="/about"
                  label="Learn More"
                  variant="primary"
                />
              </div>
            </div>
          </div>
        </section>
      )}

      {/* 9. ANIMATED CUSTOMER TESTIMONIALS & LIVE TOP REVIEWS */}
      {sections.showTestimonials !== false &&
        (() => {
          const liveCards = topReviews.map((r) => ({
            id: r._id,
            name: r.authorName,
            city: r.city || 'Verified Buyer',
            quote: r.comment,
            title: r.title,
            rating: r.rating || 5,
            productName: typeof r.product === 'object' && r.product ? r.product.name : 'Dark Power',
            verified: r.isVerifiedPurchase,
          }));
          const fallbackCards = (resolvedSettings?.testimonials || []).map((t, idx) => ({
            id: `cms-${idx}`,
            name: t.name,
            city: t.city,
            quote: t.quote,
            title: '',
            rating: t.rating || 5,
            productName: t.productName || 'Dark Power',
            verified: true,
          }));

          // Show top 12 real approved highest-rated reviews first, supplemented with CMS testimonials if fewer than 3 exist
          const reviewCards =
            liveCards.length >= 3
              ? liveCards.slice(0, 12)
              : [...liveCards, ...fallbackCards].slice(0, 12);

          if (reviewCards.length === 0) return null;

          return (
            <section
              className="py-8 sm:py-14 bg-[#FFFDF9] border-t border-[#E3BE9E] overflow-hidden"
              onMouseEnter={() => setReviewsPaused(true)}
              onMouseLeave={() => setReviewsPaused(false)}
            >
              <div className="luxury-container mb-6 sm:mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div className="space-y-1.5">
                  <p className="text-[11px] sm:text-xs uppercase tracking-[0.22em] text-[#946B4A] font-semibold flex items-center gap-2">
                    <MessageSquareQuote className="w-4 h-4 text-[#7A2326]" />
                    Client Impressions
                  </p>
                  <h2 className="font-serif text-2xl sm:text-4xl text-[#472807]">
                    Loved by Dark Power Customers
                  </h2>
                  <p className="text-xs sm:text-sm text-[#946B4A]">
                    {totalReviewsCount > 0
                      ? `Top-rated tasting notes from ${totalReviewsCount} customer review${totalReviewsCount === 1 ? '' : 's'
                      }.`
                      : 'Verified tasting notes shared by Dark Power customers across India.'}
                  </p>
                </div>

                <AnimatedLuxuryButton
                  href="/feedback"
                  label="Read All & Share Feedback"
                  variant="outline"
                  className="self-start sm:self-auto shrink-0"
                />
              </div>

              {/* Continuous Sliding Review Track (Pause on hover/touch) */}
              <div className="relative w-full overflow-hidden">
                <div className="hidden sm:block pointer-events-none absolute inset-y-0 left-0 w-16 z-10 bg-gradient-to-r from-[#FFFDF9] to-transparent" />
                <div className="hidden sm:block pointer-events-none absolute inset-y-0 right-0 w-16 z-10 bg-gradient-to-l from-[#FFFDF9] to-transparent" />

                <motion.div
                  animate={reviewsPaused ? undefined : { x: ['0%', '-50%'] }}
                  transition={{
                    duration: Math.max(24, reviewCards.length * 6),
                    ease: 'linear',
                    repeat: Infinity,
                  }}
                  className="flex gap-4 sm:gap-6 w-max px-4 sm:px-6"
                >
                  {[0, 1].map((dup) => (
                    <div key={dup} className="flex gap-4 sm:gap-6 shrink-0">
                      {reviewCards.map((rev) => (
                        <motion.article
                          key={`${dup}-${rev.id}`}
                          whileHover={{ y: -4 }}
                          className="w-[260px] sm:w-[340px] bg-[#FFDEC1]/25 border border-[#E3BE9E] rounded-2xl p-4 sm:p-5 flex flex-col justify-between space-y-3 sm:space-y-4 shadow-[0_6px_18px_rgba(71,40,7,0.04)] shrink-0"
                        >
                          <div className="space-y-2.5">
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex gap-1">
                                {Array.from({ length: rev.rating }).map((_, i) => (
                                  <Star
                                    key={i}
                                    className="w-3.5 h-3.5 sm:w-4 sm:h-4 fill-[#FF8AA2] text-[#7A2326]"
                                  />
                                ))}
                              </div>
                              {rev.verified && (
                                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[10px] font-semibold text-emerald-800">
                                  <CheckCircle2 className="w-3 h-3" /> Verified
                                </span>
                              )}
                            </div>
                            {rev.title && (
                              <h3 className="font-serif text-sm sm:text-base font-semibold text-[#472807] line-clamp-1">
                                {rev.title}
                              </h3>
                            )}
                            <p className="text-xs sm:text-sm text-[#946B4A] leading-relaxed italic line-clamp-3">
                              “{rev.quote}”
                            </p>
                          </div>

                          <div className="pt-3 border-t border-[#E3BE9E]/70">
                            <p className="font-serif text-sm sm:text-base text-[#472807] truncate">
                              {rev.name}
                            </p>
                            <p className="text-[11px] text-[#946B4A] truncate">
                              {rev.city} • {rev.productName}
                            </p>
                          </div>
                        </motion.article>
                      ))}
                    </div>
                  ))}
                </motion.div>
              </div>
            </section>
          );
        })()}

      {/* 10. CONCISE CONCIERGE BANNER */}
      {sections.showContactCta !== false && (
        <section className="py-8 sm:py-12 bg-[#FFDEC1] border-t border-[#E3BE9E]">
          <div className="luxury-container">
            <div className="bg-[#7A2326] text-[#FFFDF9] rounded-2xl sm:rounded-3xl p-5 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-4 sm:gap-6">
              <div className="space-y-1.5">
                <p className="text-[11px] uppercase tracking-[0.2em] text-[#FF8AA2] font-semibold flex items-center gap-1.5">
                  <Mail className="w-3.5 h-3.5" /> Concierge &amp; Bulk Gifting
                </p>
                <h2 className="font-serif text-xl sm:text-3xl text-[#FFFDF9]">
                  Planning Bespoke Event or Festive Boxes?
                </h2>
                <p className="text-xs sm:text-sm text-[#FFDEC1]/85 max-w-xl">
                  Connect with our team for custom presentation hampers and chilled pan-India delivery.
                </p>
              </div>
              <AnimatedLuxuryButton
                href="/contact"
                label="Contact Us"
                variant="ivory"
                fullWidthOnMobile
                className="shrink-0"
              />
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
