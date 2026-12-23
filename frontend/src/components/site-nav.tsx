'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
import { getCurrentUser, logout } from '@/lib/api/auth';
import { listMyMessages, markAllMessagesRead } from '@/lib/api/messages';
import type { EffectiveTier } from '@/lib/contracts/account';
import { usePolling } from '@/hooks/usePolling';
import { useLiveMessages } from '@/hooks/useLiveMessages';
import { MessagesPanel } from '@/components/messages-panel';
import { TierBadge } from '@/components/tier-badge';
import { EFFECTIVE_TIER_ICON_CONFIG } from '@/components/current-tier-badge';
import type { Lang } from '@/lib/i18n';
import { englishPath, isArabicPath, languageVersions, localizedHref } from '@/lib/i18n';
import { Check, ChevronDown, Globe } from 'lucide-react';
import { NAV_MESSAGES } from '@/lib/i18n/messages/chrome';

// Labels: lib/i18n/messages/chrome.ts (English and Arabic, §1.7).
const navLinks = [
  { key: 'services', href: '/#services' },
  { key: 'guides', href: '/guides' },
  { key: 'about', href: '/about' },
  { key: 'contact', href: '/#contact' },
] as const;

// Slower than the account page's own poll (SiteNav renders on every page,
// so this fires far more often across a session) — the badge just needs to
// eventually catch up, not be instant. See CLAUDE.md's messaging entry for
// why polling was chosen over WebSockets/SSE.
const UNREAD_POLL_INTERVAL_MS = 45_000;

