#!/usr/bin/env node
/**
 * Clears a stuck in-progress dataset refresh run by marking it as failed.
 * This unblocks the scheduler from retrying scheduled refreshes.
 */

import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const backendDir = path.resolve(__dirname, '../backend');

// Load env from backend
dotenv.config({ path: path.resolve(backendDir, '.env') });

// Import after dotenv is loaded
import { createSqliteConnection } from '../backend/src/db/sqlite.js';
import { createRefreshRunRepository } from '../backend/src/services/datasetRefresh/refreshRunRepository.js';
import { createDatasetVersionRepository } from '../backend/src/services/datasetRefresh/datasetVersionRepository.js';

function createClock() {
  return { now: () => new Date() };
}

const clock = createClock();

// Allow override via environment or argument
const databasePath = 
  process.argv[2] ?? 
  process.env.SQLITE_DB_PATH ?? 
  path.resolve(backendDir, '.data/registration.sqlite');

console.log(`Connecting to database at: ${databasePath}`);
const db = createSqliteConnection({ databasePath });

const refreshRunRepository = createRefreshRunRepository({ db });
const datasetVersionRepository = createDatasetVersionRepository({
  clock,
  db,
  loadCurrentRelationshipSnapshot: () => [],
  maxDatasetStalenessHours: 120,
  persistRelationshipSnapshotsInSqlite: true
});

// Find in-progress run
const staleRun = refreshRunRepository.findInProgressRun();

if (!staleRun) {
  console.log('✓ No in-progress refresh runs found. Scheduler is unblocked.');
  process.exit(0);
}

console.log(`Found stuck in-progress run: ${staleRun.refreshRunId}`);
console.log(`  Status: ${staleRun.runStatus}`);
console.log(`  Started at: ${staleRun.actualStartAt}`);

// Mark as failed
const currentDataset = datasetVersionRepository.getCurrentDatasetOrThrow();
const updated = refreshRunRepository.updateRun(staleRun.refreshRunId, {
  activeDatasetStateAfterRun: 'last_known_good',
  activeDatasetVersionAfterRun: currentDataset.datasetVersionId,
  completedAt: new Date().toISOString(),
  failureReason: 'stale_in_progress_run_cleared_by_recovery_script',
  publicationChanged: false,
  publicationOutcomeReason: 'stale_in_progress_run_cleared_by_recovery_script',
  runStatus: 'failed_fetch'
});

console.log('✓ Cleared stuck refresh run. Scheduler can now proceed.');
console.log(`  Updated run: ${updated.refreshRunId}`);
console.log(`  New status: ${updated.runStatus}`);
console.log(`  Completed at: ${updated.completedAt}`);

process.exit(0);
