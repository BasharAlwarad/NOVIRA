'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  BarChart3,
  Briefcase,
  Crown,
  FileText,
  Inbox,
  Link2,
  LogOut,
  Menu,
  Users,
  Wallet,
  X,
  type LucideIcon,
} from 'lucide-react';
import { AdminKeyContext } from '@/hooks/useAdminKey';
import { AdminNavCountsContext } from '@/hooks/useAdminNavCounts';
import { getNavCounts } from '@/lib/api/admin-users';
import type { AdminNavCounts } from '@/lib/contracts/admin-users';
import { AdminReplyNotificationsContext } from '@/hooks/useAdminReplyNotifications';
import { useAdminLiveMessages } from '@/hooks/useAdminLiveMessages';

const ADMIN_KEY_STORAGE_KEY = 'novira.admin.key';

// Grouped sidebar (rebuilt 2026-12-03 — the founder's own ask, once the
// horizontally-scrolling top strip reached 7 items plus Log out and was
// clipping "Inbox" to "box" even on desktop). Same shape most admin
// consoles converge on (Stripe, Shopify, Vercel): a permanent left sidebar
// on wide screens, and on phones a top bar naming the current page plus a
// menu button that opens the same list as a drawer. The earlier
// "visible scroll strip beats a hidden drawer" reasoning (2026-11-07) held
// at 6 items; past that, a strip hides more than a drawer does. The
// drawer's discoverability cost is offset by the menu button's own dot
// whenever any section has something waiting.
type NavCountKey = keyof AdminNavCounts;

interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  countKey?: NavCountKey;
}

const NAV_GROUPS: { title: string; items: NavItem[] }[] = [
  {
    title: 'Work',
    items: [
      { label: 'Inbox', href: '/admin/inbox', icon: Inbox, countKey: 'inbox' },
      { label: 'Users', href: '/admin/users/profiles', icon: Users, countKey: 'users' },
      { label: 'CV requests', href: '/admin/cv-requests', icon: FileText, countKey: 'cvRequests' },
      { label: 'Tier 3 cases', href: '/admin/tier3-cases', icon: Crown, countKey: 'tier3Cases' },
    ],
  },
  {
    title: 'Catalog',
    items: [{ label: 'Opportunities', href: '/admin/opportunities', icon: Briefcase }],
  },
  {
    title: 'Business',
    items: [
      { label: 'Revenue', href: '/admin/revenue', icon: Wallet, countKey: 'revenue' },
      { label: 'Match analytics', href: '/admin/match-analytics', icon: BarChart3 },
    ],
  },
  // The backend route behind this page only exists in Development
  // (Program.cs), so the link only shows there too.
  ...(process.env.NODE_ENV === 'development'
    ? [{ title: 'Dev', items: [{ label: 'Dev links', href: '/admin/dev-links', icon: Link2 }] }]
    : []),
];

const ALL_NAV_ITEMS = NAV_GROUPS.flatMap((group) => group.items);

function isActive(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}

