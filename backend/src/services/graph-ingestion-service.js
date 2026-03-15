/* Purpose: Orchestrate UC-37 batch ingestion, reconciliation, lag handling, and status views. */

import { ApiError } from '../api/error-handler.js';
import { createCanonicalPlayerRecord } from '../models/canonical-player-record.js';
import {
  createIndexingLagIncident,
  markIndexingLagMitigating,
  resolveIndexingLagIncident
} from '../models/indexing-lag-incident.js';
import {
  BATCH_PROCESSING_STATUSES,
  VALIDATION_READ_MODES,
  createBatchStatusView,
  createRelationshipUpdateBatch
} from '../models/relationship-update-batch.js';
import { createTeammateRelationshipRecord } from '../models/teammate-relationship-record.js';
import { createFailedRelationshipRecord } from '../models/failed-relationship-record.js';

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

function createWriteFailureRecord({ batchId, occurredAt, relationshipRecord }) {
  return createFailedRelationshipRecord({
    affectedPlayerIds: [relationshipRecord.playerAId, relationshipRecord.playerBId],
    batchId,
    failedRecordId: `${batchId}::write_failure::${relationshipRecord.supportingGameId}`,
    failureReason: 'graph_write_failed',
    lastAttemptAt: occurredAt,
    relationshipRecord
  });
}

function createMissingPlayerFailureRecord({ batchId, occurredAt, relationshipRecord }) {
  return createFailedRelationshipRecord({
    affectedPlayerIds: [relationshipRecord.playerAId, relationshipRecord.playerBId],
    batchId,
    failedRecordId: `${batchId}::missing_player::${relationshipRecord.supportingGameId}`,
    failureReason: 'missing_canonical_player',
    lastAttemptAt: occurredAt,
    relationshipRecord
  });
}

/**
 * Create the graph-ingestion service.
 * @param {{
 *   clock: { now: () => Date },
 *   config: ReturnType<import('../config/graph-maintenance-config.js').getGraphMaintenanceConfig>,
 *   graphMaintenanceObservabilityService: ReturnType<import('./graph-maintenance-observability-service.js').createGraphMaintenanceObservabilityService>,
 *   identityResolutionService: ReturnType<import('./canonical-player-identity-resolution-service.js').createCanonicalPlayerIdentityResolutionService>,
 *   playerRelationshipRepository: ReturnType<import('../graph/player-relationship-repository.js').createPlayerRelationshipRepository>,
 *   testControls?: {
 *     graphFailureModesByGameId?: Record<string, string>,
 *     graphLagBatchIds?: Record<string, boolean> | Set<string> | string[]
 *   }
 * }} options
 */
