/* Purpose: Persist and query the competitive profile created alongside each successful registration. */

/**
 * Create the PlayerCompetitiveProfile data access model.
 * @param {{ db: import('better-sqlite3').Database }} options
 */
export function createPlayerCompetitiveProfileModel({ db }) {
  const insertStatement = db.prepare(`
    INSERT INTO player_competitive_profiles (
      profile_id,
      account_id,
      elo_rating,
      match_history_enabled,
      initialized_at
    ) VALUES (
      @profileId,
      @accountId,
      @eloRating,
      @matchHistoryEnabled,
      @initializedAt
    )
  `);
  const updateStatement = db.prepare(`
    UPDATE player_competitive_profiles
    SET
      elo_rating = @eloRating,
      match_history_enabled = @matchHistoryEnabled
    WHERE account_id = @accountId
  `);

  const findByAccountIdStatement = db.prepare(`
    SELECT
      profile_id AS profileId,
      account_id AS accountId,
      elo_rating AS eloRating,
      match_history_enabled AS matchHistoryEnabled,
      initialized_at AS initializedAt
    FROM player_competitive_profiles
    WHERE account_id = ?
  `);

  const countStatement = db.prepare('SELECT COUNT(*) AS count FROM player_competitive_profiles');

  return {
    countAll() {
      return countStatement.get().count;
    },
    create(profile) {
      insertStatement.run({
        ...profile,
        matchHistoryEnabled: profile.matchHistoryEnabled ? 1 : 0
      });
      return this.findByAccountId(profile.accountId);
    },
    findByAccountId(accountId) {
      const row = findByAccountIdStatement.get(accountId);
      return row
        ? {
            ...row,
            matchHistoryEnabled: Boolean(row.matchHistoryEnabled)
          }
        : null;
    },
    updateByAccountId(profile) {
      updateStatement.run({
        accountId: profile.accountId,
        eloRating: profile.eloRating,
        matchHistoryEnabled: profile.matchHistoryEnabled ? 1 : 0
      });
      return this.findByAccountId(profile.accountId);
    }
  };
}
