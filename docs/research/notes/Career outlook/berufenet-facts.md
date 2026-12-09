# BERUFENET facts for 21 Ausbildung occupations + dual study, and BERUFENET API terms

**Researched:** 2026-12-09

Method note: BERUFENET and BERUFE.TV pages are JavaScript apps. WebFetch returned only the page header for every BERUFENET URL tried (including the Steckbrief PDF), so no BERUFENET page could be read directly. BERUFENET ids below come from BERUFENET URLs shown in search results (`web.arbeitsagentur.de/berufenet/beruf/<id>`); page content (length, type, workplaces) comes from search-result extracts of those pages and is therefore partly secondary-by-extraction. KldB 2010 codes come from BIBB Datenportal pages (`bibb.de/dienst/datenportal/<KldB>`), which I opened and which list the Ausbildungsberufe under each 5-digit code. The Datenportal page confirms the occupation is filed under that code; it does not state "KldB of BERUFENET".

## API and usage terms

- A BERUFENET REST API exists on `https://rest.arbeitsagentur.de/infosysbub/bnet/pc/v1`. Endpoints `/berufe` (paginated list, filters) and `/berufe/{Berufs-ID}` (details incl. classification codes, related training). Auth is a static client id `infosysbub-berufenet` sent as `X-API-Key`. — [bundesAPI/berufenet-api (GitHub)](https://github.com/bundesAPI/berufenet-api) (secondary: community documentation repo, "Dokumentation zur BERUFENET-API"; license not stated; not marked as official by the BA; seen 2026-12-09)
- I could not confirm that the BA publishes official API documentation or terms for this API. A direct call without the key header returned HTTP 403 (I did not retry with the header, to stay clear of access restrictions). The page of the BA's statistics API overview exists but was not opened. *Unconfirmed: official status of the API.*
- The official usage terms page for BERUFENET says nothing about an API or Schnittstelle. Key rules (German quotes from the page, via fetch summary, seen 2026-12-09):
  - No offering of the content for consideration: "Es ist untersagt, die Inhalte aus BERUFENET zu nutzen, um sie für eine Gegenleistung anzubieten (z.B. Weiterverkauf)."
  - Content only taken over unchanged; excerpts allowed; no reworking or combining with other content: "Die Inhalte aus BERUFENET dürfen nur unverändert übernommen werden."
  - Purpose limited: "ausschließlich zu Zwecken der Berufsinformation und Berufsorientierung."
  - AI: same rules; AI output "nicht von den Inhalten von BERUFENET abweichen".
  - Source line required: "BERUFENET der Bundesagentur für Arbeit" plus the current version date (MM/JJ) from the homepage; not to be published under own name.
  - Images not usable unless linking directly to BERUFENET content.
  — [Nutzungsbedingungen für BERUFENET](https://www.arbeitsagentur.de/berufenet-info/nutzungsbedingungen) (official)
- Legal question to flag (not concluded here): how these terms apply to a paid, commercial site (Bronze/Silver/Gold tiers) that displays BERUFENET text next to other data. Needs a lawyer or written clarification from the BA (BERUFENET contact via the FAQ page: https://www.arbeitsagentur.de/berufenet-info/fragen-antworten-faq, not opened).

## Table

KldB = KldB 2010 5-digit code per BIBB Datenportal. Id = BERUFENET id from URL. "unconf." = could not be confirmed from a readable source.

| Occupation (asked) | Official BERUFENET title | KldB 2010 | BERUFENET id | Length | Type | Where you work | Next steps (Weiterbildung) | URL |
|---|---|---|---|---|---|---|---|---|
| Pflegefachmann/-frau | Pflegefachmann/-frau (Ausbildung) | 81302 (also listed on 82102 page) | 132173 | Steckbrief says 3 to 5 years full/part time; ministry sources say at least 3 years | School-based (Berufsfachschule/Pflegeschule) with practical placements, federally uniform (not dual) | Hospitals, rehab clinics, care homes, outpatient services, hospices, psychiatric facilities | Fachweiterbildungen (e.g. intensive care, oncology; 2 to 5 years), Pflegedienstleitung (state-regulated or DKG recommendation), degree route; per BERUFENET search extracts | https://web.arbeitsagentur.de/berufenet/beruf/132173 ; https://web.arbeitsagentur.de/berufenet/beruf/14589 |
| Altenpflegehelfer/in | Altenpflegehelfer/in | unconf. | 9063 | 1 to 4 years (Vollzeit 1-2, Teilzeit 1.5-4); being replaced by federal Pflegefachassistenz (18 months) | School-based, state-regulated (landesrechtlich) | Care homes, geriatric wards, hospices, outpatient services, private households | unconf. (not read) | https://web.arbeitsagentur.de/berufenet/beruf/9063 |
| Elektroniker/in EGT | Elektroniker/in - Energie- und Gebäudetechnik (BIBB: FR Energie- und Gebäudetechnik, Hw) | 26212 | 15636 | 3.5 years | Dual, skilled trades (Handwerk) | Electrical trade firms; property/facility management | unconf. for this occupation | https://web.arbeitsagentur.de/berufenet/beruf/15636 |
| Elektroniker/in Betriebstechnik | Elektroniker/in - Betriebstechnik | 26252 | 15623 | 3.5 years | Dual, industry and trades | Production halls and workshops; sometimes construction sites. Makers of process control equipment, electrical installation firms, energy suppliers, plant operators | not in extract | https://web.arbeitsagentur.de/berufenet/beruf/steckbrief/15623.pdf |
| Mechatroniker/in | Mechatroniker/in | 26112 | 2868 | 3.5 years | Dual, mainly industry, also trades | Industry: robots, automated production lines | unconf. | https://web.arbeitsagentur.de/berufenet/beruf/2868 |
| Kfz-Mechatroniker/in | Kraftfahrzeugmechatroniker/in | 25212 | 27297 | 3.5 years | Dual, industry and trades | Workshops and production halls; sometimes sales/office rooms or warehouse | unconf. (a Techniker Mechatronik page, id 5414, appeared but is not Kfz-specific) | https://web.arbeitsagentur.de/berufenet/beruf/27297 |
| Industriemechaniker/in | Industriemechaniker/in | 25102 (BIBB profile, seen via search extract only, not page-read) | 29055 | 3.5 years (42 months; BIBB DAZUBI sheet) | Dual, industry and trades | Plant/production halls, workshops, sometimes at customers | Industriemeister (id 14383), Techniker Maschinentechnik/Bachelor Professional in Technik (id 5338; state-regulated Fachschule, about 2 yrs full-time), Bachelor Professional; per BERUFENET search extracts | https://web.arbeitsagentur.de/berufenet/beruf/29055 ; https://web.arbeitsagentur.de/berufenet/beruf/5338 ; https://web.arbeitsagentur.de/berufenet/beruf/14383 |
| Zerspanungsmechaniker/in | Zerspanungsmechaniker/in | 24232 (BIBB profile page, code unlabeled) | 29053 | 3.5 years | Dual, industry (also trades) | Machine building, metalworking, vehicle building; factory halls | Techniker Zerspanungstechnik/Bachelor Professional in Technik (id 123606, state-regulated) | https://web.arbeitsagentur.de/berufenet/beruf/29053 |
| Anlagenmechaniker/in SHK | Anlagenmechaniker/in - Sanitär-, Heizungs- und Klimatechnik | 34212 | 15164 | 3.5 years | Dual, industry and trades | Trade firms installing water, heating, air systems, heat pumps; smart-home systems | Installateur- und Heizungsbauermeister (Meisterprüfung usually requires Geselle SHK), Techniker HLK (id 5458) | https://web.arbeitsagentur.de/berufenet/beruf/15164 ; https://web.arbeitsagentur.de/berufenet/beruf/steckbrief/14373 |
| Mechatroniker/in Kältetechnik | Mechatroniker/in - Kältetechnik | 34232 (BIBB via search extract; page not read) | 35283 | 3.5 years (42 months) | Dual, trades/industry (IH/Hw) | Mostly trade firms: installing, converting, maintaining refrigeration, air-conditioning and heat-pump systems (BIBB) | unconf. | https://web.arbeitsagentur.de/berufenet/beruf/steckbrief/35283 ; https://www.gesetze-im-internet.de/k_ltemechaausbv/BJNR149300007.html |
| Hotelfachmann/-frau | Hotelfachmann/-frau | unconf. | 10009 | 3 years | Dual, industry and commerce (Gastgewerbe) | Hotels, hospitality | unconf. | https://web.arbeitsagentur.de/berufenet/beruf/10009 |
| Koch/Köchin | Koch/Köchin | 29302 | 3726 | 3 years | Dual, Gastgewerbe | Kitchens of restaurants, hotels, canteens, hospitals, care homes, caterers | Küchenmeister (id 3727), Küchenchef (id 3723), Diätkoch (id 3742) exist as BERUFENET pages; requirements not read | https://web.arbeitsagentur.de/berufenet/beruf/3726 |
| Fachmann/-frau Restaurants und Veranstaltungsgastronomie | Fachmann/-frau - Restaurants und Veranstaltungsgastronomie | 63302 | 136125 | 3 years | Dual, industry and commerce | Restaurants, events, banquets; bar and beverage service | Restaurantmeister (id 10045), Fachwirt Gastgewerbe (id 15581) exist; requirements not read | https://web.arbeitsagentur.de/berufenet/beruf/136125 |
| Fachinformatiker/in Anwendungsentwicklung | Fachinformatiker/in - Anwendungsentwicklung | 43412 | 7856 | 3 years (36 months) | Dual, industry and commerce | unconf. (extract gave tasks, not workplaces) | unconf. | https://web.arbeitsagentur.de/berufenet/beruf/7856 |
| Fachinformatiker/in Systemintegration | Fachinformatiker/in - Systemintegration | 43102 | 7847 | unconf. (BIBB sibling is 3 years; not read for this one) | Dual | unconf. | unconf. | https://web.arbeitsagentur.de/berufenet/beruf/7847 |
| Fachinformatiker/in Daten- und Prozessanalyse | Fachinformatiker/in - Daten- und Prozessanalyse | 43112 | 133556 | unconf. | Dual, IH | unconf. | unconf. | https://web.arbeitsagentur.de/berufenet/beruf/133556 |
| Fachkraft für Lagerlogistik | Fachkraft - Lagerlogistik | 51312 | 27448 | 3 years | Dual, industry and commerce (also trades) | Warehouse halls, cold stores, outdoor yards, offices | unconf. (Fachwirt Güterverkehr und Logistik, id 122246, appeared; requirements not read) | https://web.arbeitsagentur.de/berufenet/beruf/27448 |
| Kaufmann/-frau für Büromanagement | Kaufmann/-frau - Büromanagement | 71402 | 123266 | 3 years | Dual, industry/commerce, trades, public service | Offices and meeting rooms, all sectors | Fachkaufmann Büromanagement page exists (id 15113); requirements not read | https://web.arbeitsagentur.de/berufenet/beruf/123266 |
| Industriekaufmann/-frau | Industriekaufmann/-frau | 71302 | 7965 | 3 years | Dual | Offices and meeting rooms; sometimes production halls, warehouses, home office; almost all industries | unconf. | https://web.arbeitsagentur.de/berufenet/beruf/7965 |
| Kaufmann/-frau im Einzelhandel | Kaufmann/-frau - Einzelhandel | 62102 | 6580 | 3 years | Dual, trade | Sales floors, stock and cold rooms; fashion stores, DIY, supermarkets, department stores, petrol stations, mail order | Fachwirt Handel page exists (id 6532, "doppelt qualifizierend"); requirements not read | https://web.arbeitsagentur.de/berufenet/beruf/6580 |
| Medizinische/r Fachangestellte/r | Medizinische/r Fachangestellte/r | 81102 | 33212 | 3 years | Dual, free professions | Doctors' practices of all specialities; also hospitals, labs, occupational health | unconf. | https://web.arbeitsagentur.de/berufenet/beruf/33212 |
| Berufskraftfahrer/in | Berufskraftfahrer/in | 52122 | 13794 | 3 years | Dual, industry and commerce | Goods transport (mostly lorries) and passenger transport (buses); workplace section not in extract | unconf. | https://web.arbeitsagentur.de/berufenet/beruf/13794 |

KldB sources (BIBB Datenportal, official, opened 2026-12-09): [81302](https://www.bibb.de/dienst/datenportal/81302), [82102](https://www.bibb.de/dienst/datenportal/82102), [26212](https://www.bibb.de/dienst/datenportal/26212), [26252](https://www.bibb.de/dienst/datenportal/26252), [26112](https://www.bibb.de/dienst/datenportal/26112), [25212](https://www.bibb.de/dienst/datenportal/25212), [34212](https://www.bibb.de/dienst/datenportal/34212), [29302](https://www.bibb.de/dienst/datenportal/29302), [63302](https://www.bibb.de/dienst/datenportal/63302), [43412](https://www.bibb.de/dienst/datenportal/43412), [43102](https://www.bibb.de/dienst/datenportal/43102), [43112](https://www.bibb.de/dienst/datenportal/43112), [51312](https://www.bibb.de/dienst/datenportal/51312), [71402](https://www.bibb.de/dienst/datenportal/71402), [71302](https://www.bibb.de/dienst/datenportal/71302), [62102](https://www.bibb.de/dienst/datenportal/62102), [81102](https://www.bibb.de/dienst/datenportal/81102), [52122](https://www.bibb.de/dienst/datenportal/52122). Zerspanungsmechaniker 24232: [BIBB profile](https://www.bibb.de/dienst/berufesuche/de/index_berufesuche.php/profile/apprenticeship/782319?page=2). Industriemechaniker 25102 and Kältetechnik 34232: BIBB pages [658658](https://www.bibb.de/dienst/berufesuche/de/index_berufesuche.php/profile/apprenticeship/658658?page=2) and [271007](https://www.bibb.de/dienst/berufesuche/de/index_berufesuche.php/profile/apprenticeship/271007), only seen in search extracts.

## Findings: other points

- Hotel rename: the 2022 Hotel ordinance (HotelAusbV, BGBl. I S. 314, 9 March 2022) covers two 3-year occupations: "Hotelfachmann und Hotelfachfrau" (name kept) and "Kaufmann/Kauffrau für Hotelmanagement" (renamed from Hotelkaufmann/-frau). The task's "Fachmann/-frau für Hotelmanagement" is not an official title; I found no source for it. — [BIBB publication 18007](https://www.bibb.de/dienst/publikationen/de/18007) ; [HotelAusbV](https://www.gesetze-im-internet.de/hotelausbv/BJNR031410022.html) (official; via search extract, pages not opened)
- Restaurantfachmann/-frau was renamed "Fachmann/-frau für Restaurants und Veranstaltungsgastronomie" by the ordinance effective 1 Aug 2022 (BERUFENET extract). — [BERUFENET 136125](https://web.arbeitsagentur.de/berufenet/beruf/136125) (official)
- BIBB Datenportal 82102 page states the former Altenpfleger/in training was merged into generalist Pflegefachmann/-frau (data from 2020). — [BIBB](https://www.bibb.de/dienst/datenportal/82102) (official)
- Altenpflegehelfer/in: a Bremen city document (Feb 2026) says state-regulated Pflegehilfe trainings begun by end 2026 may be finished by end 2029 (transition to the federal Pflegefachassistenz); BERUFENET page also points to the new 18-month Pflegefachassistenz. Not confirmed from a primary legal text. — [Bremen PDF](https://www.rathaus.bremen.de/sixcms/media.php/13/20260210_top_4_Ausbildung_in_Pflegefachhilfe.pdf) (official municipal, search extract only)
- Training pay ranges exist on Steckbriefe (not asked; not collected systematically).
- BERUFENET Steckbrief PDF URL pattern: `https://web.arbeitsagentur.de/berufenet/beruf/steckbrief/<id>.pdf`. BERUFE.TV pages use the same ids: `https://web.arbeitsagentur.de/berufetv/detailansicht/<id>` (seen in results for ids 15636, 15623, 29055, 29053, 15164, 13794, 6580, 7965, 123266, 9063). BERUFE.TV content not readable.

## Dual study (duales Studium), typical length and degree

No single official figure. Search extracts from university pages show length depends on institution and model (secondary; seen 2026-12-09):
- Elektrotechnik dual: 7 semesters, B.Sc., 210 ECTS (BTU Cottbus, IU); 6 semesters at Frankfurt UAS.
- Maschinenbau dual: 7 semesters without chamber (IHK/HWK) qualification, 9 with it (Hochschule Hof plan); 6 semesters at Frankfurt UAS.
- Bauingenieurwesen dual: 7 or 8 semesters at BTU; 9 semesters (B.Eng.) at Frankfurt UAS.
- Degrees seen: B.Sc. and B.Eng. Sources: [BTU Elektrotechnik dual](https://www.b-tu.de/duales-studium/studienangebote/elektrotechnik), [BTU Bauingenieurwesen dual](https://www.b-tu.de/duales-studium/studienangebote/bauingenieurwesen), [BTU Maschinenbau 7-semester dual](https://www.b-tu.de/maschinenbau-bs/fuer-studierende/studienplaene/7-semestriges-studium-dual), [Frankfurt UAS dual programmes](https://www.frankfurt-university.de/de/studium/duale-studiengange/), [IU Elektrotechnik dual](https://www.iu.de/bachelor/elektrotechnik/duales-studium/). Pages were not opened, figures are from search extracts. BERUFENET "grundständig" study pages (e.g. Informatik id 93944, Gebäudetechnik id 93586) exist but were not read.

## Unconfirmed / gaps

- No BERUFENET page was readable; every BERUFENET figure is from search extracts of those pages. Re-check key rows by hand in a browser before publishing.
- "Weiterbildung" per occupation: only confirmed (via extracts) for Pflegefachmann, Industriemechaniker, Zerspanungsmechaniker, SHK. The rest are marked unconf.
- KldB for Hotelfachmann/-frau and Altenpflegehelfer/in not found. KldB for Industriemechaniker (25102) and Kältetechnik (34232) not seen on a page I opened.
- Length for FI Systemintegration and Daten- und Prozessanalyse not read for those pages.
- BERUFENET's own KldB field could differ from BIBB's Datenportal assignment; not compared.
- Whether the BERUFENET API is officially supported/documented by the BA, and whether it is usable commercially: unconfirmed. Flag for legal/BA contact.
- Version-date (MM/JJ) required by the terms: not captured.

## Sources

- [Nutzungsbedingungen für BERUFENET](https://www.arbeitsagentur.de/berufenet-info/nutzungsbedingungen)
- [bundesAPI/berufenet-api](https://github.com/bundesAPI/berufenet-api)
- [BERUFENET](https://web.arbeitsagentur.de/berufenet/) pages listed in the table
- [BIBB Datenportal](https://www.bibb.de/dienst/datenportal/43412) and BIBB Berufesuche pages listed above
- [BIBB Hotelfachmann/Kaufmann Hotelmanagement](https://www.bibb.de/dienst/publikationen/de/18007)
- University dual-study pages listed above
