import type { EffectiveTier } from '@/lib/contracts/account';

// Config for the Tier 1/2 purchases — see docs/product/Monetization-Strategy.md §4.1.
// Same "founder pastes the real Stripe Payment Link into .env.local,
// feature silently disabled if unset" pattern as application-help.ts's
// PAYMENT_LINK_BASE. Each Payment Link's own "after payment" redirect is
// configured (in the Stripe dashboard) to send the user back to
// /account?checkout_session={CHECKOUT_SESSION_ID} — see
// backend/Endpoints/PurchasesEndpoints.cs for what happens with that id.
const TIER1_PAYMENT_LINK = process.env.NEXT_PUBLIC_TIER1_PAYMENT_LINK ?? '';
const TIER2_PAYMENT_LINK = process.env.NEXT_PUBLIC_TIER2_PAYMENT_LINK ?? '';

// Tier2's one carry-up scenario (round 6) — a user who already paid Tier1
// pays the Tier1 credit less, not the full Tier2 price, mirroring Tier3's carry-up pattern below but
// simpler (only one credit source exists below Tier2, so one extra link is
// enough — see backend/Services/Tier2PricingCalculator.cs for the matching
// server-side amount, which is what actually gets verified). Empty until
// the founder creates this Payment Link in the Stripe dashboard and sets
// NEXT_PUBLIC_TIER2_PAYMENT_LINK_FROM_TIER1 — until then, every helper below
// gracefully falls back to the full-price link/amount, same "silently
// disabled if unset" discipline every other link here already follows.
const TIER2_PAYMENT_LINK_FROM_TIER1 = process.env.NEXT_PUBLIC_TIER2_PAYMENT_LINK_FROM_TIER1 ?? '';

// Single source of truth for the *displayed* prices only — kept in sync by
// hand with backend/Services/TierPricing.cs (the numbers that actually gate
// verification) and each Stripe Payment Link's own configured price. A
// mismatch here is a copy bug, not a billing bug, but still worth keeping
// honest. See TierPricing.cs for why this isn't shared code across the
// frontend/backend boundary.
// Cut 2026-11-12 (docs/product/Monetization-Strategy.md §4.2c), then moved to monthly
// billing 2026-11-30 (§4.2e) — Tier2's price dropped again (€40 one-time →
// €20/month) as part of that restructure; Tier1 is unchanged from the
// earlier cut, just now a monthly charge instead of a one-time one. Must
// stay in sync with backend/Services/TierPricing.cs (and
// Tier2PricingCalculator.cs/Tier3PricingCalculator.cs's carry-up credit
// constants) and whatever each Stripe Payment Link actually charges — see
// CLAUDE.md's pre-deployment blockers for the real Payment Links still
// needing to be recreated at these amounts.
export const TIER1_PRICE_EUR = 5;
export const TIER2_PRICE_EUR = 20;

// P2 (2026-12-10, docs/product/MVP-Launch-Plan.md row 18): an approximate
// Egyptian-pound figure shown next to each euro price, so people in Egypt
// can see what a plan costs in their own currency. Display only: Stripe
// charges in euros and the card's bank converts at its own rate. One fixed
// rate, updated by hand — not a live feed (another external dependency for
// a number that only needs to be roughly right). Source: Central Bank of
// Egypt EUR rate ≈ 58.8–58.9 on 2026-12-09 (seen via an aggregator,
// banklive.net; the founder confirms on cbe.org.eg). Update both lines
// together when the pound moves noticeably.
export const EGP_PER_EUR = 59;
export const EGP_RATE_DATE = '9 December 2026';
// The same date for the Arabic pages (§1.7): change both together.
export const EGP_RATE_DATE_AR = '9 ديسمبر 2026';

// "EGP 300" — rounded to the nearest 10 so it never reads as an exact quote.
export function formatEgp(eur: number): string {
  return `EGP ${egpRounded(eur).toLocaleString('en')}`;
}

