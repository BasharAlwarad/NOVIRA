# Workflow upgrade: faster fixes and features with Claude Code

**Date:** 2026-12-21
**Status:** Approved 2026-12-21 (all steps). Steps 1, 2, 3 and 5 built 2026-12-21; step 4 (GitHub CLI) is the founder's; step 6 (re-measure) due 2027-01-04
**Question:** The way we work (approval before every step, heavy verification, doc syncing) makes every fix and feature slow. What does it really cost, what does Anthropic recommend now, and what should change?
**Scope:** This repo's `.claude/` setup, `CLAUDE.md`, the skills, CI, and timings from the session transcript of 2026-12-03 to 2026-12-21. Official Claude Code docs (code.claude.com, seen 2026-12-21). Notes with sources are in `docs/research/notes/claude-workflow/`.

## Summary

- **The biggest cost is round trips, not code.** 191 of your 267 messages (72 %) were only approvals: "yes", "commit and push", "go ahead with step N". A typical feature took three of them: approve the plan, approve each step, approve the commit. Anthropic's guidance today is the opposite: approve the plan once, put the "never" rules into settings and hooks that enforce them automatically, and let Claude run to the end.
- **The second cost is verifying everything at full size.** About 4.3 of my 16.3 working hours went to production builds, the full browser suite, full test suites and waiting for servers. But CI already runs every suite on every push (lint, types, Vitest, xUnit, build and all 104 Playwright tests). Locally I should run only what the change touches and let CI do the full run.
- **The third cost is a fragile test setup.** About 2,900 small shell calls went to housekeeping:
  - stopping leftover processes;
  - restoring `tsconfig.json` after every build;
  - working around locked build output;
  - checking ports.

  Each is a known, fixable cause, and fixing them once removes the work for good.
- **Docs grow with every commit.** 5,700 doc lines in 86 commits, with 3–5 docs updated per change. Keep one home per fact and stop writing a "Checked:" story for every change.
- **One session for 18 days hurts.** The session was summarized and restarted many times, and every restart re-reads files and loses detail. A new session per task is faster and Anthropic recommends it.
- **Expected effect** (estimate, measured again after two weeks):
  - a typical bug fix goes from 3 messages and 15–30 minutes to 1 message and 5–10 minutes;
  - a feature needs 2 messages instead of 4–8.

## 1. What the time went into (measured)

| Where | Time | Calls | Why |
|---|---|---|---|
| Full Playwright runs | 108 min | 82 | Run for most changes, whatever their size |
| Waiting for servers to start | 76 min | 138 | A fresh production build and a fresh server for each check |
| Full Vitest runs | 40 min | 199 | Every run covers all 40 files |
| `next build` | 20 min | 67 | A production build is needed because a second `next dev` crashed (PostCSS worker loop) |
| `dotnet test` / `build` | 21 min | 159 | Includes failures from the locked Release output |
| Other shell (processes, ports, curl, git, cleanup) | 180 min | 2,859 | Mostly housekeeping around the isolated servers |
| Your approval messages | 191 of 267 messages | | Under the rule "approval before action, every time" |

Source: analysis of the session transcript (timestamps per tool call and per message). Model "thinking" time is not in the table.

## 2. What Anthropic recommends now (official docs, 2026-12-21)

