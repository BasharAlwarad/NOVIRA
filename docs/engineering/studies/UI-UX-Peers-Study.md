# UI/UX compared with similar products: account menu, language switch, matches page

**Date:** 2026-12-23
**Status:** Research only
**Question:** What can NOVIRA's UI learn from similar products? The founder named three examples: "Delete account" is always visible in the account menu; the language switch only offers Arabic or English, but German may follow; and on `/matches` everything is stacked, with the map at the bottom: should a group of buttons switch between the matches and the map, so the map gets more space?
**Scope:** Product help pages (GitHub, Google, LinkedIn, Airbnb, Spotify, GoAusbildung), NN/g, Baymard, Apple HIG and App Store guidance, GOV.UK and US design systems, W3C, Google Search Central, an Airbnb engineering paper. Builds on [Matches-Page-Layout-Study.md](Matches-Page-Layout-Study.md) (2026-12-22: list first, upgrade prompt after the free part) and doesn't repeat it. Notes with every source: `docs/research/notes/ui-ux-peers/`. Checked by hand: the US design system's language-selector guidance, NN/g on tabs, Apple on account deletion. Several product pages (Booking, Indeed, StepStone, Zillow, DAAD, Make it in Germany) couldn't be read; nothing is claimed about them.

## Summary

- **The founder is right on all three.** Each example breaks a pattern the large products share.
- **Delete account belongs in the account settings, not the menu.** None of the products checked puts it in the avatar menu. GitHub, Google, LinkedIn, Airbnb and Spotify all put it inside the settings, usually at the bottom, leading to its own page. Apple: "easy to find… typically… in the app's account settings". The menu keeps the plan, "My account" and "Sign out".
- **The language switch should become a small menu now, so German drops in later.** Show a globe with the current language ("English ▾"), and list every language in its own name (English, العربية, later Deutsch). The US government design system uses a dropdown from three languages on; with two, a button is enough, but building the menu now means adding German is one line.
- **Yes to a "List | Map" switch on `/matches`, with the list as the default.** NN/g: the default tab gets the most attention, so it should hold the main content, and tabs are right when users don't need both views at once. Apple: a segmented control is for "closely related subviews" of the same thing, which list and map are. Airbnb's own paper: on a phone, people can't use list and map at the same time. The map then gets a full, taller view, with room for more later (filters, tapping a state to show its matches).
- **The page stacks too many boxes of equal weight.** NN/g and Nielsen: "card sprawl" makes everything look equally important; a card should have one main action and at most two secondary ones; secondary content should be deferred, not stacked. On `/matches` that means: one locked line instead of several empty locked cards, fewer buttons per card, and the side content (upgrade options, documents) in a sidebar on desktop.

## 1. Account menu and "Delete account"

| Product | Where delete lives | Confirmation |
|---|---|---|
| GitHub | Avatar → Settings → Account → bottom of the page | Type username or email plus a phrase; download your data first |
| Google | Data & privacy → More options → Delete your Google Account | Re-enter password; download your data first |
| LinkedIn | Me → Settings & Privacy → Account preferences → Account management → Close account | Reason, password; download your data first |
| Airbnb | Account settings → its own page | Lists what blocks it first (open bookings) |
| Spotify | Account settings → its own close page | 7 days to reactivate by an email link |

- Apple (App Store 5.1.1(v)): deletion must be "easy to find… Typically, it's included in the app's account settings", must delete the account and its data (deactivation alone is not enough), and if it finishes on a website, link straight there.
- NN/g: confirm only high-stakes actions, say exactly what happens, label the button with the outcome; typing a word fits only the rarest actions.
- GOV.UK: red "warning" buttons sparingly; a normal button for the first step, red only for the final confirmation.

**NOVIRA today:** the red "Delete account" item in the avatar menu on every page is the only way into deletion. The deletion itself already has its own page with a confirmation step (`/account/delete`, `/account/confirm-delete`).

