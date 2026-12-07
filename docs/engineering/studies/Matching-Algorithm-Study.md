# NOVIRA — Matching Algorithm Study

Research and design document for the Tier 1 verdict algorithm (docs/product/Plan.md §4/§8, CLAUDE.md "Current build phase"). Purpose: understand the real logic German institutions use to evaluate applicants *before* writing any code.

**Status: both layers implemented and tested.** The draft design in §5 was approved and built — `frontend/src/lib/assessment-verdict.ts` (scoring engine) and `frontend/src/lib/occupation-demand.ts` (shortage-occupation tagging). Verified against synthetic profiles covering all four outcome kinds; see §6 for what's resolved, what's deliberately deferred, and one real limitation found during testing that still needs tuning. §7's requirements-based eligibility check — a separate, newer layer (decided 2026-08-06) — is also built: `frontend/src/lib/eligibility-check.ts` + `EligibilityChecklist.tsx`, verified against five synthetic scenarios covering met/addressable/fixed states for both University and Ausbildung. §8 is a design decision, not code — the governing rule for how the `Opportunity` schema stays stable as more data sources and origin countries get added.

**Guardrails carried over from docs/product/Plan.md, non-negotiable:**
- This is a **rules engine, not AI** — deterministic, explainable, zero LLM calls.
- Output stays **qualitative** (three outcome buckets), never a numeric score or percentage shown to the user.
- Output frames everything as **program/opportunity fit**, never as an *immigration or visa outcome*. Facts like "you need a valid passport to travel" are fine (practical, not legal advice); anything like "you would/wouldn't get a visa" is not.
- Any internal scoring described below is **implementation detail only** — never exposed to the user as "your points" or similar, even loosely. That framing is reserved for Germany's own official systems (see §3), and presenting our own tally the same way would blur into the exact legal-advice line `docs/legal/Legal.md` §1 warns about.

---

## 1. Why this needs real research, not guesswork

The three pathways NOVIRA covers — university study, Ausbildung, and direct employment — are evaluated by completely different criteria in the real German system. A rules engine that treats them the same will give bad answers. Sections 2–3 cover what actually gates entry to each path; §4 covers the questions we already collect and what to add; §5 proposes draft decision logic; §6 lists what still needs your judgment before this becomes code.

---

## 2. Real-world criteria, per pathway

### 2.1 University / Studienkolleg path

- **Egypt's Thanaweya Amma (secondary school certificate) is only *partially* equivalent to the German Abitur** — it does not grant direct university entrance on its own. The standard route is either (a) one year of study at an accredited Egyptian university *plus* a Studienkolleg (a German foundation/prep-year program for international students), or (b) two full years at an Egyptian university, which can sometimes qualify for direct bachelor's admission. **Confirmed independently via the official German Embassy Cairo study-visa checklist (2026-08-06)** — see Sources — which states plainly that applicants must already be "accepted by a German university or a preparatory college (Studienkolleg)" before a visa is even possible.
- **Studienkolleg itself requires German at B1** to start, and tracks students into one of five course types matched to their intended field (T-Kurs: technical/science, W-Kurs: business/economics, M-Kurs: medicine/biology, G-Kurs: humanities, S-Kurs: languages) — ending in a *Feststellungsprüfung* (qualifying exam) that then grants university entry.
- **Egyptian applicants do not need an APS certificate** (the additional credential-verification step required for applicants from India, China, and Vietnam) — one less hurdle than those countries face.
- **uni-assist** evaluates foreign certificates and converts grades to the German 1.0–4.0 scale for admission purposes (already covered generally in docs/product/Plan.md §2).
- Someone who **already holds a Bachelor's degree** applying for a Master's is a fundamentally easier case than a high-school-only applicant targeting a Bachelor's — the Studienkolleg detour mostly applies to the latter.
- **Financial proof**: the blocked-account requirement applies here specifically — this is a student-visa figure, not the same number that applies to skilled-worker routes (see 2.3). Per the official embassy checklist, the current figure is **~€992/month, ~€11,904/year** (the account must be opened *before* applying for the visa; only the official opening confirmation, showing both the deposited total and the monthly release amount, is accepted). **Three real mechanisms count as proof, not just savings**: a blocked bank account, a scholarship letter from an official German institution/program (e.g. DAAD, Erasmus), or a formal sponsorship declaration (*Verpflichtungserklärung*) from someone resident in Germany — worth reflecting in how `financialSituation` is treated, since "not enough savings" isn't the only path to meeting this requirement.
- German-taught programs typically want DSH-2, TestDaF 4, or Goethe C1; English-taught programs want evidence of English level instead — the embassy itself doesn't fix a specific English CEFR minimum, that's set by the individual university/program.
- **Sequencing**: a university's actual admission letter (*Zulassungsbescheid*) is required *before* the visa application — the visa is the last step, not the first. This confirms NOVIRA's own role (matching/admission help, per `docs/legal/Legal.md` §1) sits entirely upstream of the visa process, which is a clean fit with the legal-scope line already drawn there.
- **Document checklist** (official, Egypt-specific): passport, CV, motivation letter, legalized+translated Thanaweya Amma (or prior degree), proof of university/Studienkolleg admission, B1 German or evidence of English level, financial proof (one of the three mechanisms above), health insurance (≥€30,000 coverage). No explicit age limit stated in the official document.

### 2.2 Ausbildung path

