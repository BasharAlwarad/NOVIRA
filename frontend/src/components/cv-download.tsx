'use client';

import { useState } from 'react';
import { Download } from 'lucide-react';

// D-A free basic CV (2026-12-09, docs/product/MVP-Launch-Plan.md §1.2): any
// signed-in user downloads a PDF built from their saved profile — no AI, no
// review. Fetched (not a plain link) so a backend { message } — e.g. "add your
// name first" — shows inline instead of downloading a JSON file.
export function CvDownload({ hasUnsavedChanges }: { hasUnsavedChanges: boolean }) {
  const [status, setStatus] = useState<'idle' | 'loading' | 'error'>('idle');
  const [message, setMessage] = useState<string | null>(null);

  const handleDownload = async () => {
    setStatus('loading');
    setMessage(null);
    try {
      const response = await fetch('/api/intake/cv-pdf', { cache: 'no-store' });
      if (!response.ok) {
        const data = await response.json().catch(() => null);
        setStatus('error');
        setMessage(data?.message ?? 'Your CV could not be created. Please try again.');
        return;
      }
      const url = URL.createObjectURL(await response.blob());
      const link = document.createElement('a');
      link.href = url;
      link.download = 'CV.pdf';
      link.click();
      URL.revokeObjectURL(url);
      setStatus('idle');
    } catch {
      setStatus('error');
      setMessage('Your CV could not be created. Please check your connection and try again.');
    }
  };

  return (
    <section className="rounded-3xl border border-slate-200 bg-white p-5">
      <h2 className="text-sm font-semibold text-slate-900">Your CV</h2>
      <p className="mt-1 text-xs leading-5 text-slate-500">
        A basic CV as a PDF, built from your saved profile in the German CV layout. Free on every
        plan. Edit your profile above and download it again any time.
      </p>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={handleDownload}
          disabled={status === 'loading' || hasUnsavedChanges}
          className="inline-flex items-center gap-2 rounded-full bg-emerald-400 px-5 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-emerald-300 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Download className="h-4 w-4" aria-hidden />
          {status === 'loading' ? 'Creating…' : 'Download my CV (PDF)'}
        </button>
        {hasUnsavedChanges && (
          <p className="text-xs font-medium text-amber-700">Save your changes first — the CV uses your saved profile.</p>
        )}
        {status === 'error' && message && <p className="text-xs font-medium text-red-600">{message}</p>}
      </div>
    </section>
  );
}
