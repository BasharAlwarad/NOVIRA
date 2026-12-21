'use client';

import { useEffect, useState } from 'react';
import type { EmailCategory } from '@/lib/contracts/email-preferences';
import { getAccountEmailPreferences, saveAccountEmailPreferences } from '@/lib/api/email-preferences';
import { useLang } from '@/lib/i18n/lang-context';
import { EMAIL_PREFERENCES_MESSAGES } from '@/lib/i18n/messages/email-preferences';
import { EmailPreferenceToggles, withCategory } from '@/components/email-preference-toggles';

type Status = 'idle' | 'saving' | 'saved' | 'error';

// G6: which notification emails the signed-in user gets (/account/plan).
export function EmailPreferencesSection() {
  const lang = useLang();
  const t = EMAIL_PREFERENCES_MESSAGES[lang];
  const [off, setOff] = useState<EmailCategory[] | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [status, setStatus] = useState<Status>('idle');

  useEffect(() => {
    getAccountEmailPreferences()
      .then((prefs) => setOff(prefs.off))
      .catch(() => setLoadFailed(true));
  }, []);

  async function change(category: EmailCategory, enabled: boolean) {
    if (!off) return;
    const previous = off;
    setOff(withCategory(off, category, enabled));
    setStatus('saving');
    try {
      setOff((await saveAccountEmailPreferences(withCategory(previous, category, enabled))).off);
      setStatus('saved');
    } catch {
      setOff(previous);
      setStatus('error');
    }
  }

  return (
    <section className="rounded-3xl border border-slate-200 bg-white p-5" data-testid="email-preferences">
      <h2 className="text-sm font-semibold text-slate-900">{t.title}</h2>
      <p className="mt-1 text-sm text-slate-600">{t.intro}</p>
      {loadFailed ? (
        <p className="mt-3 text-sm text-red-600">{t.loadFailed}</p>
      ) : off ? (
        <div className="mt-2">
          <EmailPreferenceToggles off={off} disabled={status === 'saving'} lang={lang} onChange={change} />
        </div>
      ) : null}
      <p className="mt-2 text-xs text-slate-600">{t.always}</p>
      <p className="mt-2 min-h-5 text-xs" role="status">
        {status === 'saving' && <span className="text-slate-600">{t.saving}</span>}
        {status === 'saved' && <span className="text-emerald-700">{t.saved}</span>}
        {status === 'error' && <span className="text-red-600">{t.saveFailed}</span>}
      </p>
    </section>
  );
}
