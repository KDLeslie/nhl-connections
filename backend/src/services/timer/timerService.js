/* Purpose: Provide UC-10 authoritative timer helpers used by timeout resolution and resync workflows. */

function toMilliseconds(isoTimestamp) {
  return Date.parse(isoTimestamp);
}

/**
 * Create timer helper APIs around the shared turn timer service.
 * @param {{
 *   turnTimerService: ReturnType<import('../turnTimerService.js').createTurnTimerService>
 * }} options
 */
export function createTimerService({ turnTimerService }) {
  return {
    clearTimersForMatch({ matchId }) {
      if (typeof turnTimerService.clearTurnTimersForMatch !== 'function') {
        return 0;
      }

      return turnTimerService.clearTurnTimersForMatch({
        matchId
      });
    },
    ensureTimer({ matchId, startedAt, turnId }) {
      return turnTimerService.ensureTurnTimer({
        matchId,
        startedAt,
        turnId
      });
    },
    getTimer({ matchId, turnId }) {
      return turnTimerService.getTurnTimer({
        matchId,
        turnId
      });
    },
    isExpired({ expiresAt, serverTimestamp }) {
      return toMilliseconds(serverTimestamp) >= toMilliseconds(expiresAt);
    },
    isSubmissionBeforeExpiry({ expiresAt, serverTimestamp }) {
      return turnTimerService.isSubmissionBeforeExpiry({
        expiresAt,
        serverTimestamp
      });
    },
    listTimers() {
      return turnTimerService.listTimers();
    },
    setTimer({ durationMilliseconds, matchId, startedAt, turnId }) {
      return turnTimerService.setTurnTimer({
        durationMilliseconds,
        matchId,
        startedAt,
        turnId
      });
    }
  };
}
