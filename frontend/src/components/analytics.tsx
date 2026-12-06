'use client';

import { useEffect } from 'react';
import Script from 'next/script';
import { usePathname } from 'next/navigation';
import { ANALYTICS_DOMAIN, pageviewUrl, track, trackPageview } from '@/lib/analytics';

// Loads Plausible in manual mode, so page views are sent from here with
// a cleaned URL (see pageviewUrl) instead of the raw address bar. Also
// counts clicks on any Pay button: they all go through /api/checkout.
export function Analytics() {
  const pathname = usePathname();

  useEffect(() => {
    if (!ANALYTICS_DOMAIN) return;
    const url = pageviewUrl(window.location);
    if (url) trackPageview(url);
  }, [pathname]);

  useEffect(() => {
    if (!ANALYTICS_DOMAIN) return;
    const onClick = (event: MouseEvent) => {
      const link = (event.target as Element | null)?.closest?.('a[href^="/api/checkout"]');
      if (link) track('Checkout started');
    };
    document.addEventListener('click', onClick, true);
    return () => document.removeEventListener('click', onClick, true);
  }, []);

  if (!ANALYTICS_DOMAIN) return null;

  return (
    <Script
      src="https://plausible.io/js/script.manual.js"
      data-domain={ANALYTICS_DOMAIN}
      strategy="afterInteractive"
    />
  );
}
