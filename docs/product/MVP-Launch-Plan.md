# MVP and production plan (2026-12-07)

**Status: approved by the founder on 2026-12-07** — the whole plan, including every recommendation in §1.2 (14-day trial, Gold as "Request a call" for the MVP, free basic CV, Silver guarantee after a legal check, interview guide, Silver at €20, 14-day refund, card first). This file is the reference for what to build next and in what order.

Every open item, in two parts, each ordered by what has to come first:
- **Part 1, MVP:** what the product itself must have before real users see it. Almost all of it can be built and tested locally, now.
- **Part 2, Production:** what it takes to put that product live safely, legally and measurably, and then grow it.

Sources: `CLAUDE.md` (blockers and known issues), `docs/product/App-Review.md`, `docs/legal/Legal.md`, `docs/research/Competitor-Study.md`, `docs/product/Monetization-Strategy.md`.

**Who:** F = founder, M = me (Claude), L = lawyer, T = tax adviser. Days are rough working days for my part.

## Overall schedule (decided 2026-12-09)

No production until the MVP is finished. The order:

| Phase | What | Who |
|---|---|---|
| **Now (urgent, this week)** | Change the Azure database password (it is in the public repo's history since 2026-08-28) and restrict the database firewall to the founder's IP; make the GitHub repo private | F |
| **1. Finish the MVP** | Part 1 below. **Legal runs in parallel**, not after: send the lawyer the question list, start company formation and insurance (§1.8, §2.2, §2.3), because answers take weeks and can change wording or features | M (build), F + L (legal) |
| **2. Pre-production** | Every secret changed, security hardening (§2.4), EU database, verified email domain, final consent texts | M, F |
| **3. Soft launch** | Live with a few real users (§2.6): free at first, then a few real live payments to test the card flow from Egypt and willingness to pay (P1). Improve from their feedback | M, F |
| **4. Launch** | Publish, SEO go-live (§2.5), marketing (§2.7) | F, M |

Real users, even a few friends, only after phase 2: their data needs the EU database and the final consent texts, and today only the founder can receive sign-in emails.

---

# Part 1 — MVP

## 1.1 Goal and scope

**Goal:** a stranger from Egypt can understand what NOVIRA is, take the assessment, sign in, see enough useful matches, trust us, and pay. The code behind it is safe to change, because it has real tests.

**Scope decision M1 (approved 2026-12-07):** the MVP sells **Free, Bronze and Silver**.
- Gold stays visible as "Request a call", with no payment, until the lawyer has answered the Gold questions (Part 2, §2.3).
- Gold carries nearly all the legal risk and is the hardest tier to serve at scale.
- This changes the 2026-10-12 decision to proceed with Gold before the company exists, for the MVP only.

## 1.2 Founder decisions — approved 2026-12-07

All recommendations below were approved as written.

| # | Decision | Approved |
|---|---|---|
| M1 | Gold paid at launch, or "Request a call" only? | Request a call only |
| B3 | 14-day full Bronze trial for every new account; saved or applied matches stay visible afterwards | Yes |
| D-A | Basic CV free; tailored CV per application stays Silver | Yes |
| D-B | Silver guarantee on our own work (e.g. "first tailored CV within 3 working days or the month is free") | Yes, after a legal check |
| D-C | Interview preparation as a written guide first | Yes |
| D-E | Silver price | Keep €20 for the MVP, review with real data |
| P6 | Refund policy for Bronze/Silver | Full refund within 14 days of a payment, on request, no reasons needed. Final wording via the lawyer |
| P1 | Payment from Egypt: card only, or add Egyptian methods (Fawry, InstaPay, wallets)? | Card first; decide after asking real users (§1.8) and the live card test (Part 2) |
| B5 | Gold on the Ausbildung path: build the planned "Monthly Document & Profile Support Fee"? | Not in the MVP (follows from M1) |

## 1.3 Order of MVP work

```
1.2 Decisions ─┬─> 1.4 Product (listings first)
               │
1.5 Testing ───┼─> runs alongside 1.4; every new feature arrives with its tests
               │
1.6 SEO ───────┘   content pages after the product copy is settled
                     │
                     └─> 1.7 Arabic (last: translates final pages only)
```

- **Listings (G1)** depend on nothing; start now. Empty results make every other improvement worthless.
- **The testing foundation** (component and end-to-end setup, a separate test database) comes early, so later features are built with tests, not retrofitted.
- **SEO content pages and Arabic** come last in the MVP: both depend on final wording, and Arabic doubles every later copy change.

## 1.4 Product build

| Order | Item | Days | Depends on |
|---|---|---|---|
| 1 | **G1 More listings**: sync more Ausbildung fields Egyptians choose; make sure the 4 test personas with 0 Ausbildung matches (Hana, Mohamed, Omar, Salma) get results; extend the university set. F reviews and approves in the admin page. **Built 2026-12-07** (per-field sync, mapper fixes, engineering ↔ trade links, 254 Pending listings incl. 4 university programmes; bulk review on the admin page built 2026-12-21, so F can filter and approve/deny many at once; `docs/engineering/architecture/opportunities.md`). **Open:** F reviews the 254 Pending listings; then check the 4 personas' matches | 2 + F review | — |
| 2 | **B3 14-day trial** (saved/applied matches stay visible afterwards). **Built 2026-12-09** (`docs/engineering/architecture/payments-and-tiers.md`). Migration applied to Azure 2026-12-09. Analytics events built 2026-12-21 ("Trial started", "Trial ended seen"). **Open:** trial emails (wait for the Resend domain); L10 wording with the lawyer | 1 | M1, B3 |
| 3 | **G11 Career outlook** — a card per occupation field: pay during Ausbildung, typical salary after qualifying (median gross, beginner and experienced, by state), demand now (shortage status + our live listing count), where you can work and next steps, official outlook to 2035/2040, source and year under every number. Shown free on the result page (the user's field and target fields side by side, salary for the states they accept), linked from matches, and as the public field pages (§1.6 item 4). Facts about the path, never a personal prediction: no "your chance of being hired", no "you will earn". Data hand-curated for the top 20–25 fields from Bundesagentur Entgeltatlas, BIBB training pay, Engpassanalyse, BIBB/IAB QuBe and BERUFENET, updated yearly. Legal check on the wording first **Built 2026-12-09 (part)** for 24 fields: a "Career outlook" card, open on the result page and collapsed on `/matches`, with training pay per year (BIBB 2025), training form, the QuBe 2040 outlook for the occupation group, our live listing count and a BERUFENET link (`docs/research/Career-Outlook-Study.md`; build record `docs/engineering/architecture/assessment-and-matching.md` "G11"). **Open:** founder collects the Entgeltatlas medians and downloads the Engpassanalyse CSV (study recommendation 2), then salary and shortage blocks switch on; by-state salary, beginner vs experienced, target fields side by side, public field pages (§1.6); `medical-technician` left out because the slug mixes Medizinische Technologin and MFA listings (mapper fix needed); founder click-checks a few BERUFENET links (ids from search results) | 4 | G1 (live counts), legal check |
| 4 | **B2 Reword Bronze** as "matched and checked against your profile", never "access to listings". **Done 2026-12-09** (home page, `/plans/tier-1` incl. a "Where the listings come from" section, upgrade cards, plan comparison, account plan summary; `docs/engineering/architecture/payments-and-tiers.md`) | 0.2 | B3 |
| 5 | **M1 Gold as "Request a call"**. **Done 2026-12-09**: Gold cards, `/plans/tier-3` and the plan comparison show "Request a call" / "By request" / "On request" with the planned price as information only; the backend refuses send-agreement and request-success-fee unless `Tier3:PaymentsEnabled` is `true` (`docs/engineering/architecture/tier3-gold.md` "M1") | 0.3 | M1 |
| 6 | **D-A Free basic CV** built from the intake form. **Done 2026-12-09**: "Download my CV (PDF)" on the profile page for every plan, no AI, nothing stored; new "Full name" field in the profile form (nothing set the account name before); comparison row and home text (`docs/engineering/architecture/cv-services.md` "D-A"). **Open:** hobbies aren't on the CV template; the privacy notice (L2) must list the name | 1 | D-A |
| 7 | **G2 Language path** on matches and the result page (level asked vs yours, typical time, where to learn in Egypt). **Done 2026-12-09** (`docs/research/Language-Path-Study.md`; build record `docs/engineering/architecture/assessment-and-matching.md` "G2"). **Open:** founder checks Goethe's level hours, Goethe Kairo's course page and the embassy Ausbildung sheet in a browser (study recommendation 4); prices, Up4Jobs/Berufskolleg conditions and Arabic later | 1 | — |
| 8 | **G3 Recognition step** for regulated jobs (nursing first). **Done 2026-12-09** for the 11 federally regulated health professions (`docs/research/Recognition-Study.md`; build record `docs/engineering/architecture/assessment-and-matching.md` "G3"). **Open:** state-regulated and partly regulated fields (teaching, childcare, engineering titles, Handwerk); founder checks the embassy nurse sheet in a browser | 0.5 | — |
| 9 | **G4 "Free official help" page + scam checklist** (EGC, Make it in Germany, ProRecognition, DAAD; how to check a recruiter's licence in Egypt). **Done 2026-12-09** as public `/free-help` (`docs/research/Free-Help-and-Scams-Study.md`; build record `docs/engineering/architecture/assessment-and-matching.md` "G4"). **Open:** founder checks in a browser the Make it in Germany hotline page (free? languages?), Goethe Cairo's "Leben und Arbeiten in Deutschland", and whether Egypt's Ministry of Labour has an online licence lookup | 0.5 | — |
| 10 | **G13 "Is this offer real?" check** — the user pastes or uploads a job/training offer or an agency message and gets a red-flag checklist (upfront fee, no verifiable employer, agency not on Egypt's licensed list, promised visa or "guaranteed" job, pressure to pay fast). Free for everyone; Silver users can also ask for a human look via Messages. Never names a company as a fraud (defamation risk): it reports which warning signs the offer shows and points to official checks. Legal check first. **Done 2026-12-09** as public `/offer-check`: 8 questions plus an optional paste box with word hints (English, Arabic, German), all in the browser, nothing sent or stored (build record `docs/engineering/architecture/assessment-and-matching.md` "G13"). **Open:** upload and an AI reading of the offer (both wait for consent wording, L3); founder reads the Arabic hint words; reply rules for the Silver "look at it" messages | 1.5 | G4, legal check |
| 11 | **G12 "My plan to Germany" with costs** — a personal timeline worked back from the user's target start date: reach the needed German level (G2), recognition (G3), documents, translations and Egypt MFA certification, applications, visa appointment, blocked account (students). Visa steps are general and link to the official embassy pages, no individual advice. Plus a cost calculator: language courses and exams, translations, recognition fee, visa (€75), blocked account (€11,904/yr, students), flight, first month, set against Ausbildung pay (G11). Free: the plan and the cost total; Bronze: the full step detail with dates and reminders. **Built 2026-12-09**: public `/my-plan` (noindex), linked from the result page and `/matches`; steps worked back from a start month the user picks (default from the timeline answer), official fees totalled, user-entered prices for items with no official price, "money the embassy asks you to show" kept apart from costs, G11 year-1 pay next to the embassy's €1,048 threshold; Free sees steps, dates, sources and the total, Bronze/trial adds the per-step checklist and a calendar (.ics) download (`docs/research/My-Plan-Study.md`; build record `docs/engineering/architecture/assessment-and-matching.md` "G12"). **Open:** email reminders (need the target month stored on the server); a skilled-work plan; founder checks the TLScontact Cairo fee and Make it in Germany's recruiting lead time in a browser; founder decides whether the Bronze-only checklist should become free (see the build record's legal note) | 3 | G2, G3, G11 |
| 12 | **G16 Funding finder** — a curated list of 25–40 funding options from official sources only (DAAD scholarship database incl. EPOS and the joint DAAD–Egypt programmes, Deutschlandstipendium, the state-funded foundations that accept non-EU students, big universities' own scholarships, THAMM Plus for Egyptian Ausbildung candidates, employer-paid language/travel support). Each entry: amount, who can apply, level, field, German level, deadline, official link; checked twice a year. Matched to the profile (Egypt, path, level, field, German level, work experience), deadline reminders via the existing reminder job, shown in "My plan" next to the cost total, and as public SEO pages ("Scholarships for Egyptians in Germany"). Wording: "you may be able to apply — check the official criteria", never "you qualify"/"you will get it". Honest limits shown: no DAAD bachelor's scholarship for Egyptians; BAB only as "ask the Bundesagentur". List and pages free; profile matching and reminders free in the MVP too. **Also include the public programmes that lower training costs** (`docs/research/Funding-and-Support-Study.md` §2): BAMF German courses for trainees, AsA flex, THAMM Plus, the recognition grant, BAB. Each gets "who applies" (user or employer) and "from abroad / only after arrival". **Built 2026-12-09**: 27 entries in `backend/Services/FundingCatalog.cs`, public indexed `/funding` (honest limits on top, "may fit your profile" from `POST /funding/match`, which stores nothing), free "Remind me" with an in-app reminder 14 days before the next deadline (new `FundingReminders` table, migration `AddFundingReminders`), links from the footer, sitemap, `/free-help`, the result page and `/my-plan` (`docs/research/Funding-Finder-Study.md`; build record `docs/engineering/architecture/assessment-and-matching.md` "G16"). Migration applied to Azure 2026-12-09. **Open:** founder fills the missing amounts (Böll, RLS, Hanns-Seidel, Naumann) and reads the KAS and Helmut-Schmidt pages; review deadlines in June and December; one public page per option (SEO); the seven EU/BAföG-bound foundations wait for the lawyer (H7) | 3.5 | G12, legal check |
| 13 | **G14 Share with family** — a read-only summary (Arabic and English) of the result, chosen path, plan, costs and Career outlook, as a link and PDF, for the parents who often decide or pay. Shows no documents or contact data; the user can revoke the link. **Built 2026-12-09 (English):** free share box on `/my-plan` for signed-in users, a 90-day link to `/family/[token]` (`noindex`, `no-referrer`, print/PDF), one active link at a time, turn off at any time; the link stores only ids, numbers and fit labels, never names, documents or free text (new `FamilyShares` table, migration `AddFamilyShares`; build record `docs/engineering/architecture/assessment-and-matching.md` "G14"). Migration applied to Azure 2026-12-09. **Arabic built 2026-12-16** (§1.7 stage D3b: `/ar/family/<token>`, same token) | 1 | G11, G12 |
| 14 | **B1 About page + "where our listings come from"** (App-Review B1). **Built 2026-12-09**: public `/about` (listings sources, what NOVIRA is and isn't, how to reach us), a "Where our listings come from" box on the home page, links in the desktop nav, footer and sitemap (build record `docs/engineering/architecture/assessment-and-matching.md` "B1"). **Open:** founder fills in `frontend/src/lib/about.ts` (name, bio, photo, contact email); each block appears once set | 0.6 | F's About content |
| 15 | **D-C Interview guide**. **Built 2026-12-09**: public, free `/interview-guide` (Ausbildung interview phases and typical questions in German and English, video interviews from Egypt, "University: usually no interview" and Studienkolleg tests, questions an employer may not ask, money and travel costs), linked from the result page, `/my-plan`, `/matches`, the footer and the sitemap; question list in `lib/interview-guide.ts` for G15 (`docs/research/Interview-Guide-Study.md`; build record `docs/engineering/architecture/assessment-and-matching.md` "D-C"). **Open:** founder reads Make it in Germany's interview page and checks whether ADS advice is free and open to people abroad | 0.5 | D-C |
| 16 | **G15 AI interview practice in German** (Silver) — typical Ausbildung and university interview questions; the user answers in text and gets feedback on content and language. Builds on the D-C guide. Same AI pipeline pattern as the CV generator (Sonnet, cost logged, stubbed in tests). **Built 2026-12-10**: `/interview-practice` for Silver/Gold (locked view with an example for everyone else), the six guide questions, feedback on content and language plus a smoother version of the user's own answer, no score; `claude-sonnet-5-5`, 10 answers per 24 hours, answers not stored (new `InterviewPracticeUsages` table for the limit and cost, migration `AddInterviewPracticeUsage`); one real call ≈ $0.009 (build record `docs/engineering/architecture/cv-services.md` "G15"). Migration applied to Azure 2026-12-10. Admin cost view built 2026-12-21 (card on `/admin/revenue`: answers, people and estimated cost for 7 days, 30 days, all time) | 2 | D-C |
| 17 | **D-B Silver guarantee** (if decided) | 0.3 | D-B, legal check |
| 18 | **P2 EGP next to EUR**, **G7 "card declined?" help** (App-Review A7), **G9 passed start dates flagged**, **G8 profile page tidy** (App-Review C1); also the result page's "Save & email me" button overflows at 375 px (found 2026-12-09 in G11 verification). **Built 2026-12-10**: "about EGP …" next to Bronze/Silver prices at a hand-kept rate (59/€), a card-declined line under every pay button, a "start date has passed" note on match cards plus an admin badge (flagged, not hidden), the profile page with a closed occupation picker and a "CV details" group, stacked result buttons on phones (build record `docs/engineering/architecture/assessment-and-matching.md` "Row 18"). **Open (founder):** confirm the EGP rate on cbe.org.eg; Apple/Google Pay on in Stripe; a real Egyptian-card test | 1.5 | — |
| 19 | **P7 Running-cost and break-even sheet**. **Built 2026-12-10**: `docs/product/Running-Costs.xlsx` (Inputs, Monthly, Break-even; every figure a formula from the inputs) from `docs/research/Running-Costs-Study.md`. Lean setup ≈ €45/month incl. VAT; about 10 Bronze, 3 Silver or 6 users in a 3:1 mix cover it; one-off costs ≈ €1,000–1,900. **Open (founder):** Egyptian VAT and § 19 / reverse charge to the tax adviser (H8); whether the Azure free year applies | 0.3 | — |

## 1.5 Testing (unit, component, integration, end-to-end)

**Today:**
- 95 backend unit tests (xUnit) and 25 frontend unit tests (Vitest), run in CI on every push.
- No component tests, no API integration tests, no end-to-end suite.
- Verification is done by hand with throwaway Playwright scripts against the **real** database.

**The rule from now on:** every new feature in §1.4 ships with its tests.

| Order | Item | Days | Notes |
|---|---|---|---|
| 1 | **Separate test database** | 0.5 | A local Postgres for tests; never the real Azure database. Prerequisite for everything below. **Done 2026-12-09** (local PostgreSQL 17, no Docker; Postgres service in CI; `docs/engineering/Testing.md` §4). Outside services stubbed 2026-12-10 (`Testing:FakeExternalServices`, on by default in `scripts/test-backend.sh`; Testing.md §4) |
| 2 | **Component tests** | 0.5 setup + 1.5 | jsdom + React Testing Library in Vitest (per Next's Vitest guide), run in CI. Covers the assessment wizard steps, sign-in code form, match status actions, upgrade options (which tiers show for which user), price display incl. carry-up, collapsible sections, multi-select dropdown **Done 2026-12-10**: jsdom + Testing Library + `@vitejs/plugin-react` 5 (6 needs Vite 8; jest-dom left out, needs Vitest 5); 32 tests in 6 files: sign-in code form, upgrade options (which tiers show, Bronze→Silver credit, EGP amount, /matches open/closed rules), collapsible section, multi-select dropdown, the closed occupation picker, match status actions. The assessment wizard steps are left to the browser tests (journey 1) |
| 3 | **More unit tests where money or matching is decided** | 1 | Backend: `MatchingService` hard filters and scoring, related fields, `MatchPreferenceRanker`, eligibility, reminders and insights rules, trial expiry. Frontend: `lib/` helpers (match status, tier pricing, analytics URL cleaning) **Done 2026-12-10**: 40 backend tests: `MatchingRulesTests` (hard filters, scoring, fit labels, order), `MatchPreferenceRankerTests`, `MatchInsightsTests`, `Integration/ReminderRulesTests` (reminder rules as dry runs on the test database, trial start). Trial expiry, related fields and pricing already had tests |
| 4 | **Backend API integration tests** | 1.5 | ASP.NET `WebApplicationFactory` against the test database. Sign-in (link + code, attempt limit), tier gates (CV request, intake submit, AI summary), payment recording via the webhook (signed test events), account deletion + billing archive, admin key checks **Done 2026-12-10**: 18 tests in `tests/Novira.Backend.Tests/Integration/` (also interview practice, listing Pending → approved → matches, other field and passed deadline hidden); skipped without a test database (`docs/engineering/Testing.md` §5) |
| 5 | **End-to-end suite** | 1.5 setup + 2 | A committed Playwright suite (not throwaway scripts) against the backend + frontend + test database, in CI. Journeys: assessment → result → sign-in by code → matches; Free locked cards and trial; Stripe test-mode checkout via the webhook path; document upload with the AI check stubbed; Silver CV request; admin approves a listing → it appears for a matching user; account deletion. Phone (375 px) and desktop viewports **Done 2026-12-10**: 21 tests × phone and desktop in `frontend/e2e/`, own servers on :5081/:3001 with the stand-ins, `e2e` job in CI (`docs/engineering/Testing.md` §6). Checkout is checked up to the Stripe redirect (link + user id), then the redirect back and the webhook |
| 6 | **Accessibility checks in the end-to-end suite** | 0.3 | axe-core on every public and signed-in page (it was a one-off manual scan; now automatic) **Done 2026-12-10**: axe (WCAG 2.1 A/AA) on every page the journeys visit, fails on serious/critical; the first run found and fixed colour-only links on 11 pages, a low-contrast button, the assessment step names, a scrollable table and an unread dot |
| 7 | **Test data cleanup** | 0.3 | Restore the 10 seeded personas to their described state in the test database seed; stop testing on the real database once the test setup exists **Done 2026-12-10**: `scripts/test-backend.sh seed` creates the 10 personas on `<slug>@example.com` and 20 approved listings through the real API (safe to repeat); Salma and Dina are Silver with a Gold case (no paid Gold in the MVP); the `novira-verify` skill now verifies on the test database, never Azure (`docs/engineering/Testing.md` §1). The old personas on Azure stay as history |

AI calls in tests are always stubbed (no paid calls in CI). One manual paid check per AI feature stays part of verification when that feature changes.

## 1.6 SEO

**Today** (checked 2026-12-12 in a production build):
- per-page titles and descriptions, `robots.txt`, an 11-page sitemap, a share image;
- private pages marked `noindex`;
- every public page has its full text in the server HTML (140–1,100 words each, one H1);
- a canonical URL on every public page (2026-12-12).

Gaps:
- No real content for people searching ("Ausbildung in Germany for Egyptians", "nursing Ausbildung requirements").
- No structured data.
- No Arabic pages for Arabic searches.

| Order | Item | Days | Notes |
|---|---|---|---|
| 1 | **Keyword research** (English + Egyptian Arabic) for the target searches. **Done 2026-12-12** (`docs/research/SEO-Keyword-Study.md`): guide-page order, target phrases, nursing as the first field page. **Open:** founder runs the Google Trends check (study §4), since no volumes could be measured | 0.5 | Decides which pages to write |
| 2 | **Server-render every public page** (plans pages, signin shell, guides) so the content is in the HTML. **Done (found 2026-12-12)**: the production build already puts each public page's text, title, description and H1 in the HTML; `/` and `/funding` render per request, the rest are static | 0.5 | |
| 3 | **Guide pages**: "Ausbildung in Germany for Egyptians", "Studying in Germany from Egypt", "German level you need", "Recognition of Egyptian qualifications", "How to spot a fake Germany job offer". **Done 2026-12-12 (all 5):** `/guides/ausbildung-from-egypt`, `/guides/german-level`, `/guides/study-from-egypt`, `/guides/recognition`, `/guides/fake-job-offers` on a shared guide template (`components/guide-page.tsx`, list in `lib/guides.ts`); build record `docs/engineering/architecture/assessment-and-matching.md` "SEO guide 1". | 2 | Reuses §1.4 items 7–11; informational only (legal check) |
| 4 | **Field pages**: one public page per popular field ("Nursing Ausbildung in Germany") built on the **Career outlook** (§1.4 item 3): requirements, pay, demand, outlook and the live number of real matching listings. **Nursing done 2026-12-15:** `/fields/nursing` from `lib/field-pages.ts`, live count from `GET /opportunity-counts/by-field/{field}`. **Next:** the other fields after the Trends check (SEO study §4); salary after qualifying still missing | 0.5 (on top of §1.4 item 3) | Counts only, like the public counts endpoint |
| 5 | **Structured data**: Organization, FAQPage (plans FAQ, guides), BreadcrumbList. **Done 2026-12-15** without FAQPage (Google stopped showing FAQ results 2026-05-07): Organization on the home page, breadcrumbs on guides and field pages (`lib/structured-data.ts`). **Open:** logo image; guides index page as middle breadcrumb step (item 6) | 0.3 | No JobPosting markup: the listings belong to the Bundesagentur |
| 6 | **Sitemap includes every guide and field page; canonical URLs; internal links** from the homepage, result page and footer. Canonical URLs **done 2026-12-12** (`alternates.canonical` per public page, never in the root layout, which every route would inherit). **Done 2026-12-15:** `/guides` page listing every guide and field page (middle breadcrumb step), "Guides" in the desktop menu, "Guides for your path" on the result page, "More guides" on every guide, footer and home links | 0.3 | |
| 7 | **Page speed**: Core Web Vitals check (Lighthouse) on phone, fix the worst issues (images, map script loaded only when needed). **Done 2026-12-15** (`docs/engineering/Testing.md` §9): Sentry and SignalR loaded only when used, DaisyUI trimmed (CSS 163 → 95 KB), layout shift on `/matches` and `/account` fixed (0.6 → 0.004); public pages LCP 2.5–2.9 s. **Open:** result/matches/account are drawn in the browser (3.3–4.9 s) | 0.5 | |
| 8 | **hreflang** English/Arabic once §1.7 exists | 0.2 | **Built 2026-12-16** with §1.7 stage C (`pageAlternates`, sitemap alternates); switched on with `ARABIC_INDEXABLE` after F's check of the Arabic |

## 1.7 Arabic (G5)

Arabic for the pages a new visitor sees:
- homepage, assessment, result, sign-in, matches, plans;
- guide and field pages;
- legal pages (once their text exists).

**Plan (approved 2026-12-15).** About 7 days (the earlier 3–4 didn't count the guide pages and the signed-in interface). Four stages, each its own commit:

| Stage | What | Days | Status |
|---|---|---|---|
| A | Groundwork: Arabic under `/ar/...` (English addresses unchanged), language switch remembered in a cookie (no browser-language redirect), right-to-left layout, text in one typed dictionary per area with a test that fails on a missing translation; the Arabic home page | 1.5 | **Built 2026-12-15** (`docs/engineering/architecture/languages.md`) |
| B | Assessment, result, sign-in, the three plan pages; a full Arabic assessment run in the end-to-end suite | 3 (was 2: ≈5,500 words of text, plus the rules-engine sentences and the three fact cards) | **Built 2026-12-15** (`docs/engineering/architecture/languages.md`) |
| C | Guides, `/guides`, nursing page; hreflang (§1.6 item 8), sitemap, Arabic breadcrumbs; `/ar` pages indexable | 2 | **Built 2026-12-16** (`docs/engineering/architecture/languages.md`). Indexing waits behind one switch (`ARABIC_INDEXABLE`) for F's check of the Arabic |
| D | Signed-in pages, interface text only; storing the user's language on the account is a DB change (ask first) | 3 (was 1.5: the matches page alone has ≈60 texts plus the backend's reasons and suggestions) | Plan approved 2026-12-16: no DB field (the cookie is enough until emails get Arabic); three commits. **D1 `/ar/matches` and D2 `/ar/account` (profile, documents, messages, plan) built 2026-12-16; D3a (email-link page, editing the assessment, account deletion, interview practice) and D3b (`/my-plan`, added 2026-12-16, and the family share with `/ar/family/<token>`) built 2026-12-16** (`docs/engineering/architecture/languages.md`) |

- **Wording:** Modern Standard Arabic plus the Egyptian search terms (`docs/research/SEO-Keyword-Study.md` §3). I draft; F checks the Arabic before stage C makes it indexable.
- **Out of scope:** the listings (stay German), emails and `MessageTemplates`, admin, legal pages, AI CVs.
- **Checks per stage:**
  - English pixel comparison (16 pages × 2 widths);
  - all unit and browser tests;
  - `lang`/`dir`, no overflow at 375/1280 px, axe, screenshots viewed;
  - legal check on the Arabic wording.
- **Open from stages A–C:**
  - F checks the Arabic wording (home, assessment, result, sign-in, plan pages, the five guides, `/guides`, the nursing page); then `ARABIC_INDEXABLE = true` makes `/ar` indexable with hreflang and sitemap entries;
  - the `novira_lang` cookie goes into the privacy notice (L2);
  - the Gold agreement signing and payment steps stay English until paid Gold opens;
  - F decides one convention for number ranges in Arabic ("2–5 سنوات" shows high–low left to right; `/my-plan` uses "70–430 يورو" in a left-to-right block), see `languages.md` stage D3b.

## 1.8 Founder tasks during the MVP (the build depends on these)

1. ~~Make the §1.2 decisions~~ — done 2026-12-07.
2. Review and approve new listings as I sync them.
3. Send the About-page content: name, short bio, photo, contact email.
4. Ask 5–10 Egyptians in the target group how they'd pay online (international card? Fawry? InstaPay?).
5. Check the Arabic wording.
6. Book free startup consultations with hannoverimpuls and NBank (`docs/research/Funding-and-Support-Study.md` §4). Ask about the Gründungsstipendium Niedersachsen: amount, whether you can keep your job, when to apply, and whether the open legal questions affect eligibility. If you pay for business advice, apply for the BAFA consulting grant **before** the consulting starts.
7. **Partner contacts (added 2026-12-23, `docs/research/Market-and-Competitors-Study.md` §2):** email Expatrio or Fintiba (blocked account), one German-course provider and one health insurer for foreign students/trainees. Ask whether they pay for referrals, how much, and what they need from NOVIRA (website, company details, volume). Answers take weeks; no contract before the lawyer (H7) and the Gewerbe (H2). Every successful company in this market earns from such a second line (IDP from IELTS, Leverage Edu 16% from financial products).

## 1.9 The MVP is done when

- All §1.4 items decided "yes" are built, and every test layer in §1.5 runs green in CI.
- All 10 test personas get at least some matches, or have a clear reason shown why not.
- The guide pages and the Career outlook field pages exist in English and Arabic, every number with its source and year.
- A full journey works end-to-end against the test setup: assessment → sign-in → trial → payment (Stripe test mode) → CV request.

**Check 2026-12-21:**

| Criterion | State |
|---|---|
| §1.4 items built, CI green | Built except D-B (waits for the legal check). CI's frontend job had failed on every push since 2026-12-15: `tsc` ran before Next generated the route types. Fixed, green again from `e635dfd` |
| Personas get matches | 9 of 10 have matches on the real data (1–8 each, via `/admin/match-preview`). Karim (civil engineering, University) has 0 because all 12 civil-engineering programmes are still Pending; F's listing review fixes it. A profile with no matches now says why (no field, no approved listings in the field, or listings that ask for more education / have passed their deadline) with an "Edit your answers" link (2026-12-21) |
| Guides and field pages, English and Arabic | 5 guides and the nursing field page in both languages. More field pages wait for F's Google Trends check |
| Full journey | New `e2e/mvp-journey.spec.ts` runs it in one browser session, phone and desktop |

---

# Part 2 — Production

## 2.1 Order of production work

```
2.2 Setup & registration (F) ─┬─> 2.3 Legal & money (L, T, Stripe live)
                              │            │
                              └────────────┴─> 2.4 Launch hardening (M)
                                                   │
                                                   └─> 2.5 SEO go-live ─> 2.6 Soft launch ─> 2.7 Marketing
```

- **The domain** blocks: sign-in emails to real users, hosting, the legal pages (they need the address), Search Console.
- **The Gewerbeanmeldung** blocks: Stripe live mode with real business details, the Impressum, the tax adviser.
- **The hosting choice** blocks: the rate-limit fixes, the EU database move, production settings, a staging copy.
- **Analytics and monitoring accounts** must exist before the soft launch, otherwise it can't be measured.

## 2.2 Setup and registration (founder, can start during Part 1)

| # | Task | Rough cost | Unblocks |
|---|---|---|---|
| H1 | Buy the domain (S1) | €10–20/yr | Almost everything below |
| H2 | Gewerbeanmeldung, sole trader, Hannover (L11) | €20–60 | Stripe live, Impressum, tax adviser |
| H3 | Choose hosting; upgrade the Azure trial to pay-as-you-go so the database can be in the EU (S3). Recommended (`docs/research/Running-Costs-Study.md`): both apps on one Azure App Service B1 plan in Germany West Central next to the database; not Vercel Hobby (its terms forbid commercial use) | ~€30–45/month | Production setup |
| H4 | Verify the domain in Resend (S2) | free tier | Sign-in emails to real users |
| H5 | Sentry (EU) and Plausible accounts (S5) | €0 + ~€9/month | Monitoring, measurement |
| H6 | Check the Anthropic credit; set a monthly spending limit (P8) | usage | AI features keep working |

## 2.3 Legal and money (founder with professionals)

| # | Task | Rough cost | Needs first |
|---|---|---|---|
| H7 | One German lawyer consultation: terms of service (L1), privacy notice naming Plausible, Sentry, activity-based suggestions, the profile/CV data incl. the account name (D-A), retention periods and international transfer (L2), document-upload consent (L3), refund and withdrawal wording (P6), trial and guarantee wording (L10), guide-page wording, whether Bronze/Silver fees for matching users with Ausbildung listings count as Ausbildungsvermittlung under § 296a SGB III (only the employer may be charged; Legal.md covers it for Gold only), and the `/free-help` "What NOVIRA is" lines (G4), whether a paid site may cite BERUFENET facts and show Entgeltatlas figures (G11), whether people entering on an Ausbildung or student visa can get Berufsausbildungsbeihilfe (§ 60 SGB III; G12 leaves BAB out, G16 will only say "ask the Bundesagentur"), whether a paid tier may hold general visa-step detail (G12), whether the seven foundations tied to EU citizenship or § 8 BAföG really exclude Egyptian applicants, the privacy notice naming the stored funding reminders (G16), the privacy notice naming the family-link snapshot (90 days, opened by anyone with the link; G14), and whether the interview guide may state "you don't have to answer discriminatory questions truthfully" and the AGG two-month deadline as general information (D-C), and the privacy notice naming that interview-practice answers are sent to the AI provider (Anthropic, USA) and not stored (G15), the privacy notice naming notification emails and Resend as the sender (G6), and whether the weekly new-matches email counts as advertising under § 7 UWG (it states facts only, no upgrade pitch, and has a one-click unsubscribe; G6), whether checkout needs an express-consent step so the 14-day withdrawal right ends once the user starts using a paid month (§ 356(5) BGB; there is none today), and that the cancel-button rule (§ 312k BGB) doesn't apply because monthly access never renews by itself (2026-12-23, `docs/research/Market-and-Competitors-Study.md` §4). **Ask the § 296a question first:** it decides whether the Ausbildung side can be paid by candidates at all | ~€800–1,500 | §1.2 decisions, domain, Gewerbe |
| H8 | Tax adviser: §19 small-business exemption, VAT for non-EU customers, 8-year record keeping, Stripe invoice numbering (P5). Also: whether NOVIRA must register for Egyptian VAT on digital services (EGP 500,000 trigger, "consultancy" regardless) and the non-reclaimable reverse-charge VAT under §19 (`docs/research/Running-Costs-Study.md` §4) | ~€150–300 | Gewerbe |
| H9 | Stripe live mode: business name and address, live Payment Links with the `novira_tier`/`novira_kind` metadata, invoice footer, webhook endpoint and its secret, product names (P3/P4) | — | Gewerbe, domain, hosting |
| H10 | Pay €5 for Bronze with a real Egyptian card (yourself or someone in Egypt), then refund it (P1) | €5 | Stripe live |
| P7 | **6-month Bronze pack (decided 2026-12-23):** test a one-time 6-month Bronze payment next to €5/month at the soft launch, like GoAusbildung's one-time packs; one payment also avoids monthly card declines and Egyptian banks' monthly foreign-currency limits. Price TBD by F. Needs a new price in the four price files (`tier-pricing.ts`, `TierPricing.cs`, both calculators), `ExpiresAt` = 6 months, and a Stripe Payment Link. I build it after H10 shows how card payments from Egypt behave (`docs/research/Market-and-Competitors-Study.md` §2) | — | H10 |
| H11 | If the card test fails or users ask for it: choose an Egyptian payment provider. **Research first:** does it need an Egyptian entity? | — | H10, §1.8 answers |

**Only if Gold is paid at launch (M1 = no):**
- switch Gold payments on: `GOLD_PAYMENTS_ENABLED = true` in `frontend/src/lib/tier-pricing.ts` and the `Tier3:PaymentsEnabled=true` setting on the backend, together;
- professional liability insurance, ~€135–330/yr (L5);
- an Egyptian lawyer on Decree 272/2025 (L7);
- the §296a Ausbildung fee question (L6);
- a lawyer review of the Gold agreement and the name/business-status settings (L8);
- an immigration-lawyer referral partner (L9).

## 2.4 Launch hardening (me, after the domain and hosting exist)

| Item | Days |
|---|---|
| **Staging copy** of the app (Stripe test mode, test database) that mirrors production; the end-to-end suite runs against it before every release | 0.5 |
| T1/T2 rate limits keyed to the real visitor address (X-Forwarded-For bypass; shared backend sign-in bucket). **Built 2026-12-21** (`docs/engineering/architecture/launch-hardening.md`); deploy day: set `TRUSTED_PROXY_HOPS`/`Proxy:TrustedHops` from one real request and the shared secret on both apps | 0.5 → 0.1 |
| T3 production mode, CORS for the real domain, security headers (CSP, HSTS, frame options). **Built 2026-12-21** (`launch-hardening.md`): the backend refuses to start outside Development without `Cors:AllowedOrigins`, a 32+ character `Admin:Key` and `Proxy:SharedSecret`; deploy day: set those, `ASPNETCORE_ENVIRONMENT=Production`, `NEXT_PUBLIC_BACKEND_URL`, and "HTTPS only" on the host | 0.5 → 0.1 |
| T5 move the database from West US to the EU (with F) | 0.5 |
| Database backups: confirm Azure's automatic backup retention and do one real restore test | 0.3 |
| L2/L4/L3 build the privacy notice, terms, Impressum and upload-consent step from the lawyer's text | 1 |
| G6 email for action-needed messages (expiry, payment problem, CV delivered, weekly digest) with unsubscribe (App-Review A3). **Built 2026-12-21** (`docs/engineering/architecture/messaging.md` "G6"): one short email next to the in-app message, per-type switches on `/account/plan`, a signed unsubscribe link (`/email-preferences`) and one-click `List-Unsubscribe`. **Open:** `Users.EmailOptOut` migration on Azure (needs F's yes); real sending waits for the Resend domain; WhatsApp and trial-ending emails (L10) later | 1.2 → 0 |
| T6 Sentry source maps; switch on Sentry and Plausible | 0.3 |
| Uptime monitoring with an alert to F (frontend, backend, database health). **Health checks built 2026-12-21** (`launch-hardening.md`): frontend `/api/health` (covers backend and database) and backend `/health`, 200/503. **Open:** set up the monitor account, both URLs, alerts to F | 0.2 → 0.1 |
| T4 F sets a real admin key (replacing "123"); the backend now refuses to start in Production with a key under 32 characters | F |
| Production smoke test: sign-in email to a non-founder address (H12), a real payment (H10), a document upload, the webhook received | 0.5 |

## 2.5 SEO go-live

| Item | Who |
|---|---|
| Google Search Console and Bing Webmaster Tools: verify the domain, submit the sitemap | F (accounts), M (verification tags) |
| Set `NEXT_PUBLIC_SITE_URL` to the real domain so the sitemap, canonical URLs and share images point to it | M |
| Check indexing after 1–2 weeks; fix pages Google doesn't index | M |
| A Google Business-style profile is **not** needed (no physical office) | — |

## 2.6 Soft launch

- 10–30 real people you reach directly. Watch the funnel in Plausible (assessment started → completed → signed in → trial → paid) and errors in Sentry; fix what breaks.
- Also count failed card payments (Stripe dashboard and `/admin/revenue`), and compare the 6-month pack with monthly Bronze (P7).
- Collect real, dated testimonials, with written permission, from the first users (`docs/research/Market-and-Competitors-Study.md` §3).
- Exit criterion: strangers can sign in, see matches and pay without your help.

## 2.7 Marketing (founder)

Start only after the soft launch works. The plan (`docs/product/Plan.md` §9, sharpened by `docs/research/Market-and-Competitors-Study.md` §3):
- **Channels:** Arabic short video on TikTok (57.5m adults reach in Egypt), YouTube (53m) and Facebook (51m); Instagram and LinkedIn (~20m each) later. Paid tests on Facebook first, the only channel with reliable Egypt cost data.
- **Entry point:** the free assessment, no email needed, as every competitor opens with a free first step.
- **Headline:** no payment before you see value, no visa promises, a named person, and links to the free official services (DAAD Cairo, EGC, Make it in Germany). This is the sharpest contrast with the documented scam pattern (upfront fee, fake "scholarship", same-day pressure, no refund).
- **Before spending:** check the Meta Ad Library (Egypt; "ألمانيا", "أوسبيلدونج") to see what competitors run.
- **WhatsApp** only after someone opts in (click-to-WhatsApp ads); company address and details stay visible outside WhatsApp.
- **Not at first:** fairs and commission-paid sales staff (they clash with "no pressure").

## 2.8 Founder tasks just before production (checklist)

In order:
- H1 domain
- H2 Gewerbeanmeldung
- H3 hosting + Azure upgrade
- H4 Resend
- H5 Sentry/Plausible
- H6 Anthropic limit
- H7 lawyer
- H8 tax adviser
- H9 Stripe live
- H10 Egyptian card test
- H11 local payment provider (only if needed)
- H12 a friend signs in with a real email and confirms the code arrives
- T4 real admin key
- Search Console accounts (§2.5)

## 2.9 After launch (not now)

- Gold with payment, after the lawyer (L5–L9, B5).
- Egyptian payment methods (unless needed at H11).
- WhatsApp notifications and a phone app (G10).
- University motivation letters (D-D) and the partner links in the checklist once §1.8 item 7 has terms (Expatrio €119 + €9/month, Fintiba €159 + €9.90/month for the candidate; what they pay partners isn't published).
- Employer-paid income (B6).
- The UG company.
- Larger funding programmes (`docs/research/Funding-and-Support-Study.md` §3): develoPPP Ventures (needs a company registered in Egypt), the EU Migration Partnership Facility (join a consortium as a partner), and employer-side programmes as part of the employer pitch (B6).

**Smaller known issues:**
- missing test-document files;
- AI cost per CV request not stored;
- 401 flicker after sign-in;
- slow admin pages (2–5 s);
- proxy-route duplication;
- no per-admin audit trail.

---

## Biggest risks

1. **No visitors.** A perfect product earns nothing without §2.7. SEO (§1.6, §2.5) is the slow, free half of the answer.
2. **Empty results.** Common fields with 0 matches lose users right after the assessment (G1).
3. **Payment fails from Egypt.** H10 must happen before marketing.
4. **Sign-in emails don't arrive.** H1 + H4 + H12.
5. **Changes break things unnoticed.** Today a lot is verified by hand against the real database. §1.5 fixes that before real users arrive.
6. **The paid model for Ausbildung users.** If the lawyer says a paid matching plan counts as Ausbildungsvermittlung (§ 296a SGB III: only the employer may pay), the Ausbildung side must be free for candidates and earn from employers or partners (H7, §1.8 item 7, B6).
7. **Policy changes.** Caps in Canada, Australia and the UK cut IDP's revenue by 15% and forced ApplyBoard into layoffs. In Germany: the Chancenkarte review is due around 2027 and a Work-and-Stay agency is planned. Keep three paths (university, Ausbildung, later work) and content easy to update.

## Full item list (reference)

**Business:**
- B1 No visitors / marketing not started
- B2 Bronze sold as access to free listings
- B3 Free trial
- B4 Silver vs GoAusbildung (D-A–D-E)
- B5 Gold Ausbildung fee redesign
- B6 Employer income
- B7 Analytics off

**Payments:**
- P1 Card only, untested from Egypt
- P2 No EGP display
- P3 Stripe live mode
- P4 Stripe seller details
- P5 Tax questions
- P6 Refund policy
- P7 Cost/break-even
- P8 Anthropic credit

**Legal:**
- L1 Terms
- L2 Privacy notice
- L3 Upload consent
- L4 Impressum
- L5 Gold insurance
- L6 §296a
- L7 Egypt Decree 272/2025
- L8 Gold agreement
- L9 Immigration-lawyer referral
- L10 Trial/guarantee wording
- L11 Gewerbe now, UG later

**Setup:**
- S1 Domain
- S2 Resend
- S3 Hosting + EU database
- S4 About content
- S5 Sentry/Plausible

**Technical:**
- T1 X-Forwarded-For bypass
- T2 Shared sign-in bucket
- T3 Production mode/CORS/headers
- T4 Admin key
- T5 Database region
- T6 Source maps
- Staging, backups, uptime (§2.4)

**Product:**
- G1 Listings
- G2 Language path
- G3 Recognition
- G4 Free help + scam checklist
- G5 Arabic
- G6 Email/WhatsApp
- G7 Card-declined help
- G8 Profile page
- G9 Passed start dates
- G10 Phone app
- G11 Career outlook (pay, demand, outlook per field)
- G12 "My plan to Germany" with costs
- G13 "Is this offer real?" check
- G14 Share with family
- G15 AI interview practice (Silver)
- G16 Funding finder (scholarships and free programmes)

**Testing (§1.5):**
- test database
- component tests
- more unit tests
- API integration tests
- end-to-end suite
- accessibility in CI
- persona cleanup

**SEO (§1.6, §2.5):**
- keyword research
- server-rendered public pages
- guide pages
- field pages
- structured data
- sitemap/canonical
- page speed
- hreflang
- Search Console
