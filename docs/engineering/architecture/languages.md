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
