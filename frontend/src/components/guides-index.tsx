import Link from 'next/link';
import { EnglishNote } from '@/components/english-note';
import { JsonLd } from '@/components/json-ld';
import { SiteFooter } from '@/components/site-footer';
import { SiteNav } from '@/components/site-nav';
import { FIELD_PAGE_LINKS } from '@/lib/field-pages';
import { GUIDES, GUIDES_INDEX, type GuideLink } from '@/lib/guides';
import { localizedHref, type Lang } from '@/lib/i18n';
import { ARABIC_LINK_TEXT } from '@/lib/i18n/messages/chrome';
import { GUIDES_INDEX_MESSAGES, GUIDE_SHELL_MESSAGES } from '@/lib/i18n/messages/guides';
import { breadcrumbJsonLd } from '@/lib/structured-data';

// §1.6 item 6: one page linking every guide and field page, built from the
// same lists as the home page, footer and sitemap. Shared by /guides and
// /ar/guides (§1.7 stage C).

function LinkList({ items, testId, lang }: { items: GuideLink[]; testId: string; lang: Lang }) {
  return (
    <ul className="mt-3 space-y-3" data-testid={testId}>
      {items.map((g) => {
        const text = lang === 'ar' ? (ARABIC_LINK_TEXT[g.path] ?? g) : g;
        return (
          <li key={g.path} className="rounded-2xl border border-slate-200 bg-white p-5">
            <Link href={localizedHref(g.path, lang)} className="font-semibold text-emerald-700 underline underline-offset-2">
              {text.title}
            </Link>
            <EnglishNote path={g.path} lang={lang} />
            <p className="mt-1 text-sm leading-6 text-slate-600">{text.summary}</p>
          </li>
        );
      })}
    </ul>
  );
}

export function GuidesIndex({ lang = 'en' }: { lang?: Lang }) {
  const m = GUIDES_INDEX_MESSAGES[lang];
  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <JsonLd data={breadcrumbJsonLd(GUIDES_INDEX.path, m.title, lang)} />
      <SiteNav lang={lang} />
      <article className="mx-auto w-full max-w-3xl space-y-10 px-4 py-12 sm:px-6">
        <header>
          <h1 className="text-3xl font-bold text-slate-900">{m.title}</h1>
          <p className="mt-3 text-sm leading-6 text-slate-600">{m.intro}</p>
        </header>
        <section aria-labelledby="h-guides">
          <h2 id="h-guides" className="text-xl font-semibold text-slate-950">
            {m.stepByStep}
          </h2>
          <LinkList items={GUIDES} testId="guides-index-guides" lang={lang} />
        </section>
        <section aria-labelledby="h-fields">
          <h2 id="h-fields" className="text-xl font-semibold text-slate-950">
            {m.fields}
          </h2>
          <LinkList items={FIELD_PAGE_LINKS} testId="guides-index-fields" lang={lang} />
        </section>
        <section className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6 text-center">
          <h2 className="text-lg font-bold text-slate-900">{m.ctaTitle}</h2>
          <p className="mt-2 text-sm text-slate-700">{m.ctaText}</p>
          <Link
            href={localizedHref('/assessment', lang)}
            className="mt-4 inline-block rounded-full bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:bg-emerald-400"
          >
            {GUIDE_SHELL_MESSAGES[lang].ctaStart}
          </Link>
        </section>
      </article>
      <SiteFooter lang={lang} />
    </main>
  );
}
