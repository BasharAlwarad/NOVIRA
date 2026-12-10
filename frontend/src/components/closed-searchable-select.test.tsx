// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it } from 'vitest';
import { ClosedSearchableSelect } from './editable-profile-section';

const OPTIONS = [
  { label: 'Nursing', value: 'nursing', description: 'Health' },
  { label: 'Electrician', value: 'electrician', description: 'Trades' },
  { label: 'Software Development', value: 'software-development', description: 'IT' },
];

function Harness({ initial }: { initial: string | null }) {
  const [value, setValue] = useState<string | null>(initial);
  return (
    <>
      <ClosedSearchableSelect options={OPTIONS} value={value} onChange={setValue} label="Occupation field" />
      <output data-testid="value">{value ?? ''}</output>
    </>
  );
}

describe('ClosedSearchableSelect (occupation picker on /account)', () => {
  it('shows only the current choice while closed', () => {
    render(<Harness initial="nursing" />);
    expect(screen.getByTestId('closed-select-value').textContent).toBe('Nursing');
    expect(screen.queryByRole('listbox')).toBeNull();
  });

  it('opens on "Change", picks by search, then closes on the new choice', async () => {
    const user = userEvent.setup();
    render(<Harness initial="nursing" />);
    await user.click(screen.getByRole('button', { name: 'Change occupation field' }));
    await user.type(screen.getByRole('combobox'), 'elect');
    expect(screen.getAllByRole('option').map((o) => o.textContent)).toEqual(['Electrician']);
    await user.keyboard('{Enter}');
    expect(screen.getByTestId('value').textContent).toBe('electrician');
    expect(screen.getByTestId('closed-select-value').textContent).toBe('Electrician');
  });

  it('"Keep …" closes without changing anything', async () => {
    const user = userEvent.setup();
    render(<Harness initial="nursing" />);
    await user.click(screen.getByRole('button', { name: 'Change occupation field' }));
    await user.click(screen.getByRole('button', { name: 'Keep Nursing' }));
    expect(screen.getByTestId('value').textContent).toBe('nursing');
    expect(screen.queryByRole('listbox')).toBeNull();
  });

  it('is open straight away when nothing is chosen yet', () => {
    render(<Harness initial={null} />);
    expect(screen.queryByRole('listbox')).not.toBeNull();
    expect(screen.queryByTestId('closed-select-value')).toBeNull();
  });
});
