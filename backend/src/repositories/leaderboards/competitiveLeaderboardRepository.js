/* Purpose: Read competitive-leaderboard rows, fallback views, and own-rank data from SQLite for UC-29. */

/**
 * Create a retryable temporary-unavailable error for leaderboard reads.
 * @param {'storage_unavailable'} reason
 */
function createTemporaryUnavailableError(reason = 'storage_unavailable') {
  const error = new Error('Competitive leaderboard is temporarily unavailable.');
  error.code = 'COMPETITIVE_LEADERBOARD_TEMPORARILY_UNAVAILABLE';
  error.reason = reason;
  return error;
}

/**
 * Sleep for a deterministic test-only delay.
 * @param {number} milliseconds
 */
function delay(milliseconds) {
  return new Promise((resolve) => {
    setTimeout(resolve, milliseconds);
  });
}

/**
 * Create one repository for UC-29 leaderboard reads.
 * @param {{
 *   db: import('better-sqlite3').Database,
 *   policy: ReturnType<import('../../policies/leaderboards/competitiveLeaderboardPolicy.js').createCompetitiveLeaderboardPolicy>,
 *   testControls?: {
 *     competitiveLeaderboardRows?: Array<{
 *       accountId: string,
 *       playerName: string,
 *       eloRating: number,
 *       initializedAt: string,
 *       winCount: number,
 *       lossCount: number
 *     }>,
 *     competitiveLeaderboardTemporaryFailuresRemaining?: number,
 *     competitiveLeaderboardResponseDelayMsByView?: Record<string, number>
 *   }
 * }} options
 */
export function createCompetitiveLeaderboardRepository({
  db,
  policy,
  testControls = {}
}) {
  const listProfilesStatement = db.prepare(`
    SELECT
      p.account_id AS accountId,
      a.username AS playerName,
      p.elo_rating AS eloRating,
      p.initialized_at AS initializedAt
    FROM player_competitive_profiles p
    INNER JOIN player_accounts a ON a.account_id = p.account_id
    WHERE a.status = 'active'
  `);
  const listMatchTotalsStatement = db.prepare(`
    SELECT
      account_id AS accountId,
      SUM(CASE WHEN outcome = 'win' THEN 1 ELSE 0 END) AS winCount,
      SUM(CASE WHEN outcome = 'loss' THEN 1 ELSE 0 END) AS lossCount
    FROM player_match_results
    GROUP BY account_id
  `);

  function consumeFailureIfRequested() {
    if (
      typeof testControls.competitiveLeaderboardTemporaryFailuresRemaining === 'number' &&
      testControls.competitiveLeaderboardTemporaryFailuresRemaining > 0
    ) {
      testControls.competitiveLeaderboardTemporaryFailuresRemaining -= 1;
      throw createTemporaryUnavailableError();
    }
  }

  async function applyResponseDelayIfRequested(viewKey) {
    const responseDelayMs = testControls.competitiveLeaderboardResponseDelayMsByView?.[viewKey];

    if (typeof responseDelayMs === 'number' && responseDelayMs > 0) {
      await delay(responseDelayMs);
    }
  }

  function readRowsFromDatabase() {
    const matchTotalsByAccountId = new Map(
      listMatchTotalsStatement.all().map((row) => [
        row.accountId,
        {
          lossCount: Number(row.lossCount ?? 0),
          winCount: Number(row.winCount ?? 0)
        }
      ])
    );

    return listProfilesStatement.all().map((row) => {
      const matchTotals = matchTotalsByAccountId.get(row.accountId) ?? {
        lossCount: 0,
        winCount: 0
      };

      return {
        accountId: row.accountId,
        eloRating: Number(row.eloRating),
        initializedAt: row.initializedAt,
        lossCount: matchTotals.lossCount,
        playerName: row.playerName,
        winCount: matchTotals.winCount
      };
    });
  }

  function readRows() {
    if (Array.isArray(testControls.competitiveLeaderboardRows)) {
      return testControls.competitiveLeaderboardRows.map((row) => ({
        accountId: row.accountId,
        eloRating: Number(row.eloRating),
        initializedAt: row.initializedAt,
        lossCount: Number(row.lossCount ?? 0),
        playerName: row.playerName,
        winCount: Number(row.winCount ?? 0)
      }));
    }

    return readRowsFromDatabase();
  }

  return {
    async fetchLeaderboardView({ scope, qualifier, viewerAccountId }) {
      const viewKey = `${scope}:${qualifier ?? 'none'}`;
      consumeFailureIfRequested();
      await applyResponseDelayIfRequested(viewKey);

      const scopedEntries = policy.mapRowsToScopedEntries(readRows());
      const filteredEntries = policy.filterEntriesForView(scopedEntries, {
        qualifier,
        scope
      });
      const orderedEntries = policy.sortEntries(filteredEntries).map((entry, index) => ({
        ...entry,
        rankPosition: index + 1
      }));

      const viewerRankPosition =
        typeof viewerAccountId === 'string' && viewerAccountId
          ? (orderedEntries.find((entry) => entry.accountId === viewerAccountId)?.rankPosition ?? null)
          : null;

      return {
        availableFallbackViews: policy.buildAvailableViewDescriptors(scopedEntries, {
          qualifier,
          scope
        }),
        orderedEntries,
        visibleEntries: orderedEntries.slice(0, policy.visibleLimit),
        viewerRankPosition
      };
    }
  };
}
