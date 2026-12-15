import { Check, Minus } from 'lucide-react';
import { EgpAmount, EgpNote } from '@/components/payment-help';
import {
  TIER1_PRICE_EUR,
  TIER2_PRICE_EUR,
  TIER3_FULL_MONTHLY_EUR,
  GOLD_PAYMENTS_ENABLED,
  TIER3_UNIVERSITY_SUCCESS_FEE_EUR,
} from '@/lib/tier-pricing';
import type { Lang } from '@/lib/i18n';
import { PLANS_MESSAGES } from '@/lib/i18n/messages/plans';

// Shared plan comparison + FAQ (docs/product/App-Review.md B2, 2026-12-06), on all
// three /plans pages and the homepage. Every row and answer describes
// what the app really does today — check the code before adding a row
// (two Silver bullets were once sold with nothing built behind them,
// CLAUDE.md 2026-12-02). Wording follows docs/legal/Legal.md §1/§3: program fit,
// never visa eligibility; "help you complete and submit", never "on your
// behalf"; no outcome promises.

// Columns are keyed by tier (the `highlight` prop uses the English name);
// every label comes from lib/i18n/messages/plans.ts (§1.7).
const COLUMNS = ['Free', 'Bronze', 'Silver', 'Gold'] as const;
const COLUMN_VARIANT = { Free: 'free', Bronze: 'bronze', Silver: 'silver', Gold: 'gold' } as const;

// One entry per row of PLANS_MESSAGES[lang].comparison.rows, same order.
type Cell = boolean | 'onePerPath' | 'all';
const ROW_CELLS: [Cell, Cell, Cell, Cell][] = [
  [true, true, true, true],
  ['onePerPath', 'all', 'all', 'all'],
  [true, true, true, true],
  [true, true, true, true],
  [true, true, true, true],
  [false, false, true, true],
  [false, false, true, true],
  [false, false, false, true],
];

// The euro amount per column (null: no price line; Gold "On request" while
// Gold payments are off). EGP is shown next to each amount (P2, row 18).
const PRICE_EUR: (number | null)[] = [
  null,
  TIER1_PRICE_EUR,
  TIER2_PRICE_EUR,
  GOLD_PAYMENTS_ENABLED ? TIER3_FULL_MONTHLY_EUR : null,
];

function CellContent({ value, lang }: { value: Cell; lang: Lang }) {
  const m = PLANS_MESSAGES[lang].comparison;
  if (value === true) return <Check className="mx-auto h-4 w-4 text-emerald-600" aria-label={m.included} />;
  if (value === false) return <Minus className="mx-auto h-4 w-4 text-slate-300" aria-label={m.notIncluded} />;
  return <span className="text-xs font-semibold text-slate-700">{m[value]}</span>;
}

function priceLabel(index: number, lang: Lang): string {
  const m = PLANS_MESSAGES[lang];
  const eur = PRICE_EUR[index];
  if (eur !== null) return m.perMonth(eur);
  return index === 0 ? m.comparison.free : m.comparison.onRequest;
}

export function PlanComparison({ highlight, lang = 'en' }: { highlight?: (typeof COLUMNS)[number]; lang?: Lang }) {
  const m = PLANS_MESSAGES[lang];
  return (
    <section>
      <h2 className="text-lg font-bold text-slate-900">{m.comparison.title}</h2>
      {/* Focusable so keyboard users can scroll it sideways on a phone (axe scrollable-region-focusable). */}
      <div className="mt-3 overflow-x-auto rounded-2xl border border-slate-200" tabIndex={0} role="region" aria-label={m.comparison.tableLabel}>
        <table className="w-full min-w-[30rem] border-collapse text-start text-sm">
          <thead>
            <tr className="bg-slate-50">
              <th scope="col" className="px-3 py-2.5 text-xs font-semibold text-slate-600">
                <span className="sr-only">{m.comparison.feature}</span>
              </th>
              {COLUMNS.map((column) => (
                <th
                  key={column}
                  scope="col"
                  className={`px-2 py-2.5 text-center text-xs font-semibold ${column === highlight ? 'bg-emerald-50 text-emerald-800' : 'text-slate-700'}`}
                >
                  {m.tierLabel[COLUMN_VARIANT[column]]}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {m.comparison.rows.map((label, rowIndex) => (
              <tr key={label} className="border-t border-slate-100">
                <th scope="row" className="px-3 py-2.5 text-xs font-medium leading-5 text-slate-700">
                  {label}
                </th>
                {ROW_CELLS[rowIndex].map((cell, index) => (
                  <td key={COLUMNS[index]} className={`px-2 py-2.5 text-center ${COLUMNS[index] === highlight ? 'bg-emerald-50/60' : ''}`}>
                    <CellContent value={cell} lang={lang} />
                  </td>
                ))}
              </tr>
            ))}
            <tr className="border-t border-slate-200 bg-slate-50">
              <th scope="row" className="px-3 py-2.5 text-xs font-semibold text-slate-900">{m.comparison.price}</th>
              {PRICE_EUR.map((egpEur, index) => (
                <td key={COLUMNS[index]} className="px-2 py-2.5 text-center text-xs font-semibold text-slate-900">
                  {priceLabel(index, lang)}
                  {egpEur !== null && (
                    <EgpAmount eur={egpEur} lang={lang} className="mt-0.5 block text-[11px] font-normal text-slate-500" />
                  )}
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-xs leading-5 text-slate-500">
        {GOLD_PAYMENTS_ENABLED
          ? m.comparison.goldSuccessFeeNote(TIER3_UNIVERSITY_SUCCESS_FEE_EUR)
          : m.comparison.goldOnRequestNote(TIER3_FULL_MONTHLY_EUR, TIER3_UNIVERSITY_SUCCESS_FEE_EUR)}
      </p>
      <EgpNote className="mt-1" lang={lang} />
    </section>
  );
}

function faqItems(lang: Lang): { question: string; answer: string }[] {
  const m = PLANS_MESSAGES[lang].faq;
  const renew = {
    question: m.renewQuestion,
    answer: m.renewAnswer(TIER1_PRICE_EUR, TIER2_PRICE_EUR, GOLD_PAYMENTS_ENABLED ? TIER3_FULL_MONTHLY_EUR : null),
  };
  return [m.items[0], m.items[1], renew, ...m.items.slice(2)];
}

export function PlansFaq({ lang = 'en' }: { lang?: Lang }) {
  return (
    <section>
      <h2 className="text-lg font-bold text-slate-900">{PLANS_MESSAGES[lang].faq.title}</h2>
      <div className="mt-3 divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white">
        {faqItems(lang).map((item) => (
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
