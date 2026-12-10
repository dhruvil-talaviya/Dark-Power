import type { MetadataRoute } from 'next';
import { API_BASE_URL, SITE_URL } from '@/lib/api';

export const revalidate = 300;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticRoutes = [
    '',
    '/products',
    '/combos',
    '/about',
    '/feedback',
    '/contact',
    '/policies/brand-policy',
    '/policies/care',
    '/policies/shipping',
    '/policies/returns',
    '/policies/cancellation',
    '/policies/privacy',
    '/policies/terms',
  ].map((route) => ({
    url: `${SITE_URL}${route}`,
    lastModified: new Date(),
    changeFrequency: 'weekly' as const,
    priority: route === '' ? 1.0 : 0.7,
  }));

  try {
    const res = await fetch(`${API_BASE_URL}/storefront/sitemap-data`, {
      next: { revalidate: 300 },
      signal: AbortSignal.timeout(4500),
    });
    if (!res.ok) return staticRoutes;
    const json = (await res.json()) as {
      data?: {
        products: Array<{ slug: string; updatedAt: string }>;
        categories: Array<{ slug: string; updatedAt: string }>;
      };
    };
    const productUrls = (json.data?.products || []).map((p) => ({
      url: `${SITE_URL}/products/${p.slug}`,
      lastModified: new Date(p.updatedAt),
      changeFrequency: 'daily' as const,
      priority: 0.9,
    }));
    const categoryUrls = (json.data?.categories || []).map((c) => ({
      url: `${SITE_URL}/collections/${c.slug}`,
      lastModified: new Date(c.updatedAt),
      changeFrequency: 'weekly' as const,
      priority: 0.8,
    }));
    return [...staticRoutes, ...categoryUrls, ...productUrls];
  } catch {
    return staticRoutes;
  }
}
