import Link from 'next/link';
import { GuideSection, GuideShell, GuideSourceLink, GuideSources } from '@/components/guide-page';
import { EnglishNote } from '@/components/english-note';
import { CAREER_OUTLOOK_CHECKED, NURSING_PAY_SOURCE, TRAINING_PAY_SOURCE } from '@/lib/career-outlook';
import { FEE_RULES } from '@/lib/free-help';
import { trainingPayRows } from '@/lib/guide-ausbildung';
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
import { localizedHref } from '@/lib/i18n';
import { occupationFieldName } from '@/lib/i18n/messages/assessment';
import { CHECKED_AR, PROVIDERS_AR, cardText } from '@/lib/i18n/messages/cards';
import { ARABIC_LINK_TEXT } from '@/lib/i18n/messages/chrome';
import { factText } from '@/lib/i18n/messages/facts';
import { GUIDE_SHELL_MESSAGES } from '@/lib/i18n/messages/guides';

// The Arabic version of app/(en)/guides/ausbildung-from-egypt (§1.7 stage C).
// Same sections and ids, every figure and source imported from the same
// modules as the English page (e2e/arabic.spec.ts compares them). Facts
// about the path only, never a statement about one person's case.

const link = 'font-semibold text-emerald-700 underline underline-offset-2';
const eur = (n: number) => `${n.toLocaleString('en')} يورو`;
const eurRange = (v: number | [number, number]) => (Array.isArray(v) ? `${eur(v[0])}–${eur(v[1])}` : eur(v));
const checked = (date: string) => CHECKED_AR[date] ?? date;
const href = (path: string) => localizedHref(path, 'ar');
const title = (path: string) => ARABIC_LINK_TEXT[path]?.title ?? path;

export const AUSBILDUNG_TOC_AR = [
  { id: 'what', label: 'ما هو الأوسبيلدونغ' },
  { id: 'steps', label: 'الخطوات من مصر' },
  { id: 'german', label: 'مستوى الألمانية' },
  { id: 'money', label: 'الأجر والمال' },
  { id: 'pay-by-field', label: 'الأجر حسب المجال' },
  { id: 'help', label: 'مساعدة مجانية ورسوم' },
];

