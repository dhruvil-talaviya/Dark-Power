import React from 'react';
import type { Metadata } from 'next';
import { getStorefrontBootstrap } from '@/lib/bootstrap';
import { buildStorePageMetadata } from '@/lib/seo';
import { HomeClient } from '@/components/store/HomeClient';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  const data = await getStorefrontBootstrap();
  const seo = data?.seo;
  return buildStorePageMetadata({
    path: '/',
    title:
      seo?.homepageTitle?.trim() ||
      'Dark Power | Dates Chocolate Online India — Vanilla, Mango & Rose',
    description:
      seo?.homepageDescription?.trim() ||
      'Discover the rich taste of premium dates wrapped in delicious dark chocolate. Available in three delightful flavours — Mango, Vanilla, and Rose.',
  });
}

export default async function HomePage() {
  const data = await getStorefrontBootstrap();

  return (
    <HomeClient
      settings={data?.settings || null}
      banners={data?.banners || []}
      categories={data?.categories || []}
      featured={data?.featured || []}
      bestSellers={data?.bestSellers || []}
      faqs={data?.faqs || []}
      topReviews={data?.topReviews || []}
      totalReviewsCount={data?.totalReviewsCount || 0}
    />
  );
}
