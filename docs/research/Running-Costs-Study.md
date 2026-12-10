# Running costs and break-even

**Date:** 2026-12-10
**Status:** Sheet built 2026-12-10 (`docs/product/Running-Costs.xlsx`)
**Question:** For P7 (MVP plan row 19): what will NOVIRA cost to run each month once it is live in the EU, what does each paying user cost, and how many paying users cover the running costs?
**Scope:** EU hosting (Azure, Vercel, Hetzner for comparison), Stripe fees for a German seller with Egyptian card holders, small tools (email, analytics, monitoring, domain, mailbox), German registration and chamber costs, VAT in Germany and Egypt, and NOVIRA's own AI usage from the code. Notes in `docs/research/notes/running-costs/` (4 files). All prices seen 2026-12-10, excluding VAT unless stated. Left out: the founder's own time, marketing spend, income tax, Gold (not paid at launch, M1).

## Summary

- **Running NOVIRA costs about €45 a month** in the lean setup: EU database, one Azure App Service plan for both apps, Plausible and a domain, with VAT added because a § 19 small business can't reclaim it. With Vercel Pro and paid Resend it is about €87.
- **Break-even is small: about 10 Bronze users, or 3 Silver users, or 6 users in a 3:1 Bronze:Silver mix** cover the lean setup. The real limits are the founder's time (Silver CV reviews) and the one-off legal and tax costs (≈ €1,000–1,900), not hosting.
- **Stripe takes a big bite of Bronze:** an Egyptian card is an "international card", 3.15% + €0.25, so €0.41 of every €5 (8%), possibly €0.51 if Stripe's 2% currency conversion applies. On €20 it is €0.88 (4.4%).
- **Vercel's free plan is not allowed for a commercial site** (its terms say personal, non-commercial use). The older plan assumed it. Recommendation: run the Next.js app and the API on the same Azure App Service B1 plan (≈ €12/month for both), next to the database in Germany West Central.
- **Egyptian VAT is the open money question.** Egypt says non-resident sellers of digital services to Egyptian consumers must pay Egyptian VAT; simplified registration is tied to EGP 500,000 (≈ €8,500) turnover in 12 months, but "professional and consultancy" services must register regardless. Whether NOVIRA's matching or CV help counts as consultancy is a question for the tax adviser (H8), before launch. If it applies, about 14% (secondary sources) comes off every price.
- **AI is cheap per user** (cents a month), except worst-case interview practice (≈ $2.70 per Silver user a month at the full 10 answers a day). No change needed now; watch the real numbers.

## 1. Fixed monthly costs

| Item | Lean (recommended) | Comfortable | Source |
|---|---|---|---|
| Database: Azure PostgreSQL Flexible B1ms, Germany West Central, 32 GB | €13.20 + €4.00 | same (B2s only when needed) | Azure Retail Prices API (checked) |
| API + frontend: Azure App Service Linux B1 (one plan, two apps) | €12.00 | API on B1 €12 + Vercel Pro $20 (≈ €17) | Azure Retail Prices API (checked); vercel.com/pricing |
| Blob storage (documents), Hot LRS | < €0.10 (€0.0179/GB) | same | Azure Retail Prices API |
| Email: Resend | €0 (3,000/month, **100/day**) | Pro $20 (≈ €17), 50,000/month | resend.com/pricing |
| Analytics: Plausible Starter | $9 (≈ €7.70), 10k page views | same | plausible.io |
| Errors: Sentry Developer (EU region available) | €0 (5,000 errors) | €0 (Team $26–29 only when needed) | sentry.io/pricing |
| Domain | .de €4.71/yr, .com €13.10/yr (INWX) → ≈ €0.40–1.10 | same | inwx.de |
| Business mailbox (optional) | mailbox.org €1 | €1 (Google Workspace would be €6.80) | mailbox.org, workspace.google.com |
| GitHub (private repo, Actions, Dependabot) | €0 | €0 | docs.github.com |
| IHK Hannover | €0 (founders exempt year 1–2; ≤ €5,200 Gewerbeertrag pays nothing) | €0 | ihk.de/hannover |
| **Net total** | **≈ €38** | **≈ €73** | |
| **Total incl. 19% VAT** (not reclaimable under § 19, see §4) | **≈ €45** | **≈ €87** | |

