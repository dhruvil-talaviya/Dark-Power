import React from 'react';
import type { Metadata } from 'next';
import { API_BASE_URL } from '@/lib/api';
import { buildStorePageMetadata } from '@/lib/seo';
import { FAQ } from '@/types';
import { FaqsClient } from '@/components/store/FaqsClient';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  return buildStorePageMetadata({
    path: '/faqs',
    title: 'Frequently Asked Questions | Dark Power Chocolate',
    description:
      'Answers on ingredients, shelf life, All-India delivery, and chocolate gifting.',
  });
}

export default async function FaqsPage() {
  let faqs: FAQ[] = [];
  try {
    const res = await fetch(`${API_BASE_URL}/faqs`, {
      cache: 'no-store',
      signal: AbortSignal.timeout(4500),
    });
    if (res.ok) {
      const json = (await res.json()) as { data?: FAQ[] };
      faqs = json.data || [];
    }
  } catch {
    faqs = [];
  }

  return <FaqsClient initialFaqs={faqs} />;
}
