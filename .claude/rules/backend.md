---
paths:
  - "backend/**"
  - "tests/**"
---

# Backend rules (ASP.NET Core, .NET 9)

Loaded only when working on backend or test files. Full background: `docs/engineering/architecture/conventions.md`.

## Structure
- Minimal API, no MVC controllers. `Program.cs` is the composition root (DI, middleware, the inline `POST /leads`). Route groups live in `Endpoints/*.cs` as `Map…Endpoints()` extension methods, each called once from `Program.cs`. Business logic goes in `Services/`, entities in `Models/`.
- Auth: user endpoints use `SessionAuthFilter`; admin endpoints use `AdminAuthFilter` (`X-Admin-Key`). Dev-only routes are registered inside `if (app.Environment.IsDevelopment())`, so they don't exist in production.
- Error responses the frontend shows must be `{ message }` JSON (`Results.Json(new { message = … }, statusCode: …)`), not `Results.Problem()` — the frontend reads `body.message`.
- Automatic user messages: wording only in `Services/MessageTemplates.cs`; when/what is decided in `docs/engineering/studies/Automated-Messages-Study.md`.

## Database (EF Core + Npgsql)
- FKs to `Users` are configured with the Fluent API, without navigation properties. History records (`CvRequest`, `MatchActivity` → `Opportunity`) use `DeleteBehavior.Restrict`.
- Enums are stored as ints: **only append** new members, never insert or reorder. `LanguageLevel` interleaves two scales on purpose (see its comment).
- Schema changes go through a migration (`dotnet ef migrations add <Name>`). Applying one changes the real shared database: ask first.
- EF Core packages stay pinned to 9.x (`Npgsql.EntityFrameworkCore.PostgreSQL` 9.0.4, `Microsoft.EntityFrameworkCore.Design` 9.0.9). Newer majors target net10.0 — never let `dotnet add package` float them.
- The database is in West US: ~170 ms per round trip from here. Count queries on hot paths; batch `SaveChangesAsync`.
- Secrets live in .NET user-secrets (`ConnectionStrings:DefaultConnection`, `Resend:*`, `Stripe:*`, `Anthropic:ApiKey`, `Azure:Storage:*`, `Sentry:Dsn`, `Admin:Key`, `Tier3Agreement:*`), never in `appsettings.json`. Never print them.

## AI calls (Anthropic SDK)
- Records bound to model JSON need `[JsonPropertyName]` on every property (case-sensitive; missing ones silently become null). Nested schema objects need `additionalProperties: false`.
- Stream long calls (`CreateStreaming`), log real token usage and estimated cost.
- The model never sets taxonomy values (e.g. occupation field): the server sets them. Don't change a model choice for cost without the founder's decision.

## Other gotchas
- Blob SAS URLs: `Uri.AbsoluteUri`, never `ToString()`. Sanitize titles before they become blob names.
- Bundesagentur API: search `pc/v6/jobs`, single listing `pc/v4/jobdetails`. Unknown pay/language/deadline stay `null`.
- `OccupationFieldMapper`: specific compound titles before generic ones.
- ASP.NET rate limiters partition by IP = one shared bucket behind the Next.js proxy. Per-user limits: an endpoint filter after `SessionAuthFilter` (pattern: `UploadRateLimitFilter.cs`).
- Prices: `TierPricing.cs`, `Tier2PricingCalculator.cs`, `Tier3PricingCalculator.cs` must match `frontend/src/lib/tier-pricing.ts`.

## Build and test
- `dotnet build` in `backend/`. Tests: `cd tests/Novira.Backend.Tests && dotnet test -c Release` (Debug is locked while `dotnet run` is up).
- Don't restart the founder's server on :5080; verify against an isolated instance on :5081.
