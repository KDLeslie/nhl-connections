/* Purpose: Handle UC-027 match participant-rating reads for ranked, restricted, retry, and access-denied outcomes. */

/**
 * Create participant-rating route handlers.
 * @param {{
 *   matchParticipantRatingsQueryService: ReturnType<import('../../services/matchParticipantRatings/matchParticipantRatingsQueryService.js').createMatchParticipantRatingsQueryService>,
 *   matchParticipantRatingsRequestPolicy: ReturnType<import('../../services/matchParticipantRatings/matchParticipantRatingsRequestPolicy.js').createMatchParticipantRatingsRequestPolicy>
 * }} options
 */
export function createMatchParticipantRatingsController({
  matchParticipantRatingsQueryService,
  matchParticipantRatingsRequestPolicy
}) {
  return {
    async get(request, response, next) {
      try {
        const phase = matchParticipantRatingsRequestPolicy.assertPhase(request.query.phase);
        const source = matchParticipantRatingsRequestPolicy.assertSource(request.query.source);
        const authorization = matchParticipantRatingsRequestPolicy.authorizeMatchParticipant(request);
        const result = await matchParticipantRatingsQueryService.getParticipantRatings({
          matchId: request.params.matchId,
          participantId: authorization.participant.participantId,
          phase,
          sessionContext: authorization.actor,
          source
        });

        response.status(result.status).json(result.body);
      } catch (error) {
        next(error);
      }
    }
  };
}
