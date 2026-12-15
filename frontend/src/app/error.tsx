'use client'; // Error boundaries must be Client Components

import { useEffect } from 'react';
import Link from 'next/link';

// Branded error page (docs/product/App-Review.md C2, 2026-12-06) for unexpected crashes
// inside a page — the nav and footer may be what broke, so this stands on
// its own. Reported to Sentry (docs/product/App-Review.md E3) when a DSN is set.
export default function ErrorPage({
  error,
  unstable_retry,
}: {
  error: Error & { digest?: string };
  unstable_retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
    // Loaded only when Sentry is on (page speed, §1.6 item 7).
    if (process.env.NEXT_PUBLIC_SENTRY_DSN) {
      void import('@sentry/nextjs').then((Sentry) => Sentry.captureException(error));
    }
  }, [error]);

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 text-center text-slate-900">
      <p className="text-xs font-semibold uppercase tracking-[0.24em] text-emerald-700">Something went wrong</p>
      <h1 className="mt-3 text-3xl font-bold">This page hit a problem</h1>
      <p className="mt-4 max-w-md text-sm leading-6 text-slate-600">
        It&apos;s on our side, not yours. Try again — if it keeps happening, come back a little later.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <button
          type="button"
          onClick={() => unstable_retry()}
          className="btn rounded-full border-0 bg-slate-950 px-6 text-white hover:bg-slate-800"
        >
          Try again
        </button>
        <Link href="/" className="btn rounded-full border border-slate-200 bg-white px-6 text-slate-800 hover:bg-slate-100">
          Home
        </Link>
      </div>
    </main>
  );
}
