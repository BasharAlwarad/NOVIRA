import type { Metadata } from 'next';
import { pageAlternates } from '@/lib/i18n';
import Link from 'next/link';
import { GuideSection, GuideShell, GuideSourceLink, GuideSources } from '@/components/guide-page';
import { ZAB_EVALUATION_EUR } from '@/lib/my-plan';
import { occupationFieldLabel } from '@/lib/occupation-field-label';
import { RECOGNITION_CHECKED, RECOGNITION_HELP, RECOGNITION_SOURCES, REGULATED_FIELDS } from '@/lib/recognition';

export const metadata: Metadata = {
  alternates: pageAlternates('/guides/recognition', 'en'),
  title: 'Recognition of Egyptian qualifications in Germany (Anerkennung)',
  description:
    'When an Egyptian qualification needs official recognition to work in Germany, which health professions are regulated, the steps, time and cost, the rules for nurses, university degrees (ZAB), and free official advice in Egypt.',
};

// §1.6 item 3, guide 4 (docs/research/SEO-Keyword-Study.md §1). Facts from
// docs/research/Recognition-Study.md and the G3 note's legal-checked
// wording. Close to the legal line: general rules only, the authority
// decides each case, and the free official advisers are named for that.

const link = 'font-semibold text-emerald-700 underline underline-offset-2';
const src = (name: string, url: string) => ({ name, url });

const S = {
  whenNeeded: src('Anerkennung in Deutschland, professional recognition', RECOGNITION_SOURCES.whenNeeded),
  regulatedList: src('Federal Ministry of Health, health professions', RECOGNITION_SOURCES.regulatedList),
  procedure: src('Anerkennung in Deutschland, the procedure', RECOGNITION_SOURCES.procedure),
  faq: src('Anerkennung in Deutschland, FAQ', RECOGNITION_SOURCES.faq),
  residencePermit: src('§ 16d AufenthG', RECOGNITION_SOURCES.residencePermit),
  nursingMeasures: src('§ 40 PflBG', RECOGNITION_SOURCES.nursingMeasures),
  nursingAusbildung: src('§ 6 PflBG', RECOGNITION_SOURCES.nursingAusbildung),
  nursingGerman: src('Regierungspräsidium Baden-Württemberg, language skills', RECOGNITION_SOURCES.nursingGerman),
  zab: src('Anerkennung in Deutschland, evaluation of university degrees', RECOGNITION_SOURCES.zab),
  hotline: src('Anerkennung in Deutschland, hotline', RECOGNITION_SOURCES.hotline),
};

const TOC = [
  { id: 'when', label: 'When you need it' },
  { id: 'regulated', label: 'Regulated professions' },
  { id: 'how', label: 'How it works' },
  { id: 'nursing', label: 'Nurses' },
  { id: 'degrees', label: 'University degrees' },
  { id: 'help', label: 'Free advice' },
];

