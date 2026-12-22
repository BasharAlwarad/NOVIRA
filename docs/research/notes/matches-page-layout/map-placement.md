# Where should a map sit relative to a results list, especially on mobile?

**Researched:** 2026-12-22

## Findings
- NN/g mobile-location-search tests: maps often sit in the lower half of a phone screen, so scroll swipes pan the map instead of the page ("swipe ambiguity"); full-width maps with no gutter make it worse; gutters or a hide-map link reduce it — [NN/g, Mobile Maps for Locations](https://www.nngroup.com/articles/mobile-maps-locations/) (official research)
- Same article: on mobile websites, maps on search-results pages can be omitted; show the list and put maps on detail pages. On apps, offer a map toggle but default to the list (higher information density). Participants never asked for a map when none was shown — same source (official research). Note: study is about location search (find nearby places), not a region-count overview.
- Same article: maps can seem unresponsive on slow mobile connections, so users repeat gestures; aggregated number markers (Redfin) were called confusing — same source.
- Baymard hotel-search study: 7 in 10 sites defaulted to list without map; 65% of users never used a map to compare, often because they could not find it. Recommendation: split view (list and map together) on desktop; 95% engaged the map in Hilton's split view. Article does not cover mobile — [Baymard, Accommodations split view](https://baymard.com/blog/accommodations-split-view) (official research; detail guidelines are paywalled)
- Baymard: separate map views lose filters (75% of Expedia users who zoomed then returned to list saw unfiltered list) — same source. Relevant only to interactive maps; NOVIRA's map is an overview.
- Accessibility: WCAG 1.1.1 requires a text alternative serving the equivalent purpose; W3C WAI draft tutorial lists maps as "complex images" needing a two-part alternative (short + long description) — [W3C Understanding 1.1.1](https://www.w3.org/WAI/WCAG21/Understanding/non-text-content), [W3C WAI Complex Images (draft)](https://www.w3.org/WAI/EO/Drafts/tutorials/images/complex) (official; tutorial is a draft)
- Accessibility (secondary): a text summary before the map and the same data as a list/table: [Macmillan Learning accessible map recommendations (PDF)](https://go.macmillanlearning.com/rs/122-CFG-317/images/Accessible%20Map%20Recommendations.pdf?version=0). Leaflet advises testing with keyboard and screen reader: [Leaflet accessibility](https://leafletjs.com/examples/accessibility/).
- Make it in Germany has a states explorer map (separate from jobs); its job listings (from Bundesagentur Jobsuche) are filtered by state, not by map — [Make it in Germany, German states](https://www.make-it-in-germany.com/en/living-in-germany/advisory/german-states/), [job listings](https://www.make-it-in-germany.com/en/making-it/job-listings/) (official; via search snippets, pages not opened)

## Unconfirmed / gaps
- Airbnb, Booking.com, Zillow, Indeed, LinkedIn, Glassdoor, StepStone: no official help/design page read. Only secondary mention: Airbnb desktop split view (ClickZ, not opened). Mobile pattern for these is unconfirmed.
- Material Design guidance on list+map: nothing found.
- No research found on a non-interactive count-per-state overview map specifically, or on tall-map performance/scroll cost beyond NN/g's swipe and slow-response points.
- Nothing found on map position for results-summary maps (above vs below) beyond the NN/g "lower half" scroll problem.

## Sources
- https://www.nngroup.com/articles/mobile-maps-locations/
- https://baymard.com/blog/accommodations-split-view
- https://www.w3.org/WAI/WCAG21/Understanding/non-text-content
- https://www.w3.org/WAI/EO/Drafts/tutorials/images/complex
- https://go.macmillanlearning.com/rs/122-CFG-317/images/Accessible%20Map%20Recommendations.pdf?version=0
- https://leafletjs.com/examples/accessibility/
- https://www.make-it-in-germany.com/en/living-in-germany/advisory/german-states/
- https://www.make-it-in-germany.com/en/making-it/job-listings/
