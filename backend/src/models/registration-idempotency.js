/* Purpose: Store successful registration fingerprints so retries can return a stable outcome. */

/**
 * Create the registration idempotency model.
 * @param {{ db: import('better-sqlite3').Database }} options
 */
export function createRegistrationIdempotencyModel({ db }) {
  const insertStatement = db.prepare(`
    INSERT INTO registration_idempotency (
      idempotency_fingerprint,
      username,
      email_canonical,
      account_id,
      created_at
    ) VALUES (
      @idempotencyFingerprint,
      @username,
      @emailCanonical,
      @accountId,
      @createdAt
    )
  `);

  const findRecentByFingerprintStatement = db.prepare(`
    SELECT
      idempotency_fingerprint AS idempotencyFingerprint,
      username,
      email_canonical AS emailCanonical,
      account_id AS accountId,
      created_at AS createdAt
    FROM registration_idempotency
    WHERE idempotency_fingerprint = ? AND created_at >= ?
  `);

  const countStatement = db.prepare('SELECT COUNT(*) AS count FROM registration_idempotency');

  return {
    countAll() {
      return countStatement.get().count;
    },
    create(record) {
      insertStatement.run(record);
      return record;
    },
    findRecentByFingerprint({ fingerprint, since }) {
      return findRecentByFingerprintStatement.get(fingerprint, since.toISOString()) ?? null;
    }
  };
}
