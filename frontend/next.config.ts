import type { NextConfig } from 'next';
import { securityHeaders } from './src/lib/security-headers';

// Isolated verification runs (a second `next dev`/`next build` against this
// same checkout, used to test changes without touching the founder's own
// running dev server) must never write into the real `.next` — found live
// 2026-10-11 that an earlier isolated `npm run build` silently overwrote the
// founder's dev-mode build cache, producing a real but confusing 404 on a
// route that genuinely existed in source. Set NOVIRA_VERIFY_DIST_DIR (e.g.
// `.next-verify`) for any isolated run; normal `npm run dev`/`npm run build`
// is unaffected since the env var is unset by default.
const nextConfig: NextConfig = {
  distDir: process.env.NOVIRA_VERIFY_DIST_DIR || '.next',
  turbopack: {
    root: process.cwd(),
  },
  // Two root layouts, app/(en) and app/(ar) (Arabic, MVP plan §1.7): a 404
  // for an address that matches no route comes from app/global-not-found.tsx.
  experimental: {
    globalNotFound: true,
  },
  // MVP plan §2.4 T3: CSP and the other security headers on every response
  // (src/lib/security-headers.ts).
  async headers() {
    return [
      {
        source: '/:path*',
        headers: securityHeaders({
          isDev: process.env.NODE_ENV === 'development',
          backendUrl: process.env.NEXT_PUBLIC_BACKEND_URL ?? 'http://localhost:5080',
          sentryDsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
          plausibleDomain: process.env.NEXT_PUBLIC_PLAUSIBLE_DOMAIN,
        }),
      },
    ];
  },
};

export default nextConfig;
