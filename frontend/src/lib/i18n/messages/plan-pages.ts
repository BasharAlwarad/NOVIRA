import { defineMessages } from '@/lib/i18n';

// The three plan pages (/plans/tier-1, -2, -3), English moved verbatim from
// the pages. Wording (docs/legal/Legal.md §1 and §3): programme fit, never
// a prediction; Gold "helps you apply", never "applies for you"; no
// guaranteed outcome. Arabic avoids نضمن even negated (messages.test.ts).

const euroEn = (eur: number | string) => `€${eur}`;
const euroAr = (eur: number | string) => `${eur} يورو`;

export const PLAN_PAGE_COMMON = defineMessages(
  {
    whatYouGet: 'What you get',
    whyItMatters: 'Why it matters',
    howItWorks: 'How it works',
    whatThisIsnt: "What this isn't",
    paymentNotSetUp: "Payment isn't set up yet for this account — contact us via Messages.",
    backToMatches: '← Back to matches',
    perMonth: (eur: number) => `${euroEn(eur)}/month`,
  },
  {
    whatYouGet: 'ما الذي تحصل عليه',
    whyItMatters: 'لماذا يهم هذا',
    howItWorks: 'كيف يعمل',
    whatThisIsnt: 'ما الذي لا يشمله',
    paymentNotSetUp: 'الدفع غير مفعّل بعد لهذا الحساب. تواصل معنا عبر الرسائل.',
    backToMatches: '→ العودة إلى الفرص المناسبة',
    perMonth: (eur: number) => `${euroAr(eur)} شهريًا`,
  },
);

