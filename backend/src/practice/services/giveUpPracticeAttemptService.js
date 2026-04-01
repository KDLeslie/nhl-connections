/* Purpose: Transition active single-player practice attempts into terminal review mode after a give-up action. */
import { ApiError } from '../../api/error-handler.js';
import { PRACTICE_ATTEMPT_STATUS, toPracticeStatePayload } from '../types.js';

/**
 * Create the UC-34 give-up orchestration service.
 * @param {{
 *   clock: { now: () => Date },
 *   completionResultService: ReturnType<import('./completionResultService.js').createCompletionResultService>,
 *   nhlValidationGateway: ReturnType<import('./nhlValidationGateway.js').createNhlValidationGateway>,
 *   practiceRepository: ReturnType<import('../repository/practiceRepository.js').createPracticeRepository>
 * }} options
 */
export function createGiveUpPracticeAttemptService({
  clock,
  completionResultService,
  nhlValidationGateway,
  practiceRepository
}) {
  return {
    /**
     * Give up one active practice attempt and unlock optimal-solution review.
     * @param {{ practiceAttemptId: string, sessionKey: string }} options
     */
    giveUp({ practiceAttemptId, sessionKey }) {
      const attempt = practiceRepository.getAccessibleAttempt({
        practiceAttemptId,
        sessionKey
      });

      if (attempt.status !== PRACTICE_ATTEMPT_STATUS.ACTIVE) {
        throw new ApiError({
          details: {
            completionResult: attempt.completionResult ?? null,
            status: attempt.status
          },
          errorCode: 'practice_attempt_not_active',
          message: 'This practice attempt is no longer active.',
          status: 409
        });
      }

      const givenUpAttempt = practiceRepository.updateAttempt(practiceAttemptId, (currentAttempt) =>
        completionResultService.finalizeAsGivenUp({
          attempt: currentAttempt,
          occurredAt: clock.now().toISOString()
        })
      );

      return {
        body: toPracticeStatePayload({
          attempt: givenUpAttempt,
          getPlayerById: (playerId) => nhlValidationGateway.getPlayerById(playerId)
        }),
        status: 200
      };
    }
  };
}
