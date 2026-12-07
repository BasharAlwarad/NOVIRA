'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { getCurrentUser } from '@/lib/api/auth';

// "← Back to matches" on the plans pages, only for signed-in users with
// a profile (docs/product/App-Review.md B2) — a visitor arriving from the homepage or
// a shared link has no matches to go back to.
export function BackToMatchesLink() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    let cancelled = false;
    getCurrentUser()
      .then((user) => {
        if (!cancelled) setShow(Boolean(user?.hasProfile));
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  if (!show) return <div className="mb-4 h-5" aria-hidden="true" />;

  return (
    <Link
      href="/matches"
      className="mb-4 inline-flex h-5 items-center gap-1 text-sm font-semibold text-slate-600 hover:text-slate-900"
    >
      ← Back to matches
    </Link>
  );
}
