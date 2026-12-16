import { defineMessages, type Lang } from '@/lib/i18n';
import {
  AUSBILDUNG_PAY_THRESHOLD_EUR,
  GERMAN_LESSONS_TO_B1,
  LEGALISATION_FEE_EUR,
  LEGALISATION_TLS_FEE_EUR,
  RESIDENCE_PERMIT_FEE_EUR,
  SCHOOL_BASED_FUNDS_NET_EUR,
  STUDENT_FUNDS_PER_MONTH_EUR,
  STUDENT_FUNDS_PER_YEAR_EUR,
  UNI_ASSIST_FIRST_EUR,
  UNI_ASSIST_FURTHER_EUR,
  VISA_FEE_EUR,
  type CostCounts,
  type EnteredCost,
  type FixedCost,
  type PlanInput,
  type PlanStep,
} from '@/lib/my-plan';

// /my-plan and the family share in Arabic (§1.7 stage D3b).
//
// The steps, fees and cost lines are built in lib/my-plan.ts in English, from
// docs/research/My-Plan-Study.md. The Arabic below translates that checked
// English, sentence for sentence, and takes every amount from the same
// constants; localizePlan()/localizeFixedCosts()/localizeEnteredCosts() swap
// only the text and keep the dates, amounts and sources. my-plan.test.ts
// checks every step and line of every plan variant: Arabic exists, the same
// number of detail lines, and the same numbers as the English.
//
// Wording (docs/legal/Legal.md §1): what the embassy and the rules ask for,
// never a personal prediction. Source names stay as published.

const eur = (n: number) => `${n.toLocaleString('en')} يورو`;

// Amounts as the page shows them: "€1,048" in English, "1,048 يورو" in Arabic
// (the same form as the guides and the career outlook card).
export function euroIn(n: number, lang: Lang): string {
  return lang === 'ar' ? eur(n) : `€${n.toLocaleString('en')}`;
}

// A range is one block in Arabic, "70–430 يورو". The numbers sit in a
// left-to-right isolate (U+2066 … U+2069): without it the bidi rules put a
// dash between Latin digits in right-to-left order, and the column would
// show "430–70" (measured in a browser, stage D3b).
export function euroRangeIn(min: number, max: number, lang: Lang): string {
  if (min === max) return euroIn(min, lang);
  return lang === 'ar'
    ? `\u2066${min.toLocaleString('en')}–${max.toLocaleString('en')}\u2069 يورو`
    : `${euroIn(min, lang)}–${euroIn(max, lang)}`;
}

// Arabic number agreement for weeks: 1 and 2 have their own forms, 3–10 take the plural.
export function weeksAr(n: number): string {
  if (n === 1) return 'أسبوع واحد';
  if (n === 2) return 'أسبوعان';
  if (n >= 3 && n <= 10) return `${n} أسابيع`;
  return `${n} أسبوعًا`;
}

interface StepText {
  title: string;
  summary: string;
  detail: string[];
}

