# Launch hardening (MVP plan §2.4)

The parts of §2.4 that don't need the domain or the host, built ahead so deploy day only sets values. Plan approved 2026-12-21.

## Per-visitor rate limits — T1 and T2 (2026-12-21)

**Before:** every rate-limited frontend route (`/api/leads`, `/api/opportunity-counts`, `/api/funding/match`, `/api/auth/request-link`, `/api/auth/verify`) and the family page took the **first** `X-Forwarded-For` entry, which the visitor writes, so anyone could pick a new bucket per request (unlimited sign-in emails to someone else's inbox, once public). The backend's four limits (`leads`, `opportunity-counts`, `auth-request-link`, `auth-verify`) partitioned by connection address, which for everything through the Next.js proxy is that one server: one bucket for all visitors.

**Frontend (T1):** `lib/client-address.ts` replaces the six copies. It reads `X-Forwarded-For` from the right, skipping `TRUSTED_PROXY_HOPS` entries (default 1), and drops a `:port`. Next.js itself only fills the header from the socket when it is missing and never appends (`next/dist/server/base-server.js`), so with no proxy the one entry is the socket address.

**Backend (T2):** `Services/ClientAddress.cs` feeds all four limits. A call carrying `X-Novira-Proxy-Key` equal to `Proxy:SharedSecret` (constant-time compare) is limited by its `X-Novira-Client-Address`; the frontend adds both on those calls (`backendClientHeaders`) when `PROXY_SHARED_SECRET` is set. Any other call (the backend is public for live messaging) is limited by its own address: `X-Forwarded-For` from the right with `Proxy:TrustedHops`, or the connection address when that is 0 (default). The cached field page's count fetch has no visitor and stays on the frontend server's own bucket.

**Deploy day:** set `TRUSTED_PROXY_HOPS` / `Proxy:TrustedHops` after looking at one real request's `X-Forwarded-For` on the host (App Service's exact format is unconfirmed in Microsoft's reference docs; community answers say the client entry comes first and may carry a port), and one long random secret in both `PROXY_SHARED_SECRET` and `Proxy:SharedSecret`. The limits stay in memory per instance (one App Service instance is fine).

**Checked:** unit tests (`client-address.test.ts`, `ClientAddressTests`), an API test that two visitors through the proxy get separate limits and a wrong key is ignored (fails with the key check switched off), and on real servers: a visitor faking a different first entry each time is refused at the 21st request; a second visitor still gets through after ~40 backend calls in a minute. The e2e suite now runs with the shared secret on both apps.
