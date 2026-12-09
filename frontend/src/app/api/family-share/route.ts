import { cookies } from 'next/headers';
import { SESSION_COOKIE_NAME } from '@/lib/session-cookie';

const API_BASE_URL = process.env.API_BASE_URL ?? 'http://localhost:5080';

// Proxies GET/POST/DELETE /family-share (FamilyShareEndpoints.cs, G14).
async function forward(method: 'GET' | 'POST' | 'DELETE', body?: string) {
  const sessionToken = (await cookies()).get(SESSION_COOKIE_NAME)?.value;
  if (!sessionToken) {
    return Response.json({ message: 'Not signed in.' }, { status: 401 });
  }
  const backendResponse = await fetch(`${API_BASE_URL}/family-share`, {
    method,
    headers: { 'X-Session-Token': sessionToken, ...(body ? { 'Content-Type': 'application/json' } : {}) },
    body,
  });
  if (backendResponse.status === 204) {
    return new Response(null, { status: 204 });
  }
  const text = await backendResponse.text();
  return Response.json(text ? JSON.parse(text) : null, { status: backendResponse.status });
}

export async function GET() {
  return forward('GET');
}

export async function POST(request: Request) {
  const body = await request.text();
  if (body.length > 8000) {
    return Response.json({ message: 'Too much to share.' }, { status: 413 });
  }
  return forward('POST', body);
}

export async function DELETE() {
  return forward('DELETE');
}
