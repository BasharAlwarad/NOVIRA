import type { Metadata } from 'next';
import { pageAlternates } from '@/lib/i18n';
import { HomePage } from '@/components/home-page';

// The root layout's title and description apply; only the canonical URL is
// set here, per page, so it isn't inherited by every other route.
export const metadata: Metadata = {
  alternates: pageAlternates('/', 'en'),
};

// The page itself is shared with the Arabic home page (/ar): components/home-page.tsx.
export default function Home() {
  return <HomePage lang="en" />;
}
