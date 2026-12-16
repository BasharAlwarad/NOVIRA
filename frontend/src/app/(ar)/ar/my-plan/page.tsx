import type { Metadata } from 'next';
import { MyPlanPage } from '@/components/my-plan-page';
import { PAGE_META } from '@/lib/i18n/messages/page-meta';

// Built from the visitor's own answers in the browser: never indexed, whatever ARABIC_INDEXABLE says.
export const metadata: Metadata = {
  title: PAGE_META.ar.myPlanTitle,
  robots: { index: false },
};

export default function Page() {
  return <MyPlanPage lang="ar" />;
}