// Keyed by the step ids of buildPlan(); a function where the English depends on the input.
export const PLAN_STEPS_AR: Readonly<Record<string, (input: PlanInput) => StepText>> = {
  german: (input) => ({
    title: 'الوصول إلى مستوى B1 في الألمانية والحصول على شهادة',
    summary:
      input.path === 'ausbildung'
        ? 'السفارة تطلب مستوى B1 في الألمانية لتأشيرة الأوسبيلدونغ.'
        : 'الستوديين كوليج يطلب مستوى B1 في الألمانية، والبرامج التي تُدرَّس بالألمانية تطلب عادة مستوى أعلى. راجع ما يطلبه كل برنامج.',
    detail: [
      `دورة الاندماج في ألمانيا تخطط لحوالي ${GERMAN_LESSONS_TO_B1} ساعة دراسية من البداية حتى B1. والمدة تعتمد على الدورة وعدد مرات دراستك.`,
      'الشهادات التي تقبلها السفارة: معهد جوته (Goethe-Institut)، وtelc، وÖSD، وTestDaF، وELC.',
    ],
  }),
  documents: () => ({
    title: 'توثيق مستنداتك المصرية وترجمتها وتصديقها',
    summary: 'الشهادات المصرية تحتاج إلى ختم وزارة الخارجية المصرية، وترجمة إلى الألمانية، وتصديق السفارة الألمانية.',
    detail: [
      'أولًا تختم وزارة الخارجية المصرية الأصل (ويُفضَّل أن يكون عمر الختم أقل من سنة).',
      'ثم ترجمة إلى الألمانية لدى مترجم تعترف به السفارة أو مترجم محلّف في ألمانيا.',
      `ثم تصدّقها السفارة: ${eur(LEGALISATION_FEE_EUR)} لكل مستند، بالإضافة إلى ${eur(LEGALISATION_TLS_FEE_EUR)} عند التقديم عبر TLScontact. مصر لا تعمل بنظام الأبوستيل (Apostille).`,
      'لا تحدد السفارة مدة للمعالجة، لذا ابدأ مبكرًا.',
    ],
  }),
  recognition: () => ({
    title: 'إذا كان لديك مؤهل في هذا المجال بالفعل: الاعتراف',
    summary: 'يستغرق الاعتراف عادة من 3 إلى 4 أشهر بعد اكتمال مستنداتك.',
    detail: [
      'هذه مهنة منظَّمة في ألمانيا. المؤهل من مصر يحتاج إلى اعتراف رسمي للعمل بها.',
      'يستغرق الإجراء عادة من 3 إلى 4 أشهر بعد اكتمال المستندات. وإذا تدربت في ألمانيا بدلًا من ذلك، فلا يحتاج المؤهل الألماني إلى اعتراف.',
    ],
  }),
  'training-place': () => ({
    title: 'إيجاد مكان تدريب وتوقيع العقد',
    summary: 'طلب التأشيرة يحتاج إلى عقد التدريب الموقّع، مع الأجر لكل سنة.',
    detail: [
      'تطلب السفارة عقدًا كاملًا موقّعًا مع شركة تدريب أو مدرسة مهنية معترف بها، يذكر المهنة ومدة التدريب والأجر.',
      `إذا كان أجر السنة الأولى أقل من ${eur(AUSBILDUNG_PAY_THRESHOLD_EUR)} إجمالي شهريًا، فيجب أن يكون الفرق في حساب بنكي مغلق. وفي التدريب المدرسي يجب أن يتوفر ${eur(SCHOOL_BASED_FUNDS_NET_EUR)} صافيًا شهريًا.`,
    ],
  }),
  visa: (input) =>
    input.path === 'ausbildung'
      ? {
          title: 'حجز موعد في TLScontact والتقديم على التأشيرة',
          summary: 'تقبل السفارة الطلب قبل السفر بـ 3 أشهر. وتستغرق المعالجة غالبًا عدة أسابيع إلى أشهر.',
          detail: [
            'املأ استمارة VIDEX عبر الإنترنت، واحجز موعدًا على tlscontact.com، وسلّم المستندات وبصمات الأصابع بنفسك.',
            `رسم التأشيرة ${eur(VISA_FEE_EUR)}، يُدفع بالجنيه المصري ولا يُسترد. ولدى TLScontact رسم خدمة خاص بها.`,
            'تأمين صحي للسفر صالح في كل دول شنغن، بتغطية لا تقل عن 30,000 يورو، لمدة 3 أشهر من بداية التأشيرة.',
            'قد تحتاج السلطات الألمانية إلى الموافقة أولًا، ولا تستطيع السفارة تسريع ذلك.',
          ],
        }
      : {
          title: 'التقديم على تأشيرة الدراسة',
          summary: 'قدّم فور حصولك على خطاب القبول. والسفارة تنصح بترك ثمانية أسابيع على الأقل.',
          detail: [
            'املأ استمارة VIDEX عبر الإنترنت واحجز الموعد في TLScontact.',
            `رسم التأشيرة ${eur(VISA_FEE_EUR)}، يُدفع بالجنيه المصري.`,
            'إذا سافرت قبل التسجيل في الجامعة، فتحتاج إلى تأمين صحي خاص «للقادمين» (incoming) حتى التسجيل؛ وعادة تكفي ثلاثة أشهر.',
            'السلطات الألمانية تحتاج عادة إلى الموافقة، لذا اترك ثمانية أسابيع على الأقل.',
          ],
        },
  travel: () => ({
    title: 'السفر، ثم الحصول على تصريح الإقامة',
    summary: 'تنصح السفارة بحجز تذكرة الطيران فقط بعد حصولك على التأشيرة.',
    detail: [
      'تقول السفارة إن حجز الطيران غير مطلوب لطلب التأشيرة، وتنصح بالحجز فقط بعد صدور التأشيرة.',
      `بعد الوصول، يصدر مكتب شؤون الأجانب المحلي تصريح الإقامة؛ ورسمه ${eur(RESIDENCE_PERMIT_FEE_EUR)}.`,
    ],
  }),
  studienkolleg: () => ({
    title: 'تحقّق هل تأتي سنة في الستوديين كوليج أولًا',
    summary:
      'الثانوية العامة وحدها لا تتيح عادة الالتحاق المباشر بجامعة ألمانية؛ والطريق المعتاد سنة في الستوديين كوليج (Studienkolleg).',
    detail: [
      'يذكر معهد جوته في مصر أن الثانوية العامة شهادة مدرسية لا تتيح الالتحاق المباشر بالجامعة في ألمانيا.',
      'الستوديين كوليج يحضّر لامتحان Feststellungsprüfung الذي يفتح باب الالتحاق بالجامعة. ويدير معهد جوته «Studienkolleg Ägypten» للعلوم والهندسة، ويطلب الألمانية بمستوى B1 للبدء.',
      'أما هل ينطبق هذا على شهادتك، فتقرره uni-assist أو الجامعة.',
    ],
  }),
  apply: () => ({
    title: 'التقديم إلى الجامعات (غالبًا عبر uni-assist)',
    summary:
      'المواعيد النهائية تختلف من جامعة لأخرى. وuni-assist تحتاج من 4 إلى 6 أسابيع لفحص الطلب، لذا قدّم قبل الموعد النهائي بوقت كافٍ.',
    detail: [
      'كل برنامج يحدد موعده النهائي. راجعه في صفحة البرنامج. الشهر المعروض هنا تقدير للتخطيط محسوب رجوعًا من شهر البدء، وليس موعدًا نهائيًا.',
      'تحتاج uni-assist عادة من 4 إلى 6 أسابيع (من 4 إلى 5 لأفريقيا والشرق الأوسط).',
      `رسوم uni-assist ${eur(UNI_ASSIST_FIRST_EUR)} لأول برنامج في الفصل الدراسي، و${eur(UNI_ASSIST_FURTHER_EUR)} لكل برنامج إضافي. وبعض الجامعات تدفعها عنك.`,
    ],
  }),
  'blocked-account': () => ({
    title: 'فتح حساب بنكي مغلق',
    summary: `تطلب السفارة من الطلاب إثبات ${eur(STUDENT_FUNDS_PER_MONTH_EUR)} شهريًا، أي ${eur(STUDENT_FUNDS_PER_YEAR_EUR)} للسنة الأولى.`,
    detail: [
      `يجب أن يتوفر للطالب ${eur(STUDENT_FUNDS_PER_MONTH_EUR)} على الأقل شهريًا؛ وعند التقديم يعني ذلك ${eur(STUDENT_FUNDS_PER_YEAR_EUR)} لسنة واحدة.`,
      'الحساب البنكي المغلق طريقة واحدة؛ ومن الطرق الأخرى خطاب التزام رسمي من شخص في ألمانيا أو منحة دراسية.',
      'افتحه في الوقت المناسب: لا تقبل السفارة إلا تأكيد الفتح الرسمي الذي يبيّن المبلغ المودَع كاملًا والمبلغ الشهري.',
    ],
  }),
};

