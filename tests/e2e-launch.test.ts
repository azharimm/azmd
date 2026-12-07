import { describe, expect, it, beforeEach } from 'bun:test';
import { Database } from 'bun:sqlite';
import fs from 'node:fs';
import { app } from '../src/index.js';
import { signSession, type UserSession } from '../src/utils/auth.js';

const SECRET = 'super-secret-test-key-32chars-ok!';

function createMockD1() {
  const sqlite = new Database(':memory:');
  sqlite.exec(fs.readFileSync('migrations/0001_initial.sql', 'utf8'));
  for (const file of [
    'migrations/0002_access_requests.sql',
    'migrations/0003_comments.sql',
    'migrations/0004_suggestions.sql',
    'migrations/0005_versions.sql',
  ]) {
    if (fs.existsSync(file)) sqlite.exec(fs.readFileSync(file, 'utf8'));
  }

  return {
    prepare(sql: string) {
      let boundParams: any[] = [];
      const obj = {
        bind(...params: any[]) {
          boundParams = params;
          return obj;
        },
        async first<T = any>() {
          const stmt = sqlite.query(sql);
          return (stmt.get(...boundParams) as T) || null;
        },
        async all<T = any>() {
          const stmt = sqlite.query(sql);
          return { results: stmt.all(...boundParams) as T[] };
        },
        async run() {
          const stmt = sqlite.query(sql);
          stmt.run(...boundParams);
          return { success: true };
        },
      };
      return obj;
    },
  };
}

async function makeCookie(user: UserSession): Promise<string> {
  const token = await signSession(user, SECRET);
  return `marksync_session=${token}`;
}

