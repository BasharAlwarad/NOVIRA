# Career Outlook Data (G11)

**Date:** 2026-12-09
**Status:** Partly built 2026-12-09 (G11 card: training pay, 2040 outlook, training form, live listing count; salary and shortage wait for founder data)
**Question:** For the 22 Ausbildung occupations G1 syncs (plus dual study in electrical, mechanical and civil engineering), which official figures can a "Career outlook" card show: pay during training, salary after qualifying, demand now, outlook to 2040, where you work and next steps? And can we legally and technically get them?
**Scope:** BIBB training-pay data 2025 (XLSX read locally), BIBB nursing factsheet, BIBB/IAB QuBe 8th-wave dossiers (15 PDFs read locally), the BA Fachkräfteengpassanalyse 2025 (headline only), the BA Entgeltatlas (access and terms only), BERUFENET (ids, lengths, terms), BIBB Datenportal (KldB codes). Notes: `docs/research/notes/Career outlook/`.

## Summary

- **Three of the five blocks are ready, from official files we read ourselves:** training pay per year (BIBB 2025, 20 occupations plus nursing), the official 2040 outlook per occupation group (QuBe 8th wave, all 15 groups we need), and training length and type (BERUFENET/BIBB). KldB codes are confirmed for 18 of 22.
- **Salary after qualifying needs your decision.** The Entgeltatlas has the right figure (median gross, Fachkraft level, by state, by age group), but no official API: the documented route uses credentials taken from the BA's own web app. My recommendation: **hand-collect the ~25 nationwide medians once a year in a browser** (about 30 minutes, the same "hand-curated, updated yearly" approach the MVP plan already names), not the unofficial API. The search-snippet figures the agent found are not usable as they stand.
- **Shortage status needs one download.** The 2025 Engpassanalyse rates each occupation (shortage / under observation / none), but the tool is a form and the site rate-limited us (HTTP 429). You download the CSV once; I read the ~25 rows.
- **BERUFENET's terms limit reuse.** They allow only unchanged content, for career orientation, with source and date, and bar offering it "for consideration". So the card should state short facts (length, type, next-step titles) with a link to BERUFENET, not copy its texts. Whether a paid site may link and cite this way is a lawyer question (H7).
- **Facts, never predictions.** The QuBe lines are group-level baseline projections ("if current trends continue"). The card must say that, and never "you will find a job" or "you will earn".

## 1. Pay during training (BIBB, collectively agreed, 2025)

