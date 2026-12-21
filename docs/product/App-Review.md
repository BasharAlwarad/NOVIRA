# NOVIRA app review: best practices and improvements (2026-12-06)

A full pass over the app as a first-time visitor, a Free user and a paying user would see it, plus the code behind it, compared with what established products and the research do. Method: every user-facing page opened in a real browser at desktop (1280px) and phone (375px) width on isolated servers, an automated accessibility scan (axe-core, WCAG 2 A/AA) on each page, timing of the main API calls, and a read of the relevant code and docs. Test personas: Omar (Free), plus the existing seeded accounts for paid views.

Each item says what is wrong today, what others do, and what to change. Ranked by impact within each group; the groups themselves are in recommended order. Items already tracked in `CLAUDE.md` are only listed under "Before launch" so they aren't lost, not re-argued.

---

## A. Getting people in and keeping them (highest impact)

### A1. New visitors never see the homepage
**Today:** `app/page.tsx` sends every visitor without a saved profile straight to `/assessment` (decided 2026-11-01). A first-time visitor lands on a 14-question form with no explanation of what NOVIRA is, who is behind it, what it costs, or why to trust it. The homepage's "How it works", services and prices are only shown to people who already finished the assessment. Because the redirect happens in the browser after a network call, search engines and link previews also see an empty page.
**What others do:** product sites lead with a short value proposition, proof of trust and one clear button ("Start free check — 3 minutes"); the quiz is one click away, not the first screen. ApplyBoard, Make it in Germany's Quick-Check and similar tools all sit behind an explanation page.
**Change:** show the homepage to everyone; make "Start free assessment" its main button; keep sending people *with* a profile to their matches if you like. Make the homepage server-rendered so search engines can read it. (Reverses the 2026-11-01 decision.)

### A2. The assessment says it takes 20 minutes
**Today:** step 1 shows "Estimated remaining time 20 min" (`EstimatedTime.tsx` assumes 1.5 minutes per question). The homepage says "about 5 minutes". The questions are one-tap answers; a real run takes about 3 minutes.
**Why it matters:** an overstated time on the first screen is a classic drop-off cause, and the two numbers contradict each other.
**Change:** use a realistic figure (about 15–20 seconds per question → "about 3–4 minutes"), the same everywhere.

### A3. Nothing NOVIRA sends ever leaves the app
**Today:** every automatic message (payment welcome, expiry reminders, "any news?", the weekly new-matches digest, document approved…) is in-app only, by an earlier decision to keep email for important things. A user who doesn't open NOVIRA never sees any of it, so the reminders that are meant to bring people back can't.
**What others do:** in-app inbox *plus* a notification channel. In Egypt the default business channel is WhatsApp; vendor data (not independent, treat as directional) puts WhatsApp opens far above email. Email is the minimum.
**Built 2026-12-21 (part 1, G6):** the emails, per-type switches and unsubscribe; they reach real users once the Resend domain is verified. WhatsApp is still open.
**Change:** (1) once the Resend domain is verified, send a short email for the few messages that need action (expiry, payment problem, CV delivered, weekly digest — with an unsubscribe); (2) later, offer WhatsApp notifications as an opt-in. Both need the consent wording (legal is paused — track it).

