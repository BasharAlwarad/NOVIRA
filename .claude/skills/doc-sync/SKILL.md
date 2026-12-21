---
name: doc-sync
description: Bring NOVIRA's docs in line with the work done since the last commit (or a given commit range) — build records, decision log, plan status, studies, index — and keep CLAUDE.md short. Run by the founder as /doc-sync, before a release or when docs drift.
disable-model-invocation: true
argument-hint: "[commit range, e.g. HEAD~3..HEAD — default: uncommitted changes]"
---

# /doc-sync

Update the documentation to match what was actually built or decided. **Don't commit**; show the founder what changed.

Since 2026-12-21 Claude keeps docs light per change (`CLAUDE.md` "How we work" 7), so this command is for before a release or when docs have drifted: it catches what the per-change lines missed, and prunes. Shorten over-long records you pass, don't add to them.

## 1. Collect what changed

- Code and doc changes: `git status --short` and `git diff --stat` (or `git log --stat $ARGUMENTS` if a range was given). Ignore `frontend/src/lib/account-events.ts`.
- Decisions: what the founder approved, chose or rejected in this conversation since the last commit.
- Verification: what was really verified live, and what wasn't (say so plainly).

## 2. Update the right place (one home per fact)

| What | Where |
|---|---|
| A feature built or changed | A short dated section (`## <Feature> (built YYYY-MM-DD)`) in the matching `docs/engineering/architecture/*.md` file: what it does, key files, decisions, known limits, one line on how it was checked. A bug fix: one dated line under its feature, or nothing if the commit message covers it. Add new sections to the list in `docs/engineering/architecture/README.md`. New feature area → new file there |
| A founder decision | One line in `docs/decisions.md`, right group, `YYYY-MM-DD — decision — doc §section`. Mark an older line it replaces *(superseded YYYY-MM-DD)* |
| An MVP plan item done or changed | `docs/product/MVP-Launch-Plan.md`: mark the item done (date) or adjust it; add new known gaps there |
| A study's status changed | That study's **Status** line |
| A new doc | A row in `docs/README.md` (and in `CLAUDE.md`'s short table only if it's needed often) |
| A new standing rule, open deployment blocker, command or gotcha | `CLAUDE.md` (cross-cutting) or `.claude/rules/frontend.md` / `backend.md` (stack-specific) |
| Test personas or fixtures changed | `docs/engineering/Testing.md` |

Don't write build history into `CLAUDE.md`, and don't repeat the same facts in several docs: link instead.

## 3. Check

- `CLAUDE.md` stays under 150 lines (`wc -l CLAUDE.md`); if not, move the excess to the right doc.
- Every `docs/…` path you wrote exists: `git grep -ohP "docs/[\w\-/ ]+?\.md" | sort -u | while read p; do [ -e "$p" ] || echo "MISSING: $p"; done` (ignore `docs/en/…`, which are URLs).
- Wording: plain English, dates absolute (no "today", "yesterday").

## 4. Report

List each file changed with one line on what was added, then ask whether to commit.
