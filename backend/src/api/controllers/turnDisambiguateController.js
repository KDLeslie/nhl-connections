/* Purpose: Handle UC-06 disambiguation resolution requests for ambiguous submissions. */
import { ApiError } from '../error-handler.js';

function normalizeCandidateId(value) {
  return typeof value === 'string' ? value.trim() : '';
}

/**
 * Create the turn disambiguation-resolution controller.
 * @param {{
 *   connectionValidationService: ReturnType<import('../../services/validation/connectionValidationService.js').createConnectionValidationService>
 * }} options
 */
export function createTurnDisambiguateController({ connectionValidationService }) {
  return {
    async submitResolution(request, response, next) {
      const candidateId = normalizeCandidateId(request.body?.candidateId);

      try {
        if (candidateId.length === 0) {
          throw new ApiError({
            errorCode: 'invalid_disambiguation_resolution',
            message: 'A candidateId is required to resolve an ambiguous submission.',
            status: 400
          });
        }

        const result = connectionValidationService.resolveAmbiguousSubmission({
          candidateId,
          matchId: request.params.matchId,
          participantId: request.matchParticipant.participantId,
          submissionId: request.params.submissionId
        });

        response.status(result.status).json(result.body);
      } catch (error) {
        next(error);
      }
    }
  };
}
