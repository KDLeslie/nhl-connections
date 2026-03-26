/* Purpose: Expose snapshot pruning as a manual admin endpoint for testing and on-demand execution. */

/**
 * Create a request handler for manual snapshot pruning.
 * @param {{
 *   snapshotPruningService: ReturnType<import('../../services/datasetRefresh/snapshotPruningService.js').createSnapshotPruningService>,
 *   logger?: { info?: (...args: unknown[]) => void, warn?: (...args: unknown[]) => void, error?: (...args: unknown[]) => void }
 * }} options
 */
export function handleManualSnapshotPruning({ snapshotPruningService, logger = console }) {
  return async (request, response) => {
    try {
      // Extract optional pruning age parameters from query string
      const maxCandidateAgeHours = request.query.maxCandidateAgeHours
        ? Number(request.query.maxCandidateAgeHours)
        : undefined;
      const maxPublishedAgeHours = request.query.maxPublishedAgeHours
        ? Number(request.query.maxPublishedAgeHours)
        : undefined;

      logger.info?.('[PRUNE_ENDPOINT] Starting manual pruning request', {
        maxCandidateAgeHours,
        maxPublishedAgeHours
      });

      const result = await snapshotPruningService.prune({
        ...(maxCandidateAgeHours && { maxCandidateAgeHours }),
        ...(maxPublishedAgeHours && { maxPublishedAgeHours })
      });

      return response.status(200).json({
        status: 'success',
        message: 'Snapshot pruning completed',
        data: result
      });
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : String(error);
      logger.error?.('[PRUNE_ENDPOINT] Manual pruning failed', {
        error: errorMsg,
        stack: error instanceof Error ? error.stack : undefined
      });

      return response.status(500).json({
        status: 'error',
        message: 'Snapshot pruning failed',
        error: errorMsg,
        ...(error instanceof Error && error.stack && { details: error.stack })
      });
    }
  };
}

/**
 * Create an Express router for dataset refresh pruning admin endpoints.
 * @param {{
 *   snapshotPruningService: ReturnType<import('../../services/datasetRefresh/snapshotPruningService.js').createSnapshotPruningService>
 * }} options
 */
export function createDatasetRefreshPruningRouter({ snapshotPruningService }) {
  const express = (await import('express')).default;
  const router = express.Router();

  router.post('/prune-snapshots', handleManualSnapshotPruning({
    snapshotPruningService,
    logger: console
  }));

  router.get('/prune-snapshots', handleManualSnapshotPruning({
    snapshotPruningService,
    logger: console
  }));

  return router;
}
