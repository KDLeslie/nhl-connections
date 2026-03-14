/* Purpose: Define stable profile snapshot builders shared by the UC-04 API and services. */

export const DEFAULT_MATCHMAKING_ELO = 1000;
export const PROFILE_SUMMARY_RECENT_GAME_LIMIT = 5;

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
    recentGames,
    snapshotCapturedAt,
    wins
  };
}

/**
 * Build the guest-player summary snapshot payload.
 * @param {{ snapshotCapturedAt: string }} options
 */
export function createGuestSummarySnapshot({ snapshotCapturedAt }) {
  return {
    autoRefreshEnabled: false,
    eloRating: DEFAULT_MATCHMAKING_ELO,
    losses: 0,
    playerType: 'guest_user',
    recentGames: [],
    snapshotCapturedAt,
    wins: 0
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
  return {
    availableData,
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
    games,
    retrievedAt
  };
}
