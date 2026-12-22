import { describe, expect, it } from 'vitest';
import {
  mapSummary,
  noMatchesReason,
  countAr,
  formatFullDate,
  formatMonthYear,
  MATCH_BANNER_MESSAGES,
  MATCHES_MESSAGES,
  matchStatusText,
} from '@/lib/i18n/messages/matches';
import { matchStatusLabel, NOT_INTERESTED_REASON_LABELS, reasonLabel } from '@/lib/match-status';

// The matches page wording (§1.7 stage D1). messages.test.ts checks the
// Arabic blocks are complete; this checks the English stayed as it was and
// the Arabic counting and dates read right.

describe('matches page wording', () => {
  it('English keeps the wording the page had before the move', () => {
    const en = MATCHES_MESSAGES.en;
    expect(en.titleCount(12)).toBe('Your matches: 12');
    expect(en.unlockAll(30, 5)).toBe('Unlock all 30 — €5/month →');
    expect(en.lockedMore(4)).toBe('…and 4 more locked here.');
    expect(en.showMore(8, 11)).toBe('Show 8 more (11 left)');
    expect(en.noOpenMatches('University')).toBe(
      'No open university matches right now — check back soon as more real opportunities are added.',
    );
    expect(MATCH_BANNER_MESSAGES.en.endsOn('Bronze', 'Dec 20, 2026', 1)).toBe(
      "Bronze access ends on Dec 20, 2026 (1 day left). Renewing now adds a month after that — you won't lose any days.",
    );
    expect(MATCH_BANNER_MESSAGES.en.trialLeft(3, 'Dec 19')).toBe('Bronze free trial: 3 days left (until Dec 19)');
    expect(formatMonthYear('2027-10-01', 'en')).toBe('Oct 2027');
    expect(formatFullDate('2027-10-05', 'en')).toBe('Oct 5, 2027');
  });

  it('status labels: English unchanged, Arabic per path', () => {
    expect(matchStatusLabel('Offer', 'University')).toBe('Admitted');
    expect(matchStatusLabel('Offer', 'Ausbildung')).toBe('Got an offer');
    expect(matchStatusLabel('Applied', null)).toBe('Applied — waiting to hear back');
    expect(NOT_INTERESTED_REASON_LABELS.PayOrCost).toBe("Pay or costs don't work");
    expect(matchStatusText('Offer', 'University', 'ar')).toBe('تم قبولي');
    expect(reasonLabel('Rejected', 'VisaOrResidence', 'ar')).toBe('التأشيرة أو الإقامة');
  });

  it('Arabic counts use the right noun form', () => {
    const forms = { one: 'فرصة واحدة', two: 'فرصتان', few: 'فرص', many: 'فرصة' };
    expect(countAr(1, forms)).toBe('فرصة واحدة');
    expect(countAr(2, forms)).toBe('فرصتان');
    expect(countAr(7, forms)).toBe('7 فرص');
    expect(countAr(25, forms)).toBe('25 فرصة');
    expect(MATCH_BANNER_MESSAGES.ar.endsOn('البرونزية', '20 ديسمبر 2026', 2)).toContain('يومان');
  });

  it('Arabic dates have Arabic months and Western digits', () => {
    expect(formatMonthYear('2027-10-01', 'ar')).toBe('أكتوبر 2027');
    expect(formatFullDate('2027-10-05', 'ar')).toBe('5 أكتوبر 2027');
  });
});

describe('noMatchesReason', () => {
  it('names the real reason: no field, no listings in the field, or none fits the other answers', () => {
    expect(noMatchesReason(null, null, 'en')).toMatch(/don't include an occupation field/);
    expect(noMatchesReason('Civil Engineering', 0, 'en')).toMatch(/any approved opportunities in Civil Engineering yet/);
    expect(noMatchesReason('Civil Engineering', 12, 'en')).toMatch(/12 opportunities in Civil Engineering, but none is open to you right now: they ask/);
    expect(noMatchesReason('Welding', 1, 'en')).toMatch(/1 opportunity in Welding, but none is open to you right now: it asks/);
    expect(noMatchesReason('هندسة مدنية', 3, 'ar')).toMatch(/هندسة مدنية.*3/);
  });

  it('never predicts an outcome', () => {
    for (const text of [noMatchesReason('X', 0, 'en'), noMatchesReason('X', 5, 'en'), noMatchesReason(null, null, 'en')]) {
      expect(text).not.toMatch(/qualif|chance|guarantee/i);
    }
  });
});

describe('mapSummary', () => {
  const breakdown = [
    { state: 'Berlin', count: 2 },
    { state: 'Bavaria', count: 5 },
    { state: 'Hesse', count: 1 },
    { state: 'Saxony', count: 2 },
    { state: 'Bremen', count: 1 },
  ];

  it('lists the states with the most matches first, then a count of the rest', () => {
    expect(mapSummary(breakdown, 'en')).toBe('Bavaria 5 · Berlin 2 · Saxony 2 · 2 more states — show the map');
    expect(mapSummary(breakdown.slice(0, 2), 'en')).toBe('Bavaria 5 · Berlin 2 — show the map');
    expect(mapSummary([...breakdown, { state: 'Hamburg', count: 1 }].slice(0, 4), 'en')).toMatch(/1 more state —/);
  });

  it('names the states in Arabic', () => {
    expect(mapSummary(breakdown, 'ar')).toBe('بافاريا 5 · برلين 2 · ساكسونيا 2 · ولايات أخرى: 2، اعرض الخريطة');
  });
});
