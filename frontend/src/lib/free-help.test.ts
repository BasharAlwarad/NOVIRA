import { describe, expect, it } from 'vitest';
import { EGYPT_LICENCE_CHECK, FEE_RULES, OFFICIAL_HELP, WARNING_SIGNS } from './free-help';

describe('free-help facts', () => {
  const facts = [...FEE_RULES, ...WARNING_SIGNS, EGYPT_LICENCE_CHECK];

  it('every fact links an https source', () => {
    for (const fact of facts) {
      expect(fact.sourceUrl).toMatch(/^https:\/\//);
      expect(fact.sourceName.length).toBeGreaterThan(0);
    }
    for (const service of OFFICIAL_HELP) expect(service.url).toMatch(/^https:\/\//);
  });

  it('never calls a service free or promises an outcome', () => {
    const text = [...facts.map((f) => f.text), ...OFFICIAL_HELP.map((s) => s.what)].join(' ').toLowerCase();
    expect(text).not.toMatch(/\bfree\b|\bguarantee(d)? (you|a)\b|you qualify/);
  });
});
