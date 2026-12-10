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
#
# Stand-ins (testing track stage 1, 2026-12-10): no email is sent, files stay
# in memory, Stripe lookups answer from /dev/fake-stripe, AI calls return
# "[test]" text — nothing costs money. See backend/Services/Fakes/.
set -euo pipefail
cd "$(dirname "$0")/../backend"
export NOVIRA_TEST_DB=1

case "${1:-run}" in
  migrate) dotnet ef database update ;;
  run) Testing__FakeExternalServices=true dotnet run -c Release --urls http://localhost:5081 ;;
  --real) dotnet run -c Release --urls http://localhost:5081 ;;
  *) echo "usage: $0 [run|--real|migrate]" >&2; exit 1 ;;
esac
