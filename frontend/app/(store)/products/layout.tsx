import type { Metadata } from 'next';
import { buildStorePageMetadata } from '@/lib/seo';

export async function generateMetadata(): Promise<Metadata> {
  return buildStorePageMetadata({
    path: '/products',
    title: 'Shop Chocolate-Covered Dates | Mango, Vanilla & Rose',
    description:
      'Discover the rich taste of premium dates wrapped in delicious dark chocolate. Available in Mango, Vanilla, and Rose.',
  });
}

export default function ProductsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
