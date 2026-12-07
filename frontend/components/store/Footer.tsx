'use client';

import React, { Suspense, useState } from 'react';
import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import {
  Facebook,
  Instagram,
  Linkedin,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  ShieldCheck,
  Youtube,
} from 'lucide-react';
import { useStore } from '@/context/StoreContext';
import { apiFetch } from '@/lib/api';
import { isFooterLinkActive } from '@/lib/navigation';
import { DarkPowerLogo } from './DarkPowerLogo';

function XIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  );
}

function FooterContent({
  pathname,
  currentFlavour,
}: {
  pathname: string;
  currentFlavour: string | null;
}) {
  const { settings, showToast } = useStore();
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubmitting(true);
    try {
      await apiFetch('/newsletter/subscribe', {
        method: 'POST',
        body: JSON.stringify({ email: email.trim(), source: 'footer' }),
      });
      setEmail('');
      showToast('Welcome to the Dark Power Atelier List');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Subscription failed', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const allowCart = Boolean(settings?.storefrontControls?.enableCart);

  const shopLinks = [
    { label: 'Home', href: '/' },
    { label: 'Products', href: '/products' },
    { label: 'Mango Chocolate Dates', href: '/products?flavour=mango' },
    { label: 'Vanilla Chocolate Dates', href: '/products?flavour=vanilla' },
    { label: 'Rose Chocolate Dates', href: '/products?flavour=rose' },
  ];

  const companyLinks = [
    { label: 'About', href: '/about' },
    { label: 'Feedback', href: '/feedback' },
    { label: 'Contact', href: '/contact' },
    ...(allowCart ? [{ label: 'Track Your Order', href: '/track-order' }] : []),
  ];

  const policyLinks = [
    { label: 'Chocolate Care', href: '/policies/care' },
    { label: 'Shipping & Delivery', href: '/policies/shipping' },
    { label: 'Returns & Refunds', href: '/policies/returns' },
    { label: 'Cancellation', href: '/policies/cancellation' },
    { label: 'Privacy', href: '/policies/privacy' },
    { label: 'Terms of Service', href: '/policies/terms' },
  ];

  const socialConfig = settings?.socialLinks || {};
  const socialChannels = [
    {
      key: 'instagram',
      label: 'Instagram',
      href: socialConfig.instagram || 'https://instagram.com/darkpowerchocolates',
      icon: <Instagram className="w-4 h-4" />,
    },
    {
      key: 'facebook',
      label: 'Facebook',
      href: socialConfig.facebook || 'https://facebook.com/darkpowerchocolates',
      icon: <Facebook className="w-4 h-4" />,
    },
    {
      key: 'youtube',
      label: 'YouTube',
      href: socialConfig.youtube || 'https://youtube.com/@darkpowerchocolates',
      icon: <Youtube className="w-4 h-4" />,
    },
    {
      key: 'twitter',
      label: 'X (Twitter)',
      href: socialConfig.twitter || 'https://x.com/darkpowerchoco',
      icon: <XIcon className="w-3.5 h-3.5" />,
    },
    {
      key: 'linkedin',
      label: 'LinkedIn',
      href: socialConfig.linkedin || 'https://linkedin.com/company/darkpowerchocolates',
      icon: <Linkedin className="w-4 h-4" />,
    },
    {
      key: 'whatsapp',
      label: 'WhatsApp',
      href:
        socialConfig.whatsapp &&
        socialConfig.whatsapp.trim() &&
        socialConfig.whatsapp.trim() !== 'https://wa.me/919800000000'
          ? socialConfig.whatsapp
          : `https://wa.me/${(settings?.storefrontControls?.whatsappOrderNumber || '919800000000').replace(
              /[^0-9]/g,
              ''
            )}`,
      icon: <MessageCircle className="w-4 h-4" />,
    },
  ].filter((item) => Boolean(item.href && item.href.trim()));

  return (
    <footer className="bg-[#29150F] text-[#F1E8DA] border-t border-[#D9AE61]/35">
      {/* Newsletter Strip */}
      <div className="border-b border-[#946B4A]/30">
        <div className="luxury-container py-10 sm:py-14 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6 sm:gap-8">
          <div className="max-w-xl space-y-1.5">
            <p className="atelier-eyebrow text-[#D9AE61]">
              The Atelier Circle
            </p>
            <h3 className="max-w-xl font-serif text-3xl leading-none text-[#FBF8F1] sm:text-4xl">
              Receive Seasonal Releases &amp; Tasting Invitations
            </h3>
          </div>
          <form onSubmit={handleSubscribe} className="w-full lg:w-auto flex flex-col sm:flex-row gap-3">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your email address"
              className="w-full sm:w-80 px-5 py-3 bg-[#FBF8F1]/10 border border-[#D9AE61]/45 rounded-full text-sm text-[#FBF8F1] placeholder-[#F1E8DA]/60 focus:outline-none focus:border-[#D9AE61]"
            />
            <button
              type="submit"
              disabled={submitting}
              className="w-full sm:w-auto px-7 py-3 bg-[#D9AE61] text-[#29150F] rounded-full text-sm tracking-wide font-semibold hover:bg-[#FBF8F1] transition-colors disabled:opacity-60"
            >
              {submitting ? 'Joining...' : 'Subscribe'}
            </button>
          </form>
        </div>
      </div>

      {/* Main Footer Columns */}
      <div className="luxury-container py-10 sm:py-14 grid grid-cols-2 lg:grid-cols-12 gap-8 sm:gap-10">
        <div className="col-span-2 lg:col-span-4 space-y-4">
          <div className="inline-flex flex-col items-center">
            <DarkPowerLogo size="md" />
            <span className="font-sans font-medium text-[9px] tracking-[0.26em] text-[#FF8AA2] uppercase mt-1.5 text-center">
              {settings?.slogan?.trim() || 'Luxury Chocolate Dates'}
            </span>
          </div>
          <p className="text-sm leading-relaxed text-[#FFDEC1]/85 max-w-sm">
            {settings?.footer?.aboutText ||
              'Dark Power pairs hand-selected Royal Medjool dates with finely tempered chocolate across three signature flavours—Mango, Vanilla, and Rose.'}
          </p>
          <div className="space-y-2 pt-1 text-xs text-[#FFDEC1]/80">
            <p className="flex items-start gap-2">
              <MapPin className="w-3.5 h-3.5 text-[#FF8AA2] mt-0.5 shrink-0" />
              <span>{settings?.atelierAddress || 'Fort, Mumbai 400001, Maharashtra'}</span>
            </p>
            <p className="flex items-center gap-2">
              <Phone className="w-3.5 h-3.5 text-[#FF8AA2] shrink-0" />
              <span>{settings?.contactPhone || '+91 22 4890 2710'}</span>
            </p>
            <p className="flex items-center gap-2">
              <Mail className="w-3.5 h-3.5 text-[#FF8AA2] shrink-0" />
              <span>{settings?.contactEmail || 'concierge@darkpower.in'}</span>
            </p>
          </div>
        </div>

        <div className="lg:col-span-2 space-y-3.5">
          <h4 className="text-xs uppercase tracking-[0.2em] text-[#FF8AA2] font-semibold">
            Products
          </h4>
          <ul className="space-y-2.5 text-sm text-[#FFDEC1]/85">
            {shopLinks.map((l) => {
              const active = pathname ? isFooterLinkActive(l.href, pathname, currentFlavour) : false;
              return (
                <li key={l.href}>
                  <Link
                    href={l.href}
                    aria-current={active ? 'page' : undefined}
                    className={
                      active
                        ? 'inline-flex items-center gap-2 font-semibold text-[#D9AE61] underline underline-offset-4 decoration-[#D9AE61]/75'
                        : 'hover:text-[#FFFDF9] transition-colors'
                    }
                  >
                    {active && (
                      <span
                        aria-hidden="true"
                        className="h-1.5 w-1.5 rounded-full bg-[#D9AE61] shrink-0"
                      />
                    )}
                    <span>{l.label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>

        <div className="lg:col-span-2 space-y-3.5">
          <h4 className="text-xs uppercase tracking-[0.2em] text-[#FF8AA2] font-semibold">
            Explore
          </h4>
          <ul className="space-y-2.5 text-sm text-[#FFDEC1]/85">
            {companyLinks.map((l) => {
              const active = pathname ? isFooterLinkActive(l.href, pathname, currentFlavour) : false;
              return (
                <li key={l.href}>
                  <Link
                    href={l.href}
                    aria-current={active ? 'page' : undefined}
                    className={
                      active
                        ? 'inline-flex items-center gap-2 font-semibold text-[#D9AE61] underline underline-offset-4 decoration-[#D9AE61]/75'
                        : 'hover:text-[#FFFDF9] transition-colors'
                    }
                  >
                    {active && (
                      <span
                        aria-hidden="true"
                        className="h-1.5 w-1.5 rounded-full bg-[#D9AE61] shrink-0"
                      />
                    )}
                    <span>{l.label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>

        {/* Policy Pages + All Social Media Logos */}
        <div className="col-span-2 lg:col-span-4 space-y-6">
          <div className="space-y-3">
            <h4 className="text-xs uppercase tracking-[0.2em] text-[#FF8AA2] font-semibold">
              Care &amp; Policies
            </h4>
            <p className="text-xs text-[#FFDEC1]/75 leading-relaxed">
              {settings?.invoiceFooterNote?.trim() ||
                'Hand-tempered in small batches. Store cool & dry (16°C–20°C).'}
            </p>
            <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm text-[#FFDEC1]/85">
              {policyLinks.map((policy) => {
                const active = pathname
                  ? isFooterLinkActive(policy.href, pathname, currentFlavour)
                  : false;
                return (
                  <Link
                    key={policy.href}
                    href={policy.href}
                    aria-current={active ? 'page' : undefined}
                    className={`min-w-0 break-words leading-snug transition-colors ${
                      active
                        ? 'inline-flex items-center gap-1.5 font-semibold text-[#D9AE61] underline underline-offset-4 decoration-[#D9AE61]/75'
                        : 'hover:text-[#FF8AA2]'
                    }`}
                  >
                    {active && (
                      <span
                        aria-hidden="true"
                        className="h-1.5 w-1.5 rounded-full bg-[#D9AE61] shrink-0"
                      />
                    )}
                    <span>{policy.label}</span>
                  </Link>
                );
              })}
            </div>
          </div>

          <div className="space-y-3 pt-2 border-t border-[#946B4A]/30">
            <h4 className="text-xs uppercase tracking-[0.2em] text-[#FF8AA2] font-semibold">
              Follow Dark Power
            </h4>
            <div className="flex flex-wrap gap-2.5">
              {socialChannels.map((s) => (
                <a
                  key={s.key}
                  href={s.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Dark Power on ${s.label}`}
                  title={s.label}
                  className="w-10 h-10 rounded-full bg-[#FFFDF9]/10 border border-[#FF8AA2]/40 text-[#FFDEC1] hover:bg-[#FF8AA2] hover:text-[#472807] hover:border-[#FF8AA2] flex items-center justify-center transition-colors"
                >
                  {s.icon}
                </a>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Bar */}
      <div className="border-t border-[#946B4A]/30">
        <div className="luxury-container py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#FFDEC1]/75 text-center sm:text-left">
          <p>
            {settings?.footer?.copyrightText &&
            settings.footer.copyrightText !==
              '© 2026 Dark Power Confectionery Pvt. Ltd. All rights reserved.'
              ? settings.footer.copyrightText
              : `© 2026 ${settings?.legalEntityName?.trim() || 'Dark Power Confectionery Pvt. Ltd.'}. All rights reserved.`}
          </p>
          <span className="flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-[#FF8AA2]" />
            Small-Batch Handcrafted • Cold-Chain Pan-India
          </span>
        </div>
      </div>
    </footer>
  );
}

function FooterWithParams() {
  const pathname = usePathname() || '/';
  const searchParams = useSearchParams();
  return <FooterContent pathname={pathname} currentFlavour={searchParams.get('flavour')} />;
}

export function Footer() {
  return (
    <Suspense fallback={<FooterContent pathname="" currentFlavour={null} />}>
      <FooterWithParams />
    </Suspense>
  );
}
