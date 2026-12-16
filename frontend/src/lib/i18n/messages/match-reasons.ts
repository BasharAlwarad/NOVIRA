import type { Lang } from '@/lib/i18n';
import type { MatchInsight } from '@/lib/contracts/match-activity';

// Arabic for the sentences the backend writes about a match (§1.7 stage D1):
// - the "why this matches" reasons (MatchingService.cs, new MatchFactor(...)),
// - the "shown lower" ranking note (MatchPreferenceRanker.cs),
// - the suggestions card (MatchInsightsService.cs).
// The backend stays English (admin, emails and logs read it); the matches
// page swaps the text at display time, like ENGINE_TEXT_AR on the result
// page. match-reasons.test.ts reads those three backend files and fails when
// a sentence has no Arabic here, so a new backend sentence can't slip through
// in English. Anything unrecognised falls back to the English text.

const LANGUAGE_AR: Readonly<Record<string, string>> = {
  German: 'الألمانية',
  English: 'الإنجليزية',
  'German and English': 'الألمانية والإنجليزية',
};

// Level names as the backend prints the LanguageLevel enum.
const LEVEL_AR: Readonly<Record<string, string>> = {
  Beginner: 'مبتدئ',
  Intermediate: 'متوسط',
  Advanced: 'متقدم',
  C1Plus: 'C1+',
};

const level = (name: string) => LEVEL_AR[name] ?? name;

const MONTHS_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTHS_AR = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];

// "Oct 2027" (C# "MMM yyyy") -> "أكتوبر 2027"
function monthYearAr(text: string): string {
  const [month, year] = text.split(' ');
  const index = MONTHS_EN.indexOf(month);
  return index >= 0 && year ? `${MONTHS_AR[index]} ${year}` : text;
}

const FIXED_FACTORS_AR: Readonly<Record<string, string>> = {
  'Matches your chosen occupation field': 'يطابق مجال المهنة الذي اخترته',
  "In a field you'd like to move into": 'في مجال تودّ الانتقال إليه',
  'Already holds a certified language exam result': 'لديك بالفعل نتيجة امتحان لغة معتمد',
  'A certified language exam result will be needed before applying': 'ستحتاج إلى نتيجة امتحان لغة معتمد قبل التقديم',
  'Your education and work experience level typically fit University or direct employment better than an entry-level Ausbildung':
    'مستوى تعليمك وخبرتك العملية يناسب عادة الجامعة أو العمل المباشر أكثر من أوسبيلدونغ للمبتدئين',
  'Tuition-free': 'بدون رسوم دراسية',
};

const VERIFIED_AR = ' (موثّق من مستنداتك)';

const FACTOR_PATTERNS: readonly [RegExp, (...groups: string[]) => string][] = [
  [
    /^Meets the required (German|English) level \((\w+)\)( — verified)?$/,
    (language, lvl, verified) =>
      `مستواك في ${LANGUAGE_AR[language]} يستوفي المستوى المطلوب (${level(lvl)})${verified ? VERIFIED_AR : ''}`,
  ],
  [
    /^(German|English) level is below what's typically required \((\w+)\) — closeable with study( — verified)?$/,
    (language, lvl, verified) =>
      `مستواك في ${LANGUAGE_AR[language]} أقل مما يُطلب عادة (${level(lvl)})، ويمكن سد الفرق بالدراسة${verified ? VERIFIED_AR : ''}`,
  ],
  [/^Pays €(\d+)\/month, which helps close the financial gap$/, (eur) => `يدفع ${eur} يورو شهريًا، وهذا يساعد على سد الفجوة المالية`],
  [
    /^Starts (\w{3} \d{4}), matching your preferred timeline$/,
    (date) => `يبدأ في ${monthYearAr(date)}، وهذا يناسب الموعد الذي تفضّله`,
  ],
  [
    /^Located in (.+), a major city — matches your location preference$/,
    (location) => `في ${location}، وهي مدينة كبيرة، وهذا يناسب المكان الذي تفضّله`,
  ],
];

