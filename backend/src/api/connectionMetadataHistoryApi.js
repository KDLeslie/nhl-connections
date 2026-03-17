/* Purpose: Expose stored UC-36 connection metadata for authorized history and replay views. */

/**
 * Create the historical connection-metadata API controller.
 * @param {{
 *   connectionMetadataService: ReturnType<import('../services/connectionMetadataService.js').createConnectionMetadataService>
 * }} options
 */
export function createConnectionMetadataHistoryApi({
  connectionMetadataService
}) {
  return {
    get(request, response, next) {
      try {
        const result = connectionMetadataService.getHistoricalMetadata({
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
