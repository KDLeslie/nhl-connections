/* Purpose: Persist per-account login attempt history for lockout and recovery behavior. */

/**
 * Create the authentication-attempt model.
 * @param {{ db: import('better-sqlite3').Database }} options
 */
export function createAuthenticationAttemptModel({ db }) {
  const insertStatement = db.prepare(`
    INSERT INTO authentication_attempts (
      attempt_id,
      account_id,
      attempted_at,
      result,
      consecutive_failed_count,
      lockout_triggered
    ) VALUES (
      @attemptId,
      @accountId,
      @attemptedAt,
      @result,
      @consecutiveFailedCount,
      @lockoutTriggered
    )
  `);
  const latestStatement = db.prepare(`
    SELECT
      attempt_id AS attemptId,
      account_id AS accountId,
      attempted_at AS attemptedAt,
      result,
      consecutive_failed_count AS consecutiveFailedCount,
      lockout_triggered AS lockoutTriggered
    FROM authentication_attempts
    WHERE account_id = ?
    ORDER BY attempted_at DESC, rowid DESC
    LIMIT 1
  `);
  const listStatement = db.prepare(`
    SELECT
      attempt_id AS attemptId,
      account_id AS accountId,
      attempted_at AS attemptedAt,
      result,
      consecutive_failed_count AS consecutiveFailedCount,
      lockout_triggered AS lockoutTriggered
    FROM authentication_attempts
    WHERE account_id = ?
    ORDER BY attempted_at ASC, rowid ASC
  `);

  return {
    create(attempt) {
      insertStatement.run({
        ...attempt,
        lockoutTriggered: attempt.lockoutTriggered ? 1 : 0
      });
      return this.getLatestForAccount(attempt.accountId);
    },
    getLatestForAccount(accountId) {
      const row = latestStatement.get(accountId);
      return row
        ? {
            ...row,
            lockoutTriggered: Boolean(row.lockoutTriggered)
          }
        : null;
    },
    listByAccountId(accountId) {
      return listStatement.all(accountId).map((row) => ({
        ...row,
        lockoutTriggered: Boolean(row.lockoutTriggered)
      }));
    }
  };
}
