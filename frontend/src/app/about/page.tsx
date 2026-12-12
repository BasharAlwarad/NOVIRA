import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { SiteFooter } from '@/components/site-footer';
import { SiteNav } from '@/components/site-nav';
import { CONTACT_EMAIL, FOUNDER_BIO, FOUNDER_NAME, FOUNDER_PHOTO, hasFounderText } from '@/lib/about';

export const metadata: Metadata = {
  alternates: { canonical: '/about' },
  title: 'About NOVIRA',
  // Only promises "who is behind NOVIRA" once that section is filled in.
  description: `${hasFounderText() ? 'Who is behind NOVIRA, w' : 'W'}here its Ausbildung and university listings come from, and what NOVIRA does and doesn’t do for people from Egypt on their way to Germany.`,
};

// B1 (docs/product/App-Review.md): who is behind NOVIRA, where the listings
// come from, how to reach a person. The founder's text lives in lib/about.ts.
export default function AboutPage() {
  const showFounder = hasFounderText();

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <SiteNav />
      <section className="mx-auto w-full max-w-3xl space-y-10 px-4 py-12 sm:px-6">
        <header>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-emerald-700">About</p>
          <h1 className="mt-2 text-3xl font-bold text-slate-900">About NOVIRA</h1>
          <p className="mt-3 text-sm leading-6 text-slate-600">
            NOVIRA helps people from Egypt and the Middle East find a way to Germany through an Ausbildung (vocational
            training) or a university degree: a free assessment, listings matched to your profile, and help preparing
            your applications.
          </p>
        </header>

        {showFounder && (
          <section aria-labelledby="about-founder" className="rounded-2xl border border-slate-200 bg-white p-6" data-testid="about-founder">
            <h2 id="about-founder" className="text-lg font-bold text-slate-900">
              Who is behind NOVIRA
            </h2>
            <div className="mt-4 flex flex-col gap-5 sm:flex-row sm:items-start">
              {FOUNDER_PHOTO && (
                <Image
                  src={FOUNDER_PHOTO}
                  alt={FOUNDER_NAME ?? ''}
                  width={128}
                  height={128}
                  className="h-32 w-32 shrink-0 rounded-2xl object-cover"
                />
              )}
              <div className="space-y-3 text-sm leading-6 text-slate-700">
                <p className="font-semibold text-slate-900">{FOUNDER_NAME}</p>
                {FOUNDER_BIO.map((paragraph) => (
                  <p key={paragraph}>{paragraph}</p>
                ))}
              </div>
            </div>
          </section>
        )}

        <section aria-labelledby="about-listings" data-testid="about-listings">
          <h2 id="about-listings" className="text-lg font-bold text-slate-900">
            Where our listings come from
          </h2>
          <ul className="mt-4 list-disc space-y-2 pl-5 text-sm leading-6 text-slate-700">
            <li>
              Ausbildung places come from the public job board of the Federal Employment Agency (Bundesagentur für
              Arbeit).
            </li>
            <li>University programmes come from the universities&apos; own pages.</li>
            <li>
              A person checks every listing before anyone sees it. Listings are never published automatically.
            </li>
            <li>
              We never make up a company, a university or a programme. If a source doesn&apos;t state the pay, the
              German level or a deadline, we leave it empty rather than guess.
            </li>
            <li>
              You can search these sources yourself for free. What NOVIRA adds is matching them to your profile and
              checking each one against its stated requirements.
            </li>
          </ul>
        </section>

        <section aria-labelledby="about-is" data-testid="about-is">
          <h2 id="about-is" className="text-lg font-bold text-slate-900">
            What NOVIRA is, and isn&apos;t
          </h2>
          <ul className="mt-4 list-disc space-y-2 pl-5 text-sm leading-6 text-slate-700">
            <li>
              NOVIRA matches your profile with listings and helps you prepare your documents and applications. The
              assessment and your free matches cost nothing. Paid plans and their prices are on the{' '}
              <Link href="/plans/tier-1" className="text-emerald-700 underline underline-offset-2">
                plans pages
              </Link>
              , and you see the price before you pay.
            </li>
            <li>NOVIRA doesn&apos;t sell embassy appointments and can&apos;t promise you a visa, a place or a job.</li>
            <li>
              NOVIRA gives general information, not legal or immigration advice. Questions about your own visa or
              residence permit belong with the embassy or a licensed immigration lawyer.
            </li>
            <li>
              Official services help for free, without NOVIRA:{' '}
              <Link href="/free-help" className="text-emerald-700 underline underline-offset-2">
                official help and scam warning signs
              </Link>
              .
            </li>
          </ul>
        </section>

        <section aria-labelledby="about-contact" className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6" data-testid="about-contact">
          <h2 id="about-contact" className="text-lg font-bold text-slate-900">
            How to reach us
          </h2>
          {CONTACT_EMAIL ? (
            <p className="mt-3 text-sm leading-6 text-slate-700">
              Write to{' '}
              <a href={`mailto:${CONTACT_EMAIL}`} className="font-semibold text-emerald-700 underline underline-offset-2">
                {CONTACT_EMAIL}
              </a>
              . Once you have an account, you can also write to us in Messages.
            </p>
          ) : (
            <p className="mt-3 text-sm leading-6 text-slate-700">
              Once you have an account, write to us in Messages: the chat button at the bottom right of every page.
              Creating an account is free:{' '}
              <Link href="/assessment" className="font-semibold text-emerald-700 underline underline-offset-2">
                take the free assessment
              </Link>{' '}
              or{' '}
              <Link href="/signin" className="font-semibold text-emerald-700 underline underline-offset-2">
                sign in
              </Link>
              .
            </p>
          )}
        </section>
      </section>
      <SiteFooter />
    </main>
  );
}
