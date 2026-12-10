'use client';

import React, { Suspense, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Gift, RefreshCcw, Search, Sparkles, X } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { Product } from '@/types';
import { ProductCard } from '@/components/store/ProductCard';
import { BrandLoader } from '@/components/store/BrandLoader';
import { LuxurySelect } from '@/components/ui/LuxurySelect';

const SORT_OPTIONS = [
  { value: 'popularity', label: 'Sort: Popularity' },
  { value: 'newest', label: 'Sort: Newest' },
  { value: 'price_asc', label: 'Price: Low to High' },
  { value: 'price_desc', label: 'Price: High to Low' },
  { value: 'rating', label: 'Highest Rated' },
];

function CombosContent() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState('popularity');

  const fetchCombos = useCallback(
    async (retryAttempt = 0) => {
      setLoading(true);
      setLoadError('');
      try {
        const params = new URLSearchParams();
        params.set('flavour', 'assorted');
        if (search.trim()) params.set('search', search.trim());
        params.set('sort', sort);
        params.set('limit', '24');

        const data = await apiFetch<{ products: Product[] }>(`/products?${params.toString()}`);
        setProducts(data.products || []);
        setLoading(false);
      } catch {
        if (retryAttempt < 1) {
          await new Promise((r) => setTimeout(r, 700));
          return fetchCombos(retryAttempt + 1);
        }
        setProducts([]);
        setLoadError('Unable to load Dark Power combo boxes right now. Please try again.');
        setLoading(false);
      }
    },
    [search, sort]
  );

  useEffect(() => {
    void fetchCombos();
  }, [fetchCombos]);

  return (
    <div className="luxury-container space-y-10 py-10 sm:py-16">
      {/* Editorial Hero Header */}
      <div className="grid gap-8 border-b border-[#3B2118]/20 pb-8 sm:gap-10 lg:grid-cols-[1fr_auto] lg:items-end">
        <div>
          <p className="atelier-eyebrow mb-3 inline-flex items-center gap-1.5">
            <Gift className="w-3.5 h-3.5 text-[#7A2326]" />
            Curated Tasting &amp; Gifting Assortments
          </p>
          <h1 className="max-w-2xl font-serif text-5xl leading-[0.95] text-[#29150F] sm:text-6xl">
            Dark Power Combos
          </h1>
          <p className="mt-4 max-w-xl text-sm leading-6 text-[#B87942]">
            Experience Alphonso Mango, Madagascar Vanilla, and Damask Rose Chocolate Dates curated
            together for effortless gifting, family tables, and corporate hampers.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full lg:w-auto">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void fetchCombos();
            }}
            className="relative flex-1 sm:w-64"
          >
            <Search className="w-4 h-4 text-[#946B4A] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search combos, hampers..."
              className="w-full pl-10 pr-9 py-2.5 bg-[#FFFDF9] border border-[#E3BE9E] rounded-full text-xs text-[#472807] placeholder-[#946B4A]/70 focus:outline-none focus:border-[#7A2326]"
            />
            {search && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => setSearch('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#946B4A] hover:text-[#7A2326]"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </form>

          <LuxurySelect
            value={sort}
            onChange={setSort}
            options={SORT_OPTIONS}
            ariaLabel="Sort combos"
            variant="pill"
            className="sm:w-56"
          />
        </div>
      </div>

      {/* Quick Flavour Shortcuts */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          <span className="px-4 py-1.5 rounded-full bg-[#7A2326] text-[#FFFDF9] text-xs font-semibold inline-flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" /> All Combos ({products.length})
          </span>
          <Link
            href="/products"
            className="px-4 py-1.5 rounded-full border border-[#E3BE9E] bg-[#FFFDF9] text-xs font-semibold text-[#472807] hover:border-[#7A2326] transition-colors"
          >
            View Single Flavours
          </Link>
        </div>

        <Link
          href="/contact"
          className="text-xs uppercase tracking-[0.16em] font-semibold text-[#7A2326] hover:text-[#472807] inline-flex items-center gap-1.5"
        >
          Custom Corporate Gifting <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {/* Combos Grid */}
      {loading ? (
        <div className="grid grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-3 lg:gap-8">
          {Array.from({ length: 3 }).map((_, idx) => (
            <div
              key={idx}
              className="aspect-[4/5] bg-[#E3BE9E]/40 animate-pulse border border-[#E3BE9E] rounded-2xl"
            />
          ))}
        </div>
      ) : loadError ? (
        <div className="bg-[#FFFDF9] border border-[#E3BE9E] rounded-2xl p-12 text-center space-y-4">
          <RefreshCcw className="w-8 h-8 text-[#7A2326] mx-auto" />
          <h2 className="font-serif text-2xl text-[#472807]">Combos Temporarily Unavailable</h2>
          <p className="text-sm text-[#946B4A] max-w-md mx-auto">{loadError}</p>
          <button
            type="button"
            onClick={() => void fetchCombos(0)}
            className="px-6 py-3 bg-[#7A2326] text-[#FFFDF9] rounded-full text-sm font-semibold tracking-wide inline-flex items-center gap-2 hover:bg-[#472807] transition-colors"
          >
            <RefreshCcw className="w-4 h-4" /> Retry Loading Combos
          </button>
        </div>
      ) : products.length === 0 ? (
        <div className="bg-[#FFFDF9] border border-[#E3BE9E] rounded-2xl p-12 text-center space-y-4">
          <Gift className="w-8 h-8 text-[#946B4A] mx-auto" />
          <h2 className="font-serif text-2xl text-[#472807]">No Matching Combo Boxes</h2>
          <p className="text-sm text-[#946B4A] max-w-md mx-auto">
            Explore our complete range of Mango, Vanilla, and Rose Chocolate Dates or reach out to
            our concierge for custom assorted hampers.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            {search ? (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="px-6 py-2.5 bg-[#7A2326] text-[#FFFDF9] rounded-full text-xs font-semibold uppercase tracking-wider"
              >
                Show All Combos
              </button>
            ) : null}
            <Link
              href="/products"
              className="px-6 py-2.5 border border-[#472807] text-[#472807] rounded-full text-xs font-semibold uppercase tracking-wider hover:bg-[#472807] hover:text-[#FFFDF9] transition-colors"
            >
              Browse All Products
            </Link>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-3 lg:gap-8">
          {products.map((product, idx) => (
            <ProductCard key={product._id} product={product} priority={idx < 2} />
          ))}
        </div>
      )}

      {/* Bespoke Gifting Callout */}
      <div className="rounded-3xl border border-[#E3BE9E] bg-[#FFFDF9] p-6 sm:p-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-1.5 max-w-xl">
          <p className="text-[11px] uppercase tracking-[0.22em] text-[#946B4A] font-semibold">
            Wedding, Festive &amp; Corporate Hampers
          </p>
          <h2 className="font-serif text-2xl sm:text-3xl text-[#472807]">
            Need Custom Assorted Quantities?
          </h2>
          <p className="text-xs sm:text-sm text-[#946B4A] leading-relaxed">
            Our Mumbai chocolatier team curates personalized ribbon-tied boxes combining Mango,
            Vanilla, and Rose flavours with chilled pan-India delivery.
          </p>
        </div>
        <Link
          href="/contact"
          className="px-6 py-3 bg-[#7A2326] text-[#FFFDF9] rounded-full text-xs uppercase tracking-[0.16em] font-semibold hover:bg-[#472807] transition-colors shrink-0 inline-flex items-center justify-center gap-2"
        >
          Enquire for Custom Combos <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    </div>
  );
}

export default function CombosPage() {
  return (
    <Suspense fallback={<BrandLoader label="Loading Dark Power Combos" />}>
      <CombosContent />
    </Suspense>
  );
}
