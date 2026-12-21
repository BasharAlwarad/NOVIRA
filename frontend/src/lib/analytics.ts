// Cookie-free product analytics via Plausible (docs/product/App-Review.md E4, decided
// 2026-12-06). Off unless NEXT_PUBLIC_PLAUSIBLE_DOMAIN is set. Events
// carry no personal data — never an email, name, id or free text, only
// fixed values like a step number or a tier name.
//
// The funnel, in order: page views of /assessment → "Assessment step"
// (step 1…14) → "Assessment completed" → /assessment/result →
// "Sign-in link requested" → "Signed in" → /plans/* page views →
// "Checkout started" → "Payment confirmed".
//
// The B3 trial (2026-12-21): "Trial started" (a sign-in started the 14-day
// trial) → "Trial ended seen" (the after-trial banner on /matches, once
// per browser) → "Checkout started" → "Payment confirmed".

export type AnalyticsEvent =
  | 'Assessment step'
  | 'Assessment completed'
  | 'Sign-in link requested'
  | 'Signed in'
  | 'Checkout started'
  | 'Payment confirmed'
  | 'Trial started'
  | 'Trial ended seen';

type Props = Record<string, string | number | boolean>;

declare global {
  interface Window {
    plausible?: ((event: string, options?: { props?: Props; u?: string }) => void) & { q?: unknown[] };
  }
}

export const ANALYTICS_DOMAIN = process.env.NEXT_PUBLIC_PLAUSIBLE_DOMAIN ?? '';

// Plausible's own queue stub: calls made before its script has loaded are
// kept and sent once it arrives (so the first page view isn't lost).
function plausible(): NonNullable<Window['plausible']> {
  window.plausible =
    window.plausible ??
    Object.assign(
      function (...args: unknown[]) {
        (window.plausible!.q = window.plausible!.q ?? []).push(args);
      },
      { q: [] as unknown[] },
    );
  return window.plausible;
}

// Every event carries the cleaned URL explicitly: left out, Plausible
// sends the raw address bar (found in the 2026-12-06 check — "Signed in"
// went out with /auth/verify?token=… attached).
export function track(event: AnalyticsEvent, props?: Props): void {
  if (!ANALYTICS_DOMAIN || typeof window === 'undefined') return;
  const u = pageviewUrl(window.location);
  if (!u) return;
  plausible()(event, props ? { u, props } : { u });
}

export function trackPageview(url: string): void {
  if (!ANALYTICS_DOMAIN || typeof window === 'undefined') return;
  plausible()('pageview', { u: url });
}

// Only the path (plus utm_* campaign tags) is ever reported — never other
// query strings, which can hold a sign-in token (/auth/verify?token=…) or
// a Stripe session id. Admin pages aren't reported at all.
export function pageviewUrl(location: Pick<Location, 'origin' | 'pathname' | 'search'>): string | null {
  if (location.pathname.startsWith('/admin')) return null;
  const utm = new URLSearchParams();
  new URLSearchParams(location.search).forEach((value, key) => {
    if (key.startsWith('utm_')) utm.set(key, value);
  });
  const query = utm.toString();
  return `${location.origin}${location.pathname}${query ? `?${query}` : ''}`;
}
