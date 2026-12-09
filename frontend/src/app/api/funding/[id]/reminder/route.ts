import { cookies } from 'next/headers';
import { SESSION_COOKIE_NAME } from '@/lib/session-cookie';

const API_BASE_URL = process.env.API_BASE_URL ?? 'http://localhost:5080';

// Proxies PUT/DELETE /funding/{id}/reminder (FundingEndpoints.cs).
async function forward(id: string, method: 'PUT' | 'DELETE') {
  const sessionToken = (await cookies()).get(SESSION_COOKIE_NAME)?.value;
  if (!sessionToken) {
    return Response.json({ message: 'Not signed in.' }, { status: 401 });
  }
  const backendResponse = await fetch(`${API_BASE_URL}/funding/${encodeURIComponent(id)}/reminder`, {
    method,
    headers: { 'X-Session-Token': sessionToken },
  });
  if (backendResponse.status === 204) {
    return new Response(null, { status: 204 });
  }
  const text = await backendResponse.text();
  return Response.json(text ? JSON.parse(text) : null, { status: backendResponse.status });
}

export async function PUT(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  return forward((await params).id, 'PUT');
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  return forward((await params).id, 'DELETE');
}
