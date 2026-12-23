# Languages (English and Arabic)

Build records for the Arabic version of the site (MVP plan §1.7, G5). Plan and stages: `docs/product/MVP-Launch-Plan.md` §1.7.

## Stage A — groundwork and the Arabic home page (2026-12-15)

**What a visitor sees.** `/ar` is the home page in Arabic, right to left. The nav has a language switch, "العربية" on the English home page and "English" on `/ar`. It only appears on pages that exist in both languages (so far only the home page). Links from Arabic pages go to the Arabic page where one exists. Otherwise they go to the English page, marked "(بالإنجليزية)" in the footer and the guide lists. `/ar` is `noindex` until stage C adds the Arabic guides and hreflang.

**Addresses and layouts.**
- English pages stay at their current addresses. Arabic pages are under `/ar/...`.
- Instead of the `app/[lang]` folder from Next's i18n guide, we use **two route groups**, which needs no rewriting of every request and leaves the English routes as they were:
  - `app/(en)/` holds every existing page, with its own root layout (`lang="en"`);
  - `app/(ar)/ar/` holds the Arabic pages, with a root layout that sets `lang="ar" dir="rtl"` and loads Noto Sans Arabic (`--font-arabic`). English pages never load that font.
- Shared at the app root: `globals.css`, `fonts.ts` (Geist), `api/`, `robots.ts`, `sitemap.ts`, `opengraph-image.tsx`, `favicon.ico`.
- With two root layouts, an address that matches no route gets `app/global-not-found.tsx` (`experimental.globalNotFound` in `next.config.ts`). It shows the same branded 404 page.
- Each Arabic page is a thin wrapper around the shared page component, e.g. `app/(ar)/ar/page.tsx` renders `components/home-page.tsx` with `lang="ar"`.

**Language choice (`src/proxy.ts`).** There's no guessing from the browser language, and search engines (no cookie) always get the page they asked for.
- Visiting `/ar...` remembers Arabic in the cookie `novira_lang` (one year, httpOnly, functional only).
- The "English" switch links to `?lang=en`, which stores `en` and redirects to the clean address.
- An English page that has an Arabic version, visited with Arabic remembered, redirects to the Arabic page.
- The matcher skips `api/`, `_next/`, files with an extension and the social preview image.

**Text.**
- `src/lib/i18n/index.ts` holds the `Lang` type, `ARABIC_PATHS` (the list grows each stage), the path helpers (`localizedHref`, `arabicPath`, `englishPath`, `leadsToEnglish`) and `defineMessages(en, ar)`.
- Each area keeps English and Arabic side by side in `src/lib/i18n/messages/*.ts`: `home.ts`, `plans.ts` (cards, comparison, FAQ, pound note) and `chrome.ts` (nav, footer, Arabic titles of the guide and field links). TypeScript refuses an Arabic block with a missing or extra key.
- The English strings were moved there verbatim. The components (`Hero`, `TierCard`, `PlanComparison`, `PlansFaq`, `EgpNote`/`EgpAmount`/`CardDeclinedNote`, `SiteNav`, `SiteFooter`) take `lang`, defaulting to English, so every other caller is unchanged.
- `messages.test.ts` fails on:
  - an empty Arabic string, a list of another length, or a function with other parameters;
  - Arabic text with no Arabic letters (an English line pasted by mistake);
  - the Arabic words for "guarantee", "qualified for", "your chances" or "on your behalf";
  - a guide or field page without an Arabic link title.

  It was checked against a deliberately broken translation.
