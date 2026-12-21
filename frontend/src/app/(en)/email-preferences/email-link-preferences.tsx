'use client';

import { useEffect, useState } from 'react';
import { EMAIL_CATEGORIES, type EmailCategory, type EmailPreferences } from '@/lib/contracts/email-preferences';
import { getEmailPreferencesByToken, saveEmailPreferencesByToken } from '@/lib/api/email-preferences';
import { EMAIL_LINK_PAGE_TEXT as T, EMAIL_PREFERENCES_MESSAGES } from '@/lib/i18n/messages/email-preferences';
import { EmailPreferenceToggles, withCategory } from '@/components/email-preference-toggles';

const t = EMAIL_PREFERENCES_MESSAGES.en;

export function EmailLinkPreferences({ token, type }: { token: string; type: EmailCategory | null }) {
  const [prefs, setPrefs] = useState<EmailPreferences | null>(null);
  const [error, setError] = useState<string | null>(token ? null : T.missingToken);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!token) return;
    getEmailPreferencesByToken(token)
      .then(setPrefs)
      .catch((err) => setError(err instanceof Error ? err.message : t.loadFailed));
  }, [token]);

  async function save(off: EmailCategory[], done: string | null) {
    setSaving(true);
    setNotice(null);
    try {
      setPrefs(await saveEmailPreferencesByToken(token, off));
      setNotice(done ?? t.saved);
    } catch (err) {
      setNotice(err instanceof Error ? err.message : t.saveFailed);
    } finally {
      setSaving(false);
    }
  }

  if (error) {
    return <p className="mt-4 rounded-2xl bg-red-50 px-4 py-2.5 text-sm text-red-800">{error}</p>;
  }
  if (!prefs) {
    return <p className="mt-4 text-sm text-slate-600">{T.loading}</p>;
  }

  const typeIsOn = type !== null && !prefs.off.includes(type);
  const allOff = EMAIL_CATEGORIES.every((c) => prefs.off.includes(c));

  return (
    <div className="mt-2">
      <p className="text-sm text-slate-600">{T.forAccount(prefs.email)}</p>
      {typeIsOn && (
        <button
          type="button"
          className="btn mt-5 rounded-full border-0 bg-emerald-400 text-slate-950 hover:bg-emerald-500"
          disabled={saving}
          onClick={() => save(withCategory(prefs.off, type, false), T.unsubscribed(t.categories[type].label))}
        >
          {T.unsubscribeFrom(t.categories[type].label)}
        </button>
      )}
      <div className="mt-6 rounded-3xl border border-slate-200 bg-white p-5">
        <p className="text-sm text-slate-600">{t.intro}</p>
        <div className="mt-2">
          <EmailPreferenceToggles
            off={prefs.off}
            disabled={saving}
            lang="en"
            onChange={(category, enabled) => save(withCategory(prefs.off, category, enabled), null)}
          />
        </div>
        {!allOff && (
          <button
            type="button"
            className="mt-3 text-sm font-medium text-slate-700 underline underline-offset-2 hover:text-slate-900"
            disabled={saving}
            onClick={() => save([...EMAIL_CATEGORIES], null)}
          >
            {T.allOff}
          </button>
        )}
        <p className="mt-3 text-xs text-slate-600">{t.always}</p>
      </div>
      <p className="mt-3 min-h-5 text-sm" role="status">
        {notice && <span className="text-emerald-700">{notice}</span>}
      </p>
      <p className="mt-2 text-xs text-slate-600">{T.signInHint}</p>
    </div>
  );
}
