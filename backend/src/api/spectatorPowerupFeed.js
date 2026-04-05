/* Purpose: Return spectator-safe powerup activity so spectators can follow the same visible match notifications. */

import { ApiError } from './error-handler.js';

function createMatchNotFoundError(matchId) {
  return new ApiError({
    errorCode: 'match_not_found',
    message: `No active match exists for ${matchId}.`,
    status: 404
  });
}

/**
 * Create the spectator powerup-feed controller.
 * @param {{
 *   matchRuntimeService: ReturnType<import('../services/validation/matchRuntimeService.js').createMatchRuntimeService>,
 *   opponentPowerupUsageService: ReturnType<import('../services/matchPowerups/opponentPowerupUsageService.js').createOpponentPowerupUsageService>,
 *   powerupFeedbackService: ReturnType<import('../services/matchPowerups/powerupFeedbackService.js').createPowerupFeedbackService>
 * }} options
 */
export function createSpectatorPowerupFeedController({
  matchRuntimeService,
  opponentPowerupUsageService,
  powerupFeedbackService
}) {
  return {
    get(request, response, next) {
      try {
        const matchId = request.params.matchId;
        if (!matchRuntimeService.getMatch(matchId)) {
          throw createMatchNotFoundError(matchId);
        }

        response.status(200).json({
          feedbackHistory: powerupFeedbackService.getHistory({
            matchId
          }),
          matchId,
          opponentUsageReviewRecords: opponentPowerupUsageService.getReviewRecords({
            matchId
          })
        });
      } catch (error) {
        next(error);
      }
    }
  };
}
