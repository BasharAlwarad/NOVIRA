import type { MatchActivity, MatchFunnel, MatchInsight, SetMatchStatusRequest } from '@/lib/contracts/match-activity';

export class NotSignedInError extends Error {
  constructor() {
    super('Not signed in.');
    this.name = 'NotSignedInError';
  }
}

export async function listMyMatchActivity(): Promise<MatchActivity[]> {
  const response = await fetch('/api/match-activity');

  if (response.status === 401) {
    throw new NotSignedInError();
  }
  if (!response.ok) {
    throw new Error('Failed to load your match activity.');
  }

  return (await response.json()) as MatchActivity[];
}

export async function setMatchStatus(
  opportunityId: string,
  request: SetMatchStatusRequest
): Promise<MatchActivity> {
  const response = await fetch(`/api/matches/${opportunityId}/status`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(request),
  });

  if (response.status === 401) {
    throw new NotSignedInError();
  }
  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as { message?: string } | null;
    throw new Error(body?.message ?? 'Failed to save that.');
  }

  return (await response.json()) as MatchActivity;
}

export async function clearMatchStatus(opportunityId: string): Promise<void> {
  const response = await fetch(`/api/matches/${opportunityId}/status`, { method: 'DELETE' });

  if (response.status === 401) {
    throw new NotSignedInError();
  }
  if (!response.ok) {
    throw new Error('Failed to undo that.');
  }
}

// "View official page" was clicked (docs/engineering/studies/Match-Activity-Study.md step 2).
// Fire-and-forget: `keepalive` lets the request finish even if the page is
// navigating away, and a failure is silently ignored — it's a signal, never
// something that should get in the user's way.
export function recordOpenedSource(opportunityId: string): void {
  fetch(`/api/matches/${opportunityId}/opened-source`, { method: 'POST', keepalive: true }).catch(() => {});
}

export async function fetchMyMatchFunnel(): Promise<MatchFunnel> {
  const response = await fetch('/api/match-funnel');

  if (response.status === 401) {
    throw new NotSignedInError();
  }
  if (!response.ok) {
    throw new Error('Failed to load your progress.');
  }

  return (await response.json()) as MatchFunnel;
}

export async function fetchMyMatchInsights(): Promise<MatchInsight[]> {
  const response = await fetch('/api/match-insights');

  if (response.status === 401) {
    throw new NotSignedInError();
  }
  if (!response.ok) {
    throw new Error('Failed to load suggestions.');
  }

  return (await response.json()) as MatchInsight[];
}
