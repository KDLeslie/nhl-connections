/* Purpose: Capture and compare match progression snapshots for UC-45 unchanged-state guarantees. */

function cloneValue(value) {
  return structuredClone(value);
}

function hashChain(chainPlayerIds) {
  return (chainPlayerIds ?? []).join('::');
}

/**
 * Create the match-progress snapshot helper.
 */
export function createMatchProgressSnapshotService() {
  return {
    capture(match, capturedAt) {
      return {
        capturedAt,
        chainStateHash: hashChain(match.chainPlayerIds ?? []),
        currentPlayerContext: match.currentPlayerId ?? null,
        matchId: match.matchId,
        scoreStateHash: match.scoreStateHash ?? null,
        turnId: match.turnId ?? null
      };
    },
    isUnchanged(before, after) {
      if (!before || !after) {
        return false;
      }
      return (
        before.chainStateHash === after.chainStateHash &&
        before.currentPlayerContext === after.currentPlayerContext &&
        before.turnId === after.turnId &&
        before.scoreStateHash === after.scoreStateHash
      );
    },
    clone(snapshot) {
      return cloneValue(snapshot);
    }
  };
}
