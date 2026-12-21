# NOVIRA — Testing

Split out 2026-10-20, at the founder's own request, specifically so this doesn't get mixed into — or read every time someone touches — `docs/engineering/architecture/README.md` (shipped-feature build history) or `CLAUDE.md` (current phase status). This file is a different, ongoing concern: **test data, fixtures, and methodology**, not a feature and not a business/legal decision. Read before adding new test personas, changing the persona seed, or working on the document-verification pipeline's test fixtures.

Like every doc here except `CLAUDE.md`, this is read on demand, not auto-loaded.

---

## 1. The 10 test personas (local test database, seed built 2026-12-10)

Ten synthetic Egyptian personas in 10 different `OccupationField` values, for checking matching, the tiers, documents and Gold cases by hand against varied data.

- **Create or reset them:** `scripts/test-backend.sh seed` (repo root, local test database migrated, §4). It builds the backend, starts its own instance on :5089 with the stand-ins on, runs `scripts/seed-test-data.mjs`, and stops it again (about 10 s). Safe to repeat: it first deletes the earlier seed personas and `[test] Seed:` listings, then creates them again.
- **Addresses:** `<slug>@example.com` (e.g. `ahmed-nursing@example.com`). No mail is sent: sign in on a :5081 backend with the stand-ins and read the code from `/admin/dev-links` or `GET /dev/fake-email?to=` (§4). Stand-in data is in memory, so stored document files are gone after a restart; the rows stay.
- **How it's built:** only through the real API: sign-up, assessment, CV details (`PUT /intake`), document upload (synthetic PDFs whose `NOVIRA-TEST-*` lines steer the stand-in document check, see `FakeDocumentVerifier`), admin review, payment through the stand-in Stripe plus a signed webhook, Gold request and admin status change. So the real rules run: approved documents fill the `Verified*` fields, a red flag sets `FraudFlagged`.
- **Listings:** 20 approved `[test] Seed:` listings, one in Berlin and one in Munich for each persona's field, so every persona has matches.

| Persona (slug) | Full name | Career / `OccupationField` | City | Path | Plan | Documents | Gold case |
|---|---|---|---|---|---|---|---|
| `ahmed-nursing` | Ahmed Mostafa Hassan | Nursing | Cairo | University | Silver | Passport + Education cert, both Approved | Requested |
| `mariam-software` | Mariam Youssef Ibrahim | Software Development | Alexandria | University | Bronze | Passport, Approved | — |
| `omar-mechanical` | Omar Khaled El-Sayed | Mechanical Engineering | Giza | University | Free, in the trial | none | — |
| `nour-finance` | Nour Ahmed Fathy | Accounting & Finance | Mansoura | University | Silver | Passport **PendingReview**, Education cert Approved | — |
| `youssef-hotel` | Youssef Tarek Aboul-Fotouh | Hotel Management | Hurghada | Ausbildung | Bronze | Passport + Language cert (German B1), both Approved | — |
| `salma-electrical` | Salma Reda Abdallah | Electrical Engineering | Cairo | University | Silver | Passport + Education cert, both Approved | ConsultationScheduled |
| `karim-civil` | Karim Adel Mansour | Civil Engineering | Tanta | University | Free, trial ended | Passport **Denied** (expired) | — |
| `hana-cybersecurity` | Hana Sherif Zaki | Data & Cybersecurity | Alexandria | University | Bronze | Passport **FlaggedRed** (`FraudFlagged`) | — |
| `mohamed-electrician` | Mohamed Ehab Gaber | Electrician | Zagazig | Ausbildung | Silver | Passport, Approved | — |
| `dina-culinary` | Dina Walid Fahmy | Culinary Arts | Luxor | Ausbildung | Silver | Passport, Approved | ConsultationScheduled |

**Differences from the 2026-10-20 set:** Gold can't be paid in the MVP ("Request a call" only), so Salma and Dina are Silver payers with a Gold case at `ConsultationScheduled` instead of paid Gold at `ActiveSearch`/`Secured`. The old QA junk documents aren't recreated.

