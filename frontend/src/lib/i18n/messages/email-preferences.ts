import { defineMessages } from '@/lib/i18n';
import type { EmailCategory } from '@/lib/contracts/email-preferences';

// G6 notification emails: the "Emails" card on /account/plan (English and
// Arabic) and the /email-preferences page from the link in an email
// (English, like the emails themselves). Facts about what is sent, no
// promise; the emails hold no match names, amounts or documents.
export const EMAIL_PREFERENCES_MESSAGES = defineMessages(
  {
    title: 'Emails',
    intro: 'Besides your messages here, we send a short email for these. Turn off any you don’t want.',
    always: 'Sign-in codes and emails about deleting your account are always sent.',
    categories: {
      AccessExpiry: { label: 'Your plan is ending', detail: 'A few days before your plan ends, and when it has ended.' },
      PaymentProblem: { label: 'Payment problems', detail: 'When a payment needs a look from you or us.' },
      CvDelivered: { label: 'CV and cover letter ready', detail: 'When your CV and cover letter for a match are ready.' },
      WeeklyDigest: { label: 'New matches each week', detail: 'On Mondays, when new opportunities fit your profile.' },
    } satisfies Record<EmailCategory, { label: string; detail: string }>,
    on: 'On',
    off: 'Off',
    saving: 'Saving…',
    saved: 'Saved',
    loadFailed: 'We couldn’t load your email settings. Please try again shortly.',
    saveFailed: 'We couldn’t save that change. Please try again.',
  },
  {
    title: 'رسائل البريد الإلكتروني',
    intro: 'إلى جانب رسائلك هنا، نرسل بريدًا قصيرًا في الحالات التالية. أوقف ما لا تريده منها.',
    always: 'رموز تسجيل الدخول ورسائل حذف الحساب تُرسل دائمًا.',
    categories: {
      AccessExpiry: { label: 'انتهاء خطتك', detail: 'قبل انتهاء خطتك ببضعة أيام، وعند انتهائها.' },
      PaymentProblem: { label: 'مشكلات الدفع', detail: 'عندما تحتاج عملية دفع إلى مراجعة منك أو منا.' },
      CvDelivered: { label: 'جاهزية السيرة الذاتية وخطاب التقديم', detail: 'عندما تصبح سيرتك الذاتية وخطاب التقديم لإحدى الفرص جاهزين.' },
      WeeklyDigest: { label: 'فرص جديدة كل أسبوع', detail: 'يوم الاثنين، عندما تُضاف فرص جديدة تناسب ملفك.' },
    },
    on: 'مفعّل',
    off: 'متوقف',
    saving: 'جارٍ الحفظ…',
    saved: 'تم الحفظ',
    loadFailed: 'تعذّر تحميل إعدادات البريد الإلكتروني. يُرجى المحاولة بعد قليل.',
    saveFailed: 'تعذّر حفظ هذا التغيير. يُرجى المحاولة مرة أخرى.',
  },
);

// The /email-preferences page (English only).
export const EMAIL_LINK_PAGE_TEXT = {
  title: 'Email settings',
  forAccount: (maskedEmail: string) => `For the NOVIRA account ${maskedEmail}.`,
  unsubscribeFrom: (label: string) => `Unsubscribe from “${label}”`,
  unsubscribed: (label: string) => `Done: you won’t get “${label}” emails any more.`,
  allOff: 'Turn off all of these',
  loading: 'Loading…',
  signInHint: 'You can also change these on your account page, under Plan.',
  missingToken: 'This link is missing its code. Open the latest email from NOVIRA, or change your email settings on your account page.',
};
