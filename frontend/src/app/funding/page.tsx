import type { Metadata } from 'next';
import Link from 'next/link';
import { FundingFinder } from '@/components/funding-finder';
import { SiteFooter } from '@/components/site-footer';
import { SiteNav } from '@/components/site-nav';
import type { FundingListResponse } from '@/lib/contracts/funding';

const API_BASE_URL = process.env.API_BASE_URL ?? 'http://localhost:5080';

export const metadata: Metadata = {
  alternates: { canonical: '/funding' },
  title: 'Scholarships and funding for Egyptians in Germany',
  description:
    'Scholarships and free public programmes people from Egypt can use for a degree, a doctorate or an Ausbildung in Germany: amounts, who applies, whether you can apply from Egypt, and deadlines, with official links.',
};

// G16 (2026-12-09, docs/research/Funding-Finder-Study.md). The catalog lives
// in the backend (Services/FundingCatalog.cs), so this page, the profile
// match and the reminder job read the same entries. no-store: rendered per
// request, so the build never needs the backend; the list is in memory there.
async function loadFunding(): Promise<FundingListResponse | null> {
  try {
    const response = await fetch(`${API_BASE_URL}/funding`, { cache: 'no-store' });
    return response.ok ? ((await response.json()) as FundingListResponse) : null;
  } catch {
    return null;
  }
}

export default async function FundingPage() {
  const data = await loadFunding();

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <SiteNav />
      <section className="mx-auto w-full max-w-3xl space-y-8 px-4 py-12 sm:px-6">
        <header>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-emerald-700">Funding finder</p>
          <h1 className="mt-2 text-3xl font-bold text-slate-900">Scholarships and funding for Egyptians in Germany</h1>
          <p className="mt-3 text-sm leading-6 text-slate-600">
            Scholarships and free public programmes that people from Egypt can use for a degree, a doctorate or an
            Ausbildung in Germany. Every entry links to the official page, which has the full criteria.
          </p>
        </header>

        <section aria-labelledby="funding-first" className="rounded-2xl border border-slate-200 bg-white p-5 text-sm leading-6 text-slate-700">
          <h2 id="funding-first" className="font-semibold text-slate-950">
            Good to know first
          </h2>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            <li>
              Most scholarships start at Master&apos;s level. DAAD&apos;s current list for Egypt has no scholarship for a
              full Bachelor&apos;s degree, only summer courses.
            </li>
            <li>Many foundations ask for B2 German, and several only accept students already admitted in Germany.</li>
            <li>
              For an Ausbildung, the help comes from programmes rather than scholarships, and some of it only starts
              after you arrive.
            </li>
            <li>
              Being listed here doesn&apos;t mean you will get it: each provider sets its own criteria and decides.
            </li>
          </ul>
        </section>

        {data ? (
          <FundingFinder options={data.options} />
        ) : (
          <p className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
            The list couldn&apos;t be loaded just now. Please try again in a moment.
          </p>
        )}

        <p className="text-xs leading-5 text-slate-500">
          General information from the providers&apos; official pages, checked {data?.checked ?? 'December 2026'}. Amounts
          and deadlines change, so always check the official page before you apply. Looking for free advice instead?
          See{' '}
          <Link href="/free-help" className="text-emerald-700 underline underline-offset-2">
            official help and scam warning signs
          </Link>
          .
        </p>
      </section>
      <SiteFooter />
    </main>
  );
}
