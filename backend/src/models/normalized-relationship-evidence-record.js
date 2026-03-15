/* Purpose: Normalize same-game teammate evidence into one validation-safe relationship input shape. */

export const SUPPORTED_GAME_TYPES = Object.freeze({
  PLAYOFF: 'playoff',
  REGULAR_SEASON: 'regular_season'
});

function assertNonEmptyString(value, fieldName) {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new TypeError(`${fieldName} must be a non-empty string.`);
  }
}

/**
 * Convert NHL API game-type values into the UC-37 contract enum.
 * @param {number | string} value
 */
export function normalizeSupportingGameType(value) {
  if (value === 2 || value === '2' || value === SUPPORTED_GAME_TYPES.REGULAR_SEASON) {
    return SUPPORTED_GAME_TYPES.REGULAR_SEASON;
  }

  if (value === 3 || value === '3' || value === SUPPORTED_GAME_TYPES.PLAYOFF) {
    return SUPPORTED_GAME_TYPES.PLAYOFF;
  }

  throw new TypeError('supportingGameType must be regular_season or playoff.');
}

/**
 * Convert NHL API season identifiers such as 20252026 into 2025-2026.
 * @param {number | string} value
 */
export function formatSeasonLabel(value) {
  const normalized = String(value ?? '').trim();
  if (normalized.length === 8 && /^\d{8}$/u.test(normalized)) {
    return `${normalized.slice(0, 4)}-${normalized.slice(4)}`;
  }

  assertNonEmptyString(normalized, 'supportingSeasonLabel');
  return normalized;
}

/**
 * Create one normalized teammate-evidence record.
 * @param {{
 *   playerAId: string,
 *   playerBId: string,
 *   supportingTeamId: string,
 *   supportingSeasonLabel: string,
 *   supportingGameId: string,
 *   supportingGameType: string,
 *   sourceAttributes?: Record<string, unknown>
 * }} input
 */
export function createNormalizedRelationshipEvidenceRecord(input) {
  assertNonEmptyString(input.playerAId, 'playerAId');
  assertNonEmptyString(input.playerBId, 'playerBId');
  assertNonEmptyString(input.supportingTeamId, 'supportingTeamId');
  assertNonEmptyString(input.supportingGameId, 'supportingGameId');

  const supportingGameType = normalizeSupportingGameType(input.supportingGameType);
  const supportingSeasonLabel = formatSeasonLabel(input.supportingSeasonLabel);
  const playerAId = input.playerAId.trim();
  const playerBId = input.playerBId.trim();

  if (playerAId === playerBId) {
    throw new TypeError('playerAId and playerBId must reference distinct players.');
  }

  return {
    playerAId,
    playerBId,
    sourceAttributes:
      input.sourceAttributes && typeof input.sourceAttributes === 'object'
        ? { ...input.sourceAttributes }
        : {},
    supportingGameId: input.supportingGameId.trim(),
    supportingGameType,
    supportingSeasonLabel,
    supportingTeamId: input.supportingTeamId.trim()
  };
}

/**
 * Build one normalized relationship-evidence record from NHL API boxscore/game payloads.
 * @param {{
 *   game: Record<string, unknown>,
 *   playerAId: string,
 *   playerBId: string,
 *   team: Record<string, unknown>
 * }} input
 */
export function createNormalizedRelationshipEvidenceRecordFromApi({
  game,
  playerAId,
  playerBId,
  team
}) {
  return createNormalizedRelationshipEvidenceRecord({
    playerAId,
    playerBId,
    sourceAttributes: {
      gameDate: game?.gameDate ?? null,
      originalApiGameTypeId: game?.gameType ?? game?.gameTypeId ?? null,
      teamAbbrev: team?.abbrev ?? team?.teamAbbrev ?? null
    },
    supportingGameId: String(game?.id ?? game?.gameId ?? '').trim(),
    supportingGameType: game?.gameType ?? game?.gameTypeId,
    supportingSeasonLabel: formatSeasonLabel(game?.season ?? game?.seasonId),
    supportingTeamId: String(team?.id ?? team?.teamId ?? '').trim()
  });
}
