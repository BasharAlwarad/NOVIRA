import { cookies } from 'next/headers';
import Link from 'next/link';
import { Hero } from '@/components/hero';
import { SiteFooter } from '@/components/site-footer';
import { JsonLd } from '@/components/json-ld';
import { SiteNav } from '@/components/site-nav';
import { PlanComparison, PlansFaq } from '@/components/plans-info';
import { EgpNote } from '@/components/payment-help';
import { TierCard, bulletsFor } from '@/components/tier-card';
import { FIELD_PAGE_LINKS } from '@/lib/field-pages';
import { GUIDES, GUIDES_INDEX } from '@/lib/guides';
import { organizationJsonLd } from '@/lib/structured-data';
import { SESSION_COOKIE_NAME } from '@/lib/session-cookie';
import type { Lang } from '@/lib/i18n';
import { leadsToEnglish, localizedHref } from '@/lib/i18n';
import { HOME_MESSAGES } from '@/lib/i18n/messages/home';
import { ARABIC_LINK_TEXT, FOOTER_MESSAGES } from '@/lib/i18n/messages/chrome';
import { PLANS_MESSAGES } from '@/lib/i18n/messages/plans';
import {
  GOLD_PAYMENTS_ENABLED,
  TIER1_PRICE_EUR,
  TIER2_PRICE_EUR,
  TIER3_FULL_MONTHLY_EUR,
} from '@/lib/tier-pricing';

// Added 2026-11-01 — the founder noticed the homepage was thin right after
// the cards, straight into the footer. Describes the real flow step by
// step rather than adding a stats/testimonial section, which would need
// real numbers or real quotes NOVIRA doesn't have yet (same anti-
// fabrication discipline OpportunityCounts.tsx follows — no invented
// numbers). Checked against novira-legal-check before writing: the
// eligibility-requirement breakdown in step 2 is scoped to university and
// Ausbildung only (it doesn't cover employment — see
// docs/engineering/studies/Matching-Algorithm-Study.md §7), so this copy is careful to attach that
// breakdown to those two paths specifically rather than implying it's the
// same for all three; step 4 mirrors Tier 3's own established wording
// ("help...complete and submit," under a signed agreement — never "on your
// behalf," see tier3-request.tsx and docs/legal/Legal.md §3).
// The steps' text: lib/i18n/messages/home.ts (howItWorks.steps).

// Rewritten 2026-10-04 (point 1 of the UI/UX hardening pass) — describes
// the real tier funnel, and doubles as the "what do I get at each level"
// explainer the nav's tier badge links to (/#services).
//
// Shown to every visitor since 2026-12-06 (docs/product/App-Review.md A1, founder's
// decision D1), reversing the 2026-11-01 redirect that sent anyone
// without a profile straight to /assessment — first-time visitors landed
// on a 14-question form with no idea what NOVIRA is. Server-rendered so
// search engines and link previews see the real content (the old version
// rendered nothing until a browser-side /auth/me call came back).
// Signed-in users with a profile get "See my matches" as the main button.
const API_BASE_URL = process.env.API_BASE_URL ?? 'http://localhost:5080';

async function hasSavedProfile(): Promise<boolean> {
  const sessionToken = (await cookies()).get(SESSION_COOKIE_NAME)?.value;
  if (!sessionToken) return false;
  try {
    const response = await fetch(`${API_BASE_URL}/auth/me`, {
      headers: { 'X-Session-Token': sessionToken },
      cache: 'no-store',
    });
    if (!response.ok) return false;
    const me = (await response.json()) as { hasProfile?: boolean };
    return me.hasProfile === true;
  } catch {
    // Backend unreachable: still show the page, as for a new visitor.
    return false;
  }
}

