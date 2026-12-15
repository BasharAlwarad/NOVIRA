import { defineMessages } from '@/lib/i18n';

// Sign-in wording shared by /signin, the result page's sign-up box
// (SignupPrompt) and the 6-digit code form. The emails themselves stay
// English (docs/engineering/architecture/languages.md).
export const SIGNIN_MESSAGES = defineMessages(
  {
    eyebrow: 'Sign in or sign up',
    title: 'One email, no password',
    checking: 'Checking your session…',
    alreadySignedIn: "You're already signed in.",
    viewMatches: 'View my matches',
    goToAccount: 'Go to my account',
    intro:
      "Enter your email and we'll send you a secure sign-in link — new here or coming back, it works the same way either time.",
    emailLabel: 'Email address',
    emailPlaceholder: 'you@example.com',
    sendLink: 'Send me a sign-in link',
    sending: 'Sending…',
    checkInbox: 'Check your inbox',
    couldNotSend: "We couldn't send that email",
    sentToContinue: (email: string) =>
      `We sent a sign-in link to ${email}. Click it to continue — it expires in 15 minutes.`,
    sendFailed: 'Something went wrong sending that email — please try again in a moment.',
    error: 'Something went wrong — please try again.',
    rateLimited: 'Too many attempts — please wait a few minutes and try again.',
    guidanceBefore: 'Prefer some guidance first?',
    guidanceLink: 'Take our free assessment',
    guidanceAfter: 'to see how your profile fits.',
    code: {
      label: 'Or enter the 6-digit code from the email',
      help: 'Useful if the link opened in a different app or browser.',
      checking: 'Checking…',
      submit: 'Sign in',
      failed: "That code didn't work.",
    },
  },
  {
    eyebrow: 'تسجيل الدخول أو إنشاء حساب',
    title: 'بريد إلكتروني واحد، بدون كلمة مرور',
    checking: 'جارٍ التحقق من جلستك…',
    alreadySignedIn: 'أنت مسجّل الدخول بالفعل.',
    viewMatches: 'عرض الفرص المناسبة لي',
    goToAccount: 'الذهاب إلى حسابي',
    intro:
      'اكتب بريدك الإلكتروني وسنرسل لك رابط دخول آمنًا. الطريقة نفسها سواء كنت جديدًا أو عائدًا.',
    emailLabel: 'البريد الإلكتروني',
    emailPlaceholder: 'you@example.com',
    sendLink: 'أرسل لي رابط الدخول',
    sending: 'جارٍ الإرسال…',
    checkInbox: 'تفقّد بريدك الإلكتروني',
    couldNotSend: 'لم نتمكن من إرسال الرسالة',
    sentToContinue: (email: string) =>
      `أرسلنا رابط دخول إلى ${email}. اضغط عليه للمتابعة، وتنتهي صلاحيته بعد 15 دقيقة.`,
    sendFailed: 'حدث خطأ أثناء إرسال الرسالة. يُرجى المحاولة مرة أخرى بعد قليل.',
    error: 'حدث خطأ. يُرجى المحاولة مرة أخرى.',
    rateLimited: 'محاولات كثيرة جدًا. يُرجى الانتظار بضع دقائق ثم المحاولة مرة أخرى.',
    guidanceBefore: 'تفضّل بعض التوجيه أولًا؟',
    guidanceLink: 'أجب على التقييم المجاني',
    guidanceAfter: 'لترى كيف يتوافق ملفك.',
    code: {
      label: 'أو اكتب الرمز المكوّن من 6 أرقام الموجود في الرسالة',
      help: 'مفيد إذا فُتح الرابط في تطبيق أو متصفح آخر.',
      checking: 'جارٍ التحقق…',
      submit: 'دخول',
      failed: 'هذا الرمز غير صحيح أو انتهت صلاحيته.',
    },
  },
);

// The sign-up box at the bottom of the result page.
export const SIGNUP_PROMPT_MESSAGES = defineMessages(
  {
    signedIn: "You're signed in — your matching opportunities are ready.",
    sentToMatches: (email: string) =>
      `We sent a sign-in link to ${email}. Click it to see your matching opportunities — it expires in 15 minutes.`,
    title: 'Ready to see the actual opportunities?',
    body:
      'Create a free account — no password, just a sign-in link by email — to see the real Ausbildung and university opportunities matched to your profile. Not ready yet? We can just email you a copy of this result instead.',
    save: 'Save & email me',
    saving: 'Saving…',
    saved: 'Sent ✓',
    savedNoEmail: 'Saved (email failed)',
    linkError: 'Something went wrong sending the sign-in link — please try again.',
    saveError: "Couldn't save your result — please try again.",
    emailEnglish: '',
    footnote:
      'Self-reported answers only — not yet verified by us. Either option just needs your email — no password, no spam, no sharing with third parties.',
    noThanks: 'No thanks',
  },
  {
    signedIn: 'أنت مسجّل الدخول، والفرص المناسبة لك جاهزة.',
    sentToMatches: (email: string) =>
      `أرسلنا رابط دخول إلى ${email}. اضغط عليه لترى الفرص المناسبة لك، وتنتهي صلاحيته بعد 15 دقيقة.`,
    title: 'هل تريد رؤية الفرص الحقيقية؟',
    body:
      'أنشئ حسابًا مجانيًا (بدون كلمة مرور، فقط رابط دخول عبر البريد) لترى أماكن الأوسبيلدونغ والبرامج الجامعية الحقيقية المناسبة لملفك. لست مستعدًا بعد؟ يمكننا فقط إرسال نسخة من هذه النتيجة إلى بريدك.',
    save: 'احفظ وأرسل لي',
    saving: 'جارٍ الحفظ…',
    saved: 'تم الإرسال ✓',
    savedNoEmail: 'تم الحفظ (تعذّر الإرسال)',
    linkError: 'حدث خطأ أثناء إرسال رابط الدخول. يُرجى المحاولة مرة أخرى.',
    saveError: 'تعذّر حفظ نتيجتك. يُرجى المحاولة مرة أخرى.',
    emailEnglish: 'الرسائل الإلكترونية باللغة الإنجليزية حاليًا.',
    footnote:
      'إجابات ذكرتها بنفسك فقط، ولم نتحقق منها بعد. كلا الخيارين يحتاج بريدك الإلكتروني فقط: بدون كلمة مرور، بدون رسائل مزعجة، ولا نشاركه مع أي طرف ثالث.',
    noThanks: 'لا، شكرًا',
  },
);
