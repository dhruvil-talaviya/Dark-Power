import React, { cache } from 'react';
import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { API_BASE_URL } from '@/lib/api';
import { CmsPageData } from '@/types';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'About Us | Dark Power Luxury Chocolate Dates',
  description:
    'Discover Dark Power: who we are, how we started, our mission, vision, values, philosophy, future goals, and company timeline.',
};

const fetchAboutPage = cache(async (): Promise<CmsPageData | null> => {
  try {
    const res = await fetch(`${API_BASE_URL}/pages/about`, {
      cache: 'no-store',
      signal: AbortSignal.timeout(4500),
    });
    if (!res.ok) return null;
    const json = (await res.json()) as { data?: CmsPageData };
    return json.data || null;
  } catch {
    return null;
  }
});

const DEFAULT_SECTIONS = [
  {
    key: 'who_we_are',
    heading: 'Who We Are',
    body: 'Dark Power is an independent luxury confectionery house based in Mumbai, specializing exclusively in artisanal chocolate-covered dates crafted in small batches.',
  },
  {
    key: 'our_beginning',
    heading: 'Our Beginning',
    body: 'Our story began with a simple curiosity—what happens when whole Royal Medjool dates are treated with the same reverence as fine European pralines.',
  },
  {
    key: 'how_we_started',
    heading: 'How We Started',
    body: 'Starting from a single marble tempering table and small family tastings in 2023, word-of-mouth demand for our Mango, Vanilla, and Rose boxes shaped our flagship atelier.',
  },
  {
    key: 'our_mission',
    heading: 'Our Mission',
    body: 'To craft thoughtfully balanced, honest chocolate dates using whole fruit, roasted nuts, and disciplined tempering techniques for everyday rituals and special occasions.',
  },
  {
    key: 'our_vision',
    heading: 'Our Vision',
    body: 'To become India’s most admired luxury chocolate-date house, celebrated for purity of flavour, design restraint, and memorable presentation.',
  },
  {
    key: 'our_values',
    heading: 'Our Values',
    body: 'Ingredient transparency, patient small-batch craftsmanship, warm hospitality, and packaging worthy of the moment being celebrated.',
  },
  {
    key: 'our_philosophy',
    heading: 'Our Brand Philosophy',
    body: 'Instead of overwhelming menus, we focus on three perfected expressions—Mango, Vanilla, and Rose—so every piece reflects quiet precision.',
  },
  {
    key: 'future_goals',
    heading: 'Our Future Goals',
    body: 'Expanding our temperature-controlled delivery network across every Indian city, introducing tasting salons, and launching seasonal reserve harvests.',
  },
];

const DEFAULT_TIMELINE = [
  {
    year: '2023',
    title: 'The First Tempering Table',
    description:
      'Small-batch trials began in Mumbai pairing Medjool dates with pure couverture and hand-roasted nut centres.',
  },
  {
    year: '2024',
    title: 'The Signature Trio Born',
    description:
      'Perfected our three distinct flavour collections: Mango Chocolate Dates, Vanilla Chocolate Dates, and Rose Chocolate Dates.',
  },
  {
    year: '2025',
    title: 'Fort Atelier & Cold-Chain Launch',
    description:
      'Opened our dedicated Mumbai chocolaterie and introduced insulated pan-India express shipping.',
  },
  {
    year: '2026',
    title: 'Dark Power Digital Flagship',
    description:
      'Launched our direct-to-connoisseur storefront with real-time PIN serviceability and bespoke presentation boxes.',
  },
];

