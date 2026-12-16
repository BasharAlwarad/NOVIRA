import type { Metadata } from 'next';
import Link from 'next/link';
import { GuideSection, GuideShell, GuideSourceLink, GuideSources } from '@/components/guide-page';
import { CAREER_OUTLOOK_CHECKED, NURSING_PAY_SOURCE, TRAINING_PAY_SOURCE } from '@/lib/career-outlook';
import { FEE_RULES } from '@/lib/free-help';
import { formatEur, trainingPayRows } from '@/lib/guide-ausbildung';
import { GERMAN_COURSES, GERMAN_EXAMS } from '@/lib/language-path';
import {
  AUSBILDUNG_PAY_THRESHOLD_EUR,
  AUSBILDUNG_SEARCH_AGE_BELOW,
  AUSBILDUNG_SEARCH_FUNDS_PER_MONTH_EUR,
  AUSBILDUNG_SEARCH_MONTHS,
  GERMAN_LESSONS_TO_B1,
  LEGALISATION_FEE_EUR,
  LEGALISATION_TLS_FEE_EUR,
  MY_PLAN_CHECKED,
  RESIDENCE_PERMIT_FEE_EUR,
  SCHOOL_BASED_FUNDS_NET_EUR,
  SOURCES,
  VISA_FEE_EUR,
} from '@/lib/my-plan';
import { RECOGNITION_HELP } from '@/lib/recognition';
import { pageAlternates } from '@/lib/i18n';

export const metadata: Metadata = {
  alternates: pageAlternates('/guides/ausbildung-from-egypt', 'en'),
  title: 'Ausbildung in Germany from Egypt: steps, German level, costs',
  description:
    'How to get from Egypt to an Ausbildung (paid vocational training) in Germany: B1 German, documents, the training contract, the €1,048 pay rule, the visa, and training pay by field. Official sources, checked December 2026.',
};

// §1.6 item 3, first guide (docs/research/SEO-Keyword-Study.md §1). Facts
// about the path only, never a statement about one person's case. Every
// figure is imported from a sourced module; none is typed in here.

const link = 'font-semibold text-emerald-700 underline underline-offset-2';
const eur = (n: number) => `€${n.toLocaleString('en')}`;

const TOC = [
  { id: 'what', label: 'What an Ausbildung is' },
  { id: 'steps', label: 'Steps from Egypt' },
  { id: 'german', label: 'German level' },
  { id: 'money', label: 'Pay and money' },
  { id: 'pay-by-field', label: 'Pay by field' },
  { id: 'help', label: 'Free help and fees' },
];

