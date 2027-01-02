CREATE TABLE IF NOT EXISTS ai_batch_progress (
  job_key TEXT PRIMARY KEY NOT NULL,
  entity_type TEXT NOT NULL DEFAULT 'player',
  status TEXT NOT NULL DEFAULT 'in_progress',
  cursor_offset INTEGER NOT NULL DEFAULT 0,
  processed_count INTEGER NOT NULL DEFAULT 0,
  total_count INTEGER,
  last_entity_id TEXT,
  notes TEXT,
  metadata TEXT NOT NULL DEFAULT '{}',
  updated_by_email TEXT,
  created_at INTEGER NOT NULL DEFAULT (unixepoch() * 1000),
  updated_at INTEGER NOT NULL DEFAULT (unixepoch() * 1000)
);

CREATE INDEX IF NOT EXISTS idx_ai_batch_progress_status_updated
  ON ai_batch_progress (status, updated_at DESC);
