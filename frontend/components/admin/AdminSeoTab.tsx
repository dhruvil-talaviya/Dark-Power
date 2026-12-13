'use client';

import { useEffect, useState } from 'react';
import {
  Globe2,
  Search,
  Image as ImageIcon,
  BarChart,
  Code2,
  Route,
  Plus,
  Trash2,
  Save,
  ShieldCheck,
  Sparkles,
  Link2,
} from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { notifyStorefrontSettingsUpdated } from '@/lib/storefrontSync';
import { useAdminToast } from './AdminToastContext';
import { LuxurySelect } from '@/components/ui/LuxurySelect';
import { AdminPagination } from './AdminPagination';

interface RedirectRule {
  fromPath: string;
  toPath: string;
  statusCode: 301 | 302;
  isActive: boolean;
}

interface SeoFormState {
  homepageTitle: string;
  homepageDescription: string;
  canonicalBaseUrl: string;
  defaultOgImage: string;
  googleAnalyticsId: string;
  googleTagManagerId: string;
  googleSearchConsoleVerification: string;
  metaPixelId: string;
  robotsAllowAll: boolean;
  enableProductSchema: boolean;
  enableReviewSchema: boolean;
  redirects: RedirectRule[];
}

const DEFAULT_SEO: SeoFormState = {
  homepageTitle: '',
  homepageDescription: '',
  canonicalBaseUrl: '',
  defaultOgImage: '',
  googleAnalyticsId: '',
  googleTagManagerId: '',
  googleSearchConsoleVerification: '',
  metaPixelId: '',
  robotsAllowAll: true,
  enableProductSchema: true,
  enableReviewSchema: true,
  redirects: [],
};

const REDIRECT_STATUS_OPTIONS = [
  { value: '301', label: '301 — Permanent Redirect' },
  { value: '302', label: '302 — Temporary Redirect' },
];

