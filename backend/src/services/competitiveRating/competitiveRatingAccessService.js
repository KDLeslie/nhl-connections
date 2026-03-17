/* Purpose: Map UC-25 availability outcomes into consistent competitive-rating response semantics. */
import {
  COMPETITIVE_RATING_MESSAGE_CODES,
  createCompetitiveRatingAccessOutcome
} from '../../models/competitiveRating/competitiveRatingAccessOutcomeModel.js';

/**
 * Return true when the requested context governs ranked entry.
 * @param {'competitive_profile' | 'ranked_queue' | 'ranked_match'} requestedContext
 */
function isRankedEntryContext(requestedContext) {
  return requestedContext === 'ranked_queue' || requestedContext === 'ranked_match';
}

/**
 * Create access outcome builders for ensure and read operations.
 */
export function createCompetitiveRatingAccessService() {
  return {
    buildGuestRestrictedOutcome({ requestedContext }) {
      return {
        ...createCompetitiveRatingAccessOutcome({
          availabilityStatus: 'guest_restricted',
          contextAccessAllowed: false,
          failureReason: 'guest_restricted',
          messageCode: COMPETITIVE_RATING_MESSAGE_CODES.ACCOUNT_REQUIRED,
          rankedEntryBlocked: isRankedEntryContext(requestedContext)
        }),
        message: 'Create an account to unlock persistent ranked tracking.'
      };
    },
    buildRatingAvailableOutcome({ eloRating }) {
      return createCompetitiveRatingAccessOutcome({
        availabilityStatus: 'rating_available',
        contextAccessAllowed: true,
        displayedEloRating: eloRating,
        failureReason: 'none',
        messageCode: COMPETITIVE_RATING_MESSAGE_CODES.NONE,
        rankedEntryBlocked: false
      });
    },
    buildReadTemporaryUnavailableResponse({ reason }) {
      return {
        errorCode: 'COMPETITIVE_RATING_TEMPORARILY_UNAVAILABLE',
        message:
          reason === 'existing_record_invalid'
            ? 'Competitive rating is temporarily unavailable while your existing record is repaired.'
            : 'Competitive rating is temporarily unavailable while storage recovers.',
        reason,
        retryable: true
      };
    },
    buildTemporaryUnavailableOutcome({ requestedContext, reason }) {
      const contextAccessAllowed = requestedContext === 'competitive_profile';

      return {
        ...createCompetitiveRatingAccessOutcome({
          availabilityStatus: 'temporary_unavailable',
          contextAccessAllowed,
          failureReason: reason,
          messageCode: COMPETITIVE_RATING_MESSAGE_CODES.RANKING_TEMPORARILY_UNAVAILABLE,
          rankedEntryBlocked: !contextAccessAllowed
        }),
        message:
          reason === 'existing_record_invalid'
            ? 'Competitive rating is temporarily unavailable while your existing record is repaired.'
            : 'Competitive rating is temporarily unavailable while storage recovers.',
        reason,
        retryable: true
      };
    }
  };
}
