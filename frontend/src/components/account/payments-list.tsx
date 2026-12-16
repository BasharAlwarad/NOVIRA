'use client';

import { useEffect, useState } from 'react';
import type { PurchaseListItem } from '@/lib/contracts/purchases';
import { getPurchases, invoiceHref } from '@/lib/api/purchases';
import type { Lang } from '@/lib/i18n';
import { useLang } from '@/lib/i18n/lang-context';
import { ACCOUNT_MESSAGES, planName } from '@/lib/i18n/messages/account';
import { formatLocalDate } from '@/lib/i18n/messages/matches';

// The Gold success fee is the only Tier3 payment at this amount
// (Tier3PricingCalculator.UniversitySuccessFeeEur); every other Tier3
// payment is a monthly fee.
const GOLD_SUCCESS_FEE_EUR = 2000;

function describe(purchase: PurchaseListItem, lang: Lang): string {
  const t = ACCOUNT_MESSAGES[lang];
  if (purchase.tier === 'Tier3') {
    return purchase.amountEur === GOLD_SUCCESS_FEE_EUR ? t.goldSuccessFee : t.goldMonthly;
  }
  return t.oneMonth(planName(purchase.tier, lang));
}

// The user's own payments with a link to each Stripe invoice (added
// 2026-12-04). Stripe issues the invoices; payments made before invoices
// were turned on have none and say so plainly. Hidden entirely when there
// are no payments.
export function PaymentsList() {
  const lang = useLang();
  const t = ACCOUNT_MESSAGES[lang];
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
    return <p className="text-sm text-red-600">{t.paymentsLoadFailed}</p>;
  }
  if (!purchases || purchases.length === 0) {
    return null;
  }

  return (
    <section className="rounded-3xl border border-slate-200 bg-white p-5">
      <h2 className="text-sm font-semibold text-slate-900">{t.paymentsTitle}</h2>
      {invoiceUnavailable && (
        <p role="alert" className="mt-2 rounded-xl bg-amber-50 px-3 py-2 text-xs text-amber-800">
          {t.invoiceUnavailable}
        </p>
      )}
      <ul className="mt-3 divide-y divide-slate-100">
        {purchases.map((purchase) => (
          <li key={purchase.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-2.5 text-sm">
            <div className="min-w-0">
              <p className="font-medium text-slate-800">{describe(purchase, lang)}</p>
              <p className="text-xs text-slate-500">
                {formatLocalDate(new Date(purchase.paidAt), lang, true)} · {t.amount(purchase.amountEur)}
                {purchase.status === 'Refunded' && <span className="ms-1 text-amber-700">{t.refunded}</span>}
              </p>
            </div>
            {purchase.hasInvoice ? (
              <a
                href={invoiceHref(purchase.id)}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs font-semibold text-emerald-700 underline underline-offset-2 hover:text-emerald-800"
              >
                {t.invoice}
              </a>
            ) : (
              <span className="text-xs text-slate-500">{t.noInvoice}</span>
            )}
          </li>
        ))}
      </ul>
      <p className="mt-3 text-xs text-slate-500">
        {t.invoiceNote}
      </p>
    </section>
  );
}
