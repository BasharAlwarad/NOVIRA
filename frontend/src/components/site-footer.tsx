import Link from 'next/link';
import { CONTACT_EMAIL } from '@/lib/about';
import { FIELD_PAGE_LINKS } from '@/lib/field-pages';
import { GUIDES, GUIDES_INDEX } from '@/lib/guides';

// Rewritten 2026-12-06 (docs/product/App-Review.md B1): the old copy said NOVIRA helps
// "people in Germany" (the users are in Egypt and the Middle East), promised
// "specialists, experts" and "personalized advice" (one founder; and
// "advice" is exactly the wording docs/legal/Legal.md §1 avoids), and ended with the
// tech stack. Everything here describes what the app actually does today.
// The contact email (lib/about.ts) shows here once the founder sets it (docs/product/App-Review.md D5).
export function SiteFooter() {
  return (
    <footer
      id="contact"
      className="mt-10 border-t border-slate-200 bg-white/90"
    >
      <div className="mx-auto grid w-full max-w-7xl gap-8 px-4 py-10 sm:px-6 lg:grid-cols-3 lg:px-8">
        <div className="space-y-3">
          <p className="text-sm font-semibold uppercase tracking-[0.28em] text-emerald-700">
            NOVIRA
          </p>
          <p className="text-sm leading-6 text-slate-600">
            NOVIRA helps people from Egypt and the Middle East find their path
            to Germany — Ausbildung, university, or work — with a free
            assessment, real matches, and help with applications.
          </p>
        </div>

        <div className="space-y-3 text-sm leading-6 text-slate-600">
          <p className="font-semibold text-slate-900">Where our matches come from</p>
          <p>
            Ausbildung places from the Federal Employment Agency (Bundesagentur
            für Arbeit) and university programs from official sources — each
            one reviewed by a person before it&apos;s shown to you.
          </p>
          <p className="text-slate-500">
            General information, not legal or immigration advice. Visa and
            residence questions belong with a licensed immigration lawyer.
          </p>
        </div>

        <div className="space-y-3 text-sm text-slate-600">
          <p className="font-semibold text-slate-900">Get started</p>
          <ul className="space-y-2">
            <li>
              <Link href="/assessment" className="hover:text-emerald-700 hover:underline">
                Free assessment
              </Link>
            </li>
            <li>
              Plans:{' '}
              <Link href="/plans/tier-1" className="hover:text-emerald-700 hover:underline">
                Bronze
              </Link>
              {' · '}
              <Link href="/plans/tier-2" className="hover:text-emerald-700 hover:underline">
                Silver
              </Link>
              {' · '}
              <Link href="/plans/tier-3" className="hover:text-emerald-700 hover:underline">
                Gold
              </Link>
            </li>
            <li>
              <Link href="/free-help" className="hover:text-emerald-700 hover:underline">
                Official help and scam warning signs
              </Link>
            </li>
            <li>
              <Link href="/offer-check" className="hover:text-emerald-700 hover:underline">
                Is this offer real?
              </Link>
            </li>
            <li>
              <Link href="/funding" className="hover:text-emerald-700 hover:underline">
                Scholarships and funding
              </Link>
            </li>
            <li>
              <Link href="/interview-guide" className="hover:text-emerald-700 hover:underline">
                Interview guide
              </Link>
            </li>
            <li>
              <Link href={GUIDES_INDEX.path} className="hover:text-emerald-700 hover:underline">
                All guides
              </Link>
            </li>
            {[...GUIDES, ...FIELD_PAGE_LINKS].map((g) => (
              <li key={g.path}>
                <Link href={g.path} className="hover:text-emerald-700 hover:underline">
                  {g.title}
                </Link>
              </li>
            ))}
            <li>
              <Link href="/about" className="hover:text-emerald-700 hover:underline">
                About NOVIRA
              </Link>
            </li>
            {CONTACT_EMAIL && (
              <li>
                <a href={`mailto:${CONTACT_EMAIL}`} className="hover:text-emerald-700 hover:underline">
                  {CONTACT_EMAIL}
                </a>
              </li>
            )}
            <li>
              <Link href="/signin" className="hover:text-emerald-700 hover:underline">
                Sign in
              </Link>
            </li>
          </ul>
        </div>
      </div>
    </footer>
  );
}
