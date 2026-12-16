import { defineMessages } from '@/lib/i18n';
import { AUSBILDUNG_SEARCH_AGE_BELOW, AUSBILDUNG_SEARCH_FUNDS_PER_MONTH_EUR, AUSBILDUNG_SEARCH_MONTHS } from '@/lib/my-plan';

// The frame around the guide and field pages (components/guide-page.tsx)
// and the /guides index. The articles themselves are separate Arabic
// components (components/guides-ar/*) that share every figure and source
// with the English pages; guides-ar.test.ts and e2e/arabic.spec.ts check
// they stay in step.
export const GUIDE_SHELL_MESSAGES = defineMessages(
  {
    eyebrow: 'Guide',
    fieldEyebrow: 'Field',
    checked: (date: string) => `Facts checked: ${date}. General information, not legal or immigration advice.`,
    onThisPage: 'On this page',
    source: 'Source',
    sources: 'Sources',
    moreGuides: 'More guides',
    allGuidesAndFields: 'All guides and field pages',
    breadcrumbHome: 'NOVIRA',
    breadcrumbGuides: 'Guides',
    ctaStart: 'Start the free assessment',
  },
  {
    eyebrow: 'دليل',
    fieldEyebrow: 'مجال',
    checked: (date: string) => `تمت مراجعة المعلومات: ${date}. معلومات عامة، وليست استشارة قانونية أو استشارة هجرة.`,
    onThisPage: 'في هذه الصفحة',
    source: 'المصدر',
    sources: 'المصادر',
    moreGuides: 'أدلة أخرى',
    allGuidesAndFields: 'كل الأدلة وصفحات المجالات',
    breadcrumbHome: 'NOVIRA',
    breadcrumbGuides: 'الأدلة',
    ctaStart: 'ابدأ التقييم المجاني',
  },
);

// /guides/german-level: "who asks for which level" (lib/guide-german-level.ts
// LEVEL_RULES), keyed by rule id. Figures come from the same constants.
export const LEVEL_RULES_AR: Readonly<Record<string, { who: string; level: string; note: string }>> = {
  'ausbildung-visa': {
    who: 'تأشيرة بدء الأوسبيلدونغ',
    level: 'الألمانية B1',
    note: 'تطلبها السفارة الألمانية في القاهرة، مع شهادة من جهة تقبلها.',
  },
  'search-visa': {
    who: 'تأشيرة البحث عن مكان تدريب في ألمانيا',
    level: 'الألمانية B1',
    note: `وأيضًا: عمر أقل من ${AUSBILDUNG_SEARCH_AGE_BELOW} عامًا عند التقديم، وحساب بنكي مغلق فيه ${AUSBILDUNG_SEARCH_FUNDS_PER_MONTH_EUR.toLocaleString('en')} يورو على الأقل شهريًا لمدة ${AUSBILDUNG_SEARCH_MONTHS} أشهر.`,
  },
  company: {
    who: 'شركة التدريب أو المدرسة المهنية',
    level: 'ما يذكره إعلانها',
    note: 'يمكن للشركة أن تطلب أكثر من B1. وكثير من الإعلانات لا تذكر أي مستوى؛ عندها اسأل الشركة.',
  },
  studienkolleg: {
    who: 'الستوديين كوليج في مصر (Studienkolleg Ägypten، معهد جوته)، السنة التحضيرية قبل الدراسة الجامعية في ألمانيا',
    level: 'الألمانية B1 للبدء',
    note: 'لخريجي المدارس الذين لا تتيح شهادتهم الالتحاق المباشر بالجامعة.',
  },
  'degree-german': {
    who: 'دراسة جامعية باللغة الألمانية',
    level: 'تحدده كل جامعة',
    note: 'كل برنامج يذكر مستواه والشهادات التي يقبلها. راجع صفحة البرنامج.',
  },
  'degree-english': {
    who: 'دراسة جامعية باللغة الإنجليزية',
    level: 'الإنجليزية، تحددها كل جامعة',
    note: 'كل برنامج يذكر امتحانات الإنجليزية والدرجات التي يقبلها. راجع صفحة البرنامج.',
  },
  'nursing-licence': {
    who: 'العمل ممرضًا أو ممرضة بمؤهل من مصر (الاعتراف)',
    level: 'الألمانية B2، عادةً',
    note: 'لترخيص العمل في التمريض في ألمانيا، مع استثناءات محددة. أما التدريب على التمريض في ألمانيا فهو أوسبيلدونغ، وتسري عليه قاعدة B1 للتأشيرة المذكورة أعلاه.',
  },
};

// English test scores against the CEFR (ENGLISH_SCORES), keyed by test.
export const ENGLISH_SCORES_AR: Readonly<Record<string, string>> = {
  IELTS: 'مستوى C1 يقع بين الدرجة 6.5 و7.',
  'TOEFL iBT': 'منذ 21 يناير 2026 تُعطى الدرجات من 1 إلى 6: مستوى B2 من 4 إلى 4.5، ومستوى C1 من 5 إلى 5.5.',
};

