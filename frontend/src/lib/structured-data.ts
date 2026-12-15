// Structured data (JSON-LD) for search engines (MVP plan §1.6 item 5).
// Only types Google still supports: Organization (home page) and
// BreadcrumbList (guides and field pages). No FAQPage: Google stopped
// showing FAQ results on 2026-05-07. No JobPosting: the listings belong to
// the Bundesagentur.
import { CONTACT_EMAIL } from '@/lib/about';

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

// "NOVIRA › <page>": there is no guides index page yet to sit in between.
export function breadcrumbJsonLd(path: string, title: string): JsonLd {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'NOVIRA', item: absoluteUrl('/') },
      { '@type': 'ListItem', position: 2, name: title, item: absoluteUrl(path) },
    ],
  };
}

// Next's JSON-LD guide: escape "<" so text can never close the script tag.
export function serializeJsonLd(data: JsonLd): string {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}
