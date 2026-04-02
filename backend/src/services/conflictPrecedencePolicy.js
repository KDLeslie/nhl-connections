/* Purpose: Apply deterministic FR-015 conflict precedence for duplicate submissions. */

function compareSubmissionIds(leftId, rightId) {
  return String(leftId ?? '').localeCompare(String(rightId ?? ''));
}

function compareTimestamps(leftAt, rightAt) {
  const leftTime = Date.parse(leftAt ?? '');
  const rightTime = Date.parse(rightAt ?? '');
  if (Number.isNaN(leftTime) || Number.isNaN(rightTime)) {
    return compareSubmissionIds(leftAt, rightAt);
  }

  if (leftTime !== rightTime) {
    return leftTime - rightTime;
  }

  return 0;
}

/**
 * Create the deterministic conflict-precedence policy helper.
 */
export function createConflictPrecedencePolicy() {
  return {
    compare(left, right) {
      const timestampComparison = compareTimestamps(left.serverAcceptedAt, right.serverAcceptedAt);
      if (timestampComparison !== 0) {
        return timestampComparison;
      }

      return compareSubmissionIds(left.submissionId, right.submissionId);
    },
    selectWinner(left, right) {
      const comparison = this.compare(left, right);
      if (comparison <= 0) {
        return {
          comparison,
          tieBreakApplied:
            Date.parse(left.serverAcceptedAt ?? '') === Date.parse(right.serverAcceptedAt ?? ''),
          winner: left,
          loser: right
        };
      }

      return {
        comparison,
        tieBreakApplied:
          Date.parse(left.serverAcceptedAt ?? '') === Date.parse(right.serverAcceptedAt ?? ''),
        winner: right,
        loser: left
      };
    }
  };
}
