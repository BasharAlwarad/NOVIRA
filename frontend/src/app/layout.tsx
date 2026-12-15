import type { Metadata } from 'next';
import { Geist, Geist_Mono } from 'next/font/google';
import './globals.css';
import { Analytics } from '@/components/analytics';
import { SITE_DESCRIPTION, SITE_URL } from '@/lib/structured-data';

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
});

// Only the sign-in code box and two admin pages use the mono font, so it
// isn't preloaded on every page (page speed, §1.6 item 7).
const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
  preload: false,
});

// The site address and description live in lib/structured-data.ts (one
// place for metadata, the sitemap, robots.txt and the JSON-LD markup).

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
