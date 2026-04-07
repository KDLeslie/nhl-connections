/* Purpose: Define stable profile snapshot builders shared by the UC-04 API and services. */

export const DEFAULT_MATCHMAKING_ELO = 1000;
export const PROFILE_SUMMARY_RECENT_GAME_LIMIT = 5;

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function sanitizeOpponentLabel(opponentLabel) {
  if (typeof opponentLabel !== 'string') {
    return 'Unknown player';
  }

  const trimmedLabel = opponentLabel.trim();
  if (!trimmedLabel) {
    return 'Unknown player';
  }

  const normalizedLabel = trimmedLabel.toLowerCase();
  if (
    UUID_PATTERN.test(trimmedLabel) ||
    normalizedLabel.startsWith('participant-') ||
    normalizedLabel.startsWith('account-') ||
    normalizedLabel.startsWith('account:')
  ) {
    return 'Registered player';
  }

  return trimmedLabel;
}

function sanitizeGame(game) {
  return {
    ...game,
    opponentLabel: sanitizeOpponentLabel(game?.opponentLabel)
  };
}

function sanitizeGames(games) {
  return Array.isArray(games) ? games.map(sanitizeGame) : [];
}

/**
 * Count wins and losses from a full game history.
 * @param {Array<{ outcome: string }>} games
 */
export function summarizeWinsAndLosses(games) {
  return games.reduce(
    (summary, game) => {
      if (game.outcome === 'win') {
        summary.wins += 1;
      }

      if (game.outcome === 'loss') {
        summary.losses += 1;
      }

      return summary;
    },
    {
      losses: 0,
      wins: 0
    }
  );
}

/**
 * Build a registered-player summary snapshot payload.
 * @param {{
 *   eloRating: number,
 *   recentGames: Array<Record<string, unknown>>,
 *   snapshotCapturedAt: string,
 *   losses: number,
 *   wins: number
 * }} options
 */
export function createRegisteredSummarySnapshot({
  eloRating,
  recentGames,
  snapshotCapturedAt,
  losses,
  wins
}) {
  return {
    autoRefreshEnabled: false,
    eloRating,
    losses,
    playerType: 'registered_user',
    recentGames: sanitizeGames(recentGames),
    snapshotCapturedAt,
    wins
  };
}

/**
 * Build the guest-player summary snapshot payload.
 * @param {{
 *   eloRating?: number,
 *   losses?: number,
 *   recentGames?: Array<Record<string, unknown>>,
 *   snapshotCapturedAt: string,
 *   wins?: number
 * }} options
 */
export function createGuestSummarySnapshot({
  eloRating = DEFAULT_MATCHMAKING_ELO,
  losses = 0,
  recentGames = [],
  snapshotCapturedAt,
  wins = 0
}) {
  const normalizedRecentGames = sanitizeGames(recentGames);

  return {
    autoRefreshEnabled: false,
    eloRating,
    losses,
    playerType: 'guest_user',
    recentGames: normalizedRecentGames,
    snapshotCapturedAt,
    wins
  };
}

/**
 * Build a partial registered-player summary payload.
 * @param {{
 *   availableData: Record<string, unknown>,
 *   message: string,
 *   missingFields: string[],
 *   snapshotCapturedAt: string
 * }} options
 */
export function createPartialProfileSummary({
  availableData,
  message,
  missingFields,
  snapshotCapturedAt
}) {
  const normalizedAvailableData = {
    ...availableData,
    ...(Array.isArray(availableData?.recentGames)
      ? {
          recentGames: sanitizeGames(availableData.recentGames)
        }
      : {})
  };

  return {
    availableData: normalizedAvailableData,
    message,
    missingFields,
    playerType: 'registered_user',
    snapshotCapturedAt
  };
}

/**
 * Build the registered-player full-history response payload.
 * @param {{ accountId: string, games: Array<Record<string, unknown>>, retrievedAt: string }} options
 */
export function createFullProfileHistoryView({ accountId, games, retrievedAt }) {
  return {
    accountId,
    games: sanitizeGames(games),
    retrievedAt
  };
}