export function AusbildungGuideAr() {
  const payRows = trainingPayRows();
  const placementFeeRule = FEE_RULES[0];
  const contractFeeRule = FEE_RULES[2];
  const path = '/guides/ausbildung-from-egypt';

  return (
    <GuideShell
      lang="ar"
      path={path}
      eyebrow={GUIDE_SHELL_MESSAGES.ar.eyebrow}
      title={title(path)}
      checked={checked(MY_PLAN_CHECKED)}
      toc={AUSBILDUNG_TOC_AR}
      intro={
        <p>
          الأوسبيلدونغ (Ausbildung) هو تدريب مهني مدفوع الأجر في ألمانيا. يجمع هذا الدليل ما تقوله المصادر الألمانية الرسمية
          عن الطريق من مصر: مستوى اللغة الألمانية، والمستندات، وعقد التدريب، والمبلغ الذي تطلبه السفارة، والتأشيرة. وهو يصف
          القواعد العامة، ولا يقيّم حالة أي شخص بعينه.
        </p>
      }
    >
      <GuideSection id="what" title="ما هو الأوسبيلدونغ">
        <p>
          في معظم المهن يكون <strong>مزدوجًا</strong>: تعمل وتتعلم في شركة وتحضر مدرسة مهنية، وتدفع لك الشركة أجرًا كل شهر
          طوال مدة التدريب. وبعض المهن، مثل التمريض، يكون التدريب فيها مع مستشفى أو جهة رعاية بالتعاون مع مدرسة متخصصة. وتختلف
          المدة حسب المهنة: الجدول في قسم <a href="#pay-by-field" className={link}>الأجر حسب المجال</a> يوضحها لكل مجال.
        </p>
        <p>المؤهل الذي تحصل عليه ألماني: إذا تدربت في ألمانيا، فلا يحتاج إلى معادلة أو اعتراف بعد ذلك.</p>
        <GuideSources lang="ar" list={[SOURCES.baTraining, SOURCES.recognition]} />
      </GuideSection>

      <GuideSection id="steps" title="الخطوات من مصر">
        <ol className="list-decimal space-y-4 ps-5">
          <li>
            <strong>الوصول إلى مستوى B1 في الألمانية والحصول على شهادة.</strong> السفارة الألمانية في القاهرة تطلب مستوى B1
            في الألمانية لتأشيرة الأوسبيلدونغ. الشهادات التي تقبلها: معهد جوته (Goethe-Institut)، وtelc، وÖSD، وTestDaF،
            وELC. انظر قسم <a href="#german" className={link}>مستوى الألمانية</a>.
          </li>
          <li>
            <strong>توثيق مستنداتك المصرية وترجمتها وتصديقها.</strong> تطلب السفارة شهادة إتمام المرحلة الثانوية التي تؤهل
            للالتحاق بالجامعة (الثانوية العامة) مع بيان الدرجات، مترجمة ومعترفًا بها ومصدّقة. أولًا تختم وزارة الخارجية
            المصرية الأصل (ويُفضَّل أن يكون عمر الختم أقل من سنة). ثم ترجمة إلى الألمانية لدى مترجم تعترف به السفارة أو مترجم
            محلّف في ألمانيا. ثم تصدّقها السفارة: {eur(LEGALISATION_FEE_EUR)} لكل مستند، بالإضافة إلى{' '}
            {eur(LEGALISATION_TLS_FEE_EUR)} عند التقديم عبر TLScontact. مصر لا تعمل بنظام الأبوستيل (Apostille). ولا تحدد
            السفارة مدة للمعالجة، لذا ابدأ مبكرًا.
          </li>
          <li>
            <strong>إيجاد مكان تدريب وتوقيع العقد.</strong> تطلب السفارة عقدًا كاملًا موقّعًا مع شركة تدريب أو مدرسة مهنية
            معترف بها، يذكر المهنة ومدة التدريب والأجر. تعلن الشركات عن الأماكن في بوابة الوظائف التابعة للوكالة الاتحادية
            للتوظيف؛ و
            <Link href={href('/assessment')} className={link}>
              التقييم المجاني
            </Link>{' '}
            في NOVIRA يعرض إعلانات حقيقية منها تناسب ملفك.
          </li>
          <li>
            <strong>حجز موعد في TLScontact والتقديم على التأشيرة.</strong> تقبل السفارة الطلب قبل السفر بـ 3 أشهر. املأ
            استمارة VIDEX عبر الإنترنت، واحجز موعدًا على tlscontact.com، وسلّم المستندات وبصمات الأصابع بنفسك. رسم التأشيرة{' '}
            {eur(VISA_FEE_EUR)}، يُدفع بالجنيه المصري ولا يُسترد. وتحتاج أيضًا إلى تأمين صحي للسفر صالح في كل دول شنغن، بتغطية
            لا تقل عن 30,000 يورو، لمدة 3 أشهر. وتستغرق المعالجة غالبًا عدة أسابيع إلى أشهر، لأن السلطات الألمانية قد تحتاج إلى
            الموافقة أولًا.
          </li>
          <li>
            <strong>السفر، ثم الحصول على تصريح الإقامة.</strong> تنصح السفارة بحجز تذكرة الطيران فقط بعد صدور التأشيرة. وبعد
            الوصول، يصدر مكتب شؤون الأجانب المحلي تصريح الإقامة؛ ورسمه {eur(RESIDENCE_PERMIT_FEE_EUR)}.
          </li>
        </ol>
        <p>
          <strong>لا يوجد مكان تدريب بعد؟</strong> تصدر السفارة أيضًا تأشيرة للبحث عن مكان تدريب داخل ألمانيا. نشرتها تطلب
          مستوى B1 في الألمانية، والشهادة الدراسية نفسها، وعمرًا أقل من {AUSBILDUNG_SEARCH_AGE_BELOW} عامًا عند التقديم،
          وحسابًا بنكيًا مغلقًا فيه {eur(AUSBILDUNG_SEARCH_FUNDS_PER_MONTH_EUR)} على الأقل شهريًا لمدة{' '}
          {AUSBILDUNG_SEARCH_MONTHS} أشهر.
        </p>
        <p>
          تريد هذه الخطوات بتواريخ محسوبة رجوعًا من شهر البدء الذي تريده؟ صفحة{' '}
          <Link href={href('/my-plan')} className={link}>
            خطتي
          </Link>
          <EnglishNote path="/my-plan" lang="ar" /> المجانية تفعل ذلك، مع حاسبة للتكاليف.
        </p>
        <GuideSources
          lang="ar"
          list={[SOURCES.ausbildungLeaflet, SOURCES.legalisation, SOURCES.processing, SOURCES.studyPage, SOURCES.residencePermit]}
        />
      </GuideSection>

      <GuideSection id="german" title="مستوى الألمانية الذي تحتاجه">
        <p>
          للتأشيرة، تطلب السفارة مستوى <strong>B1</strong>. ويمكن للشركة أو المدرسة أن تطلب مستوى أعلى في إعلانها. دورة
          الاندماج الرسمية في ألمانيا تخطط لحوالي {GERMAN_LESSONS_TO_B1} ساعة دراسية للوصول إلى B1 من البداية؛ والمدة الفعلية
          تعتمد على الدورة وعدد مرات دراستك.
        </p>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <h3 className="font-semibold text-slate-900">دورات في مصر</h3>
            <ul className="mt-1 space-y-1">
              {GERMAN_COURSES.map((p) => (
                <li key={p.name}>
                  {p.url ? <GuideSourceLink source={{ name: p.name, url: p.url }} /> : p.name} (
                  {PROVIDERS_AR[p.name]?.where ?? p.where}): {PROVIDERS_AR[p.name]?.what ?? p.what}
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="font-semibold text-slate-900">امتحانات في مصر</h3>
            <ul className="mt-1 space-y-1">
              {GERMAN_EXAMS.map((p) => (
                <li key={p.name}>
                  {p.url ? <GuideSourceLink source={{ name: p.name, url: p.url }} /> : p.name} (
                  {PROVIDERS_AR[p.name]?.where ?? p.where}): {PROVIDERS_AR[p.name]?.what ?? p.what}
                </li>
              ))}
            </ul>
          </div>
        </div>
        <p>
          من يطلب أي مستوى، من التأشيرة إلى ترخيص التمريض:{' '}
          <Link href={href('/guides/german-level')} className={link}>
            {title('/guides/german-level')}
          </Link>
          <EnglishNote path="/guides/german-level" lang="ar" />.
        </p>
        <GuideSources lang="ar" list={[SOURCES.ausbildungLeaflet, SOURCES.germanHours]} />
      </GuideSection>

      <GuideSection id="money" title="الأجر والمبلغ الذي تطلبه السفارة">
        <p>
          تنظر السفارة إلى الأجر المذكور في عقد التدريب. إذا كان أجر السنة الأولى أقل من{' '}
          <strong>{eur(AUSBILDUNG_PAY_THRESHOLD_EUR)} إجمالي شهريًا</strong>، فيجب أن يكون الفرق في حساب بنكي مغلق. وفي
          التدريب المدرسي، يجب أن يتوفر {eur(SCHOOL_BASED_FUNDS_NET_EUR)} صافيًا شهريًا.
        </p>
        <p>
          تشير الوكالة الاتحادية للتوظيف إلى أنك يجب أن تكون قادرًا على دفع تكاليف معيشتك طوال مدة التدريب؛ وأجر التدريب
          يُحتسب من ذلك، لكنه غالبًا لا يكفي وحده.
        </p>
        <GuideSources lang="ar" list={[SOURCES.ausbildungLeaflet, SOURCES.baTraining]} />
      </GuideSection>

      <GuideSection id="pay-by-field" title="أجر التدريب حسب المجال (السنة الأولى)">
        <p>
          أجر التدريب في السنة الأولى حسب الاتفاقيات الجماعية، باليورو إجمالي شهريًا، للمجالات التي تعرضها NOVIRA. قد يختلف
          عقد الشركة، ويرتفع الأجر كل سنة. قارن الأجر في عقدك مع حد السفارة البالغ {eur(AUSBILDUNG_PAY_THRESHOLD_EUR)}.
        </p>
        <div className="overflow-x-auto" role="region" aria-label="أجر التدريب حسب المجال" tabIndex={0}>
          <table className="w-full text-start text-sm">
            <caption className="sr-only">أجر التدريب في السنة الأولى حسب المجال</caption>
            <thead>
              <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
                <th scope="col" className="py-2 pe-3">
                  المجال
                </th>
                <th scope="col" className="hidden py-2 pe-3 sm:table-cell">
                  التدريب
                </th>
                <th scope="col" className="py-2 text-end">
                  السنة الأولى
                </th>
              </tr>
            </thead>
            <tbody>
              {payRows.map((r) => (
                <tr key={r.field} className="border-b border-slate-100 align-top">
                  <td className="py-2 pe-3">
                    <span className="font-medium text-slate-900">{occupationFieldName(r.field, r.label, 'ar')}</span>
                    <span className="block text-xs text-slate-500" lang="de">
                      {r.germanTitle}
                    </span>
                    {r.training && (
                      <span className="mt-1 block text-xs text-slate-600 sm:hidden">{cardText(r.training, 'ar')}</span>
                    )}
                  </td>
                  <td className="hidden py-2 pe-3 text-slate-600 sm:table-cell">
                    {r.training ? cardText(r.training, 'ar') : '—'}
                  </td>
                  <td className="whitespace-nowrap py-2 text-end font-medium">{eurRange(r.year1)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-xs text-slate-500">تمت مراجعة أرقام الأجور: {checked(CAREER_OUTLOOK_CHECKED)}.</p>
        <GuideSources lang="ar" list={[TRAINING_PAY_SOURCE, NURSING_PAY_SOURCE]} />
      </GuideSection>

      <GuideSection id="help" title="مساعدة مجانية، ورسوم لا تدين بها أبدًا">
        <ul className="list-disc space-y-2 ps-5">
          <li>
            {factText(placementFeeRule.text, 'ar')}{' '}
            <span className="inline-block">
              (<GuideSourceLink source={{ name: placementFeeRule.sourceName, url: placementFeeRule.sourceUrl }} />)
            </span>
          </li>
          <li>
            {factText(contractFeeRule.text, 'ar')}{' '}
            <span className="inline-block">
              (<GuideSourceLink source={{ name: contractFeeRule.sourceName, url: contractFeeRule.sourceUrl }} />)
            </span>
          </li>
        </ul>
        <p>
          تدربت بالفعل في مصر على مهنة منظَّمة، مثل التمريض؟ الاعتراف بهذا المؤهل طريق مختلف (انظر{' '}
          <Link href={href('/guides/recognition')} className={link}>
            {title('/guides/recognition')}
          </Link>
          <EnglishNote path="/guides/recognition" lang="ar" />
          ). استشارات مجانية:{' '}
          {RECOGNITION_HELP.slice(0, 2).map((h, i) => (
            <span key={h.url}>
              {i > 0 && ' · '}
              <GuideSourceLink source={{ name: h.name, url: h.url }} />
            </span>
          ))}
          .
        </p>
        <p>
          مزيد من المساعدة الرسمية، وعلامات العرض المزيف:{' '}
          <Link href={href('/free-help')} className={link}>
            المساعدة الرسمية وعلامات التحذير من الاحتيال
          </Link>
          <EnglishNote path="/free-help" lang="ar" /> ·{' '}
          <Link href={href('/offer-check')} className={link}>
            هل هذا العرض حقيقي؟
          </Link>
          <EnglishNote path="/offer-check" lang="ar" /> · وللمقابلة نفسها،{' '}
          <Link href={href('/interview-guide')} className={link}>
            دليل المقابلة
          </Link>
          <EnglishNote path="/interview-guide" lang="ar" />.
        </p>
      </GuideSection>

      <section className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6 text-center" data-testid="guide-cta">
        <h2 className="text-lg font-bold text-slate-900">اعرف أي الإعلانات الحقيقية تناسب ملفك</h2>
        <p className="mt-2 text-sm text-slate-700">
          التقييم المجاني يستغرق بضع دقائق، ويعرض كيف يقارن ملفك بشروط إعلانات أوسبيلدونغ حقيقية.
        </p>
        <Link
          href={href('/assessment')}
          className="mt-4 inline-block rounded-full bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:bg-emerald-400"
        >
          {GUIDE_SHELL_MESSAGES.ar.ctaStart}
        </Link>
      </section>
    </GuideShell>
  );
}
