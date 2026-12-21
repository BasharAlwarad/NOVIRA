// PostToolUse hook (Edit|Write), workflow upgrade 2026-12-21: notes each
// edited code file in .verify/edited.txt so the Stop hook (check-on-stop.mjs)
// knows what changed in this turn. Edits made through the shell are not seen;
// the novira-verify skill's checks still apply to those.
import fs from 'node:fs';
import path from 'node:path';

let raw = '';
process.stdin.on('data', (c) => (raw += c));
process.stdin.on('end', () => {
  try {
    const input = JSON.parse(raw);
    const file = input?.tool_input?.file_path ?? input?.tool_response?.filePath ?? '';
    if (!/\.(ts|tsx|mjs|js|cs)$/.test(file)) process.exit(0);
    const projectDir = process.env.CLAUDE_PROJECT_DIR || process.cwd();
    const rel = path.relative(projectDir, path.resolve(projectDir, file)).split(path.sep).join('/');
    if (rel.startsWith('..')) process.exit(0);
    fs.mkdirSync(path.join(projectDir, '.verify'), { recursive: true });
    fs.appendFileSync(path.join(projectDir, '.verify', 'edited.txt'), rel + '\n');
  } catch {
    // never block an edit because of bookkeeping
  }
  process.exit(0);
});
