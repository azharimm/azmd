-- MarkSync.id — Document Version History Migration
-- Migration: 0005_versions

CREATE TABLE IF NOT EXISTS document_versions (
  id          TEXT PRIMARY KEY,
  doc_id      TEXT NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
  user_id     TEXT NOT NULL DEFAULT '',
  user_name   TEXT NOT NULL DEFAULT 'Autosave',
  user_avatar TEXT NOT NULL DEFAULT '',
  title       TEXT NOT NULL DEFAULT '',
  content     TEXT NOT NULL DEFAULT '',
  word_count  INTEGER NOT NULL DEFAULT 0,
  char_count  INTEGER NOT NULL DEFAULT 0,
  source      TEXT NOT NULL DEFAULT 'auto', -- 'initial' | 'auto' | 'manual' | 'restore' | 'restore-backup'
  label       TEXT NOT NULL DEFAULT '',
  created_at  INTEGER NOT NULL DEFAULT (unixepoch())
);

CREATE INDEX IF NOT EXISTS idx_versions_doc ON document_versions(doc_id, created_at DESC);
