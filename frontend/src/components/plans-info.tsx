import { Check, Minus } from 'lucide-react';
import { EgpAmount, EgpNote } from '@/components/payment-help';
import {
  TIER1_PRICE_EUR,
  TIER2_PRICE_EUR,
  TIER3_FULL_MONTHLY_EUR,
  GOLD_PAYMENTS_ENABLED,
  TIER3_UNIVERSITY_SUCCESS_FEE_EUR,
} from '@/lib/tier-pricing';

// Shared plan comparison + FAQ (docs/product/App-Review.md B2, 2026-12-06), on all
// three /plans pages and the homepage. Every row and answer describes
// what the app really does today — check the code before adding a row
// (two Silver bullets were once sold with nothing built behind them,
// CLAUDE.md 2026-12-02). Wording follows docs/legal/Legal.md §1/§3: program fit,
// never visa eligibility; "help you complete and submit", never "on your
// behalf"; no outcome promises.

type Cell = boolean | string;

const COLUMNS = ['Free', 'Bronze', 'Silver', 'Gold'] as const;

const ROWS: { label: string; cells: [Cell, Cell, Cell, Cell] }[] = [
  { label: 'Assessment and path verdict', cells: [true, true, true, true] },
  { label: 'Matches for your profile, checked against their requirements', cells: ['1 per path', 'All', 'All', 'All'] },
  { label: 'Track your applications', cells: [true, true, true, true] },
  { label: 'Upload documents for verification', cells: [true, true, true, true] },
  { label: 'Basic CV from your profile (PDF)', cells: [true, true, true, true] },
  { label: 'CV and cover letter tailored to each application, checked by a person', cells: [false, false, true, true] },
  { label: 'Message our team directly', cells: [false, false, true, true] },
  { label: 'Help completing and submitting applications, under a signed agreement', cells: [false, false, false, true] },
];

// One string on purpose: split across JSX lines, the space before "fee" was lost.
const GOLD_ON_REQUEST_NOTE =
  "Gold isn't open for payment yet: request a call and we'll talk through your situation. " +
  `Planned price once it opens: €${TIER3_FULL_MONTHLY_EUR}/month, plus a one-time ` +
  `€${TIER3_UNIVERSITY_SUCCESS_FEE_EUR.toLocaleString('en')} fee only for university applications, only once you're enrolled.`;

// The second figure is the euro amount to show "about EGP …" for (P2, row 18).
const PRICES: [string, number | null][] = [
  ['Free', null],
  [`€${TIER1_PRICE_EUR}/month`, TIER1_PRICE_EUR],
  [`€${TIER2_PRICE_EUR}/month`, TIER2_PRICE_EUR],
  GOLD_PAYMENTS_ENABLED ? [`€${TIER3_FULL_MONTHLY_EUR}/month`, TIER3_FULL_MONTHLY_EUR] : ['On request', null],
];

function CellContent({ value }: { value: Cell }) {
  if (value === true) return <Check className="mx-auto h-4 w-4 text-emerald-600" aria-label="Included" />;
  if (value === false) return <Minus className="mx-auto h-4 w-4 text-slate-300" aria-label="Not included" />;
  return <span className="text-xs font-semibold text-slate-700">{value}</span>;
}

