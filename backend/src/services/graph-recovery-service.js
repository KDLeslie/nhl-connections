/* Purpose: Retry failed relationship writes while preserving successful query-ready graph state. */

import { ApiError } from '../api/error-handler.js';
import {
  markFailedRelationshipManualInterventionRequired,
  markFailedRelationshipResolved,
  markFailedRelationshipRetrying
} from '../models/failed-relationship-record.js';
import { createTeammateRelationshipRecord } from '../models/teammate-relationship-record.js';

function getToggleValue(toggleCollection, key) {
  if (!toggleCollection) {
    return undefined;
  }

  if (toggleCollection instanceof Set) {
    return toggleCollection.has(key);
  }

  if (Array.isArray(toggleCollection)) {
    return toggleCollection.includes(key);
  }

  return toggleCollection[key];
}

/**
 * Create the graph-recovery service.
 * @param {{
 *   clock: { now: () => Date },
 *   graphIngestionService: ReturnType<import('./graph-ingestion-service.js').createGraphIngestionService>,
 *   graphMaintenanceObservabilityService: ReturnType<import('./graph-maintenance-observability-service.js').createGraphMaintenanceObservabilityService>,
 *   playerRelationshipRepository: ReturnType<import('../graph/player-relationship-repository.js').createPlayerRelationshipRepository>,
 *   testControls?: {
 *     graphFailureModesByGameId?: Record<string, string>
 *   }
 * }} options
 */
export function createGraphRecoveryService({
  clock,
  graphIngestionService,
  graphMaintenanceObservabilityService,
  playerRelationshipRepository,
  testControls = {}
}) {
  function selectTargetFailedRecords(batch, retryMode, failedRecordIds) {
    if (retryMode === 'all_pending') {
      return batch.failedRecords.filter(
        (failedRecord) =>
          failedRecord.retryStatus === 'pending' ||
          failedRecord.retryStatus === 'manual_intervention_required'
      );
    }

    const selectedRecords = failedRecordIds.map((failedRecordId) => {
      const failedRecord = batch.failedRecords.find(
        (candidate) => candidate.failedRecordId === failedRecordId
      );
      if (!failedRecord) {
        throw new ApiError({
          errorCode: 'failed_record_not_found',
          message: `No failed relationship record exists for ${failedRecordId}.`,
          status: 404
        });
      }

      return failedRecord;
    });

    return selectedRecords;
  }

  return {
    retryFailedRecords({ batchId, failedRecordIds, retryMode }) {
      const batch = graphIngestionService.getBatchRecord(batchId);
      const occurredAt = clock.now().toISOString();
      const targetFailedRecords = selectTargetFailedRecords(batch, retryMode, failedRecordIds);
      const resolvedFailedRecordIds = new Set();
      const unresolvedById = new Map();
      const recoveredRelationshipIds = [];

      targetFailedRecords.forEach((failedRecord) => {
        const retryingRecord = markFailedRelationshipRetrying(failedRecord, occurredAt);
        const failureMode = getToggleValue(
          testControls.graphFailureModesByGameId,
          failedRecord.relationshipRecord?.supportingGameId
        );

        if (failureMode) {
          const unresolvedRecord = markFailedRelationshipManualInterventionRequired(
            retryingRecord,
            occurredAt
          );
          unresolvedById.set(unresolvedRecord.failedRecordId, unresolvedRecord);
          graphMaintenanceObservabilityService.recordManualInterventionRequired({
            batchId,
            failedRecordId: unresolvedRecord.failedRecordId
          });
          return;
        }

        const relationship = createTeammateRelationshipRecord({
          ...failedRecord.relationshipRecord,
          batchId,
          lastValidatedFromSourceAt: occurredAt,
          sourceSnapshotId: batch.sourceSnapshotId
        });
        playerRelationshipRepository.upsertTeammateRelationship(relationship);
        recoveredRelationshipIds.push(relationship.relationshipId);
        resolvedFailedRecordIds.add(failedRecord.failedRecordId);
        markFailedRelationshipResolved(retryingRecord, occurredAt);
      });

      const updatedFailedRecords = batch.failedRecords
        .filter((failedRecord) => !resolvedFailedRecordIds.has(failedRecord.failedRecordId))
        .map(
          (failedRecord) =>
            unresolvedById.get(failedRecord.failedRecordId) ?? failedRecord
        );

      if (recoveredRelationshipIds.length > 0) {
        batch.successfulRecordCount += recoveredRelationshipIds.length;
        graphIngestionService.appendRecoveredRelationships({
          batchId,
          occurredAt,
          relationshipIds: recoveredRelationshipIds
        });
      }

      graphIngestionService.replaceFailedRecords({
        batchId,
        failedRecords: updatedFailedRecords,
        occurredAt
      });

      return {
        batchId,
        postRetryStatus: updatedFailedRecords.length === 0 ? 'completed' : 'manual_intervention_required',
        retryStarted: true,
        targetRecordCount: targetFailedRecords.length,
        unresolvedRecordsRemain: updatedFailedRecords.length > 0
      };
    },
    waitForPersistence() {
      return playerRelationshipRepository.waitForIdle();
    }
  };
}
