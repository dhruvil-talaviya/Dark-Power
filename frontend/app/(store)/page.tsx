import React from 'react';
import { getStorefrontBootstrap } from '@/lib/bootstrap';
import { HomeClient } from '@/components/store/HomeClient';

export const dynamic = 'force-dynamic';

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