// The pound amount alone, rounded to 10 (the Arabic pages write it as "… جنيه").
export function egpRounded(eur: number): number {
  return Math.round((eur * EGP_PER_EUR) / 10) * 10;
}

export const EGP_NOTE =
  `Pound amounts are approximate (about EGP ${EGP_PER_EUR} per euro on ${EGP_RATE_DATE}). ` +
  'You pay in euros: your bank converts at its own rate and may add a fee.';

// Monthly-access restructure, 2026-12-01 (docs/product/Monetization-Strategy.md §4.2e):
// Gold's old one-time €500 upfront fee became a recurring monthly
// "Document & Profile Support Fee," and the success fee moved from €1,000
// to €2,000 and is now University-only — Ausbildung has none at all (see
// docs/legal/Legal.md §4's "second follow-up" for why). Shown as two separate figures
// on University, not one combined total, since they're genuinely two
// separate kinds of payment (a recurring monthly fee, then a one-time
// success fee only if the application succeeds).
export const TIER3_FULL_MONTHLY_EUR = 50;
export const TIER3_UNIVERSITY_SUCCESS_FEE_EUR = 2000;

// M1 (2026-12-09, docs/product/MVP-Launch-Plan.md): Gold is "Request a call"
// only for the MVP — no Gold payment is taken. Cards show this label instead
// of a price, and the backend refuses send-agreement/request-success-fee
// unless Tier3:PaymentsEnabled is "true" (Tier3AdminEndpoints.cs). Flip both
// together when paid Gold opens; the payment code itself is kept.
export const GOLD_PAYMENTS_ENABLED = false;
export const GOLD_ON_REQUEST_LABEL = 'Request a call';

// Tier 3 still isn't self-checkout in the Tier1/2 sense — a Payment Link
// only ever appears after the founder has sent, and the user has signed,
// the real agreement (see tier3-request.tsx). Three static links, one per
// possible carry-up-adjusted FIRST-MONTH amount (€50 from Free, €45 from
// Tier 1, €30 from Tier 2 — the first-month discount only; renewals always
// charge the full €50, see Tier3PricingCalculator.cs) — a fixed, small set
// of discrete prices, so this stays three manually-created Stripe Payment
// Links rather than a dynamically-generated Checkout Session (this
// project's Stripe integration is deliberately thin — see
// StripeCheckoutClient.cs). Each must be configured in the Stripe dashboard
// with the same success-redirect pattern Tier1/2 already use, with
// &tier=Tier3 appended.
const TIER3_PAYMENT_LINK_FROM_FREE = process.env.NEXT_PUBLIC_TIER3_PAYMENT_LINK_FROM_FREE ?? '';
const TIER3_PAYMENT_LINK_FROM_TIER1 = process.env.NEXT_PUBLIC_TIER3_PAYMENT_LINK_FROM_TIER1 ?? '';
const TIER3_PAYMENT_LINK_FROM_TIER2 = process.env.NEXT_PUBLIC_TIER3_PAYMENT_LINK_FROM_TIER2 ?? '';

// The same three links also cover a renewal payment once any discount has
// lapsed — a renewal always charges the full €50 regardless of which tier
// the user originally carried up from, so the "from Free" link (the one
// configured at the full, undiscounted price) is reused for every renewal.
export function getTier3PaymentLink(monthlyAmountEur: number): string {
  if (monthlyAmountEur <= 30) return viaCheckout(TIER3_PAYMENT_LINK_FROM_TIER2);
  if (monthlyAmountEur <= 45) return viaCheckout(TIER3_PAYMENT_LINK_FROM_TIER1);
  return viaCheckout(TIER3_PAYMENT_LINK_FROM_FREE);
}

