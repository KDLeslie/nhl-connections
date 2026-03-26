/* Purpose: Run snapshot pruning on a daily schedule to prevent SQLite database bloat. */

/**
 * Create the daily snapshot pruning job for UC-38.
 * This runs once per day to clean up old dataset refresh snapshots.
 *
 * @param {{
 *   snapshotPruningService: ReturnType<import('../../services/datasetRefresh/snapshotPruningService.js').createSnapshotPruningService>,
 *   logger?: { info?: (...args: unknown[]) => void, warn?: (...args: unknown[]) => void, error?: (...args: unknown[]) => void }
 * }} options
 */
export function createDailySnapshotPruningJob({ snapshotPruningService, logger = console }) {
  return {
    /**
     * Execute one pruning cycle.
     * @param {{ maxCandidateAgeHours?: number, maxPublishedAgeHours?: number }} options
     */
    async run(options = {}) {
      try {
        const result = await snapshotPruningService.prune(options);
        logger.info?.('[DAILY_PRUNE_JOB] Snapshot pruning job completed successfully', result);
        return result;
      } catch (error) {
        const errorMsg = error instanceof Error ? error.message : String(error);
        logger.error?.('[DAILY_PRUNE_JOB] Snapshot pruning job failed', {
          error: errorMsg,
          stack: error instanceof Error ? error.stack : undefined
        });
        throw error;
      }
    }
  };
}
