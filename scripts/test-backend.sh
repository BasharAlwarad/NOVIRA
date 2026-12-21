#!/usr/bin/env bash
# Local test database helpers (MVP plan §1.5). Every command sets
# NOVIRA_TEST_DB=1, so the backend reads ConnectionStrings:TestDatabase and
# refuses to start unless it points at this machine (Data/DatabaseConnection.cs).
# Create the database first: scripts/create-test-db.ps1.
#
#   scripts/test-backend.sh migrate   # apply all migrations to novira_test
#   scripts/test-backend.sh           # backend on :5081, outside services replaced by stand-ins
#   scripts/test-backend.sh --real    # backend on :5081 with the real Stripe/Resend/Anthropic/Blob keys
#                                     # (only for the one manual paid check per AI feature)
#   scripts/test-backend.sh seed      # (re)create the 10 personas + seed listings (Testing.md §1), safe to repeat
#
# Stand-ins (testing track stage 1, 2026-12-10): no email is sent, files stay
# in memory, Stripe lookups answer from /dev/fake-stripe, AI calls return
# "[test]" text — nothing costs money. See backend/Services/Fakes/.
set -euo pipefail
cd "$(dirname "$0")/../backend"
export NOVIRA_TEST_DB=1

case "${1:-run}" in
  # Release: the Debug build is locked while the founder's :5080 server runs.
  migrate) dotnet ef database update --configuration Release ;;
  run) Testing__FakeExternalServices=true dotnet run -c Release --urls http://localhost:5081 ;;
  --real) dotnet run -c Release --urls http://localhost:5081 ;;
  seed)
    # Its own short-lived backend on :5089 with the stand-ins and throwaway
    # keys, so the seed goes through the real API and never touches :5081.
    dotnet build -c Release --nologo -v q
    key="seed-$(date +%s)-$RANDOM$RANDOM"
    secret="whsec_seed_$RANDOM$RANDOM"
    log="$(mktemp)"
    ASPNETCORE_ENVIRONMENT=Development Testing__FakeExternalServices=true \
      Admin__Key="$key" Stripe__WebhookSecret="$secret" RateLimits__AuthPerMinute=1000 \
      dotnet bin/Release/net9.0/Novira.Backend.dll --urls http://localhost:5089 >"$log" 2>&1 &
    pid=$!
    trap 'kill "$pid" 2>/dev/null; rm -f "$log"' EXIT
    for _ in $(seq 1 60); do
      [ "$(curl -s -o /dev/null -w '%{http_code}' http://localhost:5089/auth/me)" = "401" ] && break
      if ! kill -0 "$pid" 2>/dev/null; then cat "$log" >&2; exit 1; fi
      sleep 1
    done
    SEED_BACKEND_URL=http://localhost:5089 SEED_ADMIN_KEY="$key" SEED_WEBHOOK_SECRET="$secret" \
      node ../scripts/seed-test-data.mjs ;;
  *) echo "usage: $0 [run|--real|migrate|seed]" >&2; exit 1 ;;
esac
