/* Purpose: Orchestrate the full UC-38 scheduled refresh lifecycle from fetch through publish or fallback. */

/**
 * Create the scheduled dataset-refresh job.
 * @param {{
 *   candidateDatasetService: ReturnType<import('../../services/datasetRefresh/candidateDatasetService.js').createCandidateDatasetService>,
 *   datasetPublicationService: ReturnType<import('../../services/datasetRefresh/datasetPublicationService.js').createDatasetPublicationService>,
 *   playerRelationshipRepository?: ReturnType<import('../../graph/player-relationship-repository.js').createPlayerRelationshipRepository>,
 *   refreshFailureAlertService: ReturnType<import('../../services/datasetRefresh/refreshFailureAlertService.js').createRefreshFailureAlertService>,
 *   refreshRetryPolicy: ReturnType<import('../../services/datasetRefresh/refreshRetryPolicy.js').createRefreshRetryPolicy>,
 *   refreshRunAuditService: ReturnType<import('../../services/datasetRefresh/refreshRunAuditService.js').createRefreshRunAuditService>,
 *   sourceFailureClassifier: ReturnType<import('../../services/datasetRefresh/sourceFailureClassifier.js').createSourceFailureClassifier>,
 *   sourceIngestionClient: ReturnType<import('../../services/datasetRefresh/sourceIngestionClient.js').createSourceIngestionClient>,
 *   sourceNormalizationService: ReturnType<import('../../services/datasetRefresh/sourceNormalizationService.js').createSourceNormalizationService>
 * }} options
 */
export function createRunScheduledDatasetRefreshJob({
  candidateDatasetService,
  datasetPublicationService,
  playerRelationshipRepository,
  refreshFailureAlertService,
  refreshRetryPolicy,
  refreshRunAuditService,
  sourceFailureClassifier,
  sourceIngestionClient,
  sourceNormalizationService
}) {
  const MIN_ACCEPTABLE_SQLITE_TO_NEO4J_RATIO = 0.5;

  function assertScheduledSnapshotSafety({ lastPublishedDataset, refreshRun }) {
    if (!playerRelationshipRepository || refreshRun?.triggerType !== 'scheduled_daily') {
      return;
    }

    const activeNeo4jRelationshipCount = playerRelationshipRepository.listRelationships().length;
    const activeSnapshotRelationshipCount = Array.isArray(lastPublishedDataset?.relationshipSnapshot)
      ? lastPublishedDataset.relationshipSnapshot.length
      : 0;
    const activeDatasetVersionId = String(lastPublishedDataset?.datasetVersionId ?? '').trim();
    const isBootstrapDataset = activeDatasetVersionId === 'dataset-bootstrap';
    const sqliteToNeo4jRatio =
      activeNeo4jRelationshipCount > 0
        ? activeSnapshotRelationshipCount / activeNeo4jRelationshipCount
        : 1;

    if (activeNeo4jRelationshipCount > 0 && (isBootstrapDataset || activeSnapshotRelationshipCount === 0)) {
      const error = new Error(
        `Scheduled refresh blocked because SQLite active dataset snapshot is empty while Neo4j already contains active relationships (datasetVersionId=${activeDatasetVersionId || 'unknown'}, sqliteActive=${activeSnapshotRelationshipCount}, neo4jActive=${activeNeo4jRelationshipCount}).`
      );
      error.code = 'candidate_integrity_failed';
      throw error;
    }

    if (
      activeNeo4jRelationshipCount > 0 &&
      activeSnapshotRelationshipCount > 0 &&
      sqliteToNeo4jRatio < MIN_ACCEPTABLE_SQLITE_TO_NEO4J_RATIO
    ) {
      const error = new Error(
        `Scheduled refresh blocked because SQLite active dataset appears out of sync with Neo4j (datasetVersionId=${activeDatasetVersionId || 'unknown'}, sqliteActive=${activeSnapshotRelationshipCount}, neo4jActive=${activeNeo4jRelationshipCount}, ratio=${sqliteToNeo4jRatio.toFixed(3)}).`
      );
      error.code = 'candidate_integrity_failed';
      throw error;
    }
  }

  return {
    async run(refreshRunId) {
      const refreshRun = refreshRunAuditService.getRun(refreshRunId);
      const lastPublishedDataset = datasetPublicationService.getActiveDataset();

      try {
        assertScheduledSnapshotSafety({
          lastPublishedDataset,
          refreshRun
        });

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
