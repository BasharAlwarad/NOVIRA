import { describe, expect, it } from 'vitest';
import { EGYPT_LICENCE_CHECK, EMBASSY_WARNINGS, FEE_RULES, OFFICIAL_HELP, WARNING_SIGNS } from './free-help';

describe('free-help facts', () => {
  const facts = [...FEE_RULES, ...WARNING_SIGNS, EGYPT_LICENCE_CHECK];

  it('every fact links an https source', () => {
    for (const fact of facts) {
      expect(fact.sourceUrl).toMatch(/^https:\/\//);
      expect(fact.sourceName.length).toBeGreaterThan(0);
    }
    for (const service of OFFICIAL_HELP) expect(service.url).toMatch(/^https:\/\//);
    for (const fact of EMBASSY_WARNINGS) expect(fact.sourceUrl).toMatch(/^https:\/\/kairo\.diplo\.de\//);
  });

  it('calls something free only where its own page says so: the embassy, about its own information', () => {
    const free = EMBASSY_WARNINGS.filter((f) => /\bfree\b/i.test(f.text));
    expect(free).toHaveLength(1);
    expect(free[0].text).toMatch(/embassy’s own information/);
    expect(EMBASSY_WARNINGS.map((f) => f.text).join(' ').toLowerCase()).not.toMatch(/guarantee|you qualify/);
  });

  it('never calls a service free or promises an outcome', () => {
    const text = [...facts.map((f) => f.text), ...OFFICIAL_HELP.map((s) => s.what)].join(' ').toLowerCase();
    expect(text).not.toMatch(/\bfree\b|\bguarantee(d)? (you|a)\b|you qualify/);
  });
});
