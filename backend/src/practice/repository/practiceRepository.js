/* Purpose: Persist session-scoped single-player practice attempts in memory. */
import { randomUUID } from 'node:crypto';
import { ApiError } from '../../api/error-handler.js';
import { PRACTICE_ATTEMPT_STATUS } from '../types.js';

function clone(value) {
  return value ? structuredClone(value) : null;
}

/**
 * Create the in-memory practice repository used by UC-30.
 */
export function createPracticeRepository() {
  const attempts = new Map();

  return {
    /**
     * Persist one new practice attempt for a caller session.
     * @param {{
     *   challenge: {
     *     challengeId: string,
     *     endPlayerId: string,
     *     shortestPathLength: number,
     *     startPlayerId: string
     *   },
     *   createdAt: string,
     *   practiceAttemptId?: string,
     *   sessionKey: string
     * }} payload
     */
    createAttempt({
      challenge,
      createdAt,
      practiceAttemptId = `practice_${randomUUID()}`,
      sessionKey
    }) {
      const attempt = {
        abandonedAt: null,
        chainPlayerIds: [challenge.startPlayerId],
        challengeId: challenge.challengeId,
        completedAt: null,
        completionResult: null,
        createdAt,
        currentPlayerId: challenge.startPlayerId,
        endPlayerId: challenge.endPlayerId,
        practiceAttemptId,
        sessionKey,
        shortestPathLength: challenge.shortestPathLength,
        startPlayerId: challenge.startPlayerId,
        status: PRACTICE_ATTEMPT_STATUS.ACTIVE,
        stepCount: 0
      };

      attempts.set(practiceAttemptId, attempt);
      return clone(attempt);
    },
    /**
     * Find one stored attempt by id.
     * @param {string} practiceAttemptId
     */
    findById(practiceAttemptId) {
      return clone(attempts.get(practiceAttemptId) ?? null);
    },
    /**
     * Return all attempts belonging to one session key.
     * @param {string} sessionKey
     */
    listBySessionKey(sessionKey) {
      return [...attempts.values()]
        .filter((attempt) => attempt.sessionKey === sessionKey)
        .map((attempt) => clone(attempt))
        .sort((left, right) => left.createdAt.localeCompare(right.createdAt));
    },
    /**
     * Resolve one attempt and enforce same-session ownership.
     * @param {{ practiceAttemptId: string, sessionKey: string }} options
     */
    getAccessibleAttempt({ practiceAttemptId, sessionKey }) {
      const attempt = attempts.get(practiceAttemptId) ?? null;
      if (!attempt) {
        throw new ApiError({
          errorCode: 'practice_attempt_not_found',
          message: 'The requested practice attempt could not be found.',
          status: 404
        });
      }

      if (attempt.sessionKey !== sessionKey) {
        throw new ApiError({
          errorCode: 'practice_attempt_forbidden',
          message: 'This practice attempt belongs to a different session.',
          status: 403
        });
      }

      return clone(attempt);
    },
    /**
     * Update one stored attempt in place.
     * @param {string} practiceAttemptId
     * @param {(attempt: Record<string, unknown>) => Record<string, unknown>} updater
     */
    updateAttempt(practiceAttemptId, updater) {
      const currentAttempt = attempts.get(practiceAttemptId) ?? null;
      if (!currentAttempt) {
        return null;
      }

      const nextAttempt = updater(clone(currentAttempt));
      attempts.set(practiceAttemptId, nextAttempt);
      return clone(nextAttempt);
    }
  };
}
