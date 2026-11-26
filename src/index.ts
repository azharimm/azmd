import { Hono } from 'hono';
import { authRoutes } from './routes/auth.js';
import { documentRoutes } from './routes/documents.js';
import { notificationRoutes } from './routes/notifications.js';
import { getSession, type UserSession } from './utils/auth.js';
import { ensureUser } from './utils/user.js';
import { renderLandingHtml } from './templates/landingHtml.js';
import { renderLegalHtml } from './templates/legalHtml.js';
import { renderAppHtml } from './templates/appHtml.js';
import { DocumentRoomDO } from './durable-objects/DocumentRoomDO.js';
import { UserInboxDO } from './durable-objects/UserInboxDO.js';
import { TAILWIND_CSS, TAILWIND_CSS_VERSION } from './generated/tailwindCss.js';
import { OG_IMAGE_PNG_BASE64 } from './generated/ogImage.js';
// @ts-ignore
import collabBundle from '../public/collab.bundle.js' with { type: 'text' };

export { DocumentRoomDO, UserInboxDO };

export const app = new Hono();

// ─── Baseline security headers ───────────────────────────────────────────────
const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' https://unpkg.com https://cdn.jsdelivr.net https://tanggapi.my.id",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' data: https://fonts.gstatic.com",
  "img-src 'self' data: blob: https:",
  "connect-src 'self' https: wss: ws:",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self' https://accounts.google.com",
  "object-src 'none'",
].join('; ');

app.use('*', async (c, next) => {
  await next();
  c.header('X-Content-Type-Options', 'nosniff');
  c.header('X-Frame-Options', 'DENY');
  c.header('Referrer-Policy', 'strict-origin-when-cross-origin');
  // The embedded Tanggap voice widget uses the Web Speech API on this origin.
  // microphone=() blocks it at the policy stage, before the browser can prompt.
  c.header('Permissions-Policy', 'camera=(), microphone=(self), geolocation=()');
  c.header('Content-Security-Policy', CONTENT_SECURITY_POLICY);
  if (c.req.url.startsWith('https://')) {
    c.header('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }
});

// ─── Best-effort rate limiting (per isolate) ─────────────────────────────────
type RateBucket = { count: number; resetAt: number };
const rateBuckets = new Map<string, RateBucket>();

function clientIp(c: any): string {
  return (
    c.req.header('CF-Connecting-IP') ||
    (c.req.header('x-forwarded-for') || '').split(',')[0].trim() ||
    'local'
  );
}

function checkRateLimit(c: any, prefix: string, limit: number, windowMs: number): { allowed: boolean; retryAfter: number } {
  const key = `${prefix}:${clientIp(c)}`;
  const now = Date.now();
  let bucket = rateBuckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    bucket = { count: 0, resetAt: now + windowMs };
    rateBuckets.set(key, bucket);
  }
  if (bucket.count >= limit) {
    return { allowed: false, retryAfter: Math.max(1, Math.ceil((bucket.resetAt - now) / 1000)) };
  }
  bucket.count += 1;
  if (rateBuckets.size > 5000) {
    for (const [bucketKey, value] of rateBuckets) {
      if (value.resetAt <= now) rateBuckets.delete(bucketKey);
    }
  }
  return { allowed: true, retryAfter: 0 };
}

app.use('/auth/*', async (c, next) => {
  const limit = checkRateLimit(c, 'auth', 60, 60_000);
  if (!limit.allowed) {
    c.header('Retry-After', String(limit.retryAfter));
    return c.json({ error: 'Too many requests. Please try again shortly.' }, 429);
  }
  await next();
});

app.use('/api/*', async (c, next) => {
  const limit = checkRateLimit(c, 'api', 300, 60_000);
  if (!limit.allowed) {
    c.header('Retry-After', String(limit.retryAfter));
    return c.json({ error: 'Too many requests. Please slow down.' }, 429);
  }
  await next();
});

app.get('/assets/collab.bundle.js', (c) => {
  return c.body(collabBundle, 200, {
    'Content-Type': 'application/javascript; charset=utf-8',
    'Cache-Control': 'public, max-age=31536000, immutable',
  });
});

// Static, build-time compiled Tailwind stylesheet (replaces the Play CDN at runtime)
app.get('/tailwind.css', (c) => {
  return c.body(TAILWIND_CSS, 200, {
    'Content-Type': 'text/css; charset=utf-8',
    'Cache-Control': 'public, max-age=31536000, immutable',
    ETag: `"tw-${TAILWIND_CSS_VERSION}"`,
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

const OG_IMAGE_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#020617"/>
      <stop offset="55%" stop-color="#052e2b"/>
      <stop offset="100%" stop-color="#0f172a"/>
    </linearGradient>
    <linearGradient id="brand" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#34d399"/>
      <stop offset="100%" stop-color="#059669"/>
    </linearGradient>
  </defs>
  <rect width="1200" height="630" fill="url(#bg)"/>
  <circle cx="1050" cy="110" r="220" fill="#10b981" fill-opacity="0.12"/>
  <circle cx="140" cy="560" r="180" fill="#38bdf8" fill-opacity="0.08"/>
  <rect x="80" y="78" width="64" height="64" rx="16" fill="url(#brand)"/>
  <path d="M104 92v36M94 100l10 8 10-8M94 120l10-8 10 8" stroke="#ffffff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
  <text x="164" y="124" font-family="Plus Jakarta Sans, Inter, Arial, sans-serif" font-size="40" font-weight="800" fill="#f8fafc">MarkSync</text>
  <text x="80" y="300" font-family="Plus Jakarta Sans, Inter, Arial, sans-serif" font-size="66" font-weight="800" fill="#f8fafc">Real-time Markdown</text>
  <text x="80" y="382" font-family="Plus Jakarta Sans, Inter, Arial, sans-serif" font-size="66" font-weight="800" fill="#34d399">collaboration.</text>
  <text x="80" y="462" font-family="Inter, Arial, sans-serif" font-size="26" fill="#94a3b8">Live editing · Git-style suggestions · Comments · Version history · Export</text>
  <rect x="80" y="520" width="1040" height="1" fill="#1e293b"/>
  <text x="80" y="566" font-family="Inter, Arial, sans-serif" font-size="22" fill="#64748b">marksync.my.id</text>
</svg>`;

const OG_IMAGE_PNG = Uint8Array.from(atob(OG_IMAGE_PNG_BASE64), (ch) => ch.charCodeAt(0));

app.get('/og-image.png', (c) => {
  return c.body(OG_IMAGE_PNG, 200, {
    'Content-Type': 'image/png',
    'Cache-Control': 'public, max-age=86400',
  });
});

app.get('/og-image.svg', (c) => {
  return c.body(OG_IMAGE_SVG, 200, {
    'Content-Type': 'image/svg+xml',
    'Cache-Control': 'public, max-age=86400',
  });
});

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

// Legal Pages (Privacy Policy & Terms of Service)
app.get('/privacy', async (c) => {
  const user = await getSession(c);
  return c.html(renderLegalHtml('privacy', user));
});
app.get('/privacy-policy', (c) => c.redirect('/privacy', 301));

app.get('/terms', async (c) => {
  const user = await getSession(c);
  return c.html(renderLegalHtml('terms', user));
});
app.get('/terms-of-service', (c) => c.redirect('/terms', 301));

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
