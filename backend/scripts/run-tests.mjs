/* c8 ignore start */
import { readdir } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const backendRoot = path.resolve(__dirname, '..');
const workspaceRoot = path.resolve(backendRoot, '..');

const mode = process.argv.includes('--profile') ? 'profile' : 'default';
const shouldList = process.argv.includes('--list');
const maxArgumentLength = process.platform === 'win32' ? 7000 : 30000;

async function walk(directory, predicate) {
  let entries;

  try {
    entries = await readdir(directory, { withFileTypes: true });
  } catch (error) {
    if (error?.code === 'ENOENT') {
      return [];
    }

    throw error;
  }

  const files = await Promise.all(entries.map(async (entry) => {
    const resolvedPath = path.join(directory, entry.name);

    if (entry.isDirectory()) {
      return walk(resolvedPath, predicate);
    }

    return predicate(resolvedPath) ? [resolvedPath] : [];
  }));

  return files.flat();
}

async function collectDefaultSuite() {
  const backendTests = await walk(
    path.join(backendRoot, 'tests'),
    (filePath) => filePath.endsWith('.test.js')
  );
  const sharedContractTests = await walk(
    path.join(workspaceRoot, 'tests', 'contract'),
    (filePath) => filePath.endsWith('.test.js')
  );
  const sharedIntegrationTests = await walk(
    path.join(workspaceRoot, 'tests', 'integration'),
    (filePath) => filePath.endsWith('.test.js')
  );

  const extraSharedTests = [
    path.join(workspaceRoot, 'tests', 'contract', 'test_disconnect_handling_contract.js'),
    ...(await walk(
      path.join(workspaceRoot, 'tests', 'integration', 'disconnect-handling'),
      (filePath) => filePath.endsWith('.js')
    ))
  ];

  return [
    ...backendTests,
    ...sharedContractTests,
    ...sharedIntegrationTests,
    ...extraSharedTests
  ];
}

async function collectProfileSuite() {
  const profileUnitTests = await walk(
    path.join(backendRoot, 'tests', 'unit'),
    (filePath) => path.basename(filePath).startsWith('profile') && filePath.endsWith('.test.js')
  );

  return [
    ...profileUnitTests,
    path.join(backendRoot, 'tests', 'contract', 'profile-summary.contract.test.js'),
    path.join(backendRoot, 'tests', 'integration', 'profile-summary.integration.test.js'),
    path.join(backendRoot, 'tests', 'acceptance', 'profile.at-04.acceptance.test.js')
  ];
}

function normalizeTestList(files) {
  return [...new Set(files)]
    .sort((left, right) => left.localeCompare(right))
    .filter((filePath) => filePath.endsWith('.js'));
}

async function resolveTestFiles() {
  if (mode === 'profile') {
    return normalizeTestList(await collectProfileSuite());
  }

  return normalizeTestList(await collectDefaultSuite());
}

const testFiles = await resolveTestFiles();

if (testFiles.length === 0) {
  console.error(`No tests were resolved for "${mode}" mode.`);
  process.exit(1);
}

if (shouldList) {
  for (const filePath of testFiles) {
    console.log(path.relative(backendRoot, filePath));
  }

  process.exit(0);
}

function buildChunks(files) {
  /** @type {string[][]} */
  const chunks = [];
  /** @type {string[]} */
  let currentChunk = [];
  let currentLength = '--test'.length;

  for (const filePath of files) {
    const relativePath = path.relative(backendRoot, filePath);
    const nextLength = currentLength + relativePath.length + 1;

    if (currentChunk.length > 0 && nextLength > maxArgumentLength) {
      chunks.push(currentChunk);
      currentChunk = [relativePath];
      currentLength = '--test'.length + relativePath.length + 1;
      continue;
    }

    currentChunk.push(relativePath);
    currentLength = nextLength;
  }

  if (currentChunk.length > 0) {
    chunks.push(currentChunk);
  }

  return chunks;
}

function runChunk(files) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, ['--test', ...files], {
      cwd: backendRoot,
      stdio: 'inherit',
      env: process.env
    });

    child.on('error', reject);
    child.on('exit', (code, signal) => {
      if (signal) {
        reject(new Error(`Test runner exited with signal ${signal}.`));
        return;
      }

      resolve(code ?? 1);
    });
  });
}

for (const chunk of buildChunks(testFiles)) {
  const exitCode = await runChunk(chunk);

  if (exitCode !== 0) {
    process.exit(exitCode);
  }
}
/* c8 ignore stop */
