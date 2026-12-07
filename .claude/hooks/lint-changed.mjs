// PostToolUse hook (Edit|Write): runs ESLint on a changed frontend source file.
// Problems found → printed to stderr with exit code 2, which Claude Code shows
// to Claude so it can fix them. Anything else (non-frontend file, ESLint not
// installed, clean file) → exit 0 silently.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

let raw = '';
process.stdin.on('data', (c) => (raw += c));
process.stdin.on('end', () => {
  let filePath = '';
  try {
    const input = JSON.parse(raw);
    filePath = input?.tool_input?.file_path ?? input?.tool_response?.filePath ?? '';
  } catch {
    process.exit(0);
  }
  if (!filePath || !/\.(ts|tsx|js|jsx|mjs)$/.test(filePath)) process.exit(0);

  const projectDir = process.env.CLAUDE_PROJECT_DIR || process.cwd();
  const frontendDir = path.resolve(projectDir, 'frontend');
  const target = path.resolve(projectDir, filePath);
  const rel = path.relative(frontendDir, target);
  if (rel.startsWith('..') || path.isAbsolute(rel) || rel.startsWith('node_modules')) process.exit(0);

  const eslintBin = path.join(frontendDir, 'node_modules', 'eslint', 'bin', 'eslint.js');
  if (!fs.existsSync(eslintBin) || !fs.existsSync(target)) process.exit(0);

  const result = spawnSync(process.execPath, [eslintBin, '--no-warn-ignored', rel], {
    cwd: frontendDir,
    encoding: 'utf8',
    timeout: 60_000,
  });
  if (result.status === 0) process.exit(0);
  const output = `${result.stdout || ''}${result.stderr || ''}`.trim();
  if (!output) process.exit(0); // timed out or crashed without output: don't block on the tool itself
  process.stderr.write(`ESLint found problems in ${rel.replace(/\\/g, '/')}:\n${output}\n`);
  process.exit(2);
});
