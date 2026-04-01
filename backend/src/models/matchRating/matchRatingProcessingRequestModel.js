/* Purpose: Define UC-26 match rating processing request state and validation helpers. */

export const MATCH_RATING_MATCH_STATUS = Object.freeze([
  'finalized_valid',
  'invalidated',
  'under_adjudication'
]);

export const MATCH_RATING_PROCESSING_STATUS = Object.freeze([
  'pending_retrieval',
  'calculating',
  'pending_persistence',
  'completed',
  'held_for_adjudication',
  'held_for_missing_rating_state'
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

export function createMatchRatingProcessingRequest({
  processingRequestId,
  matchId,
  authoritativeResultId,
  participantCount,
  matchStatusAtStart,
  processingStatus,
  triggeredAt,
  completedAt = null
}) {
  assertNonEmptyString(processingRequestId, 'processingRequestId');
  assertNonEmptyString(matchId, 'matchId');
  assertNonEmptyString(authoritativeResultId, 'authoritativeResultId');
  if (participantCount !== 2) {
    throw new TypeError('participantCount must be 2 for UC-26.');
  }
  assertEnum(matchStatusAtStart, MATCH_RATING_MATCH_STATUS, 'matchStatusAtStart');
  assertEnum(processingStatus, MATCH_RATING_PROCESSING_STATUS, 'processingStatus');
  assertNonEmptyString(triggeredAt, 'triggeredAt');

  return {
    processingRequestId,
    matchId,
    authoritativeResultId,
    participantCount,
    matchStatusAtStart,
    processingStatus,
    triggeredAt,
    completedAt
  };
}
