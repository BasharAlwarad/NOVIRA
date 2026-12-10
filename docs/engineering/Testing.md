# NOVIRA — Testing

Split out 2026-10-20, at the founder's own request, specifically so this doesn't get mixed into — or read every time someone touches — `docs/engineering/architecture/README.md` (shipped-feature build history) or `CLAUDE.md` (current phase status). This file is a different, ongoing concern: **test data, fixtures, and methodology**, not a feature and not a business/legal decision. Read before adding new test personas, touching the 10 fake personas already seeded in the real database, or working on the document-verification pipeline's test fixtures.

Like every doc here except `CLAUDE.md`, this is read on demand, not auto-loaded.

---

## 1. The 10 fake test personas (seeded 2026-10-20)

Ten synthetic Egyptian personas, spanning 10 different real `OccupationField` values, created to exercise matching, Tier 1–3, and (next) the document-verification pipeline against realistic, varied data instead of one single real account repeatedly.

**Connected to the founder's real inbox via Gmail `+tagging`** — `beelwarad52+<slug>@gmail.com` are all real, deliverable addresses that land in one real inbox, while still being 10 genuinely distinct accounts (`Users.Email` is unique). Sign in to any of them the normal way to test as that persona.

Each has a full Tier 1 assessment profile (age, education, language levels, passport/financial situation — varied, not copy-pasted) and a complete Tier 2 intake/CV profile (phone, address, summary, work history with bullet points, education, skills, certifications) — genuinely usable for testing CV generation, matching, and the Tier 2/3 flows, not just inert rows.

| Persona (slug) | Full name | Career / `OccupationField` | City | Path | Tier | Documents | Tier 3 case |
|---|---|---|---|---|---|---|---|
| `ahmed-nursing` | Ahmed Mostafa Hassan | Nursing | Cairo | University | **Tier 2** | Passport + Education cert, both Approved | **Requested** |
| `mariam-software` | Mariam Youssef Ibrahim | Software Development | Alexandria | University | **Tier 1** | Passport, Approved + 1 QA junk doc (Denied)¹ | — |
| `omar-mechanical` | Omar Khaled El-Sayed | Mechanical Engineering | Giza | University | **Free** | 1 QA junk doc (Denied)¹ — no longer a clean baseline | — |
| `nour-finance` | Nour Ahmed Fathy | Accounting & Finance | Mansoura | University | **Tier 2** | Passport **PendingReview**, Education cert Approved + 1 QA junk doc (Denied)¹ | — |
| `youssef-hotel` | Youssef Tarek Aboul-Fotouh | Hotel Management | Hurghada | Ausbildung | **Tier 1** | Passport + Language cert, both Approved | — |
| `salma-electrical` | Salma Reda Abdallah | Electrical Engineering | Cairo | University | **Tier 3** | Passport + Education cert, both Approved | **ActiveSearch** |
| `karim-civil` | Karim Adel Mansour | Civil Engineering | Tanta | University | **Free** | Passport **Denied** (expired) | — |
| `hana-cybersecurity` | Hana Sherif Zaki | Data & Cybersecurity | Alexandria | University | **Tier 1** | Passport **FlaggedRed** | — |
| `mohamed-electrician` | Mohamed Ehab Gaber | Electrician | Zagazig | Ausbildung | **Tier 2** | Passport, Approved | — |
| `dina-culinary` | Dina Walid Fahmy | Culinary Arts | Luxor | Ausbildung | **Tier 3** | Passport, Approved | **Secured** |

Spread: 2 Free / 3 Tier 1 / 3 Tier 2 / 2 Tier 3, deliberately covering every `Tier3CaseStatus` stage currently reachable (`Requested`, `ActiveSearch`, `Secured`) across the two Tier 3 personas plus Ahmed's in-flight Tier 2→3 case. Hana's `FlaggedRed` document correctly set her real `FraudFlagged = true` — confirmed live, not assumed.

