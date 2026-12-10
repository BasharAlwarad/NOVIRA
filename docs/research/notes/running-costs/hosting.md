# EU hosting cost per month for a small production web app (Azure vs Vercel vs Hetzner)

**Researched:** 2026-12-10

Method note: the azure.microsoft.com pricing pages render prices with JavaScript and showed "$-" when fetched. All Azure figures below come from Microsoft's official Azure Retail Prices API (https://prices.azure.com/api/retail/prices), queried in EUR, pay-as-you-go, Linux where relevant. Monthly figures = hourly price x 730 h (my arithmetic). Prices exclude VAT. All "seen 2026-12-10".

## Findings

### 1. Azure Database for PostgreSQL Flexible Server (Germany West Central = GWC, West Europe = WEU)
- Burstable B1ms compute: EUR 0.0181/h in both GWC and WEU = about EUR 13.21/month — [Azure Retail Prices API, PostgreSQL Burstable](https://prices.azure.com/api/retail/prices?currencyCode='EUR'&$filter=serviceName%20eq%20'Azure%20Database%20for%20PostgreSQL'%20and%20contains(productName,'Burstable')) (official; seen 2026-12-10)
- Burstable B2s compute: API lists EUR 0.0726/h in both regions = about EUR 53/month. This is 4x B1ms for 2x the vCores, which looks odd; treat as unconfirmed and re-check in the Azure pricing calculator before using. Same source (official; seen 2026-12-10)
- For reference, B2ms (2 vCore, 8 GiB): EUR 0.1451/h = about EUR 105.9/month in both regions. Same source.
- Storage: EUR 0.1249/GB/month GWC, EUR 0.1248/GB/month WEU. 32 GB minimum = about EUR 4.00/month — [API, PostgreSQL Flex Server Storage](https://prices.azure.com/api/retail/prices?currencyCode='EUR'&$filter=serviceName%20eq%20'Azure%20Database%20for%20PostgreSQL'%20and%20meterName%20eq%20'Storage%20Data%20Stored') (official; seen 2026-12-10)
- Backup storage (LRS): EUR 0.0939/GB/month in both regions. The size of the free backup allowance was NOT confirmed on an official page I could read (commonly stated as equal to provisioned storage; unconfirmed) — same API family (official; seen 2026-12-10)
- Cheapest B1ms + 32 GB setup: about EUR 17.2/month (13.21 + 4.00), before any backup overage.
- Free 12-month offer: Microsoft's PostgreSQL product page and Azure for Students page (as quoted in search results) say 750 hours Burstable B1MS + 32 GB storage + 32 GB backup for 12 months, for new Azure customers only. So B1ms is covered. Product page text itself not fully read; the free-services page fetch did not show the PostgreSQL line. Community Q&A (secondary) says the storage meter counts provisioned capacity and that backups count toward the 32 GB. — [Azure Database for PostgreSQL product page](https://azure.microsoft.com/en-us/products/postgresql), [Azure free services](https://azure.microsoft.com/en-in/pricing/free-services) (official; partly unconfirmed)
- Caveat: the free offer is for new customers who have not had 12 months of free services before. Whether an existing dev subscription already used it is unknown to me.

### 2. Azure App Service (Linux) and Container Apps
- Basic B1 Linux: EUR 0.0164/h in GWC and WEU = about EUR 11.97/month per plan (one plan can host several apps, sharing its 1 vCore/1.75 GB; specs not verified here) — [API, App Service](https://prices.azure.com/api/retail/prices?currencyCode='EUR'&$filter=serviceName%20eq%20'Azure%20App%20Service'%20and%20skuName%20eq%20'B1'%20and%20contains(productName,'Linux')) (official; seen 2026-12-10)
- Premium v3 P0v3 Linux: EUR 0.0811/h in both regions = about EUR 59.2/month — same API (official; seen 2026-12-10)
- Container Apps (consumption): Standard requests EUR 0.3646 per million (GWC). The per-second vCPU and memory meters came back rounded to EUR 0.0000 in the API, so the real per-second rates and the monthly free grant are unconfirmed. Environment management meter EUR 0.0912/h appears (probably dedicated/workload-profile environments only; unconfirmed). — [API, Container Apps](https://prices.azure.com/api/retail/prices?currencyCode='EUR'&$filter=serviceName%20eq%20'Azure%20Container%20Apps'%20and%20armRegionName%20eq%20'germanywestcentral') (official; incomplete)

### 3. Azure Blob Storage (General Block Blob v2, Hot LRS) and bandwidth
- Hot LRS data stored: EUR 0.0179/GB/month for the first 50 TB (GWC and WEU); EUR 0.0171 (GWC) / 0.0172 (WEU) from 50 TB; 0.0164 from 500 TB — [API, Storage Hot LRS](https://prices.azure.com/api/retail/prices?currencyCode='EUR'&$filter=serviceName%20eq%20'Storage'%20and%20skuName%20eq%20'Hot%20LRS') (official; seen 2026-12-10)
- Operations (same in both regions): write EUR 0.0492 per 10,000; read EUR 0.0039 per 10,000; all other EUR 0.0039 per 10,000; list/create container EUR 0.0492 per 10,000. Same source.
- Egress to internet: first 100 GB/month at EUR 0.00; then EUR 0.0729/GB up to 10,100 GB (tiers: 0.0592, 0.0547, 0.0365 further up). Inbound transfer free. Inter-region transfer EUR 0.0182/GB. — [API, Bandwidth](https://prices.azure.com/api/retail/prices?currencyCode='EUR'&$filter=serviceName%20eq%20'Bandwidth'%20and%20armRegionName%20eq%20'germanywestcentral') (official; seen 2026-12-10). Note: this listing says "Standard Data Transfer Out" with tier 0 free; whether the 100 GB free allowance applies per subscription is my reading of the tier table, not a stated rule.

### 4. Frontend hosting
- Vercel Hobby is free but its terms say: "You shall only use the Services under a Hobby plan for your personal or non-commercial use." So a commercial product is not allowed on Hobby — [Vercel Terms, section 4](https://vercel.com/legal/terms) (official; seen 2026-12-10). Flag for legal review rather than a conclusion.
- Vercel Pro: Developer seat USD 20/user/month; Viewer seats free; includes USD 20 usage credit, 10M CDN requests and 1 TB Fast Data Transfer per month — [Vercel pricing](https://vercel.com/pricing), [Hobby plan docs](https://vercel.com/docs/plans/hobby) (official; seen 2026-12-10). Overage rates e.g. USD 0.60 per 1M function invocations — [Fair use guidelines](https://vercel.com/docs/limits/fair-use-guidelines).
- Vercel Hobby included usage (for reference): 100 GB Fast Data Transfer, 1M function invocations, 4 CPU-hours — [Hobby plan docs](https://vercel.com/docs/plans/hobby).
- Vercel region/data location (EU) was not checked; relevant for GDPR. Unconfirmed.
- Azure Static Web Apps Standard: API returned no items; price unconfirmed. Also, SWA's Next.js support is a hybrid/preview-type feature (not verified here), so I would not rely on it.

### 5. Hetzner Cloud (Germany: Falkenstein/Nuremberg), prices excl. VAT, seen 2026-12-10
- Regular Performance (CPX) page: CPX02 1 vCPU/1 GB/20 GB EUR 6.49; CPX12 1 vCPU/2 GB/40 GB EUR 11.99; CPX22 2 vCPU/4 GB/80 GB EUR 19.99; CPX32 4 vCPU/8 GB EUR 35.99; 20 TB traffic included — [Hetzner Regular Performance](https://www.hetzner.com/cloud/regular-performance/) (official)
- Cost-Optimized: CX23 2 vCPU/4 GB/40 GB EUR 5.99; CX33 4 vCPU/8 GB/80 GB EUR 8.99; CX43 8 vCPU/16 GB EUR 16.49. BUT every cost-optimized plan shows "currently unavailable" on 2026-12-10. 20 TB traffic included in EU, EUR 1.00/TB extra — [Hetzner Cost-Optimized](https://www.hetzner.com/cloud/cost-optimized/) (official)
- Backups: page only says "starting at" EUR 1.0980/month; per-plan price (commonly a percentage of server price) NOT confirmed. Snapshots EUR 0.0143/GB/month. IPv4 EUR 0.50/month extra (IPv6 free) — [Hetzner docs, servers overview](https://docs.hetzner.com/cloud/servers/overview/) (official)
- A VPS is self-managed: Postgres, TLS, updates, backups would be run by us (managed Postgres not offered per the pages read; not verified).

## Unconfirmed / gaps
- B2s price looks anomalous (API EUR 0.0726/h); re-check in the Azure calculator.
- Size of free backup allowance for Postgres Flexible Server; exact free-offer terms (official free-services page did not show the PostgreSQL line when fetched).
- Container Apps per-second vCPU/memory rates and free monthly grant (API rounded to 0).
- Azure Static Web Apps Standard price (API empty).
- Hetzner per-plan backup price; cost-optimized plans currently unavailable.
- Azure prices exclude VAT and exclude cost of Azure support plans; USD prices not checked.
- Official azure.microsoft.com pricing pages not readable (JS-rendered); numbers rely on the Retail Prices API.

## Sources
- [Azure Retail Prices API](https://prices.azure.com/api/retail/prices)
- [Azure Database for PostgreSQL product page](https://azure.microsoft.com/en-us/products/postgresql)
- [Azure free services](https://azure.microsoft.com/en-in/pricing/free-services)
- [Vercel pricing](https://vercel.com/pricing)
- [Vercel Hobby plan](https://vercel.com/docs/plans/hobby)
- [Vercel fair use guidelines](https://vercel.com/docs/limits/fair-use-guidelines)
- [Vercel Terms](https://vercel.com/legal/terms)
- [Hetzner Regular Performance](https://www.hetzner.com/cloud/regular-performance/)
- [Hetzner Cost-Optimized](https://www.hetzner.com/cloud/cost-optimized/)
- [Hetzner Cloud servers overview](https://docs.hetzner.com/cloud/servers/overview/)
