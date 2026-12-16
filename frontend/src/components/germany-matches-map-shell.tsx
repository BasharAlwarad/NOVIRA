'use client';

import { CollapsibleSection } from '@/components/collapsible-section';
import { useLang } from '@/lib/i18n/lang-context';
import { MATCH_BANNER_MESSAGES } from '@/lib/i18n/messages/matches';

// Shared by the map and its loading placeholder (page speed, §1.6 item 7):
// the placeholder is the same height as the loaded map, so nothing below it
// jumps when Leaflet arrives (the old one was a bare 320px box: shorter than
// the map with its title bar).
// Kept out of germany-matches-map.tsx so importing it never pulls Leaflet in.
// Title and description per language: MATCH_BANNER_MESSAGES (§1.7 D1).
export const MAP_HEIGHT_PX = 320;

export function GermanyMatchesMapLoading() {
  const m = MATCH_BANNER_MESSAGES[useLang()];
  return (
    <div className="isolate" aria-busy="true">
      <CollapsibleSection title={m.mapTitle} description={m.mapDescription}>
        {/* +2px: the loaded map's 1px border, top and bottom. */}
        <div className="animate-pulse rounded-2xl border border-slate-200 bg-slate-100" style={{ height: MAP_HEIGHT_PX + 2 }} />
      </CollapsibleSection>
    </div>
  );
}