// The home page in either language: app/(en)/page.tsx (lang "en") and
// app/(ar)/ar/page.tsx (lang "ar") render it (§1.7 stage A). Links go to the
// Arabic page where one exists (localizedHref), otherwise to the English one.
export async function HomePage({ lang }: { lang: Lang }) {
  const hasProfile = await hasSavedProfile();
  const m = HOME_MESSAGES[lang];
  const plans = PLANS_MESSAGES[lang];
  const bullets = bulletsFor(lang);
  const href = (path: string) => localizedHref(path, lang);
  // Guide and field links: Arabic titles on Arabic pages, marked "(English)"
  // while the page itself is English only (translated in stage C).
  const linkText = (link: { path: string; title: string; summary: string }) =>
    lang === 'ar' ? (ARABIC_LINK_TEXT[link.path] ?? link) : link;

  return (
    <main
      id="top"
      className="min-h-screen bg-[radial-gradient(circle_at_top,rgba(16,185,129,0.18),transparent_40%),linear-gradient(180deg,#0f172a_0%,#111827_50%,#f8fafc_50%,#f8fafc_100%)] text-slate-900"
    >
      <JsonLd data={organizationJsonLd()} />
      <SiteNav lang={lang} />
      <section className="mx-auto flex w-full max-w-7xl flex-col px-4 py-6 sm:px-6 lg:px-8">
          <Hero hasProfile={hasProfile} lang={lang} />

          <section
            id="services"
            className="mt-6 grid gap-4 rounded-4xl border border-slate-200 bg-white px-6 py-6 shadow-xl shadow-slate-200/60 sm:grid-cols-2 lg:grid-cols-4"
          >
            {/* Round 18 dropped each card's own heading (duplicated the header
                band/bullets, the single biggest height cost). Round 21+
                (2026-10-31) moved the card markup itself into the shared
                TierCard component (tier-card.tsx) — this and the compact
                upsell cards on /matches and /account (tier-upgrade-options.tsx,
                tier3-request.tsx) now render the same component, so they can't
                drift apart the way three hand-maintained copies eventually
                did. */}
            <TierCard
              variant="free"
              bullets={bullets.free}
              href={href('/assessment')}
              ctaLabel={m.startFreeAssessment}
              lang={lang}
            />
            <TierCard
              variant="bronze"
              price={plans.perMonth(TIER1_PRICE_EUR)}
              priceEgpEur={TIER1_PRICE_EUR}
              bullets={bullets.bronze}
              href={href('/plans/tier-1')}
              lang={lang}
            />
            <TierCard
              variant="silver"
              price={plans.perMonth(TIER2_PRICE_EUR)}
              priceEgpEur={TIER2_PRICE_EUR}
              bullets={bullets.silver}
              href={href('/plans/tier-2')}
              lang={lang}
            />
            {/* Just the recurring monthly fee here, matching Bronze/Silver's
                bare-price style — the University-only success fee (and
                Ausbildung's free-mediation counterpart) needs more room than
                this compact card has to explain honestly, so that detail
                lives on /plans/tier-3 instead of being compressed into one
                misleading combined figure here. */}
            <TierCard
              variant="gold"
              price={GOLD_PAYMENTS_ENABLED ? plans.perMonth(TIER3_FULL_MONTHLY_EUR) : plans.goldOnRequest}
              priceEgpEur={GOLD_PAYMENTS_ENABLED ? TIER3_FULL_MONTHLY_EUR : undefined}
              bullets={bullets.gold}
              href={href('/plans/tier-3')}
              lang={lang}
            />
            <EgpNote className="sm:col-span-2 lg:col-span-4" lang={lang} />
          </section>

          <section className="mt-12">
            <h2 className="text-center text-2xl font-semibold text-slate-950 sm:text-3xl">{m.howItWorks.title}</h2>
            <p className="mx-auto mt-2 max-w-xl text-center text-sm text-slate-600">
              {m.howItWorks.intro}
            </p>
            <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {m.howItWorks.steps.map((step, index) => (
                <div key={step.title} className="rounded-3xl border border-slate-200 bg-white p-5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-full bg-emerald-500 text-sm font-bold text-slate-950">
                    {index + 1}
                  </div>
                  <h3 className="mt-4 text-sm font-semibold text-slate-900">{step.title}</h3>
                  <p className="mt-1.5 text-sm leading-6 text-slate-600">{step.description}</p>
                </div>
              ))}
            </div>
          </section>

          <section className="mx-auto mt-12 w-full max-w-3xl rounded-3xl border border-slate-200 bg-white p-6" data-testid="home-listings-source">
            <h2 className="text-xl font-semibold text-slate-950">{m.listingsSource.title}</h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              {m.listingsSource.body}{' '}
              <Link href={href('/about')} className="font-semibold text-emerald-700 underline underline-offset-2">
                {m.listingsSource.more}
              </Link>
              <EnglishNote path="/about" lang={lang} />
            </p>
          </section>

          <section className="mx-auto mt-12 w-full max-w-3xl" data-testid="home-guides">
            <h2 className="text-xl font-semibold text-slate-950">{m.guidesTitle}</h2>
            <ul className="mt-3 space-y-3">
              {GUIDES.map((g) => (
                <li key={g.path} className="rounded-3xl border border-slate-200 bg-white p-5">
                  <Link href={href(g.path)} className="font-semibold text-emerald-700 underline underline-offset-2">
                    {linkText(g).title}
                  </Link>
                  <EnglishNote path={g.path} lang={lang} />
                  <p className="mt-1 text-sm leading-6 text-slate-600">{linkText(g).summary}</p>
                </li>
              ))}
            </ul>
            <h2 className="mt-8 text-xl font-semibold text-slate-950">{m.fieldsTitle}</h2>
            <ul className="mt-3 space-y-3" data-testid="home-fields">
              {FIELD_PAGE_LINKS.map((f) => (
                <li key={f.path} className="rounded-3xl border border-slate-200 bg-white p-5">
                  <Link href={href(f.path)} className="font-semibold text-emerald-700 underline underline-offset-2">
                    {linkText(f).title}
                  </Link>
                  <EnglishNote path={f.path} lang={lang} />
                  <p className="mt-1 text-sm leading-6 text-slate-600">{linkText(f).summary}</p>
                </li>
              ))}
            </ul>
            <p className="mt-4 text-sm">
              <Link href={href(GUIDES_INDEX.path)} className="font-semibold text-emerald-700 underline underline-offset-2">
                {m.seeAllGuides}
              </Link>
              <EnglishNote path={GUIDES_INDEX.path} lang={lang} />
            </p>
          </section>

          <div className="mx-auto mt-12 w-full max-w-3xl space-y-10">
            <PlanComparison lang={lang} />
            <PlansFaq lang={lang} />
          </div>
        </section>
      <SiteFooter lang={lang} />
    </main>
  );
}

// " (English)" after a link from an Arabic page to an English-only page.
function EnglishNote({ path, lang }: { path: string; lang: Lang }) {
  if (!leadsToEnglish(path, lang)) return null;
  return <span className="ms-1 text-xs text-slate-500">{FOOTER_MESSAGES[lang].inEnglish}</span>;
}
