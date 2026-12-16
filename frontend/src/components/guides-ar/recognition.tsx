import Link from 'next/link';
import { GuideSection, GuideShell, GuideSourceLink, GuideSources } from '@/components/guide-page';
import { EnglishNote } from '@/components/english-note';
import { ZAB_EVALUATION_EUR } from '@/lib/my-plan';
import { occupationFieldLabel } from '@/lib/occupation-field-label';
import { RECOGNITION_CHECKED, RECOGNITION_HELP, RECOGNITION_SOURCES, REGULATED_FIELDS } from '@/lib/recognition';
import { localizedHref } from '@/lib/i18n';
import { occupationFieldName } from '@/lib/i18n/messages/assessment';
import { CHECKED_AR, PROVIDERS_AR } from '@/lib/i18n/messages/cards';
import { ARABIC_LINK_TEXT } from '@/lib/i18n/messages/chrome';
import { GUIDE_SHELL_MESSAGES } from '@/lib/i18n/messages/guides';

// The Arabic version of app/(en)/guides/recognition (§1.7 stage C). Close to
// the legal line: general rules only, the authority decides each case, and
// the free official advisers are named for that. Source names stay as the
// sources write them.

const link = 'font-semibold text-emerald-700 underline underline-offset-2';
const src = (name: string, url: string) => ({ name, url });
const href = (path: string) => localizedHref(path, 'ar');
const title = (path: string) => ARABIC_LINK_TEXT[path]?.title ?? path;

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

export const RECOGNITION_TOC_AR = [
  { id: 'when', label: 'متى تحتاج إليه' },
  { id: 'regulated', label: 'المهن المنظَّمة' },
  { id: 'how', label: 'كيف يسير' },
  { id: 'nursing', label: 'الممرضون والممرضات' },
  { id: 'degrees', label: 'الشهادات الجامعية' },
  { id: 'help', label: 'استشارة مجانية' },
];

