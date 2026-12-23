# NOVIRA documentation

Every project document, by area, with when to read it. Read on demand; nothing here is loaded automatically (only the root `CLAUDE.md` is).

**Conventions**
- Paths in docs and code comments are written from the repo root, e.g. `docs/legal/Legal.md`.
- Every study starts with the same header: **Date**, **Status**, **Question**, then **Summary**, and ends with **Sources** (official sources first, a URL per claim, anything unverified marked *unconfirmed*).
- Every founder decision gets one dated line in [decisions.md](decisions.md), linking to the reasoning.
- New build records go into the matching file under `engineering/architecture/`, not into `CLAUDE.md`.
- Older docs and code comments sometimes say "`CLAUDE.md`'s '<section>'". That section is in [engineering/build-log.md](engineering/build-log.md) (the full CLAUDE.md as of 2026-12-07) or, for feature design, in the [architecture index](engineering/architecture/README.md).

## Decisions

| Doc | Read when |
|---|---|
| [decisions.md](decisions.md) | "What did we decide, and when?" One line per decision, newest last, with links |

## Product and business — `product/`

| Doc | Read when |
|---|---|
| [MVP-Launch-Plan.md](product/MVP-Launch-Plan.md) | Picking the next piece of work. The approved plan (2026-12-07): Part 1 MVP, Part 2 Production, founder tasks |
| [Plan.md](product/Plan.md) | Business and product reasoning: the funnel, why a rules engine and not an LLM, English-first, roadmap, risks |
| [Monetization-Strategy.md](product/Monetization-Strategy.md) | Prices, tiers, trial, carry-up credits (§4 is the source of truth for pricing) |
| [Running-Costs.xlsx](product/Running-Costs.xlsx) | Running costs and break-even sheet (edit the blue cells on Inputs): fixed costs, cost per paying user, users needed, payback of one-off costs |
| [App-Review.md](product/App-Review.md) | The whole-app best-practices review (2026-12-06) and its phases |

## Research — `research/`

| Doc | Read when |
|---|---|
| [Competitor-Study.md](research/Competitor-Study.md) | Tiers, pricing or positioning compared with competitors in and around Egypt |
| [Market-and-Competitors-Study.md](research/Market-and-Competitors-Study.md) | Business model, marketing or growth: how job platforms and study-abroad/migration platforms earn, Egypt channels, laws and risks, market size |
| [Funding-and-Support-Study.md](research/Funding-and-Support-Study.md) | Grants and startup support for NOVIRA; public programmes for users and employers |
| [Language-Path-Study.md](research/Language-Path-Study.md) | G2 language path: time per level, where to learn and take German/English exams in Egypt |
| [Recognition-Study.md](research/Recognition-Study.md) | G3 recognition (Anerkennung): which fields are regulated, how it works from Egypt, nursing, free help |
| [Free-Help-and-Scams-Study.md](research/Free-Help-and-Scams-Study.md) | G4 free official help page: fees German/Egyptian law puts on employers, official scam signs, official advice services |
| [Career-Outlook-Study.md](research/Career-Outlook-Study.md) | G11 career outlook data: training pay (BIBB 2025), QuBe 2040 outlook per group, Engpassanalyse, Entgeltatlas access, BERUFENET terms |
| [My-Plan-Study.md](research/My-Plan-Study.md) | G12 plan and costs: Cairo embassy visa rules (B1, €1,048 pay threshold, €11,904 blocked account, timings), document legalisation, uni-assist/ZAB/recognition fees, which prices stay user-entered |
| [Funding-Finder-Study.md](research/Funding-Finder-Study.md) | G16 funding finder: ~28 scholarships and programmes open to Egyptians (DAAD, foundations, Deutschlandstipendium, Erasmus Mundus, university grants, THAMM Plus, BAMF courses), "from Egypt" vs "after arrival", what's left out and why |
| [Interview-Guide-Study.md](research/Interview-Guide-Study.md) | D-C interview guide: Ausbildung interview phases and typical questions (BA, IHK), university interviews are the exception (DAAD, Studienkolleg tests), video interviews from abroad, questions employers may not ask and Arabic advice (ADS), money and travel costs |
| [Running-Costs-Study.md](research/Running-Costs-Study.md) | P7 running costs and break-even: EU hosting (Azure, Vercel, Hetzner), Stripe fees for Egyptian cards, small tools, German registration/IHK, § 19 and Egyptian VAT, AI cost per user, users needed to cover the costs |
| [SEO-Keyword-Study.md](research/SEO-Keyword-Study.md) | §1.6 SEO: which guide and field pages to write first, target searches in English and Egyptian Arabic, who ranks today (no measured volumes; Trends check pending) |
| [reports/](research/reports/) | Longer research reports: Egypt–Germany agency pricing, Egyptian pricing psychology, the employer-funded Ausbildung model |
| [notes/](research/notes/) | Raw research notes behind those reports (sources per sub-question) |

## Legal — `legal/`

| Doc | Read when |
|---|---|
| [Legal.md](legal/Legal.md) | Anything touching legal scope: RDG, GDPR, Egypt PDPL, consent, the Gold/apply-on-behalf decision, open questions for lawyers |
| `Legal-Outreach-Notes.md` | Status of lawyer outreach. Private: kept out of git (`.gitignore`) |

## Engineering — `engineering/`

| Doc | Read when |
|---|---|
| [architecture/README.md](engineering/architecture/README.md) | Design and build history of a feature: index of 11 feature files (auth, payments, Gold, documents, messaging, CV services, admin, …) |
| [architecture/conventions.md](engineering/architecture/conventions.md) | Frontend/backend conventions, database hosting, secrets, package pinning |
| [build-log.md](engineering/build-log.md) | A dated build record, an old QA finding, or the old "Pre-deployment blockers" / "Known issues" / "Deferred" sections |
| [Testing.md](engineering/Testing.md) | The 10 seeded test personas and test fixtures |
| [studies/Matching-Algorithm-Study.md](engineering/studies/Matching-Algorithm-Study.md) | Changing the verdict, eligibility check, `MatchingService`, related or target fields |
| [studies/Match-Activity-Study.md](engineering/studies/Match-Activity-Study.md) | Match statuses, the `/matches` filters, behaviour analysis and its GDPR limits |
| [studies/Matches-Page-Layout-Study.md](engineering/studies/Matches-Page-Layout-Study.md) | The order of sections on `/matches` (Free and paid), the map, where upgrade options go |
| [studies/UI-UX-Peers-Study.md](engineering/studies/UI-UX-Peers-Study.md) | UI compared with similar products: account menu and delete placement, the language switch for more languages, a list/map switch and fewer boxes on `/matches` |
| [studies/Automated-Messages-Study.md](engineering/studies/Automated-Messages-Study.md) | Adding or changing any automatic message to users |

## Process — `process/`

| Doc | Read when |
|---|---|
| [Working-Process-Review.md](process/Working-Process-Review.md) | How we work with Claude Code: CLAUDE.md, docs structure, research agents, skills, hooks (approved 2026-12-07) |
| [Workflow-Upgrade-Plan.md](process/Workflow-Upgrade-Plan.md) | Where the time goes (measured 2026-12-03..21), what Anthropic recommends now, and the proposed faster workflow (approved 2026-12-21) |
