CREATE TABLE IF NOT EXISTS friendships (
  friendship_id TEXT PRIMARY KEY,
  user_id_a TEXT NOT NULL,
  user_id_b TEXT NOT NULL,
  created_at TEXT NOT NULL,
  FOREIGN KEY (user_id_a) REFERENCES player_accounts(account_id) ON DELETE CASCADE,
  FOREIGN KEY (user_id_b) REFERENCES player_accounts(account_id) ON DELETE CASCADE,
  UNIQUE (user_id_a, user_id_b)
);

CREATE INDEX IF NOT EXISTS idx_friendships_user_a
  ON friendships (user_id_a, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_friendships_user_b
  ON friendships (user_id_b, created_at DESC);

CREATE TABLE IF NOT EXISTS friend_requests (
  request_id TEXT PRIMARY KEY,
  requester_user_id TEXT NOT NULL,
  recipient_user_id TEXT NOT NULL,
  status TEXT NOT NULL,
  created_at TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  FOREIGN KEY (requester_user_id) REFERENCES player_accounts(account_id) ON DELETE CASCADE,
  FOREIGN KEY (recipient_user_id) REFERENCES player_accounts(account_id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_friend_requests_requester_status
  ON friend_requests (requester_user_id, status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_friend_requests_recipient_status
  ON friend_requests (recipient_user_id, status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_friend_requests_pair_status
  ON friend_requests (requester_user_id, recipient_user_id, status, created_at DESC);

CREATE TABLE IF NOT EXISTS friends_idempotency_records (
  actor_user_id TEXT NOT NULL,
  operation TEXT NOT NULL,
  idempotency_key TEXT NOT NULL,
  request_fingerprint TEXT NOT NULL,
  response_status INTEGER NOT NULL,
  response_body TEXT NOT NULL,
  created_at TEXT NOT NULL,
  PRIMARY KEY (actor_user_id, operation, idempotency_key),
  FOREIGN KEY (actor_user_id) REFERENCES player_accounts(account_id) ON DELETE CASCADE
);

