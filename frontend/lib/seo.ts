import type { Metadata } from 'next';
import { getCanonicalBaseUrl, toAbsolutePublicUrl } from '@/lib/api';
import { getStorefrontBootstrap } from '@/lib/bootstrap';

/** Builds per-page canonical and Open Graph metadata bound to the primary www domain. */
export async function buildStorePageMetadata(options: {
  path: string;
  title?: string;
  description?: string;
  noIndex?: boolean;
}): Promise<Metadata> {
  const bootstrap = await getStorefrontBootstrap();
  const seo = bootstrap?.seo || null;
  const baseUrl = getCanonicalBaseUrl(seo?.canonicalBaseUrl);
  const canonicalUrl = toAbsolutePublicUrl(options.path, baseUrl);
  const ogImg = toAbsolutePublicUrl(
    seo?.defaultOgImage || '/images/hero/hero-dates-chocolate.jpg',
    baseUrl
  );

  return {
    ...(options.title ? { title: options.title } : {}),
    ...(options.description ? { description: options.description } : {}),
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      type: 'website',
      siteName: bootstrap?.settings?.brandName || 'Dark Power',
      url: canonicalUrl,
      ...(options.title ? { title: options.title } : {}),
      ...(options.description ? { description: options.description } : {}),
      images: [{ url: ogImg, alt: options.title || 'Dark Power Chocolate' }],
    },
    ...(options.noIndex ? { robots: { index: false, follow: true } } : {}),
  };
}
