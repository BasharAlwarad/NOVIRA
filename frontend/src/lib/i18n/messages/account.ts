import { defineMessages, type Lang } from '@/lib/i18n';
import type { EffectiveTier } from '@/lib/contracts/account';
import { PLANS_MESSAGES } from '@/lib/i18n/messages/plans';
import type { DocumentReviewStatus, DocumentType } from '@/lib/contracts/documents';
import type { IntakeStatus } from '@/lib/contracts/intake';

// The account area (/account and its tabs, /ar/account…) in Arabic (§1.7
// stage D2). English moved verbatim from app/(en)/account/*, the account
// components, messages-panel.tsx and cv-download.tsx; the reasons behind
// each line stay in comments there.
//
// Wording (docs/legal/Legal.md §1–§3): documents are checked by an AI and a
// person, never "approved for a visa"; plans describe what is included,
// Gold "helps you apply"; no outcome promised. Text written by the team
// (messages, review notes) and by the user stays as written.

// Plan names as the account area shows them (Free, Bronze, Silver, Gold).
export function planName(tier: EffectiveTier, lang: Lang): string {
  const labels = PLANS_MESSAGES[lang].tierLabel;
  return { Free: labels.free, Tier1: labels.bronze, Tier2: labels.silver, Tier3: labels.gold }[tier];
}

const euroEn = (eur: number | string) => `€${eur}`;
const euroAr = (eur: number | string) => `${eur} يورو`;

