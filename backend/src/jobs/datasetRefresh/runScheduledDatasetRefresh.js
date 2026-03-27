/* Purpose: Orchestrate the full UC-38 scheduled refresh lifecycle from fetch through publish or fallback. */

/**
 * Create the scheduled dataset-refresh job.
 * @param {{
 *   candidateDatasetService: ReturnType<import('../../services/datasetRefresh/candidateDatasetService.js').createCandidateDatasetService>,
 *   datasetPublicationService: ReturnType<import('../../services/datasetRefresh/datasetPublicationService.js').createDatasetPublicationService>,
 *   refreshFailureAlertService: ReturnType<import('../../services/datasetRefresh/refreshFailureAlertService.js').createRefreshFailureAlertService>,
 *   refreshRetryPolicy: ReturnType<import('../../services/datasetRefresh/refreshRetryPolicy.js').createRefreshRetryPolicy>,
 *   refreshRunAuditService: ReturnType<import('../../services/datasetRefresh/refreshRunAuditService.js').createRefreshRunAuditService>,
 *   sourceFailureClassifier: ReturnType<import('../../services/datasetRefresh/sourceFailureClassifier.js').createSourceFailureClassifier>,
 *   sourceIngestionClient: ReturnType<import('../../services/datasetRefresh/sourceIngestionClient.js').createSourceIngestionClient>,
 *   sourceNormalizationService: ReturnType<import('../../services/datasetRefresh/sourceNormalizationService.js').createSourceNormalizationService>,
 *   waitForActiveSnapshot?: () => Promise<void>
 * }} options
 */
export function createRunScheduledDatasetRefreshJob({
  candidateDatasetService,
  datasetPublicationService,
  refreshFailureAlertService,
  refreshRetryPolicy,
  refreshRunAuditService,
  sourceFailureClassifier,
  sourceIngestionClient,
  sourceNormalizationService,
  waitForActiveSnapshot = async () => {}
}) {
  return {
    async run(refreshRunId) {
      const refreshRun = refreshRunAuditService.getRun(refreshRunId);
      const lastPublishedDataset = datasetPublicationService.getActiveDataset();

      try {
        refreshRunAuditService.markRunStatus(refreshRunId, 'fetching');
        const sourceChanges = await refreshRetryPolicy.run(() =>
          sourceIngestionClient.fetchEligibleChanges({
            sinceCutoffAt: lastPublishedDataset.sourceCutoffAt,
            sourceCutoffAt: refreshRun.sourceCutoffAt
          })
        );

        if (sourceChanges.length === 0) {
          return refreshRunAuditService.completeNoChangeRun(refreshRunId);
        }

        refreshRunAuditService.markRunStatus(refreshRunId, 'validating');
        const normalizedRecords = sourceNormalizationService.normalizeRecords(sourceChanges);

        refreshRunAuditService.markRunStatus(refreshRunId, 'applying_updates');
        await waitForActiveSnapshot();
        const candidateDataset = candidateDatasetService.createCandidateDataset({
          normalizedRecords,
          refreshRunId,
          sourceWindowEndAt: refreshRun.sourceCutoffAt,
          sourceWindowStartAt: lastPublishedDataset.sourceCutoffAt
        });

        refreshRunAuditService.markRunStatus(refreshRunId, 'quality_checking');
        const publishedDataset = await datasetPublicationService.publishCandidate({
          candidateVersion: candidateDataset,
          refreshRunId,
          sourceCutoffAt: refreshRun.sourceCutoffAt
        });

        return refreshRunAuditService.completePublishedRun({
          publishedDataset,
          refreshRunId
        });
      } catch (error) {
        const classification = sourceFailureClassifier.classify(error);
        const fallbackDataset = datasetPublicationService.markFallbackDatasetActive();
        refreshFailureAlertService.raiseAlert({
          activeDatasetVersionAtAlert: fallbackDataset.datasetVersionId,
          alertType: classification.alertType,
          refreshRunId,
          summary: classification.summary
        });
        return refreshRunAuditService.completeFailedRun({
          classification,
          refreshRunId
        });
      }
    }
  };
}
