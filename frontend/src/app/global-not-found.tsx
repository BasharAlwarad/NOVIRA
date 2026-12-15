import type { Metadata } from 'next';
import './globals.css';
import { geistMono, geistSans } from './fonts';
import NotFound from './(en)/not-found';

// With two root layouts ((en) and (ar), MVP plan §1.7) Next has no single
// layout to wrap a 404 for an address that matches no route, so this file
// renders the whole document itself (experimental.globalNotFound in
// next.config.ts). It shows the same branded page as (en)/not-found.tsx.
export const metadata: Metadata = {
  title: 'Page not found | NOVIRA',
  robots: { index: false },
};

export default function GlobalNotFound() {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
      data-theme="emerald"
    >
      <body className="min-h-full flex flex-col">
        <NotFound />
      </body>
    </html>
  );
}
