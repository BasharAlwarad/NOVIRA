import type { Metadata } from 'next';
import { PAGE_META } from '@/lib/i18n/messages/page-meta';

// Not indexed until stage C of §1.7 (hreflang, sitemap); the founder checks
// the Arabic wording first (docs/engineering/architecture/languages.md).
export const metadata: Metadata = {
  alternates: { canonical: '/ar/signin' },
  title: PAGE_META.ar.signinTitle,
  robots: { index: false, follow: true },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
