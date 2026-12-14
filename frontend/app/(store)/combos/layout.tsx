import type { Metadata } from 'next';
import { buildStorePageMetadata } from '@/lib/seo';

export async function generateMetadata(): Promise<Metadata> {
  return buildStorePageMetadata({
    path: '/combos',
    title: 'Dark Power Combos | Assorted Chocolate-Covered Dates',
    description:
      'Enjoy Mango, Vanilla, and Rose Chocolate Dates together in our 3-box combo collection.',
  });
}

export default function CombosLayout({ children }: { children: React.ReactNode }) {
  return children;
}
