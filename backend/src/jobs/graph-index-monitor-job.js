/* Purpose: Provide a callable index-monitor wrapper to resolve degraded indexing batches. */

/**
 * Create the graph index monitor job.
 * @param {{
 *   graphIngestionService: ReturnType<import('../services/graph-ingestion-service.js').createGraphIngestionService>
 * }} options
 */
export function createGraphIndexMonitorJob({ graphIngestionService }) {
  return {
    resolveLag(batchId) {
      graphIngestionService.markLagMitigating(batchId);
      return graphIngestionService.resolveLag(batchId);
    }
  };
}