const RANKING_PATTERNS: readonly [RegExp, (...groups: string[]) => string][] = [
  [
    /^Shown lower: you've hidden (\d+) matches in (.+) because of their location\.$/,
    (n, state) => `معروضة في مرتبة أدنى: أخفيت ${n} من الفرص في ${state} بسبب مكانها.`,
  ],
  [
    /^Shown lower: it asks for a higher (German and English|German|English) level than your profile shows, and language came up in (\d+) matches you hid or were rejected from\.$/,
    (language, n) =>
      `معروضة في مرتبة أدنى: تطلب مستوى في ${LANGUAGE_AR[language]} أعلى مما في ملفك، واللغة كانت سببًا في ${n} من الفرص التي أخفيتها أو رُفضت فيها.`,
  ],
  [
    /^Shown lower: you've hidden (\d+) matches because of pay or costs, and this one's (tuition|pay) is similar\.$/,
    (n, what) =>
      `معروضة في مرتبة أدنى: أخفيت ${n} من الفرص بسبب الأجر أو التكاليف، و${what === 'tuition' ? 'الرسوم الدراسية' : 'الأجر'} هنا مشابه.`,
  ],
];

function translateWith(text: string, fixed: Readonly<Record<string, string>>, patterns: typeof FACTOR_PATTERNS): string | null {
  if (fixed[text]) return fixed[text];
  for (const [pattern, render] of patterns) {
    const match = pattern.exec(text);
    if (match) return render(...match.slice(1));
  }
  return null;
}

// null = no Arabic (the caller shows the English).
export function matchFactorArabic(label: string): string | null {
  return translateWith(label, FIXED_FACTORS_AR, FACTOR_PATTERNS);
}

export function rankingNoteArabic(note: string): string | null {
  return translateWith(note, {}, RANKING_PATTERNS);
}

export function matchFactorText(label: string, lang: Lang): string {
  return lang === 'ar' ? (matchFactorArabic(label) ?? label) : label;
}

export function rankingNoteText(note: string, lang: Lang): string {
  return lang === 'ar' ? (rankingNoteArabic(note) ?? note) : note;
}

// ---- Suggestions (MatchInsightsService.cs), keyed by the id's prefix ----

const LINK_LABELS_AR: Readonly<Record<string, string>> = {
  'Make it in Germany (official)': 'Make it in Germany (الموقع الرسمي)',
  'Recognition in Germany (official)': 'Recognition in Germany (الموقع الرسمي)',
  'Upload documents': 'رفع المستندات',
  'Request a CV on any of your matches below': 'اطلب سيرة ذاتية لأي فرصة في القائمة أدناه',
  'See Silver — CV & cover letter help': 'الباقة الفضية: مساعدة في السيرة الذاتية وخطاب التقديم',
  'Edit your profile': 'تعديل ملفك',
  'Update your profile': 'تحديث ملفك',
  'Upload a language certificate': 'رفع شهادة لغة',
};

const ofRejections = (n: number) =>
  n === 1 ? 'أحد حالات الرفض التي سجّلتها ذكر' : `${n} من حالات الرفض التي سجّلتها ذكرت`;

type InsightAr = { title: string; body: (n: number, englishBody: string) => string | null };

