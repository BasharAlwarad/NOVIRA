'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  AdminUnauthorizedError,
  getInterviewPracticeCost,
  getRevenue,
  listUnrecordedPayments,
  resolveUnrecordedPayment,
} from '@/lib/api/admin-users';
import type { AdminInterviewPracticeCost, AdminRevenue, AdminUnrecordedPayment } from '@/lib/contracts/admin-users';
import { useAdminKey } from '@/hooks/useAdminKey';
import { useAdminNavCounts } from '@/hooks/useAdminNavCounts';

const TIER_LABELS: Record<AdminUnrecordedPayment['tier'], string> = {
  Tier1: 'Tier 1',
  Tier2: 'Tier 2',
  Tier3: 'Tier 3',
};

function formatAmount(payment: AdminUnrecordedPayment): string {
  if (payment.amountCents === null) return 'unknown amount';
  const currency = (payment.currency ?? '').toUpperCase();
  const symbol = currency === 'EUR' ? '€' : `${currency} `;
  return `${symbol}${(payment.amountCents / 100).toFixed(2).replace(/\.00$/, '')}`;
}

// A real Stripe charge that verify-session refused to record (added
// 2026-12-03, see backend/Models/UnrecordedPayment.cs). Each one is money
// taken with no access granted — the founder either grants access
// manually or refunds it in the Stripe dashboard, then marks it resolved
// here. "Resolve" is only a flag; it doesn't refund anything itself.
function UnrecordedPaymentsPanel() {
  const { adminKey } = useAdminKey();
  const { refreshNavCounts } = useAdminNavCounts();
  const [payments, setPayments] = useState<AdminUnrecordedPayment[] | null>(null);
  const [resolvingId, setResolvingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    listUnrecordedPayments(adminKey)
      .then(setPayments)
      .catch((err) => {
        if (err instanceof AdminUnauthorizedError) return;
        setError('Failed to load payments needing attention.');
      });
  }, [adminKey]);

  const handleResolve = async (id: string) => {
    setResolvingId(id);
    setError(null);
    try {
      const updated = await resolveUnrecordedPayment(adminKey, id);
      setPayments((current) => current?.map((p) => (p.id === id ? updated : p)) ?? null);
      refreshNavCounts();
    } catch (err) {
      if (err instanceof AdminUnauthorizedError) return;
      setError('Failed to mark that payment resolved.');
    } finally {
      setResolvingId(null);
    }
  };

  if (payments === null && !error) return null;

  const open = payments?.filter((p) => !p.resolvedAt) ?? [];
  const resolved = payments?.filter((p) => p.resolvedAt) ?? [];

  return (
    <div
      className={`mt-6 rounded-3xl border p-5 ${
        open.length > 0 ? 'border-red-200 bg-red-50/60' : 'border-slate-200 bg-white'
      }`}
    >
      <h2 className="text-sm font-semibold text-slate-900">Payments needing attention</h2>
      <p className="mt-1 text-xs text-slate-600">
        Stripe charged these, but they couldn&apos;t be matched to an account automatically. Grant access or
        refund in the Stripe dashboard, then mark each one resolved.
      </p>
      {error && <p className="mt-3 text-xs text-red-600">{error}</p>}
      {open.length === 0 && !error && <p className="mt-3 text-sm text-slate-500">Nothing waiting. 👍</p>}
      <ul className="mt-3 space-y-3">
        {open.map((payment) => (
          <li key={payment.id} className="rounded-2xl border border-red-200 bg-white p-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0">
                {payment.userId ? (
                  <Link
                    href={`/admin/users/profiles/${payment.userId}`}
                    className="break-all text-sm font-semibold text-emerald-700 underline underline-offset-2"
                  >
                    {payment.userEmail}
                  </Link>
                ) : (
                  <p className="break-all text-sm font-semibold text-slate-900">
                    {payment.userEmail} <span className="font-normal text-slate-500">(no matching account)</span>
                  </p>
                )}
                <p className="mt-1 text-sm text-slate-800">
                  {formatAmount(payment)} · {TIER_LABELS[payment.tier]} ·{' '}
                  {new Date(payment.createdAt).toLocaleString()}
                </p>
                <p className="mt-1 text-xs text-red-700">{payment.reason}</p>
                <p className="mt-1 break-all font-mono text-[11px] text-slate-400">{payment.stripeSessionId}</p>
              </div>
              <button
                type="button"
                onClick={() => handleResolve(payment.id)}
                disabled={resolvingId === payment.id}
                className="shrink-0 rounded-full border border-slate-200 bg-white px-4 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {resolvingId === payment.id ? 'Saving…' : 'Mark resolved'}
              </button>
            </div>
          </li>
        ))}
      </ul>
      {resolved.length > 0 && (
        <p className="mt-3 text-xs text-slate-400">
          {resolved.length} resolved earlier.
        </p>
      )}
    </div>
  );
}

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
      <p className="w-20 shrink-0 text-end text-sm text-slate-600">
        €{amountEur} <span className="text-slate-400">({pct}%)</span>
      </p>
    </div>
  );
}

