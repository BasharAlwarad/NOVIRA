import type { Metadata } from 'next';
import { pageAlternates } from '@/lib/i18n';
import Link from 'next/link';
import { GuideSection, GuideShell, GuideSourceLink } from '@/components/guide-page';
import {
  EGYPT_LICENCE_CHECK,
  EMBASSY_WARNINGS,
  FEE_RULES,
  FREE_HELP_CHECKED,
  WARNING_SIGNS,
  type SourcedFact,
} from '@/lib/free-help';

export const metadata: Metadata = {
  alternates: pageAlternates('/guides/fake-job-offers', 'en'),
  title: 'How to spot a fake Germany job or Ausbildung offer',
  description:
    'Warning signs of a fake job, Ausbildung or visa offer for Germany, the fees German law says you never owe, what the German Embassy in Cairo warns about, and how to check a recruitment company in Egypt. Official sources only.',
};

// §1.6 item 3, guide 5 (docs/research/SEO-Keyword-Study.md §1). Every fact
// is read from free-help.ts (one source for this page, /free-help and
// /offer-check). Never names a company as a fraud: signs and rules only.

const link = 'font-semibold text-emerald-700 underline underline-offset-2';

const TOC = [
  { id: 'signs', label: 'Warning signs' },
  { id: 'fees', label: 'Fees you never owe' },
  { id: 'embassy', label: 'What the embassy says' },
  { id: 'recruiter', label: 'Check a recruiter' },
  { id: 'check', label: 'Check an offer' },
];

function FactList({ facts }: { facts: SourcedFact[] }) {
  return (
    <ul className="list-disc space-y-2 ps-5">
      {facts.map((f) => (
        <li key={f.text}>
          {f.text} <span className="text-xs text-slate-500">(<GuideSourceLink source={{ name: f.sourceName, url: f.sourceUrl }} />)</span>
        </li>
      ))}
    </ul>
  );
}

export default function FakeJobOffersGuidePage() {
  return (
    <GuideShell
      path="/guides/fake-job-offers"
      eyebrow="Guide"
      title="How to spot a fake Germany job offer"
      checked={FREE_HELP_CHECKED}
      toc={TOC}
      intro={
        <p>
          This guide collects the warning signs and the rules that official German and Egyptian sources publish about
          job, Ausbildung and visa offers for Germany, so you can check an offer yourself.
          It doesn&apos;t judge any particular company or offer.
        </p>
      }
    >
      <GuideSection id="signs" title="Warning signs">
        <FactList facts={WARNING_SIGNS} />
      </GuideSection>

      <GuideSection id="fees" title="Fees German law says you never owe">
        <FactList facts={FEE_RULES} />
      </GuideSection>

      <GuideSection id="embassy" title="What the German Embassy in Cairo warns about">
        <FactList facts={EMBASSY_WARNINGS} />
      </GuideSection>

      <GuideSection id="recruiter" title="Check a recruitment company in Egypt">
        <FactList facts={[EGYPT_LICENCE_CHECK]} />
      </GuideSection>

      <section
        id="check"
        className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6 text-center"
        data-testid="guide-cta"
      >
        <h2 className="text-lg font-bold text-slate-900">Have an offer in front of you?</h2>
        <p className="mt-2 text-sm text-slate-700">
          Answer a few questions about it and see which of these warning signs it shows. Free, and nothing you type
          leaves your device.
        </p>
        <Link
          href="/offer-check"
          className="mt-4 inline-block rounded-full bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:bg-emerald-400"
        >
          Check an offer
        </Link>
        <p className="mt-4 text-sm text-slate-700">
          Official help in Egypt and Germany:{' '}
          <Link href="/free-help" className={link}>
            Official help and scam warning signs
          </Link>
          .
        </p>
      </section>
    </GuideShell>
  );
}
