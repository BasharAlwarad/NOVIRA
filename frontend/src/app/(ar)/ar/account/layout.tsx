import type { Metadata } from 'next';
import { PAGE_META } from '@/lib/i18n/messages/page-meta';

// Signed-in page: never indexed, whatever ARABIC_INDEXABLE says.
export const metadata: Metadata = {
  title: { default: PAGE_META.ar.accountTitle, template: '%s | NOVIRA' },
  robots: { index: false },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
