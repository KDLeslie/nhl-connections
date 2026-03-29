/* Purpose: Handle UC-12 HTTP controllers for pre-match powerup state retrieval and loadout save/retry actions. */
import { ApiError } from '../error-handler.js';

/**
 * Create the UC-12 powerup-loadout controller.
 * @param {{
 *   prematchPowerupLoadoutService: ReturnType<import('../../services/matchSetup/prematchPowerupLoadoutService.js').createPrematchPowerupLoadoutService>
 * }} options
 */
export function createPrematchPowerupLoadoutController({
  prematchPowerupLoadoutService
}) {
  return {
    async getSelectionState(request, response, next) {
      try {
        const result = prematchPowerupLoadoutService.getSelectionState({
          matchId: request.params.matchId,
          participantId: request.prematchParticipant.participantId
        });
        response.status(result.httpStatus).json(result.body);
      } catch (error) {
        next(error);
      }
    },
    async putLoadout(request, response, next) {
      try {
        if (!Array.isArray(request.body?.selectedPowerupIds)) {
          throw new ApiError({
            errorCode: 'PREMATCH_INVALID_REQUEST',
            message: 'selectedPowerupIds must be provided as an array.',
            status: 400
          });
        }

        const result = await prematchPowerupLoadoutService.saveLoadout({
          matchId: request.params.matchId,
          participantId: request.prematchParticipant.participantId,
          selectedPowerupIds: request.body.selectedPowerupIds
        });
        response.status(result.httpStatus).json(result.body);
      } catch (error) {
        next(error);
      }
    }
  };
}
