// MVP plan §2.4 uptime: the frontend's health check (GET /api/health) for the
// uptime monitor. Healthy means this server runs AND the backend answers its
// own /health (which checks the database) within 5 seconds. One URL to watch
// covers all three; no details in the answer (it is public).

export type HealthStatus = 'ok' | 'unavailable';

export async function backendHealth(
  backendUrl: string,
  fetchImpl: typeof fetch = fetch,
  timeoutMs = 5_000,
): Promise<HealthStatus> {
  try {
    const response = await fetchImpl(`${backendUrl}/health`, {
      cache: 'no-store',
      signal: AbortSignal.timeout(timeoutMs),
    });
    return response.ok ? 'ok' : 'unavailable';
  } catch {
    return 'unavailable';
  }
}

export function healthResponse(status: HealthStatus) {
  return Response.json(
    { status },
    { status: status === 'ok' ? 200 : 503, headers: { 'Cache-Control': 'no-store' } },
  );
}
