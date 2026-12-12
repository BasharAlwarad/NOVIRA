import type { Metadata } from 'next';
import Link from 'next/link';
import { AlertTriangle, ExternalLink, LifeBuoy, ShieldCheck } from 'lucide-react';
import { SiteFooter } from '@/components/site-footer';
import { SiteNav } from '@/components/site-nav';
import {
  EGYPT_LICENCE_CHECK,
  FEE_RULES,
  FREE_HELP_CHECKED,
  OFFICIAL_HELP,
  WARNING_SIGNS,
  type SourcedFact,
} from '@/lib/free-help';
import { RECOGNITION_HELP } from '@/lib/recognition';

export const metadata: Metadata = {
  alternates: { canonical: '/free-help' },
  title: 'Official help and scam warning signs',
  description:
    'Fees German law says you should not pay, official warning signs of visa and job scams, and official places to ask for help on your way to Germany.',
};

function SourceLink({ name, url }: { name: string; url: string }) {
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className="text-emerald-700 underline underline-offset-2"
    >
      {name}
      <ExternalLink className="ml-0.5 inline h-3 w-3 align-baseline" aria-hidden />
    </a>
  );
}

function FactList({ facts, marker }: { facts: SourcedFact[]; marker: string }) {
  return (
    <ul className="mt-4 space-y-3 text-sm leading-6 text-slate-700">
      {facts.map((fact) => (
        <li key={fact.text} className="flex items-start gap-2">
          <span className={`mt-2 h-1.5 w-1.5 shrink-0 rounded-full ${marker}`} aria-hidden />
          <span>
            {fact.text} <span className="text-slate-500">(</span>
            <SourceLink name={fact.sourceName} url={fact.sourceUrl} />
            <span className="text-slate-500">)</span>
          </span>
        </li>
      ))}
    </ul>
  );
}

// G4 (2026-12-09): a public, facts-only page. Every line comes from
// docs/research/Free-Help-and-Scams-Study.md via src/lib/free-help.ts.
export default function FreeHelpPage() {
  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <SiteNav />
      <section className="mx-auto w-full max-w-3xl space-y-6 px-4 py-12 sm:px-6">
        <header>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-emerald-700">Before you pay anyone</p>
          <h1 className="mt-2 text-3xl font-bold text-slate-900">Official help and scam warning signs</h1>
          <p className="mt-3 text-sm leading-6 text-slate-600">
            Most of the steps on the way to Germany don&apos;t need a paid agent. Here is what the law says about
            fees, what official sources call warning signs, and where you can ask official services directly.
          </p>
          <p className="mt-3 text-sm leading-6 text-slate-600">
            Have a specific offer in front of you?{' '}
            <Link href="/offer-check" className="font-semibold text-emerald-700 underline underline-offset-2">
              Check it for warning signs
            </Link>
            . Looking for money for your studies or training?{' '}
            <Link href="/funding" className="font-semibold text-emerald-700 underline underline-offset-2">
              See scholarships and free programmes
            </Link>
            .
          </p>
        </header>

        <section className="rounded-2xl bg-white p-6 shadow-sm">
          <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
            <ShieldCheck className="h-5 w-5 text-emerald-600" aria-hidden />
            Fees German law says you don&apos;t pay
          </h2>
          <FactList facts={FEE_RULES} marker="bg-emerald-500" />
        </section>

        <section className="rounded-2xl border border-amber-200 bg-amber-50 p-6">
          <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
            <AlertTriangle className="h-5 w-5 text-amber-600" aria-hidden />
            Warning signs
          </h2>
          <FactList facts={WARNING_SIGNS} marker="bg-amber-500" />
          <p className="mt-4 text-sm leading-6 text-slate-700">
            <span className="font-semibold">Checking an agency in Egypt:</span> {EGYPT_LICENCE_CHECK.text}{' '}
            <span className="text-slate-500">(</span>
            <SourceLink name={EGYPT_LICENCE_CHECK.sourceName} url={EGYPT_LICENCE_CHECK.sourceUrl} />
            <span className="text-slate-500">)</span>
          </p>
        </section>

        <section className="rounded-2xl bg-white p-6 shadow-sm">
          <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
            <LifeBuoy className="h-5 w-5 text-emerald-600" aria-hidden />
            Official places to ask
          </h2>
          <ul className="mt-4 space-y-3 text-sm leading-6 text-slate-700">
            {[...OFFICIAL_HELP, ...RECOGNITION_HELP].map((service) => (
              <li key={service.name}>
                <SourceLink name={service.name} url={service.url} />
                <span className="block text-slate-600">{service.what}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-2xl bg-white p-6 shadow-sm">
          <h2 className="text-lg font-bold text-slate-900">What NOVIRA is, and isn&apos;t</h2>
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
            <li>You can contact the official services above directly, without NOVIRA.</li>
          </ul>
        </section>

        <p className="text-xs leading-5 text-slate-500">
          General information, checked {FREE_HELP_CHECKED}. It isn&apos;t legal advice: for a question about your
          own visa or contract, ask the embassy or a licensed lawyer. NOVIRA isn&apos;t connected to the services
          above.
        </p>
      </section>
      <SiteFooter />
    </main>
  );
}
