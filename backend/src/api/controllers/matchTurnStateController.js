/* c8 ignore start */
/* Purpose: Return presentation-ready turn state so match clients can render names and turn ownership. */

function parseLimit(value, fallback) {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
}

/**
 * Create the active-match turn-state controller.
 * @param {{
 *   matchTurnStateService: ReturnType<import('../../services/validation/matchTurnStateService.js').createMatchTurnStateService>
 * }} options
 */
export function createMatchTurnStateController({
  matchTurnStateService
}) {
  return {
    get(request, response, next) {
      try {
        const result = matchTurnStateService.getTurnState({
          actor: request.matchActor,
          matchId: request.params.matchId,
          participantId: request.matchParticipant.participantId,
          recentLimit: parseLimit(request.query.recentLimit, 5)
        });

        response.status(200).json(result);
      } catch (error) {
        next(error);
      }
    }
  };
}
/* c8 ignore stop */
