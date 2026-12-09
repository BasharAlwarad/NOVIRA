import { cookies } from 'next/headers';
import { SESSION_COOKIE_NAME } from '@/lib/session-cookie';

const API_BASE_URL = process.env.API_BASE_URL ?? 'http://localhost:5080';

// Proxies GET /funding/reminders (FundingEndpoints.cs): the signed-in
// user's "Remind me" choices.
export async function GET() {
  const sessionToken = (await cookies()).get(SESSION_COOKIE_NAME)?.value;
  if (!sessionToken) {
    return Response.json({ message: 'Not signed in.' }, { status: 401 });
  }
  const backendResponse = await fetch(`${API_BASE_URL}/funding/reminders`, {
    headers: { 'X-Session-Token': sessionToken },
  });
  const text = await backendResponse.text();
  return Response.json(text ? JSON.parse(text) : null, { status: backendResponse.status });
}
