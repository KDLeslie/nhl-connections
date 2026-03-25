/* Purpose: Return read-only match turn state for active spectators. */

function parseLimit(value, fallback) {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
}

/**
 * Create the spectator turn-state controller.
 * @param {{
 *   matchTurnStateService: ReturnType<import('../../services/validation/matchTurnStateService.js').createMatchTurnStateService>
 * }} options
 */
export function createSpectatorTurnStateController({
  matchTurnStateService
}) {
  return {
    get(request, response, next) {
      try {
        const result = matchTurnStateService.getSpectatorTurnState({
          matchId: request.params.matchId,
          recentLimit: parseLimit(request.query.recentLimit, 5)
        });
        response.status(200).json(result);
      } catch (error) {
        next(error);
      }
    }
  };
}
