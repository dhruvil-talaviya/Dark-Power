import type { Metadata } from 'next';
import Script from 'next/script';
import { SpeedInsights } from '@vercel/speed-insights/next';
import './globals.css';
import { getCanonicalBaseUrl, toAbsolutePublicUrl } from '@/lib/api';
import { getStorefrontBootstrap, StorefrontBootstrapData } from '@/lib/bootstrap';
import { JsonLd } from '@/components/store/JsonLd';
import { RouteAnalyticsTracker } from '@/components/store/RouteAnalyticsTracker';

const DEFAULT_GTM_ID = 'GTM-559CGKPG';

async function getBootstrap(): Promise<StorefrontBootstrapData | null> {
  return getStorefrontBootstrap();
}

function sanitizeTrackingId(raw?: string): string {
  const val = (raw || '').trim();
  if (!val || val.includes('XXXX') || val.includes('replace_with')) return '';
  return /^[A-Za-z0-9_-]{3,48}$/.test(val) ? val : '';
}

export async function generateMetadata(): Promise<Metadata> {
  const bootstrap = await getBootstrap();
  const seo = bootstrap?.seo || null;
  const baseUrl = getCanonicalBaseUrl(seo?.canonicalBaseUrl);
  const title =
    seo?.homepageTitle?.trim() ||
    'Dark Power | Dates Chocolate Online India — Vanilla, Mango & Rose';
  const description =
    seo?.homepageDescription?.trim() ||
    'Discover the rich taste of premium dates wrapped in delicious dark chocolate. Available in three delightful flavours — Mango, Vanilla, and Rose.';
  const gscRaw = (
    seo?.googleSearchConsoleVerification ||
    process.env.NEXT_PUBLIC_GSC_VERIFICATION ||
    ''
  ).trim();
  const ogImg = toAbsolutePublicUrl(
    seo?.defaultOgImage || '/images/hero/hero-dates-chocolate.jpg',
    baseUrl
  );

  return {
    metadataBase: new URL(baseUrl),
    title: {
      default: title,
      template: seo?.siteTitleTemplate || '%s | Darkpower',
    },
    description,
    keywords: seo?.homepageKeywords || [
      'Darkpower chocolate',
      'buy dates chocolate online',
      'premium dates chocolate',
      'vanilla dates chocolate',
      'mango dates chocolate',
      'rose dates chocolate',
      'natural dates chocolates',
      'premium chocolate delivery India',
    ],
    icons: {
      icon: [
        { url: toAbsolutePublicUrl('/icon.png', baseUrl), type: 'image/png', sizes: '192x192' },
        { url: toAbsolutePublicUrl('/favicon.ico', baseUrl), sizes: '48x48' },
      ],
      shortcut: [toAbsolutePublicUrl('/favicon.ico', baseUrl)],
      apple: [
        { url: toAbsolutePublicUrl('/apple-icon.png', baseUrl), type: 'image/png', sizes: '180x180' },
      ],
    },
    openGraph: {
      type: 'website',
      siteName: bootstrap?.settings?.brandName || 'Dark Power',
      title,
      description,
      images: [{ url: ogImg, alt: title }],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [ogImg],
    },
    verification: gscRaw && !gscRaw.includes('replace_with') ? { google: gscRaw } : undefined,
    robots:
      seo?.robotsAllowAll === false
        ? { index: false, follow: false }
        : { index: true, follow: true },
  };
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const bootstrap = await getBootstrap();
  const seo = bootstrap?.seo || null;
  const settings = bootstrap?.settings || null;
  const baseUrl = getCanonicalBaseUrl(seo?.canonicalBaseUrl);

  const ga4Id = sanitizeTrackingId(
    seo?.googleAnalyticsId || process.env.NEXT_PUBLIC_GA4_MEASUREMENT_ID
  );
  const gtmId = sanitizeTrackingId(
    seo?.googleTagManagerId || process.env.NEXT_PUBLIC_GTM_ID || DEFAULT_GTM_ID
  );
  const rawPixel = (seo?.metaPixelId || process.env.NEXT_PUBLIC_META_PIXEL_ID || '').trim();
  const pixelId = rawPixel && !/^0+$/.test(rawPixel) && /^[0-9]{5,24}$/.test(rawPixel) ? rawPixel : '';

  const socialSameAs = Object.values(settings?.socialLinks || {})
    .map((u) => (u || '').trim())
    .filter((u) => /^https?:\/\//i.test(u));

  return (
    <html
      lang="en-IN"
      className="dark-power-document"
      suppressHydrationWarning
    >
      <body className="min-h-screen bg-[#FFDEC1] text-[#472807] antialiased" suppressHydrationWarning>
        {gtmId && (
          <noscript>
            <iframe
              src={`https://www.googletagmanager.com/ns.html?id=${gtmId}`}
              height="0"
              width="0"
              style={{ display: 'none', visibility: 'hidden' }}
            />
          </noscript>
        )}

        {seo?.enableOrganizationSchema !== false && (
          <JsonLd
            data={{
              '@context': 'https://schema.org',
              '@type': 'Organization',
              name: settings?.brandName || 'Dark Power',
              url: baseUrl,
              logo: {
                '@type': 'ImageObject',
                url: `${baseUrl}/icon.png`,
                width: 192,
                height: 192,
              },
              ...(socialSameAs.length > 0 ? { sameAs: socialSameAs } : {}),
              contactPoint: {
                '@type': 'ContactPoint',
                telephone: settings?.contactPhone || '+91-22-4890-2710',
                contactType: 'customer service',
                areaServed: 'IN',
                availableLanguage: 'English',
              },
            }}
          />
        )}
        {seo?.enableWebsiteSchema !== false && (
          <JsonLd
            data={{
              '@context': 'https://schema.org',
              '@type': 'WebSite',
              name: settings?.brandName || 'Dark Power',
              url: baseUrl,
              potentialAction: {
                '@type': 'SearchAction',
                target: `${baseUrl}/products?search={search_term_string}`,
                'query-input': 'required name=search_term_string',
              },
            }}
          />
        )}

        {ga4Id && (
          <>
            <Script
              src={`https://www.googletagmanager.com/gtag/js?id=${ga4Id}`}
              strategy="afterInteractive"
            />
            <Script id="ga4-init" strategy="afterInteractive">
              {`window.dataLayer = window.dataLayer || []; function gtag(){dataLayer.push(arguments);} gtag('js', new Date()); gtag('config', '${ga4Id}');`}
            </Script>
          </>
        )}

        {gtmId && (
          <>
            <Script
              id="gtm-script"
              src={`https://www.googletagmanager.com/gtm.js?id=${gtmId}`}
              strategy="beforeInteractive"
            />
            <Script id="gtm-init" strategy="beforeInteractive">
              {`window.dataLayer = window.dataLayer || []; window.dataLayer.push({'gtm.start': new Date().getTime(), event: 'gtm.js'}); function gtag(){dataLayer.push(arguments);} gtag('js', new Date());`}
            </Script>
          </>
        )}

        {pixelId && (
          <Script id="meta-pixel-init" strategy="afterInteractive">
            {`!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window, document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init', '${pixelId}');fbq('track', 'PageView');`}
          </Script>
        )}

        <RouteAnalyticsTracker ga4Id={ga4Id} gtmId={gtmId} pixelId={pixelId} />
        {children}
        <SpeedInsights />
      </body>
    </html>
  );
}
