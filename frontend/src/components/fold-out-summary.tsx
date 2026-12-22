import { ChevronDown } from 'lucide-react';

// The header row of a <details> fold-out, drawn like CollapsibleSection's
// button (title, optional one-line subtitle, a down-arrow at the end that
// turns when open), so every fold-out on a page looks the same (2026-12-22,
// founder: "consistency in the structure"). The <details> needs `group`.
// No 'use client': server pages use it too.
export function FoldOutSummary({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-start marker:hidden [&::-webkit-details-marker]:hidden">
      <span>
        <span className="block text-sm font-semibold text-slate-900">{title}</span>
        {subtitle && <span className="mt-0.5 block text-xs text-slate-500">{subtitle}</span>}
      </span>
      <ChevronDown className="h-4 w-4 shrink-0 text-slate-400 transition-transform group-open:rotate-180" aria-hidden="true" />
    </summary>
  );
}
