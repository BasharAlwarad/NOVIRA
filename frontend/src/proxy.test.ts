import { describe, expect, it } from 'vitest';
import { NextRequest } from 'next/server';
import { proxy } from '@/proxy';

const request = (path: string, headers: Record<string, string> = {}) =>
  new NextRequest(new URL(path, 'http://localhost:3000'), { headers });

describe('language proxy', () => {
  it('a visit to an Arabic page remembers Arabic', () => {
    expect(proxy(request('/ar/assessment')).cookies.get('novira_lang')?.value).toBe('ar');
  });

  it('a page load of an Arabic page remembers Arabic over English', () => {
    const visit = request('/ar/assessment', { 'sec-fetch-dest': 'document', cookie: 'novira_lang=en' });
    expect(proxy(visit).cookies.get('novira_lang')?.value).toBe('ar');
  });

  it("a background fetch of an Arabic page doesn't change the remembered language", () => {
    // Next's prefetch, as the proxy sees it: its own headers already stripped.
    const prefetch = request('/ar/assessment', { 'sec-fetch-dest': 'empty', cookie: 'novira_lang=en' });
    expect(proxy(prefetch).cookies.get('novira_lang')).toBeUndefined();
    const speculative = request('/ar/assessment', { 'sec-fetch-dest': 'document', 'sec-purpose': 'prefetch' });
    expect(proxy(speculative).cookies.get('novira_lang')).toBeUndefined();
  });

  it('with Arabic remembered, an English page with an Arabic version redirects', () => {
    const response = proxy(request('/plans/tier-1', { cookie: 'novira_lang=ar' }));
    expect(response.headers.get('location')).toBe('http://localhost:3000/ar/plans/tier-1');
  });
});
