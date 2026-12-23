# Decision log

One line per founder decision: **date — decision — where the reasoning is**. Grouped by area, oldest first within each group. A decision that was later changed stays in the list, marked *(superseded YYYY-MM-DD)*, so the history is visible.

**How to add one:** append a line to the right group in the same format, on the day it's decided, and link to the doc section that holds the reasoning. Don't restate the reasoning here.

Compiled on 2026-12-07 from the existing docs (dated decisions only; spot-checked against the sources). Earlier decisions with no recorded date are listed at the end.

## Product and scope

- 2026-07-31 — Build opportunity data and matching now; handling real users' documents stays gated on the legal phase — `docs/product/Plan.md` §11 Phase 2
- 2026-07-31 — Matching covers University and Ausbildung only; jobs/employment excluded for now — `docs/engineering/build-log.md` "Active — Phase 2"
- 2026-07-31 — AI-heavy build, no per-case human review until near production (solo-founder resourcing) — `docs/product/Plan.md` §8
- 2026-07-31 — Four-level user-data model, built one level at a time — `docs/product/Plan.md` §8
- 2026-08-06 — Eligibility check plus a count-only reveal between the verdict and signup — `docs/product/Plan.md` §4
- 2026-08-06 — Document verification paid from the start *(superseded 2026-11-12)* — `docs/product/Plan.md` §11 Phase 2
- 2026-08-28 — Second entry point: sign up and upload documents without the assessment — `docs/product/Plan.md` §4
- 2026-08-28 — No passwords; Facebook/Google sign-in deferred — `docs/product/Plan.md` §4
- 2026-08-30 — Users can't delete their own documents (reaffirmed 2026-11-29) — `docs/engineering/build-log.md` "Known issues from full-app QA pass"
- 2026-09-30 — Silver build order: intake form, per-match CV request, founder review, AI generation last — `docs/product/Monetization-Strategy.md` §4.1 item 3
- 2026-10-02 — Application tracker open to every tier (self-tracking isn't a paid feature) — `docs/engineering/build-log.md` "Active — Phase 3"
- 2026-10-02 — Meeting booking stays manual via chat; no scheduling tool — `docs/engineering/build-log.md` "Active — Phase 3"
- 2026-10-04 — `/matches` "Show" filter is one select, not filter chips — `docs/engineering/build-log.md` "Active — Phase 4" point 12
- 2026-10-12 — Gold build order: case, consultation, agreement + payment, tracking, success fee, refund, copy — `docs/engineering/build-log.md` "Active — Phase 5"
- 2026-10-17 — Show every higher tier as an upgrade option, including skipping tiers — `docs/product/Monetization-Strategy.md` §4.2a
- 2026-10-17 — No permanent upgrade banner (banner blindness, reads as pressure) — `docs/product/Monetization-Strategy.md` §4.2a
- 2026-10-17 — No self-service refund button; refunds are a conversation via Messages — `docs/product/Monetization-Strategy.md` §4.2a
- 2026-11-01 — Send visitors without a profile from the homepage to `/assessment` *(superseded 2026-12-06)* — `docs/product/App-Review.md` A1
- 2026-11-09 — Upgrade options collapsed by default *(superseded 2026-11-27)* — `docs/engineering/build-log.md` "Known issues from tier-journey study"
- 2026-11-12 — Drop Bronze's "human review of your profile" claim; Bronze = unlock all matches — `docs/product/Monetization-Strategy.md` §4.1 item 2
- 2026-11-12 — Gate document upload to Bronze+ *(superseded the same day)* — `docs/engineering/build-log.md` "Known issues from tier-journey study"
- 2026-11-12 — Document upload stays free for every signed-in user — `docs/product/Monetization-Strategy.md` §4.2c
- 2026-11-12 — Purchase-review flag for every tier, not just Bronze — `docs/engineering/build-log.md` "Known issues from tier-journey study"
- 2026-11-27 — Upgrade options open by default, in one shared component *(superseded 2026-12-03 on `/account`, 2026-12-06 on `/matches`)* — `docs/engineering/build-log.md` "Known issues from full-app QA pass"
- 2026-11-27 — Profile save blocked unless a CV section also changed; full-width save bar — `docs/engineering/build-log.md` "Known issues from full-app QA pass"
- 2026-11-27 — "Connection to Germany" stays multi-select, shown as a dropdown — `docs/engineering/build-log.md` "Known issues from full-app QA pass"
- 2026-11-29 — "Submit CV for review" is Silver+; filling in the form stays free — `docs/engineering/build-log.md` "Known issues from full-app QA pass"
- 2026-11-29 — One email box on the result page with two buttons; the save-only option stays — `docs/engineering/build-log.md` "Known issues from full-app QA pass"
- 2026-11-29 — Admin can undo a red flag on a document; no automated review decisions — `docs/engineering/build-log.md` "Known issues from full-app QA pass"
- 2026-11-29 — AI summary: Silver+, at least 2 approved documents, one generation per real change — `docs/engineering/build-log.md` "Known issues from full-app QA pass"
- 2026-12-02 — Remove "Interview preparation" and "Priority match alerts" from Silver (never built) — `docs/engineering/build-log.md` "Known issues from full user-journey + payment-methods QA pass"
- 2026-12-03 — `/account` split into four tab routes; upgrade cards moved to the Plan tab — `docs/engineering/build-log.md` "Tier 3 payment fixes…"
- 2026-12-03 — Bronze/Silver welcome messages show the real match count — `docs/engineering/studies/Automated-Messages-Study.md` §7
- 2026-12-03 — No automatic message for Gold "consultation scheduled"; scheduling stays in chat — `docs/engineering/studies/Automated-Messages-Study.md` §7
- 2026-12-03 — Weekly new-matches digest for everyone (Free: count only); no instant alerts — `docs/engineering/studies/Automated-Messages-Study.md` §6
- 2026-12-04 — Match tracker: reasons optional, hidden matches stay hidden, path-specific labels, free for all — `docs/engineering/studies/Match-Activity-Study.md` §8–§9
- 2026-12-04 — `/matches` opens on the desired path's tab — `docs/engineering/build-log.md` "Match tracker"
- 2026-12-06 — Upgrade prompts shown in context, not on every `/matches` visit — `docs/engineering/build-log.md` "Upgrade prompts"
- 2026-12-06 — D1: homepage for every visitor, server-rendered — `docs/product/App-Review.md` Step 0
- 2026-12-06 — D2: one real match title and city shown before signup — `docs/product/App-Review.md` Step 0
- 2026-12-06 — D6: buy the domain as soon as possible — `docs/product/App-Review.md` Step 0
- 2026-12-06 — D7: email for action-needed messages now, WhatsApp later — `docs/product/App-Review.md` Step 0
- 2026-12-07 — `MVP-Launch-Plan.md` approved as the build reference (MVP before Production) — `docs/product/MVP-Launch-Plan.md` Status
- 2026-12-07 — M1: the MVP sells Free/Bronze/Silver; Gold is "Request a call" only — `docs/product/MVP-Launch-Plan.md` §1.2
- 2026-12-07 — D-A: a basic CV is free; tailored CVs per application stay Silver — `docs/product/MVP-Launch-Plan.md` §1.2
- 2026-12-07 — D-C: interview preparation starts as a written guide — `docs/product/MVP-Launch-Plan.md` §1.2
- 2026-12-07 — B5: no Gold Ausbildung monthly support fee in the MVP — `docs/product/MVP-Launch-Plan.md` §1.2
- 2026-12-07 — Add Career outlook, four new services and a Funding finder to the MVP plan — `docs/product/MVP-Launch-Plan.md` §1.4

## Pricing and tiers

- 2026-12-09 — G3 built: the recognition note covers only the 11 federally regulated health professions (BMG list); shown once per page, about the user's own field, not per listing — `docs/research/Recognition-Study.md`
- 2026-12-09 — G2 built: the language path shows providers as names and links only, no prices, and only the confirmed 600-hour integration-course figure for time — `docs/research/Language-Path-Study.md`
- 2026-12-09 — D-A built: free basic CV PDF from the profile form, no AI, not stored; the profile form gets a "Full name" field saved to `User.FullName`; a verified name wins on the CV — `docs/engineering/architecture/cv-services.md` "D-A"
- 2026-12-09 — M1 built: Gold payment steps are off behind one switch per app (`GOLD_PAYMENTS_ENABLED`, `Tier3:PaymentsEnabled`); the payment code stays — `docs/engineering/architecture/tier3-gold.md` "M1"
- 2026-12-09 — B3 trial starts at first sign-in; `effectiveTier` in the API stays paid-only, the trial travels as `trialEndsAt` — `docs/engineering/architecture/payments-and-tiers.md` "B3"

- 2026-09-11 — Users first, B2B later; modest user fees fund the work — `docs/product/Monetization-Strategy.md` §4
- 2026-09-11 — €25–75 per opportunity, via a per-listing payment link *(superseded 2026-09-14)* — `docs/product/Monetization-Strategy.md` §4.6
- 2026-09-14 — €300 per path *(superseded 2026-09-26)* — `docs/product/Monetization-Strategy.md` §4.6
- 2026-09-26 — Free + three tiers at €30 / €300 / €1,300 *(superseded 2026-09-27)* — `docs/product/Monetization-Strategy.md` §4.6
- 2026-09-26 — Free shows one real match; the rest blurred server-side — `docs/product/Monetization-Strategy.md` §4.1 item 1
- 2026-09-27 — Silver €150; Gold €500 upfront + €1,000 on success *(superseded 2026-11-12 / 2026-11-30)* — `docs/product/Monetization-Strategy.md` §4.1
- 2026-09-27 — Paid credit carries up into Gold; lifetime total €1,500 *(superseded 2026-11-30)* — `docs/product/Monetization-Strategy.md` §4.1 item 4
- 2026-10-23 — A paid Gold upfront payment activates Gold automatically — `docs/engineering/build-log.md` "Active — Phase 5"
- 2026-10-23 — Gold upfront refundable if ended before submission or unsuccessful through no fault of the client — `docs/product/Monetization-Strategy.md` §4.1 item 4
- 2026-11-09 — No guarantee/clawback period on the success fee — `docs/product/Monetization-Strategy.md` §4.1 item 4
- 2026-11-12 — Bronze €30 → €5, Silver €150 → €40 *(superseded 2026-11-30)* — `docs/product/Monetization-Strategy.md` §4.2c
- 2026-11-12 — Prices stay in EUR — `docs/product/Monetization-Strategy.md` §4.2c
- 2026-11-12 — Gold stays €500 + €1,000 *(superseded 2026-11-30)* — `docs/product/Monetization-Strategy.md` §4.2c
- 2026-11-30 — Every tier is one month of access per payment; no auto-renewing subscription — `docs/product/Monetization-Strategy.md` §4.2e
- 2026-11-30 — **Current prices: €5 / €20 / €50 per month** (introductory) — `docs/product/Monetization-Strategy.md` §4.2e
- 2026-11-30 — Gold Ausbildung: no success fee — `docs/product/Monetization-Strategy.md` §4.2e
- 2026-11-30 — Gold University: €2,000 success fee on actual enrollment — `docs/product/Monetization-Strategy.md` §4.2e
- 2026-11-30 — Upgrade credit: the active lower-tier payment is subtracted once; a fresh month starts — `docs/product/Monetization-Strategy.md` §4.2e
- 2026-11-30 — On lapse, data is kept; a Gold case continues with an "overdue" notice — `docs/product/Monetization-Strategy.md` §4.2e
- 2026-12-04 — Early renewal stacks onto the current end date; renewals are always full price — `docs/engineering/build-log.md` "Tier 3 payment fixes…"
- 2026-12-07 — Don't lower or "match" Bronze's price — `docs/product/Monetization-Strategy.md` §4.2f
- 2026-12-07 — B3: 14-day full-Bronze trial, no card; saved/applied matches stay visible afterwards — `docs/product/Monetization-Strategy.md` §4.2f
- 2026-12-07 — D-E: Silver stays €20 for the MVP — `docs/product/MVP-Launch-Plan.md` §1.2
- 2026-12-07 — D-B: Silver output guarantee (e.g. CV within 3 working days), after a legal check — `docs/product/MVP-Launch-Plan.md` §1.2
- 2026-12-07 — P6: Bronze/Silver full refund within 14 days of payment, on request — `docs/product/MVP-Launch-Plan.md` §1.2
- 2026-12-07 — P1: card payment first; Egyptian payment methods decided after user questions and a live card test — `docs/product/MVP-Launch-Plan.md` §1.2
- 2026-12-23 — Partner contacts (blocked account, German course, insurer) become a founder task now, not after launch — `docs/product/MVP-Launch-Plan.md` §1.8 item 7
- 2026-12-23 — A one-time 6-month Bronze pack is tested next to €5/month at the soft launch, built after the Egyptian card test (H10) — `docs/product/MVP-Launch-Plan.md` §2.3 P7

## Legal and compliance

- 2026-07-29 — Prototype: legal/compliance work paused; tracked, not actioned — `docs/product/Plan.md` §11 Phase 0
- 2026-09-26 — Build and offer Gold before the company exists, as an accepted risk *(narrowed 2026-12-07)* — `docs/legal/Legal.md` §3
- 2026-09-26 — Gold mitigations: wording discipline, business registration, liability insurance, founder handles every case — `docs/legal/Legal.md` §3
- 2026-09-26 — Refund guarantee for Gold only *(superseded 2026-12-07 for Bronze/Silver by P6)* — `docs/legal/Legal.md` §3
- 2026-10-12 — Same Gold fee on the Ausbildung path despite §296a SGB III, as an accepted risk *(superseded 2026-11-30)* — `docs/legal/Legal.md` §4
- 2026-11-30 — Moving the success-fee trigger to "application submitted" rejected — `docs/legal/Legal.md` §4
- 2026-11-30 — Employer-pays model not adopted now; kept as a long-term idea — `docs/legal/Legal.md` §4
- 2026-11-30 — Country never shown as "verified" from a passport; neutral nationality note instead — `docs/engineering/build-log.md` "Known issues from full-app QA pass"
- 2026-12-04 — Inactive accounts: 24 months unused → warning email → deleted 30 days later — `docs/legal/Legal.md` §2
- 2026-12-04 — Match history kept 24 months, then minimised — `docs/engineering/studies/Match-Activity-Study.md` §9
- 2026-12-04 — Billing records archived on deletion, kept to the end of the 8th year — `docs/legal/Legal.md` §2
- 2026-12-04 — Stripe issues invoices with the §19 UStG small-business footer — `docs/legal/Legal.md` §2
- 2026-12-07 — Gold stays "Request a call" until a lawyer answers the Gold, §296a and Egypt-licensing questions — `docs/legal/Legal.md` §3

## Matching and data

- 2026-08-12 — The schema follows German demand; one adapter per source; unmapped fields dropped, never guessed — `docs/engineering/studies/Matching-Algorithm-Study.md` §8
- 2026-08-12 — New fields only when matching or the assessment uses them; origin-country rules in a separate lookup — `docs/engineering/studies/Matching-Algorithm-Study.md` §8
- 2026-08-12 — New data fetched manually, one admin button per source; never scheduled — `docs/engineering/studies/Matching-Algorithm-Study.md` §8
- 2026-08-12 — Fake-data seeder retired; fake rows kept as Denied — `docs/engineering/build-log.md` "Active — Phase 2"
- 2026-09-11 — Overqualification penalty in real matching only, not in the free verdict — `docs/engineering/studies/Matching-Algorithm-Study.md` §6 item 8
- 2026-10-11 — Stale listings archived only after a human confirms; user history kept — `docs/engineering/build-log.md` "Active — Phase 2"
- 2026-12-06 — Listings without an occupation field match nobody and can't be approved — `docs/engineering/build-log.md` "Occupation filter fix"
- 2026-12-06 — The 7 listings gone from the Bundesagentur archived — `docs/engineering/studies/Matching-Algorithm-Study.md` §11
- 2026-12-06 — Dual-study programmes filed under University with an `IsDualStudy` flag — `docs/engineering/studies/Matching-Algorithm-Study.md` §11
- 2026-12-06 — Proposed occupation tags approved; three listings left blank on purpose — `docs/engineering/build-log.md` "Occupation filter fix"
- 2026-12-06 — Related-field matching through hand-made groups — `docs/engineering/studies/Matching-Algorithm-Study.md` §9
- 2026-12-06 — Optional "fields you'd like to move into" (max 3), never overridden by verified documents — `docs/engineering/studies/Matching-Algorithm-Study.md` §10
- 2026-12-07 — Ausbildung sync searches by job title for 25 priority terms (10 listings each) instead of the newest 25 nationwide — `docs/engineering/architecture/opportunities.md` "Per-field Ausbildung sync"
- 2026-12-07 — Engineering degrees related to their closest trades (mechanical ↔ industrial mechanic, mechatronics; electrical ↔ electrician, electronics technician) — `docs/engineering/studies/Matching-Algorithm-Study.md` §9
- 2026-12-07 — Paid University research run for electrical and civil engineering approved — `docs/engineering/architecture/opportunities.md` "Per-field Ausbildung sync"

## Technical

- 2026-08-15 — Database moved from Neon to Azure Postgres (West US for now; EU required before real data) — `docs/engineering/build-log.md` "Pre-deployment blockers"
- 2026-08-30 — University research on Sonnet instead of Opus; max 3 fields per click; covered fields skipped — `docs/engineering/build-log.md` "Active — Phase 2"
- 2026-09 — Automated health check deferred, not rejected — `docs/engineering/build-log.md` "Working tools"
- 2026-10-23 — Gold success fee verified by its own endpoint — `docs/engineering/build-log.md` "Active — Phase 5"
- 2026-12-06 — D3: Plausible (cookie-free) for analytics — `docs/product/App-Review.md` Step 0
- 2026-12-06 — D4: Sentry (EU region) for error monitoring — `docs/product/App-Review.md` Step 0
- 2026-12-07 — Test database on the locally installed PostgreSQL 17 instead of Docker; Postgres service in CI — `docs/engineering/Testing.md` §4
- 2026-12-06 — Shared 2-minute cache of approved listings; no per-user match caching — `docs/engineering/build-log.md` "App review — Phase 3 conversion"

## Process

- 2026-12-09 — Overall schedule: finish the MVP (legal in parallel) → pre-production (secrets, security, EU DB, email domain) → soft launch with a few users (free, then a few live payments) → launch and marketing; DB password and repo visibility fixed now — `docs/product/MVP-Launch-Plan.md` "Overall schedule"

- 2026-07-31 — Breadth-first building; every shortcut tracked, never silently dropped — `CLAUDE.md` "How we work"
- 2026-09 — Project skills (verify, legal check) instead of a standing "legal agent" — `docs/engineering/build-log.md` "Working tools"
- 2026-12-07 — Research agents allowed for study-sized questions without asking each time — `docs/process/Working-Process-Review.md` §4
- 2026-12-07 — Docs moved into `docs/` with an index and this decision log — `docs/process/Working-Process-Review.md` §4
- 2026-12-07 — `CLAUDE.md` cut to a short operating manual; history moved to the build log — `docs/process/Working-Process-Review.md` §4
- 2026-12-07 — Plan mode as standard for multi-layer, payment, legal and migration work — `docs/process/Working-Process-Review.md` §4
- 2026-12-07 — Only an ESLint hook for now; no `Stop` hook — `docs/process/Working-Process-Review.md` §4 *(superseded 2026-12-21)*
- 2026-12-07 — Every new MVP feature ships with its tests; AI calls stubbed in CI — `docs/product/MVP-Launch-Plan.md` §1.5
- 2026-12-22 — `/matches` gets one section order for every plan: status → context (outlook, My plan) → matches → upgrade options (Free) → document nudge → progress → map (closed, with a text summary); not upgrade options or the map above the list — `docs/engineering/studies/Matches-Page-Layout-Study.md`
- 2026-12-22 — The `/matches` map opens by default (replaces "closed" above); closed, it still shows the states as text — `docs/engineering/architecture/assessment-and-matching.md`
- 2026-12-22 — Training places whose start date has passed are skipped by the sync and archived automatically (hourly); university programmes are not — `docs/engineering/architecture/opportunities.md` "Passed start dates"
- 2026-12-21 — G6 as planned: email next to E1/E3/D5/payment-problem/CV-delivered/weekly-digest messages (not E2), every type unsubscribable incl. payment problems, emails stay English with no match names or amounts — `docs/engineering/architecture/messaging.md` "G6"
- 2026-12-21 — One approval per task (bug fixes run to commit+push on `dev`; features need one plan approval; a fixed list always asks), checks sized to the change with CI as the full run, "never" rules in deny rules and hooks (incl. a `Stop` hook), lighter docs, a new session per task — `docs/process/Workflow-Upgrade-Plan.md` §3

## Earlier decisions with no recorded date

- Egypt is the first market — `docs/product/Plan.md`
- The verdict is a rules engine, not an LLM call — `docs/product/Plan.md` §8
- English first; Arabic before the marketing push — `docs/product/Plan.md`
- Passport status doesn't affect the score; no "do you have a job offer?" question — `docs/engineering/studies/Matching-Algorithm-Study.md`
- Verdict weights "approved for now", to be tuned with real data — `docs/engineering/studies/Matching-Algorithm-Study.md` §6
