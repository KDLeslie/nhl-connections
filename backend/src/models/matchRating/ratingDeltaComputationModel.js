/* Purpose: Define rating delta computation records for UC-26 outcomes. */

export const MATCH_RATING_OUTCOMES = Object.freeze([
  'win',
  'loss',
  'draw',
  'adjudication_hold'
]);

export const RATING_COMPUTATION_STATUS = Object.freeze([
  'calculated',
  'withheld',
  'pending_retry',
  'finalized'
]);

export const MATCH_RATING_POLICY_TYPES = Object.freeze([
  'standard',
  'provisional'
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

export function createRatingDeltaComputation({
  ratingDeltaComputationId,
  processingRequestId,
  participantAccountId,
  preMatchEloRating,
  expectedOutcomeProfile,
  actualOutcome,
  appliedPolicyType,
  ratingDelta = null,
  postMatchEloRating = null,
  computationStatus,
  computedAt
}) {
  assertNonEmptyString(ratingDeltaComputationId, 'ratingDeltaComputationId');
  assertNonEmptyString(processingRequestId, 'processingRequestId');
  assertNonEmptyString(participantAccountId, 'participantAccountId');
  if (typeof preMatchEloRating !== 'number') {
    throw new TypeError('preMatchEloRating must be a number.');
  }
  assertNonEmptyString(expectedOutcomeProfile, 'expectedOutcomeProfile');
  assertEnum(actualOutcome, MATCH_RATING_OUTCOMES, 'actualOutcome');
  assertEnum(appliedPolicyType, MATCH_RATING_POLICY_TYPES, 'appliedPolicyType');
  assertEnum(computationStatus, RATING_COMPUTATION_STATUS, 'computationStatus');
  assertNonEmptyString(computedAt, 'computedAt');

  const needsValues = ['calculated', 'pending_retry', 'finalized'].includes(computationStatus);
  if (needsValues) {
    if (typeof ratingDelta !== 'number' || typeof postMatchEloRating !== 'number') {
      throw new TypeError('ratingDelta and postMatchEloRating are required for computed outcomes.');
    }
  }

  return {
    ratingDeltaComputationId,
    processingRequestId,
    participantAccountId,
    preMatchEloRating,
    expectedOutcomeProfile,
    actualOutcome,
    appliedPolicyType,
    ratingDelta,
    postMatchEloRating,
    computationStatus,
    computedAt
  };
}
