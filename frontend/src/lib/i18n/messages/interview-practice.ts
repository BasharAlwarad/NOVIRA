import { defineMessages } from '@/lib/i18n';

// Interview practice (/interview-practice, /ar/interview-practice; §1.7
// stage D3). The questions and model answers stay German: the interview is
// in German. The AI's feedback is written in English; the Arabic page says so.
// Wording (docs/legal/Legal.md §1): practice feedback on one answer, never a
// prediction about a place.

export const INTERVIEW_PRACTICE_MESSAGES = defineMessages(
  {
    eyebrow: 'Silver',
    title: 'Interview practice in German',
    introBefore:
      'Pick a question companies often ask in an Ausbildung interview, write your answer in German, and get feedback on what you said and how you said it. The questions come from the',
    guideLink: 'interview guide',
    // Arabic page only.
    feedbackLanguageNote: '',
    loading: 'Loading…',
    loadError: "Interview practice couldn't be loaded. Please try again later.",
    lockedText: 'Interview practice is part of Silver: up to 10 answers a day, with feedback on content and language.',
    seeSilver: 'See Silver',
    signIn: 'Sign in',
    lockedGuideBefore: '. The',
    lockedGuideAfter: 'is free for everyone.',
    example: 'Example',
    exampleStrengths: ['You give a real reason and a concrete example.'],
    exampleToAdd: ['Say what you want to learn in the training.'],
    exampleWhy: '“mit” takes the dative case.',
    offTopic: "This answer doesn't quite answer the question yet. See the points below.",
    whatWorks: 'What works',
    toAdd: 'What an interviewer may still want to hear',
    language: 'Language',
    improved: 'Your answer, a little smoother',
    improvedNote: "Built only from what you wrote. Say it in your own words; don't learn it by heart.",
    chooseQuestion: 'Choose a question',
    notice:
      "Your answer is sent to our AI provider (Anthropic, USA) to write the feedback. NOVIRA doesn't keep your answer or the feedback. Please don't include your health, religion or other private details.",
    left: (left: number, limit: number) => `${left} of ${limit} answers left for the next 24 hours`,
    writing: 'Writing feedback…',
    getFeedback: 'Get feedback',
    failed: 'The feedback couldn’t be created. Please try again.',
    feedbackLabel: 'Feedback',
    feedbackNote: 'Practice feedback on this answer only. It says nothing about whether a company will offer you a place.',
  },
  {
    eyebrow: 'الفضية',
    title: 'التدرّب على مقابلة بالألمانية',
    introBefore:
      'اختر سؤالًا تطرحه الشركات كثيرًا في مقابلات الأوسبيلدونغ، واكتب إجابتك بالألمانية، واحصل على ملاحظات حول ما قلته وطريقة قوله. الأسئلة مأخوذة من',
    guideLink: 'دليل المقابلة',
    feedbackLanguageNote:
      'الأسئلة والإجابات بالألمانية لأن المقابلة ستكون بالألمانية. أما الملاحظات فيكتبها الذكاء الاصطناعي بالإنجليزية حاليًا.',
    loading: 'جارٍ التحميل…',
    loadError: 'تعذّر تحميل التدرّب على المقابلة. حاول مرة أخرى لاحقًا.',
    lockedText: 'التدرّب على المقابلة جزء من الباقة الفضية: حتى 10 إجابات يوميًا، مع ملاحظات على المحتوى واللغة.',
    seeSilver: 'اطّلع على الفضية',
    signIn: 'سجّل الدخول',
    lockedGuideBefore: '. أما',
    lockedGuideAfter: 'فمتاح للجميع مجانًا.',
    example: 'مثال',
    exampleStrengths: ['تذكر سببًا حقيقيًا ومثالًا ملموسًا.'],
    exampleToAdd: ['قل ما الذي تريد أن تتعلمه في التدريب.'],
    exampleWhy: 'حرف الجر "mit" يأتي بعده الاسم في حالة الـ Dativ.',
    offTopic: 'هذه الإجابة لا تجيب عن السؤال تمامًا بعد. انظر النقاط أدناه.',
    whatWorks: 'ما هو جيد',
    toAdd: 'ما قد يرغب من يجري المقابلة في سماعه أيضًا',
    language: 'اللغة',
    improved: 'إجابتك بصياغة أسلس قليلًا',
    improvedNote: 'مبنية فقط على ما كتبته. قلها بكلماتك أنت، ولا تحفظها عن ظهر قلب.',
    chooseQuestion: 'اختر سؤالًا',
    notice:
      'تُرسل إجابتك إلى مزوّد الذكاء الاصطناعي لدينا (Anthropic، الولايات المتحدة) لكتابة الملاحظات. لا تحتفظ NOVIRA بإجابتك ولا بالملاحظات. من فضلك لا تذكر صحتك أو دينك أو تفاصيل خاصة أخرى.',
    left: (left: number, limit: number) => `بقي لك ${left} من ${limit} إجابات خلال الـ 24 ساعة القادمة`,
    writing: 'جارٍ كتابة الملاحظات…',
    getFeedback: 'احصل على ملاحظات',
    failed: 'تعذّر إنشاء الملاحظات. حاول مرة أخرى.',
    feedbackLabel: 'الملاحظات',
    feedbackNote: 'ملاحظات تدريبية على هذه الإجابة فقط، ولا تقول شيئًا عن احتمال أن تعرض عليك شركة مكانًا.',
  },
);

// The meaning of each interview question and its tip in Arabic, by the
// question's id (lib/interview-guide.ts). interview-practice.test.ts fails
// when a question has no Arabic.
export const INTERVIEW_QUESTIONS_AR: Readonly<Record<string, { meaning: string; tip: string | null }>> = {
  'about-you': {
    meaning: 'حدّثنا قليلًا عن نفسك.',
    tip: 'جهّز تعريفًا بنفسك مدته 2–3 دقائق. اختر ما يناسب التدريب (تدريب عملي، مشاريع مدرسية، أعمال جانبية، تطوع) بدلًا من تكرار سيرتك الذاتية.',
  },
  'why-occupation': { meaning: 'لماذا اخترت هذه المهنة؟', tip: null },
  'why-company': {
    meaning: 'لماذا تريد أن تتدرّب عندنا؟',
    tip: 'تبحث الشركات عن اهتمام بالمهنة وبالشركة نفسها.',
  },
  strengths: { meaning: 'ما هي نقاط قوتك؟', tip: null },
  school: { meaning: 'ما الذي تستمتع به بشكل خاص في المدرسة؟', tip: null },
  experience: { meaning: 'ما الخبرات التي اكتسبتها حتى الآن؟', tip: null },
};
