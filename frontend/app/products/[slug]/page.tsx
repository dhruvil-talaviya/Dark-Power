import React, { cache } from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { API_BASE_URL, SITE_URL } from '@/lib/api';
import { Product, Review } from '@/types';
import { ProductDetailClient } from '@/components/store/ProductDetailClient';
import { JsonLd } from '@/components/store/JsonLd';

export const revalidate = 15;

const fetchProductDetail = cache(async (slug: string) => {
  try {
    const res = await fetch(`${API_BASE_URL}/products/${slug}`, {
      next: { revalidate: 15 },
      signal: AbortSignal.timeout(4500),
    });
    if (!res.ok) return null;
    const json = (await res.json()) as {
      data?: { product: Product; reviews: Review[]; relatedProducts: Product[] };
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
  const data = await fetchProductDetail(slug);
  if (!data?.product) return { title: 'Product Not Found' };

  const p = data.product;
  const title = p.seo?.title || `${p.name} | Buy Luxury Dates Chocolate Online India`;
  const description = p.seo?.description || p.shortDescription;
  const image = p.seo?.ogImage || p.images?.[0]?.url || '/images/products/darkpower-vanilla.jpg';

  return {
    title,
    description,
    keywords: p.seo?.keywords,
    alternates: { canonical: p.seo?.canonicalUrl || `/products/${p.slug}` },
    openGraph: {
      title,
      description,
      images: [image],
      type: 'website',
    },
    robots: p.seo?.noIndex ? { index: false, follow: false } : undefined,
  };
}

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const data = await fetchProductDetail(slug);
  if (!data?.product) {
    notFound();
  }

  const p = data.product;
  const defaultVariant = p.variants?.find((v) => v.isDefault) || p.variants?.[0];
  const price =
    defaultVariant?.discountPrice || defaultVariant?.price || p.discountPrice || p.basePrice;

  const productSchema: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: p.name,
    description: p.shortDescription,
    image: p.images?.map((i) =>
      i.url?.startsWith('http') ? i.url : `${SITE_URL}${i.url}`
    ),
    sku: defaultVariant?.sku || p.slug.toUpperCase(),
    brand: { '@type': 'Brand', name: 'Dark Power' },
    offers: {
      '@type': 'Offer',
      url: `${SITE_URL}/products/${p.slug}`,
      priceCurrency: 'INR',
      price,
      availability:
        (defaultVariant?.stock ?? 1) > 0
          ? 'https://schema.org/InStock'
          : 'https://schema.org/OutOfStock',
    },
  };

  // Structured review schema only when genuine reviews exist
  if (data.reviews.length > 0) {
    productSchema.aggregateRating = {
      '@type': 'AggregateRating',
      ratingValue: p.averageRating || 5,
      reviewCount: data.reviews.length,
    };
  }

  return (
    <>
      <JsonLd data={productSchema} />
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL },
            { '@type': 'ListItem', position: 2, name: 'Products', item: `${SITE_URL}/products` },
            {
              '@type': 'ListItem',
              position: 3,
              name: p.name,
              item: `${SITE_URL}/products/${p.slug}`,
            },
          ],
        }}
      />
      <ProductDetailClient
        product={p}
        initialReviews={data.reviews}
        relatedProducts={data.relatedProducts}
      />
    </>
  );
}
