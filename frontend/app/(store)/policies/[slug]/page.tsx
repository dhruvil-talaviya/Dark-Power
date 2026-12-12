import React from 'react';
import { notFound } from 'next/navigation';
import { EditorialCmsView, fetchCmsPage } from '@/components/store/EditorialCmsView';

export const dynamic = 'force-dynamic';

const POLICY_FALLBACKS: Record<string, { title: string; subtitle: string; content: string }> = {
  'brand-policy': {
    title: 'Chocolate Care & Brand Policy',
    subtitle: 'Freshness care, storage tips, allergen details & customer privacy for Dark Power Chocolate.',
    content:
      'Storage & Freshness Care\nEvery batch of Dark Power Mango, Vanilla, and Rose Chocolate Dates is small-batch tempered and sealed to preserve its natural shine and aroma. Store boxed chocolates in a cool, dry place between 16°C and 20°C away from heat or direct sunlight.\n\nIngredient & Allergen Information\nAll Dark Power chocolates are made in a kitchen handling tree nuts (almonds, pistachios) and milk solids. Full ingredient and storage details are published on every product page.',
  },
  care: {
    title: 'Chocolate Care',
    subtitle: 'Simple storage tips that protect the texture, shine, and flavour of every piece.',
    content:
      'Keep your box sealed in a cool, dry place between 16°C and 20°C, away from direct sunlight, heat, and strong odours. Allow chilled chocolates to rest for a few minutes before serving. Consume within the best-before date printed on the box.\n\nOur chocolates contain milk solids and are made in a kitchen that handles almonds and pistachios.',
  },
  shipping: {
    title: 'Shipping & Delivery',
    subtitle: 'Chilled All-India delivery for carefully packed chocolate dates.',
    content:
      'Orders are packed in protective, temperature-controlled packaging and delivered across All India. Delivery timelines depend on destination PIN code, courier availability, and weather conditions.\n\nFor a delivery update, use Track Your Order or contact our support team with your order number. Please take photos of any visible transit damage before requesting support.',
  },
  returns: {
    title: 'Returns & Refunds',
    subtitle: 'A clear support process for damaged, incorrect, or affected boxes.',
    content:
      'Because our chocolate dates are perishable food items, change-of-mind returns are not accepted after dispatch. If your unopened box arrives damaged, melted, incorrect, or incomplete, contact our support team within 48 hours of delivery with your order number and clear photos.\n\nAfter review, we will arrange a replacement, store credit, or refund to your original payment method.',
  },
  cancellation: {
    title: 'Order Cancellation',
    subtitle: 'What to do if your plans change before order packing begins.',
    content:
      'Cancellation requests should be sent to our support team as soon as possible with your order number. Requests received before packing or dispatch will be reviewed for cancellation and refund. Once a box has been packed or shipped, cancellation may not be possible.',
  },
  privacy: {
    title: 'Privacy Policy',
    subtitle: 'How Dark Power uses the information you share with us.',
    content:
      'We use information submitted through orders, inquiries, feedback, and newsletter sign-ups to fulfil your requests, share order updates, improve the website, and keep accurate records. We do not sell personal information to third parties.\n\nPayment details are handled securely by our payment partners and are not stored by Dark Power.',
  },
  terms: {
    title: 'Terms of Service',
    subtitle: 'The terms that guide purchases, payments, delivery, and use of this storefront.',
    content:
      'By using this storefront, you agree to provide accurate contact and delivery information and to use the website lawfully. Product availability, pricing, delivery estimates, and promotions may change without notice. Orders are confirmed only after successful payment or approved checkout confirmation.\n\nThese terms are read together with our Chocolate Care, Shipping, and Returns policies.',
  },
};

export default async function PolicyPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const page = await fetchCmsPage(slug);
  const allowedSlugs = new Set(Object.keys(POLICY_FALLBACKS));
  if (!page && !allowedSlugs.has(slug)) notFound();
  const fallback = POLICY_FALLBACKS[slug] || POLICY_FALLBACKS['brand-policy'];

  return (
    <EditorialCmsView
      page={page}
      fallbackTitle={fallback.title}
      fallbackSubtitle={fallback.subtitle}
      fallbackContent={fallback.content}
    />
  );
}
