import type { Metadata } from 'next';
import { pageAlternates } from '@/lib/i18n';
import Link from 'next/link';
import { GuideSection, GuideShell, GuideSources } from '@/components/guide-page';
import {
  BW_NON_EU_TUITION_PER_SEMESTER_EUR,
  LEGALISATION_FEE_EUR,
  LEGALISATION_TLS_FEE_EUR,
  MY_PLAN_CHECKED,
  RESIDENCE_PERMIT_FEE_EUR,
  SEMESTER_CONTRIBUTION_MAX_EUR,
  SEMESTER_CONTRIBUTION_MIN_EUR,
  SOURCES,
  STUDENT_FUNDS_PER_MONTH_EUR,
  STUDENT_FUNDS_PER_YEAR_EUR,
  STUDENT_LIVING_COSTS_MAX_EUR,
  STUDENT_LIVING_COSTS_MIN_EUR,
  STUDY_SEARCH_FUNDS_PER_MONTH_EUR,
  UNI_ASSIST_FIRST_EUR,
  UNI_ASSIST_FURTHER_EUR,
  VISA_FEE_EUR,
} from '@/lib/my-plan';

export const metadata: Metadata = {
  alternates: pageAlternates('/guides/study-from-egypt', 'en'),
  title: 'Studying in Germany from Egypt: Studienkolleg, uni-assist, costs, visa',
  description:
    'How to get from Egypt to a German university: the Thanaweya Amma and the Studienkolleg, applying through uni-assist, tuition and living costs, the €11,904 blocked account, and the student visa. Official sources, checked December 2026.',
};

// §1.6 item 3, guide 3 (docs/research/SEO-Keyword-Study.md §1). Facts from
// docs/research/My-Plan-Study.md, imported from my-plan.ts; deadlines are not
// given as dates because each programme sets its own.

const link = 'font-semibold text-emerald-700 underline underline-offset-2';
const eur = (n: number) => `€${n.toLocaleString('en')}`;

const TOC = [
  { id: 'access', label: 'University access' },
  { id: 'language', label: 'Language' },
  { id: 'apply', label: 'Applying' },
  { id: 'money', label: 'Costs and money' },
  { id: 'visa', label: 'Visa and arrival' },
  { id: 'funding', label: 'Scholarships' },
];