export const TIER1_PAGE = defineMessages(
  {
    metaTitle: 'Bronze — every match, checked against your profile',
    metaDescription: (eur: number) =>
      `Bronze, ${euroEn(eur)}/month: every Ausbildung and university match for your profile, each checked against the programme's stated requirements and reviewed by a person.`,
    eyebrow: 'Bronze — Tier 1',
    title: 'Every match, checked against your profile',
    cta: (eur: number) => `Get Bronze — ${euroEn(eur)}/month`,
    bullets: [
      'Every Ausbildung and university match for your profile, not just one, with the closest fits first.',
      "Each one checked against your profile: field, education, German and English level, language certificate, start date, location, and pay or tuition. You see what's met and what isn't yet.",
      "Every listing reviewed by a person before it's shown to you.",
      'A weekly message when new matches are approved for you, with their details.',
    ],
    why: 'The public job boards list tens of thousands of training places. Finding the few that fit your field, education, German level and plans, and checking each one against what it asks for, is the slow part. Bronze does that work for you, and keeps doing it as new listings are approved.',
    how: (eur: number) =>
      `${euroEn(eur)} opens every match on your account immediately — no waiting — for one month. It's not an auto-renewing subscription: we'll remind you before access runs out, and it's a single click to keep it going. Alongside each match, you'll see exactly how your profile compares to that program's own stated requirements.`,
    sourcesTitle: 'Where the listings come from',
    sources:
      "Ausbildung places come from the Bundesagentur für Arbeit's public job board, and university programmes from the universities' own pages. You can search those yourself for free. What Bronze adds is the matching to your profile, the check against each listing's requirements, and a person reviewing every listing first.",
    isnt: "This is a program-fit review — how your profile compares to what each program states it needs — not legal or immigration advice, and not an assessment of your visa or residence-permit eligibility. Any question that touches that gets referred to a licensed immigration lawyer, not answered in-house.",
    ready: 'Ready to see every match, checked against your profile?',
  },
  {
    metaTitle: 'البرونزي: كل الفرص المناسبة، مقارنة بملفك',
    metaDescription: (eur: number) =>
      `البرونزي، ${euroAr(eur)} شهريًا: كل فرص الأوسبيلدونغ والجامعات المناسبة لملفك، كل منها مقارنة بالشروط المعلنة للبرنامج ويراجعها شخص.`,
    eyebrow: 'البرونزي: المستوى 1',
    title: 'كل الفرص المناسبة، مقارنة بملفك',
    cta: (eur: number) => `احصل على البرونزي: ${euroAr(eur)} شهريًا`,
    bullets: [
      'كل فرص الأوسبيلدونغ والجامعات المناسبة لملفك، وليس فرصة واحدة فقط، والأقرب إلى ملفك أولًا.',
      'كل فرصة مقارنة بملفك: المجال، والتعليم، ومستوى الألمانية والإنجليزية، وشهادة اللغة، وموعد البدء، والمكان، والأجر أو الرسوم الدراسية. ترى ما هو مستوفى وما لم يُستوفَ بعد.',
      'كل إعلان يراجعه شخص قبل أن يظهر لك.',
      'رسالة أسبوعية عند اعتماد فرص جديدة مناسبة لك، مع تفاصيلها.',
    ],
    why: 'مواقع الوظائف العامة تعرض عشرات الآلاف من أماكن التدريب. إيجاد القليل منها الذي يناسب مجالك وتعليمك ومستوى الألمانية لديك وخططك، ومقارنة كل منها بما يطلبه، هو الجزء البطيء. البرونزي يقوم بهذا العمل عنك، ويستمر فيه كلما اعتُمدت إعلانات جديدة.',
    how: (eur: number) =>
      `مبلغ ${euroAr(eur)} يفتح كل الفرص المناسبة في حسابك فورًا، بدون انتظار، لمدة شهر. هذا ليس اشتراكًا يتجدد تلقائيًا: سنذكّرك قبل انتهاء الوصول، والتجديد بضغطة واحدة. وبجانب كل فرصة سترى بالضبط كيف يقارن ملفك بالشروط التي يعلنها البرنامج نفسه.`,
    sourcesTitle: 'من أين تأتي الإعلانات',
    sources:
      'أماكن الأوسبيلدونغ تأتي من بوابة الوظائف العامة للوكالة الاتحادية للتوظيف (Bundesagentur\u00a0für\u00a0Arbeit)، والبرامج الجامعية من صفحات الجامعات نفسها. يمكنك البحث فيها بنفسك مجانًا. ما يضيفه البرونزي هو المطابقة مع ملفك، والمقارنة بشروط كل إعلان، ومراجعة شخص لكل إعلان أولًا.',
    isnt: 'هذه مراجعة لمدى توافق ملفك مع البرنامج، أي كيف يقارن ملفك بما يعلن كل برنامج أنه يحتاجه. وهي ليست استشارة قانونية أو استشارة هجرة، وليست تقييمًا لأهليتك للتأشيرة أو تصريح الإقامة. أي سؤال يتعلق بذلك نحيله إلى محامي هجرة مرخّص، ولا نجيب عنه بأنفسنا.',
    ready: 'هل تريد رؤية كل الفرص المناسبة، مقارنة بملفك؟',
  },
);

