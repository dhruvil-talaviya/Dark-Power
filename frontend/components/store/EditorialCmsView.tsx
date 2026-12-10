import React, { cache } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { API_BASE_URL, isRemoteImageUrl } from '@/lib/api';

interface CmsPageData {
  slug: string;
  title: string;
  subtitle?: string;
  content: string;
  heroImage?: string;
}

export const fetchCmsPage = cache(async (slug: string): Promise<CmsPageData | null> => {
  try {
    const res = await fetch(`${API_BASE_URL}/pages/${slug}`, {
      cache: 'no-store',
      signal: AbortSignal.timeout(4500),
    });
    if (!res.ok) return null;
    const json = (await res.json()) as { data?: CmsPageData };
    return json.data || null;
  } catch {
    return null;
  }
});

export function EditorialCmsView({
  page,
  fallbackTitle,
  fallbackSubtitle,
  fallbackContent,
  fallbackImage,
}: {
  page: CmsPageData | null;
  fallbackTitle: string;
  fallbackSubtitle: string;
  fallbackContent: string;
  fallbackImage?: string;
}) {
  const title = page?.title || fallbackTitle;
  const subtitle = page?.subtitle || fallbackSubtitle;
  const content = page?.content || fallbackContent;
  const image = page?.heroImage || fallbackImage;

  return (
    <div className="luxury-container min-w-0 max-w-5xl space-y-10 overflow-hidden py-12 sm:py-20">
      <div className="grid gap-6 border-b border-[#3B2118]/20 pb-10 lg:grid-cols-[0.8fr_1.5fr] lg:items-end">
        <p className="atelier-eyebrow">Dark Power / Atelier journal</p>
        <div className="space-y-4">
          <h1 className="break-words font-serif text-4xl leading-[0.98] text-[#29150F] sm:text-7xl">{title}</h1>
          <p className="max-w-2xl text-base leading-relaxed text-[#B87942]">{subtitle}</p>
        </div>
      </div>

      {image && (
        <div className="atelier-image-frame relative aspect-[16/9] overflow-hidden bg-[#29150F]">
          <Image src={image} alt={title} fill unoptimized={isRemoteImageUrl(image)} className="object-cover" />
        </div>
      )}

      <div className="max-w-3xl border-t border-[#3B2118]/20 pt-8 text-base leading-loose text-[#B87942] whitespace-pre-line sm:pt-10">
        {content}
      </div>

      <div className="text-center pt-4">
        <Link
          href="/products"
          className="atelier-button"
        >
          Explore Signature Dates
        </Link>
      </div>
    </div>
  );
}
