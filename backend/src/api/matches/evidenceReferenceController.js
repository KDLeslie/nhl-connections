/* Purpose: Expose participant- and admin-scoped evidence references for accepted UC-35 submissions. */

/**
 * Create the UC-35 evidence-reference controller.
 * @param {{
 *   connectionValidationService: ReturnType<import('../../services/validation/connectionValidationService.js').createConnectionValidationService>
 * }} options
 */
export function createEvidenceReferenceController({
  connectionValidationService
}) {
  return {
    get(request, response, next) {
      try {
        const result = connectionValidationService.getEvidenceReference({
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
