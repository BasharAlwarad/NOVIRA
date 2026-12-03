'use client';

import { useCallback, useEffect, useState } from 'react';
import { fetchMyAccount, NotSignedInError } from '@/lib/api/account';
import type { Account } from '@/lib/contracts/account';

export type AccountPageState =
  | { status: 'loading' }
  | { status: 'not-signed-in' }
  | { status: 'error' }
  | { status: 'loaded'; account: Account };

// Shared by every /account tab (Profile, Documents, Messages, Plan — split
// into separate routes 2026-12-03). Each tab page loads the account itself
// and hands it to AccountShell, so a tab that changes something the shell
// shows (e.g. a Stripe checkout landing on Profile changes the tier) can
// call reload() to refresh it.
export function useAccount(): { state: AccountPageState; reload: () => Promise<void> } {
  const [state, setState] = useState<AccountPageState>({ status: 'loading' });

  const reload = useCallback(async () => {
    try {
      const account = await fetchMyAccount();
      setState({ status: 'loaded', account });
    } catch (error) {
      setState({ status: error instanceof NotSignedInError ? 'not-signed-in' : 'error' });
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    reload();
  }, [reload]);

  return { state, reload };
}
