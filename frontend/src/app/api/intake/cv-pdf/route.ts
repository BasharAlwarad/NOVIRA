import { cookies } from 'next/headers';
import { SESSION_COOKIE_NAME } from '@/lib/session-cookie';

const API_BASE_URL = process.env.API_BASE_URL ?? 'http://localhost:5080';

// D-A free basic CV (2026-12-09): relays the PDF the backend builds from the
// user's own profile. Errors come back as { message } like every other route.
export async function GET() {
  const cookieStore = await cookies();
  const sessionToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;

  if (!sessionToken) {
    return Response.json({ message: 'Not signed in.' }, { status: 401 });
  }

  const backendResponse = await fetch(`${API_BASE_URL}/intake/cv-pdf`, {
    headers: { 'X-Session-Token': sessionToken },
    cache: 'no-store',
  });

  if (!backendResponse.ok) {
    const text = await backendResponse.text();
    const data = text ? JSON.parse(text) : null;
    return Response.json(data, { status: backendResponse.status });
  }

  const bytes = await backendResponse.arrayBuffer();
  return new Response(bytes, {
    status: 200,
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': 'attachment; filename="CV.pdf"',
      'Cache-Control': 'no-store',
    },
  });
}