export const TIER2_PAGE = defineMessages(
  {
    metaTitle: 'Silver — application support',
    metaDescription:
      'Silver: a CV and cover letter tailored to each application, plus direct messaging with the NOVIRA team.',
    eyebrow: 'Silver — Tier 2',
    title: 'Get application support',
    credit: (eur: number) =>
      `Your ${euroEn(eur)} Tier 1 payment is credited toward this — you pay the difference, not the full price again.`,
    cta: (eur: number) => `Unlock — ${euroEn(eur)}/month`,
    bullets: [
      'A CV and cover letter prepared for every application you submit.',
      'Direct messaging with our team, not an automated bot.',
    ],
    why: 'Different countries and companies expect different things from a CV — structure, tone, what gets emphasized first — and getting that wrong is a quiet way for a genuinely strong candidate to be overlooked before anyone even reads the content. Our team, using AI to move faster without losing quality, knows the conventions institutions and employers in the German market actually expect, and builds each document around that — not a generic template reused for every country.',
    how: "Fill in your CV profile once — work history, education, skills — and it's reused every time you request a document for a specific match, so you're not re-entering the same information repeatedly. Request a CV for any match from your account; our team drafts it, you can ask for changes, and the final version is delivered as a real file you can download. Messaging stays open the whole time for anything else that comes up. Tier 2 runs one month at a time — not an auto-renewing subscription, we'll remind you before it runs out and it's a single click to keep it going.",
    isnt: "You still submit your own applications — we prepare the materials, we don't submit anything on your behalf. Not legal or immigration advice; visa/residence-permit questions go to a licensed immigration lawyer.",
    ready: 'Ready to get started?',
  },
  {
    metaTitle: 'الفضي: دعم في التقديم',
    metaDescription: 'الفضي: سيرة ذاتية وخطاب تقديم مُعدّان لكل طلب، مع مراسلة فريق NOVIRA مباشرة.',
    eyebrow: 'الفضي: المستوى 2',
    title: 'احصل على دعم في التقديم',
    credit: (eur: number) =>
      `مبلغ ${euroAr(eur)} الذي دفعته للمستوى 1 يُحتسب من هذا السعر: تدفع الفرق فقط، وليس السعر كاملًا مرة أخرى.`,
    cta: (eur: number) => `افتح: ${euroAr(eur)} شهريًا`,
    bullets: ['سيرة ذاتية وخطاب تقديم يُعدّان لكل طلب تقدّمه.', 'مراسلة فريقنا مباشرة، وليس روبوتًا آليًا.'],
    why: 'كل دولة وكل شركة تتوقع شيئًا مختلفًا من السيرة الذاتية: البنية، والأسلوب، وما يُبرز أولًا. والخطأ في ذلك طريقة صامتة لتجاهل مرشح قوي فعلًا قبل أن يقرأ أحد المحتوى. فريقنا، مستعينًا بالذكاء الاصطناعي ليعمل أسرع دون أن يفقد الجودة، يعرف الأعراف التي تتوقعها فعلًا المؤسسات وأصحاب العمل في السوق الألمانية، ويبني كل مستند حولها، وليس قالبًا عامًا يتكرر لكل دولة.',
    how: 'املأ ملف سيرتك الذاتية مرة واحدة (الخبرات، والتعليم، والمهارات)، ويُعاد استخدامه في كل مرة تطلب فيها مستندًا لفرصة معينة، فلا تكتب المعلومات نفسها مرارًا. اطلب سيرة ذاتية لأي فرصة من حسابك؛ فريقنا يكتب المسودة، ويمكنك طلب تعديلات، وتصلك النسخة النهائية كملف حقيقي يمكنك تنزيله. وتبقى المراسلة مفتوحة طوال الوقت لأي شيء آخر. المستوى 2 يعمل شهرًا بشهر، وليس اشتراكًا يتجدد تلقائيًا: سنذكّرك قبل انتهائه، والتجديد بضغطة واحدة.',
    isnt: 'أنت من يقدّم طلباته بنفسه: نحن نجهّز المستندات، ولا نقدّم أي شيء بدلًا منك. وهذه ليست استشارة قانونية أو استشارة هجرة؛ أسئلة التأشيرة وتصريح الإقامة تُحال إلى محامي هجرة مرخّص.',
    ready: 'هل أنت مستعد للبدء؟',
  },
);

