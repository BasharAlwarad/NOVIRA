# Assessment, matching and the matches page

Part of the architecture docs — index: [README.md](README.md). Section text moved unchanged from `Architecture.md` on 2026-12-07.



## Matches page order (built 2026-12-22)

`/matches` uses one section order for every plan (`docs/engineering/studies/Matches-Page-Layout-Study.md`):
1. Status (trial, plan ending, Gold case; the box hides when empty).
2. Recognition note, Career outlook and the "My plan" link.
3. Matches.
4. Free only: upgrade options.
5. The document nudge.
6. Progress and insights.
7. The map.

Before this, the paid page opened with the map and Free ended with it. The map (`MatchesMapSection` in `germany-matches-map-shell.tsx`) opens closed. Its bar names the top three states as text ("Bavaria 2 · Berlin 1 · …"; Arabic state names in `GERMAN_STATE_NAMES_AR`), and Leaflet loads only when the map is opened. Measured on a phone: Bronze's first match moved from 1,110 px to 458 px; Free stayed at 556 px. Test: `matches.spec.ts` "share one order".

2026-12-22, one look for every fold-out (founder: "consistency in the structure"): Career outlook, the recognition note and Language path use `FoldOutSummary` (`components/fold-out-summary.tsx`), the same title, subtitle and chevron as `CollapsibleSection` (upgrade options, map). The match card header no longer wraps, so "New" and the fit badge always sit top-right, even under a long title.

2026-12-22, later: the map opens by default (founder's choice, replacing the study's "closed"). Closing it still shows the state summary as text.

## No-matches reason (built 2026-12-21)

A profile with no matches at all now says why on `/matches` (Free and paid, English and Arabic), instead of "check back soon". There are three cases, from `MatchesResponse.occupationField` / `fieldListingCount`: no field in the answers; no approved listings in the field; or listings in the field that are all excluded. Within the user's own field, only `PassesHardFilters` excludes a listing: an education minimum above theirs, or a passed deadline. The message names those two and links to `/assessment/edit`. Wording: `noMatchesReason` in `messages/matches.ts`. Tests: `matches.test.ts` and `matches.spec.ts` "No matches".

## Assessment wizard (the core frontend feature)
The wizard's data model, state, validation, and rendering are split across four layers — when changing a question, all of them may need updates:

1. **Schema** — `src/types/assessment.ts` defines the canonical question/step schema (`ASSESSMENT_QUESTION_DEFINITIONS`, `ASSESSMENT_STEP_DEFINITIONS`), enums (e.g. `EducationLevel`, `DesiredPath`, `LanguageLevel`), and the `AssessmentState`/`AssessmentAnswers` shape.
2. **State** — `src/context/AssessmentProvider.tsx` is a reducer-based React context (hydrate/update-answer/go-to-step/reset) providing the current step, answers, and navigation actions. Consumed via the `useAssessment()` hook (`src/hooks/useAssessment.ts`); must be used inside `<AssessmentProvider>` (wired in `src/app/assessment/page.tsx`, its own route — not embedded on the homepage, to keep the marketing page from competing with a 14-step form for attention).
3. **Persistence** — `src/lib/assessment-storage.ts` saves/loads a versioned envelope (`ASSESSMENT_STORAGE_VERSION`) to `localStorage` under `ASSESSMENT_STORAGE_KEY`, with normalization for legacy shapes (e.g. migrating an old `education` field to `highestEducation`). Bump the version and extend `normalizeAssessmentState` when the answer shape changes.
4. **Validation** — `src/lib/assessment-validation.ts` validates per-question (`validateQuestionAnswer`, dispatched by `question.kind`) and per-step (`validateStep`), driven off the same `ASSESSMENT_QUESTION_DEFINITIONS`.

`AssessmentWizard.tsx` derives its per-question render config (`WIZARD_QUESTIONS`) directly from `ASSESSMENT_STEP_DEFINITIONS`/`ASSESSMENT_QUESTION_DEFINITIONS` at module scope — there is no second copy of question text/options to keep in sync. Adding or editing a question only requires changing `types/assessment.ts` (each question needs a `prompt`, the full question text shown to the user, in addition to its short `label`).

Two question-rendering variants beyond the plain option-card grid, both driven by flags on the question definition (`AssessmentStep.tsx` branches on them):
- **`searchable: true`** — renders `SearchableSelect.tsx` instead of a card grid: an always-visible, in-flow filterable list (not a floating overlay — that caused a stacking-context bug with the nav buttons, see git history) with category group-headers shown once per group, not repeated per row. Used for `occupationField` (110 options across 17 categories).
- **`multiSelect: true`** — `AssessmentStep.tsx` toggles values in/out of an array instead of overwriting, uses `role="group"` instead of `radiogroup`. The answer type for that field must be an array (e.g. `germanyConnection: GermanyConnection[]`), and `AssessmentWizard.tsx`'s `answeredCount` must treat an empty array as unanswered, not answered — both already handled, but a trap if a new multi-select field is added without checking.

`StepIndicator.tsx` is a horizontally-scrolling carousel (not a wrapping grid) that re-centers on the active step via `scrollIntoView` whenever `currentStepIndex` changes — it does not have its own prev/next controls, it only follows the wizard's own navigation.

The assessment lives at its own route, `frontend/src/app/assessment/page.tsx` — not embedded on the homepage — specifically so a 14-question form doesn't compete with marketing/trust content for attention.

