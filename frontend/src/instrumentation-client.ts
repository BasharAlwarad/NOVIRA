import * as Sentry from '@sentry/nextjs';
import { DATA_COLLECTION, scrubEvent } from '@/lib/sentry-scrub';

// Browser-side error monitoring (docs/product/App-Review.md E3). Off unless
// NEXT_PUBLIC_SENTRY_DSN is set — use the EU (de.sentry.io) project's DSN.
// Errors only: no performance tracing or session replay (free tier, and
// nothing about how a user moves around the app leaves the browser).
const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN;

Sentry.init({
  dsn,
  enabled: Boolean(dsn),
  dataCollection: DATA_COLLECTION,
  tracesSampleRate: 0,
  environment: process.env.NEXT_PUBLIC_SENTRY_ENVIRONMENT ?? process.env.NODE_ENV,
  beforeSend: scrubEvent,
});
