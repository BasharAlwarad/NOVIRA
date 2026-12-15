'use client';

import { useEffect, useState } from 'react';
import { Award, CheckCircle2 } from 'lucide-react';
import { SiteFooter } from '@/components/site-footer';
import { SiteNav } from '@/components/site-nav';
import { BackToMatchesLink } from '@/components/back-to-matches-link';
import { PlanComparison, PlansFaq } from '@/components/plans-info';
import { fetchMyAccount } from '@/lib/api/account';
import { TierBadge } from '@/components/tier-badge';
import { CardDeclinedNote, EgpAmount, EgpNote } from '@/components/payment-help';
import type { Lang } from '@/lib/i18n';
import { PLAN_PAGE_COMMON, TIER2_PAGE } from '@/lib/i18n/messages/plan-pages';
import {
  getTier2PaymentLink,
  getTier2PriceEur,
  isTier2PurchaseEnabled,
  TIER1_PRICE_EUR,
  TIER2_PRICE_EUR,
  tier2HasCarryUpDiscount,
} from '@/lib/tier-pricing';
import type { EffectiveTier } from '@/lib/contracts/account';

// Round 6: this page used to render a static price/link (TIER2_PRICE_EUR,
// getTier2PaymentLink() with no args) since it was a plain, session-unaware
// public page. Tier2's new carry-up discount (€35 instead of €40, cut
// 2026-11-12 — docs/product/Monetization-Strategy.md §4.2c — for a
// user who already paid Tier1) needs to know the viewer's effectiveTier, so
// this block self-fetches the account the same way Tier3RequestCard
// already does (tier3-request.tsx) rather than making the whole page a
// server-side, session-gated route — a signed-out or not-yet-loaded visitor
// just sees the full, undiscounted price/link, never a broken state.
// `variant` added 2026-11-09 so this can also render as the page's bottom
// CTA (matching /plans/tier-3's existing repeated-CTA pattern) without its
// price text staying white-on-white against that section's light
// background — 'hero' (default) keeps the original dark-hero styling.
function PriceAndUnlockButton({ variant = 'hero', lang }: { variant?: 'hero' | 'footer'; lang: Lang }) {
  const [effectiveTier, setEffectiveTier] = useState<EffectiveTier>('Free');
  const c = PLAN_PAGE_COMMON[lang];
  const m = TIER2_PAGE[lang];

  useEffect(() => {
    fetchMyAccount()
      .then((account) => setEffectiveTier(account.effectiveTier))
      .catch(() => {
        // Signed out, or any fetch failure — stays at the 'Free' default,
        // which is exactly the correct (undiscounted) price/link for an
        // anonymous visitor anyway.
      });
  }, []);

  const priceEur = getTier2PriceEur(effectiveTier);
  const hasDiscount = tier2HasCarryUpDiscount(effectiveTier);
  const mutedTextClass = variant === 'hero' ? 'text-slate-300' : 'text-slate-500';

  return (
    <>
      <p className={`mt-2 text-xl font-semibold ${variant === 'hero' ? 'text-slate-100' : 'text-slate-600'}`}>
        {hasDiscount && (
          <span className={`me-2 text-base font-normal line-through ${mutedTextClass}`}>
            {c.perMonth(TIER2_PRICE_EUR)}
          </span>
        )}
        {c.perMonth(priceEur)}
        <EgpAmount eur={priceEur} lang={lang} className={`ms-2 text-sm font-normal ${mutedTextClass}`} />
      </p>
      {variant === 'hero' && <EgpNote tone="dark" lang={lang} className="mt-1 max-w-md" />}
      {/* Stated explicitly as its own line (found live 2026-11-09, tier-
        journey study) — a bare lower number next to a full-price line is
        exactly the kind of thing that reads as "did I get overcharged?"
        without this sentence. Pattern: docs/product/Monetization-Strategy.md §4.2b's
        carry-up-credit research. */}
      {hasDiscount && <p className={`mt-1 text-xs ${mutedTextClass}`}>{m.credit(TIER1_PRICE_EUR)}</p>}
      <div className="mt-6">
        {isTier2PurchaseEnabled() ? (
          <>
            <a
              href={getTier2PaymentLink(effectiveTier)}
              className="inline-flex h-11 items-center justify-center rounded-full bg-emerald-500 px-6 text-sm font-semibold text-slate-950 transition hover:bg-emerald-600"
            >
              {m.cta(priceEur)}
            </a>
            <CardDeclinedNote tone={variant === 'hero' ? 'dark' : 'light'} lang={lang} className="mt-2" />
          </>
        ) : (
          <p className="text-sm text-slate-500">{c.paymentNotSetUp}</p>
        )}
      </div>
    </>
  );
}

// The Tier 2 destination for the compact card's "Read more" button
// (round 4 of the /matches tier-card redesign — see docs/engineering/architecture/README.md).
// Rendered by /plans/tier-2 and /ar/plans/tier-2.
export function Tier2Plan({ lang }: { lang: Lang }) {
  const c = PLAN_PAGE_COMMON[lang];
  const m = TIER2_PAGE[lang];
  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <SiteNav lang={lang} />
      <section className="mx-auto w-full max-w-3xl px-4 py-12 sm:px-6">
        <BackToMatchesLink lang={lang} />
        <div className="overflow-hidden rounded-3xl bg-white shadow-sm">
          <div className="bg-linear-to-br from-slate-600 to-slate-500 px-6 pt-10 pb-14 sm:px-10">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-100">{m.eyebrow}</p>
            <h1 className="mt-2 text-3xl font-bold text-white">{m.title}</h1>
            <PriceAndUnlockButton lang={lang} />
          </div>

          <div className="space-y-10 px-6 pt-0 pb-10 sm:px-10">
            <TierBadge icon={Award} variant="silver" size="lg" />
            <section>
              <h2 className="text-lg font-bold text-slate-900">{c.whatYouGet}</h2>
              <ul className="mt-3 space-y-2 text-sm leading-6 text-slate-600">
                {m.bullets.map((bullet) => (
                  <li key={bullet} className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" />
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
              <p className="mt-3 text-sm leading-7 text-slate-600">{m.how}</p>
            </section>

            <section>
              <h2 className="text-lg font-bold text-slate-900">{c.whatThisIsnt}</h2>
              <p className="mt-3 text-sm leading-7 text-slate-600">{m.isnt}</p>
            </section>

            <PlanComparison highlight="Silver" lang={lang} />

            <PlansFaq lang={lang} />

            {/* Repeats the hero's CTA down here (found live 2026-11-09,
              matching /plans/tier-3's existing pattern) — same reasoning as
              /plans/tier-1's own copy of this block. */}
            <div className="border-t border-slate-100 pt-8 text-center">
              <p className="text-sm text-slate-600">{m.ready}</p>
              <PriceAndUnlockButton variant="footer" lang={lang} />
            </div>
          </div>
        </div>
      </section>
      <SiteFooter lang={lang} />
    </main>
  );
}
