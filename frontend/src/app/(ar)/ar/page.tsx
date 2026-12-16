import type { Metadata } from 'next';
import { arabicRobots, pageAlternates } from '@/lib/i18n';
import { HomePage } from '@/components/home-page';

// The Arabic home page (§1.7 stage A). Indexed, with hreflang links, once
// ARABIC_INDEXABLE is on (lib/i18n), after the founder has checked the Arabic.
export const metadata: Metadata = {
  alternates: pageAlternates('/', 'ar'),
  robots: arabicRobots(),
};

export default function ArabicHome() {
  return <HomePage lang="ar" />;
}
