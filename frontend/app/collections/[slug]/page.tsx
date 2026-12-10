import React, { cache } from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { API_BASE_URL } from '@/lib/api';
import { Category, Product } from '@/types';
import { ProductCard } from '@/components/store/ProductCard';

export const revalidate = 15;

const getCollection = cache(async (slug: string) => {
  try {
    const res = await fetch(`${API_BASE_URL}/categories/${slug}`, {
      next: { revalidate: 15 },
      signal: AbortSignal.timeout(4500),
    });
    if (!res.ok) return null;
    const json = (await res.json()) as {
      data?: { category: Category; products: Product[] };
    };
    return json.data || null;
  } catch {
    return null;
  }
});

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const data = await getCollection(slug);
  if (!data?.category) return { title: 'Collection Not Found' };

  const c = data.category;
  return {
    title: c.seo?.title || `Dark Power ${c.name} | Dates Chocolates`,
    description: c.seo?.description || c.description,
    alternates: { canonical: c.seo?.canonicalUrl || `/collections/${c.slug}` },
    openGraph: {
      title: c.seo?.title || `Dark Power ${c.name}`,
      description: c.seo?.description || c.description,
      images: [c.seo?.ogImage || c.image || '/images/products/darkpower-vanilla.jpg'],
    },
  };
}

export default async function CollectionPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const data = await getCollection(slug);
  if (!data?.category) notFound();

  const c = data.category;
  const flavourAccent =
    slug === 'mango'
      ? { bg: 'bg-[#E9B84A]/15', border: 'border-[#E9B84A]/50', tag: 'Mango Yellow & Champagne Gold' }
      : slug === 'rose'
        ? { bg: 'bg-[#FF8AA2]/15', border: 'border-[#FF8AA2]/50', tag: 'Dusty Pink & Rose Gold' }
        : { bg: 'bg-[#E3BE9E]/45', border: 'border-[#946B4A]/45', tag: 'Ivory Cream & Champagne Gold' };

  return (
    <div className="luxury-container py-10 sm:py-16 space-y-10 sm:space-y-12">
      <div className={`rounded-3xl border ${flavourAccent.border} ${flavourAccent.bg} p-7 sm:p-10 flex flex-col md:flex-row md:items-end justify-between gap-6`}>
        <div className="max-w-2xl space-y-3">
          <p className="text-[11px] uppercase tracking-[0.28em] text-[#946B4A] font-semibold">
            {flavourAccent.tag} · Signature Collection
          </p>
          <h1 className="font-serif text-3xl sm:text-5xl text-[#472807]">
            Dark Power {c.name}
          </h1>
          <p className="text-sm sm:text-base text-[#946B4A] leading-relaxed">
            {c.description}
          </p>
        </div>
        <Link
          href="/products"
          className="text-xs uppercase tracking-[0.18em] font-semibold text-[#7A2326] underline hover:text-[#472807] w-fit shrink-0"
        >
          View All Dark Power Flavours
        </Link>
      </div>

      {data.products.length === 0 ? (
        <div className="p-12 bg-[#FFFDF9] border border-[#E3BE9E] rounded-3xl text-center">
          <p className="font-serif text-xl text-[#472807]">New batches arriving shortly.</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-6 lg:gap-8">
          {data.products.map((product) => (
            <ProductCard key={product._id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
