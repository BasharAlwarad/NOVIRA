import { afterEach, describe, expect, it, vi } from 'vitest';

const track = vi.fn();
vi.mock('@/lib/analytics', () => ({ track: (...args: unknown[]) => track(...args) }));

import { verifyMagicLink, verifySignInCode } from './auth';

function respondWith(body: object) {
  vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify(body), { status: 200 })));
}

afterEach(() => {
  track.mockClear();
  vi.unstubAllGlobals();
});

describe('sign-in analytics (B3)', () => {
  it('sends "Trial started" only when this sign-in started the trial', async () => {
    respondWith({ email: 'a@example.com', hasProfile: true, trialStarted: true });
    await verifySignInCode('a@example.com', '123456');
    expect(track.mock.calls.map((c) => c[0])).toEqual(['Signed in', 'Trial started']);

    track.mockClear();
    respondWith({ email: 'a@example.com', hasProfile: true, trialStarted: false });
    await verifyMagicLink({ token: 'token' });
    expect(track.mock.calls.map((c) => c[0])).toEqual(['Signed in']);
  });
});
