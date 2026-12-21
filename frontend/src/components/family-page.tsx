import Link from 'next/link';
import { headers } from 'next/headers';
import { FamilyPlanView } from '@/components/family-plan-view';
import { SiteFooter } from '@/components/site-footer';
import { SiteNav } from '@/components/site-nav';
import { isRateLimited } from '@/lib/rate-limit';
import { backendClientHeaders, clientAddress } from '@/lib/client-address';
import { localizedHref, type Lang } from '@/lib/i18n';
import { FAMILY_VIEW_MESSAGES } from '@/lib/i18n/messages/my-plan';
import type { FamilySharePublic } from '@/lib/contracts/family-share';

const API_BASE_URL = process.env.API_BASE_URL ?? 'http://localhost:5080';
const RATE_LIMIT = { windowMs: 10 * 60 * 1000, maxRequests: 30 };

// G14 "Share with family". The token is the only key, so the page is never
// indexed and never sends itself as a referrer to the official sites it links
// (each route's metadata). Shared by /family/<token> and /ar/family/<token>
// (§1.7 stage D3b): same token, same backend call, only the language differs.
type Loaded = { kind: 'ok'; data: FamilySharePublic } | { kind: 'gone' } | { kind: 'busy' } | { kind: 'error' };

async function loadShare(token: string): Promise<Loaded> {
  const ip = clientAddress(await headers());
  if (isRateLimited(`family:${ip}`, RATE_LIMIT)) return { kind: 'busy' };
  if (token.length < 20 || token.length > 100) return { kind: 'gone' };
  try {
    const response = await fetch(`${API_BASE_URL}/family-share/view/${encodeURIComponent(token)}`, {
      cache: 'no-store',
      headers: backendClientHeaders(ip),
    });
    if (response.status === 404) return { kind: 'gone' };
    if (response.status === 429) return { kind: 'busy' };
    if (!response.ok) return { kind: 'error' };
    return { kind: 'ok', data: (await response.json()) as FamilySharePublic };
  } catch {
    return { kind: 'error' };
  }
}

export async function FamilyPage({ token, lang = 'en' }: { token: string; lang?: Lang }) {
  const loaded = await loadShare(token);
  const t = FAMILY_VIEW_MESSAGES[lang];

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900 print:bg-white">
      <div className="print:hidden">
        <SiteNav lang={lang} />
      </div>
      <section className="mx-auto w-full max-w-3xl px-4 py-12 sm:px-6 print:py-0">
        {loaded.kind === 'ok' ? (
          <FamilyPlanView snapshot={loaded.data.snapshot} createdAt={loaded.data.createdAt} lang={lang} />
        ) : (
          <div className="rounded-2xl border border-slate-200 bg-white p-6" data-testid="family-unavailable">
            <h1 className="text-xl font-semibold text-slate-950">{t.unavailableTitle}</h1>
            <p className="mt-2 text-sm leading-6 text-slate-700">{t[loaded.kind]}</p>
            <p className="mt-4 text-sm">
              <Link href={localizedHref('/', lang)} className="font-semibold text-emerald-700 underline underline-offset-2">
                {t.whatIs}
              </Link>
            </p>
          </div>
        )}
      </section>
      <div className="print:hidden">
        <SiteFooter lang={lang} />
      </div>
    </main>
  );
}
