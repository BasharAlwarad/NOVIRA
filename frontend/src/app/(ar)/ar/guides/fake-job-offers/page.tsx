import type { Metadata } from 'next';
import { FakeOffersGuideAr } from '@/components/guides-ar/fake-job-offers';
import { arabicRobots, pageAlternates } from '@/lib/i18n';
import { ARABIC_LINK_TEXT } from '@/lib/i18n/messages/chrome';

const PATH = '/guides/fake-job-offers';

export const metadata: Metadata = {
  alternates: pageAlternates(PATH, 'ar'),
  title: ARABIC_LINK_TEXT[PATH].title,
  description: ARABIC_LINK_TEXT[PATH].summary,
  robots: arabicRobots(),
};

export default function Page() {
  return <FakeOffersGuideAr />;
}
