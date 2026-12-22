# Matches page layout: one order for every plan

**Date:** 2026-12-22
**Status:** Approved 2026-12-22 (the recommended order); built 2026-12-22 (`docs/engineering/architecture/assessment-and-matching.md` "Matches page order"); map changed to open by default the same day (founder)
**Question:** On `/matches` the map sits at the bottom for Free users and at the top for paid users. Should the page have one consistent order, and is the founder's proposed order the best one? That order is: Career outlook → My plan to Germany → map → upgrade options → opportunities → "more accurate matches".
**Scope:** NN/g and Baymard research, products' own help pages, and paywall/freemium write-ups (vendor blogs marked). The page was measured on a phone (375×667, 6 welding matches). Notes: `docs/research/notes/matches-page-layout/`. Left out: an A/B test of our own (no traffic yet).

## Summary

- **Yes to one order for every plan.** Free and paid should share it, and only swap locked and unlocked pieces. Today they differ: the map is at the bottom for Free (2,238 px) and at the top for Bronze (393 px), which pushes Bronze's first match to 1,110 px.
- **Keep the matches before the upgrade options and the map.** The evidence points against putting them above the list:
  - NN/g measured that 57% of page-viewing time is spent on the first screen and 74% on the first two.
  - Upgrade prompts work best at the point where the free part runs out, after the user has seen something real.
  - Promo-looking cards above content get skipped (banner blindness) and drag the content next to them down with them.
- **The map should not open by default on phones.** A 320 px draggable map catches the swipes meant to scroll the page. NN/g's mobile study says list first, map on request. Give it a one-line text summary and a "Show map" button.
- **Career outlook and "My plan" stay at the top, as you proposed.** They're one line each when collapsed, so they cost little, and they're about the user's own path.

## 1. What the page does today (phone, measured 2026-12-22)

| Section | Free (after the trial) | Bronze |
|---|---|---|
| Career outlook (collapsed) + "My plan" link | top | top |
| Trial / plan status | 330 px | further down |
| Map (open, 320 px) | 2,238 px, last | 393 px, before everything |
| Document nudge ("more accurate matches") | 1,977 px | 776 px |
| First match | 556 px | 1,110 px |
| Upgrade options | 1,587 px, after the matches | — |
| Page height | 3,613 px | 4,700 px |

The Free order came from App-Review A5 (2026-12-06): the page was 7,300 px tall, and the one real match appeared only after two screens. The paid page was never changed to match it.

## 2. Findings

| Topic | What the sources say |
|---|---|
| Where attention goes | 57% of page-viewing time above the fold, 74% in the first two screenfuls (NN/g eyetracking, 2018, desktop). Keep the top for what users came for. |
| Results pages | Across LinkedIn Jobs, Indeed and Mastersportal, the list comes first. Facts about each item sit inside its card. Deeper context lives on detail pages or in separate tools. On mobile, controls move into a drawer. |
| Upgrade prompts | Spotify, Dropbox and Grammarly prompt where a limit is hit, after the user has got some value; LinkedIn gates "who viewed your profile" inline. Prompts shown too often get dismissed out of habit (Appcues, vendor). NN/g: walls before use are "only justified in rare cases" (about login walls). Onboarding paywalls work for apps that have no free sample (RevenueCat, vendor), but NOVIRA has one: the open match. |
| Promo cards | Users skip anything that looks like an ad by position or styling, and the content next to it with it (NN/g, banner blindness). |
| Maps on phones | Default to the list. On mobile websites the map can be left out of results pages. Maps lower on the screen catch scroll swipes, so the map moves instead of the page ("swipe ambiguity"). Number markers were found confusing (NN/g 2014). 65% of users on list-first sites never used the map (Baymard, hotels). |
| Accessibility | A map needs a text alternative, and the same numbers as text (WCAG 1.1.1, W3C WAI). |
| Consistency | Consistency inside one product lowers the effort of learning it, but doesn't mean identical screens. Progressive disclosure: frequent items first, a short list, at most 2 levels (NN/g). Applying this to free vs paid layouts is our inference. Spotify keeps one layout and marks locked items (secondary). |

