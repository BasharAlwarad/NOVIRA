import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { FIELD_PAGES, FIELD_PAGES_CHECKED, FIELD_PAGE_LINKS } from '@/lib/field-pages';
import { EGYPT_LICENCE_CHECK, EMBASSY_WARNINGS, FEE_RULES, FREE_HELP_CHECKED, WARNING_SIGNS } from '@/lib/free-help';
import { ENGLISH_SCORES, GERMAN_LEVEL_CHECKED, LEVEL_RULES } from '@/lib/guide-german-level';
import { GUIDES, GUIDES_INDEX } from '@/lib/guides';
import { ARABIC_INDEXABLE, ARABIC_PATHS, arabicPath, arabicRobots, pageAlternates } from '@/lib/i18n';
import { CHECKED_AR } from '@/lib/i18n/messages/cards';
import { FACTS_AR } from '@/lib/i18n/messages/facts';
import { ENGLISH_SCORES_AR, FIELD_PAGES_AR, LEVEL_RULES_AR } from '@/lib/i18n/messages/guides';
import { MY_PLAN_CHECKED } from '@/lib/my-plan';
import { RECOGNITION_CHECKED } from '@/lib/recognition';
import { sitemapEntries } from '@/lib/sitemap';
import { SITE_URL, absoluteUrl, breadcrumbJsonLd } from '@/lib/structured-data';

// §1.7 stage C: the Arabic guides, /ar/guides and the Arabic field pages.
// The data checks here; the pages themselves (same section ids and figures
// as English, rtl, no overflow) in e2e/arabic.spec.ts.

const ARABIC = /[؀-ۿ]/;
const BANNED = [/نضمن|يضمن|مضمون/, /مؤهل ل/, /فرصتك|فرص قبولك|نسبة نجاح/, /نيابة عنك/];
const SRC = join(process.cwd(), 'src');
const ARTICLES = join(SRC, 'components', 'guides-ar');

describe('Arabic guide data', () => {
  it('every sourced fact the Arabic pages show has Arabic', () => {
    const facts = [
      ...FEE_RULES,
      ...WARNING_SIGNS,
      ...EMBASSY_WARNINGS,
      EGYPT_LICENCE_CHECK,
      ...FIELD_PAGES.flatMap((p) => p.routes.flatMap((r) => r.facts)),
    ];
    expect(facts.filter((f) => !FACTS_AR[f.text]).map((f) => f.text)).toEqual([]);
  });

  it('has no Arabic for a fact that no longer exists', () => {
    const english = new Set(
      [
        ...FEE_RULES,
        ...WARNING_SIGNS,
        ...EMBASSY_WARNINGS,
        EGYPT_LICENCE_CHECK,
        ...FIELD_PAGES.flatMap((p) => p.routes.flatMap((r) => r.facts)),
      ].map((f) => f.text),
    );
    expect(Object.keys(FACTS_AR).filter((k) => !english.has(k))).toEqual([]);
  });

  it('keeps every figure of a fact in its Arabic', () => {
    for (const [english, arabic] of Object.entries(FACTS_AR)) {
      const figures = english.match(/\d[\d,.]*/g) ?? [];
      for (const figure of figures) expect(arabic, english).toContain(figure.replace(/[.,]$/, ''));
    }
  });

  it('every "who asks for which level" rule and English score has Arabic', () => {
    expect(LEVEL_RULES.filter((r) => !LEVEL_RULES_AR[r.id]).map((r) => r.id)).toEqual([]);
    expect(Object.keys(LEVEL_RULES_AR).filter((id) => !LEVEL_RULES.some((r) => r.id === id))).toEqual([]);
    expect(ENGLISH_SCORES.filter((s) => !ENGLISH_SCORES_AR[s.test]).map((s) => s.test)).toEqual([]);
  });

  it('every field page has its Arabic intro, route titles and count line', () => {
    for (const page of FIELD_PAGES) {
      const ar = FIELD_PAGES_AR[page.slug];
      expect(ar, page.slug).toBeDefined();
      expect(page.routes.filter((r) => !ar.routes[r.id]).map((r) => r.id)).toEqual([]);
      expect(ar.countLine(1)).toMatch(ARABIC);
      expect(ar.countLine(12)).toContain('12');
    }
  });

  it('every check date the guides show has Arabic', () => {
    for (const date of [MY_PLAN_CHECKED, GERMAN_LEVEL_CHECKED, RECOGNITION_CHECKED, FREE_HELP_CHECKED, FIELD_PAGES_CHECKED]) {
      expect(CHECKED_AR[date], date).toBeDefined();
    }
  });

  it('never promises an outcome or says "you qualify", in the data or the articles', () => {
    const articles = readdirSync(ARTICLES).map((f) => readFileSync(join(ARTICLES, f), 'utf8'));
    const texts = [
      ...Object.values(FACTS_AR),
      ...Object.values(LEVEL_RULES_AR).flatMap((r) => [r.who, r.level, r.note]),
      ...Object.values(ENGLISH_SCORES_AR),
      ...Object.values(FIELD_PAGES_AR).flatMap((p) => [p.intro, ...Object.values(p.routes), p.countLine(3)]),
      ...articles,
    ];
    for (const pattern of BANNED) expect(texts.filter((t) => pattern.test(t))).toEqual([]);
  });
});