export const ACCOUNT_MESSAGES = defineMessages(
  {
    title: 'Your account',
    upgrade: 'Upgrade →',
    loading: 'Loading…',
    notSignedIn: "You're not signed in, or your sign-in link has expired.",
    signIn: 'Sign in',
    loadError: "We couldn't load your account right now. Please try again shortly.",
    tabs: { profile: 'Profile', documents: 'Documents', messages: 'Messages', plan: 'Plan & settings' },
    tabsLabel: 'Account sections',
    docsNeedLook: (n: number) => `${n} document${n === 1 ? '' : 's'} need another look`,
    newMessage: 'New message',
    deletionTitle: 'Account scheduled for deletion',
    deletionBody: 'Your account will be permanently deleted on',
    changedMind: 'Changed your mind?',
    settingsTitle: 'Account settings',
    deleteIntro: 'Permanently delete your account and everything in it. The next page explains what happens, and nothing is deleted until you confirm by email.',
    deleteLink: 'Delete account',
    cancelling: 'Cancelling…',
    cancelDeletion: 'Cancel deletion, keep my account',
    cancelFailed: 'Failed to cancel — try again.',
    // Profile tab
    welcomeTitle: 'Welcome to NOVIRA',
    welcomeBody:
      "You don't have a profile yet — that's fine, you can start uploading documents right away on the Documents tab. For matched opportunities tailored to your situation, take the free assessment whenever you're ready.",
    takeAssessment: 'Take the assessment',
    profileUpdated: 'Profile updated.',
    paymentVerifyFailed: 'Could not verify your payment.',
    successFeeConfirmed: 'Success fee payment confirmed — your case is complete.',
    checkout: (kind: 'already' | 'renewed' | 'new', plan: string, until: string | null, isGold: boolean) => {
      const status = !until
        ? 'is active'
        : isGold
          ? `is active — your next monthly fee is due on ${until}`
          : `is active until ${until}`;
      if (kind === 'already') return `This payment has already been confirmed. Your ${plan} plan ${status}.`;
      if (kind === 'renewed') return `Payment confirmed — your ${plan} plan has been renewed and ${status.replace(/^is /, 'is now ')}.`;
      return `Payment confirmed — welcome to ${plan}. Your plan ${status}.`;
    },
    // Plan tab
    planSummary: {
      Free: 'One match unlocked, the rest previewed.',
      Tier1: 'Every match for your profile, each checked against its stated requirements.',
      Tier2: 'Everything in Bronze, plus CVs & cover letters and direct team messaging.',
      Tier3: 'Full application help, under your signed agreement.',
    },
    yourPlan: (name: string) => `Your plan: ${name}`,
    accessUntil: (date: string) => `Access runs until ${date} — not auto-renewing.`,
    comparePlans: 'Compare all plans',
    // Payments
    paymentsTitle: 'Payments',
    paymentsLoadFailed: 'Could not load your payments.',
    invoiceUnavailable:
      'We couldn’t open that invoice right now. Please try again in a moment, or message us if it keeps happening.',
    goldSuccessFee: 'Gold — success fee',
    goldMonthly: 'Gold — monthly fee',
    oneMonth: (plan: string) => `${plan} — one month`,
    amount: (eur: number) => euroEn(eur.toLocaleString('en-US')),
    refunded: '· Refunded',
    invoice: 'Invoice ↗',
    noInvoice: 'No invoice',
    invoiceNote:
      'Invoices are issued by Stripe, our payment provider, and open in a new tab. Payments made before 4 December 2026 have no invoice — message us if you need one.',
  },
  {
    title: 'حسابك',
    upgrade: 'ترقية ←',
    loading: 'جارٍ التحميل…',
    notSignedIn: 'أنت غير مسجّل الدخول، أو انتهت صلاحية رابط الدخول.',
    signIn: 'تسجيل الدخول',
    loadError: 'لم نتمكن من تحميل حسابك الآن. حاول مرة أخرى بعد قليل.',
    tabs: { profile: 'الملف', documents: 'المستندات', messages: 'الرسائل', plan: 'الباقة والإعدادات' },
    tabsLabel: 'أقسام الحساب',
    docsNeedLook: (n: number) => (n === 1 ? 'مستند يحتاج إلى مراجعة أخرى' : `${n} مستندات تحتاج إلى مراجعة أخرى`),
    newMessage: 'رسالة جديدة',
    deletionTitle: 'الحساب مجدول للحذف',
    deletionBody: 'سيُحذف حسابك نهائيًا في',
    changedMind: 'غيّرت رأيك؟',
    settingsTitle: 'إعدادات الحساب',
    deleteIntro: 'احذف حسابك وكل ما فيه نهائيًا. توضّح الصفحة التالية ما سيحدث، ولن يُحذف شيء قبل أن تؤكّد عبر البريد الإلكتروني.',
    deleteLink: 'حذف الحساب',
    cancelling: 'جارٍ الإلغاء…',
    cancelDeletion: 'إلغاء الحذف والاحتفاظ بحسابي',
    cancelFailed: 'تعذّر الإلغاء. حاول مرة أخرى.',
    welcomeTitle: 'مرحبًا بك في NOVIRA',
    welcomeBody:
      'ليس لديك ملف بعد، ولا مشكلة في ذلك: يمكنك البدء برفع المستندات من تبويب المستندات. وللحصول على فرص مناسبة لوضعك، أجرِ التقييم المجاني متى أردت.',
    takeAssessment: 'ابدأ التقييم',
    profileUpdated: 'تم تحديث الملف.',
    paymentVerifyFailed: 'تعذّر التحقق من الدفع.',
    successFeeConfirmed: 'تم تأكيد دفع رسوم النجاح، واكتمل ملفك.',
    checkout: (kind: 'already' | 'renewed' | 'new', plan: string, until: string | null, isGold: boolean) => {
      const status = !until
        ? 'مفعّلة'
        : isGold
          ? `مفعّلة، والرسوم الشهرية التالية مستحقة في ${until}`
          : `مفعّلة حتى ${until}`;
      if (kind === 'already') return `تم تأكيد هذا الدفع من قبل. باقة ${plan} ${status}.`;
      if (kind === 'renewed') return `تم تأكيد الدفع وتجديد باقة ${plan}، وهي الآن ${status}.`;
      return `تم تأكيد الدفع. مرحبًا بك في باقة ${plan}، وهي ${status}.`;
    },
    planSummary: {
      Free: 'فرصة واحدة مفتوحة، والباقي معروض بشكل مختصر.',
      Tier1: 'كل الفرص المناسبة لملفك، كل فرصة مقارنة بشروطها المعلنة.',
      Tier2: 'كل ما في البرونزية، مع السيرة الذاتية وخطابات التقديم ومراسلة الفريق مباشرة.',
      Tier3: 'مساعدة كاملة في التقديم، بموجب الاتفاق الذي وقّعته.',
    },
    yourPlan: (name: string) => `باقتك: ${name}`,
    accessUntil: (date: string) => `الاشتراك ساري حتى ${date}، ولا يتجدد تلقائيًا.`,
    comparePlans: 'قارن كل الباقات',
    paymentsTitle: 'المدفوعات',
    paymentsLoadFailed: 'تعذّر تحميل مدفوعاتك.',
    invoiceUnavailable: 'لم نتمكن من فتح هذه الفاتورة الآن. حاول مرة أخرى بعد قليل، أو راسلنا إن تكرر ذلك.',
    goldSuccessFee: 'الذهبية: رسوم النجاح',
    goldMonthly: 'الذهبية: الرسوم الشهرية',
    oneMonth: (plan: string) => `${plan}: شهر واحد`,
    amount: (eur: number) => euroAr(eur.toLocaleString('en-US')),
    refunded: '· تم رد المبلغ',
    invoice: 'الفاتورة ↗',
    noInvoice: 'بدون فاتورة',
    invoiceNote:
      'الفواتير تصدر من Stripe، مزود الدفع لدينا، وتفتح في تبويب جديد. المدفوعات قبل 4 ديسمبر 2026 ليس لها فاتورة، فراسلنا إن احتجت إلى واحدة.',
  },
);

