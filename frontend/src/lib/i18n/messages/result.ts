import { defineMessages, type Lang } from '@/lib/i18n';

// The result page in Arabic (§1.7 stage B).
//
// Two kinds of text:
// - RESULT_MESSAGES: the page's own wording, English moved verbatim from
//   app/(en)/assessment/result/page.tsx and the result components.
// - ENGINE_TEXT_AR: Arabic for every sentence the rules engines produce
//   (lib/eligibility-check.ts, lib/assessment-verdict.ts, lib/result-display.ts,
//   lib/origin-country-requirements.ts), keyed by the exact English sentence.
//   The engines stay untouched; translateEngineText() swaps the text at
//   display time. messages.test.ts runs the engines over every answer
//   combination and fails on any sentence without Arabic.
//
// Wording (docs/legal/Legal.md §1): facts about a path and programme fit,
// never a personal prediction. "تبدو مناسبة" (looks like a fit) mirrors the
// English "looks like a strong fit"; never "تستحق" / "مؤهل" (you qualify).

export const ENGINE_TEXT_AR: Readonly<Record<string, string>> = {
  // Path names and fit bands (result-display.ts)
  University: 'الجامعة',
  Ausbildung: 'الأوسبيلدونغ',
  Employment: 'العمل',
  'Strong fit': 'مناسب جدًا',
  'Possible fit': 'مناسب إلى حد ما',
  'Limited fit': 'مناسب بشكل محدود',

  // Requirement names and explanations (eligibility-check.ts)
  'Education pathway': 'المسار التعليمي',
  'Language level': 'مستوى اللغة',
  'Financial proof': 'الإثبات المالي',
  'Your existing degree already clears this requirement.': 'شهادتك الجامعية الحالية تستوفي هذا الشرط بالفعل.',
  "A secondary school certificate alone doesn't grant direct German university admission. You'd typically need a Studienkolleg (a one-year preparatory program, itself requiring German B1) or one to two years of prior university study in Egypt. If you've already completed some university study, this may already be closer than it looks — this assessment doesn't yet ask about partial university attendance.":
    'شهادة الثانوية العامة وحدها لا تكفي للقبول المباشر في جامعة ألمانية. عادة تحتاج إلى الستوديين كوليج (Studienkolleg)، وهو برنامج تحضيري لمدة سنة يتطلب هو نفسه مستوى B1 في الألمانية، أو إلى سنة أو سنتين من الدراسة الجامعية في مصر. إذا كنت قد أكملت جزءًا من دراسة جامعية، فقد تكون أقرب مما يبدو، فهذا التقييم لا يسأل بعد عن الدراسة الجامعية غير المكتملة.',
  'Your language level meets what German-taught (B1 German) or English-taught programs typically require.':
    'مستواك في اللغة يستوفي ما تطلبه عادة البرامج التي تُدرَّس بالألمانية (B1 ألماني) أو بالإنجليزية.',
  'Most German-taught programs require German B1; English-taught programs need strong English instead. Building German toward B1 is the more widely available route, since more programs are German-taught than English-taught.':
    'معظم البرامج التي تُدرَّس بالألمانية تطلب مستوى B1 في الألمانية، والبرامج التي تُدرَّس بالإنجليزية تطلب مستوى قويًا في الإنجليزية بدلًا من ذلك. الوصول بالألمانية إلى B1 هو الطريق المتاح على نطاق أوسع، لأن البرامج الألمانية أكثر عددًا من الإنجليزية.',
  'Your stated savings comfortably cover the ~€11,904/year German student visa requirement.':
    'المدخرات التي ذكرتها تغطي بسهولة شرط تأشيرة الدراسة الألمانية (حوالي 11,904 يورو سنويًا).',
  "You may already be close to the ~€11,904/year requirement. A blocked account isn't the only option — a DAAD/Erasmus scholarship letter or a formal sponsor declaration from someone living in Germany also count.":
    'قد تكون قريبًا بالفعل من شرط الحوالي 11,904 يورو سنويًا. الحساب البنكي المغلق ليس الخيار الوحيد: خطاب منحة من DAAD أو Erasmus، أو إقرار كفالة رسمي من شخص يعيش في ألمانيا، يُقبلان أيضًا.',
  "German student visas require proof of ~€11,904/year, but a blocked account isn't the only path — a scholarship letter or a formal declaration from a sponsor living in Germany can also meet this.":
    'تأشيرة الدراسة الألمانية تتطلب إثبات حوالي 11,904 يورو سنويًا، لكن الحساب البنكي المغلق ليس الطريق الوحيد: خطاب منحة أو إقرار رسمي من كفيل يعيش في ألمانيا يمكن أن يستوفي هذا الشرط أيضًا.',
  'A secondary school certificate is directly accepted for Ausbildung — there is no university-style preparatory hurdle for this path.':
    'شهادة الثانوية مقبولة مباشرة للأوسبيلدونغ، ولا توجد سنة تحضيرية كما في الجامعة.',
  'Your German level meets the B1 certificate requirement for an Ausbildung visa.':
    'مستواك في الألمانية يستوفي شرط شهادة B1 لتأشيرة الأوسبيلدونغ.',
  'Ausbildung visas require a B1 German certificate. This is realistically achievable with focused study — some employers even offer language classes alongside the training itself.':
    'تأشيرة الأوسبيلدونغ تتطلب شهادة B1 في الألمانية. هذا ممكن فعليًا مع دراسة مركّزة، وبعض أصحاب العمل يقدمون دروس لغة إلى جانب التدريب نفسه.',
  "Ausbildung positions pay a training salary, so — unlike university — there's no separate blocked-account or savings requirement to prove.":
    'أماكن الأوسبيلدونغ تدفع أجر تدريب، لذلك (بعكس الجامعة) لا يوجد شرط منفصل لحساب بنكي مغلق أو مدخرات يجب إثباتها.',

  // Scoring factors and their advice (assessment-verdict.ts)
  'Education level': 'المستوى التعليمي',
  'German language level': 'مستوى اللغة الألمانية',
  'English language level': 'مستوى اللغة الإنجليزية',
  'Certified language exam': 'امتحان لغة معتمد',
  'Certified German exam': 'امتحان لغة ألمانية معتمد',
  'Financial readiness': 'الاستعداد المالي',
  'Connection to Germany': 'الصلة بألمانيا',
  Age: 'العمر',
  'Work experience': 'الخبرة العملية',
  'Occupation demand': 'الطلب على المهنة',
  'Improving your German level — through a course, tutoring, or consistent practice — is one of the most direct ways to strengthen this path. Many programs and employers list German level as a key requirement.':
    'تحسين مستواك في الألمانية، من خلال دورة أو دروس خاصة أو ممارسة منتظمة، من أكثر الطرق المباشرة لتقوية هذا المسار. كثير من البرامج وأصحاب العمل يذكرون مستوى الألمانية كشرط أساسي.',
  'Strengthening your English level would help, especially for English-taught programs or internationally-oriented employers.':
    'تقوية مستواك في الإنجليزية ستفيدك، خاصة للبرامج التي تُدرَّس بالإنجليزية أو لأصحاب العمل ذوي التوجه الدولي.',
  'Improving your German or English level would strengthen this path — either can work, depending on the program.':
    'تحسين مستواك في الألمانية أو الإنجليزية سيقوي هذا المسار، وكلاهما قد ينفع حسب البرنامج.',
  'Taking a certified language exam (e.g. Goethe-Zertifikat, telc, or TestDaF for German; IELTS or TOEFL for English) turns your self-rated level into documented proof, which institutions and employers generally weigh more heavily than a self-assessment.':
    'إجراء امتحان لغة معتمد (مثل Goethe-Zertifikat أو telc أو TestDaF للألمانية، وIELTS أو TOEFL للإنجليزية) يحوّل مستواك الذي قدّرته بنفسك إلى إثبات موثّق، وهو ما تعطيه الجهات وأصحاب العمل عادة وزنًا أكبر من التقييم الذاتي.',
  'Building toward the funds required for a student visa (a "blocked account," currently around €11,904/year) is one of the most concrete ways to strengthen a university application.':
    'تجميع المبلغ المطلوب لتأشيرة الدراسة ("الحساب البنكي المغلق"، حاليًا حوالي 11,904 يورو سنويًا) من أوضح الطرق لتقوية طلب الالتحاق بالجامعة.',
  'Gaining more hands-on experience in your field — even part-time or informal work — can meaningfully strengthen this path over time.':
    'اكتساب خبرة عملية أكثر في مجالك، حتى لو كانت عملًا جزئيًا أو غير رسمي، يمكن أن يقوي هذا المسار بشكل ملموس مع الوقت.',

  // Document lists (result-display.ts, origin-country-requirements.ts)
  'Secondary school certificate or university transcripts, officially translated':
    'شهادة الثانوية أو كشوف الدرجات الجامعية، مترجمة ترجمة معتمدة',
  'uni-assist application and document evaluation': 'التقديم عبر uni-assist وتقييم المستندات',
  'Certified German or English language exam result': 'نتيجة امتحان لغة ألمانية أو إنجليزية معتمد',
  'Proof of funds for a blocked account (currently around €11,904/year)':
    'إثبات المبلغ للحساب البنكي المغلق (حاليًا حوالي 11,904 يورو سنويًا)',
  'Valid passport': 'جواز سفر ساري',
  'Secondary school certificate, officially translated': 'شهادة الثانوية، مترجمة ترجمة معتمدة',
  'A signed Ausbildung training contract from a German employer': 'عقد أوسبيلدونغ موقّع من صاحب عمل ألماني',
  'Certified German language exam result, or proof of your current level':
    'نتيجة امتحان لغة ألمانية معتمد، أو إثبات لمستواك الحالي',
  'Degree or vocational qualification certificate, officially translated':
    'الشهادة الجامعية أو شهادة المؤهل المهني، مترجمة ترجمة معتمدة',
  'Recognition of your qualification (Anerkennung), if applicable': 'الاعتراف بمؤهلك (Anerkennung)، إن لزم',
  'CV and employment contract or job offer': 'السيرة الذاتية وعقد العمل أو عرض العمل',
  'Educational certificates, officially translated into German or English':
    'الشهادات الدراسية، مترجمة ترجمة معتمدة إلى الألمانية أو الإنجليزية',
  'Certificate pre-authentication from the Egyptian Ministry of Foreign Affairs':
    'توثيق الشهادات مسبقًا من وزارة الخارجية المصرية',
};

