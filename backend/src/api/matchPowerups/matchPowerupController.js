/* Purpose: Handle UC-13 participant-scoped list, activate, and resync HTTP interactions for in-match powerups. */
import { ApiError } from '../error-handler.js';

/**
 * Create UC-13 match powerup controller handlers.
 * @param {{
 *   matchPowerupActivationService: ReturnType<import('../../services/matchPowerups/matchPowerupActivationService.js').createMatchPowerupActivationService>
 * }} options
 */
export function createMatchPowerupController({
  matchPowerupActivationService
}) {
  return {
    async activatePowerup(request, response, next) {
      try {
        const powerupId = request.body?.powerupId;
        if (typeof powerupId !== 'string' || powerupId.trim().length === 0) {
          throw new ApiError({
            errorCode: 'MATCH_POWERUP_INVALID_REQUEST',
            message: 'powerupId must be provided as a non-empty string.',
            status: 400
          });
        }

        const result = matchPowerupActivationService.activatePowerup({
          matchId: request.params.matchId,
          participantId: request.matchPowerupParticipant.participantId,
          powerupId: powerupId.trim(),
          target: request.body?.target && typeof request.body.target === 'object'
            ? request.body.target
            : null
        });

        response.status(result.httpStatus).json(result.body);
      } catch (error) {
        next(error);
      }
    },
    async getPowerups(request, response, next) {
      try {
        const result = matchPowerupActivationService.getParticipantPowerups({
          matchId: request.params.matchId,
          participantId: request.matchPowerupParticipant.participantId
        });
        response.status(result.httpStatus).json(result.body);
      } catch (error) {
        next(error);
      }
    },
    async resyncPowerups(request, response, next) {
      try {
        const result = matchPowerupActivationService.resyncParticipant({
          matchId: request.params.matchId,
          participantId: request.matchPowerupParticipant.participantId
        });
        response.status(result.httpStatus).json(result.body);
      } catch (error) {
        next(error);
      }
    }
  };
}
