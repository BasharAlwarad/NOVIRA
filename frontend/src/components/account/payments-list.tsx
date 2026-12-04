'use client';

import { useEffect, useState } from 'react';
import type { PurchaseListItem } from '@/lib/contracts/purchases';
import { getPurchases, invoiceHref } from '@/lib/api/purchases';

const PLAN_NAMES: Record<PurchaseListItem['tier'], string> = {
  Tier1: 'Bronze',
  Tier2: 'Silver',
  Tier3: 'Gold',
};

// The Gold success fee is the only Tier3 payment at this amount
// (Tier3PricingCalculator.UniversitySuccessFeeEur); every other Tier3
// payment is a monthly fee.
const GOLD_SUCCESS_FEE_EUR = 2000;

function describe(purchase: PurchaseListItem): string {
  if (purchase.tier === 'Tier3') {
    return purchase.amountEur === GOLD_SUCCESS_FEE_EUR ? 'Gold — success fee' : 'Gold — monthly fee';
  }
  return `${PLAN_NAMES[purchase.tier]} — one month`;
}

function formatDate(dateString: string): string {
  return new Date(dateString).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

// The user's own payments with a link to each Stripe invoice (added
// 2026-12-04). Stripe issues the invoices; payments made before invoices
// were turned on have none and say so plainly. Hidden entirely when there
// are no payments.
export function PaymentsList() {
  const [purchases, setPurchases] = useState<PurchaseListItem[] | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  // Set by the invoice redirect route when the invoice couldn't be loaded.
  // Read once on the client; nothing renders until the payments load, so the
  // server's `false` can't cause a hydration mismatch.
  const [invoiceUnavailable] = useState(
    () => typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('invoice') === 'unavailable',
  );

  useEffect(() => {
    getPurchases().then(setPurchases).catch(() => setLoadFailed(true));

    // Drop the flag from the URL so a reload doesn't show the notice again.
    const params = new URLSearchParams(window.location.search);
    if (params.has('invoice')) {
      params.delete('invoice');
      const query = params.toString();
      window.history.replaceState(null, '', `${window.location.pathname}${query ? `?${query}` : ''}`);
    }
  }, []);

  if (loadFailed) {
    return <p className="text-sm text-red-600">Could not load your payments.</p>;
  }
  if (!purchases || purchases.length === 0) {
    return null;
  }

  return (
    <section className="rounded-3xl border border-slate-200 bg-white p-5">
      <h2 className="text-sm font-semibold text-slate-900">Payments</h2>
      {invoiceUnavailable && (
        <p role="alert" className="mt-2 rounded-xl bg-amber-50 px-3 py-2 text-xs text-amber-800">
          We couldn&rsquo;t open that invoice right now. Please try again in a moment, or message us if it keeps happening.
        </p>
      )}
      <ul className="mt-3 divide-y divide-slate-100">
        {purchases.map((purchase) => (
          <li key={purchase.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-2.5 text-sm">
            <div className="min-w-0">
              <p className="font-medium text-slate-800">{describe(purchase)}</p>
              <p className="text-xs text-slate-500">
                {formatDate(purchase.paidAt)} · €{purchase.amountEur.toLocaleString('en-US')}
                {purchase.status === 'Refunded' && <span className="ml-1 text-amber-700">· Refunded</span>}
              </p>
            </div>
            {purchase.hasInvoice ? (
              <a
                href={invoiceHref(purchase.id)}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs font-semibold text-emerald-700 underline underline-offset-2 hover:text-emerald-800"
              >
                Invoice ↗
              </a>
            ) : (
              <span className="text-xs text-slate-400">No invoice</span>
            )}
          </li>
        ))}
      </ul>
      <p className="mt-3 text-xs text-slate-500">
        Invoices are issued by Stripe, our payment provider, and open in a new tab. Payments made before 4 December 2026
        have no invoice — message us if you need one.
      </p>
    </section>
  );
}