€ gross per month, from the [BIBB 2025 XLSX](https://www.bibb.de/dokumente/xls/2025_Dav-Gesamt%c3%bcbersicht_Ausbildungsverg%c3%bctungen_Bundesgebiet.xlsx) ("Stand: Januar 2026"). IH = industry and trade, Hw = crafts. All occupations: 1,117 / 1,201 / 1,297 / 1,339, average 1,209.

| Occupation | Area | Y1 | Y2 | Y3 | Y4 |
|---|---|---|---|---|---|
| Elektroniker/-in (Hw, all incl. Energie- und Gebäudetechnik) | Hw | 979 | 1,050 | 1,125 | 1,201 |
| Elektroniker/-in für Betriebstechnik | IH | 1,227 | 1,310 | 1,401 | 1,498 |
| Mechatroniker/-in | IH | 1,224 | 1,297 | 1,387 | 1,472 |
| Kraftfahrzeugmechatroniker/-in | Hw / IH | 1,090 / 1,202 | 1,148 / 1,276 | 1,222 / 1,384 | 1,285 / 1,463 |
| Industriemechaniker/-in | IH | 1,221 | 1,287 | 1,375 | 1,452 |
| Zerspanungsmechaniker/-in | IH | 1,224 | 1,284 | 1,371 | 1,447 |
| Anlagenmechaniker/-in SHK | Hw | 927 | 986 | 1,071 | 1,140 |
| Mechatroniker/-in für Kältetechnik | Hw | 933 | 985 | 1,080 | 1,156 |
| Hotelfachmann/-frau | IH | 1,112 | 1,231 | 1,347 | |
| Koch/Köchin | IH | 1,120 | 1,233 | 1,346 | |
| Fachmann/-frau Restaurants und Veranstaltungsgastronomie | IH | 1,099 | 1,220 | 1,332 | |
| Fachinformatiker/-in (all specialisms) | IH | 1,211 | 1,279 | 1,356 | |
| Fachkraft für Lagerlogistik | IH | 1,171 | 1,247 | 1,330 | |
| Kaufmann/-frau für Büromanagement | IH | 1,161 | 1,245 | 1,342 | |
| Industriekaufmann/-frau | IH | 1,195 | 1,267 | 1,362 | |
| Kaufmann/-frau im Einzelhandel | IH | 1,087 | 1,195 | 1,328 | |
| Medizinische/-r Fachangestellte/-r | FB | 1,023 | 1,115 | 1,209 | |
| Berufskraftfahrer/-in | IH | 1,114 | 1,200 | 1,290 | |
| Pflegefachmann/-frau (Destatis average 2025) | — | 1,424 | 1,510 | 1,618 | |

Nursing is from the [BIBB nursing factsheet](https://www.bibb.de/dokumente/pdf/AB26_BIBB_Factsheet_Ausbildungsverguetung_Pflege_2027.pdf). **Gaps:** Altenpflegehelfer/in (state-regulated, being replaced by the federal 18-month Pflegefachassistenz: TVA-L Pflege 1,356.82 € from March 2027, no national average yet); dual study (no BIBB figure). **BIBB's own caveat to show:** averages over ~500 agreements; actual pay can differ considerably; employers without an agreement may pay less.

## 2. Outlook to 2040 (BIBB/IAB QuBe, 8th wave)

From the [Berufshauptgruppen dossiers](https://www.bibb.de/de/201120.php), "Fachkräftesituation" section (baseline projection, closed June 2024). Full table in the notes.

| Our fields | Hiring time in 2023 vs all jobs | Search for skilled workers by 2040 |
|---|---|---|
| Elektroniker (both), Mechatroniker, electrical engineering | above average | harder |
| Zerspanung | above average | harder |
| Fachinformatiker (all) | above average | harder |
| Altenpflege(helfer) | above average | harder (Altenpflege longest of its group) |
| Civil engineering (construction planning group) | above average | harder |
| Industriemechaniker, Kfz-Mechatroniker, mechanical engineering | above average | about the same |
| SHK, Kältetechnik | above average (SHK longest) | about the same |
| Koch | above average | about the same |
| Pflegefachmann, MFA | above average | about the same (nursing longest of its group) |
| Lagerlogistik | below average | harder |
| Berufskraftfahrer, Einzelhandel, Hotel, Restaurant, Büromanagement, Industriekaufmann | below average | about the same |

## 3. Demand now (BA Engpassanalyse 2025)

Annual; 157 shortage occupations in 2025 (163 in 2024). The BA names nursing/health, construction and trades, cooks and professional drivers; metal machining and software development dropped off the list in 2025 ([BA press release](https://www.arbeitsagentur.de/presse/2026-32-fachkraefte-bleiben-knapp-zuwanderung-gewinnt-weiter-an-bedeutung)). Rating: score ≥ 2.0 shortage, 1.5–<2.0 under observation ([tool](https://statistik.arbeitsagentur.de/DE/Navigation/Statistiken/Interaktive-Statistiken/Fachkraeftebedarf/Engpassanalyse-Nav.html)). **Per-occupation ratings not read** (form-based tool; HTTP 429 on download). Ausbildung market 2025/26: 48,000 places unfilled, hardest in food, construction, hospitality, metal, driving ([BA](https://www.arbeitsagentur.de/presse/2026-42-ausbildungsmarktbilanz-2025-2026)). Our own live listing count per field adds a NOVIRA-specific "listings now" number.

## 4. Salary after qualifying (BA Entgeltatlas)

Median gross monthly pay, full-time, by level (Helfer/Fachkraft/Spezialist/Experte), state, age group (<25, 25–<55, 55+), gender; reference date 31 Dec 2025; no figure for groups under 500 ([help page](https://www.arbeitsagentur.de/hilfe-entgeltatlas)). The under-25 group is the closest "beginner" proxy, not a clean one. **No official API**; the documented one ([bundesAPI](https://github.com/bundesAPI/entgeltatlas-api)) uses the web app's own credentials. **No figures confirmed yet.** Usage terms not stated on the help page (Impressum not read).

## 5. Training facts and codes (BERUFENET, BIBB Datenportal)

Lengths: metal, electrical, Kfz trades and Mechatroniker 3.5 years; commercial, gastro, MFA, Lager, Berufskraftfahrer 3 years; Pflegefachmann 3 years full-time (school-based with practice); Altenpflegehelfer state-regulated, moving to the 18-month Pflegefachassistenz. "Hotelfachmann/-frau" is still the official title. KldB codes confirmed on [BIBB Datenportal](https://www.bibb.de/dienst/datenportal/26212) pages (spot-checked 26212, 43412): 81302, 26212, 26252, 26112, 25212, 34212, 29302, 63302, 43412, 43102, 43112, 51312, 71402, 71302, 62102, 81102, 52122, 24232. BERUFENET ids and next steps (Meister, Techniker, Fachwirt, Bachelor) are from search extracts only (JavaScript app); next steps confirmed for four occupations. [BERUFENET terms](https://www.arbeitsagentur.de/berufenet-info/nutzungsbedingungen): unchanged content only, for career orientation, with source and version date, not offered for consideration.

## Recommendations

1. **Me:** build the card now with what is confirmed: training pay per year, training length and type, the QuBe 2040 line, our live listing count, a BERUFENET link per occupation, and the source and year under every block. Salary and shortage blocks appear when their data is filled in (the card hides a block with no data, never guesses).
2. **Founder (≈45 min, once a year):** in a browser, (a) the Entgeltatlas nationwide median, Fachkraft level, for the ~25 occupations, using the KldB codes above, and (b) download the Engpassanalyse 2025 CSV; I read the rows.
3. **Founder/lawyer (H7):** may a paid site cite BERUFENET facts and link to it under its terms, and may it show Entgeltatlas figures? (Both are official BA data; the terms question is about commercial reuse.)
4. **Me, later:** by-state salary and "beginner vs experienced" only once the nationwide figures are in and the terms question is answered; public field pages with §1.6 SEO.

## Not yet researched / unconfirmed

- Entgeltatlas figures and usage terms; per-occupation Engpass ratings; KldB codes for Hotelfachmann, Altenpflegehelfer, Industriemechaniker (25102) and Kältetechnik (34232).
- Next steps per occupation for 18 of 22; BERUFENET ids (search extracts only).
- Pay during dual study; Altenpflegehelfer pay; the Pflegefachassistenz start date per state.

## Sources
- [BIBB training pay 2025, XLSX](https://www.bibb.de/dokumente/xls/2025_Dav-Gesamt%c3%bcbersicht_Ausbildungsverg%c3%bctungen_Bundesgebiet.xlsx)
- [BIBB press release on 2025 training pay](https://www.bibb.de/de/pressemitteilung_218108.php)
- [BIBB nursing training pay factsheet](https://www.bibb.de/dokumente/pdf/AB26_BIBB_Factsheet_Ausbildungsverguetung_Pflege_2027.pdf)
- [QuBe 8th wave, Berufshauptgruppen dossiers](https://www.bibb.de/de/201120.php)
- [QuBe 8th wave overview](https://www.bibb.de/de/200857.php)
- [BMAS Fachkräftemonitoring](https://www.bmas.de/DE/Arbeit/Fachkraeftesicherung/Fachkraeftemonitoring/fachkraeftemonitoring.html)
- [BA Engpassanalyse tool](https://statistik.arbeitsagentur.de/DE/Navigation/Statistiken/Interaktive-Statistiken/Fachkraeftebedarf/Engpassanalyse-Nav.html)
- [BA press release, Engpassanalyse 2025](https://www.arbeitsagentur.de/presse/2026-32-fachkraefte-bleiben-knapp-zuwanderung-gewinnt-weiter-an-bedeutung)
- [BA press release, Ausbildungsmarkt 2025/26](https://www.arbeitsagentur.de/presse/2026-42-ausbildungsmarktbilanz-2025-2026)
- [Entgeltatlas help page](https://www.arbeitsagentur.de/hilfe-entgeltatlas)
- [bundesAPI Entgeltatlas docs (unofficial)](https://github.com/bundesAPI/entgeltatlas-api)
- [BERUFENET terms of use](https://www.arbeitsagentur.de/berufenet-info/nutzungsbedingungen)
- [BIBB Datenportal (KldB)](https://www.bibb.de/dienst/datenportal/26212)