// The single admin gate — every /admin/* page used to duplicate this exact
// unlock form, sessionStorage read/write, and 401-clearing logic on its
// own. Centralized here so the key is entered once per browser tab (same
// sessionStorage-backed persistence as before, just no longer re-checked
// per page) and every admin page consumes it via useAdminKey(), with a
// real nav between sections instead of navigating by typing URLs.
//
// Deliberately does NOT re-prompt for the key on every page navigation —
// that would add friction without any real security gain, since the key
// sits in sessionStorage the whole time regardless of whether the UI
// re-asks for it. The actual safety valve for "don't leave this unlocked"
// is the Log out button below, not a re-auth-per-click flow.
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [adminKey, setAdminKeyState] = useState<string | null>(null);
  const [checked, setChecked] = useState(false);
  const [keyInput, setKeyInput] = useState('');
  const [unreadReplyUserIds, setUnreadReplyUserIds] = useState<Set<string>>(new Set());
  const [cvRequestsNeedingAttention, setCvRequestsNeedingAttention] = useState<Set<string>>(new Set());

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setAdminKeyState(window.sessionStorage.getItem(ADMIN_KEY_STORAGE_KEY));
    setChecked(true);
  }, []);

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [navCounts, setNavCounts] = useState<AdminNavCounts | null>(null);

  const refreshNavCounts = useCallback(() => {
    if (!adminKey) return;
    getNavCounts(adminKey)
      .then(setNavCounts)
      // Badges are a convenience — a failed count fetch just leaves the
      // previous numbers (or none) rather than blocking any page.
      .catch(() => {});
  }, [adminKey]);

  // Refresh on every navigation (most actions that change a count happen on
  // one page and are then followed by moving to another), plus a slow poll
  // so a long-open tab doesn't go stale.
  useEffect(() => {
    refreshNavCounts();
  }, [refreshNavCounts, pathname]);

  useEffect(() => {
    if (!adminKey) return;
    const interval = window.setInterval(refreshNavCounts, 60_000);
    return () => window.clearInterval(interval);
  }, [adminKey, refreshNavCounts]);

  // The drawer closes itself on navigation and on Escape.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setDrawerOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!drawerOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setDrawerOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [drawerOpen]);

  // Closes the gap found live 2026-09-30: a Tier2+ user's reply only ever
  // showed up on the admin's next manual page refresh. Tracks WHICH users
  // have an unseen reply (not a bare count, per the founder's own
  // correction) — the Users list renders a per-row note from this, and the
  // user's own detail page clears its entry via markUserReplySeen once
  // actually opened.
  useAdminLiveMessages(
    adminKey,
    (push) => {
      refreshNavCounts();
      setUnreadReplyUserIds((current) => {
        if (current.has(push.userId)) return current;
        const next = new Set(current);
        next.add(push.userId);
        return next;
      });
    },
    // A new CV request, or a pending one whose user's profile just changed
    // underneath it (2026-11-08) — see CvRequestAttentionPush's own
    // comment. Tracked by cvRequestId, not userId, since one user can have
    // several pending requests independently needing a look.
    (push) => {
      refreshNavCounts();
      setCvRequestsNeedingAttention((current) => {
        if (current.has(push.cvRequestId)) return current;
        const next = new Set(current);
        next.add(push.cvRequestId);
        return next;
      });
    }
  );

  const markUserReplySeen = useCallback((userId: string) => {
    setUnreadReplyUserIds((current) => {
      if (!current.has(userId)) return current;
      const next = new Set(current);
      next.delete(userId);
      return next;
    });
  }, []);

  // Visiting the queue itself is "I looked" — clears everything at once
  // rather than per-card, see this context's own comment for why.
  const clearCvRequestsAttention = useCallback(() => {
    setCvRequestsNeedingAttention((current) => (current.size === 0 ? current : new Set()));
  }, []);

  const handleUnlock = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    window.sessionStorage.setItem(ADMIN_KEY_STORAGE_KEY, keyInput);
    setAdminKeyState(keyInput);
  };

  const clearAdminKey = () => {
    window.sessionStorage.removeItem(ADMIN_KEY_STORAGE_KEY);
    setAdminKeyState(null);
  };

  // Avoids a one-frame flash of the unlock form before the sessionStorage
  // read above resolves.
  if (!checked) {
    return null;
  }

  if (!adminKey) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
        <form
          onSubmit={handleUnlock}
          className="w-full max-w-sm rounded-3xl border border-slate-200 bg-white p-8 shadow-sm"
        >
          <h1 className="text-lg font-semibold text-slate-950">Admin access</h1>
          <p className="mt-1 text-sm text-slate-600">Enter the admin key to continue.</p>
          <input
            type="password"
            value={keyInput}
            onChange={(event) => setKeyInput(event.target.value)}
            placeholder="Admin key"
            className="mt-4 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900 focus:border-emerald-400 focus:bg-white focus:outline-none focus:ring-4 focus:ring-emerald-100"
          />
          <button
            type="submit"
            className="mt-4 w-full rounded-full bg-emerald-400 px-4 py-3 text-sm font-semibold text-slate-950 transition hover:bg-emerald-300"
          >
            Unlock
          </button>
        </form>
      </main>
    );
  }

  const currentItem = ALL_NAV_ITEMS.find((item) => isActive(pathname, item.href));
  const hasAnythingWaiting =
    unreadReplyUserIds.size > 0 ||
    cvRequestsNeedingAttention.size > 0 ||
    (navCounts !== null && Object.values(navCounts).some((count) => count > 0));

  return (
    <AdminKeyContext.Provider value={{ adminKey, clearAdminKey }}>
      <AdminReplyNotificationsContext.Provider
        value={{ unreadReplyUserIds, markUserReplySeen, cvRequestsNeedingAttention, clearCvRequestsAttention }}
      >
        <AdminNavCountsContext.Provider value={{ refreshNavCounts }}>
          <div className="min-h-screen bg-slate-50">
            {/* Desktop: permanent sidebar. z-40 = the app's house z-index
              for fixed chrome (novira-ui-patterns); admin pages render no
              SiteNav or contact button, so nothing else claims this edge. */}
            <aside className="fixed inset-y-0 inset-s-0 z-40 hidden w-60 border-e border-slate-200 bg-white lg:flex">
              <SidebarContents
                pathname={pathname}
                counts={navCounts}
                liveInbox={unreadReplyUserIds.size > 0}
                liveCvRequests={cvRequestsNeedingAttention.size > 0}
                onLogout={clearAdminKey}
              />
            </aside>

            {/* Mobile: a top bar naming where you are, plus a menu button. */}
            <header className="sticky top-0 z-40 flex items-center gap-3 border-b border-slate-200 bg-white px-4 py-3 lg:hidden">
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                aria-label="Open admin menu"
                aria-expanded={drawerOpen}
                className="relative rounded-full p-2 text-slate-700 transition hover:bg-slate-100"
              >
                <Menu className="h-5 w-5" aria-hidden="true" />
                {hasAnythingWaiting && (
                  <span
                    className="absolute inset-e-1 top-1 h-2 w-2 rounded-full bg-emerald-500"
                    aria-label="Something needs attention"
                  />
                )}
              </button>
              <p className="min-w-0 truncate text-sm font-semibold text-slate-900">
                {currentItem?.label ?? 'Admin'}
              </p>
            </header>

            {drawerOpen && (
              <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Admin menu">
                <button
                  type="button"
                  aria-label="Close admin menu"
                  onClick={() => setDrawerOpen(false)}
                  className="absolute inset-0 bg-slate-900/40"
                />
                <div className="relative flex h-full w-72 max-w-[85vw] bg-white shadow-xl">
                  <button
                    type="button"
                    onClick={() => setDrawerOpen(false)}
                    aria-label="Close admin menu"
                    className="absolute inset-e-3 top-3 z-10 rounded-full p-2 text-slate-500 transition hover:bg-slate-100"
                  >
                    <X className="h-5 w-5" aria-hidden="true" />
                  </button>
                  <SidebarContents
                    pathname={pathname}
                    counts={navCounts}
                    liveInbox={unreadReplyUserIds.size > 0}
                    liveCvRequests={cvRequestsNeedingAttention.size > 0}
                    onLogout={clearAdminKey}
                  />
                </div>
              </div>
            )}

            <div className="lg:ps-60">{children}</div>
          </div>
        </AdminNavCountsContext.Provider>
      </AdminReplyNotificationsContext.Provider>
    </AdminKeyContext.Provider>
  );
}

