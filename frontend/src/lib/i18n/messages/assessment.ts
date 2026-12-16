import { defineMessages, type Lang } from '@/lib/i18n';
import { OCCUPATION_FIELDS_AR, OCCUPATION_GROUPS_AR } from '@/lib/i18n/messages/occupation-fields';
import {
  ASSESSMENT_QUESTION_DEFINITIONS,
  ASSESSMENT_STEP_DEFINITIONS,
  type AssessmentOption,
} from '@/types/assessment';

// The assessment in Arabic (§1.7 stage B). The questions themselves stay in
// types/assessment.ts (English, used across the app); this file holds the
// Arabic text for each question, option and step, keyed by id and value,
// and the wizard's own interface text. messages.test.ts checks every
// question, option and step has Arabic.
// Wording: the help texts describe facts about the path ("German study visas
// require…"), never a judgement about the user (docs/legal/Legal.md §1).

type QuestionText = {
  label: string;
  prompt: string;
  helpText?: string;
  placeholder?: string;
  // Option value -> Arabic label (and description where the English has one).
  options?: Readonly<Record<string, { label: string; description?: string }>>;
};

export const QUESTIONS_AR: Readonly<Record<string, QuestionText>> = {
  country: {
    label: 'البلد',
    prompt: 'أين تعيش حاليًا؟',
    options: {
      egypt: { label: 'مصر' },
      syria: { label: 'سوريا' },
      jordan: { label: 'الأردن' },
      iraq: { label: 'العراق' },
      lebanon: { label: 'لبنان' },
      other: { label: 'بلد آخر' },
    },
  },
  age: {
    label: 'العمر',
    prompt: 'كم عمرك؟',
    options: {
      'under-18': { label: 'أقل من 18' },
      '18-24': { label: '18–24' },
      '25-30': { label: '25–30' },
      '31-40': { label: '31–40' },
      '40-plus': { label: '+40' },
    },
  },
  highestEducation: {
    label: 'أعلى مؤهل دراسي',
    prompt: 'ما هو أعلى مؤهل دراسي حصلت عليه؟',
    options: {
      'high-school': { label: 'ثانوية عامة' },
      'technical-diploma': { label: 'دبلوم فني' },
      bachelors: { label: 'بكالوريوس' },
      masters: { label: 'ماجستير' },
      doctorate: { label: 'دكتوراه' },
    },
  },
  occupationField: {
    label: 'المجال المهني',
    prompt: 'في أي مجال دراستك أو خبرتك العملية؟',
    helpText:
      'المجال أهم من مستوى التعليم وحده لإيجاد فرصة مناسبة فعلًا. ابحث بالكتابة (بالعربية أو الإنجليزية)، أو تصفح القائمة.',
    placeholder: 'ابحث عن مجال (مثل: كهربائي، تمريض، فنادق)…',
  },
  targetOccupationFields: {
    label: 'مجالات تريد الانتقال إليها',
    prompt: 'هل تريد التدريب أو الدراسة في مجال مختلف؟',
    helpText:
      'اختياري: اختر حتى 3 مجالات تريد الانتقال إليها. سنعرض لك أيضًا أماكن أوسبيلدونغ وبرامج بكالوريوس فيها. برامج الماجستير تتطلب عادة شهادة في مجال قريب، لذلك تبقى مرتبطة بالمجال السابق. في أي تأشيرة، تتحقق السفارة من أن خطتك منطقية، ويمكن لمستشار مرخّص أن يوضح لك كيف ينطبق ذلك عليك.',
    placeholder: 'أضف مجالًا (مثل: تمريض، تقنية المعلومات، فنادق)…',
  },
  workExperience: {
    label: 'الخبرة',
    prompt: 'كم سنة من الخبرة العملية في مجالك لديك؟',
    options: {
      none: { label: 'لا توجد خبرة عمل رسمية بعد' },
      'less-than-2-years': { label: 'أقل من سنتين' },
      '2-to-5-years': { label: '2–5 سنوات' },
      'more-than-5-years': { label: 'أكثر من 5 سنوات' },
    },
  },
  desiredPath: {
    label: 'المسار المطلوب',
    prompt: 'أي مسار يهمك أكثر؟',
    options: {
      university: { label: 'الجامعة' },
      ausbildung: { label: 'الأوسبيلدونغ (التدريب المهني)' },
      employment: { label: 'العمل' },
      unsure: { label: 'لست متأكدًا' },
    },
  },
  germanLevel: {
    label: 'مستوى اللغة الألمانية',
    prompt: 'ما مستواك في اللغة الألمانية؟',
    options: {
      none: { label: 'لا أتحدثها' },
      a1: { label: 'A1' },
      a2: { label: 'A2' },
      b1: { label: 'B1' },
      b2: { label: 'B2' },
      c1: { label: 'C1' },
      'c1-plus': { label: '+C1' },
    },
  },
  englishLevel: {
    label: 'مستوى اللغة الإنجليزية',
    prompt: 'ما مستواك في اللغة الإنجليزية؟',
    options: {
      beginner: { label: 'مبتدئ' },
      intermediate: { label: 'متوسط' },
      advanced: { label: 'متقدم' },
      fluent: { label: 'بطلاقة' },
    },
  },
  languageCertificate: {
    label: 'إثبات اللغة',
    prompt: 'هل لديك نتيجة امتحان لغة معتمد؟',
    helpText: 'شهادات مثل Goethe-Zertifikat وtelc وTestDaF وIELTS وTOEFL لها وزن أكبر من التقييم الذاتي للمستوى.',
    options: {
      none: { label: 'ليس بعد' },
      'certified-german': { label: 'نعم، امتحان لغة ألمانية معتمد', description: 'مثل Goethe-Zertifikat أو telc أو TestDaF أو DSH' },
      'certified-english': { label: 'نعم، امتحان لغة إنجليزية معتمد', description: 'مثل IELTS أو TOEFL أو Cambridge' },
      'certified-both': { label: 'نعم، امتحانات معتمدة في اللغتين' },
    },
  },
  passportStatus: {
    label: 'جواز السفر',
    prompt: 'هل لديك جواز سفر ساري حاليًا؟',
    options: {
      yes: { label: 'نعم' },
      no: { label: 'لا' },
      expired: { label: 'منتهي الصلاحية' },
    },
  },
  germanyConnection: {
    label: 'الصلة بألمانيا',
    prompt: 'هل لديك أي صلة شخصية بألمانيا؟',
    helpText: 'اختر كل ما ينطبق. هذا لا يغيّر شيئًا في الشروط، بل يساعدنا على فهم وضعك.',
    options: {
      none: { label: 'ليست لدي أي صلة بألمانيا' },
      'visited-before': { label: 'زرت ألمانيا من قبل', description: 'كسائح أو في رحلة قصيرة' },
      'lived-studied-trained-before': { label: 'عشت أو درست أو تدربت في ألمانيا من قبل' },
      'family-in-germany': { label: 'لدي أقارب يعيشون في ألمانيا' },
      'friends-in-germany': { label: 'لدي أصدقاء يعيشون في ألمانيا' },
      'attended-german-school-or-institute': {
        label: 'درست في مدرسة ألمانية أو معهد لغة ألماني',
        description: 'مثل مدرسة بمنهج ألماني أو معهد جوته',
      },
      'prior-application-or-contact': { label: 'تواصلت أو قدّمت من قبل لدى صاحب عمل أو جامعة أو برنامج في ألمانيا' },
      'german-heritage': { label: 'لدي أصول ألمانية' },
    },
  },
  financialSituation: {
    label: 'الوضع المالي',
    prompt: 'ما المبلغ المتاح لديك حاليًا للانتقال؟',
    helpText:
      'تأشيرة الدراسة في ألمانيا تتطلب حاليًا إثبات حوالي 11,904 يورو سنويًا (الحساب البنكي المغلق). هذا فقط ليساعدنا على فهم وضعك، ولا توجد إجابة خاطئة.',
    options: {
      'less-than-5000': { label: 'أقل من 5,000 يورو' },
      'between-5000-and-12000': { label: '5,000–12,000 يورو' },
      'more-than-12000': { label: 'أكثر من 12,000 يورو', description: 'يغطي عادة مبلغ الحساب البنكي المغلق' },
      unsure: { label: 'لست متأكدًا' },
    },
  },
  startTimeline: {
    label: 'الموعد',
    prompt: 'متى تريد أن تبدأ رحلتك إلى ألمانيا؟',
    options: {
      asap: { label: 'في أقرب وقت', description: 'خلال 6 أشهر' },
      '6-to-12-months': { label: 'بعد 6–12 شهرًا' },
      'more-than-a-year': { label: 'بعد أكثر من سنة' },
      'still-exploring': { label: 'ما زلت أستكشف، بدون موعد محدد' },
    },
  },
  regionFlexibility: {
    label: 'المنطقة',
    prompt: 'هل أنت مستعد للعيش في أي منطقة في ألمانيا؟',
    helpText: 'غالبًا ما تكون الفرص أسهل خارج المدن الكبرى مثل برلين أو ميونخ.',
    options: {
      'major-cities-only': { label: 'المدن الكبرى فقط', description: 'مثل برلين وميونخ وفرانكفورت' },
      'open-to-any-region': { label: 'أي منطقة', description: 'بما في ذلك المدن الصغيرة' },
      'not-sure-yet': { label: 'لست متأكدًا بعد' },
    },
  },
};

