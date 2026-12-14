'use client';

import React, { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Award,
  BellRing,
  BookHeart,
  CheckCircle2,
  Facebook,
  Film,
  Gift,
  Grid,
  HelpCircle,
  History,
  Image as ImageIcon,
  Instagram,
  LayoutGrid,
  Linkedin,
  Mail,
  MessageCircle,
  MessageSquareQuote,
  PhoneCall,
  Plus,
  Save,
  Share2,
  ShieldCheck,
  Sliders,
  Sparkles,
  Trash2,
  Upload,
  Youtube,
} from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { createAboutTemplatePage, isLegacyAboutPage } from '@/lib/aboutStory';
import { prepareImageForUpload } from '@/lib/imageUpload';
import { notifyStorefrontSettingsUpdated } from '@/lib/storefrontSync';
import { DEFAULT_TASTING_LOOKBOOK, resolveTastingLookbook } from '@/lib/tastingLookbook';
import {
  Banner,
  CmsPageData,
  FAQ,
  MarqueeItem,
  TastingLookbookConfig,
  TastingLookbookItem,
  WebsiteSettings,
} from '@/types';
import { LuxurySelect } from '@/components/ui/LuxurySelect';
import { useAdminToast } from './AdminToastContext';
import { AdminPagination } from './AdminPagination';
import { AdminTextarea } from './AdminTextarea';
import { DEFAULT_INQUIRY_SUBJECTS, InquirySubjectsEditor } from './InquirySubjectsEditor';

const HOMEPAGE_SECTION_META: Array<{
  key: string;
  label: string;
  desc: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    key: 'showCollections',
    label: 'Signature Flavour Collections',
    desc: 'Shows Mango, Vanilla & Rose boxes on Home',
    icon: Sparkles,
  },
  {
    key: 'showBestSellers',
    label: 'Flavour Tasting Guide',
    desc: 'Shows interactive Mango, Vanilla & Rose layer breakdown on Home',
    icon: Grid,
  },
  {
    key: 'showBrandStory',
    label: 'Brand Story Section',
    desc: 'Shows heritage story beside chocolatier photo',
    icon: BookHeart,
  },
  {
    key: 'showHowWeStarted',
    label: 'How We Started Block',
    desc: 'Displays founding note & timeline shortcut',
    icon: History,
  },
  {
    key: 'showCraftsmanship',
    label: 'Craftsmanship Banner',
    desc: 'Dark chocolate band highlighting batch quality',
    icon: Award,
  },
  {
    key: 'showWhyChooseUs',
    label: 'Why Choose Us Pillars',
    desc: 'Four quality & delivery highlights grid',
    icon: ShieldCheck,
  },
  {
    key: 'showGifting',
    label: 'Premium Gifting Block',
    desc: 'Showcases 250g boxes & 750g 3-box combo',
    icon: Gift,
  },
  {
    key: 'showTestimonials',
    label: 'Customer Testimonials',
    desc: 'Displays verified tasting quotes on Home',
    icon: MessageSquareQuote,
  },
  {
    key: 'showInstagramGallery',
    label: 'Brand Photo Gallery',
    desc: '4-photo square showcase linking to Instagram',
    icon: Instagram,
  },
  {
    key: 'showNewsletter',
    label: 'Newsletter Sign-Up Box',
    desc: 'Email signup box for new batch updates',
    icon: Mail,
  },
  {
    key: 'showContactCta',
    label: 'Support & Bulk Gifting Box',
    desc: 'Direct event / bulk inquiry button to /contact',
    icon: PhoneCall,
  },
];

function XIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  );
}

