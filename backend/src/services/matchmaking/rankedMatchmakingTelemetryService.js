/* Purpose: Record secret-safe ranked matchmaking telemetry hooks for timeout, duplicate, and recovery outcomes. */

function cloneValue(value) {
  return structuredClone(value);
}

/**
 * Create ranked matchmaking telemetry helpers.
 * @param {{
 *   clock?: { now: () => Date },
 *   logger?: { info?: (event: Record<string, unknown>) => void }
 * }} options
 */
export function createRankedMatchmakingTelemetryService({
  clock = { now: () => new Date() },
  logger = null
} = {}) {
  const events = [];

  function record(eventType, metadata = {}) {
    const event = {
      eventType,
      metadata: cloneValue(metadata),
      recordedAt: clock.now().toISOString()
    };
    events.push(event);
    if (typeof logger?.info === 'function') {
      logger.info(event);
    }

    return cloneValue(event);
  }

  return {
    listEvents() {
      return events.map(cloneValue);
    },
    record,
    recordCreationRecovery(metadata) {
      return record('ranked_matchmaking.creation_recovery', metadata);
    },
    recordDuplicateSuppression(metadata) {
      return record('ranked_matchmaking.duplicate_assignment_suppressed', metadata);
    },
    recordTimeout(metadata) {
      return record('ranked_matchmaking.timeout', metadata);
    }
  };
}
