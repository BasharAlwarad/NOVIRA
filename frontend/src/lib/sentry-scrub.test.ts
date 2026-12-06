import { expect, it } from 'vitest';
import type { ErrorEvent } from '@sentry/nextjs';
import { scrubEvent } from '@/lib/sentry-scrub';

it('drops tokens, cookies and query strings before an error leaves the app', () => {
  const event = scrubEvent({
    type: undefined,
    request: {
      url: 'https://novira.app/auth/verify?token=secret',
      query_string: 'token=secret',
      cookies: { novira_session: 'abc' },
      headers: { Cookie: 'novira_session=abc', 'User-Agent': 'x', Referer: 'https://novira.app/auth/verify?token=secret' },
    },
    breadcrumbs: [{ category: 'navigation', data: { from: '/auth/verify?token=secret', to: '/matches' } }],
  } as ErrorEvent);

  expect(event.request?.url).toBe('https://novira.app/auth/verify');
  expect(event.request?.query_string).toBeUndefined();
  expect(event.request?.cookies).toBeUndefined();
  expect(event.request?.headers).toEqual({ 'User-Agent': 'x' });
  expect(event.breadcrumbs?.[0].data).toEqual({ from: '/auth/verify', to: '/matches' });
});
