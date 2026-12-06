import type { Metadata } from 'next';
import Script from 'next/script';
import { SpeedInsights } from '@vercel/speed-insights/next';
import './globals.css';
import { API_BASE_URL, SITE_URL } from '@/lib/api';
import { SEOSettings } from '@/types';
import { JsonLd } from '@/components/store/JsonLd';

async function getGlobalSeo(): Promise<SEOSettings | null> {
  try {
    const res = await fetch(`${API_BASE_URL}/storefront/bootstrap`, {
      cache: 'no-store',
    });
    if (!res.ok) return null;
    const json = (await res.json()) as { data?: { seo?: SEOSettings } };
    return json.data?.seo || null;
  } catch {
    return null;
  }
}

export async function generateMetadata(): Promise<Metadata> {
  const seo = await getGlobalSeo();
  const title =
    seo?.homepageTitle ||
    'Dark Power | Dates Chocolate Online India — Vanilla, Mango & Rose';
  const description =
    seo?.homepageDescription ||
    'Meet Dark Power—Belgian chocolate enrobed Royal Medjool dates in Vanilla, Mango, and Rose flavors with zero refined sugar across India.';
  const gsc =
    seo?.googleSearchConsoleVerification || process.env.NEXT_PUBLIC_GSC_VERIFICATION;

  return {
    metadataBase: new URL(SITE_URL),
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
        { url: '/brand/favicon.png', type: 'image/png', sizes: '64x64' },
        { url: '/icon.png', type: 'image/png', sizes: '192x192' },
      ],
      apple: [{ url: '/apple-icon.png', type: 'image/png', sizes: '180x180' }],
    },
    alternates: {
      canonical: '/',
    },
    openGraph: {
      type: 'website',
      siteName: 'Darkpower',
      title,
      description,
      images: [seo?.defaultOgImage || '/images/hero/hero-dates-chocolate.jpg'],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [seo?.defaultOgImage || '/images/hero/hero-dates-chocolate.jpg'],
    },
    verification: gsc && !gsc.includes('replace_with') ? { google: gsc } : undefined,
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
  const seo = await getGlobalSeo();
  const ga4Id = seo?.googleAnalyticsId || process.env.NEXT_PUBLIC_GA4_MEASUREMENT_ID;
  const gtmId = seo?.googleTagManagerId || process.env.NEXT_PUBLIC_GTM_ID;
  const pixelId = seo?.metaPixelId || process.env.NEXT_PUBLIC_META_PIXEL_ID;

  const hasValidGa4 = ga4Id && !ga4Id.includes('XXXX');
  const hasValidGtm = gtmId && !gtmId.includes('XXXX');
  const hasValidPixel = pixelId && !/^0+$/.test(pixelId);

  return (
    <html
      lang="en-IN"
      className="dark-power-document"
    >
      <body className="min-h-screen bg-[#FFDEC1] text-[#472807] antialiased">
        {seo?.enableOrganizationSchema !== false && (
          <JsonLd
            data={{
              '@context': 'https://schema.org',
              '@type': 'Organization',
              name: 'Darkpower',
              url: SITE_URL,
              logo: `${SITE_URL}/brand/logo.svg`,
              sameAs: ['https://instagram.com/darkpowerchocolates'],
              contactPoint: {
                '@type': 'ContactPoint',
                telephone: '+91-22-4890-2710',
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
              name: 'Darkpower',
              url: SITE_URL,
              potentialAction: {
                '@type': 'SearchAction',
                target: `${SITE_URL}/products?search={search_term_string}`,
                'query-input': 'required name=search_term_string',
              },
            }}
          />
        )}

        {hasValidGa4 && (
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

        {hasValidGtm && (
          <Script id="gtm-init" strategy="afterInteractive">
            {`(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${gtmId}');`}
          </Script>
        )}

        {hasValidPixel && (
          <Script id="meta-pixel-init" strategy="afterInteractive">
            {`!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window, document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init', '${pixelId}');fbq('track', 'PageView');`}
          </Script>
        )}

        {children}
        <SpeedInsights />
      </body>
    </html>
  );
}
