CREATE TABLE IF NOT EXISTS plugin_state (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS user_profile (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  timezone TEXT NOT NULL,
  morning_time TEXT NOT NULL,
  evening_time TEXT NOT NULL,
  weekly_review_day TEXT NOT NULL,
  weekly_review_time TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS items (
  id TEXT PRIMARY KEY,
  type TEXT NOT NULL,
  title TEXT NOT NULL,
  details TEXT,
  status TEXT NOT NULL,
  priority INTEGER NOT NULL DEFAULT 0,
  source_text TEXT NOT NULL,
  due_at TEXT,
  defer_until TEXT,
  last_progress_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS item_relations (
  parent_id TEXT NOT NULL,
  child_id TEXT NOT NULL,
  relation_type TEXT NOT NULL,
  PRIMARY KEY (parent_id, child_id, relation_type)
);

CREATE TABLE IF NOT EXISTS checkins (
  id TEXT PRIMARY KEY,
  kind TEXT NOT NULL,
  content TEXT NOT NULL,
  summary TEXT,
  hurdles TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS item_history (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  item_id TEXT NOT NULL,
  event_type TEXT NOT NULL,
  payload TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS cron_bindings (
  key TEXT PRIMARY KEY,
  job_id TEXT NOT NULL,
  schedule_hash TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
