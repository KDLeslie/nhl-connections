/* Purpose: Define reusable competitive-rating access outcome builders for UC-25 responses. */

export const COMPETITIVE_RATING_MESSAGE_CODES = Object.freeze({
  ACCOUNT_REQUIRED: 'ACCOUNT_REQUIRED',
  NONE: 'NONE',
  RANKING_TEMPORARILY_UNAVAILABLE: 'RANKING_TEMPORARILY_UNAVAILABLE'
});

/**
 * Build a normalized competitive-rating access outcome.
 * @param {{
 *   availabilityStatus: 'rating_available' | 'guest_restricted' | 'temporary_unavailable',
 *   failureReason: 'none' | 'storage_unavailable' | 'existing_record_invalid' | 'guest_restricted',
 *   contextAccessAllowed: boolean,
 *   displayedEloRating?: number | null,
 *   messageCode: 'NONE' | 'ACCOUNT_REQUIRED' | 'RANKING_TEMPORARILY_UNAVAILABLE',
 *   rankedEntryBlocked?: boolean
 * }} options
 */
export function createCompetitiveRatingAccessOutcome({
  availabilityStatus,
  failureReason,
  contextAccessAllowed,
  displayedEloRating = null,
  messageCode,
  rankedEntryBlocked = false
}) {
  return {
    availabilityStatus,
    contextAccessAllowed,
    displayedEloRating,
    failureReason,
    messageCode,
    rankedEntryBlocked
  };
}
