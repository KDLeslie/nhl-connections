/* Purpose: Map UC-38 refresh runs and active datasets into stable contract response payloads. */

/**
 * Create the refresh-response mapper.
 */
export function createRefreshResponseMapper() {
  return {
    mapActiveDatasetSelection(selection) {
      return {
        bindingPreserved: selection.bindingPreserved,
        boundMatchId: selection.boundMatchId,
        datasetVersionId: selection.datasetVersionId,
        publicationStatus: selection.publicationStatus,
        publishedAt: selection.publishedAt,
        sourceCutoffAt: selection.sourceCutoffAt
      };
    },
    mapAcceptedRun(refreshRun) {
      return {
        acceptedForProcessing: true,
        refreshRunId: refreshRun.refreshRunId,
        runStatus: refreshRun.runStatus === 'scheduled' ? 'scheduled' : 'fetching',
        sourceCutoffAt: refreshRun.sourceCutoffAt
      };
    },
    mapRunStatus({ activeDataset, alertRaised, metrics, refreshRun }) {
      return {
        activeDatasetPublishedAt: activeDataset.publishedAt,
        activeDatasetSourceCutoffAt: activeDataset.sourceCutoffAt,
        activeDatasetStateAfterRun: refreshRun.activeDatasetStateAfterRun,
        activeDatasetVersionAfterRun: refreshRun.activeDatasetVersionAfterRun,
        actualStartAt: refreshRun.actualStartAt,
        alertRaised,
        completedAt: refreshRun.completedAt,
        failureReason: refreshRun.failureReason,
        freshnessWindowHours: metrics.freshnessWindowHours,
        lastConfirmedByRefreshRunId: refreshRun.refreshRunId,
        metPublicationTarget: metrics.metPublicationTarget,
        publicationChanged: refreshRun.publicationChanged,
        publicationOutcomeReason: refreshRun.publicationOutcomeReason,
        publishedWithinTargetMinutes: metrics.publicationLatencyMinutes,
        refreshRunId: refreshRun.refreshRunId,
        runStatus: refreshRun.runStatus,
        scheduledStartAt: refreshRun.scheduledStartAt,
        withinFreshnessWindow: metrics.withinFreshnessWindow
      };
    }
  };
}