// G15 (2026-12-21): what the AI interview-practice feedback costs. Its own
// fetch, so a failure here never hides the revenue figures.
function InterviewPracticeCostPanel() {
  const { adminKey } = useAdminKey();
  const [cost, setCost] = useState<AdminInterviewPracticeCost | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    getInterviewPracticeCost(adminKey)
      .then(setCost)
      .catch((err) => {
        if (err instanceof AdminUnauthorizedError) return;
        setFailed(true);
      });
  }, [adminKey]);

  const rows: [string, keyof AdminInterviewPracticeCost][] = [
    ['Last 7 days', 'last7Days'],
    ['Last 30 days', 'last30Days'],
    ['All time', 'allTime'],
  ];

  return (
    <div className="mt-6 rounded-3xl border border-slate-200 bg-white p-5">
      <h2 className="text-sm font-semibold text-slate-900">AI cost: interview practice</h2>
      <p className="mt-1 text-xs text-slate-500">
        Estimated from the real token counts of each AI feedback (Silver and Gold). Answers aren&apos;t stored.
      </p>
      {failed && <p className="mt-3 text-sm text-red-600">Failed to load interview practice cost.</p>}
      {cost === null && !failed && <p className="mt-3 text-sm text-slate-500">Loading…</p>}
      {cost && (
        <table className="mt-4 w-full text-sm">
          <thead>
            <tr className="text-start text-xs text-slate-500">
              <th className="pb-2 text-start font-medium">Period</th>
              <th className="pb-2 text-end font-medium">Answers</th>
              <th className="pb-2 text-end font-medium">People</th>
              <th className="pb-2 text-end font-medium">Estimated cost</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(([label, key]) => (
              <tr key={key} className="border-t border-slate-100">
                <td className="py-2 text-slate-700">{label}</td>
                <td className="py-2 text-end tabular-nums text-slate-900">{cost[key].answers}</td>
                <td className="py-2 text-end tabular-nums text-slate-900">{cost[key].people}</td>
                <td className="py-2 text-end tabular-nums text-slate-900">${cost[key].estimatedCostUsd.toFixed(3)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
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

        <UnrecordedPaymentsPanel />

        {revenue === null && !error && <p className="mt-6 text-sm text-slate-500">Loading…</p>}

        {revenue && (
          <>
            <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
              <StatCard label="Total revenue" value={`€${revenue.totalRevenueEur}`} />
              <StatCard label="Paying users" value={String(revenue.payingUserCount)} />
              <StatCard
                label="Paid purchases"
                value={String(revenue.paidPurchaseCount)}
                sub={
                  revenue.deletedAccountPurchaseCount > 0
                    ? `incl. ${revenue.deletedAccountPurchaseCount} from deleted accounts`
                    : undefined
                }
              />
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

        <InterviewPracticeCostPanel />
      </section>
    </main>
  );
}
