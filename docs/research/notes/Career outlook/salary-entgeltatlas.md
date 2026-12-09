# Entgeltatlas (Bundesagentur für Arbeit): what it offers, how to read it, medians for target occupations

**Researched:** 2026-12-09

## Findings: what the Entgeltatlas offers
- Data basis: employer reports in the social-security notification procedure (Beschäftigungsstatistik). Evaluations available through 2025; figures refer to employees on 31 December of each year; current cutoff named as 31.12.2025 — [Hilfe zum Entgeltatlas](https://www.arbeitsagentur.de/hilfe-entgeltatlas) (official; seen 2026-12-09)
- Population: full-time, social-insurance-liable employees only. Trainees, interns, working students, Altersteilzeit excluded. Full-time status measured on 31 Dec. Pay normalised to a monthly gross figure — same page (official)
- Median = middle value, approximated from 50-euro classes. Values above the pension contribution ceiling shown as ">8.050 €" (2025 ceiling). Quartiles also shown — same page (official)
- Anforderungsniveau, 4 levels: Helfer, Fachkraft, Spezialist, Experte — same page (official)
- Breakdowns: gender (women/men), age (under 25, 25 to under 55, 55+), 10 sectors (WZ 2008), federal states and large cities. No median published where fewer than 500 employees — same page (official). So an under-25 / 25-54 / 55+ split exists, but under-25 is a "young employees" proxy, not a clean "beginner" figure, and small groups may be suppressed.
- Search-tool summaries of individual occupation pages show state tables (e.g. Baden-Württemberg highest for several trades) and gender medians — secondary extraction, see table.

## Findings: access method
- No official BA API. Unofficial documented API: bundesAPI project "entgeltatlas-api" (fork of AndreasFischer1985/entgeltatlas-api), described there as unofficial — [GitHub bundesAPI/entgeltatlas-api](https://github.com/bundesAPI/entgeltatlas-api) (secondary; seen 2026-12-09). Project site: entgeltatlas.api.bund.dev (page not readable by fetch).
- Base URL: `https://rest.arbeitsagentur.de/infosysbub/entgeltatlas`
- Endpoint: `GET /pc/v1/entgelte/{KldB 2010 code, 3 to 5 digits}`. Also listed in README: `pc/v1/mediandaten?dkzIds=`, `ct/v1/primaerer-median/{code}`, `pc/v1/regionen|geschlechter|alter|branchen`.
- Query parameters (all optional): `l` level (1 Helfer, 2 Fachkraft, 3 Spezialist, 4 Experte); `r` region (1 Deutschland, 2 Ost, 3 West, 4-19 the 16 states, 20-30 eleven big cities); `g` gender (1 total, 2 men, 3 women); `a` age (1 total, 2 under 25, 3 25-<55, 4 55+); `b` sector (1 total, 2-11) — [openapi.yaml](https://raw.githubusercontent.com/bundesAPI/entgeltatlas-api/main/openapi.yaml) (secondary)
- Auth: header `X-API-Key` carrying a client ID that the spec publishes openly; alternative OAuth client-credentials token in header `OAuthAccessToken` — same spec. I did not store or use the key.
- My test call without the header returned HTTP 403 (2026-12-09). WebFetch cannot send custom headers and no shell was available, so the API was NOT queried. Not bypassed.
- Entgeltatlas web pages (`web.arbeitsagentur.de/entgeltatlas/beruf/<ID>`) are JavaScript-rendered; WebFetch returned only the page title, so figures below come from web-search result summaries, not from a page I read directly.
- Alternative official dataset: "Entgelte nach Berufen im Vergleich" (Medianentgelte, statistik.arbeitsagentur.de) — fetch returned HTTP 429, unread. [page](https://statistik.arbeitsagentur.de/DE/Navigation/Statistiken/Interaktive-Angebote/Medianentgelte/Entgelte-nach-Berufen-im-Vergleich-Nav.html). Methodology PDF could not be read (compressed).

## Findings: terms of use
- The help page states no reuse licence; it only refers to the Impressum — [Hilfe](https://www.arbeitsagentur.de/hilfe-entgeltatlas). The Impressum was not fetched: UNCONFIRMED.
- The unofficial API repo states no terms or licence. Whether commercial reuse/attribution is permitted is a legal question: flag for the founder / lawyer. Suggested safe practice (not a legal conclusion): cite "Bundesagentur für Arbeit, Entgeltatlas, Stichtag 31.12.20XX".

## Median gross monthly pay, full-time, Germany, all ages and genders
Source type: web-search result summary of the Entgeltatlas page (secondary extraction; official page itself not readable). Data year: NOT shown in any summary; the help page says the current cutoff is 31.12.2025, so the live pages are probably that year, but this is UNCONFIRMED per page. Seen 2026-12-09. Page IDs are Entgeltatlas internal IDs, not KldB codes.

| Occupation | KldB 2010 | Level | Median € | Data year | URL |
|---|---|---|---|---|---|
| Pflegefachmann/-frau (Gesundheits- und Krankenpflege) | 81302 (stated in search summary, unverified on page) | Fachkraft | 4,587 (Q1 4,111, Q3 5,116) | unconfirmed | https://web.arbeitsagentur.de/entgeltatlas/beruf/134833 |
| Altenpflegehelfer/in | unconfirmed | Helfer | 3,335 (Q 2,989-3,731) | unconfirmed | https://web.arbeitsagentur.de/entgeltatlas/beruf/9053 |
| Elektroniker/in Energie- und Gebäudetechnik | unconfirmed | Fachkraft | 3,935 (Q 3,335-4,738) | unconfirmed | https://web.arbeitsagentur.de/entgeltatlas/beruf/15637 |
| Elektroniker/in Betriebstechnik | unconfirmed | Fachkraft | not obtained | - | https://web.arbeitsagentur.de/entgeltatlas/beruf/15624 |
| Mechatroniker/in | unconfirmed | Fachkraft (not stated) | 4,105 (Q 3,407-4,922) | unconfirmed | https://web.arbeitsagentur.de/entgeltatlas/beruf/2862 |
| Kfz-Mechatroniker (Kraftfahrzeugmechatroniker/in, variants System- und Hochvolttechnik, Nutzfahrzeugtechnik; Pkw-Technik page not found) | unconfirmed | Fachkraft | 3,755 (Q 3,098-4,701 per Automobilmechaniker entry) | unconfirmed | https://web.arbeitsagentur.de/entgeltatlas/beruf/122562 |
| Industriemechaniker/in | unconfirmed | Fachkraft | 4,573 (Q 3,880-5,384) | unconfirmed | https://web.arbeitsagentur.de/entgeltatlas/beruf/29056 |
| Zerspanungsmechaniker/in | unconfirmed | Fachkraft (not stated) | 4,195 (Q 3,509-4,952) | unconfirmed | https://web.arbeitsagentur.de/entgeltatlas/beruf/29054 |
| Anlagenmechaniker/in SHK | unconfirmed | Fachkraft | 3,884 (Q 3,303-4,500) | unconfirmed | https://web.arbeitsagentur.de/entgeltatlas/beruf/15625 |
| Mechatroniker/in Kältetechnik | unconfirmed | - | not obtained | - | https://web.arbeitsagentur.de/entgeltatlas/beruf/35282 |
| Hotelfachmann/-frau | unconfirmed | - | not found (no page returned) | - | - |
| Koch/Köchin | unconfirmed | Fachkraft | 3,018 (women 2,875, men 3,057) | unconfirmed | https://web.arbeitsagentur.de/entgeltatlas/beruf/3722 |
| Restaurantfachmann/-frau | unconfirmed | - | not searched | - | - |
| Fachinformatiker/in Anwendungsentwicklung | unconfirmed | Fachkraft (not stated) | 4,612 (Q 3,685-6,034) | unconfirmed | https://web.arbeitsagentur.de/entgeltatlas/beruf/13659 |
| Fachinformatiker/in Systemintegration | unconfirmed | Fachkraft (not stated) | 5,189 | unconfirmed | https://web.arbeitsagentur.de/entgeltatlas/beruf/7817 |
| Fachkraft Lagerlogistik | unconfirmed | Fachkraft | 3,382 (Q 2,861-4,075) | unconfirmed | https://web.arbeitsagentur.de/entgeltatlas/beruf/27449 |
| Kaufmann/-frau Büromanagement | unconfirmed | Fachkraft | 4,022 (Q 3,140-5,188) | unconfirmed | https://web.arbeitsagentur.de/entgeltatlas/beruf/123265 |
| Industriekaufmann/-frau | unconfirmed | Fachkraft (not stated) | 4,712 (Q 3,720-6,179) | unconfirmed | https://web.arbeitsagentur.de/entgeltatlas/beruf/7964 |
| Kaufmann/-frau Einzelhandel | unconfirmed | Fachkraft (not stated) | 2,976 | unconfirmed | https://web.arbeitsagentur.de/entgeltatlas/beruf/6565 |
| Medizinische/r Fachangestellte/r | unconfirmed | Fachkraft | 3,329 (Q 2,824-3,868) | unconfirmed | https://web.arbeitsagentur.de/entgeltatlas/beruf/33213 |
| Berufskraftfahrer/in | unconfirmed | - | not obtained (page returned no figure; neighbour Kraftfahrzeugführer/in Ver- und Entsorgung 3,196) | - | https://web.arbeitsagentur.de/entgeltatlas/beruf/14717 |
| Ingenieur/in Elektrotechnik | unconfirmed | Experte | 7,238 (Q1 5,871, Q3 >8,050; women 6,551, men 7,301) | unconfirmed | https://web.arbeitsagentur.de/entgeltatlas/beruf/58716 |
| Ingenieur/in Maschinenbau | - | Experte | not searched | - | - |
| Ingenieur/in Bauwesen/Bauingenieur | - | Experte | not searched | - | - |

Note: these "Beruf" pages report the median of the occupational group (Berufsgattung) the job belongs to, so related titles share the same figure (e.g. Lagerlogistik, Fachlagerist; Büromanagement, Bürokaufmann).

## Unconfirmed / gaps
- No figure was read directly from an Entgeltatlas page or the API; all numbers are from search-result summaries and must be re-checked (ideally via the API with the key header, or in a browser) before display.
- Data year per figure not shown; probable 31.12.2025 per the help page.
- KldB 5-digit codes not verified (a KldB lookup against the official Systematik/Verzeichnis xlsx on statistik.arbeitsagentur.de was not done). Only 81302 for general nursing appears in a summary.
- Missing medians: Elektroniker Betriebstechnik, Mechatroniker Kältetechnik, Hotelfachmann, Restaurantfachmann, Berufskraftfahrer, mechanical and civil engineering.
- State and age-group splits not captured systematically; under-25 / 55+ figures need an API call with `a=2/3/4`.
- Impressum / reuse terms not read.

## Sources
- [Hilfe zum Entgeltatlas](https://www.arbeitsagentur.de/hilfe-entgeltatlas)
- [bundesAPI/entgeltatlas-api](https://github.com/bundesAPI/entgeltatlas-api)
- [openapi.yaml](https://raw.githubusercontent.com/bundesAPI/entgeltatlas-api/main/openapi.yaml)
- [Entgelte nach Berufen im Vergleich](https://statistik.arbeitsagentur.de/DE/Navigation/Statistiken/Interaktive-Angebote/Medianentgelte/Entgelte-nach-Berufen-im-Vergleich-Nav.html)
- Entgeltatlas occupation pages as listed in the table (web.arbeitsagentur.de/entgeltatlas/beruf/...)
