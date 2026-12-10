import Link from 'next/link';
import { ExternalLink } from 'lucide-react';
import { occupationFieldLabel } from '@/lib/occupation-field-label';
import { RECOGNITION_CHECKED, RECOGNITION_HELP, RECOGNITION_SOURCES, regulatedField } from '@/lib/recognition';

// G3 recognition step (2026-12-09, docs/research/Recognition-Study.md):
// shown once per page for users whose own field is a regulated health
// profession. General facts, worded conditionally ("if you already have a
// qualification…") — never an assessment of the user's own qualification.
function SourceLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="text-emerald-700 underline-offset-2 underline underline-offset-2"
    >
      {children}
    </a>
  );
}

export function RecognitionNote({
  occupationField,
  defaultOpen = false,
  className = '',
}: {
  occupationField: string | null | undefined;
  defaultOpen?: boolean;
  className?: string;
}) {
  const regulated = regulatedField(occupationField);
  if (!occupationField || !regulated) return null;

  const label = occupationFieldLabel(occupationField).toLowerCase();

  return (
    <details open={defaultOpen} className={`group rounded-2xl ${className} border border-slate-200 bg-slate-50 px-4 py-3`}>
      <summary className="cursor-pointer list-none text-sm font-semibold text-slate-900 marker:hidden">
        <span className="mr-1 inline-block transition group-open:rotate-90" aria-hidden>
          ›
        </span>
        Recognition of your qualification (Anerkennung)
      </summary>

      <div className="mt-3 space-y-4 text-sm leading-6 text-slate-700">
        <p>
          If you already have a qualification in {label} from Egypt and want to work in it in Germany: this is a
          regulated profession in Germany ({regulated.germanName}), so you need official recognition to work in it.
        </p>

        <ol className="list-decimal space-y-1 pl-5">
          <li>Find the matching German profession and the authority responsible for it.</li>
          <li>Apply to that authority. You can apply from abroad.</li>
          <li>
            You get a decision: full recognition, a measure to close the differences (an adaptation course or an
            exam), or a refusal.
          </li>
        </ol>

        <p className="text-xs leading-5 text-slate-600">
          Once your documents are complete it usually takes 3–4 months, and it can cost several hundred euros. The
          authority tells you the exact cost. If a measure is needed, there is a residence permit for taking part in
          it in Germany (§ 16d of the Residence Act). Sources:{' '}
          <SourceLink href={RECOGNITION_SOURCES.procedure}>recognition portal</SourceLink>,{' '}
          <SourceLink href={RECOGNITION_SOURCES.residencePermit}>§ 16d AufenthG</SourceLink>.
        </p>

        {regulated.nursing && (
          <p className="text-xs leading-5 text-slate-600">
            For nursing: if the training isn&apos;t found equivalent, you choose between a knowledge exam and an
            adaptation course of up to 3 years. The licence normally needs German at B2. Another route is the
            3-year nursing Ausbildung in Germany. Sources:{' '}
            <SourceLink href={RECOGNITION_SOURCES.nursingMeasures}>§ 40 PflBG</SourceLink>,{' '}
            <SourceLink href={RECOGNITION_SOURCES.nursingGerman}>Regierungspräsidium Baden-Württemberg</SourceLink>.
          </p>
        )}

        <div>
          <p className="text-xs font-semibold text-slate-900">Free help</p>
          <ul className="mt-1 space-y-1.5">
            {RECOGNITION_HELP.map((help) => (
              <li key={help.name} className="text-xs leading-5 text-slate-600">
                <a
                  href={help.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-medium text-emerald-700 underline-offset-2 underline underline-offset-2"
                >
                  {help.name}
                  <ExternalLink className="h-3 w-3" aria-hidden />
                </a>
                {' — '}
                {help.what}.
              </li>
            ))}
          </ul>
        </div>

        <p className="text-[11px] leading-4 text-slate-500">
          General information, checked {RECOGNITION_CHECKED}. It isn&apos;t an assessment of your qualification:
          the responsible authority decides. NOVIRA isn&apos;t connected to the services above.{' '}
          <Link href="/free-help" className="text-emerald-700 underline underline-offset-2">
            Official help and scam warning signs
          </Link>
        </p>
      </div>
    </details>
  );
}
