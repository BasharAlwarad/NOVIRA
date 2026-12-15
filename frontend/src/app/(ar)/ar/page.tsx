import type { Metadata } from 'next';
import { HomePage } from '@/components/home-page';

// The Arabic home page (§1.7 stage A). Not indexed until the Arabic guide
// pages and hreflang links exist (stage C); the founder checks the Arabic
// wording before then.
export const metadata: Metadata = {
  alternates: { canonical: '/ar' },
  robots: { index: false, follow: true },
};

export default function ArabicHome() {
  return <HomePage lang="ar" />;
}
