/* Purpose: Model one UC-07 turn guess attempt with normalized, server-authored metadata. */

function assertNonEmptyString(value, fieldName) {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new TypeError(`${fieldName} must be a non-empty string.`);
  }
}

const ALLOWED_ATTEMPT_STATUSES = new Set(['pending', 'accepted', 'rejected', 'rate_limited']);

/**
 * Create one immutable turn-attempt model.
 * @param {{
 *   attemptId: string,
 *   inputText: string,
 *   matchId: string,
 *   playerId: string,
 *   serverTimestamp: string,
 *   status: 'pending' | 'accepted' | 'rejected' | 'rate_limited',
 *   submittedAt: string,
 *   turnId: string,
 *   rejectReason?: string | null,
 *   warningType?: string | null
 * }} input
 */
export function createTurnAttempt(input) {
  assertNonEmptyString(input.attemptId, 'attemptId');
  assertNonEmptyString(input.inputText, 'inputText');
  assertNonEmptyString(input.matchId, 'matchId');
  assertNonEmptyString(input.playerId, 'playerId');
  assertNonEmptyString(input.serverTimestamp, 'serverTimestamp');
  assertNonEmptyString(input.submittedAt, 'submittedAt');
  assertNonEmptyString(input.turnId, 'turnId');

  if (!ALLOWED_ATTEMPT_STATUSES.has(input.status)) {
    throw new TypeError('status must be one of pending, accepted, rejected, or rate_limited.');
  }

  return Object.freeze({
    attemptId: input.attemptId.trim(),
    inputText: input.inputText.trim(),
    matchId: input.matchId.trim(),
    playerId: input.playerId.trim(),
    rejectReason:
      typeof input.rejectReason === 'string' && input.rejectReason.trim().length > 0
        ? input.rejectReason.trim()
        : null,
    serverTimestamp: input.serverTimestamp.trim(),
    status: input.status,
    submittedAt: input.submittedAt.trim(),
    turnId: input.turnId.trim(),
    warningType:
      typeof input.warningType === 'string' && input.warningType.trim().length > 0
        ? input.warningType.trim()
        : null
  });
}
