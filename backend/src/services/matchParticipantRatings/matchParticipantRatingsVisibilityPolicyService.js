/* Purpose: Evaluate exact-rating visibility for UC-027 participant-rating requests. */
import { createMatchRatingVisibilityPolicyEvaluation } from '../../models/matchParticipantRatings/matchRatingVisibilityPolicyEvaluationModel.js';

/**
 * Create one visibility-policy evaluator for participant-rating requests.
 * @param {{ clock: { now: () => Date } }} options
 */
export function createMatchParticipantRatingsVisibilityPolicyService({ clock }) {
  return {
    evaluate({ matchMode, privacyRestricted, requestId }) {
      const shouldHideRatings = matchMode === 'non_ranked' || Boolean(privacyRestricted);

      return createMatchRatingVisibilityPolicyEvaluation({
        allowedDisplay: shouldHideRatings ? 'rating_hidden' : 'exact_rating',
        evaluatedAt: clock.now().toISOString(),
        matchMode,
        privacyRestricted: Boolean(privacyRestricted),
        requestId
      });
    }
  };
}
