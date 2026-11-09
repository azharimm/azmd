import { Hono } from 'hono';
import { getSession, type UserSession } from '../utils/auth.js';
import { pushInboxEvent } from '../utils/notify.js';
import { ensureUser } from '../utils/user.js';
import { WELCOME_DOC_MARKDOWN, WELCOME_DOC_TITLE } from '../utils/welcome.js';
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

type DocRow = {
  id: string;
  owner_id: string;
  title: string;
  is_public: number | boolean;
  [key: string]: any;
};

/** Resolve the caller's effective role on a document, or null when they have no access. */
async function resolveRole(
  db: D1Database,
  doc: DocRow | null,
  userId: string
): Promise<'owner' | 'editor' | 'viewer' | null> {
  if (!doc) return null;
  if (doc.owner_id === userId) return 'owner';

  const share = await db
    .prepare(`SELECT role FROM document_shares WHERE doc_id = ? AND user_id = ?`)
    .bind(doc.id, userId)
    .first<any>();
  if (share) return (share.role === 'viewer' ? 'viewer' : 'editor');

  if (Boolean(doc.is_public)) return 'viewer';
  return null;
}

/** Pending/previous access request for this user, if the table exists. */
async function getAccessRequest(db: D1Database, docId: string, userId: string) {
  try {
    return await db
      .prepare(
        `SELECT id, status, requested_role, created_at, updated_at
           FROM access_requests WHERE doc_id = ? AND user_id = ?`
      )
      .bind(docId, userId)
      .first<any>();
  } catch {
    return null;
  }
}

async function noAccessPayload(db: D1Database, doc: DocRow, userId: string) {
  const owner = await db
    .prepare(`SELECT id, email, name, avatar FROM users WHERE id = ?`)
    .bind(doc.owner_id)
    .first<any>()
    .catch(() => null);

  return {
    error: 'You do not have access to this document',
    code: 'NO_ACCESS',
    document: {
      id: doc.id,
      title: doc.title,
      updated_at: doc.updated_at ?? null,
    },
    owner: owner || { id: doc.owner_id, name: 'Owner', email: '', avatar: '' },
    accessRequest: await getAccessRequest(db, doc.id, userId),
  };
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
  const isWelcome = body?.welcome === true;
  const title: string = (isWelcome ? WELCOME_DOC_TITLE : (body?.title ?? 'Untitled')).slice(0, 200);
  const content: string = isWelcome ? WELCOME_DOC_MARKDOWN : (body?.content ?? '');
  const id = crypto.randomUUID();

  await db
    .prepare(
      `INSERT INTO documents (id, owner_id, title, content, word_count, char_count)
       VALUES (?, ?, ?, ?, ?, ?)`
    )
    .bind(id, user.userId, title, content, countWords(content), content.length)
    .run();

  try {
    await insertVersionRow(db, {
      docId: id,
      userId: user.userId,
      userName: user.name || 'Owner',
      userAvatar: user.avatar || '',
      title,
      content,
      source: 'initial',
      label: 'Document created',
    });
  } catch {
    // Version history table may not be migrated yet; document creation must still succeed.
  }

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

  const userRole = await resolveRole(db, doc as DocRow, user.userId);

  // No access: private document and the caller is not owner/collaborator
  if (!userRole) {
    return c.json(await noAccessPayload(db, { ...(doc as DocRow), id: docId }, user.userId), 403);
  }

  return c.json({
    ...doc,
    currentUserRole: userRole,
    userRole,
    accessRequest: await getAccessRequest(db, docId, user.userId),
  });
});

// ─── PATCH /api/documents/:id  — update title / content ──────────────────────
docs.patch('/:id', async (c) => {
  const user = getUser(c);
  const db: D1Database = (c.env as any).DB;
  const docId = c.req.param('id');
  if (!db) return c.json({ error: 'Database not configured' }, 503);

  const doc = await db
    .prepare(`SELECT id, owner_id, is_public FROM documents WHERE id = ?`)
    .bind(docId)
    .first<any>();
  if (!doc) return c.json({ error: 'Not found' }, 404);

  await ensureUser(db, user);

  // Owners and editors may edit; viewers and strangers may not
  const role = await resolveRole(db, doc as DocRow, user.userId);
  if (!role || role === 'viewer') return c.json({ error: 'Forbidden' }, 403);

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
  await ensureUser(db, user);
  if (doc.owner_id !== user.userId) return c.json({ error: 'Forbidden' }, 403);

  try {
    await db.prepare(`DELETE FROM document_versions WHERE doc_id = ?`).bind(docId).run();
  } catch {}
  await db.prepare(`DELETE FROM documents WHERE id = ?`).bind(docId).run();
  return c.json({ ok: true });
});

