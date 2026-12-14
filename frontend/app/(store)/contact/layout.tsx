import type { Metadata } from 'next';
import { buildStorePageMetadata } from '@/lib/seo';

export async function generateMetadata(): Promise<Metadata> {
  return buildStorePageMetadata({
    path: '/contact',
    title: 'Contact Dark Power Chocolate | Surat, Gujarat',
    description:
      'Reach out to Dark Power Chocolate for product questions, bulk gifting boxes, or delivery support.',
  });
}

export default function ContactLayout({ children }: { children: React.ReactNode }) {
  return children;
}
