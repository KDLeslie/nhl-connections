ALTER TABLE player_account_security
  ADD COLUMN mfa_totp_secret_ciphertext TEXT;

ALTER TABLE player_account_security
  ADD COLUMN mfa_totp_secret_iv TEXT;

ALTER TABLE player_account_security
  ADD COLUMN mfa_totp_secret_tag TEXT;

ALTER TABLE player_account_security
  ADD COLUMN mfa_totp_secret_created_at TEXT;

ALTER TABLE player_account_security
  ADD COLUMN mfa_totp_last_used_step INTEGER;

CREATE TABLE IF NOT EXISTS mfa_totp_setups (
  setup_id TEXT PRIMARY KEY,
  secret_ciphertext TEXT NOT NULL,
  secret_iv TEXT NOT NULL,
  secret_tag TEXT NOT NULL,
  created_at TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  status TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_mfa_totp_setups_status_expires
  ON mfa_totp_setups (status, expires_at);
