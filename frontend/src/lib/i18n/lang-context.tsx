'use client';

import { createContext, useContext, type ReactNode } from 'react';
import type { Lang } from '@/lib/i18n';

// The page's language for client components (§1.7 stage B), so the
// assessment and result components don't need a lang prop passed through
// every level. The Arabic root layout (app/(ar)/layout.tsx) provides 'ar';
// everywhere else the default, 'en', applies.
const LangContext = createContext<Lang>('en');

export function LangProvider({ lang, children }: { lang: Lang; children: ReactNode }) {
  return <LangContext.Provider value={lang}>{children}</LangContext.Provider>;
}

export function useLang(): Lang {
  return useContext(LangContext);
}
