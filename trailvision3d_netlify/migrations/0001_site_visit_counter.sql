CREATE TABLE IF NOT EXISTS site_visit_counter (
  id TEXT PRIMARY KEY,
  total INTEGER NOT NULL DEFAULT 0 CHECK (total >= 0)
);

INSERT OR IGNORE INTO site_visit_counter (id, total) VALUES ('all', 0);
