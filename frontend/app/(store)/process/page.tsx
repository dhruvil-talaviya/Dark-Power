import React from 'react';
import type { Metadata } from 'next';
import { EditorialCmsView, fetchCmsPage } from '@/components/store/EditorialCmsView';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'How We Make It | Dark Power Chocolates',
  description:
    'Learn how Dark Power handcrafts, tempers, and delivers chilled Vanilla, Mango, and Rose dates chocolates across All India.',
};

export default async function ProcessPage() {
  const page = await fetchCmsPage('process');
  return (
    <EditorialCmsView
      page={page}
      fallbackTitle="How We Make It"
      fallbackSubtitle="Five careful steps from selecting fresh dates to chilled All-India delivery."
      fallbackContent="Hand-sorting, flavour filling (Vanilla, Mango, Rose), marble slab chocolate tempering, hand dipping, and chilled All-India delivery."
      fallbackImage="/images/story/cacao-craftsmanship.jpg"
    />
  );
}
