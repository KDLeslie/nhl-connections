/* Purpose: Build UC-10 timer resync snapshots and optional timeout fallback data for drift recovery. */

/**
 * Create the timer-resync service.
 * @param {{
 *   matchRuntimeService: ReturnType<import('../validation/matchRuntimeService.js').createMatchRuntimeService>,
 *   timerService: ReturnType<import('./timerService.js').createTimerService>,
 *   timeoutResolutionService: ReturnType<import('../timeout/timeoutResolutionService.js').createTimeoutResolutionService>,
 *   timeoutRealtimeService?: ReturnType<import('../timeout/timeoutRealtimeService.js').createTimeoutRealtimeService>
 * }} options
 */
export function createTimerResyncService({
  matchRuntimeService,
  timerService,
  timeoutResolutionService,
  timeoutRealtimeService = {
    publishTimerResync() {
      return null;
    }
  }
}) {
  const versionByMatchTurnScope = new Map();

  function toScope(matchId, turnId) {
    return `${matchId}::${turnId}`;
  }

  function incrementVersion(matchId, turnId) {
    const scope = toScope(matchId, turnId);
    const nextVersion = (versionByMatchTurnScope.get(scope) ?? 0) + 1;
    versionByMatchTurnScope.set(scope, nextVersion);
    return nextVersion;
  }

  return {
    createResyncSnapshot({ matchId, turnId }) {
      const match = matchRuntimeService.getMatch(matchId);
      if (!match) {
        return null;
      }

      const activeTurnId = turnId ?? match.turnId;
      const timer =
        timerService.getTimer({
          matchId,
          turnId: activeTurnId
        }) ??
        timerService.ensureTimer({
          matchId,
          turnId: activeTurnId
        });
      const version = incrementVersion(matchId, activeTurnId);
      const timeoutResult = timeoutResolutionService.getForMatchTurn({
        matchId,
        turnId: activeTurnId
      });

      timeoutRealtimeService.publishTimerResync({
        activeParticipantId: match.activeTurnParticipantId,
        expiresAt: timer.expiresAt,
        matchId,
        turnId: activeTurnId,
        version
      });

      return {
        activeParticipantId: match.activeTurnParticipantId,
        expiresAt: timer.expiresAt,
        matchId,
        remainingMs: timer.remainingMs,
        serverTimestamp: timer.serverTimestamp,
        timeoutResult,
        turnId: activeTurnId,
        version
      };
    }
  };
}
