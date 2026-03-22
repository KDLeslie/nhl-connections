CREATE TABLE IF NOT EXISTS dataset_refresh_runs (
  refresh_run_id TEXT PRIMARY KEY,
  active_dataset_state_after_run TEXT NOT NULL,
  active_dataset_version_after_run TEXT NOT NULL,
  actual_start_at TEXT NOT NULL,
  completed_at TEXT,
  failure_reason TEXT,
  publication_changed INTEGER NOT NULL CHECK (publication_changed IN (0, 1)),
  publication_outcome_reason TEXT,
  run_status TEXT NOT NULL,
  scheduled_start_at TEXT NOT NULL,
  source_cutoff_at TEXT NOT NULL,
  trigger_type TEXT NOT NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_dataset_refresh_runs_slot
  ON dataset_refresh_runs (trigger_type, scheduled_start_at);

CREATE INDEX IF NOT EXISTS idx_dataset_refresh_runs_status
  ON dataset_refresh_runs (run_status, actual_start_at ASC);

CREATE TABLE IF NOT EXISTS dataset_refresh_alerts (
  alert_id TEXT PRIMARY KEY,
  active_dataset_version_at_alert TEXT NOT NULL,
  alert_status TEXT NOT NULL,
  alert_type TEXT NOT NULL,
  raised_at TEXT NOT NULL,
  refresh_run_id TEXT NOT NULL,
  summary TEXT NOT NULL,
  FOREIGN KEY (refresh_run_id) REFERENCES dataset_refresh_runs(refresh_run_id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_dataset_refresh_alerts_run
  ON dataset_refresh_alerts (refresh_run_id, raised_at DESC);

CREATE TABLE IF NOT EXISTS dataset_refresh_candidate_versions (
  candidate_version_id TEXT PRIMARY KEY,
  applied_at TEXT,
  change_record_count INTEGER NOT NULL,
  integrity_status TEXT NOT NULL,
  refresh_run_id TEXT NOT NULL,
  source_window_end_at TEXT NOT NULL,
  source_window_start_at TEXT NOT NULL,
  validation_status TEXT NOT NULL,
  relationship_snapshot TEXT NOT NULL DEFAULT '[]',
  FOREIGN KEY (refresh_run_id) REFERENCES dataset_refresh_runs(refresh_run_id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_dataset_refresh_candidate_versions_run
  ON dataset_refresh_candidate_versions (refresh_run_id, candidate_version_id);

CREATE TABLE IF NOT EXISTS dataset_refresh_published_versions (
  dataset_version_id TEXT PRIMARY KEY,
  publication_status TEXT NOT NULL,
  published_at TEXT NOT NULL,
  published_from_refresh_run_id TEXT NOT NULL,
  source_cutoff_at TEXT NOT NULL,
  staleness_deadline_at TEXT NOT NULL,
  relationship_snapshot TEXT NOT NULL DEFAULT '[]',
  is_current INTEGER NOT NULL CHECK (is_current IN (0, 1))
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_dataset_refresh_published_current
  ON dataset_refresh_published_versions (is_current)
  WHERE is_current = 1;

CREATE INDEX IF NOT EXISTS idx_dataset_refresh_published_order
  ON dataset_refresh_published_versions (published_at DESC);