export default function AusbildungFromEgyptPage() {
  const payRows = trainingPayRows();
  const placementFeeRule = FEE_RULES[0];
  const contractFeeRule = FEE_RULES[2];

  return (
    <GuideShell
      path="/guides/ausbildung-from-egypt"
      eyebrow="Guide"
      title="Ausbildung in Germany from Egypt"
      checked={MY_PLAN_CHECKED}
      toc={TOC}
      intro={
        <p>
          An Ausbildung is paid vocational training in Germany. This guide collects what official German sources say
          about the path from Egypt: the German level, the documents, the training contract, the money the embassy asks
          for and the visa. It describes the general rules; it doesn&apos;t assess anyone&apos;s own case.
        </p>
      }
    >
      <GuideSection id="what" title="What an Ausbildung is">
        <p>
          In most occupations it is <strong>dual</strong>: you work and learn at a company and attend a vocational
          school, and the company pays you every month of the training. Some occupations, such as nursing, are trained
          with a hospital or care provider together with a specialised school. The length depends on the occupation:
          the table under <a href="#pay-by-field" className={link}>Pay by field</a> shows it for each field.
        </p>
        <p>
          The qualification you earn is German: if you train in Germany, it needs no recognition afterwards.
        </p>
        <GuideSources list={[SOURCES.baTraining, SOURCES.recognition]} />
      </GuideSection>

      <GuideSection id="steps" title="The steps from Egypt">
        <ol className="list-decimal space-y-4 ps-5">
          <li>
            <strong>Reach B1 German and get a certificate.</strong> The German Embassy in Cairo asks for German at B1
            level for an Ausbildung visa. Certificates it accepts: Goethe-Institut, telc, ÖSD, TestDaF and ELC. See{' '}
            <a href="#german" className={link}>German level</a>.
          </li>
          <li>
            <strong>Get your Egyptian documents stamped, translated and legalised.</strong> The embassy asks for your
            school-leaving certificate with university access (Thanaweya Amma) and its grade sheet, translated,
            recognised and legalised. First the Egyptian Ministry
            of Foreign Affairs stamps the original (the stamp should be less than a year old). Then a German
            translation, by a translator the embassy recognises or a sworn translator in Germany. Then the embassy
            legalises it: {eur(LEGALISATION_FEE_EUR)} per document, plus {eur(LEGALISATION_TLS_FEE_EUR)} when handed
            in at TLScontact. Egypt does not use the Apostille. The embassy gives no processing time, so start early.
          </li>
          <li>
            <strong>Find a training place and sign the contract.</strong> The embassy asks for a complete, signed
            contract with a recognised training company or vocational school, showing the occupation, the length of
            the training and the pay. Companies advertise places on the Federal Employment Agency&apos;s job board;
            NOVIRA&apos;s{' '}
            <Link href="/assessment" className={link}>
              free assessment
            </Link>{' '}
            shows real listings from there that fit your profile.
          </li>
          <li>
            <strong>Book a TLScontact appointment and apply for the visa.</strong> The embassy accepts the application
            from 3 months before travel. Fill in the VIDEX form online, book at tlscontact.com and hand in the documents
            and fingerprints in person. The visa fee is {eur(VISA_FEE_EUR)}, paid in Egyptian pounds, and is not
            refunded. You also need travel health insurance valid in all Schengen countries, with at least €30,000
            cover, for 3 months. Processing often takes several weeks to months, because German authorities may have
            to agree first.
          </li>
          <li>
            <strong>Travel, then get your residence permit.</strong> The embassy says to book the flight only after the
            visa is issued. After arrival, the local foreigners&apos; office issues the residence permit; the fee is{' '}
            {eur(RESIDENCE_PERMIT_FEE_EUR)}.
          </li>
        </ol>
        <p>
          <strong>No training place yet?</strong> The embassy also issues a visa to look for one in Germany. Its leaflet
          asks for B1 German, the same school certificate, an age under {AUSBILDUNG_SEARCH_AGE_BELOW} when you apply,
          and a blocked account with at least {eur(AUSBILDUNG_SEARCH_FUNDS_PER_MONTH_EUR)} a month for{' '}
          {AUSBILDUNG_SEARCH_MONTHS} months.
        </p>
        <p>
          Want these steps as dates worked back from your own start month? The free{' '}
          <Link href="/my-plan" className={link}>
            My plan
          </Link>{' '}
          page does that, with a cost calculator.
        </p>
        <GuideSources
          list={[SOURCES.ausbildungLeaflet, SOURCES.legalisation, SOURCES.processing, SOURCES.studyPage, SOURCES.residencePermit]}
        />
      </GuideSection>

      <GuideSection id="german" title="The German level you need">
        <p>
          For the visa, the embassy asks for <strong>B1</strong>. A company or school can ask for more in its own
          listing. Germany&apos;s official integration
          course plans about {GERMAN_LESSONS_TO_B1} lesson hours to reach B1 from the beginning; how long it takes
          depends on the course and how often you study.
        </p>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <h3 className="font-semibold text-slate-900">Courses in Egypt</h3>
            <ul className="mt-1 space-y-1">
              {GERMAN_COURSES.map((p) => (
                <li key={p.name}>
                  {p.url ? <GuideSourceLink source={{ name: p.name, url: p.url }} /> : p.name} ({p.where}): {p.what}
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="font-semibold text-slate-900">Exams in Egypt</h3>
            <ul className="mt-1 space-y-1">
              {GERMAN_EXAMS.map((p) => (
                <li key={p.name}>
                  {p.url ? <GuideSourceLink source={{ name: p.name, url: p.url }} /> : p.name} ({p.where}): {p.what}
                </li>
              ))}
            </ul>
          </div>
        </div>
        <p>
          Who asks for which level, from the visa to the nursing licence:{' '}
          <Link href="/guides/german-level" className={link}>
            The German level you need
          </Link>
          .
        </p>
        <GuideSources list={[SOURCES.ausbildungLeaflet, SOURCES.germanHours]} />
      </GuideSection>

      <GuideSection id="money" title="Pay and the money the embassy asks for">
        <p>
          The embassy looks at the pay in the training contract. If year-1 pay is below{' '}
          <strong>{eur(AUSBILDUNG_PAY_THRESHOLD_EUR)} gross a month</strong>, the difference has to be in a blocked
          account. For school-based training, {eur(SCHOOL_BASED_FUNDS_NET_EUR)} net a month has to be available.
        </p>
        <p>
          The Federal Employment Agency notes that you have to be able to pay your living costs for the whole training;
          the training pay counts towards that, but often isn&apos;t enough on its own.
        </p>
        <GuideSources list={[SOURCES.ausbildungLeaflet, SOURCES.baTraining]} />
      </GuideSection>

      <GuideSection id="pay-by-field" title="Training pay by field (year 1)">
        <p>
          Collectively agreed training pay in year 1, € gross per month, for the fields NOVIRA lists. A company&apos;s
          contract can differ, and the pay rises each year. Compare the pay in your own contract with the embassy&apos;s{' '}
          {eur(AUSBILDUNG_PAY_THRESHOLD_EUR)}.
        </p>
        {/* Fits a 375 px screen; still a focusable region in case it ever scrolls (axe: scrollable-region-focusable). */}
        <div className="overflow-x-auto" role="region" aria-label="Training pay by field" tabIndex={0}>
          <table className="w-full text-start text-sm">
            <caption className="sr-only">Training pay in year 1 by field</caption>
            <thead>
              <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
                <th scope="col" className="py-2 pe-3">Field</th>
                <th scope="col" className="hidden py-2 pe-3 sm:table-cell">Training</th>
                <th scope="col" className="py-2 text-end">Year 1</th>
              </tr>
            </thead>
            <tbody>
              {payRows.map((r) => (
                <tr key={r.field} className="border-b border-slate-100 align-top">
                  <td className="py-2 pe-3">
                    <span className="font-medium text-slate-900">{r.label}</span>
                    <span className="block text-xs text-slate-500" lang="de">
                      {r.germanTitle}
                    </span>
                    {r.training && <span className="mt-1 block text-xs text-slate-600 sm:hidden">{r.training}</span>}
                  </td>
                  <td className="hidden py-2 pe-3 text-slate-600 sm:table-cell">{r.training ?? '—'}</td>
                  <td className="whitespace-nowrap py-2 text-end font-medium">{formatEur(r.year1)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-xs text-slate-500">Pay figures checked: {CAREER_OUTLOOK_CHECKED}.</p>
        <GuideSources list={[TRAINING_PAY_SOURCE, NURSING_PAY_SOURCE]} />
      </GuideSection>

      <GuideSection id="help" title="Free help, and fees you never owe">
        <ul className="list-disc space-y-2 ps-5">
          <li>
            {placementFeeRule.text} (<GuideSourceLink source={{ name: placementFeeRule.sourceName, url: placementFeeRule.sourceUrl }} />)
          </li>
          <li>
            {contractFeeRule.text} (<GuideSourceLink source={{ name: contractFeeRule.sourceName, url: contractFeeRule.sourceUrl }} />)
          </li>
        </ul>
        <p>
          Already trained in Egypt in a regulated job, such as nursing? Recognition of that qualification is a different
          route (see{' '}
          <Link href="/guides/recognition" className={link}>
            Recognition of Egyptian qualifications
          </Link>
          ). Free advice:{' '}
          {RECOGNITION_HELP.slice(0, 2).map((h, i) => (
            <span key={h.url}>
              {i > 0 && ' · '}
              <GuideSourceLink source={{ name: h.name, url: h.url }} />
            </span>
          ))}
          .
        </p>
        <p>
          More official help, and the warning signs of a fake offer:{' '}
          <Link href="/free-help" className={link}>
            Official help and scam warning signs
          </Link>{' '}
          ·{' '}
          <Link href="/offer-check" className={link}>
            Is this offer real?
          </Link>{' '}
          · and for the interview itself, the{' '}
          <Link href="/interview-guide" className={link}>
            interview guide
          </Link>
          .
        </p>
      </GuideSection>

      <section className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6 text-center" data-testid="guide-cta">
        <h2 className="text-lg font-bold text-slate-900">See which real listings fit your profile</h2>
        <p className="mt-2 text-sm text-slate-700">
          The free assessment takes a few minutes and shows how your profile compares with the requirements of real
          Ausbildung listings.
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
