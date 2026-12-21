import { describe, expect, it } from 'vitest';
import { contentSecurityPolicy, securityHeaders } from './security-headers';

const base = { isDev: false, backendUrl: 'https://api.example.org' };
const directive = (csp: string, name: string) => csp.split('; ').find((d) => d.startsWith(`${name} `)) ?? '';

describe('security headers (§2.4 T3)', () => {
  it('lets the page reach only the backend, over https and wss, plus the analytics/error hosts when switched on', () => {
    expect(directive(contentSecurityPolicy(base), 'connect-src')).toBe("connect-src 'self' https://api.example.org wss://api.example.org");
    const all = contentSecurityPolicy({
      ...base,
      sentryDsn: 'https://abc@o123.ingest.de.sentry.io/456',
      plausibleDomain: 'novira.example',
    });
    expect(directive(all, 'connect-src')).toContain('https://o123.ingest.de.sentry.io');
    expect(directive(all, 'connect-src')).toContain('https://plausible.io');
    expect(directive(all, 'script-src')).toContain('https://plausible.io');
  });

  it('forbids framing, plugins and foreign form targets; eval only in development', () => {
    const csp = contentSecurityPolicy(base);
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).toContain("object-src 'none'");
    expect(csp).toContain("form-action 'self'");
    expect(directive(csp, 'script-src')).not.toContain('unsafe-eval');
    expect(directive(contentSecurityPolicy({ ...base, isDev: true }), 'script-src')).toContain("'unsafe-eval'");
  });

  it('sends HSTS from production builds only', () => {
    const names = (isDev: boolean) => securityHeaders({ ...base, isDev }).map((h) => h.key);
    expect(names(false)).toContain('Strict-Transport-Security');
    expect(names(true)).not.toContain('Strict-Transport-Security');
    expect(names(false)).toEqual(expect.arrayContaining(['X-Content-Type-Options', 'X-Frame-Options', 'Referrer-Policy', 'Permissions-Policy']));
  });

  it('ignores a malformed DSN instead of breaking the policy', () => {
    expect(directive(contentSecurityPolicy({ ...base, sentryDsn: 'not a url' }), 'connect-src')).toBe(
      "connect-src 'self' https://api.example.org wss://api.example.org",
    );
  });
});
