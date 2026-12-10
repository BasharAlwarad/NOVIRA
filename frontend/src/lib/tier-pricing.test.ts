import { describe, expect, it } from 'vitest';
import {
  TIER1_PRICE_EUR,
  TIER2_PRICE_EUR,
  TIER3_FULL_MONTHLY_EUR,
  TIER3_UNIVERSITY_SUCCESS_FEE_EUR,
  getTier3MonthlyDisplayEur,
  EGP_PER_EUR,
  EGP_NOTE,
  formatEgp,
} from '@/lib/tier-pricing';

// Displayed prices must match what the backend checks payments against
// (TierPricing.cs, Tier3PricingCalculator.cs — pinned by the backend's
// PricingTests). A mismatch shows one price and charges another.
describe('displayed prices', () => {
  it('match the backend', () => {
    expect(TIER1_PRICE_EUR).toBe(5);
    expect(TIER2_PRICE_EUR).toBe(20);
    expect(TIER3_FULL_MONTHLY_EUR).toBe(50);
    expect(TIER3_UNIVERSITY_SUCCESS_FEE_EUR).toBe(2000);
  });

  it('Gold preview lands on one of the three Gold payment links', () => {
    expect(getTier3MonthlyDisplayEur('Free')).toBe(50);
    expect(getTier3MonthlyDisplayEur('Tier1')).toBe(45);
    expect(getTier3MonthlyDisplayEur('Tier2')).toBe(30);
  });
});

// P2: the pound figure is a rough guide, so it is rounded to the nearest 10.
describe('formatEgp', () => {
  it('rounds to the nearest 10 with thousand separators', () => {
    expect(formatEgp(1)).toBe(`EGP ${Math.round(EGP_PER_EUR / 10) * 10}`);
    expect(formatEgp(0)).toBe('EGP 0');
    expect(formatEgp(2000)).toMatch(/^EGP \d{1,3}(,\d{3})+$/);
    expect(formatEgp(TIER1_PRICE_EUR).endsWith('0')).toBe(true);
  });

  it('the note states the rate it uses and that payment is in euros', () => {
    expect(EGP_NOTE).toContain(`EGP ${EGP_PER_EUR} per euro`);
    expect(EGP_NOTE).toContain('You pay in euros');
  });
});
