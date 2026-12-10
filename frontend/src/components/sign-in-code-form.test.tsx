// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const replace = vi.fn();
vi.mock('next/navigation', () => ({ useRouter: () => ({ replace }) }));

const verifySignInCode = vi.fn();
vi.mock('@/lib/api/auth', async () => {
  const actual = await vi.importActual<typeof import('@/lib/api/auth')>('@/lib/api/auth');
  return { ...actual, verifySignInCode: (...args: unknown[]) => verifySignInCode(...args) };
});

import { RateLimitedError } from '@/lib/api/auth';
import { SignInCodeForm } from './sign-in-code-form';

async function submitCode(code: string) {
  const user = userEvent.setup();
  render(<SignInCodeForm email="someone@example.com" />);
  await user.type(screen.getByLabelText(/6-digit code/i), code);
  await user.click(screen.getByRole('button', { name: 'Sign in' }));
}

describe('SignInCodeForm', () => {
  beforeEach(() => {
    replace.mockReset();
    verifySignInCode.mockReset();
  });

  it('sends the email and the typed code, then goes to /matches when a profile exists', async () => {
    verifySignInCode.mockResolvedValue({ hasProfile: true });
    await submitCode('123 456');
    expect(verifySignInCode).toHaveBeenCalledWith('someone@example.com', '123 456');
    expect(replace).toHaveBeenCalledWith('/matches');
  });

  it('goes to /account when there is no profile yet', async () => {
    verifySignInCode.mockResolvedValue({ hasProfile: false });
    await submitCode('123456');
    expect(replace).toHaveBeenCalledWith('/account');
  });

  it("shows the backend's message and marks the field invalid when the code is wrong", async () => {
    verifySignInCode.mockRejectedValue(new Error('That code is wrong or has expired.'));
    await submitCode('000000');
    expect((await screen.findByRole('alert')).textContent).toBe('That code is wrong or has expired.');
    expect(screen.getByLabelText(/6-digit code/i).getAttribute('aria-invalid')).toBe('true');
    expect(replace).not.toHaveBeenCalled();
  });

  it('asks to wait after too many attempts', async () => {
    verifySignInCode.mockRejectedValue(new RateLimitedError());
    await submitCode('000000');
    expect((await screen.findByRole('alert')).textContent).toMatch(/too many attempts/i);
  });

  it('disables the button while checking', async () => {
    verifySignInCode.mockReturnValue(new Promise(() => {}));
    await submitCode('123456');
    const button = screen.getByRole('button', { name: 'Checking…' }) as HTMLButtonElement;
    expect(button.disabled).toBe(true);
  });
});
