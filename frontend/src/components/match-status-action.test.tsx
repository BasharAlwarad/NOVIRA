// @vitest-environment jsdom
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { MatchActivity } from '@/lib/contracts/match-activity';

const setMatchStatus = vi.fn();
const clearMatchStatus = vi.fn();
vi.mock('@/lib/api/match-activity', () => ({
  setMatchStatus: (...args: unknown[]) => setMatchStatus(...args),
  clearMatchStatus: (...args: unknown[]) => clearMatchStatus(...args),
}));

import { MatchStatusAction } from './match-status-action';

function activity(overrides: Partial<MatchActivity>): MatchActivity {
  return {
    opportunityId: 'opp-1',
    status: 'Applied',
    reason: null,
    reasonNote: null,
    appliedAt: '2026-12-01T10:00:00Z',
    statusChangedAt: '2026-12-01T10:00:00Z',
    opportunityTitle: '[test] Listing',
    opportunityProvider: '[test] Provider',
    opportunityPath: 'Ausbildung',
    isArchived: false,
    ...overrides,
  };
}

function setup(current?: MatchActivity) {
  const onChanged = vi.fn();
  render(<MatchStatusAction opportunityId="opp-1" path="Ausbildung" activity={current} onChanged={onChanged} />);
  return { user: userEvent.setup(), onChanged };
}

describe('MatchStatusAction', () => {
  beforeEach(() => {
    setMatchStatus.mockReset();
    clearMatchStatus.mockReset();
  });

  it('marks a new match as applied and reports the result', async () => {
    const saved = activity({ status: 'Applied' });
    setMatchStatus.mockResolvedValue(saved);
    const { user, onChanged } = setup();
    await user.click(screen.getByRole('button', { name: /mark as applied/i }));
    expect(setMatchStatus).toHaveBeenCalledWith('opp-1', { status: 'Applied', reason: null, reasonNote: null });
    expect(onChanged).toHaveBeenCalledWith('opp-1', saved);
  });

  it('"Not interested" offers optional reasons; Skip saves without one', async () => {
    setMatchStatus.mockResolvedValue(activity({ status: 'NotInterested' }));
    const { user } = setup();
    await user.click(screen.getByRole('button', { name: 'More actions' }));
    await user.click(screen.getByRole('menuitem', { name: 'Not interested' }));
    expect(screen.getByText('Why not? (optional)')).not.toBeNull();
    await user.click(screen.getByRole('button', { name: 'Skip' }));
    expect(setMatchStatus).toHaveBeenCalledWith('opp-1', { status: 'NotInterested', reason: null, reasonNote: null });
  });

  it('"Not interested" sits in the ⋯ menu, which Escape closes', async () => {
    const { user } = setup();
    expect(screen.queryByRole('button', { name: 'Not interested' })).toBeNull();
    const more = screen.getByRole('button', { name: 'More actions' });
    await user.click(more);
    expect(more.getAttribute('aria-expanded')).toBe('true');
    expect(document.activeElement).toBe(screen.getByRole('menuitem', { name: 'Not interested' }));
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('menu')).toBeNull();
    expect(document.activeElement).toBe(more);
  });

  it('"Other" sends the typed note with the reason', async () => {
    setMatchStatus.mockResolvedValue(activity({ status: 'NotInterested' }));
    const { user } = setup();
    await user.click(screen.getByRole('button', { name: 'More actions' }));
    await user.click(screen.getByRole('menuitem', { name: 'Not interested' }));
    await user.click(screen.getByRole('button', { name: 'Other' }));
    await user.type(screen.getByPlaceholderText('A few words (optional)'), '  too far away  ');
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(setMatchStatus).toHaveBeenCalledWith('opp-1', { status: 'NotInterested', reason: 'Other', reasonNote: 'too far away' });
  });

  it('Cancel leaves the reason question without saving', async () => {
    const { user } = setup();
    await user.click(screen.getByRole('button', { name: 'More actions' }));
    await user.click(screen.getByRole('menuitem', { name: 'Not interested' }));
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.getByRole('button', { name: /mark as applied/i })).not.toBeNull();
    expect(setMatchStatus).not.toHaveBeenCalled();
  });

  it('after applying, moving to Rejected asks for a reason first; other states save at once', async () => {
    setMatchStatus.mockResolvedValue(activity({ status: 'Interview' }));
    const { user } = setup(activity({ status: 'Applied' }));
    expect(screen.getByText(/Applied 1 Dec 2026/)).not.toBeNull();

    await user.selectOptions(screen.getByRole('combobox'), 'Interview');
    expect(setMatchStatus).toHaveBeenLastCalledWith('opp-1', { status: 'Interview', reason: null, reasonNote: null });

    setMatchStatus.mockClear();
    await user.selectOptions(screen.getByRole('combobox'), 'Rejected');
    expect(setMatchStatus).not.toHaveBeenCalled();
    expect(screen.getByText('Did they say why? (optional)')).not.toBeNull();
  });

  it('Undo clears the status', async () => {
    clearMatchStatus.mockResolvedValue(undefined);
    const { user, onChanged } = setup(activity({ status: 'Saved', appliedAt: null }));
    expect(screen.getByText('★ Saved')).not.toBeNull();
    await user.click(screen.getByRole('button', { name: 'Undo' }));
    expect(clearMatchStatus).toHaveBeenCalledWith('opp-1');
    expect(onChanged).toHaveBeenCalledWith('opp-1', null);
  });

  it('shows the error and keeps the buttons when saving fails', async () => {
    setMatchStatus.mockRejectedValue(new Error('Could not save.'));
    const { user, onChanged } = setup();
    await user.click(screen.getByRole('button', { name: /mark as applied/i }));
    await waitFor(() => expect(screen.getByText('Could not save.')).not.toBeNull());
    expect(onChanged).not.toHaveBeenCalled();
    expect((screen.getByRole('button', { name: /mark as applied/i }) as HTMLButtonElement).disabled).toBe(false);
  });
});
