/* Purpose: Persist active and historical authenticated sessions for login, logout, and route guards. */

function hydrateSession(row) {
  if (!row) {
    return null;
  }

  return {
    ...row,
    rememberMe: Boolean(row.rememberMe)
  };
}

/**
 * Create the authenticated-session model.
 * @param {{ db: import('better-sqlite3').Database }} options
 */
export function createAuthenticatedSessionModel({ db }) {
  const insertStatement = db.prepare(`
    INSERT INTO authenticated_sessions (
      session_id,
      account_id,
      role,
      status,
      remember_me,
      remember_me_token_hash,
      remember_me_expires_at,
      created_at,
      last_authenticated_at,
      terminated_at,
      termination_reason,
      superseded_by_session_id,
      updated_at
    ) VALUES (
      @sessionId,
      @accountId,
      @role,
      @status,
      @rememberMe,
      @rememberMeTokenHash,
      @rememberMeExpiresAt,
      @createdAt,
      @lastAuthenticatedAt,
      @terminatedAt,
      @terminationReason,
      @supersededBySessionId,
      @updatedAt
    )
  `);
  const findByIdStatement = db.prepare(`
    SELECT
      session_id AS sessionId,
      account_id AS accountId,
      role,
      status,
      remember_me AS rememberMe,
      remember_me_token_hash AS rememberMeTokenHash,
      remember_me_expires_at AS rememberMeExpiresAt,
      created_at AS createdAt,
      last_authenticated_at AS lastAuthenticatedAt,
      terminated_at AS terminatedAt,
      termination_reason AS terminationReason,
      superseded_by_session_id AS supersededBySessionId,
      updated_at AS updatedAt
    FROM authenticated_sessions
    WHERE session_id = ?
  `);
  const findActiveByAccountIdStatement = db.prepare(`
    SELECT
      session_id AS sessionId,
      account_id AS accountId,
      role,
      status,
      remember_me AS rememberMe,
      remember_me_token_hash AS rememberMeTokenHash,
      remember_me_expires_at AS rememberMeExpiresAt,
      created_at AS createdAt,
      last_authenticated_at AS lastAuthenticatedAt,
      terminated_at AS terminatedAt,
      termination_reason AS terminationReason,
      superseded_by_session_id AS supersededBySessionId,
      updated_at AS updatedAt
    FROM authenticated_sessions
    WHERE account_id = ? AND status = 'active'
    ORDER BY created_at DESC
    LIMIT 1
  `);
  const findByRememberTokenStatement = db.prepare(`
    SELECT
      session_id AS sessionId,
      account_id AS accountId,
      role,
      status,
      remember_me AS rememberMe,
      remember_me_token_hash AS rememberMeTokenHash,
      remember_me_expires_at AS rememberMeExpiresAt,
      created_at AS createdAt,
      last_authenticated_at AS lastAuthenticatedAt,
      terminated_at AS terminatedAt,
      termination_reason AS terminationReason,
      superseded_by_session_id AS supersededBySessionId,
      updated_at AS updatedAt
    FROM authenticated_sessions
    WHERE remember_me_token_hash = ?
    ORDER BY created_at DESC
    LIMIT 1
  `);
  const updateStatement = db.prepare(`
    UPDATE authenticated_sessions
    SET
      status = @status,
      remember_me_token_hash = @rememberMeTokenHash,
      remember_me_expires_at = @rememberMeExpiresAt,
      last_authenticated_at = @lastAuthenticatedAt,
      terminated_at = @terminatedAt,
      termination_reason = @terminationReason,
      superseded_by_session_id = @supersededBySessionId,
      updated_at = @updatedAt
    WHERE session_id = @sessionId
  `);
  const clearRememberTokensStatement = db.prepare(`
    UPDATE authenticated_sessions
    SET
      remember_me_token_hash = NULL,
      remember_me_expires_at = NULL,
      updated_at = @updatedAt
    WHERE account_id = @accountId
  `);
  const listByAccountIdStatement = db.prepare(`
    SELECT
      session_id AS sessionId,
      account_id AS accountId,
      role,
      status,
      remember_me AS rememberMe,
      remember_me_token_hash AS rememberMeTokenHash,
      remember_me_expires_at AS rememberMeExpiresAt,
      created_at AS createdAt,
      last_authenticated_at AS lastAuthenticatedAt,
      terminated_at AS terminatedAt,
      termination_reason AS terminationReason,
      superseded_by_session_id AS supersededBySessionId,
      updated_at AS updatedAt
    FROM authenticated_sessions
    WHERE account_id = ?
    ORDER BY created_at ASC
  `);
  const listActiveStatement = db.prepare(`
    SELECT
      session_id AS sessionId,
      account_id AS accountId,
      role,
      status,
      remember_me AS rememberMe,
      remember_me_token_hash AS rememberMeTokenHash,
      remember_me_expires_at AS rememberMeExpiresAt,
      created_at AS createdAt,
      last_authenticated_at AS lastAuthenticatedAt,
      terminated_at AS terminatedAt,
      termination_reason AS terminationReason,
      superseded_by_session_id AS supersededBySessionId,
      updated_at AS updatedAt
    FROM authenticated_sessions
    WHERE status = 'active'
    ORDER BY created_at DESC
  `);

  return {
    clearRememberTokensForAccount({ accountId, updatedAt }) {
      clearRememberTokensStatement.run({
        accountId,
        updatedAt
      });
    },
    create(session) {
      insertStatement.run({
        ...session,
        rememberMe: session.rememberMe ? 1 : 0,
        rememberMeExpiresAt: session.rememberMeExpiresAt ?? null,
        rememberMeTokenHash: session.rememberMeTokenHash ?? null,
        supersededBySessionId: session.supersededBySessionId ?? null,
        terminatedAt: session.terminatedAt ?? null,
        terminationReason: session.terminationReason ?? null
      });
      return this.findById(session.sessionId);
    },
    findActiveByAccountId(accountId) {
      return hydrateSession(findActiveByAccountIdStatement.get(accountId));
    },
    findById(sessionId) {
      return hydrateSession(findByIdStatement.get(sessionId));
    },
    findByRememberMeTokenHash(rememberMeTokenHash) {
      return hydrateSession(findByRememberTokenStatement.get(rememberMeTokenHash));
    },
    listByAccountId(accountId) {
      return listByAccountIdStatement.all(accountId).map(hydrateSession);
    },
    listActive() {
      return listActiveStatement.all().map(hydrateSession);
    },
    update(session) {
      updateStatement.run({
        lastAuthenticatedAt: session.lastAuthenticatedAt ?? session.terminatedAt ?? session.updatedAt,
        rememberMeExpiresAt: session.rememberMeExpiresAt ?? null,
        rememberMeTokenHash: session.rememberMeTokenHash ?? null,
        sessionId: session.sessionId,
        status: session.status,
        supersededBySessionId: session.supersededBySessionId ?? null,
        terminatedAt: session.terminatedAt ?? null,
        terminationReason: session.terminationReason ?? null,
        updatedAt: session.updatedAt
      });
      return this.findById(session.sessionId);
    }
  };
}