// Display-only figure for the compact "Upgrade options" Gold card (found
// live 2026-11-06: that card always showed a flat "from €500," even for a
// Tier1/Tier2 user who'd actually owe less under §4.2a's carry-up rule —
// since renamed/rescaled for the monthly model). Mirrors getTier2PriceEur's
// carry-up logic below, but — unlike that function — not gated on a
// Payment Link env var being set: Tier 3 is never self-checkout (see
// getTier3PaymentLink's own comment), so this compact card was never a
// "click to pay this amount" button, just a preview of what a real
// conversation/signed agreement would land on. The real charge is still
// decided server-side at agreement time (Tier3PricingCalculator.cs) — this
// only keeps the preview honest.
export function getTier3MonthlyDisplayEur(effectiveTier: EffectiveTier): number {
  if (effectiveTier === 'Tier2') return TIER3_FULL_MONTHLY_EUR - TIER2_PRICE_EUR;
  if (effectiveTier === 'Tier1') return TIER3_FULL_MONTHLY_EUR - TIER1_PRICE_EUR;
  return TIER3_FULL_MONTHLY_EUR;
}

// The University-only €2,000 success fee (build order step 5) — flat, no
// carry-up variant (unlike the monthly fee above), so just one static
// Payment Link. Success-redirect:
// /account?success_fee_session={CHECKOUT_SESSION_ID} — a deliberately
// distinct query param from checkout_session/&tier=, so it can't collide
// with the existing Tier1/2/Tier3-monthly redirect handler.
const TIER3_SUCCESS_FEE_PAYMENT_LINK = process.env.NEXT_PUBLIC_TIER3_SUCCESS_FEE_PAYMENT_LINK ?? '';

export function getTier3SuccessFeePaymentLink(): string {
  return viaCheckout(TIER3_SUCCESS_FEE_PAYMENT_LINK);
}

export function isTier1PurchaseEnabled(): boolean {
  return TIER1_PAYMENT_LINK.length > 0;
}

export function getTier1PaymentLink(): string {
  return viaCheckout(TIER1_PAYMENT_LINK);
}

export function isTier2PurchaseEnabled(): boolean {
  return TIER2_PAYMENT_LINK.length > 0;
}

// Exported (found live 2026-11-09, tier-journey study) — /plans/tier-2
// needs this itself to decide whether to say the discount is actually
// being applied, not just silently show a lower number with no
// explanation. Same reasoning as the carry-up-credit research in
// docs/product/Monetization-Strategy.md §4.2b: state the credit explicitly, don't
// leave it implicit in a bare final price.
export function tier2HasCarryUpDiscount(effectiveTier: EffectiveTier): boolean {
  return effectiveTier === 'Tier1' && TIER2_PAYMENT_LINK_FROM_TIER1.length > 0;
}

export function getTier2PaymentLink(effectiveTier: EffectiveTier): string {
  return viaCheckout(tier2HasCarryUpDiscount(effectiveTier) ? TIER2_PAYMENT_LINK_FROM_TIER1 : TIER2_PAYMENT_LINK);
}

// Every plan Payment Link, for /api/checkout's allowlist (it only ever
// redirects to one of these, never an arbitrary URL).
export const ALL_PAYMENT_LINKS: readonly string[] = [
  TIER1_PAYMENT_LINK,
  TIER2_PAYMENT_LINK,
  TIER2_PAYMENT_LINK_FROM_TIER1,
  TIER3_PAYMENT_LINK_FROM_FREE,
  TIER3_PAYMENT_LINK_FROM_TIER1,
  TIER3_PAYMENT_LINK_FROM_TIER2,
  TIER3_SUCCESS_FEE_PAYMENT_LINK,
].filter((link) => link.length > 0);

// Buttons point at /api/checkout rather than straight at Stripe, so the
// route can add the signed-in user's id as client_reference_id — that's
// how the Stripe webhook knows whose payment it is (added 2026-12-05).
// Empty in, empty out, so "link not configured" checks still work.
function viaCheckout(link: string): string {
  return link ? `/api/checkout?to=${encodeURIComponent(link)}` : '';
}

export function getTier2PriceEur(effectiveTier: EffectiveTier): number {
  return tier2HasCarryUpDiscount(effectiveTier) ? TIER2_PRICE_EUR - TIER1_PRICE_EUR : TIER2_PRICE_EUR;
}
