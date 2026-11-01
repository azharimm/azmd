import { Hono } from 'hono';
import { getSession } from '../utils/auth.js';
import { ensureUser } from '../utils/user.js';
import type { D1Database } from '@cloudflare/workers-types';

type Env = { DB: D1Database; USER_INBOX: any };

const notifications = new Hono<{ Bindings: Env }>();

// ─── GET /api/notifications/ws — per-user realtime inbox ──────────────────────
notifications.get('/ws', async (c) => {
  const user = await getSession(c);
  if (!user || user.provider === 'guest' || !user.userId) {
    return c.json({ error: 'Unauthorized' }, 401);
  }

  const db: D1Database = (c.env as any).DB;
  if (db && user.email) {
    await ensureUser(db, user);
  }

  const namespace = (c.env as any).USER_INBOX;
  if (!namespace) {
    return c.json({ error: 'Notifications not configured' }, 503);
  }

  const stub = namespace.get(namespace.idFromName(String(user.userId)));
  return stub.fetch(c.req.raw);
});

export { notifications as notificationRoutes };
