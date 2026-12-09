import type { ProfileSnapshot } from '@/lib/contracts/leads';
import type { FundingIdsResponse } from '@/lib/contracts/funding';

async function readError(response: Response, fallback: string): Promise<Error> {
  const body = (await response.json().catch(() => null)) as { message?: string } | null;
  return new Error(body?.message ?? fallback);
}

export async function matchFunding(profile: ProfileSnapshot): Promise<string[]> {
  const response = await fetch('/api/funding/match', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(profile),
  });
  if (!response.ok) throw await readError(response, 'Could not check which options may fit.');
  return ((await response.json()) as FundingIdsResponse).ids;
}

// null when signed out.
export async function fetchFundingReminders(): Promise<string[] | null> {
  const response = await fetch('/api/funding/reminders');
  if (response.status === 401) return null;
  if (!response.ok) throw await readError(response, 'Could not load your reminders.');
  return ((await response.json()) as FundingIdsResponse).ids;
}

export async function setFundingReminder(id: string, on: boolean): Promise<void> {
  const response = await fetch(`/api/funding/${encodeURIComponent(id)}/reminder`, { method: on ? 'PUT' : 'DELETE' });
  if (!response.ok) throw await readError(response, 'Could not save the reminder.');
}
