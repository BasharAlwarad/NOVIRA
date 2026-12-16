import { MyPlan } from '@/components/my-plan';
import { SiteFooter } from '@/components/site-footer';
import { SiteNav } from '@/components/site-nav';
import type { Lang } from '@/lib/i18n';
import { MY_PLAN_MESSAGES } from '@/lib/i18n/messages/my-plan';

// G12 (2026-12-09, docs/research/My-Plan-Study.md). The plan and the cost
// calculator run in src/components/my-plan.tsx. Shared by /my-plan and
// /ar/my-plan (§1.7 stage D3b).
export function MyPlanPage({ lang = 'en' }: { lang?: Lang }) {
  const t = MY_PLAN_MESSAGES[lang];
  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <SiteNav lang={lang} />
      <section className="mx-auto w-full max-w-3xl space-y-6 px-4 py-12 sm:px-6">
        <header>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-emerald-700">{t.eyebrow}</p>
          <h1 className="mt-2 text-3xl font-bold text-slate-900">{t.title}</h1>
          <p className="mt-3 text-sm leading-6 text-slate-600">{t.intro}</p>
        </header>
        <MyPlan />
      </section>
      <SiteFooter lang={lang} />
    </main>
  );
}
