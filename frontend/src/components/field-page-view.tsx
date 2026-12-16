import Link from 'next/link';
import { notFound } from 'next/navigation';
import { EnglishNote } from '@/components/english-note';
import { GuideSection, GuideShell, GuideSourceLink, GuideSources } from '@/components/guide-page';
import {
  BERUFENET_URL,
  NURSING_PAY_SOURCE,
  QUBE_SOURCE_NAME,
  TRAINING_PAY_SOURCE,
  careerOutlookFor,
  outlookSentence,
} from '@/lib/career-outlook';
import type { FieldCountsResponse } from '@/lib/contracts/opportunity-counts';
import { FIELD_PAGES_CHECKED, fieldCountLine, fieldPage, fieldPagePath, type FieldCounts } from '@/lib/field-pages';
import { GUIDES } from '@/lib/guides';
import { localizedHref, type Lang } from '@/lib/i18n';
import { CHECKED_AR, GERMAN_NAME_AR, cardText } from '@/lib/i18n/messages/cards';
import { ARABIC_LINK_TEXT } from '@/lib/i18n/messages/chrome';
import { factText } from '@/lib/i18n/messages/facts';
import { FIELD_PAGES_AR, FIELD_PAGE_MESSAGES, GUIDE_SHELL_MESSAGES } from '@/lib/i18n/messages/guides';

// Public field pages (MVP plan §1.6 item 4; Arabic §1.7 stage C), rendered by
// app/(en)/fields/[field] and app/(ar)/ar/fields/[field]. Server component:
// the whole text is in the HTML. The live count is fetched on the server at
// most once an hour; when the backend can't be reached, or nothing is open,
// the line is hidden.

const API_BASE_URL = process.env.API_BASE_URL ?? 'http://localhost:5080';

