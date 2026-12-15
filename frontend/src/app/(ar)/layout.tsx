import type { Metadata } from 'next';
import { Noto_Sans_Arabic } from 'next/font/google';
import '../globals.css';
import { geistMono, geistSans } from '../fonts';
import { Analytics } from '@/components/analytics';
import { LangProvider } from '@/lib/i18n/lang-context';
import { SITE_URL } from '@/lib/structured-data';

// Root layout of the Arabic pages (/ar/..., MVP plan §1.7). The English
// pages have their own root layout in app/(en)/layout.tsx; the two share
// fonts (app/fonts.ts) and styles. Geist draws Latin letters and digits,
// Noto Sans Arabic the Arabic script (see globals.css, html[lang='ar']).
const notoArabic = Noto_Sans_Arabic({
  variable: '--font-arabic',
  subsets: ['arabic'],
  weight: ['400', '500', '600', '700', '900'],
});

const AR_TITLE = 'NOVIRA | إرشاد للدراسة والعمل في ألمانيا';
const AR_DESCRIPTION =
  'تقييم مجاني لمعرفة طريقك إلى ألمانيا: التدريب المهني (الأوسبيلدونغ) أو الجامعة. فرص حقيقية يراجعها شخص، ومساعدة في التقديم.';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: AR_TITLE,
    template: '%s | NOVIRA',
  },
  description: AR_DESCRIPTION,
  openGraph: {
    title: AR_TITLE,
    description: AR_DESCRIPTION,
    type: 'website',
    siteName: 'NOVIRA',
    locale: 'ar_EG',
  },
  twitter: {
    card: 'summary_large_image',
    title: AR_TITLE,
    description: AR_DESCRIPTION,
  },
};

export default function ArabicRootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="ar"
      dir="rtl"
      className={`${geistSans.variable} ${geistMono.variable} ${notoArabic.variable} h-full antialiased`}
      data-theme="emerald"
    >
      <body className="min-h-full flex flex-col">
        <LangProvider lang="ar">{children}</LangProvider>
        <Analytics />
      </body>
    </html>
  );
}