describe('MarkSync Phase 5 Part 3 — Launch readiness (multi-account E2E, hardening, SEO)', () => {
  let mockD1: ReturnType<typeof createMockD1>;
  let env: any;

  const owner: UserSession = {
    userId: 'usr_e2e_owner',
    name: 'E2E Owner',
    email: 'e2e-owner@example.com',
    avatar: '',
    provider: 'google',
    exp: Math.floor(Date.now() / 1000) + 3600,
  };
  const editor: UserSession = {
    userId: 'usr_e2e_editor',
    name: 'E2E Editor',
    email: 'e2e-editor@example.com',
    avatar: '',
    provider: 'google',
    exp: Math.floor(Date.now() / 1000) + 3600,
  };
  const viewer: UserSession = {
    userId: 'usr_e2e_viewer',
    name: 'E2E Viewer',
    email: 'e2e-viewer@example.com',
    avatar: '',
    provider: 'google',
    exp: Math.floor(Date.now() / 1000) + 3600,
  };

  beforeEach(async () => {
    mockD1 = createMockD1();
    env = { DB: mockD1, SESSION_SECRET: SECRET };

    for (const user of [owner, editor, viewer]) {
      await mockD1
        .prepare('INSERT INTO users (id, email, name, avatar, provider) VALUES (?, ?, ?, ?, ?)')
        .bind(user.userId, user.email, user.name, user.avatar, user.provider)
        .run();
    }
  });

  it('runs the full owner/editor/viewer/public collaboration flow', async () => {
    const ownerCookie = await makeCookie(owner);
    const editorCookie = await makeCookie(editor);
    const viewerCookie = await makeCookie(viewer);

    // Owner creates a document
    const createRes = await app.request('/api/documents', {
      method: 'POST',
      headers: { Cookie: ownerCookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'Launch E2E', content: '# Launch E2E\n\nInitial content.' }),
    }, env);
    expect(createRes.status).toBe(201);
    const doc = await createRes.json() as any;

    // Invite editor and viewer
    const inviteEditor = await app.request(`/api/documents/${doc.id}/shares`, {
      method: 'POST',
      headers: { Cookie: ownerCookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: editor.email, role: 'editor' }),
    }, env);
    expect(inviteEditor.status).toBe(201);

    const inviteViewer = await app.request(`/api/documents/${doc.id}/shares`, {
      method: 'POST',
      headers: { Cookie: ownerCookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: viewer.email, role: 'viewer' }),
    }, env);
    expect(inviteViewer.status).toBe(201);

    // First access maps invited placeholders to canonical accounts
    const editorDoc = await app.request(`/api/documents/${doc.id}`, {
      headers: { Cookie: editorCookie },
    }, env);
    expect(editorDoc.status).toBe(200);
    expect((await editorDoc.json() as any).currentUserRole).toBe('editor');

    const viewerDoc = await app.request(`/api/documents/${doc.id}`, {
      headers: { Cookie: viewerCookie },
    }, env);
    expect(viewerDoc.status).toBe(200);
    expect((await viewerDoc.json() as any).currentUserRole).toBe('viewer');

    // Editor can update metadata, viewer cannot mutate the document
    const editorPatch = await app.request(`/api/documents/${doc.id}`, {
      method: 'PATCH',
      headers: { Cookie: editorCookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'Launch E2E (edited)' }),
    }, env);
    expect(editorPatch.status).toBe(200);

    const viewerPatch = await app.request(`/api/documents/${doc.id}`, {
      method: 'PATCH',
      headers: { Cookie: viewerCookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({ content: 'viewer should not write' }),
    }, env);
    expect(viewerPatch.status).toBe(403);

    // Editor can snapshot; viewer cannot. Only owner can restore.
    const editorVersion = await app.request(`/api/documents/${doc.id}/versions`, {
      method: 'POST',
      headers: { Cookie: editorCookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({ label: 'Editor checkpoint' }),
    }, env);
    expect(editorVersion.status).toBe(201);
    const editorVersionData = await editorVersion.json() as any;

    const viewerHistory = await app.request(`/api/documents/${doc.id}/versions`, {
      headers: { Cookie: viewerCookie },
    }, env);
    expect(viewerHistory.status).toBe(403);

    const editorRestore = await app.request(`/api/documents/${doc.id}/versions/${editorVersionData.version.id}/restore`, {
      method: 'POST',
      headers: { Cookie: editorCookie, 'Content-Type': 'application/json' },
    }, env);
    expect(editorRestore.status).toBe(403);

    const ownerRestore = await app.request(`/api/documents/${doc.id}/versions/${editorVersionData.version.id}/restore`, {
      method: 'POST',
      headers: { Cookie: ownerCookie, 'Content-Type': 'application/json' },
    }, env);
    expect(ownerRestore.status).toBe(200);

    // Public link: anonymous read works, anonymous history/mutation does not
    await app.request(`/api/documents/${doc.id}`, {
      method: 'PATCH',
      headers: { Cookie: ownerCookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({ is_public: true }),
    }, env);

    const publicDoc = await app.request(`/api/documents/${doc.id}`, {}, env);
    expect(publicDoc.status).toBe(200);
    expect((await publicDoc.json() as any).currentUserRole).toBe('viewer');

    const publicHistory = await app.request(`/api/documents/${doc.id}/versions`, {}, env);
    expect(publicHistory.status).toBe(403);

    const publicPatch = await app.request(`/api/documents/${doc.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ content: 'anonymous write' }),
    }, env);
    expect(publicPatch.status).toBe(401);
  });

  it('creates a welcome guide for first-run onboarding', async () => {
    const ownerCookie = await makeCookie(owner);
    const res = await app.request('/api/documents', {
      method: 'POST',
      headers: { Cookie: ownerCookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({ welcome: true }),
    }, env);

    expect(res.status).toBe(201);
    const doc = await res.json() as any;
    expect(doc.title).toBe('Welcome to MarkSync');
    expect(doc.content).toContain('## Three editing modes');
    expect(doc.content).toContain('## Version history and export');

    const versions = await app.request(`/api/documents/${doc.id}/versions`, {
      headers: { Cookie: ownerCookie },
    }, env);
    const list = await versions.json() as any;
    expect(list.versions.length).toBe(1);
    expect(list.versions[0].source).toBe('initial');
  });

  it('adds baseline security headers to HTML and API responses', async () => {
    const ownerCookie = await makeCookie(owner);

    const landing = await app.request('/', {}, env);
    expect(landing.status).toBe(200);
    expect(landing.headers.get('Content-Security-Policy')).toContain("default-src 'self'");
    expect(landing.headers.get('Content-Security-Policy')).toContain("frame-ancestors 'none'");
    expect(landing.headers.get('X-Content-Type-Options')).toBe('nosniff');
    expect(landing.headers.get('X-Frame-Options')).toBe('DENY');
    expect(landing.headers.get('Referrer-Policy')).toBe('strict-origin-when-cross-origin');

    const workspace = await app.request('/app', { headers: { Cookie: ownerCookie } }, env);
    expect(workspace.status).toBe(200);
    expect(workspace.headers.get('Content-Security-Policy')).toContain("script-src 'self'");
    expect(workspace.headers.get('X-Frame-Options')).toBe('DENY');

    const health = await app.request('/api/health', {}, env);
    expect(health.headers.get('X-Content-Type-Options')).toBe('nosniff');
  });

  it('serves landing SEO metadata and the OG image', async () => {
    const landing = await app.request('/', {}, env);
    const html = await landing.text();

    expect(html).toContain('name="description"');
    expect(html).toContain('property="og:title"');
    expect(html).toContain('property="og:image"');
    expect(html).toContain('name="twitter:card"');
    expect(html).toContain('rel="canonical"');
    expect(html).toContain('application/ld+json');

    // Canonical + social URLs must point at the production domain, not the workers.dev host.
    expect(html).toContain('<link rel="canonical" href="https://marksync.my.id/">');
    expect(html).toContain('<meta property="og:url" content="https://marksync.my.id/">');
    expect(html).toContain('content="https://marksync.my.id/og-image.png"');
    expect(html).toContain('"url":"https://marksync.my.id/"');
    expect(html).not.toContain('marksync-id.azhari-marzan.workers.dev');

    // Social platforms reject SVG previews, so og:image must be a 1200x630 PNG.
    expect(html).toContain('<meta property="og:image:type" content="image/png">');
    expect(html).not.toContain('og-image.svg');

    // No Tailwind Play CDN on the landing page; design system tokens/styles are bundled inline.
    expect(html).not.toContain('cdn.tailwindcss.com');
    expect(html).toContain('--brand-500:#10b981');

    const png = await app.request('/og-image.png', {}, env);
    expect(png.status).toBe(200);
    expect(png.headers.get('Content-Type')).toContain('image/png');
    const pngBytes = new Uint8Array(await png.arrayBuffer());
    expect(pngBytes.length).toBeGreaterThan(10_000);
    expect([...pngBytes.slice(0, 8)]).toEqual([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

    const css = await app.request('/tailwind.css', {}, env);
    expect(css.status).toBe(200);
    expect(css.headers.get('Content-Type')).toContain('text/css');
    expect(await css.text()).toContain('.bg-brand-500');

    const og = await app.request('/og-image.svg', {}, env);
    expect(og.status).toBe(200);
    expect(og.headers.get('Content-Type')).toContain('image/svg+xml');
    expect(await og.text()).toContain('Real-time Markdown');
  });

  it('throttles excessive auth requests with Retry-After', async () => {
    let sawRateLimit = false;
    let retryAfter = '';
    for (let i = 0; i < 80; i++) {
      const res = await app.request('/auth/me', {
        headers: { 'CF-Connecting-IP': '203.0.113.7' },
      }, env);
      if (res.status === 429) {
        sawRateLimit = true;
        retryAfter = res.headers.get('Retry-After') || '';
        break;
      }
    }
    expect(sawRateLimit).toBe(true);
    expect(Number(retryAfter)).toBeGreaterThan(0);
  });

  it('ships the connection banner and first-run onboarding hooks in the workspace HTML', async () => {
    const ownerCookie = await makeCookie(owner);
    const res = await app.request('/app', { headers: { Cookie: ownerCookie } }, env);
    const html = await res.text();

    expect(html).toContain('id="connection-banner"');
    expect(html).toContain('id="connection-banner-text"');
    expect(html).toContain('id="connection-banner-action"');
    expect(html).toContain('setConnectionBanner');
    expect(html).toContain('checkSessionStatus');
    expect(html).toContain('reportClientError');
    expect(html).toContain('createWelcomeDocIfFirstRun');
    expect(html).toContain("body: JSON.stringify({ welcome: true })");
  });
});
