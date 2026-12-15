import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/structured-data';

// Public pages only; signed-in areas, admin and the API stay out of search.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: ['/admin', '/account', '/matches', '/api', '/auth'],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
