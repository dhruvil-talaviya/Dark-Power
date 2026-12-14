import type { Metadata } from 'next';
import { buildStorePageMetadata } from '@/lib/seo';

export async function generateMetadata(): Promise<Metadata> {
  return buildStorePageMetadata({
    path: '/feedback',
    title: 'Customer Feedback & Reviews | Dark Power Chocolate',
    description:
      'Read customer reviews and share your experience with Dark Power Mango, Vanilla, and Rose Chocolate Dates.',
  });
}

export default function FeedbackLayout({ children }: { children: React.ReactNode }) {
  return children;
}
