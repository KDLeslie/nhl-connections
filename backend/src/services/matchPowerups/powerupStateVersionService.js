/* Purpose: Maintain monotonically increasing UC-13 authoritative state versions per active match. */

/**
 * Create a per-match state-version service for powerup activations.
 */
export function createPowerupStateVersionService() {
  const currentVersionsByMatch = new Map();

  return {
    advance({ matchId }) {
      const nextVersion = (currentVersionsByMatch.get(matchId) ?? 0) + 1;
      currentVersionsByMatch.set(matchId, nextVersion);
      return nextVersion;
    },
    clearMatch({ matchId }) {
      currentVersionsByMatch.delete(matchId);
    },
    getCurrentVersion({ matchId }) {
      return currentVersionsByMatch.get(matchId) ?? 0;
    },
    initializeMatch({ matchId, stateVersion = 0 }) {
      if (!Number.isInteger(stateVersion) || stateVersion < 0) {
        throw new TypeError('stateVersion must be a non-negative integer.');
      }

      currentVersionsByMatch.set(matchId, stateVersion);
      return stateVersion;
    }
  };
}
