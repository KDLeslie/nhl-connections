/* Purpose: Model per-player UC-07 turn rate-limiting state for fixed-window cooldown enforcement. */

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
 * Create one immutable rate-limit state snapshot.
 * @param {{
 *   cooldownUntil: string | null,
 *   playerId: string,
 *   submissionCount: number,
 *   turnId: string,
 *   windowStartAt: string
 * }} input
 */
export function createRateLimitState(input) {
  assertNonEmptyString(input.playerId, 'playerId');
  assertNonEmptyString(input.turnId, 'turnId');
  assertNonEmptyString(input.windowStartAt, 'windowStartAt');
  assertNonNegativeInteger(input.submissionCount, 'submissionCount');

  if (input.cooldownUntil !== null && typeof input.cooldownUntil !== 'string') {
    throw new TypeError('cooldownUntil must be a string timestamp or null.');
  }

  return Object.freeze({
    cooldownUntil: input.cooldownUntil ? input.cooldownUntil.trim() : null,
    playerId: input.playerId.trim(),
    submissionCount: input.submissionCount,
    turnId: input.turnId.trim(),
    windowStartAt: input.windowStartAt.trim()
  });
}
