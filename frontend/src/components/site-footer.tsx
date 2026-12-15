import Link from 'next/link';
import { CONTACT_EMAIL } from '@/lib/about';
import { FIELD_PAGE_LINKS } from '@/lib/field-pages';
import { GUIDES, GUIDES_INDEX } from '@/lib/guides';
import type { Lang } from '@/lib/i18n';
import { leadsToEnglish, localizedHref } from '@/lib/i18n';
import { ARABIC_LINK_TEXT, FOOTER_MESSAGES } from '@/lib/i18n/messages/chrome';
import { PLANS_MESSAGES } from '@/lib/i18n/messages/plans';

// Rewritten 2026-12-06 (docs/product/App-Review.md B1): the old copy said NOVIRA helps
// "people in Germany" (the users are in Egypt and the Middle East), promised
// "specialists, experts" and "personalized advice" (one founder; and
// "advice" is exactly the wording docs/legal/Legal.md §1 avoids), and ended with the
// tech stack. Everything here describes what the app actually does today.
// The contact email (lib/about.ts) shows here once the founder sets it (docs/product/App-Review.md D5).
// Text: lib/i18n/messages/chrome.ts (English and Arabic, §1.7).
export function SiteFooter({ lang = 'en' }: { lang?: Lang }) {
  const m = FOOTER_MESSAGES[lang];
  const tiers = PLANS_MESSAGES[lang].tierLabel;
  return (
    <footer
      id="contact"
      className="mt-10 border-t border-slate-200 bg-white/90"
    >
      <div className="mx-auto grid w-full max-w-7xl gap-8 px-4 py-10 sm:px-6 lg:grid-cols-3 lg:px-8">
        <div className="space-y-3">
          <p className="text-sm font-semibold uppercase tracking-[0.28em] text-emerald-700">
            NOVIRA
          </p>
          <p className="text-sm leading-6 text-slate-600">
            {m.about}
          </p>
        </div>

        <div className="space-y-3 text-sm leading-6 text-slate-600">
          <p className="font-semibold text-slate-900">{m.sourcesTitle}</p>
          <p>
            {m.sources}
          </p>
          <p className="text-slate-500">
            {m.disclaimer}
          </p>
        </div>

        <div className="space-y-3 text-sm text-slate-600">
          <p className="font-semibold text-slate-900">{m.getStarted}</p>
          <ul className="space-y-2">
            <li>
              <FooterLink lang={lang} path="/assessment">{m.freeAssessment}</FooterLink>
            </li>
            <li>
              {m.plans}{' '}
              <FooterLink lang={lang} path="/plans/tier-1">{tiers.bronze}</FooterLink>
              {' · '}
              <FooterLink lang={lang} path="/plans/tier-2">{tiers.silver}</FooterLink>
              {' · '}
              <FooterLink lang={lang} path="/plans/tier-3">{tiers.gold}</FooterLink>
            </li>
            <li>
              <FooterLink lang={lang} path="/free-help">{m.freeHelp}</FooterLink>
            </li>
            <li>
              <FooterLink lang={lang} path="/offer-check">{m.offerCheck}</FooterLink>
            </li>
            <li>
              <FooterLink lang={lang} path="/funding">{m.funding}</FooterLink>
            </li>
            <li>
              <FooterLink lang={lang} path="/interview-guide">{m.interviewGuide}</FooterLink>
            </li>
            <li>
              <FooterLink lang={lang} path={GUIDES_INDEX.path}>{m.allGuides}</FooterLink>
            </li>
            {[...GUIDES, ...FIELD_PAGE_LINKS].map((g) => (
              <li key={g.path}>
                <FooterLink lang={lang} path={g.path}>
                  {lang === 'ar' ? (ARABIC_LINK_TEXT[g.path]?.title ?? g.title) : g.title}
                </FooterLink>
              </li>
            ))}
            <li>
              <FooterLink lang={lang} path="/about">{m.aboutNovira}</FooterLink>
            </li>
            {CONTACT_EMAIL && (
              <li>
                <a href={`mailto:${CONTACT_EMAIL}`} className="hover:text-emerald-700 hover:underline">
                  {CONTACT_EMAIL}
                </a>
              </li>
            )}
            <li>
              <FooterLink lang={lang} path="/signin">{m.signIn}</FooterLink>
            </li>
          </ul>
        </div>
      </div>
    </footer>
  );
}

// A footer link: to the Arabic page when there is one, otherwise the English
// page, marked "(English)" on Arabic pages.
function FooterLink({ path, lang, children }: { path: string; lang: Lang; children: React.ReactNode }) {
  return (
    <>
      <Link href={localizedHref(path, lang)} className="hover:text-emerald-700 hover:underline">
        {children}
      </Link>
      {leadsToEnglish(path, lang) && <span className="ms-1 text-xs text-slate-500">{FOOTER_MESSAGES[lang].inEnglish}</span>}
    </>
  );
}