export const DOCUMENTS_MESSAGES = defineMessages(
  {
    title: 'Your documents',
    intro:
      'Self-reported, not yet verified — an AI identifies the document and does a first pass, then a person on our team makes the final call. Add documents one at a time. JPEG, PNG, or PDF, up to 10MB.',
    typeUnknown: 'Type not yet determined',
    types: {
      Passport: 'Passport',
      EducationCertificate: 'Education Certificate',
      LanguageCertificate: 'Language Certificate',
      Other: 'Other',
    } satisfies Record<DocumentType, string>,
    status: {
      PendingReview: 'Under review',
      Approved: 'Approved',
      Denied: 'Needs another look',
      FlaggedRed: 'Needs attention',
    } satisfies Record<DocumentReviewStatus, string>,
    previewUnavailable: 'Preview unavailable.',
    waiting: [
      'Uploading your file…',
      'Our AI is reading your document…',
      'Checking the details…',
      'Almost done — this can take up to a minute.',
    ],
    stayOnPage: 'You can stay on this page — no need to upload again.',
    elapsed: (seconds: number) => `(${seconds}s)`,
    correcting: 'Uploading a corrected version of',
    cancel: 'Cancel',
    namePlaceholder: 'Name this document (e.g. My passport)',
    nameLabel: 'Document name',
    fileLabel: 'Document file (JPEG, PNG or PDF)',
    uploading: 'Uploading…',
    upload: 'Upload document',
    uploadedCorrected: "Corrected version uploaded — it's being reviewed now.",
    uploaded: "Uploaded — it's being reviewed now.",
    uploadFailed: 'Upload failed — try again.',
    none: 'No documents uploaded yet.',
    replaced: 'Replaced by a newer upload',
    openPdf: 'Open PDF',
    uploadCorrected: 'Upload a corrected version',
  },
  {
    title: 'مستنداتك',
    intro:
      'ما ترفعه يبقى غير موثّق حتى تتم مراجعته: يتعرف الذكاء الاصطناعي على نوع المستند ويجري فحصًا أوليًا، ثم يتخذ شخص من فريقنا القرار النهائي. أضف المستندات واحدًا تلو الآخر. JPEG أو PNG أو PDF، حتى 10 ميغابايت.',
    typeUnknown: 'لم يُحدد النوع بعد',
    types: {
      Passport: 'جواز سفر',
      EducationCertificate: 'شهادة دراسية',
      LanguageCertificate: 'شهادة لغة',
      Other: 'مستند آخر',
    },
    status: {
      PendingReview: 'قيد المراجعة',
      Approved: 'تمت الموافقة',
      Denied: 'يحتاج إلى مراجعة أخرى',
      FlaggedRed: 'يحتاج إلى انتباه',
    },
    previewUnavailable: 'المعاينة غير متاحة.',
    waiting: [
      'جارٍ رفع الملف…',
      'الذكاء الاصطناعي يقرأ المستند…',
      'جارٍ فحص التفاصيل…',
      'اقتربنا من الانتهاء، وقد يستغرق ذلك حتى دقيقة.',
    ],
    stayOnPage: 'يمكنك البقاء في هذه الصفحة، ولا حاجة إلى الرفع مرة أخرى.',
    elapsed: (seconds: number) => `(${seconds} ث)`,
    correcting: 'ترفع نسخة مصححة من',
    cancel: 'إلغاء',
    namePlaceholder: 'سمِّ هذا المستند (مثلًا: جواز سفري)',
    nameLabel: 'اسم المستند',
    fileLabel: 'ملف المستند (JPEG أو PNG أو PDF)',
    uploading: 'جارٍ الرفع…',
    upload: 'رفع المستند',
    uploadedCorrected: 'تم رفع النسخة المصححة، وهي قيد المراجعة الآن.',
    uploaded: 'تم الرفع، والمستند قيد المراجعة الآن.',
    uploadFailed: 'تعذّر الرفع. حاول مرة أخرى.',
    none: 'لم ترفع أي مستند بعد.',
    replaced: 'استُبدل برفع أحدث',
    openPdf: 'فتح ملف PDF',
    uploadCorrected: 'رفع نسخة مصححة',
  },
);

export const MESSAGES_PANEL_MESSAGES = defineMessages(
  {
    title: 'Messages',
    liveChat: 'Live chat with our team — replies arrive instantly.',
    updates: 'Updates from our team — document decisions and anything else we send you land here.',
    close: 'Close',
    loading: 'Loading…',
    none: 'No messages yet.',
    unread: 'Unread',
    you: 'You',
    download: (fileName: string | null) => `⬇ Download${fileName ? ` ${fileName}` : ''}`,
    placeholder: 'Type a message…',
    send: 'Send',
    sendFailed: 'Failed to send — try again.',
    locked:
      "Sending messages is part of Tier 2 and above — you'll still receive messages and updates from our team here.",
    // Shown on the Arabic page only: the team's messages are written in English for now.
    englishNote: '',
  },
  {
    title: 'الرسائل',
    liveChat: 'محادثة مباشرة مع فريقنا، والردود تصل فورًا.',
    updates: 'تحديثات من فريقنا: قرارات المستندات وكل ما نرسله إليك يصل هنا.',
    close: 'إغلاق',
    loading: 'جارٍ التحميل…',
    none: 'لا توجد رسائل بعد.',
    unread: 'غير مقروءة',
    you: 'أنت',
    download: (fileName: string | null) => `⬇ تنزيل${fileName ? ` ${fileName}` : ''}`,
    placeholder: 'اكتب رسالة…',
    send: 'إرسال',
    sendFailed: 'تعذّر الإرسال. حاول مرة أخرى.',
    locked: 'إرسال الرسائل متاح من الباقة الفضية فما فوق، وستظل تستلم هنا رسائل فريقنا وتحديثاته.',
    englishNote: 'الرسائل التلقائية من فريقنا بالإنجليزية حاليًا. يمكنك الكتابة إلينا بالعربية.',
  },
);

