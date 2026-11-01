import { Hono } from 'hono';
import { getSession, type UserSession } from '../utils/auth.js';
import type { D1Database } from '@cloudflare/workers-types';

type Env = { DB: D1Database; DOCUMENT_ROOM: any };
type Variables = { user: UserSession };

const docs = new Hono<{ Bindings: Env; Variables: Variables }>();

// ─── Auth middleware ─────────────────────────────────────────────────────────
docs.use('*', async (c, next) => {
  const user = await getSession(c);
  if (user) {
    c.set('user', user);
    return next();
  }

  // Allow unauthenticated GET requests (document read, shares read, websocket) if document is public
  if (c.req.method === 'GET') {
    const match = c.req.path.match(/^\/api\/documents\/([^\/]+)/) || c.req.path.match(/^\/([^\/]+)/);
    const docId = match ? match[1] : null;

    if (docId && docId !== 'undefined' && docId !== 'shares') {
      const db: D1Database = (c.env as any).DB;
      if (db) {
        const doc = await db
          .prepare(`SELECT owner_id, is_public FROM documents WHERE id = ?`)
          .bind(docId)
          .first<any>();

        if (doc && Boolean(doc.is_public)) {
          c.set('user', {
            userId: 'usr_guest_' + crypto.randomUUID().slice(0, 8),
            name: 'Guest',
            email: '',
            avatar: '',
            provider: 'guest',
          });
          return next();
        }
      }
    }
  }

  return c.json({ error: 'Unauthorized' }, 401);
});

function getUser(c: any): UserSession {
  return c.get('user');
}

// ─── Helpers ─────────────────────────────────────────────────────────────────
function countWords(text: string): number {
  return text.trim() === '' ? 0 : text.trim().split(/\s+/).length;
}

