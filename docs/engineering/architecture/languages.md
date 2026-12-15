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
