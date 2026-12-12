import type { Metadata } from 'next';
import { CheckCircle2, Medal } from 'lucide-react';
import { SiteFooter } from '@/components/site-footer';
import { SiteNav } from '@/components/site-nav';
import { BackToMatchesLink } from '@/components/back-to-matches-link';
import { PlanComparison, PlansFaq } from '@/components/plans-info';
import { TierBadge } from '@/components/tier-badge';
import { CardDeclinedNote, EgpAmount, EgpNote } from '@/components/payment-help';
import { TIER1_PRICE_EUR, getTier1PaymentLink, isTier1PurchaseEnabled } from '@/lib/tier-pricing';

export const metadata: Metadata = {
  alternates: { canonical: '/plans/tier-1' },
  title: 'Bronze — every match, checked against your profile',
  description:
    `Bronze, €${TIER1_PRICE_EUR}/month: every Ausbildung and university match for your profile, each checked against the programme's stated requirements and reviewed by a person.`,
};

function UnlockButton({ tone }: { tone: 'dark' | 'light' }) {
  if (!isTier1PurchaseEnabled()) {
    return (
      <p className="text-sm text-slate-500">
        Payment isn&apos;t set up yet for this account — contact us via Messages.
      </p>
    );
  }
  return (
    <>
      <a
        href={getTier1PaymentLink()}
        className="inline-flex h-11 items-center justify-center rounded-full bg-emerald-500 px-6 text-sm font-semibold text-slate-950 transition hover:bg-emerald-600"
      >
        Get Bronze — €{TIER1_PRICE_EUR}/month
      </a>
      <CardDeclinedNote tone={tone} className="mt-2" />
    </>
  );
}

// The Tier 1 destination for the compact card's "Read more" button
// (round 4 of the /matches tier-card redesign — see docs/engineering/architecture/README.md).
// Deliberately a plain, publicly-viewable page (no sign-in required), same
// as /#services — the real purchase still happens via the same static
// Stripe Payment Link it always has, just linked to from here instead of
// directly from the compact card.
export default function Tier1PlanPage() {
  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <SiteNav />
      <section className="mx-auto w-full max-w-3xl px-4 py-12 sm:px-6">
        <BackToMatchesLink />
        <div className="overflow-hidden rounded-3xl bg-white shadow-sm">
          <div className="bg-linear-to-br from-amber-800 to-amber-700 px-6 pt-10 pb-14 sm:px-10">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-100">Bronze — Tier 1</p>
            <h1 className="mt-2 text-3xl font-bold text-white">Every match, checked against your profile</h1>
            <p className="mt-2 text-xl font-semibold text-amber-100">
              €{TIER1_PRICE_EUR}/month
              <EgpAmount eur={TIER1_PRICE_EUR} className="ml-2 text-sm font-normal text-amber-100/80" />
            </p>
            <EgpNote tone="dark" className="mt-1 max-w-md" />
            <div className="mt-6">
              <UnlockButton tone="dark" />
            </div>
          </div>

          <div className="space-y-10 px-6 pt-0 pb-10 sm:px-10">
            <TierBadge icon={Medal} variant="bronze" size="lg" />
            <section>
              <h2 className="text-lg font-bold text-slate-900">What you get</h2>
              <ul className="mt-3 space-y-2 text-sm leading-6 text-slate-600">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
                  <span>Every Ausbildung and university match for your profile, not just one, with the closest fits first.</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
                  <span>
                    Each one checked against your profile: field, education, German and English level,
                    language certificate, start date, location, and pay or tuition. You see what&apos;s
                    met and what isn&apos;t yet.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
                  <span>Every listing reviewed by a person before it&apos;s shown to you.</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
                  <span>A weekly message when new matches are approved for you, with their details.</span>
                </li>
              </ul>
            </section>

            <section>
              <h2 className="text-lg font-bold text-slate-900">Why it matters</h2>
              <p className="mt-3 text-sm leading-7 text-slate-600">
                The public job boards list tens of thousands of training places. Finding the few that
                fit your field, education, German level and plans, and checking each one against what
                it asks for, is the slow part. Bronze does that work for you, and keeps doing it as new
                listings are approved.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-bold text-slate-900">How it works</h2>
              <p className="mt-3 text-sm leading-7 text-slate-600">
                €{TIER1_PRICE_EUR} opens every match on your account immediately — no waiting —
                for one month. It&apos;s not an auto-renewing subscription: we&apos;ll
                remind you before access runs out, and it&apos;s a single click to keep it going.
                Alongside each match, you&apos;ll see exactly how your profile compares to that
                program&apos;s own stated requirements.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-bold text-slate-900">Where the listings come from</h2>
              <p className="mt-3 text-sm leading-7 text-slate-600">
                Ausbildung places come from the Bundesagentur für Arbeit&apos;s public job board, and
                university programmes from the universities&apos; own pages. You can search those
                yourself for free. What Bronze adds is the matching to your profile, the check against
                each listing&apos;s requirements, and a person reviewing every listing first.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-bold text-slate-900">What this isn&apos;t</h2>
              <p className="mt-3 text-sm leading-7 text-slate-600">
                This is a program-fit review — how your profile compares to what each program states
                it needs — not legal or immigration advice, and not an assessment of your visa or
                residence-permit eligibility. Any question that touches that gets referred to a
                licensed immigration lawyer, not answered in-house.
              </p>
            </section>

            <PlanComparison highlight="Bronze" />

            <PlansFaq />

            {/* Repeats the hero's CTA down here (found live 2026-11-09,
              matching /plans/tier-3's existing pattern) — without it, a
              reader who's scrolled through all four sections has to scroll
              back up to actually buy. */}
            <div className="border-t border-slate-100 pt-8 text-center">
              <p className="text-sm text-slate-600">Ready to see every match, checked against your profile?</p>
              <div className="mt-4">
                <UnlockButton tone="light" />
              </div>
            </div>
          </div>
        </div>
      </section>
      <SiteFooter />
    </main>
  );
}
