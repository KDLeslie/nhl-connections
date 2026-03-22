/* Purpose: Configure the repository to use the tracked Git hooks in .githooks. */
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const repoRoot = path.resolve(__dirname, '..');

try {
  const insideWorkTree = execFileSync('git', ['rev-parse', '--is-inside-work-tree'], {
    cwd: repoRoot,
    stdio: ['ignore', 'pipe', 'ignore']
  })
    .toString()
    .trim()
    .toLowerCase();

  if (insideWorkTree !== 'true') {
    process.exit(0);
  }
} catch {
  // In production Docker builds, /app is not a git checkout. Skip hook setup.
  process.exit(0);
}

try {
  execFileSync('git', ['config', 'core.hooksPath', '.githooks'], {
    cwd: repoRoot,
    stdio: 'inherit'
  });
} catch {
  // Hook installation is a developer convenience; do not fail installs if git config is unavailable.
  process.exit(0);
}
