import { cookies } from 'next/headers';
import { SESSION_COOKIE_NAME } from '@/lib/session-cookie';

const API_BASE_URL = process.env.API_BASE_URL ?? 'http://localhost:5080';

// Proxies PUT/DELETE /matches/{id}/status (MatchActivityEndpoints.cs).
async function forward(request: Request, opportunityId: string, method: 'PUT' | 'DELETE') {
  const cookieStore = await cookies();
  const sessionToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;

  if (!sessionToken) {
    return Response.json({ message: 'Not signed in.' }, { status: 401 });
  }

  const backendResponse = await fetch(`${API_BASE_URL}/matches/${opportunityId}/status`, {
    method,
    headers: {
      'X-Session-Token': sessionToken,
      ...(method === 'PUT' ? { 'Content-Type': 'application/json' } : {}),
    },
    body: method === 'PUT' ? await request.text() : undefined,
  });

  const text = await backendResponse.text();
  const data = text ? JSON.parse(text) : null;

  return Response.json(data, { status: backendResponse.status });
}

export async function PUT(request: Request, { params }: { params: Promise<{ opportunityId: string }> }) {
  const { opportunityId } = await params;
  return forward(request, opportunityId, 'PUT');
}

export async function DELETE(request: Request, { params }: { params: Promise<{ opportunityId: string }> }) {
  const { opportunityId } = await params;
  return forward(request, opportunityId, 'DELETE');
}
