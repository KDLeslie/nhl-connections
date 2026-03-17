/* Purpose: Define normalized competitive-leaderboard request, response, and observability helpers for UC-29. */

export const COMPETITIVE_LEADERBOARD_SCOPES = Object.freeze([
  'global',
  'regional',
  'seasonal'
]);

export const COMPETITIVE_LEADERBOARD_SOURCES = Object.freeze([
  'page_open',
  'view_switch',
  'auto_retry',
  'manual_retry'
]);

export const COMPETITIVE_LEADERBOARD_MESSAGE_KEYS = Object.freeze({
  EMPTY: 'COMPETITIVE_LEADERBOARD_EMPTY',
  LOADED: 'COMPETITIVE_LEADERBOARD_LOADED',
  TEMPORARILY_UNAVAILABLE: 'COMPETITIVE_LEADERBOARD_TEMPORARILY_UNAVAILABLE'
});

export const COMPETITIVE_LEADERBOARD_RANKING_POLICY =
  'elo_desc_wins_desc_losses_asc_player_name_asc';

export const COMPETITIVE_LEADERBOARD_REGIONAL_QUALIFIERS = Object.freeze([
  'na',
  'eu',
  'apac'
]);

export const COMPETITIVE_LEADERBOARD_DEFAULT_VISIBLE_LIMIT = 10;

const SECRET_FIELD_PATTERN = /(secret|token|password|hash|credential|cookie)/i;

/**
 * Return true when a metadata value is a plain object.
 * @param {unknown} value
 */
function isObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

/**
 * Recursively remove secret-like metadata fields from operational-event payloads.
 * @param {unknown} metadata
 */
export function sanitizeCompetitiveLeaderboardMetadata(metadata) {
  if (Array.isArray(metadata)) {
    return metadata.map((item) => sanitizeCompetitiveLeaderboardMetadata(item));
  }

  if (isObject(metadata)) {
    return Object.entries(metadata).reduce((clean, [key, value]) => {
      if (SECRET_FIELD_PATTERN.test(key)) {
        return clean;
      }

      clean[key] = sanitizeCompetitiveLeaderboardMetadata(value);
      return clean;
    }, {});
  }

  return metadata;
}

/**
 * Build one normalized leaderboard row.
 * @param {{
 *   rankPosition: number,
 *   playerId: string,
 *   playerName: string,
 *   currentElo: number,
 *   winCount: number,
 *   lossCount: number,
 *   isRequestingPlayer?: boolean
 * }} entry
 */
export function createCompetitiveLeaderboardEntry(entry) {
  return {
    currentElo: entry.currentElo,
    isRequestingPlayer: Boolean(entry.isRequestingPlayer),
    lossCount: entry.lossCount,
    playerId: entry.playerId,
    playerName: entry.playerName,
    rankPosition: entry.rankPosition,
    winCount: entry.winCount
  };
}

/**
 * Build one normalized own-rank context payload.
 * @param {{
 *   contextState: 'highlighted_in_view' | 'separate_rank_summary' | 'unranked',
 *   rankPosition?: number | null
 * }} context
 */
export function createOwnRankContext(context) {
  return {
    contextState: context.contextState,
    rankPosition: context.rankPosition ?? null
  };
}

/**
 * Build one normalized fallback-view descriptor.
 * @param {{ scope: 'global' | 'regional' | 'seasonal', qualifier?: string | null }} descriptor
 */
export function createFallbackViewDescriptor(descriptor) {
  return {
    qualifier: descriptor.qualifier ?? null,
    scope: descriptor.scope
  };
}
