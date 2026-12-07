# Match activity study: richer match actions, history, and advice from it

**Status:** all 7 steps of §8 built and verified live 2026-12-04 (statuses + reasons, event history with snapshots, grouped filter; first-shown and official-page clicks; follow-up prompts; personal funnel; rule-based suggestions — `MatchInsightsService.cs`; founder analytics — `/admin/match-analytics`; personal re-ranking — `MatchPreferenceRanker.cs`). Step 7's cross-user part waits for real volume. Written for the founder.

**Question asked:** `/matches` only offers "I've applied to this". Should a user also be able to mark a match as ignored, accepted, rejected and so on? Should the "Show" filter offer more than All / New / I've applied / CV requested / No CV requested yet? The bigger goal: treat what a user does on `/matches` as their search history, store it, and later analyse it to tell them what to do next and why.

---

## 1. Where NOVIRA is today

- `MatchActivity` holds one row per applied match (`UserId`, `OpportunityId`, `AppliedAt`). Un-marking a match **deletes** the row, so no history survives.
- Nothing else a user does on `/matches` is stored: not which matches they opened, which they skipped, why they skipped them, or what happened after they applied.
- When this was built (2026-10-02, `docs/engineering/architecture/README.md`, "Application tracker"), it was deliberately kept to one state. The research then found that trackers with too many stages get abandoned, and that NOVIRA can't see interview or offer outcomes. Both points still hold. This study doesn't overturn that decision. It argues for a few more states, each with a clear reason, and against a full Kanban board.

## 2. What comparable products do

