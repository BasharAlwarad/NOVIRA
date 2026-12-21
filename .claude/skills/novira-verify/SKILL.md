---
name: novira-verify
description: Use before saying a NOVIRA change works, is fixed or done, and when deciding how much to test a change. Covers the check levels by change type, the warm test servers (scripts/verify.sh), running only the affected tests, CI as the full run, test data cleanup, when a paid AI call is allowed, and Playwright gotchas in this codebase.
---

# NOVIRA verification (sized to the change)

Rule: never claim "works/fixed/done" from reading code. Run the changed code, at the level the change needs, and report what you saw (status codes, test names, rendered content). If something couldn't be checked, say so.

## 1. Levels (`docs/process/Workflow-Upgrade-Plan.md` §3.2)

| Change | Check locally before commit |
|---|---|
| Docs, copy, styles | ESLint hook + `tsc`; a screenshot if visible |
| Frontend logic | `npx vitest related <changed files> --run`, `npx tsc --noEmit` |
| Backend logic | `dotnet test -c Release --filter "FullyQualifiedName~<Area>"` (in `tests/Novira.Backend.Tests`), with a new or adjusted test |
| API / proxy route | the above + the area's API tests + one curl on the warm servers |
| A user journey | the above + only the affected spec: `npx playwright test e2e/<area>.spec.ts` (`--grep`, `--project=desktop`, `--last-failed`) |
| Cross-cutting: config, headers, middleware, auth, payments, schema, shared fixtures | full suites: `npm test`, `dotnet test -c Release`, `npx playwright test` |

CI (`.github/workflows/ci.yml`) runs everything on every push. After pushing, check the run (`gh run list --branch dev -L 1`, `gh run watch`); a red run is the next task.

A new test should fail without the fix: break the rule once, see it fail, restore.

## 2. Warm test servers

`scripts/verify.sh up` starts backend :5081 (local test database, stand-ins for email/Blob/Stripe/AI, e2e keys) and frontend :3001 (`next dev`, hot reload, `.next-verify`). It reuses what is running. After backend code changes: `scripts/verify.sh backend`. Stop: `scripts/verify.sh down`. Logs in `.verify/`. Playwright reuses these servers.

- Never start, stop or build over the founder's :3000/:5080 (`.claude/hooks/guard-commands.mjs` blocks stopping them). When finishing a turn, a Stop hook runs `tsc`/`vitest related`/the backend build on the files edited with Edit/Write; edits made through the shell aren't seen, so check those yourself.
- Sign-in codes: `GET /dev/fake-email?to=` or `/admin/dev-links`. Admin key: `e2e-admin-key-not-a-secret`.
- Seeded personas (`scripts/test-backend.sh seed`): use, never delete.

## 3. Test data

Create `e2e-…@example.com` / `it-…@example.com` users and `[test]` listings only; delete them afterwards (`POST /dev/test-data/cleanup {userIds, opportunityIds}`; the e2e and API fixtures do it). Confirm: `GET /admin/users` has no `e2e-`/`it-` emails. Throwaway scripts go in `frontend/verify/` (gitignored) and are deleted afterwards.

## 4. Paid AI calls

Stand-ins answer every AI call on the test servers. A real paid call (`scripts/test-backend.sh --real`) only when the AI call itself changed (prompt, schema, model), and only after the founder says yes. Say when one was made.

## 5. Gotchas

- Tailwind `uppercase` changes `innerText()`: match case-insensitively or on structure.
- Visiting `/ar` makes the site remember Arabic; clear cookies for English pages.
- A first visit on `next dev` compiles the page; `verify.sh up` warms the main pages. A single flaky failure: rerun with `--last-failed` before chasing it.
- Vitest "failed to find the current suite" (or `reading 'config'` in `describe`) = the run started from a lowercase drive (`c:\...`); Vite then loads `vitest` twice. Start from `C:` (Git Bash `cd /c/...` does). Not flaky, not a test bug.
