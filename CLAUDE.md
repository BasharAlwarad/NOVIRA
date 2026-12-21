# CLAUDE.md

Operating manual for Claude Code in this repo. Kept short on purpose (target < 200 lines): rules, pointers, commands. History and build records live elsewhere — see "Where things are".

## What NOVIRA is

Helps people from the Middle East/North Africa (Egypt first) find a pathway to Germany: university, Ausbildung, or (later) employment. Users take a 14-step assessment, get a client-side rules-engine verdict, sign up (magic link + 6-digit code), and see real matched opportunities. Paid tiers: Bronze €5/month (all matches), Silver €20/month (CV & cover letter, messaging), Gold €50/month + University-only success fee (full service). Prices and tier logic: `docs/product/Monetization-Strategy.md` §4.

- `frontend/` — Next.js 16 (App Router), React 19, TypeScript, Tailwind v4, DaisyUI. Owns all UI. The Tier 1 verdict (`src/lib/assessment-verdict.ts`) and eligibility check (`src/lib/eligibility-check.ts`) run in the browser, no backend.
- `backend/` — ASP.NET Core (.NET 9) minimal API, EF Core + Npgsql, Postgres on Azure (West US for now). `Program.cs` is the composition root; code is in `Models/`, `Data/`, `Services/`, `Endpoints/`, `Hubs/`.
- The browser never calls the backend directly: Next.js Route Handlers under `src/app/api/` proxy every call (`API_BASE_URL`, server-side only). **One exception:** the SignalR live-messaging connection, authenticated by a short-lived ticket, never the session token.
- External services: Stripe (Payment Links + webhook), Resend (email), Azure Blob Storage (documents), Anthropic API (document checks, CV/summary generation, university research), Bundesagentur Jobsuche API (Ausbildung listings).
- The two apps share no dependencies; the root `package.json` only exists for `npm run dev`.

## Where things are (read on demand, never all at once)

**Full index: `docs/README.md`** (every doc with "read when"). The ones needed most:

| Doc | Read when |
|---|---|
| `docs/product/MVP-Launch-Plan.md` | Picking the next piece of work. **The approved plan (2026-12-07): Part 1 MVP, then Part 2 Production** |
| `docs/decisions.md` | What was decided and when (one dated line per founder decision) |
| `docs/engineering/architecture/README.md` | Design/history of a feature — index of feature files; read only the one you need |
| `docs/legal/Legal.md` | Anything touching legal scope, consent, data, apply-on-behalf (RDG, GDPR, Egypt PDPL) |
| `docs/product/Monetization-Strategy.md` | Pricing, tiers, trial, carry-up credits |
| `docs/engineering/studies/` | Matching algorithm, match activity, automated messages (wording lives in `backend/Services/MessageTemplates.cs`) |

**Old references:** docs and code comments often say "CLAUDE.md's '<section>'" (e.g. "Pre-deployment blockers", "Known issues from …", "Account signup"). Search that section name in `docs/engineering/build-log.md` (the full CLAUDE.md as of 2026-12-07) or the architecture index.

**Where new things go:** a build record → the matching `docs/engineering/architecture/*.md` file; a decision → `docs/decisions.md`; a study → `docs/research/` or `docs/engineering/studies/` with the standard header (see `docs/README.md`). Not into this file.

## How we work (founder's standing rules)

1. **One approval per task** (approved 2026-12-21, `docs/process/Workflow-Upgrade-Plan.md`). Bug fix or small change: fix it, test it, commit and push to `dev`, then report cause, fix and proof — no "may I?" first. Feature or bigger change (several layers, payments, legal/consent, data): a short plan (goal, out of scope, data changes, how it will be checked), one "yes", then build it to the end, one commit per logical step, one report at the end.
2. **Always ask first:** changes to the real Azure database (migrations, data fixes); Stripe live mode; merging to `main`; deleting real user data; a paid AI call; new legally sensitive user-facing wording (after `novira-legal-check`); a choice between options that changes the product.
3. **Research agents** (approved 2026-12-07): for study-sized questions (several independent parts), use parallel research subagents writing findings with sources to files, then combine. Small factual questions: search directly. Official sources first; every claim with a URL; mark anything unconfirmed. Web answers end with a Sources list.
4. **Verify what the change touches, for real** before saying "works/fixed/done": a test that runs the changed code, plus a real curl or Playwright check on the warm test servers for API/UI changes — never code reading alone. Full suites only for cross-cutting changes; CI runs everything on every push, and I check its result. Levels and commands: the `novira-verify` skill.
5. **Breadth-first:** get each piece working end-to-end before polishing. Every shortcut or known gap gets tracked (in `docs/product/MVP-Launch-Plan.md` or the relevant doc), never silently dropped.
6. **Legal work is paused** (prototype): track legal items, don't push them. Still run `novira-legal-check` on user-facing wording, data collection, consent, pricing tied to outcomes, or acting for a user.
7. **Light docs:** per change, a clear commit message plus one dated line or short section in the matching `docs/engineering/architecture/*.md`. The MVP plan only when an item changes status; this file only when a rule or deploy blocker changes. The founder runs `/doc-sync` before a release or when docs drift.
9. **A new session per task** (`/clear`): this file, the plan and git carry the state.
8. **Opinion first:** give a recommendation, not a survey of options.