| Product | States a user can set | What it does with them |
|---|---|---|
| **LinkedIn Job tracker** ([help](https://www.linkedin.com/help/linkedin/answer/a513247)) | Saved, Applied, Interview, Archived (a "change stage" menu on each job) | Feeds its recommender. LinkedIn's engineering blog says APPLY, SAVE and **DISMISS** are modelled as separate signals, and adding them improved matching both offline and online ([LinkedIn Engineering](https://engineering.linkedin.com/blog/2022/improving-job-matching-with-machine-learned-activity-features-)). |
| **Indeed** ([recommendations help](https://www.indeed.com/help/job-seekers/articles/about-search-results-and-recommendations)) | My Jobs (saved, applied, interviews), plus "Not interested" preferences (job titles, skills, languages to avoid) | Recommendations are built from activity, preferences and résumé. "Hiding roles you're not interested in" is named as a way to get better matches. Employers never see those preferences. |
| **Teal** ([help](https://help.tealhq.com/en/articles/14435727-how-to-track-your-job-applications), [guidance](https://help.tealhq.com/en/articles/9530119-job-tracker-guidance)) | Open: Bookmarked → Applying → Applied → Interviewing → Negotiating → Accepted. **Closed:** Withdrawn, Not Selected, No Response, Archived. Plus an "excitement" rating and a follow-up date. | A pipeline count widget; choosing "Applying" shows tailoring guidance. |
| **Huntr** ([metrics](https://huntr.co/product/job-search-metrics), [help](https://help.huntr.co/en/articles/10042709-maps-and-metrics)) | Kanban stages, custom stages allowed | Moving a job logs an activity automatically. A personal funnel shows applications → interviews → offers and your conversion rate. Huntr's own data shows a tailored CV gives 5.71% interviews versus 3.09% without ([Q2 2026](https://huntr.co/research/job-search-trends-q2-2026)), and applying 8+ times to one company drops the rate to 1.91% ([Q1 2026](https://huntr.co/research/job-search-trends-q1-2026)). Huntr's help pages warn the metrics are only as good as the logging. |
| **ApplyBoard** ([help](https://assist.applyboard.com/hc/en-us/articles/36101872707341)) / **Leap Scholar** ([FAQ](https://leapscholar.com/questions/can-i-use-the-leap-scholar-app-to-track-my-study-abroad-application-status)) | Pending, In Review, Approved, Rejected (ApplyBoard); counsellor-updated status (Leap) | These are the closest analogue to NOVIRA's Tier 3. The *agency* updates the status, not the student. |
| **Common App / counselling tools** ([FAQ](https://www.commonapp.org/faq), [SchooLinks](https://www.schoolinks.com/platform/college-application-manager)) | Submitted / in progress; counselling tools add admit / waitlist / defer / deny | Outcomes feed back into next year's advice. Lists are balanced as Reach / Target / Likely. |

Research on recommenders points the same way:

- **Explicit actions are strong signals; clicks are weak ones.** Saving, applying and dismissing say much more than a click ([LinkedIn/Dionysius](https://content.linkedin.com/content/dam/engineering/site-assets/pdfs/userJobInteractionModel.pdf), [Google patent](https://patents.google.com/patent/US11790037)). A job-portal study found that bookmarks and replies predicted what users wanted far better than clicks ([Springer](https://rd.springer.com/chapter/10.1007/978-3-319-29003-4_17)).
- **Dismissals are valuable, but people rarely use them.** Explicit negative feedback is sparse and over-represents vocal users, so asking for it must cost the user one tap ([RecSys 2024](https://unpaywall.org/10.1145%2F3640457.3688043)).
- **A click doesn't always mean interest.** Someone may be browsing for a friend or family member. This is very plausible for NOVIRA's audience, so viewing alone shouldn't drive advice.

Outcomes, and why a follow-up prompt matters:

- **Ghosting is the norm, not the exception.** A StepStone study reported by [stock3](https://stock3.com/news/ghosting-in-the-application-process-nearly-two-in-three-jobseekers-do-not-receive-a-final-response-16510641) found nearly two in three German applicants get no final answer, and the lack of updates is the top reason candidates drop out (54%). "No response" therefore has to be a real outcome, not a missing value. In a [Virtual Vocations survey](https://www.virtualvocations.com/blog/annual-statistical-remote-work-reports/employer-ghosting-survey-results/), 82% of job seekers said status updates reduce the feeling of being ghosted.

## 3. Proposed states: few, with reasons, and grouped like Teal

The lesson from both rounds of research: keep the *open* pipeline short, and give closed outcomes their own small set (Teal's split). One tap to set a state; a reason is optional and also one tap.

**Before applying**
- **Saved / Interested.** A bookmark. Today the user has no way to say "I like this one" without claiming they applied.
- **Not interested** + one optional reason, from a fixed list tied to NOVIRA's own matching factors:
  - wrong field
  - wrong location / state
  - pay too low or costs too high
  - language requirement too high
  - start date doesn't fit
  - not my path (e.g. a University match for someone who wants Ausbildung)
  - other (free text, kept short)

  This is the most useful new data in the study. Each reason maps directly to a profile field or matching weight, so it can be acted on (§5). Hidden matches leave the default view but stay recoverable under a filter. They are never deleted, so the user can undo.

**After applying**
- **Applied** (exists today, keep the timestamp).
- **Interview / test invited.** One state that covers interviews, Ausbildung aptitude tests and university interviews.
- **Outcome**, a closed set:
  - **Offer / Accepted.** "Accepted" here means the user got an offer or admission. Consider "Got an offer" / "Got admitted" as labels, worded by path.
  - **Rejected**, with an optional "Did they say why?":
    - language
    - documents or recognition of qualifications
    - qualifications / grades
    - visa or residence
    - position filled
    - no reason given
  - **No response.** Suggested automatically after 4–6 weeks with no update (see §4). The user confirms it; it's never set silently.
  - **Withdrawn / declined.** The user pulled out, or turned down an offer.

Not recommended: Negotiating, multiple interview rounds, custom stages. NOVIRA can't verify them, and the earlier research says granularity is what kills tracker use.

**Labelling rule:** everything in this section is self-reported. It should be labelled that way wherever it's shown, the same way profile data already is, and never presented to the founder as verified fact.

## 4. Store events, not just the current state

Today's design overwrites state (un-marking deletes the row). For the stated goal of analysing history, store an **append-only event log** next to a current-state row:

- **`MatchActivity` (current state):** one row per user + opportunity, holding the latest status, reason and the timestamps that matter.
- **`MatchEvent` (history):** one row per change: user, opportunity, from → to status, reason, time, and a **snapshot of why the match was shown** (fit label, fit factors, profile values at that moment). The snapshot is what makes later analysis honest. Matching is computed fresh each time, so without it you can't tell whether a rejection happened when the user was B1 or after they reached B2.

**Passive events: log a few, deliberately.**

| Log | Why |
|---|---|
| Opened the source link ("go to listing"), as an outbound click | The closest thing to "probably applied" when the user forgets to mark it. Supports a later prompt: "You opened this listing last week — did you apply?" |
| CV requested (already stored) | Already a strong intent signal. |
| Filter / path tab used | Cheap, and shows what the user is actually looking for. |
| First time a match was shown | Needed to measure "new matches I never acted on" and the dismiss rate per opportunity. |

| Don't log | Why |
|---|---|
| Dwell time, scrolling, hover | Weak signal (people browse for others), plus a real privacy cost for little gain. |
| Every page view | Same as above. "First shown" is enough. |

**Follow-up prompt (reuses the existing reminder job):** 14 days after "Applied" with no update, send an in-app message: "Any news from {provider}? Tap to update: interview / rejected / no response yet". At about 6 weeks, suggest "No response". This is what keeps the data alive. Huntr's warning is that metrics are only as good as the logging, and the StepStone ghosting numbers mean that otherwise most rows would sit at "Applied" forever. It fits the nudge rules already built: at most one nudge per 7 days, in-app only.

## 5. Turning the history into advice

This should be rule-based, matching how the Tier 1 verdict and matching already work (`docs/product/Plan.md` §8): transparent, explainable, no LLM guessing. Each insight needs a **minimum sample** (e.g. at least 3 similar events) before it's shown, so one rejection never turns into a "pattern".

Example rules, each tied to something the user can actually do:

| Pattern in the history | What NOVIRA tells the user | Why it's credible |
|---|---|---|
| ≥3 rejections citing language, or ≥3 dismissals "language requirement too high" | "Language is what's blocking you most. Reaching B2 opens N more of your current matches." (N comes from re-running matching with B2.) | It uses the real matching engine, so it isn't a generic tip. |
| Most dismissals "wrong location" | "You're hiding most matches outside {states}. Your profile says you're flexible on region — want to update it?" | It closes the gap between the profile and actual behaviour. |
| Many "not my path" dismissals | Suggest switching the desired path. | Same. |
| Applied to ≥8 with 0 interviews, and no CV requested | "Applicants with a tailored CV get roughly twice as many interviews" (Huntr data, cited), then the CV offer (Silver). | It's honest and tied to a real paid deliverable, not an invented one. |
| Rejections citing documents / recognition | Point to document upload / recognition (Anerkennung) information. | A real, specific next step. |
| Applied but went quiet | The follow-up prompt from §4. | — |
| Saved but never applied, deadline approaching | "Deadline for {title} is in 7 days." | This reuses the reminder job. Few products do it well; it's useful and low-risk. |

**Personal funnel on `/matches` or `/account`:** Shown → Saved → Applied → Interview → Offer, with counts. This is Huntr's core view, simplified. It makes the user's own progress visible, which is motivating and also gives the founder a reason for users to keep the data up to date.

**What the founder gets (aggregated):**
- **Per opportunity:** dismiss rate and its top reason. A listing dismissed by many users for "pay too low" or "language too high" is a data-quality or matching-weight signal.
- **Per provider:** response rate ("No response" vs. heard back). Over time this shows which employers actually answer applicants from abroad, which could become a real differentiator.
- **Fit label vs. outcome:** do "Strong fit" matches actually get more interviews than "Possible fit" ones? This is direct evidence for the open weight-tuning questions in `docs/engineering/studies/Matching-Algorithm-Study.md` §6, which today have no real outcome data at all.
- **For Tier 3 cases:** the same states, set by the founder rather than the user (the ApplyBoard model), so Gold users see one consistent history.

## 6. Filters on `/matches`

Today: All / New / I've applied / CV requested / No CV requested yet. Proposed: keep a single select (the founder's earlier preference), grouped with `<optgroup>`:

- **To look at:** New · Not yet decided (no state set) · Saved
- **In progress:** Applied (waiting) · Interview
- **Closed:** Offer · Rejected · No response · Withdrawn
- **Other:** CV requested · Hidden (not interested)

**Default view = everything except Hidden and Closed**, sorted as now: undecided first. Closed and hidden matches stay one choice away. "No CV requested yet" can probably go; it was a stand-in for "not decided yet", which the new states express better.

**Keep the counts in the option labels** ("Applied (3)"), same as the admin CV-requests tabs.

## 7. Legal and data-protection notes (to run through `novira-legal-check` before building)

- **Purpose and transparency.** The privacy notice must say that match activity is stored and used to personalise matches and give advice. Indeed's wording ("we use your activity... to recommend") is the norm.
- **Article 22 / profiling.**
  - Advice and re-ranking are profiling, but not a "decision with legal or similarly significant effect" as long as nothing is *excluded* based on behaviour without the user seeing it and being able to change it.
  - The Austrian AMS ruling, which held that a job-seeker scoring algorithm counted as automated decision-making even with a human in the loop, is the cautionary example ([summary](https://industrialrelationsnews.ioe-emp.org/news/article/austria-decision-on-automated-decision-in-hiring)).
  - Rule of thumb: behaviour may **suggest** ("update your region?") and **re-order**, but never silently hide matches. The user's own "Not interested" is the only thing that hides one.
- **Minimisation.** Fixed reason lists rather than free text where possible. Rejection reasons and free text can reveal sensitive things ("rejected because of my religion/nationality"), so keep "other" short and don't feed it into automated advice.
- **Deletion and access.**
  - `MatchActivity` currently has a `Restrict` FK to `Opportunity`. New tables must be included in account deletion (`AccountDeletionHelper`) and in any future data export.
  - Snapshots of profile data inside events are personal data too.
- **Retention.** Decided and built 2026-12-04 (`MatchHistoryRetentionService.cs`, hourly job): `MatchEvent` rows are kept in full for 24 months (`MatchHistory:RetentionMonths`), then minimised, not deleted — the profile snapshot, fit-factor details and free-text "Other" note are cleared; status change, reason key, fit label and date stay, so the user's own funnel and the fit-vs-outcome analytics don't silently change. Everything still goes with the account. `MatchActivity` and `MatchInteraction` are the user's live tracker and stay while the account exists — and accounts unused for 24 months are warned and then deleted (`InactiveAccountService.cs`, see `docs/legal/Legal.md` §2). The privacy notice should state this period before launch.

## 8. Suggested build order

1. **Statuses + reasons.** ✅ Built 2026-12-04, using the recommended answers to the §9 decisions (reason always offered, never required; hidden matches don't come back on their own but stay one tap away; "Admitted" / "Got an offer" per path; free for every tier).
   - Add Saved, Not interested (+reason), Interview, and the closed outcomes (+rejection reason).
   - Store an event log alongside the current state, and stop deleting on un-mark.
   - Ship the grouped filter with Hidden excluded by default.
   - Small, and every later step depends on it.
2. **Passive events.** Outbound-link click and first-shown. ✅ Built 2026-12-04 (`MatchInteraction`, one row per user + match; blurred Free matches are never recorded).
3. **Follow-up prompts** in the existing hourly job: "any news?" at 14 days, "no response?" at about 6 weeks, deadline reminder for saved matches. ✅ Built 2026-12-04, plus a "did you apply?" prompt from the step 2 click signal (docs/engineering/studies/Automated-Messages-Study.md I2–I5). Follow-ups come before the weekly digest in the one-nudge-a-week cap; the deadline reminder isn't capped.
4. **Personal funnel view** for the user. ✅ Built 2026-12-04 on `/matches`: Shown → Applied → Interview → Offer (cumulative, from the event history), plus current Waiting/Saved/Rejected/No response/Withdrew/Hidden counts; shown once the user has marked anything.
5. **Rule-based insights** (§5 table), each behind a minimum sample, worded as suggestions.
6. **Founder analytics:** per-opportunity dismiss reasons, per-provider response rates, fit label vs. outcome. ✅ Built 2026-12-04 at `/admin/match-analytics` (`GET /admin/match-analytics`): totals, hide and rejection reasons, fit label at the moment of applying vs. outcome, per-provider response rate (heard back ÷ heard back + no response), and per-opportunity counts. Aggregate only, fixed reason keys only (free-text notes never read); rates on fewer than 5 applications are greyed and starred.
7. **Later, once real volume exists:** feed dismissals and outcomes into `MatchingService` ranking (LinkedIn-style). Start with a visible re-ordering, never silent exclusion. ✅ Personal part built 2026-12-04 (`MatchPreferenceRanker.cs`, `/matches` only): a user's own "Not interested" reasons move similar matches down one fit level, never removing them, with a note on the card saying why. Rules: ≥2 location hides in one German state → other matches in that state; ≥3 language hides/rejections → matches asking more German/English than the profile; ≥3 pay/cost hides → tuition-charging programmes (if a hidden one charged tuition) and Ausbildung pay at or below the best-paid one hidden. The fit label is unchanged; un-hiding undoes it. **Not built, waiting for real volume:** learning across users (e.g. down-ranking a listing most people hide), and "Not my path" — matching doesn't use `DesiredPath`, and path tabs already separate the two, so re-ordering within a tab can't express it.

## 9. Open decisions for the founder

1. Should "Not interested" ask for the reason every time (one tap, skippable), or only sometimes? Recommendation: always offer it, never require it.
2. Should a match that has newly become a fit (profile changed) come back from Hidden automatically? Recommendation: no, but show "N hidden matches" so the user can review them.
3. Label for the positive outcome: "Offer / admitted" or "Accepted"? Recommendation: path-specific wording.
4. Should the follow-up prompts go to Free users too? Recommendation: yes. Self-tracking isn't a paid feature (the same reasoning as today), and their data improves matching for everyone.
5. Should insights be free, or part of a paid tier? Recommendation: the funnel and the simple insights stay free. Advice that leads to a paid action (CV) naturally upsells Silver.
6. Retention period for raw events. **Decided 2026-12-04:** 24 months in full, then minimised (see §7).
