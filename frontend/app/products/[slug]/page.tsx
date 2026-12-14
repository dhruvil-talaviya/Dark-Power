import React, { cache } from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { API_BASE_URL, getCanonicalBaseUrl, toAbsolutePublicUrl } from '@/lib/api';
import { getStorefrontBootstrap } from '@/lib/bootstrap';
import { Product } from '@/types';
import type { Review } from '@/types';
import {
  ProductDetailClient,
  ProductDetailFallbackLoader,
} from '@/components/store/ProductDetailClient';
import { JsonLd } from '@/components/store/JsonLd';

export const dynamic = 'force-dynamic';

type FetchProductResult =
  | { status: 'ok'; data: { product: Product; reviews: Review[]; relatedProducts: Product[] } }
  | { status: 'not_found' }
  | { status: 'error' };

const fetchProductDetail = cache(async (slug: string): Promise<FetchProductResult> => {
  try {
    const res = await fetch(`${API_BASE_URL}/products/${slug}`, {
      cache: 'no-store',
      signal: AbortSignal.timeout(4500),
    });
    if (res.status === 404) return { status: 'not_found' };
    if (!res.ok) return { status: 'error' };
    const json = (await res.json()) as {
      data?: { product: Product; reviews: Review[]; relatedProducts: Product[] };
    };
    if (!json.data?.product) return { status: 'not_found' };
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
  const result = await fetchProductDetail(slug);
  if (result.status !== 'ok') {
    return { title: 'Dark Power | Luxury Chocolate Dates' };
  }
  const data = result.data;

  const bootstrap = await getStorefrontBootstrap();
  const baseUrl = getCanonicalBaseUrl(bootstrap?.seo?.canonicalBaseUrl);

  const p = data.product;
  const title = p.seo?.title || `${p.name} | Buy Luxury Dates Chocolate Online India`;
  const description = p.seo?.description || p.shortDescription;
  const primaryImg = p.images?.find((img) => img.isPrimary)?.url || p.images?.[0]?.url;
  const image = toAbsolutePublicUrl(
    p.seo?.ogImage || primaryImg || '/images/products/darkpower-vanilla.jpg',
    baseUrl
  );

  const canonicalUrl = p.seo?.canonicalUrl
    ? toAbsolutePublicUrl(p.seo.canonicalUrl, baseUrl)
    : `${baseUrl}/products/${p.slug}`;

  return {
    title,
    description,
    keywords: p.seo?.keywords,
    alternates: { canonical: canonicalUrl },
    openGraph: {
      title,
      description,
      url: toAbsolutePublicUrl(`/products/${p.slug}`, baseUrl),
      images: [{ url: image, alt: p.name }],
      type: 'website',
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [image],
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
  const result = await fetchProductDetail(slug);
  if (result.status === 'not_found') {
    notFound();
  }
  if (result.status === 'error') {
    return <ProductDetailFallbackLoader slug={slug} />;
  }
  const data = result.data;
  const bootstrap = await getStorefrontBootstrap();
  const seo = bootstrap?.seo;
  const baseUrl = getCanonicalBaseUrl(seo?.canonicalBaseUrl);
  const enableProductSchema = seo?.enableProductSchema !== false;
  const enableReviewSchema = seo?.enableReviewSchema !== false;

  const p = data.product;
  const defaultVariant = p.variants?.find((v) => v.isDefault) || p.variants?.[0];
  const price =
    defaultVariant?.discountPrice || defaultVariant?.price || p.discountPrice || p.basePrice;

  const productSchema: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: p.name,
    description: p.shortDescription,
    image: p.images?.map((i) => toAbsolutePublicUrl(i.url, baseUrl)),
    sku: defaultVariant?.sku || p.slug.toUpperCase(),
    brand: { '@type': 'Brand', name: bootstrap?.settings?.brandName || 'Dark Power' },
    offers: {
      '@type': 'Offer',
      url: `${baseUrl}/products/${p.slug}`,
      priceCurrency: 'INR',
      price,
      availability:
        (defaultVariant?.stock ?? 1) > 0
          ? 'https://schema.org/InStock'
          : 'https://schema.org/OutOfStock',
      shippingDetails: {
        '@type': 'OfferShippingDetails',
        shippingRate: {
          '@type': 'MonetaryAmount',
          value: 0,
          currency: 'INR',
        },
        shippingDestination: {
          '@type': 'DefinedRegion',
          addressCountry: 'IN',
        },
        deliveryTime: {
          '@type': 'ShippingDeliveryTime',
          handlingTime: {
            '@type': 'QuantitativeValue',
            minValue: 0,
            maxValue: 1,
            unitCode: 'DAY',
          },
          transitTime: {
            '@type': 'QuantitativeValue',
            minValue: 2,
            maxValue: 5,
            unitCode: 'DAY',
          },
        },
      },
      hasMerchantReturnPolicy: {
        '@type': 'MerchantReturnPolicy',
        applicableCountry: 'IN',
        returnPolicyCategory: 'https://schema.org/MerchantReturnNotPermitted',
      },
    },
  };

  // Structured review schema only when enabled in Admin SEO and genuine reviews exist
  if (enableReviewSchema && data.reviews.length > 0) {
    productSchema.aggregateRating = {
      '@type': 'AggregateRating',
      ratingValue: p.averageRating || 5,
      reviewCount: data.reviews.length,
    };
  }

  return (
    <>
      {enableProductSchema && <JsonLd data={productSchema} />}
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Home', item: baseUrl },
            { '@type': 'ListItem', position: 2, name: 'Products', item: `${baseUrl}/products` },
            {
              '@type': 'ListItem',
              position: 3,
              name: p.name,
              item: `${baseUrl}/products/${p.slug}`,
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
