'use client';

import { Printer } from 'lucide-react';

export function PrintButton({ label = 'Print or save as PDF' }: { label?: string }) {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500 px-3 py-1.5 text-sm font-semibold text-emerald-800 hover:bg-emerald-50 print:hidden"
      data-testid="print-button"
    >
      <Printer className="h-4 w-4" aria-hidden />
      {label}
    </button>
  );
}
