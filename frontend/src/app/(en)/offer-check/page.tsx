import type { Metadata } from 'next';
import { OfferCheck } from '@/components/offer-check';
import { SiteFooter } from '@/components/site-footer';
import { SiteNav } from '@/components/site-nav';

export const metadata: Metadata = {
  alternates: { canonical: '/offer-check' },
  title: 'Is this offer real? Check for warning signs',
  description:
    'Answer a few questions about a job, Ausbildung or agency offer to see which official scam warning signs it shows. Nothing you type leaves your device.',
};

// G13 (2026-12-09). Server page for SEO; the check itself is the client
// component in src/components/offer-check.tsx.
export default function OfferCheckPage() {
  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <SiteNav />
      <section className="mx-auto w-full max-w-3xl space-y-6 px-4 py-12 sm:px-6">
        <header>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-emerald-700">Before you pay anyone</p>
          <h1 className="mt-2 text-3xl font-bold text-slate-900">Is this offer real?</h1>
          <p className="mt-3 text-sm leading-6 text-slate-600">
            Got a job offer, an Ausbildung place or an agency asking you to pay? Answer the questions below to see
            which official warning signs it shows. This check can&apos;t say whether an offer is real or fake, and it
            says nothing about any company: it only compares your answers with what official sources call warning
            signs.
          </p>
        </header>
        <OfferCheck />
        <p className="text-xs leading-5 text-slate-500">
          General information, checked December 2026. It isn&apos;t legal advice: for a question about your own
          contract or visa, ask the embassy or a licensed lawyer.
        </p>
      </section>
      <SiteFooter />
    </main>
  );
}
