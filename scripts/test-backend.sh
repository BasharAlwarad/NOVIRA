#!/usr/bin/env bash
# Local test database helpers (MVP plan §1.5 item 1). Both commands set
# NOVIRA_TEST_DB=1, so the backend reads ConnectionStrings:TestDatabase and
# refuses to start unless it points at this machine (Data/DatabaseConnection.cs).
# Create the database first: scripts/create-test-db.ps1.
#
#   scripts/test-backend.sh migrate   # apply all migrations to novira_test
#   scripts/test-backend.sh           # backend on :5081 against novira_test
set -euo pipefail
cd "$(dirname "$0")/../backend"
export NOVIRA_TEST_DB=1

case "${1:-run}" in
  migrate) dotnet ef database update ;;
  run) dotnet run -c Release --urls http://localhost:5081 ;;
  *) echo "usage: $0 [run|migrate]" >&2; exit 1 ;;
esac
