// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { CollapsibleSection } from './collapsible-section';

describe('CollapsibleSection', () => {
  it('starts open by default and closes on click (content unmounted)', async () => {
    const user = userEvent.setup();
    render(
      <CollapsibleSection title="Map" description="Where your matches are">
        <p>Inside</p>
      </CollapsibleSection>,
    );
    const toggle = screen.getByRole('button', { name: /map/i });
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    expect(screen.queryByText('Inside')).not.toBeNull();

    await user.click(toggle);
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(screen.queryByText('Inside')).toBeNull();
  });

  it('shows the collapsed summary only while closed', async () => {
    const user = userEvent.setup();
    render(
      <CollapsibleSection title="Upgrade options" description="Plans" collapsedSummary="Bronze €5 per month" defaultOpen={false}>
        <p>Cards</p>
      </CollapsibleSection>,
    );
    expect(screen.queryByText('Bronze €5 per month')).not.toBeNull();
    expect(screen.queryByText('Plans')).toBeNull();

    await user.click(screen.getByRole('button', { name: /upgrade options/i }));
    expect(screen.queryByText('Bronze €5 per month')).toBeNull();
    expect(screen.queryByText('Plans')).not.toBeNull();
  });

  it('in controlled mode reports the change and follows the open prop', async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    const { rerender } = render(
      <CollapsibleSection title="Section" open={false} onOpenChange={onOpenChange}>
        <p>Body</p>
      </CollapsibleSection>,
    );
    await user.click(screen.getByRole('button', { name: /section/i }));
    expect(onOpenChange).toHaveBeenCalledWith(true);
    // Still closed until the parent passes open={true}.
    expect(screen.queryByText('Body')).toBeNull();

    rerender(
      <CollapsibleSection title="Section" open onOpenChange={onOpenChange}>
        <p>Body</p>
      </CollapsibleSection>,
    );
    expect(screen.queryByText('Body')).not.toBeNull();
  });
});