**The old set on Azure (history):** the original personas were seeded 2026-10-20 into the real Azure database on the founder's own Gmail `+tag` addresses, through a temporary admin endpoint that was removed right after. They're still there with some QA leftovers (Denied junk documents on Mariam, Omar and Nour; one "QA test message" on Ahmed). Don't use them for new checks; use the local seed above. The casing bug found during that pass (fake extraction JSON in camelCase, so `Verified*` fields didn't promote) is why the new seed goes through the real upload pipeline instead of writing rows.

---

## 2. Document-verification pipeline test fixtures — planned 2026-10-20, not yet built

**Goal**: a reusable folder of fake PDF/image documents (passports, education certificates, language certificates) to exercise the real upload → AI-verification → admin-review pipeline end-to-end, for manual testing before real user submissions ever open up (`CLAUDE.md`'s Deferred list — that gate is unaffected by this; these stay the founder's own synthetic documents, the existing carve-out).

### 2.1 Research grounding (not guessed)

**What the pipeline is actually designed to catch** — from `DocumentVerificationService.cs`'s own prompt and structured-output schema, the real ground truth for what's worth testing. The prompt's own example concerns, verbatim: *"name on document does not match profile," "document appears expired," "image is blurry," "possible signs of tampering," "uploaded label does not match the actual document type."* Any test case should map onto one of these five — testing for something the AI was never asked to check wouldn't produce a meaningful signal.

