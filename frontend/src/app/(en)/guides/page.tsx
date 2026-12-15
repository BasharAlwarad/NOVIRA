import type { Metadata } from 'next';
import Link from 'next/link';
import { JsonLd } from '@/components/json-ld';
import { SiteFooter } from '@/components/site-footer';
import { SiteNav } from '@/components/site-nav';
import { FIELD_PAGE_LINKS } from '@/lib/field-pages';
import { GUIDES, GUIDES_INDEX, type GuideLink } from '@/lib/guides';
import { breadcrumbJsonLd } from '@/lib/structured-data';

export const metadata: Metadata = {
  alternates: { canonical: GUIDES_INDEX.path },
  title: 'Guides: Ausbildung, study and work in Germany from Egypt',
  description:
    'Every NOVIRA guide in one place: Ausbildung and studying in Germany from Egypt, the German level you need, recognition of Egyptian qualifications, spotting fake offers, and pages for single fields such as nursing. Official sources only.',
};

// §1.6 item 6: one page linking every guide and field page, built from the
// same lists as the home page, footer and sitemap.

function LinkList({ items, testId }: { items: GuideLink[]; testId: string }) {
  return (
    <ul className="mt-3 space-y-3" data-testid={testId}>
      {items.map((g) => (
        <li key={g.path} className="rounded-2xl border border-slate-200 bg-white p-5">
          <Link href={g.path} className="font-semibold text-emerald-700 underline underline-offset-2">
            {g.title}
          </Link>
          <p className="mt-1 text-sm leading-6 text-slate-600">{g.summary}</p>
        </li>
      ))}
    </ul>
  );
}

export default function GuidesIndexPage() {
  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <JsonLd data={breadcrumbJsonLd(GUIDES_INDEX.path, GUIDES_INDEX.title)} />
      <SiteNav />
      <article className="mx-auto w-full max-w-3xl space-y-10 px-4 py-12 sm:px-6">
        <header>
          <h1 className="text-3xl font-bold text-slate-900">Guides</h1>
          <p className="mt-3 text-sm leading-6 text-slate-600">
            What official German and Egyptian sources say about each step from Egypt to Germany, with the source under
            every fact. General information, not legal or immigration advice.
          </p>
        </header>
        <section aria-labelledby="h-guides">
          <h2 id="h-guides" className="text-xl font-semibold text-slate-950">
            Step by step
          </h2>
          <LinkList items={GUIDES} testId="guides-index-guides" />
        </section>
        <section aria-labelledby="h-fields">
          <h2 id="h-fields" className="text-xl font-semibold text-slate-950">
            Fields
          </h2>
          <LinkList items={FIELD_PAGE_LINKS} testId="guides-index-fields" />
        </section>
        <section className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6 text-center">
          <h2 className="text-lg font-bold text-slate-900">See which real listings fit your profile</h2>
          <p className="mt-2 text-sm text-slate-700">
            The free assessment takes a few minutes and shows how your profile compares with the requirements of real
            listings.
          </p>
          <Link
            href="/assessment"
            className="mt-4 inline-block rounded-full bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:bg-emerald-400"
          >
            Start the free assessment
          </Link>
        </section>
      </article>
      <SiteFooter />
    </main>
  );
}
