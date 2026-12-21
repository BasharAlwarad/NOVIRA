# Automated user messages — study (2026-12-03)

**Question (founder):** when should NOVIRA send an automatic in-app message, to whom, and what exactly should it say — across every tier and every scenario? Triggered by a user upgrading to Bronze and receiving nothing at all.

**Status:** study only — nothing in §5 is built yet. Decide what to build from §6.

---

## 1. What exists today (inventoried from the code, not from memory)

| # | Trigger | Subject | Where |
|---|---|---|---|
| 1 | First successful sign-in | Welcome to NOVIRA 👋 | `AuthEndpoints.cs` |
| 2 | Document approved | Your document was approved | `DocumentsAdminEndpoints.cs` |
| 3 | Document denied / flagged red | (decision-specific) + email ping | `DocumentsAdminEndpoints.cs` |
| 4 | Fraud flag lifted | You can upload documents again | `DocumentsAdminEndpoints.cs` |
| 5 | Admin free-text message | Message from our team + email ping | `DocumentsAdminEndpoints.cs` |
| 6 | CV request created | CV request received | `CvRequestsEndpoints.cs` |
| 7 | CV / cover letter delivered | Your CV is ready / Your cover letter is ready | `CvRequestsAdminEndpoints.cs` |
| 8 | Tier 3 requested | We've received your Tier 3 request | `Tier3Endpoints.cs` |
| 9 | Tier 3 agreement sent | Your Tier 3 agreement is ready | `Tier3AdminEndpoints.cs` |
| 10 | Tier 3 first payment | You're now Tier 3 | `PurchasesEndpoints.cs` |
| 11 | Tier 3 monthly renewal | Tier 3 monthly fee received | `PurchasesEndpoints.cs` |
| 12 | Paid but not recorded | We received your payment — we're sorting it out | `PurchasesEndpoints.cs` |
| 13 | University success fee requested | Your opportunity is secured — one last step | `Tier3AdminEndpoints.cs` |
| 14 | Success fee paid | Your Tier 3 case is complete | `Tier3Endpoints.cs` |
| — | Account deletion requested | (email only, confirmation link) | `AccountEndpoints.cs` |

**The gaps that matter most:**
- **Bronze and Silver purchases send nothing.** These are the two most common payments; the user pays and the only feedback is a one-line banner on `/account`.
- **Expiry sends nothing.** Bronze/Silver are one-month and *not auto-renewing* — the only warning is a banner shown in the last 7 days, and only if the user happens to open `/account` or `/matches`. Nothing tells them their access ended.
- **Tier 3 status changes are silent** except the money steps — moving a case to Active Search, Application Submitted, or Secured (for Ausbildung) tells the user nothing.
- **Intake ("Save & submit CV for review") sends nothing** — already tracked in CLAUDE.md as a known gap (no user acknowledgement, no admin flag).
- **Gold "payment overdue" is a banner only.**

One structural constraint shapes everything below: **the app has no scheduler** (no background job runs on a timer — see the account-deletion "lazy sweep" in `AuthEndpoints.cs`). Every message tied to an *action* (a payment, an admin decision) can be sent today. Every message tied to *time passing* (expiry in 7 days, access ended yesterday) needs a small daily background job first.

---

## 2. What comparable products do (research summary)

Sources at the bottom. These are mostly vendor blogs (email/messaging tool companies), so treat specific numbers as starting points, not standards.

1. **Upgrade / purchase confirmation: say what's now unlocked, then one next step.** Premium confirmation messages that work open with a clear list of what's included and end with one action (Beehiiv's example of a premium confirmation listing what's included, then a personal note inviting replies). Name the benefit in the button ("Unlock Pro Tools", not "Upgrade") (Encharge). Each message should have **one job and one call-to-action** (Braze, Campaign Monitor).
2. **Transactional messages are never rationed; promotional ones are.** Payment confirmations, status updates and expiry notices are expected and wanted, so they go out regardless; promotional nudges get a frequency cap and wait behind transactional ones (Customer.io, Knock, OneSignal). In-app messages matter more here because users can't opt out of them the way they can with email (Knock).
3. **Renewal reminders for non-auto-renewing plans:** several touches before the end date and one on expiry — common cadences are 7 days + 1–3 days before, plus an "expired" notice, with lighter sequences for monthly plans to avoid fatigue (Userpilot, GlockApps, Zoho). Every reminder should state the exact date, a short recap of what they'd lose, and a one-click renew (GlockApps, Zoho).
4. **After access lapses: a short, warm win-back** — 1–3 messages at most, brief, personal, no pressure; a final message should make it easy to either come back or stop hearing about it (Mailchimp, Inbox Army, Klaviyo, Braze).
5. **Case/status-driven services notify on every real state change** that the customer can't see happening themselves — e.g. Fintiba sends an automatic notification the moment funds arrive on a blocked account, and Expatrio emails when a closing process starts (Fintiba, Expatrio help centres). I couldn't find public documentation of Boundless/SimpleCitizen's exact message sequences.

