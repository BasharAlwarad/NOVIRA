#!/usr/bin/env bash
# Warm test servers for checking changes (workflow upgrade 2026-12-21,
# docs/process/Workflow-Upgrade-Plan.md §3.3). Never touches :3000/:5080.
#
#   scripts/verify.sh up        # backend :5081 + frontend :3001 (starts only what isn't running)
#   scripts/verify.sh backend   # rebuild and restart the backend (after backend code changes)
#   scripts/verify.sh down      # stop both, and any leftover workers of theirs
#   scripts/verify.sh status
#
# Backend: the local test database (NOVIRA_TEST_DB=1) with stand-ins for every
# outside service, built into backend/bin/verify, so it never locks the
# Release output that `dotnet test` and Playwright build into.
# Frontend: `next dev` with its own dist dir (.next-verify), so edits show up
# without a rebuild. Playwright reuses both (reuseExistingServer); the keys
# below are the e2e ones from frontend/e2e/support/env.ts, not secrets.
# Logs: .verify/backend.log, .verify/frontend.log.
set -uo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
LOGS="$ROOT/.verify"
mkdir -p "$LOGS"

BACKEND_URL=http://localhost:5081
FRONTEND_URL=http://localhost:3001
ADMIN_KEY=e2e-admin-key-not-a-secret
WEBHOOK_SECRET=whsec_e2e_not_a_secret
PROXY_SECRET=e2e-proxy-secret-not-a-secret
STRIPE_LINK=https://buy.stripe.com/test_e2e_

ps() { powershell.exe -NoProfile -NonInteractive -Command "$1" | tr -d '\r'; }

# Windows PIDs listening on a port (only ever 5081 or 3001 here).
listener() { ps "Get-NetTCPConnection -LocalPort $1 -State Listen -ErrorAction SilentlyContinue | Select-Object -ExpandProperty OwningProcess -Unique"; }

up_code() { curl -s -o /dev/null -w '%{http_code}' --max-time 5 "$1" 2>/dev/null; }

wait_for() { # url, expected code, log, seconds
  for _ in $(seq 1 "$4"); do
    [ "$(up_code "$1")" = "$2" ] && return 0
    sleep 1
  done
  echo "Not up after $4 s: $1. Last lines of $3:" >&2
  tail -20 "$3" >&2
  return 1
}

stop_port() {
  local pids
  pids="$(listener "$1")"
  for pid in $pids; do
    [ "$pid" = "0" ] && continue
    taskkill //PID "$pid" //T //F >/dev/null 2>&1 && echo "stopped :$1 (PID $pid)"
  done
}

start_backend() {
  if [ "$(up_code "$BACKEND_URL/auth/me")" = "401" ]; then echo "backend already up on :5081"; return 0; fi
  echo "building backend into backend/bin/verify ..."
  dotnet build "$ROOT/backend/Novira.Backend.csproj" -c Release -o "$ROOT/backend/bin/verify" --nologo -v q >"$LOGS/backend-build.log" 2>&1 \
    || { tail -30 "$LOGS/backend-build.log" >&2; return 1; }
  (
    cd "$ROOT/backend" &&
    ASPNETCORE_ENVIRONMENT=Development NOVIRA_TEST_DB=1 Testing__FakeExternalServices=true \
    Testing__BackendBaseUrl=$BACKEND_URL Frontend__BaseUrl=$FRONTEND_URL \
    Admin__Key=$ADMIN_KEY Stripe__WebhookSecret=$WEBHOOK_SECRET Proxy__SharedSecret=$PROXY_SECRET \
    RateLimits__AuthPerMinute=1000 \
    nohup dotnet bin/verify/Novira.Backend.dll --urls $BACKEND_URL >"$LOGS/backend.log" 2>&1 &
  )
  wait_for "$BACKEND_URL/auth/me" 401 "$LOGS/backend.log" 90 && echo "backend up on :5081"
}

start_frontend() {
  if [ "$(up_code "$FRONTEND_URL/")" = "200" ]; then echo "frontend already up on :3001"; return 0; fi
  (
    cd "$ROOT/frontend" &&
    NOVIRA_VERIFY_DIST_DIR=.next-verify API_BASE_URL=$BACKEND_URL NEXT_PUBLIC_BACKEND_URL=$BACKEND_URL \
    NEXT_PUBLIC_SITE_URL=$FRONTEND_URL PROXY_SHARED_SECRET=$PROXY_SECRET \
    NEXT_PUBLIC_TIER1_PAYMENT_LINK=${STRIPE_LINK}tier1 NEXT_PUBLIC_TIER2_PAYMENT_LINK=${STRIPE_LINK}tier2 \
    NEXT_PUBLIC_TIER2_PAYMENT_LINK_FROM_TIER1=${STRIPE_LINK}tier2_from_tier1 \
    NEXT_PUBLIC_TIER3_PAYMENT_LINK_FROM_FREE=${STRIPE_LINK}tier3_from_free \
    NEXT_PUBLIC_TIER3_PAYMENT_LINK_FROM_TIER1=${STRIPE_LINK}tier3_from_tier1 \
    NEXT_PUBLIC_TIER3_PAYMENT_LINK_FROM_TIER2=${STRIPE_LINK}tier3_from_tier2 \
    NEXT_PUBLIC_TIER3_SUCCESS_FEE_PAYMENT_LINK=${STRIPE_LINK}tier3_success_fee \
    NEXT_PUBLIC_SENTRY_DSN= NEXT_PUBLIC_PLAUSIBLE_DOMAIN= \
    nohup npx next dev -p 3001 >"$LOGS/frontend.log" 2>&1 &
  )
  wait_for "$FRONTEND_URL/" 200 "$LOGS/frontend.log" 120 || return 1
  # next dev compiles a page on its first visit; do that now, so the first
  # test on a page isn't the slow one (a slow first load once made an axe
  # contrast check catch a fade-in mid-way).
  for page in /assessment /signin /matches /account /plans/tier-1 /guides /ar /ar/assessment; do
    curl -s -o /dev/null --max-time 120 "$FRONTEND_URL$page"
  done
  echo "frontend up on :3001 (next dev, hot reload)"
}

stop_all() {
  stop_port 3001
  stop_port 5081
  # Leftover Turbopack workers of the verify frontend (never the founder's .next).
  ps "Get-CimInstance Win32_Process -Filter \"Name='node.exe'\" | Where-Object { \$_.CommandLine -like '*.next-verify*' } | ForEach-Object { Stop-Process -Id \$_.ProcessId -Force; 'stopped worker ' + \$_.ProcessId }"
}

case "${1:-up}" in
  up) start_backend && start_frontend ;;
  backend) stop_port 5081; start_backend ;;
  frontend) stop_port 3001; start_frontend ;;
  down) stop_all ;;
  status)
    echo "backend  :5081 $(up_code "$BACKEND_URL/auth/me") (401 = up)"
    echo "frontend :3001 $(up_code "$FRONTEND_URL/") (200 = up)" ;;
  *) echo "usage: $0 [up|backend|frontend|down|status]" >&2; exit 1 ;;
esac