export const STEPS_AR: Readonly<Record<string, { title: string; description: string }>> = {
  country: { title: 'البلد', description: 'أين تعيش حاليًا.' },
  age: { title: 'العمر', description: 'فئتك العمرية.' },
  education: { title: 'التعليم', description: 'أعلى مؤهل دراسي لديك.' },
  'occupation-field': { title: 'المجال', description: 'مجال دراستك أو خبرتك.' },
  'work-experience': { title: 'الخبرة', description: 'خبرتك العملية في مجالك.' },
  path: { title: 'المسار', description: 'المسار الذي يهمك أكثر.' },
  german: { title: 'الألمانية', description: 'مستواك في الألمانية.' },
  english: { title: 'الإنجليزية', description: 'مستواك في الإنجليزية.' },
  'language-certificate': { title: 'إثبات اللغة', description: 'أي نتائج امتحانات لغة معتمدة.' },
  passport: { title: 'جواز السفر', description: 'حالة جواز سفرك.' },
  'germany-connection': { title: 'الصلة بألمانيا', description: 'أي صلة شخصية بألمانيا، اختر كل ما ينطبق.' },
  budget: { title: 'الميزانية', description: 'المبلغ المتاح لديك.' },
  timeline: { title: 'الموعد', description: 'متى تريد أن تبدأ.' },
  'region-flexibility': { title: 'المنطقة', description: 'مرونتك في مكان السكن داخل ألمانيا.' },
};

