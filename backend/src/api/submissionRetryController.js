/* Purpose: Return UC-44 retry-window status for temporarily unavailable validation flows. */

import { ApiError } from './error-handler.js';
import { validateSubmissionScopedParams } from './schemas/uc44-submission-schemas.js';

export function createSubmissionRetryController({
  playerSubmissionValidationService
}) {
  return {
    getStatus(request, response, next) {
      const validation = validateSubmissionScopedParams(request.params);

      try {
        if (!validation.isValid) {
          throw new ApiError({
            errorCode: 'invalid_retry_status_request',
            fieldErrors: validation.fieldErrors,
            message: 'The retry-status request is invalid.',
            status: 400
          });
        }

        const result = playerSubmissionValidationService.getRetryStatus({
          matchId: validation.input.matchId,
          participantId: request.matchParticipant.participantId,
          submissionId: validation.input.submissionId
        });

        response.status(result.status).json(result.body);
      } catch (error) {
        next(error);
      }
    }
  };
}
