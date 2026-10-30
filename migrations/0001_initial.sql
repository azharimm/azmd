-- MarkSync.id — D1 Database Schema
-- Migration: 0001_initial

CREATE TABLE IF NOT EXISTS users (
  id         TEXT PRIMARY KEY,          -- "usr_<google-sub>"
  email      TEXT NOT NULL UNIQUE,
  name       TEXT NOT NULL,
  avatar     TEXT NOT NULL DEFAULT '',
  provider   TEXT NOT NULL DEFAULT 'google',
  created_at INTEGER NOT NULL DEFAULT (unixepoch())
);

CREATE TABLE IF NOT EXISTS documents (
  id          TEXT PRIMARY KEY,           -- nanoid / crypto.randomUUID()
  owner_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title       TEXT NOT NULL DEFAULT 'Untitled',
  content     TEXT NOT NULL DEFAULT '',
  is_public   INTEGER NOT NULL DEFAULT 0, -- 0 = private, 1 = public read
  word_count  INTEGER NOT NULL DEFAULT 0,
  char_count  INTEGER NOT NULL DEFAULT 0,
  created_at  INTEGER NOT NULL DEFAULT (unixepoch()),
  updated_at  INTEGER NOT NULL DEFAULT (unixepoch())
);

CREATE TABLE IF NOT EXISTS document_shares (
  id          TEXT PRIMARY KEY,
  doc_id      TEXT NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
  user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role        TEXT NOT NULL DEFAULT 'viewer', -- 'viewer' | 'editor' | 'commenter'
  created_at  INTEGER NOT NULL DEFAULT (unixepoch()),
  UNIQUE(doc_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_documents_owner ON documents(owner_id);
CREATE INDEX IF NOT EXISTS idx_documents_updated ON documents(updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_shares_doc ON document_shares(doc_id);
CREATE INDEX IF NOT EXISTS idx_shares_user ON document_shares(user_id);