export const CV_DOWNLOAD_MESSAGES = defineMessages(
  {
    title: 'Your CV',
    intro:
      'A basic CV as a PDF, built from your saved profile in the German CV layout. Free on every plan. Edit your profile above and download it again any time.',
    creating: 'Creating…',
    download: 'Download my CV (PDF)',
    saveFirst: 'Save your changes first — the CV uses your saved profile.',
    failed: 'Your CV could not be created. Please try again.',
    connection: 'Your CV could not be created. Please check your connection and try again.',
  },
  {
    title: 'سيرتك الذاتية',
    intro:
      'سيرة ذاتية أساسية بصيغة PDF، مبنية من ملفك المحفوظ بالشكل المعتاد في ألمانيا. مجانية في كل الباقات. عدّل ملفك أعلاه ونزّلها من جديد متى شئت.',
    creating: 'جارٍ الإنشاء…',
    download: 'تنزيل سيرتي الذاتية (PDF)',
    saveFirst: 'احفظ تغييراتك أولًا، فالسيرة الذاتية تُبنى من ملفك المحفوظ.',
    failed: 'تعذّر إنشاء سيرتك الذاتية. حاول مرة أخرى.',
    connection: 'تعذّر إنشاء سيرتك الذاتية. تحقق من اتصالك وحاول مرة أخرى.',
  },
);