### What that means for NOVIRA specifically
- Every payment gets a message that answers: **what did I just get, until when, and what do I do first.**
- Every expiry gets warned about, because NOVIRA deliberately doesn't auto-renew (CLAUDE.md, 2026-12-02 disclosure fix) — the user is relying on us to remind them.
- Every Tier 3 status change the user can't see gets a message — that's the core of what a "full service" customer is paying to be kept informed about.
- **Free and Bronze users can't reply** (messaging replies are Tier 2+). Their messages must never say "reply here" — always point to a page instead.
- Don't message about something the user is literally watching happen on screen (e.g. "upload received" while they're on the Documents tab looking at it).

---

## 3. Rules every automated message should follow

1. **One job, one link.** A message either confirms, informs, or asks — not all three. One clear link to the one page that matters.
2. **Three answers, always:** what changed · what it means for you · what to do next (or "nothing to do").
3. **Dates are exact** ("until 2 Jan 2027"), never "in a month".
4. **Never promise outcomes.** "Help you apply / prepare", never "we'll get you in" (`docs/legal/Legal.md` §1 wording discipline; run `novira-legal-check` on final copy).
5. **Never say "reply here" to Free or Bronze** — they can't.
6. **Once per event.** Each message must be safe against double-firing (a refreshed Stripe redirect, an admin clicking twice) — same discipline as the welcome message's `WelcomedAt` and the approval message's "only on a change to Approved".
7. **Transactional always sends; nudges are capped** at most one per user per week, and never in the same week as a payment.
8. **Email ping only for things that need action or are time-sensitive** (payment issues, expiry, rejections, Tier 3 steps) — once the Resend domain is verified (pre-deployment blocker #1), these are the ones worth emailing about.
9. **English now; Arabic** when the localisation pass happens — keep all message text in one file so it can be translated in one place.

---

## 4. Where the text should live

Today each message's text is written inline at its own call site (14 places across 7 files). Before adding ~15 more, move them into one `Services/MessageTemplates.cs` (subject + body builders, one per message). That makes the copy reviewable in one place, legal-checkable in one pass, and translatable later.

---

## 5. Full catalogue — every scenario, every tier

Legend — **Status:** ✅ exists · ✏️ exists, improve the text · 🆕 new. **Needs:** "event" = can be built now, triggered by an action; "daily job" = needs the scheduler (§1).

### A. Account

| ID | When | Who | Subject | Body (draft) | Link | Status / needs |
|---|---|---|---|---|---|---|
| A1 | First successful sign-in | All | Welcome to NOVIRA 👋 | Your account is ready. Three things to do first: complete your profile so your matches are accurate · upload your documents (passport, certificates, language certificates) to get them verified · check My matches. *(Tier 2+: "Questions? Reply here anytime.")* | Profile | ✅ (built today) |
| A2 | Deletion cancelled | All | Your account is safe | You cancelled the deletion — nothing was removed and everything works as before. | Account | 🆕 event |
| A3 | Profile still empty 3 days after sign-up | Users with no profile | Finish your profile to see your matches | Your matches are based on your profile, and yours isn't filled in yet. It takes about 5 minutes. | Assessment | 🆕 daily job · nudge (capped) |

### B. Payments — Bronze (Tier 1)

| ID | When | Subject | Body (draft) | Link | Status / needs |
|---|---|---|---|---|---|
| B1 | Bronze bought (first time) | Welcome to Bronze — all your matches are unlocked | Your payment is confirmed. **All N of your matches are now unlocked** — you can see every opportunity's full details, and how your profile compares against each one's real requirements. Your access runs until **{date}**. It doesn't renew automatically — we'll remind you a week before it ends. **Next:** open My matches. | My matches | 🆕 event |
| B2 | Bronze bought again after it lapsed | Welcome back — your matches are unlocked again | Same as B1, opening with "welcome back"; new end date. | My matches | 🆕 event |

*"N" = the user's current match count from `MatchingService`, already computed for `/matches`. If they have no profile yet, replace that line with "complete your profile to see which opportunities fit you".*

### C. Payments — Silver (Tier 2)

| ID | When | Subject | Body (draft) | Link | Status / needs |
|---|---|---|---|---|---|
| C1 | Silver bought from Free | Welcome to Silver | Your payment is confirmed. Here's what you now have: **all N matches unlocked**, with how you compare against each one's requirements · **a CV and cover letter for any match** — press "Request a CV" on a match and we'll prepare them for that application · **direct messaging with our team** — you can now reply to us right here. Access runs until **{date}**, not auto-renewing; we'll remind you a week before. **Next:** fill in your CV details once, so every CV we prepare starts from them. | Profile (CV section) | 🆕 event |
| C2 | Silver bought as an upgrade from Bronze | You're now on Silver | Your €5 Bronze payment was credited, so you paid the difference. On top of your unlocked matches you now have: CVs & cover letters per application · direct messaging — reply here anytime. Access until **{date}**. **Next:** fill in your CV details. | Profile (CV section) | 🆕 event |
| C3 | Silver bought again after it lapsed | Welcome back to Silver | Same as C1, opening with "welcome back"; new end date. Mentions any CV drafts still on file. | My matches | 🆕 event |

### D. Payments — Gold (Tier 3)

| ID | When | Subject | Body (draft) | Link | Status / needs |
|---|---|---|---|---|---|
| D1 | Tier 3 requested | We've received your Tier 3 request | (current text is good) | — | ✅ |
| D2 | Agreement sent | Your Tier 3 agreement is ready | (current text is good — states the first-month amount) | Plan | ✅ |
| D3 | First monthly payment | Welcome to Gold — we're starting on your case | **Improve:** say what happens next and when: "Your agreement is signed and your first month is paid — your case is now active. **What happens now:** we start looking for the right {university program / Ausbildung position} for you and will message you here at each step. **What you can do:** make sure your documents are uploaded. Your next monthly fee (€50) is due on **{date}**." | Documents | ✏️ event |
| D4 | Monthly fee paid | Tier 3 monthly fee received | Add the next due date. | — | ✏️ event |
| D5 | Monthly fee overdue | Your monthly payment is overdue | We're continuing your case as normal. Your fee for {month} (€50) hasn't come through yet — you can pay it from your Plan tab. | Plan | 🆕 daily job |
| D6 | Paid but not recorded | We received your payment — we're sorting it out | (built today, good) | — | ✅ |

### E. Payments — expiry (Bronze & Silver; not auto-renewing)

| ID | When | Subject | Body (draft) | Link | Status / needs |
|---|---|---|---|---|---|
| E1 | 7 days before end | Your {Bronze/Silver} access ends on {date} | Your access ends in 7 days. After that, your matches go back to preview-only{Silver: ", and you'll no longer be able to request CVs or reply to messages"}. Your profile, documents and any CVs we've delivered stay on your account either way. **To keep going:** renew for another month (€5/€20). | Plan | 🆕 daily job |
| E2 | 1 day before end | Last day of your {Bronze/Silver} access | Same, shorter: "ends tomorrow". | Plan | 🆕 daily job |
| E3 | The day it ends | Your {Bronze/Silver} access has ended | Your matches are back to preview-only. Nothing was deleted — renewing unlocks everything again straight away. | Plan | 🆕 daily job |
| E4 | 14 days after it ended (once) | Your matches have changed since you left | Only if there's something real to say: "There are N new matches for your profile since your access ended." No discount, no pressure. If there's nothing new, don't send. | My matches | 🆕 daily job · nudge (capped) |

### F. Documents

| ID | When | Subject | Status / needs |
|---|---|---|---|
| F1 | Upload finished | — | **Don't send** — the user is watching it on the Documents tab. |
| F2 | Approved | Your document was approved | ✅ (built today) |
| F3 | Denied / flagged | (decision-specific) | ✅ |
| F4 | Fraud flag lifted | You can upload documents again | ✅ |
| F5 | **All core documents verified** (passport + highest education approved) | Your profile is now verified | 🆕 event — "Your identity and education are now confirmed from your documents. Verified profiles are what we use for CVs and applications." One-time milestone. |

### G. CVs (Silver and Gold)

| ID | When | Subject | Body (draft) | Status / needs |
|---|---|---|---|---|
| G1 | CV details submitted for review | We've got your CV details | "Thanks — we'll review your CV details and get back to you here. You can keep editing them in the meantime." (Plus the admin-side flag already tracked as missing in CLAUDE.md.) | 🆕 event |
| G2 | CV request created | CV request received | ✅ |
| G3 | CV / cover letter delivered | Your CV is ready / Your cover letter is ready | ✅ (could be merged into one message when both are sent together) |

### H. Tier 3 case progress (the "keep me informed" part of full service)

| ID | When (admin moves the status to…) | Subject | Body (draft) | Status / needs |
|---|---|---|---|---|
| H1 | Consultation Scheduled | — | **Not sent — decided 2026-12-03:** scheduling stays in chat. | ❌ won't build |
| H2 | Active Search | We're now searching for you | "We've started actively looking for {target, or 'the right opportunity'} for you. We'll message you here as soon as there's something concrete." | 🆕 event |
| H3 | Application Submitted | Your application has been submitted | "We've submitted your application to {provider} for {title}, under your signed authorization. The decision is theirs; we'll tell you as soon as we hear anything." | 🆕 event |
| H4 | Secured — Ausbildung | Congratulations — your place is secured! | "Your Ausbildung place at {provider} is confirmed. There's no success fee for Ausbildung. Here's what usually comes next: …" (no visa advice — refer to a licensed lawyer, `docs/legal/Legal.md`) | 🆕 event |
| H5 | Secured — University | Your opportunity is secured — one last step | ✅ (success fee request) |
| H6 | Complete | Your Tier 3 case is complete | ✅ |
| H7 | Refunded | Your refund has been processed | "We've refunded {amount}. It can take 5–10 days to appear." | 🆕 event |

### I. Matches

| ID | When | Who | Subject | Status / needs |
|---|---|---|---|---|
| I1 | New approved opportunities match the user's profile | All tiers (Free: count only, details locked) | N new matches for you this week | 🆕 daily/weekly job · weekly digest, never per-listing. This is also the honest way to rebuild the "priority match alerts" Silver claim that was dropped on 2026-12-02 (Silver could get it immediately, everyone else weekly) — only re-add it to marketing once it's built. |
| I2 | A match the user marked Applied is still Applied 14 days later | All tiers | Any news from {provider}? | ✅ built 2026-12-04 (docs/engineering/studies/Match-Activity-Study.md step 3) · hourly job, capped nudge, up to 3 matches per message, once per match per Applied mark. |
| I3 | Still Applied 6 weeks later (up to 90 days) | All tiers | Still no answer from {provider}? | ✅ built 2026-12-04 · capped nudge. Suggests marking "No response"; never sets it for the user. |
| I4 | User opened a match's official page 3–14 days ago and set no status | All tiers | Did you apply to {title}? | ✅ built 2026-12-04 · capped nudge, once per match ever. Uses the step 2 click signal. |
| I6 | A funding option the user pressed "Remind me" on has its next deadline within 14 days (G16) | All tiers | Funding deadline coming up: {name} | ✅ built 2026-12-09 · **not capped** (the user asked for it), once per option per deadline. Not offered for religion-tied options (Avicenna) |
| I5 | A Saved match's application deadline is within 7 days | All tiers | Deadline coming up: {title} | ✅ built 2026-12-04 · **not capped** (the user saved it themselves; a week's delay would make it useless), once per match per deadline. |

