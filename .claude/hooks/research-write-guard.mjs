// PreToolUse guard for the `researcher` subagent (.claude/agents/researcher.md):
// allows Write/Edit only inside docs/research/notes/. Exit 2 blocks the call and
// shows the stderr message to the agent.
import path from 'node:path';

let raw = '';
process.stdin.on('data', (c) => (raw += c));
process.stdin.on('end', () => {
  let filePath = '';
  try {
    filePath = JSON.parse(raw)?.tool_input?.file_path ?? '';
  } catch {
    // unparseable input: block, to be safe
  }
  const projectDir = process.env.CLAUDE_PROJECT_DIR || process.cwd();
  const allowed = path.resolve(projectDir, 'docs', 'research', 'notes') + path.sep;
  const target = path.resolve(projectDir, filePath || '__none__');
  if (filePath && target.toLowerCase().startsWith(allowed.toLowerCase())) process.exit(0);
  process.stderr.write(
    `Blocked: the researcher agent may only write under docs/research/notes/ (tried: ${filePath || 'unknown path'}).\n`,
  );
  process.exit(2);
});
