import type { Metadata } from 'next';
import { CheckCircle2, Crown } from 'lucide-react';
import { SiteFooter } from '@/components/site-footer';
import { SiteNav } from '@/components/site-nav';
import { BackToMatchesLink } from '@/components/back-to-matches-link';
import { PlanComparison, PlansFaq } from '@/components/plans-info';
import { Tier3RequestCard } from '@/components/tier3-request';
import { TierBadge } from '@/components/tier-badge';
import { GOLD_PAYMENTS_ENABLED, TIER3_FULL_MONTHLY_EUR, TIER3_UNIVERSITY_SUCCESS_FEE_EUR } from '@/lib/tier-pricing';

export const metadata: Metadata = {
  alternates: { canonical: '/plans/tier-3' },
  title: 'Gold — full application help',
  description:
    "Gold: full help with completing and submitting your applications, under a signed agreement, with ongoing case support.",
};

// The Tier 3 destination for the compact card's "Read more" button
// (round 4 of the /matches tier-card redesign — see docs/engineering/architecture/README.md).
// Unlike Tier 1/2, the real CTA here isn't a static link — it's the
// existing, full (non-compact) Tier3RequestCard, already stateful
// (self-fetches the case, correctly shows request/signing/payment/status).
// Reusing it here means zero new request/payment logic for this page, just
// a different placement. effectiveTier="Free" is a safe static default for
// an anonymous/public page view — the prop only matters for one edge case
// (an already-Tier3 user with no case on record), which doesn't change
// behavior in any way that's harmful here.
export default function Tier3PlanPage() {
  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <SiteNav />
      <section className="mx-auto w-full max-w-3xl px-4 py-12 sm:px-6">
        <BackToMatchesLink />
        <div className="overflow-hidden rounded-3xl bg-white shadow-sm">
          <div className="bg-linear-to-br from-yellow-600 to-yellow-500 px-6 pt-10 pb-14 sm:px-10">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-yellow-100">Gold — Tier 3</p>
            <h1 className="mt-2 text-3xl font-bold text-white">Get full-service help</h1>
            {GOLD_PAYMENTS_ENABLED ? (
              <>
                <p className="mt-2 text-xl font-semibold text-yellow-100">€{TIER3_FULL_MONTHLY_EUR}/month</p>
                <p className="mt-1 text-sm text-yellow-100/80">
                  University applications also include a €{TIER3_UNIVERSITY_SUCCESS_FEE_EUR} fee on actual
                  enrollment. Ausbildung applications have no success fee.
                </p>
              </>
            ) : (
              <>
                <p className="mt-2 text-xl font-semibold text-yellow-100">By request</p>
                <p className="mt-1 text-sm text-yellow-100/80">
                  Gold isn&apos;t open for payment yet. Request a call and we&apos;ll talk through your
                  situation. Planned price once it opens: €{TIER3_FULL_MONTHLY_EUR}/month (plus a
                  €{TIER3_UNIVERSITY_SUCCESS_FEE_EUR.toLocaleString('en')} fee on actual enrollment, university applications only).
                </p>
              </>
            )}
          </div>

          <div className="space-y-10 px-6 pt-0 pb-10 sm:px-10">
            <TierBadge icon={Crown} variant="gold" size="lg" />
            <section>
              <h2 className="text-lg font-bold text-slate-900">What you get</h2>
              <ul className="mt-3 space-y-2 text-sm leading-6 text-slate-600">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-yellow-700" />
                  <span>We help you complete and submit your application, start to finish.</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-yellow-700" />
                  <span>A real conversation first, under a signed agreement — nothing starts without it.</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-yellow-700" />
                  <span>Ongoing support throughout your case, start to resolution.</span>
                </li>
              </ul>
            </section>

            <section>
              <h2 className="text-lg font-bold text-slate-900">Why it matters</h2>
              <p className="mt-3 text-sm leading-7 text-slate-600">
                Some situations genuinely call for more than guidance — someone to actually carry the
                logistics: organizing documents, preparing materials, corresponding with the
                institution or employer about your specific application. That&apos;s a real commitment
                of time most people juggling a job, a move, or limited familiarity with German
                bureaucracy don&apos;t have spare. This tier exists for exactly that — not because the
                outcome changes, but because the process itself becomes someone else&apos;s job instead
                of yours.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-bold text-slate-900">How it works</h2>
              {GOLD_PAYMENTS_ENABLED ? (
                <p className="mt-3 text-sm leading-7 text-slate-600">
                  Request full-service help, and we schedule a real conversation first — no payment, no
                  commitment yet. If it&apos;s a good fit, you&apos;ll receive a signed agreement covering
                  exactly what&apos;s included and what it costs (the first month&apos;s fee accounts for
                  any Tier 1/2 payment you&apos;ve already made — you never pay twice for the same thing),
                  billed monthly for as long as your case stays active, and once that&apos;s signed and the
                  first month is paid, we get to work on your case. For university applications, a €
                  {TIER3_UNIVERSITY_SUCCESS_FEE_EUR} success fee is also due once you actually enroll — not
                  on a mere offer. Ausbildung applications have no success fee at all: submitting your
                  application and corresponding with the employer under your signed authorization is
                  included in the monthly fee, at no extra cost.
                </p>
                ) : (
                <p className="mt-3 text-sm leading-7 text-slate-600">
                  Request a call below, and we&apos;ll reach out to schedule a real conversation — no
                  payment and no commitment. We talk through your situation and what kind of help would
                  fit it. Gold isn&apos;t open for payment yet, so nothing is charged. Once it opens, paid
                  help would only ever start under a signed agreement that sets out exactly what&apos;s
                  included and what it costs.
                </p>
              )}
            </section>

            <section>
              <h2 className="text-lg font-bold text-slate-900">What this isn&apos;t</h2>
              <p className="mt-3 text-sm leading-7 text-slate-600">
                No outcome is ever guaranteed — we make a genuine, good-faith effort, but the decision
                always belongs to the institution or employer, never to us. Not legal or immigration
                advice; visa/residence-permit questions go to a licensed immigration lawyer, same as
                every other tier.
              </p>
            </section>

            <PlanComparison highlight="Gold" />

            <PlansFaq />

            <div className="border-t border-slate-100 pt-8">
              <Tier3RequestCard effectiveTier="Free" />
            </div>
          </div>
        </div>
      </section>
      <SiteFooter />
    </main>
  );
}
