'use client';

import dynamic from 'next/dynamic';
import type { StateCount } from '@/lib/contracts/matches';
import { useLang } from '@/lib/i18n/lang-context';
import { MATCH_BANNER_MESSAGES, stateName } from '@/lib/i18n/messages/matches';

// Kept out of germany-matches-map.tsx so importing it never pulls Leaflet in.
// The Map view of /matches (List | Map switch, UI/UX peers study,
// 2026-12-23) gives the map most of the screen: 60% of the window height,
// never less than 320px.
export const MAP_HEIGHT = 'max(320px, 60vh)';

// Same height as the loaded map (+2px for its border), so nothing jumps
// when Leaflet arrives.
function MapLoading() {
  return (
    <div
      aria-busy="true"
      className="animate-pulse rounded-2xl border border-slate-200 bg-slate-100"
      style={{ height: `calc(${MAP_HEIGHT} + 2px)` }}
    />
  );
}

const GermanyMatchesMap = dynamic(
  () => import('@/components/germany-matches-map').then((mod) => mod.GermanyMatchesMap),
  { ssr: false, loading: () => <MapLoading /> },
);

// The Map view: the map, then the same numbers as a list (readable without
// the map, and for screen readers). `emptyText` shows when nothing on the
// current tab has a place we can map.
export function MatchesMapView({ stateBreakdown, emptyText }: { stateBreakdown: StateCount[]; emptyText: string }) {
  const lang = useLang();
  const m = MATCH_BANNER_MESSAGES[lang];
  if (stateBreakdown.length === 0) {
    return (
      <p className="rounded-3xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-500" data-testid="matches-map-empty">
        {emptyText}
      </p>
    );
  }
  const sorted = [...stateBreakdown].sort((a, b) => b.count - a.count || a.state.localeCompare(b.state));
  return (
    <section className="isolate space-y-3" data-testid="matches-map" aria-labelledby="matches-map-title">
      <div>
        <h2 id="matches-map-title" className="text-base font-semibold text-slate-950">{m.mapTitle}</h2>
        <p className="mt-1 text-sm text-slate-600">{m.mapDescription}</p>
      </div>
      <GermanyMatchesMap stateBreakdown={stateBreakdown} />
      <ul className="flex flex-wrap gap-2" data-testid="matches-map-states">
        {sorted.map((entry) => (
          <li key={entry.state} className="rounded-full bg-slate-100 px-3 py-1 text-sm text-slate-700">
            {m.mapCount(stateName(entry.state, lang), entry.count)}
          </li>
        ))}
      </ul>
    </section>
  );
}
