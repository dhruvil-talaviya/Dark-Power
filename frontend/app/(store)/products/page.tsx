'use client';

import React, { Suspense, useCallback, useEffect, useState } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { RefreshCcw, Search, X } from 'lucide-react';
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

function ProductsContent() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  const urlSearch = searchParams.get('search') || '';
  const urlFlavour = searchParams.get('flavour') || '';
  const urlSort = searchParams.get('sort') || 'popularity';

  const [search, setSearch] = useState(urlSearch);
  const [flavour, setFlavour] = useState(urlFlavour);
  const [sort, setSort] = useState(urlSort);

  useEffect(() => {
    setSearch(urlSearch);
    setFlavour(urlFlavour);
    setSort(urlSort);
    setPage(1);
  }, [urlSearch, urlFlavour, urlSort]);

  const fetchProducts = useCallback(async (retryAttempt = 0) => {
    setLoading(true);
    setLoadError('');
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set('search', search.trim());
      if (flavour) params.set('flavour', flavour);
      params.set('sort', sort);
      params.set('page', String(page));
      params.set('limit', '12');

      const data = await apiFetch<{
        products: Product[];
        pagination: { page: number; total: number; totalPages: number };
      }>(`/products?${params.toString()}`);

      setProducts(data.products);
      setTotal(data.pagination.total);
      setTotalPages(data.pagination.totalPages);
      setLoading(false);
    } catch {
      if (retryAttempt < 1) {
        await new Promise((r) => setTimeout(r, 700));
        return fetchProducts(retryAttempt + 1);
      }
      setProducts([]);
      setLoadError('Unable to reach the Dark Power catalog right now. Please try again in a moment.');
      setLoading(false);
    }
  }, [search, flavour, sort, page]);

  useEffect(() => {
    void fetchProducts();
  }, [fetchProducts]);

  const resetFilters = () => {
    setSearch('');
    setFlavour('');
    setSort('popularity');
    setPage(1);
    router.replace('/products');
  };

  return (
    <div className="luxury-container space-y-8 py-10 sm:py-16">
      {/* Header Row */}
      <div className="grid gap-8 border-b border-[#3B2118]/20 pb-8 sm:gap-10 lg:grid-cols-[1fr_auto] lg:items-end">
        <div>
          <p className="atelier-eyebrow mb-3">
            The Dark Power collection
          </p>
          <h1 className="max-w-2xl font-serif text-5xl leading-[0.95] text-[#29150F] sm:text-6xl">Dark Power Products</h1>
          <p className="mt-4 max-w-xl text-sm leading-6 text-[#B87942]">
            {total} signature creation{total === 1 ? '' : 's'} • Mango, Vanilla, Rose &amp; Combos • Multiple
            packaging sizes
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full lg:w-auto">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void fetchProducts();
            }}
            className="relative flex-1 sm:w-64"
          >
            <Search className="w-4 h-4 text-[#946B4A] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search mango, vanilla, rose..."
              className="w-full pl-10 pr-9 py-2.5 bg-[#FFFDF9] border border-[#E3BE9E] rounded-full text-xs text-[#472807] placeholder-[#946B4A]/70 focus:outline-none focus:border-[#7A2326]"
            />
            {search && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => {
                  setSearch('');
                  setPage(1);
                  if (urlSearch) router.replace('/products');
                }}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#946B4A] hover:text-[#7A2326]"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </form>

          <LuxurySelect
            value={sort}
            onChange={(val) => {
              setSort(val);
              setPage(1);
            }}
            options={SORT_OPTIONS}
            ariaLabel="Sort products"
            variant="pill"
            className="sm:w-56"
          />
        </div>
      </div>

      {/* Flavour Filter Pills */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#3B2118]/10 pb-5">
        <div className="flex flex-wrap gap-2.5">
          {[
            { key: '', label: 'All Flavours', cls: 'bg-[#FFFDF9] border-[#E3BE9E]' },
            { key: 'mango', label: 'Mango', cls: 'bg-[#E9B84A]/25 border-[#E9B84A]' },
            { key: 'vanilla', label: 'Vanilla', cls: 'bg-[#E3BE9E]/70 border-[#946B4A]' },
            { key: 'rose', label: 'Rose', cls: 'bg-[#FF8AA2]/30 border-[#FF8AA2]' },
            { key: 'assorted', label: 'Combos', cls: 'bg-[#FFDEC1] border-[#946B4A]/60' },
          ].map((f) => (
            <button
              key={f.key || 'all'}
              type="button"
              onClick={() => {
                setFlavour(f.key);
                setPage(1);
              }}
              className={`px-5 py-2 rounded-full text-xs sm:text-sm tracking-wide font-semibold border transition-colors ${
                flavour === f.key
                  ? 'bg-[#7A2326] text-[#FFFDF9] border-[#7A2326]'
                  : `${f.cls} text-[#472807] hover:border-[#7A2326]`
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        {(search || flavour || sort !== 'popularity') && (
          <button
            type="button"
            onClick={resetFilters}
            className="text-xs uppercase tracking-[0.16em] text-[#7A2326] underline underline-offset-4"
          >
            Reset View
          </button>
        )}
      </div>

      {/* Full-Width Product Grid */}
      {loading ? (
        <div className="grid grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-3 lg:gap-8">
          {Array.from({ length: 3 }).map((_, idx) => (
            <div
              key={idx}
              className="aspect-[3/4] bg-[#E3BE9E]/40 animate-pulse border border-[#E3BE9E] rounded-2xl"
            />
          ))}
        </div>
      ) : loadError ? (
        <div className="bg-[#FFFDF9] border border-[#E3BE9E] rounded-2xl p-12 text-center space-y-4">
          <RefreshCcw className="w-8 h-8 text-[#7A2326] mx-auto" />
          <h2 className="font-serif text-2xl text-[#472807]">Collection Temporarily Unavailable</h2>
          <p className="text-sm text-[#946B4A] max-w-md mx-auto">
            {loadError}
          </p>
          <button
            type="button"
            onClick={() => void fetchProducts(0)}
            className="px-6 py-3 bg-[#7A2326] text-[#FFFDF9] rounded-full text-sm font-semibold tracking-wide inline-flex items-center gap-2 hover:bg-[#472807] transition-colors"
          >
            <RefreshCcw className="w-4 h-4" /> Retry Loading Products
          </button>
        </div>
      ) : products.length === 0 ? (
        <div className="bg-[#FFFDF9] border border-[#E3BE9E] rounded-2xl p-12 text-center space-y-4">
          <X className="w-8 h-8 text-[#946B4A] mx-auto" />
          <h2 className="font-serif text-2xl text-[#472807]">No Matching Creations</h2>
          <p className="text-sm text-[#946B4A]">
            Reset filters to explore all Mango, Vanilla, and Rose Chocolate Dates.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="px-6 py-3 bg-[#7A2326] text-[#FFFDF9] rounded-full text-sm font-semibold tracking-wide"
          >
            Show All Flavours
          </button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-3 lg:gap-8">
            {products.map((product, idx) => (
              <ProductCard key={product._id} product={product} priority={idx < 2} />
            ))}
          </div>

          {totalPages > 1 && (
            <div className="flex justify-center items-center gap-2 pt-4">
              {Array.from({ length: totalPages }).map((_, idx) => {
                const p = idx + 1;
                return (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPage(p)}
                    className={`w-10 h-10 text-xs border rounded-full transition-colors ${
                      page === p
                        ? 'bg-[#7A2326] text-[#FFFDF9] border-[#7A2326]'
                        : 'bg-[#FFFDF9] text-[#472807] border-[#E3BE9E] hover:border-[#7A2326]'
                    }`}
                  >
                    {p}
                  </button>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default function ProductsPage() {
  return (
    <Suspense fallback={<BrandLoader label="Loading Dark Power products" />}>
      <ProductsContent />
    </Suspense>
  );
}
