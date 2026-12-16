import type { Metadata } from 'next';
import { GuidesIndex } from '@/components/guides-index';
import { GUIDES_INDEX } from '@/lib/guides';
import { arabicRobots, pageAlternates } from '@/lib/i18n';
import { GUIDES_INDEX_MESSAGES } from '@/lib/i18n/messages/guides';

export const metadata: Metadata = {
  alternates: pageAlternates(GUIDES_INDEX.path, 'ar'),
  title: GUIDES_INDEX_MESSAGES.ar.metaTitle,
  description: GUIDES_INDEX_MESSAGES.ar.metaDescription,
  robots: arabicRobots(),
};

export default function ArabicGuidesIndexPage() {
  return <GuidesIndex lang="ar" />;
}
