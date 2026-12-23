# Best-practice language switcher (EN + AR today, DE and more later)

**Researched:** 2026-12-23

## Findings

### Labels, flags, lang attributes
- Name each language in its own language ("Español", not "Spanish"); don't use flags alone, as many languages span countries. NN/g also says flags can accompany text in e-commerce, and that a flag alone is small and easy to miss. — [NN/g: language switching on ecommerce sites](https://www.nngroup.com/articles/language-switching-ecommerce/) (official/research org; page fetched 2026-12-23; the "don't use flags to denote countries" line is from a search snippet of an NN/g result, not on the fetched page — unconfirmed on the page itself)
- Each link to another language carries `lang` of the target (W3C example: `<a lang="de">Deutsch</a>`, `lang="zh-hant"` etc.). — [W3C WCAG 2.2 Understanding 3.1.2 Language of Parts](https://www.w3.org/WAI/WCAG22/Understanding/language-of-parts) (official; seen 2026-12-23). 3.1.2 is Level AA.
- W3C quick tips: put clearly visible navigation to localized versions on each page, labelled in the target language. — [W3C i18n quick tips](https://www.w3.org/International/quicktips/) (official; from search snippet, page not opened)
- GOV.UK Language navigation: native names ("Cymraeg"); `<nav aria-label="Language">` (label translated); current language as `<span aria-current="true" lang=..>`; other languages as links with `rel="alternate" lang hreflang`; hidden link text translated into the target language; one consistent location across the service in all languages. Status: **trial** (GOV.UK Frontend 6.5.0, Aug 2026). Don't offer it unless all key information exists in the other language. Notes Arabic/RTL may require component and layout changes. — [GOV.UK Design System: Language navigation](https://design-system.service.gov.uk/components/language-navigation/) (official; seen 2026-12-23)
- DWP's older Welsh toggle: link text is the language name only, no aria-label replacing it; being retired in favour of the GOV.UK component. — [DWP toggle to Welsh](https://design-system.dwp.gov.uk/patterns/toggle-to-welsh) (official, search snippet; 2026-12-23)

### Toggle vs dropdown vs page, by number of languages
- US Web Design System splits patterns: two languages (a styled button showing the other language; the unstyled link version only "for limited space" or secondary navigation — corrected 2026-12-23 after a direct check), three or more (button opening a dropdown; use only when equivalent content exists in all). Avoid when translations are incomplete. Dropdown links to other languages get their own `lang`. — [USWDS language selector](https://designsystem.digital.gov/components/language-selector/) (official; seen 2026-12-23)
- European Commission "Language list": selector shown on first visit or via the top-right switcher on any page; show only languages in which the content is actually translated. EU sites cover 24 languages, so they use an overlay list. — [EC component library: language list](https://ec.europa.eu/component-library/eu/components/language-list/usage) (official; from search snippet only, page fetch returned 404 on 2026-12-23 — unconfirmed on page)
- Practitioner guides suggest a search box only for long lists. — [Smartling](https://www.smartling.com/blog/language-selector-best-practices) (secondary; lead only)
- Inference (not a source claim): link/toggle for 2; a dropdown (button with label) for 3 to about 8; an overlay/modal with search beyond that.

### Placement, icon, mobile
- Desktop: top-right of header; if not found there users look top-left. Mobile: above the fold or inside the nav menu; footers get missed. NN/g saw a participant fail to find a footer switcher. — [NN/g ecommerce switchers](https://www.nngroup.com/articles/language-switching-ecommerce/) (official/research; fetched 2026-12-23). Footer finding is from a search snippet of NN/g's international research (unconfirmed on a fetched page).
- Icons: NN/g recommends text labels on all icons, as most icons are ambiguous (a globe icon with a wrong tooltip is the negative example). So use globe + current-language text, not globe alone. — [NN/g tooltip guidelines](https://www.nngroup.com/articles/tooltip-guidelines/) (official; search snippet only, 2026-12-23). The ecommerce article does not mention a globe icon.
- Wikimedia's language-switching notes list problems with a hidden or low-prominence selector and the icon's discoverability on mobile; test with RTL speakers. — [MediaWiki: Language Switching Research](https://www.mediawiki.org/wiki/Reading/Web/Desktop_Improvements/Language_Switching_Research) (official, Wikimedia; seen 2026-12-23). It is design notes, not a user study.

### Remembering the choice, no IP redirects
- Google: don't use IP analysis to adapt content; avoid automatic redirects between language versions (they can keep users and crawlers from seeing all versions); offer links to other versions; use separate URLs per language, not cookies or browser settings alone. — [Google: managing multi-regional and multilingual sites](https://developers.google.com/search/docs/specialty/international/managing-multi-regional-sites) (official; seen 2026-12-23)
- W3C: negotiate on `Accept-Language` server-side with a default; don't guess from IP or location; when the user switches, store a cookie or localStorage value that overrides browser settings. — [W3C: language negotiation](https://www.w3.org/International/questions/qa-site-conneg) (official; seen 2026-12-23)
- NN/g: set language from browser settings, let users save the choice and change it later. — [NN/g](https://www.nngroup.com/articles/language-switching-ecommerce/) (2026-12-23)
- Note the tension: Google warns against auto-redirects, W3C/NN/g allow server-side defaults. Sources don't reconcile this. A safe reading is that the URL is the source of truth, the cookie only applies on the bare root, and any suggestion is a dismissible banner (inference, flag for the founder).

### URL prefixes and hreflang
- Subdirectories (/ar, /de): low maintenance, share one host, single server location. Subdomains are ambiguous ("de" language or country). URL parameters are not recommended. — [Google multi-regional](https://developers.google.com/search/docs/specialty/international/managing-multi-regional-sites) (official; 2026-12-23)
- hreflang: each version lists itself and all others; links must be reciprocal or they are ignored; fully-qualified URLs; add `x-default` as fallback (especially for language selectors or auto-redirecting home pages). Google says it doesn't use `hreflang` or the `lang` attribute to detect page language, it uses visible content. Localized versions are duplicates only if main content stays untranslated. — [Google: localized versions](https://developers.google.com/search/docs/specialty/international/localized-versions) (official; seen 2026-12-23)
- Implication: each new language adds one more hreflang entry on every page pair, so generate them from one config list.

### RTL
- Set `dir="rtl"` on `<html>` (not `<body>`) for Arabic pages; use `dir` on other elements only to switch direction (e.g. inline `bdi`/`span`). — [W3C: structural markup and RTL](https://www.w3.org/International/questions/qa-html-dir) (official; search snippet, 2026-12-23)
- GOV.UK warns that RTL support may require modifying components and layouts, and that name/number/address formats vary. — [GOV.UK Language navigation](https://design-system.service.gov.uk/components/language-navigation/) (2026-12-23)
- Switcher label for Arabic link should carry `lang="ar"` and render in Arabic; the English label on Arabic pages carries `lang="en"` (from W3C/GOV.UK examples above). Keep the switcher in the same logical position (header end side) so it mirrors with the layout (inference).

## Unconfirmed / gaps
- Real products not verified: Booking.com, Airbnb, Google, Apple, DAAD (redirected to an interim site), Goethe-Institut (403), Make it in Germany (bot-check page), Bundesagentur (404 on tested URL). No claims made about how they do it.
- Wikipedia's current switcher behaviour (sidebar/ULS, remembering choice) not confirmed beyond the research page above.
- EU component page and the NN/g footer and flag lines are snippets only; GOV.UK has no dedicated pre-2026 toggle page found (DWP version only).
- No official source found on a numeric threshold for toggle vs dropdown vs modal beyond USWDS (2 vs 3+).
- Next.js-specific implementation (middleware, `Vary`, cookie) not researched.

## Sources
- [NN/g: 6 Tips for Improving Language Switchers on Ecommerce Sites](https://www.nngroup.com/articles/language-switching-ecommerce/)
- [NN/g: Tooltip Guidelines](https://www.nngroup.com/articles/tooltip-guidelines/)
- [W3C WCAG 2.2 Understanding: Language of Parts](https://www.w3.org/WAI/WCAG22/Understanding/language-of-parts)
- [W3C: language negotiation](https://www.w3.org/International/questions/qa-site-conneg)
- [W3C: structural markup and RTL](https://www.w3.org/International/questions/qa-html-dir)
- [W3C i18n quick tips](https://www.w3.org/International/quicktips/)
- [GOV.UK Design System: Language navigation](https://design-system.service.gov.uk/components/language-navigation/)
- [DWP toggle to Welsh](https://design-system.dwp.gov.uk/patterns/toggle-to-welsh)
- [USWDS language selector](https://designsystem.digital.gov/components/language-selector/)
- [EC component library: language list](https://ec.europa.eu/component-library/eu/components/language-list/usage)
- [Google: localized versions](https://developers.google.com/search/docs/specialty/international/localized-versions)
- [Google: managing multi-regional and multilingual sites](https://developers.google.com/search/docs/specialty/international/managing-multi-regional-sites)
- [MediaWiki: Language Switching Research](https://www.mediawiki.org/wiki/Reading/Web/Desktop_Improvements/Language_Switching_Research)
- [Smartling (secondary)](https://www.smartling.com/blog/language-selector-best-practices)