const INSIGHTS_AR: Readonly<Record<string, InsightAr>> = {
  visa: {
    title: 'أسئلة عن التأشيرة أو الإقامة',
    body: (n) =>
      `${ofRejections(n)} التأشيرة أو الإقامة. لا نستطيع تقديم المشورة في أسئلة التأشيرة أو الإقامة، ` +
      'لكن محاميًا مرخّصًا في الهجرة يمكنه النظر في وضعك. وبوابة Make it in Germany التابعة للحكومة الألمانية ' +
      'فيها معلومات عامة للجميع.',
  },
  documents: {
    title: 'المستندات والمعادلة',
    body: (n) =>
      `${ofRejections(n)} المستندات أو معادلة المؤهلات. بوابة Recognition in Germany الرسمية تشرح خطوة بخطوة ` +
      'كيف تُعادَل المؤهلات الأجنبية. ورفع مستنداتك هنا يتيح لنا أيضًا المطابقة على بيانات موثّقة.',
  },
  cv: {
    title: 'سيرة ذاتية مخصصة لكل طلب',
    body: (n) =>
      `سجّلت ${n} من الطلبات ولا توجد مقابلات بعد. تخصيص السيرة الذاتية لكل طلب نصيحة شائعة: في بيانات البحث عن عمل ` +
      'من Huntr (الربع الثاني 2026، ومعظمها من باحثين عن عمل في الولايات المتحدة)، سُجّلت مقابلات للطلبات ذات السيرة ' +
      'المخصصة بنحو ضعف الطلبات بدونها. هذا ليس وعدًا بنتيجة، لكنه يستحق التجربة.',
  },
  field: {
    title: 'فرص في مجال لا تريده',
    body: (n) =>
      `أخفيت ${n} من الفرص لأنها في مجال غير مناسب. الفرص المناسبة لك تأتي من مجالك الأصلي، ومن ثلاثة مجالات على الأكثر ` +
      'تودّ الانتقال إليها إن أضفتها. اترك مجالك الأصلي كما هو، وأضف المجالات التي تريدها فعلًا تحت ' +
      '"المجالات التي تودّ الانتقال إليها" في ملفك.',
  },
  location: {
    title: 'أين تريد أن تكون',
    body: (n) =>
      `أخفيت ${n} من الفرص بسبب مكانها، لكن ملفك يقول إنك منفتح على أي منطقة أو لم تحدد بعد. إن كنت تفضّل مدينة كبيرة، ` +
      'فتحديد ذلك في ملفك يرفع فرص المدن في قائمتك (ولا يحذف الفرص الأخرى).',
  },
  language: {
    title: 'مستوى اللغة',
    body: (n, englishBody) => {
      const start = `اللغة كانت سببًا في ${n} من الفرص التي أخفيتها أو رُفضت فيها.`;
      if (englishBody.includes('None of your current matches list a higher language requirement')) {
        return (
          `${start} لا توجد فرصة حالية من الفرص المناسبة لك تطلب مستوى لغة أعلى مما في ملفك، ` +
          'لذلك قد يفيد أن تراجع صفحة كل برنامج لمعرفة تفاصيل اللغة.'
        );
      }
      const detail = /(\d+) of your current matches ask for a higher (German|English) level than your profile shows(?: \((\w+\+?)\))?\./.exec(
        englishBody,
      );
      if (!detail) return null;
      const [, count, language, lvl] = detail;
      const languageAr = LANGUAGE_AR[language];
      return (
        `${start} ${count} من الفرص المناسبة لك حاليًا تطلب مستوى في ${languageAr} أعلى مما في ملفك` +
        `${lvl ? ` (${level(lvl)})` : ''}. ` +
        `تحسين مستواك في ${languageAr}، ثم تحديث ملفك أو رفع شهادة عندما تحصل عليها، يجعل هذه الفرص أنسب لك.`
      );
    },
  },
};

export const INSIGHT_PREFIXES = Object.keys(INSIGHTS_AR);
export const INSIGHT_LINK_LABELS = Object.keys(LINK_LABELS_AR);

// The insight in the page's language. An unknown prefix or body pattern
// keeps the whole insight English rather than mixing languages.
export function insightText(insight: MatchInsight, lang: Lang): MatchInsight {
  if (lang === 'en') return insight;
  const [prefix, countText] = insight.id.split(':');
  const ar = INSIGHTS_AR[prefix];
  const n = Number(countText);
  const body = ar && Number.isFinite(n) ? ar.body(n, insight.body) : null;
  if (!ar || body === null) return insight;
  return {
    ...insight,
    title: ar.title,
    body,
    links: insight.links.map((link) => ({ ...link, label: LINK_LABELS_AR[link.label] ?? link.label })),
  };
}