**Recommendation:** remove it from the menu; add an "Account settings" section at the bottom of `/account` with a plain (not red) "Delete account" link to the existing page, which keeps the red button for the final step. Still one click from `/account`, which keeps it easy to find.

## 2. Language switch

- **Labels:** each language in its own name, never flags alone (NN/g); each link carries the target language (`lang`, `hreflang`; W3C, GOV.UK).
- **Two vs. more:** the US design system has a two-language button and, "if your site offers equivalent content in three or more languages", a button that opens a dropdown. GOV.UK's language navigation lists the languages, marks the current one, and keeps one consistent place.
- **Place:** top-right of the header on desktop; on a phone, in the header or the menu, not the footer (NN/g).
- **Remembering:** no redirect by IP; separate addresses per language (`/ar`, later `/de`) with reciprocal `hreflang` (Google). A cookie may remember a manual choice (W3C). NOVIRA already does both.
- **RTL:** `dir="rtl"` on `<html>` (W3C); NOVIRA's Arabic pages already have their own root layout for this.

**Recommendation:** replace the "العربية" / "English" link with a globe button showing the current language and a menu of all languages in their own names, the current one marked. Only languages a page exists in are listed (as today). Adding German later is then a translation project, not a navigation change.

## 3. The matches page: list and map

| Source | Finding |
|---|---|
| NN/g, tabs | Use tabs "when lengthy content has clear groupings"; "This default tab receives more attention from users", so the high-use content goes first and is selected by default. Not when users must compare across tabs. |
| Apple HIG | A segmented control switches "closely related subviews" (up to about 5); a tab bar is for separate sections. |
| Airbnb engineering paper | On a phone, people can't use the list and the map at the same time; the map drives most of Airbnb's searches, where location is the main choice. |
| Baymard (hotel sites) | Users often missed a "Map view" link that looked like the filters; going back from the map lost their search. A switch must stand out and keep the same filters in both views. |
| Our 2026-12-22 study | List first on phones; a map lower on a long page catches scroll swipes; 65% of users of list-first hotel sites never used the map. |

**Recommendation:** a "List | Map" segmented control above the results, next to the Ausbildung/University tabs. List is the default. The path tab applies to both views (Baymard: same filters in both). The map view gets a tall map (about 60% of the screen height), with a short list of states and counts under it, so it also works without dragging. Later the map can grow: tap a state to see its matches in the list. The map card at the bottom of the page goes away.

For NOVIRA, location is a secondary choice (field and requirements come first), so the list stays the default, unlike Airbnb.

## 4. Too many boxes

- NN/g, cards: a card holds "a few short, related pieces of information" and links to details; secondary actions are kept apart; lists beat cards for comparing.
- Nielsen, card sprawl: when everything is a card, nothing stands out; one main action and at most two secondary actions per card; importance by size and position.
- NN/g, progressive disclosure: the few most-needed things first, the rest later; no more than two levels.
- NN/g, mobile: defer secondary content into headings that expand.
- Material 3: secondary content beside the main content on desktop (side sheet), in a bottom sheet on a phone.
- GoAusbildung: tools in a left sidebar (Browse, Saved, My Applications); the card shows the listing and a bookmark; apply actions live on the detail page.

