/* Purpose: Represent the authoritative player identity stored in the validation graph. */

export const CANONICAL_PLAYER_STATUSES = Object.freeze({
  ACTIVE: 'active',
  MERGED: 'merged',
  RETIRED_FROM_SOURCE: 'retired_from_source'
});

function assertNonEmptyString(value, fieldName) {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new TypeError(`${fieldName} must be a non-empty string.`);
  }
}

/**
 * Create one canonical player record.
 * @param {{
 *   canonicalPlayerId: string,
 *   displayName: string,
 *   normalizedName: string,
 *   lastSourceUpdateAt: string,
 *   lastGraphWriteAt: string,
 *   sourceAttributes?: Record<string, unknown>,
 *   status?: string
 * }} input
 */
export function createCanonicalPlayerRecord(input) {
  assertNonEmptyString(input.canonicalPlayerId, 'canonicalPlayerId');
  assertNonEmptyString(input.displayName, 'displayName');
  assertNonEmptyString(input.normalizedName, 'normalizedName');
  assertNonEmptyString(input.lastSourceUpdateAt, 'lastSourceUpdateAt');
  assertNonEmptyString(input.lastGraphWriteAt, 'lastGraphWriteAt');

  return {
    canonicalPlayerId: input.canonicalPlayerId.trim(),
    displayName: input.displayName.trim(),
    lastGraphWriteAt: input.lastGraphWriteAt,
    lastSourceUpdateAt: input.lastSourceUpdateAt,
    normalizedName: input.normalizedName.trim(),
    sourceAttributes:
      input.sourceAttributes && typeof input.sourceAttributes === 'object'
        ? { ...input.sourceAttributes }
        : {},
    status: input.status ?? CANONICAL_PLAYER_STATUSES.ACTIVE
  };
}