## Matching algorithm
- `frontend/src/lib/assessment-verdict.ts` — `computeVerdict(answers)` is the Tier 1 rules engine. It scores the profile against all three paths (University/Ausbildung/Employment) independently, then compares against the user's stated `desiredPath` to produce one of four outcomes (`confirmed` / `alternative` / `suggested` / `unclear`) — see `Matching-Algorithm-Study.md` §5.1 for why it's structured this way rather than a single flat verdict. Each `PathScore` also carries a `factors: ScoreFactor[]` breakdown (per-question point contributions), which `getImprovementAdvice()` uses to find the single weakest *actionable* factor for a path and return real, non-fabricated advice text (or `null` when nothing meaningful stands out). All scoring is internal; only the qualitative outcome and advice text may ever reach the UI.
- `frontend/src/lib/occupation-demand.ts` — a static, manually-curated lookup tagging which of the 110 `OccupationField` values are official German shortage occupations. Deliberately kept separate from `types/assessment.ts` (not part of the questionnaire schema, never shown to the user) so it's a clean swap-out point for the planned Phase 2 system: an AI-assisted pipeline that checks official sources periodically and regenerates this data.
- `frontend/src/lib/origin-country-requirements.ts` (built 2026-08-12) — same separation principle, applied to origin-country-specific document procedure (e.g. Egypt's Ministry of Foreign Affairs certificate pre-authentication) instead of occupation demand. Kept out of `result-display.ts`'s per-path checklists, which describe German-side demand only and are the same regardless of which country a user comes from — see `Matching-Algorithm-Study.md` §8 for why the two must stay separate as more MENA countries are added. `getDocumentChecklistItems(highlightedPath, country)` merges the two at read time. Only Egypt is populated so far.
- Wired into the UI at `frontend/src/app/assessment/result/page.tsx`, which loads the saved answers from `localStorage`, calls `computeVerdict()`, and renders, in order: the verdict text, `PathFitChart.tsx` (an "emphasis" bar chart — recommended path in the brand accent, the other two gray, no numeric labels anywhere per the qualitative-only rule), `EligibilityChecklist.tsx`, `ProfileImprovementAdvice.tsx` (real data from `getImprovementAdvice()`), `DocumentChecklist.tsx` (general, path-specific, publicly-sourced document info — not personalized advice, see the disclaimer in the component), `SaveResultPrompt.tsx`, and `OpportunityCounts.tsx`.
- **`OpportunityCounts.tsx` is real data**, not the mock `PlaceholderOpportunityCounts.tsx` it replaced (deleted 2026-08-10) — see the "Real opportunity count" bullet under Phase 1 above for how it's wired end to end (`POST /opportunity-counts` → `MatchingService`).

## Germany matches map (built 2026-09-29)

Replaced an earlier flat "state: count" badge-list design (built the same day, shown to the founder, then explicitly rejected in favor of a real map) — see the git history around this date for the badge-list version's own reasoning, superseded in full.

- **`react-leaflet` + OpenStreetMap tiles**, not a paid map API — free, no API key, and the actual requirement (marker positions, no routing/geocoding) doesn't need anything heavier. The one real new frontend dependency added this session; confirmed via `npm audit` that it introduced zero new vulnerabilities beyond what the project already had.
- **`GermanStateMapper.cs`** — a curated city→Bundesland lookup, same "curated, not derived, drop rather than guess" discipline as `OccupationFieldMapper.cs`. Every entry was checked against the real, current set of distinct `Location` strings in the database (not a generic city list) — the ~20 small-town entries were independently verified (a research subagent checking Wikipedia/the official German municipal registry) rather than guessed from memory, since a wrong state attribution would misinform a real user.
- **`german-state-coordinates.ts`** — marker positions use each state's *capital-city* coordinates as a stand-in for "center of the state," not accurate border polygons — a real, deliberate risk trade-off: sourcing 16 well-documented single points (also independently verified against Wikipedia) is far lower-risk than sourcing or hand-drawing accurate state-boundary geometry for a choropleth, for a feature whose whole job is a low-detail "roughly where" hint, not precision geography.
- **Aggregate-only, same "counts are safe, details aren't" rule** as the blur/unlock split above — the map is built from `StateCount[]` (`{state, count}`), computed server-side from the user's *full* match list regardless of tier, and sent in full even to Free-tier users, since a per-state count carries no per-listing detail to leak.
- **A real CORS bug found and fixed during verification, not a hypothetical**: the SignalR-adjacent `withCredentials` default (see "Two-way live messaging" below) doesn't apply here, but the map itself needed no such fix — noted only because the *verification* of both features happened in the same session and it's worth being clear they're independent.
- **Verified live**: a real signed-in session (Playwright, real magic-link token, real cookie) against a real multi-state profile rendered real OpenStreetMap tiles with correctly-positioned markers (Bremen, Berlin/Potsdam, Hannover, Düsseldorf/Aachen, Frankfurt all visible in roughly correct relative positions) and a working hover tooltip.

## G2 — language path on match cards and the result page (2026-12-09)

**Why:** Competitor-Study weakness 2. We told users their level was below a listing's, but not how to close the gap, in what time, or where in Egypt. Research: `docs/research/Language-Path-Study.md`.

**What it does:**
- **Backend:** `MatchResult.LanguageGaps`, from `MatchingService.LanguageGapsFor`. It has one entry per language that a listing asks for and the user's level doesn't reach: language, level asked, and the user's level (verified first; null = not given). It uses the same comparison as the matcher's language factors. Locked matches are never sent, so nothing leaks. Tests: `LanguageGapTests.cs`.
- **Frontend:** `components/language-path.tsx` is a collapsible "Language path" box.
  - **Match cards:** collapsed. "This listing asks for German B1. Your German level: A2."
  - **Result page:** open, under the eligibility checklist. It appears only when that checklist's language check isn't met (`resultPageLanguageGaps`, same rule): Ausbildung → German B1; university → German B1, or strong English.
  - Then the one confirmed time figure (integration course, about 600 lesson hours to B1, bpb source linked) and three lists: German courses, German exams, English tests in Egypt. Names and links only, no prices.
  - All facts live in `lib/language-path.ts`, each from a confirmed row of the study. Tests: `language-path.test.ts`.
- **Not included:** prices, Goethe's per-level ranges (unconfirmed until the founder checks them), Up4Jobs/Berufskolleg, Arabic.

**Verified 2026-12-09** on the test DB with a throwaway approved listing (German B1, English B2) and a throwaway user (German A2, English intermediate). Both were removed afterwards: the user deleted, the listing archived.
- The API returns both gaps.
- Playwright at 375 and 1280 px:
  - the match card box shows both lines, 10 links and no prices;
  - the result page shows the Ausbildung variant, the university variant (bachelor's + savings profile) and no box once B1 is met.
- During verification, about 3,000 leftover Turbopack workers from earlier verify runs had pinned the CPU. The cleanup rule is now in the `novira-verify` skill.

**Legal check:** passed. It compares the listing's requirement with the user's own answer and gives general figures, with no prediction. The Ausbildung visa line repeats the existing checklist; the embassy sheet that would confirm it is on the founder's browser list.

## G3 — recognition note for regulated health fields (2026-12-09)

**Why:** Competitor-Study weakness 3. Recognition guidance was missing for regulated jobs. Research: `docs/research/Recognition-Study.md`.

**What it does:**
- **Trigger:** `lib/recognition.ts` holds the 11 federally regulated health professions from the BMG list, mapped to our field slugs: nursing, elderly-care, pediatric-nursing, midwifery, physiotherapy, occupational-therapy, speech-therapy, massage-therapy, medical-technician, pharmacy-technician, paramedic. The box appears when the user's own field (verified first) is one of them.
- **Placement:** recognition is about the user's qualification, not a listing, so the box shows once per page:
  - open on the result page, after the eligibility checklist;
  - collapsed on `/matches` above both the Free and paid sections, so a user with no matches yet sees it too.

  For that, `MatchesResponse.OccupationField` was added: the user's own field, returned to them only.
- **Content** (`components/recognition-note.tsx`), conditional and general ("If you already have a qualification in … from Egypt and want to work in it in Germany"):
  - the field is regulated, with its German profession name, so recognition is needed to work in it;
  - the three steps (applying from abroad is possible); 3–4 months; several hundred euros; the § 16d permit for measures;
  - for the three nursing fields, also the exam-or-course choice (§ 40 PflBG), B2, and the 3-year Ausbildung as the other route;
  - free help: ProRecognition (AHK Egypt), ZSBA, the official portal;
  - sources linked by name.
- **Not included:** state-regulated and partly regulated fields; fees per state; how Egyptian nursing degrees are usually assessed.
- **Tests:** `recognition.test.ts`. Every key must be a real occupation-field slug, so a typo can't silently hide the box.

**Verified 2026-12-09** on the test DB with throwaway nursing and electrician users, deleted afterwards. Playwright at 375 and 1280 px:
- the nurse sees the box on `/matches` (with no matches at all) and open on the result page, with the nursing paragraph and 7 links;
- the electrician sees it on neither page.

Placement fixed during verification: the first version sat inside the Free "has matches" branch and would have been hidden from a user with no matches.

**Legal check:** passed. It is general and conditional, and says the authority decides. The § 16d sentence states only that the permit exists, with the law linked; it can be removed if the lawyer prefers.

## G4 — "Free official help" page and scam warning signs (2026-12-09)

**Why:** Competitor-Study and Plan.md: paid agents and scams are the main risk for our users, and the official free routes are hard to find. Research: `docs/research/Free-Help-and-Scams-Study.md`.

**What it does:** public server page `app/free-help/page.tsx`, facts from `lib/free-help.ts`, each with its source linked:
- **Fees German law says you don't pay:** § 296a SGB III (Ausbildung placement: only the employer pays), § 296 SGB III (job placement: no advance payment, fee only after a contract, max €2,000), § 12 BBiG (no paying for your own training), the €75 national visa fee.
- **Warning signs:** deutschland.de (guaranteed visa, special routes, time pressure, private accounts / mobile money / crypto), the Federal Foreign Office (paid appointment agencies have no access to the booking system), Egypt's Ministry of Labour (fake ads asking for money), and how to check an Egyptian agency's licence.
- **Official places to ask:** BAMF/BA hotline with hours, EGC Cairo, DAAD Cairo, the embassy contact form, plus the G3 recognition services (`RECOGNITION_HELP`). No service is called free unless its own page says so (the hotline page says normal call charges apply).
- **What NOVIRA is, and isn't:** matching and preparation; no appointments sold; no promise of a visa, place or job. A line saying "no NOVIRA plan charges a placement fee" was removed at the legal check: whether Bronze's matching fee counts as Ausbildungsvermittlung under § 296a is for the lawyer, not the page, to say.
- **Links:** footer, sitemap, and a line at the end of the language-path (G2) and recognition (G3) boxes.
- **Tests:** `free-help.test.ts` (every fact has an https source; no "free" claims or guarantees in the data).

**Verified 2026-12-09** (before the legal-check removal of one line) against a production build on :3001 (the dev server's Turbopack CSS workers kept crashing and respawning; see the `novira-verify` skill). Playwright at 375 and 1280 px: page 200 with all four sections and 17 source links, no sideways scroll (a non-wrapping source name overflowed at 375 px and was fixed), footer link present, two `/free-help` links from the recognition and language-path boxes on a nurse's result page, `/free-help` in the sitemap, no page errors.

**Legal check:** passed. Facts about the law and official warnings only, no individual assessment. Added to the lawyer list (H7): whether Bronze/Silver fees for matching users with Ausbildung listings count as Ausbildungsvermittlung under § 296a (Legal.md already covers this for Gold), and the "What NOVIRA is" lines.

## G13 — "Is this offer real?" check (2026-12-09)

**Why:** scams are the main risk for our users (G4). This lets someone check a specific offer against the official warning signs before paying anyone.

**What it does:** public page `app/offer-check/page.tsx` (server, for SEO) with the client component `components/offer-check.tsx`. Logic in `lib/offer-check.ts`:
- **8 questions** (yes / no / not sure), each tied to one official warning sign with its source: money before a contract (§ 296 SGB III), paying for an Ausbildung place or training (§ 296a), a guaranteed visa or job (deutschland.de), selling embassy appointments (Federal Foreign Office), private account / mobile money / crypto, time pressure, an employer you can't find yourself (German Embassy Mumbai), an Egyptian agency's licence not checked (Ministry of Labour). Two questions count as a sign on "no".
- **Optional paste box:** word hints in English, Arabic and German ("The text mentions "رسوم": look closely at question 1"). Latin words match whole words only; Arabic as substrings (مقدما, not مقدم, which also matches مقدمة). Words are wrapped in `<bdi>` so Arabic quotes render correctly.
- **Result:** the warning signs the answers show, or "No warning signs in your answers. That doesn't prove the offer is real…", plus a "find out" list for "not sure" answers, and a link to `/free-help`. Never a real/fake verdict, a score or a company name.
- **Silver and Gold** (from `/api/auth/me`) also see "Ask NOVIRA to look at it" → `/account/messages`.
- **Privacy:** answers and pasted text stay in React state; nothing is sent or stored.
- **Links:** `/free-help` intro, footer, sitemap. **Tests:** `offer-check.test.ts`.
- **Not included:** upload and an AI reading of the offer (both would send a third party's message out of the browser; they wait for the consent wording, L3); an online lookup of Egypt's licence register (none confirmed).

**Verified 2026-12-09** against a production build on :3001. Playwright at 375 and 1280 px, anonymous plus Free and Silver (the `/api/auth/me` response faked in Playwright: no admin way to grant a tier on the test DB):
- the button is disabled until something is answered;
- an Arabic paste gives hints for questions 1, 3, 5 and 6;
- 3 signs plus 1 "not sure" item are shown; the all-clear path shows the "doesn't prove" text;
- the Silver button appears only for Silver;
- no request carries the pasted text (the only POST is the nav's existing live-messaging token for a signed-in user);
- no sideways scroll, no page errors; the `/free-help` and footer links work, and the page is in the sitemap.

**Legal check:** passed. Signs are general rules ("German law doesn't allow…"), never "this offer is illegal"; no score; no data leaves the browser. **Rule for the Silver "look at it" replies:** answer in the same terms (which warning signs, which official checks). Never call a named company a fraud and never give a legal opinion on the contract.

## G11 — career outlook card (2026-12-09)

**Why:** users choose an occupation with little idea of training pay or demand. Facts about the occupation, never a prediction for the user. Research: `docs/research/Career-Outlook-Study.md`.

**What it does:**
- **Data** (`lib/career-outlook.ts`), hand-curated for 24 fields (G1's sync list minus `medical-technician`, whose slug mixes two different occupations): German title, training form and length, BIBB 2025 collectively agreed training pay per year (several rows where BIBB lists several areas), the QuBe 8th-wave outlook of the occupation group (hiring time 2023 vs all jobs; search for skilled workers by 2040 "harder" or "about the same"), a BERUFENET link. `medianSalaryEur` and `shortage` are typed but `null` until the founder collects them; the card hides empty blocks.
- **Card** (`components/career-outlook.tsx`): open on the result page after the recognition note, collapsed once on `/matches` next to it. Every block names its source and year; the outlook says it is a projection for the whole group, not for one person; the footer says it says nothing about the user's own chances or pay.
- **Live listing count:** `FieldListingCount` (approved listings in the field, all paths) added to the existing `/opportunity-counts` response (result page, no new route) and to `/matches`. `OpportunityCounts` passes its response up through `onLoaded`, so the result page makes no second request.
- **Tests:** `career-outlook.test.ts` (real slugs, 24 entries, plausible rising pay, salary/shortage still null, conditional non-personal outlook wording), `FieldListingCountTests.cs`.

**Verified 2026-12-09** on the test DB (:5081) with a production build (:3001), Playwright at 375 and 1280 px: electrician and nursing result pages show the open card with pay, outlook, count (1 after adding a throwaway approved electrician listing, 0 for nursing) and 3 source links; `medical-technician` shows no card; a throwaway electrician user sees the card collapsed on `/matches` with the count 1. No page errors. The result page's sideways scroll at 375 px comes from the existing "Save & email me" button (tracked in the MVP plan, item 18), not the card. Listing archived, user deleted (204, then `/auth/me` 401), count back to 0.

**Legal check:** passed: official averages and group-level projections with sources, no personal prediction, no new data. The BERUFENET terms allow linking and short facts, not copied texts; whether a paid site may cite BERUFENET and show Entgeltatlas figures is on the lawyer list (H7).

## G12 — "My plan to Germany" with costs (2026-12-09)

**Why:** users don't know what to do when, or what the whole move costs. A plan built only from official rules and fees, never advice for one case. Research: `docs/research/My-Plan-Study.md` (mostly the German Embassy Cairo's own leaflets and pages, read directly).

**What it does:**
- **Logic** (`lib/my-plan.ts`, all in the browser): `buildPlan()` works back from a start month for Ausbildung (B1 German, documents, recognition only for a regulated field when the user holds more than the school certificate, training contract, visa from 3 months before travel, travel) or university (Studienkolleg note for Thanaweya Amma holders, German, documents, uni-assist 2 months before a typical deadline, blocked account, visa at least 8 weeks before, travel). Steps without an official lead time get no start month ("as early as you can", plus a "done by" month where a rule fixes one). `fixedCosts()` holds only official amounts (visa €75, legalisation €31 + €5 per document, residence permit €100, uni-assist €75/€30, semester contribution €70–430); `enteredCosts()` lists items with no official price for the user to type in; `yearOnePay()` reads G11. `planToIcs()` builds the calendar file.
- **Page** `/my-plan` (server shell, `noindex`; client `components/my-plan.tsx`): reads the saved assessment (via `buildProfileSnapshot`) or, on another device, the signed-in account's profile; the user can change path, start month, German level and the school-certificate box. Choices are kept in `localStorage` (`novira.myPlan`) only; nothing new is sent to the server. Amber note when a date has already passed. Links from the result page and `/matches`.
- **Tiers:** everyone sees steps, dates, the one-line summary, the official sources and the cost total. Bronze, Silver, Gold and the trial (`/auth/me`'s `trialEndsAt`, now typed in `contracts/auth.ts`) also see the per-step checklist and "Add to my calendar".
- **Tests:** `my-plan.test.ts` (month maths, default start months, step order and dates per path, no invented lead times, recognition condition, cost totals, year-1 pay, .ics events).

**Verified 2026-12-09** on the test DB (:5081) with a production build (:3001), Playwright at 1280 and 375 px, 45 checks: an anonymous visitor with an electrician/A1 assessment gets the 5 Ausbildung steps for August 2027 (visa "Start in May 2027"), no checklist, the upgrade note, sources, total €211 → €483 after 3 documents and a €200 flight, kept after reload; year-1 pay €979; the lessons estimate (only for "None yet"/"Not sure"); University switch shows the Studienkolleg step, €11,904 and October 2027; a February 2027 start shows the past-date note; no sideways scroll at 375 px; the result page link opens `/my-plan`. A throwaway signed-in user (nursing, technical diploma, trial) gets August 2028 from the account's timeline, the recognition step and cost field, the checklist, a 6-event .ics file, and the `/matches` link. User deleted (204, then `/auth/me` 401).

**Legal check:** passed: general rules quoted from the embassy with sources, applied to a month the user picks; no "you qualify", no verdict on the pay threshold (two facts side by side), Studienkolleg left to uni-assist/the university, no new server data. One point for the founder: the embassy's own leaflet warns against anyone charging for visa information. So the official sources stay free on every step and only NOVIRA's checklist and calendar are Bronze; whether even that should be free is on the lawyer list (H7). BAB eligibility for visa holders is not stated (H7).

## G16 — funding finder (2026-12-09)

**Why:** money is the question families ask first, and most scholarship lists online are agencies' lead magnets. Only official options, with honest limits. Research: `docs/research/Funding-Finder-Study.md`.

**What it does:**
- **Catalog** (`backend/Services/FundingCatalog.cs`, in code like the career outlook, but in the backend so the page, the match and the reminder job share it): 27 entries (DAAD, 7 foundations, Deutschlandstipendium, Erasmus Mundus/Erasmus+, TUM, STIBET, THAMM Plus, BAMF trainee courses, AsA flex, recognition grant, BAB). Each has amount text (null = "see the official page"), who applies, `FromAbroad` (yes / after arrival / partner university only / unclear), German level, minimum work years, field limits (an empty list = listed but never offered, e.g. architecture and music have no occupation slug), a condition line, known deadlines and a note. `NextDeadline()` picks the first date not passed; review in June and December.
- **Matching** (`FundingMatcher`): path, the next education level (school → Bachelor's, Bachelor's → Master's, Master's → PhD; Ausbildung/Employment → programmes), minimum work experience, field limits. Not German level (shown on each card instead) and never anything beyond the assessment. Options open from Egypt first.
- **Endpoints** (`FundingEndpoints.cs`): `GET /funding`, `POST /funding/match` (assessment profile, nothing stored, rate-limited like `/opportunity-counts`), and with a session `GET /funding/reminders`, `PUT`/`DELETE /funding/{id}/reminder`. Reminders only where a deadline is known and never for a religion-tied option (`CanRemind`; a stored Avicenna reminder would hint at religion, GDPR Art. 9).
- **Reminder** (`ReminderService.RunFundingRemindersAsync`, template `MessageTemplates.FundingDeadline`, catalogue row I6): one in-app message per option and deadline, 14 days or less before it, not capped.
- **Page** `/funding` (server page, `cache: 'no-store'` so the build never needs the backend; client `components/funding-finder.tsx`): "Good to know first" limits, "May fit your profile" (saved assessment, or the account profile on another device), then the full list by Study / Research / Ausbildung. Linked from the footer, sitemap, `/free-help`, the result page and `/my-plan`.
- **Data:** new table `FundingReminders` (UserId, FundingId, unique pair, cascade with the user). Migration `AddFundingReminders`, applied to the local test DB only.
- **Tests:** `FundingTests.cs` (ids, https links, real slugs, school leaver/Master's/EPOS/THAMM/unsure matching, order, no reminder for Avicenna, next deadline).

**Verified 2026-12-09** on the test DB (:5081) with a production build (:3001), Playwright at 1280 and 375 px, 44 checks: a Bachelor's graduate with 2–5 years of work sees EPOS in "may fit", no PhD grants, never architecture; all 27 entries listed; badges, KAS "15 July 2027", sign-in link instead of the reminder button when signed out, none on Avicenna; no sideways scroll; the server HTML contains the list; links from the result page, `/my-plan`, `/free-help` and the footer. A throwaway signed-in electrician (Ausbildung) sees THAMM Plus and the BAMF courses, no study scholarships; "Remind me" on KAS is stored and survives a reload; the API refuses Avicenna (400) and an unknown id (404). The reminder job (dev `asOf`) sends nothing on 15 June 2027, one "Funding deadline coming up: Konrad-Adenauer-Stiftung…" on 2 July, nothing again on 3 July; the message is in the inbox; turning it off removes the row. User deleted (204, then `/auth/me` 401). No page errors.

**Legal check:** passed: official criteria only, "may fit / you may be able to apply", "being listed doesn't mean you will get it", no scores. The profile for the match is not stored (same as `/opportunity-counts`). New stored data (funding reminders) needs a line in the privacy notice (H7). Religion is never asked or matched; religion-tied options can't be reminded about. BAB and AsA flex only say "ask the employment agency".


## G14 — "Share with family" (2026-12-09)

**Why:** in Egyptian families the parents often decide or pay. A read-only link and PDF lets the user show them the plan, the costs and the official sources, instead of retelling it. English first; Arabic comes with the Arabic UI.

**What it does:**
- **Snapshot, not a live view** (`backend/Services/FamilyShareSnapshot.cs`): the link stores only ids, numbers and known options: path, start month, German level, school-certificate box, occupation slug, document/application counts, the typed-in costs by known id, and (if the assessment is on this device) the verdict kind, highlighted path and the fit labels strong/borderline/weak. Never a name, email, phone number, document, score or free text. `FamilyShareValidator` refuses anything else, so a NOVIRA-branded link can't carry someone's own words (e.g. a scam message). The family page re-runs `buildPlan`, the cost code and the G11 career outlook on these values, so facts and sources are always today's.
- **Endpoints** (`FamilyShareEndpoints.cs`): with a session `GET /family-share` (active? until when), `POST` (validates, turns off every earlier link, returns the raw token once), `DELETE` (turns off). Public `GET /family-share/view/{token}`: only the SHA-256 hash is stored; unknown, turned-off and expired links all return 404. Links last 90 days. Rate-limited like `/opportunity-counts`.
- **Share box** on `/my-plan` (`components/family-share.tsx`, free for every signed-in user; signed out sees a sign-in link): what the link shows and never shows, "anyone with the link can open it", 90 days, turn off at any time, a new link turns off the old one, later changes need a new link. The link is shown once with a Copy button.
- **Family page** `/family/[token]` (server page, `noindex, nofollow`, `referrer: no-referrer` so the token never leaks to the official sites it links; `components/family-plan-view.tsx`): "Shared with you" header, the fit labels with "not a decision by any school, employer or authority, says nothing about their chances", steps with sources, official fees, the quoted prices, total, the money the embassy asks to see, career outlook, a "Before anyone pays money" scam note linking `/free-help`. "Print or save as PDF" uses the browser's print (nav, footer and button hidden in print).
- **Data:** new table `FamilyShares` (UserId, TokenHash unique, Snapshot ≤ 4,000 chars of JSON, CreatedAt, ExpiresAt, RevokedAt; cascade with the user). Migration `AddFamilyShares`, applied to the test DB and to Azure (2026-12-09).
- **Tests:** `FamilyShareTests.cs` (valid snapshots, unknown path/month/field/cost key/level/result refused, ranges, 90 days) and `family-share.test.ts` (only filled-in known costs, clamped counts, labels never scores, no personal fields).

**Verified 2026-12-09** on the test DB (:5081) with a production build (:3001), Playwright at 1280 and 375 px, 37 checks: API 401 without a session, 400 for a free-text cost key, token + 90-day expiry, public view without email, a new link turns the old one off, unknown token 404. The family page shows the steps, the fit labels (no % or score), the €250 quoted flight, career outlook and scam note, has `noindex` and `no-referrer`, and in print hides the nav and the button. Unknown link → "This plan isn't available". `/my-plan` signed out shows the sign-in link; signed in shows the consent text and the existing link, and a link made after typing €410 opens a page showing €410 (no fit section, as no assessment was on the device); "Turn off the link" makes it unavailable. The box fits 375 px. Throwaway user deleted (204, `/auth/me` 401, and the user's live link 404).

**Legal check:** passed: same fit labels and disclaimer as the result page, no scores, nothing done for the user. The user chooses to share and the consent text lists exactly what the link shows. New stored data (the snapshot, 90 days) needs a line in the privacy notice (H7). **Open:** Arabic version (with the Arabic UI); the step texts and the career card still say "you" (written for the user), fine for a shared plan but worth a family-voice pass with the Arabic work.

## B1 — About page and "where our listings come from" (2026-12-09)

**Why:** the App Review (`docs/product/App-Review.md` B1) found no "who we are" anywhere, in a market with known scams. Next to `/free-help` (G4) this is the second trust page.

**What it does:**
- **`/about`** (public, indexed, static): what NOVIRA is; "Where our listings come from" (Bundesagentur job board, universities' own pages, a person checks every listing before anyone sees it, nothing made up, unknown pay/German level/deadline left empty, the sources are free to search yourself); "What NOVIRA is, and isn't" (the `/free-help` lines plus "general information, not legal or immigration advice"); "How to reach us".
- **Founder content** lives in `frontend/src/lib/about.ts`: `FOUNDER_NAME`, `FOUNDER_BIO`, `FOUNDER_PHOTO` (a file in `public/about/`), `CONTACT_EMAIL`, each marked `TODO(founder)`. The "Who is behind NOVIRA" block, and the meta description's mention of it, only appear once name and bio are set; the contact box and the footer show the email once it is set, otherwise point to Messages.
- **Links:** "About" in the desktop nav (the mobile header has no section links, so phones use the footer), "About NOVIRA" in the footer, the sitemap, and a short "Where our listings come from" box on the home page after "How it works".

**Verified 2026-12-09** with a production build (:3001) and the test DB (:5081), Playwright, 39 checks: the server HTML holds the listings section and no empty founder block; the sitemap lists `/about`; at 1280 and 375 px every section shows, the founder block stays hidden, the contact box points to Messages, no sideways scroll on `/about` or the home page, the home box and footer links open `/about`, no page errors; the nav link shows at 768 and 1280 px signed out, and at 768 and 1024 px signed in (header stays one row, no overflow). Throwaway user deleted (204, `/auth/me` 401).

**Legal check:** passed: every listing claim matches the code (new listings land `Pending` and need an admin's approval; unknown values stay `null`), no numbers, testimonials or promises; the "isn't" lines are the ones already checked for `/free-help`. The Impressum is not part of this (L4, after the Gewerbeanmeldung). **Open:** the founder fills in `lib/about.ts` (name, bio, photo, email).

## D-C — interview guide (2026-12-09)

**Why:** interview preparation was missing at every tier while competitors include it (Competitor Study D-C, decided 2026-12-07: a written guide first). Research: `docs/research/Interview-Guide-Study.md`.

**What it does:**
- **Data** (`frontend/src/lib/interview-guide.ts`): the BA's five interview phases, the IHK's typical questions word for word in German with English and the source's tips, the BA video-call checklist, the ADS examples of questions that are not allowed, and every source. G15's interview practice is meant to use the same question list.
- **Page** `/interview-guide` (public, indexed, static, free for everyone): Ausbildung interview (phases, "not an exam", printed documents, 15 minutes early, aptitude tests), typical questions (German marked `lang="de"`), video interviews from Egypt, "University: usually no interview" (DAAD's "can add … tests or selection interviews", Studienkolleg written tests at TU Darmstadt and Marburg, scholarships may interview), questions an employer may not ask (AGG grounds, ADS examples, "you do not have to answer truthfully", headscarf alone is no reason to reject, the two-month written claim from § 15(4) AGG, ADS advises in Arabic, "ask them directly"), and money (§ 296a, travel costs in principle reimbursed per IHK Hannover, links to `/offer-check` and `/free-help`). Sources under each section.
- **Links:** the result page ("Invited to an interview?"), the "Find a training place" step on `/my-plan`, `/matches` (next to the plan link), the footer and the sitemap.
- **Tests:** `interview-guide.test.ts` (https sources, German and English per question, unique ids, five phases, ADS examples, no promise wording).

**Verified 2026-12-09** with a production build (:3001) and the test DB (:5081), Playwright, 40 checks: the server HTML holds the questions and the rights section; the sitemap lists the page; at 1280 and 375 px all six sections and six questions show, German text carries `lang="de"`, no promise wording, no sideways scroll, the "Your rights" anchor works, every external link is https with `noopener`, the footer link works, no page errors. With a saved electrician assessment the result page link and the link under the training-place step on `/my-plan` open the guide; a throwaway signed-in user with a profile sees the link on `/matches` at 375 px. User deleted (204, then `/auth/me` 401).

**Legal check:** passed: general facts from official sources, quoted where they concern rights, with "for your own situation, ask them directly"; no prediction ("says nothing about how an interview will go for you"); no data collected. For the lawyer (H7): whether a paid company's site may state "you don't have to answer truthfully" and the AGG two-month deadline as general information. Three lines were reworded during the build because the sources didn't support them (small-talk examples, "read the company's website", DAAD scholarship interviews). **Open:** founder reads Make it in Germany's interview page (blocked to automated reading) and checks whether ADS advice is free and open to people abroad.

## Row 18 — small fixes: EGP, card declined, passed start dates, profile page (2026-12-10)

**Why:** `docs/product/MVP-Launch-Plan.md` row 18 — P2 (no EGP display), G7 / App-Review A7 (cards from Egypt get declined), G9 (listings whose start date has passed), G8 / App-Review C1 (long profile page), and the result page's "Save & email me" button running off the screen at 375 px (found in G11 verification).

**What changed:**
- **EGP next to EUR (P2):** `EGP_PER_EUR = 59` and `EGP_RATE_DATE` in `frontend/src/lib/tier-pricing.ts`, `formatEgp()` rounds to the nearest 10 ("about EGP 300"). Shown on the tier cards (home, upgrade options), the plan comparison table and the Bronze/Silver plans pages, with one note: amounts are approximate, you pay in euros, your bank converts at its own rate and may add a fee. Display only; Stripe still charges euros. The rate is a hand-kept constant (Central Bank of Egypt rate ≈ 58.8–58.9 on 2026-12-09, seen via an aggregator) — **founder confirms it on cbe.org.eg and updates both lines when the pound moves.** Gold "on request" has no EGP figure.
- **Card declined (G7):** `components/payment-help.tsx` `CardDeclinedNote` under every Bronze/Silver pay button (both plans pages, hero and bottom) and in the renewal banner (`access-status.tsx`): "Card declined? Turn on international online payments in your bank app, or try another card." Stripe Payment Links don't send people back after a failed attempt, so the note sits before the click; the plans FAQ keeps the longer answer. **Founder:** check Apple Pay / Google Pay are on in the Stripe dashboard; test with a real Egyptian card.
- **Passed start dates (G9):** `lib/start-date.ts` `hasStartDatePassed()`. Match cards drop the "Starts …" chip and show an amber note: "The start date (Aug 2026) has passed. The place may still be open, or for a later start: check the listing." Flagged, not hidden — Ausbildung places often take later starts and we don't know. The admin listings page shows "Start date passed: archive it or update the date" on approved/pending rows. Backend: `MatchingService`'s "As soon as possible" timeline factor no longer counts a passed start date as "matching your preferred timeline" (`StartTimelineTests.cs`).
- **Profile page (G8 / C1):** the occupation field is a closed field showing the current choice with "Change" (opens the same search list, closes on pick or "Keep …"). "Your profile" is now "Matching profile"; contact details, photo, summary and the four CV sections sit in one "CV details" group, closed by default, which opens by itself when a save is blocked on a CV update. CV download and "Save & submit" stay outside the group. At 375 px the page is 3,235 px tall with CV details closed (4,358 px open).
- **Result page:** the two sign-up buttons stack below 440 px wide and keep their 48 px height.

**Verified 2026-12-10** with a production build (:3001) and the test DB (:5081), Playwright at 375 and 1280 px, 54 checks: EGP 300 / EGP 1,180 on home, plans pages, comparison table and upgrade cards; the EGP note; two card-declined notes per plans page; result buttons inside the screen at 48 px; a test listing starting Aug 2026 shows the passed-start note, no "Starts" chip and no timeline factor (also checked on `/matches` API for an "as soon as possible" profile); the profile page opens with the occupation picker closed and CV details closed, "Change"/"Keep" and the CV toggle work; the admin badge shows on the test row; no sideways scroll, no page errors. Backend tests 204, frontend tests 80. Test user deleted (204, then `/auth/me` 401); test listing deleted from the test DB (0 rows left).

**Legal check:** passed — no eligibility or outcome claims, no scores, no new data; the EGP figure is labelled approximate with the euro charge stated; the start-date note states a fact and points to the listing.

## SEO guide 1 — "Ausbildung in Germany from Egypt" (2026-12-12)

**Why:** MVP plan §1.6 item 3, first of the five guide pages in the order from `docs/research/SEO-Keyword-Study.md` §1 (no Egypt-specific, dated, sourced Ausbildung page ranks today).

**What it does:**
- **Template** (`frontend/src/components/guide-page.tsx`): `GuideShell` (nav, one H1, intro, "Facts checked" date with the "not legal or immigration advice" line, an "on this page" list, footer), `GuideSection` (card with H2, `data-testid="guide-<id>"`), `GuideSources`. Server components only, so the text is in the HTML. The next four guides use it; `/interview-guide` keeps its own copy for now.
- **Guide list** (`frontend/src/lib/guides.ts`): one `GUIDES` list feeds the home page "Guides" section, the footer and the sitemap. A new guide is one entry there.
- **Page** `/guides/ausbildung-from-egypt` (public, static, canonical set): what an Ausbildung is; five steps from Egypt (B1, documents, training contract, visa, travel); German level with the course and exam lists; the €1,048 year-1 pay rule and the €959 school-based amount; a year-1 training pay table for the 20 fields with BIBB pay; free help and the two fee rules (§ 296a SGB III, § 12 BBiG); a "start the free assessment" box. **Every figure is imported** from `my-plan.ts`, `career-outlook.ts`, `language-path.ts`, `free-help.ts` and `recognition.ts`; none is typed into the page, so their yearly update updates the guide. Step wording reuses `/my-plan`'s (already legal-checked).
- **Pay table** (`frontend/src/lib/guide-ausbildung.ts` `trainingPayRows()`): Career Outlook fields with pay, year 1 as one value or a range when BIBB lists several areas, sorted by label. Below 640 px the training length moves under the field name (two columns), so the table fits 375 px; the wrapper is a focusable, labelled region in case it ever scrolls.
- **Tests:** `guide-ausbildung.test.ts` (rows match the sourced data, ranges, sort order, `formatEur`, unique `/guides/` paths); the page is in `e2e/public-pages.spec.ts` (loads, H1, axe scan on phone and desktop).

**Verified 2026-12-12** with a production build on :3001: one H1 and the €1,048 figure in the server HTML, canonical URL, sitemap entry, home and footer links; at 375 and 1280 px no sideways scroll on the page or the table, 20 pay rows (screenshots checked). The axe scan caught the table scrolling sideways at 375 px without keyboard access; fixed as above. Frontend tests 117, Playwright 44/44, lint and type check clean.

**Legal check:** passed: general facts from the embassy, BIBB and the law, the same for everyone, with "doesn't assess anyone's own case"; the pay table shows figures next to the embassy's threshold with no verdict; no scores, no promises, no data collected. Two sentences were dropped during the build because only an unconfirmed snippet supported them (a final exam at the end, exams in German).

## SEO guide 2 — "The German level you need" (2026-12-12)

**Why:** §1.6 item 3, guide 2 (`docs/research/SEO-Keyword-Study.md` §1: search results mix the visa's legal minimum with what employers ask).

**What it does:**
- **Data** (`frontend/src/lib/guide-german-level.ts`): `LEVEL_RULES`, seven "who asks" rows (Ausbildung visa B1; search visa B1 plus under 35 and €1,091 a month for 6 months; the company's own listing; Studienkolleg Ägypten B1; German- and English-taught degrees set per programme; the nursing licence normally B2), the embassy's certificate list as written on its leaflet (Goethe-Institut, telc, ÖSD, TestDaF, "ELC"), and the IELTS/TOEFL CEFR facts from the test makers. Search-visa figures are new constants in `my-plan.ts` (`AUSBILDUNG_SEARCH_*`).
- **Page** `/guides/german-level` on the shared guide template: who asks for which level, accepted certificates, time (600 lesson hours to B1, GUC's 150 hours per level), courses and exams in Egypt (names and links, no prices), English tests, related guides. In `GUIDES`, so home, footer and sitemap list it.
- **Guide 1 additions** (from reading the embassy leaflet itself, 2026-12-12): the school-leaving certificate with university access (Thanaweya Amma) and grade sheet, translated, recognised and legalised, in the documents step; a "No training place yet?" paragraph on the search visa; a link to guide 2.
- **Tests:** `guide-german-level.test.ts` (unique ids, https sources, B1 visa and B2 nursing rows sourced, search amount read from `my-plan.ts`, the five certificates, no prediction wording); the page in `e2e/public-pages.spec.ts`.

**Source check:** the Cairo Ausbildung leaflet (August 2026) was read directly this time (PDF): B1 for both visas, certificates "Goethe-Institut, telc GmbH, ÖSD, TestDaF, ELC Prüfungszentrum", search visa under 35 with €1,091 a month for 6 months, Thanaweya Amma for both. During the build two lines were corrected: "every match card shows the level" (the G2 box only appears when the listing asks for more than the profile) and an unsourced "some English programmes also ask for German".

**Verified 2026-12-12** with a production build on :3001: canonical, one H1, sitemap, two guides on the home page and in the footer; at 375 and 1280 px no sideways scroll, 7 rows (screenshots checked); guide 1 shows the Thanaweya Amma line, the search-visa paragraph and the link. Frontend tests 122, Playwright 46/46, lint and type check clean.

**Legal check:** passed: each level is a published requirement attributed to who sets it; no statement about a reader's own level or outcome; no data collected.

## SEO guide 3 — "Studying in Germany from Egypt" (2026-12-12)

**Why:** §1.6 item 3, guide 3 (`docs/research/SEO-Keyword-Study.md` §1: official pages rank but are PDFs or generic; blocked-account amounts conflict across agency pages).

**What it does:**
- **Page** `/guides/study-from-egypt` on the shared guide template: university access (Thanaweya Amma usually no direct access, Studienkolleg Ägypten with B1, "decided by uni-assist or the university"), language per programme (links guide 2), applying (deadlines per programme, given as no dates; uni-assist 4–6 weeks and €75/€30; document legalisation), costs (tuition-free except Baden-Württemberg €1,500 a semester for non-EU students and possibly Bavaria; semester contribution €70–430; DAAD living costs €900–1,200 a month; the embassy's €992 a month = €11,904 for one year, and the ways to show it), visa and arrival (incl. the study-place search visa at €1,091 a month), a link to the funding finder, and the assessment box. In `GUIDES`; guide 2 links it.
- **Constants:** the study cost figures are now named in `my-plan.ts` (`SEMESTER_CONTRIBUTION_*`, `STUDENT_LIVING_COSTS_*`, `BW_NON_EU_TUITION_PER_SEMESTER_EUR`, `STUDY_SEARCH_FUNDS_PER_MONTH_EUR`); `/my-plan`'s cost line and DAAD sentence read them (same values, no wording change).
- **Tests:** the page in `e2e/public-pages.spec.ts`; the existing `my-plan.test.ts` still pins the semester-contribution range.

**Verified 2026-12-12** with a production build on :3001: canonical, one H1, €11,904 / €900 / €1,500 in the server HTML, sitemap, three guides on the home page; at 375 and 1280 px no sideways scroll, all six sections (screenshot checked); `/my-plan` loads. Frontend tests 122, Playwright 48/48, lint and type check clean.

**Legal check:** passed: published amounts and rules only, attributed to the embassy, DAAD and uni-assist; university access is left to uni-assist or the university; no data collected. Not used: the "15 July / 15 January" deadlines `/my-plan` mentions (only a search snippet backs them; the guide says each programme sets its own).

## SEO guide 4 — "Recognition of Egyptian qualifications" (2026-12-12)

**Why:** §1.6 item 3, guide 4 (`docs/research/SEO-Keyword-Study.md` §1: the official portal ranks, but there is no short Egypt-focused "where do I start" page).

**What it does:**
- **Page** `/guides/recognition` on the shared guide template, facts from `docs/research/Recognition-Study.md` and the G3 note's wording: when recognition is needed (to work in a regulated profession; not for non-regulated ones; not after a German Ausbildung); the 11 federally regulated health professions from `REGULATED_FIELDS` (BMG list), with other professions marked "may follow rules that differ by state" and not covered; the three steps, receipt within a month, usually 3–4 months, the employer's accelerated procedure (about 2 months), "several hundred euros", the § 16d permit for measures; nurses (exam or adaptation course up to 3 years, B2 normally, the 3-year Ausbildung); the ZAB statement for university degrees (€208, up to 3 months, `ZAB_EVALUATION_EUR` in `my-plan.ts`); free official advice (ProRecognition, ZSBA, the portal, the hotline). New source URLs in `RECOGNITION_SOURCES`. In `GUIDES`; guide 1 links it.
- **`/my-plan` fix:** the university "Apply" step no longer gives "about 15 July / 15 January" (only a search snippet backed it). It now says each programme sets its own deadline, and that the month shown is a planning estimate worked back from the start month.

**Verified 2026-12-12** with a production build on :3001: canonical, one H1, the €208 figure in the server HTML, sitemap, four guides on the home page, guide 1 links guide 4; at 375 and 1280 px no sideways scroll, 11 professions listed (screenshot checked). Frontend tests 122, Playwright 50/50, lint and type check clean.

**Legal check:** passed: the closest guide to the legal line, so every rule is attributed to the ministry, the portal or the law, the intro and sections say the authority decides each case, and the free official advisers are named for anyone's own situation; § 16d is mentioned only as a general fact, in the G3 note's wording. No data collected.

## SEO guide 5 — "How to spot a fake Germany job offer" (2026-12-12)

**Why:** §1.6 item 3, guide 5 (`docs/research/SEO-Keyword-Study.md` §1: existing guides are generic, nothing on recruiter fees for Egyptians). Much of the content already existed on `/free-help` and `/offer-check`, so this page targets the search and reuses the same data rather than copying it.

**What it does:**
- **Page** `/guides/fake-job-offers` on the shared guide template: warning signs, fees German law says you never owe, what the German Embassy in Cairo warns about, how to check a recruitment company in Egypt, and a box leading to `/offer-check` and `/free-help`. Every fact is read from `free-help.ts`.
- **New data:** `EMBASSY_WARNINGS` in `free-help.ts`, three facts from the embassy's own warning box on its Ausbildung leaflet (August 2026, read 2026-12-12): third parties (travel agencies, typing offices, advisers, other websites) give false visa information; be suspicious if someone asks money for visa information, the embassy's information, leaflets and forms are free; forged documents or false statements always lead to refusal and can lead to an entry ban. `/free-help` can show them too later.
- **Tests:** `free-help.test.ts` checks the embassy facts link the embassy and that "free" appears only in the embassy's statement about its own information; the page in `e2e/public-pages.spec.ts`.

**Verified 2026-12-12** with a production build on :3001: canonical, one H1, the embassy facts and the `/offer-check` link in the server HTML, sitemap, five guides on the home page and in the footer; at 375 and 1280 px no sideways scroll, 13 list items (screenshot checked). Frontend tests 123, Playwright 52/52, lint and type check clean.

**Legal check:** passed: no company named, signs and rules only, "doesn't judge any particular company or offer"; "free help" in the link line changed to "official help" (not every service there says it's free). For the founder: the embassy warns about third parties charging for visa information; NOVIRA's paid tiers sell matching, CVs and application help, never visa information, and must stay that way.

## Field page 1 — "Nursing in Germany from Egypt" (2026-12-15)

**Why:** §1.6 item 4, nursing first (`docs/research/SEO-Keyword-Study.md` §2: the only field with strong official evidence).

**What it does:**
- **Page** `/fields/[field]` (`app/fields/[field]/page.tsx`, shared guide template), one static page per entry in `lib/field-pages.ts`; anything else is 404 (`dynamicParams = false`). A new field is a new entry, not a new file.
- **Nursing content:** two routes, each fact with its source: the 3-year Ausbildung (§ 6 PflBG; B1 for the Ausbildung visa, embassy leaflet) and recognition with the § 16d visa, from the German Embassy Cairo's nurse sheet (read in full 2026-12-15: recognition decision with adaptation course or knowledge exam, 18 months, work only alongside, B2 from an ALTE provider not older than 12 months, the three ways to show funding incl. €1,091/month blocked account, BA approval, about 3 months, €75 fee). The sheet's header says "Stand: März 2022" but the file is from February 2025 and carries the 2025 amount, so it is cited without a date. Training pay, outlook sentence and BERUFENET from `career-outlook.ts`.
- **Live count:** new public backend route `GET /opportunity-counts/by-field/{field}` (`OpportunityCountsEndpoints.cs`): approved listings in the field whose deadline hasn't passed, per path, from `ApprovedOpportunityCache`; lowercase slugs only (400 otherwise), same rate limit as the other counts. The page fetches it on the server (like `/funding`), at most once an hour (`revalidate = 3600`); no data or 0 open listings hides the line.
- **Links:** home page "Fields" list (`data-testid="home-fields"`), footer, sitemap (`FIELD_PAGE_LINKS`), and "More about … in Germany" on the career outlook card when a field page exists.
- **Tests:** `field-pages.test.ts` (sources, related guides exist, no outcome wording, count line); backend unit tests for the open-listing filter and slug check; integration test: only an approved, open listing in the field raises the count; the page in `e2e/public-pages.spec.ts`.

**Verified 2026-12-15** with the test backend on :5081 and a production build on :3001: the route returns `{"field":"nursing","ausbildungCount":0,"universityCount":2}` and 400 for `Nursing`; the page has the canonical URL, one H1, the embassy figures and "2 nursing listings on NOVIRA right now" in the server HTML; `/fields/welding` is 404; sitemap and home link present; no sideways scroll at 375 and 1280 px (screenshot checked). Backend tests 281, frontend tests 131, Playwright 54/54, lint and type check clean. The hidden count line when the backend is down is covered by the unit test only (the built page caches the count for an hour).

**Legal check:** passed; count line changed from "every one checked" to "each reviewed by NOVIRA before it is shown". General embassy requirements only, nothing about one person.

**Open:** typical salary after qualifying is still missing for nursing (`medianSalaryEur` null until the Entgeltatlas step, Career Outlook study recommendation 2).

## Structured data (2026-12-15)

**Why:** §1.6 item 5. Planned as Organization, FAQPage and BreadcrumbList; **FAQPage dropped**: Google stopped showing FAQ results on 2026-05-07 and removed the documentation in June 2026 ([Search Central updates](https://developers.google.com/search/updates)). Breadcrumbs and Organization are still in Google's [search gallery](https://developers.google.com/search/docs/appearance/structured-data/search-gallery) (breadcrumbs show on desktop only).

**What it does:**
- `lib/structured-data.ts` builds the JSON-LD and escapes `<` (Next's JSON-LD guide); `components/json-ld.tsx` renders it on the server. The site address and description moved there too, so metadata, sitemap, robots.txt and the markup read one value.
- **Organization** on the home page: name, URL, description; the email once `CONTACT_EMAIL` is set. No logo (no image file yet), no legal name or address until the company exists.
- **BreadcrumbList** "NOVIRA › page" on the 5 guides and the field pages, via the new required `path` prop of `GuideShell`. A guides index page (item 6) would become the middle step.
- No JobPosting (Bundesagentur listings), no Article or HowTo.
- **Tests:** `structured-data.test.ts` (no logo/legal name/address, breadcrumb URLs for every guide and field page, nothing can close the script tag).

**Verified 2026-12-15** with a production build on :3001: Organization on `/`, the right breadcrumb on all 6 pages, none on `/plans/tier-1` and `/about`; the home, recognition and nursing markup pasted into the schema.org validator: 0 errors, 0 warnings each (screenshots checked). Frontend tests 134, Playwright 54/54, lint and type check clean.

**Open:** a logo image for Organization (founder); a guides index page as the middle breadcrumb step (item 6).

## Internal links and the guides page (2026-12-15)

**Why:** §1.6 item 6: every guide and field page reachable from one page and from where visitors already are.

**What it does:**
- **`/guides`** (`app/guides/page.tsx`): every guide and field page in two lists ("Step by step", "Fields"), from `GUIDES` and `FIELD_PAGE_LINKS`; canonical, sitemap, breadcrumb "NOVIRA › Guides". Every guide and field page breadcrumb is now "NOVIRA › Guides › page" (`GUIDES_INDEX` in `guides.ts`).
- **Top menu:** "Guides" next to About (desktop; the phone header shows only Sign in and the assessment button, as for About).
- **Result page:** "Guides for your path" (`data-testid="result-guides"`) from `guidesForProfile(path, regulated)`: Ausbildung → Ausbildung + German level; university → study + German level; other paths → German level; a regulated field adds recognition; the fake-offer guide always; plus "All guides".
- **"More guides"** at the end of every guide (in `GuideShell`, for paths under `/guides/`): the other guides and a link to `/guides`. Field pages keep their own "Read more".
- **Small links:** "All guides" in the footer, "See all guides" under the home page guides.
- **Tests:** `guides.test.ts` (each path, regulated or not), `structured-data.test.ts` (three-step breadcrumbs, two on `/guides`); `/guides` in `e2e/public-pages.spec.ts`; the signup journey now checks the three guides shown for a welding/Ausbildung result.

**Verified 2026-12-15** with a production build on :3001: `/guides` has the canonical URL, one H1 and links to all 6 pages; breadcrumbs as above on `/guides`, a guide and the nursing page; "More guides" on guides without a link to the page itself, not on the field page; sitemap, home and footer links; no sideways scroll at 375 and 1280 px; a real assessment as a nurse on the Ausbildung path shows Ausbildung, German level, recognition and fake-offer guides (screenshots checked). Frontend tests 140, Playwright 56/56, lint and type check clean.

## Page speed (2026-12-15)

**Why:** §1.6 item 7. Measured first, then fixed only what changes how pages load, nothing visible. Full numbers and how to repeat the measurement: `docs/engineering/Testing.md` §9.

**What changed:**
- Sentry's browser SDK is imported only when `NEXT_PUBLIC_SENTRY_DSN` is set (`instrumentation-client.ts`, `app/error.tsx`); the SignalR client only for Silver/Gold (`useLiveMessages`). JavaScript on every public page 283 → 187 KB.
- `globals.css`: DaisyUI limited to its base, `button` and utilities (`@plugin "daisyui" { include: … }`), CSS 163 → 95 KB. Tailwind had been emitting components whose names only appear in comments. New DaisyUI components must be added to the list (noted in the `novira-ui-patterns` skill).
- Geist Mono `preload: false`.
- `/matches` and `/account` (`account-shell.tsx`): content area `min-h-screen`, layout shift 0.604 / 0.554–0.726 → 0.004. Map placeholder (`germany-matches-map-shell.tsx`) the size of the loaded map, none when there is nothing to map.

**Verified 2026-12-15:** Lighthouse before/after on 5 public pages (LCP −0.4 to −0.9 s, FCP 0.91 s), Playwright measurements on result/matches/account; 32 screenshots before/after identical except the random test email and live map tiles. Frontend tests 140, Playwright 56/56, lint and type check clean. Test users created for the measurements deleted (two left by crashed runs found and deleted; 0 left).

## List | Map switch on /matches (2026-12-23)

**Why:** UI/UX peers study (`docs/engineering/studies/UI-UX-Peers-Study.md`), item 2, approved by the founder 2026-12-23. The map sat as a card at the bottom of a long page; peers give it its own view.

**What changed:**
- A "List | Map" switch (`ViewSwitch`, a `nav` with two links, `aria-current` on the active one) next to the path tabs, on Free and paid pages. Driven by `?view=map` next to `?section=`, so a reload or a link keeps the view; the path tabs keep the view and the switch keeps the tab. List is the default.
- Map view (`MatchesMapView` in `germany-matches-map-shell.tsx`): heading, the map at `max(320px, 60vh)`, then the states and counts as text. It replaces the list, locked cards and upgrade options; the paid status filter shows only in List view. The document nudge, progress and insights stay below in both views. The map card at the bottom (`MatchesMapSection`, `mapSummary`) is gone.
- The map follows the path tab: the backend sends `StateBreakdownByPath` (`PathStateCount(Path, State, Count)`, appended to `MatchesResponse`, counts only like `StateBreakdown`). A backend without it (the founder's :5080 until restarted) makes the map show all paths. No matches with a mappable place on the tab: one line pointing back to the list.
- Arabic: "القائمة" / "الخريطة", label "طريقة عرض الفرص".

**Verified 2026-12-23:** backend test `MatchesMapBreakdownTests` (336/336); Playwright `matches.spec.ts` (List default, map ≥ 55% of the window, state list, University tab → empty-map line, paid filter hidden in Map view, axe) and the Arabic Free matches test (Map view on `/ar/matches`, RTL fit, axe), phone and desktop, 6/6; Vitest i18n 227, lint and type check clean.

## One locked line, one primary button per card (2026-12-23)

**Why:** UI/UX peers study, item 3, approved 2026-12-23. The drawn empty locked cards looked like a broken page, and a card had five actions with the same weight.

**What changed:**
- Free: the blurred placeholder cards (`BlurredMatchCard`, `LOCKED_CARDS_SHOWN`) are gone; `LockedMatchesLine` alone says how many matches in the tab are locked, with the unlock link. Messages `unlockThis` / `lockedMore` removed.
- Match card: "View official page" is the one primary (filled) button. "Mark as applied", "Save" and Silver's "Request a CV" are outlined secondary buttons. "Not interested" moved into a "⋯" menu (`MoreActionsMenu` in `match-status-action.tsx`: `aria-haspopup`/`aria-expanded`, focus to the item on open, Escape and outside click close). Free's CV offer stays one quiet text line.
- Arabic: "إجراءات أخرى" for the menu button.
- Test listings in the browser tests now have an official link (`example.com`).

**Verified 2026-12-23:** Vitest (menu: open, focus, Escape; the reason flow through the menu), Playwright 24/24 on the matches, Arabic, Silver and MVP-journey tests (locked line, primary button, menu, Arabic hide-with-reason through the menu), lint and type check clean.

## Desktop sidebar on /matches (2026-12-23)

**Why:** UI/UX peers study, item 5, approved 2026-12-23. On wide screens everything was one narrow stacked column.

**What changed:**
- From `lg` (1024px) the page is `max-w-6xl` with two columns (`minmax(0,1fr)` + `24rem`): left the status, recognition note, matches (List or Map), progress, insights and history; right My plan, career outlook, (Free, with matches) upgrade options and the document prompt. 24rem fits two plan cards per row; the matches column stays about as wide as the old page (~690px).
- Phones keep the old order without copies of any block: below `lg` both columns are `display: contents`, so their children form one flex column ordered by `order-1`…`order-9` (status, recognition, career, My plan, matches, upgrade, documents, progress, history). From `lg` the order classes do nothing. The sidebar is a plain `div`, not `<aside>` (an aside inside `<main>` is an axe best-practice finding).
- Upgrade options now also show in the Map view (they live in the sidebar).
- Found while checking the screenshots: item 4's "English ▾" squeezed the logo at 375px. Below `sm` the language button shows the globe and arrow only; the name stays in its accessible name.

**Verified 2026-12-23:** Playwright `matches.spec.ts` (desktop: upgrade, document prompt and My plan right of the first match, layout wider than 900px; phone: the old top-to-bottom order) and the Arabic tests, 60/60 with the documents, Silver and journey tests earlier (70/70); screenshots of `/matches` and `/ar/matches` at 375 and 1280px checked by eye (RTL puts the sidebar on the left).