// The engines' English sentence in the page's language.
export function translateEngineText(english: string, lang: Lang): string {
  return lang === 'ar' ? (ENGINE_TEXT_AR[english] ?? english) : english;
}

export const RESULT_MESSAGES = defineMessages(
  {
    // Inside sentences: "Based on your answers, {path} looks like…"
    pathInSentence: {
      university: 'studying at a university',
      ausbildung: 'an Ausbildung (vocational training)',
      employment: 'direct employment',
    },
    verdict: {
      confirmedHeading: 'Good sign — your chosen path looks like a strong fit',
      confirmedBody: (path: string) => `Based on your answers, ${path} looks like a strong fit for your profile.`,
      suggestedHeading: 'Here is what stands out in your profile',
      suggestedBody: (path: string) =>
        `You weren't sure which path to choose — based on your answers, ${path} looks like the strongest fit for your profile right now.`,
      alternativeHeading: 'Worth considering a different path',
      alternativeBody: (stated: string, suggested: string) =>
        `You're interested in ${stated}, but based on your answers, ${suggested} may actually be a better fit for your profile right now.`,
      unclearHeading: "It's not clear yet — and that's okay",
      unclearBody:
        "Your answers don't clearly point to one path yet. That's common, and it just means your case is worth a closer, personal look.",
    },
    empty: {
      title: "We couldn't find a saved assessment",
      body: "Looks like you haven't completed the assessment yet, or your answers aren't saved on this device.",
      start: 'Start the assessment',
      haveAccount: 'Already have an account?',
      signIn: 'Sign in',
    },
    eyebrow: 'Your result',
    compareTitle: 'How you compare across paths',
    plan: {
      title: 'Your plan and costs',
      body: 'See the usual steps worked back from the month you want to start, the official fees, and the money the embassy asks you to show.',
      open: 'Open my plan to Germany',
      moneyQuestion: 'Looking for money?',
      moneyLink: 'See scholarships and funding for Egyptians',
      interviewQuestion: 'Invited to an interview?',
      interviewLink: 'Read the interview guide',
    },
    guidesTitle: 'Guides for your path',
    allGuides: 'All guides',
    checklist: {
      title: 'How you compare against the real requirements',
      intro: "Based on Germany's own official admission/visa requirements for this path — not a manufactured score.",
      met: 'Met',
      addressable: "You'll need this",
      fixed: 'Extra step needed',
    },
    documents: {
      title: "Documents you'll likely need",
      note: 'General information based on typical requirements, not personalized legal or immigration advice. A licensed advisor can confirm exactly what applies to your situation.',
    },
    advice: {
      title: 'How to strengthen your profile',
      strong:
        'Your profile already looks strong across the factors we can offer quick advice on — the biggest next step from here is a closer, personal review.',
    },
  },
  {
    pathInSentence: {
      university: 'الدراسة في جامعة',
      ausbildung: 'الأوسبيلدونغ (التدريب المهني)',
      employment: 'العمل مباشرة',
    },
    verdict: {
      confirmedHeading: 'مؤشر جيد: المسار الذي اخترته يبدو مناسبًا جدًا',
      confirmedBody: (path: string) => `بناءً على إجاباتك، يبدو أن مسار ${path} مناسب جدًا لملفك.`,
      suggestedHeading: 'هذا ما يبرز في ملفك',
      suggestedBody: (path: string) =>
        `لم تكن متأكدًا أي مسار تختار. بناءً على إجاباتك، يبدو أن مسار ${path} هو الأنسب لملفك حاليًا.`,
      alternativeHeading: 'قد يكون من المفيد التفكير في مسار آخر',
      alternativeBody: (stated: string, suggested: string) =>
        `أنت مهتم بمسار ${stated}، لكن بناءً على إجاباتك قد يكون مسار ${suggested} أنسب لملفك حاليًا.`,
      unclearHeading: 'الصورة غير واضحة بعد، وهذا طبيعي',
      unclearBody: 'إجاباتك لا تشير بوضوح إلى مسار واحد بعد. هذا شائع، ويعني فقط أن وضعك يحتاج إلى نظرة أقرب وشخصية.',
    },
    empty: {
      title: 'لم نجد تقييمًا محفوظًا',
      body: 'يبدو أنك لم تكمل التقييم بعد، أو أن إجاباتك غير محفوظة على هذا الجهاز.',
      start: 'ابدأ التقييم',
      haveAccount: 'لديك حساب بالفعل؟',
      signIn: 'سجّل الدخول',
    },
    eyebrow: 'نتيجتك',
    compareTitle: 'كيف تقارن بين المسارات',
    plan: {
      title: 'خطتك والتكاليف',
      body: 'شاهد الخطوات المعتادة محسوبة رجوعًا من الشهر الذي تريد البدء فيه، والرسوم الرسمية، والمبلغ الذي تطلب السفارة إثباته.',
      open: 'افتح خطتي إلى ألمانيا',
      moneyQuestion: 'تبحث عن تمويل؟',
      moneyLink: 'المنح والتمويل للمصريين',
      interviewQuestion: 'دُعيت إلى مقابلة؟',
      interviewLink: 'اقرأ دليل المقابلة',
    },
    guidesTitle: 'أدلة لمسارك',
    allGuides: 'كل الأدلة',
    checklist: {
      title: 'كيف تقارن بالشروط الفعلية',
      intro: 'مبني على شروط القبول والتأشيرة الرسمية في ألمانيا لهذا المسار، وليس على درجة مصطنعة.',
      met: 'مستوفى',
      addressable: 'ستحتاج إلى هذا',
      fixed: 'تحتاج خطوة إضافية',
    },
    documents: {
      title: 'المستندات التي ستحتاجها غالبًا',
      note: 'معلومات عامة مبنية على الشروط المعتادة، وليست استشارة قانونية أو استشارة هجرة شخصية. يمكن لمستشار مرخّص أن يؤكد ما ينطبق على وضعك بالضبط.',
    },
    advice: {
      title: 'كيف تقوّي ملفك',
      strong: 'ملفك يبدو قويًا بالفعل في العوامل التي يمكننا تقديم نصيحة سريعة بشأنها. أهم خطوة تالية الآن هي مراجعة أقرب وشخصية.',
    },
  },
);

