import type { Metadata } from 'next';
import { AusbildungGuideAr } from '@/components/guides-ar/ausbildung-from-egypt';
import { arabicRobots, pageAlternates } from '@/lib/i18n';
import { ARABIC_LINK_TEXT } from '@/lib/i18n/messages/chrome';

const PATH = '/guides/ausbildung-from-egypt';

export const metadata: Metadata = {
  alternates: pageAlternates(PATH, 'ar'),
  title: ARABIC_LINK_TEXT[PATH].title,
  description: ARABIC_LINK_TEXT[PATH].summary,
  robots: arabicRobots(),
};

export default function ArabicAusbildungGuidePage() {
  return <AusbildungGuideAr />;
}
