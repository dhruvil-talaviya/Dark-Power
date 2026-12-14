import React, { cache } from 'react';
import type { Metadata } from 'next';
import { API_BASE_URL } from '@/lib/api';
import { resolveAboutPage } from '@/lib/aboutStory';
import { buildStorePageMetadata } from '@/lib/seo';
import { AboutUsClient } from '@/components/store/AboutUsClient';
import { CmsPageData } from '@/types';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  return buildStorePageMetadata({
    path: '/about',
    title: 'About Us | Dark Power Chocolate — Founded by Sanjaybhai Hapani in Surat',
    description:
      'Read the genuine founder story of Dark Power Chocolate — started from home in Surat, Gujarat by Sanjaybhai Hapani in mid-2024 with handmade chocolate-covered dates.',
  });
}

const fetchAboutPage = cache(async (): Promise<CmsPageData | null> => {
  try {
    const res = await fetch(`${API_BASE_URL}/pages/about`, {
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

export default async function AboutPage() {
  const page = await fetchAboutPage();
  const resolved = resolveAboutPage(page);

  return <AboutUsClient page={resolved} />;
}
