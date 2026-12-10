# Stripe fees for a Germany-based seller, cards issued in Egypt

**Researched:** 2026-12-10

## Findings
All figures seen 2026-12-10, official Stripe pages, EUR.
- Standard EEA cards: 1.5% + €0.25. Premium EEA cards: 2.8% + €0.25 — [Stripe pricing (en-de)](https://stripe.com/en-de/pricing), [Stripe local payment methods pricing (en-de)](https://stripe.com/en-de/pricing/local-payment-methods)
- UK cards: 2.5% + €0.25 — same pages.
- International cards (heading "International card payments", cards issued outside EEA/UK): 3.15% + €0.25 — [local payment methods pricing](https://stripe.com/en-de/pricing/local-payment-methods). Not shown on the main pricing page.
- Currency conversion: "+ 2% if currency conversion is required", listed on the UK and international card lines — [local payment methods pricing](https://stripe.com/en-de/pricing/local-payment-methods). The page does not define the trigger. Refund FAQ mentions "currency conversion costs" exist. See gaps.
- Payment Links: no separate price on the pricing pages. Checkout "Included with Payments". The Payment Links product page says only "per-transaction pricing with no hidden fees" — [pricing](https://stripe.com/en-de/pricing), [Payment Links page](https://stripe.com/en-de/payments/payment-links)
- Apple Pay / Google Pay: not named on pricing pages; sit under "Cards and wallets" with only card rates listed, so no extra fee is shown (absence of a fee line, not an explicit statement) — [pricing](https://stripe.com/en-de/pricing)
- Refunds: no refund fee for cards; "The payment processing and currency conversion costs from the original transaction are not returned" (so the original fee is NOT returned) — [pricing](https://stripe.com/en-de/pricing)
- Disputes (Germany, EUR): dispute received fee €20, dispute countered fee €20 (the latter only if you counter). Countered fee returned if you win ("This fee will be returned if you win"). Page does not say the received fee is returned on a full win; in a partial win neither is returned — [Stripe: June 2025 pricing updates for disputes](https://support.stripe.com/questions/june-2025-pricing-updates-for-disputes) and [Dispute fees FAQ](https://support.stripe.com/questions/understanding-dispute-fees) (official). Note: fetched by a summarising tool, worth re-checking on the page.
- Invoicing: 0.4% per paid invoice (Billing page: 0.4% per one-time paid invoice) — [pricing](https://stripe.com/en-de/pricing). Whether Payment Link "create invoice after payment" is charged this 0.4% is not stated (see gaps).
- Stripe Tax: Tax Basic 0.5% per transaction (no-code integration); Tax Complete from €80/month, 1-year contract — [pricing](https://stripe.com/en-de/pricing)
- Payouts: no standard-payout fee listed for a normal account. Only Connect platform rates (0.25% of payout volume + €0.10 per payout) and Instant Payouts (1%, min €0.50) appear — [pricing](https://stripe.com/en-de/pricing). Absence of a fee line is not an explicit "free".
- Radar (optional): from €0.05 per screened transaction or from €10/month — [pricing](https://stripe.com/en-de/pricing)

## Arithmetic (international card, 3.15% + €0.25)
- €5.00: 5.00 x 0.0315 = 0.1575; + 0.25 = **€0.4075 (about €0.41), 8.15% of price**; net about €4.59.
- €20.00: 20.00 x 0.0315 = 0.63; + 0.25 = **€0.88, 4.4%**; net €19.12.
- If the 2% conversion fee also applied (5.15% + €0.25): €5 -> 0.2575 + 0.25 = €0.5075 (about €0.51, 10.15%); €20 -> 1.03 + 0.25 = €1.28 (6.4%).
- Fees exclude VAT on Stripe's fees, if any (not checked).

## Unconfirmed / gaps
- Exact trigger of the +2% conversion fee. Charging in EUR with EUR payout is presumably no conversion on Stripe's side (Egyptian bank converts EGP to EUR), but the pages do not say this; ask Stripe or test a real payment.
- Whether Egyptian-issued cards are billed at "international cards" 3.15%: assumed as non-EEA, non-UK; no page lists countries.
- Apple/Google Pay explicit pricing statement; Payment Link invoice cost (0.4%?); standard SEPA payout fee (none shown); whether the €20 received fee is returned on a full win.
- Card-specific dispute fee is not on pricing pages fetched; the €20 comes from the support page.

## Sources
- [Stripe pricing (en-de)](https://stripe.com/en-de/pricing)
- [Stripe local payment methods pricing (en-de)](https://stripe.com/en-de/pricing/local-payment-methods)
- [Payment Links (en-de)](https://stripe.com/en-de/payments/payment-links)
- [June 2025 pricing updates for disputes](https://support.stripe.com/questions/june-2025-pricing-updates-for-disputes)
- [Dispute fees FAQ](https://support.stripe.com/questions/understanding-dispute-fees)
