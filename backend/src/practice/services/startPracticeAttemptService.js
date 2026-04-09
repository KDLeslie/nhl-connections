/* Purpose: Start single-player practice attempts from generated NHL challenges and session-scoped storage. */
import {
  PRACTICE_ATTEMPT_STATUS,
  PRACTICE_START_FAILURE_STATUS,
  toPracticeStartPayload
} from '../types.js';

/**
 * Create the UC-30 practice-start orchestration service.
 * @param {{
 *   challengeGenerationPolicy: ReturnType<import('./challengeGenerationPolicy.js').createChallengeGenerationPolicy>,
 *   clock: { now: () => Date },
 *   nhlValidationGateway: ReturnType<import('./nhlValidationGateway.js').createNhlValidationGateway>,
 *   practiceRepository: ReturnType<import('../repository/practiceRepository.js').createPracticeRepository>
 * }} options
 */
export function createStartPracticeAttemptService({
  challengeGenerationPolicy,
  clock,
  nhlValidationGateway,
  practiceRepository
}) {
  return {
    /**
     * Start one new practice attempt for the current caller session.
     * @param {{ accountId?: string, sessionKey: string }} options
     */
    start({ accountId, sessionKey }) {
      const generationResult = challengeGenerationPolicy.generateChallenge({ accountId });

      if (generationResult.kind === 'timeout') {
        return {
          body: {
            automaticAttempts: generationResult.automaticAttempts,
            message: generationResult.message,
            retryAction: 'manual_try_again',
            status: PRACTICE_START_FAILURE_STATUS.GENERATION_TIMEOUT,
            timeoutMs: generationResult.timeoutMs
          },
          status: 504
        };
      }

      if (generationResult.kind === 'failed') {
        return {
          body: {
            automaticAttempts: generationResult.automaticAttempts,
            message: generationResult.message,
            retryAction: 'manual_try_again',
            status: PRACTICE_START_FAILURE_STATUS.GENERATION_FAILED
          },
          status: 503
        };
      }

      const attempt = practiceRepository.createAttempt({
        challenge: generationResult.challenge,
        createdAt: clock.now().toISOString(),
        sessionKey
      });

      return {
        body: toPracticeStartPayload({
          attempt: {
            ...attempt,
            status: PRACTICE_ATTEMPT_STATUS.ACTIVE
          },
          getPlayerById: (playerId) => nhlValidationGateway.getPlayerById(playerId)
        }),
        status: 201
      };
    }
  };
}
