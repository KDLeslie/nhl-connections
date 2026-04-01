/* Purpose: Define participant rating state evaluation records for UC-26 processing. */

export const PARTICIPANT_RATING_STATE_AVAILABILITY = Object.freeze([
  'available',
  'missing',
  'invalid'
]);

export const PARTICIPANT_RATING_POLICY_TYPES = Object.freeze([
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

export function createParticipantRatingState({
  participantRatingStateId,
  processingRequestId,
  participantAccountId,
  participantRole,
  ratingPolicyType,
  currentEloRating = null,
  stateAvailability,
  evaluatedAt
}) {
  assertNonEmptyString(participantRatingStateId, 'participantRatingStateId');
  assertNonEmptyString(processingRequestId, 'processingRequestId');
  assertNonEmptyString(participantAccountId, 'participantAccountId');
  assertNonEmptyString(participantRole, 'participantRole');
  if (participantRole !== 'registered_user') {
    throw new TypeError('participantRole must be registered_user for UC-26.');
  }
  assertEnum(ratingPolicyType, PARTICIPANT_RATING_POLICY_TYPES, 'ratingPolicyType');
  assertEnum(stateAvailability, PARTICIPANT_RATING_STATE_AVAILABILITY, 'stateAvailability');
  assertNonEmptyString(evaluatedAt, 'evaluatedAt');

  if (stateAvailability === 'available' && typeof currentEloRating !== 'number') {
    throw new TypeError('currentEloRating is required when stateAvailability is available.');
  }

  return {
    participantRatingStateId,
    processingRequestId,
    participantAccountId,
    participantRole,
    ratingPolicyType,
    currentEloRating,
    stateAvailability,
    evaluatedAt
  };
}
