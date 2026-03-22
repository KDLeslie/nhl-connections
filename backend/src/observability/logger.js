/* Purpose: Capture UC-05 join-flow operational events for diagnostics and automated verification. */

/**
 * Create an in-memory join-flow event logger.
 */
export function createJoinFlowLogger() {
  const events = [];

  return {
    /**
     * Record one join-flow event.
     * @param {{
     *   eventType: string,
     *   matchType?: string,
     *   metadata?: Record<string, unknown>,
     *   occurredAt: string,
     *   playerIdentity: string
     * }} event
     */
    record(event) {
      events.push({
        eventType: event.eventType,
        matchType: event.matchType ?? null,
        metadata: structuredClone(event.metadata ?? {}),
        occurredAt: event.occurredAt,
        playerIdentity: event.playerIdentity
      });
    },
    listEvents() {
      return events.map((event) => structuredClone(event));
    },
    reset() {
      events.length = 0;
    }
  };
}

/**
 * Create an in-memory turn-submission event logger.
 */
export function createTurnSubmissionLogger() {
  const events = [];

  return {
    /**
     * Record one turn-submission operational event.
     * @param {{
     *   blockedForMilliseconds?: number,
     *   eventType: string,
     *   matchId: string,
     *   occurredAt: string
     * }} event
     */
    record(event) {
      events.push({
        blockedForMilliseconds:
          Number.isFinite(event.blockedForMilliseconds)
            ? Number(event.blockedForMilliseconds)
            : null,
        eventType: event.eventType,
        matchId: event.matchId,
        occurredAt: event.occurredAt
      });
    },
    listEvents() {
      return events.map((event) => structuredClone(event));
    },
    reset() {
      events.length = 0;
    }
  };
}
