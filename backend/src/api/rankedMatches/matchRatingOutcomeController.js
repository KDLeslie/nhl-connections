/* Purpose: Handle UC-26 match rating outcome processing and retrieval routes. */

/**
 * Create match rating outcome route handlers.
 * @param {{
 *   matchRatingProcessingOrchestrator: ReturnType<import('../../services/matchRating/matchRatingProcessingOrchestrator.js').createMatchRatingProcessingOrchestrator>,
 *   matchRatingOutcomeQueryService: ReturnType<import('../../services/matchRating/matchRatingOutcomeQueryService.js').createMatchRatingOutcomeQueryService>,
 *   matchRatingRequestPolicy: ReturnType<import('../../services/matchRating/matchRatingRequestPolicy.js').createMatchRatingRequestPolicy>
 * }} options
 */
export function createMatchRatingOutcomeController({
  matchRatingProcessingOrchestrator,
  matchRatingOutcomeQueryService,
  matchRatingRequestPolicy
}) {
  return {
    async process(request, response, next) {
      try {
        matchRatingRequestPolicy.assertSystemCaller(request);
        const result = await matchRatingProcessingOrchestrator.processFinalizedResult({
          matchId: request.params.matchId,
          payload: request.body
        });
        response.status(result.status).json(result.body);
      } catch (error) {
        next(error);
      }
    },
    get(request, response, next) {
      try {
        const session = matchRatingRequestPolicy.resolveRegisteredParticipant(request);
        const result = matchRatingOutcomeQueryService.getOutcome({
          matchId: request.params.matchId,
          accountId: session.accountId
        });
        response.status(result.status).json(result.body);
      } catch (error) {
        next(error);
      }
    }
  };
}
