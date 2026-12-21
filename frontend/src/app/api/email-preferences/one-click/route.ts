import { isRateLimited } from '@/lib/rate-limit';
import { backendClientHeaders, clientAddress } from '@/lib/client-address';

const API_BASE_URL = process.env.API_BASE_URL ?? 'http://localhost:5080';

// G6, RFC 8058 one-click unsubscribe: the address in every email's
// List-Unsubscribe header. The mail app POSTs here (body
// "List-Unsubscribe=One-Click") when the user presses its own unsubscribe
// button; the token and type come in the query string. POST only, so a
// link scanner opening the URL changes nothing.
const RATE_LIMIT = { windowMs: 10 * 60 * 1000, maxRequests: 30 };

export async function POST(request: Request) {
  const clientIp = clientAddress(request.headers);
  if (isRateLimited(`email-preferences:${clientIp}`, RATE_LIMIT)) {
    return Response.json({ message: 'Too many requests. Please try again later.' }, { status: 429 });
  }
  const params = new URL(request.url).searchParams;
  const query = new URLSearchParams({ token: params.get('token') ?? '', type: params.get('type') ?? '' });
  const backendResponse = await fetch(`${API_BASE_URL}/email-preferences/one-click?${query}`, {
    method: 'POST',
    headers: backendClientHeaders(clientIp),
  });
  const text = await backendResponse.text();
  return Response.json(text ? JSON.parse(text) : null, { status: backendResponse.status });
}