- **No fixed academic prerequisite** — individual employers set their own bar, typically at least a basic school-leaving certificate. This is *categorically more accessible* than the university path for someone with only high-school-level education; unlike §2.1, a `highestEducation` of "High School" is not a gap here. **Confirmed via the official German Embassy Cairo vocational-training visa checklist (§16d AufenthG, 2026-08-06)** — the Thanaweya Amma (*Althanawiyya Alamma*) is listed directly as an accepted document, translated and legalized, with no Studienkolleg-equivalent hurdle.
- **German language is the single biggest real barrier**, not academic credentials. Realistic bands from current sources: B2 is comfortable for German-taught vocational school; B1 is workable but described as "tough" for the first semester; A2 is possible for some technical tracks only where the employer provides support, and is a real risk otherwise. **The official embassy checklist requires a B1 certificate as a hard document**, not a soft preference.
- **No separate financial-proof requirement found in the official checklist** — unlike University (§2.1), there is no blocked-account line item for Ausbildung. The signed training contract itself states the apprenticeship pay, which appears to serve as the financial demonstration instead. This meaningfully changes how `financialSituation` should be weighted for this path — it's a much lower bar than University's ~€11,904/year figure, consistent with §5.2's existing "minimal weight, training is paid" treatment, now confirmed against a primary source rather than assumed.
- **The real hard bottleneck for this path isn't education or money — it's securing an actual employer/training-provider offer.** The official checklist requires a *signed training contract* (with exact profession, training length, and apprenticeship pay) plus a training plan (*Ausbildungsplan*) *before* the visa step is even possible — the same "get accepted first, visa second" sequencing as University. This is exactly what the `Opportunity` matching pipeline (`backend/Models/Opportunity.cs`, see `CLAUDE.md`) is for: the bottleneck this research surfaces is precisely the thing real, verified opportunity data is meant to solve.
- **Age**: secondary sources (aggregator sites, not the embassy itself) claim a practical range of roughly 17–30, with healthcare/nursing-adjacent programs sometimes accepting up to 40. **Not confirmed in the official embassy document**, which states no explicit age ceiling (only that under-18 applicants need parental authorization) — treat the 17–30 figure as an unconfirmed soft signal, not a sourced hard rule, until independently verified.
- Some employers now run structured international-hiring pathways specifically because advanced German at entry would lock out otherwise-strong candidates — several offer paid language classes during the Ausbildung itself.
- **Document checklist** (official, Egypt-specific): passport, CV, motivation letter, legalized+translated Thanaweya Amma, signed training contract, training plan (*Ausbildungsplan*), B1 German certificate, health insurance, parental authorization if under 18. Federal Employment Agency (*Bundesagentur für Arbeit*) approval is also required, separately from the embassy's own review.

### 2.3 Employment / skilled-worker path

