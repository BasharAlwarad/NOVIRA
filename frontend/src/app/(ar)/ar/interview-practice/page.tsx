import type { Metadata } from 'next';
import { InterviewPracticePage } from '@/components/interview-practice-page';
import { PAGE_META } from '@/lib/i18n/messages/page-meta';

// Signed-in feature (Silver): never indexed, whatever ARABIC_INDEXABLE says.
export const metadata: Metadata = {
  title: PAGE_META.ar.interviewPracticeTitle,
  robots: { index: false },
};

export default function Page() {
  return <InterviewPracticePage lang="ar" />;
}