export function localizePlan(steps: PlanStep[], input: PlanInput, lang: Lang): PlanStep[] {
  if (lang === 'en') return steps;
  return steps.map((step) => {
    const text = PLAN_STEPS_AR[step.id]?.(input);
    return text ? { ...step, ...text } : step;
  });
}

// Official fee lines (fixedCosts), by id.
export const FIXED_COSTS_AR: Readonly<Record<string, (counts: CostCounts) => string>> = {
  visa: () => 'رسم التأشيرة',
  legalisation: (counts) =>
    `تصديق السفارة (عدد المستندات: ${Math.max(0, Math.floor(counts.documents))}، ${eur(LEGALISATION_FEE_EUR)} + ${eur(LEGALISATION_TLS_FEE_EUR)} لكل مستند)`,
  'residence-permit': () => 'تصريح الإقامة بعد الوصول',
  'uni-assist': (counts) =>
    `uni-assist (عدد البرامج: ${Math.max(0, Math.floor(counts.universityApplications))}، في فصل دراسي واحد)`,
  semester: () => 'مساهمة الفصل الدراسي الأول',
};

export function localizeFixedCosts(lines: FixedCost[], counts: CostCounts, lang: Lang): FixedCost[] {
  if (lang === 'en') return lines;
  return lines.map((line) => {
    const label = FIXED_COSTS_AR[line.id]?.(counts);
    return label ? { ...line, label } : line;
  });
}

