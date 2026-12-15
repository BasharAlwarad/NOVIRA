import { describe, expect, it } from 'vitest';
import { NextRequest } from 'next/server';
import { proxy } from '@/proxy';

const request = (path: string, headers: Record<string, string> = {}) =>
  new NextRequest(new URL(path, 'http://localhost:3000'), { headers });

describe('language proxy', () => {
  it('a visit to an Arabic page remembers Arabic', () => {
    expect(proxy(request('/ar/assessment')).cookies.get('novira_lang')?.value).toBe('ar');
  });

  it("a background prefetch of an Arabic page doesn't change the remembered language", () => {
    const prefetch = request('/ar/assessment', { 'next-router-prefetch': '1', cookie: 'novira_lang=en' });
    expect(proxy(prefetch).cookies.get('novira_lang')).toBeUndefined();
  });

  it('with Arabic remembered, an English page with an Arabic version redirects', () => {
    const response = proxy(request('/plans/tier-1', { cookie: 'novira_lang=ar' }));
    expect(response.headers.get('location')).toBe('http://localhost:3000/ar/plans/tier-1');
  });
});
