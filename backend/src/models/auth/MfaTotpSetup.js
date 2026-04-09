/* Purpose: Persist pending TOTP enrollment secrets long enough to verify setup during registration. */

function hydrateSetup(row) {
  return row ?? null;
}

/**
 * Create the pending TOTP setup model.
 * @param {{ db: import('better-sqlite3').Database }} options
 */
export function createMfaTotpSetupModel({ db }) {
  const insertStatement = db.prepare(`
    INSERT INTO mfa_totp_setups (
      setup_id,
      secret_ciphertext,
      secret_iv,
      secret_tag,
      created_at,
      expires_at,
      status
    ) VALUES (
      @setupId,
      @secretCiphertext,
      @secretIv,
      @secretTag,
      @createdAt,
      @expiresAt,
      @status
    )
  `);
  const findByIdStatement = db.prepare(`
    SELECT
      created_at AS createdAt,
      expires_at AS expiresAt,
      secret_ciphertext AS secretCiphertext,
      secret_iv AS secretIv,
      secret_tag AS secretTag,
      setup_id AS setupId,
      status
    FROM mfa_totp_setups
    WHERE setup_id = ?
  `);
  const updateStatusStatement = db.prepare(`
    UPDATE mfa_totp_setups
    SET
      status = @status
    WHERE setup_id = @setupId
  `);

  return {
    create(setup) {
      insertStatement.run(setup);
      return this.findById(setup.setupId);
    },
    findById(setupId) {
      return hydrateSetup(findByIdStatement.get(setupId));
    },
    updateStatus({ setupId, status }) {
      updateStatusStatement.run({
        setupId,
        status,
      });
      return this.findById(setupId);
    },
  };
}
