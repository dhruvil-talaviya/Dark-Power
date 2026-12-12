import { cache } from 'react';
import { API_BASE_URL } from '@/lib/api';
import { Banner, Category, FAQ, Product, Review, SEOSettings, WebsiteSettings } from '@/types';

export interface StorefrontBootstrapData {
  settings: WebsiteSettings | null;
  seo: SEOSettings | null;
  banners: Banner[];
  categories: Category[];
  featured: Product[];
  bestSellers: Product[];
  faqs: FAQ[];
  topReviews?: Review[];
  totalReviewsCount?: number;
}

export const getStorefrontBootstrap = cache(
  async (): Promise<StorefrontBootstrapData | null> => {
    try {
      const res = await fetch(`${API_BASE_URL}/storefront/bootstrap`, {
        cache: 'no-store',
        next: { revalidate: 0 },
        headers: { 'Cache-Control': 'no-cache' },
        signal: AbortSignal.timeout(4500),
      });
      if (!res.ok) return null;
      const json = (await res.json()) as { data?: StorefrontBootstrapData };
      return json.data || null;
    } catch {
      return null;
    }
  }
);