// The /guides index page (components/guides-index.tsx).
export const GUIDES_INDEX_MESSAGES = defineMessages(
  {
    metaTitle: 'Guides: Ausbildung, study and work in Germany from Egypt',
    metaDescription:
      'Every NOVIRA guide in one place: Ausbildung and studying in Germany from Egypt, the German level you need, recognition of Egyptian qualifications, spotting fake offers, and pages for single fields such as nursing. Official sources only.',
    title: 'Guides',
    intro:
      'What official German and Egyptian sources say about each step from Egypt to Germany, with the source under every fact. General information, not legal or immigration advice.',
    stepByStep: 'Step by step',
    fields: 'Fields',
    ctaTitle: 'See which real listings fit your profile',
    ctaText:
      'The free assessment takes a few minutes and shows how your profile compares with the requirements of real listings.',
  },
  {
    metaTitle: 'الأدلة: الأوسبيلدونغ والدراسة والعمل في ألمانيا من مصر',
    metaDescription:
      'كل أدلة NOVIRA في مكان واحد: الأوسبيلدونغ والدراسة في ألمانيا من مصر، ومستوى اللغة الألمانية الذي تحتاجه، والاعتراف بالمؤهلات المصرية، وكشف العروض المزيفة، وصفحات لمجالات بعينها مثل التمريض. من مصادر رسمية فقط.',
    title: 'الأدلة',
    intro:
      'ما تقوله المصادر الألمانية والمصرية الرسمية عن كل خطوة من مصر إلى ألمانيا، مع المصدر تحت كل معلومة. معلومات عامة، وليست استشارة قانونية أو استشارة هجرة.',
    stepByStep: 'خطوة بخطوة',
    fields: 'المجالات',
    ctaTitle: 'اعرف أي الإعلانات الحقيقية تناسب ملفك',
    ctaText: 'التقييم المجاني يستغرق بضع دقائق، ويعرض كيف يقارن ملفك بشروط إعلانات حقيقية.',
  },
);

// The field pages (components/field-page-view.tsx): the frame. The
// field's own text is in FIELD_PAGES_AR, its facts in FACTS_AR.
export const FIELD_PAGE_MESSAGES = defineMessages(
  {
    germanTitle: 'German job title:',
    payToc: 'Training pay',
    outlookToc: 'Outlook',
    moreToc: 'Read more',
    payTitle: 'Pay during training',
    payIntro: 'Average gross pay per month under collective agreements, 2025:',
    year: (n: number, amount: string) => `Year ${n}: ${amount}`,
    payNote: 'What an employer actually pays can be different, and employers without a collective agreement may pay less.',
    outlookTitle: 'Outlook to 2040',
    groupNote: (group: string) => `A projection for the whole group “${group}”, not for one person.`,
    moreTitle: 'Read more',
    berufenet: 'The official job description, where you can work and next steps:',
    berufenetName: 'BERUFENET (Federal Employment Agency)',
    ctaTitle: 'See which real listings fit your profile',
    ctaText:
      'The free assessment takes a few minutes and shows how your profile compares with the requirements of real listings.',
  },
  {
    germanTitle: 'المسمى الوظيفي بالألمانية:',
    payToc: 'أجر التدريب',
    outlookToc: 'التوقعات',
    moreToc: 'اقرأ المزيد',
    payTitle: 'الأجر أثناء التدريب',
    payIntro: 'متوسط الأجر الإجمالي الشهري حسب الاتفاقيات الجماعية، 2025:',
    year: (n: number, amount: string) => `السنة ${n}: ${amount}`,
    payNote: 'ما يدفعه صاحب العمل فعليًا قد يختلف، وأصحاب العمل غير الملتزمين باتفاقية جماعية قد يدفعون أقل.',
    outlookTitle: 'التوقعات حتى 2040',
    groupNote: (group: string) => `توقع للمجموعة كلها «${group}»، وليس لشخص بعينه.`,
    moreTitle: 'اقرأ المزيد',
    berufenet: 'الوصف الرسمي للمهنة، وأين يمكنك العمل، والخطوات التالية:',
    berufenetName: 'BERUFENET (الوكالة الاتحادية للتوظيف)',
    ctaTitle: 'اعرف أي الإعلانات الحقيقية تناسب ملفك',
    ctaText: 'التقييم المجاني يستغرق بضع دقائق، ويعرض كيف يقارن ملفك بشروط إعلانات حقيقية.',
  },
);

// Each field page's own text (lib/field-pages.ts), by slug. Route titles by
// route id. The page title and summary are in ARABIC_LINK_TEXT.
export const FIELD_PAGES_AR: Readonly<
  Record<string, { intro: string; routes: Record<string, string>; countLine: (n: number) => string }>
> = {
  nursing: {
    intro:
      'هناك طريقان إلى التمريض في ألمانيا: أن تتدرب على التمريض هناك، أو أن تحصل على اعتراف بمؤهل تمريض من مصر. تعرض هذه الصفحة ما تقوله المصادر الرسمية عن كل منهما.',
    routes: {
      training: 'التدرب على التمريض في ألمانيا (أوسبيلدونغ)',
      recognition: 'ممرض أو ممرضة بالفعل في مصر (الاعتراف)',
    },
    countLine: (n) =>
      n === 1
        ? 'إعلان تمريض واحد على NOVIRA الآن، راجعته NOVIRA قبل عرضه.'
        : `${n} إعلانات تمريض على NOVIRA الآن، راجعت NOVIRA كلًّا منها قبل عرضه.`,
  },
};
