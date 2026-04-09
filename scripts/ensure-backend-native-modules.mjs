import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const isCheckOnly = process.argv.includes('--check-only');
const repoRoot = path.resolve(__dirname, '..');
const backendRoot = path.resolve(repoRoot, 'backend');
const requireFromBackend = createRequire(new URL('../backend/package.json', import.meta.url));

const missingDependencyPatterns = [
  /ERR_MODULE_NOT_FOUND/i,
  /Cannot find package/i
];

const nativeModuleMismatchPatterns = [
  /ERR_DLOPEN_FAILED/i,
  /NODE_MODULE_VERSION/i,
  /compiled against a different Node\.js version/i,
  /invalid ELF header/i
];

async function verifyBackendModules() {
  requireFromBackend('argon2');
  requireFromBackend('better-sqlite3');
}

function matchesAnyPattern(error, patterns) {
  const details = `${error?.code ?? ''}\n${error?.message ?? ''}`;
  return patterns.some((pattern) => pattern.test(details));
}

function runNpmCommand(args, description) {
  console.log(`[backend] ${description}...`);

  const result = spawnSync('npm', args, {
    cwd: backendRoot,
    stdio: 'inherit'
  });

  if (result.status !== 0) {
    throw new Error(`[backend] Failed while attempting to ${description}.`);
  }
}

async function ensureBackendModules() {
  try {
    await verifyBackendModules();
    return;
  } catch (error) {
    if (matchesAnyPattern(error, missingDependencyPatterns)) {
      if (isCheckOnly) {
        throw new Error(
          '[backend] Missing backend dependencies for the active Node.js version. Run `npm install -w backend` or `npm run prepush:full` to repair them.'
        );
      }

      runNpmCommand(['install'], 'install backend dependencies');
      await verifyBackendModules();
      return;
    }

    if (matchesAnyPattern(error, nativeModuleMismatchPatterns)) {
      if (isCheckOnly) {
        throw new Error(
          '[backend] Backend native modules do not match the active Node.js version. Run `npm rebuild -w backend argon2 better-sqlite3` or `npm run prepush:full` to repair them.'
        );
      }

      runNpmCommand(['rebuild', 'argon2', 'better-sqlite3'], 'rebuild backend native modules for the active Node.js version');
      await verifyBackendModules();
      return;
    }

    throw error;
  }
}

await ensureBackendModules();