// Lines the user fills in (enteredCosts), by id.
export const ENTERED_COSTS_AR: Readonly<Record<string, { label: string; hint: string }>> = {
  course: { label: 'دورات اللغة الألمانية', hint: 'اسأل المدرسة عن سعرها الحالي' },
  exam: { label: 'امتحان الألمانية', hint: 'اسأل مركز الامتحان عن رسمه الحالي' },
  mfa: { label: 'أختام وزارة الخارجية المصرية', hint: 'لم نجد سعرًا رسميًا' },
  translation: {
    label: 'الترجمة',
    hint: 'يحدد المترجمون أسعارهم بأنفسهم؛ وسعر المحاكم الألمانية (1.95 يورو لكل 55 حرفًا) مرجع فقط',
  },
  tls: { label: 'رسم خدمة TLScontact', hint: 'يظهر عند الحجز' },
  insurance: { label: 'التأمين الصحي للتأشيرة', hint: 'اسأل شركة التأمين' },
  flight: { label: 'تذكرة الطيران إلى ألمانيا', hint: 'بين 120 و250 يورو تقريبًا للذهاب فقط في فحوص أسعار حديثة (غير رسمي)' },
  rent: {
    label: 'إيجار الشهر الأول والتأمين (الوديعة)',
    hint: 'لا يزيد التأمين عن إيجار 3 أشهر من دون التدفئة ورسوم الخدمات',
  },
  recognition: {
    label: 'رسم الاعتراف (فقط إذا كان لديك مؤهل بالفعل)',
    hint: 'يختلف حسب المهنة والولاية؛ وقد تغطي منحة جزءًا منه',
  },
};

export function localizeEnteredCosts(lines: EnteredCost[], lang: Lang): EnteredCost[] {
  if (lang === 'en') return lines;
  return lines.map((line) => {
    const text = ENTERED_COSTS_AR[line.id];
    return text ? { ...line, ...text } : line;
  });
}

// The "when" line under each step.
export const STEP_WHEN_MESSAGES = defineMessages(
  {
    start: (month: string) => `Start in ${month}`,
    plan: { doneBy: (month: string) => `As early as you can · done by ${month}`, early: 'As early as you can' },
    family: { doneBy: (month: string) => `As early as possible · done by ${month}`, early: 'As early as possible' },
  },
  {
    start: (month: string) => `ابدأ في ${month}`,
    plan: { doneBy: (month: string) => `في أقرب وقت ممكن · وأنهِها بحلول ${month}`, early: 'في أقرب وقت ممكن' },
    family: { doneBy: (month: string) => `في أقرب وقت ممكن · وتنتهي بحلول ${month}`, early: 'في أقرب وقت ممكن' },
  },
);

// Shared by the plan and the family view.
export const PLAN_SHARED_MESSAGES = defineMessages(
  {
    officialSource: 'Official source:',
    costsTitle: 'What it costs',
    officialFees: 'Official fees',
    fundsUniversityStart: (month: string, year: string) =>
      `The embassy asks students to have ${month} a month, so ${year} for the first year, for example in a blocked account.`,
    fundsAusbildung: (threshold: string, schoolBased: string) =>
      `The embassy checks that year-1 training pay is at least ${threshold} gross a month. If a contract pays less, the difference has to be in a blocked account. For school-based training, ${schoolBased} net a month has to be available.`,
    embassyPages: "German Embassy Cairo's pages",
  },
  {
    officialSource: 'المصدر الرسمي:',
    costsTitle: 'التكاليف',
    officialFees: 'الرسوم الرسمية',
    fundsUniversityStart: (month: string, year: string) =>
      `تطلب السفارة من الطلاب ${month} شهريًا، أي ${year} للسنة الأولى، مثلًا في حساب بنكي مغلق.`,
    fundsAusbildung: (threshold: string, schoolBased: string) =>
      `تتحقق السفارة من أن أجر التدريب في السنة الأولى لا يقل عن ${threshold} إجمالي شهريًا. وإذا كان العقد يدفع أقل، فيجب أن يكون الفرق في حساب بنكي مغلق. وفي التدريب المدرسي يجب أن يتوفر ${schoolBased} صافيًا شهريًا.`,
    embassyPages: 'صفحات السفارة الألمانية في القاهرة',
  },
);