// The profile editor (editable-profile-section.tsx). The matching questions
// themselves come from localizedQuestionDefinitions() (stage B).
export const PROFILE_MESSAGES = defineMessages(
  {
    change: 'Change',
    changeLabel: (label: string) => `Change ${label.toLowerCase()}`,
    keep: (label: string) => `Keep ${label}`,
    select: 'Select…',
    confirmedAs: (label: string) => `Confirmed as ${label} from a document`,
    divergesMessages: (label: string) =>
      `An approved document confirmed "${label}" — matching still uses that, not what you just entered here. If this is a deliberate change (a different path you're now pursuing), let us know via Messages so we can take a look.`,
    divergesNewDocument: (label: string) =>
      `An approved document confirmed "${label}" — matching still uses that, not what you just entered here. If you've genuinely improved since (e.g. a new certificate or a finished qualification), upload the updated document and we'll update this once it's approved.`,
    divergesReference: (label: string) =>
      `An approved document confirmed "${label}" — this doesn't affect matching, just shown for reference. If it's changed since (e.g. a renewed passport), upload the updated document to keep this current.`,
    certifiedProofLabel: 'certified language proof',
    certifiedConfirmed: 'Confirmed by an approved language certificate document.',
    certifiedUnconfirmed:
      "You've marked this as certified, but no approved language certificate document confirms it yet — upload one (e.g. Goethe-Zertifikat, telc, IELTS, TOEFL) to confirm this.",
    intakeStatus: {
      NotStarted: 'Not started',
      InProgress: 'In progress',
      Submitted: 'Submitted for review',
    } satisfies Record<IntakeStatus, string>,
    // Experience and education cards
    rolePlaceholder: 'Role / position (or internship, part-time job, school project)',
    employerPlaceholder: 'Employer / organization',
    locationPlaceholder: 'Location (optional)',
    startMonthPlaceholder: 'Start (e.g. Sep 2023)',
    endPlaceholder: 'End (blank = present)',
    whatDidYouDo: 'What did you do — a few short lines',
    bulletPlaceholder: 'e.g. Assisted with patient care under supervision',
    remove: 'Remove',
    addLine: '+ Add a line',
    removeEntry: 'Remove this entry',
    institutionPlaceholder: 'Institution (school, university, training provider)',
    qualificationPlaceholder: "Qualification (e.g. Thanaweya Amma, Bachelor's)",
    fieldOfStudyPlaceholder: 'Field of study (optional)',
    cityPlaceholder: 'City (optional)',
    startYearPlaceholder: 'Start (e.g. 2021)',
    gradePlaceholder: 'Grade (optional — only if it helps your case)',
    // Photo
    photoTitle: 'Photo',
    photoIntro:
      "Entirely optional. A photo is customary on a German CV but never required — employers legally can't demand one. Include it only if you're comfortable doing so.",
    photoAlt: 'Your CV photo',
    photoFileLabel: 'CV photo (JPEG or PNG)',
    working: 'Working…',
    replacePhoto: 'Replace photo',
    uploadPhoto: 'Upload photo',
    uploadFailed: 'Upload failed.',
    removePhotoFailed: 'Failed to remove photo.',
    // Editor
    alreadyGenerated:
      "You've already generated a summary for your current profile — update your profile or CV details, or get a new document approved, then try again.",
    generateFailed: 'Failed to generate — try again.',
    cvUpdateRequired:
      "Your profile changed, but your CV hasn't — update at least one of summary, experience, education, skills, or hobbies below, then save.",
    upToDate: 'Your matches are already up to date.',
    saveFailed: 'Failed to save — try again.',
    submitted: "Submitted — we'll be in touch once we've reviewed it.",
    submitFailed: 'Failed to submit — try again.',
    loadingProfile: 'Loading your profile…',
    loadError: "We couldn't load this right now. Please try again shortly.",
    saving: 'Saving…',
    savedOk: 'Saved successfully',
    failedToSave: 'Failed to save',
    cantSaveYet: "Can't save yet",
    saveChanges: 'Save changes',
    matchingProfile: 'Matching profile',
    matchingProfileIntro: 'Used to find your matches. Editable here regardless of anything a document has already confirmed.',
    // The step-by-step editor (/assessment/edit); linked from here since 2026-12-21.
    stepByStep: 'Or go through the questions again, step by step',
    cvStatus: (status: string) => `CV status: ${status}`,
    age: 'Age',
    verified: '✓ Verified',
    ageFromDob: 'Calculated from your verified date of birth.',
    passportNationality: (nationality: string) => `Passport confirms nationality: ${nationality}.`,
    cvDetails: 'CV details',
    cvDetailsIntro: (status: string) =>
      `Contact details, photo, summary, experience, education and skills: used for your CV, not for matching. CV status: ${status}.`,
    // Arabic page only: the CV is read by employers in Germany.
    cvLanguageNote: '',
    contactDetails: 'Contact details',
    fullNamePlaceholder: 'Full name (as in your passport)',
    fullNameLabel: 'Full name',
    phonePlaceholder: 'Phone number',
    addressPlaceholder: 'Address / city',
    dobPlaceholder: 'Date of birth (optional — customary, not required)',
    dobConfirmed: 'Confirmed from a document — used for your exact age above.',
    summaryTitle: 'Summary',
    summaryIntro: 'A few lines about yourself — optional, write your own or have AI draft one from your verified profile.',
    generating: 'Generating…',
    aiSummary: 'AI summary',
    experience: 'Experience',
    education: 'Education',
    nothingYet: 'Nothing added yet',
    nothingYetDot: 'Nothing added yet.',
    entriesAdded: (n: number) => `${n} ${n === 1 ? 'entry' : 'entries'} added`,
    experienceIntro: 'Internships, part-time jobs, volunteer work, or school projects count — not just formal employment.',
    addExperience: '+ Add experience',
    educationIntro: "School, vocational training, and university — newest first is fine, we'll order it correctly.",
    addEducation: '+ Add education',
    skills: 'Skills & certifications',
    someDetails: 'Some details added',
    technicalSkills: 'Technical / software skills',
    technicalPlaceholder: 'e.g. MS Office, AutoCAD, basic first aid',
    certifications: 'Certifications (beyond language certificates)',
    certificationsPlaceholder: 'e.g. First aid certificate, forklift license',
    drivingLicence: 'I have a driving licence',
    hobbies: 'Hobbies & interests',
    hobbiesAdded: 'Added',
    hobbiesNone: 'Optional — nothing added yet',
    hobbiesIntro: "Entirely optional — only include something if it's genuinely relevant.",
    hobbiesLabel: 'Hobbies and interests',
    submitIntro:
      "Submits your CV content below for a human review. Your profile answers above are saved in the same action, but aren't part of what gets reviewed here — they're what your matches are based on.",
    submitting: 'Submitting…',
    submit: 'Save & submit CV for review',
    reviewUpsell:
      'A real human review of your CV content (summary, experience, education, skills, hobbies) is part of Tier 2 — upgrade to have our team actually read through it and help you get it ready.',
    upgradeTier2: 'Upgrade to Tier 2',
  },
  {
    change: 'تغيير',
    changeLabel: (label: string) => `تغيير ${label}`,
    keep: (label: string) => `الإبقاء على ${label}`,
    select: 'اختر…',
    confirmedAs: (label: string) => `تأكد من مستند أنه: ${label}`,
    divergesMessages: (label: string) =>
      `مستند وافقنا عليه أكّد "${label}"، والمطابقة ما زالت تستخدم ذلك وليس ما أدخلته هنا الآن. إن كان هذا تغييرًا مقصودًا (مسار مختلف تتجه إليه الآن)، أخبرنا عبر الرسائل لننظر في الأمر.`,
    divergesNewDocument: (label: string) =>
      `مستند وافقنا عليه أكّد "${label}"، والمطابقة ما زالت تستخدم ذلك وليس ما أدخلته هنا الآن. إن تحسّن مستواك فعلًا منذ ذلك الحين (مثلًا شهادة جديدة أو مؤهل أكملته)، ارفع المستند الجديد وسنحدّث هذا بعد الموافقة عليه.`,
    divergesReference: (label: string) =>
      `مستند وافقنا عليه أكّد "${label}"، وهذا لا يؤثر على المطابقة، بل يظهر للاطلاع فقط. إن تغيّر منذ ذلك الحين (مثلًا جواز سفر مجدَّد)، ارفع المستند الجديد ليبقى محدّثًا.`,
    certifiedProofLabel: 'إثبات لغة معتمد',
    certifiedConfirmed: 'تأكد من خلال شهادة لغة وافقنا عليها.',
    certifiedUnconfirmed:
      'حددت أن لديك شهادة معتمدة، لكن لا توجد بعد شهادة لغة وافقنا عليها تؤكد ذلك. ارفع واحدة (مثل Goethe-Zertifikat أو telc أو IELTS أو TOEFL) لتأكيده.',
    intakeStatus: {
      NotStarted: 'لم تبدأ',
      InProgress: 'قيد الإعداد',
      Submitted: 'أُرسلت للمراجعة',
    },
    rolePlaceholder: 'الوظيفة أو الدور (أو تدريب، عمل جزئي، مشروع مدرسي)',
    employerPlaceholder: 'جهة العمل أو المؤسسة',
    locationPlaceholder: 'المكان (اختياري)',
    startMonthPlaceholder: 'البداية (مثلًا Sep 2023)',
    endPlaceholder: 'النهاية (اتركها فارغة إن كان مستمرًا)',
    whatDidYouDo: 'ماذا كنت تفعل: بضعة أسطر قصيرة',
    bulletPlaceholder: 'مثلًا: Assisted with patient care under supervision',
    remove: 'حذف',
    addLine: '+ إضافة سطر',
    removeEntry: 'حذف هذا الإدخال',
    institutionPlaceholder: 'المؤسسة (مدرسة، جامعة، جهة تدريب)',
    qualificationPlaceholder: 'المؤهل (مثلًا Thanaweya Amma أو Bachelor)',
    fieldOfStudyPlaceholder: 'مجال الدراسة (اختياري)',
    cityPlaceholder: 'المدينة (اختياري)',
    startYearPlaceholder: 'البداية (مثلًا 2021)',
    gradePlaceholder: 'التقدير (اختياري، فقط إن كان يفيدك)',
    photoTitle: 'الصورة',
    photoIntro:
      'اختيارية تمامًا. الصورة معتادة في السيرة الذاتية الألمانية لكنها ليست مطلوبة أبدًا، ولا يحق لأصحاب العمل قانونًا أن يطلبوها. أضفها فقط إن كنت مرتاحًا لذلك.',
    photoAlt: 'صورة سيرتك الذاتية',
    photoFileLabel: 'صورة السيرة الذاتية (JPEG أو PNG)',
    working: 'جارٍ التنفيذ…',
    replacePhoto: 'استبدال الصورة',
    uploadPhoto: 'رفع صورة',
    uploadFailed: 'تعذّر الرفع.',
    removePhotoFailed: 'تعذّر حذف الصورة.',
    alreadyGenerated:
      'أنشأت بالفعل ملخصًا لملفك الحالي. حدّث ملفك أو بيانات السيرة الذاتية، أو انتظر اعتماد مستند جديد، ثم حاول مرة أخرى.',
    generateFailed: 'تعذّر الإنشاء. حاول مرة أخرى.',
    cvUpdateRequired:
      'تغيّر ملفك لكن سيرتك الذاتية لم تتغير. حدّث على الأقل واحدًا من: الملخص أو الخبرة أو التعليم أو المهارات أو الهوايات أدناه، ثم احفظ.',
    upToDate: 'الفرص المناسبة لك محدّثة بالفعل.',
    saveFailed: 'تعذّر الحفظ. حاول مرة أخرى.',
    submitted: 'تم الإرسال. سنتواصل معك بعد المراجعة.',
    submitFailed: 'تعذّر الإرسال. حاول مرة أخرى.',
    loadingProfile: 'جارٍ تحميل ملفك…',
    loadError: 'لم نتمكن من تحميل هذا الآن. حاول مرة أخرى بعد قليل.',
    saving: 'جارٍ الحفظ…',
    savedOk: 'تم الحفظ',
    failedToSave: 'تعذّر الحفظ',
    cantSaveYet: 'لا يمكن الحفظ بعد',
    saveChanges: 'حفظ التغييرات',
    matchingProfile: 'ملف المطابقة',
    matchingProfileIntro: 'يُستخدم لإيجاد الفرص المناسبة لك. يمكنك تعديله هنا بغض النظر عما أكدته المستندات.',
    stepByStep: 'أو أجب عن الأسئلة مرة أخرى خطوة بخطوة',
    cvStatus: (status: string) => `حالة السيرة الذاتية: ${status}`,
    age: 'العمر',
    verified: '✓ موثّق',
    ageFromDob: 'محسوب من تاريخ ميلادك الموثّق.',
    passportNationality: (nationality: string) => `الجواز يؤكد الجنسية: ${nationality}.`,
    cvDetails: 'بيانات السيرة الذاتية',
    cvDetailsIntro: (status: string) =>
      `بيانات التواصل والصورة والملخص والخبرة والتعليم والمهارات: تُستخدم لسيرتك الذاتية وليس للمطابقة. حالة السيرة الذاتية: ${status}.`,
    cvLanguageNote:
      'اكتب بيانات السيرة الذاتية بالإنجليزية أو الألمانية: السيرة الذاتية يقرؤها أصحاب العمل والجهات في ألمانيا.',
    contactDetails: 'بيانات التواصل',
    fullNamePlaceholder: 'الاسم الكامل (كما في جواز السفر)',
    fullNameLabel: 'الاسم الكامل',
    phonePlaceholder: 'رقم الهاتف',
    addressPlaceholder: 'العنوان أو المدينة',
    dobPlaceholder: 'تاريخ الميلاد (اختياري، معتاد لكنه غير مطلوب)',
    dobConfirmed: 'تأكد من مستند، ويُستخدم لحساب عمرك أعلاه.',
    summaryTitle: 'الملخص',
    summaryIntro: 'بضعة أسطر عنك، اختيارية: اكتبها بنفسك أو دع الذكاء الاصطناعي يكتب مسودة من ملفك الموثّق.',
    generating: 'جارٍ الإنشاء…',
    aiSummary: 'ملخص بالذكاء الاصطناعي',
    experience: 'الخبرة',
    education: 'التعليم',
    nothingYet: 'لم تُضف شيئًا بعد',
    nothingYetDot: 'لم تُضف شيئًا بعد.',
    entriesAdded: (n: number) => (n === 1 ? 'إدخال واحد' : n === 2 ? 'إدخالان' : `${n} إدخالات`),
    experienceIntro: 'التدريب والعمل الجزئي والتطوع والمشاريع المدرسية كلها تُحسب، وليس العمل الرسمي فقط.',
    addExperience: '+ إضافة خبرة',
    educationIntro: 'المدرسة والتدريب المهني والجامعة. لا مشكلة إن بدأت بالأحدث، فنحن نرتبها.',
    addEducation: '+ إضافة تعليم',
    skills: 'المهارات والشهادات',
    someDetails: 'أضفت بعض البيانات',
    technicalSkills: 'المهارات التقنية والبرامج',
    technicalPlaceholder: 'مثلًا MS Office أو AutoCAD أو إسعافات أولية',
    certifications: 'الشهادات (غير شهادات اللغة)',
    certificationsPlaceholder: 'مثلًا شهادة إسعافات أولية أو رخصة رافعة شوكية',
    drivingLicence: 'لدي رخصة قيادة',
    hobbies: 'الهوايات والاهتمامات',
    hobbiesAdded: 'تمت الإضافة',
    hobbiesNone: 'اختياري، ولم تُضف شيئًا بعد',
    hobbiesIntro: 'اختياري تمامًا. أضف شيئًا فقط إن كان له صلة فعلًا.',
    hobbiesLabel: 'الهوايات والاهتمامات',
    submitIntro:
      'يرسل محتوى سيرتك الذاتية أدناه لمراجعة يقوم بها شخص. إجاباتك في الملف أعلاه تُحفظ في الخطوة نفسها، لكنها ليست جزءًا مما يُراجع هنا، فهي أساس الفرص المناسبة لك.',
    submitting: 'جارٍ الإرسال…',
    submit: 'حفظ السيرة الذاتية وإرسالها للمراجعة',
    reviewUpsell:
      'مراجعة حقيقية يقوم بها شخص لمحتوى سيرتك الذاتية (الملخص والخبرة والتعليم والمهارات والهوايات) جزء من الباقة الفضية. قم بالترقية ليقرأها فريقنا فعلًا ويساعدك في تجهيزها.',
    upgradeTier2: 'الترقية إلى الفضية',
  },
);

