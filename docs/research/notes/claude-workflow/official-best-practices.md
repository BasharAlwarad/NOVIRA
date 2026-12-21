# Anthropic's official Claude Code best practices (workflow redesign input)

**Researched:** 2026-12-21

All pages are official Anthropic docs at code.claude.com/docs/en/. Pages show no publication date; they reference Claude Code versions up to about v2.1.353 and models Opus 5.5 / Sonnet 5.5 / Haiku 5.5 / Fable 5.2, so they are current as of fetch (2026-12-21). Not seen: anthropic.com/engineering posts and the GitHub changelog (not fetched).

## Findings

### Core philosophy
- Defaults are good; setup matters only for what Claude "can't see". Failure modes: missing info, no way to check its work, rules that must never be broken, or too much time/tokens/prompts. — [Best practices](https://code.claude.com/docs/en/best-practices) (official)
- Instructions are either non-deterministic (prompt, CLAUDE.md, skills) or deterministic (hooks, deny rules, managed settings, tests, CI). "If you keep adding emphasis to a CLAUDE.md line and Claude still misses it, that's a sign the line belongs in a hook." Conversely, delete hooks that are only preferences. — [Best practices](https://code.claude.com/docs/en/best-practices) (official)
- Keep the enforced set small; "If you ever find yourself at forty of them, most are probably preferences." — [Best practices](https://code.claude.com/docs/en/best-practices) (official)

### CLAUDE.md, imports, rules, memory
- Write down only what Claude can't find by reading the repo (test: could it find this? would it actually look? if both yes, leave it out). Good content: exact test/typecheck/lint commands, misleading code areas, decisions not in the repo, anything corrected twice. — [Best practices](https://code.claude.com/docs/en/best-practices) (official)
- Target under 200 lines per CLAUDE.md; longer files cost context and reduce adherence. Imports (`@path`, max depth 4) organize a file but do NOT reduce context cost. — [Memory](https://code.claude.com/docs/en/memory) (official)
- Path-scoped rules: `.claude/rules/*.md` with `paths:` frontmatter load only when Claude reads/edits a matching file (not for changes made via shell `sed -i`). Only `paths` is read from rule frontmatter. — [Memory](https://code.claude.com/docs/en/memory), [Best practices](https://code.claude.com/docs/en/best-practices) (official)
- Multi-step procedures and part-of-codebase content belong in skills or path-scoped rules, not CLAUDE.md. — [Memory](https://code.claude.com/docs/en/memory) (official)
- "Describe your architecture and file layout in CLAUDE.md" is listed under "What you can stop doing": Claude reads the repo itself. — [Best practices](https://code.claude.com/docs/en/best-practices) (official)
- Tools: `/init` (starting version, then mostly remove lines), `/doctor` (suggests cuts), `/doctor prompt-audit` (flags outdated, dead-path or contradictory instructions). `CLAUDE.local.md` for personal preferences. — [Best practices](https://code.claude.com/docs/en/best-practices) (official)
- Auto memory: loads up to first 200 lines or 25KB of MEMORY.md; Claude skips anything derivable from code or already in CLAUDE.md. — [Memory](https://code.claude.com/docs/en/memory) (official)
- Custom compaction instructions can go in CLAUDE.md under a "Compact instructions" heading. — [Costs](https://code.claude.com/docs/en/costs) (official)

### Skills, commands
- Skill = `.claude/skills/<name>/SKILL.md`; only name+description sit in context every session, body loads when invoked; body then stays in context ("every line is a recurring token cost"). Keep SKILL.md under 500 lines; move reference material to side files. Description + when_to_use truncated at 1,536 chars. — [Skills](https://code.claude.com/docs/en/skills) (official)
- `disable-model-invocation: true` for side-effect workflows (release, deploy) so only the user can trigger. `context: fork` runs a skill in a subagent (no conversation history). `allowed-tools`, `model`, `effort`, `paths` frontmatter also supported. — [Skills](https://code.claude.com/docs/en/skills), [Best practices](https://code.claude.com/docs/en/best-practices) (official)
- Custom commands are merged into skills; `.claude/commands/` files still work. — [Skills](https://code.claude.com/docs/en/skills) (official)
- Bundled skills: `/verify` (build and run the app to confirm a change works, beyond tests/typecheck), `/run`, `/code-review`, `/batch`, `/simplify`, `/doctor`, `/debug`, `/loop`; `/skill-doctor` reports which skills cost the most or are unused. — [Skills](https://code.claude.com/docs/en/skills), [Code review local](https://code.claude.com/docs/en/code-review-local) (official)
- Move specialised instructions from CLAUDE.md to skills to keep base context small. — [Costs](https://code.claude.com/docs/en/costs) (official)

### Subagents
- Use for: parallel independent work, keeping verbose output (full test runs, wide searches) out of main context, a fresh reviewer who hasn't seen the code being written, tool-restricted agents. Cost: every subagent sends its own requests against the same usage; a fresh subagent can be slower than doing it inline; same model so "not a smarter answer". — [Best practices](https://code.claude.com/docs/en/best-practices) (official)
- "Delegate to a subagent for a better answer" and "use subagents to protect your context window" are listed as outdated advice. — [Best practices](https://code.claude.com/docs/en/best-practices) (official)
- Built-ins: Explore, Plan, general-purpose. Custom agents in `.claude/agents/` with `tools:` allowlist (enforced by harness) and `model:` (e.g. haiku for simple jobs). Spawned subagents run in the background by default. `isolation: worktree` available. — [Subagents](https://code.claude.com/docs/en/sub-agents) (official)
- Main conversation is better for frequent back-and-forth, quick targeted changes, or when latency matters. — [Subagents](https://code.claude.com/docs/en/sub-agents) (official)

### Permission modes
- Modes: default/manual, acceptEdits, plan, auto, bypassPermissions (+ dontAsk for CI). — [Permission modes](https://code.claude.com/docs/en/permission-modes) (official)
- Auto mode: classifier reviews each action; blocks force pushes, prod deploys, `curl | bash`, sensitive data exfiltration. It is the starting mode for interactive terminal and VS Code sessions from v2.1.283; requires Opus 4.6+/Sonnet 4.6+/Haiku 5.5; pauses to prompting after 3 consecutive or 20 total blocks. Anthropic: "Auto mode reduces permission prompts but does not guarantee safety." Broad allow rules like `Bash(*)` are dropped on entering auto. — [Permission modes](https://code.claude.com/docs/en/permission-modes), [Best practices](https://code.claude.com/docs/en/best-practices) (official)
- Manual mode downside: "after the tenth prompt you start approving without reading, and nothing moves while you're away." — [Best practices](https://code.claude.com/docs/en/best-practices) (official)
- `deny` rules hold in every mode; "never" rules belong in deny rules or hooks, not CLAUDE.md or chat ("don't push until I've reviewed" can be lost on compaction). Project settings can't set auto/bypass as starting mode; `autoMode` config must live in `~/.claude/settings.json`; keep `"$defaults"` in lists. — [Best practices](https://code.claude.com/docs/en/best-practices), [Permission modes](https://code.claude.com/docs/en/permission-modes) (official)
- `/fewer-permission-prompts` scans transcripts and adds read-only commands to an allowlist; `/auto-mode-setup` drafts auto-mode environment entries. — [Best practices](https://code.claude.com/docs/en/best-practices) (official)
- acceptEdits: edits plus mkdir/touch/rm/mv/cp/sed in working dir; recommended for "iterating on code you'll review with git diff". Plan mode: reads only, edits blocked until plan approved; enter via Shift+Tab or `/plan`. — [Permission modes](https://code.claude.com/docs/en/permission-modes) (official)

### Task loops and verification
- Biggest lever: give Claude a pass/fail check (tests, build exit code, linter, screenshot vs mockup); ask for evidence (command + output). Strictness ladder: prompt, `/goal <condition>`, `Stop` hook (exit 2 sends Claude back; example `tsc --noEmit 1>&2 || exit 2`; capped at 8 consecutive blocks), independent `/code-review`. — [Best practices](https://code.claude.com/docs/en/best-practices) (official)
- Specific prompts (name file, symptom, definition of fixed). For unclear work: "Interview me until you could write the spec, then write it to SPEC.md", then build in a fresh session. — [Best practices](https://code.claude.com/docs/en/best-practices) (official)
- Review against a spec with a subagent; keep "skip style" or reviewers over-find. — [Best practices](https://code.claude.com/docs/en/best-practices) (official)
- Plan mode for complex tasks to avoid expensive rework. — [Costs](https://code.claude.com/docs/en/costs) (official)
- Steering: Esc at the first drift; `/rewind` (or Esc Esc) restores code and conversation (only files edited via Claude's file tools, not Bash changes); after two failed corrections run `/clear` and write a better prompt. `/btw` for side questions; `/rename` + `claude --resume name`. — [Best practices](https://code.claude.com/docs/en/best-practices) (official)
- Hooks for rules with zero exceptions, e.g. PostToolUse formatter, PreToolUse blocking protected paths. PostToolUse lint on edit (already in NOVIRA) matches the documented pattern. — [Best practices](https://code.claude.com/docs/en/best-practices) (official)
- Outdated advice (per Anthropic): ALL CAPS emphasis, "think hard", "keep going", managing context window aggressively (1M window + auto-compaction). `/clear` between tasks is still worth it. — [Best practices](https://code.claude.com/docs/en/best-practices) (official)

### Parallel and unattended work
- `claude -w <name>` / `--worktree` starts a session in its own git worktree; `.worktreeinclude` copies gitignored files (.env); keep install command in CLAUDE.md. — [Best practices](https://code.claude.com/docs/en/best-practices), [Common workflows](https://code.claude.com/docs/en/common-workflows) (official)
- `/batch <change>` splits a big mechanical change into 5-30 units, each in its own worktree, opening a PR each; `claude agents` (research preview) is a one-screen view of background sessions. A second session as independent reviewer is documented. — [Best practices](https://code.claude.com/docs/en/best-practices) (official)
- Headless: `claude -p "..."`; `--bare` recommended for scripts (skips hooks, CLAUDE.md, MCP; needs ANTHROPIC_API_KEY); `--allowedTools`, `--permission-mode dontAsk|auto|acceptEdits`, `--output-format json` (includes `total_cost_usd`), `--max-turns`, `--max-budget-usd`; `claude -p` starts in manual mode from v2.1.302 unless a mode is set. — [Headless](https://code.claude.com/docs/en/headless), [Best practices](https://code.claude.com/docs/en/best-practices) (official)
- Five questions before leaving a run unattended: knows what done looks like; can check own work; what it may touch; what stops it; where the result goes and who signs off. — [Best practices](https://code.claude.com/docs/en/best-practices) (official)
- Scheduling: cloud scheduled tasks (`/schedule`, claude.ai/code/routines), desktop tasks, GitHub Actions, `/loop`. Protect `main` with a branch rule before unattended cloud tasks. — [Common workflows](https://code.claude.com/docs/en/common-workflows), [Best practices](https://code.claude.com/docs/en/best-practices) (official)
- GitHub Actions: `/install-github-app`; `@claude` mentions in issues/PRs; automation mode via `prompt` (including skill invocation); needs repo secret (API key or `claude setup-token` OAuth). Cost controls: specific requests, concise CLAUDE.md, `--max-turns`, workflow timeouts, concurrency limits. Managed "Code Review" service reviews every PR without a workflow file. — [GitHub Actions](https://code.claude.com/docs/en/github-actions) (official)
- `/code-review` (alias `/review`) runs in a fresh background subagent; flags `--fix`, `--comment`; follows CLAUDE.md and root `REVIEW.md`; effort `low` = fewer false positives; `/code-review ultra` = cloud ultrareview (needs claude.ai login). Counts against plan usage. — [Code review (local)](https://code.claude.com/docs/en/code-review-local) (official)

### Speed, model, effort, cost
- Default: Opus 5.5 at medium effort. Effort is the main thinking control: `low` for fast back-and-forth/brainstorm/renames; `high`/`xhigh` for subtle bugs, flaky tests, schema changes; `max` only for hard unattended problems (tends to overthink); `ultrathink` in a prompt for one turn. Sonnet costs less on routine work; Haiku for simple subagents. — [Best practices](https://code.claude.com/docs/en/best-practices), [Costs](https://code.claude.com/docs/en/costs) (official)
- Fast mode (`/fast`): same model up to 2.5x faster at higher per-token cost; Opus 5.5 $8/$40 per MTok, Fable 5.2 $16/$80 (seen 2026-12-21). On subscriptions it bills from usage credits only, not plan limits. Best for interactive iteration/live debugging; standard for long autonomous runs. Enable at session start for cache efficiency. Combinable with lower effort. — [Fast mode](https://code.claude.com/docs/en/fast-mode) (official)
- Cost habits: `/clear` between unrelated tasks; targeted `/compact focus...`; `/usage` shows breakdown by skill/subagent/MCP and recommendations; prefer CLI tools (gh) over MCP; disable unused MCP servers; hooks to trim verbose output (e.g. tail 100 lines of tests). Prompt cache ~1 hour on subscription, 5 min on API key; first message after idle re-processes full context. — [Costs](https://code.claude.com/docs/en/costs), [Best practices](https://code.claude.com/docs/en/best-practices) (official)
- Reference figure: enterprise average about $13 per developer per active day (seen 2026-12-21). — [Costs](https://code.claude.com/docs/en/costs) (official)
- Agent teams ~7x tokens of a standard session when teammates run in plan mode; disabled by default. — [Costs](https://code.claude.com/docs/en/costs) (official)

## Unconfirmed / gaps
- anthropic.com/engineering posts (e.g. "Claude Code best practices") and the GitHub changelog were not fetched; the docs pages above supersede them but no blog post date/version was checked.
- Pages show no publication date, only version numbers in text.
- Skills page last ~10KB and sub-agents last ~14KB not read (WebFetch truncation).
- Fable 5.2 / "Claude Ship" / `/goal` / `claude agents` details were only skimmed; `claude agents` is described as research preview.
- No Anthropic claim found on how much time approval-gating costs; the "tenth prompt" statement is qualitative.
- Pages of Code Review managed service (code-review.md), workflows.md, large-codebases.md not read.

## Sources
- [Best practices for Claude Code](https://code.claude.com/docs/en/best-practices)
- [How Claude remembers your project (memory)](https://code.claude.com/docs/en/memory)
- [Choose a permission mode](https://code.claude.com/docs/en/permission-modes)
- [Manage costs effectively](https://code.claude.com/docs/en/costs)
- [Common workflows](https://code.claude.com/docs/en/common-workflows)
- [Subagents](https://code.claude.com/docs/en/sub-agents)
- [Skills](https://code.claude.com/docs/en/skills)
- [Fast mode](https://code.claude.com/docs/en/fast-mode)
- [Run Claude Code programmatically (headless)](https://code.claude.com/docs/en/headless)
- [GitHub Actions](https://code.claude.com/docs/en/github-actions)
- [Review locally with /code-review](https://code.claude.com/docs/en/code-review-local)
