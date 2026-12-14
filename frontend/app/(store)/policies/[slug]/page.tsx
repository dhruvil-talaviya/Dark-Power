import React from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { EditorialCmsView, fetchCmsPage } from '@/components/store/EditorialCmsView';
import { buildStorePageMetadata } from '@/lib/seo';

export const dynamic = 'force-dynamic';

const POLICY_FALLBACKS: Record<string, { title: string; subtitle: string; content: string }> = {
  'brand-policy': {
    title: 'Chocolate Care & Brand Policy',
    subtitle: 'Freshness care, storage tips & customer privacy for Dark Power Chocolate.',
    content:
      'Storage & Freshness Care\nOur Mango, Vanilla, and Rose Chocolate Dates are carefully prepared and packed to maintain their taste and freshness. Store boxed chocolates in a cool, dry place between 16°C and 20°C away from heat or direct sunlight.\n\nIngredients & Product Information\nDark Power crafts premium dates covered in rich dark chocolate across three flavours: Mango, Vanilla, and Rose. Full ingredient and storage details are shown on every product page.',
  },
  care: {
    title: 'Chocolate Care',
    subtitle: 'Simple storage tips that protect the taste and texture of every piece.',
    content:
      'Keep your chocolate dates in a cool, dry place between 16°C and 20°C. Protect them from direct sunlight and heat.\n\nIf you store them in the refrigerator, allow them to rest for a few minutes before eating for the best taste and texture.\n\nEnjoy your chocolate dates before the best-before date printed on the box.\n\n**Our Flavours**\nAvailable in three delicious flavours: Mango, Vanilla and Rose.',
  },
  shipping: {
    title: 'Shipping & Delivery',
    subtitle: 'We deliver DarkPower Chocolate Dates across India through our trusted delivery partners.',
    content:
      'Once your order is confirmed, we prepare and pack it carefully before handing it over to our delivery partner. Delivery time may vary depending on your location and delivery partner availability.\n\n**How can I track my order?**\nYou can use the **Track Your Order** option on our website to check your order status.\n\n**What if my order arrives damaged?**\nIf your box arrives damaged, please record a clear video showing the package and the damage. Send the video to our support team through WhatsApp, along with the mobile number used while placing the order.\n\nOur team will review the issue and help you with a suitable solution.\n\n**Need Help?**\nFor any shipping or delivery questions, contact our support team through WhatsApp.',
  },
  returns: {
    title: 'Return & Refund Policy',
    subtitle: 'At DarkPower, we carefully pack every order before shipping.',
    content:
      '**No Returns or Refunds**\nWe do not accept returns or offer refunds once an order has been shipped. Please check your order carefully before placing it.\n\n**What if my box arrives damaged?**\nIf your chocolate box arrives damaged, please contact our support team through WhatsApp.\n\nTo help us resolve the issue, please share:\n- Your mobile number used while placing the order.\n- A clear and complete video showing the damaged box and its condition.\n- A short description of the issue.\n\nOur team will review the video and contact you with a suitable solution.\n\n**Need Help?**\nFor any order-related issues, please reach out to us through our official WhatsApp support.',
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
    title: 'Terms & Conditions',
    subtitle: 'Welcome to DarkPower! By using our website and placing an order, you agree to the following terms.',
    content:
      '**1. Customer Information**\nPlease provide the correct name, mobile number and delivery address when placing your order. This helps us process and deliver your order smoothly.\n\n**2. Products & Pricing**\nAll product prices, flavours and availability are subject to change. We may update prices, products or offers at any time.\n\n**3. Orders & Payments**\nYour order will be confirmed once your payment is successfully completed and the order is accepted by us.\n\n**4. Shipping & Delivery**\nWe deliver orders through our delivery partners. Delivery times may vary depending on your location and courier availability.\n\n**5. Returns & Refunds**\nWe do not accept returns or offer refunds for orders once shipped. If your box arrives damaged, please contact our support team through WhatsApp and share a clear video of the damage.\n\n**6. Website Usage**\nPlease use our website responsibly and do not use it for any illegal activities.\n\n**7. Other Policies**\nThese terms should be read along with our Shipping & Delivery, Chocolate Care, and Return & Refund policies.\n\n**Need Help?**\nIf you have any questions about these terms or your order, please contact our support team.',
  },
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const page = await fetchCmsPage(slug);
  const fallback = POLICY_FALLBACKS[slug];
  const title = page?.seo?.title || page?.title || fallback?.title || 'Brand Policy';
  const description =
    page?.seo?.description || page?.subtitle || fallback?.subtitle;

  return buildStorePageMetadata({
    path: `/policies/${slug}`,
    title: `${title} | Dark Power Chocolate`,
    description,
  });
}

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
