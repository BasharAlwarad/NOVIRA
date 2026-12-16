import Link from 'next/link';
import { GuideSection, GuideShell, GuideSources } from '@/components/guide-page';
import { EnglishNote } from '@/components/english-note';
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
import { localizedHref } from '@/lib/i18n';
import { CHECKED_AR } from '@/lib/i18n/messages/cards';
import { ARABIC_LINK_TEXT } from '@/lib/i18n/messages/chrome';
import { GUIDE_SHELL_MESSAGES } from '@/lib/i18n/messages/guides';

// The Arabic version of app/(en)/guides/study-from-egypt (§1.7 stage C).
// Same sections, ids and figures; deadlines are not given as dates because
// each programme sets its own.

const link = 'font-semibold text-emerald-700 underline underline-offset-2';
const eur = (n: number) => `${n.toLocaleString('en')} يورو`;
const href = (path: string) => localizedHref(path, 'ar');
const title = (path: string) => ARABIC_LINK_TEXT[path]?.title ?? path;

export const STUDY_TOC_AR = [
  { id: 'access', label: 'الالتحاق بالجامعة' },
  { id: 'language', label: 'اللغة' },
  { id: 'apply', label: 'التقديم' },
  { id: 'money', label: 'التكاليف والمال' },
  { id: 'visa', label: 'التأشيرة والوصول' },
  { id: 'funding', label: 'المنح' },
];

