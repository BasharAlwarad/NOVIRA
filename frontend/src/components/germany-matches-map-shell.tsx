'use client';

import { CollapsibleSection } from '@/components/collapsible-section';

// Shared by the map and its loading placeholder (page speed, §1.6 item 7):
// the placeholder is the same height as the loaded map, so nothing below it
// jumps when Leaflet arrives (the old one was a bare 320px box: shorter than
// the map with its title bar).
// Kept out of germany-matches-map.tsx so importing it never pulls Leaflet in.
export const MAP_TITLE = 'Germany matches map';
export const MAP_DESCRIPTION =
  'Where your matches are — the number in each marker is how many opportunities are in that state.';
export const MAP_HEIGHT_PX = 320;

export function GermanyMatchesMapLoading() {
  return (
    <div className="isolate" aria-busy="true">
      <CollapsibleSection title={MAP_TITLE} description={MAP_DESCRIPTION}>
        {/* +2px: the loaded map's 1px border, top and bottom. */}
        <div className="animate-pulse rounded-2xl border border-slate-200 bg-slate-100" style={{ height: MAP_HEIGHT_PX + 2 }} />
      </CollapsibleSection>
    </div>
  );
}
