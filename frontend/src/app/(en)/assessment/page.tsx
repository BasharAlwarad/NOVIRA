import type { Metadata } from 'next';
import { pageAlternates } from '@/lib/i18n';
import { AssessmentProvider } from '@/context/AssessmentProvider';
import { AssessmentWizard } from '@/components/assessment/AssessmentWizard';
import { SiteFooter } from '@/components/site-footer';
import { SiteNav } from '@/components/site-nav';
import { PAGE_META } from '@/lib/i18n/messages/page-meta';

export const metadata: Metadata = {
  alternates: pageAlternates('/assessment', 'en'),
  title: PAGE_META.en.assessmentTitle,
  description: PAGE_META.en.assessmentDescription,
};

export default function AssessmentPage() {
  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <SiteNav />
      <section className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
        <AssessmentProvider>
          <AssessmentWizard />
        </AssessmentProvider>
      </section>
      <SiteFooter />
    </main>
  );
}
