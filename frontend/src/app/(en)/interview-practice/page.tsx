import type { Metadata } from 'next';
import { InterviewPracticePage } from '@/components/interview-practice-page';
import { PAGE_META } from '@/lib/i18n/messages/page-meta';

export const metadata: Metadata = {
  title: PAGE_META.en.interviewPracticeTitle,
  robots: { index: false },
};

export default function Page() {
  return <InterviewPracticePage lang="en" />;
}
