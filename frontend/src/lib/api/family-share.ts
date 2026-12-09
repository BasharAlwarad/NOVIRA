import type { FamilyShareCreated, FamilyShareSnapshot, FamilyShareStatus } from '@/lib/contracts/family-share';

async function readError(response: Response, fallback: string): Promise<Error> {
  const body = (await response.json().catch(() => null)) as { message?: string } | null;
  return new Error(body?.message ?? fallback);
}

// null when signed out.
export async function fetchFamilyShareStatus(): Promise<FamilyShareStatus | null> {
  const response = await fetch('/api/family-share');
  if (response.status === 401) return null;
  if (!response.ok) throw await readError(response, 'Could not load your family link.');
  return (await response.json()) as FamilyShareStatus;
}

export async function createFamilyShare(snapshot: FamilyShareSnapshot): Promise<FamilyShareCreated> {
  const response = await fetch('/api/family-share', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(snapshot),
  });
  if (!response.ok) throw await readError(response, 'Could not create the link.');
  return (await response.json()) as FamilyShareCreated;
}

export async function turnOffFamilyShare(): Promise<void> {
  const response = await fetch('/api/family-share', { method: 'DELETE' });
  if (!response.ok) throw await readError(response, 'Could not turn off the link.');
}
