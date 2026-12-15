import { describe, expect, it } from 'vitest';
import { FIELD_PAGE_LINKS } from '@/lib/field-pages';
import { GUIDES } from '@/lib/guides';
import { SITE_URL, absoluteUrl, breadcrumbJsonLd, organizationJsonLd, serializeJsonLd } from '@/lib/structured-data';

describe('structured data', () => {
  it('describes the organisation without a logo, legal name or address', () => {
    const org = organizationJsonLd();
    expect(org['@type']).toBe('Organization');
    expect(org.name).toBe('NOVIRA');
    expect(org.url).toBe(absoluteUrl('/'));
    expect(org).not.toHaveProperty('logo');
    expect(org).not.toHaveProperty('legalName');
    expect(org).not.toHaveProperty('address');
  });

  it('builds a three-step breadcrumb with absolute URLs for every guide and field page', () => {
    for (const { path, title } of [...GUIDES, ...FIELD_PAGE_LINKS]) {
      const items = breadcrumbJsonLd(path, title).itemListElement as { position: number; name: string; item: string }[];
      expect(items.map((i) => i.position)).toEqual([1, 2, 3]);
      expect(items[0].item).toBe(absoluteUrl('/'));
      expect(items[1]).toMatchObject({ name: 'Guides', item: absoluteUrl('/guides') });
      expect(items[2]).toMatchObject({ name: title, item: `${SITE_URL.replace(/\/$/, '')}${path}` });
    }
  });

  it('gives the guides page itself two steps', () => {
    const items = breadcrumbJsonLd('/guides', 'Guides').itemListElement as { name: string }[];
    expect(items.map((i) => i.name)).toEqual(['NOVIRA', 'Guides']);
  });

  it('serialises to JSON that cannot close its script tag', () => {
    const text = serializeJsonLd(breadcrumbJsonLd('/x', '</script><script>alert(1)</script>'));
    expect(text).not.toContain('<');
    expect(JSON.parse(text).itemListElement[2].name).toBe('</script><script>alert(1)</script>');
  });
});
