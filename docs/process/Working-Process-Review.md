# Working Process Review: how we work with Claude Code

**Date:** 2026-12-07
**Status:** All five decisions (§4) approved by the founder 2026-12-07. Steps 1 (slim CLAUDE.md), 2 (docs structure, index, decision log), 3 (rules files, `novira-research` and `/doc-sync` skills, `researcher` agent, ESLint hook) and 4 (memory updated to the new doc paths; `.claude/settings.json` permissions cut from 206 one-off entries to 16 general ones) done 2026-12-07; step 5 next.

**Question:** How should NOVIRA's work with Claude Code (research, planning, documentation, agents, skills) be set up for better results, based on the current official guidance?

**Method:**
- Measured the repo's current setup: doc sizes, `.claude/` contents, auto memory.
- Read the current Claude Code documentation via the built-in documentation agent (sources at the end).
- Anything that agent couldn't confirm in the docs is marked *unconfirmed*.

## Summary

- **The main problem is the context, not the tools.** `CLAUDE.md` is ~200 KB (349 lines, 18 of them over 2,000 characters) and is loaded in full at the start of every session.
  - That's roughly 50,000 tokens, mostly build history.
  - The official guidance is **under 200 lines**; longer files "use more context and reduce adherence".
  - This is why sessions fill up and get compacted quickly, and why rules buried in the middle are easy to miss.
- **The documentation has grown without a structure.**
  - 15 markdown files sit at the root, with no folder or index.
  - Build history is kept twice (`CLAUDE.md` and `docs/engineering/architecture/README.md`).
  - Two files are very large: `docs/engineering/architecture/README.md` at 253 KB and `docs/product/Monetization-Strategy.md` at 110 KB, the latter full of revision history.
- **Agents and skills are under-used, partly by design.**
  - My default instructions tell me not to start subagents unless you ask, because each one starts from zero and costs extra.
  - So I did most research directly in the main conversation. That's cheaper per question, but it fills my context with search results.
  - Using research agents regularly needs a standing decision from you (Decision 1 below).
- **Smaller issues:**
  - The auto memory is out of date: the project status is from August, and the doc map lists only 3 files.
  - `.claude/settings.json` has 206 permission entries, most of them one-off commands with old process IDs, test tokens and the dev admin key, and it's committed to git.

## 1. Current setup (measured)

| Area | Now | Problem |
|---|---|---|
| `CLAUDE.md` | 200 KB, loaded every session; ~60% is dated build records and QA findings | Far over the 200-line guidance; history crowds out rules |
| Docs | 15 root `.md` files (App-Review, Architecture, Automated-Messages-Study, Competitor-Study, Funding-and-Support-Study, Legal, Legal-Outreach-Notes, Match-Activity-Study, Matching-Algorithm-Study, Monetization-Strategy, MVP-Launch-Plan, Plan, Testing, README, CLAUDE) | No folders or index; status duplicated; no single decision log |
| Skills | 3 project skills: `novira-verify`, `novira-legal-check`, `novira-ui-patterns` | Good. Missing: research, doc sync, study template |
| Subagents | None custom. Built-ins (Explore, Plan, general-purpose, web-fetch, docs guide) used rarely | Research happens in the main context |
| Rules | None (`.claude/rules/` unused). `frontend/CLAUDE.md` imports the Next.js agent note | Frontend and backend conventions live in the root file |
| Hooks | None | Verification and doc updates rely on memory and discipline only |
| Auto memory | 6 files; status file from 2026-08-09, doc map from 2026-07-30 | Stale facts load into every session |
| Permissions | 206 entries in the committed `settings.json` | Noise; old tokens and the admin key in git history |

## 2. What the official guidance says (short)

- **CLAUDE.md:**
  - Keep it under ~200 lines, holding only what can't be read from the code: commands, gotchas, "never do X" rules, and pointers to other docs.
  - It's guidance, not enforcement. Anything that must always happen belongs in a hook.
  - `@imports` do **not** save context; they load with the file. Pointers ("see `docs/…` §X") do.
