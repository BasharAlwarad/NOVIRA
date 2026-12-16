import type { Metadata } from 'next';
import { arabicRobots, pageAlternates } from '@/lib/i18n';
import { PAGE_META } from '@/lib/i18n/messages/page-meta';

// Indexed, with hreflang links, once ARABIC_INDEXABLE is on (lib/i18n),
// after the founder has checked the Arabic wording.
export const metadata: Metadata = {
  alternates: pageAlternates('/signin', 'ar'),
  title: PAGE_META.ar.signinTitle,
  robots: arabicRobots(),
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