// ─── Helpers: version snapshots ──────────────────────────────────────────────
async function readLiveContent(env: any, docId: string, fallback: string): Promise<string> {
  try {
    const ns = env?.DOCUMENT_ROOM;
    if (ns && typeof ns.idFromName === 'function') {
      const stub = ns.get(ns.idFromName(docId));
      const res = await stub.fetch(
        new Request('https://document-room/state?doc=' + encodeURIComponent(docId))
      );
      if (res.ok) {
        const data: any = await res.json().catch(() => null);
        if (data && typeof data.content === 'string') return data.content;
      }
    }
  } catch {}
  return fallback;
}

async function insertVersionRow(
  db: D1Database,
  v: {
    docId: string;
    userId?: string;
    userName?: string;
    userAvatar?: string;
    title?: string;
    content: string;
    source: string;
    label?: string;
  }
) {
  const id = crypto.randomUUID();
  const trimmed = v.content.trim();
  const words = trimmed === '' ? 0 : trimmed.split(/\s+/).length;
  const now = Math.floor(Date.now() / 1000);

  await db
    .prepare(
      `INSERT INTO document_versions (
        id, doc_id, user_id, user_name, user_avatar, title, content,
        word_count, char_count, source, label, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .bind(
      id,
      v.docId,
      v.userId || '',
      v.userName || 'Autosave',
      v.userAvatar || '',
      v.title || '',
      v.content,
      words,
      v.content.length,
      v.source,
      (v.label || '').slice(0, 160),
      now
    )
    .run();

  return {
    id,
    docId: v.docId,
    userId: v.userId || '',
    userName: v.userName || 'Autosave',
    userAvatar: v.userAvatar || '',
    title: v.title || '',
    wordCount: words,
    charCount: v.content.length,
    source: v.source,
    label: (v.label || '').slice(0, 160),
    createdAt: now,
  };
}

// ─── GET /api/documents/:id/versions  — list document versions ───────────────
docs.get('/:id/versions', async (c) => {
  const user = getUser(c);
  const db: D1Database = (c.env as any).DB;
  const docId = c.req.param('id');
  if (!db) return c.json({ error: 'Database not configured' }, 503);

  const doc = await db
    .prepare('SELECT id, owner_id, is_public FROM documents WHERE id = ?')
    .bind(docId)
    .first<any>();
  if (!doc) return c.json({ error: 'Document not found' }, 404);

  await ensureUser(db, user);
  const role = await resolveRole(db, doc as DocRow, user.userId);
  // Version history is available to collaborators who can write, not public readers.
  if (!role || role === 'viewer') return c.json({ error: 'Forbidden' }, 403);

  try {
    const { results } = await db
      .prepare(
        `SELECT id, doc_id, user_id, user_name, user_avatar, title,
                word_count, char_count, source, label, created_at
           FROM document_versions
          WHERE doc_id = ?
          ORDER BY created_at DESC, rowid DESC
          LIMIT 100`
      )
      .bind(docId)
      .all<any>();

    const versions = (results || []).map((v: any) => ({
      id: v.id,
      docId: v.doc_id,
      userId: v.user_id,
      userName: v.user_name || 'Autosave',
      userAvatar: v.user_avatar || '',
      title: v.title || '',
      wordCount: v.word_count || 0,
      charCount: v.char_count || 0,
      source: v.source || 'auto',
      label: v.label || '',
      createdAt: v.created_at,
    }));

    return c.json({ versions });
  } catch {
    return c.json({ versions: [] });
  }
});

// ─── GET /api/documents/:id/versions/:versionId  — fetch full version ────────
docs.get('/:id/versions/:versionId', async (c) => {
  const user = getUser(c);
  const db: D1Database = (c.env as any).DB;
  const docId = c.req.param('id');
  const versionId = c.req.param('versionId');
  if (!db) return c.json({ error: 'Database not configured' }, 503);

  const doc = await db
    .prepare('SELECT id, owner_id, is_public FROM documents WHERE id = ?')
    .bind(docId)
    .first<any>();
  if (!doc) return c.json({ error: 'Document not found' }, 404);

  await ensureUser(db, user);
  const role = await resolveRole(db, doc as DocRow, user.userId);
  if (!role || role === 'viewer') return c.json({ error: 'Forbidden' }, 403);

  const v = await db
    .prepare('SELECT * FROM document_versions WHERE id = ? AND doc_id = ?')
    .bind(versionId, docId)
    .first<any>();
  if (!v) return c.json({ error: 'Version not found' }, 404);

  return c.json({
    version: {
      id: v.id,
      docId: v.doc_id,
      userId: v.user_id,
      userName: v.user_name || 'Autosave',
      userAvatar: v.user_avatar || '',
      title: v.title || '',
      content: v.content || '',
      wordCount: v.word_count || 0,
      charCount: v.char_count || 0,
      source: v.source || 'auto',
      label: v.label || '',
      createdAt: v.created_at,
    },
  });
});

// ─── POST /api/documents/:id/versions  — save a manual snapshot ──────────────
docs.post('/:id/versions', async (c) => {
  const user = getUser(c);
  const db: D1Database = (c.env as any).DB;
  const docId = c.req.param('id');
  if (!db) return c.json({ error: 'Database not configured' }, 503);

  const doc = await db
    .prepare('SELECT id, owner_id, title, content, is_public FROM documents WHERE id = ?')
    .bind(docId)
    .first<any>();
  if (!doc) return c.json({ error: 'Document not found' }, 404);

  await ensureUser(db, user);
  const role = await resolveRole(db, doc as DocRow, user.userId);
  if (!role || role === 'viewer') return c.json({ error: 'Forbidden' }, 403);

  const body = await c.req.json().catch(() => ({}));
  const label = typeof body?.label === 'string' ? body.label : '';
  const content = await readLiveContent(c.env, docId, doc.content || '');

  const version = await insertVersionRow(db, {
    docId,
    userId: user.userId,
    userName: user.name || 'Anonymous',
    userAvatar: user.avatar || '',
    title: doc.title || '',
    content,
    source: 'manual',
    label,
  });

  return c.json({ ok: true, version }, 201);
});

// ─── POST /api/documents/:id/versions/:versionId/restore  — owner only ───────
docs.post('/:id/versions/:versionId/restore', async (c) => {
  const user = getUser(c);
  const db: D1Database = (c.env as any).DB;
  const docId = c.req.param('id');
  const versionId = c.req.param('versionId');
  if (!db) return c.json({ error: 'Database not configured' }, 503);

  const doc = await db
    .prepare('SELECT id, owner_id, title, content, is_public FROM documents WHERE id = ?')
    .bind(docId)
    .first<any>();
  if (!doc) return c.json({ error: 'Document not found' }, 404);

  await ensureUser(db, user);
  const role = await resolveRole(db, doc as DocRow, user.userId);
  if (role !== 'owner') {
    return c.json({ error: 'Only the document owner can restore versions' }, 403);
  }

  const target = await db
    .prepare('SELECT * FROM document_versions WHERE id = ? AND doc_id = ?')
    .bind(versionId, docId)
    .first<any>();
  if (!target) return c.json({ error: 'Version not found' }, 404);

  // Keep the current state so a restore can itself be undone.
  const current = await readLiveContent(c.env, docId, doc.content || '');
  if (current.trim() !== '' && current !== (target.content || '')) {
    await insertVersionRow(db, {
      docId,
      userId: user.userId,
      userName: user.name || 'Anonymous',
      userAvatar: user.avatar || '',
      title: doc.title || '',
      content: current,
      source: 'restore-backup',
      label: 'Before restore',
    });
  }

  const restoredContent: string = target.content || '';
  let applied = false;
  try {
    const ns = (c.env as any).DOCUMENT_ROOM;
    if (ns && typeof ns.idFromName === 'function') {
      const stub = ns.get(ns.idFromName(docId));
      const res = await stub.fetch(
        new Request('https://document-room/restore?doc=' + encodeURIComponent(docId), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ content: restoredContent }),
        })
      );
      applied = res.ok;
      if (!applied) {
        console.error('DocumentRoomDO restore failed with status', res.status);
      }
    }
  } catch (err) {
    console.error('Error contacting DocumentRoomDO for restore:', err);
  }

  if (!applied) {
    await db
      .prepare(
        'UPDATE documents SET content = ?, word_count = ?, char_count = ?, updated_at = unixepoch() WHERE id = ?'
      )
      .bind(restoredContent, countWords(restoredContent), restoredContent.length, docId)
      .run();
  }

  const restored = await insertVersionRow(db, {
    docId,
    userId: user.userId,
    userName: user.name || 'Anonymous',
    userAvatar: user.avatar || '',
    title: doc.title || '',
    content: restoredContent,
    source: 'restore',
    label: 'Restored version',
  });

  return c.json({ ok: true, content: restoredContent, version: restored });
});

// ─── GET /api/documents/:id/shares  — list collaborators & owner ─────────────
docs.get('/:id/shares', async (c) => {
  const user = getUser(c);
  const db: D1Database = (c.env as any).DB;
  const docId = c.req.param('id');
  if (!db) return c.json({ error: 'Database not configured' }, 503);

  const doc = await db
    .prepare(`SELECT id, owner_id, title, is_public FROM documents WHERE id = ?`)
    .bind(docId)
    .first<any>();
  if (!doc) return c.json({ error: 'Document not found' }, 404);

  // Ensure user is registered and migrate any placeholder shares matching their email
  await ensureUser(db, user);

  const currentUserRole = await resolveRole(db, doc as DocRow, user.userId);
  if (!currentUserRole) {
    return c.json(await noAccessPayload(db, { ...(doc as DocRow), id: docId }, user.userId), 403);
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
    // Only owners and editors may manage link sharing
    canManageLinkSharing: currentUserRole === 'owner' || currentUserRole === 'editor',
    accessRequest: await getAccessRequest(db, docId, user.userId),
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

  await ensureUser(db, user);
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

  await pushInboxEvent(c.env, targetUser.id, {
    type: 'share_update',
    docId,
    role,
    removed: false,
  });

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

  await ensureUser(db, user);
  if (doc.owner_id !== user.userId) {
    return c.json({ error: 'Only the document owner can change roles' }, 403);
  }

  const body = await c.req.json().catch(() => ({}));
  const role = body?.role === 'viewer' ? 'viewer' : 'editor';

  await db
    .prepare(`UPDATE document_shares SET role = ? WHERE doc_id = ? AND user_id = ?`)
    .bind(role, docId, targetUserId)
    .run();

  await pushInboxEvent(c.env, targetUserId, {
    type: 'share_update',
    docId,
    role,
    removed: false,
  });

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

  const requestedUserId = user.userId;
  await ensureUser(db, user);

  // Either owner revokes access, or collaborator removes themselves.
  // Accept the raw session ID too (invited accounts adopt a canonical row ID).
  const isSelf = targetUserId === user.userId || targetUserId === requestedUserId;
  if (doc.owner_id !== user.userId && !isSelf) {
    return c.json({ error: 'Forbidden' }, 403);
  }

  const shareUserId = targetUserId === requestedUserId ? user.userId : targetUserId;

  await db
    .prepare(`DELETE FROM document_shares WHERE doc_id = ? AND user_id = ?`)
    .bind(docId, shareUserId)
    .run();

  await pushInboxEvent(c.env, shareUserId, {
    type: 'share_update',
    docId,
    role: null,
    removed: true,
  });

  return c.json({ ok: true });
});

// ─── GET /api/documents/access-requests/pending  — owner notification inbox ──
docs.get('/access-requests/pending', async (c) => {
  const user = getUser(c);
  const db: D1Database = (c.env as any).DB;
  if (!db) return c.json({ error: 'Database not configured' }, 503);

  await ensureUser(db, user);

  try {
    const { results } = await db
      .prepare(
        `SELECT r.id, r.doc_id, r.user_id, r.requested_role, r.status, r.created_at,
                d.title AS doc_title,
                u.name AS user_name, u.email AS user_email, u.avatar AS user_avatar
           FROM access_requests r
           JOIN documents d ON d.id = r.doc_id
           LEFT JOIN users u ON u.id = r.user_id
          WHERE d.owner_id = ? AND r.status = 'pending'
          ORDER BY r.created_at DESC
          LIMIT 50`
      )
      .bind(user.userId)
      .all<any>();

    return c.json({ requests: results || [] });
  } catch {
    // access_requests table not migrated yet
    return c.json({ requests: [] });
  }
});

// ─── POST /api/documents/:id/access-requests  — request collaboration access ──
docs.post('/:id/access-requests', async (c) => {
  const user = getUser(c);
  const db: D1Database = (c.env as any).DB;
  const docId = c.req.param('id');
  if (!db) return c.json({ error: 'Database not configured' }, 503);
  if (user.provider === 'guest' || !user.email) {
    return c.json({ error: 'Sign in to request access' }, 401);
  }

  const doc = await db
    .prepare(`SELECT id, owner_id, title, is_public FROM documents WHERE id = ?`)
    .bind(docId)
    .first<any>();
  if (!doc) return c.json({ error: 'Document not found' }, 404);

  await ensureUser(db, user);

  if (doc.owner_id === user.userId) {
    return c.json({ error: 'You already own this document' }, 400);
  }

  const existingShare = await db
    .prepare(`SELECT role FROM document_shares WHERE doc_id = ? AND user_id = ?`)
    .bind(docId, user.userId)
    .first<any>();
  if (existingShare) {
    return c.json({ error: 'You already have access to this document', role: existingShare.role }, 400);
  }

  const body = await c.req.json().catch(() => ({}));
  const role = body?.role === 'viewer' ? 'viewer' : 'editor';

  const existingRequest = await getAccessRequest(db, docId, user.userId);
  const requestId = existingRequest?.id || crypto.randomUUID();

  try {
    await db
      .prepare(
        `INSERT INTO access_requests (id, doc_id, user_id, requested_role, status, created_at, updated_at)
         VALUES (?, ?, ?, ?, 'pending', unixepoch(), unixepoch())
         ON CONFLICT(doc_id, user_id) DO UPDATE SET
           requested_role = excluded.requested_role,
           status = 'pending',
           updated_at = unixepoch()`
      )
      .bind(requestId, docId, user.userId, role)
      .run();
  } catch (err) {
    return c.json({ error: 'Access requests are not available yet' }, 503);
  }

  // Push to the owner's inbox right away so the bell/badge updates live.
  const requester = await db
    .prepare(`SELECT name, email, avatar FROM users WHERE id = ?`)
    .bind(user.userId)
    .first<any>()
    .catch(() => null);

  await pushInboxEvent(c.env, doc.owner_id, {
    type: 'access_request',
    request: {
      id: requestId,
      doc_id: docId,
      doc_title: doc.title || 'Untitled',
      user_id: user.userId,
      user_name: requester?.name || user.name,
      user_email: requester?.email || user.email,
      user_avatar: requester?.avatar || user.avatar || '',
      requested_role: role,
      status: 'pending',
      created_at: Math.floor(Date.now() / 1000),
    },
  });

  return c.json({ ok: true, request: { id: requestId, doc_id: docId, requested_role: role, status: 'pending' } }, 201);
});

// ─── POST /api/documents/:id/access-requests/:requestId/approve  — owner only ─
docs.post('/:id/access-requests/:requestId/approve', async (c) => {
  const user = getUser(c);
  const db: D1Database = (c.env as any).DB;
  const docId = c.req.param('id');
  const requestId = c.req.param('requestId');
  if (!db) return c.json({ error: 'Database not configured' }, 503);

  const doc = await db
    .prepare(`SELECT id, owner_id, title FROM documents WHERE id = ?`)
    .bind(docId)
    .first<any>();
  if (!doc) return c.json({ error: 'Document not found' }, 404);
  await ensureUser(db, user);
  if (doc.owner_id !== user.userId) {
    return c.json({ error: 'Only the document owner can approve requests' }, 403);
  }

  const request = await db
    .prepare(`SELECT id, user_id, requested_role FROM access_requests WHERE id = ? AND doc_id = ?`)
    .bind(requestId, docId)
    .first<any>();
  if (!request) return c.json({ error: 'Access request not found' }, 404);

  const body = await c.req.json().catch(() => ({}));
  const role = body?.role === 'viewer' || body?.role === 'editor'
    ? body.role
    : (request.requested_role === 'viewer' ? 'viewer' : 'editor');

  await db
    .prepare(
      `INSERT INTO document_shares (id, doc_id, user_id, role, created_at)
       VALUES (?, ?, ?, ?, unixepoch())
       ON CONFLICT(doc_id, user_id) DO UPDATE SET role = excluded.role`
    )
    .bind(crypto.randomUUID(), docId, request.user_id, role)
    .run();

  await db
    .prepare(`UPDATE access_requests SET status = 'approved', updated_at = unixepoch() WHERE id = ?`)
    .bind(requestId)
    .run();

  // The requester gets the document instantly; other owner tabs drop the item.
  await pushInboxEvent(c.env, request.user_id, {
    type: 'access_request_update',
    status: 'approved',
    requestId,
    docId,
    docTitle: doc.title || 'Untitled',
    role,
  });
  await pushInboxEvent(c.env, doc.owner_id, {
    type: 'access_request_resolved',
    status: 'approved',
    requestId,
    docId,
    role,
  });

  return c.json({ ok: true, role, userId: request.user_id });
});

// ─── POST /api/documents/:id/access-requests/:requestId/decline  — owner only ─
docs.post('/:id/access-requests/:requestId/decline', async (c) => {
  const user = getUser(c);
  const db: D1Database = (c.env as any).DB;
  const docId = c.req.param('id');
  const requestId = c.req.param('requestId');
  if (!db) return c.json({ error: 'Database not configured' }, 503);

  const doc = await db
    .prepare(`SELECT id, owner_id, title FROM documents WHERE id = ?`)
    .bind(docId)
    .first<any>();
  if (!doc) return c.json({ error: 'Document not found' }, 404);
  await ensureUser(db, user);
  if (doc.owner_id !== user.userId) {
    return c.json({ error: 'Only the document owner can decline requests' }, 403);
  }

  const request = await db
    .prepare(`SELECT user_id FROM access_requests WHERE id = ? AND doc_id = ?`)
    .bind(requestId, docId)
    .first<any>();

  await db
    .prepare(`UPDATE access_requests SET status = 'declined', updated_at = unixepoch() WHERE id = ? AND doc_id = ?`)
    .bind(requestId, docId)
    .run();

  if (request?.user_id) {
    await pushInboxEvent(c.env, request.user_id, {
      type: 'access_request_update',
      status: 'declined',
      requestId,
      docId,
      docTitle: doc.title || 'Untitled',
      role: null,
    });
  }
  await pushInboxEvent(c.env, doc.owner_id, {
    type: 'access_request_resolved',
    status: 'declined',
    requestId,
    docId,
    role: null,
  });

  return c.json({ ok: true });
});

// ─── GET /api/documents/:id/comments  — List comments for a document ──────────
docs.get('/:id/comments', async (c) => {
  const user = getUser(c);
  const db: D1Database = (c.env as any).DB;
  const docId = c.req.param('id');
  if (!db) return c.json({ error: 'Database not configured' }, 503);

  const doc = await db
    .prepare('SELECT id, owner_id, is_public FROM documents WHERE id = ?')
    .bind(docId)
    .first<any>();
  if (!doc) return c.json({ error: 'Document not found' }, 404);

  const role = await resolveRole(db, doc as DocRow, user.userId);
  if (!role) return c.json({ error: 'Forbidden' }, 403);

  const commentRows = await db
    .prepare(`
      SELECT c.id, c.doc_id, c.user_id, c.selected_text, c.rel_from, c.rel_to, c.status, c.created_at, c.updated_at,
             u.name as user_name, u.avatar as user_avatar, u.email as user_email
      FROM document_comments c
      LEFT JOIN users u ON c.user_id = u.id
      WHERE c.doc_id = ?
      ORDER BY c.created_at ASC
    `)
    .bind(docId)
    .all<any>();

  const comments = commentRows.results || [];
  if (comments.length === 0) {
    return c.json({ comments: [] });
  }

  const commentIds = comments.map(c => c.id);
  const placeholders = commentIds.map(() => '?').join(',');
  const msgRows = await db
    .prepare(`
      SELECT m.id, m.comment_id, m.user_id, m.content, m.created_at,
             u.name as user_name, u.avatar as user_avatar, u.email as user_email
      FROM comment_messages m
      LEFT JOIN users u ON m.user_id = u.id
      WHERE m.comment_id IN (${placeholders})
      ORDER BY m.created_at ASC
    `)
    .bind(...commentIds)
    .all<any>();

  const msgMap = new Map<string, any[]>();
  for (const m of (msgRows.results || [])) {
    if (!msgMap.has(m.comment_id)) msgMap.set(m.comment_id, []);
    msgMap.get(m.comment_id)!.push({
      ...m,
      commentId: m.comment_id,
      userId: m.user_id,
      userName: m.user_name,
      userAvatar: m.user_avatar,
      createdAt: m.created_at,
    });
  }

  const result = comments.map(c => ({
    ...c,
    selectedText: c.selected_text,
    relFrom: c.rel_from,
    relTo: c.rel_to,
    userId: c.user_id,
    userName: c.user_name,
    userAvatar: c.user_avatar,
    createdAt: c.created_at,
    updatedAt: c.updated_at,
    messages: msgMap.get(c.id) || [],
  }));

  return c.json({ comments: result });
});

// ─── GET /api/documents/:id/suggestions  — List suggestions for a document ─────
docs.get('/:id/suggestions', async (c) => {
  const user = getUser(c);
  const db: D1Database = (c.env as any).DB;
  const docId = c.req.param('id');
  if (!db) return c.json({ error: 'Database not configured' }, 503);

  const doc = await db
    .prepare('SELECT id, owner_id, is_public FROM documents WHERE id = ?')
    .bind(docId)
    .first<any>();
  if (!doc) return c.json({ error: 'Document not found' }, 404);

  const role = await resolveRole(db, doc as DocRow, user.userId);
  if (!role) return c.json({ error: 'Forbidden' }, 403);

  const rows = await db
    .prepare(`
      SELECT s.id, s.doc_id, s.user_id, s.user_name, s.user_avatar,
             s.original_text, s.suggested_text, s.rel_from, s.rel_to,
             s.description, s.status, s.reviewed_by, s.reviewed_at,
             s.created_at, s.updated_at,
             u.name as creator_name, u.email as creator_email, u.avatar as creator_avatar,
             reviewer.name as reviewer_name
      FROM document_suggestions s
      LEFT JOIN users u ON s.user_id = u.id
      LEFT JOIN users reviewer ON s.reviewed_by = reviewer.id
      WHERE s.doc_id = ?
      ORDER BY s.created_at ASC
    `)
    .bind(docId)
    .all<any>();

  const suggestions = (rows.results || []).map((s: any) => ({
    id: s.id,
    docId: s.doc_id,
    userId: s.user_id,
    userName: s.creator_name || s.user_name || 'Anonymous',
    userEmail: s.creator_email || null,
    userAvatar: s.creator_avatar || s.user_avatar || '',
    originalText: s.original_text,
    suggestedText: s.suggested_text,
    relFrom: s.rel_from,
    relTo: s.rel_to,
    description: s.description,
    status: s.status,
    reviewedBy: s.reviewed_by,
    reviewerName: s.reviewer_name || null,
    reviewedAt: s.reviewed_at,
    createdAt: s.created_at,
    updatedAt: s.updated_at,
  }));

  return c.json({ suggestions });
});

// ─── GET /api/documents/:id/ws  — Real-time collaboration WebSocket ───────────
docs.get('/:id/ws', async (c) => {
  const user = getUser(c);
  const db: D1Database = (c.env as any).DB;
  const docId = c.req.param('id');
  if (!db) return c.json({ error: 'Database not configured' }, 503);

  const doc = await db
    .prepare('SELECT id, owner_id, is_public FROM documents WHERE id = ?')
    .bind(docId)
    .first<any>();

  if (!doc) return c.json({ error: 'Document not found' }, 404);

  await ensureUser(db, user);

  const role = await resolveRole(db, doc as DocRow, user.userId);
  if (!role) {
    return c.json({ error: 'Forbidden' }, 403);
  }

  const doNamespace = (c.env as any).DOCUMENT_ROOM;
  if (!doNamespace) return c.json({ error: 'Durable Object not configured' }, 503);

  const doId = doNamespace.idFromName(docId);
  const stub = doNamespace.get(doId);
  return stub.fetch(c.req.raw);
});

export { docs as documentRoutes };
