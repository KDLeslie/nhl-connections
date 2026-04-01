/* Purpose: Record UC-38 refresh-run lifecycle metadata, fallback visibility, and active dataset outcomes. */

import { ApiError } from '../../api/error-handler.js';
import {
  ACTIVE_DATASET_STATES,
  DAILY_REFRESH_RUN_STATUSES,
  DAILY_REFRESH_TRIGGER_TYPES
} from '../../models/datasetRefresh/index.js';

/**
 * Create the refresh-run audit service.
 * @param {{
 *   clock: { now: () => Date },
 *   datasetVersionRepository: ReturnType<import('./datasetVersionRepository.js').createDatasetVersionRepository>,
 *   refreshRunRepository: ReturnType<import('./refreshRunRepository.js').createRefreshRunRepository>
 * }} options
 */
export function createRefreshRunAuditService({
  clock,
  datasetVersionRepository,
  refreshRunRepository
}) {
  function getCurrentDatasetMetadata() {
    if (typeof datasetVersionRepository.getCurrentDatasetMetadataOrThrow === 'function') {
      return datasetVersionRepository.getCurrentDatasetMetadataOrThrow();
    }

    return datasetVersionRepository.getCurrentDatasetOrThrow();
  }

  return {
    completeFailedRun({ classification, refreshRunId }) {
      const fallbackDataset = datasetVersionRepository.markCurrentDatasetAsLastKnownGood();
      return refreshRunRepository.updateRun(refreshRunId, {
        activeDatasetStateAfterRun: ACTIVE_DATASET_STATES.LAST_KNOWN_GOOD,
        activeDatasetVersionAfterRun: fallbackDataset.datasetVersionId,
        completedAt: clock.now().toISOString(),
        failureReason: classification.failureReason,
        publicationChanged: false,
        publicationOutcomeReason: classification.failureReason,
        runStatus: classification.runStatus
      });
    },
    completeNoChangeRun(refreshRunId) {
      const currentDataset = getCurrentDatasetMetadata();
      return refreshRunRepository.updateRun(refreshRunId, {
        activeDatasetStateAfterRun: ACTIVE_DATASET_STATES.LAST_KNOWN_GOOD,
        activeDatasetVersionAfterRun: currentDataset.datasetVersionId,
        completedAt: clock.now().toISOString(),
        publicationChanged: false,
        publicationOutcomeReason: 'no_qualifying_source_changes',
        runStatus: DAILY_REFRESH_RUN_STATUSES.COMPLETED_NO_CHANGE
      });
    },
    completePublishedRun({ publishedDataset, refreshRunId }) {
      return refreshRunRepository.updateRun(refreshRunId, {
        activeDatasetStateAfterRun: ACTIVE_DATASET_STATES.NEWLY_PUBLISHED,
        activeDatasetVersionAfterRun: publishedDataset.datasetVersionId,
        completedAt: clock.now().toISOString(),
        failureReason: null,
        publicationChanged: true,
        publicationOutcomeReason: 'published_new_dataset_version',
        runStatus: DAILY_REFRESH_RUN_STATUSES.PUBLISHED
      });
    },
    createRun({ scheduledStartAt, sourceCutoffAt, triggerType }) {
      const activeRun = refreshRunRepository.findInProgressRun();
      if (activeRun) {
        throw new ApiError({
          errorCode: 'dataset_refresh_run_in_progress',
          message: `Refresh run ${activeRun.refreshRunId} is still in progress.`,
          status: 409
        });
      }

      const currentDataset = getCurrentDatasetMetadata();
      return refreshRunRepository.createRun({
        activeDatasetStateAfterRun: ACTIVE_DATASET_STATES.LAST_KNOWN_GOOD,
        activeDatasetVersionAfterRun: currentDataset.datasetVersionId,
        actualStartAt: clock.now().toISOString(),
        publicationChanged: false,
        refreshRunId: `refresh-${clock.now().toISOString()}-${triggerType}`,
        runStatus: DAILY_REFRESH_RUN_STATUSES.SCHEDULED,
        scheduledStartAt,
        sourceCutoffAt,
        triggerType:
          triggerType === 'scheduled'
            ? DAILY_REFRESH_TRIGGER_TYPES.SCHEDULED_DAILY
            : DAILY_REFRESH_TRIGGER_TYPES.MANUAL_RECOVERY
      });
    },
    getRun(refreshRunId) {
      return refreshRunRepository.getRun(refreshRunId);
    },
    findInProgressRun() {
      return refreshRunRepository.findInProgressRun();
    },
    hasOpenAlert(refreshRunId) {
      return refreshRunRepository.hasOpenAlertForRunId(refreshRunId);
    },
    markRunStatus(refreshRunId, runStatus) {
      return refreshRunRepository.updateRun(refreshRunId, { runStatus });
    }
  };
}