export function AdminCmsTab() {
  const { showToast } = useAdminToast();
  const [settings, setSettings] = useState<WebsiteSettings | null>(null);
  const [banners, setBanners] = useState<Banner[]>([]);
  const [faqs, setFaqs] = useState<FAQ[]>([]);
  const [pages, setPages] = useState<CmsPageData[]>([]);
  const [savedMsg, setSavedMsg] = useState('');
  const [uploading, setUploading] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState('');
  const [savingAction, setSavingAction] = useState<string | null>(null);

  const [newFaqQ, setNewFaqQ] = useState('');
  const [newFaqA, setNewFaqA] = useState('');
  const [selectedLookbookIdx, setSelectedLookbookIdx] = useState(0);
  const [faqPage, setFaqPage] = useState(1);
  const faqPageSize = 6;
  const faqPageCount = Math.max(1, Math.ceil(faqs.length / faqPageSize));
  const pagedFaqs = faqs.slice((faqPage - 1) * faqPageSize, faqPage * faqPageSize);

  const loadCms = async () => {
    try {
      const res = await apiFetch<{
        settings: WebsiteSettings;
        banners: Banner[];
        faqs: FAQ[];
        pages: CmsPageData[];
      }>('/admin/cms', { isAdmin: true });
      const loadedSettings = res.settings
        ? {
          ...res.settings,
          heroCarousel: {
            enabled: res.settings.heroCarousel?.enabled !== false,
            autoPlayMs: res.settings.heroCarousel?.autoPlayMs || 4500,
            animationStyle: res.settings.heroCarousel?.animationStyle || 'kenburns',
            backgroundOpacity:
              typeof res.settings.heroCarousel?.backgroundOpacity === 'number'
                ? res.settings.heroCarousel.backgroundOpacity
                : 0.16,
            carouselSize: res.settings.heroCarousel?.carouselSize || 'standard',
            slides:
              res.settings.heroCarousel?.slides && res.settings.heroCarousel.slides.length > 0
                ? res.settings.heroCarousel.slides
                : [
                    {
                      imageUrl: '/images/hero/hero-dates-chocolate.jpg',
                      caption: 'Premium Dates Covered in Rich Dark Chocolate',
                    },
                    {
                      imageUrl: '/images/hero/hero-trio-flavours.jpg',
                      caption: 'Three Signature Flavours — Mango, Vanilla & Rose',
                    },
                    {
                      imageUrl: '/images/hero/hero-tempering-craft.jpg',
                      caption: 'Homemade Craftsmanship in Small Batches',
                    },
                    {
                      imageUrl: '/images/hero/hero-royal-gifting.jpg',
                      caption: 'Thoughtful Gift Boxes & Assortments',
                    },
                  ],
          },
            inquirySubjects:
              res.settings.inquirySubjects && res.settings.inquirySubjects.length > 0
                ? res.settings.inquirySubjects
                : DEFAULT_INQUIRY_SUBJECTS,
            tastingLookbook: resolveTastingLookbook(res.settings.tastingLookbook),
          }
        : res.settings;
      setSettings(loadedSettings);
      setBanners(res.banners);
      setFaqs(res.faqs);
      setFaqPage(1);
      setPages(
        res.pages.map((p) =>
          p.slug === 'about' && isLegacyAboutPage(p) ? createAboutTemplatePage(p) : p
        )
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not load website content.', 'error');
    }
  };

  useEffect(() => {
    void loadCms();
  }, []);

  const flashSaved = (msg: string) => {
    setSavedMsg(msg);
    setTimeout(() => setSavedMsg(''), 3000);
  };

  const handleSaveBanner = async (b: Banner) => {
    setSavingAction(`banner:${b._id}`);
    try {
      await apiFetch(`/admin/banners/${b._id}`, {
        method: 'PUT',
        body: JSON.stringify(b),
        isAdmin: true,
      });
      notifyStorefrontSettingsUpdated();
      flashSaved('Hero Banner updated live on storefront');
      showToast('Hero banner saved live.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not save hero banner.', 'error');
    } finally {
      setSavingAction(null);
    }
  };

  const handleBannerImageUpload = async (bannerId: string, file: File) => {
    setUploading(`banner:${bannerId}`);
    setUploadError('');
    try {
      const fd = new FormData();
      fd.append('images', await prepareImageForUpload(file));
      const uploaded = await apiFetch<Array<{ url: string }>>('/admin/upload', {
        method: 'POST',
        body: fd,
        isAdmin: true,
      });
      if (uploaded[0]) {
        setBanners((prev) =>
          prev.map((b) => (b._id === bannerId ? { ...b, imageUrl: uploaded[0].url } : b))
        );
        flashSaved('Hero photo uploaded — click Save Hero Banner to publish');
      }
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Hero photo upload failed. Please try again.');
    } finally {
      setUploading(null);
    }
  };

  const buildHeroCarouselState = (
    current: WebsiteSettings['heroCarousel'] | undefined,
    patch: Partial<NonNullable<WebsiteSettings['heroCarousel']>>
  ): NonNullable<WebsiteSettings['heroCarousel']> => ({
    enabled: patch.enabled !== undefined ? patch.enabled : current?.enabled !== false,
    autoPlayMs: patch.autoPlayMs ?? current?.autoPlayMs ?? 4500,
    animationStyle: patch.animationStyle ?? current?.animationStyle ?? 'kenburns',
    carouselSize: patch.carouselSize ?? current?.carouselSize ?? 'standard',
    backgroundOpacity:
      typeof patch.backgroundOpacity === 'number'
        ? patch.backgroundOpacity
        : typeof current?.backgroundOpacity === 'number'
          ? current.backgroundOpacity
          : 0.16,
    slides: patch.slides ?? current?.slides ?? [],
  });

  const updateHeroCarousel = (
    patch: Partial<NonNullable<WebsiteSettings['heroCarousel']>>
  ) => {
    setSettings((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        heroCarousel: buildHeroCarouselState(prev.heroCarousel, patch),
      };
    });
  };

  const handleCarouselSlideUpload = async (
    idx: number,
    file: File,
    targetField: 'imageUrl' | 'mobileImageUrl' = 'imageUrl'
  ) => {
    setUploading(`slide:${targetField}:${idx}`);
    setUploadError('');
    try {
      const fd = new FormData();
      fd.append('images', await prepareImageForUpload(file));
      const uploaded = await apiFetch<Array<{ url: string }>>('/admin/upload', {
        method: 'POST',
        body: fd,
        isAdmin: true,
      });
      if (uploaded[0]) {
        setSettings((prev) => {
          if (!prev) return prev;
          const currentSlides = prev.heroCarousel?.slides || [];
          const nextSlides = currentSlides.map((s, i) =>
            i === idx ? { ...s, [targetField]: uploaded[0].url } : s
          );
          return {
            ...prev,
            heroCarousel: buildHeroCarouselState(prev.heroCarousel, { slides: nextSlides }),
          };
        });
        flashSaved(
          targetField === 'mobileImageUrl'
            ? 'Mobile carousel photo uploaded — click Save Carousel to publish'
            : 'Desktop carousel photo uploaded — click Save Carousel to publish'
        );
      }
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Carousel photo upload failed. Please try again.');
    } finally {
      setUploading(null);
    }
  };

  const updateTastingLookbook = (patch: Partial<TastingLookbookConfig>) => {
    setSettings((prev) => {
      if (!prev) return prev;
      const current = prev.tastingLookbook || DEFAULT_TASTING_LOOKBOOK;
      return {
        ...prev,
        tastingLookbook: {
          ...current,
          ...patch,
        },
      };
    });
  };

  const updateLookbookItem = (idx: number, patch: Partial<TastingLookbookItem>) => {
    const items = settings?.tastingLookbook?.items || DEFAULT_TASTING_LOOKBOOK.items;
    updateTastingLookbook({
      items: items.map((it, i) => (i === idx ? { ...it, ...patch } : it)),
    });
  };

  const handleLookbookImageUpload = async (idx: number, file: File) => {
    setUploading(`lookbook:${idx}`);
    setUploadError('');
    try {
      const fd = new FormData();
      fd.append('images', await prepareImageForUpload(file));
      const uploaded = await apiFetch<Array<{ url: string }>>('/admin/upload', {
        method: 'POST',
        body: fd,
        isAdmin: true,
      });
      if (uploaded[0]) {
        updateLookbookItem(idx, { image: uploaded[0].url });
        flashSaved('Tasting guide photo uploaded — click Save Flavour Tasting Guide to publish');
      }
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : 'Tasting guide photo upload failed. Please try again.'
      );
    } finally {
      setUploading(null);
    }
  };

  const handleSaveSettings = async () => {
    if (!settings) return;
    setSavingAction('settings');
    try {
      const cleanedSlides = (settings.heroCarousel?.slides || [])
        .map((s) => ({
          imageUrl: (s.imageUrl || '').trim(),
          mobileImageUrl: (s.mobileImageUrl || '').trim(),
          caption: (s.caption || '').trim(),
        }))
        .filter((s) => s.imageUrl.length > 0);

      const heroCarouselPayload = buildHeroCarouselState(settings.heroCarousel, {
        autoPlayMs: Math.max(1000, Math.min(30000, Number(settings.heroCarousel?.autoPlayMs || 4500))),
        slides: cleanedSlides,
      });

      const cleanedSocialLinks = Object.fromEntries(
        Object.entries(settings.socialLinks || {}).map(([k, v]) => [k, (v || '').trim()])
      );

      const updated = await apiFetch<WebsiteSettings>('/admin/settings', {
        method: 'PUT',
        body: JSON.stringify({
          announcementBar: settings.announcementBar,
          footer: settings.footer,
          socialLinks: cleanedSocialLinks,
          testimonials: settings.testimonials,
          homepageSections: settings.homepageSections,
          editorialContent: settings.editorialContent,
          heroCarousel: heroCarouselPayload,
          tastingLookbook: settings.tastingLookbook,
          inquirySubjects: settings.inquirySubjects,
        }),
        isAdmin: true,
      });
      if (updated) {
        setSettings((prev) =>
          prev
            ? {
                ...updated,
                heroCarousel: buildHeroCarouselState(updated.heroCarousel, {}),
                tastingLookbook: resolveTastingLookbook(updated.tastingLookbook),
              }
            : updated
        );
        notifyStorefrontSettingsUpdated(updated);
      } else {
        notifyStorefrontSettingsUpdated();
      }
      flashSaved('Website design, carousel & social settings saved');
      showToast('Website settings saved live.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not save website settings.', 'error');
    } finally {
      setSavingAction(null);
    }
  };

  const handleAddFaq = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingAction('faq');
    try {
      await apiFetch('/admin/faqs', {
        method: 'POST',
        body: JSON.stringify({
          question: newFaqQ,
          answer: newFaqA,
          category: 'general',
          showOnHome: true,
        }),
        isAdmin: true,
      });
      setNewFaqQ('');
      setNewFaqA('');
      await loadCms();
      notifyStorefrontSettingsUpdated();
      showToast('FAQ added live.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not add FAQ.', 'error');
    } finally {
      setSavingAction(null);
    }
  };

  const handleDeleteFaq = async (faqId: string) => {
    setSavingAction(`faq:del:${faqId}`);
    try {
      await apiFetch(`/admin/faqs/${faqId}`, {
        method: 'DELETE',
        isAdmin: true,
      });
      await loadCms();
      notifyStorefrontSettingsUpdated();
      showToast('FAQ removed.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not remove FAQ.', 'error');
    } finally {
      setSavingAction(null);
    }
  };

  const handleSavePage = async (p: CmsPageData) => {
    setSavingAction(`page:${p._id}`);
    try {
      await apiFetch(`/admin/pages/${p._id}`, {
        method: 'PUT',
        body: JSON.stringify(p),
        isAdmin: true,
      });
      notifyStorefrontSettingsUpdated();
      flashSaved(`Saved "${p.title}" page`);
      showToast(`${p.title} page saved live.`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : `Could not save ${p.title} page.`, 'error');
    } finally {
      setSavingAction(null);
    }
  };

  const aboutPage = pages.find((p) => p.slug === 'about');
  const policyPage = pages.find((p) => p.slug === 'brand-policy');

  const updateAboutPage = (updater: (page: CmsPageData) => CmsPageData) => {
    setPages((prev) => prev.map((p) => (p.slug === 'about' ? updater(p) : p)));
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl text-[#472807]">Website Design, Content &amp; Social</h1>
          <p className="text-xs text-[#946B4A] mt-1">
            Control header notice banners, homepage sections, brand stories, footer social links, About Us timeline, and store policy.
          </p>
        </div>
        {savedMsg && (
          <span className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-emerald-800 text-white text-xs font-medium">
            <CheckCircle2 className="w-3.5 h-3.5" /> {savedMsg}
          </span>
        )}
        {uploadError && (
          <span role="alert" className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-4 py-2 text-xs font-medium text-red-800">
            {uploadError}
          </span>
        )}
      </div>

      {/* 1. Notice Banner, Section Visibility & Social Media Accounts */}
      {settings && (
        <div className="space-y-6">
          {/* Header Notice Bar Control */}
          <div className="bg-[#FFFDF9] border border-[#E3BE9E] rounded-2xl p-6 space-y-4 shadow-[0_6px_20px_rgba(71,40,7,0.04)]">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#FFDEC1] pb-4">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-[#FFDEC1] flex items-center justify-center text-[#7A2326]">
                  <BellRing className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="font-serif text-xl text-[#472807]">Top Header Notice Bar</h2>
                  <p className="text-xs text-[#946B4A]">
                    Optional promotional strip at the top of every page. Disabled by default.
                  </p>
                </div>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={Boolean(settings.announcementBar?.enabled)}
                onClick={() =>
                  setSettings({
                    ...settings,
                    announcementBar: {
                      ...settings.announcementBar,
                      enabled: !Boolean(settings.announcementBar?.enabled),
                    },
                  })
                }
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold transition-colors ${
                  settings.announcementBar?.enabled
                    ? 'bg-[#7A2326] text-[#FFFDF9]'
                    : 'bg-[#FFDEC1] text-[#472807] border border-[#E3BE9E]'
                }`}
              >
                {settings.announcementBar?.enabled ? 'Visible on Website (ON)' : 'Hidden (OFF)'}
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-3 text-xs">
              <div className="md:col-span-2">
                <label className="uppercase tracking-wider text-[#946B4A] font-semibold block mb-1">
                  Notice Message
                </label>
                <input
                  type="text"
                  value={settings.announcementBar?.text || ''}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      announcementBar: { ...settings.announcementBar, text: e.target.value },
                    })
                  }
                  placeholder="Free Chilled All-India Delivery..."
                  className="w-full px-3.5 py-2.5 bg-[#FFDEC1]/25 border border-[#E3BE9E] rounded-xl text-sm text-[#472807]"
                />
              </div>
              <div>
                <label className="uppercase tracking-wider text-[#946B4A] font-semibold block mb-1">
                  CTA Button Label
                </label>
                <input
                  type="text"
                  value={settings.announcementBar?.linkText || ''}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      announcementBar: { ...settings.announcementBar, linkText: e.target.value },
                    })
                  }
                  placeholder="Explore Products"
                  className="w-full px-3.5 py-2.5 bg-[#FFDEC1]/25 border border-[#E3BE9E] rounded-xl text-sm text-[#472807]"
                />
              </div>
              <div>
                <label className="uppercase tracking-wider text-[#946B4A] font-semibold block mb-1">
                  CTA Page Link
                </label>
                <input
                  type="text"
                  value={settings.announcementBar?.linkHref || ''}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      announcementBar: { ...settings.announcementBar, linkHref: e.target.value },
                    })
                  }
                  placeholder="/products"
                  className="w-full px-3.5 py-2.5 bg-[#FFDEC1]/25 border border-[#E3BE9E] rounded-xl text-sm text-[#472807]"
                />
              </div>
            </div>

            <div className="pt-1 flex justify-end">
              <button
                type="button"
                onClick={handleSaveSettings}
                disabled={savingAction === 'settings'}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#7A2326] text-[#FFFDF9] rounded-full text-xs sm:text-sm tracking-wide font-semibold hover:bg-[#472807] disabled:cursor-wait disabled:opacity-60"
              >
                <Save className="w-3.5 h-3.5" /> {savingAction === 'settings' ? 'Saving...' : 'Save Notice Bar'}
              </button>
            </div>
          </div>

          {/* Homepage Story Texts */}
          <div className="bg-[#FFFDF9] border border-[#E3BE9E] rounded-2xl p-6 space-y-5 shadow-[0_6px_20px_rgba(71,40,7,0.04)]">
            <div className="flex items-center gap-3 border-b border-[#FFDEC1] pb-4">
              <div className="w-9 h-9 rounded-xl bg-[#FFDEC1] flex items-center justify-center text-[#7A2326]">
                <BookHeart className="w-4 h-4" />
              </div>
              <div>
                <h2 className="font-serif text-xl text-[#472807]">
                  Homepage Story, Craftsmanship &amp; Footer Summary
                </h2>
                <p className="text-xs text-[#946B4A]">
                  Edit the exact headings and story paragraphs shown on your Home page and Footer.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="uppercase tracking-wider text-[#946B4A] font-semibold block mb-1">
                  Brand Story Heading
                </label>
                <input
                  type="text"
                  value={settings.editorialContent?.brandStoryHeading || ''}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      editorialContent: {
                        ...settings.editorialContent,
                        brandStoryHeading: e.target.value,
                      },
                    })
                  }
                  className="w-full px-3.5 py-2.5 bg-[#FFDEC1]/25 border border-[#E3BE9E] rounded-xl text-sm text-[#472807]"
                />
              </div>
              <div>
                <label className="uppercase tracking-wider text-[#946B4A] font-semibold block mb-1">
                  How We Started Heading
                </label>
                <input
                  type="text"
                  value={settings.editorialContent?.howWeStartedHeading || ''}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      editorialContent: {
                        ...settings.editorialContent,
                        howWeStartedHeading: e.target.value,
                      },
                    })
                  }
                  className="w-full px-3.5 py-2.5 bg-[#FFDEC1]/25 border border-[#E3BE9E] rounded-xl text-sm text-[#472807]"
                />
              </div>
              <div>
                <label className="uppercase tracking-wider text-[#946B4A] font-semibold block mb-1.5">
                  Brand Story Paragraph
                </label>
                <AdminTextarea
                  rows={3}
                  maxLength={600}
                  value={settings.editorialContent?.brandStoryBody || ''}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      editorialContent: {
                        ...settings.editorialContent,
                        brandStoryBody: e.target.value,
                      },
                    })
                  }
                  placeholder="Write your brand story paragraph..."
                  helperText="Shown in the Our Brand Story section on the homepage."
                />
              </div>
              <div>
                <label className="uppercase tracking-wider text-[#946B4A] font-semibold block mb-1.5">
                  How We Started Paragraph
                </label>
                <AdminTextarea
                  rows={3}
                  maxLength={600}
                  value={settings.editorialContent?.howWeStartedBody || ''}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      editorialContent: {
                        ...settings.editorialContent,
                        howWeStartedBody: e.target.value,
                      },
                    })
                  }
                  placeholder="Share how Dark Power started..."
                  helperText="Shown directly beneath Brand Story on the homepage."
                />
              </div>
              <div>
                <label className="uppercase tracking-wider text-[#946B4A] font-semibold block mb-1">
                  Craftsmanship Banner Title
                </label>
                <input
                  type="text"
                  value={settings.editorialContent?.craftsmanshipHeading || ''}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      editorialContent: {
                        ...settings.editorialContent,
                        craftsmanshipHeading: e.target.value,
                      },
                    })
                  }
                  className="w-full px-3.5 py-2.5 bg-[#FFF5EC]/60 border border-[#E3BE9E] rounded-xl text-sm text-[#472807] focus:bg-[#FFFDF9] focus:border-[#7A2326] focus:outline-none"
                />
              </div>
              <div>
                <label className="uppercase tracking-wider text-[#946B4A] font-semibold block mb-1">
                  Gifting Section Heading
                </label>
                <input
                  type="text"
                  value={settings.editorialContent?.giftingHeading || ''}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      editorialContent: {
                        ...settings.editorialContent,
                        giftingHeading: e.target.value,
                      },
                    })
                  }
                  className="w-full px-3.5 py-2.5 bg-[#FFF5EC]/60 border border-[#E3BE9E] rounded-xl text-sm text-[#472807] focus:bg-[#FFFDF9] focus:border-[#7A2326] focus:outline-none"
                />
              </div>
              <div>
                <label className="uppercase tracking-wider text-[#946B4A] font-semibold block mb-1.5">
                  Craftsmanship Narrative Paragraph
                </label>
                <AdminTextarea
                  rows={3}
                  maxLength={500}
                  value={settings.editorialContent?.craftsmanshipBody || ''}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      editorialContent: {
                        ...settings.editorialContent,
                        craftsmanshipBody: e.target.value,
                      },
                    })
                  }
                  placeholder="Describe your tempering & grading craft..."
                />
              </div>
              <div>
                <label className="uppercase tracking-wider text-[#946B4A] font-semibold block mb-1.5">
                  Footer Brand Introduction Text
                </label>
                <AdminTextarea
                  rows={3}
                  maxLength={400}
                  value={settings.footer?.aboutText || ''}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      footer: { ...settings.footer, aboutText: e.target.value },
                    })
                  }
                  placeholder="Short brand summary displayed in the website Footer..."
                  helperText="Displayed under the logo in the dark espresso Footer."
                />
              </div>
              <div className="md:col-span-2 flex justify-end pt-1">
                <button
                  type="button"
                  onClick={handleSaveSettings}
                  disabled={savingAction === 'settings'}
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#7A2326] text-[#FFFDF9] rounded-full text-xs sm:text-sm tracking-wide font-semibold hover:bg-[#472807] disabled:cursor-wait disabled:opacity-60"
                >
                  <Save className="w-3.5 h-3.5" /> {savingAction === 'settings' ? 'Saving...' : 'Save Story & Footer Copy'}
                </button>
              </div>
            </div>
          </div>

          {/* Interactive Flavour Tasting Guide ("Crafted Layer by Layer") */}
          {(() => {
            const lookbook = settings.tastingLookbook || DEFAULT_TASTING_LOOKBOOK;
            const items = lookbook.items || [];
            const activeIdx = Math.min(selectedLookbookIdx, Math.max(0, items.length - 1));
            const activeItem = items[activeIdx];

            return (
              <div className="bg-[#FFFDF9] border border-[#E3BE9E] rounded-2xl p-6 space-y-5 shadow-[0_6px_20px_rgba(71,40,7,0.04)]">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#FFDEC1] pb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-[#FFDEC1] flex items-center justify-center text-[#7A2326] shrink-0">
                      <Sparkles className="w-4 h-4" />
                    </div>
                    <div>
                      <h2 className="font-serif text-xl text-[#472807]">
                        Flavour Tasting Guide (Crafted Layer by Layer)
                      </h2>
                      <p className="text-xs text-[#946B4A]">
                        Edit the section headings, flavour tabs (Mango, Vanilla, Rose), photos, ingredient rows, and Discover button link on your Home page.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const nextKey = `flavour-${items.length + 1}`;
                      const nextItems: TastingLookbookItem[] = [
                        ...items,
                        {
                          key: nextKey,
                          shortLabel: `Flavour ${items.length + 1}`,
                          label: `Signature Flavour ${items.length + 1}`,
                          chapter: `Flavour ${items.length + 1}`,
                          headline: 'New Chocolate Date Flavour',
                          productSlug: 'mango-chocolate-dates',
                          image: '/images/products/darkpower-mango.jpg',
                          description: 'Describe this chocolate date flavour and texture.',
                          ctaLabel: `Discover Flavour ${items.length + 1}`,
                          specs: [
                            { label: 'Outer Shell', value: 'Rich Dark Chocolate' },
                            { label: 'Core', value: 'Premium Dates' },
                          ],
                        },
                      ];
                      updateTastingLookbook({ items: nextItems });
                      setSelectedLookbookIdx(nextItems.length - 1);
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#FFDEC1] text-[#472807] text-xs font-semibold hover:bg-[#E3BE9E]"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Flavour Tab
                  </button>
                </div>

                {/* Section Header Inputs */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                  <div>
                    <label className="uppercase tracking-wider text-[#946B4A] font-semibold block mb-1">
                      Section Eyebrow
                    </label>
                    <input
                      type="text"
                      value={lookbook.eyebrow || ''}
                      onChange={(e) => updateTastingLookbook({ eyebrow: e.target.value })}
                      placeholder="Flavour Tasting Guide"
                      className="w-full px-3.5 py-2.5 bg-[#FFDEC1]/25 border border-[#E3BE9E] rounded-xl text-sm text-[#472807]"
                    />
                  </div>
                  <div>
                    <label className="uppercase tracking-wider text-[#946B4A] font-semibold block mb-1">
                      Section Heading
                    </label>
                    <input
                      type="text"
                      value={lookbook.heading || ''}
                      onChange={(e) => updateTastingLookbook({ heading: e.target.value })}
                      placeholder="Crafted Layer by Layer"
                      className="w-full px-3.5 py-2.5 bg-[#FFDEC1]/25 border border-[#E3BE9E] rounded-xl text-sm text-[#472807]"
                    />
                  </div>
                  <div>
                    <label className="uppercase tracking-wider text-[#946B4A] font-semibold block mb-1">
                      Section Subtitle
                    </label>
                    <input
                      type="text"
                      value={lookbook.subtitle || ''}
                      onChange={(e) => updateTastingLookbook({ subtitle: e.target.value })}
                      placeholder="Select a flavour to explore its ingredients and chocolate layers."
                      className="w-full px-3.5 py-2.5 bg-[#FFDEC1]/25 border border-[#E3BE9E] rounded-xl text-sm text-[#472807]"
                    />
                  </div>
                </div>

                {/* Tab Switcher */}
                <div className="flex flex-wrap items-center gap-2 border-b border-[#E3BE9E] pb-3">
                  {items.map((item, idx) => (
                    <button
                      key={`${item.key}-${idx}`}
                      type="button"
                      onClick={() => setSelectedLookbookIdx(idx)}
                      className={`px-4 py-2 rounded-full text-xs font-semibold border transition-colors ${
                        idx === activeIdx
                          ? 'bg-[#7A2326] text-[#FFFDF9] border-[#7A2326]'
                          : 'bg-[#FFDEC1]/30 text-[#472807] border-[#E3BE9E] hover:border-[#7A2326]'
                      }`}
                    >
                      {item.shortLabel || `Tab ${idx + 1}`}
                    </button>
                  ))}
                </div>

                {/* Active Flavour Tab Editor */}
                {activeItem && (
                  <div className="p-4 sm:p-5 rounded-xl border border-[#E3BE9E] bg-[#FFDEC1]/20 space-y-4 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-3">
                        <img
                          src={activeItem.image || '/images/products/darkpower-mango.jpg'}
                          alt={activeItem.headline}
                          className="w-12 h-12 rounded-xl object-cover border border-[#E3BE9E] bg-[#FFFDF9] shrink-0"
                        />
                        <div>
                          <p className="font-semibold text-sm text-[#7A2326]">
                            Editing: {activeItem.shortLabel}
                          </p>
                          <p className="text-[11px] text-[#946B4A]">
                            Recommended photo ratio: 1:1 Square (1200 × 1200 px)
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={activeIdx === 0}
                          onClick={() => {
                            const copy = [...items];
                            [copy[activeIdx - 1], copy[activeIdx]] = [
                              copy[activeIdx],
                              copy[activeIdx - 1],
                            ];
                            updateTastingLookbook({ items: copy });
                            setSelectedLookbookIdx(activeIdx - 1);
                          }}
                          aria-label="Move tab left"
                          className="p-1.5 rounded-lg border border-[#E3BE9E] bg-[#FFFDF9] disabled:opacity-40"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={activeIdx === items.length - 1}
                          onClick={() => {
                            const copy = [...items];
                            [copy[activeIdx], copy[activeIdx + 1]] = [
                              copy[activeIdx + 1],
                              copy[activeIdx],
                            ];
                            updateTastingLookbook({ items: copy });
                            setSelectedLookbookIdx(activeIdx + 1);
                          }}
                          aria-label="Move tab right"
                          className="p-1.5 rounded-lg border border-[#E3BE9E] bg-[#FFFDF9] disabled:opacity-40"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        {items.length > 1 && (
                          <button
                            type="button"
                            onClick={() => {
                              const next = items.filter((_, i) => i !== activeIdx);
                              updateTastingLookbook({ items: next });
                              setSelectedLookbookIdx(Math.max(0, activeIdx - 1));
                            }}
                            aria-label="Remove flavour tab"
                            className="p-1.5 rounded-lg border border-[#E3BE9E] bg-[#FFFDF9] text-red-700 hover:bg-red-50"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                      <div>
                        <label className="uppercase tracking-wider text-[#946B4A] font-semibold block mb-1">
                          Tab Title (e.g. Mango)
                        </label>
                        <input
                          type="text"
                          value={activeItem.shortLabel}
                          onChange={(e) =>
                            updateLookbookItem(activeIdx, { shortLabel: e.target.value })
                          }
                          className="w-full px-3.5 py-2.5 bg-[#FFFDF9] border border-[#E3BE9E] rounded-xl text-sm text-[#472807]"
                        />
                      </div>
                      <div>
                        <label className="uppercase tracking-wider text-[#946B4A] font-semibold block mb-1">
                          Chapter / Flavour Eyebrow
                        </label>
                        <input
                          type="text"
                          value={activeItem.chapter}
                          onChange={(e) =>
                            updateLookbookItem(activeIdx, { chapter: e.target.value })
                          }
                          placeholder="Flavour I • Mango Chocolate Dates"
                          className="w-full px-3.5 py-2.5 bg-[#FFFDF9] border border-[#E3BE9E] rounded-xl text-sm text-[#472807]"
                        />
                      </div>
                      <div>
                        <label className="uppercase tracking-wider text-[#946B4A] font-semibold block mb-1">
                          Card Headline
                        </label>
                        <input
                          type="text"
                          value={activeItem.headline}
                          onChange={(e) =>
                            updateLookbookItem(activeIdx, { headline: e.target.value })
                          }
                          className="w-full px-3.5 py-2.5 bg-[#FFFDF9] border border-[#E3BE9E] rounded-xl text-sm text-[#472807]"
                        />
                      </div>
                      <div>
                        <label className="uppercase tracking-wider text-[#946B4A] font-semibold block mb-1">
                          Button Label
                        </label>
                        <input
                          type="text"
                          value={activeItem.ctaLabel || ''}
                          onChange={(e) =>
                            updateLookbookItem(activeIdx, { ctaLabel: e.target.value })
                          }
                          placeholder={`Discover ${activeItem.label || activeItem.shortLabel}`}
                          className="w-full px-3.5 py-2.5 bg-[#FFFDF9] border border-[#E3BE9E] rounded-xl text-sm text-[#472807]"
                        />
                      </div>
                      <div>
                        <label className="uppercase tracking-wider text-[#946B4A] font-semibold block mb-1">
                          Product Slug or Path
                        </label>
                        <input
                          type="text"
                          value={activeItem.productSlug}
                          onChange={(e) =>
                            updateLookbookItem(activeIdx, { productSlug: e.target.value })
                          }
                          placeholder="mango-chocolate-dates"
                          className="w-full px-3.5 py-2.5 bg-[#FFFDF9] border border-[#E3BE9E] rounded-xl text-sm text-[#472807]"
                        />
                      </div>
                      <div>
                        <label className="uppercase tracking-wider text-[#946B4A] font-semibold block mb-1">
                          Photo URL / Upload
                        </label>
                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            value={activeItem.image}
                            onChange={(e) =>
                              updateLookbookItem(activeIdx, { image: e.target.value })
                            }
                            placeholder="Image URL"
                            className="flex-1 min-w-0 px-3 py-2.5 bg-[#FFFDF9] border border-[#E3BE9E] rounded-xl text-xs text-[#472807]"
                          />
                          <label
                            className={`cursor-pointer shrink-0 inline-flex items-center gap-1.5 px-3 py-2.5 bg-[#7A2326] text-[#FFFDF9] rounded-xl hover:bg-[#472807] transition-colors whitespace-nowrap ${
                              uploading === `lookbook:${activeIdx}` ? 'pointer-events-none opacity-60' : ''
                            }`}
                          >
                            <Upload className="w-3.5 h-3.5" />
                            {uploading === `lookbook:${activeIdx}` ? 'Uploading...' : 'Upload'}
                            <input
                              type="file"
                              accept="image/*"
                              disabled={uploading !== null}
                              className="hidden"
                              onChange={(e) =>
                                e.target.files?.[0] &&
                                handleLookbookImageUpload(activeIdx, e.target.files[0])
                              }
                            />
                          </label>
                        </div>
                      </div>
                    </div>

                    <div>
                      <label className="uppercase tracking-wider text-[#946B4A] font-semibold block mb-1">
                        Description Paragraph
                      </label>
                      <AdminTextarea
                        rows={2}
                        maxLength={400}
                        value={activeItem.description}
                        onChange={(e) =>
                          updateLookbookItem(activeIdx, { description: e.target.value })
                        }
                      />
                    </div>

                    {/* Specification Rows */}
                    <div className="space-y-2.5 pt-2 border-t border-[#E3BE9E]">
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-semibold uppercase tracking-wider text-[#946B4A]">
                          Detail Rows ({activeItem.specs?.length || 0})
                        </p>
                        <button
                          type="button"
                          onClick={() =>
                            updateLookbookItem(activeIdx, {
                              specs: [
                                ...(activeItem.specs || []),
                                { label: 'New Detail', value: '' },
                              ],
                            })
                          }
                          className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#FFFDF9] border border-[#E3BE9E] text-[#472807] text-[11px] font-semibold hover:border-[#7A2326]"
                        >
                          <Plus className="w-3 h-3" /> Add Row
                        </button>
                      </div>

                      <div className="space-y-2">
                        {(activeItem.specs || []).map((spec, sIdx) => (
                          <div
                            key={sIdx}
                            className="grid grid-cols-1 sm:grid-cols-[1fr_2fr_auto] gap-2 items-center"
                          >
                            <input
                              type="text"
                              value={spec.label}
                              placeholder="Label (e.g. Outer Shell)"
                              onChange={(e) => {
                                const nextSpecs = (activeItem.specs || []).map((row, i) =>
                                  i === sIdx ? { ...row, label: e.target.value } : row
                                );
                                updateLookbookItem(activeIdx, { specs: nextSpecs });
                              }}
                              className="px-3 py-2 bg-[#FFFDF9] border border-[#E3BE9E] rounded-lg text-xs text-[#472807]"
                            />
                            <input
                              type="text"
                              value={spec.value}
                              placeholder="Detail value"
                              onChange={(e) => {
                                const nextSpecs = (activeItem.specs || []).map((row, i) =>
                                  i === sIdx ? { ...row, value: e.target.value } : row
                                );
                                updateLookbookItem(activeIdx, { specs: nextSpecs });
                              }}
                              className="px-3 py-2 bg-[#FFFDF9] border border-[#E3BE9E] rounded-lg text-xs text-[#472807]"
                            />
                            <button
                              type="button"
                              onClick={() => {
                                const nextSpecs = (activeItem.specs || []).filter(
                                  (_, i) => i !== sIdx
                                );
                                updateLookbookItem(activeIdx, { specs: nextSpecs });
                              }}
                              aria-label="Remove detail row"
                              className="p-2 rounded-lg border border-[#E3BE9E] bg-[#FFFDF9] text-red-700 hover:bg-red-50 justify-self-end"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* Scrolling Ribbon Banner Editor */}
                <div className="p-4 sm:p-5 rounded-xl border border-[#E3BE9E] bg-[#FFDEC1]/20 space-y-3 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="font-semibold text-sm text-[#7A2326]">
                        Scrolling Highlight Ribbon
                      </p>
                      <p className="text-[11px] text-[#946B4A]">
                        The dark brown scrolling text strip shown directly above the Flavour Tasting Guide.
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          updateTastingLookbook({
                            marqueeEnabled: lookbook.marqueeEnabled === false,
                          })
                        }
                        className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                          lookbook.marqueeEnabled !== false
                            ? 'bg-[#7A2326] text-[#FFFDF9]'
                            : 'bg-[#FFDEC1] text-[#472807]'
                        }`}
                      >
                        {lookbook.marqueeEnabled !== false ? 'Ribbon ON' : 'Ribbon OFF'}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          updateTastingLookbook({
                            marqueeItems: [
                              ...(lookbook.marqueeItems || []),
                              { text: 'Homemade in Surat, Gujarat', tone: 'ivory' },
                            ],
                          })
                        }
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#FFFDF9] border border-[#E3BE9E] text-[#472807] text-xs font-semibold hover:border-[#7A2326]"
                      >
                        <Plus className="w-3.5 h-3.5" /> Add Phrase
                      </button>
                    </div>
                  </div>

                  <div className="space-y-2">
                    {(lookbook.marqueeItems || []).map((mItem, mIdx, mArr) => (
                      <div
                        key={mIdx}
                        className="grid grid-cols-1 sm:grid-cols-[1fr_140px_auto] gap-2 items-center"
                      >
                        <input
                          type="text"
                          value={mItem.text}
                          placeholder="Ribbon highlight text"
                          onChange={(e) => {
                            const next = mArr.map((row, i) =>
                              i === mIdx ? { ...row, text: e.target.value } : row
                            );
                            updateTastingLookbook({ marqueeItems: next });
                          }}
                          className="px-3 py-2 bg-[#FFFDF9] border border-[#E3BE9E] rounded-lg text-xs text-[#472807]"
                        />
                        <select
                          value={mItem.tone || 'ivory'}
                          onChange={(e) => {
                            const next = mArr.map((row, i) =>
                              i === mIdx
                                ? { ...row, tone: e.target.value as MarqueeItem['tone'] }
                                : row
                            );
                            updateTastingLookbook({ marqueeItems: next });
                          }}
                          aria-label="Highlight text color"
                          className="px-3 py-2 bg-[#FFFDF9] border border-[#E3BE9E] rounded-lg text-xs text-[#472807]"
                        >
                          <option value="ivory">Cream Text</option>
                          <option value="rose">Rose Highlight</option>
                          <option value="gold">Gold Highlight</option>
                        </select>
                        <button
                          type="button"
                          onClick={() => {
                            const next = mArr.filter((_, i) => i !== mIdx);
                            updateTastingLookbook({ marqueeItems: next });
                          }}
                          aria-label="Remove ribbon phrase"
                          className="p-2 rounded-lg border border-[#E3BE9E] bg-[#FFFDF9] text-red-700 hover:bg-red-50 justify-self-end"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={handleSaveSettings}
                    disabled={savingAction === 'settings'}
                    className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#7A2326] text-[#FFFDF9] rounded-full text-xs sm:text-sm tracking-wide font-semibold hover:bg-[#472807] disabled:cursor-wait disabled:opacity-60"
                  >
                    <Save className="w-3.5 h-3.5" />{' '}
                    {savingAction === 'settings' ? 'Saving...' : 'Save Flavour Tasting Guide'}
                  </button>
                </div>
              </div>
            );
          })()}

          {/* Show / Hide Homepage Sections with Plain Descriptions & Icons */}
          <div className="bg-[#FFFDF9] border border-[#E3BE9E] rounded-2xl p-6 space-y-4 shadow-[0_6px_20px_rgba(71,40,7,0.04)]">
            <div className="flex items-center gap-3 border-b border-[#FFDEC1] pb-4">
              <div className="w-9 h-9 rounded-xl bg-[#FFDEC1] flex items-center justify-center text-[#7A2326]">
                <LayoutGrid className="w-4 h-4" />
              </div>
              <div>
                <h2 className="font-serif text-xl text-[#472807]">Homepage Sections Visibility</h2>
                <p className="text-xs text-[#946B4A]">
                  Turn individual Home page blocks ON or OFF without editing any code.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {HOMEPAGE_SECTION_META.map((sec) => {
                const isOn = settings.homepageSections?.[sec.key] !== false;
                return (
                  <button
                    key={sec.key}
                    type="button"
                    onClick={() =>
                      setSettings({
                        ...settings,
                        homepageSections: {
                          ...settings.homepageSections,
                          [sec.key]: !isOn,
                        },
                      })
                    }
                    className={`p-3.5 rounded-xl border text-left flex items-start gap-3 transition-colors ${
                      isOn
                        ? 'bg-[#FFDEC1]/45 border-[#7A2326]/40'
                        : 'bg-[#FFFDF9] border-[#E3BE9E] opacity-70'
                    }`}
                  >
                    <div
                      className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                        isOn ? 'bg-[#7A2326] text-[#FFFDF9]' : 'bg-[#FFDEC1] text-[#946B4A]'
                      }`}
                    >
                      <sec.icon className="w-4 h-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-semibold text-[#472807] truncate">{sec.label}</p>
                        <span
                          className={`text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full font-semibold ${
                            isOn ? 'bg-emerald-100 text-emerald-800' : 'bg-[#E3BE9E]/50 text-[#472807]'
                          }`}
                        >
                          {isOn ? 'ON' : 'OFF'}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#946B4A] mt-0.5 leading-snug">{sec.desc}</p>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="pt-1 flex justify-end">
              <button
                type="button"
                onClick={handleSaveSettings}
                disabled={savingAction === 'settings'}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#7A2326] text-[#FFFDF9] rounded-full text-xs sm:text-sm tracking-wide font-semibold hover:bg-[#472807] disabled:cursor-wait disabled:opacity-60"
              >
                <Save className="w-3.5 h-3.5" /> {savingAction === 'settings' ? 'Saving...' : 'Save Section Visibility'}
              </button>
            </div>
          </div>

          {/* Social Media Links Connected to Footer */}
          <div className="bg-[#FFFDF9] border border-[#E3BE9E] rounded-2xl p-6 space-y-5 shadow-[0_6px_20px_rgba(71,40,7,0.04)]">
            <div className="flex items-center gap-3 border-b border-[#FFDEC1] pb-4">
              <div className="w-9 h-9 rounded-xl bg-[#FFDEC1] flex items-center justify-center text-[#7A2326]">
                <Share2 className="w-4 h-4" />
              </div>
              <div>
                <h2 className="font-serif text-xl text-[#472807]">
                  Footer Social Media Accounts
                </h2>
                <p className="text-xs text-[#946B4A]">
                  Only accounts with a saved URL below will show their icon in your website Footer. Leave a field blank to hide that icon.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
              {[
                {
                  key: 'instagram',
                  label: 'Instagram URL',
                  placeholder: 'https://instagram.com/darkpowerchocolates',
                  icon: <Instagram className="w-4 h-4 text-[#7A2326]" />,
                },
                {
                  key: 'facebook',
                  label: 'Facebook URL',
                  placeholder: 'https://facebook.com/darkpowerchocolates',
                  icon: <Facebook className="w-4 h-4 text-[#7A2326]" />,
                },
                {
                  key: 'youtube',
                  label: 'YouTube URL',
                  placeholder: 'https://youtube.com/@darkpowerchocolates',
                  icon: <Youtube className="w-4 h-4 text-[#7A2326]" />,
                },
                {
                  key: 'twitter',
                  label: 'X (Twitter) URL',
                  placeholder: 'https://x.com/darkpowerchoco',
                  icon: <XIcon className="w-3.5 h-3.5 text-[#7A2326]" />,
                },
                {
                  key: 'linkedin',
                  label: 'LinkedIn URL',
                  placeholder: 'https://linkedin.com/company/darkpowerchocolates',
                  icon: <Linkedin className="w-4 h-4 text-[#7A2326]" />,
                },
                {
                  key: 'whatsapp',
                  label: 'WhatsApp URL',
                  placeholder: 'https://wa.me/919800000000',
                  icon: <MessageCircle className="w-4 h-4 text-[#7A2326]" />,
                },
              ].map((item) => {
                const currentVal = settings.socialLinks?.[item.key] || '';
                return (
                  <div key={item.key}>
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <label className="text-[11px] uppercase tracking-wider text-[#946B4A] font-semibold flex items-center gap-1.5">
                        {item.icon}
                        {item.label}
                      </label>
                      {currentVal.trim() && (
                        <button
                          type="button"
                          onClick={() =>
                            setSettings({
                              ...settings,
                              socialLinks: {
                                ...settings.socialLinks,
                                [item.key]: '',
                              },
                            })
                          }
                          className="text-[10px] font-semibold text-[#7A2326] hover:underline"
                        >
                          Clear
                        </button>
                      )}
                    </div>
                    <input
                      type="url"
                      value={currentVal}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          socialLinks: {
                            ...settings.socialLinks,
                            [item.key]: e.target.value,
                          },
                        })
                      }
                      placeholder={item.placeholder}
                      className="w-full px-3.5 py-2.5 bg-[#FFDEC1]/25 border border-[#E3BE9E] rounded-xl text-xs text-[#472807]"
                    />
                  </div>
                );
              })}
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={handleSaveSettings}
                disabled={savingAction === 'settings'}
                className="inline-flex items-center gap-2 px-6 py-3 bg-[#7A2326] text-[#FFFDF9] rounded-full text-xs sm:text-sm tracking-wide font-semibold hover:bg-[#472807] transition-colors disabled:cursor-wait disabled:opacity-60"
              >
                <Save className="w-4 h-4" /> {savingAction === 'settings' ? 'Saving...' : 'Save Website & Social Changes'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 2. About Us Company Profile & Timeline */}
      {aboutPage && (
        <div className="bg-[#FFFDF9] border border-[#E3BE9E] rounded-2xl p-6 space-y-6 shadow-[0_6px_20px_rgba(71,40,7,0.04)]">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#FFDEC1] pb-4">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-[#FFDEC1] flex items-center justify-center text-[#7A2326]">
                <History className="w-4 h-4" />
              </div>
              <div>
                <h2 className="font-serif text-xl text-[#472807]">
                  About Us Page &amp; Journey Timeline (/about)
                </h2>
                <p className="text-xs text-[#946B4A]">
                  Edit your Surat founder story sections, optional Founder Portrait photo, and timeline milestones on /about.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => updateAboutPage((p) => createAboutTemplatePage(p))}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#FFF5EC] border border-[#E3BE9E] text-[#472807] rounded-full text-xs font-medium hover:bg-[#FFDEC1]"
              >
                Reset Founder Story Template
              </button>
              <button
                type="button"
                onClick={() => handleSavePage(aboutPage)}
                disabled={savingAction === `page:${aboutPage._id}`}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#7A2326] text-[#FFFDF9] rounded-full text-xs sm:text-sm tracking-wide font-semibold hover:bg-[#472807] disabled:cursor-wait disabled:opacity-60"
              >
                <Save className="w-3.5 h-3.5" /> {savingAction === `page:${aboutPage._id}` ? 'Saving...' : 'Save About Page'}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="space-y-1.5">
              <label className="text-[11px] font-semibold uppercase tracking-wider text-[#946B4A]">
                Hero Subtitle
              </label>
              <input
                type="text"
                value={aboutPage.subtitle || ''}
                onChange={(e) => updateAboutPage((p) => ({ ...p, subtitle: e.target.value }))}
                className="w-full px-3 py-2 bg-[#FFFDF9] border border-[#E3BE9E] rounded-lg text-[#472807]"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-[11px] font-semibold uppercase tracking-wider text-[#946B4A]">
                Central Brand Message Quote
              </label>
              <input
                type="text"
                value={aboutPage.content || ''}
                onChange={(e) => updateAboutPage((p) => ({ ...p, content: e.target.value }))}
                className="w-full px-3 py-2 bg-[#FFFDF9] border border-[#E3BE9E] rounded-lg text-[#472807]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            {(aboutPage.sections || []).map((sec, idx) => (
              <div key={idx} className="p-4 bg-[#FFDEC1]/30 border border-[#E3BE9E] rounded-xl space-y-2">
                <input
                  type="text"
                  value={sec.heading}
                  onChange={(e) =>
                    updateAboutPage((p) => ({
                      ...p,
                      sections: (p.sections || []).map((s, i) =>
                        i === idx ? { ...s, heading: e.target.value } : s
                      ),
                    }))
                  }
                  className="w-full px-3 py-2 bg-[#FFFDF9] border border-[#E3BE9E] rounded-lg font-semibold text-[#472807]"
                />
                <AdminTextarea
                  rows={3}
                  maxLength={700}
                  value={sec.body}
                  onChange={(e) =>
                    updateAboutPage((p) => ({
                      ...p,
                      sections: (p.sections || []).map((s, i) =>
                        i === idx ? { ...s, body: e.target.value } : s
                      ),
                    }))
                  }
                />
                {sec.key === 'founder_story' && (
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <input
                      type="text"
                      placeholder="Founder photo URL (optional)"
                      value={sec.image || ''}
                      onChange={(e) =>
                        updateAboutPage((p) => ({
                          ...p,
                          sections: (p.sections || []).map((s, i) =>
                            i === idx ? { ...s, image: e.target.value } : s
                          ),
                        }))
                      }
                      className="flex-1 min-w-[160px] px-3 py-1.5 bg-[#FFFDF9] border border-[#E3BE9E] rounded-lg text-[11px]"
                    />
                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#472807] text-[#FFDEC1] text-[11px] font-medium cursor-pointer hover:bg-[#7A2326]">
                      <Upload className="w-3 h-3" />
                      {uploading === `about-section:${idx}` ? 'Uploading...' : 'Upload Founder Photo'}
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          setUploading(`about-section:${idx}`);
                          try {
                            const fd = new FormData();
                            fd.append('images', await prepareImageForUpload(file));
                            const uploaded = await apiFetch<Array<{ url: string }>>('/admin/upload', {
                              method: 'POST',
                              body: fd,
                              isAdmin: true,
                            });
                            if (uploaded[0]) {
                              updateAboutPage((p) => ({
                                ...p,
                                sections: (p.sections || []).map((s, i) =>
                                  i === idx ? { ...s, image: uploaded[0].url } : s
                                ),
                              }));
                              showToast('Founder photo uploaded — click Save About Page.', 'success');
                            }
                          } catch (err) {
                            showToast(
                              err instanceof Error ? err.message : 'Founder photo upload failed.',
                              'error'
                            );
                          } finally {
                            setUploading(null);
                          }
                        }}
                      />
                    </label>
                  </div>
                )}
              </div>
            ))}
          </div>

          <div className="space-y-3 pt-4 border-t border-[#E3BE9E]">
            <div className="flex items-center justify-between">
              <h3 className="font-serif text-lg text-[#472807]">Company Timeline Milestones</h3>
              <button
                type="button"
                onClick={() =>
                  updateAboutPage((p) => ({
                    ...p,
                    timeline: [
                      ...(p.timeline || []),
                      { year: '2026', title: 'New Milestone', description: '' },
                    ],
                  }))
                }
                className="inline-flex items-center gap-1 px-4 py-1.5 bg-[#FFDEC1] border border-[#E3BE9E] rounded-full text-xs font-medium text-[#472807]"
              >
                <Plus className="w-3.5 h-3.5" /> Add Milestone
              </button>
            </div>
            {(aboutPage.timeline || []).map((item, idx) => (
              <div
                key={idx}
                className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 p-3 bg-[#FFDEC1]/30 border border-[#E3BE9E] rounded-xl text-xs items-start"
              >
                <input
                  type="text"
                  placeholder="Year"
                  value={item.year}
                  onChange={(e) =>
                    updateAboutPage((p) => ({
                      ...p,
                      timeline: (p.timeline || []).map((t, i) =>
                        i === idx ? { ...t, year: e.target.value } : t
                      ),
                    }))
                  }
                  className="sm:col-span-2 px-3 py-2 bg-[#FFFDF9] border border-[#E3BE9E] rounded-lg"
                />
                <input
                  type="text"
                  placeholder="Milestone Title"
                  value={item.title}
                  onChange={(e) =>
                    updateAboutPage((p) => ({
                      ...p,
                      timeline: (p.timeline || []).map((t, i) =>
                        i === idx ? { ...t, title: e.target.value } : t
                      ),
                    }))
                  }
                  className="sm:col-span-4 px-3 py-2 bg-[#FFFDF9] border border-[#E3BE9E] rounded-lg"
                />
                <input
                  type="text"
                  placeholder="Description"
                  value={item.description}
                  onChange={(e) =>
                    updateAboutPage((p) => ({
                      ...p,
                      timeline: (p.timeline || []).map((t, i) =>
                        i === idx ? { ...t, description: e.target.value } : t
                      ),
                    }))
                  }
                  className="sm:col-span-5 px-3 py-2 bg-[#FFFDF9] border border-[#E3BE9E] rounded-lg"
                />
                <button
                  type="button"
                  onClick={() =>
                    updateAboutPage((p) => ({
                      ...p,
                      timeline: (p.timeline || []).filter((_, i) => i !== idx),
                    }))
                  }
                  className="p-2 text-red-700 hover:text-red-900"
                  aria-label="Remove milestone"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={() => handleSavePage(aboutPage)}
                disabled={savingAction === `page:${aboutPage._id}`}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#7A2326] text-[#FFFDF9] rounded-full text-xs sm:text-sm tracking-wide font-semibold hover:bg-[#472807] disabled:cursor-wait disabled:opacity-60"
              >
                <Save className="w-3.5 h-3.5" /> {savingAction === `page:${aboutPage._id}` ? 'Saving...' : 'Save About & Timeline'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 3. Hero Background Carousel & Animation Settings */}
      {settings && (
        <div className="bg-[#FFFDF9] border border-[#E3BE9E] rounded-2xl p-4 sm:p-6 space-y-5 shadow-[0_6px_20px_rgba(71,40,7,0.04)]">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#FFDEC1] pb-4">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-[#FFDEC1] flex items-center justify-center text-[#7A2326] shrink-0">
                <Film className="w-4 h-4" />
              </div>
              <div>
                <h2 className="font-serif text-xl text-[#472807]">
                  Hero Background Carousel &amp; Animation
                </h2>
                <p className="text-xs text-[#946B4A]">
                  Control the full-width automated photo carousel below the header. Exact edge-to-edge ratios — Desktop/Laptop: <strong>2:1 (1600 × 800 px)</strong> • Mobile: <strong>1:1 Square (1200 × 1200 px)</strong> (optional mobile upload per slide).
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() =>
                updateHeroCarousel({
                  enabled: settings.heroCarousel?.enabled === false,
                })
              }
              className={`px-4 py-2 rounded-full text-xs font-semibold tracking-wide transition-colors ${
                settings.heroCarousel?.enabled !== false
                  ? 'bg-[#7A2326] text-[#FFFDF9]'
                  : 'bg-[#FFDEC1] text-[#472807]'
              }`}
            >
              {settings.heroCarousel?.enabled !== false ? 'Carousel ON' : 'Carousel OFF'}
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <div>
              <label className="flex items-center gap-1.5 uppercase tracking-wider text-[#946B4A] font-semibold mb-1.5">
                <Sliders className="w-3.5 h-3.5 text-[#7A2326]" />
                Animation Style
              </label>
              <LuxurySelect
                variant="field"
                value={settings.heroCarousel?.animationStyle || 'kenburns'}
                onChange={(val) =>
                  updateHeroCarousel({
                    animationStyle: val as 'kenburns' | 'crossfade' | 'slide',
                  })
                }
                options={[
                  { value: 'kenburns', label: 'Slow Zoom & Fade (Ken Burns)' },
                  { value: 'crossfade', label: 'Soft Crossfade' },
                  { value: 'slide', label: 'Smooth Horizontal Slide' },
                ]}
                ariaLabel="Carousel animation style"
              />
            </div>

            <div>
              <label className="uppercase tracking-wider text-[#946B4A] font-semibold block mb-1.5">
                Slide Duration / Timeline (Seconds)
              </label>
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={1}
                    max={30}
                    step={0.5}
                    value={Number(((settings.heroCarousel?.autoPlayMs || 4500) / 1000).toFixed(1))}
                    onChange={(e) => {
                      const sec = Number(e.target.value);
                      if (!Number.isFinite(sec)) return;
                      updateHeroCarousel({
                        autoPlayMs: Math.round(Math.max(1, Math.min(30, sec)) * 1000),
                      });
                    }}
                    aria-label="Slide interval duration in seconds"
                    className="w-full px-3.5 py-2.5 bg-[#FFFDF9] border border-[#E3BE9E] rounded-xl text-sm font-medium text-[#472807]"
                  />
                  <span className="text-xs font-semibold text-[#946B4A] shrink-0">sec</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    { ms: 2000, label: '2s' },
                    { ms: 3000, label: '3s' },
                    { ms: 4500, label: '4.5s' },
                    { ms: 6000, label: '6s' },
                    { ms: 8000, label: '8s' },
                    { ms: 10000, label: '10s' },
                  ].map((preset) => {
                    const active = (settings.heroCarousel?.autoPlayMs || 4500) === preset.ms;
                    return (
                      <button
                        key={preset.ms}
                        type="button"
                        onClick={() => updateHeroCarousel({ autoPlayMs: preset.ms })}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors ${
                          active
                            ? 'bg-[#7A2326] border-[#7A2326] text-[#FFFDF9]'
                            : 'bg-[#FFFDF9] border-[#E3BE9E] text-[#472807] hover:border-[#7A2326]'
                        }`}
                      >
                        {preset.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div>
              <label className="uppercase tracking-wider text-[#946B4A] font-semibold block mb-1.5">
                Carousel Banner Height / Size
              </label>
              <LuxurySelect
                variant="field"
                value={settings.heroCarousel?.carouselSize || 'standard'}
                onChange={(val) =>
                  updateHeroCarousel({
                    carouselSize: val as 'compact' | 'standard' | 'grand',
                  })
                }
                options={[
                  { value: 'compact', label: 'Compact Banner (21:9 Desktop / 240px Mobile)' },
                  { value: 'standard', label: 'Balanced Full-Bleed (2:1 Desktop / 1:1 Mobile)' },
                  { value: 'grand', label: 'Tall Showcase (16:9 Desktop / 4:5 Mobile)' },
                ]}
                ariaLabel="Carousel banner height size"
              />
            </div>
          </div>

          <div className="space-y-3 pt-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#946B4A]">
                Carousel Slides ({settings.heroCarousel?.slides?.length || 0})
              </p>
              <button
                type="button"
                onClick={() =>
                  updateHeroCarousel({
                    slides: [
                      ...(settings.heroCarousel?.slides || []),
                      {
                        imageUrl: '/images/hero/hero-dates-chocolate.jpg',
                        caption: 'Dark Power Signature Chocolate Dates',
                      },
                    ],
                  })
                }
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#FFDEC1] text-[#472807] text-xs font-semibold hover:bg-[#E3BE9E]"
              >
                <Plus className="w-3.5 h-3.5" /> Add Slide
              </button>
            </div>

            {(settings.heroCarousel?.slides || []).map((slide, idx, arr) => (
              <div
                key={idx}
                className="p-4 rounded-xl border border-[#E3BE9E] bg-[#FFDEC1]/20 space-y-3 text-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <img
                      src={slide.imageUrl || '/images/hero/hero-dates-chocolate.jpg'}
                      alt={slide.caption || `Slide ${idx + 1}`}
                      className="w-20 h-10 object-cover rounded-lg border border-[#E3BE9E] bg-[#FFFDF9] shrink-0"
                    />
                    {slide.mobileImageUrl ? (
                      <img
                        src={slide.mobileImageUrl}
                        alt={`Mobile slide ${idx + 1}`}
                        className="w-10 h-10 object-cover rounded-lg border border-[#7A2326]/40 bg-[#FFFDF9] shrink-0"
                      />
                    ) : null}
                    <span className="font-semibold text-[#7A2326]">Slide #{idx + 1}</span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => {
                        const copy = [...arr];
                        [copy[idx - 1], copy[idx]] = [copy[idx], copy[idx - 1]];
                        updateHeroCarousel({ slides: copy });
                      }}
                      aria-label="Move slide up"
                      className="p-1.5 rounded-lg border border-[#E3BE9E] bg-[#FFFDF9] disabled:opacity-40"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === arr.length - 1}
                      onClick={() => {
                        const copy = [...arr];
                        [copy[idx], copy[idx + 1]] = [copy[idx + 1], copy[idx]];
                        updateHeroCarousel({ slides: copy });
                      }}
                      aria-label="Move slide down"
                      className="p-1.5 rounded-lg border border-[#E3BE9E] bg-[#FFFDF9] disabled:opacity-40"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const nextSlides = arr.filter((_, i) => i !== idx);
                        updateHeroCarousel({ slides: nextSlides });
                      }}
                      aria-label="Remove slide"
                      className="p-1.5 rounded-lg border border-[#E3BE9E] bg-[#FFFDF9] text-red-700 hover:bg-red-50"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-end">
                  <div className="lg:col-span-5">
                    <label className="text-[10px] uppercase tracking-wider text-[#946B4A] font-semibold block mb-1">
                      Desktop / Laptop Photo (2:1 • 1600×800 px)
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={slide.imageUrl}
                        placeholder="Desktop image URL"
                        onChange={(e) => {
                          const nextSlides = arr.map((s, i) =>
                            i === idx ? { ...s, imageUrl: e.target.value } : s
                          );
                          updateHeroCarousel({ slides: nextSlides });
                        }}
                        className="flex-1 min-w-0 px-3 py-2 bg-[#FFFDF9] border border-[#E3BE9E] rounded-lg text-xs text-[#472807]"
                      />
                      <label className={`cursor-pointer shrink-0 inline-flex items-center gap-1.5 px-3 py-2 bg-[#472807] text-[#FFDEC1] rounded-lg hover:bg-[#7A2326] transition-colors whitespace-nowrap ${uploading === 'slide:imageUrl:' + idx ? 'pointer-events-none opacity-60' : ''}`}>
                        <Upload className="w-3.5 h-3.5" />
                        {uploading === 'slide:imageUrl:' + idx ? 'Uploading...' : 'Upload'}
                        <input
                          type="file"
                          accept="image/*"
                          disabled={uploading !== null}
                          className="hidden"
                          onChange={(e) =>
                            e.target.files?.[0] && handleCarouselSlideUpload(idx, e.target.files[0], 'imageUrl')
                          }
                        />
                      </label>
                    </div>
                  </div>

                  <div className="lg:col-span-4">
                    <label className="text-[10px] uppercase tracking-wider text-[#946B4A] font-semibold block mb-1">
                      Mobile Photo (1:1 • 1200×1200 px, optional)
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={slide.mobileImageUrl || ''}
                        placeholder="Leave blank to reuse desktop photo"
                        onChange={(e) => {
                          const nextSlides = arr.map((s, i) =>
                            i === idx ? { ...s, mobileImageUrl: e.target.value } : s
                          );
                          updateHeroCarousel({ slides: nextSlides });
                        }}
                        className="flex-1 min-w-0 px-3 py-2 bg-[#FFFDF9] border border-[#E3BE9E] rounded-lg text-xs text-[#472807]"
                      />
                      <label className={`cursor-pointer shrink-0 inline-flex items-center gap-1.5 px-3 py-2 bg-[#7A2326] text-[#FFFDF9] rounded-lg hover:bg-[#472807] transition-colors whitespace-nowrap ${uploading === 'slide:mobileImageUrl:' + idx ? 'pointer-events-none opacity-60' : ''}`}>
                        <Upload className="w-3.5 h-3.5" />
                        {uploading === 'slide:mobileImageUrl:' + idx ? 'Uploading...' : 'Upload'}
                        <input
                          type="file"
                          accept="image/*"
                          disabled={uploading !== null}
                          className="hidden"
                          onChange={(e) =>
                            e.target.files?.[0] && handleCarouselSlideUpload(idx, e.target.files[0], 'mobileImageUrl')
                          }
                        />
                      </label>
                    </div>
                  </div>

                  <div className="lg:col-span-3">
                    <label className="text-[10px] uppercase tracking-wider text-[#946B4A] font-semibold block mb-1">
                      Slide Alt / Caption
                    </label>
                    <input
                      type="text"
                      value={slide.caption || ''}
                      placeholder="e.g., Mango Choco Dates"
                      onChange={(e) => {
                        const nextSlides = arr.map((s, i) =>
                          i === idx ? { ...s, caption: e.target.value } : s
                        );
                        updateHeroCarousel({ slides: nextSlides });
                      }}
                      className="w-full px-3 py-2 bg-[#FFFDF9] border border-[#E3BE9E] rounded-lg text-xs text-[#472807]"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={handleSaveSettings}
            disabled={savingAction === 'settings'}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#7A2326] text-[#FFFDF9] rounded-full text-xs sm:text-sm tracking-wide font-semibold hover:bg-[#472807] disabled:cursor-wait disabled:opacity-60"
          >
            <Save className="w-3.5 h-3.5" /> {savingAction === 'settings' ? 'Saving...' : 'Save Carousel & Animation'}
          </button>
        </div>
      )}

      {/* 4. Hero Banner */}
      <div className="bg-[#FFFDF9] border border-[#E3BE9E] rounded-2xl p-6 space-y-5 shadow-[0_6px_20px_rgba(71,40,7,0.04)]">
        <div className="flex items-center gap-3 border-b border-[#FFDEC1] pb-4">
          <div className="w-9 h-9 rounded-xl bg-[#FFDEC1] flex items-center justify-center text-[#7A2326]">
            <ImageIcon className="w-4 h-4" />
          </div>
          <div>
            <h2 className="font-serif text-xl text-[#472807]">Homepage Intro Copy &amp; Fallback Banner</h2>
            <p className="text-xs text-[#946B4A]">
              Change your main Home headline, subtitle, and primary button below the Hero Carousel.
            </p>
          </div>
        </div>

        {banners.map((b) => (
          <div key={b._id} className="border border-[#E3BE9E] rounded-xl p-4 space-y-4 text-xs bg-[#FFDEC1]/20">
            <div className="flex flex-wrap justify-between items-center gap-2">
              <span className="uppercase tracking-wider font-semibold text-[#7A2326]">
                Placement: {b.placement}
              </span>
              <label className={`cursor-pointer inline-flex items-center gap-1.5 px-4 py-2 bg-[#7A2326] text-[#FFFDF9] rounded-full hover:bg-[#472807] transition-colors ${uploading === 'banner:' + b._id ? 'pointer-events-none opacity-60' : ''}`}>
                <Upload className="w-3.5 h-3.5" /> {uploading === 'banner:' + b._id ? 'Uploading...' : 'Upload New Hero Photo'}
                <input
                  type="file"
                  accept="image/*"
                  disabled={uploading !== null}
                  className="hidden"
                  onChange={(e) =>
                    e.target.files?.[0] && handleBannerImageUpload(b._id, e.target.files[0])
                  }
                />
              </label>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="uppercase tracking-wider text-[#946B4A] font-semibold block mb-1">
                  Hero Headline
                </label>
                <input
                  type="text"
                  value={b.title}
                  onChange={(e) =>
                    setBanners((prev) =>
                      prev.map((x) => (x._id === b._id ? { ...x, title: e.target.value } : x))
                    )
                  }
                  className="w-full px-3.5 py-2.5 bg-[#FFFDF9] border border-[#E3BE9E] rounded-xl text-sm text-[#472807]"
                />
              </div>
              <div>
                <label className="uppercase tracking-wider text-[#946B4A] font-semibold block mb-1">
                  Hero Image Path / URL
                </label>
                <input
                  type="text"
                  value={b.imageUrl}
                  onChange={(e) =>
                    setBanners((prev) =>
                      prev.map((x) => (x._id === b._id ? { ...x, imageUrl: e.target.value } : x))
                    )
                  }
                  className="w-full px-3.5 py-2.5 bg-[#FFFDF9] border border-[#E3BE9E] rounded-xl text-sm text-[#472807]"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="uppercase tracking-wider text-[#946B4A] font-semibold block mb-1">
                  Hero Subtitle Copy
                </label>
                <input
                  type="text"
                  value={b.subtitle}
                  onChange={(e) =>
                    setBanners((prev) =>
                      prev.map((x) => (x._id === b._id ? { ...x, subtitle: e.target.value } : x))
                    )
                  }
                  className="w-full px-3.5 py-2.5 bg-[#FFFDF9] border border-[#E3BE9E] rounded-xl text-sm text-[#472807]"
                />
              </div>
            </div>
            <button
              type="button"
              onClick={() => handleSaveBanner(b)}
              disabled={savingAction === `banner:${b._id}`}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#7A2326] text-[#FFFDF9] rounded-full text-xs sm:text-sm tracking-wide font-semibold hover:bg-[#472807] disabled:cursor-wait disabled:opacity-60"
            >
              <Save className="w-3.5 h-3.5" /> {savingAction === `banner:${b._id}` ? 'Saving...' : 'Save Hero Banner'}
            </button>
          </div>
        ))}
      </div>

      {/* 4. Enquire Page Subject Dropdown (/contact) */}
      {settings && (
        <InquirySubjectsEditor
          subjects={settings.inquirySubjects || DEFAULT_INQUIRY_SUBJECTS}
          onChange={(next) => setSettings({ ...settings, inquirySubjects: next })}
        />
      )}

      {/* 5. Chocolate Care & Brand Policy (/policies/brand-policy) */}
      {policyPage && (
        <div className="bg-[#FFFDF9] border border-[#E3BE9E] rounded-2xl p-6 space-y-4 shadow-[0_6px_20px_rgba(71,40,7,0.04)]">
          <div className="flex items-center gap-3 border-b border-[#FFDEC1] pb-4">
            <div className="w-9 h-9 rounded-xl bg-[#FFDEC1] flex items-center justify-center text-[#7A2326]">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <div>
              <h2 className="font-serif text-xl text-[#472807]">
                Chocolate Care &amp; Brand Policy (/policies/brand-policy)
              </h2>
              <p className="text-xs text-[#946B4A]">
                Single unified policy shown in your website footer covering storage, freshness, allergens &amp; privacy.
              </p>
            </div>
          </div>

          <AdminTextarea
            rows={7}
            maxLength={6000}
            value={policyPage.content}
            onChange={(e) =>
              setPages((prev) =>
                prev.map((x) =>
                  x._id === policyPage._id ? { ...x, content: e.target.value } : x
                )
              )
            }
            helperText="Supports clear multi-paragraph formatting shown on /policies/brand-policy."
          />
          <button
            type="button"
            onClick={() => handleSavePage(policyPage)}
            disabled={savingAction === `page:${policyPage._id}`}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#7A2326] text-[#FFFDF9] rounded-full text-xs sm:text-sm tracking-wide font-semibold hover:bg-[#472807] disabled:cursor-wait disabled:opacity-60"
          >
            <Save className="w-3.5 h-3.5" /> {savingAction === `page:${policyPage._id}` ? 'Saving...' : 'Save Brand Policy'}
          </button>
        </div>
      )}

      {/* 5. Storefront FAQs */}
      <div className="bg-[#FFFDF9] border border-[#E3BE9E] rounded-2xl p-6 space-y-4 shadow-[0_6px_20px_rgba(71,40,7,0.04)]">
        <div className="flex items-center gap-3 border-b border-[#FFDEC1] pb-4">
          <div className="w-9 h-9 rounded-xl bg-[#FFDEC1] flex items-center justify-center text-[#7A2326]">
            <HelpCircle className="w-4 h-4" />
          </div>
          <div>
            <h2 className="font-serif text-xl text-[#472807]">Frequently Asked Questions</h2>
            <p className="text-xs text-[#946B4A]">Quick storage, delivery, and box size answers.</p>
          </div>
        </div>

        <form onSubmit={handleAddFaq} className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <input
            type="text"
            required
            placeholder="Question (e.g. How do I store Mango Chocolate Dates?)"
            value={newFaqQ}
            onChange={(e) => setNewFaqQ(e.target.value)}
            className="px-3.5 py-2.5 bg-[#FFDEC1]/25 border border-[#E3BE9E] rounded-xl text-sm text-[#472807]"
          />
          <input
            type="text"
            required
            placeholder="Answer"
            value={newFaqA}
            onChange={(e) => setNewFaqA(e.target.value)}
            className="px-3.5 py-2.5 bg-[#FFDEC1]/25 border border-[#E3BE9E] rounded-xl text-sm text-[#472807]"
          />
          <button
            type="submit"
            disabled={savingAction === 'faq'}
            className="sm:col-span-2 py-2.5 bg-[#7A2326] text-[#FFFDF9] rounded-full text-xs sm:text-sm tracking-wide font-semibold hover:bg-[#472807] disabled:cursor-wait disabled:opacity-60"
          >
            {savingAction === 'faq' ? 'Adding FAQ...' : '+ Add FAQ Entry'}
          </button>
        </form>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
          {pagedFaqs.map((f) => (
            <div key={f._id} className="p-3.5 bg-[#FFDEC1]/30 border border-[#E3BE9E] rounded-xl flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="font-semibold text-[#472807]">{f.question}</p>
                <p className="text-[#946B4A] mt-1">{f.answer}</p>
              </div>
              <button
                type="button"
                onClick={() => void handleDeleteFaq(f._id)}
                disabled={savingAction === `faq:del:${f._id}`}
                aria-label="Remove FAQ"
                className="p-1.5 rounded-lg border border-[#E3BE9E] bg-[#FFFDF9] text-[#7A2326] hover:bg-red-50 hover:border-red-300 shrink-0 disabled:opacity-50"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
        <AdminPagination
          page={faqPage}
          pageCount={faqPageCount}
          totalItems={faqs.length}
          pageSize={faqPageSize}
          onPageChange={setFaqPage}
        />
      </div>
    </div>
  );
}
