import { cookies } from 'next/headers';
import { SESSION_COOKIE_NAME } from '@/lib/session-cookie';

const API_BASE_URL = process.env.API_BASE_URL ?? 'http://localhost:5080';

// Redirects to the Stripe-hosted invoice for one of the user's own payments
// — a real 302 so the Plan tab can use a plain <a target="_blank">, not a
// fetch-then-window.open() (popup blockers swallow those; see
// api/messages/[id]/attachment/route.ts). On failure it lands back on the
// Plan tab with ?invoice=unavailable, which shows a short notice, instead of
// a raw JSON error page in the new tab.
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const cookieStore = await cookies();
  const sessionToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;

  if (!sessionToken) {
    return Response.redirect(new URL('/signin', request.url), 302);
  }

  const backendResponse = await fetch(`${API_BASE_URL}/purchases/${encodeURIComponent(id)}/invoice`, {
    headers: { 'X-Session-Token': sessionToken },
    cache: 'no-store',
  });

  const text = await backendResponse.text();
  const data = text ? JSON.parse(text) : null;

  if (!backendResponse.ok || typeof data?.url !== 'string') {
    return Response.redirect(new URL('/account/plan?invoice=unavailable', request.url), 302);
  }

  return Response.redirect(data.url, 302);
}