type Definition = (typeof ASSESSMENT_QUESTION_DEFINITIONS)[number];
type LocalizedOption = AssessmentOption & { keywords?: string };

// An option in the page's language. In Arabic the English name is kept as
// a search keyword, so typing "nursing" still finds التمريض.
function localizeOption(questionId: string, option: AssessmentOption): LocalizedOption {
  const isField = questionId === 'occupationField' || questionId === 'targetOccupationFields';
  if (isField) {
    const value = String(option.value);
    return {
      ...option,
      label: OCCUPATION_FIELDS_AR[value] ?? option.label,
      description: option.description ? (OCCUPATION_GROUPS_AR[option.description] ?? option.description) : undefined,
      keywords: `${option.label} ${option.description ?? ''}`,
    };
  }
  const text = QUESTIONS_AR[questionId]?.options?.[String(option.value)];
  return text ? { ...option, label: text.label, description: text.description } : option;
}

const cache = new Map<Lang, readonly Definition[]>();

// The question definitions in the page's language: the same objects as
// ASSESSMENT_QUESTION_DEFINITIONS (ids, kinds, values, rules), with the text
// swapped for Arabic. English returns the definitions unchanged.
export function localizedQuestionDefinitions(lang: Lang): readonly Definition[] {
  if (lang === 'en') return ASSESSMENT_QUESTION_DEFINITIONS;
  const cached = cache.get(lang);
  if (cached) return cached;
  const result = ASSESSMENT_QUESTION_DEFINITIONS.map((definition) => {
    const text = QUESTIONS_AR[definition.id];
    const options = 'options' in definition && definition.options
      ? (definition.options as readonly AssessmentOption[]).map((o) => localizeOption(definition.id, o))
      : undefined;
    return {
      ...definition,
      label: text?.label ?? definition.label,
      prompt: text?.prompt ?? definition.prompt,
      ...('helpText' in definition ? { helpText: text?.helpText ?? definition.helpText } : {}),
      ...('placeholder' in definition ? { placeholder: text?.placeholder ?? definition.placeholder } : {}),
      ...(options ? { options } : {}),
    } as Definition;
  });
  cache.set(lang, result);
  return result;
}