**What `/matches` does today** (founder's screenshots, Free user): a Career outlook fold-out, the plan link, the path tabs, a match card with five actions (Mark as applied, Save, Not interested, the CV offer, View official page), two empty locked cards, a "2 more matches are locked" banner, an "Upgrade options" box, the document card and the map card. All drawn as boxes of the same weight.

**Recommendations:**
1. **One locked line, not empty cards.** Replace the empty locked cards with the single "N more matches are locked — Unlock all" line that's already there. No source compared blur, empty cards and a count line, so this rests on the card-sprawl rule.
2. **Fewer actions per card:** "View official page" as the main action, "Save" and "Mark as applied" as secondary, "Not interested" in a "⋯" menu, and the CV offer as one quiet text line (as now).
3. **Desktop sidebar:** on wide screens, put Career outlook, My plan, Upgrade options and the document prompt in a right-hand column beside the list. Today the page is about 640 px wide on a 1280 px screen, with empty space on both sides. Phones keep the current order.

## Recommendations

In the order I'd build them (each is a small build, all are product choices for the founder):

1. **Move "Delete account" to `/account`** (an "Account settings" section at the bottom, plain link, the existing two-step deletion pages unchanged). ~0.5 day.
2. **"List | Map" switch on `/matches`**, list by default, tall map view, the path tab applies to both. ~1 day.
3. **One locked line instead of empty locked cards, and fewer buttons per card** ("Not interested" into a "⋯" menu). ~0.5 day.
4. **Language menu** (globe + current language, every language in its own name). ~0.5 day. German itself stays a separate, later project.
5. **Desktop sidebar on `/matches`.** ~1 day; after 2 and 3, because it changes the same page.

Each change ships in English and Arabic, with its browser tests.

## Not yet researched / unconfirmed

- Booking, Indeed, StepStone, Zillow, Google, DAAD and Make it in Germany: their list/map and language patterns weren't readable; the mobile "Show map" floating button is common but not confirmed from an official page.
- No study compared blur, empty locked cards and a count line for premium items.
- Whether German law requires deletion to be as easy as signing up: the EDPB says this for withdrawing consent, not for deleting accounts; a lawyer question if it ever matters.
- How many NOVIRA users open the map: measure it with Plausible after launch.

## Sources

Full lists in the notes (`account-menu-and-delete.md`, `language-switcher.md`, `list-map-views.md`, `results-page-density.md`). The main ones:

- [GitHub: deleting your account](https://docs.github.com/en/account-and-profile/how-tos/account-management/deleting-your-personal-account)
- [Google: delete your Google Account](https://support.google.com/accounts/answer/32046)
- [LinkedIn: close your account](https://www.linkedin.com/help/linkedin/answer/a1338221)
- [Airbnb: delete your account](https://www.airbnb.com/help/article/2273)
- [Spotify: close your account](https://support.spotify.com/us/article/how-can-i-close-my-spotify-account/)
- [Apple: offering account deletion in your app](https://developer.apple.com/support/offering-account-deletion-in-your-app)
- [NN/g: confirmation dialogs](https://www.nngroup.com/articles/confirmation-dialog/)
- [GOV.UK Design System: button](https://design-system.service.gov.uk/components/button/), [language navigation](https://design-system.service.gov.uk/components/language-navigation/)
- [US Web Design System: language selector](https://designsystem.digital.gov/components/language-selector/)
- [NN/g: language switching on e-commerce sites](https://www.nngroup.com/articles/language-switching-ecommerce/)
- [W3C: language of parts](https://www.w3.org/WAI/WCAG22/Understanding/language-of-parts), [W3C: content negotiation](https://www.w3.org/International/questions/qa-site-conneg)
- [Google Search Central: multi-regional sites](https://developers.google.com/search/docs/specialty/international/managing-multi-regional-sites), [localized versions](https://developers.google.com/search/docs/specialty/international/localized-versions)
- [NN/g: tabs, used right](https://www.nngroup.com/articles/tabs-used-right/)
- [Apple HIG: segmented controls](https://developer.apple.com/design/human-interface-guidelines/segmented-controls)
- [Airbnb: learning to rank for maps (arXiv)](https://arxiv.org/html/2407.00091v1)
- [Baymard: split view for accommodations](https://baymard.com/blog/accommodations-split-view)
- [NN/g: cards](https://www.nngroup.com/articles/cards-component/), [progressive disclosure](https://www.nngroup.com/articles/progressive-disclosure/), [deferring secondary content on mobile](https://www.nngroup.com/articles/defer-secondary-content-for-mobile/)
- [Jakob Nielsen: the card pattern](https://www.uxtigers.com/post/card-pattern)
- [Material 3: side sheets](https://m3.material.io/components/side-sheets/guidelines)
- [GoAusbildung: dashboard overview](https://goausbildung.com/docs/students/getting-started/my-jobs-dashboard-overview)
