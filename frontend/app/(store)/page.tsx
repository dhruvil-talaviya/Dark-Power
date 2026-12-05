import React from 'react';
import { API_BASE_URL } from '@/lib/api';
import { Banner, Category, FAQ, Product, Review, WebsiteSettings } from '@/types';
import { HomeClient } from '@/components/store/HomeClient';

export const dynamic = 'force-dynamic';

async function getHomeData() {
  try {
    const res = await fetch(`${API_BASE_URL}/storefront/bootstrap`, {
      cache: 'no-store',
    });
    if (!res.ok) return null;
    const json = (await res.json()) as {
      data?: {
        settings: WebsiteSettings | null;
        banners: Banner[];
        categories: Category[];
        featured: Product[];
        bestSellers: Product[];
        faqs: FAQ[];
        topReviews?: Review[];
        totalReviewsCount?: number;
      };
    };
    return json.data || null;
  } catch {
    return null;
  }
}

export default async function HomePage() {
  const data = await getHomeData();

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