export function AdminSeoTab() {
  const { showToast } = useAdminToast();
  const [seo, setSeo] = useState<SeoFormState>(DEFAULT_SEO);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [newFromPath, setNewFromPath] = useState('');
  const [newToPath, setNewToPath] = useState('');
  const [newStatusCode, setNewStatusCode] = useState<'301' | '302'>('301');
  const [redirectPage, setRedirectPage] = useState(1);
  const redirectPageSize = 6;
  const redirectPageCount = Math.max(1, Math.ceil(seo.redirects.length / redirectPageSize));
  const pagedRedirects = seo.redirects.slice(
    (redirectPage - 1) * redirectPageSize,
    redirectPage * redirectPageSize
  );

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const res = await apiFetch<{ seo: Partial<SeoFormState> }>('/admin/cms', {
          isAdmin: true,
        });
        if (res.seo) {
          setSeo({
            ...DEFAULT_SEO,
            ...res.seo,
            redirects: Array.isArray(res.seo.redirects) ? res.seo.redirects : [],
          });
          setRedirectPage(1);
        }
      } catch (err) {
        showToast((err as Error).message || 'Could not load Google & SEO configuration.', 'error');
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const handleSave = async () => {
    setSaving(true);
    try {
      const cleanedSeo: SeoFormState = {
        ...seo,
        homepageTitle: seo.homepageTitle.trim(),
        homepageDescription: seo.homepageDescription.trim(),
        canonicalBaseUrl: seo.canonicalBaseUrl.trim().replace(/\/+$/, ''),
        defaultOgImage: seo.defaultOgImage.trim(),
        googleAnalyticsId: seo.googleAnalyticsId.trim(),
        googleTagManagerId: seo.googleTagManagerId.trim(),
        googleSearchConsoleVerification: seo.googleSearchConsoleVerification.trim(),
        metaPixelId: seo.metaPixelId.trim(),
      };
      const res = await apiFetch<{ data?: Partial<SeoFormState> }>('/admin/seo', {
        method: 'PUT',
        isAdmin: true,
        body: JSON.stringify(cleanedSeo),
      });
      if (res.data) {
        setSeo((prev) => ({
          ...prev,
          ...res.data,
          redirects: Array.isArray(res.data?.redirects) ? res.data.redirects : prev.redirects,
        }));
      } else {
        setSeo(cleanedSeo);
      }
      notifyStorefrontSettingsUpdated();
      showToast('SEO & analytics settings saved.', 'success');
    } catch (err) {
      showToast((err as Error).message || 'Could not save SEO settings.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const addRedirect = () => {
    const fromPath = newFromPath.trim();
    const toPath = newToPath.trim();
    if (!fromPath || !toPath) {
      showToast('Enter both the old URL path and the destination path.', 'error');
      return;
    }
    setSeo((prev) => ({
      ...prev,
      redirects: [
        ...prev.redirects,
        {
          fromPath: fromPath.startsWith('/') ? fromPath : `/${fromPath}`,
          toPath: toPath.startsWith('/') || toPath.startsWith('http') ? toPath : `/${toPath}`,
          statusCode: newStatusCode === '302' ? 302 : 301,
          isActive: true,
        },
      ],
    }));
    setNewFromPath('');
    setNewToPath('');
  };

  const removeRedirect = (idx: number) => {
    setSeo((prev) => ({
      ...prev,
      redirects: prev.redirects.filter((_, i) => i !== idx),
    }));
  };

  if (loading) {
    return (
      <div className="bg-[#FFFDF9] border border-[#E3BE9E] rounded-2xl p-8 text-center text-xs text-[#946B4A]">
        Loading Search Engine & Tracking settings...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Search Engine Appearance */}
      <div className="bg-[#FFFDF9] border border-[#E3BE9E] rounded-2xl p-6 shadow-sm space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-[#E3BE9E]">
          <div className="flex items-start gap-3">
            <div className="p-2.5 rounded-xl bg-[#FFDEC1] text-[#7A2326] shrink-0">
              <Globe2 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-serif text-xl sm:text-2xl text-[#472807] font-semibold">
                Google Search & Social Sharing Setup
              </h2>
              <p className="text-xs text-[#946B4A] mt-0.5">
                Control how Dark Power appears in Google search results and WhatsApp/social preview cards.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
            <a
              href="/sitemap.xml"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center rounded-full border border-[#E3BE9E] bg-[#FFF5EC] hover:bg-[#FFDEC1] text-[#472807] px-3.5 py-2 text-xs font-semibold transition"
            >
              View Sitemap
            </a>
            <a
              href="/robots.txt"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center rounded-full border border-[#E3BE9E] bg-[#FFF5EC] hover:bg-[#FFDEC1] text-[#472807] px-3.5 py-2 text-xs font-semibold transition"
            >
              View Robots.txt
            </a>
            <button
              type="button"
              disabled={saving}
              onClick={handleSave}
              className="inline-flex items-center justify-center gap-2 rounded-full bg-[#472807] hover:bg-[#7A2326] text-[#FFDEC1] px-5 py-2.5 text-xs sm:text-sm font-semibold tracking-wide transition disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              {saving ? 'Saving...' : 'Save SEO Settings'}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="md:col-span-2">
            <label className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#946B4A] mb-1.5">
              <Search className="w-3.5 h-3.5 text-[#7A2326]" />
              Homepage Search Title (Shown as the blue clickable headline on Google)
            </label>
            <input
              type="text"
              value={seo.homepageTitle}
              onChange={(e) => setSeo({ ...seo, homepageTitle: e.target.value })}
              className="w-full rounded-xl border border-[#E3BE9E] bg-[#FFF5EC]/60 px-3.5 py-2.5 text-sm text-[#472807] focus:outline-none focus:border-[#7A2326]"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#946B4A] mb-1.5">
              Homepage Meta Description (Short summary under your Google listing)
            </label>
            <textarea
              rows={3}
              value={seo.homepageDescription}
              onChange={(e) => setSeo({ ...seo, homepageDescription: e.target.value })}
              className="w-full rounded-xl border border-[#E3BE9E] bg-[#FFF5EC]/60 px-3.5 py-2.5 text-sm text-[#472807] focus:outline-none focus:border-[#7A2326]"
            />
          </div>

          <div>
            <label className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#946B4A] mb-1.5">
              <Link2 className="w-3.5 h-3.5 text-[#7A2326]" />
              Official Website Base URL
            </label>
            <input
              type="text"
              value={seo.canonicalBaseUrl}
              onChange={(e) => setSeo({ ...seo, canonicalBaseUrl: e.target.value })}
              placeholder="https://www.darkpowerchocolate.com"
              className="w-full rounded-xl border border-[#E3BE9E] bg-[#FFF5EC]/60 px-3.5 py-2.5 text-sm text-[#472807] focus:outline-none focus:border-[#7A2326]"
            />
          </div>

          <div>
            <label className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#946B4A] mb-1.5">
              <ImageIcon className="w-3.5 h-3.5 text-[#7A2326]" />
              Default Share Preview Image URL
            </label>
            <input
              type="text"
              value={seo.defaultOgImage}
              onChange={(e) => setSeo({ ...seo, defaultOgImage: e.target.value })}
              placeholder="/images/hero/hero-dates-chocolate.jpg"
              className="w-full rounded-xl border border-[#E3BE9E] bg-[#FFF5EC]/60 px-3.5 py-2.5 text-sm text-[#472807] focus:outline-none focus:border-[#7A2326]"
            />
          </div>
        </div>
      </div>

      {/* Analytics & Verification Tags */}
      <div className="bg-[#FFFDF9] border border-[#E3BE9E] rounded-2xl p-6 shadow-sm space-y-5">
        <div className="flex items-start gap-3 pb-4 border-b border-[#E3BE9E]">
          <div className="p-2.5 rounded-xl bg-[#FFDEC1] text-[#7A2326] shrink-0">
            <BarChart className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-serif text-xl text-[#472807] font-semibold">
              Analytics & Marketing Pixels
            </h3>
            <p className="text-xs text-[#946B4A] mt-0.5">
              Connect Google Analytics, Tag Manager, Search Console, or Meta Pixel without editing code.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#946B4A] mb-1.5">
              Google Analytics ID (GA4)
            </label>
            <input
              type="text"
              value={seo.googleAnalyticsId}
              onChange={(e) => setSeo({ ...seo, googleAnalyticsId: e.target.value })}
              placeholder="G-XXXXXXXXXX"
              className="w-full rounded-xl border border-[#E3BE9E] bg-[#FFF5EC]/60 px-3.5 py-2.5 text-sm text-[#472807]"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#946B4A] mb-1.5">
              Google Tag Manager Container ID
            </label>
            <input
              type="text"
              value={seo.googleTagManagerId}
              onChange={(e) => setSeo({ ...seo, googleTagManagerId: e.target.value })}
              placeholder="GTM-559CGKPG (default active)"
              className="w-full rounded-xl border border-[#E3BE9E] bg-[#FFF5EC]/60 px-3.5 py-2.5 text-sm text-[#472807]"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#946B4A] mb-1.5">
              Google Search Console Verification Token
            </label>
            <input
              type="text"
              value={seo.googleSearchConsoleVerification}
              onChange={(e) =>
                setSeo({ ...seo, googleSearchConsoleVerification: e.target.value })
              }
              placeholder="Paste verification code"
              className="w-full rounded-xl border border-[#E3BE9E] bg-[#FFF5EC]/60 px-3.5 py-2.5 text-sm text-[#472807]"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#946B4A] mb-1.5">
              Meta / Instagram Pixel ID
            </label>
            <input
              type="text"
              value={seo.metaPixelId}
              onChange={(e) => setSeo({ ...seo, metaPixelId: e.target.value })}
              placeholder="e.g., 123456789012345"
              className="w-full rounded-xl border border-[#E3BE9E] bg-[#FFF5EC]/60 px-3.5 py-2.5 text-sm text-[#472807]"
            />
          </div>
        </div>

        {/* Rich Schema & Indexing Switches */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2">
          <label className="flex items-start gap-3 rounded-xl border border-[#E3BE9E] bg-[#FFF5EC]/70 p-3.5 cursor-pointer">
            <input
              type="checkbox"
              checked={seo.robotsAllowAll}
              onChange={(e) => setSeo({ ...seo, robotsAllowAll: e.target.checked })}
              className="mt-0.5 h-4 w-4 accent-[#7A2326]"
            />
            <div>
              <p className="text-xs font-semibold text-[#472807] flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-[#7A2326]" />
                Allow Search Indexing
              </p>
              <p className="text-[11px] text-[#946B4A] mt-0.5">
                Lets Google and Bing crawl and index your chocolate catalog.
              </p>
            </div>
          </label>

          <label className="flex items-start gap-3 rounded-xl border border-[#E3BE9E] bg-[#FFF5EC]/70 p-3.5 cursor-pointer">
            <input
              type="checkbox"
              checked={seo.enableProductSchema}
              onChange={(e) => setSeo({ ...seo, enableProductSchema: e.target.checked })}
              className="mt-0.5 h-4 w-4 accent-[#7A2326]"
            />
            <div>
              <p className="text-xs font-semibold text-[#472807] flex items-center gap-1.5">
                <Code2 className="w-3.5 h-3.5 text-[#7A2326]" />
                Rich Product Snippets
              </p>
              <p className="text-[11px] text-[#946B4A] mt-0.5">
                Shows price and stock status directly inside Google Search results.
              </p>
            </div>
          </label>

          <label className="flex items-start gap-3 rounded-xl border border-[#E3BE9E] bg-[#FFF5EC]/70 p-3.5 cursor-pointer">
            <input
              type="checkbox"
              checked={seo.enableReviewSchema}
              onChange={(e) => setSeo({ ...seo, enableReviewSchema: e.target.checked })}
              className="mt-0.5 h-4 w-4 accent-[#7A2326]"
            />
            <div>
              <p className="text-xs font-semibold text-[#472807] flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#7A2326]" />
                Star Rating Snippets
              </p>
              <p className="text-[11px] text-[#946B4A] mt-0.5">
                Displays gold review stars next to your products in search engines.
              </p>
            </div>
          </label>
        </div>
      </div>

      {/* Redirect Manager */}
      <div className="bg-[#FFFDF9] border border-[#E3BE9E] rounded-2xl p-6 shadow-sm space-y-5">
        <div className="flex items-start gap-3 pb-4 border-b border-[#E3BE9E]">
          <div className="p-2.5 rounded-xl bg-[#FFDEC1] text-[#7A2326] shrink-0">
            <Route className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-serif text-xl text-[#472807] font-semibold">
              URL Redirect Rules (301 / 302)
            </h3>
            <p className="text-xs text-[#946B4A] mt-0.5">
              Forward old or promotional links to current Dark Power pages without losing search ranking. Click &ldquo;Save SEO Settings&rdquo; above after editing rules to activate them.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
          <div className="sm:col-span-4">
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#946B4A] mb-1">
              Old URL Path
            </label>
            <input
              type="text"
              value={newFromPath}
              onChange={(e) => setNewFromPath(e.target.value)}
              placeholder="/old-box-link"
              className="w-full rounded-xl border border-[#E3BE9E] bg-[#FFF5EC]/60 px-3 py-2 text-xs text-[#472807]"
            />
          </div>
          <div className="sm:col-span-4">
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#946B4A] mb-1">
              Destination URL Path
            </label>
            <input
              type="text"
              value={newToPath}
              onChange={(e) => setNewToPath(e.target.value)}
              placeholder="/products/mango-chocolate-dates"
              className="w-full rounded-xl border border-[#E3BE9E] bg-[#FFF5EC]/60 px-3 py-2 text-xs text-[#472807]"
            />
          </div>
          <div className="sm:col-span-3">
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#946B4A] mb-1">
              Redirect Type
            </label>
            <LuxurySelect
              variant="field"
              value={newStatusCode}
              onChange={(val) => setNewStatusCode(val as '301' | '302')}
              options={REDIRECT_STATUS_OPTIONS}
              ariaLabel="Redirect HTTP status code"
            />
          </div>
          <div className="sm:col-span-1">
            <button
              type="button"
              onClick={addRedirect}
              className="w-full inline-flex items-center justify-center rounded-xl bg-[#472807] hover:bg-[#7A2326] text-[#FFDEC1] py-2.5 px-3 text-xs font-semibold transition"
              title="Add redirect rule"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>
        </div>

        {seo.redirects.length === 0 ? (
          <p className="text-xs text-[#946B4A]">
            No custom redirect rules configured.
          </p>
        ) : (
          <div className="space-y-2">
            {pagedRedirects.map((rule) => {
              const index = seo.redirects.indexOf(rule);
              return (
              <div
                key={`${rule.fromPath}-${index}`}
                className="flex items-center justify-between gap-3 rounded-xl bg-[#FFF5EC]/70 border border-[#E3BE9E] px-4 py-2.5 text-xs"
              >
                <div className="flex flex-wrap items-center gap-2 text-[#472807]">
                  <span className="rounded-full bg-[#FFDEC1] px-2 py-0.5 font-semibold text-[10px]">
                    {rule.statusCode}
                  </span>
                  <span className="font-mono">{rule.fromPath}</span>
                  <span className="text-[#946B4A]">→</span>
                  <span className="font-mono font-semibold text-[#7A2326]">{rule.toPath}</span>
                </div>
                <button
                  type="button"
                  onClick={() => removeRedirect(index)}
                  className="inline-flex items-center gap-1 rounded-full border border-[#7A2326]/30 hover:bg-[#FF8AA2]/20 px-2.5 py-1 text-[11px] font-semibold text-[#7A2326]"
                >
                  <Trash2 className="w-3 h-3" />
                  Remove
                </button>
              </div>
              );
            })}
            <AdminPagination
              page={redirectPage}
              pageCount={redirectPageCount}
              totalItems={seo.redirects.length}
              pageSize={redirectPageSize}
              onPageChange={setRedirectPage}
            />
          </div>
        )}
      </div>
    </div>
  );
}
