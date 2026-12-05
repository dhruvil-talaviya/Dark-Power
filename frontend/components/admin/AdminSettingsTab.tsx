'use client';

import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  Banknote,
  Bell,
  Building2,
  CheckCircle2,
  Mail,
  MessageCircle,
  Save,
  Shield,
  ShoppingBag,
  SlidersHorizontal,
  Smartphone,
  Truck,
  UserRoundCheck,
} from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { notifyStorefrontSettingsUpdated } from '@/lib/storefrontSync';
import { WebsiteSettings } from '@/types';
import { useAdminToast } from './AdminToastContext';
import { AdminPagination } from './AdminPagination';
import { AdminTextarea } from './AdminTextarea';

interface StoreSettingsFormState {
  brandName: string;
  slogan: string;
  contactEmail: string;
  contactPhone: string;
  supportHours: string;
  atelierAddress: string;
  gstNumber: string;
  legalEntityName: string;
  invoicePrefix: string;
  invoiceFooterNote: string;
  gstRatePercent: string;
  pricesIncludeGst: boolean;
  originPincode: string;
  freeShippingThreshold: string;
  standardShippingCharge: string;
  expressShippingCharge: string;
  codEnabled: boolean;
  codMaxOrderValue: string;
  emailNotificationsEnabled: boolean;
  smsNotificationsEnabled: boolean;
  adminAlertEmail: string;
  enableCustomerAuth: boolean;
  enableCart: boolean;
  whatsappOrderNumber: string;
}

const DEFAULT_FORM_STATE: StoreSettingsFormState = {
  brandName: 'Dark Power',
  slogan: 'Luxury Chocolate Dates',
  contactEmail: 'concierge@darkpower.in',
  contactPhone: '+91 22 4890 2710',
  supportHours: 'Mon–Sat, 10:00 AM – 7:00 PM IST',
  atelierAddress: 'Atelier 14, Kala Ghoda Heritage Precinct, Fort, Mumbai 400001, Maharashtra',
  gstNumber: '',
  legalEntityName: 'Dark Power Confectionery Pvt. Ltd.',
  invoicePrefix: 'INV/DP',
  invoiceFooterNote: 'Crafted in small batches in Mumbai. Store in a cool, dry place between 16°C–20°C.',
  gstRatePercent: '18',
  pricesIncludeGst: false,
  originPincode: '400001',
  freeShippingThreshold: '1499',
  standardShippingCharge: '99',
  expressShippingCharge: '199',
  codEnabled: false,
  codMaxOrderValue: '5000',
  emailNotificationsEnabled: true,
  smsNotificationsEnabled: true,
  adminAlertEmail: 'operations@maisontamra.in',
  enableCustomerAuth: false,
  enableCart: false,
  whatsappOrderNumber: '919800000000',
};

function settingsToFormState(s: WebsiteSettings): StoreSettingsFormState {
  return {
    brandName: s.brandName ?? '',
    slogan: s.slogan ?? '',
    contactEmail: s.contactEmail ?? '',
    contactPhone: s.contactPhone ?? '',
    supportHours: s.supportHours ?? '',
    atelierAddress: s.atelierAddress ?? '',
    gstNumber: s.gstNumber ?? '',
    legalEntityName: s.legalEntityName ?? '',
    invoicePrefix: s.invoicePrefix ?? '',
    invoiceFooterNote: s.invoiceFooterNote ?? '',
    gstRatePercent: s.gstRatePercent != null ? String(s.gstRatePercent) : '18',
    pricesIncludeGst: Boolean(s.pricesIncludeGst),
    originPincode: s.originPincode ?? '',
    freeShippingThreshold:
      s.freeShippingThreshold != null ? String(s.freeShippingThreshold) : '1499',
    standardShippingCharge:
      s.standardShippingCharge != null ? String(s.standardShippingCharge) : '99',
    expressShippingCharge:
      s.expressShippingCharge != null ? String(s.expressShippingCharge) : '199',
    codEnabled: Boolean(s.codEnabled),
    codMaxOrderValue: s.codMaxOrderValue != null ? String(s.codMaxOrderValue) : '5000',
    emailNotificationsEnabled: s.emailNotificationsEnabled ?? true,
    smsNotificationsEnabled: s.smsNotificationsEnabled ?? true,
    adminAlertEmail: s.adminAlertEmail ?? '',
    enableCustomerAuth: Boolean(s.storefrontControls?.enableCustomerAuth),
    enableCart: Boolean(s.storefrontControls?.enableCart),
    whatsappOrderNumber: s.storefrontControls?.whatsappOrderNumber ?? '',
  };
}

