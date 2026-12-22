# Upgrade prompt / paywall placement relative to the content a free user came for

**Researched:** 2026-12-22

## Findings
- NN/g: forcing account creation/login before use is "only justified in rare cases"; users usually leave instead of climbing the wall; high interaction cost, against reciprocity. Page does not define the rare cases. (Login wall, not a payment wall; analogy only.) — [NN/g Login Walls](https://www.nngroup.com/videos/login-walls/) (official/recognised UX research)
- News paywall study (21 German/Austrian local news sites, behavioural data, 2022): decks cut subscribe odds 86.3%, intros 72.2%; images and blurred previews had no significant effect; discounts raised odds ~3.35x; trial length not significant. Reading: a teaser that tells too much reduces paying; a blur neither helps nor hurts. Cookie-based, news-specific. — [Nieman Lab summary](https://www.niemanlab.org/2025/02/less-is-more-and-discounts-work-a-new-study-looks-at-the-minutiae-of-paywall-strategy/) (secondary report of peer-reviewed study)
- Glassdoor "give to get": full reviews/salaries unlocked after contributing a review/salary; job search stays free. Unlock is contribution, not payment. Glassdoor's own study (116k reviews, 2013-16) says it reduced extreme ratings; company-authored. The 12-month window comes from third-party guides; no current help-center page found. — [Glassdoor blog](https://api.glassdoor.com/blog/give-to-get/), [HRreview](https://hrreview.co.uk/hr-news/supplier-news/give-get-policy-leads-balanced-company-ratings-claims-glassdoor/106446) (official / secondary)
- LinkedIn: free "Who viewed your profile" shows a partial view (a count plus a few notable viewers; one third-party source says last 5); full list, trends and 365-day history are Premium. Locked content is inline in the feature itself, not a separate upsell page. No A/B or conversion data found. — [LinkedIn Help](https://www.linkedin.com/help/billing/answer/4508), [Premium page](https://premium.linkedin.com:443) (official); "last 5" from [Social Media Examiner](https://www.socialmediaexaminer.com/4-reasons-linkedin-premium-is-good-for-marketers/) (secondary)
- Spotify (skip limit), Dropbox (storage limit), Slack (message cap), Grammarly (persistent inline premium button): prompts fire at a usage ceiling or sit inline, after the user has had value. Guidance: avoid interrupting every few actions; frequent interruptions train dismissal. — [Appcues](https://www.appcues.com/blog/how-freemium-apps-convert-users-with-brilliant-upgrade-prompts) (vendor, secondary)
- Duolingo: ads only after a completed lesson, never before or during; upgrade prompts in shop, hearts screen, home, review tab; paywall's first bullet changes with entry point; no early paywall in onboarding (user goes straight into a lesson). No published before/after conversion numbers. — [RevenueCat Duolingo podcast](https://www.revenuecat.com/blog/growth/cem-kansu-duolingo-sub-club-podcast-2026), [Paddle teardown](https://www.paddle.com/studios/shows/fix-that-funnel/duolingo) (secondary; search-result summaries, pages not opened)
- Mobile subscription apps (opposite direction): RevenueCat says onboarding often is where most conversions happen (one app ~50% of trial starts); examples: a plant app moving the paywall into onboarding took sign-up-to-trial from 3% to 15% (changed monetisation model too, so not placement alone); another reported 5x revenue. Recommends testing many placements. Hard-paywall apps convert ~5x better at Day 35 than freemium but these are different models. Directional, vendor data, from consumer apps where the paywall IS the product gate, not a list with a free sample. — [RevenueCat paywall placement](https://www.revenuecat.com/blog/growth/paywall-placement.md), [State of Subscription Apps](https://www.revenuecat.com/state-of-subscription-apps-2025/) (vendor, secondary; seen 2026-12-22)
- Handshake: students pay nothing; paid tiers are employer-side, so no student-facing upsell pattern to copy. ApplyBoard and Leap: not researched / nothing found. — [Handshake help](https://support.joinhandshake.com/hc/en-us/articles/115014792267-How-Much-Does-Handshake-Cost-) (official, via search snippet)
- Deceptive patterns: a study cited in search results found mild dark patterns made people >2x as likely to sign up for a dubious service, aggressive ones ~4x but with backlash; lower-educated users were more susceptible. Fake urgency timers are common and documented. Relevant as a trust risk, not placement data. — [Which? deceptive patterns 2026](https://www.which.co.uk/policy-and-insight/article/dark-patterns-2026-aCroI9S4updG), [Baymard dark patterns](https://baymard.com/blog/dark-deceptive-patterns-ecommerce-ux) (snippets only)

## Unconfirmed / gaps
- No NN/g or Baymard article specifically on freemium upgrade-card placement found.
- No published A/B test comparing "upgrade options above vs below a list of free results" found.
- Indeed, Medium metered paywall specifics, ApplyBoard, Leap, Reforge, Adapty, ProfitWell: not found or not researched.
- Nothing found on mobile-specific placement for list pages, or on scam-sensitive/low-trust MENA audiences specifically (only general dark-pattern research).
- Duolingo/Paddle/RevenueCat podcast pages not opened; relied on search summaries.
- Glassdoor current blur/give-to-get UI not verified on its own help page.

## Inference (not sourced; for the founder to weigh)
- Evidence on freemium prompts clusters around "after the user has had value / at the limit / inline next to the locked item". The consumer-app evidence for early paywalls applies to products with no free sample, not to a free tier with a real result. Showing the real free match first, locked cards inline, then upgrade cards matches the common pattern; moving plans above the list contradicts NN/g's wall logic and risks trust for scam-wary users.

## Sources
- [NN/g Login Walls](https://www.nngroup.com/videos/login-walls/)
- [Nieman Lab paywall study](https://www.niemanlab.org/2025/02/less-is-more-and-discounts-work-a-new-study-looks-at-the-minutiae-of-paywall-strategy/)
- [Glassdoor give to get](https://api.glassdoor.com/blog/give-to-get/)
- [LinkedIn Help: who viewed](https://www.linkedin.com/help/billing/answer/4508)
- [Appcues upgrade prompts](https://www.appcues.com/blog/how-freemium-apps-convert-users-with-brilliant-upgrade-prompts)
- [RevenueCat paywall placement](https://www.revenuecat.com/blog/growth/paywall-placement.md)
- [RevenueCat State of Subscription Apps](https://www.revenuecat.com/state-of-subscription-apps-2025/)
- [RevenueCat Duolingo](https://www.revenuecat.com/blog/growth/cem-kansu-duolingo-sub-club-podcast-2026)
- [Paddle Duolingo](https://www.paddle.com/studios/shows/fix-that-funnel/duolingo)
- [Which? deceptive patterns](https://www.which.co.uk/policy-and-insight/article/dark-patterns-2026-aCroI9S4updG)
- [Baymard dark patterns](https://baymard.com/blog/dark-deceptive-patterns-ecommerce-ux)
