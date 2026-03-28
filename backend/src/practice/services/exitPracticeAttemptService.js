/* Purpose: Exit active single-player practice attempts while preserving completed results. */
import { PRACTICE_ATTEMPT_STATUS } from '../types.js';

/**
 * Create the UC-30 exit-attempt service.
 * @param {{
 *   clock: { now: () => Date },
 *   practiceRepository: ReturnType<import('../repository/practiceRepository.js').createPracticeRepository>
 * }} options
 */
export function createExitPracticeAttemptService({
  clock,
  practiceRepository
}) {
  return {
    /**
     * Exit one practice attempt for the owning caller session.
     * @param {{ practiceAttemptId: string, sessionKey: string }} options
     */
    exit({
      practiceAttemptId,
      sessionKey
    }) {
      const attempt = practiceRepository.getAccessibleAttempt({
        practiceAttemptId,
        sessionKey
      });

      if (attempt.status === PRACTICE_ATTEMPT_STATUS.ACTIVE) {
        const abandonedAttempt = practiceRepository.updateAttempt(practiceAttemptId, (currentAttempt) => ({
          ...currentAttempt,
          abandonedAt: clock.now().toISOString(),
          status: PRACTICE_ATTEMPT_STATUS.ABANDONED
        }));

        return {
          body: {
            completionShown: false,
            practiceAttemptId,
            status: abandonedAttempt.status
          },
          status: 200
        };
      }

      return {
        body: {
          completionShown: attempt.status === PRACTICE_ATTEMPT_STATUS.COMPLETED,
          practiceAttemptId,
          status: attempt.status
        },
        status: 200
      };
    }
  };
}