### A4. Magic links break in in-app browsers — add a typed code
**Today:** sign-in is link-only. When someone starts in an in-app browser (Instagram, Facebook, the Gmail app) the link opens in a different browser, so they end up signed in somewhere else or not at all. Mobile and social traffic is exactly NOVIRA's audience.
**What others do:** Okta, Notion, Slack, Substack send a link *and* a 6-digit code in the same email; the code is typed on the page where the user started, so it always works.
**Change:** add a short code to the sign-in email and a "Enter the code instead" field on the "check your inbox" screen. (Good news: the link is already consumed by JavaScript, not by simply opening it, so email security scanners don't burn it.)

### A5. The Free `/matches` page on a phone is a 7,000-pixel wall
**Today (375px, Omar):** map → three tall upgrade cards → document nudge → the one real match → 26 full-size "Unlock to see this match" cards. The page is about 7,300px tall; the real match only appears after roughly two screens.
**What others do:** Glassdoor/LinkedIn show a few blurred rows and a count, not every hidden item; content comes first, promotion second.
**Change:** show the real match first; show 2–3 locked cards and then "and 23 more — unlock all 27 for €5"; put the map below the list or behind its toggle on phones; let the upgrade cards scroll sideways on phones instead of stacking.

### A6. The result page shows only numbers before signup
**Today:** "27 Ausbildung positions / 0 University programs", then the signup box.
**What others do:** ApplyBoard shows real program recommendations as part of onboarding; seeing one real, specific result is a stronger reason to sign up than a count.
**Change (your call — it relaxes the staged reveal in `docs/product/Plan.md`):** show the title and city of one real match (the same one a Free account would get), with the rest as a count.

### A7. Paying from Egypt may fail at the card
**Today:** Stripe card payments only. Egyptian banks restrict foreign-currency online spending — e.g. HSBC Egypt debit cards have international transactions stopped unless linked to a foreign-currency account, newer credit cards have no international limit for two months, and limits vary by bank and change often.
**Change:** (1) make sure Apple Pay / Google Pay are on in Stripe; (2) add a short "Card declined? Ask your bank to enable international online payments" note on the plans pages and in the "payment didn't go through" path; (3) later, check a local method (e.g. Paymob, Fawry) — worth a separate look before real launch. Verify with a real Egyptian card before relying on any of this.

---

## B. Trust (critical in a market with known scams)

### B1. No "who we are" anywhere
**Today:** no About page, no founder name or face, no contact address beyond the chat button. The footer says NOVIRA "helps people **in Germany**" — the wrong audience (users are in Egypt/MENA) — and ends with "Built with Next.js, Tailwind CSS, DaisyUI, and ASP.NET Core", which reads as a template.
**What others do:** the credible players are official (Make it in Germany, the Federal Employment Agency's THAMM programme, AHK Egypt's matchmaking) or show a real company, team and process (ApplyBoard explains how it screens every application).
**Change:** an About page (who you are, why you built it, a photo), a "Where our listings come from" section (Bundesagentur für Arbeit, official university pages, reviewed by a person — this is a real strength, say it on the homepage), a contact email, and a corrected footer without the tech stack. No invented numbers or testimonials until real ones exist.

### B2. Plans pages don't answer the questions people have before paying
**Today:** what you get, why, how, and what it isn't — good and honest. Missing: a short FAQ (what happens after the month, how to renew, refunds, card declined, can I upgrade later), and a side-by-side comparison of Bronze/Silver/Gold. Signed-out visitors also see "← Back to matches".
**Change:** add a 5–6 question FAQ and a small comparison table (one shared component on all three plans pages and `/#services`); show "Back to matches" only to signed-in users.

---

## C. Usability details

### C1. The profile page is one very long form
**Today:** at 375px `/account` is about 4,000px: 14 fields, the occupation picker always expanded inline, contact details, photo, summary and four CV sections.
**Change:** collapse the occupation picker to a closed field that opens on tap (like the other dropdowns), and group the page into "Matching profile" and "CV details" sections that open separately — the same pattern the CV sections already use.

### C2. Branded error and 404 pages
**Today:** there is no `not-found.tsx` or `error.tsx`; a wrong link shows Next.js's bare "404" page with no navigation, and an unexpected crash shows a raw error screen.
**Change:** a branded 404 with links back (Home, Assessment, Matches) and an `error.tsx` with "Something went wrong — try again".

### C3. Page titles
**Today:** every page except the assessment has the same browser-tab title; the homepage's title is "Free Assessment".
**Change:** a real title per page ("Your matches · NOVIRA", "Plans — Bronze · NOVIRA"…), a correct site description (audience), `robots.txt`, `sitemap.xml`, a share image, and `metadataBase` pointing at the real domain once known.

### C4. Small things
- Phone nav shows "Start questionnaire" while you're on the questionnaire.
- `/matches` API takes about 1.1 s per load (it re-scores every opportunity and records "shown" each time); the page itself takes several seconds. Caching the computed matches per user for a few minutes would make it feel instant.
- The known flash of "Mark as applied" before statuses load (already tracked).

---

## D. Accessibility (automated scan results)

Real failures found by axe-core, in order of severity:
1. **Occupation picker** (assessment step 4 and `/account`): listbox/option roles are wired wrong (110 options), so screen readers can't use it. Critical.
2. **11 selects on `/account` have no accessible name** (the visible label isn't connected). Critical.
3. **File inputs** (documents, photo) have no label. Critical.
4. **Colour contrast:** white text on `emerald-500` buttons (plans pages, upgrade cards), light-grey small text (`slate-400`), and the spaced-out green eyebrow labels fall below 4.5:1.
5. **Floating chat drawer** isn't marked as a dialog (no focus trap / screen-reader announcement); the admin drawer is.
6. 404 page has no `main` landmark (fixed by C2).

Fixing 1–3 is a few hours; 4 is a palette tweak (e.g. `emerald-600`/`700` for button backgrounds, `slate-500` for small grey text).

---

## E. Engineering foundations

### E1. No automated tests
Every check so far has been manual (live scripts, multi-agent QA passes) and then thrown away. The riskiest logic is pure and easy to test: pricing and carry-up calculators (money), effective-tier and renewal stacking, the verdict and eligibility rules, the matching filters, the webhook signature check.
**Change:** a small xUnit project for the backend calculators and a Vitest suite for `lib/` logic — start with pricing/tiers, where a silent mistake costs real money.

### E2. No CI
Nothing runs on push. **Change:** a GitHub Actions workflow running lint, type-check, build and the tests above on every push/PR; Dependabot for dependency updates.

### E3. No error monitoring
Errors only show up in a console window nobody is watching. **Change:** Sentry (has an EU region) on frontend and backend — you find out about a broken payment before the user tells you.

### E4. No product analytics
There's no way to see where people drop out of the 14-step assessment, how many reach signup, or how many sign-ups pay — the core numbers `docs/product/Plan.md` is built on. **Change:** a privacy-friendly, cookie-free, EU-hosted tool (e.g. Plausible or Umami) with a handful of funnel events; cookie-free means no consent banner is needed for it.

### E5. Very large files
`matches/page.tsx` (~1,500 lines), `admin/users/profiles/[id]/page.tsx` (~1,300), `editable-profile-section.tsx` (~1,260). Not urgent, but each change there is slower and riskier; split them when next touched heavily.

---

## F. Before launch (already tracked — listed so nothing is lost)

- Resend sending domain (sign-in emails reach only the founder today).
- Hosting decision → X-Forwarded-For rate limits, CORS, Production mode, security headers, EU database region, Live Stripe links/webhook.
- Real admin key (currently "123").
- Legal pages a German commercial site needs (Impressum, privacy policy, terms, consumer withdrawal information) and consent wording — legal work is paused by your decision; listed only so it's on the launch checklist.

---

## Plan and priorities

**How it's ordered.** Four rules decide the order: (1) cheap, safe fixes first, so the app stops making avoidable bad first impressions right away; (2) measure before changing the funnel — analytics goes in *before* the homepage and `/matches` changes, otherwise there's no way to tell whether they helped; (3) tests before touching money logic; (4) anything blocked on you (a decision, content, a domain) is scheduled so the build never waits on it — your inputs are listed up front.

Effort is build-and-verify time in working days. Every item ends with the usual live verification and a CLAUDE.md entry.

### Step 0 — Your decisions and inputs (needed before the phase that uses them)

| # | Decision / input | Needed for | My recommendation |
|---|---|---|---|
| D1 | Show the homepage to everyone (reverses the 2026-11-01 redirect)? | Phase 3 | Yes |
| D2 | Show one real match title on the result page before signup (relaxes the staged reveal)? | Phase 3 | Yes — the same match a Free account already gets |
| D3 | Analytics tool: Plausible (EU-hosted, ~€9/month, zero upkeep) or Umami (free, self-hosted) | Phase 2 | Plausible now; revisit at scale |
| D4 | Error monitoring: Sentry free tier, EU region | Phase 2 | Yes |
| D5 | About page content: your name, short bio, photo, a contact email address | Phase 4 | — (only you can provide) |
| D6 | Buy/choose the domain (unblocks Resend, sign-in emails, hosting) | Phase 5–6 | As soon as possible — it's the longest-blocking item |
| D7 | Notification channels: email for action-needed messages now, WhatsApp later? | Phase 5 | Email now, WhatsApp after launch |

**Decided 2026-12-06:** the founder accepted every recommendation above (D1 yes, D2 yes, D3 Plausible, D4 Sentry EU, D6 as soon as possible, D7 email now / WhatsApp later). D5 (About content) and D6 (the actual domain) still need the founder's input.

**Status:** Phase 1 done (2026-12-06). Phase 3 built 2026-12-06 (see CLAUDE.md). Phase 2 built 2026-12-06 — see CLAUDE.md; Sentry and Plausible stay off until their accounts exist (founder: create a Sentry EU project and a Plausible site, then set the DSN/domain).

### Phase 1 — Quick fixes (≈1 day, no decisions needed)

| Item | What | Effort |
|---|---|---|
| A2 | Realistic assessment time ("about 3–4 minutes") everywhere | 0.1 |
| B1 (text) | Footer: right audience, no tech stack | 0.1 |
| C3 | Per-page titles, correct description, robots.txt, sitemap, share image | 0.3 |
| C4 | Phone nav: no "Start questionnaire" on the questionnaire | 0.05 |
| C2 | Branded 404 and error pages | 0.2 |
| D1–D3 | Accessibility: occupation picker roles, labels on 11 selects and both file inputs | 0.3 |
| D4–D5 | Contrast palette tweak; chat drawer as a proper dialog | 0.2 |

Verify: re-run the same axe scan (target: zero critical/serious), screenshots at 375/1280px.

### Phase 2 — Safety net and measurement (≈2 days; needs D3, D4)

| Item | What | Effort |
|---|---|---|
| E2 | GitHub Actions: lint, type-check, build on every push; Dependabot | 0.3 |
| E1 | Backend tests (xUnit) for pricing/carry-up, effective tier, renewal stacking, webhook signature; frontend tests (Vitest) for verdict/eligibility; added to CI | 1.0 |
| E3 | Sentry on frontend + backend (EU) | 0.3 |
| E4 | Cookie-free analytics with funnel events: assessment started, each step, result seen, signup requested, signed in, plan page viewed, checkout started, paid | 0.4 |

Why now: Phase 3 changes the funnel, so a baseline is needed first, and the tests protect the money logic before anything near it moves. Let analytics collect for a few days while Phase 3 is built.

### Phase 3 — Conversion (≈3 days; needs D1, D2)

| Item | What | Effort |
|---|---|---|
| A1 | Homepage for every visitor, server-rendered, one main "Start free assessment" button; signed-in users with a profile still go to their matches | 0.8 |
| A5 | Shorter Free `/matches`: real match first, 3 locked cards + "and N more", map lower on phones, upgrade cards side-scrolling on phones | 0.8 |
| B2 | Plans pages: shared FAQ + Bronze/Silver/Gold comparison; "Back to matches" only when signed in | 0.6 |
| A6 | Result page: one real match title + city before signup | 0.4 |
| C4 | Cache computed matches per user for a few minutes (`/matches` ~1.1 s → fast) | 0.4 |

Check with `novira-legal-check` (A6 and B2 touch outcome/pricing wording).

### Phase 4 — Trust content (≈1 day; needs D5)

| Item | What | Effort |
|---|---|---|
| B1 | About page (who, why, photo), "Where our listings come from" section on the homepage, contact email in the footer. **Built 2026-12-09** (`/about`, home box, footer email slot); the who/why/photo/email wait for D5 in `frontend/src/lib/about.ts` | 0.6 |
| C1 | Profile page: closed occupation picker, "Matching profile" / "CV details" groups. **Built 2026-12-10** (MVP row 18) | 0.4 |

### Phase 5 — Reach (≈2.5 days; needs D6 → Resend domain verified, D7)

| Item | What | Effort |
|---|---|---|
| A4 | Sign-in email gets a 6-digit code too; "enter the code instead" on the check-your-inbox screen — **built 2026-12-06** (pulled forward, see CLAUDE.md) | 0.8 |
| A3 | Email for action-needed messages (expiry, payment problem, CV delivered, weekly digest) with unsubscribe and per-type preferences | 1.2 |
| A7 | Apple/Google Pay check, "card declined?" help text; a real test with an Egyptian card. **Help text built 2026-12-10** (MVP row 18, under every pay button); Apple/Google Pay check and the Egyptian-card test are yours | 0.3 + your test |
| — | WhatsApp notifications: research providers and cost, then decide (after launch) | later |

### Phase 6 — Launch blockers (already tracked; needs D6 and the hosting decision)

Hosting research and setup → X-Forwarded-For rate limits, CORS, Production mode, security headers, EU database region, real admin key, Live Stripe links + webhook. Legal pages and consent wording stay on this list (legal work paused by your decision) and must be done before a public launch.

### Later (no fixed date)

- E5 split the largest files when they're next changed heavily.
- The "Mark as applied" flash on `/matches` (tracked).

### Summary timeline

| Phase | Effort | Blocked on |
|---|---|---|
| 1 Quick fixes | ~1 day | nothing |
| 2 Safety net + measurement | ~2 days | D3, D4 |
| 3 Conversion | ~3 days | D1, D2 |
| 4 Trust content | ~1 day | D5 |
| 5 Reach | ~2.5 days | D6 (domain), D7 |
| 6 Launch blockers | separate | D6, hosting |

About 9–10 working days of build for Phases 1–5. Phases 1–2 can start immediately; the domain (D6) is the item most worth starting on your side now, because Phases 5 and 6 both wait on it.

---

## Sources

- Okta — email magic links and OTP fallback: https://developer.okta.com/docs/guides/email-magic-links-overview/main/
- Corbado — magic link vs email OTP: https://www.corbado.com/blog/magic-link-vs-email-otp
- MojoAuth — why logins break in in-app browsers: https://mojoauth.com/blog/in-app-browser-login-passkeys-oauth-magic-links
- Auth0 community — magic link must be opened in the same browser: https://community.auth0.com/t/passwordless-email-magic-link-must-be-opened-in-same-browser/11404
- Supabase — email scanners consuming one-time tokens: https://supabase.com/docs/guides/troubleshooting/pkce-flow-errors-cannot-parse-response-or-zgotmplz-in-magic-link-emails-433665
- HSBC Egypt — foreign usage limits: https://www.hsbc.com.eg/credit-cards/foreign-usage-limits/
- QNB Egypt — card limits: https://www.qnb.com/sites/qnb/qnbegypt/page/en/encardslimits.html
- Cairo Scene — Egyptian banks tighten foreign-currency card limits: https://cairoscene.com/buzz/egypt-s-banks-tighten-limits-for-foreign-currency-credit-card-spending
- Business Today Egypt — banks ease FX restrictions: https://www.businesstodayegypt.com/amp/1/6607/Leading-banks-ease-FX-restrictions-amid-rising-currency-stability-in
- ChatDaddy — WhatsApp marketing in Egypt (vendor): https://chatdaddy.tech/blog/whatsapp-marketing-egypt
- D7 Networks — Middle East WhatsApp vs email (vendor): https://d7networks.com/documents/743/D7_-_4_quick_wins_for_Middle_East_Retail_CMOs_to_boost_customer_reach.pdf
- ApplyBoard — personalised program recommendations / eligibility quiz: https://assist.applyboard.com/hc/en-us/articles/36537365870605-Students-How-to-Get-Personalized-Program-Recommendations-with-ApplyBoard
- ApplyBoard — how every application is screened: https://www.applyboard.com/applyinsights-article/how-applyboard-screens-every-student-application-for-quality-and-completion
- AHK Egypt — migration and employment matchmaking: https://aegypten.ahk.de/en/services/migration-and-employment
- Federal Employment Agency — THAMM Plus: https://www.arbeitsagentur.de/vor-ort/zav/projects-programs/crafts-technology-construction/thamm-plus/technik
- Make it in Germany — recognition procedure / Quick-Check: https://www.make-it-in-germany.com/en/visa-recognition/recognition/procedure
- NN/g — banner blindness (from the upgrade-prompt study): https://nngroup.com/articles/banner-blindness-old-and-new-findings
- axe-core (Deque) — accessibility rules used for the scan: https://github.com/dequelabs/axe-core
