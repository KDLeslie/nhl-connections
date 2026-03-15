/* Purpose: Represent graph-write failures that remain visible for retry or manual intervention. */

export const FAILED_RETRY_STATUSES = Object.freeze({
  MANUAL_INTERVENTION_REQUIRED: 'manual_intervention_required',
  PENDING: 'pending',
  RESOLVED: 'resolved',
  RETRYING: 'retrying'
});

function assertNonEmptyString(value, fieldName) {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new TypeError(`${fieldName} must be a non-empty string.`);
  }
}

/**
 * Create one failed relationship record.
 * @param {{
 *   failedRecordId: string,
 *   batchId: string,
 *   affectedPlayerIds: string[],
 *   failureReason: string,
 *   retryStatus?: string,
 *   lastAttemptAt?: string | null,
 *   relationshipRecord?: Record<string, unknown> | null,
 *   resolvedAt?: string | null
 * }} input
 */
export function createFailedRelationshipRecord(input) {
  assertNonEmptyString(input.failedRecordId, 'failedRecordId');
  assertNonEmptyString(input.batchId, 'batchId');
  assertNonEmptyString(input.failureReason, 'failureReason');

  if (!Array.isArray(input.affectedPlayerIds) || input.affectedPlayerIds.length === 0) {
    throw new TypeError('affectedPlayerIds must include at least one player identifier.');
  }

  return {
    affectedPlayerIds: [...new Set(input.affectedPlayerIds.map((value) => String(value).trim()))],
    batchId: input.batchId.trim(),
    failedRecordId: input.failedRecordId.trim(),
    failureReason: input.failureReason.trim(),
    lastAttemptAt: input.lastAttemptAt ?? null,
    relationshipRecord: input.relationshipRecord ?? null,
    resolvedAt: input.resolvedAt ?? null,
    retryStatus: input.retryStatus ?? FAILED_RETRY_STATUSES.PENDING
  };
}

/**
 * Mark a failed record as retrying.
 * @param {ReturnType<typeof createFailedRelationshipRecord>} failedRecord
 * @param {string} attemptedAt
 */
export function markFailedRelationshipRetrying(failedRecord, attemptedAt) {
  return {
    ...failedRecord,
    lastAttemptAt: attemptedAt,
    retryStatus: FAILED_RETRY_STATUSES.RETRYING
  };
}

/**
 * Mark a failed record as resolved.
 * @param {ReturnType<typeof createFailedRelationshipRecord>} failedRecord
 * @param {string} resolvedAt
 */
export function markFailedRelationshipResolved(failedRecord, resolvedAt) {
  return {
    ...failedRecord,
    resolvedAt,
    retryStatus: FAILED_RETRY_STATUSES.RESOLVED
  };
}

/**
 * Mark a failed record as requiring manual intervention.
 * @param {ReturnType<typeof createFailedRelationshipRecord>} failedRecord
 * @param {string} attemptedAt
 */
export function markFailedRelationshipManualInterventionRequired(failedRecord, attemptedAt) {
  return {
    ...failedRecord,
    lastAttemptAt: attemptedAt,
    retryStatus: FAILED_RETRY_STATUSES.MANUAL_INTERVENTION_REQUIRED
  };
}
