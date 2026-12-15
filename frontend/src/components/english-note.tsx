import { leadsToEnglish, type Lang } from '@/lib/i18n';
import { FOOTER_MESSAGES } from '@/lib/i18n/messages/chrome';

// " (English)" after a link from an Arabic page to an English-only page.
export function EnglishNote({ path, lang }: { path: string; lang: Lang }) {
  if (!leadsToEnglish(path, lang)) return null;
  return <span className="ms-1 text-xs text-slate-500">{FOOTER_MESSAGES[lang].inEnglish}</span>;
}
