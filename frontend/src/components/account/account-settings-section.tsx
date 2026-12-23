'use client';

import Link from 'next/link';
import { localizedHref } from '@/lib/i18n';
import { useLang } from '@/lib/i18n/lang-context';
import { ACCOUNT_MESSAGES } from '@/lib/i18n/messages/account';

// Where "Delete account" lives (UI/UX peers study, 2026-12-23): at the bottom
// of the account settings, as GitHub, Google, LinkedIn, Airbnb and Spotify do,
// not in the avatar menu on every page. A plain link here; the red button is
// only on the final step (/account/delete), as GOV.UK advises.
export function AccountSettingsSection() {
  const lang = useLang();
  const t = ACCOUNT_MESSAGES[lang];
  return (
    <section aria-labelledby="account-settings-title" className="rounded-3xl border border-slate-200 bg-white p-5">
      <h2 id="account-settings-title" className="text-sm font-semibold text-slate-900">
        {t.settingsTitle}
      </h2>
      <p className="mt-1 text-sm leading-6 text-slate-600">{t.deleteIntro}</p>
      <Link
        href={localizedHref('/account/delete', lang)}
        className="mt-3 inline-block text-sm font-semibold text-slate-700 underline underline-offset-2 hover:text-red-700"
      >
        {t.deleteLink}
      </Link>
    </section>
  );
}
