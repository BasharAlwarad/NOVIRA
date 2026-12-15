import { defineMessages } from '@/lib/i18n';

// Plan cards, the plan comparison, the plans FAQ and the pound note
// (home page and /plans pages). English moved here verbatim from
// tier-card.tsx, plans-info.tsx and payment-help.tsx (§1.7 stage A); the
// reasons behind each line stay in comments there.
// Wording rules (docs/legal/Legal.md §1/§3): programme fit, never visa
// eligibility; Gold "helps you complete and submit", never "on your behalf";
// no outcome promises. Arabic follows the same rules.

export const PLANS_MESSAGES = defineMessages(
  {
    tierLabel: { free: 'Free', bronze: 'Bronze', silver: 'Silver', gold: 'Gold' },
    readMore: 'Read more',
    perMonth: (eur: number) => `€${eur}/month`,
    goldOnRequest: 'Request a call',
    egpAbout: (eur: number, egp: number) => `about EGP ${egp.toLocaleString('en')}`,
    egpNote: (rate: number, date: string) =>
      `Pound amounts are approximate (about EGP ${rate} per euro on ${date}). ` +
      'You pay in euros: your bank converts at its own rate and may add a fee.',
    cardDeclined: 'Card declined? Turn on international online payments in your bank app, or try another card.',
    freeBullets: ['Personalized verdict', 'One real match', 'No signup required'],
    bronzeFirstBullet: 'Every match for your profile',
    bronzeBulletsTail: ['Each checked against its requirements', 'Every listing reviewed by a person'],
    silverBullets: ['CV & cover letter per application', 'Direct team messaging'],
    goldBullets: ['Full application help', 'Signed agreement first', 'Ongoing case support'],
    goldBulletsOnRequest: ['Full application help', 'Starts with a call, no payment', 'Under a signed agreement'],
    comparison: {
      title: 'Compare plans',
      tableLabel: 'Plan comparison table',
      feature: 'Feature',
      included: 'Included',
      notIncluded: 'Not included',
      price: 'Price',
      free: 'Free',
      onRequest: 'On request',
      onePerPath: '1 per path',
      all: 'All',
      rows: [
        'Assessment and path verdict',
        'Matches for your profile, checked against their requirements',
        'Track your applications',
        'Upload documents for verification',
        'Basic CV from your profile (PDF)',
        'CV and cover letter tailored to each application, checked by a person',
        'Message our team directly',
        'Help completing and submitting applications, under a signed agreement',
      ],
      goldSuccessFeeNote: (fee: number) =>
        `Gold also has a one-time €${fee.toLocaleString('en')} fee, only for university applications and only once you're enrolled. Ausbildung has no success fee.`,
      goldOnRequestNote: (monthly: number, fee: number) =>
        "Gold isn't open for payment yet: request a call and we'll talk through your situation. " +
        `Planned price once it opens: €${monthly}/month, plus a one-time ` +
        `€${fee.toLocaleString('en')} fee only for university applications, only once you're enrolled.`,
    },
    faq: {
      title: 'Questions before you pay',
      items: [
        {
          question: 'Is this a subscription?',
          answer:
            'No. Each payment gives you one month. Nothing is charged automatically — we remind you in the app before your month ends, and you decide whether to pay for another.',
        },
        {
          question: 'What happens when my month ends?',
          answer:
            'Your account goes back to Free: you keep your assessment, documents and application tracking, and see one real match per path again. Pay again any time to unlock everything.',
        },
        {
          question: 'My card was declined — what can I do?',
          answer:
            'Payments go through Stripe and work with most Visa and Mastercard cards. Some banks block online payments in euros or from abroad by default — turning on international or online payments in your bank app, or using a different card, usually fixes it.',
        },
        {
          question: 'Can I get a refund?',
          answer:
            'There is no automatic refund button — refunds are looked at personally, case by case. Silver and Gold members can write to us in Messages; a contact email for everyone else is being set up.',
        },
        {
          question: 'Is this visa or immigration advice?',
          answer:
            "No. NOVIRA compares your profile with what each program says it requires and helps you prepare applications. Questions about visas or residence permits belong with a licensed immigration lawyer, and we'll always point you there.",
        },
      ],
      // Shown third; its answer has prices in it, so it is built from them.
      renewQuestion: 'Can I renew early, or upgrade later?',
      renewAnswer: (bronze: number, silver: number, goldMonthly: number | null) =>
        `Yes. Renewing early adds the new month after the current one ends, so you don't lose any days. Upgrading counts what you've already paid this month: Silver costs €${silver - bronze} instead of €${silver} while Bronze is active${goldMonthly !== null ? `, and Gold starts from €${goldMonthly - silver}` : ''}.`,
    },
  },
  {
    tierLabel: { free: 'مجاني', bronze: 'برونزي', silver: 'فضي', gold: 'ذهبي' },
    readMore: 'اقرأ المزيد',
    perMonth: (eur: number) => `${eur} يورو شهريًا`,
    goldOnRequest: 'اطلب مكالمة',
    egpAbout: (eur: number, egp: number) => `حوالي ${egp.toLocaleString('en')} جنيه مصري`,
    egpNote: (rate: number, date: string) =>
      `المبالغ بالجنيه تقريبية (حوالي ${rate} جنيهًا لليورو بتاريخ ${date}). ` +
      'الدفع يتم باليورو: البنك يحوّل المبلغ بسعره الخاص وقد يضيف رسومًا.',
    cardDeclined: 'رُفضت البطاقة؟ فعّل الدفع الدولي عبر الإنترنت من تطبيق البنك، أو جرّب بطاقة أخرى.',
    freeBullets: ['نتيجة مبنية على إجاباتك', 'فرصة حقيقية واحدة', 'بدون تسجيل'],
    bronzeFirstBullet: 'كل الفرص المناسبة لملفك',
    bronzeBulletsTail: ['كل فرصة مقارنة بشروطها', 'كل إعلان يراجعه شخص'],
    silverBullets: ['سيرة ذاتية وخطاب تقديم لكل طلب', 'مراسلة فريقنا مباشرة'],
    goldBullets: ['مساعدة كاملة في التقديم', 'اتفاق موقّع أولًا', 'متابعة مستمرة لملفك'],
    goldBulletsOnRequest: ['مساعدة كاملة في التقديم', 'تبدأ بمكالمة، بدون دفع', 'بموجب اتفاق موقّع'],
    comparison: {
      title: 'قارن بين الباقات',
      tableLabel: 'جدول مقارنة الباقات',
      feature: 'الميزة',
      included: 'متاح',
      notIncluded: 'غير متاح',
      price: 'السعر',
      free: 'مجاني',
      onRequest: 'عند الطلب',
      onePerPath: 'واحدة لكل مسار',
      all: 'الكل',
      rows: [
        'التقييم ونتيجة المسار',
        'فرص مناسبة لملفك، مقارنة بشروطها',
        'متابعة طلباتك',
        'رفع المستندات للتحقق منها',
        'سيرة ذاتية أساسية من ملفك (PDF)',
        'سيرة ذاتية وخطاب تقديم مخصصان لكل طلب، يراجعهما شخص',
        'مراسلة فريقنا مباشرة',
        'المساعدة في استكمال الطلبات وتقديمها، بموجب اتفاق موقّع',
      ],
      goldSuccessFeeNote: (fee: number) =>
        `للباقة الذهبية أيضًا رسوم لمرة واحدة قدرها ${fee.toLocaleString('en')} يورو، لطلبات الجامعة فقط وبعد التسجيل فقط. لا توجد رسوم نجاح للأوسبيلدونغ.`,
      goldOnRequestNote: (monthly: number, fee: number) =>
        'الدفع للباقة الذهبية غير متاح بعد: اطلب مكالمة ونتحدث عن وضعك. ' +
        `السعر المخطط عند فتحها: ${monthly} يورو شهريًا، بالإضافة إلى رسوم لمرة واحدة قدرها ` +
        `${fee.toLocaleString('en')} يورو لطلبات الجامعة فقط، وبعد التسجيل فقط.`,
    },
    faq: {
      title: 'أسئلة قبل الدفع',
      items: [
        {
          question: 'هل هذا اشتراك متجدد؟',
          answer:
            'لا. كل دفعة تمنحك شهرًا واحدًا. لا يُخصم أي مبلغ تلقائيًا: نذكّرك في التطبيق قبل نهاية الشهر، وأنت تقرر إن كنت تريد الدفع لشهر آخر.',
        },
        {
          question: 'ماذا يحدث عند نهاية الشهر؟',
          answer:
            'يعود حسابك إلى الباقة المجانية: تحتفظ بتقييمك ومستنداتك ومتابعة طلباتك، وترى فرصة حقيقية واحدة لكل مسار من جديد. يمكنك الدفع مرة أخرى في أي وقت لفتح كل شيء.',
        },
        {
          question: 'رُفضت بطاقتي، ماذا أفعل؟',
          answer:
            'الدفع يتم عبر Stripe ويعمل مع معظم بطاقات Visa وMastercard. بعض البنوك تمنع الدفع باليورو أو من الخارج بشكل افتراضي، وغالبًا تحل المشكلة بتفعيل الدفع الدولي أو الدفع عبر الإنترنت من تطبيق البنك، أو باستخدام بطاقة أخرى.',
        },
        {
          question: 'هل يمكنني استرداد المبلغ؟',
          answer:
            'لا يوجد زر استرداد تلقائي: ننظر في طلبات الاسترداد شخصيًا، كل حالة على حدة. يمكن لمشتركي الباقتين الفضية والذهبية مراسلتنا من صفحة الرسائل، وبريد التواصل لباقي المستخدمين قيد الإعداد.',
        },
        {
          question: 'هل هذه استشارة تأشيرة أو هجرة؟',
          answer:
            'لا. NOVIRA يقارن ملفك بما يذكره كل برنامج من شروط، ويساعدك في تجهيز طلباتك. أسئلة التأشيرة والإقامة مكانها محامي هجرة مرخّص، وسنوجهك إليه دائمًا.',
        },
      ],
      renewQuestion: 'هل يمكنني التجديد مبكرًا أو الترقية لاحقًا؟',
      renewAnswer: (bronze: number, silver: number, goldMonthly: number | null) =>
        `نعم. التجديد المبكر يضيف الشهر الجديد بعد انتهاء الشهر الحالي، فلا تخسر أي يوم. والترقية تحتسب ما دفعته هذا الشهر: الباقة الفضية تكلف ${silver - bronze} يورو بدلًا من ${silver} يورو ما دامت البرونزية فعّالة${goldMonthly !== null ? `، والذهبية تبدأ من ${goldMonthly - silver} يورو` : ''}.`,
    },
  },
);
