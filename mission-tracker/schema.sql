-- Mission Tracker. Apply with:
--   npx wrangler d1 execute mission-tracker --remote --file=./schema.sql
-- The worker also creates these tables on first use.
-- Roadmaps, session tasks, open items, changelog entries, and the idea bank
-- live in config.body (the projects JSON), not in their own tables.

CREATE TABLE IF NOT EXISTS config (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  body TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS days (
  date TEXT PRIMARY KEY,
  checks TEXT NOT NULL DEFAULT '{}',
  top3 TEXT NOT NULL DEFAULT '[]',
  top3_done TEXT NOT NULL DEFAULT '[]',
  reflection TEXT NOT NULL DEFAULT '{}',
  note TEXT NOT NULL DEFAULT '',
  completion_pct INTEGER NOT NULL DEFAULT 0,
  habit_total INTEGER NOT NULL DEFAULT 0,
  habit_done INTEGER NOT NULL DEFAULT 0,
  scored TEXT NOT NULL DEFAULT '[]',
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS reviews (
  week_of TEXT PRIMARY KEY,
  wins TEXT NOT NULL DEFAULT '',
  slipped TEXT NOT NULL DEFAULT '',
  next_focus TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL
);
