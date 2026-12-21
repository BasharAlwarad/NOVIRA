import { cookies } from 'next/headers';
import { SESSION_COOKIE_NAME } from '@/lib/session-cookie';

const API_BASE_URL = process.env.API_BASE_URL ?? 'http://localhost:5080';

// G6: the signed-in user's email settings (the "Emails" card on /account/plan).
async function forward(method: 'GET' | 'PUT', body?: string) {
  const sessionToken = (await cookies()).get(SESSION_COOKIE_NAME)?.value;
  if (!sessionToken) {
    return Response.json({ message: 'Not signed in.' }, { status: 401 });
  }

  const backendResponse = await fetch(`${API_BASE_URL}/account/email-preferences`, {
    method,
    headers: { 'X-Session-Token': sessionToken, ...(body ? { 'Content-Type': 'application/json' } : {}) },
    body,
  });
  const text = await backendResponse.text();
  return Response.json(text ? JSON.parse(text) : null, { status: backendResponse.status });
}

export function GET() {
  return forward('GET');
}

export async function PUT(request: Request) {
  return forward('PUT', await request.text());
}
