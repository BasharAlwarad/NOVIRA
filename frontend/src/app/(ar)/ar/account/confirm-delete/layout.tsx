import type { Metadata } from 'next';
import { PAGE_META } from '@/lib/i18n/messages/page-meta';

// Signed-in or link-only page: never indexed, whatever ARABIC_INDEXABLE says.
export const metadata: Metadata = {
  title: PAGE_META.ar.confirmDeleteTitle,
  robots: { index: false },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
