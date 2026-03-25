/* Purpose: Evaluate ranked-only exact visibility and restricted-mode hiding for UC-027 participant-rating requests. */
import { createMatchRatingVisibilityPolicyEvaluation } from '../../models/matchParticipantRatings/matchRatingVisibilityPolicyEvaluationModel.js';

/**
 * Create one visibility-policy evaluator for participant-rating requests.
 * @param {{ clock: { now: () => Date } }} options
 */
export function createMatchParticipantRatingsVisibilityPolicyService({ clock }) {
  return {
    evaluate({ matchMode, privacyRestricted, requestId }) {
      const restricted = matchMode !== 'ranked' || Boolean(privacyRestricted);

      return createMatchRatingVisibilityPolicyEvaluation({
        allowedDisplay: restricted ? 'rating_hidden' : 'exact_rating',
        evaluatedAt: clock.now().toISOString(),
        matchMode,
        privacyRestricted: Boolean(privacyRestricted),
        requestId
      });
    }
  };
}
