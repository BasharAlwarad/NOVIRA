# List/map view switching and organising multi-content pages

**Researched:** 2026-12-23
Builds on (not repeated): docs/research/notes/matches-page-layout/map-placement.md (NN/g mobile list-first, Baymard split view 65%/95%/75%).

## Findings
Pages read in full unless marked "(search snippet)".

### Evidence on list vs map toggles
- Baymard (hotel search, desktop): users often missed the "Map View" link because it did not stand out from filter/sort options; Back button from the map reset the search; zoomed-map changes did not carry to the list; one user said they would "bounce back and forth between the 2". Article has no mobile guidance. Booking.com's split-view overlay was the default 50% of the time and users often mistook it for the full results page. — [Baymard, Accommodations split view](https://baymard.com/blog/accommodations-split-view) (official research; seen 2026-12-23)
- Implication reported by the source: when a toggle is used, the switch must be prominent, keep state (filters/area) and keep the user's place. Split view removes the switch altogether, but only fits wide screens.
- Airbnb engineering paper: "Overall the search box generates 20% of searches, the rest coming from maps" (paraphrase: maps drive ~80% of searches); "95% of users click ≤12 map pins"; "On mobile, users cannot interact with both list-results and map-results at the same time." Caveat: these are Airbnb search-volume stats for an interactive location-search product, not a share of users who prefer map over list. — [Learning to Rank for Maps at Airbnb (arXiv)](https://arxiv.org/html/2407.00091v1) (official engineering paper, via fetch summary; seen 2026-12-23)
- Airbnb help: listings on the map may differ from the list; guests refine via filters or the map. No help page describing the "Show map" button found. — [Airbnb help 421](https://www.airbnb.com/help/article/421) (search snippet only, official)
- ImmoScout24: 2025 release notes say listings appear in both list and map view; spring 2025 press PDF describes a "hybrid map search" combining list and interactive map. Control placement not confirmed. — [ImmoScout24 release 2025](https://www.immobilienscout24.de/anbieten/lp/release-2025.html), [Scout24 AI search PDF](https://www.scout24.com/fileadmin/user_upload/20250403_IS24_New_AI_Search.pdf) (official, search snippet only). Secondary: [antwort.net](https://www.antwort.net/a/technologie/wie-kann-ich-die-ansicht-bei-immobilienscout24-aendern.html) says icons above the results switch list/map/gallery, app has same switch (secondary, unverified).
- Zillow: no official help page for map/list toggle found. Secondary: a Zillow Group post says users once switched via "List"/"Photos" buttons under the map; a Zillow app guide says "tap List at the top left" — [Zillow Group](https://zillowgroup.com/news/the-search-is-on), [Zillow Homes to Compare guide](https://www.zillow.com/learn/home-comparison-tool-zillow-app) (search snippets, may be outdated).

### Segmented control vs tabs vs sticky nav (design guidance)
- Apple HIG: segmented control = "closely related choices that affect an object, state, or view"; on iOS "switch between closely related subviews"; "For switching between completely separate sections of an app, use a tab bar instead." Max ~5 segments on iPhone, 5–7 on wide UI. Use nouns for labels; text or icons, not mixed. On macOS: "Use a tab view in the main window area — instead of a segmented control — for view switching." — [Apple HIG, Segmented controls](https://developer.apple.com/design/human-interface-guidelines/segmented-controls.md) (official; seen 2026-12-23)
- NN/g tabs: use for lengthy content with clear groupings; "The fewer tabs, the better"; avoid tabs when users must compare across tabs; non-default tabs should hold supplemental content because the default tab gets most attention; labels 1–2 words, not all caps; mark selected tab with two cues; place tab list directly above panel; do not stack rows of tabs; if content has no distinct groups, use one page with subheadings; accordions suit mobile, tabs usually better on desktop. — [NN/g, Tabs, Used Right](https://www.nngroup.com/articles/tabs-used-right/) (official; seen 2026-12-23)
- NN/g in-page links / table of contents (search snippets only, article not opened): jump links suit long pages, add clutter on short ones; many testers failed to notice a sticky TOC, so label it clearly ("On this page"); sticky works best in a side rail. — [NN/g, In-page links](https://www.nngroup.com/articles/in-page-links-content-navigation/), [NN/g, Table of contents](https://nngroup.com/articles/table-of-contents) (official, snippet)
- Design-system guidance (secondary, snippets): segmented control for switching views of the same content within one screen, 2–5 options, one always selected; tabs for navigating between distinct sections; replace with a dropdown if it will not fit small screens. EU Commission web guide: split into multiple pages if over seven sections on one page. — [Primer](https://primer-2defa01b02-26441320.drafts.github.io/components/segmented-control), [Keystone](https://wcmauthorguide.pa.gov/en/keystone-design-system/design-system-components/Segmented-Control.html), [EC Europa web guide](https://commission.europa.eu/resources/europa-web-guide/design-content-and-development/content/page-layouts-and-components/components/page-navigation_da)

## Unconfirmed / gaps
- No official page read for how Airbnb, Booking.com, Zillow, ImmoScout24, Indeed, StepStone, Google Maps/Jobs, Studyportals/Mastersportal, DAAD database or Make it in Germany place the list/map switch on mobile or desktop. The "floating Show map button" pattern is not confirmed from any official source.
- No hard data on what share of users prefer map vs list. Only Baymard's 65% (did not use a map on list-default sites) and Airbnb's ~80% of searches originating on the map (different product, different metric).
- Material Design 3 official pages (m3.material.io) not reached; only secondary summaries.
- NN/g in-page links and TOC articles, and NN/g on segmented controls/"view switchers": not opened / nothing found at nngroup.com.
- Nothing found on a count-per-state overview map in a toggle.

## Sources
- https://baymard.com/blog/accommodations-split-view
- https://arxiv.org/html/2407.00091v1
- https://www.airbnb.com/help/article/421
- https://developer.apple.com/design/human-interface-guidelines/segmented-controls.md
- https://www.nngroup.com/articles/tabs-used-right/
- https://www.nngroup.com/articles/in-page-links-content-navigation/
- https://nngroup.com/articles/table-of-contents
- https://www.immobilienscout24.de/anbieten/lp/release-2025.html
- https://www.scout24.com/fileadmin/user_upload/20250403_IS24_New_AI_Search.pdf
- https://www.antwort.net/a/technologie/wie-kann-ich-die-ansicht-bei-immobilienscout24-aendern.html
- https://zillowgroup.com/news/the-search-is-on
- https://www.zillow.com/learn/home-comparison-tool-zillow-app
- https://commission.europa.eu/resources/europa-web-guide/design-content-and-development/content/page-layouts-and-components/components/page-navigation_da