function SidebarContents({
  pathname,
  counts,
  liveInbox,
  liveCvRequests,
  onLogout,
}: {
  pathname: string;
  counts: AdminNavCounts | null;
  liveInbox: boolean;
  liveCvRequests: boolean;
  onLogout: () => void;
}) {
  return (
    <div className="flex w-full flex-col overflow-y-auto px-3 py-5">
      <p className="px-3 text-sm font-bold tracking-tight text-slate-950">
        NOVIRA <span className="font-medium text-slate-400">admin</span>
      </p>

      <nav className="mt-6 flex-1 space-y-6" aria-label="Admin">
        {NAV_GROUPS.map((group) => (
          <div key={group.title}>
            <p className="px-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">{group.title}</p>
            <ul className="mt-2 space-y-0.5">
              {group.items.map((item) => {
                const active = isActive(pathname, item.href);
                const count = item.countKey && counts ? counts[item.countKey] : 0;
                // A live push (a user reply / new CV request) can arrive
                // between count refreshes — show the dot until the count
                // catches up, same signal the old top strip used.
                const liveDot =
                  count === 0 &&
                  ((item.href === '/admin/inbox' && liveInbox) || (item.href === '/admin/cv-requests' && liveCvRequests));
                const Icon = item.icon;
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      aria-current={active ? 'page' : undefined}
                      className={`flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-semibold transition ${
                        active ? 'bg-emerald-50 text-emerald-700' : 'text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span className="flex-1">{item.label}</span>
                      {count > 0 && (
                        <span
                          className={`min-w-5 rounded-full px-1.5 py-0.5 text-center text-[11px] font-bold ${
                            item.countKey === 'revenue' ? 'bg-red-100 text-red-700' : 'bg-emerald-100 text-emerald-800'
                          }`}
                          aria-label={`${count} waiting`}
                        >
                          {count}
                        </span>
                      )}
                      {liveDot && (
                        <span className="h-2 w-2 rounded-full bg-emerald-500" aria-label="Something new" />
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <button
        type="button"
        onClick={onLogout}
        className="mt-6 flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-semibold text-slate-500 transition hover:bg-slate-100 hover:text-slate-700"
      >
        <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
        Log out of admin
      </button>
    </div>
  );
}
