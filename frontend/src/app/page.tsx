import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import Link from 'next/link';
import { Hero } from '@/components/hero';
import { SiteFooter } from '@/components/site-footer';
import { JsonLd } from '@/components/json-ld';
import { SiteNav } from '@/components/site-nav';
import { PlanComparison, PlansFaq } from '@/components/plans-info';
import { EgpNote } from '@/components/payment-help';
import {
  TierCard,
  BRONZE_BULLETS_TAIL,
  SILVER_BULLETS,
  GOLD_BULLETS,
  FREE_BULLETS,
} from '@/components/tier-card';
import { FIELD_PAGE_LINKS } from '@/lib/field-pages';
import { GUIDES, GUIDES_INDEX } from '@/lib/guides';
import { organizationJsonLd } from '@/lib/structured-data';
import { SESSION_COOKIE_NAME } from '@/lib/session-cookie';
import {
  GOLD_ON_REQUEST_LABEL,
  GOLD_PAYMENTS_ENABLED,
  TIER1_PRICE_EUR,
  TIER2_PRICE_EUR,
  TIER3_FULL_MONTHLY_EUR,
} from '@/lib/tier-pricing';

// The root layout's title and description apply; only the canonical URL is
// set here, per page, so it isn't inherited by every other route.
export const metadata: Metadata = {
  alternates: { canonical: '/' },
};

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
const HOW_IT_WORKS_STEPS = [
  {
    title: 'Take the assessment',
    description:
      'Answer questions about your education, experience, and goals — no signup required. Takes about 4 minutes.',
  },
  {
    title: 'Get your verdict',
    description:
      "A rules-based verdict on which path — university, Ausbildung, or employment — fits your profile best, plus a requirement-by-requirement breakdown for university and Ausbildung: what's already met, what you can still work on, and what would need a different path.",
  },
  {
    title: 'See real matches',
    description:
      "Sign up free to see one real match per path. Bronze gives you every match for your profile, each checked against what it asks for. Every listing is reviewed by a person before it's shown.",
  },
  {
    title: 'Get help applying',
    description:
      'A basic CV from your profile is free on every plan. Silver adds a CV and cover letter tailored to each application, checked by a person, plus direct messaging with our team. Gold adds full support completing and submitting your application, under a signed agreement.',
  },
];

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

export default async function Home() {
  const hasProfile = await hasSavedProfile();

  return (
    <main
      id="top"
      className="min-h-screen bg-[radial-gradient(circle_at_top,rgba(16,185,129,0.18),transparent_40%),linear-gradient(180deg,#0f172a_0%,#111827_50%,#f8fafc_50%,#f8fafc_100%)] text-slate-900"
    >
      <JsonLd data={organizationJsonLd()} />
      <SiteNav />
      <section className="mx-auto flex w-full max-w-7xl flex-col px-4 py-6 sm:px-6 lg:px-8">
          <Hero hasProfile={hasProfile} />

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
            <TierCard variant="free" bullets={FREE_BULLETS} href="/assessment" ctaLabel="Start free assessment" />
            <TierCard
              variant="bronze"
              price={`€${TIER1_PRICE_EUR}/month`}
              priceEgpEur={TIER1_PRICE_EUR}
              bullets={['Every match for your profile', ...BRONZE_BULLETS_TAIL]}
              href="/plans/tier-1"
            />
            <TierCard
              variant="silver"
              price={`€${TIER2_PRICE_EUR}/month`}
              priceEgpEur={TIER2_PRICE_EUR}
              bullets={SILVER_BULLETS}
              href="/plans/tier-2"
            />
            {/* Just the recurring monthly fee here, matching Bronze/Silver's
                bare-price style — the University-only success fee (and
                Ausbildung's free-mediation counterpart) needs more room than
                this compact card has to explain honestly, so that detail
                lives on /plans/tier-3 instead of being compressed into one
                misleading combined figure here. */}
            <TierCard
              variant="gold"
              price={GOLD_PAYMENTS_ENABLED ? `€${TIER3_FULL_MONTHLY_EUR}/month` : GOLD_ON_REQUEST_LABEL}
              priceEgpEur={GOLD_PAYMENTS_ENABLED ? TIER3_FULL_MONTHLY_EUR : undefined}
              bullets={GOLD_BULLETS}
              href="/plans/tier-3"
            />
            <EgpNote className="sm:col-span-2 lg:col-span-4" />
          </section>

          <section className="mt-12">
            <h2 className="text-center text-2xl font-semibold text-slate-950 sm:text-3xl">How it works</h2>
            <p className="mx-auto mt-2 max-w-xl text-center text-sm text-slate-600">
              From your first answer to getting help with a real application — the whole flow in four
              steps.
            </p>
            <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {HOW_IT_WORKS_STEPS.map((step, index) => (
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
            <h2 className="text-xl font-semibold text-slate-950">Where our listings come from</h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              Ausbildung places come from the Federal Employment Agency&apos;s public job board (Bundesagentur für
              Arbeit), and university programmes from the universities&apos; own pages. A person checks every listing
              before you see it, and we never make up a company or a programme.{' '}
              <Link href="/about" className="font-semibold text-emerald-700 underline underline-offset-2">
                More about NOVIRA
              </Link>
            </p>
          </section>

          <section className="mx-auto mt-12 w-full max-w-3xl" data-testid="home-guides">
            <h2 className="text-xl font-semibold text-slate-950">Guides</h2>
            <ul className="mt-3 space-y-3">
              {GUIDES.map((g) => (
                <li key={g.path} className="rounded-3xl border border-slate-200 bg-white p-5">
                  <Link href={g.path} className="font-semibold text-emerald-700 underline underline-offset-2">
                    {g.title}
                  </Link>
                  <p className="mt-1 text-sm leading-6 text-slate-600">{g.summary}</p>
                </li>
              ))}
            </ul>
            <h2 className="mt-8 text-xl font-semibold text-slate-950">Fields</h2>
            <ul className="mt-3 space-y-3" data-testid="home-fields">
              {FIELD_PAGE_LINKS.map((f) => (
                <li key={f.path} className="rounded-3xl border border-slate-200 bg-white p-5">
                  <Link href={f.path} className="font-semibold text-emerald-700 underline underline-offset-2">
                    {f.title}
                  </Link>
                  <p className="mt-1 text-sm leading-6 text-slate-600">{f.summary}</p>
                </li>
              ))}
            </ul>
            <p className="mt-4 text-sm">
              <Link href={GUIDES_INDEX.path} className="font-semibold text-emerald-700 underline underline-offset-2">
                See all guides
              </Link>
            </p>
          </section>

          <div className="mx-auto mt-12 w-full max-w-3xl space-y-10">
            <PlanComparison />
            <PlansFaq />
          </div>
        </section>
      <SiteFooter />
    </main>
  );
}
