import { CheckCircle2, Medal } from 'lucide-react';
import { SiteFooter } from '@/components/site-footer';
import { SiteNav } from '@/components/site-nav';
import { BackToMatchesLink } from '@/components/back-to-matches-link';
import { PlanComparison, PlansFaq } from '@/components/plans-info';
import { TierBadge } from '@/components/tier-badge';
import { CardDeclinedNote, EgpAmount, EgpNote } from '@/components/payment-help';
import type { Lang } from '@/lib/i18n';
import { PLAN_PAGE_COMMON, TIER1_PAGE } from '@/lib/i18n/messages/plan-pages';
import { TIER1_PRICE_EUR, getTier1PaymentLink, isTier1PurchaseEnabled } from '@/lib/tier-pricing';

function UnlockButton({ tone, lang }: { tone: 'dark' | 'light'; lang: Lang }) {
  if (!isTier1PurchaseEnabled()) {
    return <p className="text-sm text-slate-500">{PLAN_PAGE_COMMON[lang].paymentNotSetUp}</p>;
  }
  return (
    <>
      <a
        href={getTier1PaymentLink()}
        className="inline-flex h-11 items-center justify-center rounded-full bg-emerald-500 px-6 text-sm font-semibold text-slate-950 transition hover:bg-emerald-600"
      >
        {TIER1_PAGE[lang].cta(TIER1_PRICE_EUR)}
      </a>
      <CardDeclinedNote tone={tone} className="mt-2" lang={lang} />
    </>
  );
}

// The Tier 1 destination for the compact card's "Read more" button
// (round 4 of the /matches tier-card redesign — see docs/engineering/architecture/README.md).
// Deliberately a plain, publicly-viewable page (no sign-in required), same
// as /#services — the real purchase still happens via the same static
// Stripe Payment Link it always has, just linked to from here instead of
// directly from the compact card. Rendered by /plans/tier-1 and
// /ar/plans/tier-1.
export function Tier1Plan({ lang }: { lang: Lang }) {
  const c = PLAN_PAGE_COMMON[lang];
  const m = TIER1_PAGE[lang];
  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <SiteNav lang={lang} />
      <section className="mx-auto w-full max-w-3xl px-4 py-12 sm:px-6">
        <BackToMatchesLink lang={lang} />
        <div className="overflow-hidden rounded-3xl bg-white shadow-sm">
          <div className="bg-linear-to-br from-amber-800 to-amber-700 px-6 pt-10 pb-14 sm:px-10">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-100">{m.eyebrow}</p>
            <h1 className="mt-2 text-3xl font-bold text-white">{m.title}</h1>
            <p className="mt-2 text-xl font-semibold text-amber-100">
              {c.perMonth(TIER1_PRICE_EUR)}
              <EgpAmount eur={TIER1_PRICE_EUR} lang={lang} className="ms-2 text-sm font-normal text-amber-100/80" />
            </p>
            <EgpNote tone="dark" lang={lang} className="mt-1 max-w-md" />
            <div className="mt-6">
              <UnlockButton tone="dark" lang={lang} />
            </div>
          </div>

          <div className="space-y-10 px-6 pt-0 pb-10 sm:px-10">
            <TierBadge icon={Medal} variant="bronze" size="lg" />
            <section>
              <h2 className="text-lg font-bold text-slate-900">{c.whatYouGet}</h2>
              <ul className="mt-3 space-y-2 text-sm leading-6 text-slate-600">
                {m.bullets.map((bullet) => (
                  <li key={bullet} className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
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
              <p className="mt-3 text-sm leading-7 text-slate-600">{m.how(TIER1_PRICE_EUR)}</p>
            </section>

            <section>
              <h2 className="text-lg font-bold text-slate-900">{m.sourcesTitle}</h2>
              <p className="mt-3 text-sm leading-7 text-slate-600">{m.sources}</p>
            </section>

            <section>
              <h2 className="text-lg font-bold text-slate-900">{c.whatThisIsnt}</h2>
              <p className="mt-3 text-sm leading-7 text-slate-600">{m.isnt}</p>
            </section>

            <PlanComparison highlight="Bronze" lang={lang} />

            <PlansFaq lang={lang} />

            {/* Repeats the hero's CTA down here (found live 2026-11-09,
              matching /plans/tier-3's existing pattern) — without it, a
              reader who's scrolled through all four sections has to scroll
              back up to actually buy. */}
            <div className="border-t border-slate-100 pt-8 text-center">
              <p className="text-sm text-slate-600">{m.ready}</p>
              <div className="mt-4">
                <UnlockButton tone="light" lang={lang} />
              </div>
            </div>
          </div>
        </div>
      </section>
      <SiteFooter lang={lang} />
    </main>
  );
}
