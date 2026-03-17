/* Purpose: Expose additional valid UC-36 connection metadata contexts for authorized review. */

/**
 * Create the alternate-context metadata API controller.
 * @param {{
 *   connectionMetadataService: ReturnType<import('../services/connectionMetadataService.js').createConnectionMetadataService>
 * }} options
 */
export function createConnectionMetadataContextsApi({
  connectionMetadataService
}) {
  return {
    get(request, response, next) {
      try {
        const result = connectionMetadataService.getAlternateContexts({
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
