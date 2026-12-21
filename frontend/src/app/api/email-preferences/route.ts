import { isRateLimited } from '@/lib/rate-limit';
import { backendClientHeaders, clientAddress } from '@/lib/client-address';

const API_BASE_URL = process.env.API_BASE_URL ?? 'http://localhost:5080';

// G6: email settings from the signed link in an email (no sign-in; the
// token names one user). Public, so a per-visitor limit.
const RATE_LIMIT = { windowMs: 10 * 60 * 1000, maxRequests: 30 };

async function relay(backendResponse: Response) {
  const text = await backendResponse.text();
  return Response.json(text ? JSON.parse(text) : null, { status: backendResponse.status });
}

export async function GET(request: Request) {
  const clientIp = clientAddress(request.headers);
  if (isRateLimited(`email-preferences:${clientIp}`, RATE_LIMIT)) {
    return Response.json({ message: 'Too many requests. Please try again later.' }, { status: 429 });
  }
  const token = new URL(request.url).searchParams.get('token') ?? '';
  return relay(
    await fetch(`${API_BASE_URL}/email-preferences?token=${encodeURIComponent(token)}`, {
      headers: backendClientHeaders(clientIp),
    }),
  );
}

export async function PUT(request: Request) {
  const clientIp = clientAddress(request.headers);
  if (isRateLimited(`email-preferences:${clientIp}`, RATE_LIMIT)) {
    return Response.json({ message: 'Too many requests. Please try again later.' }, { status: 429 });
  }
  return relay(
    await fetch(`${API_BASE_URL}/email-preferences`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', ...backendClientHeaders(clientIp) },
      body: await request.text(),
    }),
  );
}
