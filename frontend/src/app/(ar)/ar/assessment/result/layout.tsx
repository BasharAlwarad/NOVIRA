import type { Metadata } from 'next';
import { PAGE_META } from '@/lib/i18n/messages/page-meta';

export const metadata: Metadata = {
  title: PAGE_META.ar.resultTitle,
  robots: { index: false, follow: true },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
