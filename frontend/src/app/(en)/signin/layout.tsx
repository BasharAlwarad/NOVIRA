import type { Metadata } from 'next';
import { pageAlternates } from '@/lib/i18n';
import { PAGE_META } from '@/lib/i18n/messages/page-meta';

// Tab title for this client-rendered route (a client page can't export
// metadata itself, so it lives in a server layout around it).
export const metadata: Metadata = {
  alternates: pageAlternates('/signin', 'en'),
  title: PAGE_META.en.signinTitle,
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
