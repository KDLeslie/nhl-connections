/* Purpose: Cancel an active UC-44 submission disambiguation flow without mutating match progression. */

import { ApiError } from './error-handler.js';
import { validateSubmissionScopedParams } from './schemas/uc44-submission-schemas.js';

export function createSubmissionCancelController({
  playerSubmissionValidationService
}) {
  return {
    cancel(request, response, next) {
      const validation = validateSubmissionScopedParams(request.params);

      try {
        if (!validation.isValid) {
          throw new ApiError({
            errorCode: 'invalid_submission_cancel_request',
            fieldErrors: validation.fieldErrors,
            message: 'The submission-cancel request is invalid.',
            status: 400
          });
        }

        const result = playerSubmissionValidationService.cancelSubmission({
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