export function RecognitionGuideAr() {
  const path = '/guides/recognition';
  const regulated = Object.entries(REGULATED_FIELDS).map(([field, r]) => ({
    field,
    label: occupationFieldName(field, occupationFieldLabel(field), 'ar'),
    germanName: r.germanName,
  }));

  return (
    <GuideShell
      lang="ar"
      path={path}
      eyebrow={GUIDE_SHELL_MESSAGES.ar.eyebrow}
      title={title(path)}
      checked={CHECKED_AR[RECOGNITION_CHECKED] ?? RECOGNITION_CHECKED}
      toc={RECOGNITION_TOC_AR}
      intro={
        <p>
          الاعتراف (Anerkennung)، أو المعادلة، هو المقارنة الرسمية بين مؤهل من الخارج والمؤهل الألماني المقابل له. يجمع
          هذا الدليل القواعد العامة من مصادر رسمية. وهو ليس تقييمًا لمؤهل أي شخص: في كل حالة تقرر الجهة الألمانية
          المسؤولة، ويساعدك المستشارون الرسميون المجانيون (أدناه) في وضعك أنت.
        </p>
      }
    >
      <GuideSection id="when" title="متى تحتاج إلى الاعتراف">
        <ul className="list-disc space-y-2 ps-5">
          <li>
            <strong>للعمل في مهنة منظَّمة</strong> في ألمانيا بمؤهل من مصر، تحتاج إلى اعتراف رسمي.
          </li>
          <li>
            <strong>أما المهنة غير المنظَّمة،</strong> فلا يُشترط الاعتراف للعمل بها.
          </li>
          <li>
            <strong>وإذا تدربت في ألمانيا بدلًا من ذلك</strong> (أوسبيلدونغ)، تحصل على المؤهل الألماني، ولا يحتاج إلى
            اعتراف. انظر{' '}
            <Link href={href('/guides/ausbildung-from-egypt')} className={link}>
              {title('/guides/ausbildung-from-egypt')}
            </Link>
            <EnglishNote path="/guides/ausbildung-from-egypt" lang="ar" />.
          </li>
        </ul>
        <GuideSources lang="ar" list={[S.whenNeeded, S.procedure]} />
      </GuideSection>

      <GuideSection id="regulated" title="المهن الصحية المنظَّمة">
        <p>هذه المهن الصحية ينظمها القانون الاتحادي (قائمة وزارة الصحة الاتحادية):</p>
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
          مهن أخرى، مثل التدريس ورعاية الأطفال وألقاب الهندسة وبعض الحِرف، قد تخضع لقواعد تختلف من ولاية إلى أخرى أو
          تنطبق جزئيًا فقط. هذا الدليل لا يتناولها: تحقق منها عبر البوابة الرسمية أو المستشارين أدناه.
        </p>
        <GuideSources lang="ar" list={[S.regulatedList]} />
      </GuideSection>

      <GuideSection id="how" title="كيف يسير، وكم يستغرق، وكم يكلف">
        <ol className="list-decimal space-y-1 ps-5">
          <li>ابحث عن المهنة الألمانية المقابلة والجهة المسؤولة عنها.</li>
          <li>قدّم طلبك إلى تلك الجهة. يمكنك التقديم من الخارج.</li>
          <li>تحصل على قرار: اعتراف كامل، أو إجراء لسد الفروق (دورة تأهيلية أو امتحان)، أو رفض.</li>
        </ol>
        <p>
          تؤكد الجهة استلام الطلب خلال شهر. وبعد اكتمال مستنداتك يستغرق الأمر عادة من 3 إلى 4 أشهر، وقد يطول. ويمكن لصاحب
          عمل في ألمانيا أن يطلب إجراءً معجَّلًا لعامل من خارج الاتحاد الأوروبي، يستغرق حوالي شهرين. وقد يكلف عدة مئات من
          اليوروهات؛ والجهة تخبرك بالتكلفة الدقيقة.
        </p>
        <p>وإذا لزم إجراء، فهناك تصريح إقامة للمشاركة فيه داخل ألمانيا (المادة 16d من قانون الإقامة).</p>
        <GuideSources lang="ar" list={[S.procedure, S.faq, S.residencePermit]} />
      </GuideSection>

      <GuideSection id="nursing" title="الممرضون والممرضات بمؤهل من مصر">
        <ul className="list-disc space-y-2 ps-5">
          <li>
            إذا لم يُعتبر التدريب معادلًا، تختار بين امتحان معرفي (Kenntnisprüfung) ودورة تأهيلية (Anpassungslehrgang)
            تصل إلى 3 سنوات.
          </li>
          <li>الترخيص يتطلب عادة الألمانية بمستوى B2، مع استثناءات محددة.</li>
          <li>وهناك طريق آخر هو أوسبيلدونغ التمريض لمدة 3 سنوات في ألمانيا.</li>
        </ul>
        <GuideSources lang="ar" list={[S.nursingMeasures, S.nursingGerman, S.nursingAusbildung]} />
      </GuideSection>

      <GuideSection id="degrees" title="الشهادات الجامعية">
        <p>
          للشهادة الجامعية من الخارج، يمكن للمكتب المركزي للتعليم الأجنبي (ZAB) إصدار بيان يقارنها بالشهادات الألمانية.
          تكلفته {ZAB_EVALUATION_EUR} يورو، ويستغرق حتى 3 أشهر.
        </p>
        <GuideSources lang="ar" list={[S.zab]} />
      </GuideSection>

      <GuideSection id="help" title="استشارة رسمية مجانية">
        <ul className="space-y-2">
          {RECOGNITION_HELP.map((h) => (
            <li key={h.url}>
              <GuideSourceLink source={{ name: h.name, url: h.url }} />: {PROVIDERS_AR[h.name]?.what ?? h.what}.
            </li>
          ))}
          <li>
            <GuideSourceLink source={S.hotline} />: استشارة هاتفية بالألمانية والإنجليزية، منها ما يخص الاعتراف؛ وتُطبَّق
            أسعار المكالمات الدولية.
          </li>
        </ul>
        <p className="text-xs text-slate-500">
          NOVIRA غير مرتبطة بهذه الخدمات. لمزيد من المساعدة الرسمية وعلامات العرض المزيف:{' '}
          <Link href={href('/free-help')} className="text-emerald-700 underline underline-offset-2">
            المساعدة الرسمية وعلامات التحذير من الاحتيال
          </Link>
          <EnglishNote path="/free-help" lang="ar" />.
        </p>
      </GuideSection>
    </GuideShell>
  );
}
