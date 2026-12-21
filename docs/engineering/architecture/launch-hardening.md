# Launch hardening (MVP plan §2.4)

The parts of §2.4 that don't need the domain or the host, built ahead so deploy day only sets values. Plan approved 2026-12-21.

## Per-visitor rate limits — T1 and T2 (2026-12-21)

**Before:** every rate-limited frontend route (`/api/leads`, `/api/opportunity-counts`, `/api/funding/match`, `/api/auth/request-link`, `/api/auth/verify`) and the family page took the **first** `X-Forwarded-For` entry, which the visitor writes, so anyone could pick a new bucket per request (unlimited sign-in emails to someone else's inbox, once public). The backend's four limits (`leads`, `opportunity-counts`, `auth-request-link`, `auth-verify`) partitioned by connection address, which for everything through the Next.js proxy is that one server: one bucket for all visitors.

**Frontend (T1):** `lib/client-address.ts` replaces the six copies. It reads `X-Forwarded-For` from the right, skipping `TRUSTED_PROXY_HOPS` entries (default 1), and drops a `:port`. Next.js itself only fills the header from the socket when it is missing and never appends (`next/dist/server/base-server.js`), so with no proxy the one entry is the socket address.

**Backend (T2):** `Services/ClientAddress.cs` feeds all four limits. A call carrying `X-Novira-Proxy-Key` equal to `Proxy:SharedSecret` (constant-time compare) is limited by its `X-Novira-Client-Address`; the frontend adds both on those calls (`backendClientHeaders`) when `PROXY_SHARED_SECRET` is set. Any other call (the backend is public for live messaging) is limited by its own address: `X-Forwarded-For` from the right with `Proxy:TrustedHops`, or the connection address when that is 0 (default). The cached field page's count fetch has no visitor and stays on the frontend server's own bucket.

**Deploy day:** set `TRUSTED_PROXY_HOPS` / `Proxy:TrustedHops` after looking at one real request's `X-Forwarded-For` on the host (App Service's exact format is unconfirmed in Microsoft's reference docs; community answers say the client entry comes first and may carry a port), and one long random secret in both `PROXY_SHARED_SECRET` and `Proxy:SharedSecret`. The limits stay in memory per instance (one App Service instance is fine).

**Checked:** unit tests (`client-address.test.ts`, `ClientAddressTests`), an API test that two visitors through the proxy get separate limits and a wrong key is ignored (fails with the key check switched off), and on real servers: a visitor faking a different first entry each time is refused at the 21st request; a second visitor still gets through after ~40 backend calls in a minute. The e2e suite now runs with the shared secret on both apps.

## Production settings, CORS and security headers — T3 (2026-12-21)

**Startup refusal:** outside Development the backend won't start while `Services/ProductionSettings.cs` finds a problem: no `Cors:AllowedOrigins`, an origin that isn't `https://`, or `Admin:Key` / `Proxy:SharedSecret` shorter than 32 characters. The error names each missing setting. So a deploy with dev values (the "123" admin key, no proxy secret) fails loudly instead of running. In Development nothing changes: without `Cors:AllowedOrigins` CORS allows `http://localhost:3000`.

**CORS:** `Cors:AllowedOrigins`, an array (`Cors__AllowedOrigins__0`) or one comma-separated value; a trailing `/` is dropped. Only the browser's SignalR connection needs it (everything else goes through the Next.js proxy).

**Backend headers** (every response, `Program.cs`): `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`, `Content-Security-Policy: default-src 'none'; frame-ancestors 'none'` (the API only returns JSON and files), and outside Development `Strict-Transport-Security: max-age=31536000; includeSubDomains`. HSTS is sent as a plain header because TLS ends at the host's front end (`UseHsts` only adds it to requests it sees as https). No `UseHttpsRedirection`: http → https is the host's "HTTPS only" setting.

**Frontend headers** (`lib/security-headers.ts`, wired in `next.config.ts` for every path): a Content-Security-Policy without nonces (Next's documented option that keeps static rendering: `'unsafe-inline'` for scripts and styles, `'unsafe-eval'` only in `next dev`), plus `nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, a `Permissions-Policy` turning off camera, microphone, geolocation and payment, and HSTS outside `next dev`. Allowed sources: self; images also from data:/blob:, Azure Blob (`*.blob.core.windows.net`), OpenStreetMap tiles and the backend; connections to the backend (https and wss, for SignalR), and Plausible and Sentry only when their domain/DSN is set. No frames, objects or foreign form targets. A nonce-based policy (no `'unsafe-inline'`) would make every page dynamic; revisit if a stricter policy is wanted.

**Deploy day:** `ASPNETCORE_ENVIRONMENT=Production`, `Cors:AllowedOrigins` = the frontend's https address, a long random `Admin:Key`, `NEXT_PUBLIC_BACKEND_URL` = the backend's https address (it feeds the CSP), and "HTTPS only" switched on for both apps on the host.

**Checked:** unit tests (`ProductionSettingsTests`, `security-headers.test.ts`); API tests for the headers, CORS (localhost:3000 allowed, another origin not) and the startup refusal in Production (both fail with the rule switched off). The e2e suite now fails a test when the browser reports anything blocked by the CSP, and passed in full with the headers on; headers read with curl from both running apps.

## Health checks for uptime monitoring (2026-12-21)

**Backend `GET /health`:** 200 `{"status":"ok"}` when the database answers (`CanConnectAsync`) within 5 seconds, else 503 `{"status":"unavailable"}`. No details either way (public), `Cache-Control: no-store`, not rate-limited.

**Frontend `GET /api/health`** (`lib/health.ts`): 200 when the backend's `/health` answers 200 within 5 seconds, else 503, same body shape. So one monitored URL, the frontend's, covers the frontend, the backend and the database; watching the backend's `/health` too tells which one is down.

**Still open (§2.4):** the monitor itself: an account with an uptime service, both URLs every minute or so, alerts to F's email/phone. Needs the real domain.

**Checked:** API tests (200; 503 with the database pointed at a closed local port; fails when the endpoint ignores the database), unit tests for the frontend check (ok, 503, unreachable, timeout), and on real servers: both 200, then the frontend 503 with the backend stopped.
