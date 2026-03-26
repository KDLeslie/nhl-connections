/* Purpose: Handle UC-06 turn submission requests for the shared match-submission endpoint. */
import { ApiError } from '../error-handler.js';
import { validateConnectionSubmissionRequest } from '../schemas/connectionValidationSchemas.js';

/**
 * Create the turn-submission controller.
 * @param {{
 *   connectionValidationService: ReturnType<import('../../services/validation/connectionValidationService.js').createConnectionValidationService>,
 *   timeoutRealtimeService: ReturnType<import('../../services/timeout/timeoutRealtimeService.js').createTimeoutRealtimeService>,
 *   timeoutResolutionService: ReturnType<import('../../services/timeout/timeoutResolutionService.js').createTimeoutResolutionService>,
 *   turnTimerService: ReturnType<import('../../services/turnTimerService.js').createTurnTimerService>
 * }} options
 */
export function createTurnSubmissionController({
  connectionValidationService,
  timeoutRealtimeService,
  timeoutResolutionService,
  turnTimerService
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