Notes:
- The Azure free year (750 h B1ms + 32 GB) is for new Azure customers only; whether the founder's account still qualifies is unknown. If it does, the lean total drops to ≈ €25 for the first year.
- Resend's free 100 emails a day is the first limit a launch could hit (sign-in codes, result emails). Move to Pro when daily sign-ups approach ~50.
- USD prices use €0.86 per $1, an assumption to check; it is an input in the sheet.
- Hetzner (CPX22, €19.99 with 20 TB traffic) is cheaper for everything on one server, but then the founder runs and backs up Postgres alone. Not recommended for a one-person team handling personal documents.

## 2. Cost per paying user per month

| | Bronze €5 | Silver €20 |
|---|---|---|
| Stripe, international card (3.15% + €0.25) | €0.41 | €0.88 |
| …if the 2% conversion fee applies | €0.51 | €1.28 |
| AI (typical) | €0 (matching uses no AI) | ≈ €0.40: 5 CV drafts with a revision each (≈ $0.017 per call, Sonnet 5) + 30 interview-practice answers (≈ $0.009 each) |
| AI (worst case) | €0 | ≈ €2.50: interview practice at the cap, 10 answers × 30 days, plus CVs |
| Email | €0 on the free tier | €0 |
| **Left per user (typical)** | **€4.59** | **≈ €18.70** |
| Egyptian VAT, if it applies (≈ 14% of a VAT-inclusive price) | − €0.61 | − €2.46 |

Not in the table, but real:
- **Silver's main cost is the founder's time:** every CV request is drafted by AI and then checked by a person. At 5 requests per user a month, 10 Silver users means about 50 reviews a month.
- **Document checks** (Opus 5, ≈ $0.03–0.15 each, max 10 per account, free on every tier) are one-off per user, not monthly: at most ≈ $1.50 per account. Upload is not open to real users yet.
- **Free and trial users** cost almost nothing (no AI in matching, emails on the free tier).
- **Admin-run AI** (Generate University, ≈ $0.09 a run) is an operating cost the founder controls.
- AI prices: Sonnet 5 / 5.5 $2 / $10 and Opus 5 $5 / $25 per million tokens; web search $10 per 1,000 (Claude API reference). Per-call figures are from real logged calls in the build records.

## 3. Break-even (lean setup, ≈ €45/month incl. VAT)

| Mix | Paying users needed |
|---|---|
| Bronze only | 10 |
| Silver only | 3 |
| 3 Bronze : 1 Silver | 6 (about 4–5 Bronze and 1–2 Silver) |
| Comfortable setup (≈ €87), 3:1 mix | 11 |
| Lean setup, if Egyptian VAT applies, 3:1 mix | 7 |

**One-off costs before launch:** lawyer consultation €800–1,500 (H7), tax adviser €150–300 (H8), Gewerbeanmeldung ≈ €65 (unconfirmed), domain, the €5 card test. ≈ €1,000–1,900 in total. At 20 Bronze + 5 Silver users (≈ €185 left after per-user costs, ≈ €140 after running costs) that is paid back in 7–14 months.

## 4. Tax points that change the numbers (for the tax adviser, H8)

- **§ 19 UStG small business:** no VAT charged while revenue stays under €25,000 last year and €100,000 this year. The flip side: VAT on costs can't be reclaimed, including the reverse-charge VAT on foreign suppliers (Microsoft, Vercel, Anthropic, Stripe). That is why the totals add 19%.
- **German VAT on sales to Egypt:** electronic services to private customers are taxed where the customer lives (§ 3a (5) UStG), so not in Germany. Adviser to confirm.
- **Egyptian VAT:** see Summary. The adviser should say whether NOVIRA must register, from when, and at which rate.
- **Gewerbesteuer:** € 24,500 allowance for sole traders (secondary sources), Hannover rate 480% (secondary). Irrelevant at break-even revenue.
- **IHK:** free in the first two years; after that, nothing while Gewerbeertrag stays ≤ €5,200.

