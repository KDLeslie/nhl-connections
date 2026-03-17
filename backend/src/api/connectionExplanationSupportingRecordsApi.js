/* Purpose: Expose additional UC-39 supporting explanation records for authorized participants and admins. */

/**
 * Create the supporting-record explanation API controller.
 * @param {{
 *   connectionExplanationService: ReturnType<import('../services/connectionExplanationService.js').createConnectionExplanationService>
 * }} options
 */
export function createConnectionExplanationSupportingRecordsApi({
  connectionExplanationService
}) {
  return {
    get(request, response, next) {
      try {
        const result = connectionExplanationService.getSupportingRecords({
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