// Signed-in state is checked client-side via /api/auth/me (same call
// SignupPrompt.tsx already makes) — this is the "reserved for account/login
// controls once auth exists" slot the component originally called out.
// Kept simple: three states (unknown while loading, signed-out, signed-in),
// no flash of the wrong state is worth engineering around yet at this scale.
// lang: the page's language; when left out it follows the address (/ar... is Arabic).
export function SiteNav({ lang: langProp }: { lang?: Lang } = {}) {
  const pathname = usePathname();
  const lang: Lang = langProp ?? (isArabicPath(pathname) ? 'ar' : 'en');
  const m = NAV_MESSAGES[lang];
  const href = (path: string) => localizedHref(path, lang);
  const router = useRouter();
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  const [hasUnread, setHasUnread] = useState(false);
  const [effectiveTier, setEffectiveTier] = useState<EffectiveTier | null>(null);
  // For the account dropdown's header row (2026-11-07) — same "name, email,
  // plan" header SaaSFrame's profile-menu research described.
  const [email, setEmail] = useState<string | null>(null);
  // Gates the "Assessment" nav link (point 4) — doesn't make sense to keep
  // inviting someone to retake the assessment once they already have a
  // profile from it.
  const [hasProfile, setHasProfile] = useState(false);

  // Best-effort — a failed fetch just means a stale/missing badge, not
  // worth surfacing as an error on every page that renders the nav. A
  // presence dot now (2026-09-30), not a count — the founder's own
  // correction, matching the same change already made on the admin side.
  const refreshUnreadCount = useCallback(() => {
    listMyMessages()
      .then((messages) => {
        setHasUnread(messages.some((message) => message.readAt === null));
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    let cancelled = false;
    getCurrentUser()
      .then((user) => {
        if (cancelled) return;
        setSignedIn(user !== null);
        setEffectiveTier(user?.effectiveTier ?? null);
        setHasProfile(user?.hasProfile ?? false);
        setEmail(user?.email ?? null);

        if (user !== null) {
          refreshUnreadCount();
        }
      })
      .catch(() => {
        if (!cancelled) {
          setSignedIn(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [refreshUnreadCount]);

  // Tier2+ gets instant push instead of waiting up to 45s — see
  // useLiveMessages.ts's own comment for why this hook is a no-op for
  // Free/Tier1, who keep exactly this poll as before.
  const isLiveTier = effectiveTier === 'Tier2' || effectiveTier === 'Tier3';
  usePolling(refreshUnreadCount, UNREAD_POLL_INTERVAL_MS, signedIn === true && !isLiveTier);

  // Found live 2026-09-30: a message arriving while the user is already ON
  // /account (watching it appear in the thread there) still lit up this
  // badge, because this hook only ever incremented a local tally — it never
  // checked whether the user was already looking at it. Same "already
  // viewing marks it seen" fix as the admin side: being on /account when a
  // push lands is itself proof it's been seen, so mark it read immediately
  // instead of flagging it as unread.
  useLiveMessages(effectiveTier, () => {
    // Messages live on /account/messages since /account split into tabs
    // (2026-12-03) — that's now the page where a live push is "already
    // seen." (The floating button is hidden there, so it can't double up.)
    if (englishPath(pathname) === '/account/messages') {
      markAllMessagesRead().catch(() => {});
      setHasUnread(false);
    } else {
      setHasUnread(true);
    }
  });

  // Moved here from account/page.tsx's own AccountMenu (2026-11-07) — sign
  // out is now reachable from the nav's account dropdown on every page, not
  // just from within /account itself.
  const handleLogout = async () => {
    await logout();
    router.push(href('/'));
  };

  return (
    <>
    <header className="sticky top-0 z-50 border-b border-white/10 bg-slate-950/90 backdrop-blur-xl">
      <div className="mx-auto flex w-full max-w-7xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
        {/* min-w-0 + truncate: without it, flex children never shrink below
            their text's natural content width, so at narrow (mobile) widths
            this block and the button group on the right fought for space —
            found live via a real measured 4-9px of horizontal page overflow
            at 390px width, with "Sign in"/"My matches" visibly overlapping
            the subtitle text. shrink-0 on the button group (below) means
            it's always this block that gives way, never the buttons.

            On mobile specifically, the founder wanted more than truncation
            — the icon stacks above the wordmark instead of sitting beside
            it (flex-col, reverting to the original side-by-side flex-row
            at sm:), both shrink, and the subtitle (the actual space-hog)
            is dropped entirely rather than just truncated. Desktop (sm:+)
            is untouched — full-size icon, side-by-side, subtitle shown. */}
        <Link
          href={href('/')}
          className="group flex min-w-0 flex-col items-start gap-1 text-white sm:flex-row sm:items-center sm:gap-3"
        >
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-emerald-400/15 text-xs font-black text-emerald-300 ring-1 ring-emerald-400/30 transition group-hover:bg-emerald-400/25 sm:h-11 sm:w-11 sm:rounded-2xl sm:text-lg">
            N
          </div>
          <div className="min-w-0">
            <p className="truncate text-xs font-semibold uppercase tracking-[0.2em] text-emerald-200 sm:text-sm sm:tracking-[0.28em]">
              NOVIRA
            </p>
            <p className="hidden truncate text-xs text-slate-300 sm:block">
              {m.tagline}
            </p>
          </div>
        </Link>

        <nav aria-label={m.primaryLabel} className="hidden shrink-0 items-center gap-6 md:flex">
          {/* Doesn't make sense to keep inviting a retake once a profile
              already exists (point 4) — signed-out visitors and fresh
              signups with no profile yet still see it. */}
          {!hasProfile && (
            <Link
              href={href('/assessment')}
              className="text-sm font-medium text-slate-300 transition hover:text-white"
            >
              {m.assessment}
            </Link>
          )}
          {navLinks.map((link) => (
            <Link
              key={link.key}
              href={href(link.href)}
              className="text-sm font-medium text-slate-300 transition hover:text-white"
            >
              {m.links[link.key]}
            </Link>
          ))}
          {signedIn && effectiveTier && (
            <>
              <Link
                href={href('/matches')}
                className="text-sm font-medium text-slate-300 transition hover:text-white"
              >
                {m.myMatches}
              </Link>
              <AccountNavMenu
                effectiveTier={effectiveTier}
                email={email}
                hasUnread={hasUnread}
                onLogout={handleLogout}
                variant="desktop"
                lang={lang}
              />
            </>
          )}
          {signedIn === false && (
            <Link
              href={href('/signin')}
              className="text-sm font-medium text-slate-300 transition hover:text-white"
            >
              {m.signIn}
            </Link>
          )}
          <LanguageSwitch pathname={pathname} lang={lang} />
        </nav>

        <div className="flex shrink-0 items-center gap-3 md:hidden">
          <LanguageSwitch pathname={pathname} lang={lang} />
          {signedIn === false && (
            <Link
              href={href('/signin')}
              className="text-sm font-medium text-slate-300 transition hover:text-white"
            >
              {m.signIn}
            </Link>
          )}
          {signedIn && (
            <Link
              href={href('/matches')}
              className="text-sm font-medium text-slate-300 transition hover:text-white"
            >
              {m.myMatches}
            </Link>
          )}
          {signedIn && effectiveTier ? (
            <AccountNavMenu
              effectiveTier={effectiveTier}
              email={email}
              hasUnread={hasUnread}
              onLogout={handleLogout}
              variant="mobile"
              lang={lang}
            />
          ) : !englishPath(pathname).startsWith('/assessment') ? (
            // Hidden on the assessment itself — a button to start what
            // you're already doing (docs/product/App-Review.md C4, 2026-12-06).
            <Link
              href={href('/assessment')}
              className="btn btn-sm rounded-full border-0 bg-emerald-400 text-slate-950 hover:bg-emerald-300"
            >
              {m.freeAssessment}
            </Link>
          ) : null}
        </div>
      </div>
    </header>
      {signedIn && effectiveTier && englishPath(pathname) !== '/account/messages' && (
        <FloatingContactButton
          effectiveTier={effectiveTier}
          lang={lang}
          hasUnread={hasUnread}
          onOpen={() => setHasUnread(false)}
        />
      )}
    </>
  );
}

// The nav's single account control (2026-11-07) — replaces what used to be
// two separate things: a plain "My account" link here, plus a standalone
// "Account settings" dropdown (Sign out / Delete account) that only
// appeared once you were already on /account. Research (SaaSFrame's
// profile-menu pattern, OneSignal's unified account dropdown) consistently
// puts plan status, account info, and settings/sign-out together in one
// menu anchored on the account control, not spread across two places —
// also closes a real complaint found live: the tier medallion showing both
// here AND again on /account's own page header read as the same cue shown
// twice. The medallion now lives only here; /account's page header lost
// its own copy of it entirely. "Delete account" left this menu on
// 2026-12-23 (UI/UX peers study): it now sits under Account settings at the
// bottom of /account/plan.
function AccountNavMenu({
  effectiveTier,
  email,
  hasUnread,
  onLogout,
  variant,
  lang,
}: {
  effectiveTier: EffectiveTier;
  email: string | null;
  hasUnread: boolean;
  onLogout: () => void;
  // 'desktop': plain text link styling, inline in the nav row. 'mobile':
  // the existing solid-emerald pill button styling — same visual treatment
  // each already had as a plain link, just now a dropdown trigger instead.
  variant: 'desktop' | 'mobile';
  lang: Lang;
}) {
  const m = NAV_MESSAGES[lang];
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const config = EFFECTIVE_TIER_ICON_CONFIG[effectiveTier];

  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [open]);

  return (
    <div ref={menuRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        aria-haspopup="menu"
        aria-expanded={open}
        className={
          variant === 'desktop'
            ? 'flex items-center gap-1.5 text-sm font-medium text-slate-300 transition hover:text-white'
            : 'btn btn-sm rounded-full border-0 bg-emerald-400 text-slate-950 hover:bg-emerald-300'
        }
      >
        <TierBadge icon={config.icon} variant={config.variant} size="xs" />
        {m.myAccount}
        {hasUnread && (
          <span
            className={`h-2 w-2 rounded-full ${variant === 'desktop' ? 'bg-emerald-400' : 'bg-slate-950/60'}`}
            aria-label={m.newMessage}
          />
        )}
        <svg viewBox="0 0 20 20" fill="currentColor" className="h-3.5 w-3.5 opacity-70" aria-hidden="true">
          <path
            fillRule="evenodd"
            d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z"
            clipRule="evenodd"
          />
        </svg>
      </button>

      {open && (
        <div
          role="menu"
          className="absolute inset-e-0 top-full z-10 mt-2 w-56 overflow-hidden rounded-2xl border border-slate-200 bg-white py-1.5 shadow-[0_16px_48px_rgba(15,23,42,0.12)]"
        >
          <div className="flex items-start gap-2 border-b border-slate-100 px-4 py-3">
            <TierBadge icon={config.icon} variant={config.variant} size="xs" />
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-slate-900">{config.label}</p>
              {email && <p className="truncate text-[11px] text-slate-500">{email}</p>}
            </div>
          </div>
          <Link
            href={localizedHref('/account', lang)}
            role="menuitem"
            onClick={() => setOpen(false)}
            className="block w-full px-4 py-2 text-start text-sm text-slate-700 hover:bg-slate-50"
          >
            {m.myAccount}
          </Link>
          <button
            type="button"
            role="menuitem"
            onClick={onLogout}
            className="block w-full px-4 py-2 text-start text-sm text-slate-700 hover:bg-slate-50"
          >
            {m.signOut}
          </button>
        </div>
      )}
    </div>
  );
}

// The floating contact icon (point 3 of the 2026-10-04 UI/UX hardening
// pass) — a slide-up drawer around the exact same MessagesPanel the
// dedicated /account/messages page uses, so this is never a second,
// divergent implementation of the conversation. Only rendered once signed
// in; messaging has no meaning for an anonymous visitor.
function FloatingContactButton({
  effectiveTier,
  lang,
  hasUnread,
  onOpen,
}: {
  effectiveTier: EffectiveTier;
  hasUnread: boolean;
  onOpen: () => void;
  lang: Lang;
}) {
  const m = NAV_MESSAGES[lang];
  const [open, setOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);

  // Proper dialog behaviour (docs/product/App-Review.md D5, 2026-12-06): focus moves
  // into the drawer when it opens, Tab stays inside it, Escape closes it,
  // and focus returns to the button afterwards — what screen-reader and
  // keyboard users expect from a modal.
  useEffect(() => {
    if (!open) return;
    const dialog = dialogRef.current;
    const opener = buttonRef.current;
    dialog?.focus();

    const handleKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
        return;
      }
      if (event.key !== 'Tab' || !dialog) return;
      const focusable = Array.from(
        dialog.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ),
      );
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && (document.activeElement === first || document.activeElement === dialog)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      opener?.focus();
    };
  }, [open]);

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        onClick={() => {
          setOpen(true);
          onOpen();
        }}
        aria-label={m.contactUs}
        aria-haspopup="dialog"
        className="fixed bottom-5 inset-e-5 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-400 text-slate-950 shadow-lg shadow-emerald-950/30 transition hover:bg-emerald-300"
      >
        <svg viewBox="0 0 20 20" fill="currentColor" className="h-6 w-6" aria-hidden="true">
          <path
            fillRule="evenodd"
            d="M18 10c0 3.866-3.582 7-8 7a9.06 9.06 0 01-2.347-.306c-.584.296-1.925.864-4.181 1.234-.2.032-.352-.176-.273-.362.354-.836.674-1.95.77-2.966C2.249 13.016 2 11.57 2 10c0-3.866 3.582-7 8-7s8 3.134 8 7z"
            clipRule="evenodd"
          />
        </svg>
        {hasUnread && (
          <span
            className="absolute inset-e-0 top-0 h-3.5 w-3.5 rounded-full bg-red-500 ring-2 ring-white"
            aria-label={m.newMessage}
          />
        )}
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-end bg-slate-950/20 p-4"
          onClick={() => setOpen(false)}
        >
          <div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-label={m.messages}
            tabIndex={-1}
            onClick={(event) => event.stopPropagation()}
            className="w-full max-w-sm focus:outline-none"
          >
            <MessagesPanel effectiveTier={effectiveTier} heightClassName="h-[28rem]" onClose={() => setOpen(false)} />
          </div>
        </div>
      )}
    </>
  );
}

// The language menu (§1.7; UI/UX peers study, 2026-12-23): a globe with
// the current language, opening a list of the languages this page exists
// in, each in its own name with lang/hrefLang, the current one marked.
// Hidden on pages with one language only. Built as a menu now so German is
// one more entry in LANGUAGES. A disclosure (button + list of links), not
// an ARIA menu: the items are ordinary links. Links are plain <a>, not
// <Link>: each language has its own root layout (<html lang dir>), so it is
// a full page load anyway; visiting an /ar page sets the cookie to Arabic.
function LanguageSwitch({ pathname, lang }: { pathname: string; lang: Lang }) {
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const m = NAV_MESSAGES[lang];
  const versions = languageVersions(pathname);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: MouseEvent) => {
      if (!wrapperRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  if (versions.length < 2) return null;
  const current = versions.find((version) => version.lang === lang) ?? versions[0];

  return (
    <div ref={wrapperRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className="flex items-center gap-1.5 text-sm font-medium text-slate-300 transition hover:text-white"
        data-testid="language-switch"
      >
        <Globe aria-hidden="true" className="size-4" />
        <span className="sr-only">{m.language}: </span>
        {/* On a phone the name would squeeze the logo: globe and arrow
          only, the name still read out (it's in the accessible name). */}
        <span lang={current.lang} className="sr-only sm:not-sr-only">{current.name}</span>
        <ChevronDown aria-hidden="true" className="size-3.5" />
      </button>
      {open && (
        <ul
          aria-label={m.language}
          className="absolute inset-e-0 top-full z-50 mt-2 min-w-40 rounded-2xl border border-slate-200 bg-white p-1 shadow-lg"
          data-testid="language-menu"
        >
          {versions.map((version) => (
            <li key={version.lang}>
              {version.lang === lang ? (
                <span
                  aria-current="true"
                  lang={version.lang}
                  className="flex items-center justify-between gap-3 rounded-xl px-3 py-2 text-sm font-semibold text-slate-950"
                >
                  {version.name}
                  <Check aria-hidden="true" className="size-4 text-emerald-600" />
                </span>
              ) : (
                <a
                  href={version.href}
                  hrefLang={version.lang}
                  lang={version.lang}
                  onClick={(event) => {
                    // Keeps the page's own query (a deletion link's ?token=,
                    // a tab's ?section=), read at click time.
                    const url = new URL(version.href, window.location.origin);
                    new URLSearchParams(window.location.search).forEach((value, key) => {
                      if (key !== 'lang') url.searchParams.set(key, value);
                    });
                    event.currentTarget.href = url.pathname + url.search;
                  }}
                  className="block rounded-xl px-3 py-2 text-sm text-slate-700 hover:bg-slate-100 focus:bg-slate-100 focus:outline-none"
                >
                  {version.name}
                </a>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
