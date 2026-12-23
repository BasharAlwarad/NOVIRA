# Results-page density: cards, locked items, side content, hierarchy, mobile

**Researched:** 2026-12-23 (all pages seen 2026-12-23). Builds on `docs/research/notes/matches-page-layout/` (order, upgrade placement), not repeated.

## Findings

### (1) Card contents and actions
- NN/g: a card is "a container for a few short, related pieces of information", a snapshot that links to a fuller page. Clicking anywhere on the card usually opens the detail page. Secondary actions (share etc.) should be separated from the main content area. — [NN/g, Cards component](https://www.nngroup.com/articles/cards-component/) (official)
- NN/g: cards suit browsing mixed items; lists are better for finding specific items or comparing details. Cards take more space than list rows, so fewer fit per screen. — same page (official)
- Nielsen (UX Tigers, his own site, not nngroup.com): padding/borders can take "half the screen", so 20 table rows become 20 cards over several screens. "Card sprawl" (everything in a bordered box) flattens hierarchy because every card looks equally important. Rules: one item per card; identical internal layout; whole card clickable with one primary action and at most two secondary actions; encode importance by size and position, not decoration; "if users compare, tabulate; if they browse, card"; add filters beyond about 20 cards. — [UX Tigers, Card pattern](https://www.uxtigers.com/post/card-pattern) (Nielsen's blog; treat as expert opinion)
- Material Design (older M1 guidance, via search snippet only): a scannable list, not cards, suits homogeneous content with few actions; use cards when list tiles need more than three lines; use restraint with card actions. — [Material M1 cards](https://m1.material.io/components/cards.html), [M1 lists](https://m1.material.io/components/lists.html) (official, old; snippet only). The M3 cards guideline page (covers "Lists versus cards") could not be read: [M3 cards](https://m3.material.io/components/cards/guidelines) — unconfirmed.
- GoAusbildung (ausbildung platform for international applicants): the listing card shows a "Listing data as of {date}" label and a bookmark icon; other card fields not stated. Full posting has title, company, location, sector, duration, requirements, pay where listed. Actions on the detail view: Save (bookmark, up to 100), Generate Application Kit, Apply Directly (opens employer site). Positions with a passed start date are hidden automatically. — [GoAusbildung, Browsing job postings](https://goausbildung.com/docs/students/browse-jobs/browsing-job-postings) (official help)
- LinkedIn: Save is on search results and the details page; Easy Apply vs Apply (external) are the two apply types; "How you match" is a Premium item on the job details page. The help pages do not describe an overflow menu or card layout. — [LinkedIn Help, search for jobs](https://www.linkedin.com/help/linkedin/answer/a511260) (official; search snippets, not opened)

### (2) Locked / premium items
- No official source found describing how LinkedIn, Indeed, StepStone or Glassdoor render locked items. Glassdoor: a free account is needed to see reviews (secondary reporting; no help page for the blur found). — [Clark.com](https://clark.com/make-money/glassdoor/) (secondary; snippet)
- GoAusbildung: help pages mention no locked listings or filters; homepage says every tool can be tried free, full access via a one-time plan. Gating is at tool level, not per-listing placeholder. — [GoAusbildung, dashboard overview](https://goausbildung.com/docs/students/getting-started/my-jobs-dashboard-overview) (official)
- Paywall research (news sites, not job sites): teaser elements including a blurred preview raised subscribe clicks in one study; another study found a standfirst cut subscribe odds by 86.3%, so evidence is mixed. — [Nieman Lab, 2025-02](https://www.niemanlab.org/2025/02/less-is-more-and-discounts-work-a-new-study-looks-at-the-minutiae-of-paywall-strategy/) (secondary, snippet only). Not transferable to job lists without testing.
- Duolingo: free tier has the same lesson content; ads and upgrade prompts reported after lessons. — [Duolingo blog, is Duolingo free](https://blog.duolingo.com/is-duolingo-free/) (official, snippet); repeat-prompt claims are from third-party articles (secondary).

### (3) Where side content goes
- GoAusbildung puts tools in a left dashboard sidebar: Browse Jobs, Saved Jobs, My Applications (stages Prep, Applied, Waiting, Interview, Offer). Document/kit tools are generated per listing and tracking is its own page, not stacked on the browse list. — [GoAusbildung, dashboard overview](https://goausbildung.com/docs/students/getting-started/my-jobs-dashboard-overview) (official)
- Material 3: side sheets hold secondary content beside the primary content at medium/expanded widths (tablet, desktop), usually on the right; bottom sheets on phones can be swapped for side sheets on desktop. Standard bottom sheet example: location details over a map. — [M3 side sheets](https://m3.material.io/components/side-sheets/guidelines), [M3 bottom sheets](https://m3.material.io/components/bottom-sheets/guidelines) (official; search snippet only)
- Mastersportal: filters in left column, fit result inside each card (from earlier study).

### (4) Hierarchy guidance
- NN/g progressive disclosure: show the few most-needed options first, defer rarely used ones to a secondary display, make the control obvious and labelled. More than two disclosure levels usually hurts usability. Several secondary displays add complexity to the first view. — [NN/g, Progressive Disclosure](https://www.nngroup.com/articles/progressive-disclosure/) (official)
- NN/g (via search snippet, not opened): an element with more space around it gets more attention; a crowded group splits attention; proximity can outweigh color/shape as a grouping cue; if whitespace is not enough add borders/backgrounds "sparingly" because they add clutter; grouping unrelated items can hide them. — [NN/g, Gestalt proximity](https://www.nngroup.com/articles/gestalt-proximity/), [NN/g, Visual hierarchy](https://www.nngroup.com/articles/visual-hierarchy-ux-definition/) (official; snippets)
- NN/g card article: a shared border or background groups items better than spacing alone, which is why nesting a bordered box inside a bordered card adds noise. The specific phrase "boxes inside boxes" was not found on any page read — unconfirmed.

### (5) Mobile
- NN/g: show only what conveys the top point on the first screen; defer secondary info to later screens; replace a long linear scroll of secondary content with an outline of headings users expand; make primary actions large; cut tertiary content on mobile; many users never see deferred content, but a dense first screen makes people skip the page. — [NN/g, Defer Secondary Content for Mobile](https://www.nngroup.com/articles/defer-secondary-content-for-mobile/) (official)
- Baymard sticky filter drawer: see earlier study. Baymard sticky-CTA article: page returned only a headline, unconfirmed.

## Unconfirmed / gaps
- StepStone, Indeed, Glassdoor, Studyportals, Leverage Edu, Coursera: no official page describing card fields, locked-item rendering or sidebar layout was read; live signed-in inspection is needed.
- Apple HIG lists/tables page returned only a title; no Apple guidance confirmed. M3 cards guideline body unreadable.
- NN/g sticky bottom action bar article: URL guessed, 404; not confirmed.
- No Germany-migration platform with a documented dashboard layout beyond GoAusbildung found.
- Whether blur vs count line vs one banner converts better for job-style lists: no evidence found.

## Sources
- [NN/g, Cards component](https://www.nngroup.com/articles/cards-component/)
- [NN/g, Progressive Disclosure](https://www.nngroup.com/articles/progressive-disclosure/)
- [NN/g, Defer Secondary Content for Mobile](https://www.nngroup.com/articles/defer-secondary-content-for-mobile/)
- [NN/g, Gestalt proximity](https://www.nngroup.com/articles/gestalt-proximity/)
- [NN/g, Visual hierarchy](https://www.nngroup.com/articles/visual-hierarchy-ux-definition/)
- [UX Tigers, Card pattern](https://www.uxtigers.com/post/card-pattern)
- [Material M1 cards](https://m1.material.io/components/cards.html)
- [M3 side sheets](https://m3.material.io/components/side-sheets/guidelines)
- [M3 bottom sheets](https://m3.material.io/components/bottom-sheets/guidelines)
- [GoAusbildung, Browsing job postings](https://goausbildung.com/docs/students/browse-jobs/browsing-job-postings)
- [GoAusbildung, dashboard overview](https://goausbildung.com/docs/students/getting-started/my-jobs-dashboard-overview)
- [LinkedIn Help, search for jobs](https://www.linkedin.com/help/linkedin/answer/a511260)
- [Duolingo blog](https://blog.duolingo.com/is-duolingo-free/)
- [Nieman Lab paywall study](https://www.niemanlab.org/2025/02/less-is-more-and-discounts-work-a-new-study-looks-at-the-minutiae-of-paywall-strategy/)