¹ **Permanent, not cleanable — added live 2026-11-26 during a full-app QA pass** (`CLAUDE.md`'s "Known issues from full-app QA pass"). Two of five parallel QA agents mutated these three standing personas directly with a real test document upload instead of using disposable accounts — each has since been marked `Denied` with an explanatory review note so it doesn't sit in the "Needs review" queue misleadingly, but the row itself is permanent (this app has no document-delete capability by design, see `docs/engineering/architecture/README.md`). Real, small paid Claude vision costs were incurred (~$0.03–0.15 each). Separately, `ahmed-nursing` now also has one permanent stray "QA test message" in his real conversation thread, left by a different QA agent (no message-delete endpoint exists either) — not reflected in the table above since it isn't a document, but worth knowing if his message history is ever reviewed.

**How this was built**: a temporary, admin-key-gated endpoint (`TestSeedEndpoints.cs`) wrote `Purchase` and `UserDocument` rows directly — no real Stripe charge, no real paid Claude vision call — then the actual review decisions (Approve/Deny/FlagRed) and Tier 3 status changes were routed through the real admin endpoints, so the genuine promotion logic (`Verified*` field writes, fraud-flagging) ran exactly as it would for a real case. **The temporary endpoint was removed immediately after use** — `git status` confirms zero trace left in the codebase; leaving a "grant free Tier 3 / fabricate verified documents" capability sitting in the app would be a real risk once this ships, especially with `Admin:Key` still the literal `"123"` (see `CLAUDE.md`'s Pre-deployment blockers).

**A real bug found and fixed during this exact seeding pass**: the first attempt serialized the fake AI-extraction JSON with camelCase keys; the real pipeline (`DocumentsEndpoints.cs`) serializes with PascalCase (`JsonSerializer.Serialize(new { result.DocumentTypeDetected, ... })`, an anonymous object, no case conversion), and `ApplyVerifiedDataFromDocument`'s deserializer is case-sensitive with no options passed — so every `Verified*` field except the name (a separate DB column, not from this JSON) silently failed to promote. Caught by actually checking Salma's `Verified*` fields after seeding rather than trusting the 200 OK responses; fixed the casing, re-ran the batch clean. Documented here so the exact failure mode doesn't need rediscovering if this pattern gets reused.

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

The throwaway-script convention (`frontend/verify/`, gitignored, deleted after each use), the `novira-verify` skill's "verify for real" checklist, and the isolated-instance pattern (`:5090`/`:3001` sharing the real database, never touching the founder's own `:5080`/`:3000`) are already fully documented in `CLAUDE.md`'s "Browser verification" section and `.claude/skills/novira-verify/` — not restated here to avoid two copies drifting apart. This file is specifically about *persistent* test data/fixtures (the 10 personas, the document-fixture folder), which is a different thing from the *throwaway* scripts that convention covers.

## 4. Local test database (built 2026-12-09, MVP plan §1.5 item 1)

A separate PostgreSQL database for tests and verification, so they stop writing to the real Azure database.

- **Where:** `novira_test` (role `novira_test`) on the PostgreSQL 17 installed on the founder's machine (Windows service `postgresql-x64-17`, port 5432). No Docker. The connection string is in the backend's user-secrets as `ConnectionStrings:TestDatabase`; its password is random and was never printed.
- **Create it** (once): `powershell -ExecutionPolicy Bypass -File scripts/create-test-db.ps1` from the repo root (asks for the local `postgres` password; safe to run again).
- **Migrate:** `scripts/test-backend.sh migrate`. **Run the backend on it:** `scripts/test-backend.sh` (port 5081).
- **Safety check:** both commands set `NOVIRA_TEST_DB=1`. The backend then reads `ConnectionStrings:TestDatabase` and refuses to start unless its host is `localhost`/`127.0.0.1`/`::1` (`backend/Data/DatabaseConnection.cs`, tests in `DatabaseConnectionTests.cs`). Without the variable nothing changes.
- **Reset it:** `DROP DATABASE novira_test` as `postgres`, run the create script again, then migrate.
- **CI:** the backend job starts a Postgres 17 service and applies every migration to it before the tests, so a migration that can't build the schema from scratch fails the push.
- **Starts empty:** no listings, no personas. Seeding the 10 personas into it is §1.5 item 7; never copy real data from Azure.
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

- **Servers:** Playwright starts the backend on :5081 (test database, stand-ins on, fixed test `Admin:Key` and webhook secret from `e2e/support/env.ts`) and a production build of the frontend on :3001 built into `.next-e2e` (fixed stand-in Stripe links). It never touches :3000/:5080. Locally a pair already running on those ports is reused, so it must have been started with the same settings; when in doubt stop them and let Playwright start its own. A full run takes about 2 minutes plus the frontend build.
- **Test data:** each test creates `e2e-<random>@example.com` users through the API and `[test]` listings through the admin API (`e2e/support/api.ts`, fixture `data` in `e2e/support/fixtures.ts`) and deletes them afterwards through `POST /dev/test-data/cleanup`. Each test sends its own `X-Forwarded-For`, like separate visitors (the frontend limits sign-in requests per address).
- **Test-only backend routes** (only with the stand-ins on, admin key, `@example.com` users / `[test]` listings only; `Endpoints/FakeServicesEndpoints.cs`): `/dev/test-data/cleanup`, `/dev/test-data/end-trial/{userId}` (trial ended now), `/dev/test-data/deletion-due/{userId}` (skips the 7-day cooling-off).
- **Journeys:** (1) assessment → result → sign-in by code → matches; (2) Free after the trial: one open match per path, the rest locked; during the trial all open; (3) Bronze: the pay link carries the user id to Stripe (redirect read, Stripe's page never opened), the redirect back and the webhook record it once, all matches open; (4) document upload with the stand-in AI check, admin approval; (5) Silver CV request → admin generates and delivers → PDF download from Messages; (6) a Pending listing isn't shown, the admin approves it on the admin page, it appears; (7) interview practice for Silver, locked for Free; (8) family link opens without the email and stops after "turn off"; (9) account deletion by email confirmation, the session ends, signing in after the cooling-off fails; (10) ten public pages load.
- **Accessibility:** `expectAccessible(page)` runs axe (WCAG 2.1 A and AA) on every page visited and fails on "serious" or "critical" findings. It waits for fade-ins first.
- **CI:** job `e2e` in `.github/workflows/ci.yml` (Postgres service, migrations, Chromium). On failure the HTML report, traces and screenshots are kept as the `playwright-report` artifact for 7 days; open a trace with `npx playwright show-trace <trace.zip>`.
- **Shown to catch a break (2026-12-10):** with the approved-listings cache no longer refreshed on approval, journey 6 failed.

