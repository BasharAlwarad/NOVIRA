# Running costs of small SaaS tools (Resend, Plausible, Sentry, domain, GitHub, mailbox)

**Researched:** 2026-12-10

## Findings
- Resend Free: 3,000 emails/month, 100/day limit, 3 custom domains — [Resend pricing](https://resend.com/pricing) (official; seen 2026-12-10)
- Resend Pro (first paid): $20/month, 50,000 emails/month, no daily limit, 10 domains, overage $0.90 per 1,000 — [Resend pricing](https://resend.com/pricing) (official; seen 2026-12-10)
- Plausible Starter: $9/month for up to 10k pageviews/month — [Plausible](https://plausible.io/#pricing) (official; seen 2026-12-10). Page has a yearly toggle "2 months free"; implies about $90/year but the exact yearly figure was not shown (unconfirmed). Plausible docs confirm yearly saves two months — [Plausible docs](https://plausible.io/docs/subscription-plans).
- Sentry Developer (free): 1 user, 5,000 errors, 5M spans, 50 session replays, 1 GB attachments, 30-day lookback, 1 uptime monitor, no third-party integrations/API — [Sentry pricing](https://sentry.io/pricing/) (official; seen 2026-12-10)
- Sentry Team: $29/month monthly, $26/month billed annually — [Sentry pricing](https://sentry.io/pricing/) (official; seen 2026-12-10)
- Sentry EU data region (Frankfurt): the region is chosen when the organization is created and can't be changed later. Sentry's changelog says it is open to all organizations, including the free Developer plan, at the same price as US. Seen via search summary; the docs page itself was not opened. — [Data Storage Location](https://docs.sentry.io/organization/data-storage-location/), [changelog](https://docs.sentry.io/changelog/data-storage-location-in-germany-is-generally-available/) (official; search snippet only)
- GitHub Free (user account): $12 of included Actions compute per month, not a fixed minute count; at $0.006/min for a Linux 2-core runner that is about 2,000 min (that is the fetch tool's calculation, not a stated figure). 500 MB artifact/package storage, 10 GB cache per repo. Dependabot on standard GitHub-hosted runners is free and does not use the allowance. — [GitHub Actions billing docs](https://docs.github.com/en/billing/managing-billing-for-your-products/managing-billing-for-github-actions/about-billing-for-github-actions) (official; seen 2026-12-10). Whether private repos are included on the Free plan in this wording was not explicitly confirmed on the fetched summary.
- INWX (net prices, excl. VAT, 1-year): .com €13.10 (one price, lowest discount tier listed as "over 250 domains"; tiers need support activation); .de registration €4.71, renewal €3.60 — [INWX price list](https://www.inwx.de/en/domain/pricelist) (official; seen 2026-12-10). The standard (non-tier) price for small customers may differ; unconfirmed.
- Cloudflare Registrar: sells at registry cost with no markup, but its page shows no .com/.de price; .de is not stated as supported. A third-party aggregator showed about $10.46/yr for .com (Jan 2026, unverified) — [Cloudflare Registrar](https://www.cloudflare.com/products/registrar/) (official, no figures); secondary: [WHTop](https://www.whtop.com/plans/cloudflare.com/135912)
- Google Workspace Business Starter: €6.80 per user/month list (annual commitment, excl. tax); promo €4.76 from 2026-12-23 to 2027-03-23 with inconsistent terms on the page — [Google Workspace pricing](https://workspace.google.com/pricing) (official; seen 2026-12-10)
- mailbox.org Business Light: €1 per user/month net, 2 GB mail, billed by monthly VAT invoice. Whether custom domains work on Light is not stated on the page — [mailbox.org prices](https://mailbox.org/en/prices/) (official; seen 2026-12-10). Private Light needs a family account for custom domains.
- IONOS Mail Basic: about $1.10/month on a 3-year term (Canadian/US page), 2 GB per address; EUR German price not confirmed — [IONOS Mail](https://www.ionos.com/mail) (official via search snippet only)

## Unconfirmed / gaps
- Plausible yearly price exact figure.
- Namecheap .com price (page returned 403); Cloudflare .com/.de price (not on page).
- INWX standard (untiered) .com price; INWX tiers are for resellers.
- Sentry EU on free plan: from search snippets, docs page not opened.
- GitHub: exact free minutes for private repos on Free plan stated as $12 credit; check if "private" is explicit.
- Mailbox.org Light custom domain support; IONOS EUR price.
- All prices exclude VAT unless noted; USD vs EUR not converted.

## Sources
- [Resend pricing](https://resend.com/pricing)
- [Plausible](https://plausible.io/#pricing)
- [Plausible subscription docs](https://plausible.io/docs/subscription-plans)
- [Sentry pricing](https://sentry.io/pricing/)
- [Sentry data storage location](https://docs.sentry.io/organization/data-storage-location/)
- [GitHub Actions billing](https://docs.github.com/en/billing/managing-billing-for-your-products/managing-billing-for-github-actions/about-billing-for-github-actions)
- [INWX price list](https://www.inwx.de/en/domain/pricelist)
- [Cloudflare Registrar](https://www.cloudflare.com/products/registrar/)
- [Google Workspace pricing](https://workspace.google.com/pricing)
- [mailbox.org prices](https://mailbox.org/en/prices/)
- [IONOS Mail](https://www.ionos.com/mail)