function ToggleSwitchCard({
  checked,
  onToggle,
  title,
  description,
  icon,
}: {
  checked: boolean;
  onToggle: (next: boolean) => void;
  title: string;
  description: string;
  icon: React.ReactNode;
}) {
  return (
    <div className="p-4 rounded-xl bg-[#FFDEC1]/30 border border-[#E3BE9E] flex items-start justify-between gap-4">
      <div className="flex items-start gap-3">
        <div className="w-9 h-9 rounded-lg bg-[#FFFDF9] border border-[#E3BE9E] flex items-center justify-center text-[#7A2326] shrink-0 mt-0.5">
          {icon}
        </div>
        <div>
          <p className="font-semibold text-sm text-[#472807]">{title}</p>
          <p className="text-xs text-[#946B4A] leading-relaxed mt-0.5">{description}</p>
        </div>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onToggle(!checked)}
        className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ${
          checked ? 'bg-[#7A2326]' : 'bg-[#946B4A]/35'
        }`}
      >
        <span
          className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-[#FFFDF9] shadow transition duration-200 ${
            checked ? 'translate-x-5' : 'translate-x-0'
          }`}
        />
      </button>
    </div>
  );
}

const INPUT_CLASS =
  'w-full px-3.5 py-2.5 bg-[#FFF5EC]/60 border border-[#E3BE9E] rounded-xl text-sm text-[#472807] placeholder:text-[#946B4A]/70 focus:bg-[#FFFDF9] focus:border-[#7A2326] focus:outline-none focus:ring-2 focus:ring-[#7A2326]/15 transition-colors';

