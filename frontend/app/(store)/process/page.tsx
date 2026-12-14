import React from 'react';
import type { Metadata } from 'next';
import { EditorialCmsView, fetchCmsPage } from '@/components/store/EditorialCmsView';
import { buildStorePageMetadata } from '@/lib/seo';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  return buildStorePageMetadata({
    path: '/process',
    title: 'How We Make It | Dark Power Chocolate',
    description:
      'Learn how Dark Power prepares homemade Mango, Vanilla, and Rose chocolate-covered dates with care in Surat, Gujarat.',
  });
}

export default async function ProcessPage() {
  const page = await fetchCmsPage('process');
  return (
    <EditorialCmsView
      page={page}
      fallbackTitle="How We Make It"
      fallbackSubtitle="Carefully prepared in small batches from selecting dates to thoughtful gift-ready presentation."
      fallbackContent="Carefully selected dates, smooth dark chocolate coating, Mango, Vanilla, and Rose flavours, clean home-based preparation, and neat presentation."
      fallbackImage="/images/hero/hero-tempering-craft.jpg"
    />
  );
}
