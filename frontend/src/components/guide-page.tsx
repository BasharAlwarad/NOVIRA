import type { ReactNode } from 'react';
import Link from 'next/link';
import { ExternalLink } from 'lucide-react';
import { JsonLd } from '@/components/json-ld';
import { SiteFooter } from '@/components/site-footer';
import { SiteNav } from '@/components/site-nav';
import { EnglishNote } from '@/components/english-note';
import { GUIDES, GUIDES_INDEX } from '@/lib/guides';
import { breadcrumbJsonLd } from '@/lib/structured-data';
import { localizedHref, type Lang } from '@/lib/i18n';
import { ARABIC_LINK_TEXT } from '@/lib/i18n/messages/chrome';
import { GUIDE_SHELL_MESSAGES } from '@/lib/i18n/messages/guides';

// Shared layout for the public guide pages (MVP plan §1.6 item 3): one H1,
// an "on this page" list, a "checked" date, sections with their sources
// underneath. Server component: the whole text is in the HTML.

export interface GuideSource {
  name: string;
  url: string;
}

export function GuideSourceLink({ source }: { source: GuideSource }) {
  return (
    // dir="auto" isolates the name: an English title inside Arabic text keeps
    // its own word order and its brackets stay where they belong. On Arabic
    // pages it is one box, so a long title wraps within itself instead of
    // starting at the end of one line and going on at the next.
    <a
      href={source.url}
      target="_blank"
      rel="noopener noreferrer"
      dir="auto"
      className="text-emerald-700 underline underline-offset-2 rtl:inline-block rtl:max-w-full"
    >
      {source.name}
      <ExternalLink className="ms-0.5 inline h-3 w-3 align-baseline" aria-hidden />
    </a>
  );
}

// Source names stay as published (official German and English titles).
export function GuideSources({ list, lang = 'en' }: { list: GuideSource[]; lang?: Lang }) {
  const m = GUIDE_SHELL_MESSAGES[lang];
  return (
    <p className="mt-3 text-xs text-slate-500">
      {list.length > 1 ? m.sources : m.source}:{' '}
      {list.map((s, i) => (
        <span key={s.url}>
          {i > 0 && ' · '}
          <GuideSourceLink source={s} />
        </span>
      ))}
    </p>
  );
}

export function GuideSection({
  id,
  title,
  children,
}: {
  id: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <section id={id} aria-labelledby={`h-${id}`} className="rounded-2xl border border-slate-200 bg-white p-6" data-testid={`guide-${id}`}>
      <h2 id={`h-${id}`} className="text-lg font-bold text-slate-900">
        {title}
      </h2>
      <div className="mt-3 space-y-3 text-sm leading-6 text-slate-700">{children}</div>
    </section>
  );
}

// §1.6 item 6: every guide links the others and the guides page.
function MoreGuides({ current, lang }: { current: string; lang: Lang }) {
  const m = GUIDE_SHELL_MESSAGES[lang];
  return (
    <nav aria-labelledby="h-more-guides" className="rounded-2xl border border-slate-200 bg-white p-6" data-testid="more-guides">
      <h2 id="h-more-guides" className="text-lg font-bold text-slate-900">
        {m.moreGuides}
      </h2>
      <ul className="mt-3 list-disc space-y-2 ps-5 text-sm leading-6">
        {GUIDES.filter((g) => g.path !== current).map((g) => (
          <li key={g.path}>
            <Link href={localizedHref(g.path, lang)} className="font-semibold text-emerald-700 underline underline-offset-2">
              {lang === 'ar' ? (ARABIC_LINK_TEXT[g.path]?.title ?? g.title) : g.title}
            </Link>
            <EnglishNote path={g.path} lang={lang} />
          </li>
        ))}
      </ul>
      <p className="mt-3 text-sm">
        <Link
          href={localizedHref(GUIDES_INDEX.path, lang)}
          className="font-semibold text-emerald-700 underline underline-offset-2"
        >
          {m.allGuidesAndFields}
        </Link>
        <EnglishNote path={GUIDES_INDEX.path} lang={lang} />
      </p>
    </nav>
  );
}

export function GuideShell({
  path,
  eyebrow,
  title,
  intro,
  checked,
  toc,
  children,
  lang = 'en',
}: {
  // The page's English path, for the breadcrumb markup and the links
  // (the Arabic page's address is /ar + path).
  path: string;
  lang?: Lang;
  eyebrow: string;
  title: string;
  intro: ReactNode;
  checked: string;
  toc: { id: string; label: string }[];
  children: ReactNode;
}) {
  const m = GUIDE_SHELL_MESSAGES[lang];
  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <JsonLd data={breadcrumbJsonLd(path, title, lang)} />
      <SiteNav lang={lang} />
      <article className="mx-auto w-full max-w-3xl space-y-8 px-4 py-12 sm:px-6">
        <header>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-emerald-700">{eyebrow}</p>
          <h1 className="mt-2 text-3xl font-bold text-slate-900">{title}</h1>
          <div className="mt-3 space-y-2 text-sm leading-6 text-slate-600">{intro}</div>
          <p className="mt-2 text-xs text-slate-500">{m.checked(checked)}</p>
          <nav aria-label={m.onThisPage} className="mt-4 flex flex-wrap gap-2 text-sm">
            {toc.map(({ id, label }) => (
              <a
                key={id}
                href={`#${id}`}
                className="rounded-full border border-slate-300 px-3 py-1 text-slate-700 hover:border-emerald-500 hover:text-emerald-800"
              >
                {label}
              </a>
            ))}
          </nav>
        </header>
        {children}
        {path.startsWith('/guides/') && <MoreGuides current={path} lang={lang} />}
      </article>
      <SiteFooter lang={lang} />
    </main>
  );
}
