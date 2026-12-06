import type { Metadata } from 'next';
import { Geist, Geist_Mono } from 'next/font/google';
import './globals.css';
import { Analytics } from '@/components/analytics';

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
});

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
});

// The public site address — set NEXT_PUBLIC_SITE_URL once the real domain
// exists (pre-deployment checklist); share links and the sitemap use it.
const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000';
const SITE_DESCRIPTION =
  'Find your path to Germany from Egypt and the Middle East: a free assessment, real Ausbildung and university matches from official sources, and help with your application.';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: 'NOVIRA | Study and work guidance in Germany',
    template: '%s | NOVIRA',
  },
  description: SITE_DESCRIPTION,
  keywords: [
    'NOVIRA',
    'Ausbildung in Germany',
    'study in Germany',
    'work in Germany',
    'Germany from Egypt',
    'university in Germany',
  ],
  openGraph: {
    title: 'NOVIRA | Study and work guidance in Germany',
    description: SITE_DESCRIPTION,
    type: 'website',
    siteName: 'NOVIRA',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'NOVIRA | Study and work guidance in Germany',
    description: SITE_DESCRIPTION,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
      data-theme="emerald"
    >
      <body className="min-h-full flex flex-col">
        {children}
        <Analytics />
      </body>
    </html>
  );
}
