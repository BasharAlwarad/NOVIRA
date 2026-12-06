import { track } from '@/lib/analytics';
import type { PurchaseListItem, VerifySessionRequest, VerifySessionResponse } from '@/lib/contracts/purchases';

export class NotSignedInError extends Error {
  constructor() {
    super('Not signed in.');
    this.name = 'NotSignedInError';
  }
}

export async function verifyCheckoutSession(request: VerifySessionRequest): Promise<VerifySessionResponse> {
  const response = await fetch('/api/purchases/verify-session', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(request),
  });

  if (response.status === 401) {
    throw new NotSignedInError();
  }

  const text = await response.text();
  const data = text ? JSON.parse(text) : null;

  if (!response.ok) {
    throw new Error(data?.message ?? 'Could not verify your payment.');
  }

  trackPaymentOnce(request.sessionId, request.tier);
  return data as VerifySessionResponse;
}

export async function getPurchases(): Promise<PurchaseListItem[]> {
  const response = await fetch('/api/purchases');

  if (response.status === 401) {
    throw new NotSignedInError();
  }

  const text = await response.text();
  const data = text ? JSON.parse(text) : null;

  if (!response.ok) {
    throw new Error(data?.message ?? 'Could not load your payments.');
  }

  return data as PurchaseListItem[];
}

// A plain link target, not a fetch: the route redirects to the Stripe-hosted
// invoice (see app/api/purchases/[id]/invoice/route.ts for why).
export function invoiceHref(purchaseId: string): string {
  return `/api/purchases/${purchaseId}/invoice`;
}

// Counted once per Stripe session in this browser — reloading the
// confirmation page or a payment the webhook recorded first still counts
// once. A payer who never comes back to the redirect isn't counted here
// (the Revenue page has the real totals).
function trackPaymentOnce(sessionId: string, tier: string): void {
  try {
    const key = `novira.tracked-payment.${sessionId}`;
    if (localStorage.getItem(key)) return;
    localStorage.setItem(key, '1');
  } catch {
    // Storage unavailable: count it anyway.
  }
  track('Payment confirmed', { tier });
}
