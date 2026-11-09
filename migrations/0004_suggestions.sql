-- MarkSync.id — Document Suggestions (PR-Style Review & Diffs)
-- Migration: 0004_suggestions

CREATE TABLE IF NOT EXISTS document_suggestions (
  id             TEXT PRIMARY KEY,
  doc_id         TEXT NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
  user_id        TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  user_name      TEXT NOT NULL DEFAULT 'Anonymous',
  user_avatar    TEXT NOT NULL DEFAULT '',
  original_text  TEXT NOT NULL DEFAULT '',
  suggested_text TEXT NOT NULL DEFAULT '',
  rel_from       TEXT NOT NULL DEFAULT '',
  rel_to         TEXT NOT NULL DEFAULT '',
  description    TEXT NOT NULL DEFAULT '',
  status         TEXT NOT NULL DEFAULT 'pending', -- 'pending' | 'accepted' | 'rejected'
  reviewed_by    TEXT REFERENCES users(id),
  reviewed_at    INTEGER,
  created_at     INTEGER NOT NULL DEFAULT (unixepoch()),
  updated_at     INTEGER NOT NULL DEFAULT (unixepoch())
);

CREATE INDEX IF NOT EXISTS idx_suggestions_doc ON document_suggestions(doc_id);
CREATE INDEX IF NOT EXISTS idx_suggestions_user ON document_suggestions(user_id);
CREATE INDEX IF NOT EXISTS idx_suggestions_status ON document_suggestions(status);
CREATE INDEX IF NOT EXISTS idx_suggestions_created ON document_suggestions(created_at DESC);
