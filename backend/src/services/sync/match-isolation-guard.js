/* Purpose: Enforce UC-42 match scoping so one match never consumes another match's synchronization events. */

/**
 * Create one match isolation guard.
 */
export function createMatchIsolationGuard() {
  return {
    assertSameMatch(expectedMatchId, eventOrPayload) {
      if (!eventOrPayload || eventOrPayload.matchId !== expectedMatchId) {
        throw new Error('Synchronization event does not belong to the requested match.');
      }

      return structuredClone(eventOrPayload);
    }
  };
}
