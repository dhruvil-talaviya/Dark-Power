import type { Metadata } from 'next';
import { buildStorePageMetadata } from '@/lib/seo';

export async function generateMetadata(): Promise<Metadata> {
  return buildStorePageMetadata({
    path: '/track-order',
    title: 'Track Your Order | Dark Power Chocolate',
    description: 'Check live dispatch and delivery status for your Dark Power Chocolate order.',
    noIndex: true,
  });
}

export default function TrackOrderLayout({ children }: { children: React.ReactNode }) {
  return children;
}