export default function RecognitionGuidePage() {
  const regulated = Object.entries(REGULATED_FIELDS).map(([field, r]) => ({
    field,
    label: occupationFieldLabel(field),
    germanName: r.germanName,
  }));

  return (
    <GuideShell
      path="/guides/recognition"
      eyebrow="Guide"
      title="Recognition of Egyptian qualifications"
      checked={RECOGNITION_CHECKED}
      toc={TOC}
      intro={
        <p>
          Recognition (Anerkennung) is the official comparison of a qualification from abroad with the matching German
          one. This guide collects the general rules from official sources. It isn&apos;t an assessment of anyone&apos;s
          qualification: for each case, the responsible German authority decides, and free official advisers (below)
          help with your own situation.
        </p>
      }
    >
      <GuideSection id="when" title="When you need recognition">
        <ul className="list-disc space-y-2 ps-5">
          <li>
            <strong>To work in a regulated profession</strong> in Germany with a qualification from Egypt, you need
            official recognition.
          </li>
          <li>
            <strong>For a profession that isn&apos;t regulated,</strong> recognition is not required to work in it.
          </li>
          <li>
            <strong>If you train in Germany instead</strong> (an Ausbildung), you earn the German qualification, which
            needs no recognition. See{' '}
            <Link href="/guides/ausbildung-from-egypt" className={link}>
              Ausbildung in Germany from Egypt
            </Link>
            .
          </li>
        </ul>
        <GuideSources list={[S.whenNeeded, S.procedure]} />
      </GuideSection>

      <GuideSection id="regulated" title="Regulated health professions">
        <p>These health professions are regulated by federal law (the Federal Ministry of Health&apos;s list):</p>
        <ul className="grid gap-x-4 gap-y-2 sm:grid-cols-2" data-testid="regulated-list">
          {regulated.map((r) => (
            <li key={r.field}>
              <span className="font-medium text-slate-900">{r.label}</span>
              <span className="block text-xs text-slate-500" lang="de">
                {r.germanName}
              </span>
            </li>
          ))}
        </ul>
        <p>
          Other professions, such as teaching, childcare, engineering titles and some skilled trades, may follow
          rules that differ by state or apply only in part. This guide doesn&apos;t cover them: check them with the official
          portal or the advisers below.
        </p>
        <GuideSources list={[S.regulatedList]} />
      </GuideSection>

      <GuideSection id="how" title="How it works, how long, what it costs">
        <ol className="list-decimal space-y-1 ps-5">
          <li>Find the matching German profession and the authority responsible for it.</li>
          <li>Apply to that authority. You can apply from abroad.</li>
          <li>
            You get a decision: full recognition, a measure to close the differences (an adaptation course or an exam),
            or a refusal.
          </li>
        </ol>
        <p>
          The authority confirms receipt within a month. Once your documents are complete it usually takes 3 to 4
          months, and it can take longer. An employer in Germany can request an accelerated procedure for a worker from
          outside the EU, which takes about 2 months. It can cost several hundred euros; the authority tells you the
          exact cost.
        </p>
        <p>
          If a measure is needed, there is a residence permit for taking part in it in Germany (§ 16d of the Residence
          Act).
        </p>
        <GuideSources list={[S.procedure, S.faq, S.residencePermit]} />
      </GuideSection>

      <GuideSection id="nursing" title="Nurses with a qualification from Egypt">
        <ul className="list-disc space-y-2 ps-5">
          <li>
            If the training isn&apos;t found equivalent, you choose between a knowledge exam (Kenntnisprüfung) and an
            adaptation course (Anpassungslehrgang) of up to 3 years.
          </li>
          <li>The licence normally needs German at B2, with listed exceptions.</li>
          <li>Another route is the 3-year nursing Ausbildung in Germany.</li>
        </ul>
        <GuideSources list={[S.nursingMeasures, S.nursingGerman, S.nursingAusbildung]} />
      </GuideSection>

      <GuideSection id="degrees" title="University degrees">
        <p>
          For a university degree from abroad, the ZAB (the central office for foreign education) can issue a
          statement comparing it with German degrees. It costs €{ZAB_EVALUATION_EUR} and
          takes up to 3 months.
        </p>
        <GuideSources list={[S.zab]} />
      </GuideSection>

      <GuideSection id="help" title="Free official advice">
        <ul className="space-y-2">
          {RECOGNITION_HELP.map((h) => (
            <li key={h.url}>
              <GuideSourceLink source={{ name: h.name, url: h.url }} />: {h.what}.
            </li>
          ))}
          <li>
            <GuideSourceLink source={S.hotline} />: phone advice in German and English, including recognition;
            international call rates apply.
          </li>
        </ul>
        <p className="text-xs text-slate-500">
          NOVIRA isn&apos;t connected to these services. More official help and the warning signs of a fake offer:{' '}
          <Link href="/free-help" className="text-emerald-700 underline underline-offset-2">
            Official help and scam warning signs
          </Link>
          .
        </p>
      </GuideSection>
    </GuideShell>
  );
}