- **Path-scoped rules** (`.claude/rules/*.md` with `paths:` frontmatter) load only when Claude touches matching files. They're the right place for frontend-only and backend-only conventions.
- **Skills:**
  - Only the description is in context until a skill is used.
  - `disable-model-invocation: true` makes a skill a slash command only you can trigger.
  - `context: fork` runs it as a separate agent, which suits self-contained tasks like research.
  - Keep `SKILL.md` under ~500 lines, with details in sibling files.
- **Subagents** (`.claude/agents/*.md`):
  - Each runs in a fresh context with its own tools, model and effort.
  - They're best for work that would flood the main context, such as broad searches, parallel research on independent questions, or a read-only reviewer.
  - Each costs its own tokens.
  - Ask them for short summaries with sources; they can write their full findings to a file.
- **Research:**
  - Fan out one agent per independent question, each writing findings with URLs and dates to a file.
  - Then combine the findings in the main session.
  - Save research to files so it survives compaction.
- **Planning:**
  - Plan mode (Shift+Tab) for changes that touch several layers, payments, legal or consent, or anything costly to undo.
  - Effort levels (low → max) can be set per skill or agent.
- **Hooks:**
  - `PostToolUse` on Edit/Write can run lint or a link check and report the problem back to me.
  - A `Stop` hook can block ending a turn until a condition holds. That's powerful, but risky to get wrong.

## 3. Recommendations

### 3.1 Slim `CLAUDE.md` to a short operating manual (biggest win)

Keep about 150 lines:
- what NOVIRA is (5 lines);
- the doc index (pointer to `docs/README.md`);
- commands;
- working rules: approval before action, verify for real, breadth-first with tracked gaps, legal paused, privacy, they/them, no commit of `account-events.ts`;
- current phase (3–5 lines, pointing to `docs/product/MVP-Launch-Plan.md`);
- open pre-deployment blockers (one line each, with links).

Move every dated "built …" and "Known issues from …" section into `docs/engineering/build-log/` or into the matching `docs/engineering/architecture/README.md` section. Nothing gets deleted; it only stops loading every session. Expected effect: ~50,000 tokens → ~3,000 at the start of each session.

### 3.2 Organize the docs into folders with one index

```
docs/
  README.md              ← index: each doc, one line, "read when …"
  product/               Plan, MVP-Launch-Plan, Monetization-Strategy, App-Review
  research/              Competitor-Study, Funding-and-Support-Study, future studies
  legal/                 Legal, Legal-Outreach-Notes
  engineering/
    architecture/        docs/engineering/architecture/README.md split by feature (auth, payments, matching, documents, …)
    build-log/           dated build records moved out of CLAUDE.md
    studies/             Matching-Algorithm-Study, Match-Activity-Study, Automated-Messages-Study
    testing.md
  decisions.md           one dated line per founder decision, with a link to the reasoning
```

- **A decision log.** `decisions.md` gives one place to answer "what did we decide and when". Today that's spread over `CLAUDE.md`, `docs/product/Monetization-Strategy.md` §4.2a–f and the studies.
- **Current state first in each strategy doc.** `docs/product/Monetization-Strategy.md` should open with today's pricing and move the revision history to an appendix.
- **Every study keeps the same short header:** date, status, question, summary, sources. The last two studies already follow it.
- **Moving files breaks links.** I'd do it in one change, updating every reference with search and replace and checking that none are left.

### 3.3 Research: use agents for larger questions, files for results

- **Small question** (one or two facts): I search directly, as now.
- **Study-sized question** (several independent parts, like the competitor or funding studies):
  - one research agent per part, run in parallel;
  - each writes its findings with sources to `docs/research/_notes/`;
  - I check and combine them into the study.
  - For very broad topics, the installed `deep-research` skill does this.
- **New `novira-research` skill:**
  - the standard study format;
  - official sources first, every claim with a URL and date, *unconfirmed* marked;
  - the save location;
  - the update to `docs/README.md` and `decisions.md`.
- **One custom agent, `researcher`:**
  - web search and fetch, writes only into `docs/research/_notes/`;
  - Sonnet for cost;
  - must return a short summary with sources.

### 3.4 Planning and thinking