export function PlanComparison({ highlight }: { highlight?: (typeof COLUMNS)[number] }) {
  return (
    <section>
      <h2 className="text-lg font-bold text-slate-900">Compare plans</h2>
      {/* Focusable so keyboard users can scroll it sideways on a phone (axe scrollable-region-focusable). */}
      <div className="mt-3 overflow-x-auto rounded-2xl border border-slate-200" tabIndex={0} role="region" aria-label="Plan comparison table">
        <table className="w-full min-w-[30rem] border-collapse text-left text-sm">
          <thead>
            <tr className="bg-slate-50">
              <th scope="col" className="px-3 py-2.5 text-xs font-semibold text-slate-600">
                <span className="sr-only">Feature</span>
              </th>
              {COLUMNS.map((column) => (
                <th
                  key={column}
                  scope="col"
                  className={`px-2 py-2.5 text-center text-xs font-semibold ${column === highlight ? 'bg-emerald-50 text-emerald-800' : 'text-slate-700'}`}
                >
                  {column}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {ROWS.map((row) => (
              <tr key={row.label} className="border-t border-slate-100">
                <th scope="row" className="px-3 py-2.5 text-xs font-medium leading-5 text-slate-700">
                  {row.label}
                </th>
                {row.cells.map((cell, index) => (
                  <td key={COLUMNS[index]} className={`px-2 py-2.5 text-center ${COLUMNS[index] === highlight ? 'bg-emerald-50/60' : ''}`}>
                    <CellContent value={cell} />
                  </td>
                ))}
              </tr>
            ))}
            <tr className="border-t border-slate-200 bg-slate-50">
              <th scope="row" className="px-3 py-2.5 text-xs font-semibold text-slate-900">Price</th>
              {PRICES.map(([price, egpEur], index) => (
                <td key={COLUMNS[index]} className="px-2 py-2.5 text-center text-xs font-semibold text-slate-900">
                  {price}
                  {egpEur !== null && (
                    <EgpAmount eur={egpEur} className="mt-0.5 block text-[11px] font-normal text-slate-500" />
                  )}
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-xs leading-5 text-slate-500">
        {GOLD_PAYMENTS_ENABLED ? (
          <>
            Gold also has a one-time €{TIER3_UNIVERSITY_SUCCESS_FEE_EUR.toLocaleString('en')} fee, only for university
            applications and only once you&apos;re enrolled. Ausbildung has no success fee.
          </>
        ) : (
          GOLD_ON_REQUEST_NOTE
        )}
      </p>
      <EgpNote className="mt-1" />
    </section>
  );
}

const FAQ: { question: string; answer: string }[] = [
  {
    question: 'Is this a subscription?',
    answer:
      'No. Each payment gives you one month. Nothing is charged automatically — we remind you in the app before your month ends, and you decide whether to pay for another.',
  },
  {
    question: 'What happens when my month ends?',
    answer:
      'Your account goes back to Free: you keep your assessment, documents and application tracking, and see one real match per path again. Pay again any time to unlock everything.',
  },
  {
    question: 'Can I renew early, or upgrade later?',
    answer: `Yes. Renewing early adds the new month after the current one ends, so you don't lose any days. Upgrading counts what you've already paid this month: Silver costs €${TIER2_PRICE_EUR - TIER1_PRICE_EUR} instead of €${TIER2_PRICE_EUR} while Bronze is active${GOLD_PAYMENTS_ENABLED ? `, and Gold starts from €${TIER3_FULL_MONTHLY_EUR - TIER2_PRICE_EUR}` : ''}.`,
  },
  {
    question: 'My card was declined — what can I do?',
    answer:
      'Payments go through Stripe and work with most Visa and Mastercard cards. Some banks block online payments in euros or from abroad by default — turning on international or online payments in your bank app, or using a different card, usually fixes it.',
  },
  {
    question: 'Can I get a refund?',
    answer:
      'There is no automatic refund button — refunds are looked at personally, case by case. Silver and Gold members can write to us in Messages; a contact email for everyone else is being set up.',
  },
  {
    question: 'Is this visa or immigration advice?',
    answer:
      "No. NOVIRA compares your profile with what each program says it requires and helps you prepare applications. Questions about visas or residence permits belong with a licensed immigration lawyer, and we'll always point you there.",
  },
];

export function PlansFaq() {
  return (
    <section>
      <h2 className="text-lg font-bold text-slate-900">Questions before you pay</h2>
      <div className="mt-3 divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white">
        {FAQ.map((item) => (
          <details key={item.question} className="group px-4 py-3">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-sm font-semibold text-slate-900">
              {item.question}
              <span aria-hidden="true" className="text-slate-400 transition group-open:rotate-45">+</span>
            </summary>
            <p className="mt-2 text-sm leading-6 text-slate-600">{item.answer}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