export const MY_PLAN_MESSAGES = defineMessages(
  {
    eyebrow: 'Your timeline and costs',
    title: 'My plan to Germany',
    intro:
      "The usual steps from Egypt to an Ausbildung or a university place in Germany, worked back from the month you want to start, with the official fees and the money the embassy asks you to show. The visa steps are the same for everyone and come from the German Embassy Cairo's own pages.",
    loading: 'Loading your plan…',
    noAssessmentBefore: "We couldn't find your assessment on this device, so the plan starts from the choices below.",
    takeAssessment: 'Take the assessment',
    noAssessmentAfter: 'to fill them in.',
    basedOn: 'Your plan is based on',
    path: 'Path',
    pathAusbildung: 'Ausbildung',
    pathUniversity: 'University',
    employmentNote: "A plan for a skilled-work visa isn't available yet.",
    start: 'When you want to start',
    startHintAusbildung: 'Ausbildung usually starts on 1 August or 1 September.',
    startHintUniversity: 'Semesters start in October (winter) and April (summer).',
    german: 'Your German now',
    germanUnknown: 'Not sure',
    germanNone: 'None yet',
    germanC1: 'C1 or higher',
    schoolOnly: 'My highest qualification is the school certificate (Thanaweya Amma)',
    field: (field: string) => `Field from your profile: ${field}`,
    stepsTitle: (month: string) => `Your steps to a start in ${month}`,
    calendar: 'Add to my calendar',
    past: 'Some dates below are already behind us. A later start month may leave enough time for every step.',
    lessons: 'Lessons a week you plan to take',
    lessonsEstimate: (total: number, perWeek: number, weeks: number) =>
      `Your own estimate: ${total} lessons at ${perWeek} a week is about ${weeks} weeks of lessons, before the exam.`,
    interview: 'Invited to an interview?',
    interviewLink: 'how to prepare',
    upgrade:
      'Bronze adds a step-by-step checklist for every step and puts the dates in your calendar. The official sources above are free to read.',
    seePlans: 'See the plans',
    documents: 'Documents to legalise',
    applications: 'Programmes you apply to',
    source: 'source',
    noPrice: 'Costs with no official price',
    noPriceHint: 'Type in the prices you are quoted. Empty fields count as €0.',
    total: 'Your total so far',
    funding: 'Scholarships and free programmes can lower these costs.',
    fundingLink: 'See which may fit your profile',
    fundsTitle: 'Money the embassy asks you to show (not a cost)',
    fundsUniversityEnd: 'It is paid out to you month by month in Germany.',
    pay: (field: string, amount: string) =>
      `For comparison: average year-1 pay under collective agreements for ${field} was ${amount} gross a month in 2025. What a company pays can differ, so check the figure in your own contract.`,
    baLiving:
      'The Federal Employment Agency says trainees must be able to pay their living costs for the whole training. The training pay counts towards this, but is often not enough.',
    daadLiving: (min: number, max: number) =>
      `DAAD puts students' living costs at about €${min}–${max.toLocaleString('en')} a month.`,
    ticket: 'A Deutschlandticket for local and regional transport costs €63 a month in 2026.',
    disclaimerBefore: (checked: string) =>
      `General information from official sources, checked ${checked}. It is not advice for your own case and says nothing about your chances. Visa rules change: always check the`,
    disclaimerAfter: 'before you apply.',
  },
  {
    eyebrow: 'مواعيدك وتكاليفك',
    title: 'خطتي إلى ألمانيا',
    intro:
      'الخطوات المعتادة من مصر إلى الأوسبيلدونغ أو مقعد جامعي في ألمانيا، محسوبة رجوعًا من الشهر الذي تريد أن تبدأ فيه، مع الرسوم الرسمية والمبلغ الذي تطلب السفارة إثباته. خطوات التأشيرة واحدة للجميع، ومأخوذة من صفحات السفارة الألمانية في القاهرة نفسها.',
    loading: 'جارٍ تحميل خطتك…',
    noAssessmentBefore: 'لم نجد تقييمك على هذا الجهاز، لذا تبدأ الخطة من الاختيارات أدناه.',
    takeAssessment: 'أجرِ التقييم',
    noAssessmentAfter: 'لتُملأ تلقائيًا.',
    basedOn: 'خطتك مبنية على',
    path: 'المسار',
    pathAusbildung: 'الأوسبيلدونغ',
    pathUniversity: 'الجامعة',
    employmentNote: 'خطة لتأشيرة العمالة الماهرة غير متاحة بعد.',
    start: 'متى تريد أن تبدأ',
    startHintAusbildung: 'يبدأ الأوسبيلدونغ عادة في 1 أغسطس أو 1 سبتمبر.',
    startHintUniversity: 'يبدأ الفصل الدراسي في أكتوبر (الشتوي) وفي أبريل (الصيفي).',
    german: 'مستوى ألمانيتك الآن',
    germanUnknown: 'لست متأكدًا',
    germanNone: 'لا شيء بعد',
    germanC1: 'C1 أو أعلى',
    schoolOnly: 'أعلى شهادة حصلت عليها هي الثانوية العامة',
    field: (field: string) => `المجال من ملفك: ${field}`,
    stepsTitle: (month: string) => `خطواتك للبدء في ${month}`,
    calendar: 'أضف إلى تقويمي',
    past: 'بعض التواريخ أدناه مضت بالفعل. قد يترك شهر بدء لاحق وقتًا كافيًا لكل خطوة.',
    lessons: 'عدد الساعات الدراسية التي تخطط لها أسبوعيًا',
    lessonsEstimate: (total: number, perWeek: number, weeks: number) =>
      `تقديرك أنت: ${total} ساعة دراسية بمعدل ${perWeek} أسبوعيًا تعني حوالي ${weeksAr(weeks)} من الدروس، قبل الامتحان.`,
    interview: 'دُعيت إلى مقابلة؟',
    interviewLink: 'كيف تستعد',
    upgrade:
      'الباقة البرونزية تضيف قائمة خطوات تفصيلية لكل خطوة وتضع التواريخ في تقويمك. والمصادر الرسمية أعلاه متاحة للقراءة مجانًا.',
    seePlans: 'اطّلع على الباقات',
    documents: 'عدد المستندات للتصديق',
    applications: 'عدد البرامج التي تقدّم إليها',
    source: 'المصدر',
    noPrice: 'تكاليف بلا سعر رسمي',
    noPriceHint: 'اكتب الأسعار التي تُعرض عليك. الخانات الفارغة تُحسب 0 يورو.',
    total: 'مجموعك حتى الآن',
    funding: 'المنح والبرامج المجانية يمكن أن تخفّض هذه التكاليف.',
    fundingLink: 'اطّلع على ما قد يناسب ملفك',
    fundsTitle: 'المبلغ الذي تطلب السفارة إثباته (وليس تكلفة)',
    fundsUniversityEnd: 'ويُصرف لك شهرًا بشهر في ألمانيا.',
    pay: (field: string, amount: string) =>
      `للمقارنة: متوسط أجر السنة الأولى وفق الاتفاقيات الجماعية في مجال ${field} كان ${amount} إجمالي شهريًا في 2025. وقد يختلف ما تدفعه الشركة، لذا راجع الرقم في عقدك أنت.`,
    baLiving:
      'تقول الوكالة الاتحادية للتوظيف إن المتدرب يجب أن يستطيع دفع تكاليف معيشته طوال مدة التدريب. وأجر التدريب يُحسب من ذلك، لكنه كثيرًا ما لا يكفي.',
    daadLiving: (min: number, max: number) => `يقدّر DAAD تكاليف معيشة الطلاب بحوالي ${eur(min)} إلى ${eur(max)} شهريًا.`,
    ticket: 'تذكرة Deutschlandticket للمواصلات المحلية والإقليمية تكلف 63 يورو شهريًا في 2026.',
    disclaimerBefore: (checked: string) =>
      `معلومات عامة من مصادر رسمية، تمت مراجعتها في ${checked}. وهي ليست نصيحة لحالتك أنت، ولا تقول شيئًا عن احتمال قبولك. قواعد التأشيرة تتغير: راجع دائمًا`,
    disclaimerAfter: 'قبل أن تقدّم.',
  },
);

