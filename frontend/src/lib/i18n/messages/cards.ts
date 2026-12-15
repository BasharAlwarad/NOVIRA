import { defineMessages } from '@/lib/i18n';

// The three fact cards shown on the result page, /matches and the family
// plan: language path (lib/language-path.ts), recognition
// (lib/recognition.ts) and career outlook (lib/career-outlook.ts). The data
// files keep their English and their sources; the Arabic for their
// sentences sits here, keyed by the English text or the provider's name,
// and messages.test.ts fails on any entry without Arabic.

const SOURCE_AR = 'المصدر';

export const LANGUAGE_PATH_MESSAGES = defineMessages(
  {
    title: 'Language path',
    ausbildungAsks: 'An Ausbildung visa asks for a German B1 certificate.',
    listingAsks: (language: string, level: string) => `This listing asks for ${language} ${level}.`,
    yours: (language: string, level: string) => `Your ${language} level: ${level}.`,
    noLevel: (language: string) => `You haven't given a ${language} level yet.`,
    university:
      'German-taught programmes usually ask for German B1. English-taught ones ask for strong English instead, which each university sets as an IELTS or TOEFL score.',
    source: 'Source',
    learnGerman: 'Where to learn German in Egypt',
    germanExams: 'Recognised German exams in Egypt',
    englishTests: 'English tests in Egypt',
    footer: (checked: string) =>
      `General information, checked ${checked}. Courses, dates and fees change, so check with the provider. NOVIRA isn't connected to any of them.`,
    freeHelp: 'Official help and scam warning signs',
    german: 'German',
    english: 'English',
  },
  {
    title: 'طريق تعلّم اللغة',
    ausbildungAsks: 'تأشيرة الأوسبيلدونغ تطلب شهادة B1 في اللغة الألمانية.',
    listingAsks: (language: string, level: string) => `هذا الإعلان يطلب ${language} بمستوى ${level}.`,
    yours: (language: string, level: string) => `مستواك في ${language}: ${level}.`,
    noLevel: (language: string) => `لم تذكر مستواك في ${language} بعد.`,
    university:
      'البرامج التي تُدرَّس بالألمانية تطلب عادة مستوى B1 في الألمانية. والبرامج التي تُدرَّس بالإنجليزية تطلب بدلًا من ذلك مستوى قويًا في الإنجليزية، تحدده كل جامعة بدرجة في IELTS أو TOEFL.',
    source: SOURCE_AR,
    learnGerman: 'أين تتعلم الألمانية في مصر',
    germanExams: 'امتحانات ألمانية معترف بها في مصر',
    englishTests: 'امتحانات الإنجليزية في مصر',
    footer: (checked: string) =>
      `معلومات عامة، تمت مراجعتها في ${checked}. الدورات والمواعيد والرسوم تتغير، لذا تأكد من الجهة نفسها. NOVIRA غير مرتبطة بأي منها.`,
    freeHelp: 'المساعدة الرسمية وعلامات التحذير من الاحتيال',
    german: 'الألمانية',
    english: 'الإنجليزية',
  },
);

// Arabic for the casual English scale (levelLabel() keeps those as words).
export const LEVEL_WORDS_AR: Readonly<Record<string, string>> = {
  basic: 'مبتدئ',
  intermediate: 'متوسط',
  advanced: 'متقدم',
  fluent: 'بطلاقة',
};

// "December 2026" and similar check dates.
export const CHECKED_AR: Readonly<Record<string, string>> = {
  'December 2026': 'ديسمبر 2026',
};

