import type { MetadataRoute } from 'next';
import { FIELD_PAGE_LINKS } from '@/lib/field-pages';
import { GUIDES, GUIDES_INDEX } from '@/lib/guides';
import { ARABIC_INDEXABLE, arabicPath, hasArabic } from '@/lib/i18n';
import { SITE_URL } from '@/lib/structured-data';

// The public pages a visitor can reach without signing in (English paths).
export const SITEMAP_PATHS = [
  '/',
  '/assessment',
  '/plans/tier-1',
  '/plans/tier-2',
  '/plans/tier-3',
  '/free-help',
  '/offer-check',
  '/funding',
  '/interview-guide',
  '/about',
  '/signin',
  GUIDES_INDEX.path,
  ...GUIDES.map((g) => g.path),
  ...FIELD_PAGE_LINKS.map((f) => f.path),
];

const url = (path: string) => (path === '/' ? SITE_URL : `${SITE_URL}${path}`);

// English pages only until ARABIC_INDEXABLE is on (§1.7 stage C); then also
// the Arabic pages, and both versions of a page list each other as
// alternates (Google's sitemap form of hreflang).
export function sitemapEntries(indexable: boolean = ARABIC_INDEXABLE): MetadataRoute.Sitemap {
  return SITEMAP_PATHS.flatMap((path) => {
    const base = { changeFrequency: 'monthly' as const, priority: path === '/' ? 1 : 0.7 };
    if (!indexable || !hasArabic(path)) return [{ url: url(path), ...base }];
    const alternates = { languages: { en: url(path), ar: url(arabicPath(path)) } };
    return [
      { url: url(path), ...base, alternates },
      { url: url(arabicPath(path)), ...base, alternates },
    ];
  });
}
