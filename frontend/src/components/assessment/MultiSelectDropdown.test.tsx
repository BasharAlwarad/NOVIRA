// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it } from 'vitest';
import { MultiSelectDropdown } from './MultiSelectDropdown';

const OPTIONS = [
  { label: 'Family in Germany', value: 'family' },
  { label: 'Studied there', value: 'studied' },
  { label: 'Worked there', value: 'worked' },
  { label: 'None', value: 'none' },
];

function Harness({ initial = [] as string[] }) {
  const [values, setValues] = useState<string[]>(initial);
  return (
    <>
      <MultiSelectDropdown options={OPTIONS} selectedValues={values} onChange={setValues} exclusiveValue="none" />
      <output data-testid="values">{values.join(',')}</output>
      <button type="button">Outside</button>
    </>
  );
}

const values = () => screen.getByTestId('values').textContent;
const trigger = () => document.querySelector<HTMLButtonElement>('[aria-haspopup="listbox"]')!;

describe('MultiSelectDropdown', () => {
  it('is closed at first and summarises the selection', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    expect(screen.queryByRole('listbox')).toBeNull();
    expect(trigger().textContent).toContain('Select…');

    await user.click(trigger());
    await user.click(screen.getByLabelText('Family in Germany'));
    expect(trigger().textContent).toContain('Family in Germany');
    await user.click(screen.getByLabelText('Worked there'));
    expect(trigger().textContent).toContain('2 selected');
    expect(values()).toBe('family,worked');
  });

  it('"None" clears the others, and picking another option clears "None"', async () => {
    const user = userEvent.setup();
    render(<Harness initial={['family', 'studied']} />);
    await user.click(trigger());
    await user.click(screen.getByLabelText('None'));
    expect(values()).toBe('none');
    await user.click(screen.getByLabelText('Studied there'));
    expect(values()).toBe('studied');
  });

  it('unticking removes a value', async () => {
    const user = userEvent.setup();
    render(<Harness initial={['family', 'studied']} />);
    await user.click(trigger());
    await user.click(screen.getByLabelText('Family in Germany'));
    expect(values()).toBe('studied');
  });

  it('closes on a click outside', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.click(trigger());
    expect(screen.queryByRole('listbox')).not.toBeNull();
    await user.click(screen.getByRole('button', { name: 'Outside' }));
    expect(screen.queryByRole('listbox')).toBeNull();
  });
});
