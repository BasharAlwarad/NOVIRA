'use client';

import { useEffect, useState } from 'react';
import { AdminUnauthorizedError, getMatchAnalytics } from '@/lib/api/admin-users';
import type { AdminMatchAnalytics, AdminReasonCount } from '@/lib/contracts/admin-match-analytics';
import { NOT_INTERESTED_REASON_LABELS, REJECTED_REASON_LABELS } from '@/lib/match-status';
import { useAdminKey } from '@/hooks/useAdminKey';

// Below this many, a percentage says more about chance than about the
// listing/provider/fit label, so the rate is shown greyed with a note.
const MIN_SAMPLE = 5;
const OPPORTUNITIES_SHOWN_FIRST = 20;

const REASON_LABELS: Record<string, string> = {
  ...NOT_INTERESTED_REASON_LABELS,
  ...REJECTED_REASON_LABELS,
  Other: 'Other',
  NoReason: 'No reason picked',
};

function reasonLabel(reason: string): string {
  return REASON_LABELS[reason] ?? reason;
}

function Rate({ part, whole }: { part: number; whole: number }) {
  if (whole === 0) return <span className="text-slate-300">—</span>;
  const pct = Math.round((part / whole) * 100);
  if (whole < MIN_SAMPLE) {
    return (
      <span className="text-slate-400" title={`Fewer than ${MIN_SAMPLE} — too few to read much into`}>
        {pct}%*
      </span>
    );
  }
  return <span className="font-semibold text-slate-900">{pct}%</span>;
}

function StatCard({ label, value, sub }: { label: string; value: number; sub?: string }) {
  return (
    <div className="rounded-3xl border border-slate-200 bg-white p-4">
      <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">{label}</p>
      <p className="mt-1 text-2xl font-bold text-slate-950">{value}</p>
      {sub && <p className="mt-0.5 text-xs text-slate-500">{sub}</p>}
    </div>
  );
}

