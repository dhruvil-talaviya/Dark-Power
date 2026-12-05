import type { MetadataRoute } from 'next';
import { API_BASE_URL, SITE_URL } from '@/lib/api';

export const dynamic = 'force-dynamic';

export default async function robots(): Promise<MetadataRoute.Robots> {
  let allowAll = true;
  try {
    const res = await fetch(`${API_BASE_URL}/storefront/sitemap-data`, { cache: 'no-store' });
    if (res.ok) {
      const json = (await res.json()) as { data?: { seo?: { robotsAllowAll?: boolean } } };
      if (json.data?.seo?.robotsAllowAll === false) allowAll = false;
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
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
