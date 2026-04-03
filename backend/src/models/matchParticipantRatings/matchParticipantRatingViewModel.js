/* Purpose: Define stable participant-rating item states and label keys for UC-027 roster rendering. */
import { randomUUID } from 'node:crypto';

export const MATCH_PARTICIPANT_RATING_STATES = Object.freeze([
  'exact_rating',
  'provisional_unrated',
  'rating_hidden',
  'temporarily_unavailable'
]);
export const MATCH_PARTICIPANT_RATING_LABEL_KEYS = Object.freeze({
  exact_rating: 'EXACT_RATING',
  provisional_unrated: 'PROVISIONAL_OR_UNRATED',
  rating_hidden: 'RATING_HIDDEN',
  temporarily_unavailable: 'RATING_TEMPORARILY_UNAVAILABLE'
});
export const MATCH_PARTICIPANT_RATING_POLICY_REASONS = Object.freeze([
  'no_established_rating',
  'non_ranked_restriction',
  'privacy_restriction',
  'exact_rating_display',
  'retrieval_temporarily_unavailable'
]);

function assertNonEmptyString(value, fieldName) {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new TypeError(`${fieldName} must be a non-empty string.`);
  }
}

function assertEnum(value, fieldName, allowedValues) {
  if (!allowedValues.includes(value)) {
    throw new TypeError(`${fieldName} must be one of ${allowedValues.join(', ')}.`);
  }
}

/**
 * Resolve one canonical label key for the provided rating state.
 * @param {'exact_rating' | 'provisional_unrated' | 'rating_hidden' | 'temporarily_unavailable'} ratingState
 */
export function toMatchParticipantRatingLabelKey(ratingState) {
  assertEnum(ratingState, 'ratingState', MATCH_PARTICIPANT_RATING_STATES);
  return MATCH_PARTICIPANT_RATING_LABEL_KEYS[ratingState];
}

/**
 * Build one normalized participant-rating item for API responses.
 * @param {{
 *   displayName: string,
 *   exactEloRating?: number | null,
 *   generatedAt: string,
 *   isCurrentRosterMember?: boolean,
 *   participantId: string,
 *   policyReason: 'no_established_rating' | 'non_ranked_restriction' | 'privacy_restriction' | 'exact_rating_display' | 'retrieval_temporarily_unavailable',
 *   ratingState: 'exact_rating' | 'provisional_unrated' | 'rating_hidden' | 'temporarily_unavailable',
 *   requestId: string,
 *   stateLabelKey?: 'EXACT_RATING' | 'PROVISIONAL_OR_UNRATED' | 'RATING_HIDDEN' | 'RATING_TEMPORARILY_UNAVAILABLE',
 *   viewId?: string
 * }} input
 */
export function createMatchParticipantRatingView(input) {
  assertNonEmptyString(input.requestId, 'requestId');
  assertNonEmptyString(input.participantId, 'participantId');
  assertNonEmptyString(input.displayName, 'displayName');
  assertNonEmptyString(input.generatedAt, 'generatedAt');
  assertEnum(input.ratingState, 'ratingState', MATCH_PARTICIPANT_RATING_STATES);
  assertEnum(input.policyReason, 'policyReason', MATCH_PARTICIPANT_RATING_POLICY_REASONS);

  const stateLabelKey = input.stateLabelKey ?? toMatchParticipantRatingLabelKey(input.ratingState);
  const hasExactRating = typeof input.exactEloRating === 'number';

  if (input.ratingState === 'exact_rating' && !hasExactRating) {
    throw new TypeError('exactEloRating is required when ratingState is exact_rating.');
  }

  if (input.ratingState !== 'exact_rating' && hasExactRating) {
    throw new TypeError('exactEloRating is only allowed when ratingState is exact_rating.');
  }

  return {
    displayName: input.displayName.trim(),
    exactEloRating: hasExactRating ? Number(input.exactEloRating) : null,
    generatedAt: input.generatedAt,
    isCurrentRosterMember: input.isCurrentRosterMember !== false,
    participantId: input.participantId.trim(),
    policyReason: input.policyReason,
    ratingState: input.ratingState,
    requestId: input.requestId.trim(),
    stateLabelKey,
    viewId: input.viewId ?? randomUUID()
  };
}
