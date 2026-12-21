# Fast verification loop for Next.js 16 + ASP.NET Core .NET 9 + Postgres

**Researched:** 2026-12-21

## Findings

### Playwright
- `--only-changed [ref]` runs only test files changed between HEAD and ref; git only. It selects changed test files, not tests affected by source changes (inference from the wording) — [Playwright CLI](https://playwright.dev/docs/test-cli) (official)
- `--last-failed` re-runs only the failures; `--shard=x/y`; `--project` accepts a list with `*` wildcard; `--grep` is a regex filter (tags work by putting a tag such as `@smoke` in the title and grepping; the CLI page doesn't mention tags) — [Playwright CLI](https://playwright.dev/docs/test-cli) (official)
- `webServer.reuseExistingServer: true` reuses a server already on the port/url, else starts `command`; false errors if the port is taken. Docs suggest `!process.env.CI`. — [Playwright webServer](https://playwright.dev/docs/test-webserver) (official)
- Auth: a `setup` project signs in once and saves `storageState`; other projects use `dependencies: ['setup']` and start authenticated. If the app has a login API, setup can authenticate through `request` with no browser. State can expire; UI mode does not run setup by default; sessionStorage is not saved. — [Playwright auth](https://playwright.dev/docs/auth) (official)
- Sharding splits across machines/jobs; local parallelism already uses all cores by default; `fullyParallel: true` balances shards per test. Useful in CI, little local gain. — [Playwright sharding](https://playwright.dev/docs/test-sharding) (official)
- Next.js docs recommend running Playwright against production code (`build` + `start`) to resemble real behaviour, and say `webServer` can instead start the dev server. So `next dev` is a documented option for fast loops; final gate should be a production build. — [Next.js Playwright guide](https://nextjs.org/docs/app/guides/testing/playwright) (official, lastUpdated 2026-12-02)

### Vitest
- `vitest` = `vitest watch` (alias `vitest dev`); in CI/non-interactive it falls back to a single run; `--run` disables watch. — [Vitest CLI](https://vitest.dev/guide/cli) (official)
- `vitest related <files>` runs tests covering the listed source files (static imports only, not dynamic `import()`); `vitest run --changed` runs tests affected by git-changed files. `related` cannot be combined with `--changed`. — [Vitest CLI](https://vitest.dev/guide/cli) (official)

### .NET
- `dotnet test --filter` works for xUnit with `FullyQualifiedName`, `DisplayName`, and `Traits` (e.g. `Category=Fast`); operators `=`, `!=`, `~`, `!~`, `&`, `|`; a bare word is a contains-match on FullyQualifiedName. In PowerShell quote the whole filter. — [Run selected unit tests](https://learn.microsoft.com/en-us/dotnet/core/testing/selective-unit-tests) (official, updated 2026-11-06)
- `dotnet watch test` reruns tests on file change; default watched globs are `**/*.cs`, `*.csproj`, `**/*.resx`, `wwwroot/**`, `**/*.config`, `**/*.json`. Changes cause a rebuild (not hot reload) for tests. — [dotnet watch tutorial](https://learn.microsoft.com/en-us/aspnet/core/tutorials/dotnet-watch) (official, updated 2026-12-02)
- Respawn resets a DB by deleting data (FK-ordered, computed once at `CreateAsync`), not by transaction rollback; Postgres supported via an open `NpgsqlConnection` passed to `ResetAsync`. — [Respawn README](https://github.com/jbogard/Respawn) (official repo)
- Testcontainers Postgres module: shared class fixture in xUnit; default `postgres` user/db on 5432. Container reuse is not covered on that page (unconfirmed). — [Testcontainers .NET Postgres](https://dotnet.testcontainers.org/modules/postgres/) (official)
- Integration-test page for WebApplicationFactory/fixture sharing was fetched but too large to digest; sharing-factory-via-fixture guidance is *unconfirmed* here. — [Integration tests in ASP.NET Core](https://learn.microsoft.com/en-us/aspnet/core/test/integration-tests)

### Next.js speed
- Turbopack filesystem cache: on by default for `next dev` since 16.1 and for `next build` since 16.3. Dev cache in `.next/dev/cache/turbopack`, build cache in `.next/cache/turbopack`. Builds are only faster if `.next/cache` survives between builds (same working dir; a fresh/cleaned distDir loses it). — [turbopackFileSystemCache](https://nextjs.org/docs/app/api-reference/config/next-config-js/turbopackFileSystemCache) (official, lastUpdated 2026-12-07)
  - Implication (inference): the current setup of building into a separate dist dir is fast only if that dir is kept and reused, not wiped each time. Check installed Next version is >= 16.3 for the build cache default.
  - Related doc for git worktrees: `turbopackSeedCacheFromWorktree` (page linked, not read).
- `distDir`: Next.js owns and may delete its contents; must be inside the app/workspace; cannot be `public`/`static`. — [distDir](https://nextjs.org/docs/app/api-reference/config/next-config-js/distDir) (official)
- Since Next 16, `next dev` writes to `.next/dev` instead of `.next`, so dev and build can run concurrently; 16.2 added a lock file (PID, port, URL) acquired on `distDir` for `next dev` and `next build`; a second `next dev` in the same distDir errors. A second dev server with a different `distDir` and port is therefore expected to work, and the repo already uses `NOVIRA_VERIFY_DIST_DIR`. An official statement that this is supported was not found. — [search summary citing Next 16.2 lockfile](https://app.unpkg.com/next@16.4.5/files/dist/esm/build/lockfile.js), [Agility CMS blog](https://agilitycms.com/blog/nextjs-dev-server-crash-ai-agent-fix) (secondary; lockfile.js itself not opened)
- `isolatedDevBuild` doc URL returned 404 — unconfirmed.

### Risk-based policy (recommendation, not a sourced fact)
Built from the above tooling; no source defines a policy.
| Change type | Minimum verification |
|---|---|
| Pure logic (`assessment-verdict`, `eligibility-check`, pricing) | `vitest related <file>` or `--changed`; `tsc --noEmit` |
| Component/copy tweak | Vitest component test + one Playwright spec against warm `next dev` |
| Backend service/endpoint | `dotnet test --filter` for the class; one real HTTP call |
| Next.js route handler/proxy, auth, payments | targeted Playwright project/tag against dev; full suite once before commit |
| Config, middleware, headers, i18n routing, `next.config` | production build + full Playwright (build-only behaviour) |
Full build + full suites become a pre-push/CI gate, not a per-edit step.

## Unconfirmed / gaps
- Tag syntax (`{ tag: '@x' }`) and `--only-changed` semantics for source changes: not on the pages read.
- Whether Vitest `--changed` works in watch mode: not stated on the CLI page.
- Official statement that two `next dev` instances with different `distDir`/port are supported: not found.
- WebApplicationFactory sharing and Testcontainers reuse specifics.
- Whether `next dev` is a reliable stand-in for production for this app (proxy, headers, cookies): untested; needs a trial.
- No Playwright startup/run times measured on this repo.

## Sources
- [Playwright CLI](https://playwright.dev/docs/test-cli)
- [Playwright webServer](https://playwright.dev/docs/test-webserver)
- [Playwright auth](https://playwright.dev/docs/auth)
- [Playwright sharding](https://playwright.dev/docs/test-sharding)
- [Next.js Playwright guide](https://nextjs.org/docs/app/guides/testing/playwright)
- [Vitest CLI](https://vitest.dev/guide/cli)
- [Run selected unit tests (.NET)](https://learn.microsoft.com/en-us/dotnet/core/testing/selective-unit-tests)
- [dotnet watch tutorial](https://learn.microsoft.com/en-us/aspnet/core/tutorials/dotnet-watch)
- [Integration tests in ASP.NET Core](https://learn.microsoft.com/en-us/aspnet/core/test/integration-tests)
- [Respawn](https://github.com/jbogard/Respawn)
- [Testcontainers Postgres](https://dotnet.testcontainers.org/modules/postgres/)
- [turbopackFileSystemCache](https://nextjs.org/docs/app/api-reference/config/next-config-js/turbopackFileSystemCache)
- [turbopack config](https://nextjs.org/docs/app/api-reference/config/next-config-js/turbopack)
- [distDir](https://nextjs.org/docs/app/api-reference/config/next-config-js/distDir)
- [Agility CMS blog on next dev lock](https://agilitycms.com/blog/nextjs-dev-server-crash-ai-agent-fix)
