import React from 'react';
import type { Metadata } from 'next';
import { API_BASE_URL } from '@/lib/api';
import { FAQ } from '@/types';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Frequently Asked Questions | Dark Power',
  description:
    'Answers on ingredients, shelf life, chilled All-India delivery, and corporate or festive chocolate gifting.',
};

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

  return (
    <div className="luxury-container py-14 max-w-3xl space-y-10">
      <div className="text-center space-y-3 border-b border-[#E3BE9E] pb-8">
        <p className="text-xs sm:text-sm tracking-wide text-[#946B4A]">Care &amp; Support</p>
        <h1 className="font-serif text-4xl text-[#472807]">Frequently Asked Questions</h1>
      </div>

      <div className="space-y-4">
        {faqs.map((faq) => (
          <div key={faq._id} className="bg-white border border-[#E3BE9E] p-6 space-y-2">
            <h2 className="font-serif text-xl text-[#472807]">{faq.question}</h2>
            <p className="text-sm text-[#946B4A] leading-relaxed">{faq.answer}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
