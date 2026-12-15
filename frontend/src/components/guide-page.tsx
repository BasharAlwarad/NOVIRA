import type { ReactNode } from 'react';
import Link from 'next/link';
import { ExternalLink } from 'lucide-react';
import { JsonLd } from '@/components/json-ld';
import { SiteFooter } from '@/components/site-footer';
import { SiteNav } from '@/components/site-nav';
import { GUIDES, GUIDES_INDEX } from '@/lib/guides';
import { breadcrumbJsonLd } from '@/lib/structured-data';

// Shared layout for the public guide pages (MVP plan §1.6 item 3): one H1,
// an "on this page" list, a "checked" date, sections with their sources
// underneath. Server component: the whole text is in the HTML.

export interface GuideSource {
  name: string;
  url: string;
}

export function GuideSourceLink({ source }: { source: GuideSource }) {
  return (
    <a href={source.url} target="_blank" rel="noopener noreferrer" className="text-emerald-700 underline underline-offset-2">
      {source.name}
      <ExternalLink className="ms-0.5 inline h-3 w-3 align-baseline" aria-hidden />
    </a>
  );
}

export function GuideSources({ list }: { list: GuideSource[] }) {
  return (
    <p className="mt-3 text-xs text-slate-500">
      Source{list.length > 1 ? 's' : ''}:{' '}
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
function MoreGuides({ current }: { current: string }) {
  return (
    <nav aria-labelledby="h-more-guides" className="rounded-2xl border border-slate-200 bg-white p-6" data-testid="more-guides">
      <h2 id="h-more-guides" className="text-lg font-bold text-slate-900">
        More guides
      </h2>
      <ul className="mt-3 list-disc space-y-2 ps-5 text-sm leading-6">
        {GUIDES.filter((g) => g.path !== current).map((g) => (
          <li key={g.path}>
            <Link href={g.path} className="font-semibold text-emerald-700 underline underline-offset-2">
              {g.title}
            </Link>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-sm">
        <Link href={GUIDES_INDEX.path} className="font-semibold text-emerald-700 underline underline-offset-2">
          All guides and field pages
        </Link>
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
}: {
  // The page's own path, for the breadcrumb markup (same as its canonical URL).
  path: string;
  eyebrow: string;
  title: string;
  intro: ReactNode;
  checked: string;
  toc: { id: string; label: string }[];
  children: ReactNode;
}) {
  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <JsonLd data={breadcrumbJsonLd(path, title)} />
      <SiteNav />
      <article className="mx-auto w-full max-w-3xl space-y-8 px-4 py-12 sm:px-6">
        <header>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-emerald-700">{eyebrow}</p>
          <h1 className="mt-2 text-3xl font-bold text-slate-900">{title}</h1>
          <div className="mt-3 space-y-2 text-sm leading-6 text-slate-600">{intro}</div>
          <p className="mt-2 text-xs text-slate-500">Facts checked: {checked}. General information, not legal or immigration advice.</p>
          <nav aria-label="On this page" className="mt-4 flex flex-wrap gap-2 text-sm">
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
        {path.startsWith('/guides/') && <MoreGuides current={path} />}
      </article>
      <SiteFooter />
    </main>
  );
}