---

## 6. Recommended build order

**Phase 1 — event-driven, no scheduler needed — BUILT and verified live 2026-12-03** (all templates now live in `backend/Services/MessageTemplates.cs`; Bronze/Silver/Gold welcomes, H2–H4/H7, G1, A2 confirmed via real Stripe test payments on a throwaway account; the profile-verified milestone is built but not live-tested, since it needs two approved documents):
1. `MessageTemplates.cs` — move the existing 14 texts there first.
2. **B1/B2 Bronze welcome, C1/C2/C3 Silver welcome** (the founder's trigger for this study), with the real match count and end date.
3. D3/D4 Gold text improvements (next due date, what happens next).
4. H2/H3/H4/H7 Tier 3 status-change messages.
5. G1 intake acknowledgement, A2 deletion cancelled, F5 verified-profile milestone.

**Phase 2 — BUILT and verified live 2026-12-03, in-app only (founder's decision: email stays reserved for the few genuinely critical messages).** `backend/Services/ReminderService.cs` runs hourly in-process (`ReminderBackgroundService`; `Reminders:Enabled=false` switches it off), records each sent reminder in `SentReminders` (unique per user + kind + end date) so nothing is sent twice, and catches up with only the one reminder that fits now. `POST /admin/reminders/run` (admin key) triggers a run on demand, with `dryRun=true` and, in Development only, `asOf` + `userId` to simulate a date for one account. Verified with real Stripe test purchases (Bronze → Silver → Gold) and simulated dates: E1/E2/E3 and D5 each sent once at the right moment, no repeats, old lapses skipped, Gold users get no access reminders. Original plan:
6. E1/E2/E3 expiry reminders (the most important time-based ones, since nothing auto-renews), D5 Gold overdue.
7. Each sent once per purchase (store which reminders went out, same "once per event" rule).

**Phase 3 — BUILT and verified live 2026-12-03** (same hourly job and `SentReminders` table). Decisions: weekly digest for everyone (no instant Silver alerts — the dropped "priority match alerts" claim stays dropped), Free included with the count only. Profile reminder once, 3–14 days after first sign-in; win-back once, 14–21 days after Bronze/Silver ended, only if new matches appeared since; digest Mondays (UTC) only, new = approved in the last 7 days (and after sign-up) and matching the profile. Cap: one nudge per user per 7 days, none within 7 days of a payment; priority profile → win-back → digest. Verified with throwaway accounts and a temporary `[TEST]` listing (left `Denied`): Free count-only digest, no repeat, profile reminder timing + once, payment-week block, and no win-back when nothing is new. **Not live-tested**: the paid digest (with titles) and a win-back that actually sends — both need an approval dated after a payment/lapse, which can't be simulated without moving the real clock. Original plan:
8. I1 weekly new-matches digest, E4 win-back, A3 profile nudge — the promotional/nudge messages, capped at one per user per week.

**Before Phase 2's emails mean anything:** the Resend sending domain must be verified (CLAUDE.md pre-deployment blocker #1) — until then email pings only reach the founder.

---

## 7. Open decisions for the founder

1. ~~Match count in the Bronze/Silver welcome~~ **Decided 2026-12-03: the real number.**
2. ~~Expiry reminders by email too, or in-app only?~~ **Decided 2026-12-03: in-app only.** Email is kept for very important things only. **Changed 2026-12-21 (G6, App-Review A3):** E1, E3, D5, PaymentUnrecorded, CV delivered and the weekly digest (I1) also send a short email; E2 (last day) stays in-app only. Every email can be turned off per type (`docs/engineering/architecture/messaging.md` "G6").
3. **Win-back (E4) at all?** Recommended only when there's genuinely new to show, never a discount.
4. ~~Tier 3 "Consultation Scheduled" (H1)~~ **Decided 2026-12-03: no message — scheduling stays in chat.**

---

## Sources

- Encharge — SaaS upgrade emails: https://encharge.io/saas-upgrade-emails/
- Customer.io — upgrade email templates: https://customer.io/blog/upgrade-email-templates.html
- Beehiiv — post-purchase email sequence: https://www.beehiiv.com/blog/post-purchase-email-sequence
- Braze — welcome campaigns: https://www.braze.com/resources/articles/best-welcome-campaigns
- Campaign Monitor — onboarding email templates: https://www.campaignmonitor.com/blog/email-marketing/what-to-include-in-your-onboarding-email-templates-with-examples/
- Customer.io — message frequency caps: https://customer.io/learn/personalization/message-frequency-caps
- Knock — in-app messaging best practices: https://knock.app/manuals/in-app-messaging/best-practices-for-in-app-messaging
- OneSignal — over-messaging: https://onesignal.com/blog/7-easy-solutions-to-mitigate-the-risks-of-over-messaging/
- Userpilot — SaaS renewal best practices: https://userpilot.com/blog/saas-renewal-best-practices/
- GlockApps — subscription renewal email: https://glockapps.com/blog/subscription-renewal-email/
- Zoho ZeptoMail — subscription renewal emails: https://www.zoho.com/zeptomail/articles/subscription-renewal-email-templates.html
- Mailchimp — win-back email: https://mailchimp.com/resources/winback-email
- Inbox Army — win-back email: https://www.inboxarmy.com/blog/win-back-email/
- Braze — win-back essentials: https://www.braze.com/resources/articles/win-back-campaign-7-essentials.md
- Fintiba help — transfer notification: https://help.fintiba.com/hc/en-gb/articles/115001679209-I-just-transferred-the-money-do-I-need-to-inform-you-or-send-a-transfer-confirmation
- Expatrio help — closing a blocked account: https://help.expatrio.com/hc/en-us/articles/360001061071-How-can-I-close-my-Blocked-Account