export function localizedStepDefinitions(lang: Lang) {
  if (lang === 'en') return ASSESSMENT_STEP_DEFINITIONS;
  return ASSESSMENT_STEP_DEFINITIONS.map((step) => ({
    ...step,
    title: STEPS_AR[step.id]?.title ?? step.title,
    description: STEPS_AR[step.id]?.description ?? step.description,
  }));
}

// The Arabic name of an occupation field, or the given English one.
export function occupationFieldName(slug: string | null | undefined, english: string, lang: Lang): string {
  if (lang === 'en' || !slug) return english;
  return OCCUPATION_FIELDS_AR[slug] ?? english;
}

// The wizard's own interface text. English moved verbatim from
// components/assessment/*.
export const WIZARD_MESSAGES = defineMessages(
  {
    badge: 'NOVIRA Assessment',
    title: 'Find the best pathway to Germany',
    description: 'Answer one question at a time. The assessment stays on your device until you decide to continue.',
    answered: (done: number, total: number) => `Answered ${done} of ${total}`,
    remaining: 'Estimated remaining time',
    minutes: (n: number) => `${n} min`,
    stepsLabel: 'Assessment steps',
    question: (n: number, total: number) => `Question ${n} of ${total}`,
    previous: 'Previous',
    next: 'Next',
    seeResult: 'See my result',
    saving: 'Saving…',
    search: 'Search…',
    searchLabel: 'Occupation field',
    noMatches: 'No matches — try a different search.',
    selected: (label: string) => `${label}: selected`,
    remove: (name: string) => `Remove ${name}`,
    maxReached: (max: number) => `That's the maximum of ${max}. Remove one to pick another.`,
    addField: 'Add a field',
    addAnotherField: 'Add another field',
    cancel: 'Cancel',
  },
  {
    badge: 'تقييم NOVIRA',
    title: 'اعرف أنسب طريق لك إلى ألمانيا',
    description: 'أجب عن سؤال واحد في كل مرة. يبقى التقييم على جهازك حتى تقرر المتابعة.',
    answered: (done: number, total: number) => `أجبت عن ${done} من ${total}`,
    remaining: 'الوقت المتبقي تقريبًا',
    // Arabic number agreement: 1 and 2 have their own forms, 3–10 take the plural.
    minutes: (n: number) =>
      n === 1 ? 'دقيقة واحدة' : n === 2 ? 'دقيقتان' : n >= 3 && n <= 10 ? `${n} دقائق` : `${n} دقيقة`,
    stepsLabel: 'خطوات التقييم',
    question: (n: number, total: number) => `السؤال ${n} من ${total}`,
    previous: 'السابق',
    next: 'التالي',
    seeResult: 'اعرض نتيجتي',
    saving: 'جارٍ الحفظ…',
    search: 'ابحث…',
    searchLabel: 'المجال المهني',
    noMatches: 'لا توجد نتائج، جرّب كلمة أخرى.',
    selected: (label: string) => `${label}: المختارة`,
    remove: (name: string) => `إزالة ${name}`,
    maxReached: (max: number) => `هذا هو الحد الأقصى (${max}). أزل مجالًا لتختار آخر.`,
    addField: 'أضف مجالًا',
    addAnotherField: 'أضف مجالًا آخر',
    cancel: 'إلغاء',
  },
);
