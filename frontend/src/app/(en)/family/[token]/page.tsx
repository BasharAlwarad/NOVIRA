import type { Metadata } from 'next';
import Link from 'next/link';
import { headers } from 'next/headers';
import { FamilyPlanView } from '@/components/family-plan-view';
import { SiteFooter } from '@/components/site-footer';
import { SiteNav } from '@/components/site-nav';
import { isRateLimited } from '@/lib/rate-limit';
import type { FamilySharePublic } from '@/lib/contracts/family-share';

const API_BASE_URL = process.env.API_BASE_URL ?? 'http://localhost:5080';
const RATE_LIMIT = { windowMs: 10 * 60 * 1000, maxRequests: 30 };

// G14 "Share with family". The token is the only key, so the page is never
// indexed and never sends itself as a referrer to the official sites it links.
export const metadata: Metadata = {
  title: 'A plan to Germany, shared with you',
  robots: { index: false, follow: false },
  referrer: 'no-referrer',
};

type Loaded = { kind: 'ok'; data: FamilySharePublic } | { kind: 'gone' } | { kind: 'busy' } | { kind: 'error' };

async function loadShare(token: string): Promise<Loaded> {
  const ip = (await headers()).get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
  if (isRateLimited(`family:${ip}`, RATE_LIMIT)) return { kind: 'busy' };
  if (token.length < 20 || token.length > 100) return { kind: 'gone' };
  try {
    const response = await fetch(`${API_BASE_URL}/family-share/view/${encodeURIComponent(token)}`, { cache: 'no-store' });
    if (response.status === 404) return { kind: 'gone' };
    if (response.status === 429) return { kind: 'busy' };
    if (!response.ok) return { kind: 'error' };
    return { kind: 'ok', data: (await response.json()) as FamilySharePublic };
  } catch {
    return { kind: 'error' };
  }
}

const MESSAGES: Record<Exclude<Loaded['kind'], 'ok'>, string> = {
  gone: 'This link doesn’t work any more. The person who shared it may have turned it off, or it is older than 90 days. Ask them to share a new one.',
  busy: 'Too many requests right now. Please try again in a few minutes.',
  error: 'We couldn’t load this plan right now. Please try again later.',
};

export default async function FamilyPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const loaded = await loadShare(token);

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900 print:bg-white">
      <div className="print:hidden">
        <SiteNav />
      </div>
      <section className="mx-auto w-full max-w-3xl px-4 py-12 sm:px-6 print:py-0">
        {loaded.kind === 'ok' ? (
          <FamilyPlanView snapshot={loaded.data.snapshot} createdAt={loaded.data.createdAt} />
        ) : (
          <div className="rounded-2xl border border-slate-200 bg-white p-6" data-testid="family-unavailable">
            <h1 className="text-xl font-semibold text-slate-950">This plan isn&apos;t available</h1>
            <p className="mt-2 text-sm leading-6 text-slate-700">{MESSAGES[loaded.kind]}</p>
            <p className="mt-4 text-sm">
              <Link href="/" className="font-semibold text-emerald-700 underline underline-offset-2">
                What is NOVIRA?
              </Link>
            </p>
          </div>
        )}
      </section>
      <div className="print:hidden">
        <SiteFooter />
      </div>
    </main>
  );
}
