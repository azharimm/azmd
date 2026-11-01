-- MarkSync.id — Access Requests Migration
-- Migration: 0002_access_requests

CREATE TABLE IF NOT EXISTS access_requests (
  id             TEXT PRIMARY KEY,
  doc_id         TEXT NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
  user_id        TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  requested_role TEXT NOT NULL DEFAULT 'editor', -- 'editor' | 'viewer'
  status         TEXT NOT NULL DEFAULT 'pending', -- 'pending' | 'approved' | 'declined'
  created_at     INTEGER NOT NULL DEFAULT (unixepoch()),
  updated_at     INTEGER NOT NULL DEFAULT (unixepoch()),
  UNIQUE(doc_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_access_requests_doc ON access_requests(doc_id);
CREATE INDEX IF NOT EXISTS idx_access_requests_user ON access_requests(user_id);
CREATE INDEX IF NOT EXISTS idx_access_requests_status ON access_requests(status);
