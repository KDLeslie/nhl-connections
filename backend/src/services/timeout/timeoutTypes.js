/* Purpose: Define timeout-resolution domain models and validation helpers for UC-10 server-authoritative outcomes. */

function assertNonEmptyString(value, fieldName) {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new TypeError(`${fieldName} must be a non-empty string.`);
  }
}

function assertNullableString(value, fieldName) {
  if (value === null) {
    return;
  }

  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new TypeError(`${fieldName} must be a string or null.`);
  }
}

function assertTimeoutOutcome(value) {
  if (value !== 'eliminated' && value !== 'match_ended') {
    throw new TypeError('outcome must be one of eliminated or match_ended.');
  }
}

/**
 * Create one immutable timeout-result object.
 * @param {{
 *   matchId: string,
 *   participantId: string,
 *   reason: 'timeout',
 *   resolvedAt: string,
 *   outcome: 'eliminated' | 'match_ended',
 *   winnerParticipantId?: string | null
 * }} input
 */
export function createTimeoutResult(input) {
  assertNonEmptyString(input.matchId, 'matchId');
  assertNonEmptyString(input.participantId, 'participantId');
  assertNonEmptyString(input.resolvedAt, 'resolvedAt');
  assertNonEmptyString(input.reason, 'reason');
  assertTimeoutOutcome(input.outcome);

  if (input.reason.trim() !== 'timeout') {
    throw new TypeError('reason must be timeout.');
  }

  assertNullableString(input.winnerParticipantId ?? null, 'winnerParticipantId');

  return Object.freeze({
    matchId: input.matchId.trim(),
    outcome: input.outcome,
    participantId: input.participantId.trim(),
    reason: 'timeout',
    resolvedAt: input.resolvedAt.trim(),
    winnerParticipantId:
      input.winnerParticipantId === null || input.winnerParticipantId === undefined
        ? null
        : input.winnerParticipantId.trim()
  });
}

/**
 * Build one deterministic timeout idempotency key.
 * @param {{ matchId: string, turnId: string, expiresAt: string }} input
 */
export function createTimeoutIdempotencyKey({ expiresAt, matchId, turnId }) {
  assertNonEmptyString(matchId, 'matchId');
  assertNonEmptyString(turnId, 'turnId');
  assertNonEmptyString(expiresAt, 'expiresAt');
  return `${matchId.trim()}::${turnId.trim()}::${expiresAt.trim()}`;
}