export const TIER3_PAGE = defineMessages(
  {
    metaTitle: 'Gold — full application help',
    metaDescription:
      'Gold: full help with completing and submitting your applications, under a signed agreement, with ongoing case support.',
    eyebrow: 'Gold — Tier 3',
    title: 'Get full-service help',
    successFeeLine: (fee: number) =>
      `University applications also include a ${euroEn(fee)} fee on actual enrollment. Ausbildung applications have no success fee.`,
    byRequest: 'By request',
    notOpen: (monthly: number, fee: string) =>
      `Gold isn't open for payment yet. Request a call and we'll talk through your situation. Planned price once it opens: ${euroEn(monthly)}/month (plus a ${euroEn(fee)} fee on actual enrollment, university applications only).`,
    bullets: [
      'We help you complete and submit your application, start to finish.',
      'A real conversation first, under a signed agreement — nothing starts without it.',
      'Ongoing support throughout your case, start to resolution.',
    ],
    why: "Some situations genuinely call for more than guidance — someone to actually carry the logistics: organizing documents, preparing materials, corresponding with the institution or employer about your specific application. That's a real commitment of time most people juggling a job, a move, or limited familiarity with German bureaucracy don't have spare. This tier exists for exactly that — not because the outcome changes, but because the process itself becomes someone else's job instead of yours.",
    howPaid: (fee: number) =>
      `Request full-service help, and we schedule a real conversation first — no payment, no commitment yet. If it's a good fit, you'll receive a signed agreement covering exactly what's included and what it costs (the first month's fee accounts for any Tier 1/2 payment you've already made — you never pay twice for the same thing), billed monthly for as long as your case stays active, and once that's signed and the first month is paid, we get to work on your case. For university applications, a ${euroEn(fee)} success fee is also due once you actually enroll — not on a mere offer. Ausbildung applications have no success fee at all: submitting your application and corresponding with the employer under your signed authorization is included in the monthly fee, at no extra cost.`,
    howOnRequest:
      "Request a call below, and we'll reach out to schedule a real conversation — no payment and no commitment. We talk through your situation and what kind of help would fit it. Gold isn't open for payment yet, so nothing is charged. Once it opens, paid help would only ever start under a signed agreement that sets out exactly what's included and what it costs.",
    isnt: 'No outcome is ever guaranteed — we make a genuine, good-faith effort, but the decision always belongs to the institution or employer, never to us. Not legal or immigration advice; visa/residence-permit questions go to a licensed immigration lawyer, same as every other tier.',
  },
  {
    metaTitle: 'الذهبي: مساعدة كاملة في التقديم',
    metaDescription: 'الذهبي: مساعدة كاملة في إكمال طلباتك وتقديمها، بموجب اتفاق موقّع، مع متابعة مستمرة لملفك.',
    eyebrow: 'الذهبي: المستوى 3',
    title: 'احصل على مساعدة كاملة',
    successFeeLine: (fee: number) =>
      `طلبات الجامعات تشمل أيضًا رسمًا قدره ${euroAr(fee)} عند التسجيل الفعلي. طلبات الأوسبيلدونغ بدون رسم نجاح.`,
    byRequest: 'عند الطلب',
    notOpen: (monthly: number, fee: string) =>
      `الذهبي غير متاح للدفع بعد. اطلب مكالمة وسنتحدث عن وضعك. السعر المخطط عند فتحه: ${euroAr(monthly)} شهريًا (بالإضافة إلى رسم ${euroAr(fee)} عند التسجيل الفعلي، لطلبات الجامعات فقط).`,
    bullets: [
      'نساعدك في إكمال طلبك وتقديمه، من البداية إلى النهاية.',
      'محادثة حقيقية أولًا، بموجب اتفاق موقّع، ولا يبدأ شيء بدونه.',
      'متابعة مستمرة طوال ملفك، من البداية حتى النهاية.',
    ],
    why: 'بعض المواقف تحتاج فعلًا إلى أكثر من التوجيه: شخص يتولى الأمور العملية، مثل تنظيم المستندات، وتجهيز الملفات، والتواصل مع المؤسسة أو صاحب العمل بخصوص طلبك. هذا التزام حقيقي بالوقت لا يملكه معظم من يوازنون بين عمل أو انتقال أو معرفة محدودة بالبيروقراطية الألمانية. هذا المستوى موجود لهذا تحديدًا، ليس لأن النتيجة تتغير، بل لأن الإجراءات نفسها تصبح مهمة شخص آخر بدلًا منك.',
    howPaid: (fee: number) =>
      `اطلب المساعدة الكاملة، ونرتب أولًا محادثة حقيقية، بدون دفع وبدون التزام. إذا كان الأمر مناسبًا، تتلقى اتفاقًا موقّعًا يحدد بالضبط ما يشمله وكم يكلف (رسم الشهر الأول يحتسب أي مبلغ دفعته للمستوى 1 أو 2، فلا تدفع مرتين للشيء نفسه)، ويُدفع شهريًا ما دام ملفك نشطًا. وبعد التوقيع ودفع الشهر الأول نبدأ العمل على ملفك. لطلبات الجامعات يُستحق أيضًا رسم نجاح قدره ${euroAr(fee)} عند تسجيلك الفعلي، وليس بمجرد عرض قبول. طلبات الأوسبيلدونغ بدون رسم نجاح إطلاقًا: تقديم طلبك والتواصل مع صاحب العمل بموجب تفويضك الموقّع مشمولان في الرسم الشهري، بدون تكلفة إضافية.`,
    howOnRequest:
      'اطلب مكالمة بالأسفل، وسنتواصل معك لترتيب محادثة حقيقية، بدون دفع وبدون التزام. نتحدث عن وضعك وعن نوع المساعدة الذي يناسبه. الذهبي غير متاح للدفع بعد، لذلك لا يُحصَّل أي مبلغ. وعند فتحه، لن تبدأ أي مساعدة مدفوعة إلا بموجب اتفاق موقّع يحدد بالضبط ما يشمله وكم يكلف.',
    isnt: 'لا توجد نتيجة مؤكدة مسبقًا أبدًا: نبذل جهدًا حقيقيًا وبحسن نية، لكن القرار دائمًا للمؤسسة أو صاحب العمل، وليس لنا. وهذه ليست استشارة قانونية أو استشارة هجرة؛ أسئلة التأشيرة وتصريح الإقامة تُحال إلى محامي هجرة مرخّص، كما في كل المستويات.',
  },
);

