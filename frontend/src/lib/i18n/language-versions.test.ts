import { describe, expect, it } from 'vitest';
import { LANGUAGES, languageVersions } from '@/lib/i18n';

// The language menu (UI/UX peers study, 2026-12-23).
describe('languageVersions', () => {
  it('lists every language a page exists in, each named in its own language', () => {
    expect(languageVersions('/guides')).toEqual([
      { lang: 'en', name: 'English', href: '/guides?lang=en' },
      { lang: 'ar', name: 'العربية', href: '/ar/guides' },
    ]);
  });

  it('gives the same list from the Arabic page, and the home page maps to /ar', () => {
    expect(languageVersions('/ar/guides')).toEqual(languageVersions('/guides'));
    expect(languageVersions('/').map((v) => v.href)).toEqual(['/?lang=en', '/ar']);
  });

  it('keeps dynamic addresses (the family share token)', () => {
    expect(languageVersions('/ar/family/abc').map((v) => v.href)).toEqual(['/family/abc?lang=en', '/ar/family/abc']);
  });

  it('a page without an Arabic version has English only, so the menu hides', () => {
    expect(languageVersions('/about')).toEqual([{ lang: 'en', name: 'English', href: '/about?lang=en' }]);
  });

  it('every language has a name of its own', () => {
    expect(new Set(LANGUAGES.map((l) => l.name)).size).toBe(LANGUAGES.length);
  });
});
