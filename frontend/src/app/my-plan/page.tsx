import type { Metadata } from 'next';
import { MyPlan } from '@/components/my-plan';
import { SiteFooter } from '@/components/site-footer';
import { SiteNav } from '@/components/site-nav';

// Built from the visitor's own answers in the browser, so not indexed.
export const metadata: Metadata = {
  title: 'My plan to Germany',
  robots: { index: false },
};

// G12 (2026-12-09, docs/research/My-Plan-Study.md). The plan and the cost
// calculator run in src/components/my-plan.tsx.
export default function MyPlanPage() {
  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <SiteNav />
      <section className="mx-auto w-full max-w-3xl space-y-6 px-4 py-12 sm:px-6">
        <header>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-emerald-700">Your timeline and costs</p>
          <h1 className="mt-2 text-3xl font-bold text-slate-900">My plan to Germany</h1>
          <p className="mt-3 text-sm leading-6 text-slate-600">
            The usual steps from Egypt to an Ausbildung or a university place in Germany, worked back from the month
            you want to start, with the official fees and the money the embassy asks you to show. The visa steps are
            the same for everyone and come from the German Embassy Cairo&apos;s own pages.
          </p>
        </header>
        <MyPlan />
      </section>
      <SiteFooter />
    </main>
  );
}
