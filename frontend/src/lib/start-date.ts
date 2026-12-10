// G9 (2026-12-10, docs/product/MVP-Launch-Plan.md row 18): a listing whose
// start date has already passed. Listings whose application deadline has
// passed are already hidden by the backend (MatchingService.PassesHardFilters),
// but a passed start date isn't a reason to hide: Ausbildung places often
// take a later start, and we don't know whether this one does. So it is
// flagged, never guessed either way.

// yyyy-MM-dd (the backend's DateOnly) compared with today's UTC date —
// string comparison is safe for that fixed-width format.
export function hasStartDatePassed(startDate: string | null | undefined, today: Date = new Date()): boolean {
  if (!startDate) return false;
  return startDate < today.toISOString().slice(0, 10);
}

export const PASSED_START_NOTE = 'The place may still be open, or for a later start: check the listing.';
