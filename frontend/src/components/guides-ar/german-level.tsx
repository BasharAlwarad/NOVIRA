import Link from 'next/link';
import { GuideSection, GuideShell, GuideSourceLink, GuideSources } from '@/components/guide-page';
import { EnglishNote } from '@/components/english-note';
import {
  EMBASSY_CERTIFICATES,
  ENGLISH_SCORES,
  GERMAN_LEVEL_CHECKED,
  LEVEL_RULES,
  LEVEL_SOURCES,
} from '@/lib/guide-german-level';
import { ENGLISH_TESTS, GERMAN_COURSES, GERMAN_EXAMS, type Provider } from '@/lib/language-path';
import { GERMAN_LESSONS_TO_B1, SOURCES } from '@/lib/my-plan';
import { localizedHref } from '@/lib/i18n';
import { CHECKED_AR, PROVIDERS_AR } from '@/lib/i18n/messages/cards';
import { ARABIC_LINK_TEXT } from '@/lib/i18n/messages/chrome';
import { ENGLISH_SCORES_AR, GUIDE_SHELL_MESSAGES, LEVEL_RULES_AR } from '@/lib/i18n/messages/guides';

// The Arabic version of app/(en)/guides/german-level (§1.7 stage C). Same
// sections, ids and data; never says which level a reader has or will reach.

const link = 'font-semibold text-emerald-700 underline underline-offset-2';
const href = (path: string) => localizedHref(path, 'ar');
const title = (path: string) => ARABIC_LINK_TEXT[path]?.title ?? path;

export const GERMAN_LEVEL_TOC_AR = [
  { id: 'who-asks', label: 'من يطلب ماذا' },
  { id: 'certificates', label: 'الشهادات' },
  { id: 'time', label: 'كم من الوقت يستغرق' },
  { id: 'egypt', label: 'التعلم والامتحان في مصر' },
  { id: 'english', label: 'امتحانات الإنجليزية' },
];

function ProviderList({ list }: { list: Provider[] }) {
  return (
    <ul className="mt-1 space-y-1">
      {list.map((p) => (
        <li key={p.name}>
          {p.url ? <GuideSourceLink source={{ name: p.name, url: p.url }} /> : p.name} (
          {PROVIDERS_AR[p.name]?.where ?? p.where}): {PROVIDERS_AR[p.name]?.what ?? p.what}
        </li>
      ))}
    </ul>
  );
}

