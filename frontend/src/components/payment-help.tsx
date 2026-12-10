import { EGP_NOTE, formatEgp } from '@/lib/tier-pricing';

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

export function CardDeclinedNote({ tone = 'light', className = '' }: { tone?: Tone; className?: string }) {
  return (
    <p className={`text-xs leading-5 ${TONE_CLASS[tone]} ${className}`} data-testid="card-declined-note">
      Card declined? Turn on international online payments in your bank app, or try another card.
    </p>
  );
}

// P2: "about EGP 300" next to a euro price (display only, see tier-pricing.ts).
export function EgpAmount({ eur, className = '' }: { eur: number; className?: string }) {
  return (
    <span className={className} data-testid="egp-amount">
      about {formatEgp(eur)}
    </span>
  );
}

export function EgpNote({ tone = 'light', className = '' }: { tone?: Tone; className?: string }) {
  return (
    <p className={`text-xs leading-5 ${TONE_CLASS[tone]} ${className}`} data-testid="egp-note">
      {EGP_NOTE}
    </p>
  );
}
