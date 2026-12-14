import React, { cache } from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { API_BASE_URL, getCanonicalBaseUrl, toAbsolutePublicUrl } from '@/lib/api';
import { getStorefrontBootstrap } from '@/lib/bootstrap';
import { Category, Product } from '@/types';
import {
  CollectionFallbackLoader,
  CollectionView,
} from '@/components/store/CollectionFallbackLoader';

export const dynamic = 'force-dynamic';

type FetchCollectionResult =
  | { status: 'ok'; data: { category: Category; products: Product[] } }
  | { status: 'not_found' }
  | { status: 'error' };

const getCollection = cache(async (slug: string): Promise<FetchCollectionResult> => {
  try {
    const res = await fetch(`${API_BASE_URL}/categories/${slug}`, {
      cache: 'no-store',
      signal: AbortSignal.timeout(4500),
    });
    if (res.status === 404) return { status: 'not_found' };
    if (!res.ok) return { status: 'error' };
    const json = (await res.json()) as {
      data?: { category: Category; products: Product[] };
    };
    if (!json.data?.category) return { status: 'not_found' };
    return { status: 'ok', data: json.data };
  } catch {
    return { status: 'error' };
  }
});

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const result = await getCollection(slug);
  if (result.status !== 'ok') return { title: 'Dark Power | Signature Collection' };

  const c = result.data.category;
  const bootstrap = await getStorefrontBootstrap();
  const baseUrl = getCanonicalBaseUrl(bootstrap?.seo?.canonicalBaseUrl);
  const canonicalUrl = c.seo?.canonicalUrl
    ? toAbsolutePublicUrl(c.seo.canonicalUrl, baseUrl)
    : `${baseUrl}/collections/${c.slug}`;
  const ogImg = toAbsolutePublicUrl(
    c.seo?.ogImage || c.image || '/images/products/darkpower-vanilla.jpg',
    baseUrl
  );

  return {
    title: c.seo?.title || `Dark Power ${c.name} | Dates Chocolates`,
    description: c.seo?.description || c.description,
    alternates: { canonical: canonicalUrl },
    openGraph: {
      title: c.seo?.title || `Dark Power ${c.name}`,
      description: c.seo?.description || c.description,
      url: `${baseUrl}/collections/${c.slug}`,
      images: [ogImg],
    },
  };
}

export default async function CollectionPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const result = await getCollection(slug);
  if (result.status === 'not_found') notFound();
  if (result.status === 'error') {
    return <CollectionFallbackLoader slug={slug} />;
  }
  const data = result.data;
  return <CollectionView category={data.category} products={data.products} />;
}