export default async function AboutPage() {
  const page = await fetchAboutPage();
  const sections = page?.sections?.length ? page.sections : DEFAULT_SECTIONS;
  const timeline = page?.timeline?.length ? page.timeline : DEFAULT_TIMELINE;

  return (
    <div className="bg-[#F1E8DA] text-[#29150F]">
      {/* Editorial Header */}
      <section className="bg-[#FBF8F1] border-b border-[#3B2118]/15">
        <div className="luxury-container grid grid-cols-1 items-center gap-8 py-12 sm:py-20 lg:grid-cols-12 lg:gap-14">
          <div className="lg:col-span-6 space-y-4 sm:space-y-5">
            <p className="atelier-eyebrow">
              Company Profile • Dark Power
            </p>
            <h1 className="font-serif text-5xl leading-[0.95] text-[#29150F] sm:text-7xl">
              {page?.title || 'About Dark Power'}
            </h1>
            <p className="text-base sm:text-lg text-[#946B4A] leading-relaxed">
              {page?.subtitle ||
                'An editorial Indian chocolaterie uniting hand-selected Medjool dates with finely tempered couverture.'}
            </p>
            <p className="text-sm sm:text-base text-[#7A2326] leading-relaxed">
              {page?.content ||
                'Dark Power was founded with a singular focus: elevating whole dates into a memorable luxury confection through three deeply expressive flavours—Mango, Vanilla, and Rose.'}
            </p>
          </div>
          <div className="lg:col-span-6">
            <div className="atelier-image-frame relative aspect-[4/3] overflow-hidden">
              <Image
                src={page?.heroImage || '/images/story/cacao-craftsmanship.jpg'}
                alt="Dark Power Atelier Craftsmanship"
                fill
                priority
                sizes="(max-width: 1024px) 100vw, 50vw"
                className="object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* 8 Company Profile Sections */}
      <section className="py-12 sm:py-24">
        <div className="luxury-container space-y-8 sm:space-y-12">
          <div className="max-w-2xl space-y-2">
            <p className="atelier-eyebrow">
              Heritage & Direction
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl text-[#472807]">
              Our Story, Purpose & Craft
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8">
            {sections.map((sec, idx) => (
              <article
                key={sec.key || idx}
                className="border-t border-[#3B2118]/20 bg-transparent py-5 sm:py-8 space-y-2.5 sm:space-y-3"
              >
                <span className="text-xs font-serif text-[#946B4A]">
                  {String(idx + 1).padStart(2, '0')}
                </span>
                <h3 className="font-serif text-2xl text-[#472807]">{sec.heading}</h3>
                <p className="text-sm sm:text-base text-[#946B4A] leading-relaxed">{sec.body}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Dynamic Company Timeline */}
      <section className="border-t border-[#3B2118]/15 bg-[#FBF8F1] py-12 sm:py-24">
        <div className="luxury-container max-w-4xl space-y-8 sm:space-y-12">
          <div className="text-center space-y-2">
            <p className="atelier-eyebrow">
              Milestones
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl text-[#472807]">
              Our Company Timeline
            </h2>
          </div>

          <div className="relative border-l-2 border-[#946B4A] pl-6 sm:pl-10 space-y-6 sm:space-y-10 ml-1 sm:ml-0">
            {timeline.map((item, idx) => (
              <div key={`${item.year}-${idx}`} className="relative">
                <span className="absolute -left-[33px] sm:-left-[49px] top-1.5 w-4 h-4 rounded-full bg-[#7A2326] border-4 border-[#FFDEC1]" />
                <div className="border-t border-[#3B2118]/15 bg-[#F1E8DA]/60 p-5 sm:p-7 space-y-2">
                  <span className="inline-block text-xs uppercase tracking-[0.2em] font-semibold text-[#946B4A]">
                    {item.year}
                  </span>
                  <h3 className="font-serif text-xl sm:text-2xl text-[#472807]">{item.title}</h3>
                  <p className="text-sm sm:text-base text-[#946B4A] leading-relaxed">
                    {item.description}
                  </p>
                </div>
              </div>
            ))}
          </div>

          <div className="text-center pt-4">
            <Link
              href="/products"
              className="atelier-button"
            >
              Explore Our Three Flavours
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
