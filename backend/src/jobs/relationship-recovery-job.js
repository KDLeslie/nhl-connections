/* Purpose: Provide a callable recovery-job wrapper for UC-37 failed relationship retries. */

/**
 * Create the relationship recovery job.
 * @param {{
 *   graphRecoveryService: ReturnType<import('../services/graph-recovery-service.js').createGraphRecoveryService>
 * }} options
 */
export function createRelationshipRecoveryJob({ graphRecoveryService }) {
  return {
    async runRetry({ batchId, failedRecordIds, retryMode }) {
      const retryResult = graphRecoveryService.retryFailedRecords({
        batchId,
        failedRecordIds,
        retryMode
      });
      await graphRecoveryService.waitForPersistence();
      return retryResult;
    }
  };
}
