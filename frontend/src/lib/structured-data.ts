// Structured data (JSON-LD) for search engines (MVP plan §1.6 item 5).
// Only types Google still supports: Organization (home page) and
// BreadcrumbList (guides and field pages). No FAQPage: Google stopped
// showing FAQ results on 2026-05-07. No JobPosting: the listings belong to
// the Bundesagentur.
import { CONTACT_EMAIL } from '@/lib/about';
import { GUIDES_INDEX } from '@/lib/guides';
import { arabicPath, type Lang } from '@/lib/i18n';
import { GUIDE_SHELL_MESSAGES } from '@/lib/i18n/messages/guides';

// The public site address — set NEXT_PUBLIC_SITE_URL once the real domain
// exists (pre-deployment checklist). Canonical URLs, the sitemap, robots.txt
// and this markup all read it from here.
export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000';

export const SITE_DESCRIPTION =
  'Find your path to Germany from Egypt and the Middle East: a free assessment, real Ausbildung and university matches from official sources, and help with your application.';

export const absoluteUrl = (path: string) => `${SITE_URL.replace(/\/$/, '')}${path === '/' ? '' : path}`;

type JsonLd = Record<string, unknown>;

// No logo (the logo is text, there is no image file yet), no legal name or
// address until the company exists. The email only once it is set.
export function organizationJsonLd(): JsonLd {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: 'NOVIRA',
    url: absoluteUrl('/'),
    description: SITE_DESCRIPTION,
    ...(CONTACT_EMAIL ? { email: CONTACT_EMAIL } : {}),
  };
}

// "NOVIRA › Guides › <page>" for guides and field pages; "NOVIRA › Guides"
// for the guides page itself. `path` is the English path; Arabic pages get
// Arabic names and their /ar addresses.
export function breadcrumbJsonLd(path: string, title: string, lang: Lang = 'en'): JsonLd {
  const m = GUIDE_SHELL_MESSAGES[lang];
  const at = (p: string) => (lang === 'ar' ? arabicPath(p) : p);
  const steps = [
    { name: m.breadcrumbHome, path: at('/') },
    { name: lang === 'ar' ? m.breadcrumbGuides : GUIDES_INDEX.title, path: at(GUIDES_INDEX.path) },
  ];
  if (path !== GUIDES_INDEX.path) steps.push({ name: title, path: at(path) });
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: steps.map((s, i) => ({ '@type': 'ListItem', position: i + 1, name: s.name, item: absoluteUrl(s.path) })),
  };
}

// Next's JSON-LD guide: escape "<" so text can never close the script tag.
export function serializeJsonLd(data: JsonLd): string {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}
