import { MarqueeItem, TastingLookbookConfig, TastingLookbookItem } from '@/types';

export const DEFAULT_MARQUEE_ITEMS: MarqueeItem[] = [
  { text: 'Premium Chocolate-Covered Dates', tone: 'rose' },
  { text: 'Mango • Vanilla • Rose', tone: 'ivory' },
  { text: 'Homemade in Surat, Gujarat', tone: 'gold' },
  { text: 'Rich Dark Chocolate', tone: 'ivory' },
  { text: 'Thoughtful Everyday Gifting', tone: 'ivory' },
];

export const DEFAULT_TASTING_LOOKBOOK_ITEMS: TastingLookbookItem[] = [
  {
    key: 'mango',
    shortLabel: 'Mango',
    label: 'Mango Flavour',
    chapter: 'Flavour I • Mango Chocolate Dates',
    headline: 'Mango Chocolate Dates',
    productSlug: 'mango-chocolate-dates',
    image: '/images/products/darkpower-mango.jpg',
    description:
      'Premium dates covered in rich dark chocolate with delicious mango flavour — pairing natural date sweetness with smooth mango notes.',
    ctaLabel: 'Discover Mango Chocolate Dates',
    specs: [
      { label: 'Product', value: 'Mango Chocolate Dates' },
      { label: 'Core Ingredients', value: 'Premium Dates, Dark Chocolate, Mango Flavour' },
      { label: 'Experience', value: 'Sweet, smooth, and satisfying chocolate bite' },
      { label: 'Storage', value: 'Store cool & dry (16°C–20°C)' },
    ],
  },
  {
    key: 'vanilla',
    shortLabel: 'Vanilla',
    label: 'Vanilla Flavour',
    chapter: 'Flavour II • Vanilla Chocolate Dates',
    headline: 'Vanilla Chocolate Dates',
    productSlug: 'vanilla-chocolate-dates',
    image: '/images/products/darkpower-vanilla.jpg',
    description:
      'Premium dates wrapped in delicious dark chocolate with gentle vanilla flavour for a classic, smooth chocolate treat.',
    ctaLabel: 'Discover Vanilla Chocolate Dates',
    specs: [
      { label: 'Product', value: 'Vanilla Chocolate Dates' },
      { label: 'Core Ingredients', value: 'Premium Dates, Dark Chocolate, Vanilla Flavour' },
      { label: 'Experience', value: 'Balanced date sweetness and rich dark chocolate' },
      { label: 'Storage', value: 'Store cool & dry (16°C–20°C)' },
    ],
  },
  {
    key: 'rose',
    shortLabel: 'Rose',
    label: 'Rose Flavour',
    chapter: 'Flavour III • Rose Chocolate Dates',
    headline: 'Rose Chocolate Dates',
    productSlug: 'rose-chocolate-dates',
    image: '/images/products/darkpower-rose-box.jpg',
    description:
      'Premium dates covered in smooth dark chocolate with delicate rose flavour, crafted for everyday cravings and gifting.',
    ctaLabel: 'Discover Rose Chocolate Dates',
    specs: [
      { label: 'Product', value: 'Rose Chocolate Dates' },
      { label: 'Core Ingredients', value: 'Premium Dates, Dark Chocolate, Rose Flavour' },
      { label: 'Experience', value: 'Floral rose notes with rich dark chocolate' },
      { label: 'Storage', value: 'Store cool & dry (16°C–20°C)' },
    ],
  },
];

export const DEFAULT_TASTING_LOOKBOOK: TastingLookbookConfig = {
  eyebrow: 'Flavour Tasting Guide',
  heading: 'Three Signature Flavours',
  subtitle: 'Explore Mango Chocolate Dates, Vanilla Chocolate Dates, and Rose Chocolate Dates.',
  marqueeEnabled: true,
  marqueeItems: DEFAULT_MARQUEE_ITEMS,
  items: DEFAULT_TASTING_LOOKBOOK_ITEMS,
};

/** Normalizes saved CMS tastingLookbook config with safe defaults when fields are absent. */
export function resolveTastingLookbook(
  config?: Partial<TastingLookbookConfig> | null
): TastingLookbookConfig {
  const hasLegacyContent =
    config &&
    /almond|pistachio|medjool|ratnagiri|madagascar|kannauj|couverture|marble|zero refined|zero sugar|chilled/i.test(
      JSON.stringify(config)
    );

  const items =
    !hasLegacyContent && config?.items && config.items.length > 0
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
    !hasLegacyContent && config?.marqueeItems && config.marqueeItems.length > 0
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
