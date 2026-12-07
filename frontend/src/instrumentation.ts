import * as Sentry from '@sentry/nextjs';
import { DATA_COLLECTION, scrubEvent } from '@/lib/sentry-scrub';

// Server-side error monitoring (docs/product/App-Review.md E3) for Route Handlers and
// server rendering. Off unless SENTRY_DSN (or NEXT_PUBLIC_SENTRY_DSN) is
// set. Same rules as instrumentation-client.ts.
export function register() {
  const dsn = process.env.SENTRY_DSN ?? process.env.NEXT_PUBLIC_SENTRY_DSN;
  Sentry.init({
    dsn,
    enabled: Boolean(dsn),
    dataCollection: DATA_COLLECTION,
    tracesSampleRate: 0,
    environment: process.env.SENTRY_ENVIRONMENT ?? process.env.NODE_ENV,
    beforeSend: scrubEvent,
  });
}

export const onRequestError = Sentry.captureRequestError;
