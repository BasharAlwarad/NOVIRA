import { cookies } from 'next/headers';
import { SESSION_COOKIE_NAME } from '@/lib/session-cookie';
import { ALL_PAYMENT_LINKS } from '@/lib/tier-pricing';

const API_BASE_URL = process.env.API_BASE_URL ?? 'http://localhost:5080';

// Every "Pay" button goes through here on its way to a Stripe Payment Link
// (added 2026-12-05 with the Stripe webhook). It adds the signed-in user's
// NOVIRA id as client_reference_id, which Stripe keeps on the checkout
// session — so the webhook can record the payment for the right account
// even if the user never comes back to the redirect page.
//
// Only redirects to one of the app's own configured Payment Links (never
// an arbitrary ?to= URL). If the user isn't signed in or the lookup fails,
// it still sends them to the plain link: the redirect back to /account can
// record the payment once they sign in, and the webhook puts an unmatched
// payment on the Revenue page rather than losing it.
export async function GET(request: Request) {
  const to = new URL(request.url).searchParams.get('to') ?? '';
  if (!ALL_PAYMENT_LINKS.includes(to)) {
    return Response.json({ message: 'Unknown payment link.' }, { status: 400 });
  }

  const target = new URL(to);
  const sessionToken = (await cookies()).get(SESSION_COOKIE_NAME)?.value;
  if (sessionToken) {
    try {
      const me = await fetch(`${API_BASE_URL}/auth/me`, {
        headers: { 'X-Session-Token': sessionToken },
        cache: 'no-store',
      });
      if (me.ok) {
        const { id } = (await me.json()) as { id?: string };
        if (id) {
          target.searchParams.set('client_reference_id', id);
        }
      }
    } catch {
      // Fall through to the plain link — see above.
    }
  }

  return Response.redirect(target.toString(), 302);
}
