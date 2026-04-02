/* Purpose: Capture deterministic duplicate-conflict resolution records for UC-45. */

function cloneValue(value) {
  return structuredClone(value);
}

/**
 * Create the in-memory conflict resolution store.
 */
export function createConflictResolutionStore() {
  const recordsByConflictId = new Map();
  const recordsByMatchId = new Map();

  function recordConflict(record) {
    recordsByConflictId.set(record.conflictId, cloneValue(record));
    const matchRecords = recordsByMatchId.get(record.matchId) ?? [];
    matchRecords.push(cloneValue(record));
    recordsByMatchId.set(record.matchId, matchRecords);
    return cloneValue(record);
  }

  return {
    getByConflictId(conflictId) {
      return cloneValue(recordsByConflictId.get(conflictId) ?? null);
    },
    listByMatch(matchId) {
      return (recordsByMatchId.get(matchId) ?? []).map(cloneValue);
    },
    record({ canonicalPlayerId, contendingSubmissionIds, matchId, resolvedAt, tieBreakApplied, winner }) {
      const conflictId = `${matchId}::${canonicalPlayerId}::${resolvedAt}`;
      return recordConflict({
        canonicalPlayerId,
        conflictId,
        contendingSubmissionIds: [...contendingSubmissionIds],
        matchId,
        resolvedAt,
        tieBreakApplied,
        tieBreakField: tieBreakApplied ? 'submissionId_lexicographic_ascending' : null,
        winningServerAcceptedAt: winner.serverAcceptedAt,
        winningSubmissionId: winner.submissionId
      });
    }
  };
}
