import { CheckCircle2, Crown } from 'lucide-react';
import { SiteFooter } from '@/components/site-footer';
import { SiteNav } from '@/components/site-nav';
import { BackToMatchesLink } from '@/components/back-to-matches-link';
import { PlanComparison, PlansFaq } from '@/components/plans-info';
import { Tier3RequestCard } from '@/components/tier3-request';
import { TierBadge } from '@/components/tier-badge';
import type { Lang } from '@/lib/i18n';
import { PLAN_PAGE_COMMON, TIER3_PAGE } from '@/lib/i18n/messages/plan-pages';
import { GOLD_PAYMENTS_ENABLED, TIER3_FULL_MONTHLY_EUR, TIER3_UNIVERSITY_SUCCESS_FEE_EUR } from '@/lib/tier-pricing';

// The Tier 3 destination for the compact card's "Read more" button
// (round 4 of the /matches tier-card redesign — see docs/engineering/architecture/README.md).
// Unlike Tier 1/2, the real CTA here isn't a static link — it's the
// existing, full (non-compact) Tier3RequestCard, already stateful
// (self-fetches the case, correctly shows request/signing/payment/status).
// Reusing it here means zero new request/payment logic for this page, just
// a different placement. effectiveTier="Free" is a safe static default for
// an anonymous/public page view — the prop only matters for one edge case
// (an already-Tier3 user with no case on record), which doesn't change
// behavior in any way that's harmful here. Rendered by /plans/tier-3 and
// /ar/plans/tier-3.
export function Tier3Plan({ lang }: { lang: Lang }) {
  const c = PLAN_PAGE_COMMON[lang];
  const m = TIER3_PAGE[lang];
  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <SiteNav lang={lang} />
      <section className="mx-auto w-full max-w-3xl px-4 py-12 sm:px-6">
        <BackToMatchesLink lang={lang} />
        <div className="overflow-hidden rounded-3xl bg-white shadow-sm">
          <div className="bg-linear-to-br from-yellow-600 to-yellow-500 px-6 pt-10 pb-14 sm:px-10">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-yellow-100">{m.eyebrow}</p>
            <h1 className="mt-2 text-3xl font-bold text-white">{m.title}</h1>
            {GOLD_PAYMENTS_ENABLED ? (
              <>
                <p className="mt-2 text-xl font-semibold text-yellow-100">{c.perMonth(TIER3_FULL_MONTHLY_EUR)}</p>
                <p className="mt-1 text-sm text-yellow-100/80">{m.successFeeLine(TIER3_UNIVERSITY_SUCCESS_FEE_EUR)}</p>
              </>
            ) : (
              <>
                <p className="mt-2 text-xl font-semibold text-yellow-100">{m.byRequest}</p>
                <p className="mt-1 text-sm text-yellow-100/80">
                  {m.notOpen(TIER3_FULL_MONTHLY_EUR, TIER3_UNIVERSITY_SUCCESS_FEE_EUR.toLocaleString('en'))}
                </p>
              </>
            )}
          </div>

          <div className="space-y-10 px-6 pt-0 pb-10 sm:px-10">
            <TierBadge icon={Crown} variant="gold" size="lg" />
            <section>
              <h2 className="text-lg font-bold text-slate-900">{c.whatYouGet}</h2>
              <ul className="mt-3 space-y-2 text-sm leading-6 text-slate-600">
                {m.bullets.map((bullet) => (
                  <li key={bullet} className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-yellow-700" />
                    <span>{bullet}</span>
                  </li>
                ))}
              </ul>
            </section>

            <section>
              <h2 className="text-lg font-bold text-slate-900">{c.whyItMatters}</h2>
              <p className="mt-3 text-sm leading-7 text-slate-600">{m.why}</p>
            </section>

            <section>
              <h2 className="text-lg font-bold text-slate-900">{c.howItWorks}</h2>
              <p className="mt-3 text-sm leading-7 text-slate-600">
                {GOLD_PAYMENTS_ENABLED ? m.howPaid(TIER3_UNIVERSITY_SUCCESS_FEE_EUR) : m.howOnRequest}
              </p>
            </section>

            <section>
              <h2 className="text-lg font-bold text-slate-900">{c.whatThisIsnt}</h2>
              <p className="mt-3 text-sm leading-7 text-slate-600">{m.isnt}</p>
            </section>

            <PlanComparison highlight="Gold" lang={lang} />

            <PlansFaq lang={lang} />

            <div className="border-t border-slate-100 pt-8">
              <Tier3RequestCard effectiveTier="Free" lang={lang} />
            </div>
          </div>
        </div>
      </section>
      <SiteFooter lang={lang} />
    </main>
  );
}
