/* Purpose: Persist and query player match results for profile summary and full-history views. */

/**
 * Create the player match-history data access model.
 * @param {{ db: import('better-sqlite3').Database }} options
 */
export function createPlayerMatchHistoryModel({ db }) {
  const insertStatement = db.prepare(`
    INSERT INTO player_match_results (
      game_id,
      account_id,
      played_at,
      outcome,
      opponent_label
    ) VALUES (
      @gameId,
      @accountId,
      @playedAt,
      @outcome,
      @opponentLabel
    )
  `);
  const listByAccountIdStatement = db.prepare(`
    SELECT
      game_id AS gameId,
      account_id AS accountId,
      played_at AS playedAt,
      outcome,
      opponent_label AS opponentLabel
    FROM player_match_results
    WHERE account_id = ?
    ORDER BY played_at DESC, game_id DESC
  `);

  return {
    create(matchResult) {
      insertStatement.run(matchResult);
      return {
        ...matchResult
      };
    },
    listByAccountId(accountId) {
      return listByAccountIdStatement.all(accountId);
    }
  };
}
