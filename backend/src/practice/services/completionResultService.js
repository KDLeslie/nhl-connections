/* Purpose: Finalize completed single-player practice attempts and reveal the shortest-path metric. */
import { PRACTICE_COMPLETION_OUTCOME, PRACTICE_ATTEMPT_STATUS } from '../types.js';

/**
 * Create the UC-30 completion-result service.
 */
export function createCompletionResultService() {
  return {
    /**
     * Finalize a practice attempt after the player gives up and unlocks review mode.
     * @param {{
     *   attempt: {
     *     shortestPathLength: number,
     *     stepCount: number
     *   },
     *   occurredAt: string
     * }} options
     */
    finalizeAsGivenUp({ attempt, occurredAt }) {
      return {
        ...attempt,
        completedAt: occurredAt,
        completionResult: {
          completedAt: occurredAt,
          outcome: PRACTICE_COMPLETION_OUTCOME.GAVE_UP,
          shortestPathLength: attempt.shortestPathLength,
          stepCount: attempt.stepCount
        },
        status: PRACTICE_ATTEMPT_STATUS.COMPLETED
      };
    },
    /**
     * Finalize a completed attempt when the end player has been reached.
     * @param {{
     *   attempt: {
     *     currentPlayerId: string,
     *     endPlayerId: string,
     *     shortestPathLength: number,
     *     stepCount: number
     *   },
     *   occurredAt: string
     * }} options
     */
    finalizeIfCompleted({ attempt, occurredAt }) {
      if (attempt.currentPlayerId !== attempt.endPlayerId) {
        return {
          attempt,
          didComplete: false
        };
      }

      return {
        attempt: {
          ...attempt,
          completedAt: occurredAt,
          completionResult: {
            completedAt: occurredAt,
            outcome: PRACTICE_COMPLETION_OUTCOME.SOLVED,
            shortestPathLength: attempt.shortestPathLength,
            stepCount: attempt.stepCount
          },
          status: PRACTICE_ATTEMPT_STATUS.COMPLETED
        },
        didComplete: true
      };
    }
  };
}
