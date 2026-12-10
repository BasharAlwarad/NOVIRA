// @vitest-environment jsdom
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

// The Payment Links are read when tier-pricing.ts loads, so they're set
// before any import (vi.hoisted runs first). Placeholder values, not real links.
vi.hoisted(() => {
  process.env.NEXT_PUBLIC_TIER1_PAYMENT_LINK = 'https://buy.stripe.com/test_bronze';
  process.env.NEXT_PUBLIC_TIER2_PAYMENT_LINK = 'https://buy.stripe.com/test_silver';
  process.env.NEXT_PUBLIC_TIER2_PAYMENT_LINK_FROM_TIER1 = 'https://buy.stripe.com/test_silver_from_bronze';
});

const fetchMyTier3Case = vi.fn();
vi.mock('@/lib/api/tier3', () => ({ fetchMyTier3Case: () => fetchMyTier3Case() }));

import { TierUpgradeOptions } from './tier-upgrade-options';

// "Bronze — €5/month", one per card, in order.
const cardHeaders = () =>
  Array.from(document.querySelectorAll('p > span.uppercase')).map((span) => span.parentElement!.textContent);
const egpAmounts = () => screen.queryAllByTestId('egp-amount').map((el) => el.textContent);

describe('TierUpgradeOptions', () => {
  beforeEach(() => {
    fetchMyTier3Case.mockReset();
    fetchMyTier3Case.mockResolvedValue(null);
  });

  it('shows Free users every plan, with the EGP amount under each euro price', async () => {
    render(<TierUpgradeOptions effectiveTier="Free" />);
    await waitFor(() => expect(cardHeaders()).toHaveLength(3));
    expect(cardHeaders()).toEqual(['Bronze — €5/month', 'Silver — €20/month', 'Gold — Request a call']);
    // 5 × 59 = 295 → EGP 300; 20 × 59 = 1,180. Gold has no price while its payments are off.
    expect(egpAmounts()).toEqual(['about EGP 300', 'about EGP 1,180']);
  });

  it('gives Bronze users Silver at the carry-up price (Bronze credited)', async () => {
    render(<TierUpgradeOptions effectiveTier="Tier1" />);
    await waitFor(() => expect(cardHeaders()).toHaveLength(2));
    expect(cardHeaders()).toEqual(['Silver — €15/month', 'Gold — Request a call']);
    // 15 × 59 = 885 → EGP 890.
    expect(egpAmounts()).toEqual(['about EGP 890']);
  });

  it('shows Silver users only Gold', async () => {
    render(<TierUpgradeOptions effectiveTier="Tier2" />);
    await waitFor(() => expect(cardHeaders()).toEqual(['Gold — Request a call']));
  });

  it('hides Gold when the user already has a Gold case', async () => {
    fetchMyTier3Case.mockResolvedValue({ id: 'case-1', status: 'Requested' });
    render(<TierUpgradeOptions effectiveTier="Tier2" />);
    await waitFor(() => expect(fetchMyTier3Case).toHaveBeenCalled());
    await waitFor(() => expect(screen.queryByRole('button', { name: /upgrade options/i })).toBeNull());
  });

  it('renders nothing for Gold users', async () => {
    const { container } = render(<TierUpgradeOptions effectiveTier="Tier3" />);
    await waitFor(() => expect(fetchMyTier3Case).toHaveBeenCalled());
    expect(container.innerHTML).toBe('');
  });

  describe('on /matches', () => {
    it('renders nothing for paying users', async () => {
      const { container } = render(<TierUpgradeOptions effectiveTier="Tier1" placement="matches" />);
      await waitFor(() => expect(fetchMyTier3Case).toHaveBeenCalled());
      expect(container.innerHTML).toBe('');
    });

    it('is open in a Free user\'s first week', async () => {
      render(<TierUpgradeOptions effectiveTier="Free" placement="matches" totalMatchCount={12} />);
      await waitFor(() => expect(cardHeaders()).toHaveLength(3));
      expect(screen.getByText('All 12 matches for your profile')).not.toBeNull();
    });

    it('is collapsed to the price line after the first week', async () => {
      window.localStorage.setItem('novira.upgradeOptions.firstSeenAt', String(Date.now() - 8 * 24 * 60 * 60 * 1000));
      render(<TierUpgradeOptions effectiveTier="Free" placement="matches" />);
      const toggle = await screen.findByRole('button', { name: /upgrade options/i });
      expect(toggle.getAttribute('aria-expanded')).toBe('false');
      await waitFor(() => expect(toggle.textContent).toContain('Bronze €5 · Silver €20 per month · Gold on request'));
      expect(cardHeaders()).toHaveLength(0);
    });

    it('opens again after paid access ended, and remembers a close', async () => {
      const user = userEvent.setup();
      window.localStorage.setItem('novira.upgradeOptions.firstSeenAt', String(Date.now() - 30 * 24 * 60 * 60 * 1000));
      const lapsed = '2026-12-01T00:00:00Z';
      const first = render(<TierUpgradeOptions effectiveTier="Free" placement="matches" lapsedTierExpiresAt={lapsed} />);
      const toggle = await screen.findByRole('button', { name: /upgrade options/i });
      expect(toggle.getAttribute('aria-expanded')).toBe('true');

      await user.click(toggle);
      first.unmount();
      render(<TierUpgradeOptions effectiveTier="Free" placement="matches" lapsedTierExpiresAt={lapsed} />);
      expect((await screen.findByRole('button', { name: /upgrade options/i })).getAttribute('aria-expanded')).toBe('false');
    });
  });
});
