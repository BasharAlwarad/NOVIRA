'use client';

import { useEffect } from 'react';
import { track, type AnalyticsEvent } from '@/lib/analytics';

// Sends one analytics event the first time it renders in this browser
// (remembered in localStorage under `novira-tracked:<event>`). Renders
// nothing. Added 2026-12-21 for "Trial ended seen" (B3).
export function TrackOnce({ event }: { event: AnalyticsEvent }) {
  useEffect(() => {
    const key = `novira-tracked:${event}`;
    try {
      if (window.localStorage.getItem(key)) return;
      window.localStorage.setItem(key, '1');
    } catch {
      // Storage blocked: send it anyway, at worst once per page view.
    }
    track(event);
  }, [event]);
  return null;
}