export function createGraphIngestionService({
  clock,
  config,
  graphMaintenanceObservabilityService,
  identityResolutionService,
  playerRelationshipRepository,
  testControls = {}
}) {
  const batches = new Map();

  function assertBatchExists(batchId) {
    const batch = batches.get(batchId);
    if (!batch) {
      throw new ApiError({
        errorCode: 'graph_batch_not_found',
        message: `No graph-ingestion batch exists for ${batchId}.`,
        status: 404
      });
    }

    return batch;
  }

  function hasOpenLagIncident() {
    return Array.from(batches.values()).some(
      (batch) => batch.lagIncident && batch.lagIncident.incidentStatus !== 'resolved'
    );
  }

  function getValidationReadMode() {
    return hasOpenLagIncident()
      ? VALIDATION_READ_MODES.LAST_QUERY_READY_STATE
      : VALIDATION_READ_MODES.CURRENT_QUERY_READY_STATE;
  }

  function commitBatchSnapshot(batch, occurredAt) {
    if (batch.relationshipIds.length > 0) {
      playerRelationshipRepository.markRelationshipsQueryReady({
        occurredAt,
        relationshipIds: batch.relationshipIds
      });
      playerRelationshipRepository.commitQueryReadySnapshot({ occurredAt });
      batch.queryReadyAt = occurredAt;
    }
  }

  function recordFailures(batch) {
    batch.failedRecords.forEach((failedRecord) => {
      graphMaintenanceObservabilityService.recordFailedRecord({
        affectedPlayerIds: failedRecord.affectedPlayerIds,
        batchId: batch.batchId,
        failedRecordId: failedRecord.failedRecordId,
        failureReason: failedRecord.failureReason
      });

      if (failedRecord.retryStatus === 'manual_intervention_required') {
        graphMaintenanceObservabilityService.recordManualInterventionRequired({
          batchId: batch.batchId,
          failedRecordId: failedRecord.failedRecordId
        });
      }
    });
  }

  return {
    appendRecoveredRelationships({ batchId, occurredAt, relationshipIds }) {
      const batch = assertBatchExists(batchId);
      const deduplicatedRelationshipIds = [...new Set([...batch.relationshipIds, ...relationshipIds])];
      batch.relationshipIds = deduplicatedRelationshipIds;
      commitBatchSnapshot(batch, occurredAt);
    },
    getBatchRecord(batchId) {
      return assertBatchExists(batchId);
    },
    getBatchStatus(batchId) {
      return createBatchStatusView(assertBatchExists(batchId), {
        lagThresholdMinutes: config.indexLagThresholdMinutes,
        validationReadMode: getValidationReadMode()
      });
    },
    getValidationReadMode,
    markLagMitigating(batchId) {
      const batch = assertBatchExists(batchId);
      if (batch.lagIncident && batch.lagIncident.incidentStatus === 'open') {
        batch.lagIncident = markIndexingLagMitigating(batch.lagIncident);
      }
      return batch.lagIncident;
    },
    replaceFailedRecords({ batchId, failedRecords, occurredAt }) {
      const batch = assertBatchExists(batchId);
      batch.failedRecords = failedRecords;
      batch.failedRecordCount = failedRecords.length;
      if (failedRecords.length === 0 && (!batch.lagIncident || batch.lagIncident.incidentStatus === 'resolved')) {
        batch.processingStatus = BATCH_PROCESSING_STATUSES.COMPLETED;
        batch.queryReadyAt = occurredAt;
        graphMaintenanceObservabilityService.recordBatchCompleted({
          batchId,
          completedAt: occurredAt
        });
      } else if (failedRecords.length > 0) {
        batch.processingStatus = BATCH_PROCESSING_STATUSES.AWAITING_RECOVERY;
      }
    },
    resolveLag(batchId) {
      const batch = assertBatchExists(batchId);
      if (!batch.lagIncident || batch.lagIncident.incidentStatus === 'resolved') {
        return this.getBatchStatus(batchId);
      }

      const occurredAt = clock.now().toISOString();
      batch.lagIncident = resolveIndexingLagIncident(batch.lagIncident, occurredAt);
      commitBatchSnapshot(batch, occurredAt);
      batch.processingStatus =
        batch.failedRecords.length > 0
          ? BATCH_PROCESSING_STATUSES.AWAITING_RECOVERY
          : BATCH_PROCESSING_STATUSES.COMPLETED;

      graphMaintenanceObservabilityService.recordLagIncidentResolved({
        batchId,
        resolvedAt: occurredAt
      });

      if (batch.failedRecords.length === 0) {
        graphMaintenanceObservabilityService.recordBatchCompleted({
          batchId,
          completedAt: occurredAt
        });
      }

      return this.getBatchStatus(batchId);
    },
    submitBatch({ batchId, playerRecords, relationshipRecords, sourceSnapshotId }) {
      if (batches.has(batchId)) {
        throw new ApiError({
          errorCode: 'graph_batch_already_exists',
          message: `A graph-ingestion batch already exists for ${batchId}.`,
          status: 409
        });
      }

      const occurredAt = clock.now().toISOString();
      const batch = createRelationshipUpdateBatch({
        batchId,
        receivedAt: occurredAt,
        sourceSnapshotId,
        submittedRecordCount: playerRecords.length + relationshipRecords.length
      });
      batch.processingStatus = BATCH_PROCESSING_STATUSES.PROCESSING;
      batches.set(batchId, batch);

      graphMaintenanceObservabilityService.recordBatchAccepted({
        batchId,
        submittedRecordCount: batch.submittedRecordCount
      });

      const resolutionResult = identityResolutionService.isolateConflictedRecords({
        batchId,
        occurredAt,
        playerRecords,
        relationshipRecords
      });

      batch.conflictedRecordCount = resolutionResult.failedRecords.length;
      batch.failedRecords = [...resolutionResult.failedRecords];
      batch.playerIds = resolutionResult.safePlayerRecords.map(
        (playerRecord) => playerRecord.canonicalPlayerId
      );

      resolutionResult.safePlayerRecords.forEach((playerRecord) => {
        playerRelationshipRepository.upsertCanonicalPlayer(
          createCanonicalPlayerRecord({
            ...playerRecord,
            lastGraphWriteAt: occurredAt,
            lastSourceUpdateAt: occurredAt
          })
        );
      });

      const scopedPlayerIds = new Set(batch.playerIds);
      const activeRelationshipIds = new Set();

      resolutionResult.safeRelationshipRecords.forEach((relationshipRecord) => {
        if (
          !scopedPlayerIds.has(relationshipRecord.playerAId) ||
          !scopedPlayerIds.has(relationshipRecord.playerBId)
        ) {
          batch.failedRecords.push(
            createMissingPlayerFailureRecord({
              batchId,
              occurredAt,
              relationshipRecord
            })
          );
          return;
        }

        if (getToggleValue(testControls.graphFailureModesByGameId, relationshipRecord.supportingGameId)) {
          batch.failedRecords.push(
            createWriteFailureRecord({
              batchId,
              occurredAt,
              relationshipRecord
            })
          );
          return;
        }

        const relationship = createTeammateRelationshipRecord({
          ...relationshipRecord,
          batchId,
          lastValidatedFromSourceAt: occurredAt,
          sourceSnapshotId
        });
        playerRelationshipRepository.upsertTeammateRelationship(relationship);
        activeRelationshipIds.add(relationship.relationshipId);
      });

      batch.relationshipIds = [...activeRelationshipIds];
      batch.successfulRecordCount = batch.relationshipIds.length;
      batch.failedRecordCount = batch.failedRecords.length;

      playerRelationshipRepository.deactivateRelationshipsForPlayers({
        activeRelationshipIds,
        occurredAt,
        playerIds: scopedPlayerIds,
        sourceSnapshotId
      });

      if (getToggleValue(testControls.graphLagBatchIds, batchId)) {
        batch.lagIncident = createIndexingLagIncident({
          batchId,
          detectedAt: occurredAt
        });
        batch.processingStatus = BATCH_PROCESSING_STATUSES.DEGRADED_INDEXING;

        graphMaintenanceObservabilityService.recordLagIncidentOpened({
          batchId,
          validationReadMode: VALIDATION_READ_MODES.LAST_QUERY_READY_STATE
        });
      } else {
        commitBatchSnapshot(batch, occurredAt);
        batch.processingStatus =
          batch.failedRecordCount > 0
            ? BATCH_PROCESSING_STATUSES.AWAITING_RECOVERY
            : BATCH_PROCESSING_STATUSES.QUERY_READY;

        graphMaintenanceObservabilityService.recordBatchQueryReady({
          batchId,
          queryReadyAt: occurredAt
        });

        if (batch.failedRecordCount === 0) {
          graphMaintenanceObservabilityService.recordBatchCompleted({
            batchId,
            completedAt: occurredAt
          });
        }
      }

      recordFailures(batch);

      return {
        acceptedForProcessing: true,
        batchId,
        conflictedRecordIsolationEnabled: true,
        processingStatus: BATCH_PROCESSING_STATUSES.PROCESSING,
        submittedRecordCount: batch.submittedRecordCount
      };
    },
    waitForPersistence() {
      return playerRelationshipRepository.waitForIdle();
    }
  };
}
