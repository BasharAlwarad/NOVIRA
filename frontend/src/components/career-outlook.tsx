import Link from 'next/link';
import { ExternalLink } from 'lucide-react';
import { fieldPage, fieldPagePath } from '@/lib/field-pages';
import { occupationFieldLabel } from '@/lib/occupation-field-label';
import {
  BERUFENET_URL,
  CAREER_OUTLOOK_CHECKED,
  NURSING_PAY_SOURCE,
  QUBE_SOURCE_NAME,
  TRAINING_PAY_SOURCE,
  careerOutlookFor,
  outlookSentence,
} from '@/lib/career-outlook';

// G11 career outlook (2026-12-09, docs/research/Career-Outlook-Study.md):
// official facts about an occupation, never a prediction for the user.
// Blocks with no confirmed data are hidden, never estimated.
function SourceLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className="text-emerald-700 underline underline-offset-2">
      {children}
      <ExternalLink className="ml-0.5 inline h-3 w-3 align-baseline" aria-hidden />
    </a>
  );
}

const euro = (n: number) => `€${n.toLocaleString('en')}`;

export function CareerOutlookCard({
  occupationField,
  listingCount,
  defaultOpen = false,
  className = '',
}: {
  occupationField: string | null | undefined;
  // Approved NOVIRA listings in this field right now; undefined = not loaded.
  listingCount?: number | null;
  defaultOpen?: boolean;
  className?: string;
}) {
  const outlook = careerOutlookFor(occupationField);
  if (!occupationField || !outlook) return null;

  const label = occupationFieldLabel(occupationField);
  const paySource = outlook.pay?.some((p) => p.area === 'Nursing (all employers)') ? NURSING_PAY_SOURCE : TRAINING_PAY_SOURCE;

  return (
    <details
      open={defaultOpen}
      className={`group rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 ${className}`}
      data-testid="career-outlook"
    >
      <summary className="cursor-pointer list-none text-sm font-semibold text-slate-900 marker:hidden">
        <span className="mr-1 inline-block transition group-open:rotate-90" aria-hidden>
          ›
        </span>
        Career outlook: {label}
      </summary>

      <div className="mt-3 space-y-4 text-sm leading-6 text-slate-700">
        <p>
          <span className="font-semibold text-slate-900">{outlook.germanTitle}</span>
          {outlook.training && <span className="block text-slate-600">{outlook.training}.</span>}
        </p>

        {outlook.pay && (
          <div>
            <p className="font-semibold text-slate-900">Pay during training</p>
            <p className="text-slate-600">Average gross pay per month under collective agreements, 2025:</p>
            <ul className="mt-1 space-y-1">
              {outlook.pay.map((row) => (
                <li key={row.area}>
                  {outlook.pay!.length > 1 && <span className="text-slate-500">{row.area}: </span>}
                  {row.perYear.map((amount, i) => `Year ${i + 1} ${euro(amount)}`).join(' · ')}
                </li>
              ))}
            </ul>
            <p className="mt-1 text-xs text-slate-500">
              What an employer actually pays can be considerably different, and employers without a collective
              agreement may pay less. Source: <SourceLink href={paySource.url}>{paySource.name}</SourceLink>
            </p>
          </div>
        )}

        {outlook.medianSalaryEur !== null && (
          <div>
            <p className="font-semibold text-slate-900">Typical salary after qualifying</p>
            <p>Median gross pay per month, full-time skilled workers in Germany: {euro(outlook.medianSalaryEur)}.</p>
          </div>
        )}

        <div>
          <p className="font-semibold text-slate-900">Outlook to 2040</p>
          <p>{outlookSentence(outlook.outlook)}</p>
          <p className="mt-1 text-xs text-slate-500">
            A projection for the whole group &ldquo;{outlook.outlook.name}&rdquo;, not for one person. Source:{' '}
            <SourceLink href={outlook.outlook.dossierUrl}>{QUBE_SOURCE_NAME}</SourceLink>
          </p>
        </div>

        {typeof listingCount === 'number' && (
          <p data-testid="career-outlook-count">
            <span className="font-semibold text-slate-900">On NOVIRA now:</span>{' '}
            {listingCount === 1 ? '1 reviewed listing' : `${listingCount} reviewed listings`} in this field.
          </p>
        )}

        {outlook.berufenetId !== null && (
          <p>
            Where you can work and next steps after the training:{' '}
            <SourceLink href={BERUFENET_URL(outlook.berufenetId)}>BERUFENET (Federal Employment Agency)</SourceLink>
          </p>
        )}

        {fieldPage(occupationField) && (
          <p>
            <Link href={fieldPagePath(occupationField)} className="font-semibold text-emerald-700 underline underline-offset-2">
              More about {label.toLowerCase()} in Germany
            </Link>
          </p>
        )}

        <p className="text-[11px] leading-4 text-slate-500">
          General information about the occupation, checked {CAREER_OUTLOOK_CHECKED}. It says nothing about your
          own chances or pay.
        </p>
      </div>
    </details>
  );
}
