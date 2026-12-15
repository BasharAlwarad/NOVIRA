import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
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
import { FIELD_PAGES, FIELD_PAGES_CHECKED, fieldCountLine, fieldPage, fieldPagePath, type FieldCounts } from '@/lib/field-pages';
import { GUIDES } from '@/lib/guides';

// Public field pages (MVP plan §1.6 item 4). Server component: the whole text
// is in the HTML. Only the fields in FIELD_PAGES exist; anything else is 404.
// The live count is fetched on the server at most once an hour; when the
// backend can't be reached, or nothing is open, the line is hidden.

const API_BASE_URL = process.env.API_BASE_URL ?? 'http://localhost:5080';

export const dynamicParams = false;
export const revalidate = 3600;

export function generateStaticParams() {
  return FIELD_PAGES.map((p) => ({ field: p.slug }));
}

export async function generateMetadata({ params }: PageProps<'/fields/[field]'>): Promise<Metadata> {
  const page = fieldPage((await params).field);
  if (!page) return {};
  return {
    alternates: { canonical: fieldPagePath(page.slug) },
    title: page.metaTitle,
    description: page.description,
  };
}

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

const euro = (n: number) => `€${n.toLocaleString('en')}`;
const link = 'font-semibold text-emerald-700 underline underline-offset-2';

export default async function FieldPageView({ params }: PageProps<'/fields/[field]'>) {
  const page = fieldPage((await params).field);
  const outlook = careerOutlookFor(page?.slug);
  if (!page || !outlook) notFound();

  const countLine = fieldCountLine(page, await loadCounts(page.slug));
  const paySource = outlook.pay?.some((p) => p.area === 'Nursing (all employers)') ? NURSING_PAY_SOURCE : TRAINING_PAY_SOURCE;
  const related = page.related.map((path) => GUIDES.find((g) => g.path === path)).filter((g) => g !== undefined);

  const toc = [
    ...page.routes.map((r) => ({ id: r.id, label: r.title.replace(/ \(.*\)$/, '') })),
    ...(outlook.pay ? [{ id: 'pay', label: 'Training pay' }] : []),
    { id: 'outlook', label: 'Outlook' },
    { id: 'more', label: 'Read more' },
  ];

  return (
    <GuideShell
      path={fieldPagePath(page.slug)}
      eyebrow="Field"
      title={page.title}
      checked={FIELD_PAGES_CHECKED}
      toc={toc}
      intro={
        <>
          <p>{page.intro}</p>
          <p>
            German job title: <span className="font-semibold text-slate-800">{outlook.germanTitle}</span>.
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
        <GuideSection key={route.id} id={route.id} title={route.title}>
          <ul className="list-disc space-y-2 pl-5">
            {route.facts.map((f) => (
              <li key={f.text}>
                {f.text}{' '}
                <span className="text-xs text-slate-500">
                  (<GuideSourceLink source={{ name: f.sourceName, url: f.sourceUrl }} />)
                </span>
              </li>
            ))}
          </ul>
        </GuideSection>
      ))}

      {outlook.pay && (
        <GuideSection id="pay" title="Pay during training">
          <p>Average gross pay per month under collective agreements, 2025:</p>
          <ul className="list-disc space-y-1 pl-5">
            {outlook.pay.map((row) => (
              <li key={row.area}>
                {outlook.pay!.length > 1 && <span className="text-slate-500">{row.area}: </span>}
                {row.perYear.map((amount, i) => `Year ${i + 1}: ${euro(amount)}`).join(' · ')}
              </li>
            ))}
          </ul>
          <p>
            What an employer actually pays can be different, and employers without a collective agreement may pay less.
          </p>
          <GuideSources list={[paySource]} />
        </GuideSection>
      )}

      <GuideSection id="outlook" title="Outlook to 2040">
        <p>{outlookSentence(outlook.outlook)}</p>
        <p className="text-xs text-slate-500">
          A projection for the whole group &ldquo;{outlook.outlook.name}&rdquo;, not for one person.
        </p>
        <GuideSources list={[{ name: QUBE_SOURCE_NAME, url: outlook.outlook.dossierUrl }]} />
      </GuideSection>

      <GuideSection id="more" title="Read more">
        <ul className="list-disc space-y-2 pl-5">
          {outlook.berufenetId !== null && (
            <li>
              The official job description, where you can work and next steps:{' '}
              <GuideSourceLink source={{ name: 'BERUFENET (Federal Employment Agency)', url: BERUFENET_URL(outlook.berufenetId) }} />
            </li>
          )}
          {related.map((g) => (
            <li key={g.path}>
              <Link href={g.path} className={link}>
                {g.title}
              </Link>
              : {g.summary}
            </li>
          ))}
        </ul>
      </GuideSection>

      <section className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6 text-center" data-testid="guide-cta">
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
    </GuideShell>
  );
}