| Recommendation | Source |
|---|---|
| Approving every action leads to approving without reading after about ten prompts. Use auto mode (a classifier blocks risky actions; it is the default start mode since v2.1.283) or acceptEdits, and put "never" rules in deny rules and hooks | [permission-modes](https://code.claude.com/docs/en/permission-modes), [best-practices](https://code.claude.com/docs/en/best-practices) |
| Rules with no exceptions belong in hooks or deny rules, not in emphasised text in CLAUDE.md. "Deny rules block in every mode" | [best-practices](https://code.claude.com/docs/en/best-practices), [permissions](https://code.claude.com/docs/en/permissions) |
| The strongest lever is a pass/fail check Claude can run itself. In order of strictness: ask for it in the prompt, then `/goal`, then a Stop hook that won't let Claude finish while checks fail, then an independent `/code-review` | [best-practices](https://code.claude.com/docs/en/best-practices), [goal](https://code.claude.com/docs/en/goal), [hooks](https://code.claude.com/docs/en/hooks) |
| A Stop hook that returns `{"decision":"block","reason":"…"}` makes Claude keep working. Guard with `stop_hook_active`; Claude Code gives up after 8 blocks in a row | [hooks](https://code.claude.com/docs/en/hooks) |
| `CLAUDE.md` under 200 lines, only what Claude can't find in the repo. Procedures go in skills, which load only when used | [memory](https://code.claude.com/docs/en/memory), [skills](https://code.claude.com/docs/en/skills) |
| `/clear` between tasks, and after two failed corrections. Interrupt early with Esc; `/rewind` undoes a wrong turn | [best-practices](https://code.claude.com/docs/en/best-practices) |
| Subagents cost extra tokens. Use them for parallel work, noisy output, or a fresh reviewer, not "for a better answer" | [sub-agents](https://code.claude.com/docs/en/sub-agents) |
| Parallel tasks in separate git worktrees (`claude -w`); headless runs with `claude -p` | [common-workflows](https://code.claude.com/docs/en/common-workflows), [headless](https://code.claude.com/docs/en/headless) |
| Effort: medium by default, low for quick loops, high for subtle bugs. `/fast` is up to 2.5× faster but billed extra | [costs](https://code.claude.com/docs/en/costs), [fast-mode](https://code.claude.com/docs/en/fast-mode) |

Test tooling for this stack:
- Playwright `--last-failed`, `--grep`, a single spec file, and `reuseExistingServer` ([test-cli](https://playwright.dev/docs/test-cli), [webserver](https://playwright.dev/docs/test-webserver)).
- `vitest related <files>` ([cli](https://vitest.dev/guide/cli)).
- `dotnet test --filter` ([selective tests](https://learn.microsoft.com/en-us/dotnet/core/testing/selective-unit-tests)).
- Next 16.3+ keeps a build cache, so rebuilds into a dist dir that isn't wiped are faster ([turbopackFileSystemCache](https://nextjs.org/docs/app/api-reference/config/next-config-js/turbopackFileSystemCache)).

## 3. The new workflow (recommendation)

### 3.1 One approval per task, not per step

| Kind of work | What you say | What I do without asking again |
|---|---|---|
| **Bug fix or small change** (clear cause, a few files) | Describe the bug | Fix it, add or adjust a test, run the matching checks (§3.2), commit and push to `dev`, then report: cause, fix, proof |
| **Feature or bigger change** | Ask for it | Write a short plan (goal, out of scope, data changes, how it will be checked). After your one "yes": build all of it, verify, commit and push per logical step, then report once at the end |
| **Always ask first** | | <ul><li>Changes to the real Azure database (migrations, data fixes)</li><li>Anything in Stripe live mode</li><li>Merging to `main`</li><li>Deleting real user data</li><li>A paid AI call</li><li>New user-facing wording on legal-sensitive topics (eligibility, fees, acting for a user), after `novira-legal-check`</li><li>A choice between options that changes the product</li></ul> |

You can still stop me at any point (Esc), and every step is its own commit, so it can be undone.

### 3.2 Check what the change touches; CI checks everything

| Change | Local check before commit |
|---|---|
| Docs, copy, styles | Lint/type hook only, plus a screenshot if it's visible |
| Frontend logic | `vitest related <changed files>`, `tsc` |
| Backend logic | `dotnet test --filter` for the area, plus a new or adjusted test |
| API / proxy route | The above plus the area's API tests, and one curl on the warm test server |
| A user journey (UI flow) | The above plus only the affected Playwright spec, against the warm servers |
| Cross-cutting (config, headers, auth, payments, middleware, schema) | Full suites, as today |

After pushing, I check CI's result. That needs the GitHub CLI (`gh`), which isn't installed on this machine yet. If CI fails, I fix it as the next step.

### 3.3 A warm, stable test environment

- **One command each:**
  - `scripts/verify-up.sh` starts backend :5081 and frontend :3001 once per session, with stand-ins on the test database, and records their process IDs;
  - `scripts/verify-down.sh` stops exactly those processes and their children.

  The servers stay up across tasks; Playwright already reuses them.
- **Fix the causes of the housekeeping:**
  1. commit the `tsconfig.json` entry Next keeps adding for the verify dist dir, so nothing needs restoring;
  2. build my backend into its own output folder, so it never collides with your running server or with the test project;
  3. keep `.next-verify` between runs, so rebuilds use the Turbopack cache;
  4. try `next dev` on :3001 again with the current Next version (the PostCSS crash was on 16.0/16.1), and keep the production build only as the fallback.
- **Rewrite the `novira-verify` skill** to about 40 lines that match this. Today it still describes verifying against your :5080 server and an Azure-backed :5090, which contradicts the test-database rule.

### 3.4 Enforce the "never" rules with settings and hooks instead of asking

| Rule | Enforcement |
|---|---|
| Never commit `account-events.ts` | Add it to `.git/info/exclude`: git ignores it on this machine, and the rule disappears |
| Never push to `main`, never force-push | Deny rules in `.claude/settings.json` |
| Never touch the Azure database by accident | A PreToolUse hook that blocks `dotnet ef database update` unless `NOVIRA_TEST_DB=1`, or until you have said yes (I then run it with an explicit flag the hook allows) |
| Never restart your :5080/:3000 | A PreToolUse hook that blocks stopping a process listening on those ports |
| Don't finish with broken code | A Stop hook: if code changed in this turn, it runs `tsc` and the related tests (about 30–60 s) and sends Claude back to fix any failure |

### 3.5 Lighter docs

- Per change: a clear commit message, plus one dated line or short section in the matching architecture file. The MVP plan is updated only when an item changes status. `CLAUDE.md` changes only when a rule or deploy blocker changes.
- Drop the long "Checked:" paragraphs. One line saying what was checked is enough, and the commit and tests hold the rest.
- `/doc-sync` stays yours, for before a release or when the docs drift.

### 3.6 Session habits (for both of us)

- **A new session (`/clear`) per task or feature.** `CLAUDE.md`, the plan and git carry the state.
- **Batch small things** in one message ("fix these 4 bugs"), and say what "done" looks like when it isn't obvious.
- **Optional, later:** independent tasks in parallel worktrees (`claude -w`), and `/goal "the e2e suite passes"` for long fix-until-green work.
- **No change to model or effort** without your choice. `/fast` costs extra, so I'm not recommending it now.

## 4. Rollout

| Step | What | Time | Your part |
|---|---|---|---|
| 1 | Rewrite "How we work" in `CLAUDE.md` (§3.1, §3.2), update my memory notes, add `account-events.ts` to `.git/info/exclude`, add the deny rules | 30 min | Approve this plan |
| 2 | `verify-up`/`verify-down` scripts, the tsconfig and build-output fixes, the `next dev` retry, and rewriting the `novira-verify` skill | 2–3 h | — |
| 3 | The hooks: the Azure-migration guard, the port guard and the Stop-hook checks. Each is tested by triggering it once | 1–2 h | — |
| 4 | Install the GitHub CLI and sign in, so I can read CI results | 5 min | You (`winget install GitHub.cli`, then `gh auth login`) |
| 5 | The docs diet (§3.5): update the `doc-sync` skill and the architecture README note | 30 min | — |
| 6 | After two weeks, rerun the timing analysis and compare with §1 | 15 min | — |

Steps 1–5 are one commit each, under the new rule: one "yes" for the whole rollout.

## Rollout results (2026-12-21)

- **Step 2:**
  - `scripts/verify.sh up` starts both test servers in 17 s from cold, and in under 1 s when they're already running.
  - `next dev` on :3001 is stable again on Next 16.5.1: no worker leak over a minute of page loads.
  - A cached `next build` takes 10 s.
  - `vitest related` takes 2 s.
  - `dotnet test` (303 tests) takes 11 s with the warm backend up and no lock.
  - The full Playwright suite on the warm dev servers: 103/104 in 4.1 min. The one failure was a first-visit timing flake, which passed on every rerun; `verify.sh` now warms the main pages.
- **Step 3:** every hook was triggered once:
  - the guard blocked an Azure migration, killing node/dotnet by name, and the founder's server ids;
  - the Stop hook sent back a type error and a C# compile error, and let a repeated failure stop.

## Not yet researched / unconfirmed

- Whether `next dev` on a second port is stable now (step 2 tests it).
- The exact `autoMode` customisation keys (`auto-mode-config` page not read). Not needed: the deny rules work in every mode.
- The hooks page was read in part; the Stop-hook JSON shape and the 8-block cap come from a model summary of the page. Step 3 checks them by triggering each hook.
- Real time savings: the figures above are estimates until step 6.

## Sources

- [Claude Code best practices](https://code.claude.com/docs/en/best-practices)
- [Permission modes](https://code.claude.com/docs/en/permission-modes) · [Permissions](https://code.claude.com/docs/en/permissions)
- [Hooks](https://code.claude.com/docs/en/hooks) · [/goal](https://code.claude.com/docs/en/goal)
- [Memory](https://code.claude.com/docs/en/memory) · [Skills](https://code.claude.com/docs/en/skills) · [Subagents](https://code.claude.com/docs/en/sub-agents)
- [Common workflows](https://code.claude.com/docs/en/common-workflows) · [Headless](https://code.claude.com/docs/en/headless) · [GitHub Actions](https://code.claude.com/docs/en/github-actions)
- [Costs](https://code.claude.com/docs/en/costs) · [Fast mode](https://code.claude.com/docs/en/fast-mode)
- [Playwright CLI](https://playwright.dev/docs/test-cli) · [Playwright web server](https://playwright.dev/docs/test-webserver) · [Playwright auth](https://playwright.dev/docs/auth)
- [Vitest CLI](https://vitest.dev/guide/cli) · [dotnet test filters](https://learn.microsoft.com/en-us/dotnet/core/testing/selective-unit-tests)
- [Next.js Turbopack file-system cache](https://nextjs.org/docs/app/api-reference/config/next-config-js/turbopackFileSystemCache) · [Next.js with Playwright](https://nextjs.org/docs/app/guides/testing/playwright)
