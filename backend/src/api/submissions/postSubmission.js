/* Purpose: Handle UC-45 submission requests with duplicate-prevention validation. */
import { ApiError } from '../error-handler.js';
import { validateSubmissionRequest } from './schema.js';

/**
 * Create the submission-post handler.
 * @param {{
 *   submissionValidationService: ReturnType<import('../../services/submissionValidationService.js').createSubmissionValidationService>,
 *   timeoutRealtimeService: ReturnType<import('../../services/timeout/timeoutRealtimeService.js').createTimeoutRealtimeService>,
 *   timeoutResolutionService: ReturnType<import('../../services/timeout/timeoutResolutionService.js').createTimeoutResolutionService>,
 *   turnTimerService: ReturnType<import('../../services/turnTimerService.js').createTurnTimerService>
 * }} options
 */
export function createPostSubmission({
  submissionValidationService,
  timeoutRealtimeService,
  timeoutResolutionService,
  turnTimerService
}) {
  return {
    async post(request, response, next) {
      const validation = validateSubmissionRequest(request.body);

      try {
        if (!validation.isValid) {
          throw new ApiError({
            errorCode: 'invalid_submission_request',
            fieldErrors: validation.fieldErrors,
            message: 'The submission request is invalid.',
            status: 400
          });
        }

        const timerState = turnTimerService.ensureTurnTimer({
          matchId: request.params.matchId,
          turnId: validation.input.turnId
        });

        if (!turnTimerService.isSubmissionBeforeExpiry({
          expiresAt: timerState.expiresAt,
          serverTimestamp: timerState.serverTimestamp
        })) {
          const timeoutResolution = timeoutResolutionService.resolveTimeout({
            matchId: request.params.matchId,
            turnId: validation.input.turnId
          });
          if (!timeoutResolution.wasDuplicate) {
            timeoutRealtimeService.publishResolved(timeoutResolution.timeoutResult);
          }

          response.status(409).json({
            message: 'Submission received after timeout expiry.',
            timeoutResult: timeoutResolution.timeoutResult,
            validationStatus: 'timeout'
          });
          return;
        }

        const result = submissionValidationService.submitSubmission({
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