export const FAMILY_SHARE_MESSAGES = defineMessages(
  {
    title: 'Share with your family',
    intro:
      "Make a link your family can open without an account: it shows this plan's steps, dates and costs, and how your profile compares with each path.",
    signIn: 'Sign in',
    signInAfter: 'to make a family link.',
    consent: [
      'The link shows your path, start month, German level, school certificate choice, field, the numbers and prices you typed in above, and how your profile compares with each path (if you took the assessment on this device).',
      'It never shows your name, email, phone number or documents.',
      'Anyone who has the link can open it, so only send it to people you trust.',
      'It works for 90 days. You can turn it off at any time, and making a new link turns off the old one. Changes you make later are not in the link until you make a new one.',
    ],
    active: (date: string) =>
      `You have a family link that works until ${date}. For your privacy we only show a link once; make a new one if you need it again.`,
    linkLabel: 'Your family link (shown only now, so copy it)',
    linkAria: 'Family link',
    copied: 'Copied',
    copy: 'Copy',
    makeNew: 'Make a new link',
    make: 'Make a family link',
    turnOff: 'Turn off the link',
    createFailed: 'Could not create the link.',
    turnOffFailed: 'Could not turn off the link.',
    linkLanguageNote: '',
  },
  {
    title: 'شاركها مع عائلتك',
    intro:
      'أنشئ رابطًا تستطيع عائلتك فتحه بدون حساب: يعرض خطوات هذه الخطة وتواريخها وتكاليفها، وكيف يقارن ملفك بكل مسار.',
    signIn: 'سجّل الدخول',
    signInAfter: 'لإنشاء رابط للعائلة.',
    consent: [
      'يعرض الرابط مسارك، وشهر البدء، ومستوى ألمانيتك، واختيار الثانوية العامة، والمجال، والأعداد والأسعار التي كتبتها أعلاه، وكيف يقارن ملفك بكل مسار (إذا أجريت التقييم على هذا الجهاز).',
      'لا يعرض أبدًا اسمك أو بريدك الإلكتروني أو رقم هاتفك أو مستنداتك.',
      'أي شخص لديه الرابط يستطيع فتحه، لذا أرسله فقط لمن تثق بهم.',
      'يعمل لمدة 90 يومًا. يمكنك إيقافه في أي وقت، وإنشاء رابط جديد يوقف الرابط القديم. والتغييرات التي تجريها لاحقًا لا تظهر في الرابط حتى تنشئ رابطًا جديدًا.',
    ],
    active: (date: string) =>
      `لديك رابط للعائلة يعمل حتى ${date}. حفاظًا على خصوصيتك نعرض الرابط مرة واحدة فقط؛ أنشئ رابطًا جديدًا إذا احتجت إليه مرة أخرى.`,
    linkLabel: 'رابط عائلتك (يظهر الآن فقط، فانسخه)',
    linkAria: 'رابط العائلة',
    copied: 'تم النسخ',
    copy: 'نسخ',
    makeNew: 'أنشئ رابطًا جديدًا',
    make: 'أنشئ رابطًا للعائلة',
    turnOff: 'أوقف الرابط',
    createFailed: 'تعذّر إنشاء الرابط.',
    turnOffFailed: 'تعذّر إيقاف الرابط.',
    linkLanguageNote: 'يفتح الرابط الخطة بالعربية، ويمكن لمن يفتحه التبديل إلى الإنجليزية.',
  },
);