**Tooling:** stack-specific rules load from `.claude/rules/backend.md` / `frontend.md` when those files are touched. Research goes through the `novira-research` skill (parallel `researcher` agents, which may only write to `docs/research/notes/`). Hooks (`.claude/hooks/`): ESLint on every edited frontend file; a Stop hook runs `tsc` + `vitest related` / the backend build on files edited in the turn and sends failures back; a guard blocks `dotnet ef database update` without `NOVIRA_TEST_DB=1` (after the founder's yes for Azure: `NOVIRA_AZURE_OK=1`) and stopping the founder's :3000/:5080. Deny rules (`.claude/settings.json`) block pushing to `main` and force pushes.

## Hard rules

- `frontend/src/lib/account-events.ts` stays uncommitted (listed in `.git/info/exclude` on this machine).
- Commits end with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. Work happens on `dev`; `main` is for PRs.
- Never print secrets or the DB password. Never put the user's email or personal details into external requests.
- Never restart the founder's own dev server on :5080/:3000 — run isolated instances (backend :5081, frontend :3001 with `NOVIRA_VERIFY_DIST_DIR=.next-verify`) for verification.
- Test with throwaway accounts or the seeded personas, then restore/delete test data and confirm the cleanup. Throwaway scripts go in `frontend/verify/` (gitignored) or the scratchpad, deleted afterwards.
- Real paid AI calls only when the test needs them; say when one was made.
- User-facing wording: facts about a path or programme, never personal predictions — "you may be able to apply", never "you qualify" / "your chances" / a guarantee. Gold: "help you apply", never "apply on your behalf". Numeric fit scores are never shown.
- The matching/AI layer only selects and explains verified data; it never invents institutions, programmes or numbers. Unknown values stay `null`, never guessed.
- Opportunities are never auto-published: every new row (sync, manual, AI research) lands `Pending` for admin review.
- Use they/them for anyone whose pronouns aren't stated.

## Technical gotchas (non-obvious, learned the hard way)

- **Enums stored as Postgres ints:** only append new members, never insert or reorder. `LanguageLevel` deliberately interleaves the German CEFR scale and the casual English scale with distinct values (see the enum's comment) — don't "clean it up".
- **Occupation fields** are a 110-value slug list owned by the frontend; the backend keeps them as plain strings (no C# enum copy). An opportunity without an occupation field matches nobody and can't be approved. `OccupationFieldMapper.cs`: check specific compound German titles before generic ones (`Kfz-Mechatroniker` before `Mechatroniker`).
- **AI structured output:** every C# record bound to model JSON needs `[JsonPropertyName]` (deserialization is case-sensitive; missing it silently yields nulls), and every nested schema object needs `additionalProperties: false`. Stream long calls (`CreateStreaming`); log real token usage.
- **Blob SAS URLs:** use `Uri.AbsoluteUri`, never `ToString()`; sanitize titles before they become blob names.
- **Prices live in four places** that must agree: `frontend/src/lib/tier-pricing.ts`, `backend/Services/TierPricing.cs`, `Tier2PricingCalculator.cs`, `Tier3PricingCalculator.cs` (tests check this). Each Gold amount needs a matching Stripe Payment Link.
- **Payments** are recorded once by `PaymentRecorder`, whichever comes first: the redirect (`/purchases/verify-session`) or the Stripe webhook. Paid-but-unrecordable sessions go to "Payments needing attention" on `/admin/revenue`, never dropped.
- **Bundesagentur API:** search is `pc/v6/jobs` (v4 search returns 403); single listing lookup is `pc/v4/jobdetails`. Most listings state no pay, language level or deadline — leave those `null`.
- **Backend rate limits** partitioned by IP are one shared bucket (all traffic comes through the Next.js proxy). Per-user limits need an endpoint filter after `SessionAuthFilter` (see `UploadRateLimitFilter.cs`).
- **Email:** Resend's domain isn't verified, so mail only reaches the founder's own address. Test sign-ins via `/admin/dev-links` (dev-only magic links, codes and deletion links).
- **Next.js 16** differs from training data — read `frontend/AGENTS.md` and `node_modules/next/dist/docs/` before writing framework code.
- **Playwright:** Tailwind `uppercase` changes `innerText()`; match case-insensitively.
- The Azure DB is in West US: each round trip ~170 ms from here, so count queries on hot paths.

## Current phase

**Now:** `docs/product/MVP-Launch-Plan.md` Part 1 (approved 2026-12-07). §1.4 product build and §1.5 testing are built, except D-B (waits for the legal check). G1 waits on the founder's review of the Pending listings, then a check of the 4 personas' matches. §1.6 SEO is built (5 guides, `/guides`, nursing field page, structured data, page speed, hreflang behind the Arabic switch) except more field pages (wait for the founder's Google Trends check). Current: §1.7 Arabic, 4 stages (plan in §1.7): stages A (groundwork, `/ar` home page), B (assessment, result, sign-in, plans) and C (guides, `/guides`, nursing page, hreflang, sitemap) built. `/ar` stays `noindex` until the founder has checked the Arabic, then `ARABIC_INDEXABLE = true` in `lib/i18n`. D (signed-in pages, no DB language field) built: D1 `/ar/matches`, D2 `/ar/account`, D3a (sign-in link, edit answers, deletion, interview practice), D3b (`/my-plan`, family share). §1.7 now waits on the founder's check of the Arabic.

**Still deferred** (don't build unless asked): opening document upload to real users (waits for the legal review of consent wording); paid Gold at launch (MVP has "Request a call" only); company formation and lawyer work (founder, parallel).

## Do not deploy until (open blockers)

Full context per item in the build log, "Pre-deployment blockers", and `docs/product/MVP-Launch-Plan.md` §2.4.

- Resend sending domain verified (most urgent: without it nobody but the founder can sign in).
- Rate limits: built (`docs/engineering/architecture/launch-hardening.md`); set `TRUSTED_PROXY_HOPS`/`Proxy:TrustedHops` from one real request on the host, and `PROXY_SHARED_SECRET`/`Proxy:SharedSecret` on both apps.
- `ASPNETCORE_ENVIRONMENT=Production`, `Cors:AllowedOrigins` = the real https origin, `NEXT_PUBLIC_BACKEND_URL` = the backend's https address, "HTTPS only" on the host. Security headers and the startup check are built (`launch-hardening.md` T3): outside Development the backend refuses to start without these settings.
- Database moved to an EU region.
- `Admin:Key` changed from the dev value to a long random secret (32+ characters, enforced at startup).
- Stripe Live Mode: all Payment Links with `novira_tier`/`novira_kind` metadata and invoice settings, webhook endpoint + `Stripe:WebhookSecret`, seller details.
- `Tier3Agreement:FounderFullName` / `BusinessStatus` secrets set (only if Gold is paid).

## Commands

```
npm run dev                 # repo root: backend :5080 + frontend :3000 together

# frontend/
npm run dev | build | start | lint
npm test                    # Vitest: src/**/*.test.ts (logic), *.test.tsx (components, jsdom)
npx playwright test         # browser tests, own servers on :5081/:3001 (docs/engineering/Testing.md §6)
npx tsc --noEmit

# backend/
dotnet run                  # API on :5080
dotnet build
dotnet watch run

# repo root: local test database (docs/engineering/Testing.md §4)
scripts/test-backend.sh migrate | scripts/test-backend.sh   # backend :5081 on novira_test
scripts/test-backend.sh seed        # (re)create the 10 personas + 20 listings

# tests/Novira.Backend.Tests (Release: Debug is locked while dotnet run is up)
dotnet test -c Release
```

CI (`.github/workflows/ci.yml`) runs lint, type check, tests and build for both apps on every push. Dependabot runs weekly. Sentry and Plausible are wired in but off until their DSN/domain are set.
