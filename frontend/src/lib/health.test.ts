import { describe, expect, it, vi } from 'vitest';
import { backendHealth, healthResponse } from './health';

describe('backendHealth', () => {
  it('is ok when the backend health check answers 200', async () => {
    const fetchImpl = vi.fn().mockResolvedValue(new Response('{"status":"ok"}', { status: 200 }));
    expect(await backendHealth('http://backend', fetchImpl)).toBe('ok');
    expect(fetchImpl).toHaveBeenCalledWith('http://backend/health', expect.objectContaining({ cache: 'no-store' }));
  });

  it('is unavailable when the backend reports its database down (503)', async () => {
    const fetchImpl = vi.fn().mockResolvedValue(new Response('{"status":"unavailable"}', { status: 503 }));
    expect(await backendHealth('http://backend', fetchImpl)).toBe('unavailable');
  });

  it('is unavailable when the backend cannot be reached', async () => {
    const fetchImpl = vi.fn().mockRejectedValue(new TypeError('fetch failed'));
    expect(await backendHealth('http://backend', fetchImpl)).toBe('unavailable');
  });

  it('is unavailable when the backend does not answer in time', async () => {
    const fetchImpl = vi.fn(
      (_url: string, init?: RequestInit) =>
        new Promise<Response>((_resolve, reject) => init?.signal?.addEventListener('abort', () => reject(init.signal?.reason))),
    ) as unknown as typeof fetch;
    expect(await backendHealth('http://backend', fetchImpl, 20)).toBe('unavailable');
  });
});

describe('healthResponse', () => {
  it('answers 200 or 503 with no details and no caching', async () => {
    const ok = healthResponse('ok');
    expect(ok.status).toBe(200);
    expect(ok.headers.get('Cache-Control')).toBe('no-store');
    expect(await ok.json()).toEqual({ status: 'ok' });
    const down = healthResponse('unavailable');
    expect(down.status).toBe(503);
    expect(await down.json()).toEqual({ status: 'unavailable' });
  });
});
