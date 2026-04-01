/* Purpose: Define persistence attempt records for match rating application in UC-26. */

export const MATCH_RATING_PERSISTENCE_STATUS = Object.freeze([
  'pending',
  'persisted',
  'failed_retryable',
  'neutralized_after_invalidation'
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

export function createMatchRatingPersistenceAttempt({
  persistenceAttemptId,
  ratingDeltaComputationId,
  attemptNumber,
  attemptStatus,
  attemptedAt,
  resolvedAt = null
}) {
  assertNonEmptyString(persistenceAttemptId, 'persistenceAttemptId');
  assertNonEmptyString(ratingDeltaComputationId, 'ratingDeltaComputationId');
  if (!Number.isInteger(attemptNumber) || attemptNumber < 1) {
    throw new TypeError('attemptNumber must be a positive integer.');
  }
  assertEnum(attemptStatus, MATCH_RATING_PERSISTENCE_STATUS, 'attemptStatus');
  assertNonEmptyString(attemptedAt, 'attemptedAt');

  return {
    persistenceAttemptId,
    ratingDeltaComputationId,
    attemptNumber,
    attemptStatus,
    attemptedAt,
    resolvedAt
  };
}
