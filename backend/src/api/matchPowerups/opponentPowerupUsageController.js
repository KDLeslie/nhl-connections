/* Purpose: Handle UC-16 opponent usage reconnect-summary and review-record HTTP endpoints. */

import { ApiError } from '../error-handler.js';

function readStateSnapshot(matchPowerupActivationService, matchId) {
  if (typeof matchPowerupActivationService.getDebugSnapshot !== 'function') {
    return {
      state: {},
      stateVersion: 0
    };
  }

  const snapshot = matchPowerupActivationService.getDebugSnapshot({ matchId });
  if (!snapshot) {
    return {
      state: {},
      stateVersion: 0
    };
  }

  return {
    state: snapshot.state ?? {},
    stateVersion: Number.isInteger(snapshot.stateVersion) ? snapshot.stateVersion : 0
  };
}

/**
 * Create UC-16 controller handlers.
 * @param {{
 *   matchPowerupActivationService: ReturnType<import('../../services/matchPowerups/matchPowerupActivationService.js').createMatchPowerupActivationService>,
 *   opponentPowerupUsageService: ReturnType<import('../../services/matchPowerups/opponentPowerupUsageService.js').createOpponentPowerupUsageService>
 * }} options
 */
export function createOpponentPowerupUsageController({
  matchPowerupActivationService,
  opponentPowerupUsageService
}) {
  return {
    async getReviewRecords(request, response, next) {
      try {
        const matchId = request.params.matchId;
        const entries = opponentPowerupUsageService.getReviewRecords({
          matchId
        });

        response.status(200).json({
          entries,
          matchId
        });
      } catch (error) {
        next(error);
      }
    },

    async getReconnectSummary(request, response, next) {
      try {
        const actor = request.opponentUsageActor;
        if (!actor?.participantId) {
          throw new ApiError({
            errorCode: 'MATCH_OPPONENT_USAGE_PARTICIPANT_REQUIRED',
            message: 'Only active participants can request opponent reconnect summaries.',
            status: 403
          });
        }

        const matchId = request.params.matchId;
        const stateSnapshot = readStateSnapshot(matchPowerupActivationService, matchId);
        const summary = opponentPowerupUsageService.getReconnectSummary({
          matchId,
          participantId: actor.participantId,
          stateSnapshot: stateSnapshot.state,
          stateVersion: stateSnapshot.stateVersion
        });

        response.status(200).json(summary);
      } catch (error) {
        next(error);
      }
    }
  };
}
