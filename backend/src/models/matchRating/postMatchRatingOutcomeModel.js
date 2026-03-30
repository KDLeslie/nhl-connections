/* Purpose: Define player-visible post-match rating outcome responses for UC-26. */

export const POST_MATCH_OUTCOME_STATUS = Object.freeze([
  'finalized',
  'pending',
  'under_adjudication'
]);

export const POST_MATCH_PENDING_REASON = Object.freeze([
  'none',
  'processing_not_started',
  'persistence_retry',
  'missing_rating_state',
  'adjudication_hold'
]);

export const POST_MATCH_POLICY_LABEL = Object.freeze([
  'standard',
  'provisional',
  'none'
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

export function createPostMatchRatingOutcome({
  postMatchRatingOutcomeId,
  matchId,
  requestingAccountId,
  visibilityScope = 'self_only',
  outcomeStatus,
  pendingReason,
  ratingDelta = null,
  updatedEloRating = null,
  policyLabel,
  messageCode,
  generatedAt
}) {
  assertNonEmptyString(postMatchRatingOutcomeId, 'postMatchRatingOutcomeId');
  assertNonEmptyString(matchId, 'matchId');
  assertNonEmptyString(requestingAccountId, 'requestingAccountId');
  if (visibilityScope !== 'self_only') {
    throw new TypeError('visibilityScope must be self_only.');
  }
  assertEnum(outcomeStatus, POST_MATCH_OUTCOME_STATUS, 'outcomeStatus');
  assertEnum(pendingReason, POST_MATCH_PENDING_REASON, 'pendingReason');
  assertEnum(policyLabel, POST_MATCH_POLICY_LABEL, 'policyLabel');
  assertNonEmptyString(messageCode, 'messageCode');
  assertNonEmptyString(generatedAt, 'generatedAt');

  if (outcomeStatus === 'finalized') {
    if (pendingReason !== 'none') {
      throw new TypeError('pendingReason must be none for finalized outcomes.');
    }
    if (typeof ratingDelta !== 'number' || typeof updatedEloRating !== 'number') {
      throw new TypeError('ratingDelta and updatedEloRating are required for finalized outcomes.');
    }
  }

  if (outcomeStatus !== 'finalized') {
    if (ratingDelta !== null || updatedEloRating !== null) {
      throw new TypeError('ratingDelta and updatedEloRating are only allowed for finalized outcomes.');
    }
  }

  if (outcomeStatus === 'under_adjudication' && pendingReason !== 'adjudication_hold') {
    throw new TypeError('pendingReason must be adjudication_hold for under_adjudication outcomes.');
  }

  if (outcomeStatus === 'pending' && pendingReason === 'adjudication_hold') {
    throw new TypeError('adjudication_hold requires under_adjudication outcomeStatus.');
  }

  return {
    postMatchRatingOutcomeId,
    matchId,
    requestingAccountId,
    visibilityScope,
    outcomeStatus,
    pendingReason,
    ratingDelta,
    updatedEloRating,
    policyLabel,
    messageCode,
    generatedAt
  };
}
