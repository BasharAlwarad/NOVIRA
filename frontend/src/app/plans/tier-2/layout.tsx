import type { Metadata } from 'next';

// Tab title for this client-rendered page (it can't export metadata itself).
export const metadata: Metadata = {
  alternates: { canonical: '/plans/tier-2' },
  title: 'Silver — application support',
  description:
    'Silver: a CV and cover letter tailored to each application, plus direct messaging with the NOVIRA team.',
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
