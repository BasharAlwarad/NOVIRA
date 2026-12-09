# Language Path Study (G2)

**Date:** 2026-12-09
**Status:** Partly built 2026-12-09 (recommendations 1–3)
**Question:** For the G2 "Language path" card on matches and the result page: how long does each language level typically take, and where in Egypt can people learn German and take recognised German and English exams?
**Scope:** Official pages of BAMF/bpb, Goethe-Institut, telc, ÖSD, TestDaF, the German embassy in Cairo, IELTS, ETS and Cambridge, plus Egyptian providers' own pages. Four parallel researchers; notes in `docs/research/notes/Language path/`. Not covered: course quality, Arabic-language sources, online-only providers.

## Summary
- **The card's core can be built on our own data alone:** "this listing asks for German B1; your level: A2" (`Opportunity.RequiredGermanLevel` against the user's level). That is a fact about the listing, not a prediction.
- **Study-time figures are thin.** Goethe-Institut, Cambridge English and Make it in Germany all refuse automated reading (403 or a bot check). The **only confirmed official figure** is the integration course: about **600 lesson hours from zero to B1** (bpb). Goethe's per-level ranges exist but are unconfirmed. Recommendation: show the 600-hour anchor, plus the Goethe ranges only after the founder has checked them in a browser.
- **Show providers as names and links, not prices.** Every Egypt price we found is unconfirmed, and they contradict each other. Prices also change and are in EGP during high inflation. The confirmed places are enough for a useful list.
- **The German side has confirmed, specific places in Egypt:**
  - GUC German Centre (courses);
  - telc at Badr University, run by Internationaler Bund;
  - ÖSD at MIG in Cairo and Alexandria.

  Goethe Cairo and Alexandria clearly exist, but their pages can't be read by us.

## 1. Time per level

| Source | What it says | Status |
|---|---|---|
| bpb glossary "Integrationskurs" (updated Aug 2025) | "Der Sprachkurs umfasst in der Regel 600 Unterrichtsstunden, mit dem Ziel, das Sprachniveau B1 zu erreichen." | **Confirmed** (page read) |
| Federal administration portal, Integrationskurs | General course 600 UE language + 100 UE orientation; intensive 400 + 30; 1 UE = 45 min. No target level on that page | Confirmed (page read) |
| Goethe-Institut FAQ (London) | Cumulative teaching units: A1 80–200, A2 200–350, B1 350–650, B2 600–800, C1 800–1,000 | Unconfirmed (search snippet; goethe.de 403) |
| Goethe-Institut (Bosnia) table | Single figures: A1 150, A2 300, B1 450, B2 600, C1 750 | Unconfirmed, and it disagrees with the FAQ |
| Cambridge English, guided learning hours | About 200 hours per level; cumulative A2 180–200, B1 350–400, B2 500–600, C1 700–800 | Unconfirmed (403) |
| Goethe Alexandria / GUC | Goethe Alexandria: one intensive course is 150 lessons over 10 weeks. GUC: 150 hours per level, at 12 hours a week | Goethe: snippet. GUC: **confirmed** |

The per-step figures (e.g. A2 → B1) would be our own subtraction from cumulative ranges, and those ranges overlap. Don't show per-step numbers. Show "from zero" anchors, worded as general.

## 2. Where to learn German in Egypt

| Provider | Where | What | Status |
|---|---|---|---|
| Goethe-Institut Kairo / Alexandria | Cairo (Dokki), Alexandria, online | A1–C2, intensive and standard courses; free placement test | Exists; course and price details unconfirmed (403) |
| GUC German Centre | Cairo | Public adult courses A1, A2, B1; 150 h per level at 12 h a week | **Confirmed**; fees not listed |
| MIG Academy (ÖSD centre) | Cairo (Nasr City, Dokki), Alexandria | Courses A1–C2 and ÖSD exams | **Confirmed** via osd.at; fees not listed |
| Up4Jobs (Goethe with GIZ) | Cairo | Free or scholarship-funded B2–C1 for skilled workers | Exists; current call and conditions unconfirmed |
| Berufskolleg Ägypten (Goethe, AHK, ZAV) | Egypt | Language up to B1 plus vocational preparation | Exists; conditions unconfirmed |

## 3. Recognised exams in Egypt

| Exam | Where in Egypt | Fee | Status |
|---|---|---|---|
| Goethe-Zertifikat A1–C2 | Goethe Kairo, Goethe Alexandria | not confirmed | Exists; details 403 |
| telc (A2, B1, B2, B1-B2 Pflege, C1 Hochschule; digital) | Badr University, Badr City (Internationaler Bund); next window 14–18 Dec 2026 | not listed | **Confirmed** |
| ÖSD A1–C2, incl. B2 nursing | MIG, Cairo and Alexandria | not listed | **Confirmed** |
| TestDaF (digital) | Goethe Kairo / Alexandria | €155 (snippet) | Unconfirmed |
| DSH | Only at German universities; no Egypt option found | — | Not found |

**Visa:** the German embassy in Cairo's spouse-visa sheet (Dec 2021) accepts Goethe, telc, ÖSD, TestDaF (from B2) and ECL, wherever the exam was taken (confirmed). Its Ausbildung sheet (Aug 2026) asks for B1 and names the same providers, but we only have that from a search snippet; the PDF couldn't be read. Our eligibility check already uses B1 for the Ausbildung visa. No legal conclusion is drawn here.

