import { Geist, Geist_Mono } from 'next/font/google';

// Shared by both root layouts ((en) and (ar)). The Arabic font is declared in
// (ar)/layout.tsx only, so English pages never load or preload it.

export const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
});

// Only the sign-in code box and two admin pages use the mono font, so it
// isn't preloaded on every page (page speed, §1.6 item 7).
export const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
  preload: false,
});