## Recommendations

1. **Me (when hosting is set up, MVP plan §2.4):** host both apps on one Azure App Service B1 plan in Germany West Central next to the database; don't use Vercel Hobby.
2. **Founder:** take the Egyptian VAT question and the § 19 / reverse-charge point to the tax adviser (H8) before Stripe live mode.
3. **Founder:** check whether the Azure account still gets the free year for B1ms.
4. **Me:** an admin view of AI cost per feature per month (interview practice already logs it; CV and document checks log to the server log only), so these estimates get replaced by real numbers after launch.
5. **Founder:** set an Anthropic monthly spending limit around €20 at launch (P8, H6).

## Not yet researched / unconfirmed

- Azure B2s price (the API figure looked too high), backup storage allowance, Static Web Apps price; whether the founder's account gets the free year.
- Whether Stripe's 2% conversion fee applies to a EUR charge with EUR payout; Invoicing's 0.4% on Payment Link invoices; whether SEPA payouts are free; Egyptian cards being billed as "international" (assumed).
- The Gewerbeanmeldung fee in Hannover (€65 from a secondary source), the IHK fee amounts after year 2, the Hannover Hebesatz from the city itself.
- The Egyptian standard VAT rate (14% from secondary sources) and how "consultancy" is defined.
- The USD→EUR rate used for USD prices (€0.86 assumed).

## Sources

- [Azure Retail Prices API](https://prices.azure.com/api/retail/prices) (PostgreSQL B1MS, App Service B1 Linux, Blob Hot LRS, Germany West Central, EUR)
- [Azure Database for PostgreSQL: free offer](https://azure.microsoft.com/en-us/products/postgresql)
- [Vercel pricing](https://vercel.com/pricing), [Vercel terms (Hobby: personal, non-commercial)](https://vercel.com/legal/terms)
- [Hetzner Cloud](https://www.hetzner.com/cloud/regular-performance/)
- [Stripe pricing Germany](https://stripe.com/en-de/pricing), [Stripe international cards and conversion](https://stripe.com/en-de/pricing/local-payment-methods), [Stripe dispute fees](https://support.stripe.com/questions/june-2025-pricing-updates-for-disputes)
- [Resend pricing](https://resend.com/pricing), [Plausible pricing](https://plausible.io/#pricing), [Sentry pricing](https://sentry.io/pricing/), [Sentry data region](https://docs.sentry.io/organization/data-storage-location/)
- [INWX price list](https://www.inwx.de/en/domain/pricelist), [mailbox.org prices](https://mailbox.org/en/prices/), [Google Workspace pricing](https://workspace.google.com/pricing)
- [GitHub Actions billing](https://docs.github.com/en/billing/managing-billing-for-your-products/managing-billing-for-github-actions/about-billing-for-github-actions)
- [IHK Hannover membership and fees](https://www.ihk.de/hannover/hauptnavigation/wir-ueber-uns/mitgliedschaft-und-ihk-beitraege/ihk-mitgliedschaft-und-beitrag-5243288)
- [§ 19 UStG](https://www.gesetze-im-internet.de/ustg_1980/__19.html), [§ 3a UStG](https://www.gesetze-im-internet.de/ustg_1980/__3a.html)
- [Egyptian Tax Authority: VAT guidelines for digital services](https://eta.gov.eg/en/content/egyptian-tax-authority-eta-has-recently-published-value-added-tax-vat-guidelines-digital), [ETA digital services registration](https://eta.gov.eg/en/content/digital-service-gd)
- Claude API model prices: Anthropic's API reference (Sonnet 5 / 5.5, Opus 5, web search)
