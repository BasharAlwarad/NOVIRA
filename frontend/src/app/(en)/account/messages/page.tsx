'use client';

import { MessagesPanel } from '@/components/messages-panel';
import { AccountShell } from '@/components/account/account-shell';
import { useAccount } from '@/hooks/useAccount';

// The Messages tab. Messages got their own route in the 2026-10-04 UI/UX
// hardening pass (point 7); since 2026-12-03 it's one of the four /account
// tabs (see AccountShell) instead of a separate page with a "back" link.
// Reuses MessagesPanel, the exact same component the floating contact
// drawer uses, so the two can never show a different version of the same
// conversation.
export default function AccountMessagesPage() {
  const { state } = useAccount();

  return (
    <AccountShell active="messages" state={state}>
      {(account) => <MessagesPanel effectiveTier={account.effectiveTier} />}
    </AccountShell>
  );
}
