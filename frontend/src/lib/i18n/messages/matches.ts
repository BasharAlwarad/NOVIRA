import { defineMessages, type Lang } from '@/lib/i18n';
import type { MatchStatus, NotInterestedReason, RejectedReason } from '@/lib/contracts/match-activity';
import type { OpportunityPath } from '@/lib/contracts/opportunities';
import type { Tier3CaseStatus } from '@/lib/contracts/tier3';
import { PASSED_START_NOTE } from '@/lib/start-date';

// The matches page (/matches, /ar/matches) and the components on it
// (§1.7 stage D1). English moved verbatim from app/(en)/matches/page.tsx and
// the components; the reasons behind each line stay in comments there.
//
// Wording (docs/legal/Legal.md §1/§3): how a profile compares with a
// listing's stated requirements, never "you qualify" or a chance; Gold
// "helps you apply". The Arabic never uses فرصتك ("your chance") for a
// match: a match is فرصة, the user's matches are "الفرص المناسبة لك".

const euroEn = (eur: number | string) => `€${eur}`;
const euroAr = (eur: number | string) => `${eur} يورو`;

// Arabic counted nouns: 1 فرصة واحدة, 2 فرصتان, 3–10 plural, 11+ singular.
export function countAr(n: number, forms: { one: string; two: string; few: string; many: string }): string {
  if (n === 1) return forms.one;
  if (n === 2) return forms.two;
  if (n >= 3 && n <= 10) return `${n} ${forms.few}`;
  return `${n} ${forms.many}`;
}

const matchesAr = (n: number) => countAr(n, { one: 'فرصة واحدة', two: 'فرصتان', few: 'فرص', many: 'فرصة' });
const daysAr = (n: number) => countAr(n, { one: 'يوم واحد', two: 'يومان', few: 'أيام', many: 'يومًا' });
const applicationsAr = (n: number) => countAr(n, { one: 'طلب واحد', two: 'طلبين', few: 'طلبات', many: 'طلبًا' });

// Dates: English keeps its old formats; Arabic gets Arabic month names with
// Western digits ("5 أكتوبر 2027"), the site's digit rule.
const AR_LOCALE = 'ar-EG-u-nu-latn';