// Where and what, per provider name (lib/language-path.ts, lib/recognition.ts).
export const PROVIDERS_AR: Readonly<Record<string, { where?: string; what: string }>> = {
  'Goethe-Institut Kairo': {
    where: 'القاهرة وأونلاين',
    what: 'دورات ألمانية لكل المستويات، واختبار تحديد مستوى مجاني، وامتحانات Goethe-Zertifikat',
  },
  'Goethe-Institut Alexandria': { where: 'الإسكندرية', what: 'دورات ألمانية وامتحانات Goethe-Zertifikat' },
  'GUC German Centre': { where: 'القاهرة', what: 'دورات للكبار من A1 إلى B1، حوالي 150 ساعة لكل مستوى' },
  'MIG Academy (ÖSD centre)': { where: 'القاهرة والإسكندرية', what: 'دورات ألمانية من A1 إلى C2' },
  'Goethe-Zertifikat': { where: 'معهد جوته في القاهرة والإسكندرية', what: 'من A1 إلى C2' },
  'telc (digital)': {
    where: 'جامعة بدر، القاهرة، بإدارة Internationaler Bund',
    what: 'من A2 إلى C1، ومنها امتحان للتمريض (B1-B2 Pflege)',
  },
  ÖSD: { where: 'MIG Academy، القاهرة والإسكندرية', what: 'من A1 إلى C2، ومنها امتحان للتمريض (B2)' },
  'IELTS (British Council)': {
    where: 'القاهرة والإسكندرية',
    what: 'IELTS Academic، وهو الامتحان الذي تطلبه معظم الجامعات',
  },
  'IELTS (IDP)': { where: 'القاهرة والإسكندرية', what: 'IELTS Academic' },
  'TOEFL iBT': { where: 'الجامعة الأمريكية بالقاهرة، التحرير', what: 'TOEFL iBT' },
  'ProRecognition (AHK Egypt)': {
    what: 'استشارات مجانية بموعد مسبق لأصحاب المؤهلات المصرية الذين يريدون العمل في ألمانيا',
  },
  'ZSBA (Federal Employment Agency)': {
    what: 'استشارات للعمالة الماهرة في الخارج: اختيار المهنة والولاية المناسبتين، ومراجعة مستنداتك',
  },
  'Anerkennung in Deutschland': {
    what: 'بوابة الاعتراف الرسمية: كيف تسير الإجراءات، والمدة والتكاليف',
  },
};

export const GERMAN_TIME_NOTE_AR =
  'دورة الاندماج الرسمية في ألمانيا تخطط لحوالي 600 ساعة دراسية للوصول إلى B1 من البداية. المدة الفعلية تعتمد على الدورة وعدد مرات دراستك.';

export const RECOGNITION_MESSAGES = defineMessages(
  {
    title: 'Recognition of your qualification (Anerkennung)',
    intro: (field: string, germanName: string) =>
      `If you already have a qualification in ${field} from Egypt and want to work in it in Germany: this is a regulated profession in Germany (${germanName}), so you need official recognition to work in it.`,
    steps: [
      'Find the matching German profession and the authority responsible for it.',
      'Apply to that authority. You can apply from abroad.',
      'You get a decision: full recognition, a measure to close the differences (an adaptation course or an exam), or a refusal.',
    ],
    timeCost:
      'Once your documents are complete it usually takes 3–4 months, and it can cost several hundred euros. The authority tells you the exact cost. If a measure is needed, there is a residence permit for taking part in it in Germany (§ 16d of the Residence Act). Sources:',
    portal: 'recognition portal',
    nursing:
      "For nursing: if the training isn't found equivalent, you choose between a knowledge exam and an adaptation course of up to 3 years. The licence normally needs German at B2. Another route is the 3-year nursing Ausbildung in Germany. Sources:",
    freeHelpTitle: 'Free help',
    footer: (checked: string) =>
      `General information, checked ${checked}. It isn't an assessment of your qualification: the responsible authority decides. NOVIRA isn't connected to the services above.`,
    freeHelp: 'Official help and scam warning signs',
  },
  {
    title: 'الاعتراف بمؤهلك (Anerkennung)',
    intro: (field: string, germanName: string) =>
      `إذا كان لديك بالفعل مؤهل في ${field} من مصر وتريد العمل به في ألمانيا: هذه مهنة منظَّمة في ألمانيا (${germanName})، لذلك تحتاج إلى اعتراف رسمي للعمل بها.`,
    steps: [
      'ابحث عن المهنة الألمانية المقابلة والجهة المسؤولة عنها.',
      'قدّم طلبك إلى تلك الجهة. يمكنك التقديم من الخارج.',
      'تحصل على قرار: اعتراف كامل، أو إجراء لسد الفروق (دورة تأهيلية أو امتحان)، أو رفض.',
    ],
    timeCost:
      'بعد اكتمال مستنداتك يستغرق الأمر عادة من 3 إلى 4 أشهر، وقد يكلف عدة مئات من اليوروهات. الجهة تخبرك بالتكلفة الدقيقة. وإذا لزم إجراء، فهناك تصريح إقامة للمشاركة فيه داخل ألمانيا (المادة 16d من قانون الإقامة). المصادر:',
    portal: 'بوابة الاعتراف',
    nursing:
      'للتمريض: إذا لم يُعتبر تدريبك معادلًا، تختار بين امتحان معرفي ودورة تأهيلية تصل إلى 3 سنوات. الترخيص يتطلب عادة الألمانية بمستوى B2. وهناك طريق آخر هو أوسبيلدونغ التمريض لمدة 3 سنوات في ألمانيا. المصادر:',
    freeHelpTitle: 'مساعدة مجانية',
    footer: (checked: string) =>
      `معلومات عامة، تمت مراجعتها في ${checked}. هذا ليس تقييمًا لمؤهلك: الجهة المسؤولة هي التي تقرر. NOVIRA غير مرتبطة بالخدمات المذكورة أعلاه.`,
    freeHelp: 'المساعدة الرسمية وعلامات التحذير من الاحتيال',
  },
);

