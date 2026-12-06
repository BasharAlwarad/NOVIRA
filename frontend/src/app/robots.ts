import type { MetadataRoute } from 'next';

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000';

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
