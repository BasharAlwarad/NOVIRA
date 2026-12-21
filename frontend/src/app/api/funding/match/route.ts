import { isRateLimited } from '@/lib/rate-limit';
import { backendClientHeaders, clientAddress } from '@/lib/client-address';
import type { ProfileSnapshot } from '@/lib/contracts/leads';

const API_BASE_URL = process.env.API_BASE_URL ?? 'http://localhost:5080';

// G16: which funding options may fit the visitor's assessment profile.
// Public and stored nowhere, same shape and budget as /opportunity-counts.
const RATE_LIMIT = { windowMs: 10 * 60 * 1000, maxRequests: 20 };

export async function POST(request: Request) {
  const clientIp = clientAddress(request.headers);
  if (isRateLimited(`funding-match:${clientIp}`, RATE_LIMIT)) {
    return Response.json({ message: 'Too many requests. Please try again later.' }, { status: 429 });
  }

  let body: ProfileSnapshot;
  try {
    body = (await request.json()) as ProfileSnapshot;
  } catch {
    return Response.json({ message: 'Invalid request body.' }, { status: 400 });
  }

  const backendResponse = await fetch(`${API_BASE_URL}/funding/match`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...backendClientHeaders(clientIp) },
    body: JSON.stringify(body),
  });
  const text = await backendResponse.text();
  return Response.json(text ? JSON.parse(text) : null, { status: backendResponse.status });
}
