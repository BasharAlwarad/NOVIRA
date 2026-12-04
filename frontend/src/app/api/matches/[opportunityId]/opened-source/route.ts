import { cookies } from 'next/headers';
import { SESSION_COOKIE_NAME } from '@/lib/session-cookie';

const API_BASE_URL = process.env.API_BASE_URL ?? 'http://localhost:5080';

// Proxies POST /matches/{id}/opened-source (MatchActivityEndpoints.cs) — the
// "View official page" click signal.
export async function POST(request: Request, { params }: { params: Promise<{ opportunityId: string }> }) {
  const { opportunityId } = await params;
  const cookieStore = await cookies();
  const sessionToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;

  if (!sessionToken) {
    return Response.json({ message: 'Not signed in.' }, { status: 401 });
  }

  const backendResponse = await fetch(`${API_BASE_URL}/matches/${opportunityId}/opened-source`, {
    method: 'POST',
    headers: { 'X-Session-Token': sessionToken },
  });

  return new Response(null, { status: backendResponse.status });
}
