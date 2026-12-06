import { describe, expect, it } from 'vitest';
import {
  TIER1_PRICE_EUR,
  TIER2_PRICE_EUR,
  TIER3_FULL_MONTHLY_EUR,
  TIER3_UNIVERSITY_SUCCESS_FEE_EUR,
  getTier3MonthlyDisplayEur,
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
