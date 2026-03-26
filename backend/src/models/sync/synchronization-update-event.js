/* Purpose: Normalize UC-42 synchronization payloads into explicit contract-compliant realtime events. */

export const SYNC_EVENT_TYPES = Object.freeze({
  CONNECTION_STATE_CHANGED: 'connection_state_changed',
  RESYNC_SNAPSHOT: 'resync_snapshot',
  TIMER_UPDATED: 'timer_updated',
  TURN_CHANGED: 'turn_changed',
  TURN_OUTCOME_APPLIED: 'turn_outcome_applied'
});

function assertTimestamp(value, fieldName) {
  if (typeof value !== 'string' || Number.isNaN(Date.parse(value))) {
    throw new Error(`${fieldName} must be an ISO-8601 timestamp string.`);
  }
}

/**
 * Create one synchronization event.
 * @param {{
 *   eventType: string,
 *   eventId?: string,
 *   fromVersion?: number,
 *   matchId: string,
 *   payload?: Record<string, unknown>,
 *   publishedAt?: string,
 *   timerRemainingMs?: number,
 *   toVersion?: number,
 *   turnOwnerId?: string
 * }} input
 */
export function createSynchronizationUpdateEvent({
  eventId = `sync-${Math.random().toString(16).slice(2)}`,
  eventType,
  fromVersion = 0,
  matchId,
  payload = {},
  publishedAt = new Date().toISOString(),
  timerRemainingMs,
  toVersion = fromVersion,
  turnOwnerId
}) {
  if (!Object.values(SYNC_EVENT_TYPES).includes(eventType)) {
    throw new Error('eventType must be a supported synchronization event.');
  }
  if (typeof matchId !== 'string' || matchId.trim().length === 0) {
    throw new Error('matchId must be a non-empty string.');
  }
  if (!Number.isInteger(fromVersion) || !Number.isInteger(toVersion) || toVersion < fromVersion) {
    throw new Error('Synchronization event versions must be monotonic.');
  }
  assertTimestamp(publishedAt, 'publishedAt');
  if (
    timerRemainingMs !== undefined &&
    (!Number.isInteger(timerRemainingMs) || timerRemainingMs < 0)
  ) {
    throw new Error('timerRemainingMs must be a non-negative integer when provided.');
  }

  return {
    eventId,
    eventType,
    fromVersion,
    matchId,
    payload: structuredClone(payload),
    publishedAt,
    timerRemainingMs,
    toVersion,
    turnOwnerId
  };
}
