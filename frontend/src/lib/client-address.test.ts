import { afterEach, describe, expect, it, vi } from 'vitest';
import { addressFromForwardedFor, backendClientHeaders, clientAddress, trustedProxyHops } from './client-address';

afterEach(() => vi.unstubAllEnvs());

describe('addressFromForwardedFor (§2.4 T1)', () => {
  it('reads the entry our own proxies wrote, not one the visitor sent', () => {
    // A visitor sends "6.6.6.6"; one trusted proxy appends the real address.
    expect(addressFromForwardedFor('6.6.6.6, 203.0.113.7', 1)).toBe('203.0.113.7');
    // Two trusted proxies: the second appended the first proxy's address.
    expect(addressFromForwardedFor('6.6.6.6, 203.0.113.7, 10.0.0.4', 2)).toBe('203.0.113.7');
  });

  it('strips a port, IPv4 and bracketed IPv6', () => {
    expect(addressFromForwardedFor('203.0.113.7:51234', 1)).toBe('203.0.113.7');
    expect(addressFromForwardedFor('[2001:db8::1]:443', 1)).toBe('2001:db8::1');
    expect(addressFromForwardedFor('2001:db8::1', 1)).toBe('2001:db8::1');
    expect(addressFromForwardedFor('::1', 1)).toBe('::1');
  });

  it('is "unknown" when the header is missing or shorter than the hops', () => {
    expect(addressFromForwardedFor(null, 1)).toBe('unknown');
    expect(addressFromForwardedFor(' , ', 1)).toBe('unknown');
    expect(addressFromForwardedFor('203.0.113.7', 2)).toBe('unknown');
  });
});

describe('settings', () => {
  it('TRUSTED_PROXY_HOPS defaults to 1 and ignores nonsense', () => {
    expect(trustedProxyHops()).toBe(1);
    vi.stubEnv('TRUSTED_PROXY_HOPS', '2');
    expect(trustedProxyHops()).toBe(2);
    expect(clientAddress(new Headers({ 'x-forwarded-for': '1.1.1.1, 2.2.2.2, 3.3.3.3' }))).toBe('2.2.2.2');
    vi.stubEnv('TRUSTED_PROXY_HOPS', '0');
    expect(trustedProxyHops()).toBe(1);
    vi.stubEnv('TRUSTED_PROXY_HOPS', 'abc');
    expect(trustedProxyHops()).toBe(1);
  });

  it('sends the visitor address to the backend only with a shared secret', () => {
    expect(backendClientHeaders('203.0.113.7')).toEqual({});
    vi.stubEnv('PROXY_SHARED_SECRET', 'test-secret');
    expect(backendClientHeaders('203.0.113.7')).toEqual({
      'X-Novira-Proxy-Key': 'test-secret',
      'X-Novira-Client-Address': '203.0.113.7',
    });
  });
});
