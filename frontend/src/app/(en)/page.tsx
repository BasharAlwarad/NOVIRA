import type { Metadata } from 'next';
import { HomePage } from '@/components/home-page';

// The root layout's title and description apply; only the canonical URL is
// set here, per page, so it isn't inherited by every other route.
export const metadata: Metadata = {
  alternates: { canonical: '/' },
};

// The page itself is shared with the Arabic home page (/ar): components/home-page.tsx.
export default function Home() {
  return <HomePage lang="en" />;
}
