import { CmsPageData, CmsPageSection, CmsTimelineItem } from '@/types';

export const ABOUT_CENTRAL_MESSAGE =
  'Dark Power is not just a chocolate brand. It is the journey of one person who decided to turn his dream into his own business, starting from home with dedication, passion, and a belief in creating something special.';

export const DEFAULT_ABOUT_TITLE = 'About Dark Power';
export const DEFAULT_ABOUT_SUBTITLE =
  'An Indian homemade premium chocolate-covered dates brand, founded by Sanjaybhai Hapani in Surat, Gujarat.';
export const DEFAULT_ABOUT_CONTENT = ABOUT_CENTRAL_MESSAGE;
export const DEFAULT_ABOUT_HERO_IMAGE = '/images/hero/hero-tempering-craft.jpg';

export const FOUNDER_DAILY_COMMITMENTS = [
  'Crafting and manufacturing his own handmade batches',
  'Maintaining ingredient quality and box presentation personally',
  'Attending business seminars and startup events to keep learning',
  'Participating in marketing and networking events across communities',
  'Promoting and selling handmade chocolate dates directly',
  'Building honest, lasting relationships with every customer',
];

export const DEFAULT_ABOUT_SECTIONS: CmsPageSection[] = [
  {
    key: 'our_story',
    heading: 'Our Story',
    image: '/images/hero/hero-dates-chocolate.jpg',
    body: 'Dark Power began with a heartfelt idea in Surat, Gujarat: bringing together the natural sweetness of carefully selected dates and the smooth richness of good chocolate. Made in small homemade batches rather than a large factory, every box reflects personal attention, honest taste, and pride in crafting something people genuinely enjoy sharing with their families.',
  },
  {
    key: 'founder_story',
    heading: 'The Founder Behind Dark Power',
    image: '',
    body: 'Behind Dark Power is Sanjaybhai Hapani, an entrepreneur from Surat, Gujarat. Before starting this brand, Sanjaybhai worked in Surat’s diamond industry. Even though he had a good job and a stable professional life, he always carried a quiet desire to build something of his own. Around mid-2024, he chose courage over comfort and began experimenting with chocolate-covered dates from his own home—learning step by step, refining recipes himself, and personally carrying Dark Power into the world through hands-on work, startup events, and direct conversations with customers.',
  },
  {
    key: 'home_setup_growth',
    heading: 'From a Small Home Setup to a Growing Brand',
    image: '/images/hero/hero-trio-flavours.jpg',
    body: 'Dark Power did not start with big machines or outside backing. It started at home with a modest setup, carefully chosen dates, good chocolate, and relentless patience. Batch after batch, Sanjaybhai tested flavour balance, texture, and packaging himself—listening closely to real feedback and improving every detail to turn a small home experiment into a growing brand.',
  },
  {
    key: 'our_craftsmanship',
    heading: 'Our Craftsmanship',
    image: '/images/hero/hero-royal-gifting.jpg',
    body: 'Great taste comes from respecting simple fundamentals. We focus on carefully selected dates, quality chocolate, clean home-based preparation, and neat presentation that feels worthy of gifting. Every piece—across Mango, Vanilla, and Rose—is prepared with care so the natural fruit texture and smooth chocolate work together in every bite.',
  },
  {
    key: 'our_mission',
    heading: 'Our Mission',
    body: 'Our mission is to make premium chocolate-covered dates accessible to people who appreciate quality, taste, and thoughtful gifting.',
  },
  {
    key: 'our_vision',
    heading: 'Our Vision',
    body: 'To grow Dark Power into a recognised Indian premium chocolate-date brand through quality products, customer trust, and consistent innovation.',
  },
];

export const DEFAULT_ABOUT_TIMELINE: CmsTimelineItem[] = [
  {
    year: 'Mid-2024',
    title: 'The Idea of Starting a Chocolate-Date Business',
    description:
      'While working in Surat’s diamond industry, Sanjaybhai Hapani decided to follow his dream of building a brand of his own around chocolate-covered dates.',
  },
  {
    year: '2024',
    title: 'Initial Home-Based Manufacturing & Experimentation',
    description:
      'Started small from home with carefully selected dates and quality chocolate, testing recipes, preparation methods, and taste combinations by hand.',
  },
  {
    year: '2025',
    title: 'Product Development, Marketing & Customer Relationships',
    description:
      'Refined product quality and box presentation while introducing Dark Power directly to customers and building trust through honest taste.',
  },
  {
    year: '2026',
    title: 'Business Seminars, Startup Events & Brand Growth',
    description:
      'Actively participating in business seminars, startup events, networking, and online marketing to bring Dark Power to more homes across India.',
  },
];

/** Detects whether a stored CMS about document still contains legacy placeholder copy. */
export function isLegacyAboutPage(page?: CmsPageData | null): boolean {
  if (!page) return true;
  const serialized = JSON.stringify({
    subtitle: page.subtitle,
    content: page.content,
    heroImage: page.heroImage,
    sections: page.sections,
    timeline: page.timeline,
  });
  if (/mumbai|2023|tempering table|who_we_are/i.test(serialized)) {
    return true;
  }
  return !page.sections?.length && !page.timeline?.length;
}

export function createAboutTemplatePage(existing?: CmsPageData | null): CmsPageData {
  return {
    _id: existing?._id,
    slug: 'about',
    title: DEFAULT_ABOUT_TITLE,
    subtitle: DEFAULT_ABOUT_SUBTITLE,
    content: DEFAULT_ABOUT_CONTENT,
    heroImage: DEFAULT_ABOUT_HERO_IMAGE,
    sections: DEFAULT_ABOUT_SECTIONS.map((s) => ({ ...s })),
    timeline: DEFAULT_ABOUT_TIMELINE.map((t) => ({ ...t })),
  };
}

export function resolveAboutPage(page?: CmsPageData | null): Required<
  Pick<CmsPageData, 'title' | 'subtitle' | 'content' | 'heroImage' | 'sections' | 'timeline'>
> {
  if (!page || isLegacyAboutPage(page)) {
    return {
      title: DEFAULT_ABOUT_TITLE,
      subtitle: DEFAULT_ABOUT_SUBTITLE,
      content: DEFAULT_ABOUT_CONTENT,
      heroImage: DEFAULT_ABOUT_HERO_IMAGE,
      sections: DEFAULT_ABOUT_SECTIONS,
      timeline: DEFAULT_ABOUT_TIMELINE,
    };
  }

  return {
    title: page.title || DEFAULT_ABOUT_TITLE,
    subtitle: page.subtitle || DEFAULT_ABOUT_SUBTITLE,
    content: page.content || DEFAULT_ABOUT_CONTENT,
    heroImage: page.heroImage || DEFAULT_ABOUT_HERO_IMAGE,
    sections: page.sections?.length ? page.sections : DEFAULT_ABOUT_SECTIONS,
    timeline: page.timeline?.length ? page.timeline : DEFAULT_ABOUT_TIMELINE,
  };
}
