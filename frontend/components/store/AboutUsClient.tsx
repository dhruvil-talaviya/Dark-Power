'use client';

import React from 'react';
import Image from 'next/image';
import { motion } from 'framer-motion';
import { CheckCircle2, Compass, HeartHandshake, MapPin, Quote, Target } from 'lucide-react';
import { CmsPageData, CmsPageSection, CmsTimelineItem } from '@/types';
import { FOUNDER_DAILY_COMMITMENTS } from '@/lib/aboutStory';
import { AnimatedLuxuryButton } from '@/components/ui/AnimatedLuxuryButton';

const fadeUp = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.55, ease: [0.22, 1, 0.36, 1] as const } },
};

interface AboutUsClientProps {
  page: Required<
    Pick<CmsPageData, 'title' | 'subtitle' | 'content' | 'heroImage' | 'sections' | 'timeline'>
  >;
}

function findSection(
  sections: CmsPageSection[],
  key: string,
  fallbackIndex: number
): CmsPageSection | undefined {
  return sections.find((s) => s.key === key) || sections[fallbackIndex];
}

export function AboutUsClient({ page }: AboutUsClientProps) {
  const sections = page.sections || [];
  const timeline: CmsTimelineItem[] = page.timeline || [];

  const ourStory = findSection(sections, 'our_story', 0);
  const founderStory = findSection(sections, 'founder_story', 1);
  const homeGrowth = findSection(sections, 'home_setup_growth', 2);
  const craftsmanship = findSection(sections, 'our_craftsmanship', 3);
  const mission = findSection(sections, 'our_mission', 4);
  const vision = findSection(sections, 'our_vision', 5);

  const extraSections = sections.filter(
    (s) =>
      ![
        ourStory,
        founderStory,
        homeGrowth,
        craftsmanship,
        mission,
        vision,
      ].includes(s)
  );

  return (
    <div className="bg-[#F1E8DA] text-[#29150F] overflow-hidden">
      {/* Hero Editorial Intro & Central Message */}
      <section className="bg-[#FBF8F1] border-b border-[#3B2118]/15">
        <div className="luxury-container grid grid-cols-1 items-center gap-8 py-10 sm:py-16 lg:grid-cols-12 lg:gap-14">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55 }}
            className="lg:col-span-6 space-y-5"
          >
            <div className="inline-flex items-center gap-2 rounded-full border border-[#E3BE9E] bg-[#FFF5EC] px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#7A2326]">
              <MapPin className="w-3.5 h-3.5" />
              Surat, Gujarat • Homemade Brand Story
            </div>

            <h1 className="font-serif text-4xl sm:text-6xl lg:text-[64px] leading-[0.98] text-[#29150F]">
              {page.title}
            </h1>

            <p className="text-base sm:text-lg text-[#5C3A21] leading-relaxed">
              {page.subtitle}
            </p>

            {/* Central Message Callout */}
            <blockquote className="relative rounded-2xl border border-[#C69C7B]/60 bg-[#472807] p-5 sm:p-6 text-[#FFDEC1] shadow-[0_14px_34px_rgba(41,21,15,0.14)]">
              <Quote className="w-5 h-5 text-[#E3BE9E] mb-2 opacity-80" />
              <p className="font-serif text-base sm:text-lg leading-relaxed text-[#FFF8F0]">
                &ldquo;{page.content}&rdquo;
              </p>
              <footer className="mt-3 text-xs tracking-wider uppercase text-[#E3BE9E] font-medium">
                — Sanjaybhai Hapani, Founder of Dark Power
              </footer>
            </blockquote>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="lg:col-span-6"
          >
            <div className="atelier-image-frame relative aspect-[4/3] overflow-hidden rounded-2xl border border-[#E3BE9E] shadow-[0_20px_50px_rgba(71,40,7,0.12)]">
              <Image
                src={page.heroImage || '/images/hero/hero-tempering-craft.jpg'}
                alt="Handcrafted Dark Power chocolate-covered dates preparation"
                fill
                priority
                sizes="(max-width: 1024px) 100vw, 50vw"
                className="object-cover object-center"
              />
            </div>
          </motion.div>
        </div>
      </section>

      {/* Section 1 – Our Story (Alternating Image Left, Text Right) */}
      {ourStory && (
        <section className="py-12 sm:py-20">
          <div className="luxury-container grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            <motion.div
              variants={fadeUp}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.2 }}
              className="lg:col-span-5"
            >
              <div className="relative aspect-[4/3] overflow-hidden rounded-2xl border border-[#E3BE9E] bg-[#29150F] shadow-md">
                <Image
                  src={ourStory.image || '/images/hero/hero-dates-chocolate.jpg'}
                  alt={ourStory.heading}
                  fill
                  sizes="(max-width: 1024px) 100vw, 42vw"
                  className="object-cover"
                />
              </div>
            </motion.div>

            <motion.div
              variants={fadeUp}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.2 }}
              className="lg:col-span-7 space-y-4"
            >
              <p className="atelier-eyebrow">Our Beginning</p>
              <h2 className="font-serif text-3xl sm:text-4xl text-[#472807]">
                {ourStory.heading}
              </h2>
              <p className="text-sm sm:text-base text-[#5C3A21] leading-relaxed whitespace-pre-line">
                {ourStory.body}
              </p>
              <div className="flex flex-wrap gap-2 pt-2 text-xs text-[#7A2326] font-medium">
                <span className="px-3.5 py-1.5 rounded-full bg-[#FFFDF9] border border-[#E3BE9E]">
                  Homemade in Small Batches
                </span>
                <span className="px-3.5 py-1.5 rounded-full bg-[#FFFDF9] border border-[#E3BE9E]">
                  Carefully Selected Dates
                </span>
                <span className="px-3.5 py-1.5 rounded-full bg-[#FFFDF9] border border-[#E3BE9E]">
                  Mango • Vanilla • Rose
                </span>
              </div>
            </motion.div>
          </div>
        </section>
      )}

      {/* Section 2 – The Founder Behind Dark Power */}
      {founderStory && (
        <section className="border-y border-[#3B2118]/15 bg-[#FBF8F1] py-12 sm:py-20">
          <div className="luxury-container grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            {/* Founder Introduction Card */}
            <motion.div
              variants={fadeUp}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.2 }}
              className="lg:col-span-5"
            >
              <div className="rounded-2xl border border-[#E3BE9E] bg-[#FFFDF9] p-4 sm:p-5 shadow-[0_14px_34px_rgba(71,40,7,0.08)] space-y-4">
                <div className="relative aspect-[4/4] sm:aspect-[4/5] w-full overflow-hidden rounded-xl border border-[#E3BE9E] bg-[#29150F]">
                  {founderStory.image ? (
                    <Image
                      src={founderStory.image}
                      alt="Sanjaybhai Hapani — Founder of Dark Power Chocolate"
                      fill
                      sizes="(max-width: 1024px) 100vw, 40vw"
                      className="object-cover object-top"
                    />
                  ) : (
                    <>
                      <Image
                        src="/images/hero/hero-tempering-craft.jpg"
                        alt="Handmade Dark Power batch crafted in Surat"
                        fill
                        sizes="(max-width: 1024px) 100vw, 40vw"
                        className="object-cover opacity-55"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#24120A] via-[#24120A]/55 to-transparent flex flex-col items-center justify-end p-6 text-center">
                        <div className="w-16 h-16 rounded-full border border-[#E3BE9E]/60 bg-[#472807]/90 text-[#FFDEC1] flex items-center justify-center font-serif text-2xl mb-3 shadow-lg">
                          SH
                        </div>
                        <p className="font-serif text-2xl text-[#FFFDF9]">Sanjaybhai Hapani</p>
                        <p className="text-xs uppercase tracking-[0.2em] text-[#E3BE9E] mt-1">
                          Founder &amp; Maker • Surat, Gujarat
                        </p>
                      </div>
                    </>
                  )}
                </div>

                <div className="flex items-center justify-between px-1 text-xs text-[#7A2326]">
                  <div>
                    <p className="font-serif text-base text-[#472807] font-semibold">
                      Sanjaybhai Hapani
                    </p>
                    <p className="text-[#946B4A]">Founder, Dark Power Chocolate</p>
                  </div>
                  <span className="rounded-full bg-[#FFDEC1]/70 border border-[#E3BE9E] px-3 py-1 text-[11px] font-semibold text-[#472807]">
                    Since Mid-2024
                  </span>
                </div>
              </div>
            </motion.div>

            {/* Founder Journey Story */}
            <motion.div
              variants={fadeUp}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.2 }}
              className="lg:col-span-7 space-y-5"
            >
              <p className="atelier-eyebrow">The Founder</p>
              <h2 className="font-serif text-3xl sm:text-4xl text-[#472807]">
                {founderStory.heading}
              </h2>
              <p className="text-sm sm:text-base text-[#5C3A21] leading-relaxed whitespace-pre-line">
                {founderStory.body}
              </p>

              <div className="rounded-2xl border border-[#E3BE9E] bg-[#F1E8DA]/65 p-5 space-y-3">
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#7A2326] flex items-center gap-2">
                  <HeartHandshake className="w-4 h-4" />
                  How Sanjaybhai Builds Dark Power Every Day
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {FOUNDER_DAILY_COMMITMENTS.map((point) => (
                    <div
                      key={point}
                      className="flex items-start gap-2 text-xs sm:text-sm text-[#472807]"
                    >
                      <CheckCircle2 className="w-4 h-4 text-[#7A2326] shrink-0 mt-0.5" />
                      <span>{point}</span>
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>
          </div>
        </section>
      )}

      {/* Section 3 – From a Small Home Setup to a Growing Brand (Text Left, Image Right) */}
      {homeGrowth && (
        <section className="py-12 sm:py-20">
          <div className="luxury-container grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            <motion.div
              variants={fadeUp}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.2 }}
              className="lg:col-span-6 space-y-4 order-2 lg:order-1"
            >
              <p className="atelier-eyebrow">Growing From Home</p>
              <h2 className="font-serif text-3xl sm:text-4xl text-[#472807]">
                {homeGrowth.heading}
              </h2>
              <p className="text-sm sm:text-base text-[#5C3A21] leading-relaxed whitespace-pre-line">
                {homeGrowth.body}
              </p>
            </motion.div>

            <motion.div
              variants={fadeUp}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.2 }}
              className="lg:col-span-6 order-1 lg:order-2"
            >
              <div className="relative aspect-[16/10] sm:aspect-[4/3] overflow-hidden rounded-2xl border border-[#E3BE9E] shadow-md">
                <Image
                  src={homeGrowth.image || '/images/hero/hero-trio-flavours.jpg'}
                  alt={homeGrowth.heading}
                  fill
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  className="object-cover"
                />
              </div>
            </motion.div>
          </div>
        </section>
      )}

      {/* Section 4 – Our Craftsmanship (Image Left, Text Right) */}
      {craftsmanship && (
        <section className="border-t border-[#3B2118]/15 bg-[#FBF8F1] py-12 sm:py-20">
          <div className="luxury-container grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            <motion.div
              variants={fadeUp}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.2 }}
              className="lg:col-span-6"
            >
              <div className="relative aspect-[16/10] sm:aspect-[4/3] overflow-hidden rounded-2xl border border-[#E3BE9E] shadow-md">
                <Image
                  src={craftsmanship.image || '/images/hero/hero-royal-gifting.jpg'}
                  alt={craftsmanship.heading}
                  fill
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  className="object-cover"
                />
              </div>
            </motion.div>

            <motion.div
              variants={fadeUp}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.2 }}
              className="lg:col-span-6 space-y-4"
            >
              <p className="atelier-eyebrow">Craftsmanship</p>
              <h2 className="font-serif text-3xl sm:text-4xl text-[#472807]">
                {craftsmanship.heading}
              </h2>
              <p className="text-sm sm:text-base text-[#5C3A21] leading-relaxed whitespace-pre-line">
                {craftsmanship.body}
              </p>
            </motion.div>
          </div>
        </section>
      )}

      {/* Sections 5 & 6 – Our Mission & Our Vision */}
      {(mission || vision) && (
        <section className="border-t border-[#3B2118]/15 py-12 sm:py-20 bg-[#F1E8DA]">
          <div className="luxury-container space-y-8">
            <div className="text-center max-w-2xl mx-auto space-y-2">
              <p className="atelier-eyebrow">Purpose &amp; Future</p>
              <h2 className="font-serif text-3xl sm:text-4xl text-[#472807]">
                Our Mission &amp; Vision
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8">
              {mission && (
                <motion.article
                  variants={fadeUp}
                  initial="hidden"
                  whileInView="visible"
                  viewport={{ once: true, amount: 0.2 }}
                  className="rounded-2xl border border-[#E3BE9E] bg-[#FFFDF9] p-6 sm:p-8 space-y-3 shadow-[0_8px_24px_rgba(71,40,7,0.05)]"
                >
                  <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-[#7A2326]">
                    <Target className="w-4 h-4" />
                    Purpose
                  </div>
                  <h3 className="font-serif text-2xl sm:text-3xl text-[#472807]">
                    {mission.heading}
                  </h3>
                  <p className="text-sm sm:text-base text-[#5C3A21] leading-relaxed">
                    {mission.body}
                  </p>
                </motion.article>
              )}

              {vision && (
                <motion.article
                  variants={fadeUp}
                  initial="hidden"
                  whileInView="visible"
                  viewport={{ once: true, amount: 0.2 }}
                  className="rounded-2xl border border-[#5B3513] bg-[#472807] p-6 sm:p-8 space-y-3 text-[#FFDEC1] shadow-[0_12px_30px_rgba(41,21,15,0.16)]"
                >
                  <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-[#E3BE9E]">
                    <Compass className="w-4 h-4" />
                    Looking Ahead
                  </div>
                  <h3 className="font-serif text-2xl sm:text-3xl text-[#FFFDF9]">
                    {vision.heading}
                  </h3>
                  <p className="text-sm sm:text-base text-[#FFDEC1]/90 leading-relaxed">
                    {vision.body}
                  </p>
                </motion.article>
              )}
            </div>

            {extraSections.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
                {extraSections.map((sec, idx) => (
                  <article
                    key={sec.key || idx}
                    className="rounded-2xl border border-[#E3BE9E] bg-[#FFFDF9] p-6 space-y-2"
                  >
                    <h3 className="font-serif text-2xl text-[#472807]">{sec.heading}</h3>
                    <p className="text-sm text-[#5C3A21] leading-relaxed">{sec.body}</p>
                  </article>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {/* Section 7 – Our Journey Timeline */}
      <section className="border-t border-[#3B2118]/15 bg-[#FBF8F1] py-12 sm:py-20">
        <div className="luxury-container max-w-4xl space-y-8 sm:space-y-12">
          <div className="text-center space-y-2">
            <p className="atelier-eyebrow">Milestones</p>
            <h2 className="font-serif text-3xl sm:text-4xl text-[#472807]">
              Our Journey Timeline
            </h2>
            <p className="text-sm text-[#946B4A] max-w-xl mx-auto">
              From a personal idea in Surat in mid-2024 to growing a handmade Indian chocolate-date brand.
            </p>
          </div>

          <div className="relative border-l-2 border-[#946B4A]/70 pl-6 sm:pl-10 space-y-6 sm:space-y-8 ml-2 sm:ml-0">
            {timeline.map((item, idx) => (
              <motion.div
                key={`${item.year}-${idx}`}
                variants={fadeUp}
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true, amount: 0.25 }}
                className="relative"
              >
                <span className="absolute -left-[33px] sm:-left-[49px] top-5 w-4 h-4 rounded-full bg-[#7A2326] border-4 border-[#FFDEC1] shadow-sm" />
                <div className="rounded-2xl border border-[#E3BE9E] bg-[#FFFDF9] p-5 sm:p-6 space-y-2 shadow-[0_6px_18px_rgba(71,40,7,0.04)]">
                  <span className="inline-block rounded-full bg-[#FFDEC1] px-3 py-0.5 text-xs tracking-wide font-semibold text-[#7A2326]">
                    {item.year}
                  </span>
                  <h3 className="font-serif text-xl sm:text-2xl text-[#472807]">{item.title}</h3>
                  <p className="text-sm sm:text-base text-[#5C3A21] leading-relaxed">
                    {item.description}
                  </p>
                </div>
              </motion.div>
            ))}
          </div>

          <div className="text-center pt-4 flex items-center justify-center">
            <AnimatedLuxuryButton
              href="/products"
              label="Explore Our Chocolate Dates"
              variant="primary"
            />
          </div>
        </div>
      </section>
    </div>
  );
}
