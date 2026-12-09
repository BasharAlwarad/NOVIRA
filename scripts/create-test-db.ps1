# Creates the local test database (MVP plan §1.5 item 1) on the PostgreSQL
# installed on this machine. Run from the repo root:
#   powershell -ExecutionPolicy Bypass -File scripts\create-test-db.ps1
# psql asks once for the postgres superuser password. The novira_test role gets
# a random password that is written straight into the backend's user-secrets
# (ConnectionStrings:TestDatabase) and never printed. Safe to run again: an
# existing role gets a new password, an existing database is kept.
$ErrorActionPreference = 'Stop'
$repoRoot = Split-Path -Parent $PSScriptRoot

$psql = 'C:\Program Files\PostgreSQL\17\bin\psql.exe'
if (-not (Test-Path $psql)) { throw "psql not found at $psql" }

$bytes = New-Object byte[] 24
[Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes)
$password = [Convert]::ToBase64String($bytes) -replace '[+/=]', ''

$sql = @"
SELECT 'CREATE ROLE novira_test LOGIN' WHERE NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'novira_test')\gexec
ALTER ROLE novira_test PASSWORD '$password';
SELECT 'CREATE DATABASE novira_test OWNER novira_test' WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'novira_test')\gexec
"@

Write-Host 'Step 1/2: creating the novira_test role and database (psql asks for the postgres password)...'
$sql | & $psql -U postgres -h localhost -d postgres -v ON_ERROR_STOP=1 -q -f -
if ($LASTEXITCODE -ne 0) {
    Write-Host 'FAILED at step 1 (psql). Nothing was saved. Check the postgres password and that the PostgreSQL service is running.' -ForegroundColor Red
    exit 1
}
Write-Host 'Step 1/2: done.'

Write-Host 'Step 2/2: saving the connection string to the backend user-secrets...'
dotnet user-secrets set 'ConnectionStrings:TestDatabase' `
    "Host=localhost;Port=5432;Database=novira_test;Username=novira_test;Password=$password" `
    --project (Join-Path $repoRoot 'backend') | Out-Null
if ($LASTEXITCODE -ne 0) {
    Write-Host 'FAILED at step 2 (user-secrets). Run the script again; it resets the role password.' -ForegroundColor Red
    exit 1
}
Write-Host 'Step 2/2: done. Test database novira_test is ready (ConnectionStrings:TestDatabase).' -ForegroundColor Green
