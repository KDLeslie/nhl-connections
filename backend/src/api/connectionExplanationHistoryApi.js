/* Purpose: Expose stored UC-39 connection explanations for authorized history and replay views. */

/**
 * Create the historical connection-explanation API controller.
 * @param {{
 *   connectionExplanationService: ReturnType<import('../services/connectionExplanationService.js').createConnectionExplanationService>
 * }} options
 */
export function createConnectionExplanationHistoryApi({
  connectionExplanationService
}) {
  return {
    get(request, response, next) {
      try {
        const result = connectionExplanationService.getHistoricalExplanation({
          actor: request.matchActor,
          matchId: request.params.matchId,
          participantId: request.matchParticipant?.participantId ?? null,
          submissionId: request.params.submissionId
        });

        response.status(result.status).json(result.body);
      } catch (error) {
        next(error);
      }
    }
  };
}
