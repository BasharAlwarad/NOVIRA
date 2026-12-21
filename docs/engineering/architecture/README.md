# Architecture

Design and build history of every NOVIRA feature, one file per feature area. Split out of `CLAUDE.md` on 2026-09-26, and split by feature on 2026-12-07 (section text unchanged). Read only the section you need.

Older docs and code comments say "`docs/engineering/architecture/README.md`'s '<section>' section": find that section name below.

Since 2026-12-07, new build records go into the matching file here (dated section), not into `CLAUDE.md`.

**Keep records short (since 2026-12-21, `docs/process/Workflow-Upgrade-Plan.md` §3.5):** a bug fix gets one dated line under its feature's section, or nothing when the commit message says it all. A new feature gets a short section: what it does, key files, decisions, known limits, and one line on how it was checked. No step-by-step "Checked:" stories: the tests and commits hold those.

## [Assessment, matching and the matches page](assessment-and-matching.md)

- [Assessment wizard (the core frontend feature)](assessment-and-matching.md#assessment-wizard-the-core-frontend-feature)
- [Matching algorithm](assessment-and-matching.md#matching-algorithm)
- [Germany matches map (built 2026-09-29)](assessment-and-matching.md#germany-matches-map-built-2026-09-29)
- [G2 — language path on match cards and the result page (2026-12-09)](assessment-and-matching.md#g2--language-path-on-match-cards-and-the-result-page-2026-12-09)
- [G3 — recognition note for regulated health fields (2026-12-09)](assessment-and-matching.md#g3--recognition-note-for-regulated-health-fields-2026-12-09)
- [G4 — "Free official help" page and scam warning signs (2026-12-09)](assessment-and-matching.md#g4--free-official-help-page-and-scam-warning-signs-2026-12-09)
- [G13 — "Is this offer real?" check (2026-12-09)](assessment-and-matching.md#g13--is-this-offer-real-check-2026-12-09)
- [G11 — career outlook card (2026-12-09)](assessment-and-matching.md#g11--career-outlook-card-2026-12-09)
- [G12 — "My plan to Germany" with costs (2026-12-09)](assessment-and-matching.md#g12--my-plan-to-germany-with-costs-2026-12-09)
- [G16 — funding finder (2026-12-09)](assessment-and-matching.md#g16--funding-finder-2026-12-09)
- [G14 — "Share with family" (2026-12-09)](assessment-and-matching.md#g14--share-with-family-2026-12-09)
- [B1 — About page and "where our listings come from" (2026-12-09)](assessment-and-matching.md#b1--about-page-and-where-our-listings-come-from-2026-12-09)
- [D-C — interview guide (2026-12-09)](assessment-and-matching.md#d-c--interview-guide-2026-12-09)
- [Row 18 — small fixes: EGP, card declined, passed start dates, profile page (2026-12-10)](assessment-and-matching.md#row-18--small-fixes-egp-card-declined-passed-start-dates-profile-page-2026-12-10)
- [SEO guide 1 — "Ausbildung in Germany from Egypt" (2026-12-12)](assessment-and-matching.md#seo-guide-1--ausbildung-in-germany-from-egypt-2026-12-12)
- [SEO guide 2 — "The German level you need" (2026-12-12)](assessment-and-matching.md#seo-guide-2--the-german-level-you-need-2026-12-12)
- [SEO guide 3 — "Studying in Germany from Egypt" (2026-12-12)](assessment-and-matching.md#seo-guide-3--studying-in-germany-from-egypt-2026-12-12)
- [SEO guide 4 — "Recognition of Egyptian qualifications" (2026-12-12)](assessment-and-matching.md#seo-guide-4--recognition-of-egyptian-qualifications-2026-12-12)
- [SEO guide 5 — "How to spot a fake Germany job offer" (2026-12-12)](assessment-and-matching.md#seo-guide-5--how-to-spot-a-fake-germany-job-offer-2026-12-12)
- [Field page 1 — "Nursing in Germany from Egypt" (2026-12-15)](assessment-and-matching.md#field-page-1--nursing-in-germany-from-egypt-2026-12-15)
- [Structured data (2026-12-15)](assessment-and-matching.md#structured-data-2026-12-15)
- [Internal links and the guides page (2026-12-15)](assessment-and-matching.md#internal-links-and-the-guides-page-2026-12-15)
- [Page speed (2026-12-15)](assessment-and-matching.md#page-speed-2026-12-15)

## [Languages (English and Arabic)](languages.md)

- [Stage A — groundwork and the Arabic home page (2026-12-15)](languages.md#stage-a--groundwork-and-the-arabic-home-page-2026-12-15)
- [Stage B — assessment, result, sign-in and plan pages (2026-12-15)](languages.md#stage-b--assessment-result-sign-in-and-plan-pages-2026-12-15)
- [Stage C — guides, /guides, the nursing page, hreflang and sitemap (2026-12-16)](languages.md#stage-c--guides-guides-the-nursing-page-hreflang-and-sitemap-2026-12-16)
- [Stage D1 — the matches page in Arabic (2026-12-16)](languages.md#stage-d1--the-matches-page-in-arabic-2026-12-16)
- [Stage D2 — the account area in Arabic (2026-12-16)](languages.md#stage-d2--the-account-area-in-arabic-2026-12-16)
- [Stage D3a — sign-in link, editing answers, account deletion and interview practice (2026-12-16)](languages.md#stage-d3a--sign-in-link-editing-answers-account-deletion-and-interview-practice-2026-12-16)
- [Stage D3b — my plan and the family share in Arabic (2026-12-16)](languages.md#stage-d3b--my-plan-and-the-family-share-in-arabic-2026-12-16)

## [Email capture, sign-up and sign-in](auth-and-signup.md)

- [Email capture & result email](auth-and-signup.md#email-capture--result-email)
- [Account signup (magic-link auth, built 2026-08-12)](auth-and-signup.md#account-signup-magic-link-auth-built-2026-08-12)
- [Sign-up UX — decided, and the reframe built (2026-08-28)](auth-and-signup.md#sign-up-ux--decided-and-the-reframe-built-2026-08-28)
- [`/signin` no longer replaces an account's answers (fixed 2026-12-21)](auth-and-signup.md#signin-no-longer-replaces-an-accounts-answers-fixed-2026-12-21)

## [Payments and paid tiers (Bronze, Silver)](payments-and-tiers.md)

- [Paid application-help offer — v1 (built 2026-09-12)](payments-and-tiers.md#paid-application-help-offer--v1-built-2026-09-12)
- [Paid tiers — real Stripe payments, blur/unlock, Tier 2 upsell (built 2026-09-29/30)](payments-and-tiers.md#paid-tiers--real-stripe-payments-blurunlock-tier-2-upsell-built-2026-09-2930)
- [B3 — 14-day Bronze free trial (built 2026-12-09)](payments-and-tiers.md#b3--14-day-bronze-free-trial-built-2026-12-09)
- [B2 — Bronze sold as matching and checking, not as access to listings (2026-12-09)](payments-and-tiers.md#b2--bronze-sold-as-matching-and-checking-not-as-access-to-listings-2026-12-09)
- [Tier upgrade discoverability — skip-tier paths, all four pages (built and verified live 2026-10-17)](payments-and-tiers.md#tier-upgrade-discoverability--skip-tier-paths-all-four-pages-built-and-verified-live-2026-10-17)
- [`/matches` tier-offer cards — compact row, not a stack (built and verified live 2026-10-24)](payments-and-tiers.md#matches-tier-offer-cards--compact-row-not-a-stack-built-and-verified-live-2026-10-24)

## [Tier 3 / Gold (full service)](tier3-gold.md)

- [M1 — Gold as "Request a call" only for the MVP (2026-12-09)](tier3-gold.md#m1--gold-as-request-a-call-only-for-the-mvp-2026-12-09)
- [Tier 3 — request + case-tracking pipeline, step 1-2 of the build order (built and verified live 2026-10-12)](tier3-gold.md#tier-3--request--case-tracking-pipeline-step-1-2-of-the-build-order-built-and-verified-live-2026-10-12)
- [Tier 3 agreement + payment — step 3 of the build order (designed and built 2026-10-23, verified live)](tier3-gold.md#tier-3-agreement--payment--step-3-of-the-build-order-designed-and-built-2026-10-23-verified-live)
- [Tier 3 success fee — step 5 of the build order (designed and built 2026-10-23, verified live)](tier3-gold.md#tier-3-success-fee--step-5-of-the-build-order-designed-and-built-2026-10-23-verified-live)
- [Tier 3 — setting a target opportunity from the admin UI (step 4, built and verified live 2026-10-23)](tier3-gold.md#tier-3--setting-a-target-opportunity-from-the-admin-ui-step-4-built-and-verified-live-2026-10-23)

## [Documents, verification and profile](documents-and-profile.md)

- [Self-service profile editing (built 2026-08-30)](documents-and-profile.md#self-service-profile-editing-built-2026-08-30)
- [Self-service document correction (built 2026-08-30)](documents-and-profile.md#self-service-document-correction-built-2026-08-30)
- [Document verification pipeline (built 2026-08-15, verified end-to-end)](documents-and-profile.md#document-verification-pipeline-built-2026-08-15-verified-end-to-end)
- [Verified profile data (Level 3, built 2026-08-16)](documents-and-profile.md#verified-profile-data-level-3-built-2026-08-16)
- [Admin data consistency & name resolution (built 2026-08-16)](documents-and-profile.md#admin-data-consistency--name-resolution-built-2026-08-16)

## [Messaging](messaging.md)

- [G6 notification emails with unsubscribe (built 2026-12-21)](messaging.md#g6-notification-emails-with-unsubscribe-built-2026-12-21)
- [Two-way live messaging (Tier2+, built 2026-09-30)](messaging.md#two-way-live-messaging-tier2-built-2026-09-30)
- [Admin reply notifications (built 2026-09-30)](messaging.md#admin-reply-notifications-built-2026-09-30)
- [In-app messaging (built 2026-08-27)](messaging.md#in-app-messaging-built-2026-08-27)
- [Message polling, not WebSockets (built 2026-08-27)](messaging.md#message-polling-not-websockets-built-2026-08-27)

## [Tier 2 services: CV generator, case tracking, meetings](cv-services.md)

- [D-A — free basic CV from the profile form (2026-12-09)](cv-services.md#d-a--free-basic-cv-from-the-profile-form-2026-12-09)
- [G15 — AI interview practice in German (2026-12-10)](cv-services.md#g15--ai-interview-practice-in-german-2026-12-10)
- [Tier 2 services — CV generator, case tracking, meeting booking (planned 2026-09-30; steps 1, 3 & 4 — intake form, per-match CV requests, admin review queue — built and verified live 2026-09-30/10-01; step 5 — AI generation backend + admin UI, built and verified live end-to-end 2026-10-01; PDF rendering + real file-attachment delivery built and verified live 2026-10-02)](cv-services.md#tier-2-services--cv-generator-case-tracking-meeting-booking-planned-2026-09-30-steps-1-3--4--intake-form-per-match-cv-requests-admin-review-queue--built-and-verified-live-2026-09-3010-01-step-5--ai-generation-backend--admin-ui-built-and-verified-live-end-to-end-2026-10-01-pdf-rendering--real-file-attachment-delivery-built-and-verified-live-2026-10-02)

## [Admin tools](admin.md)

- [Admin navigation & review UX (built 2026-08-27)](admin.md#admin-navigation--review-ux-built-2026-08-27)
- [Admin users filtering (built and verified live 2026-10-11)](admin.md#admin-users-filtering-built-and-verified-live-2026-10-11)
- [Admin CV requests filtering (built and verified live 2026-10-11)](admin.md#admin-cv-requests-filtering-built-and-verified-live-2026-10-11)
- [Admin user detail tabs (built and verified live 2026-10-11)](admin.md#admin-user-detail-tabs-built-and-verified-live-2026-10-11)

## [Opportunities data](opportunities.md)

- [Opportunity archiving — soft-retire stale listings, preserve user history (built and verified live 2026-10-11)](opportunities.md#opportunity-archiving--soft-retire-stale-listings-preserve-user-history-built-and-verified-live-2026-10-11)
- [Per-field Ausbildung sync (built 2026-12-07, MVP G1)](opportunities.md#per-field-ausbildung-sync-built-2026-12-07-mvp-g1)
- [Bulk listing review (built 2026-12-21, MVP G1)](opportunities.md#bulk-listing-review-built-2026-12-21-mvp-g1)

## [UI/UX hardening pass (October 2026)](ui-hardening-2026-10.md)

- [UI/UX hardening pass — research, 12-point plan, and build record (started 2026-10-04)](ui-hardening-2026-10.md#uiux-hardening-pass--research-12-point-plan-and-build-record-started-2026-10-04)

## [Frontend and backend conventions](conventions.md)

- [Frontend conventions](conventions.md#frontend-conventions)
- [Backend conventions](conventions.md#backend-conventions)

## [Launch hardening (MVP plan §2.4)](launch-hardening.md)

- [Per-visitor rate limits — T1 and T2 (2026-12-21)](launch-hardening.md#per-visitor-rate-limits--t1-and-t2-2026-12-21)
- [Production settings, CORS and security headers — T3 (2026-12-21)](launch-hardening.md#production-settings-cors-and-security-headers--t3-2026-12-21)
- [Health checks for uptime monitoring (2026-12-21)](launch-hardening.md#health-checks-for-uptime-monitoring-2026-12-21)
