import { isRateLimited } from '@/lib/rate-limit';
import type { ProfileSnapshot } from '@/lib/contracts/leads';

const API_BASE_URL = process.env.API_BASE_URL ?? 'http://localhost:5080';

// G16: which funding options may fit the visitor's assessment profile.
// Public and stored nowhere, same shape and budget as /opportunity-counts.
const RATE_LIMIT = { windowMs: 10 * 60 * 1000, maxRequests: 20 };

function getClientIp(request: Request): string {
  const forwardedFor = request.headers.get('x-forwarded-for');
  return forwardedFor?.split(',')[0]?.trim() || 'unknown';
}

export async function POST(request: Request) {
  if (isRateLimited(`funding-match:${getClientIp(request)}`, RATE_LIMIT)) {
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
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const text = await backendResponse.text();
  return Response.json(text ? JSON.parse(text) : null, { status: backendResponse.status });
}