- **Plan mode** for multi-layer changes, payments, legal or consent work, and data migrations. I write the plan and you approve it before any code. This matches your approval rule; plan mode enforces it instead of relying on memory.
- **Every larger build gets a short spec first**, in the plan or in the relevant doc: goal, out of scope, data changes, how it will be verified. The MVP items (trial, Career outlook, Funding finder) are big enough to need one.
- **A review pass after a feature:**
  - `/code-review` (built-in) before committing a larger feature;
  - the existing `novira-legal-check` for anything user-facing.

### 3.5 Skills, rules and hooks to add

| Add | Type | Purpose |
|---|---|---|
| `novira-research` | Skill | Study format, sources, where to save (§3.3) |
| `/doc-sync` | Skill, only you trigger it | After a feature: update the build log, `docs/engineering/architecture/README.md` section, `docs/README.md`, `decisions.md`; keep `CLAUDE.md` short |
| `researcher` | Subagent | Parallel web research into files |
| `.claude/rules/frontend.md` | Path rule (`frontend/**`) | Next.js 16/Tailwind/DaisyUI conventions, Playwright verify notes |
| `.claude/rules/backend.md` | Path rule (`backend/**`) | EF migrations, `[JsonPropertyName]` on AI output, enum ordering, endpoint/filter patterns |
| Lint hook | `PostToolUse` on Edit/Write of `frontend/**` | Run ESLint on the changed file and report errors back to me. **Not** `tsc` on every edit (too slow) |

I'd **not** add a `Stop` hook for now: a wrong one can trap a session, and the verify skill already covers the need.

### 3.6 Housekeeping

- **Auto memory:**
  - Update the project status and the doc map.
  - Remove facts that `CLAUDE.md` or the docs already hold.
  - Keep the user profile, feedback rules and legal-outreach status.
- **`settings.json`:**
  - Reduce it to ~15 general, safe entries (build, lint, tsc, test, git status/diff/log, the doc domains).
  - Move personal or one-off entries to `settings.local.json`, which isn't committed.
  - Old tokens and the admin key `123` stay in git history. They're dev-only and expired, but the admin key must change before deployment anyway (already a tracked blocker).

## 4. Decisions for the founder

1. **Research agents:** may I use parallel research agents for study-sized questions without asking each time? They cost more per study, but keep my context clean and research deeper. Recommended: yes, for study-sized questions only.
2. **Doc restructure:** move the docs into `docs/` with the layout in §3.2? Recommended: yes, in one change.
3. **Slim `CLAUDE.md`** as described in §3.1? Recommended: yes, first.
4. **Plan mode as standard** for multi-layer, payment, legal and migration work? Recommended: yes.
5. **Hooks:** add only the ESLint hook for now? Recommended: yes.

## 5. Suggested order

1. Slim `CLAUDE.md` and move the history out (~1 session). Nothing lost, everything linked.
2. Restructure into `docs/` with `README.md` and `decisions.md`, fixing all links (~1 session).
3. Add the two path rules, `novira-research`, `/doc-sync`, the `researcher` agent and the lint hook (~half a session).
4. Clean the memory and `settings.json` (short).
5. Start MVP work (G1 listings) with plan mode and the new setup.

## Unconfirmed

- The exact size at which Claude Code warns about combined instruction files.
- The `/effort` command details.
- Whether a `Stop` hook has a built-in loop guard.
- The release versions of these features.

## Sources

- [Memory, CLAUDE.md, rules and auto memory](https://code.claude.com/docs/en/memory.md)
- [Best practices](https://code.claude.com/docs/en/best-practices.md)
- [Skills](https://code.claude.com/docs/en/skills.md)
- [Subagents](https://code.claude.com/docs/en/sub-agents.md)
- [Hooks reference](https://code.claude.com/docs/en/hooks.md)
- [Hooks guide](https://code.claude.com/docs/en/hooks-guide.md)
- [Common workflows (plan mode, resume, worktrees)](https://code.claude.com/docs/en/common-workflows.md)
- [Large codebases (layering CLAUDE.md)](https://code.claude.com/docs/en/large-codebases.md)
- [The .claude directory](https://code.claude.com/docs/en/claude-directory.md)
- [Context window](https://code.claude.com/docs/en/context-window.md)