async function loadCounts(field: string): Promise<FieldCounts | null> {
  try {
    const response = await fetch(`${API_BASE_URL}/opportunity-counts/by-field/${encodeURIComponent(field)}`, {
      next: { revalidate: 3600 },
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) return null;
    const body = (await response.json()) as FieldCountsResponse;
    return { ausbildungCount: body.ausbildungCount, universityCount: body.universityCount };
  } catch {
    return null;
  }
}

const link = 'font-semibold text-emerald-700 underline underline-offset-2';

export async function FieldPageView({ slug, lang = 'en' }: { slug: string; lang?: Lang }) {
  const page = fieldPage(slug);
  const outlook = careerOutlookFor(page?.slug);
  if (!page || !outlook) notFound();

  const ar = lang === 'ar' ? FIELD_PAGES_AR[page.slug] : undefined;
  const m = FIELD_PAGE_MESSAGES[lang];
  const t = (english: string) => cardText(english, lang);
  const euro = (n: number) => (lang === 'ar' ? `${n.toLocaleString('en')} يورو` : `€${n.toLocaleString('en')}`);
  const path = fieldPagePath(page.slug);

  const counts = await loadCounts(page.slug);
  const englishCountLine = fieldCountLine(page, counts);
  const countLine =
    englishCountLine && ar && counts ? ar.countLine(counts.ausbildungCount + counts.universityCount) : englishCountLine;

  const paySource = outlook.pay?.some((p) => p.area === 'Nursing (all employers)') ? NURSING_PAY_SOURCE : TRAINING_PAY_SOURCE;
  const related = page.related.map((p) => GUIDES.find((g) => g.path === p)).filter((g) => g !== undefined);
  const routeTitle = (id: string, english: string) => ar?.routes[id] ?? english;
  const germanTitle = lang === 'ar' ? (GERMAN_NAME_AR[outlook.germanTitle] ?? outlook.germanTitle) : outlook.germanTitle;

  const toc = [
    ...page.routes.map((r) => ({ id: r.id, label: routeTitle(r.id, r.title).replace(/ \(.*\)$/, '') })),
    ...(outlook.pay ? [{ id: 'pay', label: m.payToc }] : []),
    { id: 'outlook', label: m.outlookToc },
    { id: 'more', label: m.moreToc },
  ];

  return (
    <GuideShell
      lang={lang}
      path={path}
      eyebrow={GUIDE_SHELL_MESSAGES[lang].fieldEyebrow}
      title={lang === 'ar' ? (ARABIC_LINK_TEXT[path]?.title ?? page.title) : page.title}
      checked={lang === 'ar' ? (CHECKED_AR[FIELD_PAGES_CHECKED] ?? FIELD_PAGES_CHECKED) : FIELD_PAGES_CHECKED}
      toc={toc}
      intro={
        <>
          <p>{ar?.intro ?? page.intro}</p>
          <p>
            {m.germanTitle} <span className="font-semibold text-slate-800">{germanTitle}</span>.
          </p>
          {countLine && (
            <p className="font-semibold text-emerald-800" data-testid="field-count">
              {countLine}
            </p>
          )}
        </>
      }
    >
      {page.routes.map((route) => (
        <GuideSection key={route.id} id={route.id} title={routeTitle(route.id, route.title)}>
          <ul className="list-disc space-y-2 ps-5">
            {route.facts.map((f) => (
              <li key={f.text}>
                {factText(f.text, lang)}{' '}
                <span className="text-xs text-slate-500 rtl:inline-block">
                  (<GuideSourceLink source={{ name: f.sourceName, url: f.sourceUrl }} />)
                </span>
              </li>
            ))}
          </ul>
        </GuideSection>
      ))}

      {outlook.pay && (
        <GuideSection id="pay" title={m.payTitle}>
          <p>{m.payIntro}</p>
          <ul className="list-disc space-y-1 ps-5">
            {outlook.pay.map((row) => (
              <li key={row.area}>
                {outlook.pay!.length > 1 && <span className="text-slate-500">{t(row.area)}: </span>}
                {row.perYear.map((amount, i) => m.year(i + 1, euro(amount))).join(' · ')}
              </li>
            ))}
          </ul>
          <p>{m.payNote}</p>
          <GuideSources lang={lang} list={[paySource]} />
        </GuideSection>
      )}

      <GuideSection id="outlook" title={m.outlookTitle}>
        <p>
          {outlookSentence(outlook.outlook)
            .split(/(?<=\.) /)
            .map(t)
            .join(' ')}
        </p>
        <p className="text-xs text-slate-500">{m.groupNote(t(outlook.outlook.name))}</p>
        <GuideSources lang={lang} list={[{ name: QUBE_SOURCE_NAME, url: outlook.outlook.dossierUrl }]} />
      </GuideSection>

      <GuideSection id="more" title={m.moreTitle}>
        <ul className="list-disc space-y-2 ps-5">
          {outlook.berufenetId !== null && (
            <li>
              {m.berufenet}{' '}
              <GuideSourceLink source={{ name: m.berufenetName, url: BERUFENET_URL(outlook.berufenetId) }} />
            </li>
          )}
          {related.map((g) => (
            <li key={g.path}>
              <Link href={localizedHref(g.path, lang)} className={link}>
                {lang === 'ar' ? (ARABIC_LINK_TEXT[g.path]?.title ?? g.title) : g.title}
              </Link>
              <EnglishNote path={g.path} lang={lang} />
              : {lang === 'ar' ? (ARABIC_LINK_TEXT[g.path]?.summary ?? g.summary) : g.summary}
            </li>
          ))}
        </ul>
      </GuideSection>

      <section className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6 text-center" data-testid="guide-cta">
        <h2 className="text-lg font-bold text-slate-900">{m.ctaTitle}</h2>
        <p className="mt-2 text-sm text-slate-700">{m.ctaText}</p>
        <Link
          href={localizedHref('/assessment', lang)}
          className="mt-4 inline-block rounded-full bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:bg-emerald-400"
        >
          {GUIDE_SHELL_MESSAGES[lang].ctaStart}
        </Link>
      </section>
    </GuideShell>
  );
}
