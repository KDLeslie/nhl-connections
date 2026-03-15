/* Purpose: Represent one UC-37 ingestion batch and its validation-read status view. */

export const BATCH_PROCESSING_STATUSES = Object.freeze({
  AWAITING_RECOVERY: 'awaiting_recovery',
  COMPLETED: 'completed',
  DEGRADED_INDEXING: 'degraded_indexing',
  PARTIALLY_FAILED: 'partially_failed',
  PROCESSING: 'processing',
  QUERY_READY: 'query_ready',
  RECEIVED: 'received'
});

export const VALIDATION_READ_MODES = Object.freeze({
  CURRENT_QUERY_READY_STATE: 'current_query_ready_state',
  LAST_QUERY_READY_STATE: 'last_query_ready_state'
});

function assertNonEmptyString(value, fieldName) {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new TypeError(`${fieldName} must be a non-empty string.`);
  }
}

/**
 * Create the stored representation of one relationship update batch.
 * @param {{
 *   batchId: string,
 *   sourceSnapshotId: string,
 *   receivedAt: string,
 *   submittedRecordCount: number
 * }} input
 */
export function createRelationshipUpdateBatch(input) {
  assertNonEmptyString(input.batchId, 'batchId');
  assertNonEmptyString(input.sourceSnapshotId, 'sourceSnapshotId');
  assertNonEmptyString(input.receivedAt, 'receivedAt');

  if (!Number.isInteger(input.submittedRecordCount) || input.submittedRecordCount < 0) {
    throw new TypeError('submittedRecordCount must be a non-negative integer.');
  }

  return {
    batchId: input.batchId.trim(),
    conflictedRecordCount: 0,
    failedRecordCount: 0,
    failedRecords: [],
    lagIncident: null,
    playerIds: [],
    processingStatus: BATCH_PROCESSING_STATUSES.RECEIVED,
    queryReadyAt: null,
    receivedAt: input.receivedAt,
    relationshipIds: [],
    sourceSnapshotId: input.sourceSnapshotId.trim(),
    submittedRecordCount: input.submittedRecordCount,
    successfulRecordCount: 0
  };
}

function createFailedRecordView(failedRecord) {
  return {
    affectedPlayerIds: [...failedRecord.affectedPlayerIds],
    failedRecordId: failedRecord.failedRecordId,
    failureReason: failedRecord.failureReason,
    retryStatus: failedRecord.retryStatus
  };
}

/**
 * Convert one stored batch into the admin status response shape.
 * @param {ReturnType<typeof createRelationshipUpdateBatch>} batch
 * @param {{
 *   lagThresholdMinutes: number,
 *   validationReadMode: string
 * }} options
 */
export function createBatchStatusView(batch, { lagThresholdMinutes, validationReadMode }) {
  return {
    batchId: batch.batchId,
    conflictedRecordCount: batch.conflictedRecordCount,
    failedRecordCount: batch.failedRecordCount,
    failedRecords: batch.failedRecords.map(createFailedRecordView),
    lagIncidentOpen:
      Boolean(batch.lagIncident) && batch.lagIncident.incidentStatus !== 'resolved',
    lagThresholdMinutes,
    processingStatus: batch.processingStatus,
    queryReadyAt: batch.queryReadyAt,
    successfulRecordCount: batch.successfulRecordCount,
    validationReadMode
  };
}
