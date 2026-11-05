-- MarkSync.id — Document Comments Migration
-- Migration: 0003_comments

CREATE TABLE IF NOT EXISTS document_comments (
  id            TEXT PRIMARY KEY,
  doc_id        TEXT NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
  user_id       TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  selected_text TEXT NOT NULL DEFAULT '',
  rel_from      TEXT NOT NULL DEFAULT '',
  rel_to        TEXT NOT NULL DEFAULT '',
  status        TEXT NOT NULL DEFAULT 'open', -- 'open' | 'resolved'
  created_at    INTEGER NOT NULL DEFAULT (unixepoch()),
  updated_at    INTEGER NOT NULL DEFAULT (unixepoch())
);

CREATE TABLE IF NOT EXISTS comment_messages (
  id         TEXT PRIMARY KEY,
  comment_id TEXT NOT NULL REFERENCES document_comments(id) ON DELETE CASCADE,
  user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  content    TEXT NOT NULL,
  created_at INTEGER NOT NULL DEFAULT (unixepoch())
);

CREATE INDEX IF NOT EXISTS idx_comments_doc ON document_comments(doc_id);
CREATE INDEX IF NOT EXISTS idx_comments_user ON document_comments(user_id);
CREATE INDEX IF NOT EXISTS idx_comments_status ON document_comments(status);
CREATE INDEX IF NOT EXISTS idx_comment_messages_comment ON comment_messages(comment_id);
CREATE INDEX IF NOT EXISTS idx_comment_messages_created ON comment_messages(created_at ASC);
