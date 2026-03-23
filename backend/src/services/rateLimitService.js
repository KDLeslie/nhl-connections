/* Purpose: Enforce UC-07 fixed-window submission throttling and cooldown windows per player-turn scope. */
import { createRateLimitState } from '../models/rateLimitState.js';

function createScopeKey({ matchId, playerId, turnId }) {
  return `${matchId}::${turnId}::${playerId}`;
}

function cloneState(state) {
  return state ? createRateLimitState(state) : null;
}

/**
 * Create the UC-07 rate-limit service.
 * @param {{
 *   cooldownMilliseconds?: number,
 *   maxSubmissionsPerWindow?: number,
 *   windowMilliseconds?: number
 * }} options
 */
export function createRateLimitService({
  cooldownMilliseconds = 2000,
  maxSubmissionsPerWindow = 5,
  windowMilliseconds = 3000
} = {}) {
  const statesByScope = new Map();

  function toMilliseconds(isoTimestamp) {
    return Date.parse(isoTimestamp);
  }

  function upsertState(scope, state) {
    const normalized = createRateLimitState(state);
    statesByScope.set(scope, normalized);
    return normalized;
  }

  return {
    evaluateSubmission({ matchId, playerId, serverTimestamp, turnId }) {
      const scope = createScopeKey({ matchId, playerId, turnId });
      const nowMs = toMilliseconds(serverTimestamp);
      const existingState = statesByScope.get(scope);

      if (existingState?.cooldownUntil && nowMs < toMilliseconds(existingState.cooldownUntil)) {
        return {
          allowed: false,
          cooldownUntil: existingState.cooldownUntil,
          state: cloneState(existingState),
          status: 'cooldown'
        };
      }

      if (existingState?.cooldownUntil && nowMs >= toMilliseconds(existingState.cooldownUntil)) {
        const nextState = upsertState(scope, {
          cooldownUntil: null,
          playerId,
          submissionCount: 1,
          turnId,
          windowStartAt: serverTimestamp
        });

        return {
          allowed: true,
          cooldownUntil: null,
          state: cloneState(nextState),
          status: 'active'
        };
      }

      if (!existingState || nowMs - toMilliseconds(existingState.windowStartAt) > windowMilliseconds) {
        const nextState = upsertState(scope, {
          cooldownUntil: null,
          playerId,
          submissionCount: 1,
          turnId,
          windowStartAt: serverTimestamp
        });

        return {
          allowed: true,
          cooldownUntil: null,
          state: cloneState(nextState),
          status: 'active'
        };
      }

      const nextSubmissionCount = existingState.submissionCount + 1;
      if (nextSubmissionCount > maxSubmissionsPerWindow) {
        const cooldownUntil = new Date(nowMs + cooldownMilliseconds).toISOString();
        const nextState = upsertState(scope, {
          ...existingState,
          cooldownUntil,
          submissionCount: nextSubmissionCount
        });

        return {
          allowed: false,
          cooldownUntil,
          state: cloneState(nextState),
          status: 'cooldown'
        };
      }

      const nextState = upsertState(scope, {
        ...existingState,
        cooldownUntil: null,
        submissionCount: nextSubmissionCount
      });

      return {
        allowed: true,
        cooldownUntil: null,
        state: cloneState(nextState),
        status: 'active'
      };
    },
    getState({ matchId, playerId, turnId }) {
      const scope = createScopeKey({ matchId, playerId, turnId });
      return cloneState(statesByScope.get(scope) ?? null);
    },
    resetScope({ matchId, playerId, turnId }) {
      const scope = createScopeKey({ matchId, playerId, turnId });
      statesByScope.delete(scope);
    }
  };
}