// Reasons the backend gives for a disabled "AI summary" button
// (IntakeEndpoints.cs, CanGenerateSummary). account.test.ts reads the
// backend file and fails when a reason has no Arabic here.
export const SUMMARY_REASONS_AR: Readonly<Record<string, string>> = {
  'Generating an AI summary needs Tier 2 or above.': 'إنشاء ملخص بالذكاء الاصطناعي متاح من الباقة الفضية فما فوق.',
  'Upload at least two approved documents (for example a passport and an education or language certificate) to generate an accurate summary.':
    'ارفع مستندين على الأقل تمت الموافقة عليهما (مثلًا جواز السفر وشهادة دراسية أو شهادة لغة) لإنشاء ملخص دقيق.',
  [PROFILE_MESSAGES.en.alreadyGenerated]: PROFILE_MESSAGES.ar.alreadyGenerated,
};

// D3: the email sign-in link page (/auth/verify), editing the assessment
// (/assessment/edit) and account deletion (/account/delete,
// /account/confirm-delete). The emails that lead here stay English.
export const AUTH_VERIFY_MESSAGES = defineMessages(
  {
    signingIn: 'Signing you in…',
    invalidTitle: 'This link is invalid or has expired',
    invalidBody: 'Sign-in links only work once and expire after 15 minutes. Request a new one.',
    signInAgain: 'Sign in again',
  },
  {
    signingIn: 'جارٍ تسجيل دخولك…',
    invalidTitle: 'هذا الرابط غير صالح أو انتهت صلاحيته',
    invalidBody: 'روابط الدخول تعمل مرة واحدة فقط وتنتهي صلاحيتها بعد 15 دقيقة. اطلب رابطًا جديدًا.',
    signInAgain: 'سجّل الدخول من جديد',
  },
);

