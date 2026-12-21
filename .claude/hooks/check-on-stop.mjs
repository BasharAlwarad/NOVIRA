// Stop hook, workflow upgrade 2026-12-21 (docs/process/Workflow-Upgrade-Plan.md
// §3.4): when code files were edited in this turn (.verify/edited.txt, kept by
// record-edit.mjs), run the quick checks before Claude may finish:
// - frontend files: tsc, then `vitest related` on the edited files;
// - backend or test files: build the backend tests project (compiles both).
// Failures → {"decision":"block","reason":…}, so Claude fixes them first.
// If the same failure comes back while already continuing because of this
// hook (stop_hook_active), Claude may stop and report it instead of looping.
import { spawnSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

// Uppercase drive letter: Vitest started from `c:\...` (as CLAUDE_PROJECT_DIR
// can be) loads itself twice and every test file fails with "Vitest failed to
// find the current suite" (found 2026-12-21).
const projectDir = (process.env.CLAUDE_PROJECT_DIR || process.cwd()).replace(/^[a-z]:/, (drive) => drive.toUpperCase());
const stateDir = path.join(projectDir, '.verify');
const editedFile = path.join(stateDir, 'edited.txt');
const lastFailureFile = path.join(stateDir, 'last-stop-failure.txt');

let raw = '';
process.stdin.on('data', (c) => (raw += c));
process.stdin.on('end', () => {
  let input = {};
  try { input = JSON.parse(raw); } catch { /* treat as a normal stop */ }

  if (!fs.existsSync(editedFile)) process.exit(0);
  const edited = [...new Set(fs.readFileSync(editedFile, 'utf8').split('\n').map((l) => l.trim()).filter(Boolean))]
    .filter((f) => fs.existsSync(path.join(projectDir, f)));
  const frontend = edited.filter((f) => f.startsWith('frontend/src/') || f.startsWith('frontend/e2e/'));
  const backend = edited.filter((f) => f.endsWith('.cs') && (f.startsWith('backend/') || f.startsWith('tests/')));
  if (frontend.length === 0 && backend.length === 0) {
    fs.rmSync(editedFile, { force: true });
    process.exit(0);
  }

  const failures = [];
  const run = (label, cmd, args, cwd) => {
    const r = spawnSync(cmd, args, { cwd, encoding: 'utf8', timeout: 240000, shell: false });
    if (r.status !== 0) {
      const out = `${r.stdout || ''}${r.stderr || ''}`.split('\n').filter((l) => l.trim()).slice(-25).join('\n');
      failures.push(`${label} failed:\n${out || r.error?.message || 'no output'}`);
    }
  };

  const fe = path.join(projectDir, 'frontend');
  if (frontend.length > 0) {
    run('tsc', process.execPath, [path.join(fe, 'node_modules', 'typescript', 'bin', 'tsc'), '--noEmit'], fe);
    const sources = frontend.map((f) => f.slice('frontend/'.length)).filter((f) => f.startsWith('src/'));
    if (sources.length > 0) {
      run('vitest related', process.execPath,
        [path.join(fe, 'node_modules', 'vitest', 'vitest.mjs'), 'related', ...sources, '--run', '--passWithNoTests'], fe);
    }
  }
  if (backend.length > 0) {
    run('dotnet build (backend + tests)', 'dotnet',
      ['build', path.join(projectDir, 'tests', 'Novira.Backend.Tests', 'Novira.Backend.Tests.csproj'), '-c', 'Release', '--nologo', '-v', 'q'], projectDir);
  }

  if (failures.length === 0) {
    fs.rmSync(editedFile, { force: true });
    fs.rmSync(lastFailureFile, { force: true });
    process.exit(0);
  }

  const reason = failures.join('\n\n');
  const hash = crypto.createHash('sha256').update(reason).digest('hex');
  const previous = fs.existsSync(lastFailureFile) ? fs.readFileSync(lastFailureFile, 'utf8') : '';
  if (input.stop_hook_active && previous === hash) {
    // Same failure again: let Claude stop; it must report the failure.
    process.exit(0);
  }
  fs.writeFileSync(lastFailureFile, hash);
  process.stdout.write(JSON.stringify({
    decision: 'block',
    reason: `Quick checks on the files edited in this turn failed (.claude/hooks/check-on-stop.mjs). Fix them, or tell the founder plainly why not:\n\n${reason}`,
  }));
  process.exit(0);
});
