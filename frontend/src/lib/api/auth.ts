import { track } from '@/lib/analytics';
import type {
  MeResponse,
  RequestLinkRequest,
  RequestLinkResponse,
  VerifyRequest,
  VerifyResponse,
} from '@/lib/contracts/auth';

export class RateLimitedError extends Error {
  constructor() {
    super('Rate limited.');
    this.name = 'RateLimitedError';
  }
}

export async function requestMagicLink(
  payload: RequestLinkRequest
): Promise<RequestLinkResponse> {
  const response = await fetch('/api/auth/request-link', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  if (response.status === 429) {
    throw new RateLimitedError();
  }

  if (!response.ok) {
    throw new Error('Failed to send sign-in link.');
  }

  track('Sign-in link requested');
  return (await response.json()) as RequestLinkResponse;
}

export async function verifyMagicLink(payload: VerifyRequest): Promise<VerifyResponse> {
  const response = await fetch('/api/auth/verify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    throw new Error('This link is invalid or has expired.');
  }

  return trackSignedIn((await response.json()) as VerifyResponse);
}

// Signs in with the 6-digit code from the sign-in email (added 2026-12-06,
// docs/product/App-Review.md A4) — for when the email's link opens in a different
// browser than the one sign-in started in (in-app browsers). Throws with
// the server's own message, which says what to do next.
export async function verifySignInCode(email: string, code: string): Promise<VerifyResponse> {
  const response = await fetch('/api/auth/verify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, code }),
  });

  if (response.status === 429) {
    throw new RateLimitedError();
  }

  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as { message?: string } | null;
    throw new Error(body?.message ?? "That code didn't work. Ask for a new email and try again.");
  }

  return trackSignedIn((await response.json()) as VerifyResponse);
}

// "Trial started" (B3, 2026-12-21) only when this sign-in started the
// 14-day trial, so the trial funnel can be read next to Checkout started
// and Payment confirmed.
function trackSignedIn(result: VerifyResponse): VerifyResponse {
  track('Signed in');
  if (result.trialStarted) track('Trial started');
  return result;
}

export async function getCurrentUser(): Promise<MeResponse | null> {
  const response = await fetch('/api/auth/me');

  if (response.status === 401) {
    return null;
  }

  if (!response.ok) {
    throw new Error('Failed to check sign-in status.');
  }

  return (await response.json()) as MeResponse;
}

export async function logout(): Promise<void> {
  await fetch('/api/auth/logout', { method: 'POST' });
}
