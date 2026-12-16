import type { Metadata } from 'next';
import { StudyGuideAr } from '@/components/guides-ar/study-from-egypt';
import { arabicRobots, pageAlternates } from '@/lib/i18n';
import { ARABIC_LINK_TEXT } from '@/lib/i18n/messages/chrome';

const PATH = '/guides/study-from-egypt';

export const metadata: Metadata = {
  alternates: pageAlternates(PATH, 'ar'),
  title: ARABIC_LINK_TEXT[PATH].title,
  description: ARABIC_LINK_TEXT[PATH].summary,
  robots: arabicRobots(),
};

export default function Page() {
  return <StudyGuideAr />;
}
