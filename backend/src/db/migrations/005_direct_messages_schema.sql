CREATE TABLE IF NOT EXISTS direct_message_threads (
  thread_id TEXT PRIMARY KEY,
  participant_a_id TEXT NOT NULL,
  participant_b_id TEXT NOT NULL,
  created_at TEXT NOT NULL,
  last_accepted_message_at TEXT,
  retention_expires_at TEXT,
  thread_status TEXT NOT NULL DEFAULT 'active',
  FOREIGN KEY (participant_a_id) REFERENCES player_accounts(account_id) ON DELETE CASCADE,
  FOREIGN KEY (participant_b_id) REFERENCES player_accounts(account_id) ON DELETE CASCADE,
  UNIQUE (participant_a_id, participant_b_id)
);

CREATE INDEX IF NOT EXISTS idx_direct_message_threads_participant_a
  ON direct_message_threads (participant_a_id, last_accepted_message_at DESC);

CREATE INDEX IF NOT EXISTS idx_direct_message_threads_participant_b
  ON direct_message_threads (participant_b_id, last_accepted_message_at DESC);

CREATE TABLE IF NOT EXISTS direct_message_messages (
  message_sequence INTEGER PRIMARY KEY AUTOINCREMENT,
  message_id TEXT NOT NULL UNIQUE,
  thread_id TEXT NOT NULL,
  sender_id TEXT NOT NULL,
  recipient_id TEXT NOT NULL,
  client_message_id TEXT NOT NULL,
  content TEXT NOT NULL,
  created_at TEXT NOT NULL,
  delivery_state TEXT NOT NULL,
  moderation_state TEXT NOT NULL,
  FOREIGN KEY (thread_id) REFERENCES direct_message_threads(thread_id) ON DELETE CASCADE,
  FOREIGN KEY (sender_id) REFERENCES player_accounts(account_id) ON DELETE CASCADE,
  FOREIGN KEY (recipient_id) REFERENCES player_accounts(account_id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_direct_message_messages_thread
  ON direct_message_messages (thread_id, message_sequence ASC);

CREATE INDEX IF NOT EXISTS idx_direct_message_messages_recipient_delivery
  ON direct_message_messages (recipient_id, delivery_state, message_sequence ASC);

CREATE TABLE IF NOT EXISTS direct_message_thread_visibility (
  thread_id TEXT NOT NULL,
  player_id TEXT NOT NULL,
  is_hidden_locally INTEGER NOT NULL DEFAULT 0,
  hidden_at TEXT,
  PRIMARY KEY (thread_id, player_id),
  FOREIGN KEY (thread_id) REFERENCES direct_message_threads(thread_id) ON DELETE CASCADE,
  FOREIGN KEY (player_id) REFERENCES player_accounts(account_id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS direct_message_idempotency_records (
  sender_id TEXT NOT NULL,
  recipient_id TEXT NOT NULL,
  client_message_id TEXT NOT NULL,
  thread_id TEXT NOT NULL,
  first_accepted_message_id TEXT NOT NULL,
  first_accepted_at TEXT NOT NULL,
  dedupe_window_ends_at TEXT NOT NULL,
  request_hash TEXT NOT NULL,
  PRIMARY KEY (sender_id, recipient_id, client_message_id),
  FOREIGN KEY (sender_id) REFERENCES player_accounts(account_id) ON DELETE CASCADE,
  FOREIGN KEY (recipient_id) REFERENCES player_accounts(account_id) ON DELETE CASCADE,
  FOREIGN KEY (thread_id) REFERENCES direct_message_threads(thread_id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_direct_message_idempotency_window
  ON direct_message_idempotency_records (dedupe_window_ends_at ASC);

CREATE TABLE IF NOT EXISTS direct_message_rate_limit_state (
  sender_id TEXT PRIMARY KEY,
  window_started_at TEXT NOT NULL,
  window_ends_at TEXT NOT NULL,
  accepted_message_count INTEGER NOT NULL,
  blocked_until TEXT,
  FOREIGN KEY (sender_id) REFERENCES player_accounts(account_id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS direct_message_moderation_events (
  event_id TEXT PRIMARY KEY,
  thread_id TEXT,
  sender_id TEXT NOT NULL,
  recipient_id TEXT NOT NULL,
  occurred_at TEXT NOT NULL,
  reason_code TEXT NOT NULL,
  review_status TEXT NOT NULL,
  content_fingerprint TEXT NOT NULL,
  redacted_preview TEXT,
  policy_version TEXT NOT NULL,
  FOREIGN KEY (thread_id) REFERENCES direct_message_threads(thread_id) ON DELETE SET NULL,
  FOREIGN KEY (sender_id) REFERENCES player_accounts(account_id) ON DELETE CASCADE,
  FOREIGN KEY (recipient_id) REFERENCES player_accounts(account_id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_direct_message_moderation_sender
  ON direct_message_moderation_events (sender_id, occurred_at DESC);

