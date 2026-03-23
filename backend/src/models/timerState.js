/* Purpose: Model authoritative UC-07 turn timer state snapshots for expiry ordering and UI tick payloads. */

function assertNonEmptyString(value, fieldName) {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new TypeError(`${fieldName} must be a non-empty string.`);
  }
}

function assertNonNegativeInteger(value, fieldName) {
  if (!Number.isInteger(value) || value < 0) {
    throw new TypeError(`${fieldName} must be a non-negative integer.`);
  }
}

/**
 * Create one immutable timer-state model.
 * @param {{
 *   expiresAt: string,
 *   matchId: string,
 *   remainingMs: number,
 *   serverTimestamp: string,
 *   startedAt: string,
 *   turnId: string
 * }} input
 */
export function createTimerState(input) {
  assertNonEmptyString(input.expiresAt, 'expiresAt');
  assertNonEmptyString(input.matchId, 'matchId');
  assertNonEmptyString(input.serverTimestamp, 'serverTimestamp');
  assertNonEmptyString(input.startedAt, 'startedAt');
  assertNonEmptyString(input.turnId, 'turnId');
  assertNonNegativeInteger(input.remainingMs, 'remainingMs');

  return Object.freeze({
    expiresAt: input.expiresAt.trim(),
    matchId: input.matchId.trim(),
    remainingMs: input.remainingMs,
    serverTimestamp: input.serverTimestamp.trim(),
    startedAt: input.startedAt.trim(),
    turnId: input.turnId.trim()
  });
}
