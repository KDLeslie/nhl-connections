/* Purpose: Return the latest resumable match context for the authenticated player session. */

/**
 * Create current-match controller.
 * @param {{
 *   matchRuntimeService: ReturnType<import('../services/validation/matchRuntimeService.js').createMatchRuntimeService>
 * }} options
 */
export function createCurrentMatchController({ matchRuntimeService }) {
  return {
    get(request, response, next) {
      try {
        const actor = request.matchActor;
        const latest = matchRuntimeService.findLatestMatchForActor(actor);

        if (!latest) {
          response.status(204).end();
          return;
        }

        response.status(200).json({
          currentPlayerId: latest.match.currentPlayerId ?? null,
          matchId: latest.match.matchId,
          matchMode: latest.match.matchMode ?? 'ranked',
          matchStatus: latest.match.status ?? 'active',
          participantId: latest.participant.participantId,
          turnId: latest.match.turnId ?? null
        });
      } catch (error) {
        next(error);
      }
    }
  };
}
