import { MarqueeItem, TastingLookbookConfig, TastingLookbookItem } from '@/types';

export const DEFAULT_MARQUEE_ITEMS: MarqueeItem[] = [
  { text: 'Small-Batch Marble Tempered', tone: 'rose' },
  { text: 'Hand-Pitted Royal Medjool Dates', tone: 'ivory' },
  { text: 'Zero Refined Sugar Added', tone: 'gold' },
  { text: 'Mango • Vanilla • Rose', tone: 'ivory' },
  { text: 'Chilled All-India Delivery', tone: 'ivory' },
];

export const DEFAULT_TASTING_LOOKBOOK_ITEMS: TastingLookbookItem[] = [
  {
    key: 'mango',
    shortLabel: 'Mango',
    label: 'Alphonso Mango',
    chapter: 'Flavour I • Ratnagiri Harvest',
    headline: 'Alphonso Mango & Dark Chocolate',
    productSlug: 'mango-chocolate-dates',
    image: '/images/products/darkpower-mango.jpg',
    description:
      'Sun-ripened Ratnagiri Alphonso mango cream folded into hand-pitted Royal Medjool dates and finished beneath a satin dark chocolate coat.',
    ctaLabel: 'Discover Alphonso Mango',
    specs: [
      { label: 'Outer Shell', value: 'Single-origin marble-tempered dark chocolate' },
      { label: 'Fruit Heart', value: 'Whole hand-pitted Royal Medjool date' },
      { label: 'Signature Filling', value: 'Silky Alphonso mango ganache, zero sugar syrup' },
      { label: 'Serving & Boxes', value: 'Serve cool (16°C–20°C) • 180g, 360g & 720g' },
    ],
  },
  {
    key: 'vanilla',
    shortLabel: 'Vanilla',
    label: 'Ivory Vanilla',
    chapter: 'Flavour II • Madagascar Bourbon',
    headline: 'Vanilla Bean & Roasted Almond Praline',
    productSlug: 'vanilla-chocolate-dates',
    image: '/images/products/darkpower-vanilla.jpg',
    description:
      'Fragrant Madagascar vanilla bean cream and slow-roasted almond praline tucked inside tender Medjool dates, cloaked in smooth chocolate.',
    ctaLabel: 'Discover Ivory Vanilla',
    specs: [
      { label: 'Outer Shell', value: 'Silky chocolate with signature white drizzle' },
      { label: 'Fruit Heart', value: 'Whole hand-pitted Royal Medjool date' },
      { label: 'Signature Filling', value: 'Vanilla bean cremeux & crushed roasted almonds' },
      { label: 'Serving & Boxes', value: 'Pair with espresso • 180g, 360g & 720g' },
    ],
  },
  {
    key: 'rose',
    shortLabel: 'Rose',
    label: 'Damask Rose',
    chapter: 'Flavour III • Kannauj Floral',
    headline: 'Damask Rose & Green Pistachio',
    productSlug: 'rose-chocolate-dates',
    image: '/images/products/rose-pistachio-dates.jpg',
    description:
      'Aromatic Damask rose ganache and crisp roasted pistachios wrapped in plump Medjool dates and crowned with dried rose petals.',
    ctaLabel: 'Discover Damask Rose',
    specs: [
      { label: 'Outer Shell', value: 'Silky chocolate topped with crimson rose petals' },
      { label: 'Fruit Heart', value: 'Whole hand-pitted Royal Medjool date' },
      { label: 'Signature Filling', value: 'Kannauj rose cream & roasted green pistachios' },
      { label: 'Serving & Boxes', value: 'Festive & hospitality gifting • 180g, 360g & 720g' },
    ],
  },
];

export const DEFAULT_TASTING_LOOKBOOK: TastingLookbookConfig = {
  eyebrow: 'Flavour Tasting Guide',
  heading: 'Crafted Layer by Layer',
  subtitle: 'Select a flavour to explore its ingredients and chocolate layers.',
  marqueeEnabled: true,
  marqueeItems: DEFAULT_MARQUEE_ITEMS,
  items: DEFAULT_TASTING_LOOKBOOK_ITEMS,
};

/** Normalizes saved CMS tastingLookbook config with safe defaults when fields are absent. */
export function resolveTastingLookbook(
  config?: Partial<TastingLookbookConfig> | null
): TastingLookbookConfig {
  const items =
    config?.items && config.items.length > 0
      ? config.items.map((item, idx) => ({
          key: item.key || `flavour-${idx + 1}`,
          shortLabel: item.shortLabel || `Flavour ${idx + 1}`,
          label: item.label || item.shortLabel || `Flavour ${idx + 1}`,
          chapter: item.chapter || '',
          headline: item.headline || item.shortLabel || '',
          productSlug: item.productSlug || 'mango-chocolate-dates',
          image: item.image || '/images/products/darkpower-mango.jpg',
          description: item.description || '',
          ctaLabel: item.ctaLabel || '',
          specs: Array.isArray(item.specs) ? item.specs : [],
        }))
      : DEFAULT_TASTING_LOOKBOOK_ITEMS;

  const marqueeItems: MarqueeItem[] =
    config?.marqueeItems && config.marqueeItems.length > 0
      ? config.marqueeItems
          .map((m) => ({
            text: (m.text || '').trim(),
            tone: (m.tone === 'rose' || m.tone === 'gold' ? m.tone : 'ivory') as MarqueeItem['tone'],
          }))
          .filter((m) => m.text.length > 0)
      : DEFAULT_MARQUEE_ITEMS;

  return {
    eyebrow: config?.eyebrow?.trim() || DEFAULT_TASTING_LOOKBOOK.eyebrow,
    heading: config?.heading?.trim() || DEFAULT_TASTING_LOOKBOOK.heading,
    subtitle: config?.subtitle?.trim() || DEFAULT_TASTING_LOOKBOOK.subtitle,
    marqueeEnabled: config?.marqueeEnabled !== false,
    marqueeItems: marqueeItems.length > 0 ? marqueeItems : DEFAULT_MARQUEE_ITEMS,
    items,
  };
}
