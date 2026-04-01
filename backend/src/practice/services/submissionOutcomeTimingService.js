/* Purpose: Record single-player practice submission timings for latency evidence and validation. */

function clone(value) {
  return structuredClone(value);
}

/**
 * Create the UC-30 submission timing service.
 * @param {{ clock: { now: () => Date } }} options
 */
export function createSubmissionOutcomeTimingService({ clock }) {
  const entries = [];

  return {
    /**
     * List the captured submission-outcome timing entries.
     */
    listEntries() {
      return entries.map((entry) => clone(entry));
    },
    /**
     * Record one submission outcome duration.
     * @param {{
     *   attemptStatus?: string,
     *   durationMs: number,
     *   outcome: string,
     *   practiceAttemptId: string
     * }} entry
     */
    record({
      attemptStatus,
      durationMs,
      outcome,
      practiceAttemptId
    }) {
      const nextEntry = {
        attemptStatus: attemptStatus ?? 'active',
        durationMs,
        occurredAt: clock.now().toISOString(),
        outcome,
        practiceAttemptId
      };
      entries.push(nextEntry);
      return clone(nextEntry);
    },
    /**
     * Summarize the currently recorded submission-outcome timings.
     */
    summarize() {
      if (entries.length === 0) {
        return {
          outcomeCount: 0,
          outcomesWithinTwoSeconds: 0,
          percentWithinTwoSeconds: 0
        };
      }

      const outcomesWithinTwoSeconds = entries.filter((entry) => entry.durationMs <= 2_000).length;
      return {
        outcomeCount: entries.length,
        outcomesWithinTwoSeconds,
        percentWithinTwoSeconds: (outcomesWithinTwoSeconds / entries.length) * 100
      };
    }
  };
}