export const FAMILY_VIEW_MESSAGES = defineMessages(
  {
    eyebrow: 'Shared with you',
    title: 'A plan to Germany',
    pathAusbildung: 'an Ausbildung (vocational training)',
    pathUniversity: 'university studies',
    intro: (sharedOn: string, pathName: string, month: string) =>
      `Someone you know made this plan on NOVIRA and shared it with you on ${sharedOn}. It shows the steps, dates and costs for ${pathName} in Germany, with a start in ${month}, worked out from the choices they made. Every fact links to its official source.`,
    print: 'Print or save as PDF',
    fitTitle: 'How their profile compares with each path',
    fitNote:
      "From their answers to the NOVIRA assessment, compared with each path's general requirements. It is not a decision by any school, employer or authority, and it says nothing about their chances.",
    stepsTitle: (month: string) => `The steps to a start in ${month}`,
    past: 'Some dates below are already behind us. The plan may need a later start month.',
    quoted: 'Prices they were quoted',
    total: 'Total so far',
    fundsTitle: 'Money the embassy asks to see (not a cost)',
    fundsUniversityEnd: 'It is paid out month by month in Germany.',
    careerAria: 'Career outlook',
    field: (field: string) => `Field they are interested in: ${field}`,
    scamTitle: 'Before anyone pays money',
    scamBody:
      'The official fees above are paid to the embassy, uni-assist or the authorities directly. Be careful with anyone who asks for money to “guarantee” a visa, a place or a job.',
    scamLink: 'Official free help and scam warning signs',
    disclaimerBefore: (checked: string) =>
      `General information from official sources, checked ${checked}. It is not advice for anyone's own case. Visa rules change: always check the`,
    disclaimerAfter: '. The person who shared this link can turn it off at any time.',
    unavailableTitle: "This plan isn't available",
    gone: 'This link doesn’t work any more. The person who shared it may have turned it off, or it is older than 90 days. Ask them to share a new one.',
    busy: 'Too many requests right now. Please try again in a few minutes.',
    error: 'We couldn’t load this plan right now. Please try again later.',
    whatIs: 'What is NOVIRA?',
  },
  {
    eyebrow: 'تمت مشاركتها معك',
    title: 'خطة إلى ألمانيا',
    // With the preposition: the intro says "…والتكاليف ${pathName}…".
    pathAusbildung: 'للأوسبيلدونغ (التدريب المهني)',
    pathUniversity: 'للدراسة الجامعية',
    intro: (sharedOn: string, pathName: string, month: string) =>
      `أعدّ شخص تعرفه هذه الخطة على NOVIRA وشاركها معك في ${sharedOn}. تعرض الخطوات والتواريخ والتكاليف ${pathName} في ألمانيا، مع البدء في ${month}، محسوبة من الاختيارات التي أُدخلت فيها. وكل معلومة مرتبطة بمصدرها الرسمي.`,
    print: 'اطبع أو احفظ بصيغة PDF',
    fitTitle: 'كيف يقارن الملف الشخصي بكل مسار',
    fitNote:
      'من الإجابات على تقييم NOVIRA، مقارنة بالشروط العامة لكل مسار. وهي ليست قرارًا من أي مدرسة أو صاحب عمل أو جهة رسمية، ولا تقول شيئًا عن احتمال القبول.',
    stepsTitle: (month: string) => `الخطوات للبدء في ${month}`,
    past: 'بعض التواريخ أدناه مضت بالفعل. قد تحتاج الخطة إلى شهر بدء لاحق.',
    quoted: 'الأسعار التي عُرضت',
    total: 'المجموع حتى الآن',
    fundsTitle: 'المبلغ الذي تطلب السفارة إثباته (وليس تكلفة)',
    fundsUniversityEnd: 'ويُصرف شهرًا بشهر في ألمانيا.',
    careerAria: 'آفاق المهنة',
    field: (field: string) => `مجال الاهتمام: ${field}`,
    scamTitle: 'قبل أن يدفع أي شخص مالًا',
    scamBody:
      'الرسوم الرسمية أعلاه تُدفع مباشرة إلى السفارة أو uni-assist أو الجهات الرسمية. احذر ممن يطلب مالًا مقابل «ضمان» تأشيرة أو مكان أو وظيفة.',
    scamLink: 'مساعدة رسمية مجانية وعلامات الاحتيال',
    disclaimerBefore: (checked: string) =>
      `معلومات عامة من مصادر رسمية، تمت مراجعتها في ${checked}. وهي ليست نصيحة لحالة أي شخص بعينه. قواعد التأشيرة تتغير: راجع دائمًا`,
    disclaimerAfter: '. ويمكن لمن شارك هذا الرابط إيقافه في أي وقت.',
    unavailableTitle: 'هذه الخطة غير متاحة',
    gone: 'هذا الرابط لم يعد يعمل. ربما أوقفه من شاركه، أو مضى عليه أكثر من 90 يومًا. اطلب ممن شاركه رابطًا جديدًا.',
    busy: 'طلبات كثيرة جدًا الآن. حاول مرة أخرى بعد بضع دقائق.',
    error: 'تعذّر تحميل هذه الخطة الآن. حاول مرة أخرى لاحقًا.',
    whatIs: 'ما هي NOVIRA؟',
  },
);

// "12 December 2026" / "12 ديسمبر 2026".
export function shareDateLabel(iso: string, lang: Lang): string {
  return new Date(iso).toLocaleDateString(lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}
