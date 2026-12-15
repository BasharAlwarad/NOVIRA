'use client';

import { useState } from 'react';
import { ChevronDown } from 'lucide-react';

// Round 20: a shared "dropdown with a description" collapsible wrapper —
// used for both the Germany matches map (replacing round 19's bespoke
// hide/show bar) and the Bronze/Silver/Gold upgrade cards row, so the two
// collapsible sections on /matches look and behave the same way instead of
// being two different ad-hoc patterns. Mount/unmount `children` rather than
// animate height — matters most for the map (Leaflet doesn't redraw its
// tiles correctly if its container resizes without an explicit
// map.invalidateSize() call), and is simplest to keep identical for both.
export function CollapsibleSection({
  title,
  description,
  collapsedSummary,
  defaultOpen = true,
  open: controlledOpen,
  onOpenChange,
  children,
}: {
  title: string;
  description?: string;
  // Shown under the title only while closed — e.g. the upgrade options'
  // one-line price summary, so a collapsed section still says what's inside.
  collapsedSummary?: string;
  defaultOpen?: boolean;
  // Optional controlled mode, for callers that remember the open state
  // (TierUpgradeOptions on /matches). Uncontrolled when omitted.
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  children: React.ReactNode;
}) {
  const [uncontrolledOpen, setUncontrolledOpen] = useState(defaultOpen);
  const open = controlledOpen ?? uncontrolledOpen;
  const toggle = () => {
    const next = !open;
    if (controlledOpen === undefined) setUncontrolledOpen(next);
    onOpenChange?.(next);
  };
  const subtitle = !open && collapsedSummary ? collapsedSummary : description;

  return (
    <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white">
      <button
        type="button"
        onClick={toggle}
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-3 px-4 py-3 text-start transition hover:bg-slate-50"
      >
        <div>
          <p className="text-sm font-semibold text-slate-900">{title}</p>
          {subtitle && <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>}
        </div>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-slate-400 transition-transform ${open ? 'rotate-180' : ''}`}
          aria-hidden="true"
        />
      </button>
      {open && <div className="px-4 pb-4">{children}</div>}
    </div>
  );
}
