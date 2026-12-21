// PreToolUse hook (Bash|PowerShell), workflow upgrade 2026-12-21
// (docs/process/Workflow-Upgrade-Plan.md §3.4). Blocks, with exit code 2 and
// a reason Claude sees:
// 1. `dotnet ef database update` unless it targets the local test database
//    (NOVIRA_TEST_DB=1) or carries NOVIRA_AZURE_OK=1, which Claude adds only
//    after the founder said yes to that change of the real database.
// 2. Stopping the founder's own servers on :3000/:5080: a kill/taskkill/
//    Stop-Process naming one of their process ids (or a parent of one), or
//    killing node/dotnet by name (which would hit theirs too).
import { spawnSync } from 'node:child_process';

let raw = '';
process.stdin.on('data', (c) => (raw += c));
process.stdin.on('end', () => {
  let command = '';
  try {
    command = JSON.parse(raw)?.tool_input?.command ?? '';
  } catch {
    process.exit(0);
  }
  if (!command) process.exit(0);

  const block = (reason) => {
    process.stderr.write(`Blocked by .claude/hooks/guard-commands.mjs: ${reason}\n`);
    process.exit(2);
  };

  if (/dotnet[\s\S]*\bef\b[\s\S]*database\s+update/i.test(command)
      && !/NOVIRA_TEST_DB=1/.test(command) && !/NOVIRA_AZURE_OK=1/.test(command)) {
    block('`dotnet ef database update` would change the real Azure database. For the local test database use `scripts/test-backend.sh migrate` or prefix NOVIRA_TEST_DB=1. For Azure, ask the founder first; after a yes, prefix NOVIRA_AZURE_OK=1.');
  }

  if (!/\b(kill|taskkill|Stop-Process|pkill|killall)\b/i.test(command)) process.exit(0);

  if (/taskkill[^|;&]*\/IM\s+"?(node|dotnet|Novira\.Backend)(\.exe)?/i.test(command)
      || /Stop-Process[^|;&]*-Name\s+"?(node|dotnet|Novira\.Backend)/i.test(command)
      || /\b(pkill|killall)\s+(-\S+\s+)*(node|dotnet)/i.test(command)) {
    block("killing node/dotnet by name would also stop the founder's servers on :3000/:5080. Stop your own process by its id (scripts/verify.sh down for :3001/:5081).");
  }

  // The founder's listeners on :3000/:5080 and up to three parents of each.
  const script = `
    $ids = @(Get-NetTCPConnection -LocalPort 3000,5080 -State Listen -ErrorAction SilentlyContinue | Select-Object -ExpandProperty OwningProcess -Unique)
    $all = @()
    foreach ($id in $ids) {
      $cur = $id
      for ($i = 0; $i -lt 4 -and $cur; $i++) {
        $all += $cur
        $p = Get-CimInstance Win32_Process -Filter "ProcessId=$cur" -ErrorAction SilentlyContinue
        if (-not $p) { break }
        $cur = $p.ParentProcessId
      }
    }
    ($all | Where-Object { $_ -gt 4 } | Sort-Object -Unique) -join ' '`;
  const result = spawnSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', script], { encoding: 'utf8', timeout: 15000 });
  const protectedIds = (result.stdout || '').trim().split(/\s+/).filter(Boolean);
  const named = protectedIds.find((id) => new RegExp(`(^|[^0-9])${id}([^0-9]|$)`).test(command));
  if (named) {
    block(`process ${named} belongs to the founder's server on :3000/:5080 (or is its parent). Never stop it.`);
  }
  process.exit(0);
});
