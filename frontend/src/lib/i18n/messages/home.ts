import { defineMessages } from '@/lib/i18n';

// Home page text (§1.7 stage A). English moved here verbatim from
// app/(en)/page.tsx and components/hero.tsx; the reasons behind each line
// (legal check, no invented numbers) stay in comments there.
// Arabic: Modern Standard Arabic with the words Egyptians search for
// (docs/research/SEO-Keyword-Study.md §3): الأوسبيلدونغ together with
// التدريب المهني. The founder checks the Arabic before it goes live.

export const HOME_MESSAGES = defineMessages(
  {
    hero: {
      eyebrow: 'For people in Egypt and the Middle East',
      title: 'Find your path to Germany — Ausbildung or university.',
      intro:
        "Answer a few questions (about 4 minutes) and see how your profile compares with what German programs ask for. Then see real training places and study programs that fit — and get help applying when you're ready.",
      seeMatches: 'See my matches',
      startAssessment: 'Start free assessment',
      seePlans: 'See plans and prices',
      trustPoints: [
        'Free to start — no signup for the assessment',
        'Ausbildung places from the Federal Employment Agency',
        'Every listing checked by a person before it’s shown',
      ],
    },
    startFreeAssessment: 'Start free assessment',
    howItWorks: {
      title: 'How it works',
      intro: 'From your first answer to getting help with a real application — the whole flow in four steps.',
      steps: [
        {
          title: 'Take the assessment',
          description:
            'Answer questions about your education, experience, and goals — no signup required. Takes about 4 minutes.',
        },
        {
          title: 'Get your verdict',
          description:
            "A rules-based verdict on which path — university, Ausbildung, or employment — fits your profile best, plus a requirement-by-requirement breakdown for university and Ausbildung: what's already met, what you can still work on, and what would need a different path.",
        },
        {
          title: 'See real matches',
          description:
            "Sign up free to see one real match per path. Bronze gives you every match for your profile, each checked against what it asks for. Every listing is reviewed by a person before it's shown.",
        },
        {
          title: 'Get help applying',
          description:
            'A basic CV from your profile is free on every plan. Silver adds a CV and cover letter tailored to each application, checked by a person, plus direct messaging with our team. Gold adds full support completing and submitting your application, under a signed agreement.',
        },
      ],
    },
    listingsSource: {
      title: 'Where our listings come from',
      body: "Ausbildung places come from the Federal Employment Agency's public job board (Bundesagentur für Arbeit), and university programmes from the universities' own pages. A person checks every listing before you see it, and we never make up a company or a programme.",
      more: 'More about NOVIRA',
    },
    guidesTitle: 'Guides',
    fieldsTitle: 'Fields',
    seeAllGuides: 'See all guides',
  },
  {
    hero: {
      eyebrow: 'لأهل مصر والشرق الأوسط',
      title: 'اعرف طريقك إلى ألمانيا: التدريب المهني (الأوسبيلدونغ) أو الجامعة.',
      intro:
        'أجب عن بعض الأسئلة (حوالي 4 دقائق) واعرف كيف يقارن ملفك بما تطلبه البرامج الألمانية. بعدها شاهد أماكن تدريب وبرامج دراسة حقيقية تناسبك، واحصل على مساعدة في التقديم عندما تكون مستعدًا.',
      seeMatches: 'عرض الفرص المناسبة لي',
      startAssessment: 'ابدأ التقييم المجاني',
      seePlans: 'الباقات والأسعار',
      trustPoints: [
        'البداية مجانية، والتقييم بدون تسجيل',
        'أماكن الأوسبيلدونغ من الوكالة الاتحادية للتوظيف',
        'كل إعلان يراجعه شخص قبل عرضه',
      ],
    },
    startFreeAssessment: 'ابدأ التقييم المجاني',
    howItWorks: {
      title: 'كيف يعمل NOVIRA',
      intro: 'من أول إجابة حتى المساعدة في طلب حقيقي: الطريق كله في أربع خطوات.',
      steps: [
        {
          title: 'أجرِ التقييم',
          description: 'أجب عن أسئلة عن تعليمك وخبرتك وأهدافك، بدون تسجيل. يستغرق حوالي 4 دقائق.',
        },
        {
          title: 'احصل على النتيجة',
          description:
            'نتيجة مبنية على قواعد ثابتة توضح أي مسار يناسب ملفك أكثر: الجامعة أو الأوسبيلدونغ أو العمل، مع مقارنة شرطًا بشرط للجامعة والأوسبيلدونغ: ما هو مستوفى بالفعل، وما يمكنك العمل عليه، وما يحتاج إلى مسار آخر.',
        },
        {
          title: 'شاهد فرصًا حقيقية',
          description:
            'سجّل مجانًا لترى فرصة حقيقية واحدة لكل مسار. الباقة البرونزية تعرض لك كل الفرص المناسبة لملفك، وكل فرصة مقارنة بما تطلبه. كل إعلان يراجعه شخص قبل عرضه.',
        },
        {
          title: 'احصل على مساعدة في التقديم',
          description:
            'سيرة ذاتية أساسية من ملفك مجانية في كل الباقات. الباقة الفضية تضيف سيرة ذاتية وخطاب تقديم مخصصين لكل طلب يراجعهما شخص، ومراسلة فريقنا مباشرة. والباقة الذهبية تضيف دعمًا كاملًا في استكمال طلبك وتقديمه، بموجب اتفاق موقّع.',
        },
      ],
    },
    listingsSource: {
      title: 'من أين تأتي إعلاناتنا',
      body: 'أماكن الأوسبيلدونغ تأتي من منصة الوظائف العامة للوكالة الاتحادية للتوظيف (Bundesagentur\u00a0für\u00a0Arbeit)، وبرامج الجامعات من صفحات الجامعات نفسها. يراجع شخص كل إعلان قبل أن تراه، ولا نخترع أبدًا شركة أو برنامجًا.',
      more: 'المزيد عن NOVIRA',
    },
    guidesTitle: 'أدلة',
    fieldsTitle: 'مجالات',
    seeAllGuides: 'كل الأدلة',
  },
);
