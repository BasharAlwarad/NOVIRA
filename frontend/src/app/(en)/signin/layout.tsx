import type { Metadata } from 'next';

// Tab title for this client-rendered route (a client page can't export
// metadata itself, so it lives in a server layout around it).
export const metadata: Metadata = {
  alternates: { canonical: '/signin' },
  title: 'Sign in',
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
