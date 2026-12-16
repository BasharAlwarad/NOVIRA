import type { Metadata } from 'next';
import { pageAlternates } from '@/lib/i18n';

// Tab title for this client-rendered page (it can't export metadata itself).
export const metadata: Metadata = {
  alternates: pageAlternates('/plans/tier-2', 'en'),
  title: 'Silver — application support',
  description:
    'Silver: a CV and cover letter tailored to each application, plus direct messaging with the NOVIRA team.',
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
