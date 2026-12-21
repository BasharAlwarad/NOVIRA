const API_BASE_URL = process.env.API_BASE_URL ?? 'http://localhost:5080';

// Bulk listing review (2026-12-21): relays to the backend's
// POST /admin/opportunities/bulk-status with the admin key.
export async function POST(request: Request) {
  const adminKey = request.headers.get('x-admin-key') ?? '';
  const body = await request.text();

  const backendResponse = await fetch(`${API_BASE_URL}/admin/opportunities/bulk-status`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Admin-Key': adminKey,
    },
    body,
  });

  const text = await backendResponse.text();
  const data = text ? JSON.parse(text) : null;

  return Response.json(data, { status: backendResponse.status });
}