export function formatMonthYear(dateString: string, lang: Lang): string {
  return new Date(dateString).toLocaleDateString(lang === 'ar' ? AR_LOCALE : 'en-US', {
    month: lang === 'ar' ? 'long' : 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

export function formatFullDate(dateString: string, lang: Lang, englishLocale: 'en-US' | 'en-GB' = 'en-US'): string {
  return new Date(dateString).toLocaleDateString(lang === 'ar' ? AR_LOCALE : englishLocale, {
    day: 'numeric',
    month: lang === 'ar' ? 'long' : 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

// Banners compute dates in the viewer's time zone (no timeZone option), as before.
export function formatLocalDate(date: Date, lang: Lang, withYear: boolean): string {
  return date.toLocaleDateString(lang === 'ar' ? AR_LOCALE : 'en-US', {
    month: lang === 'ar' ? 'long' : 'short',
    day: 'numeric',
    ...(withYear ? { year: 'numeric' as const } : {}),
  });
}

export const MATCHES_MESSAGES = defineMessages(
  {
    title: 'Your matches',
    titleCount: (n: number) => `Your matches: ${n}`,
    infoLabel: 'How matches are determined',
    info:
      'Matched against your profile — self-reported answers, plus anything confirmed from your approved documents. ' +
      'A licensed advisor or our own review can confirm exactly what applies to your situation.',
    loading: 'Loading your matches…',
    notSignedIn: "You're not signed in, or your sign-in link has expired.",
    signIn: 'Sign in',
    loadError: "We couldn't load your matches right now. Please try again shortly.",
    noProfileTitle: "We don't have your profile yet",
    noProfileBody:
      "Matching runs against your assessment answers (occupation field, education, language level, and more) — your account doesn't have any yet, so there's nothing to match against regardless of how many opportunities exist. Take the free assessment to see real matches.",
    takeAssessment: 'Take the assessment',
    myPlan: 'My plan to Germany',
    myPlanText: ': your steps worked back from your start month, and what it costs. Invited to an interview? Read the',
    interviewGuide: 'interview guide',
    or: 'or',
    practise: 'practise in German',
    // Why a profile has no matches at all (2026-12-21, MVP §1.9): facts
    // about our listings and the user's answers, never a judgement of them.
    // Within the user's own field only two things exclude a listing
    // (MatchingService.PassesHardFilters): an education minimum above
    // theirs, or a passed deadline. Language and region only rank.
    noMatchesNoField:
      "Your answers don't include an occupation field yet, so there's nothing to match them against. Add your field to see opportunities.",
    noMatchesNoListings: (field: string) =>
      `We don't have any approved opportunities in ${field} yet. We add new ones every week; when one fits your answers, it appears here and we tell you in your messages.`,
    noMatchesNoneFit: (field: string, n: number) =>
      `We have ${n === 1 ? '1 opportunity' : `${n} opportunities`} in ${field}, but none is open to you right now: ${n === 1 ? 'it asks' : 'they ask'} for a higher level of education, or the application deadline has passed. If your education changes, update your answers and your matches update too.`,
    editAnswers: 'Edit your answers',
    zeroFound: '0 matching opportunities found.',
    noOpenMatches: (path: OpportunityPath) =>
      `No open ${path === 'University' ? 'university' : 'Ausbildung'} matches right now — check back soon as more real opportunities are added.`,
    nothingHere: 'Nothing here yet.',
    show: 'Show',
    // Locked matches (Free)
    unlockThis: 'Unlock to see this match',
    lockedMore: (n: number) => `…and ${n} more locked here.`,
    lockedOne: '1 more match here is locked.',
    lockedMany: (n: number) => `${n} more matches here are locked.`,
    unlockAll: (n: number, eur: number) => `Unlock all ${n} — ${euroEn(eur)}/month →`,
    // Path names (tabs, card eyebrow)
    path: { Ausbildung: 'Ausbildung', University: 'University' },
    // Status filter
    filterGroups: { toLookAt: 'To look at', inProgress: 'In progress', closed: 'Closed', other: 'Other' },
    filters: {
      Open: 'All open',
      New: 'New',
      Undecided: 'Not decided yet',
      Saved: 'Saved',
      Applied: 'Applied — waiting',
      Interview: 'Interview or test',
      Offer: 'Offer / admitted',
      Rejected: 'Rejected',
      NoResponse: 'No response',
      Withdrawn: 'Withdrew or declined',
      CvRequested: 'CV requested',
      Hidden: 'Hidden (not interested)',
      Everything: 'Everything',
    },
    cvSilverOnly: "Requesting a CV is a Silver (Tier 2) feature, so there's nothing to show here yet.",
    upgradeToSilver: 'Upgrade to Silver →',
    // Document nudge
    nudgeTitle: 'Want more accurate matches?',
    nudgeBody:
      "Upload your passport, education certificates, or language proof — once a document's approved, we use the verified details instead of your self-reported answers for better-matched results.",
    uploadDocuments: 'Upload documents',
    // Archived history
    noLongerAvailable: 'No longer available',
    archivedNote:
      'These are no longer live from their original source, but your own activity on them (status / CV requested) is kept.',
    yourStatus: (label: string) => `Your status: ${label}.`,
    appliedOn: (date: string) => ` Applied on ${date}.`,
    cvRequestStatus: (status: string) => ` CV request status: ${status}.`,
    // Card details
    perMonth: (eur: number) => `${euroEn(eur)}/month`,
    tuitionFree: 'Tuition-free',
    tuition: (eur: number) => `Tuition: ${euroEn(eur)}`,
    starts: (date: string) => `Starts ${date}`,
    applyBy: (date: string) => `Apply by ${date}`,
    newBadge: 'New',
    startPassed: (date: string) => `The start date (${date}) has passed.`,
    passedStartNote: PASSED_START_NOTE,
    dualStudy:
      "Dual study: a bachelor's degree with paid training at the company. Like any bachelor's, it needs a school certificate that gives access to university.",
    relatedField: (field: string) => `In a related field: ${field} — not exactly yours.`,
    viewOfficial: 'View official page →',
    // Application help (paid one-off; off unless configured)
    helpOpen: 'Get help applying to this →',
    helpIncluded: (eur: number) => `What's included (${euroEn(eur)}, one-time)`,
    helpBullets: [
      "We check your documents against this program's specific requirements",
      "We review what you're about to submit, before you submit it",
      'Feedback on your CV or motivation letter, if you have one',
    ],
    helpContinue: (eur: number) => `Continue — ${euroEn(eur)}`,
    notNow: 'Not now',
    helpDirect: (provider: string) =>
      `You can also apply directly with ${provider} on your own — this is optional, hands-on help if you'd like a second pair of eyes.`,
    // CV requests (Silver)
    cvStatus: {
      Requested: "CV requested — we'll review your profile and be in touch",
      InReview: 'CV in review',
      Delivered: 'CV delivered — check your messages',
    },
    cvUpsell: 'Want a CV and cover letter tailored to this one?',
    cvUpsellLink: (eur: number) => `Part of Silver — ${euroEn(eur)}/month →`,
    cvRequestFailed: 'Failed to request a CV.',
    cvRequesting: 'Requesting…',
    cvRequest: 'Request a CV for this match',
    // List
    showMore: (shown: number, left: number) => `Show ${shown} more (${left} left)`,
    hiddenCount: (n: number) => `${n} hidden`,
    closedCount: (n: number) => `${n} closed`,
    showHidden: 'Show',
    showAll: 'Show all',
  },
  {
    title: 'الفرص المناسبة لك',
    titleCount: (n: number) => `الفرص المناسبة لك: ${n}`,
    infoLabel: 'كيف نحدد الفرص المناسبة',
    info:
      'تتم المطابقة مع ملفك: الإجابات التي ذكرتها بنفسك، وما تأكد من مستنداتك المعتمدة. ' +
      'مستشار مرخّص أو مراجعتنا يمكن أن يؤكد بالضبط ما ينطبق على وضعك.',
    loading: 'جارٍ تحميل الفرص المناسبة لك…',
    notSignedIn: 'أنت غير مسجّل الدخول، أو انتهت صلاحية رابط الدخول.',
    signIn: 'تسجيل الدخول',
    loadError: 'لم نتمكن من تحميل الفرص المناسبة لك الآن. حاول مرة أخرى بعد قليل.',
    noProfileTitle: 'ليس لدينا ملفك بعد',
    noProfileBody:
      'تتم المطابقة على إجابات التقييم (مجال المهنة والتعليم ومستوى اللغة وغيرها). حسابك ليس فيه إجابات بعد، لذلك لا يوجد ما نطابق عليه مهما كان عدد الفرص المتاحة. أجرِ التقييم المجاني لترى فرصًا حقيقية.',
    takeAssessment: 'ابدأ التقييم',
    myPlan: 'خطتي إلى ألمانيا',
    myPlanText: ': خطواتك محسوبة رجوعًا من شهر البدء، وكم تكلف. تمت دعوتك إلى مقابلة؟ اقرأ',
    interviewGuide: 'دليل المقابلة',
    or: 'أو',
    practise: 'تدرّب بالألمانية',
    noMatchesNoField:
      'لا تتضمن إجاباتك مجالًا مهنيًا بعد، لذلك لا يوجد ما نطابقها معه. أضف مجالك لترى الفرص.',
    noMatchesNoListings: (field: string) =>
      `لا توجد لدينا بعد فرص معتمدة في مجال ${field}. نضيف فرصًا جديدة كل أسبوع، وعندما تناسب إحداها إجاباتك تظهر هنا ونخبرك بها في رسائلك.`,
    noMatchesNoneFit: (field: string, n: number) =>
      `لدينا فرص في مجال ${field} (عددها ${n})، لكن لا تتاح لك أيٌّ منها حاليًا: فهي تتطلب مستوى تعليميًا أعلى، أو انتهى موعد التقديم عليها. إذا تغيّر مستواك التعليمي، فحدّث إجاباتك وستتحدّث فرصك أيضًا.`,
    editAnswers: 'تعديل إجاباتك',
    zeroFound: 'لم نجد أي فرصة مناسبة.',
    noOpenMatches: (path: OpportunityPath) =>
      `لا توجد الآن فرص ${path === 'University' ? 'جامعية' : 'أوسبيلدونغ'} مفتوحة. عد قريبًا، فنحن نضيف فرصًا حقيقية جديدة.`,
    nothingHere: 'لا شيء هنا بعد.',
    show: 'عرض',
    unlockThis: 'افتح الباقة لترى هذه الفرصة',
    lockedMore: (n: number) => `…و${matchesAr(n)} أخرى مقفلة هنا.`,
    lockedOne: 'فرصة أخرى هنا مقفلة.',
    lockedMany: (n: number) => `${matchesAr(n)} أخرى هنا مقفلة.`,
    unlockAll: (n: number, eur: number) => `افتح كل الفرص (${n}) مقابل ${euroAr(eur)} شهريًا ←`,
    path: { Ausbildung: 'أوسبيلدونغ', University: 'جامعة' },
    filterGroups: { toLookAt: 'للاطلاع', inProgress: 'قيد التقدم', closed: 'منتهية', other: 'أخرى' },
    filters: {
      Open: 'كل الفرص المفتوحة',
      New: 'جديدة',
      Undecided: 'لم أقرر بعد',
      Saved: 'محفوظة',
      Applied: 'قدّمت وأنتظر الرد',
      Interview: 'مقابلة أو اختبار',
      Offer: 'عرض أو قبول',
      Rejected: 'مرفوضة',
      NoResponse: 'بدون رد',
      Withdrawn: 'انسحبت أو اعتذرت',
      CvRequested: 'طلبت سيرة ذاتية',
      Hidden: 'مخفية (غير مهتم)',
      Everything: 'الكل',
    },
    cvSilverOnly: 'طلب السيرة الذاتية من مزايا الباقة الفضية، لذلك لا يوجد ما يُعرض هنا بعد.',
    upgradeToSilver: 'الترقية إلى الفضية ←',
    nudgeTitle: 'تريد مطابقة أدق؟',
    nudgeBody:
      'ارفع جواز سفرك أو شهاداتك الدراسية أو إثبات اللغة. بعد اعتماد المستند نستخدم البيانات الموثّقة بدلًا من إجاباتك الذاتية، فتصبح المطابقة أدق.',
    uploadDocuments: 'رفع المستندات',
    noLongerAvailable: 'لم تعد متاحة',
    archivedNote: 'هذه الفرص لم تعد منشورة في مصدرها الأصلي، لكن نشاطك عليها (الحالة وطلب السيرة الذاتية) محفوظ.',
    yourStatus: (label: string) => `حالتك: ${label}.`,
    appliedOn: (date: string) => ` قدّمت في ${date}.`,
    cvRequestStatus: (status: string) => ` حالة طلب السيرة الذاتية: ${status}.`,
    perMonth: (eur: number) => `${euroAr(eur)} شهريًا`,
    tuitionFree: 'بدون رسوم دراسية',
    tuition: (eur: number) => `الرسوم الدراسية: ${euroAr(eur)}`,
    starts: (date: string) => `البدء: ${date}`,
    applyBy: (date: string) => `التقديم حتى ${date}`,
    newBadge: 'جديدة',
    startPassed: (date: string) => `تاريخ البدء (${date}) قد مضى.`,
    passedStartNote: 'قد يكون المكان ما زال متاحًا، أو لموعد بدء لاحق: راجع الإعلان.',
    dualStudy:
      'دراسة مزدوجة: بكالوريوس مع تدريب مدفوع الأجر في الشركة. مثل أي بكالوريوس، تحتاج إلى شهادة مدرسية تسمح بدخول الجامعة.',
    relatedField: (field: string) => `في مجال قريب: ${field}، وليس مجالك بالضبط.`,
    viewOfficial: 'الصفحة الرسمية ←',
    helpOpen: 'احصل على مساعدة في التقديم لهذه الفرصة ←',
    helpIncluded: (eur: number) => `ما الذي يشمله (${euroAr(eur)}، مرة واحدة)`,
    helpBullets: [
      'نراجع مستنداتك مقارنة بشروط هذا البرنامج تحديدًا',
      'نراجع ما ستقدمه قبل أن تقدمه',
      'ملاحظات على سيرتك الذاتية أو خطاب الدافع، إن وُجدا',
    ],
    helpContinue: (eur: number) => `متابعة: ${euroAr(eur)}`,
    notNow: 'ليس الآن',
    helpDirect: (provider: string) =>
      `يمكنك أيضًا التقديم مباشرة لدى ${provider} بنفسك. هذه مساعدة اختيارية إن أردت من يراجع معك.`,
    cvStatus: {
      Requested: 'تم طلب السيرة الذاتية. سنراجع ملفك ونتواصل معك',
      InReview: 'السيرة الذاتية قيد المراجعة',
      Delivered: 'تم تسليم السيرة الذاتية. راجع رسائلك',
    },
    cvUpsell: 'تريد سيرة ذاتية وخطاب تقديم مخصصين لهذه الفرصة؟',
    cvUpsellLink: (eur: number) => `ضمن الباقة الفضية: ${euroAr(eur)} شهريًا ←`,
    cvRequestFailed: 'تعذّر طلب السيرة الذاتية.',
    cvRequesting: 'جارٍ الطلب…',
    cvRequest: 'اطلب سيرة ذاتية لهذه الفرصة',
    showMore: (shown: number, left: number) => `عرض ${shown} أخرى (متبقٍ ${left})`,
    hiddenCount: (n: number) => `مخفية: ${n}`,
    closedCount: (n: number) => `منتهية: ${n}`,
    showHidden: 'عرض',
    showAll: 'عرض الكل',
  },
);

// Match tracking: the status buttons, the funnel and the insight card.
export const MATCH_STATUS_MESSAGES = defineMessages(
  {
    status: {
      Saved: 'Saved',
      NotInterested: 'Not interested',
      Applied: 'Applied — waiting to hear back',
      Interview: 'Invited to an interview or test',
      OfferUniversity: 'Admitted',
      OfferAusbildung: 'Got an offer',
      Offer: 'Offer / admitted',
      Rejected: 'Rejected',
      NoResponse: 'No response',
      Withdrawn: 'Withdrew or declined',
    },
    notInterestedReasons: {
      WrongField: 'Wrong field',
      WrongLocation: 'Wrong location',
      PayOrCost: "Pay or costs don't work",
      LanguageTooHigh: 'Language requirement too high',
      StartDate: "Start date doesn't fit",
      NotMyPath: 'Not the path I want',
      Other: 'Other',
    },
    rejectedReasons: {
      Language: 'Language level',
      DocumentsOrRecognition: 'Documents or recognition',
      Qualifications: 'Qualifications or grades',
      VisaOrResidence: 'Visa or residence',
      PositionFilled: 'Position already filled',
      NoReasonGiven: "They didn't say",
      Other: 'Other',
    },
    saveFailed: 'Failed to save that.',
    undoFailed: 'Failed to undo that.',
    whyNot: 'Why not? (optional)',
    didTheySay: 'Did they say why? (optional)',
    other: 'Other',
    fewWords: 'A few words (optional)',
    save: 'Save',
    saving: 'Saving…',
    skip: 'Skip',
    cancel: 'Cancel',
    undo: 'Undo',
    applied: (date: string) => `Applied ${date}`,
    update: 'Update',
    hiddenNotInterested: 'Hidden — not interested',
    markApplied: '✓ Mark as applied',
    saved: '★ Saved',
    saveStar: '☆ Save',
    notInterested: 'Not interested',
    // Funnel
    progress: 'Your progress',
    basedOnMarked: "Based on what you've marked",
    shown: 'Shown to you',
    appliedStage: 'Applied',
    interviewStage: 'Interview or test',
    offerStage: 'Offer / admitted',
    ofApplications: (n: number, applied: number) => `${n} of ${applied} applications`,
    waiting: 'Waiting to hear back',
    savedCount: 'Saved',
    rejectedCount: 'Rejected',
    noResponseCount: 'No response',
    withdrawnCount: 'Withdrew or declined',
    hiddenCountLabel: 'Hidden',
    // Insights
    suggestions: 'Suggestions for you',
    fromMarked: "From what you've marked",
    dismiss: 'Dismiss',
    dismissLabel: (title: string) => `Dismiss: ${title}`,
  },
  {
    status: {
      Saved: 'محفوظة',
      NotInterested: 'غير مهتم',
      Applied: 'قدّمت وأنتظر الرد',
      Interview: 'تمت دعوتي إلى مقابلة أو اختبار',
      OfferUniversity: 'تم قبولي',
      OfferAusbildung: 'حصلت على عرض',
      Offer: 'عرض أو قبول',
      Rejected: 'مرفوض',
      NoResponse: 'بدون رد',
      Withdrawn: 'انسحبت أو اعتذرت',
    },
    notInterestedReasons: {
      WrongField: 'مجال غير مناسب',
      WrongLocation: 'مكان غير مناسب',
      PayOrCost: 'الأجر أو التكاليف لا تناسبني',
      LanguageTooHigh: 'مستوى اللغة المطلوب مرتفع',
      StartDate: 'تاريخ البدء لا يناسبني',
      NotMyPath: 'ليس المسار الذي أريده',
      Other: 'سبب آخر',
    },
    rejectedReasons: {
      Language: 'مستوى اللغة',
      DocumentsOrRecognition: 'المستندات أو المعادلة',
      Qualifications: 'المؤهلات أو الدرجات',
      VisaOrResidence: 'التأشيرة أو الإقامة',
      PositionFilled: 'تم شغل المكان',
      NoReasonGiven: 'لم يذكروا السبب',
      Other: 'سبب آخر',
    },
    saveFailed: 'تعذّر الحفظ.',
    undoFailed: 'تعذّر التراجع.',
    whyNot: 'لماذا؟ (اختياري)',
    didTheySay: 'هل ذكروا السبب؟ (اختياري)',
    other: 'سبب آخر',
    fewWords: 'بضع كلمات (اختياري)',
    save: 'حفظ',
    saving: 'جارٍ الحفظ…',
    skip: 'تخطٍّ',
    cancel: 'إلغاء',
    undo: 'تراجع',
    applied: (date: string) => `قدّمت في ${date}`,
    update: 'تحديث',
    hiddenNotInterested: 'مخفية: غير مهتم',
    markApplied: '✓ قدّمت على هذه الفرصة',
    saved: '★ محفوظة',
    saveStar: '☆ حفظ',
    notInterested: 'غير مهتم',
    progress: 'تقدّمك',
    basedOnMarked: 'حسب ما سجّلته',
    shown: 'عُرضت عليك',
    appliedStage: 'قدّمت',
    interviewStage: 'مقابلة أو اختبار',
    offerStage: 'عرض أو قبول',
    ofApplications: (n: number, applied: number) => `${n} من ${applicationsAr(applied)}`,
    waiting: 'في انتظار الرد',
    savedCount: 'محفوظة',
    rejectedCount: 'مرفوضة',
    noResponseCount: 'بدون رد',
    withdrawnCount: 'انسحبت أو اعتذرت',
    hiddenCountLabel: 'مخفية',
    suggestions: 'اقتراحات لك',
    fromMarked: 'مما سجّلته',
    dismiss: 'إخفاء',
    dismissLabel: (title: string) => `إخفاء: ${title}`,
  },
);

export function matchStatusText(status: MatchStatus, path: OpportunityPath | null, lang: Lang): string {
  const s = MATCH_STATUS_MESSAGES[lang].status;
  if (status === 'Offer') {
    return path === 'University' ? s.OfferUniversity : path === 'Ausbildung' ? s.OfferAusbildung : s.Offer;
  }
  return s[status];
}

export function notInterestedReasons(lang: Lang): Record<NotInterestedReason, string> {
  return MATCH_STATUS_MESSAGES[lang].notInterestedReasons;
}

export function rejectedReasons(lang: Lang): Record<RejectedReason, string> {
  return MATCH_STATUS_MESSAGES[lang].rejectedReasons;
}

// Banners above the list: paid access ending, the free trial, upgrades,
// the map and a Gold request's status.
export const MATCH_BANNER_MESSAGES = defineMessages(
  {
    renew: (eur: number) => `Renew — ${euroEn(eur)}/month`,
    expired: (tier: string) => `Your ${tier} access has expired — renew to keep your benefits.`,
    endsOn: (tier: string, date: string, days: number) =>
      `${tier} access ends on ${date} (${days} day${days === 1 ? '' : 's'} left). Renewing now adds a month after that — you won't lose any days.`,
    trialLeft: (days: number, date: string) => `Bronze free trial: ${days} day${days === 1 ? '' : 's'} left (until ${date})`,
    trialOpenMatches: 'All your matches are open. ',
    trialOpenAccount: 'All your matches are open on the matches page. ',
    trialNoCard: 'No card needed; the trial ends by itself. Matches you save or apply to stay visible after it ends.',
    trialNewOne: '1 new match since your free trial ended.',
    trialNewMany: (n: number) => `${n} new matches since your free trial ended.`,
    trialKept: 'Matches you saved or applied to are still here.',
    trialSeeAll: (eur: number) => `See them all — ${euroEn(eur)}/month`,
    upgradeTitle: 'Upgrade options',
    perMonthSummary: (list: string) => `${list} per month`,
    bronzeFrom: (eur: number) => `Bronze ${euroEn(eur)}`,
    silverFrom: (eur: number) => `Silver ${euroEn(eur)}`,
    goldFrom: (eur: number) => `Gold from ${euroEn(eur)}`,
    goldOnRequestSummary: 'Gold on request',
    allMatchesBullet: (n: number) => `All ${n} matches for your profile`,
    goldFromPrice: (eur: number) => `from ${euroEn(eur)}/month`,
    mapTitle: 'Where your matches are',
    mapDescription: 'The number in each marker is how many opportunities are in that state.',
    // Matches page layout study (2026-12-22): the map opens closed; this
    // line gives the same numbers as text (also for screen readers).
    mapSummary: (states: string, more: number) =>
      `${states}${more > 0 ? ` · ${more} more ${more === 1 ? 'state' : 'states'}` : ''} — show the map`,
    mapCount: (state: string, n: number) => `${state}: ${n} ${n === 1 ? 'match' : 'matches'}`,
  },
  {
    renew: (eur: number) => `تجديد: ${euroAr(eur)} شهريًا`,
    expired: (tier: string) => `انتهى اشتراكك في الباقة ${tier}. جدّده لتحتفظ بمزاياك.`,
    endsOn: (tier: string, date: string, days: number) =>
      `ينتهي اشتراكك في الباقة ${tier} في ${date} (متبقٍ ${daysAr(days)}). التجديد الآن يضيف شهرًا بعد ذلك، فلن تخسر أي يوم.`,
    trialLeft: (days: number, date: string) => `التجربة المجانية للباقة البرونزية: متبقٍ ${daysAr(days)} (حتى ${date})`,
    trialOpenMatches: 'كل الفرص المناسبة لك مفتوحة. ',
    trialOpenAccount: 'كل الفرص المناسبة لك مفتوحة في صفحة الفرص. ',
    trialNoCard: 'لا تحتاج إلى بطاقة، والتجربة تنتهي وحدها. الفرص التي تحفظها أو تقدّم عليها تبقى ظاهرة بعد انتهائها.',
    trialNewOne: 'فرصة جديدة واحدة منذ انتهاء تجربتك المجانية.',
    trialNewMany: (n: number) => `${matchesAr(n)} جديدة منذ انتهاء تجربتك المجانية.`,
    trialKept: 'الفرص التي حفظتها أو قدّمت عليها ما زالت هنا.',
    trialSeeAll: (eur: number) => `اعرضها كلها: ${euroAr(eur)} شهريًا`,
    upgradeTitle: 'خيارات الترقية',
    perMonthSummary: (list: string) => `${list} شهريًا`,
    bronzeFrom: (eur: number) => `البرونزية ${euroAr(eur)}`,
    silverFrom: (eur: number) => `الفضية ${euroAr(eur)}`,
    goldFrom: (eur: number) => `الذهبية من ${euroAr(eur)}`,
    goldOnRequestSummary: 'الذهبية عند الطلب',
    allMatchesBullet: (n: number) => `كل الفرص المناسبة لملفك (${n})`,
    goldFromPrice: (eur: number) => `من ${euroAr(eur)} شهريًا`,
    mapTitle: 'أين توجد فرصك',
    mapDescription: 'الرقم في كل علامة هو عدد الفرص في تلك الولاية.',
    mapSummary: (states: string, more: number) =>
      `${states}${more > 0 ? ` · ولايات أخرى: ${more}` : ''}، اعرض الخريطة`,
    mapCount: (state: string, n: number) => `${state}: ${matchesAr(n)}`,
  },
);

// A Gold request's status (Tier3RequestCard). The signing and payment steps
// stay English for now: paid Gold is not open at launch (MVP plan), and the
// agreement itself is an English document.
export const TIER3_STATUS_MESSAGES = defineMessages(
  {
    Requested: "We've received your request — we'll reach out here to schedule a conversation.",
    ConsultationScheduled: 'Your consultation is scheduled — check your messages for details.',
    AgreementSigned: "Your agreement is signed — we're getting started.",
    ActiveSearch: "We're actively working on your case.",
    ApplicationSubmitted: 'Your application has been submitted.',
    Secured: 'An opportunity has been secured — check your messages for next steps.',
    Complete: 'Your case is complete.',
    Refunded: "This case was refunded. Message us if you'd like to talk about restarting.",
  } satisfies Record<Tier3CaseStatus, string>,
  {
    Requested: 'استلمنا طلبك. سنتواصل معك هنا لترتيب محادثة.',
    ConsultationScheduled: 'تم تحديد موعد الاستشارة. راجع رسائلك للتفاصيل.',
    AgreementSigned: 'تم توقيع الاتفاق، ونحن نبدأ العمل.',
    ActiveSearch: 'نعمل الآن على ملفك.',
    ApplicationSubmitted: 'تم تقديم طلبك.',
    Secured: 'تم الحصول على مكان. راجع رسائلك لمعرفة الخطوات التالية.',
    Complete: 'اكتمل ملفك.',
    Refunded: 'تم رد المبلغ لهذا الملف. راسلنا إن أردت الحديث عن البدء من جديد.',
  },
);

// The reason a profile has no matches at all (MVP §1.9): no field in the
// answers, no approved listings in the field, or listings that don't fit
// the other answers. `fieldName` is already in the page's language.
export function noMatchesReason(
  fieldName: string | null,
  fieldListingCount: number | null,
  lang: Lang,
): string {
  const m = MATCHES_MESSAGES[lang];
  if (!fieldName || fieldListingCount === null) return m.noMatchesNoField;
  return fieldListingCount === 0 ? m.noMatchesNoListings(fieldName) : m.noMatchesNoneFit(fieldName, fieldListingCount);
}

// German federal states in Arabic, for the map summary and markers (keys as
// in german-state-coordinates.ts and the backend's stateBreakdown).
export const GERMAN_STATE_NAMES_AR: Readonly<Record<string, string>> = {
  'Baden-Württemberg': 'بادن-فورتمبيرغ',
  Bavaria: 'بافاريا',
  Berlin: 'برلين',
  Brandenburg: 'براندنبورغ',
  Bremen: 'بريمن',
  Hamburg: 'هامبورغ',
  Hesse: 'هيسن',
  'Lower Saxony': 'ساكسونيا السفلى',
  'Mecklenburg-Vorpommern': 'مكلنبورغ-فوربومرن',
  'North Rhine-Westphalia': 'شمال الراين-وستفاليا',
  'Rhineland-Palatinate': 'راينلاند-بفالز',
  Saarland: 'زارلاند',
  Saxony: 'ساكسونيا',
  'Saxony-Anhalt': 'ساكسونيا-أنهالت',
  'Schleswig-Holstein': 'شليسفيغ-هولشتاين',
  Thuringia: 'تورينغن',
};

export function stateName(state: string, lang: Lang): string {
  return lang === 'ar' ? (GERMAN_STATE_NAMES_AR[state] ?? state) : state;
}

// "Bavaria 3 · Berlin 2 · Hesse 1 · 2 more states — show the map": the
// states with the most matches first, at most `shown` of them.
export function mapSummary(breakdown: { state: string; count: number }[], lang: Lang, shown = 3): string {
  const sorted = [...breakdown].sort((a, b) => b.count - a.count || a.state.localeCompare(b.state));
  const top = sorted.slice(0, shown).map((entry) => `${stateName(entry.state, lang)} ${entry.count}`);
  return MATCH_BANNER_MESSAGES[lang].mapSummary(top.join(' · '), Math.max(0, sorted.length - shown));
}
