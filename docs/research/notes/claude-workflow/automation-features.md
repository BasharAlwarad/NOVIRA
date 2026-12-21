# Claude Code automation features that cut human-wait and repetition

**Researched:** 2026-12-21

All from official docs (code.claude.com/docs), fetched 2026-12-21, except the Playwright line.

## Findings

### Hooks — https://code.claude.com/docs/en/hooks (official)
- Config nests event -> matcher group -> handler, in `~/.claude/settings.json`, `.claude/settings.json`, `.claude/settings.local.json`, managed policy, plugin `hooks/hooks.json`, or skill/subagent frontmatter:
```json
{ "hooks": { "PreToolUse": [ { "matcher": "Bash", "hooks": [
  { "type": "command", "if": "Bash(rm *)", "command": "${CLAUDE_PROJECT_DIR}/.claude/hooks/block-rm.sh", "timeout": 30 } ] } ] } }
```
- Matcher: plain letters / `|` = exact tool names (`Edit|Write`); other chars = regex (`mcp__memory__.*`). `if` field uses permission-rule syntax (`Bash(git *)`, `Edit(*.ts)`), tool events only.
- Handler types: `command` (JSON on stdin; shell form, or exec form with `args`), `http`, `mcp_tool`, `prompt` (single-turn LLM check, e.g. `{"type":"prompt","prompt":"Is this safe? $ARGUMENTS","model":"haiku"}`), `agent` (experimental; subagent with Read/Grep/Glob verifies, e.g. "Verify the tests pass for $ARGUMENTS").
- Events and blocking (exit code 2 blocks where "can block"): can block = UserPromptSubmit, UserPromptExpansion, PreToolUse, PostToolBatch, SubagentStop, Stop, TaskCreated, TaskCompleted, TeammateIdle, ConfigChange, PreCompact, PreModelSwitch, Elicitation, WorktreeCreate/Remove. Cannot block = SessionStart, Setup, PermissionRequest, PermissionDenied, PostToolUse, PostToolUseFailure, SubagentStart, StopFailure, PostCompact, Notification, SessionEnd, FileChanged, CwdChanged and others.
- Inject context: `additionalContext` (cap 10,000 chars) on SessionStart, UserPromptSubmit, PreToolUse, PostToolUse, SubagentStart and more. Plain stdout on exit 0 is added as context for UserPromptSubmit/SessionStart. Docs advise factual wording, not imperative system-style text.
- PreToolUse deny:
```bash
COMMAND=$(jq -r '.tool_input.command')
if echo "$COMMAND" | grep -q 'rm -rf'; then
  jq -n '{hookSpecificOutput:{hookEventName:"PreToolUse",permissionDecision:"deny",permissionDecisionReason:"Destructive command blocked by hook"}}'
else exit 0; fi
```
- Stop / PostToolUse "keep working": `{ "decision": "block", "reason": "Tests are failing. Fix them before stopping." }`. Any event: `{ "continue": false, "stopReason": "..." }`.
- Other exit codes = non-blocking error; `"onFailure": "block"` makes them blocking. `"disableAllHooks": true` turns hooks off.
- `@file` references don't trigger PreToolUse hooks (no tool call) — https://code.claude.com/docs/en/common-workflows
- Page was truncated at ~100k of 307k chars; per-event JSON details for later sections unread.

