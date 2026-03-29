/* Purpose: Handle UC-15 participant-scoped history, reconnect-summary, and fallback-recovery HTTP endpoints. */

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
 * Create UC-15 controller handlers.
 * @param {{
 *   matchPowerupActivationService: ReturnType<import('../../services/matchPowerups/matchPowerupActivationService.js').createMatchPowerupActivationService>,
 *   powerupFeedbackService: ReturnType<import('../../services/matchPowerups/powerupFeedbackService.js').createPowerupFeedbackService>
 * }} options
 */
export function createPowerupFeedbackController({
  matchPowerupActivationService,
  powerupFeedbackService
}) {
  return {
    async getFeedbackHistory(request, response, next) {
      try {
        const matchId = request.params.matchId;
        const entries = powerupFeedbackService.getHistory({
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
        const actor = request.matchFeedbackActor;
        if (!actor?.participantId) {
          throw new ApiError({
            errorCode: 'MATCH_POWERUP_FEEDBACK_PARTICIPANT_REQUIRED',
            message: 'Only active participants can request reconnect summaries.',
            status: 403
          });
        }

        const matchId = request.params.matchId;
        const stateSnapshot = readStateSnapshot(matchPowerupActivationService, matchId);
        const summary = powerupFeedbackService.getReconnectSummary({
          matchId,
          participantId: actor.participantId,
          stateSnapshot: stateSnapshot.state,
          stateVersion: stateSnapshot.stateVersion
        });

        response.status(200).json(summary);
      } catch (error) {
        next(error);
      }
    },

    async recoverFeedback(request, response, next) {
      try {
        const failureReason = request.body?.failureReason;
        if (failureReason !== 'malformed_payload' && failureReason !== 'incomplete_payload') {
          throw new ApiError({
            errorCode: 'MATCH_POWERUP_FEEDBACK_INVALID_REQUEST',
            message: 'failureReason must be malformed_payload or incomplete_payload.',
            status: 400
          });
        }

        const actor = request.matchFeedbackActor;
        if (!actor?.participantId) {
          throw new ApiError({
            errorCode: 'MATCH_POWERUP_FEEDBACK_PARTICIPANT_REQUIRED',
            message: 'Only active participants can recover feedback payload issues.',
            status: 403
          });
        }

        const matchId = request.params.matchId;
        const stateSnapshot = readStateSnapshot(matchPowerupActivationService, matchId);
        const recovered = powerupFeedbackService.recoverFeedback({
          failureReason,
          feedbackOutcomeId: request.params.feedbackOutcomeId,
          matchId,
          participantId: actor.participantId,
          stateSnapshot: stateSnapshot.state,
          stateVersion: stateSnapshot.stateVersion
        });

        if (!recovered) {
          throw new ApiError({
            errorCode: 'MATCH_POWERUP_FEEDBACK_OUTCOME_NOT_FOUND',
            message: 'The requested feedback outcome was not found for this match.',
            status: 404
          });
        }

        response.status(200).json(recovered);
      } catch (error) {
        next(error);
      }
    }
  };
}
