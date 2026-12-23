// Languages (MVP plan §1.7, 2026-12-15). English stays at the current
// addresses; Arabic lives under /ar/... (route group app/(ar)/ar, its own
// root layout with lang="ar" dir="rtl"). Only pages listed in ARABIC_PATHS
// have an Arabic version so far; every other link from an Arabic page goes
// to the English page, marked "(English)".
//
// Text: each area keeps its English and Arabic wording side by side in
// lib/i18n/messages/*.ts, built with defineMessages(): TypeScript refuses an
// Arabic block with a missing or extra key, and messages.test.ts fails on
// an empty string or a list of a different length.

export type Lang = 'en' | 'ar';

export const LANG_COOKIE = 'novira_lang';

// One switch for search engines (stage C). Off: every Arabic page is
// noindex, no page links its other-language version (hreflang), and the
// sitemap lists English only. On (after the founder has checked the Arabic
// wording): all three at once. Read through pageAlternates() and
// arabicRobots() below, never directly in a page.
export const ARABIC_INDEXABLE = false;

// English paths that have an Arabic version. Grows stage by stage
// (stage A: the home page).
export const ARABIC_PATHS: readonly string[] = [
  '/',
  '/assessment',
  '/assessment/result',
  '/signin',
  '/plans/tier-1',
  '/plans/tier-2',
  '/plans/tier-3',
  '/guides/ausbildung-from-egypt',
  '/guides/german-level',
  '/guides/study-from-egypt',
  '/guides/recognition',
  '/guides/fake-job-offers',
  '/guides',
  '/fields/nursing',
  // Stage D: signed-in pages (never indexed; the layouts say noindex).
  '/matches',
  '/account',
  '/account/documents',
  '/account/messages',
  '/account/plan',
  '/auth/verify',
  '/assessment/edit',
  '/account/delete',
  '/account/confirm-delete',
  '/interview-practice',
  '/my-plan',
];

// Dynamic addresses with an Arabic version: every path under the prefix
// (stage D3b: /family/<token> -> /ar/family/<token>, same token). Never in
// the sitemap; their pages are noindex.
export const ARABIC_PREFIXES: readonly string[] = ['/family/'];

export function hasArabic(path: string): boolean {
  const clean = stripHash(path);
  return (
    ARABIC_PATHS.includes(clean) ||
    ARABIC_PREFIXES.some((prefix) => clean.startsWith(prefix) && clean.length > prefix.length)
  );
}

// Every language of the site, each named in its own language (UI/UX peers
// study, 2026-12-23: the language menu). German: add it here, to Lang and
// to the address helpers when its pages exist.
export const LANGUAGES: readonly { lang: Lang; name: string }[] = [
  { lang: 'en', name: 'English' },
  { lang: 'ar', name: 'العربية' },
];

// The languages a page exists in, with the address of each version, for the
// language menu. Going to English adds ?lang=en (src/proxy.ts turns it into
// the language cookie). A page with only one version gets a list of one.
export function languageVersions(pathname: string): { lang: Lang; name: string; href: string }[] {
  const english = englishPath(pathname);
  return LANGUAGES.filter(({ lang }) => lang === 'en' || hasArabic(english)).map(({ lang, name }) => ({
    lang,
    name,
    href: lang === 'en' ? `${english}?lang=en` : arabicPath(english),
  }));
}

// The Arabic address of an English path, e.g. '/' -> '/ar', '/guides' -> '/ar/guides'.
export function arabicPath(path: string): string {
  return path === '/' ? '/ar' : `/ar${path}`;
}

// The English address of an Arabic path: '/ar' -> '/', '/ar/guides' -> '/guides'.
export function englishPath(path: string): string {
  if (path === '/ar') return '/';
  return path.startsWith('/ar/') ? path.slice(3) : path;
}

export function isArabicPath(path: string): boolean {
  return path === '/ar' || path.startsWith('/ar/');
}

// Where a link on a page in `lang` should go: the Arabic page when there is
// one, otherwise the English one. Keeps any #hash ('/#services' -> '/ar#services').
export function localizedHref(path: string, lang: Lang): string {
  if (lang === 'en' || !hasArabic(path)) return path;
  const hashIndex = path.indexOf('#');
  const hash = hashIndex >= 0 ? path.slice(hashIndex) : '';
  return arabicPath(stripHash(path)) + hash;
}

// True when a link from an Arabic page lands on an English-only page (shown
// with an "(English)" note so nobody is surprised).
export function leadsToEnglish(path: string, lang: Lang): boolean {
  return lang === 'ar' && !hasArabic(path);
}

function stripHash(path: string): string {
  const hashIndex = path.indexOf('#');
  return hashIndex >= 0 ? path.slice(0, hashIndex) || '/' : path;
}

// The Arabic block must have exactly the English block's shape: same keys,
// strings for strings, functions with the same parameters for functions.
export type Translation<T> = T extends string
  ? string
  : T extends (...args: infer A) => string
    ? (...args: A) => string
    : T extends readonly (infer U)[]
      ? readonly Translation<U>[]
      : { readonly [K in keyof T]: Translation<T[K]> };

export type Messages<T> = { readonly en: Translation<T>; readonly ar: Translation<T> };

export function defineMessages<T>(en: T, ar: Translation<T>): Messages<T> {
  return { en: en as Translation<T>, ar };
}

// metadata.alternates for a page in either language: its own canonical
// address, plus hreflang links to both versions once ARABIC_INDEXABLE is on.
// `path` is always the English path.
export function pageAlternates(path: string, lang: Lang, indexable: boolean = ARABIC_INDEXABLE) {
  const canonical = lang === 'ar' ? arabicPath(path) : path;
  if (!indexable || !hasArabic(path)) return { canonical };
  return { canonical, languages: { en: path, ar: arabicPath(path), 'x-default': path } };
}

// metadata.robots for an Arabic page: noindex until ARABIC_INDEXABLE is on.
export function arabicRobots(indexable: boolean = ARABIC_INDEXABLE) {
  return indexable ? undefined : { index: false, follow: true };
}
