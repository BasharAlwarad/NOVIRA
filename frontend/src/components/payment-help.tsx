import type { Lang } from '@/lib/i18n';
import { PLANS_MESSAGES } from '@/lib/i18n/messages/plans';
import { EGP_PER_EUR, EGP_RATE_DATE, EGP_RATE_DATE_AR, egpRounded } from '@/lib/tier-pricing';

// Row 18 (2026-12-10, docs/product/MVP-Launch-Plan.md): two small notes
// shown next to prices and pay buttons.
//
// G7 / App-Review A7: Egyptian banks often block online payments in a
// foreign currency by default. Stripe Payment Links don't send people back
// to us after a failed attempt, so the only place to say this is before
// they click — right under the pay button. The plans FAQ has the longer
// answer.
type Tone = 'dark' | 'light';

const TONE_CLASS: Record<Tone, string> = {
  dark: 'text-white/80',
  light: 'text-slate-500',
};

export function CardDeclinedNote({
  tone = 'light',
  className = '',
  lang = 'en',
}: {
  tone?: Tone;
  className?: string;
  lang?: Lang;
}) {
  return (
    <p className={`text-xs leading-5 ${TONE_CLASS[tone]} ${className}`} data-testid="card-declined-note">
      {PLANS_MESSAGES[lang].cardDeclined}
    </p>
  );
}

// P2: "about EGP 300" next to a euro price (display only, see tier-pricing.ts).
export function EgpAmount({ eur, className = '', lang = 'en' }: { eur: number; className?: string; lang?: Lang }) {
  return (
    <span className={className} data-testid="egp-amount">
      {PLANS_MESSAGES[lang].egpAbout(eur, egpRounded(eur))}
    </span>
  );
}

export function EgpNote({
  tone = 'light',
  className = '',
  lang = 'en',
}: {
  tone?: Tone;
  className?: string;
  lang?: Lang;
}) {
  return (
    <p className={`text-xs leading-5 ${TONE_CLASS[tone]} ${className}`} data-testid="egp-note">
      {PLANS_MESSAGES[lang].egpNote(EGP_PER_EUR, lang === 'ar' ? EGP_RATE_DATE_AR : EGP_RATE_DATE)}
    </p>
  );
}
