import type { Metadata } from 'next';
import { PAGE_META } from '@/lib/i18n/messages/page-meta';

// Tab title for this client-rendered route (a client page can't export
// metadata itself, so it lives in a server layout around it).
export const metadata: Metadata = {
  // The template keeps "| NOVIRA" on the nested tab titles (a plain
  // string here would replace the root layout's template for them).
  title: { default: PAGE_META.en.accountTitle, template: '%s | NOVIRA' },
  robots: { index: false },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
