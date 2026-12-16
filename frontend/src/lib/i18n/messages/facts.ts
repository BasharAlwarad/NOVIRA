import type { Lang } from '@/lib/i18n';
import { NURSE_RECOGNITION_BLOCKED_ACCOUNT_EUR, NURSE_VISA_FEE_EUR } from '@/lib/field-pages';

// Arabic for the sourced fact sentences in lib/free-help.ts that the Arabic
// guides show, keyed by the English sentence (the data file keeps its
// English and its sources). guides-ar.test.ts fails on a sentence without
// Arabic. "Guarantees" in a warning sign is worded without يضمن, which the
// wording test bans everywhere.
export const FACTS_AR: Readonly<Record<string, string>> = {
  // FEE_RULES
  'For finding you an Ausbildung place, a placement agency may only charge the employer, never you.':
    'مقابل إيجاد مكان أوسبيلدونغ لك، لا يجوز لوكالة التوظيف أن تأخذ مالًا إلا من صاحب العمل، وليس منك أبدًا.',
  'For finding you a job, a placement agency may not ask for money in advance. A fee is only due once you have signed an employment contract through them, and it is capped at €2,000.':
    'مقابل إيجاد وظيفة لك، لا يجوز لوكالة التوظيف أن تطلب مالًا مقدمًا. الرسم يُستحق فقط بعد توقيعك عقد عمل عن طريقها، وحده الأقصى 2,000 يورو.',
  'An Ausbildung contract may not make you pay for your training. A clause that does is void.':
    'لا يجوز لعقد الأوسبيلدونغ أن يُلزمك بالدفع مقابل تدريبك. وأي بند ينص على ذلك باطل.',
  'The fee for a national visa (for study, Ausbildung or work) is €75, paid at the embassy or its official visa centre.':
    'رسم التأشيرة الوطنية (للدراسة أو الأوسبيلدونغ أو العمل) هو 75 يورو، ويُدفع في السفارة أو في مركز التأشيرات الرسمي التابع لها.',
  // WARNING_SIGNS
  'Someone "guarantees" you a visa, or offers a "special route" around the normal procedure.':
    'شخص «يَعِدك» بتأشيرة مؤكدة، أو يعرض عليك «طريقًا خاصًا» يتجاوز الإجراءات العادية.',
  'Someone sells you an embassy appointment. Agencies that book appointments for money have no access to the booking system, even if they claim to, and the embassy doesn’t work with them.':
    'شخص يبيع لك موعدًا في السفارة. الوكالات التي تحجز المواعيد مقابل المال ليس لديها أي وصول إلى نظام الحجز، حتى لو ادّعت ذلك، والسفارة لا تتعامل معها.',
  'You are pushed to decide quickly ("today only").':
    'يُضغط عليك لتقرر بسرعة («اليوم فقط»).',
  'You are asked to pay into a private account, by mobile money or in crypto. Official visa fees are only paid at embassies and consulates.':
    'يُطلب منك الدفع إلى حساب شخصي، أو عبر محفظة الهاتف، أو بالعملات المشفرة. رسوم التأشيرة الرسمية تُدفع فقط في السفارات والقنصليات.',
  'A job ad asks for money to "finish" your work or travel papers. Egypt’s Ministry of Labour warns against exactly these ads.':
    'إعلان وظيفة يطلب مالًا «لإنهاء» أوراق العمل أو السفر. وزارة العمل المصرية تحذر من هذه الإعلانات تحديدًا.',
  // EGYPT_LICENCE_CHECK
  'To check whether an overseas recruitment company in Egypt is licensed, Egypt’s Ministry of Labour says to ask the General Directorate of Overseas Recruitment Companies (former ministry headquarters, Nasr City, Cairo) or the labour directorate in your governorate.':
    'للتأكد من أن شركة إلحاق العمالة بالخارج في مصر مرخّصة، توجّه وزارة العمل المصرية إلى السؤال لدى الإدارة العامة لشركات إلحاق العمالة بالخارج (المقر السابق للوزارة، مدينة نصر، القاهرة) أو مديرية العمل في محافظتك.',
  // EMBASSY_WARNINGS
  'Third parties such as travel agencies, typing offices, advisers and other websites give false information about visas. Relying on it can delay your case and cost you money.':
    'أطراف ثالثة، مثل وكالات السفر ومكاتب الكتابة والمستشارين والمواقع الأخرى، تعطي معلومات خاطئة عن التأشيرات. الاعتماد عليها قد يؤخر طلبك ويكلفك مالًا.',
  'Be especially suspicious if someone asks for money for information about visas. The embassy’s own information, leaflets and forms are free.':
    'كن حذرًا بشكل خاص إذا طلب منك أحد مالًا مقابل معلومات عن التأشيرات. معلومات السفارة ونشراتها ونماذجها مجانية.',
  'Forged documents or false statements always lead to a refusal, and can lead to a ban on entering Germany and possibly other Schengen countries.':
    'المستندات المزوّرة أو البيانات الكاذبة تؤدي دائمًا إلى الرفض، وقد تؤدي إلى منع دخول ألمانيا، وربما دول شنغن الأخرى أيضًا.',
  // lib/field-pages.ts, nursing
  'The nursing Ausbildung (Pflegefachfrau / Pflegefachmann) takes 3 years full-time: paid training with a hospital or care provider plus nursing school.':
    'أوسبيلدونغ التمريض (Pflegefachfrau / Pflegefachmann) مدته 3 سنوات بدوام كامل: تدريب مدفوع الأجر في مستشفى أو جهة رعاية مع مدرسة تمريض.',
  'For the visa to start an Ausbildung, the German Embassy in Cairo asks for German at B1, with a certificate it accepts.':
    'لتأشيرة بدء الأوسبيلدونغ، تطلب السفارة الألمانية في القاهرة الألمانية بمستوى B1، مع شهادة من جهة تقبلها.',
  'You apply for recognition to the responsible state authority in Germany, and you can do this yourself from abroad. It usually takes several months.':
    'تقدّم طلب الاعتراف إلى الجهة المسؤولة في الولاية الألمانية، ويمكنك فعل ذلك بنفسك من الخارج. ويستغرق عادة عدة أشهر.',
  'The decision either confirms full recognition or lists what is missing and the measure needed: an adaptation course (Anpassungslehrgang) or a knowledge exam (Kenntnisprüfung).':
    'القرار إما يؤكد الاعتراف الكامل، أو يذكر ما ينقص والإجراء المطلوب: دورة تأهيلية (Anpassungslehrgang) أو امتحان معرفي (Kenntnisprüfung).',
  'With partial recognition, the § 16d visa lets you complete these measures in Germany. They must be finished within 18 months, and work is allowed only alongside them.':
    'مع الاعتراف الجزئي، تتيح لك تأشيرة المادة 16d إتمام هذه الإجراءات في ألمانيا. ويجب إنهاؤها خلال 18 شهرًا، والعمل مسموح فقط إلى جانبها.',
  'For this visa the embassy asks for German at B2 or higher from an ALTE-certified exam provider (for example Goethe-Institut, telc, ÖSD, TestDaF or ECL). The certificate must be no older than 12 months when you apply.':
    'لهذه التأشيرة تطلب السفارة الألمانية بمستوى B2 أو أعلى من جهة امتحانات معتمدة من ALTE (مثل Goethe-Institut أو telc أو ÖSD أو TestDaF أو ECL). ويجب ألا يزيد عمر الشهادة على 12 شهرًا عند التقديم.',
  [`To show how the stay is paid for, the embassy accepts an employment contract that releases you on full pay for the training, a formal obligation (Verpflichtungserklärung) from someone living in Germany, or a blocked account with at least €${NURSE_RECOGNITION_BLOCKED_ACCOUNT_EUR.toLocaleString('en')} a month.`]: `لإثبات تمويل الإقامة، تقبل السفارة عقد عمل يمنحك إجازة بأجر كامل من أجل التدريب، أو التزامًا رسميًا (Verpflichtungserklärung) من شخص يعيش في ألمانيا، أو حسابًا بنكيًا مغلقًا فيه ${NURSE_RECOGNITION_BLOCKED_ACCOUNT_EUR.toLocaleString('en')} يورو على الأقل شهريًا.`,
  [`The visa needs the approval of the Federal Employment Agency or the local foreigners' authority. Processing takes about 3 months, sometimes longer. The visa fee is €${NURSE_VISA_FEE_EUR}, plus TLScontact's service fee.`]: `تحتاج التأشيرة إلى موافقة الوكالة الاتحادية للتوظيف أو مكتب شؤون الأجانب المحلي. وتستغرق المعالجة حوالي 3 أشهر، وأحيانًا أكثر. رسم التأشيرة ${NURSE_VISA_FEE_EUR} يورو، بالإضافة إلى رسم الخدمة لدى TLScontact.`,
  'All the embassy’s documents, leaflets and forms are free, and you don’t need a typing office.':
    'كل مستندات السفارة ونشراتها ونماذجها مجانية، ولا تحتاج إلى مكتب كتابة.',
};

export function factText(english: string, lang: Lang): string {
  return lang === 'ar' ? (FACTS_AR[english] ?? english) : english;
}
