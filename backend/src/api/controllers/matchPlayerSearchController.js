/* c8 ignore start */
/* Purpose: Return fuzzy player suggestions for active-match turn submission inputs. */

function parseLimit(value, fallback) {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
}

/**
 * Create the player-search controller for active match participants.
 * @param {{
 *   matchTurnStateService: ReturnType<import('../../services/validation/matchTurnStateService.js').createMatchTurnStateService>
 * }} options
 */
export function createMatchPlayerSearchController({
  matchTurnStateService
}) {
  return {
    get(request, response, next) {
      try {
        const result = matchTurnStateService.searchPlayers({
          actor: request.matchActor,
          limit: parseLimit(request.query.limit, 8),
          matchId: request.params.matchId,
          participantId: request.matchParticipant.participantId,
          query: request.query.q
        });

        response.status(200).json(result);
      } catch (error) {
        next(error);
      }
    }
  };
}
/* c8 ignore stop */
