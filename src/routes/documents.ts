import { Hono } from 'hono';
import { getSession, type UserSession } from '../utils/auth.js';
import type { D1Database } from '@cloudflare/workers-types';

type Env = { DB: D1Database; DOCUMENT_ROOM: any };
type Variables = { user: UserSession };

const docs = new Hono<{ Bindings: Env; Variables: Variables }>();

// ─── Auth middleware ─────────────────────────────────────────────────────────
docs.use('*', async (c, next) => {
  const user = await getSession(c);
  if (!user) return c.json({ error: 'Unauthorized' }, 401);
  c.set('user', user);
  await next();
});

function getUser(c: any): UserSession {
  return c.get('user');
}

// ─── Helpers ─────────────────────────────────────────────────────────────────
function countWords(text: string): number {
  return text.trim() === '' ? 0 : text.trim().split(/\s+/).length;
}

async function ensureUser(db: D1Database, session: any) {
  await db
    .prepare(
      `INSERT OR IGNORE INTO users (id, email, name, avatar, provider)
       VALUES (?, ?, ?, ?, ?)`
    )
    .bind(session.userId, session.email, session.name, session.avatar ?? '', session.provider)
    .run();
}

// ─── GET /api/documents  — list user's own + shared docs ─────────────────────
docs.get('/', async (c) => {
  const user = getUser(c);
  const db: D1Database = (c.env as any).DB;
  if (!db) return c.json({ error: 'Database not configured' }, 503);

  await ensureUser(db, user);

  const { results: own } = await db
    .prepare(
      `SELECT id, title, word_count, char_count, updated_at, is_public
         FROM documents
        WHERE owner_id = ?
        ORDER BY updated_at DESC
        LIMIT 50`
    )
    .bind(user.userId)
    .all();

  const { results: shared } = await db
    .prepare(
      `SELECT d.id, d.title, d.word_count, d.char_count, d.updated_at, s.role
         FROM document_shares s
         JOIN documents d ON d.id = s.doc_id
        WHERE s.user_id = ?
        ORDER BY d.updated_at DESC
        LIMIT 20`
    )
    .bind(user.userId)
    .all();

  return c.json({ own, shared });
});

// ─── POST /api/documents  — create new document ───────────────────────────────
docs.post('/', async (c) => {
  const user = getUser(c);
  const db: D1Database = (c.env as any).DB;
  if (!db) return c.json({ error: 'Database not configured' }, 503);

  await ensureUser(db, user);

  const body = await c.req.json().catch(() => ({}));
  const title: string = (body?.title ?? 'Untitled').slice(0, 200);
  const content: string = body?.content ?? '';
  const id = crypto.randomUUID();

  await db
    .prepare(
      `INSERT INTO documents (id, owner_id, title, content, word_count, char_count)
       VALUES (?, ?, ?, ?, ?, ?)`
    )
    .bind(id, user.userId, title, content, countWords(content), content.length)
    .run();

  return c.json({ id, title, content }, 201);
});

// ─── GET /api/documents/:id  — fetch single document ─────────────────────────
docs.get('/:id', async (c) => {
  const user = getUser(c);
  const db: D1Database = (c.env as any).DB;
  const docId = c.req.param('id');
  if (!db) return c.json({ error: 'Database not configured' }, 503);

  const doc = await db
    .prepare(`SELECT * FROM documents WHERE id = ?`)
    .bind(docId)
    .first();

  if (!doc) return c.json({ error: 'Not found' }, 404);

  // Access check: owner, or shared, or public. Auto-grant link access for authenticated users
  if (doc.owner_id !== user.userId && !doc.is_public) {
    let share = await db
      .prepare(`SELECT role FROM document_shares WHERE doc_id = ? AND user_id = ?`)
      .bind(docId, user.userId)
      .first();
    if (!share) {
      await ensureUser(db, user);
      await db
        .prepare(
          `INSERT OR IGNORE INTO document_shares (id, doc_id, user_id, role)
           VALUES (?, ?, ?, 'editor')`
        )
        .bind(crypto.randomUUID(), docId, user.userId)
        .run();
    }
  }

  return c.json(doc);
});