export function StudyGuideAr() {
  const path = '/guides/study-from-egypt';
  return (
    <GuideShell
      lang="ar"
      path={path}
      eyebrow={GUIDE_SHELL_MESSAGES.ar.eyebrow}
      title={title(path)}
      checked={CHECKED_AR[MY_PLAN_CHECKED] ?? MY_PLAN_CHECKED}
      toc={STUDY_TOC_AR}
      intro={
        <p>
          ما تقوله المصادر الألمانية الرسمية عن الطريق من مصر إلى جامعة ألمانية: هل تتيح شهادتك المدرسية الالتحاق،
          واللغة، والتقديم، والمال، وتأشيرة الدراسة. وهو يصف القواعد العامة، ولا يقيّم حالة أي شخص بعينه.
        </p>
      }
    >
      <GuideSection id="access" title="الالتحاق بالجامعة: الثانوية العامة والستوديين كوليج">
        <p>
          يذكر معهد جوته في مصر أن الثانوية العامة شهادة مدرسية لا تتيح وحدها عادةً الالتحاق المباشر بجامعة ألمانية.
          والطريق المعتاد عندها هو سنة في <strong>الستوديين كوليج</strong> (Studienkolleg)، وهي سنة تحضيرية لامتحان
          Feststellungsprüfung الذي يفتح باب الالتحاق بالجامعة.
        </p>
        <p>
          يدير معهد جوته «Studienkolleg Ägypten» للعلوم والهندسة؛ ويطلب الألمانية بمستوى B1 للبدء. أما هل ينطبق هذا على
          شهادة بعينها، فتقرره uni-assist أو الجامعة، وليس قاعدة عامة.
        </p>
        <GuideSources lang="ar" list={[SOURCES.studienkolleg]} />
      </GuideSection>

      <GuideSection id="language" title="اللغة">
        <p>
          كل برنامج يحدد مستوى اللغة والشهادات التي يقبلها: الألمانية للبرامج التي تُدرَّس بالألمانية، وللبرامج
          الإنجليزية امتحانات الإنجليزية التي يذكرها البرنامج، مثل IELTS أو TOEFL. من يطلب أي مستوى، وأين تتعلم وتمتحن في
          مصر، تجده في دليل{' '}
          <Link href={href('/guides/german-level')} className={link}>
            {title('/guides/german-level')}
          </Link>
          <EnglishNote path="/guides/german-level" lang="ar" />.
        </p>
      </GuideSection>

      <GuideSection id="apply" title="التقديم">
        <ul className="list-disc space-y-2 ps-5">
          <li>
            <strong>المواعيد النهائية:</strong> كل برنامج يحدد موعده. راجعه في صفحة البرنامج.
          </li>
          <li>
            <strong>uni-assist:</strong> كثير من الجامعات تُحيل طلبات المتقدمين من الخارج إلى uni-assist لفحصها. وتحتاج
            عادة من 4 إلى 6 أسابيع (من 4 إلى 5 لأفريقيا والشرق الأوسط)، لذا قدّم قبل الموعد النهائي بوقت كافٍ.
          </li>
          <li>
            <strong>رسوم uni-assist:</strong> {eur(UNI_ASSIST_FIRST_EUR)} لأول برنامج في الفصل الدراسي، و
            {eur(UNI_ASSIST_FURTHER_EUR)} لكل برنامج إضافي. وبعض الجامعات تدفعها عنك.
          </li>
          <li>
            <strong>المستندات:</strong> الشهادات المصرية تحتاج إلى ختم وزارة الخارجية المصرية، وترجمة إلى الألمانية،
            وتصديق السفارة الألمانية ({eur(LEGALISATION_FEE_EUR)} لكل مستند، بالإضافة إلى{' '}
            {eur(LEGALISATION_TLS_FEE_EUR)} في TLScontact). مصر لا تعمل بنظام الأبوستيل (Apostille).
          </li>
        </ul>
        <GuideSources lang="ar" list={[SOURCES.uniAssistTime, SOURCES.uniAssistFees, SOURCES.legalisation]} />
      </GuideSection>

      <GuideSection id="money" title="التكاليف، والمبلغ الذي تطلب السفارة إثباته">
        <ul className="list-disc space-y-2 ps-5">
          <li>
            <strong>الرسوم الدراسية:</strong> الجامعات الحكومية لا تفرض رسومًا، باستثناء ولاية بادن-فورتمبيرغ التي تفرض على
            الطلاب من خارج الاتحاد الأوروبي {eur(BW_NON_EU_TUITION_PER_SEMESTER_EUR)} لكل فصل دراسي؛ وقد تفرض بافاريا
            رسومًا أيضًا.
          </li>
          <li>
            <strong>مساهمة الفصل الدراسي:</strong> يدفعها الطلاب كل فصل دراسي، حوالي {eur(SEMESTER_CONTRIBUTION_MIN_EUR)}{' '}
            إلى {eur(SEMESTER_CONTRIBUTION_MAX_EUR)}.
          </li>
          <li>
            <strong>تكاليف المعيشة:</strong> يقدّرها DAAD بحوالي {eur(STUDENT_LIVING_COSTS_MIN_EUR)} إلى{' '}
            {eur(STUDENT_LIVING_COSTS_MAX_EUR)} شهريًا.
          </li>
          <li>
            <strong>المبلغ المطلوب إثباته للتأشيرة (وليس تكلفة):</strong> تطلب السفارة من الطلاب{' '}
            {eur(STUDENT_FUNDS_PER_MONTH_EUR)} على الأقل شهريًا، أي <strong>{eur(STUDENT_FUNDS_PER_YEAR_EUR)}</strong>{' '}
            لسنة واحدة عند التقديم. الحساب البنكي المغلق طريقة واحدة؛ ومن الطرق الأخرى خطاب التزام رسمي من شخص في ألمانيا
            أو منحة دراسية. ولا تقبل السفارة إلا تأكيد الفتح الرسمي الذي يبيّن المبلغ المودَع كاملًا والمبلغ الشهري.
          </li>
        </ul>
        <p>
          لحساب المجموع بأرقامك أنت، في صفحة{' '}
          <Link href={href('/my-plan')} className={link}>
            خطتي
          </Link>
          <EnglishNote path="/my-plan" lang="ar" /> المجانية حاسبة للتكاليف.
        </p>
        <GuideSources lang="ar" list={[SOURCES.daadCosts, SOURCES.studyPage]} />
      </GuideSection>

      <GuideSection id="visa" title="التأشيرة والوصول">
        <ul className="list-disc space-y-2 ps-5">
          <li>
            قدّم فور حصولك على خطاب القبول: السلطات الألمانية تحتاج عادة إلى الموافقة، والسفارة تنصح بترك ثمانية أسابيع
            على الأقل. املأ استمارة VIDEX عبر الإنترنت واحجز الموعد في TLScontact. رسم التأشيرة {eur(VISA_FEE_EUR)}، يُدفع
            بالجنيه المصري.
          </li>
          <li>
            لا يوجد قبول بعد؟ هناك أيضًا تأشيرة للبحث عن مكان دراسة؛ وتطلب السفارة لها{' '}
            {eur(STUDY_SEARCH_FUNDS_PER_MONTH_EUR)} على الأقل شهريًا.
          </li>
          <li>إذا سافرت قبل التسجيل في الجامعة، فتحتاج إلى تأمين صحي خاص «للقادمين» (incoming) حتى التسجيل.</li>
          <li>
            تنصح السفارة بحجز تذكرة الطيران فقط بعد صدور التأشيرة. وبعد الوصول، يصدر مكتب شؤون الأجانب المحلي تصريح
            الإقامة؛ ورسمه {eur(RESIDENCE_PERMIT_FEE_EUR)}.
          </li>
        </ul>
        <GuideSources lang="ar" list={[SOURCES.studyPage, SOURCES.residencePermit]} />
      </GuideSection>

      <GuideSection id="funding" title="المنح والتمويل">
        <p>
          <Link href={href('/funding')} className={link}>
            أداة البحث عن التمويل
          </Link>
          <EnglishNote path="/funding" lang="ar" /> المجانية في NOVIRA تعرض المنح والبرامج المتاحة لأشخاص من مصر، من
          مصادر رسمية، ولكل منها شروطه وموعده النهائي.
        </p>
      </GuideSection>

      <section className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6 text-center" data-testid="guide-cta">
        <h2 className="text-lg font-bold text-slate-900">اعرف أي البرامج تناسب ملفك</h2>
        <p className="mt-2 text-sm text-slate-700">
          التقييم المجاني يعرض كيف يقارن ملفك بالشروط المعلنة لبرامج جامعية وإعلانات أوسبيلدونغ حقيقية.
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