// German profession names that carry an English note.
export const GERMAN_NAME_AR: Readonly<Record<string, string>> = {
  'Medizinische Technologin / Medizinischer Technologe (laboratory, radiology, diagnostics)':
    'Medizinische Technologin / Medizinischer Technologe (المختبر، الأشعة، التشخيص)',
  'Elektrotechnik (Bachelor, also as dual study)': 'Elektrotechnik (بكالوريوس، ويوجد أيضًا كدراسة مزدوجة)',
  'Maschinenbau (Bachelor, also as dual study)': 'Maschinenbau (بكالوريوس، ويوجد أيضًا كدراسة مزدوجة)',
  'Bauingenieurwesen (Bachelor, also as dual study)': 'Bauingenieurwesen (بكالوريوس، ويوجد أيضًا كدراسة مزدوجة)',
};

export const CAREER_MESSAGES = defineMessages(
  {
    title: (field: string) => `Career outlook: ${field}`,
    payTitle: 'Pay during training',
    payIntro: 'Average gross pay per month under collective agreements, 2025:',
    year: (n: number, amount: string) => `Year ${n} ${amount}`,
    payNote:
      'What an employer actually pays can be considerably different, and employers without a collective agreement may pay less. Source:',
    salaryTitle: 'Typical salary after qualifying',
    salary: (amount: string) => `Median gross pay per month, full-time skilled workers in Germany: ${amount}.`,
    outlookTitle: 'Outlook to 2040',
    groupNote: (group: string) => `A projection for the whole group “${group}”, not for one person. Source:`,
    onNovira: 'On NOVIRA now:',
    listings: (n: number) => (n === 1 ? '1 reviewed listing in this field.' : `${n} reviewed listings in this field.`),
    whereToWork: 'Where you can work and next steps after the training:',
    berufenet: 'BERUFENET (Federal Employment Agency)',
    more: (field: string) => `More about ${field} in Germany`,
    footer: (checked: string) =>
      `General information about the occupation, checked ${checked}. It says nothing about your own chances or pay.`,
  },
  {
    title: (field: string) => `آفاق المهنة: ${field}`,
    payTitle: 'الأجر أثناء التدريب',
    payIntro: 'متوسط الأجر الإجمالي الشهري حسب الاتفاقيات الجماعية، 2025:',
    year: (n: number, amount: string) => `السنة ${n}: ${amount}`,
    payNote:
      'ما يدفعه صاحب العمل فعليًا قد يختلف كثيرًا، وأصحاب العمل غير الملتزمين باتفاقية جماعية قد يدفعون أقل. المصدر:',
    salaryTitle: 'الراتب المعتاد بعد التأهل',
    salary: (amount: string) => `الوسيط للأجر الإجمالي الشهري للعمالة الماهرة بدوام كامل في ألمانيا: ${amount}.`,
    outlookTitle: 'التوقعات حتى 2040',
    groupNote: (group: string) => `توقع للمجموعة كلها «${group}»، وليس لشخص بعينه. المصدر:`,
    onNovira: 'على NOVIRA الآن:',
    listings: (n: number) =>
      n === 1 ? 'إعلان واحد تمت مراجعته في هذا المجال.' : `${n} إعلانات تمت مراجعتها في هذا المجال.`,
    whereToWork: 'أين يمكنك العمل والخطوات التالية بعد التدريب:',
    berufenet: 'BERUFENET (الوكالة الاتحادية للتوظيف)',
    more: (field: string) => `المزيد عن ${field} في ألمانيا`,
    footer: (checked: string) =>
      `معلومات عامة عن المهنة، تمت مراجعتها في ${checked}. ولا تتنبأ بوضعك أنت أو بأجرك.`,
  },
);

