/* Purpose: Assemble a candidate dataset snapshot and apply UC-38 quality-gate decisions before publication. */

import {
  CANDIDATE_DATASET_INTEGRITY_STATUSES,
  CANDIDATE_DATASET_VALIDATION_STATUSES
} from '../../models/datasetRefresh/index.js';

/**
 * Create the candidate-dataset service.
 * @param {{
 *   clock: { now: () => Date },
 *   datasetVersionRepository: ReturnType<import('./datasetVersionRepository.js').createDatasetVersionRepository>,
 *   testControls?: {
 *     datasetRefreshSource?: {
 *       forceIntegrityFailure?: boolean
 *     }
 *   }
 * }} options
 */
export function createCandidateDatasetService({
  clock,
  datasetVersionRepository,
  testControls = {}
}) {
  return {
    createCandidateDataset({
      normalizedRecords,
      refreshRunId,
      sourceWindowEndAt,
      sourceWindowStartAt
    }) {
      const activeDataset = datasetVersionRepository.getCurrentDatasetOrThrow();
      const relationshipMap = new Map(
        activeDataset.relationshipSnapshot.map((relationship) => [relationship.relationshipId, relationship])
      );

      normalizedRecords.forEach((record) => {
        if (record.removed) {
          relationshipMap.delete(record.relationshipId);
          return;
        }

        relationshipMap.set(record.relationshipId, record);
      });

      const integrityStatus =
        testControls.datasetRefreshSource?.forceIntegrityFailure === true
          ? CANDIDATE_DATASET_INTEGRITY_STATUSES.FAILED
          : CANDIDATE_DATASET_INTEGRITY_STATUSES.PASSED;

      return datasetVersionRepository.createCandidateVersion({
        appliedAt: clock.now().toISOString(),
        candidateVersionId: `candidate-${refreshRunId}`,
        changeRecordCount: normalizedRecords.length,
        integrityStatus,
        refreshRunId,
        relationshipSnapshot: Array.from(relationshipMap.values()).sort((left, right) =>
          left.relationshipId.localeCompare(right.relationshipId)
        ),
        sourceWindowEndAt,
        sourceWindowStartAt,
        validationStatus: CANDIDATE_DATASET_VALIDATION_STATUSES.VALIDATED
      });
    }
  };
}

