import type { Metadata } from 'next';
import { pageAlternates } from '@/lib/i18n';
import Link from 'next/link';
import { GuideSection, GuideShell, GuideSourceLink, GuideSources } from '@/components/guide-page';
import {
  EMBASSY_CERTIFICATES,
  ENGLISH_SCORES,
  GERMAN_LEVEL_CHECKED,
  LEVEL_RULES,
  LEVEL_SOURCES,
} from '@/lib/guide-german-level';
import { ENGLISH_TESTS, GERMAN_COURSES, GERMAN_EXAMS, type Provider } from '@/lib/language-path';
import { GERMAN_LESSONS_TO_B1, SOURCES } from '@/lib/my-plan';

export const metadata: Metadata = {
  alternates: pageAlternates('/guides/german-level', 'en'),
  title: 'German level you need for an Ausbildung or university in Germany',
  description:
    'Which German level is asked for, and by whom: B1 for the Ausbildung visa from Egypt, what companies and universities ask, B2 for nurses, English tests for English-taught degrees, and where to learn and take exams in Egypt.',
};

// §1.6 item 3, guide 2 (docs/research/SEO-Keyword-Study.md §1: search
// results mix the legal minimum with employer practice). Keeps "who asks"
// apart; never says which level a reader has or will reach.

const link = 'font-semibold text-emerald-700 underline underline-offset-2';

const TOC = [
  { id: 'who-asks', label: 'Who asks for what' },
  { id: 'certificates', label: 'Certificates' },
  { id: 'time', label: 'How long it takes' },
  { id: 'egypt', label: 'Learn and test in Egypt' },
  { id: 'english', label: 'English tests' },
];

function ProviderList({ list }: { list: Provider[] }) {
  return (
    <ul className="mt-1 space-y-1">
      {list.map((p) => (
        <li key={p.name}>
          {p.url ? <GuideSourceLink source={{ name: p.name, url: p.url }} /> : p.name} ({p.where}): {p.what}
        </li>
      ))}
    </ul>
  );
}

export default function GermanLevelGuidePage() {
  return (
    <GuideShell
      path="/guides/german-level"
      eyebrow="Guide"
      title="The German level you need"
      checked={GERMAN_LEVEL_CHECKED}
      toc={TOC}
      intro={
        <p>
          &quot;Which level do I need?&quot; has more than one answer, because different people ask: the embassy for the
          visa, the company or university for the place, and the authorities for some jobs. This guide keeps them
          apart, with the official source for each. It describes the general rules; it doesn&apos;t assess anyone&apos;s
          own case.
        </p>
      }
    >
      <GuideSection id="who-asks" title="Who asks for which level">
        <ul className="divide-y divide-slate-100">
          {LEVEL_RULES.map((r) => (
            <li key={r.id} className="py-3 first:pt-0 last:pb-0" data-testid={`level-rule-${r.id}`}>
              <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                <span className="font-medium text-slate-900">{r.who}</span>
                <span className="font-semibold text-emerald-800">{r.level}</span>
              </div>
              <p className="mt-1 text-slate-600">{r.note}</p>
              {r.sources.length > 0 && <GuideSources list={r.sources} />}
            </li>
          ))}
        </ul>
        <p>
          On NOVIRA, when a listing asks for a higher language level than the one in your profile, its match card
          shows both, with where to learn in Egypt. The{' '}
          <Link href="/assessment" className={link}>
            free assessment
          </Link>{' '}
          is the way in.
        </p>
      </GuideSection>

      <GuideSection id="certificates" title="Certificates the embassy accepts">
        <p>
          For the Ausbildung visa, the German Embassy in Cairo lists certificates from:{' '}
          <strong>{EMBASSY_CERTIFICATES.join(', ')}</strong> (as written on its leaflet). It asks for a language
          certificate (Sprachzertifikat) from one of these providers, for the visa to start an Ausbildung and for the
          visa to look for a training place.
        </p>
        <GuideSources list={[SOURCES.ausbildungLeaflet]} />
      </GuideSection>

      <GuideSection id="time" title="How long it takes">
        <p>
          Germany&apos;s official integration course plans about <strong>{GERMAN_LESSONS_TO_B1} lesson hours</strong>{' '}
          to reach B1 from the beginning. How long it takes depends on the course and how often you study. As one
          example from Egypt, the GUC German Centre plans about 150 hours per level, at 12 hours a week.
        </p>
        <p>
          Want your own estimate? On the free{' '}
          <Link href="/my-plan" className={link}>
            My plan
          </Link>{' '}
          page you can enter your lessons per week; the result is your own calculation.
        </p>
        <GuideSources list={[SOURCES.germanHours, LEVEL_SOURCES.guc]} />
      </GuideSection>

      <GuideSection id="egypt" title="Where to learn German and take exams in Egypt">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <h3 className="font-semibold text-slate-900">Courses</h3>
            <ProviderList list={GERMAN_COURSES} />
          </div>
          <div>
            <h3 className="font-semibold text-slate-900">Exams</h3>
            <ProviderList list={GERMAN_EXAMS} />
          </div>
        </div>
        <p className="text-xs text-slate-500">
          Names and links only: prices change often, and none we found could be confirmed. Ask the provider.
        </p>
      </GuideSection>

      <GuideSection id="english" title="English tests, for English-taught degrees">
        <p>Each university names the tests and scores it accepts for each programme. How the scores compare with the levels:</p>
        <ul className="list-disc space-y-1 ps-5">
          {ENGLISH_SCORES.map((s) => (
            <li key={s.test}>
              <strong>{s.test}:</strong> {s.fact} (<GuideSourceLink source={s.source} />)
            </li>
          ))}
        </ul>
        <h3 className="font-semibold text-slate-900">Where to take them in Egypt</h3>
        <ProviderList list={ENGLISH_TESTS} />
      </GuideSection>

      <section className="rounded-2xl border border-slate-200 bg-white p-6 text-sm leading-6 text-slate-700">
        <h2 className="text-lg font-bold text-slate-900">Related guides</h2>
        <p className="mt-2">
          <Link href="/guides/ausbildung-from-egypt" className={link}>
            Ausbildung in Germany from Egypt
          </Link>{' '}
          · the steps, documents and money the embassy asks for.
        </p>
        <p className="mt-1">
          <Link href="/guides/study-from-egypt" className={link}>
            Studying in Germany from Egypt
          </Link>{' '}
          · Studienkolleg, uni-assist, costs and the student visa.
        </p>
      </section>
    </GuideShell>
  );
}
