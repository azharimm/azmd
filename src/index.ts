import { Hono } from 'hono';
import { authRoutes } from './routes/auth.js';
import { documentRoutes } from './routes/documents.js';
import { notificationRoutes } from './routes/notifications.js';
import { getSession, type UserSession } from './utils/auth.js';
import { ensureUser } from './utils/user.js';
import { renderLandingHtml } from './templates/landingHtml.js';
import { renderAppHtml } from './templates/appHtml.js';
import { DocumentRoomDO } from './durable-objects/DocumentRoomDO.js';
import { UserInboxDO } from './durable-objects/UserInboxDO.js';
// @ts-ignore
import collabBundle from '../public/collab.bundle.js' with { type: 'text' };

export { DocumentRoomDO, UserInboxDO };

export const app = new Hono();

app.get('/assets/collab.bundle.js', (c) => {
  return c.body(collabBundle, 200, {
    'Content-Type': 'application/javascript; charset=utf-8',
    'Cache-Control': 'public, max-age=31536000, immutable',
  });
});

// Static Logo SVG endpoint
const LOGO_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" width="48" height="48" fill="none">
  <defs>
    <linearGradient id="marksync-grad-primary" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#10b981" />
      <stop offset="50%" stop-color="#059669" />
      <stop offset="100%" stop-color="#047857" />
    </linearGradient>
    <linearGradient id="marksync-grad-accent" x1="0%" y1="100%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#34d399" />
      <stop offset="100%" stop-color="#38bdf8" />
    </linearGradient>
    <filter id="marksync-shadow" x="-10%" y="-10%" width="130%" height="130%">
      <feDropShadow dx="0" dy="2" stdDeviation="3" flood-color="#059669" flood-opacity="0.25" />
    </filter>
  </defs>
  <rect x="2" y="2" width="44" height="44" rx="12" fill="url(#marksync-grad-primary)" filter="url(#marksync-shadow)" />
  <rect x="2.75" y="2.75" width="42.5" height="42.5" rx="11.25" stroke="#34d399" stroke-width="1.5" stroke-opacity="0.3" fill="none" />
  <path d="M12 14C12 12.8954 12.8954 12 14 12H30L36 18V34C36 35.1046 35.1046 36 34 36H14C12.8954 36 12 35.1046 12 34V14Z" fill="#064e3b" fill-opacity="0.45" />
  <path d="M15 32V20L20.5 25.5L24 22L27.5 25.5L33 20V32" stroke="#ffffff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" />
  <circle cx="24" cy="14" r="2.75" fill="url(#marksync-grad-accent)" stroke="#ffffff" stroke-width="1.5" />
  <path d="M21 34H27M27 34L25 32M27 34L25 36" stroke="url(#marksync-grad-accent)" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" />
</svg>`;

app.get('/marksync-logo.svg', (c) => {
  return c.body(LOGO_SVG, 200, {
    'Content-Type': 'image/svg+xml',
    'Cache-Control': 'public, max-age=86400',
  });
});

app.get('/logo.svg', (c) => {
  return c.body(LOGO_SVG, 200, {
    'Content-Type': 'image/svg+xml',
    'Cache-Control': 'public, max-age=86400',
  });
});

app.get('/favicon.ico', (c) => {
  return c.body(LOGO_SVG, 200, {
    'Content-Type': 'image/svg+xml',
    'Cache-Control': 'public, max-age=86400',
  });
});

// Health check endpoint
app.get('/api/health', (c) => {
  return c.json({
    status: 'ok',
    name: 'MarkSync.md',
    phase: 'Phase 3: Real-time Engine (Durable Objects + Yjs + Presence & Multi-cursor)',
    version: '3.0.0',
    timestamp: new Date().toISOString(),
  });
});

// Authentication routes
app.route('/auth', authRoutes);

// Document CRUD API (auth guarded inside the router)
app.route('/api/documents', documentRoutes);

// Per-user realtime inbox (access requests, approvals, role changes)
app.route('/api/notifications', notificationRoutes);

// Helper to check document access metadata
async function getDocInfo(c: any, docId: string | undefined) {
  if (!docId) return null;
  const db = (c.env as any)?.DB;
  if (!db) return null;
  try {
    return (await db
      .prepare(
        `SELECT d.id, d.is_public, d.title, d.owner_id, u.name AS owner_name
           FROM documents d
           LEFT JOIN users u ON u.id = d.owner_id
          WHERE d.id = ?`
      )
      .bind(docId)
      .first()) as any;
  } catch (e) {}
  return null;
}

// Landing Page
app.get('/', async (c) => {
  const user = await getSession(c);
  const docId = c.req.query('doc');

  if (docId) {
    if (user) {
      return c.redirect('/app?doc=' + encodeURIComponent(docId));
    }
    const docInfo = await getDocInfo(c, docId);
    if (docInfo) {
      // Public documents open straight into the read-only visitor view.
      if (Boolean(docInfo.is_public)) {
        const guestUser: UserSession = {
          userId: 'usr_guest_' + crypto.randomUUID().slice(0, 8),
          name: 'Guest',
          email: '',
          avatar: '',
          provider: 'guest',
        };
        return c.html(renderAppHtml(guestUser, { isPublicVisitor: true, targetDocId: docId }));
      }
      // Private document: let /app render the "no access" state with a request form.
      return c.redirect('/app?doc=' + encodeURIComponent(docId));
    }
  }

  return c.html(renderLandingHtml(user));
});

// Workspace Studio
app.get('/app', async (c) => {
  const user = await getSession(c);
  const docId = c.req.query('doc');

  if (!user) {
    if (docId) {
      const docInfo = await getDocInfo(c, docId);
      if (docInfo) {
        const guestUser: UserSession = {
          userId: 'usr_guest_' + crypto.randomUUID().slice(0, 8),
          name: 'Guest',
          email: '',
          avatar: '',
          provider: 'guest',
        };
        if (Boolean(docInfo.is_public)) {
          return c.html(renderAppHtml(guestUser, { isPublicVisitor: true, targetDocId: docId }));
        }
        return c.html(
          renderAppHtml(guestUser, {
            isPublicVisitor: true,
            targetDocId: docId,
            noAccess: {
              docId,
              title: docInfo.title || 'Private document',
              ownerName: docInfo.owner_name || '',
            },
          })
        );
      }
    }
    return c.redirect(docId ? `/?login=required&doc=${encodeURIComponent(docId)}` : '/?login=required');
  }

  if (user && (c.env as any)?.DB && user.email) {
    await ensureUser((c.env as any).DB, user);
  }

  return c.html(renderAppHtml(user));
});

const port = parseInt(typeof process !== 'undefined' ? process.env?.PORT || '3001' : '3001', 10);

export default {
  port,
  fetch(req: Request, env: any, ctx: any) {
    return app.fetch(req, env, ctx);
  },
};
