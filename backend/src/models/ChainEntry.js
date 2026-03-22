/* Purpose: Represent one accepted UC-06 chain entry with stable ordering metadata. */

function assertNonEmptyString(value, fieldName) {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new TypeError(`${fieldName} must be a non-empty string.`);
  }
}

/**
 * Create one chain-entry model.
 * @param {{
 *   canonicalPlayerId: string,
 *   entryId: string,
 *   matchId: string,
 *   orderIndex: number,
 *   submittedByParticipantId: string,
 *   timestamp: string
 * }} input
 */
export function createChainEntry(input) {
  assertNonEmptyString(input.canonicalPlayerId, 'canonicalPlayerId');
  assertNonEmptyString(input.entryId, 'entryId');
  assertNonEmptyString(input.matchId, 'matchId');
  assertNonEmptyString(input.submittedByParticipantId, 'submittedByParticipantId');
  assertNonEmptyString(input.timestamp, 'timestamp');

  if (!Number.isInteger(input.orderIndex) || input.orderIndex < 0) {
    throw new TypeError('orderIndex must be a non-negative integer.');
  }

  return {
    canonicalPlayerId: input.canonicalPlayerId.trim(),
    entryId: input.entryId.trim(),
    matchId: input.matchId.trim(),
    orderIndex: input.orderIndex,
    submittedByParticipantId: input.submittedByParticipantId.trim(),
    timestamp: input.timestamp
  };
}