describe('Arabic pages', () => {
  it('every guide, the guides page and every field page has an Arabic version', () => {
    for (const path of [GUIDES_INDEX.path, ...GUIDES.map((g) => g.path), ...FIELD_PAGE_LINKS.map((f) => f.path)]) {
      expect(ARABIC_PATHS, path).toContain(path);
    }
  });

  it('every path in ARABIC_PATHS has a page under app/(ar)/ar', () => {
    const route = (path: string) => {
      const dir = join(SRC, 'app', '(ar)', 'ar', ...path.split('/').filter(Boolean));
      const field = path.match(/^\/fields\/[^/]+$/) ? join(SRC, 'app', '(ar)', 'ar', 'fields', '[field]') : null;
      return [dir, field].filter((d): d is string => d !== null);
    };
    const missing = ARABIC_PATHS.filter(
      (path) => !route(path).some((d) => existsSync(join(d, 'page.tsx'))),
    );
    expect(missing).toEqual([]);
  });
});

describe('hreflang and indexing switch', () => {
  it('is off until the founder has checked the Arabic', () => {
    expect(ARABIC_INDEXABLE).toBe(false);
  });

  it('while off: canonical only, Arabic pages noindex', () => {
    expect(pageAlternates('/guides/recognition', 'en', false)).toEqual({ canonical: '/guides/recognition' });
    expect(pageAlternates('/guides/recognition', 'ar', false)).toEqual({ canonical: '/ar/guides/recognition' });
    expect(arabicRobots(false)).toEqual({ index: false, follow: true });
  });

  it('when on: both languages link to each other, English is the default', () => {
    const languages = { en: '/guides/recognition', ar: '/ar/guides/recognition', 'x-default': '/guides/recognition' };
    expect(pageAlternates('/guides/recognition', 'en', true)).toEqual({ canonical: '/guides/recognition', languages });
    expect(pageAlternates('/guides/recognition', 'ar', true)).toEqual({ canonical: '/ar/guides/recognition', languages });
    expect(pageAlternates('/', 'ar', true)).toMatchObject({ canonical: '/ar', languages: { en: '/', ar: '/ar' } });
    expect(arabicRobots(true)).toBeUndefined();
  });

  it('an English-only page never gets hreflang links', () => {
    expect(pageAlternates('/funding', 'en', true)).toEqual({ canonical: '/funding' });
  });
});

describe('sitemap', () => {
  const url = (path: string) => (path === '/' ? SITE_URL : `${SITE_URL}${path}`);

  it('while off: English pages only, as before', () => {
    const entries = sitemapEntries(false);
    expect(entries.some((e) => e.url.includes('/ar'))).toBe(false);
    expect(entries.every((e) => e.alternates === undefined)).toBe(true);
    expect(entries.find((e) => e.url === url('/'))?.priority).toBe(1);
  });

  it('when on: every Arabic page is listed, both versions naming each other', () => {
    const entries = sitemapEntries(true);
    for (const path of ARABIC_PATHS.filter((p) => entries.some((e) => e.url === url(p)))) {
      const languages = { en: url(path), ar: url(arabicPath(path)) };
      expect(entries.find((e) => e.url === url(path))?.alternates, path).toEqual({ languages });
      expect(entries.find((e) => e.url === url(arabicPath(path)))?.alternates, path).toEqual({ languages });
    }
    expect(entries.find((e) => e.url === url('/funding'))?.alternates).toBeUndefined();
    expect(entries.some((e) => e.url.endsWith('/ar/assessment/result'))).toBe(false);
  });
});

describe('Arabic breadcrumbs', () => {
  it('names the steps in Arabic and points at the Arabic pages', () => {
    const items = breadcrumbJsonLd('/guides/recognition', 'الاعتراف', 'ar').itemListElement as { name: string; item: string }[];
    expect(items).toEqual([
      expect.objectContaining({ name: 'NOVIRA', item: absoluteUrl('/ar') }),
      expect.objectContaining({ name: 'الأدلة', item: absoluteUrl('/ar/guides') }),
      expect.objectContaining({ name: 'الاعتراف', item: absoluteUrl('/ar/guides/recognition') }),
    ]);
  });
});