// Training sentences, pay areas, outlook groups and the outlook sentences
// (lib/career-outlook.ts), keyed by the English text.
export const CAREER_TEXT_AR: Readonly<Record<string, string>> = {
  '3.5 years, dual: paid training at a company plus vocational school':
    '3.5 سنوات، نظام مزدوج: تدريب مدفوع الأجر في شركة مع مدرسة مهنية',
  '3 years, dual: paid training at a company plus vocational school':
    '3 سنوات، نظام مزدوج: تدريب مدفوع الأجر في شركة مع مدرسة مهنية',
  '3 years full-time: paid training with a hospital or care provider plus nursing school':
    '3 سنوات بدوام كامل: تدريب مدفوع الأجر في مستشفى أو جهة رعاية مع مدرسة تمريض',
  'State-regulated today; being replaced by the nationwide 18-month Pflegefachassistenz training':
    'منظَّم حاليًا على مستوى كل ولاية، ويُستبدل بتدريب Pflegefachassistenz الموحّد على مستوى ألمانيا لمدة 18 شهرًا',
  'Industry and trade': 'الصناعة والتجارة',
  'Skilled crafts': 'الحِرف',
  'Public service': 'القطاع العام',
  'Medical practices': 'العيادات الطبية',
  'Nursing (all employers)': 'التمريض (كل أصحاب العمل)',
  'Metal production and processing': 'إنتاج المعادن وتشغيلها',
  'Machinery and vehicle technology': 'تقنية الآلات والمركبات',
  'Mechatronics, energy and electrical occupations': 'مهن الميكاترونيكس والطاقة والكهرباء',
  'Food production and cooking': 'إنتاج الأغذية والطهي',
  'Construction planning, architecture and surveying': 'تخطيط البناء والعمارة والمساحة',
  'Building services and supply technology': 'خدمات المباني وتقنيات الإمداد',
  'IT and communication technology': 'تقنية المعلومات والاتصالات',
  'Transport and logistics (without driving)': 'النقل واللوجستيات (بدون القيادة)',
  'Vehicle drivers': 'سائقو المركبات',
  'Sales occupations': 'مهن البيع',
  'Tourism, hotel and restaurant occupations': 'مهن السياحة والفنادق والمطاعم',
  'Business management and organisation': 'إدارة الأعمال والتنظيم',
  'Medical health occupations': 'المهن الصحية الطبية',
  'Non-medical health occupations, incl. elderly care': 'المهن الصحية غير الطبية، ومنها رعاية المسنين',
  'In 2023, employers in this occupation group needed longer than average to fill a skilled job.':
    'في 2023، احتاج أصحاب العمل في هذه المجموعة المهنية وقتًا أطول من المتوسط لشغل وظيفة لعامل ماهر.',
  'In 2023, employers in this occupation group filled skilled jobs faster than average.':
    'في 2023، شغل أصحاب العمل في هذه المجموعة المهنية وظائف العمالة الماهرة أسرع من المتوسط.',
  'If current trends continue, the official projection expects finding skilled workers here to get harder by 2040.':
    'إذا استمرت الاتجاهات الحالية، يتوقع الإسقاط الرسمي أن يصبح إيجاد عمالة ماهرة هنا أصعب بحلول 2040.',
  'If current trends continue, the official projection expects this to stay about the same until 2040.':
    'إذا استمرت الاتجاهات الحالية، يتوقع الإسقاط الرسمي أن يبقى هذا تقريبًا كما هو حتى 2040.',
  'BIBB, collectively agreed training pay 2025': 'BIBB، أجور التدريب حسب الاتفاقيات الجماعية 2025',
  'BIBB nursing factsheet (Destatis 2025 average)': 'نشرة BIBB عن التمريض (متوسط Destatis لعام 2025)',
  'BIBB/IAB QuBe projection, 8th wave (2024)': 'إسقاط BIBB/IAB QuBe، الموجة الثامنة (2024)',
};

export function cardText(english: string, lang: 'en' | 'ar'): string {
  return lang === 'ar' ? (CAREER_TEXT_AR[english] ?? english) : english;
}