export const ASSESSMENT_EDIT_MESSAGES = defineMessages(
  {
    loading: 'Loading your profile…',
    errorTitle: "Couldn't load your profile",
    errorBody: 'Something went wrong loading your account. Please try again.',
    save: 'Save changes',
  },
  {
    loading: 'جارٍ تحميل ملفك…',
    errorTitle: 'تعذّر تحميل ملفك',
    errorBody: 'حدث خطأ أثناء تحميل حسابك. حاول مرة أخرى.',
    save: 'حفظ التغييرات',
  },
);

// The reason values sent to the backend stay the English options (they are
// counted in the admin); only their labels change.
export const DELETION_REASON_VALUES = [
  'I found a different path',
  'It was too expensive',
  "I didn't find it useful",
  'Privacy concerns',
  'Other',
] as const;

export const DELETE_ACCOUNT_MESSAGES = defineMessages(
  {
    back: '← Back to your account',
    sentTitle: 'Check your email',
    sentBody:
      "We've sent a confirmation link to your email. Nothing has happened to your account yet — click the link to confirm, and you'll still have 7 days after that to change your mind.",
    title: 'Delete your account',
    bodyBefore: "Your account won't be deleted immediately. After you confirm by email, you'll have a",
    coolingOff: '7-day cooling-off period',
    bodyAfter:
      '— just sign back in anytime during those 7 days to cancel. After that, everything is permanently removed: your profile, uploaded documents, messages, and CV requests. This cannot be undone once the 7 days pass.',
    whyTitle: 'Before you go, would you tell us why?',
    whyOptional: 'Totally optional — feel free to skip this.',
    reasons: [
      'I found a different path',
      'It was too expensive',
      "I didn't find it useful",
      'Privacy concerns',
      'Other',
    ],
    tellMore: 'Tell us more (optional)',
    sending: 'Sending…',
    send: 'Send confirmation email',
    neverMind: 'Never mind',
    failed: 'Something went wrong — try again.',
    // Arabic page only: the email that follows is in English.
    emailNote: '',
    // Confirm page
    loading: 'Loading…',
    invalidTitle: 'This link is invalid',
    invalidBody: 'Use the link from the confirmation email, or start over from your account page.',
    scheduledTitle: 'Deletion scheduled',
    scheduledBefore: 'Your account will be permanently deleted on',
    scheduledAfter:
      "You've been signed out everywhere. Changed your mind? Just sign back in before then and cancel it from your account page.",
    signIn: 'Sign in',
    confirmTitle: 'Confirm account deletion',
    confirmBody:
      "Last step — type your account's email address below to confirm. You'll still have 7 days after this to change your mind by signing back in.",
    emailLabel: 'Your account email',
    confirming: 'Confirming…',
    confirm: 'Confirm deletion',
  },
  {
    back: '→ العودة إلى حسابك',
    sentTitle: 'تحقق من بريدك الإلكتروني',
    sentBody:
      'أرسلنا رابط تأكيد إلى بريدك الإلكتروني. لم يحدث شيء لحسابك بعد: اضغط على الرابط للتأكيد، وستبقى لديك بعد ذلك 7 أيام لتغيير رأيك.',
    title: 'حذف حسابك',
    bodyBefore: 'لن يُحذف حسابك فورًا. بعد أن تؤكد عبر البريد الإلكتروني، ستكون لديك',
    coolingOff: 'مهلة 7 أيام للتراجع',
    bodyAfter:
      '، ويكفي أن تسجّل الدخول في أي وقت خلال هذه الأيام السبعة لإلغاء الحذف. بعدها يُحذف كل شيء نهائيًا: ملفك والمستندات التي رفعتها والرسائل وطلبات السيرة الذاتية. ولا يمكن التراجع عن ذلك بعد انقضاء الأيام السبعة.',
    whyTitle: 'قبل أن تغادر، هل تخبرنا بالسبب؟',
    whyOptional: 'اختياري تمامًا، ويمكنك تخطيه.',
    reasons: ['وجدت مسارًا آخر', 'كان مكلفًا جدًا', 'لم أجده مفيدًا', 'مخاوف تتعلق بالخصوصية', 'سبب آخر'],
    tellMore: 'أخبرنا بالمزيد (اختياري)',
    sending: 'جارٍ الإرسال…',
    send: 'أرسل رسالة التأكيد',
    neverMind: 'تراجعت',
    failed: 'حدث خطأ. حاول مرة أخرى.',
    emailNote: 'رسالة التأكيد ستصلك بالإنجليزية.',
    loading: 'جارٍ التحميل…',
    invalidTitle: 'هذا الرابط غير صالح',
    invalidBody: 'استخدم الرابط الموجود في رسالة التأكيد، أو ابدأ من جديد من صفحة حسابك.',
    scheduledTitle: 'تمت جدولة الحذف',
    scheduledBefore: 'سيُحذف حسابك نهائيًا في',
    scheduledAfter:
      'تم تسجيل خروجك من كل الأجهزة. غيّرت رأيك؟ سجّل الدخول قبل ذلك الموعد وألغِ الحذف من صفحة حسابك.',
    signIn: 'تسجيل الدخول',
    confirmTitle: 'تأكيد حذف الحساب',
    confirmBody:
      'الخطوة الأخيرة: اكتب البريد الإلكتروني لحسابك أدناه للتأكيد. وستبقى لديك بعدها 7 أيام لتغيير رأيك بتسجيل الدخول من جديد.',
    emailLabel: 'البريد الإلكتروني لحسابك',
    confirming: 'جارٍ التأكيد…',
    confirm: 'تأكيد الحذف',
  },
);
