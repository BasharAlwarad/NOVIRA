---
name: novira-research
description: Use for any NOVIRA research question answered from the web — competitors, prices, German or Egyptian programmes, laws, funding, data sources, best practices — and before writing or updating a study in docs/research/ or docs/engineering/studies/. Covers when to use parallel researcher agents vs. searching directly, source rules (official sources first, a URL per claim, unconfirmed marked), where notes and studies are saved, the standard study format, and what to update afterwards (docs index, decision log).
---

# NOVIRA research

Approved process (2026-12-07, `docs/process/Working-Process-Review.md` §3.3). The founder gave standing approval for parallel research agents on study-sized questions.

## 1. Size the question first

| Size | Example | How |
|---|---|---|
| **Quick fact** (1–2 facts) | "What does a Schengen visa cost?" | Search directly (WebSearch "standard" mode). Answer in chat with a Sources list |
| **Study** (several independent parts) | Competitor study, funding study, pricing benchmarks | Split into 3–6 sub-questions → one `researcher` agent per sub-question, in parallel → combine → study file |
| **Very broad** (a whole market or field) | "Everything about recruiting from Egypt" | The `anthropic-skills:deep-research` skill, or split into several studies |

Don't use agents for a quick fact: each one starts cold and costs more.

## 2. Running a study

1. **Write the sub-questions down first** (in chat): each one answerable on its own, with the source types to try. Tell the founder the plan in one line before starting.
2. **Start the researcher agents in one message** (`subagent_type: researcher`, run in background). Each prompt gives:
   - the sub-question and why NOVIRA needs it (one sentence of context, no personal data);
   - the notes path: `docs/research/notes/<study-topic>/<sub-question-slug>.md`;
   - the source rules (§3);
   - "return a summary of at most 250 words with the key facts and their URLs".
3. **While they run**, do something else useful (repo checks, outline the study). Never guess their results.
4. **Check before combining:** open the notes, spot-check the 2–3 claims the conclusions rest on (fetch the source yourself), and drop anything that rests on one weak source.
5. **Write the study** (format in §4), opinion first: what it means for NOVIRA and what to do.
6. **Afterwards:**
   - add the study to `docs/README.md`;
   - a decision line in `docs/decisions.md` **only** once the founder decides something, never for a recommendation;
   - run `novira-legal-check` if the findings touch user-facing claims, data, or fees;
   - show the founder before committing.

## 3. Source rules

- **Official sources first:** German federal and state ministries, Bundesagentur für Arbeit, BAMF, Make it in Germany, Anerkennung in Deutschland, DAAD, chambers (IHK/HWK), GIZ, EU bodies, Egyptian government sites, the institution's own page.
- **Secondary sources** (news, comparison sites, blogs, agencies) only to find leads or for market facts with no official source; label them as such.
- **Every claim gets a URL.** Prices, amounts and deadlines also get the date seen ("as of 2026-12-07").
- If a page can't be read, or the claim isn't found on it, mark the claim *unconfirmed*. Never fill a gap from memory.
- **Privacy:** never put the founder's name, email, the company or user data into searches or fetches.
- **No legal conclusions.** Report what the law or programme says, then flag it for `docs/legal/Legal.md` / a lawyer.

## 4. Study format

File: `docs/research/<Topic>-Study.md` (business/market) or `docs/engineering/studies/<Topic>-Study.md` (product/algorithm).

```
# <Title>

**Date:** YYYY-MM-DD
**Status:** Research only / Approved YYYY-MM-DD / Partly built
**Question:** <the founder's question in one or two sentences>
**Scope:** <sources used, what's left out>

## Summary
<3–6 bullets, opinion first: what this means for NOVIRA>

## 1..n <Findings, tables where comparing>

## Recommendations
<numbered, each with who does it: founder / me>

## Not yet researched / unconfirmed

## Sources
- [Readable title](URL)
```

Keep it as short as the content allows: tables for comparisons, no repetition between sections.
