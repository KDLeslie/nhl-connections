/* Purpose: Publish validated UC-38 datasets safely or preserve the last known good fallback when blocked. */

import { createTeammateRelationshipRecord } from '../../models/teammate-relationship-record.js';

function mapSnapshotRecordToRelationship({ datasetVersionId, occurredAt, snapshotRecord }) {
  return createTeammateRelationshipRecord({
    batchId: `refresh-publish::${datasetVersionId}`,
    lastQueryReadyAt: occurredAt,
    lastValidatedFromSourceAt: occurredAt,
    playerAId: snapshotRecord.playerAId,
    playerBId: snapshotRecord.playerBId,
    relationshipId: snapshotRecord.relationshipId,
    sourceSnapshotId: datasetVersionId,
    supportingGameId: snapshotRecord.supportingGameId,
    supportingGameType: snapshotRecord.supportingGameType,
    supportingSeasonLabel: snapshotRecord.supportingSeasonLabel,
    supportingTeamId: snapshotRecord.supportingTeamId
  });
}

/**
 * Create the dataset-publication service.
 * @param {{
 *   clock: { now: () => Date },
 *   datasetVersionRepository: ReturnType<import('./datasetVersionRepository.js').createDatasetVersionRepository>,
 *   playerRelationshipRepository?: ReturnType<import('../../graph/player-relationship-repository.js').createPlayerRelationshipRepository>,
 *   refreshFailureAlertService: ReturnType<import('./refreshFailureAlertService.js').createRefreshFailureAlertService>
 * }} options
 */
export function createDatasetPublicationService({
  clock,
  datasetVersionRepository,
  playerRelationshipRepository,
  refreshFailureAlertService
}) {
  return {
    getActiveDataset() {
      return datasetVersionRepository.getCurrentDatasetOrThrow();
    },
    markFallbackDatasetActive() {
      return datasetVersionRepository.markCurrentDatasetAsLastKnownGood();
    },
    async publishCandidate({ candidateVersion, refreshRunId, sourceCutoffAt }) {
      if (candidateVersion.integrityStatus === 'failed') {
        const error = new Error('The candidate dataset failed integrity checks.');
        error.code = 'candidate_integrity_failed';
        throw error;
      }

      const publishedDataset = datasetVersionRepository.publishCandidate({
        candidateVersionId: candidateVersion.candidateVersionId,
        datasetVersionId: `dataset-${refreshRunId}`,
        publishedAt: clock.now().toISOString(),
        publishedFromRefreshRunId: refreshRunId,
        sourceCutoffAt
      });

      if (playerRelationshipRepository) {
        playerRelationshipRepository.replaceActiveRelationships({
          occurredAt: publishedDataset.publishedAt,
          relationshipRecords: publishedDataset.relationshipSnapshot.map((snapshotRecord) =>
            mapSnapshotRecordToRelationship({
              datasetVersionId: publishedDataset.datasetVersionId,
              occurredAt: publishedDataset.publishedAt,
              snapshotRecord
            })
          )
        });
        await playerRelationshipRepository.waitForIdle();
      }

      refreshFailureAlertService.resolveOpenAlerts();
      return publishedDataset;
    }
  };
}
