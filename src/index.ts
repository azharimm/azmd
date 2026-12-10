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
import { APPLE_TOUCH_ICON_PNG_BASE64 } from './generated/appleTouchIcon.js';
import { FAVICON_ICO_BASE64 } from './generated/faviconIco.js';
// @ts-ignore
import collabBundle from '../public/collab.bundle.js' with { type: 'text' };

export { DocumentRoomDO, UserInboxDO };

export const app = new Hono();

// ─── Baseline security headers ───────────────────────────────────────────────
const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' https://unpkg.com https://cdn.jsdelivr.net https://tanggap-ai-sandbox.azhari-marzan.workers.dev",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' data: https://fonts.gstatic.com",
  "img-src 'self' data: blob: https:",
  "media-src 'self' data: blob: https:",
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
  // The embedded Tanggap widget uses Web Speech API / microphone on this origin.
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
const LOGO_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64" fill="none">
  <rect width="64" height="64" rx="14.08" fill="#10B981"/>
  <g fill="none" stroke="#FFFFFF" stroke-linecap="round" stroke-linejoin="round">
    <path d="M20.9 14.1V49.9" stroke-width="6.2"/>
    <path d="M37.3 14.1V49.9" stroke-width="6.2"/>
    <path d="M11.3 24.9H47.35" stroke-width="5.95"/>
    <path d="M11.3 38.8H50.5" stroke-width="5.95"/>
    <path d="M47.35 24.9A5.35 5.35 0 1 0 42.5 17.29" stroke-width="5.5"/>
  </g>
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
  <g transform="translate(80, 78) scale(1.15)">
    <rect width="64" height="64" rx="14.08" fill="#10B981"/>
    <g fill="none" stroke="#FFFFFF" stroke-linecap="round" stroke-linejoin="round">
      <path d="M20.9 14.1V49.9" stroke-width="6.2"/>
      <path d="M37.3 14.1V49.9" stroke-width="6.2"/>
      <path d="M11.3 24.9H47.35" stroke-width="5.95"/>
      <path d="M11.3 38.8H50.5" stroke-width="5.95"/>
      <path d="M47.35 24.9A5.35 5.35 0 1 0 42.5 17.29" stroke-width="5.5"/>
    </g>
    <g transform="translate(78.468 50)">
      <path d="M0.532 0 12.709 -36H22.663L34.84 0H26.674L24.258 -7.345H11.066L8.65 0ZM13.144 -13.868H22.18L17.686 -27.737Z" fill="#F1F5F9"/>
      <path transform="translate(33.922 0)" d="M0.532 0V-5.799L13.53 -20.102H1.16V-26.384H23.195V-20.585L10.583 -6.282H23.243V0Z" fill="#F1F5F9"/>
      <path transform="translate(55.667 0)" d="M3.189 0V-36H10.438L22.18 -20.392L33.632 -36H40.881V0H33.391V-23.195L22.518 -9.181H21.552L10.679 -23.726V0Z" fill="#34D399"/>
      <path transform="translate(98.287 0)" d="M3.189 0V-36H14.932Q20.779 -36 25.079 -33.681Q29.38 -31.361 31.748 -27.302Q34.115 -23.243 34.115 -18.024Q34.115 -12.805 31.748 -8.722Q29.38 -4.639 25.079 -2.319Q20.779 0 14.932 0ZM10.679 -6.523H15.125Q18.652 -6.523 21.213 -7.949Q23.774 -9.374 25.2 -11.96Q26.626 -14.545 26.626 -18.024Q26.626 -21.552 25.2 -24.113Q23.774 -26.674 21.213 -28.075Q18.652 -29.477 15.125 -29.477H10.679Z" fill="#34D399"/>
    </g>
  </g>
  <text x="80" y="300" font-family="Plus Jakarta Sans, Inter, Arial, sans-serif" font-size="66" font-weight="800" fill="#f8fafc">Real-time Markdown</text>
  <text x="80" y="382" font-family="Plus Jakarta Sans, Inter, Arial, sans-serif" font-size="66" font-weight="800" fill="#34d399">collaboration.</text>
  <text x="80" y="462" font-family="Inter, Arial, sans-serif" font-size="26" fill="#94a3b8">Live editing · Git-style suggestions · Comments · Version history · Export</text>
  <rect x="80" y="520" width="1040" height="1" fill="#1e293b"/>
  <text x="80" y="566" font-family="Inter, Arial, sans-serif" font-size="22" fill="#64748b">marksync.my.id</text>
</svg>`;

const OG_IMAGE_PNG = Uint8Array.from(atob(OG_IMAGE_PNG_BASE64), (ch) => ch.charCodeAt(0));
const APPLE_TOUCH_ICON_PNG = Uint8Array.from(atob(APPLE_TOUCH_ICON_PNG_BASE64), (ch) => ch.charCodeAt(0));
const FAVICON_ICO = Uint8Array.from(atob(FAVICON_ICO_BASE64), (ch) => ch.charCodeAt(0));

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

app.get('/azmd-logo.svg', (c) => {
  return c.body(LOGO_SVG, 200, {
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
  return c.body(FAVICON_ICO, 200, {
    'Content-Type': 'image/x-icon',
    'Cache-Control': 'public, max-age=86400',
  });
});

app.get('/apple-touch-icon.png', (c) => {
  return c.body(APPLE_TOUCH_ICON_PNG, 200, {
    'Content-Type': 'image/png',
    'Cache-Control': 'public, max-age=86400',
  });
});

app.get('/apple-touch-icon-precomposed.png', (c) => {
  return c.body(APPLE_TOUCH_ICON_PNG, 200, {
    'Content-Type': 'image/png',
    'Cache-Control': 'public, max-age=86400',
  });
});

// Search Engine Optimization & Crawling endpoints
const ROBOTS_TXT = `User-agent: *
Allow: /
Allow: /terms
Allow: /privacy
Disallow: /app
Disallow: /api/
Disallow: /auth/

Sitemap: https://marksync.my.id/sitemap.xml
`;

app.get('/robots.txt', (c) => {
  return c.text(ROBOTS_TXT, 200, {
    'Content-Type': 'text/plain; charset=utf-8',
    'Cache-Control': 'public, max-age=86400',
  });
});

const SITEMAP_XML = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>https://marksync.my.id/</loc>
    <lastmod>2026-11-30</lastmod>
    <changefreq>weekly</changefreq>
    <priority>1.0</priority>
  </url>
  <url>
    <loc>https://marksync.my.id/terms</loc>
    <lastmod>2026-11-26</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.5</priority>
  </url>
  <url>
    <loc>https://marksync.my.id/privacy</loc>
    <lastmod>2026-11-26</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.5</priority>
  </url>
</urlset>`;

app.get('/sitemap.xml', (c) => {
  return c.body(SITEMAP_XML, 200, {
    'Content-Type': 'application/xml; charset=utf-8',
    'Cache-Control': 'public, max-age=86400',
  });
});

// Health check endpoint
app.get('/api/health', (c) => {
  return c.json({
    status: 'ok',
    name: 'AzMD',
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
