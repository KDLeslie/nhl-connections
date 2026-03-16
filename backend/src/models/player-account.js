/* Purpose: Persist and query registered player accounts for the optional account feature. */

/**
 * Create the PlayerAccount data access model.
 * @param {{ db: import('better-sqlite3').Database }} options
 */
export function createPlayerAccountModel({ db }) {
  const insertStatement = db.prepare(`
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

  const findByIdStatement = db.prepare(`
    SELECT
      account_id AS accountId,
      username,
      email_canonical AS emailCanonical,
      password_hash AS passwordHash,
      role,
      status,
      created_at AS createdAt,
      creation_source AS creationSource
    FROM player_accounts
    WHERE account_id = ?
  `);

  const findByUsernameStatement = db.prepare(`
    SELECT
      account_id AS accountId,
      username,
      email_canonical AS emailCanonical,
      password_hash AS passwordHash,
      role,
      status,
      created_at AS createdAt,
      creation_source AS creationSource
    FROM player_accounts
    WHERE username = ?
  `);

  const findByEmailStatement = db.prepare(`
    SELECT
      account_id AS accountId,
      username,
      email_canonical AS emailCanonical,
      password_hash AS passwordHash,
      role,
      status,
      created_at AS createdAt,
      creation_source AS creationSource
    FROM player_accounts
    WHERE email_canonical = ?
  `);

  const countStatement = db.prepare('SELECT COUNT(*) AS count FROM player_accounts');
  const listAllStatement = db.prepare(`
    SELECT
      account_id AS accountId,
      username,
      email_canonical AS emailCanonical,
      password_hash AS passwordHash,
      role,
      status,
      created_at AS createdAt,
      creation_source AS creationSource
    FROM player_accounts
    ORDER BY username ASC, account_id ASC
  `);

  return {
    create(account) {
      insertStatement.run(account);
      return findByIdStatement.get(account.accountId);
    },
    countAll() {
      return countStatement.get().count;
    },
    findByEmailCanonical(emailCanonical) {
      return findByEmailStatement.get(emailCanonical) ?? null;
    },
    findById(accountId) {
      return findByIdStatement.get(accountId) ?? null;
    },
    findByIdentity({ username, emailCanonical }) {
      return {
        byEmail: findByEmailStatement.get(emailCanonical) ?? null,
        byUsername: findByUsernameStatement.get(username) ?? null
      };
    },
    findByUsername(username) {
      return findByUsernameStatement.get(username) ?? null;
    },
    listAll() {
      return listAllStatement.all();
    }
  };
}