- **EU Blue Card (2026 thresholds)**: €50,700/year gross minimum salary for standard occupations; a **lower threshold of €45,934.20/year** applies to recognized shortage occupations, recent graduates (within 3 years), and qualified IT specialists without a formal degree. Shortage occupations per this route include IT, engineering, natural sciences, mathematics, medicine/pharmacy, and certain skilled trades.
- **Opportunity Card (Chancenkarte)** — Germany's own points-based system for job-seekers *without* a pre-arranged offer. Structurally, this is the closest real-world analogue to what we're building, and worth using as a design reference (not a system we replicate or claim to calculate):
  - **Minimum requirements (gate, not scored)**: a recognized degree or vocational qualification, basic German (A1) or English (B2), and financial proof of **~€13,092/year** (note: a *different, higher* figure than the €11,904 student blocked-account number in §2.1 — these are two distinct programs, don't conflate them in the algorithm).
  - **Points (need 6 of 14)**: German A2=1/B1=2/B2+=3pts, +1 for English C1+/native; 2yrs experience in last 5=2pts or 3yrs in last 7=3pts; age ≤35=2pts, 35–40=1pt; prior 6-month+ stay in Germany=1pt; joint application with spouse=1pt.
- A university degree isn't the only route — a **recognized vocational qualification** (via IHK/HWK chamber recognition) also qualifies under the Skilled Immigration Act for non-academic occupations.

---

## 3. Cross-cutting factors (apply to every path)

- **Passport validity is collected but deliberately excluded from scoring** (revised after initial build — see §6). Getting a passport issued or renewed is a solvable administrative step, not a fit gap, and users exploring the app for information/education purposes shouldn't be scored down for a temporary status they can resolve. `passportStatus` stays in the assessment for Tier 2/future use, but none of the three path-scoring functions reference it.
- **A certified language exam result is a confidence multiplier, not a separate gate** — someone who self-rates B1 *and* holds a Goethe/telc/TestDaF certificate is a more reliable "B1" than someone who only self-rates it.
- **Germany connection, timeline, and region flexibility are modifiers, not primary drivers** — they're useful color for the human-reviewed explanation in Tier 2, and reasonable tie-breakers on borderline cases, but none of them should single-handedly turn a genuinely weak profile into a "strong fit," or a strong one into a weak one.

---

## 4. What our 14 questions map to — and one real gap

| Assessment field | Feeds into |
|---|---|
| `country`, `age` | Baseline demographics; `age` feeds the Ausbildung age band and the Opportunity Card–style age band for Employment |
| `highestEducation` | University-path gate (§2.1), Ausbildung is largely indifferent to this, Employment-path weight |
| `occupationField` | Mainly Employment fit — tagged against shortage-occupation status via `occupation-demand.ts` (§2.3, §6) |
| `workExperience` | Employment-path weight (heavy), Ausbildung (light), University (near-irrelevant) |
| `desiredPath` | The path the algorithm should evaluate *first* and compare against (see §5) |
| `germanLevel`, `englishLevel`, `languageCertificate` | Gates/weights across all three paths, per the real bands in §2 |
| `passportStatus` | Collected, **not scored** (§3, §6) — practical prerequisite, not a fit signal |
| `germanyConnection` | Minor bonus modifier across all paths |
| `financialSituation` | Heavy weight for University (blocked account), light for Ausbildung (paid training), moderate for Employment *only if* pursuing the job-seeker route without a pre-arranged offer |
| `startTimeline`, `regionFlexibility` | Explanatory color, not scoring drivers |

**Note**: no field asks whether the person already has a job offer in Germany. Considered and deliberately rejected — see §6 — since someone with an offer wouldn't be using the app in the first place.

---

## 5. Proposed algorithm design (draft — needs your review before implementation)

### 5.1 Structural idea: score all three paths, not just one

Rather than a single generic "fit" bucket, compute an internal fit signal **separately for University, Ausbildung, and Employment**, using the weighted factors in §5.2. Then compare against what the user actually said they want (`desiredPath`):

- **Stated path scores strong** → outcome: *"Strong fit for [their chosen path]."*
- **Stated path scores weak/borderline, but a different path scores strong** → outcome: *"[Alternative path] may be a better fit for your profile"* — naming the specific alternative, not a generic "consider a job search."
- **`desiredPath` is "Unsure," or nothing scores clearly strong** → outcome: *"Unclear — worth a closer look"* (the existing third bucket from docs/product/Plan.md §4).

This keeps the three-outcome structure docs/product/Plan.md already committed to, but makes it personalized to what the user actually asked for, and gives you (the Tier 2 human reviewer) all three underlying path signals to work from instead of just one flattened verdict.

### 5.2 Draft internal weights (illustrative — thresholds are placeholders, not final)

**University** (max 11 points):
- `highestEducation`: High School = 0, Technical Diploma = 1, Bachelor/Master/Doctorate = 3 (already past the Studienkolleg hurdle)
- Language: take the *better* of German-derived points (None/A1=0, A2=1, B1=2, B2=3, C1/C1+=4) or English-derived points (Beginner=0, Intermediate=1, Advanced=2, Fluent=3) — either can lead to a valid track
- Certified language exam: +1
- `financialSituation`: <€5,000=0, €5,000–12,000=1, >€12,000=2, Unsure=1
- `germanyConnection` (any real tie selected): +1
- `passportStatus`: **not scored** — see §3/§6

**Ausbildung** (max 13 points):
- `highestEducation`: any level = 2–3 (indifferent, unlike University)
- `germanLevel`: None/A1=0, A2=1, B1=3, B2/C1+=4
- Certified German exam: +1
- `age`: 18–30=3, 31–40=2, 40+=1, under-18=1
- `workExperience`: None=0, <2yr=1, 2yr+=2
- `financialSituation`: minimal weight (training is paid) — not currently scored at all
- `passportStatus`: **not scored** — see §3/§6

**Employment** (max 21 points):
- `highestEducation`: Bachelor+=3, Technical Diploma=2, High School=1
- `occupationField`: bonus if tagged as a shortage occupation (`occupation-demand.ts`, done — see §6)
- `workExperience`: None=0, <2yr=1, 2–5yr=3, 5+=4 (heaviest weight of any path)
- Language: both German and English contribute equally — deliberately *not* weighting English higher for IT/engineering-coded fields yet, a known MVP simplification
- `age`: ≤35=strong, 35–40=medium, 40+=lower (mirrors Opportunity Card bands, not a hard cutoff)
- `germanyConnection`: +1
- `passportStatus`: **not scored** — see §3/§6

### 5.3 What stays purely qualitative

Whatever the internal numbers land on, the **only** things that ever reach the user are: which of the three outcomes applies, which path (if any) is named as a stronger alternative, and a plain-language explanation — never a score, percentage, or point count.

---

## 6. Decisions made, and what's still open

**Resolved:**
1. **Draft weights/thresholds in §5.2** — approved as good enough to build the MVP with, expected to need tuning once real submissions come in rather than being perfected up front. Implemented as normalized ratio bands (≥70% of a path's max points = strong, 40–69% = borderline, <40% = weak) in `assessment-verdict.ts`.
2. **"Do you already have a job offer/employer contact?" question — rejected.** Correct product logic: by definition, someone who already has a job offer wouldn't be using the app in the first place. Not adding this question; the Employment-path scoring doesn't attempt to distinguish the Blue Card (has an offer) from Opportunity Card (job-seeker) routes.
3. **Shortage-occupation tagging — done, but *not* in the questionnaire.** Implemented as a separate internal-only lookup (`frontend/src/lib/occupation-demand.ts`), invisible to the user and not part of `types/assessment.ts`. This is deliberately a static, manually-curated snapshot for the MVP — the plan is to eventually replace it with an AI-assisted pipeline that checks official sources on a rolling basis and regenerates the data, and to surface any user-facing "high demand" indication elsewhere in the app (not the intake form) once that system exists. Not scoped yet.
4. **Threshold values** — picked concrete numbers (per-path point totals, normalized to the 70%/40% ratio bands above) and validated them against seven synthetic profiles spanning all four outcome kinds (confirmed / alternative / suggested / unclear). All behaved sensibly — see git history for the specific test cases and outputs.
5. **Passport status removed from scoring entirely.** Originally worth +1 point per path; removed after feedback that some users are exploring the app for education/information purposes and don't yet have a valid passport, and that getting one issued is a solvable administrative step, not a genuine fit gap — scoring it risked discouraging otherwise-strong, optimistic profiles over something easily fixed. `passportStatus` is still collected (useful for Tier 2/practical guidance) but no longer read by any of the three scoring functions. Verified: an identical profile scores identically regardless of passport status.
6. **Point system confirmed as the right architecture, not a lookup table or a funnel.** The 14 questions produce ~549 billion raw answer combinations (dominated almost entirely by the 110-option occupation field) — far too many to enumerate as cases. A point system sidesteps this: complexity scales with the *number of questions* (14 lookups + a sum), not the number of combinations, and its actual internal reasoning space is bounded by each path's max score (13 × 15 × 23 = 4,485 possible score triples for the three paths) — about 122 million times smaller than the raw input space. A funnel (sequential hard gates) was considered and rejected as the primary architecture, since it forces an artificial priority order onto factors that should trade off against each other (e.g. strong language but thin savings); it remains a reasonable *supplement* for genuine hard blockers if one is ever identified, which is part of why passport (§3, above) was evaluated as a gate candidate and then excluded instead.
7. **Per-factor score breakdown and improvement advice, built.** `PathScore` now carries a `factors: ScoreFactor[]` array (each factor's own points/max, and whether it's realistically actionable). `getImprovementAdvice()` picks the single weakest *advisable* factor (excluding things like age or occupation demand that aren't something to "advise" on) and returns real advice text, or `null` once every advisable factor is already at ≥75% of its own max — so the advice is always grounded in the actual computed weak point, never generic filler. Shown on the result page via `ProfileImprovementAdvice.tsx`.

**Still open — found during testing, not yet fixed:**
8. **Ausbildung scoring doesn't penalize overqualification — fixed 2026-09-11, but only in the real opportunity-matching system, not here.** A synthetic profile of a senior software engineer (Bachelor's, 5+ years' experience, B2 German) scored "strong" for Ausbildung as well as the correct "confirmed" Employment result — in reality, someone that experienced would rarely want to restart as an entry-level apprentice. Didn't affect that specific test's final output (Employment was still correctly confirmed), but it would matter for someone with that profile who stated "Ausbildung" outright or selected "Unsure." **The candidate fix described here (a downward adjustment when both `highestEducation` and `workExperience` are high) has now been built — but in `backend/Services/MatchingService.cs` (the real, post-signup opportunity matching against actual Ausbildung listings), not in this file's `assessment-verdict.ts` (the free, pre-signup Tier 1 verdict).** That was a deliberate scope call: the real system has real consequences (a "Strong fit" label on a real, specific opportunity), whereas this Tier 1 engine only produces a qualitative path suggestion before any opportunity is ever shown. See `CLAUDE.md`'s "Matching algorithm" section for the full build/verification narrative. **This item stays open specifically for `assessment-verdict.ts`** — the same conceptual gap still exists here, unfixed, per the original "not urgent for MVP, tune once real data comes in" reasoning; revisit if `/assessment/result`'s free verdict is ever found recommending Ausbildung to a clearly overqualified profile in practice, not just in a synthetic test.

---

## 7. Requirements-based eligibility check (built)

Decided 2026-08-06, in addition to (not replacing) the weighted scoring engine in §5 — see `docs/product/Plan.md` §4 for the funnel context this feeds into. The scoring engine answers *"how strong is this profile"*; this new layer answers a different, more concrete question: *"does this profile actually meet Germany's real, official requirements for this path, and if not, what specifically is missing?"* — grounded in the official-source research in §2.1/§2.2, not the point-based weights.

**Every official requirement gets classified as one of two kinds, and the two must be treated differently — conflating them risks silently rejecting the platform's most common realistic user (see below):**

- **Fixed / structural** — not resolvable on any short timeline. Currently identified: the University path's Studienkolleg-or-prior-university-study requirement for Thanaweya Amma holders (§2.1). A gap here should be communicated as "this path needs an extra step (Studienkolleg / prior university study)," never a flat rejection — the step is real and takeable, just not instant.
- **Addressable / timeline-dependent** — genuinely closeable in a realistic window. Currently identified: German/English certificate level (months of study), financial proof (opening a blocked account, arranging a scholarship letter or sponsor declaration — see the three real mechanisms in §2.1), and for Ausbildung, securing an employer offer itself (what the `Opportunity` pipeline exists to help with). A gap here should be communicated as a concrete to-do, not an eligibility failure.

**Why this distinction matters, concretely:** the platform's most common real user (per direct product feedback, not a hypothetical) is exactly a high-school-only, weak/no-German, modest-savings profile — precisely the case with the most *addressable* gaps and the fewest *fixed* ones (Ausbildung has no Studienkolleg-equivalent hurdle at all per §2.2, and the ~€10–13k range is realistically workable via the blocked-account mechanism per §2.1). A blanket "missing any requirement = not eligible" rule would turn away this exact user at the door. Treating fixed and addressable gaps differently is what keeps the "unclear — worth a closer look, never a premature confident no" principle (§5.3, docs/product/Plan.md §4) intact as this new layer gets built.

**Resolved:** built as a per-requirement checklist (`EligibilityChecklist.tsx`) — each requirement shown as its own card with a status chip ("Met" / "You'll need this" / "Extra step needed") and a plain-language explanation, mirroring the visual language already used elsewhere on the result page (`PathFitChart.tsx`, the admin opportunities review page). Runs against whichever path the verdict highlights (or the highest-scoring path when the verdict is "unclear," same fallback as `getRelevantScore()`); returns `null` for Employment.

---

## 8. Data architecture strategy: canonical schema, source adapters, multi-country scaling

Decided 2026-08-12, ahead of adding any second data source or second origin country — the goal is a written rule to build against, not something implicit that erodes once multiple sources exist under time pressure. Context: `docs/product/Plan.md` §2 for the planned expansion beyond Egypt to other MENA markets (Syria, Jordan, Iraq, Lebanon, Tunisia, Morocco, and more).

**Audited against the existing codebase immediately after being written (2026-08-12) — one real violation found and fixed.** `frontend/src/lib/result-display.ts`'s per-path document checklists hardcoded "Certificate pre-authentication from the Egyptian Ministry of Foreign Affairs" four times, inline, inside data that's otherwise generic German-side demand shared by `DocumentChecklist.tsx` and the emailed result — exactly the anti-pattern this section describes. **Fixed**: extracted into `frontend/src/lib/origin-country-requirements.ts`, a small country-keyed lookup (same deliberate separation as `occupation-demand.ts`), keyed by the `country` question's existing option values (`egypt`/`syria`/`jordan`/`iraq`/`lebanon`/`other` — the assessment schema already anticipated multiple countries, only the checklist layer hadn't caught up). `getDocumentChecklistItems()` now takes a `country` argument and merges the origin-country items in at read time; `result-display.ts` itself no longer contains any country-specific string. Verified via Playwright: an Egypt profile still shows the pre-authentication line, a Syria profile correctly doesn't (no entry yet — not a bug, just unresearched). Everything else audited clean — `Opportunity.cs`/`User.cs` have no orphan fields, `OpportunitySyncService.cs` already follows the adapter pattern (no raw source field ever lands in a canonical column unmapped), `MatchingService.cs` has zero knowledge of any specific source, and `eligibility-check.ts` was checked specifically for origin-country leakage and is clean (everything in it is genuinely Germany-side demand). Known gaps — admin UI has no generate buttons yet, opportunities list isn't split by path, no automated verification job exists — are tracked in `CLAUDE.md`'s Phase 2 checklist, not surprises.

**The governing principle: the canonical schema is driven by Germany's real admission demand and by what the assessment/matching logic needs to ask or compare on — never by what a particular data source happens to expose.** `backend/Models/Opportunity.cs`'s fields exist because §2's research and §4's question mapping say they're needed, not because any one source's API shape suggested them. Every data source — the current Bundesagentur sync, a future second Ausbildung board, a future university directory, anything after that — gets its own adapter that projects that source's raw data into the existing canonical schema. A field the source can't supply stays `null`; it is never guessed, and the canonical schema is never bent to accommodate a source's particular shape.

**This isn't a new pattern — it's already been built once, now made a permanent rule.** `OccupationFieldMapper.cs` already does exactly this: it projects Bundesagentur's free-text German `hauptberuf` field into NOVIRA's 110-value `OccupationField` taxonomy, dropping (`null`) anything that doesn't map cleanly rather than guessing. `Opportunity`'s other matching fields were built the same way from day one — see CLAUDE.md's "Matching fields on `Opportunity` deliberately mirror `AssessmentAnswers`' own vocabulary" note. §8 just states this as the standing law for every future source, instead of something that happened once by good instinct.

**Why this is what actually controls complexity at scale:** `MatchingService`, the eligibility check (§7), and the assessment schema itself never need to know how many sources exist or what any one source's raw shape looks like — they only ever see canonical `Opportunity`/`User` rows. Adding a source is "write one adapter," full stop; nothing downstream changes. This is also what keeps the anti-fabrication rule (CLAUDE.md) enforceable as sources multiply: interpretation of messy source data happens once, at ingestion, by a reviewable adapter — never at match time, and never by an LLM freely interpreting text on the fly.

**Field-growth rule, to prevent schema drift as sources multiply:** a new field earns a place in the canonical schema only when the assessment or matching logic will actually use it to ask a question or run a comparison — not because a new source happens to expose it. A source field with no current consumer gets dropped at the adapter, same treatment as an unmapped `OccupationField` today. This keeps the schema anchored to real user-facing questions rather than drifting toward whatever the newest source's API happens to look like.

**Origin-country-specific procedure is a separate structure, not part of this schema.** Everything above describes *Germany-side* demand (education level, language level, financial proof, occupation shortage status) — none of it varies by which MENA country a user comes from. But covering more origin countries introduces a second, independent axis: document legalization steps, which certificates are accepted, embassy/visa quirks — facts about the *applicant's* country, not the opportunity. The current document checklist (`DocumentChecklist.tsx` / `result-display.ts`) is Egypt-specific research (e.g. §2.1/§2.2's "Certificate pre-authentication from the Egyptian Ministry of Foreign Affairs"). This must never get folded into `Opportunity` or `AssessmentAnswers` — it belongs in its own country-keyed lookup, kept separate the same deliberate way `occupation-demand.ts` is kept out of the core questionnaire schema (a different *kind* of fact, curated and swappable on its own). **Built 2026-08-12** as `frontend/src/lib/origin-country-requirements.ts` (see the audit note above) — "add a new origin country" is now "add an entry here," not "go edit the core matching schema."

**A second incident, found the same day, while verifying the admin UI split below: `OpportunitySeeder` (retired).** Not a schema-architecture issue, but the same underlying discipline — treating operational/lifecycle code as carefully as the schema itself. The seeder auto-inserted 10 fake rows on any startup where the `Opportunities` table was empty, with no way to distinguish "fresh install" from "founder deliberately cleared the table." A manual cleanup of the table (removing the fake rows) emptied it entirely; the next backend startup silently reseeded all 10 fake rows as `Pending`, and the 25 real Bundesagentur-synced rows were gone until manually re-synced and re-reviewed. **Fixed**: `OpportunitySeeder.cs` deleted, its call site removed from `Program.cs` — real data has existed since 2026-08-09, so bootstrap seeding no longer has a legitimate reason to run. Real Ausbildung data re-synced (25/25) and re-reviewed to match the prior state. Lesson for future acquisition/verification automation (the generation-vs-verification split below): any automated step that can *insert* data on a condition like "table is empty" needs to ask whether that condition can ever be true on purpose, not just "was it seeded before."

**Known future problem, tracked not solved:** cross-source dedup. Today's dedup (`Source` + `SourceRef` uniqueness) only catches duplicates *within* one source. Once two sources can describe the same real opportunity (two boards listing the same Ausbildung position, two directories listing the same university program), a cross-source identity check will be needed — likely fuzzy title/provider/location matching, or an institution registry. Not a problem yet with one source per path; noted here so it isn't discovered the hard way later.

**Acquisition strategy, decided alongside this — the admin review UI split, Ausbildung generation button, University's manual-curation mechanism, and the AI-assisted University generation pipeline are all built; only verification automation is not:**
- **Admin UI split into Ausbildung/University sections — built 2026-08-12** (`PathSection` in `frontend/src/app/admin/opportunities/page.tsx`). Each section keeps its own pending/reviewed breakdown; the two paths are never rendered in one mixed list.
- **Generation (new-data fetch) stays manually admin-triggered, one action per path/source** — **built 2026-08-12** for Ausbildung: a real "Generate Ausbildung" button per `PathSection`, wired to the existing sync endpoint, reports how many new listings landed and refreshes the list; verified live (added 24 real new listings on a real run). Deliberately *not* auto-scheduled, even for the current free government API — this keeps budget for any future paid search/LLM-extraction source under deliberate control as sources multiply, and means adding a second or third source per path later is "extend what the button does," not "redesign an unattended scheduler." "Generate University" followed the same discipline — a visibly *disabled* stub button from 2026-08-12 (no fake "coming soon that pretends to work") until the AI-assisted pipeline below actually existed to back it.
- **University's interim path — hand-curation — now has a real mechanism, not just a plan (built 2026-08-12).** `POST /admin/opportunities` (generic `CreateOpportunityRequest`, not University-only) plus a real "+ Add opportunity manually" admin form — `Source`/`Status` forced server-side to `Manual`/`Pending`, never client-supplied, same never-auto-published discipline as the sync. First real batch: 6 programs (nursing, computer science, engineering, business), each sourced from the institution's own official page, not aggregators — see `CLAUDE.md`'s "Real university data" entry for the full list and sourcing. This remains the tool for a one-off manual addition; the AI pipeline below is for ongoing sourcing at a scale hand-curation alone doesn't cover.
- **AI-assisted University generation pipeline — built 2026-08-29**, closing the gap this section originally left open. `backend/Services/UniversityResearchService.cs`: Claude Opus 5 with the `web_search` server tool constrained to `daad.de`/`study-in-germany.de`/`hochschulkompass.de` (the source-credibility design this section called for — "official university/DAAD/Hochschulkompass pages as trusted, third-party aggregators/agencies never used as a sole source" — enforced two ways: the search tool itself can't return results from anywhere else, and every extracted `sourceUrl` is independently re-validated server-side before insertion), plus structured JSON output so extraction is a fixed schema. One research call per priority occupation field, with `OccupationField` set server-side from which field was searched for rather than trusted from model output — avoids asking the model to self-report a fragile 110-value taxonomy string. Lands `Pending`/`OpportunitySource.AiResearch`, same review gate as everything else. Full build/verification narrative, including a real reliability bug found and fixed on the first live run (a non-streaming request getting cut off mid-flight on a multi-minute web-search call — fixed by switching to streaming), is in `CLAUDE.md`'s Phase 2 checklist entry, not repeated here. Verified independently of the AI's own claims: fetched several resulting `sourceUrl`s directly and got real `200`s from live daad.de pages, with page content containing the extracted title/institution verbatim.
- **Verification (checking already-ingested data is still valid) is the opposite: automated and scheduled**, since it's a bounded check against known data, not new acquisition, and the point is exactly to not require manual intervention. Not built yet. Mechanism differs per source type — a structured per-listing check for API-backed sources (e.g. Bundesagentur's `v4/jobdetails`), a stored-`SourceUrl` re-check for sources without one. On failure, a listing should be demoted out of `Approved` immediately (so it stops counting toward real users' match numbers the same day it goes stale) but never silently auto-`Denied` — it lands in a review-needed state for the normal admin pass, since an automated check can be wrong and shouldn't permanently kill a real listing on a false negative.

---

## 9. Related-field matching (decided and built 2026-12-06)

**Problem.** Occupation field is a hard filter: only an exact match counts. After untagged listings stopped matching everyone (2026-12-06, see `CLAUDE.md`'s "Occupation filter fix"), people whose field sits right next to real listings got nothing. For example, pediatric nursing got 0 although 8 nursing listings exist, electrician got 0 next to 3 electronics-technician listings, and data-cybersecurity got 0 next to 4 software-development + 1 IT-support listing. The assessment asks "What field is your **education or work experience** in?" — background, not a requirement. An Ausbildung only needs a school certificate, so a close neighbour is a fair suggestion, not an eligibility claim.

**Options considered.**
- **Our own 16 categories** (e.g. "Healthcare & Nursing"): too broad — would show dental-technician places to nurses, the exact trust problem the hard filter exists to prevent.
- **Official KldB 2010 groups** (Bundesagentur's classification, 144 three-digit occupation groups): officially grounded, but it splits elderly care and nursing into different groups although since 2020 they are one generalist training. The Jobsuche API search response also carries no KldB code (checked live: only `hauptberuf`/`alleBerufe` text), so our 110 fields would need mapping by hand anyway. Used as a reference, not as the rule.
- **Text-similarity scoring of occupation descriptions** (how the ESCO team links occupations): opaque, needs human validation anyway, and breaks the rule-based, explainable approach (§5, `docs/product/Plan.md` §8).
- **Chosen: a small hand-made list of related fields**, checked against KldB and real training overlap — same "curated, reviewable list" pattern as `occupation-demand.ts`.

**Groups** (`backend/Services/RelatedOccupationFields.cs`; symmetric within a group; most of the 110 fields have no neighbours):
- nursing / elderly-care / pediatric-nursing — one generalist training (Pflegefachfrau/-mann) since 2020 under the Pflegeberufegesetz; the separate elderly/pediatric degrees remain only as an option chosen for the third year.
- electrician / electronics-technician / mechatronics-technician
- industrial-mechanic / toolmaking-precision-mechanic / welding
- software-development / data-cybersecurity / it-support-networking / digitalization-management
- hotel-management / hotel-front-office / housekeeping-management
- culinary-arts / restaurant-food-service
- office-administration / industrial-clerk / human-resources
- accounting-finance / banking / insurance-finance / tax-legal-administration
- **Added 2026-12-07 (founder decision, MVP G1), as pairs:** mechanical-engineering ↔ industrial-mechanic, mechanical-engineering ↔ mechatronics-technician, electrical-engineering ↔ electrician, electrical-engineering ↔ electronics-technician. Many Egyptian engineering graduates take the Ausbildung route. Pairs, not one group, so the trades don't become related to each other through the degree. The master's rule below still applies.

**Rules.**
- A related match is listed **after every exact-field match**, whatever its score (`MatchingService` sort, kept by `MatchPreferenceRanker`), so the Free tier's one visible match per path and the result-page teaser come from the exact field when one exists.
- It never gets the +2 exact-field boost and is **never labelled "Strong fit"** (capped at "Possible fit").
- The card says "In a related field: {field} — not exactly yours." (`MatchResult.RelatedOccupationField`).
- `/opportunity-counts` keeps one total per path, plus `*RelatedCount` shown as "incl. N in related fields", so the number never reads as inflated; the teaser carries the same related note.
- **University programmes that need a prior degree** (`MinEducationLevel` ≥ Bachelors, i.e. master's) **match the exact field only**: admission usually requires a closely related bachelor's, and a "related" label could read as an admission promise (`docs/legal/Legal.md` §1).
- Weekly digests and purchase-welcome match counts use `MatchingService` and so include related matches too.

**Verified live (2026-12-06).** Counts: pediatric nursing 2 Ausbildung / 5 University (all related; the 6th nursing programme is a master's, correctly excluded), electrician 3 / 0 (related), data-cybersecurity 1 / 1 (the three CS master's excluded), tailoring and civil engineering still 0 (no group). All 11 accounts: related always after exact, never "Strong fit". Persona effect: Mohamed 0 → 3, Hana 0 → 1 / 1, Omar 0 → 2 / 5, Karim and Mariam +1 Ausbildung each; Salma still 0. Browser: the card note on `/matches` (Silver, Free at 375px) and the counts + teaser on the result page. Tests: `RelatedFieldMatchingTests.cs` (9, including that every grouped key exists in the frontend taxonomy); removing the "related last" ordering fails 2 of them.

**Open, not built.**
- Groups are a first version — tune them once real hide reasons ("Not my field") come in (`/admin/match-analytics`).
- ~~Someone who wants to *switch* field has no way to say so~~ — built as §10.

---

## 10. Fields you'd like to move into (decided and built 2026-12-06)

**Problem.** The one occupation question ("What field is your education or work experience in?") did two jobs: a fact (background) and a wish (what to do in Germany). For Ausbildung and bachelor's programmes the background isn't a requirement, so someone switching fields had no honest way to say so. Worse, an approved document's verified field overrides the self-reported one in matching, so a person with a verified civil-engineering degree who wanted a nursing Ausbildung could never get nursing matches — and the "wrong field" tip (Match-Activity-Study step 5) told them to change their background, i.e. misstate it, with no effect anyway.

**Comparable products.** LinkedIn's "Open to work" and Indeed's profile preferences keep the job titles you want separate from your experience (third-party guides cite up to 5 titles on LinkedIn; Indeed allows up to 10). German Ausbildung platforms (Azubiyo, AUBI-plus) match on interests and strengths rather than past jobs.

**Design (founder accepted all recommendations).**
- `occupationField` stays the background: used for the CV/summary generation, the Tier 1 employment demand score, document verification and the master's rule — unchanged.
- New optional `targetOccupationFields` (`User.TargetOccupationFields`, `text[]`, migration `AddUserTargetOccupationFields`): up to 3, asked on the same assessment step under the occupation question, collapsed behind "+ Add a field" (`FieldMultiPicker`) so the step stays short; also editable on the profile page and shown on the admin user page. Server-side cleaning (`ProfileSnapshotExtensions.CleanTargetFields`): real taxonomy keys only, not "other", not the background, no duplicates, at most 3. Frontend validation also caps it at 3.
- Matching (`MatchingService.ClassifyField`): a listing in a target field matches with the same +2 boost as the background ("In a field you'd like to move into"); fields related to a target (§9) count as related. **Never overridden by a verified document** — it's a wish, not a fact. **Never opens a master's** (needs a related prior degree).
- Order on `/matches` (and kept by `MatchPreferenceRanker`): own field → fields to move into → related fields. The result-page teaser says "In a field you'd like to move into: …".
- Changing only these fields on the profile page doesn't trigger the "update your CV too" block (the CV describes the background).
- The "wrong field" tip now points to adding fields to move into instead of changing the background.
- Help text under the question, checked with `novira-legal-check`: says master's still follow the background, plus one neutral line — "For any visa, the embassy checks that your plan makes sense — a licensed advisor can tell you how that applies to you." The missions do check plausibility for every residence title, but how that treats a degree holder switching to an unrelated Ausbildung is visa interpretation, so NOVIRA doesn't comment on it.

**Verified live (2026-12-06).** Public counts: civil engineering alone 0 / 0; with nursing + electrician as targets 5 Ausbildung (2 nursing + 3 electronics as related) / 5 University (nursing bachelor's, not the master's); junk/"other"/background values dropped. Browser: the wizard step (desktop and 375px) — heading, chips, max-3 note, remove, the background not offered and its chip hidden if it becomes the background, "Other" not offered, answers stored, result-page counts and teaser; the profile page on Karim's account — added nursing, saved without the CV block, stored `{nursing}`, `/matches` showed the 2 nursing cards before the related IT card; admin API returns the field. Karim restored exactly afterward (field, timestamps, sessions, first-shown rows). Tests: `TargetFieldMatchingTests.cs` (6) and `target-fields.test.ts` (5).

**Open.** No analytics yet on how many people use it; revisit the max of 3 once real usage exists.

---

## 11. Dual study and checking listings one by one (decided and built 2026-12-06)

**Found.** 9 of the 27 untagged approved listings (see "Occupation filter fix" in CLAUDE.md) weren't in the Bundesagentur search results. Looking each one up by its reference number (`pc/v4/jobdetails/{base64(refnr)}`, the same public `X-API-Key: jobboerse-jobsuche` as the search) over all 54 approved listings showed 39 live Ausbildung, **8 live dual-study programmes** (`ausbildungsart: "DUALES_STUDIUM"` — ZF ×3, AOK "BWL mit Herz", R+V ×4) and **7 gone** (404 with code `STELLENANGEBOT_NICHT_GEFUNDEN`). The old stale check (search per employer name, flag after misses) had flagged 15, of which 8 were actually live — big employers' own listings didn't make the search page.

**Dual study (Duales Studium).** A bachelor's degree combined with paid training at a company, so it needs university access (Abitur or recognised equivalent), unlike an Ausbildung. Filed under **University** with `Opportunity.IsDualStudy` (migration `AddOpportunityIsDualStudy`): matching treats it like any bachelor's (education filter, field matching incl. §9/§10), and the card says "Dual study: a bachelor's degree with paid training at the company. Like any bachelor's, it needs a school certificate that gives access to university." Admin shows a "Dual study" chip. **Legal (checked with `novira-legal-check`)**: facts only — no claim about which residence permit applies; whether a dual study counts as study (§16b AufenthG) or training (§16a) is decided case by case, so the app doesn't say.

**Sync.** The search results carry `ausbildungsart` too: a dual-study listing now lands as University + `IsDualStudy`, description "Dual study as …".

**Listing check (rebuilt).** `POST /admin/opportunities/check-stale-ausbildung` now looks up every approved Bundesagentur listing by reference number (`BundesagenturJobsucheClient.GetJobDetailsAsync`): only the API's own "not found" code counts as gone (flagged after one check, `StaleCheckMissCount ≥ 1`); any other error (timeout, 403, 5xx, a 404 without that code) changes nothing and is counted in `errors`; a live listing resets its count and, if the API calls it a dual study, moves to University. Never archives automatically. Admin: chip "Gone from the Bundesagentur — archive it", message "Checked N — X gone; Y moved to University; Z couldn't be checked". Tests: `JobDetailsTests.cs` (5).

**Verified live (2026-12-06).** First run: 54 checked, exactly the 7 gone flagged, 8 moved, 0 errors; second run: 7 flagged, 0 moved (no repeat). The 8 old false flags reset. Admin UI: 8 "Dual study" chips on University, 7 "Gone" chips, the check button's message and list; **the 7 were archived through the UI's own buttons (founder's call)** with reason "Gone from the Bundesagentur (checked by reference number)". One user's applied match on an archived listing still shows in their history. Card text checked on `/matches` (desktop and 375px) by tagging ZF Mechatronik temporarily (as a related match for Mohamed); tag, session and first-shown rows removed afterward. The 8 existing descriptions were corrected from "Ausbildung as …" to "Dual study as …" by one SQL update (the code now does this when it moves a row).

**Tagged the same day** (founder approved): R+V ×4 → insurance-finance, ZF Wirtschaftsinformatik → digitalization-management, ZF Mechatronik → mechatronics-technician, ZF Business Analytics → data-cybersecurity. AOK "BWL mit Herz" left blank — no business-administration field.

**Open.** Two live listings (Florist, Gießereimechaniker) have a start date that has passed; the API still lists them.

---

## Sources

- [LinkedIn — job recommendations from your preferences](https://www.linkedin.com/help/linkedin/answer/11783) *(§10)*
- [Indeed — profile preferences](https://www.indeed.com/help/job-seekers/articles/29271461896077-adding-or-editing-profile-preferences) *(§10)*
- [Make it in Germany — dual study](https://www.make-it-in-germany.com/en/study-vocational-training/studies-in-germany/dual-study) *(§11)*
- [AUBI-plus Azubi-Matching](https://www.aubi-plus.de/azubi-matching/) *(§10)*
- [Niedersachsen — responsibilities in the visa procedure (plausibility check)](https://www.mi.niedersachsen.de/download/205721/Anlage_1_Zustaendigkeiten_fuer_Titelerteilung_im_Visumverfahren_Stand_MAeRZ_2024.pdf.pdf) *(§10)*
- [KldB 2010 — Bundesagentur für Arbeit Statistik](https://statistik.arbeitsagentur.de/DE/Statischer-Content/Grundlagen/Methodik-Qualitaet/Methodische-Hinweise/uebergreifend-MethHinweise/Klassifikation-der-Berufe.html) *(§9)*
- [Pflegeberufegesetz — Bundesgesundheitsministerium](https://www.bundesgesundheitsministerium.de/pflegeberufegesetz.html) *(§9)*
- [Wahlrecht for the third training year — Hessen state notice](https://hlfgp.hessen.de/sites/hlfgp.hessen.de/files/2023-04/merkblatt_3_wahlrecht.pdf) *(§9)*
- [ESCO skill–occupation matrix tables](https://esco.ec.europa.eu/en/about-esco/data-science-and-esco/esco-skill-occupation-matrix-tables-linking-occupation-and-skill-groups) *(§9)*
- [Studienkolleg for Egyptian Students: Complete Guide (2026)](https://www.studienkolleg.org/en/blog/studienkolleg-guide-egyptian-students-complete/)
- [Admission of Egyptian students to German universities](https://grokipedia.com/page/Admission_of_Egyptian_students_to_German_universities)
- [requirements for admission - Studienkolleg Germany](https://studienkolleg-germany.com/requirement)
- [Ausbildung in Germany 2026: German Language Requirements & Step-by-Step Guide](https://www.sprachschule.org/en/blog/ausbildung-german-language-requirements-guide/)
- [Ausbildung Requirements 2026: Age, Education & German Level | GoAusbildung](https://goausbildung.com/requirements)
- [English-Taught Ausbildung Germany 2026: Non-EU Guide](https://www.migrationvisportal.com/2026/05/english-taught-ausbildung-germany-2026.html)
- [EU Blue Card Germany 2026: Salary €50,700 & Requirements Guide](https://www.findenglish.de/blog/eu-blue-card-germany-2026-requirements-salary-threshold-how-to-apply)
- [Minimum salary for the EU Blue Card in 2026 | RT & Partner](https://www.rtpartner.de/en/immigration/blaue-karte-eu-mindestgehalt-2026/)
- [Germany's Opportunity Card Points System (2026)](https://www.mygermanuniversity.com/articles/opportunity-card-points-system) *(previously cited in docs/product/Plan.md §5)*
- [German Blocked Account 2026: €11,904 Requirement & Guide](https://visatocampus.com/german-blocked-account-guide/) *(previously cited in docs/product/Plan.md §5)*
- [German Embassy Cairo — Applications for Visa for a Vocational Training, official PDF (§16d AufenthG)](https://static.tlscontact.com/media/eg/merkblatt_fuer_berufsausbildung_august_2022_eng.pdf)
- [German Embassy Cairo — Study Visa for Germany, official PDF](https://kairo.diplo.de/resource/blob/2546508/b249cc765b49519705d54e85f137f1d8/merkblatt-eng-studium-data.pdf)
- [uni-assist — Egypt country page](https://www.uni-assist.de/en/tools/info-country-by-country/details-country/country/eg/)
- [Fintiba — German Student Visa Requirements for Egyptian Students](https://www.fintiba.com/germany/visa/requirements-for-egyptian-students)
- [Understanding Ausbildung Visa Requirements for Egyptian Nationals](https://ausbildungvisa.de/news/understanding-ausbildung-visa-requirements-for-egyptian-nationals-applying-to-germany)
