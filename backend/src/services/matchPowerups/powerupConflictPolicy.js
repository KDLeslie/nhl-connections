/* Purpose: Enforce UC-13 first-valid conflict semantics for nearly simultaneous in-match powerup requests. */

/**
 * Create a conflict-policy evaluator for in-match powerup requests.
 * @param {{
 *   clock: { now: () => Date },
 *   conflictWindowMs?: number
 * }} options
 */
export function createPowerupConflictPolicy({
  clock,
  conflictWindowMs = 1500
}) {
  const latestAcceptedByConflictGroup = new Map();

  function createKey(matchId, conflictGroup) {
    return `${matchId}::${conflictGroup}`;
  }

  return {
    clearMatch({ matchId }) {
      for (const key of latestAcceptedByConflictGroup.keys()) {
        if (key.startsWith(`${matchId}::`)) {
          latestAcceptedByConflictGroup.delete(key);
        }
      }
    },
    evaluateCandidate({
      conflictGroup,
      matchId,
      requestedAt
    }) {
      if (typeof conflictGroup !== 'string' || conflictGroup.trim().length === 0) {
        return {
          allowed: true,
          reason: null
        };
      }

      const key = createKey(matchId, conflictGroup);
      const latestAccepted = latestAcceptedByConflictGroup.get(key);
      if (!latestAccepted) {
        return {
          allowed: true,
          reason: null
        };
      }

      const requestedTime = new Date(requestedAt).getTime();
      const acceptedTime = new Date(latestAccepted.acceptedAt).getTime();
      const deltaMs = requestedTime - acceptedTime;

      if (deltaMs >= 0 && deltaMs <= conflictWindowMs) {
        return {
          allowed: false,
          reason: 'first_valid_server_received'
        };
      }

      return {
        allowed: true,
        reason: null
      };
    },
    getDebugSnapshot() {
      return [...latestAcceptedByConflictGroup.entries()].map(([key, value]) => ({
        acceptedAt: value.acceptedAt,
        conflictGroup: key.split('::')[1],
        matchId: key.split('::')[0],
        stateVersion: value.stateVersion
      }));
    },
    recordAccepted({ conflictGroup, matchId, stateVersion }) {
      if (typeof conflictGroup !== 'string' || conflictGroup.trim().length === 0) {
        return;
      }

      latestAcceptedByConflictGroup.set(createKey(matchId, conflictGroup), {
        acceptedAt: clock.now().toISOString(),
        stateVersion
      });
    }
  };
}