// "Matching opportunities" box (components/assessment/OpportunityCounts.tsx).
export const COUNTS_MESSAGES = defineMessages(
  {
    title: 'Matching opportunities',
    error: "We couldn't load matching opportunities right now. This doesn't affect your saved result.",
    ausbildung: 'Ausbildung positions',
    university: 'University programs',
    note: 'Matched against your self-reported answers — not yet verified by us.',
    related: (n: number) => `incl. ${n} in related fields`,
    topMatch: (university: boolean) => `Your top ${university ? 'university' : 'Ausbildung'} match`,
    targetField: (field: string) => `In a field you'd like to move into: ${field}`,
    relatedField: (field: string) => `In a related field: ${field} — not exactly yours`,
    signUp: 'Sign up free to see who offers it, what it asks for and how to apply.',
  },
  {
    title: 'فرص مناسبة',
    error: 'لم نتمكن من تحميل الفرص المناسبة الآن. هذا لا يؤثر على نتيجتك المحفوظة.',
    ausbildung: 'أماكن أوسبيلدونغ',
    university: 'برامج جامعية',
    note: 'تمت المطابقة مع إجاباتك كما ذكرتها، ولم نتحقق منها بعد.',
    related: (n: number) => `منها ${n} في مجالات قريبة`,
    topMatch: (university: boolean) => (university ? 'أنسب برنامج جامعي لك' : 'أنسب مكان أوسبيلدونغ لك'),
    targetField: (field: string) => `في مجال تريد الانتقال إليه: ${field}`,
    relatedField: (field: string) => `في مجال قريب: ${field}، وليس مجالك بالضبط`,
    signUp: 'سجّل مجانًا لترى الجهة التي تقدمه، وما يطلبه، وكيف تقدّم.',
  },
);
