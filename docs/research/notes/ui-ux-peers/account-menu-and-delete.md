# Where products put "Delete account", and what the account menu holds

**Researched:** 2026-12-23

## Findings

### Where delete lives (click paths from official help pages)
- GitHub: profile picture > Settings > Account (left sidebar) > bottom of page, "Delete account" > "Delete your account". Not in the avatar menu. — [GitHub Docs: Deleting your personal account](https://docs.github.com/en/account-and-profile/how-tos/account-management/deleting-your-personal-account) (official; seen 2026-12-23)
- Google: Google Account > Data & Privacy > scroll to "Your data & privacy options" > More options > Delete your Google Account. — [Google: Delete your Google Account](https://support.google.com/accounts/answer/32046) (official; seen 2026-12-23)
- LinkedIn: Me icon > Settings & Privacy > Account preferences > Account management > "Close account" (Change). Path read from the page for closing a duplicate account. — [LinkedIn Help](https://www.linkedin.com/help/linkedin/answer/a1338221) (official; seen 2026-12-23). The main "Close and delete" article (linkedin.com/help/learning/answer/63) was only seen as a search result; password/reason steps come from secondary sites, so unconfirmed.
- Airbnb: "account settings", linking to a dedicated page (/account-delete/reasons). Page gives no step-by-step path. Says deletion is permanent and lists things to resolve first (upcoming reservations, open issues, pending data requests). — [Airbnb Help 2273](https://www.airbnb.com/help/article/2273) (official; seen 2026-12-23). "Account > Privacy" path is from search snippets only, unconfirmed.
- Spotify: help article sits under "Account settings"; the link goes to a dedicated close page (spotify.com/account/close/). 7 days to reactivate via emailed link, then data deletion begins; same email reusable 14 days after closing. — [Spotify Support](https://support.spotify.com/us/article/how-can-i-close-my-spotify-account/) (official; seen 2026-12-23)
- Indeed: account settings, then a "Close my account" link below the email address (Australian page); can take up to 30 days; closing is separate from a personal-data deletion request. — [Indeed Help: Closing an account](https://www.indeed.com/help/job-seekers/articles/204488880-closing-an-account) (official; search snippets only, page not opened, partly unconfirmed)

### Confirmation patterns seen
- Type to confirm: GitHub shows a "Make sure you want to do this" dialog; type your username or email, then a phrase shown in the prompt. No grace period mentioned; content cannot be restored. (GitHub docs above)
- Grace period: Spotify 7 days (official). Google says recovery might be possible "within a certain amount of time", length not stated (official). LinkedIn grace period: sources disagree, unconfirmed (secondary only).
- Re-auth/reasons: LinkedIn password + reason are from secondary sites (unconfirmed). Apple explicitly allows a code sent by email/phone to confirm.
- Blockers listed before deletion: open bookings (Airbnb), subscriptions (Spotify, LinkedIn Premium per secondary), owning an organisation (GitHub, per search result; check applies to github.com).
- Offer download of data first: GitHub, Google, LinkedIn pages all say so.
- Not found: Duolingo, Booking.com, Coursera, StepStone official help pages not opened. Duolingo path (Settings > Account, bottom of page) comes only from secondary sites and is unconfirmed.

### UX and platform guidance
- Apple: "Make the account deletion option easy to find in your app. Typically, it's included in the app's account settings." Process "must be straightforward and transparent"; confirmation steps allowed; apps that make it "unnecessarily difficult" fail review; deactivation alone is insufficient; if a website finishes the job, link directly to that page; do not require phone, email or chat support (non-regulated apps). — [Apple: Offering account deletion in your app](https://developer.apple.com/support/offering-account-deletion-in-your-app) (official; seen 2026-12-23). Applies to native apps, not directly to a website.
- NN/g: confirm only high-stakes, irreversible actions; avoid overuse; be specific (name the item and result); label buttons with the outcome ("Delete file" / "Keep file"); no default "Yes"; typing a word for the rarest, most dangerous actions; undo is better than any dialog. — [NN/g: Confirmation Dialog](https://www.nngroup.com/articles/confirmation-dialog/) (official; seen 2026-12-23)
- GOV.UK Design System: warning (red) buttons for serious, hard-to-undo actions such as permanently deleting an account; use "very sparingly"; use a different button style for the first call to action and the warning button only for the final confirmation; do not rely on colour alone. — [GOV.UK Button](https://design-system.service.gov.uk/components/button/) (official; seen 2026-12-23)
- GDPR: EDPB says withdrawing consent must be as easy as giving it (Art. 7(3)). Search found no EDPB statement that deleting an account must be as easy as signing up; the consent rule is a different right. The EDPB 2025 erasure enforcement report could not be read (binary PDF). Legal question, flagged, not concluded. — [EDPB consent guidelines at a glance](https://www.edpb.europa.eu/system/files/2026-11/edpb_guidelines-at-a-glance_consent-regulation_en.pdf) (official; search snippet only)

### What the avatar menu typically holds
- Directly confirmed only for path starts: GitHub (profile picture > Settings), LinkedIn (Me > Settings & Privacy). Neither official page lists the menu items. A full list of typical menu items (profile, settings, help, sign out) is unconfirmed; none of the pages opened show delete in the avatar menu.

### Pattern summary (the sources' consistent picture)
- Delete is one or two levels inside account settings (Account / Privacy / Data & Privacy), usually at the bottom or under a data section, then a dedicated page or dialog with consequences, blockers, data download offer, and a final confirmation.
- "Easy to find" is met by a clear path in settings (Apple wording), not by a permanent menu item. No opened source shows delete in the avatar dropdown.

## Unconfirmed / gaps
- Official help pages for Duolingo, Booking.com, Coursera, StepStone not read.
- LinkedIn main close-account article, Indeed article text, Airbnb exact menu path not fully read.
- Contents of avatar menus (UI itself) not verified from official sources.
- EDPB position on account deletion ease; erasure report unreadable.
- "Danger zone" as a named pattern: GitHub's page does not use the phrase in what was read.

## Sources
- [GitHub Docs: Deleting your personal account](https://docs.github.com/en/account-and-profile/how-tos/account-management/deleting-your-personal-account)
- [Google: Delete your Google Account](https://support.google.com/accounts/answer/32046)
- [LinkedIn Help](https://www.linkedin.com/help/linkedin/answer/a1338221)
- [Airbnb Help 2273](https://www.airbnb.com/help/article/2273)
- [Spotify Support: close account](https://support.spotify.com/us/article/how-can-i-close-my-spotify-account/)
- [Indeed Help: Closing an account](https://www.indeed.com/help/job-seekers/articles/204488880-closing-an-account)
- [Apple: Offering account deletion in your app](https://developer.apple.com/support/offering-account-deletion-in-your-app)
- [NN/g: Confirmation Dialog](https://www.nngroup.com/articles/confirmation-dialog/)
- [GOV.UK Button](https://design-system.service.gov.uk/components/button/)
- [EDPB consent guidelines at a glance](https://www.edpb.europa.eu/system/files/2026-11/edpb_guidelines-at-a-glance_consent-regulation_en.pdf)
