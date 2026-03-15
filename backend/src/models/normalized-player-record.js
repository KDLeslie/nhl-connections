/* Purpose: Normalize canonical player identities from NHL API-derived source payloads. */

function assertNonEmptyString(value, fieldName) {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new TypeError(`${fieldName} must be a non-empty string.`);
  }
}

/**
 * Normalize a display name into a stable lowercase identity key.
 * @param {string} value
 */
export function normalizePlayerName(value) {
  assertNonEmptyString(value, 'displayName');
  return value.trim().toLowerCase().replace(/\s+/gu, ' ');
}

/**
 * Create one normalized player record.
 * @param {{
 *   canonicalPlayerId: string,
 *   displayName: string,
 *   normalizedName: string,
 *   sourceAttributes?: Record<string, unknown>
 * }} input
 */
export function createNormalizedPlayerRecord(input) {
  assertNonEmptyString(input.canonicalPlayerId, 'canonicalPlayerId');
  assertNonEmptyString(input.displayName, 'displayName');
  assertNonEmptyString(input.normalizedName, 'normalizedName');

  return {
    canonicalPlayerId: input.canonicalPlayerId.trim(),
    displayName: input.displayName.trim(),
    normalizedName: normalizePlayerName(input.normalizedName),
    sourceAttributes:
      input.sourceAttributes && typeof input.sourceAttributes === 'object'
        ? { ...input.sourceAttributes }
        : {}
  };
}

function resolveDisplayName(player, playerDetails) {
  if (typeof player?.name?.default === 'string' && player.name.default.trim().length > 0) {
    return player.name.default.trim();
  }

  if (
    typeof playerDetails?.firstName?.default === 'string' &&
    typeof playerDetails?.lastName?.default === 'string'
  ) {
    return `${playerDetails.firstName.default} ${playerDetails.lastName.default}`.trim();
  }

  throw new TypeError('player display name could not be derived from the NHL API payload.');
}

/**
 * Build a normalized player record from NHL API player and player-landing fields.
 * @param {{
 *   player: Record<string, unknown>,
 *   playerDetails?: Record<string, unknown>
 * }} input
 */
export function createNormalizedPlayerRecordFromApi({ player, playerDetails = {} }) {
  const canonicalPlayerId = String(player?.playerId ?? playerDetails?.playerId ?? '').trim();
  const displayName = resolveDisplayName(player, playerDetails);

  return createNormalizedPlayerRecord({
    canonicalPlayerId,
    displayName,
    normalizedName: displayName,
    sourceAttributes: {
      currentTeamAbbrev:
        playerDetails?.currentTeamAbbrev ?? player?.teamAbbrev ?? player?.currentTeamAbbrev ?? null,
      currentTeamId:
        playerDetails?.currentTeamId ?? player?.teamId ?? player?.currentTeamId ?? null,
      isActive: playerDetails?.isActive ?? true,
      position: player?.position ?? playerDetails?.position ?? null,
      sweaterNumber: player?.sweaterNumber ?? playerDetails?.sweaterNumber ?? null
    }
  });
}