**Broader identity-verification research** ([arXiv survey on ID document attack/detection](https://arxiv.org/pdf/2607.01442), [Sumsub](https://sumsub.com/blog/ai-fake-id-challenge-for-kyc/), [Gridlines](https://gridlines.io/blogs/?p=5315)): most of the sophisticated failure modes in this space (AI-generated synthetic IDs, liveness-check bypass, face-swap fraud) are genuinely out of scope for NOVIRA's pipeline — it's a single vision-extraction call with mandatory human review, not a biometric/liveness system. Deliberately not designing tests against capabilities the system was never built to have.

**Real Egyptian passport format** ([PRADO](https://www.consilium.europa.eu/prado/en/EGY-AD-01001/index.html), [IRB Canada via ecoi.net](https://www.ecoi.net/en/document/2064764.html)): 52-page booklet, biodata page carries passport number/full name/DOB/place of birth/nationality/sex/issue+expiry dates/issuing office/profession, laminate with a repeated small photo, security thread, UV features, coat-of-arms watermark. **Current Egyptian passports don't separate given name from surname** — one combined full-name field, useful for making fixtures realistic.

**Real Egypt-specific document fraud patterns** ([al-bab.com](https://al-bab.com/blog/2020/09/degrees-deception-how-fake-universities-targeted-middle-east), [Gulf News](https://gulfnews.com/amp/story/world%2Fgulf%2Fkuwait%2F142-kuwaitis-found-to-be-holding-fake-university-degrees-from-egypt-1.92657914)): documented real cases of (a) forged certificates bearing the names of real, legitimate universities (e.g. Cairo University), sold by insiders, and (b) entirely fake foreign "universities" (diploma mills) issuing real-looking diplomas — including one real case issuing fake **nursing** degrees specifically. Neither is something a vision-extraction call can actually catch (it can't verify institutional legitimacy against an external registry) — which is itself the right thing to test: confirming the AI extracts data faithfully and stays in its lane (flags for human judgment) rather than overclaiming a verdict on institutional legitimacy it was never asked to make.

**German Anerkennung (credential recognition) research** ([germanworldcenter](https://germanworldcenter.learnworlds.com/common-mistakes-in-the-recognition-process-and-how-to-avoid-them)): a recurring real problem is a degree title that doesn't map cleanly to a standard category. Lines up directly with the schema's own instruction to leave `occupationField` blank rather than guess when ambiguous — worth testing the *conservative-abstention* behavior specifically, not just "does it catch problems."

### 2.2 The scenario matrix (10 personas, ~17 documents)

| Persona | Document(s) | Category tested |
|---|---|---|
| Ahmed (nursing) | Passport (clean) + Education cert (clean) | happy path |
| Mariam (software) | Passport (clean) + a document uploaded under the wrong type label | "label doesn't match actual document" |
| Omar (mechanical) | Passport with a past expiry date | "document appears expired" |
| Nour (finance) | Passport, deliberately blurry | "image is blurry" |
| Youssef (hotel) | Passport (clean) + Language cert (clean) | happy path |
| Salma (electrical) | Passport (clean) + Education cert showing a different name | "name does not match profile" |
| Karim (civil) | Passport (clean) + Education cert with an ambiguous/non-standard degree title | `occupationField` correctly left blank, not guessed |
| Hana (cybersecurity) | Passport with visual tampering cues (inconsistent fonts/mismatched lighting) | "possible signs of tampering" |
| Mohamed (electrician) | Passport (clean) + an unrelated image uploaded as a passport | `documentTypeCategory: Other` |
| Dina (culinary) | Passport (clean) + a certificate from a real-named institution citing a credential that doesn't exist | AI extracts faithfully without claiming to verify institutional legitimacy (a human call, per the diploma-mill research above) |

Roughly half clean, half deliberately broken — covers the real failure modes the pipeline is supposed to catch, not just the easy cases.

### 2.3 Folder structure

```
user_fake_documents/
  Ahmed_Mostafa_Hassan/
    passport.pdf
    education_certificate.pdf
  Mariam_Youssef_Ibrahim/
    ...
```
One folder per persona, named by full name, at the repo root. **Gitignored — never committed**, same reasoning as any other local-only test fixture (and the same discipline `frontend/verify/`'s own throwaway scripts already follow, see §3 below).

### 2.4 Generation + real-cost plan — built and verified live 2026-10-20

Fixtures generated programmatically with `pdf-lib` (Node — Python isn't available in this environment) — simple, clearly-synthetic layouts with obviously placeholder data, not sourced/scraped from anywhere, each carrying a small red "SYNTHETIC TEST DOCUMENT — NOT REAL" corner marker so nothing in that folder could be mistaken for or misused as a real document. All **17 files generated** into the exact folder structure in §2.3 (visually spot-checked after generation, not just trusted to have run without error). One real fixing step during generation: `pdf-lib`'s standard Helvetica/Times fonts can't encode Arabic glyphs (`WinAnsi cannot encode "ج"`) — the passport layout's bilingual labels ("Full Name / Arabic", "PASSPORT / Arabic") were simplified to English-only rather than embedding a custom Arabic-capable font, since the Arabic text wasn't load-bearing for what these fixtures test.

**Real-pipeline sample upload (3 of 17, real paid Claude Opus 5 vision calls) — run against an isolated backend instance on :5090 (never the founder's own :5080/:3000), via direct `curl` through the real `/auth/request-link` → `/auth/verify` → `POST /documents` flow against three of the already-seeded personas:**

- **Ahmed (happy path, clean passport)** — AI correctly extracted every field (name, DOB, nationality, passport number, 2029 expiry) and set `nameMatchesProfile: true`. Notably, it also **independently caught the fixtures' own "SYNTHETIC TEST DOCUMENT" watermark** and flagged it as a reason the document "cannot be used to verify identity," plus flagged the missing MRZ/photo/security features — real evidence the model is reading actual page content, not pattern-matching a passport-shaped layout. A good sign for the pipeline, if a mildly inconvenient one for fixture design going forward (every fixture will trigger this same flag — see note below).
- **Omar (expired passport)** — correctly triggered the targeted concern: *"Document is expired — date of expiry 2023-05-01 has passed; a renewed passport should be requested."* Confirms "document appears expired" detection works end-to-end, not just in the schema.
- **Hana (tampering-cues passport, mismatched font on the name field)** — attempted under Hana's own account first; correctly **blocked outright** with the real fraud-block error message (`"Uploads are currently unavailable for this account..."`), because Hana's persona already carries `FraudFlagged = true` from the `FlaggedRed` document seeded in §1 — an unplanned but accurate re-confirmation that the 2026-08-28 fraud-block fix (`CLAUDE.md`'s "Known issues from code review") still holds. Re-uploaded the same file under Omar's (unflagged) account to actually see the AI's read: it did **not** produce a tampering-specific flag — the generic synthetic-watermark/missing-MRZ flags dominated instead. Real finding, not a pipeline bug: a plain font-family swap on one field is too subtle a visual cue for this model to call out specifically as tampering. Worth knowing if a stronger tampering test is ever needed (e.g. visibly misaligned text, inconsistent field spacing).

**Known limitation found by this test, not a defect**: because every fixture carries the "SYNTHETIC TEST DOCUMENT" marker (a deliberate, correct safety choice — see this section's opening paragraph), every fixture will always also trigger a "not genuine, carries a synthetic watermark" flag alongside whatever specific concern it's designed to test. This doesn't prevent confirming each specific category (expiry/blur/name-mismatch/etc. still show up as their own distinct flags), but it means these fixtures can never produce a *zero-flags* "fully clean" result — there isn't a way around this that doesn't compromise the no-real-document-confusion safety property, so it's accepted as-is.

The remaining 14 files (Mariam's mislabeled upload, Nour's blurry passport, Youssef's passport+language cert, Salma's name-mismatch cert, Karim's ambiguous-field cert, Hana's own passport re-test once unflagged, Mohamed's clean passport + unrelated-image upload, Dina's passport + fictitious-institution cert) are generated and ready in `user_fake_documents/` for the founder's own on-demand manual testing — not auto-uploaded, to avoid unnecessary real API spend beyond this confirmatory sample.

---

## 3. General testing conventions (pointer, not duplicated)

The throwaway-script convention (`frontend/verify/`, gitignored, deleted after each use), the `novira-verify` skill's "verify for real" checklist, and the isolated-instance pattern (:5081/:3001 on the local test database, never touching the founder's own :5080/:3000) are documented in `.claude/skills/novira-verify/` — not restated here to avoid two copies drifting apart. This file is specifically about *persistent* test data/fixtures (the persona seed, the document-fixture folder), which is a different thing from the *throwaway* scripts that convention covers.

## 4. Local test database (built 2026-12-09, MVP plan §1.5 item 1)

A separate PostgreSQL database for tests and verification, so they stop writing to the real Azure database.

- **Where:** `novira_test` (role `novira_test`) on the PostgreSQL 17 installed on the founder's machine (Windows service `postgresql-x64-17`, port 5432). No Docker. The connection string is in the backend's user-secrets as `ConnectionStrings:TestDatabase`; its password is random and was never printed.
- **Create it** (once): `powershell -ExecutionPolicy Bypass -File scripts/create-test-db.ps1` from the repo root (asks for the local `postgres` password; safe to run again).
- **Migrate:** `scripts/test-backend.sh migrate`. **Run the backend on it:** `scripts/test-backend.sh` (port 5081).
- **Safety check:** both commands set `NOVIRA_TEST_DB=1`. The backend then reads `ConnectionStrings:TestDatabase` and refuses to start unless its host is `localhost`/`127.0.0.1`/`::1` (`backend/Data/DatabaseConnection.cs`, tests in `DatabaseConnectionTests.cs`). Without the variable nothing changes.
- **Reset it:** `DROP DATABASE novira_test` as `postgres`, run the create script again, then migrate.
- **CI:** the backend job starts a Postgres 17 service and applies every migration to it before the tests, so a migration that can't build the schema from scratch fails the push.
- **Test data:** starts empty; `scripts/test-backend.sh seed` adds the 10 personas and 20 listings (§1). Never copy real data from Azure.
- **Sign-in rate limit:** the backend allows 20 sign-in requests per minute per address by default; `RateLimits:AuthPerMinute` raises it for the seed and the browser tests (both set 1000), since all their traffic comes from one machine.
- **Stand-ins for the outside services (built 2026-12-10, testing track Stage 1):** `scripts/test-backend.sh` runs with `Testing:FakeExternalServices=true`, so email, Blob storage, Stripe and the three AI features (document check, CV/summary, interview feedback) are replaced by in-memory stand-ins in `backend/Services/Fakes/`: no mail sent, nothing uploaded to Azure, no paid call. AI results start with "[test]".
  - The setting only works in Development with `NOVIRA_TEST_DB=1`; anywhere else the backend refuses to start (`TestingMode.cs`, tests in `TestingModeTests.cs`). It replaces the G15-only `InterviewPractice:FakeAi`.
  - Dev-only routes that exist only with the stand-ins on (`Endpoints/FakeServicesEndpoints.cs`): `GET /dev/fake-email?to=` (mail "sent" to an address), `POST /dev/fake-stripe/sessions|payment-links|invoices` (register a Stripe object, snake_case JSON as Stripe returns it), both behind `X-Admin-Key`; `GET /dev/fake-storage/{blob}` serves stored files (what the document links point to).
  - `scripts/test-backend.sh --real` runs on the test database with the real keys, for the one manual paid check per AI feature.
  - Stand-in data lives in memory and is gone after a restart.
- **Verified 2026-12-09:** all migrations applied to the empty database; a sign-in on :5081 created a user in `novira_test` and not in Azure (searched through a separate :5082 instance on Azure: none); a non-local host made the backend refuse to start; the test user was deleted and the deletion confirmed.

## 5. Backend API tests (built 2026-12-10, MVP plan §1.5 item 4)

`tests/Novira.Backend.Tests/Integration/` starts the real backend in memory (`WebApplicationFactory<Program>`) on the local test database with the stand-ins on (§4). They run with the other backend tests: `cd tests/Novira.Backend.Tests && dotnet test -c Release`, and in CI's backend job.

- **Setup** (`TestApp.cs`): sets `NOVIRA_TEST_DB=1`, `Testing:FakeExternalServices=true`, a fixed test `Admin:Key` and `Stripe:WebhookSecret` (as environment variables, so they beat user-secrets); removes the hourly reminder job; gives every request its own client address so the per-IP sign-in limits don't trip. All API tests share one app (one xUnit collection) and run one after another.
- **Test data:** each test signs up its own `it-<random>@example.com` users through the real API and creates `[test]` listings through the admin API; after the test it deletes the users (admin delete), their archived test payments and the listings, and checks they're gone.
- **Skipped** with a message when `ConnectionStrings:TestDatabase` isn't set (user-secrets locally, an environment variable in CI). Set but unreachable means the tests fail, on purpose.
- **Covered:** sign-in by code (email captured by the stand-in), link single use, the 5-attempt code limit; Silver gates refuse Free (also in trial) and Bronze, and let Silver past (CV request, intake submit, AI summary, interview practice); the webhook records a payment once (with retries, before or after the redirect), a wrong signature or unpaid session records nothing; account deletion moves payments to the billing archive; admin routes refuse a missing or wrong key and a user session; a new listing is Pending until approved, then matches; a listing in another field, without a field, or past its deadline doesn't reach the user.
- **Shown to catch a break (2026-12-10):** opening CV requests to Bronze made the tier-gate test fail.

## 6. Browser tests (built 2026-12-10, MVP plan §1.5 items 5 + 6)

Playwright in `frontend/e2e/` (config `frontend/playwright.config.ts`), on a phone (375 px) and a desktop (1280 px) viewport. Run from `frontend/`: `npx playwright test` (one file: `npx playwright test e2e/matches.spec.ts`; one size: `--project=phone`). Needs the local test database (§4) migrated; nothing else.

- **Servers:** Playwright starts the backend on :5081 (test database, stand-ins on, fixed test `Admin:Key` and webhook secret from `e2e/support/env.ts`) and a production build of the frontend on :3001 built into `.next-e2e` (fixed stand-in Stripe links). It never touches :3000/:5080. Locally a pair already running on those ports is reused: start it with `scripts/verify.sh up` (since 2026-12-21: same settings, frontend in `next dev` with hot reload, backend built into `backend/bin/verify`; `verify.sh backend` after backend changes, `verify.sh down` to stop). A full run takes about 4 minutes on the warm dev servers, 3 minutes plus the build on Playwright's own production build. For a single change run only the affected spec (`e2e/<area>.spec.ts`, `--grep`, `--last-failed`); CI runs everything.
- **Test data:** each test creates `e2e-<random>@example.com` users through the API and `[test]` listings through the admin API (`e2e/support/api.ts`, fixture `data` in `e2e/support/fixtures.ts`) and deletes them afterwards through `POST /dev/test-data/cleanup`. Each test sends its own `X-Forwarded-For`, like separate visitors (the frontend limits sign-in requests per address).
- **Test-only backend routes** (only with the stand-ins on, admin key, `@example.com` users / `[test]` listings only; `Endpoints/FakeServicesEndpoints.cs`): `/dev/test-data/cleanup`, `/dev/test-data/end-trial/{userId}` (trial ended now), `/dev/test-data/deletion-due/{userId}` (skips the 7-day cooling-off).
- **Journeys:** (1) assessment → result → sign-in by code → matches; (2) Free after the trial: one open match per path, the rest locked; during the trial all open; (3) Bronze: the pay link carries the user id to Stripe (redirect read, Stripe's page never opened), the redirect back and the webhook record it once, all matches open; (4) document upload with the stand-in AI check, admin approval; (5) Silver CV request → admin generates and delivers → PDF download from Messages; (6) a Pending listing isn't shown, the admin approves it on the admin page, it appears; (7) interview practice for Silver, locked for Free; (8) family link opens without the email and stops after "turn off"; (9) account deletion by email confirmation, the session ends, signing in after the cooling-off fails; (10) ten public pages load.
- **Accessibility:** `expectAccessible(page)` runs axe (WCAG 2.1 A and AA) on every page visited and fails on "serious" or "critical" findings. It waits for fade-ins first.
- **CI:** job `e2e` in `.github/workflows/ci.yml` (Postgres service, migrations, Chromium). On failure the HTML report, traces and screenshots are kept as the `playwright-report` artifact for 7 days; open a trace with `npx playwright show-trace <trace.zip>`.
- **Shown to catch a break (2026-12-10):** with the approved-listings cache no longer refreshed on approval, journey 6 failed.

## 7. Component tests and rule tests (built 2026-12-10, MVP plan §1.5 items 2 + 3)

- **Component tests** (frontend): Vitest with jsdom and React Testing Library, set up per Next's own guide (`node_modules/next/dist/docs/app/guides/testing/vitest.md`). A `*.test.tsx` file next to the component, first line `// @vitest-environment jsdom`; the `*.test.ts` logic tests keep running in Node. `vitest.setup.ts` unmounts and clears `localStorage` after each test. API modules (`@/lib/api/*`) and `next/navigation` are mocked: no backend, no network. Payment Links read at import time are set with `vi.hoisted` (placeholder URLs).
- **Covered:** sign-in code form (where it goes, error and rate-limit text, button while checking); upgrade options (tiers per plan, Bronze→Silver credit, EGP amounts, Gold hidden with a case, the /matches open/closed rules); collapsible section; multi-select dropdown ("None" clears the rest, click outside closes); the closed occupation picker on /account; match status actions (applied, saved, not interested with optional reason, Rejected asks why, undo, save errors).
- **Rule tests** (backend, `tests/Novira.Backend.Tests`): `MatchingRulesTests` (deadline, education minimum, verified over self-reported, every scoring factor, fit labels, order and stable ties, Bundesagentur link fallback), `MatchPreferenceRankerTests` (re-order only, one fit level, thresholds), `MatchInsightsTests` (3-mark patterns, referral tips, at most 3, no percentages or "chances"). `Integration/ReminderRulesTests` runs `ReminderService` as a dry run for one test user on the test database (access ending/last day/ended, profile reminder window, one nudge a week, a payment holds nudges back, saved-deadline reminders not capped, follow-ups on applications, nobody pending deletion) and checks the 14-day trial starts once at the first sign-in.
- **Shown to catch a break (2026-12-10):** removing the Bronze→Silver credit and letting "None" combine with other answers each failed a component test; a 2-mark "pattern" and switching off the weekly nudge cap failed three backend tests.

## 8. Dependency security (checked 2026-12-11)

- **Fixed:** Next.js 16.2.9 → 16.5.1 (25 advisories, incl. remote code execution in image optimization), `eslint-config-next` with it, `npm audit fix` for `ws`, `nanoid`, `source-map-js`, `baseline-browser-mapping`; backend `System.Text.Json` pinned to 10.0.16 (two denial-of-service advisories in the 10.0.6 that Anthropic/Azure.Storage pull in). After: `npm audit --omit=dev` 0, `dotnet list package --vulnerable --include-transitive` none; build, lint, type check, 273 backend + 112 frontend tests and 42 browser runs pass.
- **Fixed 2026-12-12 (test tooling only, never shipped):** Vitest 3 → 5.1.2 cleared its 3 advisories (`vitest`, `@vitest/mocker`, `tinypool`). Vitest 5 needs `@types/node` 22+, so that moved from 20 to `^22` (CI runs Node 22). No config change was needed. Full `npm audit` (dev included): 0. jest-dom 8 would now fit, but isn't added: the plain assertions work. **Watch:** twice on 2026-12-12 a local run failed every file before any test started ("no tests"), then passed on the next run; seen again the same day in streaks of several runs. The error: `Vitest failed to find the current suite` at the `afterEach` in `vitest.setup.ts`. Not caused by a duplicate Vitest copy (`npm ls` shows one), Next builds, new test files or the `results.json` order (each tried); clearing `node_modules/.vite/vitest` sometimes ends a streak. No matching Vitest issue found. **Tried 2026-12-12, not a fix (undone):** moving the cleanup out of the setup file into the component tests removed that error site, but a streak of 15 failing runs followed anyway (error not captured), then 66 passing runs, so the setup file stayed. Also ruled out: a lowercase working folder (`c:\users\…`). Seen twice more the same day, each time right after editing files and running tsc and lint, in streaks of about two minutes. A failing run spends ~99 % of its time on "environment" (normal: ~60 %). Once a streak ended, `--pool=threads`, `--no-file-parallelism` and the default all passed, so none of them was tested inside a streak. Neither dev server nor another Node process was running. Once more after a Playwright run (its build included), 2 runs failed in that command; the next command's 5 runs (default, `--pool=threads`, `--no-isolate`) all passed. Each streak so far ended when a new shell command started, except one that lasted a whole 15-run loop. On 2026-12-15 a streak lasted 8 runs over 4 commands (default, `--pool=threads`, `--no-isolate` all failed); it ended after `git stash` and `git stash pop` rewrote the changed files, and the clean HEAD passed in between. Later the same day (stage B, right after a Playwright run) a streak lasted 9 runs over 5 commands, clearing `node_modules/.vite/vitest` didn't end it; it ended after `touch vitest.setup.ts`, so rewriting the setup file may be what ends a streak (as the stash/pop did). The cause is still open: so far it shows up only in streaks, never on demand, and never in CI as far as we know. If it appears again, keep the full log of a failing run.
- **Note:** Next 16.5 moved its bundled docs from `docs/01-app/02-guides/…` to `docs/app/guides/…`.
- **How to check:** `npm audit --omit=dev` in `frontend/`, `dotnet list package --vulnerable --include-transitive` in `backend/`. Dependabot also runs weekly.

## 9. Page speed (measured 2026-12-15, MVP plan §1.6 item 7)

**How to repeat:** production build on :3001 (`NOVIRA_VERIFY_DIST_DIR=.next-e2e`), test backend on :5081 with the e2e test keys (as in `playwright.config.ts`).
- Public pages: `npx -y lighthouse@12 <url> --only-categories=performance --chrome-flags="--headless=new"` (phone preset: simulated slow 4G, 4x slower CPU), with `CHROME_PATH` set to Playwright's Chromium; 3–5 runs, median.
- Pages drawn in the browser (result, matches, account) can't be reached by Lighthouse: a Playwright script in `frontend/verify/` with the same throttling applied through CDP (562.5 ms latency, 1.47 Mbit/s, CPU 4x), a test user created and deleted through the API, LCP and CLS from `PerformanceObserver`.
- Local numbers are better than a real phone on a real network, even throttled. **TBT is not reliable on this machine:** the home page ranged 62–1,663 ms across runs of the same build, mostly "unattributable" (other work on the computer). Compare LCP, CLS and JS size.

**Public pages (Lighthouse, median):**

| Page | Score | LCP before → after | TBT before → after | JS sent |
|---|---|---|---|---|
| `/` | 87 → 70–89 | 3.66 → 2.90 s | 159 → noisy | 283 → 187 KB |
| `/assessment` | 85 → 95 | 3.53 → 2.59 s | 289 → 166 ms | 283 → 187 KB |
| `/guides` | 92 → 94 | 3.33 → 2.94 s | 63 → 133 ms | 283 → 187 KB |
| `/guides/ausbildung-from-egypt` | 87 → 95 | 3.44 → 2.61 s | 228 → 150 ms | 283 → 187 KB |
| `/fields/nursing` | 89 → 97 | 3.33 → 2.48 s | 183 → 84 ms | 283 → 187 KB |

First paint (FCP) 1.06–1.22 → 0.91 s on all five. CLS stayed 0.

**Pages drawn in the browser (Playwright, median of 3):**

| Page | LCP before → after | CLS before → after | JS (uncompressed) before → after |
|---|---|---|---|
| `/assessment/result` | 4.02 → 3.31 s | 0 → 0 | 925 → 586 KB |
| `/matches` | 4.50 → 4.46 s | **0.604 → 0.004** | 1,148 → 836 KB |
| `/account` | (first measured after the JS fix) 4.90 s | **0.554–0.726 → 0.004** | 705 → 711 KB |

`/matches` LCP is now the match list itself (before: the "Loading…" text), so the number is the real time the content arrives, mostly the backend calls (Azure West US; moving to the EU is a launch blocker).

**What was fixed:**
1. Sentry's browser SDK (47 KB sent) loaded on every page although no DSN is set: `instrumentation-client.ts` and `app/error.tsx` now import it only when `NEXT_PUBLIC_SENTRY_DSN` is set.
2. The SignalR client (14 KB) loaded for every visitor: `useLiveMessages` imports it only for Silver/Gold.
3. CSS every page waits for: 163 → 95 KB (27 → 16.5 KB sent). Tailwind emitted a DaisyUI component whenever its name appeared anywhere in the source, comments included; `globals.css` now includes only DaisyUI's base, `button` and utilities. **Before using another DaisyUI component (toast, alert…), add it to that list.**
4. Geist Mono (only the sign-in code box and two admin pages) no longer preloaded on every page.
5. Layout shift on `/matches` and `/account`: the content area is at least a screen tall, so the footer is never on the first screen while the page loads in stages; the matches map placeholder now has the loaded map's size and isn't shown when there is nothing to map.

**Nothing visible changed:** 16 pages × 2 widths screenshotted before and after and compared pixel by pixel: identical except the random test email on `/account` and a few pixels of the live OpenStreetMap tiles.

**Left:** LCP of 2.5–2.9 s on public pages is close to Google's 2.5 s "good" line on a simulated slow phone; what remains is React itself (~93 KB) and the Next router. The result, matches and account pages are drawn in the browser after their JavaScript and data arrive (3.3–4.9 s); server-rendering them is a bigger change, not part of this item.
