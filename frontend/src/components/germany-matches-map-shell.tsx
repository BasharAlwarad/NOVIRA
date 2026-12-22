'use client';

import dynamic from 'next/dynamic';
import { CollapsibleSection } from '@/components/collapsible-section';
import type { StateCount } from '@/lib/contracts/matches';
import { useLang } from '@/lib/i18n/lang-context';
import { MATCH_BANNER_MESSAGES, mapSummary } from '@/lib/i18n/messages/matches';

// Kept out of germany-matches-map.tsx so importing it never pulls Leaflet in.
// Title, description and summary per language: MATCH_BANNER_MESSAGES.
export const MAP_HEIGHT_PX = 320;

// Same height as the loaded map (+2px for its border), so nothing jumps
// when Leaflet arrives.
function MapLoading() {
  return <div aria-busy="true" className="animate-pulse rounded-2xl border border-slate-200 bg-slate-100" style={{ height: MAP_HEIGHT_PX + 2 }} />;
}

const GermanyMatchesMap = dynamic(
  () => import('@/components/germany-matches-map').then((mod) => mod.GermanyMatchesMap),
  { ssr: false, loading: () => <MapLoading /> },
);

// The map of matches per state (matches page layout study, 2026-12-22):
// last on /matches for every plan and closed by default. A tall draggable
// map on a phone catches the swipes meant for the page (NN/g), so the bar
// shows the same numbers as one line of text, and Leaflet loads only when
// someone opens it. Renders nothing when there is nothing to map.
export function MatchesMapSection({ stateBreakdown }: { stateBreakdown: StateCount[] }) {
  const lang = useLang();
  const m = MATCH_BANNER_MESSAGES[lang];
  if (stateBreakdown.length === 0) return null;
  return (
    <div className="isolate" data-testid="matches-map">
      <CollapsibleSection
        title={m.mapTitle}
        description={m.mapDescription}
        collapsedSummary={mapSummary(stateBreakdown, lang)}
        defaultOpen={false}
      >
        <GermanyMatchesMap stateBreakdown={stateBreakdown} />
      </CollapsibleSection>
    </div>
  );
}