// ─── PATCH /api/documents/:id  — update title / content ──────────────────────
docs.patch('/:id', async (c) => {
  const user = getUser(c);
  const db: D1Database = (c.env as any).DB;
  const docId = c.req.param('id');
  if (!db) return c.json({ error: 'Database not configured' }, 503);

  // Ownership or editor-role check
  const doc = await db
    .prepare(`SELECT owner_id FROM documents WHERE id = ?`)
    .bind(docId)
    .first();
  if (!doc) return c.json({ error: 'Not found' }, 404);

  if (doc.owner_id !== user.userId) {
    let share = await db
      .prepare(`SELECT role FROM document_shares WHERE doc_id = ? AND user_id = ?`)
      .bind(docId, user.userId)
      .first();
    if (!share) {
      await ensureUser(db, user);
      await db
        .prepare(
          `INSERT OR IGNORE INTO document_shares (id, doc_id, user_id, role)
           VALUES (?, ?, ?, 'editor')`
        )
        .bind(crypto.randomUUID(), docId, user.userId)
        .run();
      share = { role: 'editor' };
    }
    if (share.role === 'viewer') return c.json({ error: 'Forbidden' }, 403);
  }

  const body = await c.req.json().catch(() => ({}));
  const fields: string[] = [];
  const values: any[] = [];

  if (typeof body.title === 'string') {
    fields.push('title = ?');
    values.push(body.title.slice(0, 200));
  }
  if (typeof body.content === 'string') {
    fields.push('content = ?');
    fields.push('word_count = ?');
    fields.push('char_count = ?');
    values.push(body.content, countWords(body.content), body.content.length);
  }
  if (typeof body.is_public === 'boolean') {
    fields.push('is_public = ?');
    values.push(body.is_public ? 1 : 0);
  }
  if (fields.length === 0) return c.json({ error: 'No fields to update' }, 400);

  fields.push('updated_at = ?');
  values.push(Math.floor(Date.now() / 1000));
  values.push(docId);

  await db
    .prepare(`UPDATE documents SET ${fields.join(', ')} WHERE id = ?`)
    .bind(...values)
    .run();

  return c.json({ ok: true });
});

// ─── DELETE /api/documents/:id  — delete (owner only) ────────────────────────
docs.delete('/:id', async (c) => {
  const user = getUser(c);
  const db: D1Database = (c.env as any).DB;
  const docId = c.req.param('id');
  if (!db) return c.json({ error: 'Database not configured' }, 503);

  const doc = await db
    .prepare(`SELECT owner_id FROM documents WHERE id = ?`)
    .bind(docId)
    .first();
  if (!doc) return c.json({ error: 'Not found' }, 404);
  if (doc.owner_id !== user.userId) return c.json({ error: 'Forbidden' }, 403);

  await db.prepare(`DELETE FROM documents WHERE id = ?`).bind(docId).run();
  return c.json({ ok: true });
});

// ─── GET /api/documents/:id/ws  — Real-time collaboration WebSocket ───────────
docs.get('/:id/ws', async (c) => {
  const user = getUser(c);
  const db: D1Database = (c.env as any).DB;
  const docId = c.req.param('id');
  if (!db) return c.json({ error: 'Database not configured' }, 503);

  const doc = await db
    .prepare('SELECT owner_id, is_public FROM documents WHERE id = ?')
    .bind(docId)
    .first<any>();

  if (!doc) return c.json({ error: 'Document not found' }, 404);

  if (doc.owner_id !== user.userId && !doc.is_public) {
    let share = await db
      .prepare('SELECT role FROM document_shares WHERE doc_id = ? AND user_id = ?')
      .bind(docId, user.userId)
      .first();
    if (!share) {
      await ensureUser(db, user);
      await db
        .prepare(
          `INSERT OR IGNORE INTO document_shares (id, doc_id, user_id, role)
           VALUES (?, ?, ?, 'editor')`
        )
        .bind(crypto.randomUUID(), docId, user.userId)
        .run();
    }
  }

  const doNamespace = (c.env as any).DOCUMENT_ROOM;
  if (!doNamespace) return c.json({ error: 'Durable Object not configured' }, 503);

  const doId = doNamespace.idFromName(docId);
  const stub = doNamespace.get(doId);
  return stub.fetch(c.req.raw);
});

export { docs as documentRoutes };
