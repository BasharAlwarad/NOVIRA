import Link from 'next/link';

// Rewritten 2026-12-06 (docs/product/App-Review.md A1): the homepage is now the first
// thing every visitor sees, so the hero says what NOVIRA is, what it
// costs to start, and where the listings come from, with one main
// button. Every claim here is something the app really does today
// (no outcome promises — docs/legal/Legal.md §1; no invented numbers).
const TRUST_POINTS = [
  'Free to start — no signup for the assessment',
  'Ausbildung places from the Federal Employment Agency',
  'Every listing checked by a person before it’s shown',
];

export function Hero({ hasProfile }: { hasProfile: boolean }) {
  return (
    <div className="rounded-4xl border border-white/10 bg-slate-950/95 px-6 py-10 text-white shadow-2xl shadow-emerald-950/20 backdrop-blur sm:px-10 lg:px-12 lg:py-14">
      <div className="max-w-3xl space-y-6">
        <p className="text-xs font-semibold uppercase tracking-[0.24em] text-emerald-300">
          For people in Egypt and the Middle East
        </p>
        <h1 className="text-4xl font-black tracking-tight text-balance sm:text-5xl lg:text-6xl">
          Find your path to Germany — Ausbildung or university.
        </h1>
        <p className="max-w-2xl text-base leading-7 text-slate-300 sm:text-lg">
          Answer a few questions (about 4 minutes) and see how your profile compares with what German
          programs ask for. Then see real training places and study programs that fit — and get help
          applying when you&apos;re ready.
        </p>
        <div className="flex flex-col gap-3 sm:flex-row">
          <Link
            href={hasProfile ? '/matches' : '/assessment'}
            className="inline-flex h-12 items-center justify-center rounded-full bg-emerald-400 px-7 text-sm font-semibold text-slate-950 shadow-lg shadow-emerald-950/20 transition hover:bg-emerald-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950"
          >
            {hasProfile ? 'See my matches' : 'Start free assessment'}
          </Link>
          <a
            href="#services"
            className="inline-flex h-12 items-center justify-center rounded-full border border-white/15 bg-white/5 px-6 text-sm font-semibold text-white transition hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950"
          >
            See plans and prices
          </a>
        </div>
        <ul className="grid gap-2 pt-2 text-sm text-slate-300 sm:grid-cols-3 sm:gap-4">
          {TRUST_POINTS.map((point) => (
            <li key={point} className="flex items-start gap-2">
              <span aria-hidden="true" className="mt-0.5 text-emerald-300">✓</span>
              <span>{point}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
