import { describe, expect, it } from 'vitest';
import { pageviewUrl } from '@/lib/analytics';

const at = (url: string) => {
  const u = new URL(url);
  return { origin: u.origin, pathname: u.pathname, search: u.search };
};

describe('pageviewUrl', () => {
  it('never reports a sign-in token or Stripe session id', () => {
    expect(pageviewUrl(at('https://novira.app/auth/verify?token=secret'))).toBe('https://novira.app/auth/verify');
    expect(pageviewUrl(at('https://novira.app/account?checkout_session=cs_123&tier=Tier1'))).toBe('https://novira.app/account');
  });

  it('keeps campaign tags only', () => {
    expect(pageviewUrl(at('https://novira.app/?utm_source=facebook&email=a@b.c'))).toBe('https://novira.app/?utm_source=facebook');
  });

  it('skips admin pages', () => {
    expect(pageviewUrl(at('https://novira.app/admin/users'))).toBeNull();
  });
});
