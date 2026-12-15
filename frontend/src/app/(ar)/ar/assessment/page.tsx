import type { Metadata } from 'next';
import { AssessmentProvider } from '@/context/AssessmentProvider';
import { AssessmentWizard } from '@/components/assessment/AssessmentWizard';
import { SiteFooter } from '@/components/site-footer';
import { SiteNav } from '@/components/site-nav';
import { PAGE_META } from '@/lib/i18n/messages/page-meta';

// Not indexed until stage C of §1.7 (hreflang, sitemap); the founder checks
// the Arabic wording first (docs/engineering/architecture/languages.md).
export const metadata: Metadata = {
  alternates: { canonical: '/ar/assessment' },
  title: PAGE_META.ar.assessmentTitle,
  description: PAGE_META.ar.assessmentDescription,
  robots: { index: false, follow: true },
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