## 4. English

- **Requirement:** each university sets its own level per programme. B2 is common, and some ask C1. Examples: IELTS 6.0 / TOEFL 83 (a DAAD-listed programme); C1 = IELTS 7.0 / TOEFL 95 (Saarland maths master's).
- **IELTS ↔ CEFR:** C1 "falls between 6.5 and 7" (ielts.org, confirmed). The B2 band is unconfirmed.
- **TOEFL iBT:** moved to a 1–6 scale on 21 Jan 2026. ETS maps B2 to 4–4.5 and C1 to 5–5.5 (confirmed).
- **In Egypt:**
  - IELTS: British Council and IDP, in the Cairo area and Alexandria. About 9,400 EGP, unconfirmed (sources conflict).
  - TOEFL iBT: AUC Tahrir centre (confirmed); the fee is unconfirmed.

## Recommendations
1. **Me:** build the card from our own data: the level asked against the user's level, per match, for German and English, shown only when the user is below the level asked.
2. **Me:** one general time line based on the confirmed anchor. Wording: "Germany's official integration course plans about 600 lesson hours to reach B1 from the beginning. How long it takes depends on the course and how often you study." No per-step numbers, no personal estimate.
3. **Me:** a "Where to learn and take exams in Egypt" list with names and links only, no prices:
   - German: Goethe Kairo and Alexandria, GUC German Centre, ÖSD at MIG, telc at Badr University;
   - English: IELTS (British Council / IDP) and TOEFL (AUC).

   Each entry carries its source and the date it was checked, in one data file.
4. **Founder (5 minutes in a browser):** open the Goethe FAQ, Goethe Kairo course and exam pages, the Cambridge guided-learning-hours page, and the embassy's Ausbildung PDF. Confirm or correct the unconfirmed rows above. Then we can add Goethe's ranges.
5. **Later:** prices, Up4Jobs and Berufskolleg conditions (they change; worth a direct contact), and Arabic sources.

## Not yet researched / unconfirmed
- All Goethe figures and prices; Cambridge hours; IELTS B2 band; the TOEFL Egypt fee; the IELTS EGP price; the Up4Jobs and Berufskolleg conditions.
- DSH or onDaF options in Egypt.
- Student-visa language levels from DAAD or the embassy.
- Whether EGC runs free courses.

## Sources
- [bpb — Glossar Integrationskurs](https://www.bpb.de/kurz-knapp/lexika/glossar-migration-integration/570687/integrationskurs/)
- [Verwaltungsportal — Integrationskurs](https://verwaltung.bund.de/leistungsverzeichnis/DE/leistung/99011002007000)
- [Goethe-Institut — FAQ, course levels (unconfirmed)](https://www.goethe.de/ins/gb/en/sta/lon/kur/faq.html)
- [Goethe-Institut Kairo — courses](https://www.goethe.de/ins/eg/de/sta/kai/kur/all.html)
- [Goethe-Institut Alexandria — courses](https://www.goethe.de/ins/eg/de/sta/alx/kur/all.html)
- [Goethe-Institut — Up4Jobs](https://www.goethe.de/ins/eg/en/spr/eng/upj.html)
- [Goethe-Institut — Berufskolleg Ägypten](https://www.goethe.de/ins/eg/de/spr/eng/brf.html)
- [Goethe-Institut Kairo — TestDaF (unconfirmed)](https://www.goethe.de/ins/eg/de/sta/kai/prf/testdaf.html)
- [GUC — German Centre courses](https://guc.edu.eg/en/continuing_education/german_centre/courses.aspx)
- [ÖSD — MIG exam centre](https://www.osd.at/en/?p=27424)
- [ÖSD — MIG Alexandria](https://osd.at/en/certified-exams-for-german-at-mig-new-in-alexandria/)
- [Internationaler Bund — telc digital exams, Badr University](https://internationaler-bund.de/angebot/11942)
- [German embassy Cairo — language proof, spouse visa (2021)](https://kairo.diplo.de/resource/blob/2581942/01b3e32acfdc628dab9124f8c5a47592/211107-sprachnachweis-nachzug-ehepartner-data.pdf)
- [German embassy Cairo — Ausbildung visa sheet (2026, unread)](https://kairo.diplo.de/resource/blob/2696788/06a131acd8f3decec65eed258466fa73/260818-aufnahme-einer-ausbildung-oder-ausbildungsplatzsuche-deu-data.pdf)
- [IELTS and the CEFR](https://ielts.org/organisations/ielts-for-organisations/compare-ielts/ielts-and-the-cefr)
- [ETS — TOEFL iBT score scale update](https://ets.org/toefl/institutions/ibt/score-scale-update.html)
- [British Council Egypt — book IELTS](https://www.britishcouncil.org.eg/en/exam/ielts/book-test)
- [IDP Egypt — IELTS test dates](https://ielts.idp.com/egypt/test-dates)
- [AUC — TOEFL iBT](https://sce.aucegypt.edu/testing-assessments/english-foreign-language-toefl-ibt)
- [Cambridge English — guided learning hours (unconfirmed)](https://support.cambridgeenglish.org/hc/en-gb/articles/202838506-Guided-learning-hours)
- [DAAD — example English-taught programme](https://www2.daad.de/deutschland/studienangebote/international-programmes/en/detail/4139)
