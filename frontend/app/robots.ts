import type { MetadataRoute } from 'next';
import { API_BASE_URL, getCanonicalBaseUrl } from '@/lib/api';

export const dynamic = 'force-dynamic';

export default async function robots(): Promise<MetadataRoute.Robots> {
  let allowAll = true;
  let baseUrl = getCanonicalBaseUrl();
  try {
    const res = await fetch(`${API_BASE_URL}/storefront/sitemap-data`, {
      cache: 'no-store',
      signal: AbortSignal.timeout(4500),
    });
    if (res.ok) {
      const json = (await res.json()) as {
        data?: { seo?: { robotsAllowAll?: boolean; canonicalBaseUrl?: string } };
      };
      if (json.data?.seo?.robotsAllowAll === false) allowAll = false;
      baseUrl = getCanonicalBaseUrl(json.data?.seo?.canonicalBaseUrl);
    }
  } catch {
    // default allow
  }

  return {
    rules: allowAll
      ? [
          {
            userAgent: '*',
            allow: '/',
            disallow: ['/admin', '/admin/*', '/api/*', '/checkout', '/account'],
          },
        ]
      : [{ userAgent: '*', disallow: '/' }],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
