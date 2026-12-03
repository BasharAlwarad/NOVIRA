'use client';

import { createContext, useContext } from 'react';

// Provided by app/admin/layout.tsx, which owns the sidebar's count badges.
// A page that clears something the badges count (e.g. resolving an
// unrecorded payment on /admin/revenue) calls refreshNavCounts() so the
// sidebar updates right away instead of waiting for the next navigation.
export interface AdminNavCountsContextValue {
  refreshNavCounts: () => void;
}

export const AdminNavCountsContext = createContext<AdminNavCountsContextValue>({
  refreshNavCounts: () => {},
});

export function useAdminNavCounts(): AdminNavCountsContextValue {
  return useContext(AdminNavCountsContext);
}
