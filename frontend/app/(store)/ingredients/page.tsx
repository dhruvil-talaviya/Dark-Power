import React from 'react';
import type { Metadata } from 'next';
import { EditorialCmsView, fetchCmsPage } from '@/components/store/EditorialCmsView';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Our Pure Ingredients | Darkpower Dates Chocolates',
  description:
    'Explore Darkpower’s whole ingredients: Royal Medjool dates, Madagascar vanilla, Alphonso mango, Damask rose, and pure cocoa butter.',
};

export default async function IngredientsPage() {
  const page = await fetchCmsPage('ingredients');
  return (
    <EditorialCmsView
      page={page}
      fallbackTitle="Our Pure Ingredients"
      fallbackSubtitle="Zero refined sugar, zero palm oil, zero preservatives—only whole botanicals and pure cocoa butter."
      fallbackContent="Every Darkpower confection begins with grade-A Royal Medjool dates paired with Madagascar vanilla bean, Ratnagiri Alphonso mango, and Kannauj Damask rose."
      fallbackImage="/images/products/rose-pistachio-dates.jpg"
    />
  );
}
