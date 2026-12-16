import type { Metadata } from 'next';
import { GermanLevelGuideAr } from '@/components/guides-ar/german-level';
import { arabicRobots, pageAlternates } from '@/lib/i18n';
import { ARABIC_LINK_TEXT } from '@/lib/i18n/messages/chrome';

const PATH = '/guides/german-level';

export const metadata: Metadata = {
  alternates: pageAlternates(PATH, 'ar'),
  title: ARABIC_LINK_TEXT[PATH].title,
  description: ARABIC_LINK_TEXT[PATH].summary,
  robots: arabicRobots(),
};

export default function Page() {
  return <GermanLevelGuideAr />;
}
