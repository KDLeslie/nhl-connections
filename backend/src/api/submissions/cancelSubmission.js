/* Purpose: Handle UC-45 submission cancel requests before duplicate validation. */
import { ApiError } from '../error-handler.js';
import { validateSubmissionParams } from './schema.js';

/**
 * Create the cancel-submission handler.
 * @param {{
 *   submissionValidationService: ReturnType<import('../../services/submissionValidationService.js').createSubmissionValidationService>
 * }} options
 */
export function createCancelSubmission({ submissionValidationService }) {
  return {
    cancel(request, response, next) {
      const validation = validateSubmissionParams(request.params);

      try {
        if (!validation.isValid) {
          throw new ApiError({
            errorCode: 'invalid_submission_cancel_request',
            fieldErrors: validation.fieldErrors,
            message: 'The submission-cancel request is invalid.',
            status: 400
          });
        }

        const result = submissionValidationService.cancelSubmission({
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
