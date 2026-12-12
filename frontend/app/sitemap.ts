import type { MetadataRoute } from 'next';
import { API_BASE_URL, getCanonicalBaseUrl } from '@/lib/api';

export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticPaths = [
    '',
    '/products',
    '/combos',
    '/about',
    '/feedback',
    '/faqs',
    '/contact',
    '/policies/brand-policy',
    '/policies/care',
    '/policies/shipping',
    '/policies/returns',
    '/policies/cancellation',
    '/policies/privacy',
    '/policies/terms',
  ];

  const buildStatic = (baseUrl: string): MetadataRoute.Sitemap =>
    staticPaths.map((route) => ({
      url: `${baseUrl}${route}`,
      lastModified: new Date(),
      changeFrequency: 'weekly' as const,
      priority: route === '' ? 1.0 : 0.7,
    }));

  try {
    const res = await fetch(`${API_BASE_URL}/storefront/sitemap-data`, {
      cache: 'no-store',
      signal: AbortSignal.timeout(4500),
    });
    if (!res.ok) return buildStatic(getCanonicalBaseUrl());
    const json = (await res.json()) as {
      data?: {
        products: Array<{ slug: string; updatedAt: string }>;
        categories: Array<{ slug: string; updatedAt: string }>;
        seo?: { canonicalBaseUrl?: string };
      };
    };
    const baseUrl = getCanonicalBaseUrl(json.data?.seo?.canonicalBaseUrl);
    const staticRoutes = buildStatic(baseUrl);

    const productUrls = (json.data?.products || []).map((p) => ({
      url: `${baseUrl}/products/${p.slug}`,
      lastModified: new Date(p.updatedAt),
      changeFrequency: 'daily' as const,
      priority: 0.9,
    }));
    const categoryUrls = (json.data?.categories || []).map((c) => ({
      url: `${baseUrl}/collections/${c.slug}`,
      lastModified: new Date(c.updatedAt),
      changeFrequency: 'weekly' as const,
      priority: 0.8,
    }));
    return [...staticRoutes, ...categoryUrls, ...productUrls];
  } catch {
    return buildStatic(getCanonicalBaseUrl());
  }
}
