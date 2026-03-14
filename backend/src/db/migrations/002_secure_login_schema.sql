CREATE TABLE IF NOT EXISTS player_account_security (
  account_id TEXT PRIMARY KEY,
  account_status TEXT NOT NULL DEFAULT 'active',
  consecutive_failed_count INTEGER NOT NULL DEFAULT 0,
  lockout_until TEXT,
  mfa_enabled INTEGER NOT NULL DEFAULT 0,
  mfa_code_hash TEXT,
  updated_at TEXT NOT NULL,
  FOREIGN KEY (account_id) REFERENCES player_accounts(account_id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS authentication_attempts (
  attempt_id TEXT PRIMARY KEY,
  account_id TEXT NOT NULL,
  attempted_at TEXT NOT NULL,
  result TEXT NOT NULL,
  consecutive_failed_count INTEGER NOT NULL,
  lockout_triggered INTEGER NOT NULL,
  FOREIGN KEY (account_id) REFERENCES player_accounts(account_id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_authentication_attempts_account_time
  ON authentication_attempts (account_id, attempted_at DESC);

CREATE TABLE IF NOT EXISTS authenticated_sessions (
  session_id TEXT PRIMARY KEY,
  account_id TEXT NOT NULL,
  role TEXT NOT NULL,
  status TEXT NOT NULL,
  remember_me INTEGER NOT NULL,
  remember_me_token_hash TEXT,
  remember_me_expires_at TEXT,
  created_at TEXT NOT NULL,
  last_authenticated_at TEXT NOT NULL,
  terminated_at TEXT,
  termination_reason TEXT,
  superseded_by_session_id TEXT,
  updated_at TEXT NOT NULL,
  FOREIGN KEY (account_id) REFERENCES player_accounts(account_id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_authenticated_sessions_account_status
  ON authenticated_sessions (account_id, status);

CREATE INDEX IF NOT EXISTS idx_authenticated_sessions_remember_me_token
  ON authenticated_sessions (remember_me_token_hash);

CREATE TABLE IF NOT EXISTS mfa_challenges (
  challenge_id TEXT PRIMARY KEY,
  account_id TEXT NOT NULL,
  code_hash TEXT NOT NULL,
  issued_at TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  attempt_count INTEGER NOT NULL,
  status TEXT NOT NULL,
  remember_me INTEGER NOT NULL,
  FOREIGN KEY (account_id) REFERENCES player_accounts(account_id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_mfa_challenges_account_status
  ON mfa_challenges (account_id, status);