- **Arabic wording:** Modern Standard Arabic with the Egyptian search terms from `docs/research/SEO-Keyword-Study.md` §3 (الأوسبيلدونغ next to التدريب المهني, المعادلة in the recognition guide's summary). Digits are Western (5, 300, 2026), as on most Egyptian sites. Prices read "5 يورو شهريًا" and "حوالي 300 جنيه مصري"; the rate date has its own Arabic constant, `EGP_RATE_DATE_AR`, in `tier-pricing.ts`. **The founder checks the Arabic before stage C makes it indexable.**

**Right-to-left styling.**
- Every left/right class in `src/` (42 files) became direction-neutral ones: `ms-`/`me-`, `ps-`/`pe-`, `inset-s-`/`inset-e-`, `text-start`/`text-end`, `border-e`. They're identical in English and mirror in Arabic.
- `globals.css` gained:
  - the Arabic font stack for `html[lang='ar']`;
  - letter-spacing off for Arabic text (`tracking-*` would pull joined letters apart);
  - a base-layer rule so `<th>` under a `text-start` element inherits it. Browsers centre header cells unless an ancestor sets an explicit alignment: `text-left` counted, `text-start` doesn't. The first comparison run caught this on the plan and guide tables.

**Verified 2026-12-15:**
- **English pixel comparison:** 16 pages × 375/1280 px against the screenshots taken before the change.
  - 27 of 32 views are identical.
  - Home: the new language switch in the nav, plus anti-aliasing only in the comparison table (same glyphs and positions).
  - `/account`: only the test account's email.
  - `/matches`: live map tiles.
- **`/ar` at 375 and 1280 px:** `lang="ar" dir="rtl"`, no horizontal overflow, nothing outside the viewport, axe clean (no findings at all), the Arabic font in use. Screenshots viewed.
- **Switch and cookie, both ways:**
  - Arabic remembered redirects `/` to `/ar`;
  - English-only pages stay English and show no switch;
  - `?lang=en` clears it back to the clean address;
  - an Arabic browser without the cookie still gets English;
  - `robots.txt`, the preview image and API routes are untouched by the proxy;
  - unknown addresses (also under `/ar`) give the branded 404 with status 404.
- **Tests:**
  - new `e2e/arabic.spec.ts`; Playwright 62/62 (phone and desktop);
  - Vitest 153/153;
  - `tsc` and ESLint clean;
  - legal checklist on the Arabic wording (programme fit only, Gold as help with completing and submitting, no promises).

**Open / tracked:**
- The founder checks the Arabic wording.
- `novira_lang` goes on the cookie list of the privacy notice (L2).
- `/ar/...` 404s are in English.
- The account-menu plan label (`EFFECTIVE_TIER_ICON_CONFIG`) and the messages drawer stay English until stage D.
- If a CDN ever caches the home page, its response depends on the cookie (`Vary: Cookie`, or keep it uncached as now).

## Stage B — assessment, result, sign-in and plan pages (2026-12-15)

**What a visitor sees.** The whole funnel up to signing in can be done in Arabic:
- `/ar/assessment`: all 14 steps, every question, option, help text, the occupation-field search (110 fields and 16 groups; Arabic or English search terms both find a field);
- `/ar/assessment/result`: the verdict, the path comparison, the requirement checklist, the language-path, recognition and career-outlook cards, plan and guide links, advice, documents, the matching-opportunities box and the sign-up box;
- `/ar/signin` and the 6-digit code form;
- `/ar/plans/tier-1`, `-2`, `-3`.

The language switch now appears on all of these, and the home page's "Start" and "Read more" links lead to them. All are `noindex` until stage C. After signing in the user lands on `/matches`, which stays English until stage D. `/auth/verify` (the emailed link) stays English as well: the link in the English email points there, and it only forwards to `/matches` or `/account`.

**How the text is organised.**
- `messages/assessment.ts`: `QUESTIONS_AR` and `STEPS_AR` hold the Arabic per question id and option value. `localizedQuestionDefinitions(lang)` returns the same definitions (ids, kinds, values, rules) with the text swapped, so the wizard's logic is untouched. Field options also carry their English name and group as search keywords.
- `messages/occupation-fields.ts`: the Arabic field and group names.
- `messages/result.ts`: the result page's own text (`RESULT_MESSAGES`, `COUNTS_MESSAGES`) and `ENGINE_TEXT_AR`. The rules engines (`assessment-verdict.ts`, `eligibility-check.ts`, `result-display.ts`, `origin-country-requirements.ts`) are **not changed**: their English sentences are looked up in `ENGINE_TEXT_AR` at display time (`translateEngineText`). The same lookup translates the fit label that `/matches/counts` sends from the backend.
- `messages/cards.ts`: the language-path, recognition and career-outlook cards. The data files keep their English, figures and sources; the Arabic is keyed by provider name or English sentence.
- `messages/signin.ts`, `messages/plan-pages.ts`, `messages/page-meta.ts`.
- Client components read the language from `LangProvider` (`lib/i18n/lang-context.tsx`, set by the `(ar)` layout). Components also rendered by server pages (the three cards, plan pages, `BackToMatchesLink`, `Tier3RequestCard`) take a `lang` prop instead, defaulting to English.
- The Arabic client pages (`result`, `signin`) re-export the English page. The plan pages moved into `components/plan-pages/` and are rendered by both addresses. `components/english-note.tsx` is the shared "(بالإنجليزية)" marker.

**Emails stay English.** On the Arabic result page, "Save & email me" still sends the English verdict, checklist, documents and advice. Only the link back points to `/ar/assessment/result`. The backend's own error messages are English, so the Arabic code form shows its own Arabic error instead.

**Gold request box.** On `/ar/plans/tier-3`, Arabic covers what a visitor without a case sees: the request box and the "Requested" status. Signing, payment and the other case states are signed-in screens and stay English until stage D.

**Tests.**
- `messages.test.ts` registers the new message blocks (completeness, Arabic letters, banned words).
- New `lib/i18n/arabic-data.test.ts`:
  - every question, option, help text, step, field and group has Arabic, and the Arabic definitions keep every id, value and kind;
  - **engine sweep:** the rules engines run over 4,000 seeded random answer sets, and every sentence they produce must have an `ENGINE_TEXT_AR` entry; a second pass fails on entries no engine produces any more. The one exception is the advice for the `language` factor, which is defined but used by no scorer today;
  - every provider, pay area, outlook group and outlook sentence of the cards has Arabic;
  - the banned-words check over all this data.
- `e2e/arabic.spec.ts` gained:
  - a full Arabic assessment, finding the field by an Arabic search, then the Arabic result. "Save & email me" is checked to send the English text and the `/ar` link back; signing in by code reaches `/matches` with the matching listing;
  - the sign-in and plan pages: right to left, no overflow, `noindex`, axe;
  - remembered Arabic redirects `/assessment`, `/plans/tier-2` and `/signin`, while English-only pages stay English.

**Arabic wording.** The verdict sentences use "مسار ..." ("the ... path") so the adjective agrees whatever the path name. "Strong fit" is "مناسب جدًا" ("looks like a strong fit"), never مؤهل ("qualified"). Gold is "نساعدك في إكمال طلبك وتقديمه" ("we help you complete and submit your application"). "No outcome is ever guaranteed" is worded without نضمن ("we guarantee"), which the test bans even when negated. Silver's "we don't submit anything on your behalf" uses بدلًا منك ("instead of you").

**Fixed on the way: prefetches no longer change the language.** Next prefetches linked pages in the background. Once `/ar` linked to other Arabic pages, a prefetch of an `/ar/...` link could land after a click on "English" and set the cookie back to Arabic; the browser suite caught it. `src/proxy.ts` now ignores prefetch requests (`next-router-prefetch`, `Purpose`/`Sec-Purpose: prefetch`) when remembering the language. `src/proxy.test.ts` covers it.

**Verified 2026-12-15:**
- **English unchanged**, compared against a build of the previous commit (`941cb24`) with identical settings, on the same test backend:
  - pixel comparison, 16 pages × 375/1280 px: 22 views identical. Assessment, sign-in and the three plan pages differ by the new language switch in the nav plus 30–420 anti-aliasing pixels further down (viewed side by side: no visible change). `/matches`: the same 57 map pixels as in stage A;
  - the visible text of `/`, `/assessment`, `/signin`, the three plan pages and `/matches`, and of the English result page for two profiles (welding/Ausbildung; nurse/University with all three cards), is identical line by line.
- **Arabic at 375 and 1280 px** (assessment, result with the nurse profile, sign-in, three plan pages): `dir="rtl"`, no horizontal overflow. The only elements outside the screen sit in the step strip and the plan comparison table, which scroll inside their own box, as in English. Screenshots viewed.
- **Tests:** Vitest 196/196 (29 files); Playwright 68/68 (phone and desktop), including the full Arabic run; `tsc` and ESLint clean.
- **Legal checklist on the Arabic wording:** programme fit only, no personal prediction; no new data collected; Gold described as help with completing and submitting, under a signed agreement; no outcome promised. The words for "guarantee", "qualified for", "your chances" and "on your behalf" are banned by test across all Arabic text and data.
- Test data cleaned: only the 10 personas left; no listings from the runs; servers and scripts removed.

**Open / tracked:**
- The founder checks the Arabic wording (all of stage A and B) before stage C makes it indexable.
- `/auth/verify`, `/matches` and every other signed-in page stay English until stage D. So do the Gold case states (signing, payment, status) and the backend's English error texts, which Arabic pages replace with their own.
- The test listings' titles are German/English by design (listings are never translated).

## Stage C — guides, /guides, the nursing page, hreflang and sitemap (2026-12-16)

**What a visitor sees.** In Arabic:
- the five guides `/ar/guides/ausbildung-from-egypt`, `german-level`, `study-from-egypt`, `recognition`, `fake-job-offers`;
- the `/ar/guides` index;
- `/ar/fields/nursing`.

Every link between Arabic pages now stays Arabic. On the result page the guide links no longer carry "(بالإنجليزية)". Pages still only in English (`/my-plan`, `/free-help`, `/offer-check`, `/interview-guide`, `/funding`, `/about`) keep the marker. The English guides, `/guides` and the nursing page gained the language switch.

**Still hidden from Google, behind one switch.** `ARABIC_INDEXABLE` in `lib/i18n/index.ts` is `false` until the founder has checked the Arabic. While it is off:
- every Arabic page is `noindex, follow`;
- no page carries hreflang links;
- the sitemap lists the English pages only, exactly as before.

Turning it on is a one-line change that does all three:
- `pageAlternates(path, lang)` gives every page with both versions `languages: { en, ar, x-default: en }`;
- `arabicRobots()` drops the `noindex`;
- `sitemapEntries()` (`lib/sitemap.ts`) adds the `/ar` pages, with both versions naming each other.

The result pages stay `noindex` in both languages, since they show one person's answers.

**How the text is organised.**
- **Articles:** the five guides are separate Arabic components (`components/guides-ar/*`), not one template with keys. They import every figure and source from the same modules as the English pages and use the same section ids. Running prose translates better as whole paragraphs than as sentence keys.
- **Shared pages:** `/guides` (`components/guides-index.tsx`) and the field pages (`components/field-page-view.tsx`) are shared by both addresses, like the plan pages.
- **Data maps:** sentences that come from data files get Arabic maps keyed like the data:
  - `FACTS_AR` (`messages/facts.ts`) for the fee rules, warning signs, embassy warnings, the Egyptian licence check and the nurse facts of `field-pages.ts`;
  - `LEVEL_RULES_AR` and `ENGLISH_SCORES_AR` for the German-level guide;
  - `FIELD_PAGES_AR` for each field page's intro, route titles and count line (`messages/guides.ts`).
- **Frame text:** `GUIDE_SHELL_MESSAGES`, `GUIDES_INDEX_MESSAGES` and `FIELD_PAGE_MESSAGES`. Page titles and descriptions reuse `ARABIC_LINK_TEXT`.
- **Not translated:** source names stay as the sources publish them, and German job titles stay German.
- **Breadcrumbs:** `breadcrumbJsonLd(path, title, 'ar')` names the steps in Arabic and points at the `/ar` addresses.

**English source names inside Arabic text.** A source link carries `dir="auto"`, so an English title keeps its own word order and its brackets stay in place. On Arabic pages the link, and the bracketed source after a fact, is one box (`rtl:inline-block`), so a long title never starts at the end of one line and goes on at the next. English pages are unchanged: text identical, at most anti-aliasing pixels.

**Fixed on the way: the language cookie and prefetches, properly this time.** Stage B's fix checked Next's `next-router-prefetch` header. Next strips its own Flight headers before the proxy runs (`node_modules/next/dist/docs/app/api-reference/file-conventions/proxy.md`, "RSC requests and rewrites"), so the check never matched Next's own prefetches. It only seemed to work while few `/ar` links existed. With the guides, the browser suite caught a prefetch of `/ar/signin` setting the cookie back to Arabic after a click on "English" (seen in the trace: the request carried the header, the response still set the cookie).

The proxy now remembers Arabic only on a page load: `Sec-Fetch-Dest: document`, a browser header that Next leaves alone. Prefetches and in-app data fetches send `empty`. Moving between the English and Arabic pages is always a full page load (separate root layouts), so nothing real is lost. A browser speculative prefetch (`Sec-Purpose: prefetch`) is ignored too. The switch tests ran 8× on phone and desktop: 48/48.

**Tests.**
- **New `lib/i18n/guides-ar.test.ts`:**
  - every fact the Arabic pages show has Arabic, no stale entries, and every figure of a fact appears in its Arabic;
  - every level rule, English score, field-page route and check date has Arabic;
  - banned words across the data maps and the five article files;
  - every guide, `/guides` and every field page is in `ARABIC_PATHS`, and every Arabic path has a route file;
  - `pageAlternates`/`arabicRobots` with the switch off and on, and the switch itself is off;
  - the sitemap off (as before) and on (alternates both ways, no result page);
  - Arabic breadcrumbs.
- **`messages.test.ts`** registers the three new message blocks.
- **`src/proxy.test.ts`:** page load vs. background fetch, as above.
- **`e2e/arabic.spec.ts`:**
  - each Arabic guide, `/ar/guides` and the nursing page is compared with its English page: the same section ids, the same set of figures, and no link to the English version of a page that has an Arabic one;
  - right to left, no overflow, axe, `noindex`, canonical to the `/ar` address and no hreflang;
  - remembered Arabic redirects the English guides and field page;
  - the result page's guide links are now Arabic.

**Verified 2026-12-16:**
- **English unchanged**, compared against a build of the stage B commit (`f7a85a8`), 15 pages × 375/1280 px, text, `<head>` metadata, JSON-LD, links and pixels:
  - home, assessment, sign-in, tier-3 plan page, `/funding` and `/about`: identical;
  - the five guides, `/guides` and the nursing page: identical text and metadata apart from the new "العربية" switch; 144–9,947 pixels, which is the switch plus anti-aliasing (viewed side by side);
  - the tier-1 and tier-2 plan pages differ only because the baseline worktree had no `.env.local` (no Stripe payment links, so "Payment isn't set up yet"); their metadata is identical and their code changed only in the metadata line;
  - `sitemap.xml` identical.
- **Arabic at 375 and 1280 px**, all seven pages: `dir="rtl"`, no overflow, screenshots viewed.
- **Tests:** Vitest 219/219 (30 files); Playwright 74/74 (phone and desktop); `tsc` and ESLint clean.
- **Legal checklist on the Arabic wording:**
  - the same facts and sources as the checked English pages; general rules only;
  - the authority decides recognition, and the free official advisers are named;
  - no outcome promised; the scam sign about "guaranteed" visas is worded without the banned roots;
  - no new data collected.
- Test data: 10 personas, 30 listings, none from these runs; servers, scripts and the baseline worktree removed.

**Open / tracked:**
- **The founder checks the Arabic** (stages A, B and C). Then `ARABIC_INDEXABLE = true`: one line, plus updating the test that pins it off and the e2e `noindex` checks.
- More field pages (after the Trends check) need a `FIELD_PAGES_AR` entry and their path in `ARABIC_PATHS`; the tests fail until both exist.
- Stage D: signed-in pages.

## Stage D1 — the matches page in Arabic (2026-12-16)

**What a signed-in user sees.** `/ar/matches` is the matches page in Arabic, for every tier and state:
- the match cards: path, fit label, the detail chips (pay, tuition, start, deadline, with Arabic month names), the "why this matches" reasons, the related-field note, dual study, the passed-start note, the ranking note;
- the status buttons, the reason picker, the status select and the status filter;
- the progress card and the suggestions card;
- the locked cards and the unlock line (Free), the trial and access banners, the upgrade options, the CV request and its states (Silver), a Gold request's status, the map title and tooltips;
- the empty, loading, not-signed-in and no-profile states.

Signing in from an Arabic page now lands on `/ar/matches` (the code form, the sign-in page, the result page's "view matches" and the plan pages' "back to matches" all use `localizedHref`). `/matches` is in `ARABIC_PATHS`, so with Arabic remembered `/matches` (for example after the email link's `/auth/verify`) redirects to `/ar/matches`, keeping `?section=`. The page stays `noindex` in both languages.

**No language field on the account (decided 2026-12-16, approved plan).** The `novira_lang` cookie is enough for the interface. A DB field is only needed once emails or automatic messages get Arabic.

**How the text is organised.**
- `messages/matches.ts`: `MATCHES_MESSAGES` (the page), `MATCH_STATUS_MESSAGES` (statuses, reasons, progress and suggestions chrome), `MATCH_BANNER_MESSAGES` (access, trial, upgrades, map), `TIER3_STATUS_MESSAGES` (a Gold request's status). Also `countAr()` for Arabic counted nouns (فرصة واحدة, فرصتان, 3–10 فرص, 11+ فرصة) and date helpers (`ar-EG-u-nu-latn`: Arabic months, Western digits).
- The components on the page read `useLang()` (client) or take `lang` (`AccessStatus`, `TrialStatus`); without either they stay English, so `/account` is unchanged until D2.
- `lib/match-status.ts` keeps its English exports (the admin pages use them); `matchStatusLabel` and `reasonLabel` take an optional `lang`.
- **Backend sentences, Arabic at display time** (`messages/match-reasons.ts`): the backend stays English (admin, logs and emails read it).
  - match reasons (`MatchingService.cs`): fixed sentences by text, the ones with values (levels, pay, start month, city) by pattern;
  - ranking notes (`MatchPreferenceRanker.cs`): by pattern;
  - suggestions (`MatchInsightsService.cs`): by the id's prefix (`visa:`, `documents:`, `cv:`, `field:`, `location:`, `language:`), the count from the id, the language suggestion's detail read from its body; link labels by text. An unknown suggestion stays wholly English rather than half translated.
- **Stays English:** listing texts (German/English as published), German state names on the map, the Gold agreement signing and payment steps (paid Gold isn't open at launch, and the agreement is an English document), the application-help offer's payment page, backend error messages.

**Tests.**
- **New `match-reasons.test.ts`** reads the three backend files: every `new MatchFactor(...)` label, expanded with sample values for each placeholder, must have Arabic (a new placeholder fails until it has a sample); the three ranking notes and their exact wording; every suggestion prefix and link label; the English each Arabic suggestion was written from (a reworded backend sentence fails here). Figures, levels and places are kept in the Arabic; banned words checked.
- **New `matches.test.ts`:** the English wording is exactly what the page said before the move; Arabic counts and dates.
- **`messages.test.ts`** registers the four new blocks (complete, written in Arabic, banned words).
- **`e2e/arabic.spec.ts`:** the Arabic assessment journey now ends on `/ar/matches`; Free after the trial (locked cards, Arabic tabs and reasons, upgrades, no English left, rtl, no overflow, axe); Silver (save and undo, hide with an Arabic reason, apply with an Arabic date, progress, CV request, the Arabic filter); remembered Arabic redirects `/matches?section=University`.

**Fixed on the way: listing text inside Arabic.** The first Arabic screenshots showed "[test] Ausbildung …" as "Ausbildung … [test]" and the description's full stop at the start: neutral characters at the edges of English or German text take the page's right-to-left direction. Real titles end in "(m/w/d)", so they would break the same way. Titles, providers, places and descriptions on the cards (and a Gold request's listing) are now wrapped in `<bdi>`, which keeps their own order without changing the alignment. English pages render the same.

**Verified 2026-12-16:**
- **English unchanged**, compared against a build of the stage C commit (`caa6e81`) with the same settings, on the same test backend and data, 16 pages × 375/1280 px, text and pixels:
  - home, assessment, sign-in (signed out and signed in), the three plan pages (also signed in), `/guides`, the nursing page, `/about`, `/account` (Free and Silver): identical text, 0 pixels different;
  - `/matches` (trial, Free after the trial, Silver with saved, hidden, applied, rejected and CV-requested matches and two suggestions): the text differs only by the new "العربية" switch; pixels: the switch, plus 1–11 anti-aliasing pixels on lines that used to be several text pieces (the trial line, "Part of Silver"), viewed side by side.
- **Arabic** `/ar/matches` at 375 and 1280 px for the same three users: screenshots viewed (cards, locked cards, upgrades, progress, suggestions, status line with an Arabic date, map).
- **Tests:** Vitest 279/279 (32 files); Playwright 80/80 (phone and desktop); `tsc` and ESLint clean. Removing one Arabic reason on purpose makes `match-reasons.test.ts` fail.
- **Legal checklist:** translations of the checked English only; reasons compare the profile with the listing's stated requirements ("يستوفي المستوى المطلوب"), never "you qualify" or a chance; the CV suggestion keeps "no guarantee" without the banned roots; Gold statuses describe the request, nothing done "on your behalf"; no new data collected, no new data sent anywhere.
- **Test data:** every run's users and listings deleted by the cleanup route, which fails when anything is left; the servers, the baseline worktree and the scripts removed.

**Open / tracked:**
- D2 (`/ar/account`) and D3 (`/auth/verify`, editing the assessment, interview practice, family share, account deletion), each its own commit.
- The founder checks the Arabic of the matches page together with stages A–C.


## Stage D2 — the account area in Arabic (2026-12-16)

**What a signed-in user sees.** `/ar/account` and its tabs `/ar/account/documents`, `/ar/account/messages` and `/ar/account/plan` are the account area in Arabic:
- the shell: title, tabs (with the documents badge and the new-message dot), the upgrade link, the pending-deletion banner, the access and trial banners, the not-signed-in and error states;
- **profile:** the matching questions (the stage B Arabic of the assessment; answers stay the English option values), the verified notes, the CV details (contact, photo, summary, experience, education, skills, hobbies), the save bar, the CV download, the submit section (Silver) or the upsell (Free/Bronze), the no-profile welcome, and the confirmations after a Stripe return;
- **documents:** upload form, waiting stages, review states, the corrected-version flow;
- **messages:** the panel (also the floating drawer on every Arabic page);
- **plan:** current plan card, payments with Arabic dates, invoice notice, upgrade options.

All four addresses are in `ARABIC_PATHS`, so with Arabic remembered the English addresses redirect to the Arabic pages. That includes Stripe's return to `/account?checkout_session=…` and the invoice route's `/account/plan?invoice=unavailable`. Every Arabic layout is `noindex`. `/account/delete`, `/account/confirm-delete`, `/auth/verify` and `/assessment/edit` stay English until D3 (`hasArabic` matches exact paths only).

**How the text is organised.** `messages/account.ts` holds:
- `ACCOUNT_MESSAGES`: the shell, profile-tab notices, checkout confirmations, plan card and payments;
- `DOCUMENTS_MESSAGES`, `MESSAGES_PANEL_MESSAGES`, `CV_DOWNLOAD_MESSAGES`, `PROFILE_MESSAGES` (the editor);
- `planName(tier, lang)`;
- `SUMMARY_REASONS_AR`: Arabic for the backend's three "can't generate a summary" reasons (`IntakeEndpoints.cs`), translated where shown; the backend and the client keep the English.

Two Arabic-only lines (empty in English):
- in the CV details, "write your CV details in English or German: employers and institutions in Germany read the CV";
- in the messages panel, "our automatic messages are in English for now; you can write to us in Arabic".

**Stays English:** the team's messages and their subjects (`MessageTemplates`), review notes, backend error messages, the CV content itself, the Gold agreement and payment steps. Text written by users or the team is marked `dir="auto"` or wrapped in `<bdi>` (document names, message bodies and subjects, a review note), so it keeps its own direction inside the Arabic page.

**Wording (legal checklist).**
- A document "Approved" by the team is "تمت الموافقة" / "وافقنا عليه", not "معتمد": "معتمد" can read as officially certified, which would blur it with recognition (Anerkennung). "معتمد" is kept only where the English says "certified" (a certified language proof).
- Plan summaries translate the checked English: Gold is "مساعدة كاملة في التقديم" (help applying), nothing done on the user's behalf.
- No outcome promised; no new data collected, nothing sent anywhere new.
- The document upload wording (AI first pass, a person decides) is translated as is; the consent-wording legal review (D-B) has to cover the Arabic too.

**Fixed on the way.**
- The message list scrolls but couldn't be reached by keyboard (axe `scrollable-region-focusable`, first seen by the Arabic test, which has enough messages to scroll). It is now focusable and named "Messages" / "الرسائل", on both languages.
- The floating contact button and the live "already seen" check compare the English path, so they also work on `/ar/account/messages`.
- Stage C wording: "(Bundesagentur für Arbeit)" in three Arabic sentences (footer, home, plan pages) wrapped across lines at 375 px, and in a right-to-left paragraph the two halves then sit at opposite line ends. It now uses non-breaking spaces, so the name stays on one line. English unchanged.

**Tests.**
- New `account.test.ts`:
  - reads `IntakeEndpoints.cs` and fails on a summary reason without Arabic;
  - the English wording (checkout confirmations, counts, amounts, labels) is what the pages said before;
  - plan names; the Arabic-only lines.
- `messages.test.ts` registers the five new blocks.
- `e2e/arabic.spec.ts`, five new tests:
  - profile (Arabic questions, the CV note, the Arabic summary reason, the save bar);
  - documents (upload, under review, needs another look, badge, the corrected-version flow);
  - messages (Arabic panel, the note, sending, no floating button);
  - plan (plan card, Arabic date, payments);
  - with Arabic remembered, the Stripe return and the invoice notice land on the Arabic pages with Arabic confirmations.

  Each test also checks for English leftovers, rtl, overflow and axe.

**Verified 2026-12-16:**
- **English unchanged**, compared against a build of the D1 commit (`0e337b6`) with the same settings, on the same test backend and data. Free (trial ended), Bronze and Silver users (Silver with a document under review, one needing another look, and a sent message): all four account tabs, the opened CV details, `/matches` and the home page, at 375 and 1280 px, text and pixels.
  - `/matches` and home: identical text, 0 pixels different.
  - Account tabs: the text differs only by the new "العربية" switch (the pages now have an Arabic version), plus "Unread" on the 375 px messages tabs, which came from the visit order (the current build was opened first and marked the messages read).
  - Pixels: the switch, plus 9–62 anti-aliasing pixels on lines that used to be two text pieces ("CV status: Not started", "Access runs until …"), viewed side by side.
- **Arabic:** all four tabs and the opened CV details at 375 and 1280 px for a Silver user with documents and messages; screenshots viewed. The payment line's order (date · amount) was measured in a browser, not judged by eye: right to left as intended.
- **Tests:** Vitest 296/296 (33 files), Playwright 90/90 (phone and desktop), `tsc` and ESLint clean.
- **Test data:** every run's users and listings deleted by the cleanup route, which fails when anything is left; the servers (stopped by PID), the baseline worktree and the scripts removed.

**Open / tracked:**
- D3: `/auth/verify`, editing the assessment, interview practice, family share, account deletion.
- **Found, not fixed (both languages):** the save bar's green "Saved" state is white text on emerald-500, about 2.5:1 contrast (WCAG AA needs 4.5:1). It shows for 2.5 seconds after a save. A one-class fix (emerald-600 or darker), left for its own small change. **Fixed 2026-12-21:** emerald-700 (5.36:1, measured in the browser); the amber "blocked" state had the same problem (2.13:1) and is now amber-700 (5.03:1).
- The founder checks the Arabic of the account area together with stages A–D1.

## Stage D3a — sign-in link, editing answers, account deletion and interview practice (2026-12-16)

**What changed.** Five more pages have Arabic versions, all `noindex`, all in `ARABIC_PATHS` (so with Arabic remembered the English addresses redirect, keeping the query):
- `/ar/auth/verify`: the email-link page. With Arabic remembered the English link in the email lands here, signs in and goes on to `/ar/matches` or `/ar/account`; a used or expired link shows the Arabic error.
- `/ar/assessment/edit`: editing the assessment answers (the stage B wizard), back to `/ar/account?updated=1`.
- `/ar/account/delete` and `/ar/account/confirm-delete`: the deletion request with the 7-day cooling-off, the optional reason, and the confirm form (Arabic date). The reason sent to the backend stays the English value (`DELETION_REASON_VALUES`); only the labels are translated. An Arabic-only line says the confirmation email comes in English.
- `/ar/interview-practice`: the page, the locked view (Free), the example and the practice form (Silver).
  - The German questions, the answers and the "smoother version" stay German: the interview is in German. Each German question shows its Arabic meaning (and the tip in Arabic) under it (`INTERVIEW_QUESTIONS_AR`, keyed by question id).
  - The AI feedback stays English for now; an Arabic-only note says so.
  - German text is isolated in `<bdi lang="de">` inside lines that keep the page direction, so in Arabic it lines up on the right with the Arabic around it and its punctuation stays at its end. (`text-align: match-parent` was tried first: Chrome computes it as the element's own `start`, so it did nothing.)

The English server page of interview practice became a shared `InterviewPracticePage({ lang })` component; the client pages are re-exported by the Arabic routes as before. New texts: `messages/account.ts` (`AUTH_VERIFY_MESSAGES`, `ASSESSMENT_EDIT_MESSAGES`, `DELETE_ACCOUNT_MESSAGES`), new `messages/interview-practice.ts`; titles in `page-meta.ts`.

**Stays English:** the emails (sign-in, deletion confirmation), the AI feedback, the German interview content, backend error messages.

**Wording (legal checklist).**
- The Arabic feedback note keeps the English point: practice feedback on this answer only, saying nothing about whether a company will offer a place. No outcome claims, no scores (only the count of answers left).
- The Arabic data notice says what the English says: the answer goes to the AI provider (Anthropic, USA), NOVIRA keeps neither answer nor feedback, please leave out health, religion and other private details. No new data, nothing sent anywhere new. The consent review (D-B) has to cover this Arabic too.
- "المحتوى" for "content" (the banned-words test caught "المضمون", which contains "مضمون", guaranteed).

**Fixed on the way.**
- The nav language switch now carries the current query over when clicked (e.g. the deletion `?token=`), on both languages.
- The confirm-delete email field had a label not tied to its input; now `htmlFor`/`id` (both languages).
- Stage B wording: "4 دقيقة" (time left in the assessment) was wrong Arabic; `minutes(n)` now follows Arabic number agreement (دقيقة واحدة, دقيقتان, 3–10 دقائق, 11+ دقيقة), with a test.

**Tests.**
- New `interview-practice.test.ts`: every question has Arabic, and a tip where the English has one; the English counter text; the Arabic notice.
- `account.test.ts`: the English deletion labels equal the values sent, the Arabic has as many, the email note is Arabic-only.
- `messages.test.ts` registers the four new blocks, plus the minutes test.
- `e2e/arabic.spec.ts`, four new tests (with `requestSignInLink` in `e2e/support/api.ts`):
  - with Arabic remembered, the email link signs in to `/ar/matches`; reused, it shows the Arabic error;
  - `/ar/assessment/edit` (rtl, noindex, axe);
  - deletion in Arabic: reason, send, the email note, the English link from the email opens `/ar/account/confirm-delete?token=…`, the language switch keeps the token, confirm, Arabic date, then signed out (401);
  - interview practice: Silver (the note, Arabic meanings, the notice, 10 → 9 answers left after a submit with the stand-in feedback), Free (Arabic locked view).

**Verified 2026-12-16:**
- **English unchanged**, against a build of the D2 commit (`452ce12`) on the same test backend and data: 11 pages (sign-in link without and with a bad token, edit, delete, confirm without and with a token, practice for Silver, Free and signed-out, `/account`, home) at 375 and 1280 px.
  - `/account` and home: identical, 0 pixels.
  - The D3a pages: the text differs only by the new "العربية" switch; pixels only in the switch area, plus 39 anti-aliasing pixels on the "N of 10 answers left" line (now one text piece), viewed side by side.
  - Re-run after the alignment change: same result.
- **Arabic:** the six D3a views at 375 and 1280 px, screenshots viewed.
- **Tests:** Vitest 310/310 (34 files), Playwright 98/98 (phone and desktop) and again 48/48 for the Arabic and Silver files after the alignment change, `tsc` and ESLint clean.
- **Test data:** all test users deleted (10 seeded personas left, 0 test users); servers stopped by PID; the baseline worktree and the scripts removed. No paid AI call (stand-ins on).

**Open / tracked:**
- D3b: `/ar/my-plan` (steps, costs and embassy fees translated from the checked English, a test that numbers and links match, the calendar file follows the page language) and the family share (`/ar/family/<token>` with a language switch, same token, no DB change).
- `/assessment/edit` has no link pointing to it (both languages); reached only by address. **Fixed 2026-12-21:** linked from the "Matching profile" section on `/account` and `/ar/account` ("Or go through the questions again, step by step").
- The founder checks the Arabic of D3a together with stages A–D2.

## Stage D3b — my plan and the family share in Arabic (2026-12-16)

**What changed.**
- `/ar/my-plan` ("خطتي"): the whole plan in Arabic, for every path and choice: the steps with their dates, the Bronze checklist, the official fees, the lines the user prices, the total, the "money the embassy asks you to show" box, the share box. `noindex` like the English page.
- **Text from the checked English, same facts:** `lib/my-plan.ts` still builds the steps and costs in English from `docs/research/My-Plan-Study.md`. `messages/my-plan.ts` holds the Arabic per step id (`PLAN_STEPS_AR`) and per cost line (`FIXED_COSTS_AR`, `ENTERED_COSTS_AR`), wording taken from the stage C guides where they say the same thing, every amount from the same constants. `localizePlan()` / `localizeFixedCosts()` / `localizeEnteredCosts()` swap only the text and keep dates, amounts and sources.
- **The calendar file** follows the page: steps in Arabic, "ابدأ" / "آخر موعد للانتهاء" instead of "Start" / "Done by now" (`planToIcs(steps, now, lang)`). Months in Arabic with Latin digits (`monthLabel(m, lang)`, `ar-EG-u-nu-latn`).
- **Family share:** a link made on the Arabic plan is `/ar/family/<token>` (same token, no DB change; `familyLinkUrl(origin, token, lang)`), with an Arabic-only line saying the link opens in Arabic and can be switched to English. `/ar/family/<token>` is the Arabic family page: same backend call, rate limit, `noindex, nofollow` and `no-referrer`; print follows the page (right to left). The language switch works both ways on the same token.
- **The first dynamic address:** `ARABIC_PREFIXES = ['/family/']` next to `ARABIC_PATHS`; `hasArabic()` checks both, and the proxy now uses `hasArabic()`, so with Arabic remembered `/family/<token>` redirects to `/ar/family/<token>`. Prefixes never go into the sitemap.
- Both pages became shared components (`MyPlanPage`, `FamilyPage`) used by the English and Arabic routes; the guides' "(بالإنجليزية)" note after "خطتي" disappears by itself now that `/my-plan` has an Arabic version.

**Stays as published:** source names (English or German titles, isolated with the guides' `GuideSourceLink`). The month field shows the browser's own language (a native date control).

**Display details found on the screenshots.**
- A range like "70–430 يورو" shows reversed ("430–70") in a right-to-left line: the bidi rules treat a dash between Latin digits as right-to-left (measured in a browser). The plan's amount column wraps the numbers in a left-to-right isolate (U+2066…U+2069), so it shows "70–430 يورو"; the flight hint says it in words ("بين 120 و250 يورو"). Earlier stages write ranges with a plain dash ("2–5 سنوات", "5,000–12,000 يورو", "بعد 6–12 شهرًا", the interview tip's "2–3 دقائق"), which an Arabic reader meets low number first, reading right to left. Left as they are for F's check: one convention for the whole site is F's call.
- On the family page at 375 px, a long source name in brackets left "(" and ")" on lines of their own; in Arabic the fee's source now sits on its own small line under the fee name, without brackets (English unchanged).
- The family intro needed the preposition joined to the path name ("للأوسبيلدونغ", "للدراسة الجامعية").

**Wording (legal checklist).**
- Steps say what the embassy and the rules ask for; the disclaimer says the plan is not advice for one's own case and says nothing about one's acceptance. The family page's path-fit rows use the result page's Arabic word labels (no numbers), with "not a decision by any school, employer or authority".
- The share box's four consent lines translate the English exactly (what the link shows, never name/email/phone/documents, anyone with the link can open it, 90 days, turn off at any time). No new data, nothing sent anywhere new; only the address of the link differs.
- "أعلى شهادة حصلت عليها" (not "أعلى مؤهل لدي", which the banned-words test reads as "مؤهل لـ", qualified for). Neutral Arabic where English says "they" ("من الاختيارات التي أُدخلت فيها", "الملف الشخصي", "اطلب ممن شاركه").

**Tests.**
- New `messages/my-plan.test.ts`: builds every plan variant (2 paths × 3 German levels × school certificate yes/no × 3 fields) and checks each step: Arabic exists for every id buildPlan can produce, same dates, same sources, same number of detail lines, the same numbers as the English in title, summary and each line, and no banned words; the same for every fee line (4 document/application counts) and every priced line; amounts, Arabic weeks, Arabic months, the Arabic calendar file, the Arabic family link and `hasArabic` for the prefix.
- `messages.test.ts` registers the five new blocks.
- `e2e/arabic.spec.ts`, two new tests:
  - signed out: Arabic steps, fees, sign-in link to `/ar/signin`, no checklist (Bronze), switching to university, a priced line and the total, no English leftovers;
  - signed in (trial): the Arabic checklist, the downloaded calendar file in Arabic, an `/ar/family/` link; the relative's view in Arabic (no email, `noindex`, `no-referrer`, print button), the switch to the English page on the same token, Arabic remembered redirecting `/family/<token>`, and the Arabic "not available" page once turned off. rtl, overflow and axe on each.

**Verified 2026-12-16:**
- **English unchanged**, against a build of the D3a commit (`ed1152e`) on the same test backend and data: `/my-plan` signed out (Ausbildung, and a saved university plan with priced lines and the lessons estimate), signed in on trial and Free after the trial; the family page for an Ausbildung and a university link and the unavailable state; home. At 375 and 1280 px: the text identical apart from the new "العربية" switch (home identical); pixels only in the switch area plus anti-aliasing spots on lines that became one text piece, viewed side by side. Re-run after the last fixes: same.
- **Arabic:** the same pages at 375 and 1280 px, screenshots viewed; the order of the numbers in the ranges measured on the live page.
- **Tests:** Vitest 366/366 (35 files), Playwright 102/102 (phone and desktop), `tsc` and ESLint clean.
- **Test data:** test users deleted after every run (cleanup fails when anything is left); a final count shows the 10 seeded personas and 0 test users. Servers stopped by PID, the baseline worktree and the scripts removed. No paid AI call.

**Open / tracked:**
- F checks the Arabic of stages A–D3b, including the range convention above; then `ARABIC_INDEXABLE = true`.
- The family-link privacy wording (H7) and the consent review (D-B) should cover the Arabic.
- `/assessment/edit` still has no link pointing to it (both languages). **Fixed 2026-12-21:** linked from the "Matching profile" section on `/account` and `/ar/account` ("Or go through the questions again, step by step").

**Found 2026-12-21, not fixed:** on `/ar/account` the phone number field shows a typed number reversed ("4567 123 100 20+"): the input has no `dir="ltr"`, unlike the email fields. **Fixed the same day:** the field is now `type="tel" dir="ltr"` (like the email fields) with `autoComplete="tel"` and an accessible name; checked at 375 and 1280 px in both languages.

## Language menu (2026-12-23)

**Why:** UI/UX peers study (`docs/engineering/studies/UI-UX-Peers-Study.md` §2), item 4, approved 2026-12-23. A two-way "العربية" / "English" link doesn't grow to German.

**What changed:**
- `LanguageSwitch` in `site-nav.tsx` is now a globe button with the current language ("English ▾", accessible name "Language: English" / "اللغة: العربية") that opens a list (a disclosure, not an ARIA menu: the items are links). Each language is named in its own language with `lang` and `hrefLang`; the current one is marked (`aria-current`, a tick) and isn't a link. Escape and an outside click close it. Hidden when the page exists in one language only, as before. The page's query (`?token=`, `?section=`) is still carried over on click.
- `LANGUAGES` and `languageVersions(pathname)` in `lib/i18n` (tested in `language-versions.test.ts`). German later: one entry in `LANGUAGES`, plus `Lang` and the address helpers.
- `NAV_MESSAGES.otherLanguage*` replaced by `language` ("Language" / "اللغة").

**Verified 2026-12-23:** Vitest i18n 232; full Playwright suite 113/114, the one failure an item-3 Arabic check that counted locked matches while parallel tests share the field (fixed in the same commit, passes 4/4 repeated); the language test checks names, `hreflang`/`lang`, the marked current language, Escape and focus, axe, both directions and the remembered cookie; deletion-link and family-link switches keep their tokens.
