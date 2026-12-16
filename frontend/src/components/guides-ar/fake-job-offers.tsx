import Link from 'next/link';
import { GuideSection, GuideShell, GuideSourceLink } from '@/components/guide-page';
import { EnglishNote } from '@/components/english-note';
import {
  EGYPT_LICENCE_CHECK,
  EMBASSY_WARNINGS,
  FEE_RULES,
  FREE_HELP_CHECKED,
  WARNING_SIGNS,
  type SourcedFact,
} from '@/lib/free-help';
import { localizedHref } from '@/lib/i18n';
import { CHECKED_AR } from '@/lib/i18n/messages/cards';
import { ARABIC_LINK_TEXT } from '@/lib/i18n/messages/chrome';
import { factText } from '@/lib/i18n/messages/facts';
import { GUIDE_SHELL_MESSAGES } from '@/lib/i18n/messages/guides';

// The Arabic version of app/(en)/guides/fake-job-offers (§1.7 stage C).
// Every fact is read from free-help.ts, its Arabic from FACTS_AR. Never
// names a company as a fraud: signs and rules only.

const link = 'font-semibold text-emerald-700 underline underline-offset-2';
const href = (path: string) => localizedHref(path, 'ar');
const title = (path: string) => ARABIC_LINK_TEXT[path]?.title ?? path;

export const FAKE_OFFERS_TOC_AR = [
  { id: 'signs', label: 'علامات التحذير' },
  { id: 'fees', label: 'رسوم لا تدين بها أبدًا' },
  { id: 'embassy', label: 'ما تقوله السفارة' },
  { id: 'recruiter', label: 'تحقق من شركة توظيف' },
  { id: 'check', label: 'تحقق من عرض' },
];

function FactList({ facts }: { facts: SourcedFact[] }) {
  return (
    <ul className="list-disc space-y-2 ps-5">
      {facts.map((f) => (
        <li key={f.text}>
          {factText(f.text, 'ar')}{' '}
          <span className="inline-block text-xs text-slate-500">
            (<GuideSourceLink source={{ name: f.sourceName, url: f.sourceUrl }} />)
          </span>
        </li>
      ))}
    </ul>
  );
}

export function FakeOffersGuideAr() {
  const path = '/guides/fake-job-offers';
  return (
    <GuideShell
      lang="ar"
      path={path}
      eyebrow={GUIDE_SHELL_MESSAGES.ar.eyebrow}
      title={title(path)}
      checked={CHECKED_AR[FREE_HELP_CHECKED] ?? FREE_HELP_CHECKED}
      toc={FAKE_OFFERS_TOC_AR}
      intro={
        <p>
          يجمع هذا الدليل علامات التحذير والقواعد التي تنشرها مصادر ألمانية ومصرية رسمية عن عروض العمل والأوسبيلدونغ
          والتأشيرات إلى ألمانيا، لتتمكن من فحص العرض بنفسك. وهو لا يحكم على أي شركة أو عرض بعينه.
        </p>
      }
    >
      <GuideSection id="signs" title="علامات التحذير">
        <FactList facts={WARNING_SIGNS} />
      </GuideSection>

      <GuideSection id="fees" title="رسوم يقول القانون الألماني إنك لا تدين بها أبدًا">
        <FactList facts={FEE_RULES} />
      </GuideSection>

      <GuideSection id="embassy" title="ما تحذر منه السفارة الألمانية في القاهرة">
        <FactList facts={EMBASSY_WARNINGS} />
      </GuideSection>

      <GuideSection id="recruiter" title="تحقق من شركة توظيف في مصر">
        <FactList facts={[EGYPT_LICENCE_CHECK]} />
      </GuideSection>

      <section
        id="check"
        className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6 text-center"
        data-testid="guide-cta"
      >
        <h2 className="text-lg font-bold text-slate-900">أمامك عرض الآن؟</h2>
        <p className="mt-2 text-sm text-slate-700">
          أجب عن بعض الأسئلة عنه وانظر أيًّا من علامات التحذير هذه يظهر فيه. مجانًا، ولا يغادر جهازك أي شيء تكتبه.
        </p>
        <Link
          href={href('/offer-check')}
          className="mt-4 inline-block rounded-full bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:bg-emerald-400"
        >
          تحقق من عرض
        </Link>
        <EnglishNote path="/offer-check" lang="ar" />
        <p className="mt-4 text-sm text-slate-700">
          مساعدة رسمية في مصر وألمانيا:{' '}
          <Link href={href('/free-help')} className={link}>
            المساعدة الرسمية وعلامات التحذير من الاحتيال
          </Link>
          <EnglishNote path="/free-help" lang="ar" />.
        </p>
      </section>
    </GuideShell>
  );
}
