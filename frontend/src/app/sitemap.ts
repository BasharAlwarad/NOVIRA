import type { MetadataRoute } from 'next';
import { FIELD_PAGE_LINKS } from '@/lib/field-pages';
import { GUIDES, GUIDES_INDEX } from '@/lib/guides';
import { SITE_URL } from '@/lib/structured-data';

// The public pages a visitor can reach without signing in.
export default function sitemap(): MetadataRoute.Sitemap {
  return ['', '/assessment', '/plans/tier-1', '/plans/tier-2', '/plans/tier-3', '/free-help', '/offer-check', '/funding', '/interview-guide', '/about', '/signin', GUIDES_INDEX.path, ...GUIDES.map((g) => g.path), ...FIELD_PAGE_LINKS.map((f) => f.path)].map((path) => ({
    url: `${SITE_URL}${path}`,
    changeFrequency: 'monthly',
    priority: path === '' ? 1 : 0.7,
  }));
}
