// Security response headers for every page and route (MVP plan §2.4 T3,
// built 2026-12-21), applied in next.config.ts. Imported there by relative
// path, so no `@/` imports in this file.
//
// The CSP is the "without nonces" form from Next's own guide
// (node_modules/next/dist/docs/app/guides/content-security-policy.md): a
// nonce would force every page to render per request, losing the static
// pages that page speed and SEO rely on. So inline scripts stay allowed
// ('unsafe-inline', which Next's own inline bootstrap needs without a
// nonce); what the policy still does is pin down where the page may
// connect, load images and scripts from, be framed and post forms to. Each
// outside source below is one the app really uses; the e2e suite fails on
// any CSP violation on the pages it visits, so a missing one shows up there.

export interface SecurityHeaderSettings {
  isDev: boolean;
  /** NEXT_PUBLIC_BACKEND_URL: the browser talks to it for live messaging (SignalR). */
  backendUrl: string;
  /** NEXT_PUBLIC_SENTRY_DSN, if set: its host receives error reports. */
  sentryDsn?: string;
  /** NEXT_PUBLIC_PLAUSIBLE_DOMAIN, if set: the script and events go to plausible.io. */
  plausibleDomain?: string;
}

function originOf(url: string | undefined): string | null {
  if (!url) return null;
  try {
    return new URL(url).origin;
  } catch {
    return null;
  }
}

// The same host over WebSocket: SignalR upgrades to ws(s)://.
function websocketOrigin(origin: string): string {
  return origin.replace(/^http/, 'ws');
}

export function contentSecurityPolicy(settings: SecurityHeaderSettings): string {
  const backend = originOf(settings.backendUrl);
  const sentry = originOf(settings.sentryDsn);
  const plausible = settings.plausibleDomain ? 'https://plausible.io' : null;
  const list = (...sources: (string | null | false)[]) => sources.filter(Boolean).join(' ');

  const directives: Record<string, string> = {
    'default-src': "'self'",
    // 'unsafe-eval' only in development (React's dev tooling needs it).
    'script-src': list("'self'", "'unsafe-inline'", settings.isDev && "'unsafe-eval'", plausible),
    'style-src': "'self' 'unsafe-inline'",
    // Document previews and the CV photo: Azure Blob read links, or the
    // backend's own stand-in file route in tests. Map tiles: OpenStreetMap.
    'img-src': list("'self'", 'data:', 'blob:', 'https://*.blob.core.windows.net', 'https://*.tile.openstreetmap.org', backend),
    'font-src': "'self'",
    'connect-src': list("'self'", backend, backend && websocketOrigin(backend), plausible, sentry),
    'frame-src': "'none'",
    'frame-ancestors': "'none'",
    'object-src': "'none'",
    'base-uri': "'self'",
    'form-action': "'self'",
  };
  return Object.entries(directives)
    .map(([name, value]) => `${name} ${value}`)
    .join('; ');
}

export function securityHeaders(settings: SecurityHeaderSettings): { key: string; value: string }[] {
  const headers = [
    { key: 'Content-Security-Policy', value: contentSecurityPolicy(settings) },
    { key: 'X-Content-Type-Options', value: 'nosniff' },
    { key: 'X-Frame-Options', value: 'DENY' },
    { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
    { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=()' },
  ];
  // Browsers ignore HSTS over plain http (localhost), so sending it from any
  // production build is safe; on the real host it keeps visitors on https.
  if (!settings.isDev) {
    headers.push({ key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains' });
  }
  return headers;
}
