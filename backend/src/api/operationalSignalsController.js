/* Purpose: Expose UC-44 submission-level operational signals for participants and admins. */

import { ApiError } from './error-handler.js';
import { validateSubmissionScopedParams } from './schemas/uc44-submission-schemas.js';

export function createOperationalSignalsController({
  playerSubmissionValidationService
}) {
  return {
    get(request, response, next) {
      const validation = validateSubmissionScopedParams(request.params);

      try {
        if (!validation.isValid) {
          throw new ApiError({
            errorCode: 'invalid_operational_signals_request',
            fieldErrors: validation.fieldErrors,
            message: 'The operational-signals request is invalid.',
            status: 400
          });
        }

        const result = playerSubmissionValidationService.getSubmissionSignals({
          matchId: validation.input.matchId,
          submissionId: validation.input.submissionId
        });

        response.status(result.status).json(result.body);
      } catch (error) {
        next(error);
      }
    }
  };
}
