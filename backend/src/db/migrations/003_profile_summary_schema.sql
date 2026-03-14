CREATE TABLE IF NOT EXISTS player_match_results (
  game_id TEXT PRIMARY KEY,
  account_id TEXT NOT NULL,
  played_at TEXT NOT NULL,
  outcome TEXT NOT NULL,
  opponent_label TEXT NOT NULL,
  FOREIGN KEY (account_id) REFERENCES player_accounts(account_id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_player_match_results_account_played_at
  ON player_match_results (account_id, played_at DESC);
