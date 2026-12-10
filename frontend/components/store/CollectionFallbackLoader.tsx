'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { apiFetch } from '@/lib/api';
import { Category, Product } from '@/types';
import { BrandLoader } from './BrandLoader';
import { ProductCard } from './ProductCard';

export function CollectionFallbackLoader({ slug }: { slug: string }) {
  const [data, setData] = useState<{ category: Category; products: Product[] } | null>(null);
  const [notFoundState, setNotFoundState] = useState(false);
  const [errorState, setErrorState] = useState(false);

  const load = useCallback(async () => {
    setErrorState(false);
    setNotFoundState(false);
    try {
      const res = await apiFetch<{ category: Category; products: Product[] }>(
        `/categories/${encodeURIComponent(slug)}`,
        { cache: 'no-store' }
      );
      if (!res?.category) {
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

  useEffect(() => {
    void load();
  }, [load]);

  if (notFoundState) {
    return (
      <div className="luxury-container py-20 text-center space-y-5">
        <p className="text-xs uppercase tracking-[0.28em] text-[#946B4A] font-semibold">
          404 — Dark Power
        </p>
        <h1 className="font-serif text-4xl text-[#472807]">Collection Not Found</h1>
        <p className="text-sm text-[#946B4A] max-w-md mx-auto">
          This collection could not be found or has moved.
        </p>
        <Link
          href="/products"
          className="inline-block px-6 py-2.5 bg-[#472807] text-[#FFFDF9] rounded-full text-xs uppercase tracking-[0.16em] font-semibold"
        >
          Browse All Products
        </Link>
      </div>
    );
  }

  if (errorState) {
    return (
      <div className="luxury-container py-20 text-center space-y-4">
        <h1 className="font-serif text-3xl text-[#472807]">Unable to Load Collection</h1>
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
    return <BrandLoader label="Loading Dark Power collection" />;
  }

  const c = data.category;
  return <CollectionView category={c} products={data.products} />;
}

export function CollectionView({
  category,
  products,
}: {
  category: Category;
  products: Product[];
}) {
  return (
    <div className="luxury-container py-10 sm:py-16 space-y-10 sm:space-y-12">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-[#3B2118]/20 pb-8">
        <div className="max-w-2xl space-y-2.5">
          <p className="atelier-eyebrow">Dark Power Collection</p>
          <h1 className="font-serif text-4xl sm:text-5xl text-[#29150F] leading-[1.05]">
            {category.name}
          </h1>
          {category.description && (
            <p className="text-sm sm:text-base text-[#946B4A] leading-relaxed">
              {category.description}
            </p>
          )}
        </div>
        <Link
          href="/products"
          className="text-xs uppercase tracking-[0.18em] font-semibold text-[#7A2326] underline underline-offset-4 hover:text-[#472807] w-fit shrink-0"
        >
          View All Products
        </Link>
      </div>

      {products.length === 0 ? (
        <div className="p-12 bg-[#FFFDF9] border border-[#E3BE9E] rounded-2xl text-center">
          <p className="font-serif text-xl text-[#472807]">New batches arriving shortly.</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-6 lg:gap-8">
          {products.map((product, idx) => (
            <ProductCard key={product._id} product={product} priority={idx < 2} />
          ))}
        </div>
      )}
    </div>
  );
}