function ReasonBars({ title, reasons }: { title: string; reasons: AdminReasonCount[] }) {
  const total = reasons.reduce((sum, r) => sum + r.count, 0);
  return (
    <div className="rounded-3xl border border-slate-200 bg-white p-5">
      <h2 className="text-sm font-semibold text-slate-900">{title}</h2>
      {total === 0 ? (
        <p className="mt-3 text-sm text-slate-500">Nothing marked yet.</p>
      ) : (
        <div className="mt-4 space-y-2.5">
          {reasons.map((r) => {
            const pct = Math.round((r.count / total) * 100);
            return (
              <div key={r.reason}>
                <div className="flex items-baseline justify-between gap-3 text-sm">
                  <p className="text-slate-700">{reasonLabel(r.reason)}</p>
                  <p className="shrink-0 text-slate-500">
                    {r.count} <span className="text-slate-400">({pct}%)</span>
                  </p>
                </div>
                <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-slate-100">
                  <div className="h-full rounded-full bg-emerald-500" style={{ width: `${pct}%` }} />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// Founder analytics over every user's match tracker (docs/engineering/studies/Match-Activity-Study.md
// step 6). Aggregate only — a single user's activity lives on their own
// admin profile page. Everything is self-reported by users.
export default function AdminMatchAnalyticsPage() {
  const { adminKey } = useAdminKey();
  const [data, setData] = useState<AdminMatchAnalytics | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showAllOpportunities, setShowAllOpportunities] = useState(false);

  useEffect(() => {
    getMatchAnalytics(adminKey)
      .then(setData)
      .catch((err) => {
        if (err instanceof AdminUnauthorizedError) return;
        setError('Failed to load match analytics.');
      });
  }, [adminKey]);

  const opportunities = data
    ? showAllOpportunities
      ? data.opportunities
      : data.opportunities.slice(0, OPPORTUNITIES_SHOWN_FIRST)
    : [];

  return (
    <main>
      <section className="mx-auto w-full max-w-4xl px-4 py-10 sm:px-6">
        <h1 className="text-2xl font-semibold text-slate-950">Match analytics</h1>
        <p className="mt-1 text-sm text-slate-600">
          What users do with their matches, across every account. All of it is self-reported — users mark it
          themselves and NOVIRA never sees the real outcome. Rates marked * rest on fewer than {MIN_SAMPLE}{' '}
          applications.
        </p>

        {error && <p className="mt-4 text-sm text-red-600">{error}</p>}
        {data === null && !error && <p className="mt-6 text-sm text-slate-500">Loading…</p>}

        {data && (
          <>
            <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <StatCard label="Users active" value={data.totals.usersWithActivity} />
              <StatCard label="Matches shown" value={data.totals.shown} sub={`${data.totals.openedSource} official page opened`} />
              <StatCard label="Saved" value={data.totals.saved} />
              <StatCard label="Hidden" value={data.totals.hidden} />
              <StatCard label="Applied" value={data.totals.applied} sub={`${data.totals.waiting} still waiting`} />
              <StatCard label="Interview" value={data.totals.interview} />
              <StatCard label="Offer / admitted" value={data.totals.offer} />
              <StatCard
                label="Closed, no offer"
                value={data.totals.rejected + data.totals.noResponse + data.totals.withdrawn}
                sub={`${data.totals.rejected} rejected · ${data.totals.noResponse} no reply · ${data.totals.withdrawn} withdrew`}
              />
            </div>

            <div className="mt-6 grid gap-4 md:grid-cols-2">
              <ReasonBars title="Why matches get hidden" reasons={data.hideReasons} />
              <ReasonBars title="Rejection reasons (as users report them)" reasons={data.rejectionReasons} />
            </div>

            <div className="mt-6 rounded-3xl border border-slate-200 bg-white p-5">
              <h2 className="text-sm font-semibold text-slate-900">Fit label vs. outcome</h2>
              <p className="mt-1 text-xs text-slate-500">
                The fit label the user saw when they marked the application. &ldquo;Unknown&rdquo; = marked before
                the history existed, or no longer a match at that moment.
              </p>
              {data.fitOutcomes.length === 0 ? (
                <p className="mt-3 text-sm text-slate-500">No applications marked yet.</p>
              ) : (
                <div className="mt-3 overflow-x-auto">
                  <table className="w-full min-w-[34rem] text-start text-sm">
                    <thead className="text-xs text-slate-400">
                      <tr>
                        <th className="py-2 pe-3 font-medium">Fit label</th>
                        <th className="py-2 pe-3 font-medium">Applied</th>
                        <th className="py-2 pe-3 font-medium">Interview</th>
                        <th className="py-2 pe-3 font-medium">Offer</th>
                        <th className="py-2 pe-3 font-medium">Rejected</th>
                        <th className="py-2 pe-3 font-medium">No reply</th>
                        <th className="py-2 font-medium">Waiting</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-slate-700">
                      {data.fitOutcomes.map((f) => (
                        <tr key={f.fitLabel}>
                          <td className="py-2 pe-3 font-medium text-slate-900">{f.fitLabel}</td>
                          <td className="py-2 pe-3">{f.applied}</td>
                          <td className="py-2 pe-3">
                            {f.interview} · <Rate part={f.interview} whole={f.applied} />
                          </td>
                          <td className="py-2 pe-3">
                            {f.offer} · <Rate part={f.offer} whole={f.applied} />
                          </td>
                          <td className="py-2 pe-3">{f.rejected}</td>
                          <td className="py-2 pe-3">{f.noResponse}</td>
                          <td className="py-2">{f.waiting}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="mt-6 rounded-3xl border border-slate-200 bg-white p-5">
              <h2 className="text-sm font-semibold text-slate-900">Who answers applicants</h2>
              <p className="mt-1 text-xs text-slate-500">
                Response rate = heard back (interview, offer or rejection) out of everyone who heard back or marked
                &ldquo;no response&rdquo;. Still-waiting and withdrawn applications aren&apos;t counted either way.
              </p>
              {data.providers.length === 0 ? (
                <p className="mt-3 text-sm text-slate-500">No applications marked yet.</p>
              ) : (
                <div className="mt-3 overflow-x-auto">
                  <table className="w-full min-w-[34rem] text-start text-sm">
                    <thead className="text-xs text-slate-400">
                      <tr>
                        <th className="py-2 pe-3 font-medium">Provider</th>
                        <th className="py-2 pe-3 font-medium">Applied</th>
                        <th className="py-2 pe-3 font-medium">Heard back</th>
                        <th className="py-2 pe-3 font-medium">No reply</th>
                        <th className="py-2 pe-3 font-medium">Waiting</th>
                        <th className="py-2 font-medium">Response rate</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-slate-700">
                      {data.providers.map((p) => (
                        <tr key={p.provider}>
                          <td className="py-2 pe-3 font-medium text-slate-900">{p.provider}</td>
                          <td className="py-2 pe-3">{p.applied}</td>
                          <td className="py-2 pe-3">{p.heardBack}</td>
                          <td className="py-2 pe-3">{p.noResponse}</td>
                          <td className="py-2 pe-3">{p.waiting}</td>
                          <td className="py-2">
                            <Rate part={p.heardBack} whole={p.heardBack + p.noResponse} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="mt-6 rounded-3xl border border-slate-200 bg-white p-5">
              <h2 className="text-sm font-semibold text-slate-900">By opportunity</h2>
              <p className="mt-1 text-xs text-slate-500">
                Listings someone has acted on or opened, most-hidden first. A listing many users hide for the same
                reason is worth a look — wrong data, or a matching weight that&apos;s off.
              </p>
              {data.opportunities.length === 0 ? (
                <p className="mt-3 text-sm text-slate-500">Nothing yet.</p>
              ) : (
                <ul className="mt-3 divide-y divide-slate-100">
                  {opportunities.map((o) => (
                    <li key={o.opportunityId} className="py-3">
                      <p className="text-sm font-semibold text-slate-900">
                        {o.title}
                        {o.isArchived && (
                          <span className="ms-2 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-500">
                            Archived
                          </span>
                        )}
                      </p>
                      <p className="text-xs text-slate-500">
                        {o.provider} · {o.path}
                      </p>
                      <p className="mt-1 text-xs text-slate-600">
                        Shown {o.shown} · Opened {o.openedSource} · Saved {o.saved} · Hidden {o.hidden}
                        {o.hidden > 0 && (
                          <span className="text-slate-500">
                            {' '}
                            ({o.hideReasons.map((r) => `${reasonLabel(r.reason)} ×${r.count}`).join(', ')})
                          </span>
                        )}{' '}
                        · Applied {o.applied}
                        {o.applied > 0 &&
                          ` (interview ${o.interview}, offer ${o.offer}, rejected ${o.rejected}, no reply ${o.noResponse})`}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
              {data.opportunities.length > OPPORTUNITIES_SHOWN_FIRST && (
                <button
                  type="button"
                  onClick={() => setShowAllOpportunities((v) => !v)}
                  className="mt-2 text-sm font-semibold text-emerald-700 hover:text-emerald-800"
                >
                  {showAllOpportunities ? 'Show fewer' : `Show all ${data.opportunities.length}`}
                </button>
              )}
            </div>
          </>
        )}
      </section>
    </main>
  );
}