// The Gold request box on /plans/tier-3 (components/tier3-request.tsx):
// only what a visitor without a case sees. The case states (signing,
// payment, status) are signed-in pages and stay English until stage D.
export const TIER3_REQUEST_MESSAGES = defineMessages(
  {
    title: 'Want full-service help?',
    body: "We'll help you complete and submit your application, start to finish, under a signed agreement — including a real conversation first, so you know exactly what's involved before anything is decided.",
    request: 'Request full-service help',
    sending: 'Sending…',
    failed: 'Failed to send your request.',
    signInFirst: 'Please sign in first, then request full-service help.',
    note: "No payment or commitment yet — we'll reach out to schedule a conversation.",
    requested: "We've received your request — we'll reach out here to schedule a conversation.",
    statusTitle: 'Your full-service request',
  },
  {
    title: 'تريد مساعدة كاملة؟',
    body: 'سنساعدك في إكمال طلبك وتقديمه من البداية إلى النهاية، بموجب اتفاق موقّع، مع محادثة حقيقية أولًا، حتى تعرف بالضبط ما الذي يتضمنه الأمر قبل اتخاذ أي قرار.',
    request: 'اطلب المساعدة الكاملة',
    sending: 'جارٍ الإرسال…',
    failed: 'تعذّر إرسال طلبك.',
    signInFirst: 'يُرجى تسجيل الدخول أولًا، ثم اطلب المساعدة الكاملة.',
    note: 'بدون دفع أو التزام حتى الآن. سنتواصل معك لترتيب محادثة.',
    requested: 'استلمنا طلبك. سنتواصل معك هنا لترتيب محادثة.',
    statusTitle: 'طلبك للمساعدة الكاملة',
  },
);
