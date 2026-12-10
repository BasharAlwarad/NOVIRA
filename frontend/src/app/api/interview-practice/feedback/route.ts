import { cookies } from 'next/headers';
import { SESSION_COOKIE_NAME } from '@/lib/session-cookie';

const API_BASE_URL = process.env.API_BASE_URL ?? 'http://localhost:5080';

// Proxies POST /interview-practice/feedback (InterviewPracticeEndpoints.cs, G15).
// The backend checks the tier, the daily limit and the answer length.
export async function POST(request: Request) {
  const sessionToken = (await cookies()).get(SESSION_COOKIE_NAME)?.value;
  if (!sessionToken) {
    return Response.json({ message: 'Not signed in.' }, { status: 401 });
  }
  const body = await request.text();
  if (body.length > 8000) {
    return Response.json({ message: 'Your answer is too long.' }, { status: 413 });
  }
  const backendResponse = await fetch(`${API_BASE_URL}/interview-practice/feedback`, {
    method: 'POST',
    headers: { 'X-Session-Token': sessionToken, 'Content-Type': 'application/json' },
    body,
  });
  const text = await backendResponse.text();
  return Response.json(text ? JSON.parse(text) : null, { status: backendResponse.status });
}
