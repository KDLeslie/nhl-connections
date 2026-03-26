/* Purpose: Accept UC-35 match submissions and return authoritative validation outcomes. */
import { ApiError } from '../error-handler.js';
import { validateConnectionSubmissionRequest } from '../schemas/connectionValidationSchemas.js';

/**
 * Create the UC-35 submissions controller.
 * @param {{
 *   connectionValidationService: ReturnType<import('../../services/validation/connectionValidationService.js').createConnectionValidationService>
 * }} options
 */
export function createSubmissionsController({
  connectionValidationService
}) {
  return {
    async submit(request, response, next) {
      const validation = validateConnectionSubmissionRequest(request.body);

      try {
        if (!validation.isValid) {
          throw new ApiError({
            errorCode: 'invalid_connection_submission',
            fieldErrors: validation.fieldErrors,
            message: 'The connection submission request is invalid.',
            status: 400
          });
        }

        const result = connectionValidationService.submitConnection({
          matchId: request.params.matchId,
          participantId: request.matchParticipant.participantId,
          submissionId: validation.input.submissionId,
          submittedCanonicalPlayerId: validation.input.submittedCanonicalPlayerId,
          submittedPlayerText: validation.input.submittedPlayerText,
          turnId: validation.input.turnId
        });

        response.status(result.status).json(result.body);
      } catch (error) {
        next(error);
      }
    }
  };
}