export default function StudyFromEgyptPage() {
  return (
    <GuideShell
      path="/guides/study-from-egypt"
      eyebrow="Guide"
      title="Studying in Germany from Egypt"
      checked={MY_PLAN_CHECKED}
      toc={TOC}
      intro={
        <p>
          What official German sources say about the way from Egypt to a German university: whether your school
          certificate gives access, the language, applying, the money, and the student visa. It describes the general
          rules; it doesn&apos;t assess anyone&apos;s own case.
        </p>
      }
    >
      <GuideSection id="access" title="University access: the Thanaweya Amma and the Studienkolleg">
        <p>
          The Goethe-Institut in Egypt names the Thanaweya Amma as a school certificate that alone usually gives no
          direct access to a German university. The usual route is then a one-year <strong>Studienkolleg</strong>, which
          prepares for the Feststellungsprüfung, the exam that opens university access.
        </p>
        <p>
          The Goethe-Institut runs a &quot;Studienkolleg Ägypten&quot; for science and engineering; it asks for German
          at B1 to start. Whether this applies to a particular certificate is decided by uni-assist or the university,
          not by a general rule.
        </p>
        <GuideSources list={[SOURCES.studienkolleg]} />
      </GuideSection>

      <GuideSection id="language" title="Language">
        <p>
          Each programme sets its own language level and the certificates it accepts: German for German-taught degrees,
          and for English-taught ones the English tests the programme names, for example IELTS or TOEFL. Who asks for which level, and where to
          learn and take exams in Egypt, is in the guide{' '}
          <Link href="/guides/german-level" className={link}>
            The German level you need
          </Link>
          .
        </p>
      </GuideSection>

      <GuideSection id="apply" title="Applying">
        <ul className="list-disc space-y-2 ps-5">
          <li>
            <strong>Deadlines:</strong> each programme sets its own. Check it on the programme page.
          </li>
          <li>
            <strong>uni-assist:</strong> many universities have applications from abroad checked by uni-assist. It
            usually needs 4 to 6 weeks (4 to 5 for Africa and the Middle East), so submit well before the deadline.
          </li>
          <li>
            <strong>uni-assist fees:</strong> {eur(UNI_ASSIST_FIRST_EUR)} for the first programme in a semester and{' '}
            {eur(UNI_ASSIST_FURTHER_EUR)} for each further one. Some universities pay this for you.
          </li>
          <li>
            <strong>Documents:</strong> Egyptian certificates need a stamp from the Egyptian Ministry of Foreign
            Affairs, a German translation, and legalisation by the German Embassy ({eur(LEGALISATION_FEE_EUR)} per
            document, plus {eur(LEGALISATION_TLS_FEE_EUR)} at TLScontact). Egypt does not use the Apostille.
          </li>
        </ul>
        <GuideSources list={[SOURCES.uniAssistTime, SOURCES.uniAssistFees, SOURCES.legalisation]} />
      </GuideSection>

      <GuideSection id="money" title="Costs, and the money the embassy asks you to show">
        <ul className="list-disc space-y-2 ps-5">
          <li>
            <strong>Tuition:</strong> public universities charge none, except Baden-Württemberg, which charges students
            from outside the EU {eur(BW_NON_EU_TUITION_PER_SEMESTER_EUR)} a semester; Bavaria may charge too.
          </li>
          <li>
            <strong>Semester contribution:</strong> students pay one each semester, about {eur(SEMESTER_CONTRIBUTION_MIN_EUR)}{' '}
            to {eur(SEMESTER_CONTRIBUTION_MAX_EUR)}.
          </li>
          <li>
            <strong>Living costs:</strong> DAAD puts them at about {eur(STUDENT_LIVING_COSTS_MIN_EUR)} to{' '}
            {eur(STUDENT_LIVING_COSTS_MAX_EUR)} a month.
          </li>
          <li>
            <strong>Money to show for the visa (not a cost):</strong> the embassy asks students for at least{' '}
            {eur(STUDENT_FUNDS_PER_MONTH_EUR)} a month, which at the application means{' '}
            <strong>{eur(STUDENT_FUNDS_PER_YEAR_EUR)}</strong> for one year. A blocked account is one way; a formal
            obligation letter from someone in Germany or a scholarship are others. The embassy only accepts the official
            opening confirmation that shows the total paid in and the monthly amount.
          </li>
        </ul>
        <p>
          For a total with your own numbers, the free{' '}
          <Link href="/my-plan" className={link}>
            My plan
          </Link>{' '}
          page has a cost calculator.
        </p>
        <GuideSources list={[SOURCES.daadCosts, SOURCES.studyPage]} />
      </GuideSection>

      <GuideSection id="visa" title="Visa and arrival">
        <ul className="list-disc space-y-2 ps-5">
          <li>
            Apply as soon as you have the admission letter: German authorities usually have to agree, and the embassy
            says to allow at least eight weeks. Fill in the VIDEX form online and book the appointment at TLScontact.
            The visa fee is {eur(VISA_FEE_EUR)}, paid in Egyptian pounds.
          </li>
          <li>
            No admission yet? There is also a visa to look for a study place; the embassy asks for at least{' '}
            {eur(STUDY_SEARCH_FUNDS_PER_MONTH_EUR)} a month for it.
          </li>
          <li>
            If you travel before enrolling, you need private &quot;incoming&quot; health insurance until enrolment.
          </li>
          <li>
            The embassy says to book the flight only after the visa is issued. After arrival, the local foreigners&apos;
            office issues the residence permit; the fee is {eur(RESIDENCE_PERMIT_FEE_EUR)}.
          </li>
        </ul>
        <GuideSources list={[SOURCES.studyPage, SOURCES.residencePermit]} />
      </GuideSection>

      <GuideSection id="funding" title="Scholarships and funding">
        <p>
          NOVIRA&apos;s free{' '}
          <Link href="/funding" className={link}>
            funding finder
          </Link>{' '}
          lists scholarships and programmes open to people from Egypt, from official sources, each with its own
          conditions and deadline.
        </p>
      </GuideSection>

      <section className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6 text-center" data-testid="guide-cta">
        <h2 className="text-lg font-bold text-slate-900">See which programmes fit your profile</h2>
        <p className="mt-2 text-sm text-slate-700">
          The free assessment shows how your profile compares with the stated requirements of real university
          programmes and Ausbildung listings.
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
