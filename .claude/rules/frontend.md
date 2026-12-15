---
paths:
  - "frontend/**"
---

# Frontend rules (Next.js 16, React 19, Tailwind v4, DaisyUI)

Loaded only when working on frontend files. Full background: `docs/engineering/architecture/conventions.md`. For UI placement and colours, use the `novira-ui-patterns` skill.

## Framework
- This Next.js version differs from training data: read `frontend/AGENTS.md` and the guide in `node_modules/next/dist/docs/` before using a framework API. Heed deprecation notices.
- Path alias `@/*` → `src/*`. Styling: Tailwind v4 utilities plus DaisyUI structural classes.
- Two languages (§1.7, `docs/engineering/architecture/languages.md`): English pages live in `src/app/(en)/`, Arabic in `src/app/(ar)/ar/` (separate root layouts). Use direction-neutral classes only: `ms-`/`me-`, `ps-`/`pe-`, `inset-s-`/`inset-e-`, `text-start`/`text-end`, `border-s`/`border-e`, never `ml`/`mr`/`pl`/`pr`/`left`/`right`/`text-left`/`text-right`. Text on a page that has an Arabic version goes in `src/lib/i18n/messages/*.ts` (English and Arabic together); internal links use `localizedHref(path, lang)`. Client components read the language with `useLang()` (set by `LangProvider` in the `(ar)` layout); components also rendered by server pages take a `lang` prop. Rules-engine sentences stay English in the engines and are translated at display time (`ENGINE_TEXT_AR`, tested by a sweep). Emails stay English.
- Public pages are server components where possible (SEO). Client pages get a metadata-only `layout.tsx` for their title; private pages are `noindex`.

## Talking to the backend
- The browser never calls the backend directly. Pattern: Route Handler in `src/app/api/<area>/route.ts` (reads the session cookie, forwards to `API_BASE_URL`, relays status + body) → fetch wrapper in `src/lib/api/<area>.ts` → shared types in `src/lib/contracts/<area>.ts`. The only exception is the SignalR live-messaging connection (short-lived ticket).
- Public routes that call the backend get a per-visitor rate limit (`src/lib/rate-limit.ts`).
- Backend errors arrive as `{ message }`; show that text.

## Product rules that live in frontend code
- Prices: `src/lib/tier-pricing.ts` must match the backend pricing classes (a test checks this).
- The Tier 1 verdict (`assessment-verdict.ts`) and eligibility check (`eligibility-check.ts`) are client-side rules engines. Before changing them, read `docs/engineering/studies/Matching-Algorithm-Study.md`.
- User-facing wording: programme fit and facts, never "you qualify" / "your chances" / guarantees; no numeric scores. Run `novira-legal-check` on new user-facing copy.
- Analytics (`src/lib/analytics.ts`) and Sentry (`src/lib/sentry-scrub.ts`) never send emails, tokens or query strings.

## Build, test, verify
- `npm run lint`, `npx tsc --noEmit`, `npm test` (Vitest, tests next to the code: `*.test.ts` for logic, `*.test.tsx` for components with `// @vitest-environment jsdom` and React Testing Library; mock `@/lib/api/*`, never call the backend).
- Verify UI changes in a real browser with Playwright scripts in `frontend/verify/` (gitignored, deleted afterwards), against an isolated instance on :3001 (`NOVIRA_VERIFY_DIST_DIR=.next-verify`) — never restart the founder's :3000.
- Playwright: Tailwind `uppercase` changes `innerText()`; match case-insensitively.
