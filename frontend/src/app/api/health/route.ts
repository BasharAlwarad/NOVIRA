import { backendHealth, healthResponse } from '@/lib/health';

const API_BASE_URL = process.env.API_BASE_URL ?? 'http://localhost:5080';

// GET /api/health for the uptime monitor (src/lib/health.ts). Not rate
// limited: it only forwards one cheap call, and a monitor calls it every minute.
export async function GET() {
  return healthResponse(await backendHealth(API_BASE_URL));
}