async function ensureUser(db: D1Database, session: any) {
  if (!session || !session.email || session.provider === 'guest') {
    return;
  }
  const existing = await db
    .prepare(`SELECT id FROM users WHERE LOWER(email) = LOWER(?)`)
    .bind(session.email)
    .first<{ id: string }>();

  if (existing) {
    if (existing.id !== session.userId) {
      // Migrate invited placeholder records to real authenticated user ID
      await db
        .prepare(`UPDATE document_shares SET user_id = ? WHERE user_id = ?`)
        .bind(session.userId, existing.id)
        .run();
      await db
        .prepare(`UPDATE users SET id = ?, name = ?, avatar = ?, provider = ? WHERE id = ?`)
        .bind(session.userId, session.name, session.avatar ?? '', session.provider, existing.id)
        .run();
    } else {
      await db
        .prepare(`UPDATE users SET name = ?, avatar = ?, provider = ? WHERE id = ?`)
        .bind(session.name, session.avatar ?? '', session.provider, session.userId)
        .run();
    }
  } else {
    await db
      .prepare(
        `INSERT INTO users (id, email, name, avatar, provider)
         VALUES (?, ?, ?, ?, ?)`
      )
      .bind(session.userId, session.email, session.name, session.avatar ?? '', session.provider)
      .run();
  }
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
    .first<any>();

  if (!doc) return c.json({ error: 'Not found' }, 404);

  // Ensure user is registered and migrate any placeholder shares matching their email
  await ensureUser(db, user);

  let userRole: 'owner' | 'editor' | 'viewer' = 'viewer';
  if (doc.owner_id === user.userId) {
    userRole = 'owner';
  } else {
    let share = await db
      .prepare(`SELECT role FROM document_shares WHERE doc_id = ? AND user_id = ?`)
      .bind(docId, user.userId)
      .first<any>();

    if (share) {
      userRole = share.role as any;
    } else if (doc.is_public) {
      userRole = 'viewer';
    } else {
      // Auto-grant editor link share for authenticated collaboration
      await ensureUser(db, user);
      await db
        .prepare(
          `INSERT OR IGNORE INTO document_shares (id, doc_id, user_id, role)
           VALUES (?, ?, ?, 'editor')`
        )
        .bind(crypto.randomUUID(), docId, user.userId)
        .run();
      userRole = 'editor';
    }
  }

  return c.json({ ...doc, currentUserRole: userRole, userRole });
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
    if (doc.owner_id !== user.userId) {
      return c.json({ error: 'Only the document owner can change visibility' }, 403);
    }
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

// ─── GET /api/documents/:id/shares  — list collaborators & owner ─────────────
docs.get('/:id/shares', async (c) => {
  const user = getUser(c);
  const db: D1Database = (c.env as any).DB;
  const docId = c.req.param('id');
  if (!db) return c.json({ error: 'Database not configured' }, 503);

  const doc = await db
    .prepare(`SELECT owner_id, title, is_public FROM documents WHERE id = ?`)
    .bind(docId)
    .first<any>();
  if (!doc) return c.json({ error: 'Document not found' }, 404);

  // Ensure user is registered and migrate any placeholder shares matching their email
  await ensureUser(db, user);

  let currentUserRole: 'owner' | 'editor' | 'viewer' = 'viewer';
  if (doc.owner_id === user.userId) {
    currentUserRole = 'owner';
  } else {
    const userShare = await db
      .prepare(`SELECT role FROM document_shares WHERE doc_id = ? AND user_id = ?`)
      .bind(docId, user.userId)
      .first<any>();
    if (userShare) {
      currentUserRole = userShare.role as any;
    } else if (doc.is_public) {
      currentUserRole = 'viewer';
    } else {
      return c.json({ error: 'Forbidden' }, 403);
    }
  }

  const owner = await db
    .prepare(`SELECT id, email, name, avatar FROM users WHERE id = ?`)
    .bind(doc.owner_id)
    .first<any>();

  const { results: shares } = await db
    .prepare(
      `SELECT s.id, s.user_id, s.role, s.created_at, u.name, u.email, u.avatar
         FROM document_shares s
         LEFT JOIN users u ON u.id = s.user_id
        WHERE s.doc_id = ?
        ORDER BY s.created_at ASC`
    )
    .bind(docId)
    .all<any>();

  return c.json({
    docId,
    title: doc.title,
    is_public: Boolean(doc.is_public),
    owner: owner || { id: doc.owner_id, name: 'Owner', email: '', avatar: '' },
    shares: shares || [],
    currentUserRole,
  });
});

// ─── POST /api/documents/:id/shares  — invite collaborator by email ───────────
docs.post('/:id/shares', async (c) => {
  const user = getUser(c);
  const db: D1Database = (c.env as any).DB;
  const docId = c.req.param('id');
  if (!db) return c.json({ error: 'Database not configured' }, 503);

  const doc = await db
    .prepare(`SELECT owner_id FROM documents WHERE id = ?`)
    .bind(docId)
    .first<any>();
  if (!doc) return c.json({ error: 'Document not found' }, 404);

  if (doc.owner_id !== user.userId) {
    return c.json({ error: 'Only the document owner can invite collaborators' }, 403);
  }

  const body = await c.req.json().catch(() => ({}));
  const rawEmail = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
  const role = body?.role === 'viewer' ? 'viewer' : 'editor';

  if (!rawEmail || !rawEmail.includes('@')) {
    return c.json({ error: 'Valid email address is required' }, 400);
  }

  let targetUser = await db
    .prepare(`SELECT id, email, name, avatar FROM users WHERE LOWER(email) = LOWER(?)`)
    .bind(rawEmail)
    .first<any>();

  if (targetUser && targetUser.id === doc.owner_id) {
    return c.json({ error: 'Cannot share document with the document owner' }, 400);
  }

  if (!targetUser) {
    const newId = 'usr_' + crypto.randomUUID().slice(0, 12);
    const name = rawEmail.split('@')[0];
    await db
      .prepare(
        `INSERT INTO users (id, email, name, avatar, provider)
         VALUES (?, ?, ?, '', 'invited')`
      )
      .bind(newId, rawEmail, name)
      .run();
    targetUser = { id: newId, email: rawEmail, name, avatar: '' };
  }

  const shareId = crypto.randomUUID();
  await db
    .prepare(
      `INSERT INTO document_shares (id, doc_id, user_id, role, created_at)
       VALUES (?, ?, ?, ?, unixepoch())
       ON CONFLICT(doc_id, user_id) DO UPDATE SET role = excluded.role`
    )
    .bind(shareId, docId, targetUser.id, role)
    .run();

  return c.json({
    ok: true,
    share: {
      id: shareId,
      user_id: targetUser.id,
      email: targetUser.email,
      name: targetUser.name,
      avatar: targetUser.avatar,
      role,
    },
  }, 201);
});

// ─── PATCH /api/documents/:id/shares/:userId  — change collaborator role ──────
docs.patch('/:id/shares/:userId', async (c) => {
  const user = getUser(c);
  const db: D1Database = (c.env as any).DB;
  const docId = c.req.param('id');
  const targetUserId = c.req.param('userId');
  if (!db) return c.json({ error: 'Database not configured' }, 503);

  const doc = await db
    .prepare(`SELECT owner_id FROM documents WHERE id = ?`)
    .bind(docId)
    .first<any>();
  if (!doc) return c.json({ error: 'Document not found' }, 404);

  if (doc.owner_id !== user.userId) {
    return c.json({ error: 'Only the document owner can change roles' }, 403);
  }

  const body = await c.req.json().catch(() => ({}));
  const role = body?.role === 'viewer' ? 'viewer' : 'editor';

  await db
    .prepare(`UPDATE document_shares SET role = ? WHERE doc_id = ? AND user_id = ?`)
    .bind(role, docId, targetUserId)
    .run();

  return c.json({ ok: true, role });
});

// ─── DELETE /api/documents/:id/shares/:userId  — remove collaborator access ────
docs.delete('/:id/shares/:userId', async (c) => {
  const user = getUser(c);
  const db: D1Database = (c.env as any).DB;
  const docId = c.req.param('id');
  const targetUserId = c.req.param('userId');
  if (!db) return c.json({ error: 'Database not configured' }, 503);

  const doc = await db
    .prepare(`SELECT owner_id FROM documents WHERE id = ?`)
    .bind(docId)
    .first<any>();
  if (!doc) return c.json({ error: 'Document not found' }, 404);

  await ensureUser(db, user);

  // Either owner revokes access, or collaborator removes themselves
  if (doc.owner_id !== user.userId && user.userId !== targetUserId) {
    return c.json({ error: 'Forbidden' }, 403);
  }

  await db
    .prepare(`DELETE FROM document_shares WHERE doc_id = ? AND user_id = ?`)
    .bind(docId, targetUserId)
    .run();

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