### Permissions and modes — https://code.claude.com/docs/en/permissions , https://code.claude.com/docs/en/permission-modes (official)
- Rules evaluated deny, then ask, then allow; first match wins; an allow can't carve an exception from a deny.
- Syntax: `Bash(npm run *)` matches `npm run build`; space before trailing `*` matters (`Bash(ls *)` doesn't match `lsof`). Compound commands (`&&`, `;`, `|`) need every subcommand allowed; deny/ask match any subcommand. Wrappers `timeout`, `time`, `nice`, `nohup`, `stdbuf` are stripped; `npx`, `docker exec` etc. are not. `Bash(curl *)` doesn't match `/usr/bin/curl` or `sh -c '...'` (so argument/path-based deny is bypassable; docs recommend more than a prefix rule for hard guarantees).
- Snippet: `{"permissions":{"allow":["Bash(npm run *)","Bash(git commit *)"],"deny":["Bash(git push *)"]}}`
- Modes: `default`/manual, `acceptEdits` (auto-approves edits plus mkdir, touch, rm, rmdir, mv, cp, sed in working dir; still prompts for .git/.claude and other Bash), `plan`, `auto`, `dontAsk` (only pre-approved tools; CI), `bypassPermissions` (isolated containers/VMs only; deny rules still apply).
- Auto mode: a classifier reviews actions instead of the human. From Claude Code v2.1.283 it is the built-in starting mode for interactive terminal and VS Code sessions. Needs Opus 4.6+, Sonnet 4.6+, Haiku 5.5 or a Fable model; all plans; admins can disable (`permissions.disableAutoMode`). `claude -p` starts in Manual (v2.1.302+) so pass `--permission-mode auto`. Blocked by default: curl|bash, production deploys/migrations, force push, `git reset --hard`, `git clean -fd`, sending sensitive data out, merging a PR no human approved. Allowed by default: local file ops, installing from lockfiles, read-only HTTP, pushing to branches of the current repo (deploy-like names such as production/gh-pages judged separately). Stated boundaries like "don't push" are block signals, but docs say use `permissions.deny` for hard guarantees (context can be lost in compaction). More: https://code.claude.com/docs/en/auto-mode-config.md (not fetched).
- `permissions.defaultMode`: `"auto"` and `"bypassPermissions"` set in project `.claude/settings*.json` do NOT take effect; set in `~/.claude/settings.json` or use `--permission-mode`.
- Safe pre-approval pattern: allow `Bash(git commit *)`, `Bash(npm test *)`, `Bash(dotnet test *)`; deny `Bash(git push *)` (or leave push to ask) — per docs' own example above.

### Sandboxing — https://code.claude.com/docs/en/sandboxing (official)
- Off by default; enable with `/sandbox`. Runs on macOS, Linux, WSL2; on Windows use WSL2 (relevant: founder is on Windows 11). Docs say it is not a security boundary; hooks and local MCP servers run outside it; Read/Edit/Write tools aren't sandboxed (permissions govern them). Optional "auto-allow" sandbox mode approves most sandboxed Bash commands.

### Skills / custom commands — https://code.claude.com/docs/en/skills (official)
- `.claude/commands/*.md` still work; skills (`.claude/skills/<name>/SKILL.md`) are the merged model. Frontmatter: `description`, `disable-model-invocation: true` (user-only, for side effects), `user-invocable: false`, `allowed-tools: Bash(git add *) Bash(git commit *)` (pre-approves while skill active), `disallowed-tools`, `context: fork` + `agent: Explore`.
- Arguments: `$ARGUMENTS`, `$0 $1 $2`, `${CLAUDE_SKILL_DIR}`, `${CLAUDE_PROJECT_DIR}`. Example: `/fix-issue 123`.
- Dynamic injection: `` !`gh pr diff` `` runs before Claude sees the prompt; fenced ```! blocks for multi-line. Failed command aborts the skill (append `|| true`).
- Keep SKILL.md under 500 lines.

### Subagents — https://code.claude.com/docs/en/sub-agents (official)
- `.claude/agents/<name>.md`, frontmatter: `name`, `description` (required); `tools`, `disallowedTools`, `model` (`sonnet|opus|haiku|fable|inherit|full ID`), `permissionMode`, `maxTurns`, `skills`, `mcpServers`, `hooks`, `memory`, `background`, `isolation: worktree`, `effort`. Unknown fields silently ignored.
```markdown
---
name: code-reviewer
description: Reviews code for quality and best practices
tools: Read, Glob, Grep
model: sonnet
---
You are a code reviewer...
```
- Subagent edits are not covered by `/rewind` (use git): https://code.claude.com/docs/en/checkpointing

### Headless / SDK — https://code.claude.com/docs/en/headless (official)
- `claude -p "..." --allowedTools "Bash,Read,Edit"`; `--output-format text|json|stream-json`; `--json-schema` gives `structured_output`; `--continue`/`--resume <id>`; `--max-budget-usd`; `--append-system-prompt`; JSON output includes `total_cost_usd`.
- `--bare` skips hooks, skills, subagents, MCP, CLAUDE.md for fast scripted calls; docs recommend it for CI that doesn't need hooks. Without `--bare`, `-p` runs the project's hooks and MCP servers even in an untrusted folder.
- Commit example: `claude -p "..." --allowedTools "Bash(git commit *)"`. Skills work in -p via `/skill-name`.
- `--permission-mode auto --permission-prompts none` (v2.1.259+) denies anything that would prompt — for unattended runs.
- Piped stdin cap 10MB.

### /goal, /loop, scheduling, Monitor — https://code.claude.com/docs/en/goal , https://code.claude.com/docs/en/scheduled-tasks (official)
- `/goal <condition>`: after each turn a small fast model checks the condition; if unmet Claude keeps going. Wrapper around a session-scoped prompt-based Stop hook. Example: `/goal all tests in test/auth pass and the lint step is clean`; add "or stop after 20 turns" to bound it. Evaluator only sees what's in the conversation. Works with `claude -p "/goal ..." --permission-mode auto`. Evaluator tokens billed extra. Not available if `disableAllHooks` is true.
- `/loop 5m check the deploy` (fixed), `/loop <prompt>` (Claude picks 1 min-1 h), bare `/loop` runs maintenance prompt or `.claude/loop.md`. Session-scoped, expires after 30 days, up to 50 tasks, only fires while session is idle and open. Monitor tool streams a background script's output lines to Claude instead of polling.
- Scheduling options: cloud routines (min 1 h, runs with machine off; https://code.claude.com/docs/en/routines.md), Desktop scheduled tasks (local files), GitHub Actions `schedule`, `/loop`.

### GitHub Action — https://code.claude.com/docs/en/github-actions (official)
- Setup: `/install-github-app` (github.com only) or manual: install Claude GitHub App, add secret `ANTHROPIC_API_KEY` or `CLAUDE_CODE_OAUTH_TOKEN` (from `claude setup-token`), copy `examples/claude.yml`.
```yaml
- uses: anthropics/claude-code-action@v1
  with:
    anthropic_api_key: ${{ secrets.ANTHROPIC_API_KEY }}
    prompt: "/code-review:code-review --comment ${{ github.repository }}/pull/${{ github.event.pull_request.number }}"
    claude_args: "--max-turns 5 --model claude-sonnet-5 --allowedTools ..."
```
- No `prompt` = responds to `@claude` mentions (needs write access); with `prompt` = automation mode. Plugins via `plugin_marketplaces` + `plugins`. Repo skills runnable by `/skill-name` after checkout. Commits made with default `GITHUB_TOKEN` don't trigger CI. Cost levers: `--max-turns`, timeouts, concurrency. Separate product "Code Review" needs no workflow file: https://code.claude.com/docs/en/code-review.md (not fetched).

### Worktrees, checkpoints — https://code.claude.com/docs/en/common-workflows , https://code.claude.com/docs/en/checkpointing (official)
- `claude --worktree feature-auth` = isolated checkout on its own branch; run another name in a second terminal for parallel sessions. Details: https://code.claude.com/docs/en/worktrees.md (not fetched).
- Checkpoint per prompt, last 100 kept; `/rewind` or Esc Esc restores code, conversation, or both. Does not track files changed only by Bash, and not most subagent edits; not a replacement for git.

### Playwright MCP — https://playwright.dev/mcp/clients/claude-code (official, Playwright project)
- `claude mcp add playwright npx @playwright/mcp@latest`; available next session. Scope flags (`--scope project` writes `.mcp.json`) from secondary source https://www.builder.io/blog/playwright-mcp-server-claude-code (secondary). Note the repo already uses Playwright tests and a `novira-verify` skill.

## Unconfirmed / gaps
- Hooks page read only first third; exact JSON for SubagentStop/PreCompact/SessionStart unverified beyond the table. Hooks-guide page (https://code.claude.com/docs/en/hooks-guide.md) not fetched, so no official auto-format/"tests before Stop" recipes seen; the Stop-block JSON above is from the hooks reference.
- Auto mode details page (auto-mode-config), plugins docs, MCP docs, routines, worktrees, sandbox-setup (Windows non-WSL options), code-review pages not fetched.
- Claude Code version of founder's install not checked (auto mode needs v2.1.283+ and a supported model).
- Whether auto mode's classifier treats `git push` to `dev` as allowed in this repo: docs say pushing to current-repo branches is allowed by default; untested.
- Plans/pricing for cloud routines and Code Review not checked.

## Sources
- https://code.claude.com/docs/en/hooks
- https://code.claude.com/docs/en/permissions
- https://code.claude.com/docs/en/permission-modes
- https://code.claude.com/docs/en/sandboxing
- https://code.claude.com/docs/en/skills
- https://code.claude.com/docs/en/sub-agents
- https://code.claude.com/docs/en/headless
- https://code.claude.com/docs/en/goal
- https://code.claude.com/docs/en/scheduled-tasks
- https://code.claude.com/docs/en/github-actions
- https://code.claude.com/docs/en/common-workflows
- https://code.claude.com/docs/en/checkpointing
- https://playwright.dev/mcp/clients/claude-code
- https://www.builder.io/blog/playwright-mcp-server-claude-code (secondary)
