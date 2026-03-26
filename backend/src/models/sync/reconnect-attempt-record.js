/* Purpose: Record deterministic reconnect attempts and outcomes for UC-42 diagnostics. */

export const RECONNECT_OUTCOMES = Object.freeze({
  DEADLINE_EXPIRED: 'deadline_expired',
  FAILED: 'failed',
  SUCCESS: 'success'
});

/**
 * Create one reconnect attempt record.
 * @param {{
 *   attemptId?: string,
 *   attemptNumber: number,
 *   attemptedAt: string,
 *   backoffDelayMs: number,
 *   matchId: string,
 *   outcome: 'success' | 'failed' | 'deadline_expired',
 *   playerId: string
 * }} input
 */
export function createReconnectAttemptRecord({
  attemptId = `attempt-${Math.random().toString(16).slice(2)}`,
  attemptNumber,
  attemptedAt,
  backoffDelayMs,
  matchId,
  outcome,
  playerId
}) {
  if (!Number.isInteger(attemptNumber) || attemptNumber <= 0) {
    throw new Error('attemptNumber must be a positive integer.');
  }
  if (!Number.isInteger(backoffDelayMs) || backoffDelayMs < 0) {
    throw new Error('backoffDelayMs must be a non-negative integer.');
  }
  if (!Object.values(RECONNECT_OUTCOMES).includes(outcome)) {
    throw new Error('Reconnect outcome must be supported.');
  }

  return {
    attemptId,
    attemptNumber,
    attemptedAt,
    backoffDelayMs,
    matchId,
    outcome,
    playerId
  };
}
