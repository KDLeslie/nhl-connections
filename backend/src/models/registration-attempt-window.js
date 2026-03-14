/* Purpose: Track failed registration attempts and active cooldowns for the throttle policy. */
import { randomUUID } from 'node:crypto';

/**
 * Build the identity key used by the throttle state table.
 * @param {{ username: string, emailCanonical: string }} identity
 */
export function buildIdentityKey({ username, emailCanonical }) {
  return `${username}::${emailCanonical}`;
}

/**
 * Create the registration attempt and cooldown state model.
 * @param {{ db: import('better-sqlite3').Database }} options
 */
export function createRegistrationAttemptWindowModel({ db }) {
  const insertAttemptStatement = db.prepare(`
    INSERT INTO registration_attempts (
      attempt_id,
      username,
      email_canonical,
      failure_category,
      created_at
    ) VALUES (
      @attemptId,
      @username,
      @emailCanonical,
      @failureCategory,
      @createdAt
    )
  `);

  const countFailuresStatement = db.prepare(`
    SELECT COUNT(*) AS count
    FROM registration_attempts
    WHERE username = ? AND email_canonical = ? AND created_at >= ?
  `);

  const listFailuresStatement = db.prepare(`
    SELECT
      attempt_id AS attemptId,
      username,
      email_canonical AS emailCanonical,
      failure_category AS failureCategory,
      created_at AS createdAt
    FROM registration_attempts
    ORDER BY created_at ASC
  `);

  const getThrottleStateStatement = db.prepare(`
    SELECT
      identity_key AS identityKey,
      username,
      email_canonical AS emailCanonical,
      cooldown_until AS cooldownUntil,
      updated_at AS updatedAt
    FROM registration_throttle_state
    WHERE identity_key = ?
  `);

  const upsertThrottleStateStatement = db.prepare(`
    INSERT INTO registration_throttle_state (
      identity_key,
      username,
      email_canonical,
      cooldown_until,
      updated_at
    ) VALUES (
      @identityKey,
      @username,
      @emailCanonical,
      @cooldownUntil,
      @updatedAt
    )
    ON CONFLICT(identity_key) DO UPDATE SET
      cooldown_until = excluded.cooldown_until,
      updated_at = excluded.updated_at
  `);

  return {
    getActiveCooldown({ username, emailCanonical, now }) {
      const identityKey = buildIdentityKey({ username, emailCanonical });
      const row = getThrottleStateStatement.get(identityKey);

      if (!row?.cooldownUntil) {
        return null;
      }

      const cooldownUntil = new Date(row.cooldownUntil);
      if (cooldownUntil <= now) {
        upsertThrottleStateStatement.run({
          cooldownUntil: null,
          emailCanonical,
          identityKey,
          updatedAt: now.toISOString(),
          username
        });
        return null;
      }

      return {
        ...row,
        cooldownUntil
      };
    },
    getRecentFailureCount({ username, emailCanonical, since }) {
      return countFailuresStatement.get(username, emailCanonical, since.toISOString()).count;
    },
    listFailures() {
      return listFailuresStatement.all();
    },
    recordFailure({ username, emailCanonical, failureCategory, now }) {
      insertAttemptStatement.run({
        attemptId: randomUUID(),
        createdAt: now.toISOString(),
        emailCanonical,
        failureCategory,
        username
      });
    },
    setCooldown({ username, emailCanonical, cooldownUntil, now }) {
      upsertThrottleStateStatement.run({
        cooldownUntil: cooldownUntil.toISOString(),
        emailCanonical,
        identityKey: buildIdentityKey({ username, emailCanonical }),
        updatedAt: now.toISOString(),
        username
      });
    }
  };
}
