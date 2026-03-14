/* Purpose: Persist MFA one-time-code challenges and retry counters for secure login. */

function hydrateChallenge(row) {
  return row ?? null;
}

/**
 * Create the MFA challenge model.
 * @param {{ db: import('better-sqlite3').Database }} options
 */
export function createMfaChallengeModel({ db }) {
  const insertStatement = db.prepare(`
    INSERT INTO mfa_challenges (
      challenge_id,
      account_id,
      code_hash,
      issued_at,
      expires_at,
      attempt_count,
      status,
      remember_me
    ) VALUES (
      @challengeId,
      @accountId,
      @codeHash,
      @issuedAt,
      @expiresAt,
      @attemptCount,
      @status,
      @rememberMe
    )
  `);
  const findByIdStatement = db.prepare(`
    SELECT
      challenge_id AS challengeId,
      account_id AS accountId,
      code_hash AS codeHash,
      issued_at AS issuedAt,
      expires_at AS expiresAt,
      attempt_count AS attemptCount,
      status,
      remember_me AS rememberMe
    FROM mfa_challenges
    WHERE challenge_id = ?
  `);
  const updateStatement = db.prepare(`
    UPDATE mfa_challenges
    SET
      attempt_count = @attemptCount,
      status = @status
    WHERE challenge_id = @challengeId
  `);

  return {
    create(challenge) {
      insertStatement.run({
        ...challenge,
        rememberMe: challenge.rememberMe ? 1 : 0
      });
      return this.findById(challenge.challengeId);
    },
    findById(challengeId) {
      const row = hydrateChallenge(findByIdStatement.get(challengeId));
      return row
        ? {
            ...row,
            rememberMe: Boolean(row.rememberMe)
          }
        : null;
    },
    update(challenge) {
      updateStatement.run({
        attemptCount: challenge.attemptCount,
        challengeId: challenge.challengeId,
        status: challenge.status
      });
      return this.findById(challenge.challengeId);
    }
  };
}
