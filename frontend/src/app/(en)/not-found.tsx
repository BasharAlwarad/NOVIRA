import type { Metadata } from 'next';
import Link from 'next/link';
import { SiteFooter } from '@/components/site-footer';
import { SiteNav } from '@/components/site-nav';

export const metadata: Metadata = {
  title: 'Page not found',
};

// Branded 404 (docs/product/App-Review.md C2, 2026-12-06) — replaces Next.js's bare
// default, which had no navigation and no way back.
export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      <SiteNav />
      <section className="mx-auto w-full max-w-xl flex-1 px-4 py-16 text-center sm:px-6">
        <p className="text-xs font-semibold uppercase tracking-[0.24em] text-emerald-700">Page not found</p>
        <h1 className="mt-3 text-3xl font-bold">We couldn&apos;t find that page</h1>
        <p className="mt-4 text-sm leading-6 text-slate-600">
          The link may be old or mistyped. These will get you back on track:
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href="/" className="btn rounded-full border-0 bg-slate-950 px-6 text-white hover:bg-slate-800">
            Home
          </Link>
          <Link href="/assessment" className="btn rounded-full border border-slate-200 bg-white px-6 text-slate-800 hover:bg-slate-100">
            Free assessment
          </Link>
          <Link href="/matches" className="btn rounded-full border border-slate-200 bg-white px-6 text-slate-800 hover:bg-slate-100">
            My matches
          </Link>
        </div>
      </section>
      <SiteFooter />
    </main>
  );
}