## 3. The order: founder's proposal vs recommendation

| # | Founder's proposal | Recommended (Free and paid alike) |
|---|---|---|
| 1 | Career outlook | Plan status, only when there's something to act on (trial days left, plan ending, Gold case) |
| 2 | My plan to Germany | Career outlook (collapsed) + "My plan to Germany" link |
| 3 | Map | **Matches**: path tabs, then the list. Free: the open match, 3 locked cards, "and N more locked" |
| 4 | Upgrade options | Upgrade options (Free only), right after the locked cards, where the free part ends |
| 5 | Opportunities | "Want more accurate matches?" (document upload) |
| 6 | More accurate matches | Progress and insights (paid: the funnel card) |
| 7 | — | Where your matches are: one text line ("Bavaria 3 · Berlin 2 · …") with a "Show map" button; the map opens closed |

What this changes on a phone, estimated:
- Free: the first match stays on the first screen.
- Bronze: the first match moves up from about 1,110 px to about 450 px.
- Both pages get shorter, because the map no longer adds 320 px unless opened.

With the proposed order, the Free page's first match would start below the upgrade cards and the map, around 2,000 px down (the third screen).

## Recommendations

1. **Founder:** decide the order. I recommend the right-hand column of §3.
2. **Me, after a yes:** one shared order for both plans; the map closed by default with a text summary of the states, in English and Arabic; progress and insights below the list for everyone; a browser test that checks the order on both plans and the map's text summary; measure again on a phone.

## Not yet researched / unconfirmed

- Exact block order on LinkedIn, Indeed, StepStone, Glassdoor and ApplyBoard: not documented publicly.
- No source tests upgrade cards above vs below a results list, or measures a count-per-region overview map.
- The eyetracking data is from desktop, and NN/g's map study is from 2014. Both are old but still the best available.
- The rules for Egyptian, scam-wary users are inferred, not measured.

## Sources

- [NN/g: Scrolling and Attention (2018)](https://www.nngroup.com/articles/scrolling-and-attention/)
- [NN/g: Mobile maps and location finders (2014)](https://www.nngroup.com/articles/mobile-maps-locations/)
- [NN/g: Banner blindness, old and new findings](https://www.nngroup.com/articles/banner-blindness-old-and-new-findings/)
- [NN/g: Progressive disclosure](https://www.nngroup.com/articles/progressive-disclosure/)
- [NN/g: Consistency and standards](https://www.nngroup.com/articles/consistency-and-standards/)
- [NN/g: Login walls](https://www.nngroup.com/videos/login-walls/)
- [Baymard: Split view for accommodation search](https://baymard.com/blog/accommodations-split-view)
- [Baymard: Product list page UX](https://baymard.com/blog/product-listing-page-plp-ux)
- [W3C: Understanding WCAG 1.1.1 Non-text content](https://www.w3.org/WAI/WCAG21/Understanding/non-text-content)
- [LinkedIn Help: job recommendations](https://www.linkedin.com/help/linkedin/answer/11783)
- [LinkedIn Help: who viewed your profile](https://www.linkedin.com/help/billing/answer/4508)
- [Mastersportal: BestFit tool](https://www.mastersportal.com/articles/2426/how-to-use-our-best-fit-tool.html)
- [Appcues: freemium upgrade prompts (vendor)](https://www.appcues.com/blog/how-freemium-apps-convert-users-with-brilliant-upgrade-prompts)
- [RevenueCat: paywall placement (vendor)](https://www.revenuecat.com/blog/growth/paywall-placement.md)
- [Nieman Lab: paywall strategy study (2025)](https://www.niemanlab.org/2025/02/less-is-more-and-discounts-work-a-new-study-looks-at-the-minutiae-of-paywall-strategy/)
