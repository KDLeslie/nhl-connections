/* Purpose: Query and update login-specific account security state for registered players. */

/**
 * Merge the base account row with optional security state defaults.
 * @param {Record<string, unknown> | undefined} row
 */
function hydrateAccount(row) {
  if (!row) {
    return null;
  }

  return {
    ...row,
    consecutiveFailedCount: row.consecutiveFailedCount ?? 0,
    lockoutUntil: row.lockoutUntil ?? null,
    mfaCodeHash: row.mfaCodeHash ?? null,
    mfaEnabled: Boolean(row.mfaEnabled),
    mfaTotpLastUsedStep:
      Number.isInteger(row.mfaTotpLastUsedStep) ? row.mfaTotpLastUsedStep : null,
    mfaTotpSecretCiphertext: row.mfaTotpSecretCiphertext ?? null,
    mfaTotpSecretCreatedAt: row.mfaTotpSecretCreatedAt ?? null,
    mfaTotpSecretIv: row.mfaTotpSecretIv ?? null,
    mfaTotpSecretTag: row.mfaTotpSecretTag ?? null,
    securityUpdatedAt: row.securityUpdatedAt ?? row.createdAt,
    status: row.accountStatus ?? row.status
  };
}

/**
 * Create the secure-login account model.
 * @param {{ db: import('better-sqlite3').Database }} options
 */
export function createRegisteredPlayerAccountModel({ db }) {
  const baseSelect = `
    SELECT
      player_accounts.account_id AS accountId,
      player_accounts.username,
      player_accounts.email_canonical AS emailCanonical,
      player_accounts.password_hash AS passwordHash,
      player_accounts.role,
      player_accounts.status,
      player_accounts.created_at AS createdAt,
      player_accounts.creation_source AS creationSource,
      player_account_security.account_status AS accountStatus,
      player_account_security.consecutive_failed_count AS consecutiveFailedCount,
      player_account_security.lockout_until AS lockoutUntil,
      player_account_security.mfa_enabled AS mfaEnabled,
      player_account_security.mfa_code_hash AS mfaCodeHash,
      player_account_security.mfa_totp_last_used_step AS mfaTotpLastUsedStep,
      player_account_security.mfa_totp_secret_ciphertext AS mfaTotpSecretCiphertext,
      player_account_security.mfa_totp_secret_created_at AS mfaTotpSecretCreatedAt,
      player_account_security.mfa_totp_secret_iv AS mfaTotpSecretIv,
      player_account_security.mfa_totp_secret_tag AS mfaTotpSecretTag,
      player_account_security.updated_at AS securityUpdatedAt
    FROM player_accounts
    LEFT JOIN player_account_security
      ON player_account_security.account_id = player_accounts.account_id
  `;

  const findByEmailStatement = db.prepare(`${baseSelect} WHERE player_accounts.email_canonical = ?`);
  const findByIdStatement = db.prepare(`${baseSelect} WHERE player_accounts.account_id = ?`);
  const insertAccountStatement = db.prepare(`
    INSERT INTO player_accounts (
      account_id,
      username,
      email_canonical,
      password_hash,
      role,
      status,
      created_at,
      creation_source
    ) VALUES (
      @accountId,
      @username,
      @emailCanonical,
      @passwordHash,
      @role,
      @status,
      @createdAt,
      @creationSource
    )
  `);
  const upsertSecurityStatement = db.prepare(`
    INSERT INTO player_account_security (
      account_id,
      account_status,
      consecutive_failed_count,
      lockout_until,
      mfa_enabled,
      mfa_code_hash,
      mfa_totp_last_used_step,
      mfa_totp_secret_ciphertext,
      mfa_totp_secret_created_at,
      mfa_totp_secret_iv,
      mfa_totp_secret_tag,
      updated_at
    ) VALUES (
      @accountId,
      @accountStatus,
      @consecutiveFailedCount,
      @lockoutUntil,
      @mfaEnabled,
      @mfaCodeHash,
      @mfaTotpLastUsedStep,
      @mfaTotpSecretCiphertext,
      @mfaTotpSecretCreatedAt,
      @mfaTotpSecretIv,
      @mfaTotpSecretTag,
      @updatedAt
    )
    ON CONFLICT(account_id) DO UPDATE SET
      account_status = excluded.account_status,
      consecutive_failed_count = excluded.consecutive_failed_count,
      lockout_until = excluded.lockout_until,
      mfa_enabled = excluded.mfa_enabled,
      mfa_code_hash = excluded.mfa_code_hash,
      mfa_totp_last_used_step = excluded.mfa_totp_last_used_step,
      mfa_totp_secret_ciphertext = excluded.mfa_totp_secret_ciphertext,
      mfa_totp_secret_created_at = excluded.mfa_totp_secret_created_at,
      mfa_totp_secret_iv = excluded.mfa_totp_secret_iv,
      mfa_totp_secret_tag = excluded.mfa_totp_secret_tag,
      updated_at = excluded.updated_at
  `);

  return {
    create(account) {
      insertAccountStatement.run({
        creationSource: account.creationSource ?? 'seeded_test',
        role: account.role ?? 'registered_user',
        status: account.status ?? 'active',
        ...account
      });
      this.upsertSecurityState({
        accountId: account.accountId,
        accountStatus: account.status ?? 'active',
        consecutiveFailedCount: account.consecutiveFailedCount ?? 0,
        lockoutUntil: account.lockoutUntil ?? null,
        mfaCodeHash: account.mfaCodeHash ?? null,
        mfaEnabled: account.mfaEnabled ?? false,
        mfaTotpLastUsedStep: account.mfaTotpLastUsedStep ?? null,
        mfaTotpSecretCiphertext: account.mfaTotpSecretCiphertext ?? null,
        mfaTotpSecretCreatedAt: account.mfaTotpSecretCreatedAt ?? null,
        mfaTotpSecretIv: account.mfaTotpSecretIv ?? null,
        mfaTotpSecretTag: account.mfaTotpSecretTag ?? null,
        updatedAt: account.updatedAt ?? account.createdAt
      });
      return this.findById(account.accountId);
    },
    findByEmailCanonical(emailCanonical) {
      return hydrateAccount(findByEmailStatement.get(emailCanonical));
    },
    findById(accountId) {
      return hydrateAccount(findByIdStatement.get(accountId));
    },
    upsertSecurityState({
      accountId,
      accountStatus = 'active',
      consecutiveFailedCount = 0,
      lockoutUntil = null,
      mfaCodeHash = null,
      mfaEnabled = false,
      mfaTotpLastUsedStep = null,
      mfaTotpSecretCiphertext = null,
      mfaTotpSecretCreatedAt = null,
      mfaTotpSecretIv = null,
      mfaTotpSecretTag = null,
      updatedAt
    }) {
      upsertSecurityStatement.run({
        accountId,
        accountStatus,
        consecutiveFailedCount,
        lockoutUntil,
        mfaCodeHash,
        mfaEnabled: mfaEnabled ? 1 : 0,
        mfaTotpLastUsedStep,
        mfaTotpSecretCiphertext,
        mfaTotpSecretCreatedAt,
        mfaTotpSecretIv,
        mfaTotpSecretTag,
        updatedAt
      });
      return this.findById(accountId);
    }
  };
}
