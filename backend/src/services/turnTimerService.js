/* Purpose: Provide authoritative UC-07 timer creation and server-time ordering checks per active turn. */
import { createTimerState } from '../models/timerState.js';

function createScopeKey({ matchId, turnId }) {
  return `${matchId}::${turnId}`;
}

function toMilliseconds(isoTimestamp) {
  return Date.parse(isoTimestamp);
}

function cloneState(state) {
  return state ? createTimerState(state) : null;
}

/**
 * Create the turn-timer service.
 * @param {{
 *   clock: { now: () => Date },
 *   defaultTurnDurationMilliseconds?: number,
 *   resolveTurnDurationMilliseconds?: (options: { matchId: string }) => number | null | undefined
 * }} options
 */
export function createTurnTimerService({
  clock,
  defaultTurnDurationMilliseconds = 30000,
  resolveTurnDurationMilliseconds = null
}) {
  const timersByScope = new Map();

  function buildState({ expiresAt, matchId, startedAt, turnId }) {
    const serverTimestamp = clock.now().toISOString();
    const remainingMs = Math.max(0, toMilliseconds(expiresAt) - toMilliseconds(serverTimestamp));

    return createTimerState({
      expiresAt,
      matchId,
      remainingMs,
      serverTimestamp,
      startedAt,
      turnId
    });
  }

  function resolveDurationMilliseconds({ durationMilliseconds = null, matchId }) {
    if (Number.isInteger(durationMilliseconds) && durationMilliseconds > 0) {
      return durationMilliseconds;
    }

    if (typeof resolveTurnDurationMilliseconds === 'function') {
      const resolvedDuration = Number(resolveTurnDurationMilliseconds({
        matchId
      }));
      if (Number.isInteger(resolvedDuration) && resolvedDuration > 0) {
        return resolvedDuration;
      }
    }

    return defaultTurnDurationMilliseconds;
  }

  return {
    clearTurnTimersForMatch({ matchId }) {
      const matchScopePrefix = `${matchId}::`;
      let removedCount = 0;

      for (const scope of [...timersByScope.keys()]) {
        if (!scope.startsWith(matchScopePrefix)) {
          continue;
        }

        timersByScope.delete(scope);
        removedCount += 1;
      }

      return removedCount;
    },
    ensureTurnTimer({
      durationMilliseconds = null,
      matchId,
      startedAt = clock.now().toISOString(),
      turnId
    }) {
      const scope = createScopeKey({ matchId, turnId });
      const existing = timersByScope.get(scope);
      if (existing) {
        return buildState({
          expiresAt: existing.expiresAt,
          matchId,
          startedAt: existing.startedAt,
          turnId
        });
      }

      const effectiveDurationMilliseconds = resolveDurationMilliseconds({
        durationMilliseconds,
        matchId
      });
      const expiresAt = new Date(
        toMilliseconds(startedAt) + effectiveDurationMilliseconds
      ).toISOString();
      const nextState = buildState({
        expiresAt,
        matchId,
        startedAt,
        turnId
      });
      timersByScope.set(scope, nextState);
      return cloneState(nextState);
    },
    isSubmissionBeforeExpiry({ expiresAt, serverTimestamp }) {
      return toMilliseconds(serverTimestamp) < toMilliseconds(expiresAt);
    },
    getTurnTimer({ matchId, turnId }) {
      return cloneState(timersByScope.get(createScopeKey({ matchId, turnId })) ?? null);
    },
    listTimers() {
      return [...timersByScope.values()].map(cloneState);
    },
    setTurnTimer({ durationMilliseconds = null, matchId, startedAt, turnId }) {
      const normalizedStartedAt = startedAt ?? clock.now().toISOString();
      const effectiveDurationMilliseconds = resolveDurationMilliseconds({
        durationMilliseconds,
        matchId
      });
      const expiresAt = new Date(
        toMilliseconds(normalizedStartedAt) + effectiveDurationMilliseconds
      ).toISOString();
      const state = buildState({
        expiresAt,
        matchId,
        startedAt: normalizedStartedAt,
        turnId
      });
      timersByScope.set(createScopeKey({ matchId, turnId }), state);
      return cloneState(state);
    }
  };
}