export function AdminSettingsTab() {
  const { showToast } = useAdminToast();
  const [loaded, setLoaded] = useState(false);
  const [form, setForm] = useState<StoreSettingsFormState>(DEFAULT_FORM_STATE);
  const [dirty, setDirty] = useState(false);
  const [notifications, setNotifications] = useState<
    Array<{ _id: string; title: string; message: string; createdAt: string }>
  >([]);
  const [auditLogs, setAuditLogs] = useState<
    Array<{ _id: string; adminEmail: string; action: string; resourceType: string; createdAt: string }>
  >([]);
  const [notificationPage, setNotificationPage] = useState(1);
  const [auditPage, setAuditPage] = useState(1);
  const pageSize = 5;
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string>('');
  const [saving, setSaving] = useState(false);

  const notificationPageCount = Math.max(1, Math.ceil(notifications.length / pageSize));
  const auditPageCount = Math.max(1, Math.ceil(auditLogs.length / pageSize));
  const pagedNotifications = notifications.slice(
    (notificationPage - 1) * pageSize,
    notificationPage * pageSize
  );
  const pagedAuditLogs = auditLogs.slice((auditPage - 1) * pageSize, auditPage * pageSize);

  const updateField = <K extends keyof StoreSettingsFormState>(
    key: K,
    value: StoreSettingsFormState[K]
  ) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setDirty(true);
    if (saveError) setSaveError('');
  };

  useEffect(() => {
    let active = true;
    Promise.all([
      apiFetch<{ settings: WebsiteSettings }>('/admin/cms', { isAdmin: true }),
      apiFetch<{ notifications: typeof notifications; auditLogs: typeof auditLogs }>(
        '/admin/notifications',
        { isAdmin: true }
      ),
    ])
      .then(([cmsRes, notifRes]) => {
        if (!active) return;
        if (cmsRes.settings) {
          setForm(settingsToFormState(cmsRes.settings));
        }
        setNotifications(notifRes.notifications || []);
        setAuditLogs(notifRes.auditLogs || []);
        setNotificationPage(1);
        setAuditPage(1);
        setLoaded(true);
      })
      .catch((err) => {
        if (active) {
          showToast(err instanceof Error ? err.message : 'Could not load admin settings.', 'error');
        }
      });
    return () => {
      active = false;
    };
  }, [showToast]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaveError('');

    const trimmedBrand = form.brandName.trim();
    const trimmedEmail = form.contactEmail.trim();
    const trimmedPhone = form.contactPhone.trim();
    const trimmedAddress = form.atelierAddress.trim();
    const cleanWhatsapp = form.whatsappOrderNumber.replace(/[^0-9]/g, '');

    if (!trimmedBrand) {
      setSaveError('Brand Name cannot be empty.');
      return;
    }
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmedEmail)) {
      setSaveError('Please enter a valid Concierge Email address.');
      return;
    }

    const parseNonNegative = (raw: string, label: string): number | null => {
      const cleaned = raw.trim();
      if (!cleaned) return null;
      const num = Number(cleaned);
      if (!Number.isFinite(num) || num < 0) {
        setSaveError(`${label} must be zero or a positive number.`);
        return null;
      }
      return num;
    };

    const gstRate = parseNonNegative(form.gstRatePercent, 'GST Tax Rate (%)');
    if (gstRate === null) return;
    if (gstRate > 100) {
      setSaveError('GST Tax Rate (%) cannot exceed 100.');
      return;
    }

    const freeThreshold = parseNonNegative(form.freeShippingThreshold, 'Free Shipping Threshold');
    if (freeThreshold === null) return;
    const standardCharge = parseNonNegative(form.standardShippingCharge, 'Standard Delivery Charge');
    if (standardCharge === null) return;
    const expressCharge = parseNonNegative(form.expressShippingCharge, 'Express Cold-Chain Charge');
    if (expressCharge === null) return;
    const codMax = parseNonNegative(form.codMaxOrderValue, 'COD Max Order Value');
    if (codMax === null) return;

    if (form.originPincode.trim() && !/^[1-9][0-9]{5}$/.test(form.originPincode.trim())) {
      setSaveError('Dispatch Origin PIN must be a valid 6-digit Indian PIN code.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        brandName: trimmedBrand,
        slogan: form.slogan.trim(),
        contactEmail: trimmedEmail,
        contactPhone: trimmedPhone,
        supportHours: form.supportHours.trim(),
        atelierAddress: trimmedAddress,
        gstNumber: form.gstNumber.trim(),
        legalEntityName: form.legalEntityName.trim(),
        invoicePrefix: form.invoicePrefix.trim(),
        invoiceFooterNote: form.invoiceFooterNote.trim(),
        gstRatePercent: gstRate,
        pricesIncludeGst: form.pricesIncludeGst,
        originPincode: form.originPincode.trim() || '400001',
        freeShippingThreshold: freeThreshold,
        standardShippingCharge: standardCharge,
        expressShippingCharge: expressCharge,
        codEnabled: form.codEnabled,
        codMaxOrderValue: codMax,
        emailNotificationsEnabled: form.emailNotificationsEnabled,
        smsNotificationsEnabled: form.smsNotificationsEnabled,
        adminAlertEmail: form.adminAlertEmail.trim(),
        storefrontControls: {
          enableCustomerAuth: form.enableCustomerAuth,
          enableCart: form.enableCart,
          whatsappOrderNumber: cleanWhatsapp || '919800000000',
        },
      };

      const updated = await apiFetch<WebsiteSettings>('/admin/settings', {
        method: 'PUT',
        body: JSON.stringify(payload),
        isAdmin: true,
      });

      if (updated) {
        setForm(settingsToFormState(updated));
        notifyStorefrontSettingsUpdated(updated);
      } else {
        notifyStorefrontSettingsUpdated();
      }
      setDirty(false);
      setSavedAt(
        new Intl.DateTimeFormat('en-IN', { timeStyle: 'short' }).format(new Date())
      );
      showToast('All store settings saved live to storefront.', 'success');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Could not save store settings.';
      setSaveError(message);
      showToast(message, 'error');
    } finally {
      setSaving(false);
    }
  };

  if (!loaded) {
    return (
      <div className="p-6 text-sm text-[#946B4A] bg-[#FFFDF9] border border-[#E3BE9E] rounded-2xl">
        Loading storefront access &amp; platform settings...
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl text-[#472807]">Access Controls &amp; Store Settings</h1>
          <p className="text-xs text-[#946B4A] mt-1">
            Control which customer features appear live on Dark Power, WhatsApp ordering, billing, tax, and shipping rules.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {dirty && (
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-amber-100 text-amber-900 border border-amber-300 text-xs font-medium">
              Unsaved changes
            </span>
          )}
          {savedAt && !dirty && (
            <span className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-emerald-800 text-white text-xs font-medium">
              <CheckCircle2 className="w-3.5 h-3.5" /> Saved Live at {savedAt}
            </span>
          )}
        </div>
      </div>

      {saveError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-900"
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-700" />
          <span>{saveError}</span>
        </div>
      )}

      <form onSubmit={handleSave} noValidate className="space-y-6 text-xs">
        {/* 1. Website Feature Visibility */}
        <div className="bg-[#FFFDF9] border border-[#E3BE9E] rounded-2xl p-5 sm:p-6 space-y-5 shadow-[0_6px_20px_rgba(71,40,7,0.04)]">
          <div className="flex items-center gap-3 border-b border-[#FFDEC1] pb-4">
            <div className="w-9 h-9 rounded-xl bg-[#FFDEC1] flex items-center justify-center text-[#7A2326] shrink-0">
              <SlidersHorizontal className="w-4 h-4" />
            </div>
            <div>
              <h2 className="font-serif text-xl text-[#472807]">
                Storefront Customer Access (Turn Features On / Off)
              </h2>
              <p className="text-[11px] text-[#946B4A]">
                Instantly show or hide Customer Login/Sign-Up and Shopping Bag/Checkout across your entire website.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <ToggleSwitchCard
              checked={form.enableCustomerAuth}
              onToggle={(val) => updateField('enableCustomerAuth', val)}
              icon={<UserRoundCheck className="w-4 h-4" />}
              title="Customer Sign In, Register & Wishlist"
              description="When ON, visitors see the Account & Heart icons in the header and product cards. Keep OFF for a pure catalogue & WhatsApp concierge flow."
            />

            <ToggleSwitchCard
              checked={form.enableCart}
              onToggle={(val) => updateField('enableCart', val)}
              icon={<ShoppingBag className="w-4 h-4" />}
              title="Shopping Bag & Online Razorpay Checkout"
              description="When ON, visitors can add boxes to Bag and pay online. When OFF, product buttons open a direct WhatsApp order message."
            />
          </div>

          <div className="max-w-md pt-1">
            <label className="uppercase tracking-wider text-[#946B4A] font-semibold flex items-center gap-1.5 mb-1.5">
              <MessageCircle className="w-3.5 h-3.5 text-[#7A2326]" />
              WhatsApp Enquiry Number (Used across Header, Footer &amp; Products)
            </label>
            <input
              type="tel"
              inputMode="numeric"
              value={form.whatsappOrderNumber}
              onChange={(e) =>
                updateField('whatsappOrderNumber', e.target.value.replace(/[^0-9]/g, '').slice(0, 15))
              }
              className={INPUT_CLASS}
              placeholder="919800000000 (Country code + digits, no +)"
            />
            <p className="text-[10px] text-[#946B4A] mt-1">
              Include country code without + (e.g., 919800000000 for India).
            </p>
          </div>
        </div>

        {/* 2. Brand Contact & Tax / Invoice Details */}
        <div className="bg-[#FFFDF9] border border-[#E3BE9E] rounded-2xl p-5 sm:p-6 space-y-5 shadow-[0_6px_20px_rgba(71,40,7,0.04)]">
          <div className="flex items-center gap-3 border-b border-[#FFDEC1] pb-4">
            <div className="w-9 h-9 rounded-xl bg-[#FFDEC1] flex items-center justify-center text-[#7A2326] shrink-0">
              <Building2 className="w-4 h-4" />
            </div>
            <div>
              <h2 className="font-serif text-xl text-[#472807]">
                Business Identity, Billing &amp; Concierge Info
              </h2>
              <p className="text-[11px] text-[#946B4A]">
                Updates immediately across your Header tagline, Footer, Contact page, and downloadable GST invoices.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="uppercase tracking-wider text-[#946B4A] font-semibold block mb-1.5">
                Brand Name
              </label>
              <input
                type="text"
                maxLength={100}
                value={form.brandName}
                onChange={(e) => updateField('brandName', e.target.value)}
                placeholder="Dark Power"
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label className="uppercase tracking-wider text-[#946B4A] font-semibold block mb-1.5">
                Brand Tagline / Slogan (Header &amp; Footer)
              </label>
              <input
                type="text"
                maxLength={120}
                value={form.slogan}
                onChange={(e) => updateField('slogan', e.target.value)}
                placeholder="Luxury Chocolate Dates"
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label className="uppercase tracking-wider text-[#946B4A] font-semibold block mb-1.5">
                Concierge Email
              </label>
              <input
                type="email"
                value={form.contactEmail}
                onChange={(e) => updateField('contactEmail', e.target.value)}
                placeholder="concierge@darkpower.in"
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label className="uppercase tracking-wider text-[#946B4A] font-semibold block mb-1.5">
                Customer Care Phone
              </label>
              <input
                type="text"
                maxLength={30}
                value={form.contactPhone}
                onChange={(e) => updateField('contactPhone', e.target.value)}
                placeholder="+91 22 4890 2710"
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label className="uppercase tracking-wider text-[#946B4A] font-semibold block mb-1.5">
                Support Hours (Contact Page)
              </label>
              <input
                type="text"
                maxLength={120}
                value={form.supportHours}
                onChange={(e) => updateField('supportHours', e.target.value)}
                placeholder="Mon–Sat, 10:00 AM – 7:00 PM IST"
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label className="uppercase tracking-wider text-[#946B4A] font-semibold block mb-1.5">
                Registered Legal Name
              </label>
              <input
                type="text"
                maxLength={160}
                value={form.legalEntityName}
                onChange={(e) => updateField('legalEntityName', e.target.value)}
                placeholder="Dark Power Confectionery Pvt. Ltd."
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label className="uppercase tracking-wider text-[#946B4A] font-semibold block mb-1.5">
                GST Number (GSTIN)
              </label>
              <input
                type="text"
                maxLength={20}
                value={form.gstNumber}
                onChange={(e) => updateField('gstNumber', e.target.value)}
                placeholder="27AABCD8942K1Z5"
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label className="uppercase tracking-wider text-[#946B4A] font-semibold block mb-1.5">
                GST Tax Rate (%)
              </label>
              <input
                type="text"
                inputMode="decimal"
                value={form.gstRatePercent}
                onChange={(e) =>
                  updateField('gstRatePercent', e.target.value.replace(/[^0-9.]/g, ''))
                }
                placeholder="18"
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label className="uppercase tracking-wider text-[#946B4A] font-semibold block mb-1.5">
                Invoice Prefix
              </label>
              <input
                type="text"
                maxLength={20}
                value={form.invoicePrefix}
                onChange={(e) => updateField('invoicePrefix', e.target.value)}
                placeholder="INV/DP"
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-1">
            <div>
              <label className="uppercase tracking-wider text-[#946B4A] font-semibold block mb-1.5">
                Studio &amp; Dispatch Address (Footer &amp; Contact)
              </label>
              <AdminTextarea
                rows={3}
                maxLength={300}
                value={form.atelierAddress}
                onChange={(e) => updateField('atelierAddress', e.target.value)}
                placeholder="Enter full atelier street, city, state and PIN code"
                helperText="Shown verbatim in the website Footer and on the Contact Us page."
              />
            </div>
            <div>
              <label className="uppercase tracking-wider text-[#946B4A] font-semibold block mb-1.5">
                Chocolate Care &amp; Invoice Footer Note
              </label>
              <AdminTextarea
                rows={3}
                maxLength={400}
                value={form.invoiceFooterNote}
                onChange={(e) => updateField('invoiceFooterNote', e.target.value)}
                placeholder="e.g. Crafted in small batches. Store in a cool, dry place between 16°C–20°C."
                helperText="Displayed under Care & Policies in the website Footer and printed on GST invoices."
              />
            </div>
          </div>

          <div className="max-w-md">
            <ToggleSwitchCard
              checked={form.pricesIncludeGst}
              onToggle={(val) => updateField('pricesIncludeGst', val)}
              icon={<Building2 className="w-4 h-4" />}
              title="Catalogue Prices Include GST"
              description="When ON, displayed box prices are treated as tax-inclusive rather than adding GST on top at checkout."
            />
          </div>
        </div>

        {/* 3. Delivery, COD & Notification Controls */}
        <div className="bg-[#FFFDF9] border border-[#E3BE9E] rounded-2xl p-5 sm:p-6 space-y-5 shadow-[0_6px_20px_rgba(71,40,7,0.04)]">
          <div className="flex items-center gap-3 border-b border-[#FFDEC1] pb-4">
            <div className="w-9 h-9 rounded-xl bg-[#FFDEC1] flex items-center justify-center text-[#7A2326] shrink-0">
              <Truck className="w-4 h-4" />
            </div>
            <div>
              <h2 className="font-serif text-xl text-[#472807]">
                Shipping Charges, COD &amp; Alert Preferences
              </h2>
              <p className="text-[11px] text-[#946B4A]">
                Applies when online checkout &amp; Shiprocket dispatch are active.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            <div>
              <label className="uppercase tracking-wider text-[#946B4A] font-semibold block mb-1.5">
                Free Shipping Above (₹)
              </label>
              <input
                type="text"
                inputMode="numeric"
                value={form.freeShippingThreshold}
                onChange={(e) =>
                  updateField('freeShippingThreshold', e.target.value.replace(/[^0-9]/g, ''))
                }
                placeholder="1499"
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label className="uppercase tracking-wider text-[#946B4A] font-semibold block mb-1.5">
                Standard Delivery (₹)
              </label>
              <input
                type="text"
                inputMode="numeric"
                value={form.standardShippingCharge}
                onChange={(e) =>
                  updateField('standardShippingCharge', e.target.value.replace(/[^0-9]/g, ''))
                }
                placeholder="99"
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label className="uppercase tracking-wider text-[#946B4A] font-semibold block mb-1.5">
                Express Cold-Chain (₹)
              </label>
              <input
                type="text"
                inputMode="numeric"
                value={form.expressShippingCharge}
                onChange={(e) =>
                  updateField('expressShippingCharge', e.target.value.replace(/[^0-9]/g, ''))
                }
                placeholder="199"
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label className="uppercase tracking-wider text-[#946B4A] font-semibold block mb-1.5">
                COD Max Order (₹)
              </label>
              <input
                type="text"
                inputMode="numeric"
                value={form.codMaxOrderValue}
                onChange={(e) =>
                  updateField('codMaxOrderValue', e.target.value.replace(/[^0-9]/g, ''))
                }
                placeholder="5000"
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label className="uppercase tracking-wider text-[#946B4A] font-semibold block mb-1.5">
                Dispatch Origin PIN
              </label>
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={form.originPincode}
                onChange={(e) =>
                  updateField('originPincode', e.target.value.replace(/[^0-9]/g, '').slice(0, 6))
                }
                placeholder="400001"
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <div className="max-w-md">
            <label className="uppercase tracking-wider text-[#946B4A] font-semibold block mb-1.5">
              Internal Admin Alert Email
            </label>
            <input
              type="email"
              value={form.adminAlertEmail}
              onChange={(e) => updateField('adminAlertEmail', e.target.value)}
              placeholder="operations@maisontamra.in"
              className={INPUT_CLASS}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
            <ToggleSwitchCard
              checked={form.codEnabled}
              onToggle={(val) => updateField('codEnabled', val)}
              icon={<Banknote className="w-4 h-4" />}
              title="Cash on Delivery (COD)"
              description="Allow customers to pay cash on delivery at checkout."
            />
            <ToggleSwitchCard
              checked={form.emailNotificationsEnabled}
              onToggle={(val) => updateField('emailNotificationsEnabled', val)}
              icon={<Mail className="w-4 h-4" />}
              title="Email Order & Contact Alerts"
              description="Send confirmation and inquiry emails via configured mail server."
            />
            <ToggleSwitchCard
              checked={form.smsNotificationsEnabled}
              onToggle={(val) => updateField('smsNotificationsEnabled', val)}
              icon={<Smartphone className="w-4 h-4" />}
              title="SMS Dispatch Alerts"
              description="Send SMS notifications for shipping milestones."
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-[#FFDEC1]">
            <span className="text-[#946B4A]">Currency: INR (₹) • Timezone: Asia/Kolkata</span>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-7 py-3 bg-[#7A2326] text-[#FFFDF9] rounded-full text-sm tracking-wide font-semibold hover:bg-[#472807] transition-colors disabled:cursor-wait disabled:opacity-60"
            >
              <Save className="w-4 h-4" /> {saving ? 'Saving...' : 'Save All Settings'}
            </button>
          </div>
        </div>
      </form>

      {/* Admin Alerts & Security Audit Trail */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 text-xs">
        <div className="bg-[#FFFDF9] border border-[#E3BE9E] rounded-2xl p-6 space-y-3">
          <h2 className="font-serif text-xl text-[#472807] flex items-center gap-2">
            <Bell className="w-4 h-4 text-[#7A2326]" /> Store Inquiries &amp; Alerts
          </h2>
          <div className="space-y-2.5 max-h-64 overflow-y-auto">
            {notifications.length === 0 ? (
              <p className="text-[#946B4A]">No concierge messages or alerts logged yet.</p>
            ) : (
              pagedNotifications.map((n) => (
                <div key={n._id} className="p-3 bg-[#FFDEC1]/30 border border-[#E3BE9E] rounded-xl">
                  <p className="font-semibold text-[#472807]">{n.title}</p>
                  <p className="text-[#946B4A] mt-0.5">{n.message}</p>
                </div>
              ))
            )}
          </div>
          <AdminPagination
            page={notificationPage}
            pageCount={notificationPageCount}
            totalItems={notifications.length}
            pageSize={pageSize}
            onPageChange={setNotificationPage}
          />
        </div>

        <div className="bg-[#FFFDF9] border border-[#E3BE9E] rounded-2xl p-6 space-y-3">
          <h2 className="font-serif text-xl text-[#472807] flex items-center gap-2">
            <Shield className="w-4 h-4 text-[#7A2326]" /> Admin Activity Log
          </h2>
          <div className="space-y-2 max-h-64 overflow-y-auto">
            {pagedAuditLogs.map((log) => (
              <div key={log._id} className="flex justify-between border-b border-[#FFDEC1] pb-2">
                <span className="text-[#472807]">
                  <strong>{log.action}</strong> ({log.resourceType}) by {log.adminEmail}
                </span>
                <span className="text-[#946B4A] shrink-0">
                  {new Date(log.createdAt).toLocaleString('en-IN')}
                </span>
              </div>
            ))}
          </div>
          <AdminPagination
            page={auditPage}
            pageCount={auditPageCount}
            totalItems={auditLogs.length}
            pageSize={pageSize}
            onPageChange={setAuditPage}
          />
        </div>
      </div>
    </div>
  );
}
