import React from 'react';
import type { Metadata } from 'next';
import { EditorialCmsView, fetchCmsPage } from '@/components/store/EditorialCmsView';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Our Atelier Process | Darkpower Chocolates',
  description:
    'Learn how Darkpower handcrafts, tempers, and ships chilled Vanilla, Mango, and Rose dates chocolates across India.',
};

export default async function ProcessPage() {
  const page = await fetchCmsPage('process');
  return (
    <EditorialCmsView
      page={page}
      fallbackTitle="Our Atelier Process"
      fallbackSubtitle="Five artisanal stages from orchard harvest to chilled doorstep delivery."
      fallbackContent="Hand-grading, flavor infusion (Vanilla, Mango, Rose), marble slab tempering, hand enrobing, and insulated cold-chain Pan-India dispatch."
      fallbackImage="/images/story/cacao-craftsmanship.jpg"
    />
  );
}
