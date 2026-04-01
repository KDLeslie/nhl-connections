/* Purpose: Define reconciliation items for retryable UC-26 rating persistence. */

export const RATING_RECONCILIATION_STATUS = Object.freeze([
  'pending_retry',
  'completed',
  'canceled_for_adjudication'
]);

export const RATING_RECONCILIATION_REASON = Object.freeze([
  'storage_failure',
  'missing_rating_state',
  'adjudication_hold'
]);

function assertNonEmptyString(value, fieldName) {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new TypeError(`${fieldName} must be a non-empty string.`);
  }
}

function assertEnum(value, allowed, fieldName) {
  if (!allowed.includes(value)) {
    throw new TypeError(`${fieldName} must be one of ${allowed.join(', ')}.`);
  }
}

export function createRatingReconciliationItem({
  reconciliationItemId,
  processingRequestId,
  participantAccountId,
  reconciliationStatus,
  pendingReason,
  nextRetryAt = null,
  createdAt,
  resolvedAt = null
}) {
  assertNonEmptyString(reconciliationItemId, 'reconciliationItemId');
  assertNonEmptyString(processingRequestId, 'processingRequestId');
  assertNonEmptyString(participantAccountId, 'participantAccountId');
  assertEnum(reconciliationStatus, RATING_RECONCILIATION_STATUS, 'reconciliationStatus');
  assertEnum(pendingReason, RATING_RECONCILIATION_REASON, 'pendingReason');
  assertNonEmptyString(createdAt, 'createdAt');

  return {
    reconciliationItemId,
    processingRequestId,
    participantAccountId,
    reconciliationStatus,
    pendingReason,
    nextRetryAt,
    createdAt,
    resolvedAt
  };
}
