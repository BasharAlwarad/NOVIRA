'use client';

import { useEffect, useState } from 'react';
import { AdminUnauthorizedError, getRevenue } from '@/lib/api/admin-users';
import type { AdminRevenue } from '@/lib/contracts/admin-users';
import { useAdminKey } from '@/hooks/useAdminKey';

function StatCard({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="rounded-3xl border border-slate-200 bg-white p-5">
      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">{label}</p>
      <p className="mt-2 text-2xl font-bold text-slate-950">{value}</p>
      {sub && <p className="mt-1 text-xs text-slate-500">{sub}</p>}
    </div>
  );
}

function TierRow({ label, amountEur, totalEur }: { label: string; amountEur: number; totalEur: number }) {
  const pct = totalEur > 0 ? Math.round((amountEur / totalEur) * 100) : 0;
  return (
    <div className="flex items-center gap-3">
      <p className="w-20 shrink-0 text-sm font-semibold text-slate-700">{label}</p>
      <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
        <div className="h-full rounded-full bg-emerald-500" style={{ width: `${pct}%` }} />
      </div>
      <p className="w-20 shrink-0 text-right text-sm text-slate-600">
        €{amountEur} <span className="text-slate-400">({pct}%)</span>
      </p>
    </div>
  );
}

// A separate, app-wide aggregate panel (not the per-user "Plan & payments"
// figure already shown on /admin/users/profiles/{id}) — built 2026-12-02,
// the founder's own ask for a total-payments view distinct from the
// per-user one. Lifetime totals only, no time-series breakdown yet (no
// request for one) — if that's ever needed, backend/Endpoints/
// RevenueAdminEndpoints.cs's one query is the place to add a date filter.
export default function AdminRevenuePage() {
  const { adminKey } = useAdminKey();
  const [revenue, setRevenue] = useState<AdminRevenue | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getRevenue(adminKey)
      .then(setRevenue)
      .catch((err) => {
        if (err instanceof AdminUnauthorizedError) return;
        setError('Failed to load revenue.');
      });
  }, [adminKey]);

  return (
    <main>
      <section className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6">
        <h1 className="text-2xl font-semibold text-slate-950">Revenue</h1>
        <p className="mt-1 text-sm text-slate-600">
          Lifetime totals across every user — see a specific user&apos;s own payments on their profile
          page.
        </p>

        {error && <p className="mt-4 text-sm text-red-600">{error}</p>}

        {revenue === null && !error && <p className="mt-6 text-sm text-slate-500">Loading…</p>}

        {revenue && (
          <>
            <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
              <StatCard label="Total revenue" value={`€${revenue.totalRevenueEur}`} />
              <StatCard label="Paying users" value={String(revenue.payingUserCount)} />
              <StatCard label="Paid purchases" value={String(revenue.paidPurchaseCount)} />
              <StatCard
                label="Refunded"
                value={`€${revenue.totalRefundedEur}`}
                sub={`${revenue.refundedPurchaseCount} purchase${revenue.refundedPurchaseCount === 1 ? '' : 's'}`}
              />
            </div>

            <div className="mt-6 rounded-3xl border border-slate-200 bg-white p-5">
              <h2 className="text-sm font-semibold text-slate-900">Revenue by tier</h2>
              <div className="mt-4 space-y-3">
                <TierRow label="Tier 1" amountEur={revenue.tier1RevenueEur} totalEur={revenue.totalRevenueEur} />
                <TierRow label="Tier 2" amountEur={revenue.tier2RevenueEur} totalEur={revenue.totalRevenueEur} />
                <TierRow label="Tier 3" amountEur={revenue.tier3RevenueEur} totalEur={revenue.totalRevenueEur} />
              </div>
            </div>
          </>
        )}
      </section>
    </main>
  );
}
