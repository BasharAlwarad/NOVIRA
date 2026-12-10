import { describe, expect, it } from 'vitest';
import { hasStartDatePassed } from '@/lib/start-date';

describe('hasStartDatePassed', () => {
  const today = new Date('2026-12-10T08:00:00Z');

  it('is false with no start date', () => {
    expect(hasStartDatePassed(null, today)).toBe(false);
    expect(hasStartDatePassed(undefined, today)).toBe(false);
  });

  it('is true only for days before today', () => {
    expect(hasStartDatePassed('2026-08-01', today)).toBe(true);
    expect(hasStartDatePassed('2026-12-09', today)).toBe(true);
    expect(hasStartDatePassed('2026-12-10', today)).toBe(false);
    expect(hasStartDatePassed('2027-08-01', today)).toBe(false);
  });
});
