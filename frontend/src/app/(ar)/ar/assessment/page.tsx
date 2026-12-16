import type { Metadata } from 'next';
import { arabicRobots, pageAlternates } from '@/lib/i18n';
import { AssessmentProvider } from '@/context/AssessmentProvider';
import { AssessmentWizard } from '@/components/assessment/AssessmentWizard';
import { SiteFooter } from '@/components/site-footer';
import { SiteNav } from '@/components/site-nav';
import { PAGE_META } from '@/lib/i18n/messages/page-meta';

// Indexed, with hreflang links, once ARABIC_INDEXABLE is on (lib/i18n),
// after the founder has checked the Arabic wording.
export const metadata: Metadata = {
  alternates: pageAlternates('/assessment', 'ar'),
  title: PAGE_META.ar.assessmentTitle,
  description: PAGE_META.ar.assessmentDescription,
  robots: arabicRobots(),
};

// The wizard reads the language from LangProvider in the (ar) layout.
export default function ArabicAssessmentPage() {
  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <SiteNav lang="ar" />
      <section className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
        <AssessmentProvider>
          <AssessmentWizard />
        </AssessmentProvider>
      </section>
      <SiteFooter lang="ar" />
    </main>
  );
}
