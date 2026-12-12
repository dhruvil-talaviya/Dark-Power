'use client';

import React, { Suspense, useEffect, useRef } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
    dataLayer?: Array<Record<string, unknown>>;
    fbq?: (...args: unknown[]) => void;
  }
}

function TrackerInner({
  ga4Id,
  gtmId,
  pixelId,
}: {
  ga4Id?: string;
  gtmId?: string;
  pixelId?: string;
}) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const isFirstRender = useRef(true);

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    const query = searchParams.toString();
    const pagePath = query ? `${pathname}?${query}` : pathname;

    if (ga4Id && typeof window.gtag === 'function') {
      window.gtag('config', ga4Id, { page_path: pagePath });
    }
    if (gtmId && Array.isArray(window.dataLayer)) {
      window.dataLayer.push({ event: 'page_view', page_path: pagePath });
    }
    if (pixelId && typeof window.fbq === 'function') {
      window.fbq('track', 'PageView');
    }
  }, [pathname, searchParams, ga4Id, gtmId, pixelId]);

  return null;
}

export function RouteAnalyticsTracker(props: {
  ga4Id?: string;
  gtmId?: string;
  pixelId?: string;
}) {
  if (!props.ga4Id && !props.gtmId && !props.pixelId) {
    return null;
  }
  return (
    <Suspense fallback={null}>
      <TrackerInner {...props} />
    </Suspense>
  );
}
