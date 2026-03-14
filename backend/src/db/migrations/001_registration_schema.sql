CREATE TABLE IF NOT EXISTS player_accounts (
  account_id TEXT PRIMARY KEY,
  username TEXT NOT NULL UNIQUE,
  email_canonical TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL,
  status TEXT NOT NULL,
  created_at TEXT NOT NULL,
  creation_source TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS player_competitive_profiles (
  profile_id TEXT PRIMARY KEY,
  account_id TEXT NOT NULL UNIQUE,
  elo_rating INTEGER NOT NULL,
  match_history_enabled INTEGER NOT NULL,
  initialized_at TEXT NOT NULL,
  FOREIGN KEY (account_id) REFERENCES player_accounts(account_id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS registration_idempotency (
  idempotency_fingerprint TEXT PRIMARY KEY,
  username TEXT NOT NULL,
  email_canonical TEXT NOT NULL,
  account_id TEXT NOT NULL,
  created_at TEXT NOT NULL,
  FOREIGN KEY (account_id) REFERENCES player_accounts(account_id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS registration_attempts (
  attempt_id TEXT PRIMARY KEY,
  username TEXT NOT NULL,
  email_canonical TEXT NOT NULL,
  failure_category TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS registration_throttle_state (
  identity_key TEXT PRIMARY KEY,
  username TEXT NOT NULL,
  email_canonical TEXT NOT NULL,
  cooldown_until TEXT,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_registration_attempts_identity_created
  ON registration_attempts (username, email_canonical, created_at);
