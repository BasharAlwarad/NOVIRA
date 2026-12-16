import { defineMessages } from '@/lib/i18n';

// The nav and the footer (§1.7 stage A). English moved here verbatim from
// components/site-nav.tsx and components/site-footer.tsx.
// NAV_MESSAGES is imported by the client-side nav, so keep it small.

export const NAV_MESSAGES = defineMessages(
  {
    tagline: 'Study and work guidance in Germany',
    primaryLabel: 'Primary',
    assessment: 'Assessment',
    links: { services: 'Services', guides: 'Guides', about: 'About', contact: 'Contact' },
    myMatches: 'My matches',
    signIn: 'Sign in',
    freeAssessment: 'Free assessment',
    myAccount: 'My account',
    newMessage: 'New message',
    signOut: 'Sign out',
    deleteAccount: 'Delete account',
    contactUs: 'Contact us',
    messages: 'Messages',
    // The switch is written in the language it leads to.
    otherLanguage: 'العربية',
    otherLanguageLabel: 'هذه الصفحة بالعربية',
  },
  {
    tagline: 'إرشاد للدراسة والعمل في ألمانيا',
    primaryLabel: 'القائمة الرئيسية',
    assessment: 'التقييم',
    links: { services: 'الخدمات', guides: 'الأدلة', about: 'من نحن', contact: 'تواصل' },
    myMatches: 'فرصي',
    signIn: 'تسجيل الدخول',
    freeAssessment: 'تقييم مجاني',
    myAccount: 'حسابي',
    newMessage: 'رسالة جديدة',
    signOut: 'تسجيل الخروج',
    deleteAccount: 'حذف الحساب',
    contactUs: 'تواصل معنا',
    messages: 'الرسائل',
    otherLanguage: 'English',
    otherLanguageLabel: 'This page in English',
  },
);

export const FOOTER_MESSAGES = defineMessages(
  {
    about:
      'NOVIRA helps people from Egypt and the Middle East find their path to Germany — Ausbildung, university, or work — with a free assessment, real matches, and help with applications.',
    sourcesTitle: 'Where our matches come from',
    sources:
      "Ausbildung places from the Federal Employment Agency (Bundesagentur für Arbeit) and university programs from official sources — each one reviewed by a person before it's shown to you.",
    disclaimer:
      'General information, not legal or immigration advice. Visa and residence questions belong with a licensed immigration lawyer.',
    getStarted: 'Get started',
    freeAssessment: 'Free assessment',
    plans: 'Plans:',
    freeHelp: 'Official help and scam warning signs',
    offerCheck: 'Is this offer real?',
    funding: 'Scholarships and funding',
    interviewGuide: 'Interview guide',
    allGuides: 'All guides',
    aboutNovira: 'About NOVIRA',
    signIn: 'Sign in',
    // After a link from an Arabic page to a page that is English only.
    inEnglish: '(English)',
  },
  {
    about:
      'يساعد NOVIRA أهل مصر والشرق الأوسط على معرفة طريقهم إلى ألمانيا، سواء الأوسبيلدونغ أو الجامعة أو العمل، من خلال تقييم مجاني وفرص حقيقية ومساعدة في التقديم.',
    sourcesTitle: 'من أين تأتي الفرص',
    sources:
      'أماكن الأوسبيلدونغ من الوكالة الاتحادية للتوظيف (Bundesagentur\u00a0für\u00a0Arbeit)، وبرامج الجامعات من مصادر رسمية، ويراجع شخص كل فرصة قبل عرضها عليك.',
    disclaimer:
      'معلومات عامة، وليست استشارة قانونية أو استشارة هجرة. أسئلة التأشيرة والإقامة مكانها محامي هجرة مرخّص.',
    getStarted: 'ابدأ الآن',
    freeAssessment: 'التقييم المجاني',
    plans: 'الباقات:',
    freeHelp: 'مساعدة رسمية وعلامات الاحتيال',
    offerCheck: 'هل هذا العرض حقيقي؟',
    funding: 'المنح والتمويل',
    interviewGuide: 'دليل المقابلة',
    allGuides: 'كل الأدلة',
    aboutNovira: 'عن NOVIRA',
    signIn: 'تسجيل الدخول',
    inEnglish: '(بالإنجليزية)',
  },
);

// Arabic titles and summaries of the guide and field pages, keyed by their
// English path (the English ones live in lib/guides.ts and
// lib/field-pages.ts). Used for links from Arabic pages; the pages
// themselves are translated in stage C. messages.test.ts checks every guide
// and field page has an entry.
export const ARABIC_LINK_TEXT: Readonly<Record<string, { title: string; summary: string }>> = {
  '/guides/ausbildung-from-egypt': {
    title: 'الأوسبيلدونغ (التدريب المهني) في ألمانيا من مصر',
    summary: 'الخطوات، ومستوى اللغة الألمانية، والمستندات، والمبلغ الذي تطلبه السفارة، وأجر التدريب حسب المجال.',
  },
  '/guides/german-level': {
    title: 'مستوى اللغة الألمانية الذي تحتاجه',
    summary:
      'من يطلب أي مستوى (التأشيرة، الشركة، الجامعة، ترخيص التمريض)، والشهادات المقبولة، وأين تتعلم وتمتحن في مصر.',
  },
  '/guides/study-from-egypt': {
    title: 'الدراسة في ألمانيا من مصر',
    summary:
      'الثانوية العامة والستوديين كوليج (Studienkolleg)، والتقديم عبر uni-assist، والرسوم وتكاليف المعيشة، والحساب البنكي المغلق، وتأشيرة الدراسة.',
  },
  '/guides/recognition': {
    title: 'الاعتراف بالمؤهلات المصرية (المعادلة)',
    summary:
      'متى يحتاج مؤهل من مصر إلى اعتراف للعمل في ألمانيا، والمهن الصحية المنظمة، والخطوات، والمدة والتكلفة، والتمريض، والاستشارة المجانية.',
  },
  '/guides/fake-job-offers': {
    title: 'كيف تكشف عرض عمل مزيفًا في ألمانيا',
    summary:
      'علامات التحذير، والرسوم التي يقول القانون الألماني إنك لا تدين بها أبدًا، وما تحذر منه السفارة في القاهرة، وكيف تتحقق من شركة توظيف في مصر.',
  },
  '/fields/nursing': {
    title: 'التمريض في ألمانيا من مصر',
    summary:
      'أوسبيلدونغ التمريض المدفوع أو الاعتراف بمؤهل تمريض مصري: مستوى اللغة الألمانية، والأجر، وآفاق المهنة، وما تطلبه السفارة.',
  },
};