export function GermanLevelGuideAr() {
  const path = '/guides/german-level';
  return (
    <GuideShell
      lang="ar"
      path={path}
      eyebrow={GUIDE_SHELL_MESSAGES.ar.eyebrow}
      title={title(path)}
      checked={CHECKED_AR[GERMAN_LEVEL_CHECKED] ?? GERMAN_LEVEL_CHECKED}
      toc={GERMAN_LEVEL_TOC_AR}
      intro={
        <p>
          لسؤال «ما المستوى الذي أحتاجه؟» أكثر من إجابة، لأن من يسأل مختلف: السفارة من أجل التأشيرة، والشركة أو الجامعة
          من أجل المكان، والسلطات من أجل بعض المهن. يفصل هذا الدليل بينها، مع المصدر الرسمي لكل منها. وهو يصف القواعد
          العامة، ولا يقيّم حالة أي شخص بعينه.
        </p>
      }
    >
      <GuideSection id="who-asks" title="من يطلب أي مستوى">
        <ul className="divide-y divide-slate-100">
          {LEVEL_RULES.map((r) => {
            const ar = LEVEL_RULES_AR[r.id];
            return (
              <li key={r.id} className="py-3 first:pt-0 last:pb-0" data-testid={`level-rule-${r.id}`}>
                <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                  <span className="font-medium text-slate-900">{ar?.who ?? r.who}</span>
                  <span className="font-semibold text-emerald-800">{ar?.level ?? r.level}</span>
                </div>
                <p className="mt-1 text-slate-600">{ar?.note ?? r.note}</p>
                {r.sources.length > 0 && <GuideSources lang="ar" list={r.sources} />}
              </li>
            );
          })}
        </ul>
        <p>
          في NOVIRA، عندما يطلب إعلان مستوى لغة أعلى من المستوى المذكور في ملفك، تعرض بطاقة الإعلان المستويين معًا، مع
          أماكن التعلم في مصر. و
          <Link href={href('/assessment')} className={link}>
            التقييم المجاني
          </Link>{' '}
          هو نقطة البداية.
        </p>
      </GuideSection>

      <GuideSection id="certificates" title="الشهادات التي تقبلها السفارة">
        <p>
          لتأشيرة الأوسبيلدونغ، تذكر السفارة الألمانية في القاهرة شهادات من:{' '}
          <strong dir="ltr">{EMBASSY_CERTIFICATES.join(', ')}</strong> (كما وردت في نشرتها). وهي تطلب شهادة لغة
          (Sprachzertifikat) من إحدى هذه الجهات، لتأشيرة بدء الأوسبيلدونغ ولتأشيرة البحث عن مكان تدريب.
        </p>
        <GuideSources lang="ar" list={[SOURCES.ausbildungLeaflet]} />
      </GuideSection>

      <GuideSection id="time" title="كم من الوقت يستغرق">
        <p>
          دورة الاندماج الرسمية في ألمانيا تخطط لحوالي <strong>{GERMAN_LESSONS_TO_B1} ساعة دراسية</strong> للوصول إلى B1
          من البداية. والمدة الفعلية تعتمد على الدورة وعدد مرات دراستك. ومثال من مصر: مركز اللغة الألمانية في الجامعة
          الألمانية بالقاهرة (GUC) يخطط لحوالي 150 ساعة لكل مستوى، بمعدل 12 ساعة أسبوعيًا.
        </p>
        <p>
          تريد تقديرك الخاص؟ في صفحة{' '}
          <Link href={href('/my-plan')} className={link}>
            خطتي
          </Link>
          <EnglishNote path="/my-plan" lang="ar" /> المجانية يمكنك إدخال عدد ساعاتك أسبوعيًا؛ والنتيجة حسابك أنت.
        </p>
        <GuideSources lang="ar" list={[SOURCES.germanHours, LEVEL_SOURCES.guc]} />
      </GuideSection>

      <GuideSection id="egypt" title="أين تتعلم الألمانية وتمتحن في مصر">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <h3 className="font-semibold text-slate-900">الدورات</h3>
            <ProviderList list={GERMAN_COURSES} />
          </div>
          <div>
            <h3 className="font-semibold text-slate-900">الامتحانات</h3>
            <ProviderList list={GERMAN_EXAMS} />
          </div>
        </div>
        <p className="text-xs text-slate-500">
          الأسماء والروابط فقط: الأسعار تتغير كثيرًا، ولم نتمكن من التأكد من أي سعر وجدناه. اسأل الجهة نفسها.
        </p>
      </GuideSection>

      <GuideSection id="english" title="امتحانات الإنجليزية، للدراسة باللغة الإنجليزية">
        <p>كل جامعة تذكر الامتحانات والدرجات التي تقبلها لكل برنامج. وهذه مقارنة الدرجات بالمستويات:</p>
        <ul className="list-disc space-y-1 ps-5">
          {ENGLISH_SCORES.map((s) => (
            <li key={s.test}>
              <strong>{s.test}:</strong> {ENGLISH_SCORES_AR[s.test] ?? s.fact} <span className="inline-block">(<GuideSourceLink source={s.source} />)</span>
            </li>
          ))}
        </ul>
        <h3 className="font-semibold text-slate-900">أين تؤديها في مصر</h3>
        <ProviderList list={ENGLISH_TESTS} />
      </GuideSection>

      <section className="rounded-2xl border border-slate-200 bg-white p-6 text-sm leading-6 text-slate-700">
        <h2 className="text-lg font-bold text-slate-900">أدلة ذات صلة</h2>
        <p className="mt-2">
          <Link href={href('/guides/ausbildung-from-egypt')} className={link}>
            {title('/guides/ausbildung-from-egypt')}
          </Link>{' '}
          · الخطوات والمستندات والمبلغ الذي تطلبه السفارة.
        </p>
        <p className="mt-1">
          <Link href={href('/guides/study-from-egypt')} className={link}>
            {title('/guides/study-from-egypt')}
          </Link>
          <EnglishNote path="/guides/study-from-egypt" lang="ar" /> · الستوديين كوليج، وuni-assist، والتكاليف، وتأشيرة
          الدراسة.
        </p>
      </section>
    </GuideShell>
  );
}
