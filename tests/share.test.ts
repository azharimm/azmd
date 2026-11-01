import { describe, expect, it, beforeEach } from 'bun:test';
import { Database } from 'bun:sqlite';
import fs from 'node:fs';
import { app } from '../src/index.js';
import { signSession, type UserSession } from '../src/utils/auth.js';

const SECRET = 'super-secret-test-key-32chars-ok!';

function createMockD1() {
  const sqlite = new Database(':memory:');
  const migration = fs.readFileSync('migrations/0001_initial.sql', 'utf8');
  sqlite.exec(migration);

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

describe('MarkSync Phase 4 Part 1 — Sharing & Access Control Suite', () => {
  let mockD1: ReturnType<typeof createMockD1>;
  let env: any;

  const owner: UserSession = {
    userId: 'usr_owner_123',
    name: 'Document Owner',
    email: 'owner@example.com',
    avatar: 'https://example.com/owner.png',
    provider: 'google',
    exp: Math.floor(Date.now() / 1000) + 3600,
  };

  const alice: UserSession = {
    userId: 'usr_alice_456',
    name: 'Alice Collaborator',
    email: 'alice@example.com',
    avatar: 'https://example.com/alice.png',
    provider: 'google',
    exp: Math.floor(Date.now() / 1000) + 3600,
  };

  const stranger: UserSession = {
    userId: 'usr_stranger_789',
    name: 'Random Stranger',
    email: 'stranger@example.com',
    avatar: '',
    provider: 'google',
    exp: Math.floor(Date.now() / 1000) + 3600,
  };

  beforeEach(async () => {
    mockD1 = createMockD1();
    env = {
      DB: mockD1,
      SESSION_SECRET: SECRET,
    };

    // Pre-seed owner and stranger into users table
    await mockD1
      .prepare('INSERT INTO users (id, email, name, avatar, provider) VALUES (?, ?, ?, ?, ?)')
      .bind(owner.userId, owner.email, owner.name, owner.avatar, owner.provider)
      .run();

    await mockD1
      .prepare('INSERT INTO users (id, email, name, avatar, provider) VALUES (?, ?, ?, ?, ?)')
      .bind(stranger.userId, stranger.email, stranger.name, stranger.avatar, stranger.provider)
      .run();
  });

  it('Owner creates a document and retrieves shares list with currentUserRole = owner', async () => {
    const ownerCookie = await makeCookie(owner);

    // Create document
    const createRes = await app.request('/api/documents', {
      method: 'POST',
      headers: {
        Cookie: ownerCookie,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ title: 'Shared Architecture' }),
    }, env);

    expect(createRes.status).toBe(201);
    const doc = await createRes.json() as any;
    expect(doc.id).toBeDefined();

    // GET /api/documents/:id/shares
    const sharesRes = await app.request(`/api/documents/${doc.id}/shares`, {
      headers: { Cookie: ownerCookie },
    }, env);

    expect(sharesRes.status).toBe(200);
    const sharesData = await sharesRes.json() as any;
    expect(sharesData.docId).toBe(doc.id);
    expect(sharesData.title).toBe('Shared Architecture');
    expect(sharesData.is_public).toBe(false);
    expect(sharesData.currentUserRole).toBe('owner');
    expect(sharesData.owner.email).toBe(owner.email);
    expect(sharesData.shares).toEqual([]);
  });

  it('Owner invites collaborator by email with role = viewer, creating placeholder user', async () => {
    const ownerCookie = await makeCookie(owner);

    // Create doc
    const createRes = await app.request('/api/documents', {
      method: 'POST',
      headers: { Cookie: ownerCookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'Design Specs' }),
    }, env);
    const doc = await createRes.json() as any;

    // POST /api/documents/:id/shares (invite alice as viewer)
    const inviteRes = await app.request(`/api/documents/${doc.id}/shares`, {
      method: 'POST',
      headers: { Cookie: ownerCookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'alice@example.com', role: 'viewer' }),
    }, env);

    expect(inviteRes.status).toBe(201);
    const inviteData = await inviteRes.json() as any;
    expect(inviteData.ok).toBe(true);
    expect(inviteData.share.email).toBe('alice@example.com');
    expect(inviteData.share.role).toBe('viewer');

    // Shares list should now have Alice
    const sharesRes = await app.request(`/api/documents/${doc.id}/shares`, {
      headers: { Cookie: ownerCookie },
    }, env);
    const sharesData = await sharesRes.json() as any;
    expect(sharesData.shares.length).toBe(1);
    expect(sharesData.shares[0].email).toBe('alice@example.com');
    expect(sharesData.shares[0].role).toBe('viewer');
  });

  it('Invited collaborator can access document with currentUserRole = viewer', async () => {
    const ownerCookie = await makeCookie(owner);

    // Create doc & invite alice
    const createRes = await app.request('/api/documents', {
      method: 'POST',
      headers: { Cookie: ownerCookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'Quarterly Review' }),
    }, env);
    const doc = await createRes.json() as any;

    await app.request(`/api/documents/${doc.id}/shares`, {
      method: 'POST',
      headers: { Cookie: ownerCookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: alice.email, role: 'viewer' }),
    }, env);

    // Now Alice logs in with her session
    const aliceCookie = await makeCookie(alice);
    const docRes = await app.request(`/api/documents/${doc.id}`, {
      headers: { Cookie: aliceCookie },
    }, env);

    expect(docRes.status).toBe(200);
    const docData = await docRes.json() as any;
    expect(docData.title).toBe('Quarterly Review');
    expect(docData.currentUserRole).toBe('viewer');

    // Alice checks shares endpoint
    const sharesRes = await app.request(`/api/documents/${doc.id}/shares`, {
      headers: { Cookie: aliceCookie },
    }, env);
    expect(sharesRes.status).toBe(200);
    const sharesData = await sharesRes.json() as any;
    expect(sharesData.currentUserRole).toBe('viewer');
  });

  it('Non-owner collaborator cannot invite other users or change visibility (403)', async () => {
    const ownerCookie = await makeCookie(owner);

    const createRes = await app.request('/api/documents', {
      method: 'POST',
      headers: { Cookie: ownerCookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'Confidential Roadmap' }),
    }, env);
    const doc = await createRes.json() as any;

    // Invite Alice
    await app.request(`/api/documents/${doc.id}/shares`, {
      method: 'POST',
      headers: { Cookie: ownerCookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: alice.email, role: 'editor' }),
    }, env);

    const aliceCookie = await makeCookie(alice);

    // Alice tries to invite someone else
    const rogueInviteRes = await app.request(`/api/documents/${doc.id}/shares`, {
      method: 'POST',
      headers: { Cookie: aliceCookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'bob@example.com', role: 'viewer' }),
    }, env);
    expect(rogueInviteRes.status).toBe(403);

    // Alice tries to toggle is_public
    const patchRes = await app.request(`/api/documents/${doc.id}`, {
      method: 'PATCH',
      headers: { Cookie: aliceCookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({ is_public: true }),
    }, env);
    expect(patchRes.status).toBe(403);
    const patchErr = await patchRes.json() as any;
    expect(patchErr.error).toContain('Only the document owner');
  });

  it('Owner can update collaborator role (viewer -> editor) and revoke access', async () => {
    const ownerCookie = await makeCookie(owner);

    const createRes = await app.request('/api/documents', {
      method: 'POST',
      headers: { Cookie: ownerCookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'Team Wiki' }),
    }, env);
    const doc = await createRes.json() as any;

    // Invite Alice as viewer
    const inviteRes = await app.request(`/api/documents/${doc.id}/shares`, {
      method: 'POST',
      headers: { Cookie: ownerCookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: alice.email, role: 'viewer' }),
    }, env);
    const { share } = await inviteRes.json() as any;

    // PATCH /api/documents/:id/shares/:userId -> change to editor
    const patchRoleRes = await app.request(`/api/documents/${doc.id}/shares/${share.user_id}`, {
      method: 'PATCH',
      headers: { Cookie: ownerCookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({ role: 'editor' }),
    }, env);
    expect(patchRoleRes.status).toBe(200);
    const patchRoleData = await patchRoleRes.json() as any;
    expect(patchRoleData.role).toBe('editor');

    // DELETE /api/documents/:id/shares/:userId -> revoke access
    const revokeRes = await app.request(`/api/documents/${doc.id}/shares/${share.user_id}`, {
      method: 'DELETE',
      headers: { Cookie: ownerCookie },
    }, env);
    expect(revokeRes.status).toBe(200);

    // Check shares list is empty again
    const sharesRes = await app.request(`/api/documents/${doc.id}/shares`, {
      headers: { Cookie: ownerCookie },
    }, env);
    const sharesData = await sharesRes.json() as any;
    expect(sharesData.shares.length).toBe(0);
  });

  it('Collaborator can remove themselves (leave document)', async () => {
    const ownerCookie = await makeCookie(owner);

    const createRes = await app.request('/api/documents', {
      method: 'POST',
      headers: { Cookie: ownerCookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'Project Plan' }),
    }, env);
    const doc = await createRes.json() as any;

    // Invite Alice
    await app.request(`/api/documents/${doc.id}/shares`, {
      method: 'POST',
      headers: { Cookie: ownerCookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: alice.email, role: 'editor' }),
    }, env);

    // Alice logs in and leaves
    const aliceCookie = await makeCookie(alice);
    const leaveRes = await app.request(`/api/documents/${doc.id}/shares/${alice.userId}`, {
      method: 'DELETE',
      headers: { Cookie: aliceCookie },
    }, env);
    expect(leaveRes.status).toBe(200);

    // Unshared Alice now gets 403 when document is not public
    const checkShares = await app.request(`/api/documents/${doc.id}/shares`, {
      headers: { Cookie: aliceCookie },
    }, env);
    expect(checkShares.status).toBe(403);
  });

  it('Owner toggles public link access and anyone can read as viewer', async () => {
    const ownerCookie = await makeCookie(owner);

    const createRes = await app.request('/api/documents', {
      method: 'POST',
      headers: { Cookie: ownerCookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'Public Knowledge Base' }),
    }, env);
    const doc = await createRes.json() as any;

    // Owner sets is_public = true
    const patchRes = await app.request(`/api/documents/${doc.id}`, {
      method: 'PATCH',
      headers: { Cookie: ownerCookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({ is_public: true }),
    }, env);
    expect(patchRes.status).toBe(200);

    // Stranger accesses public document
    const strangerCookie = await makeCookie(stranger);
    const strangerDocRes = await app.request(`/api/documents/${doc.id}`, {
      headers: { Cookie: strangerCookie },
    }, env);
    expect(strangerDocRes.status).toBe(200);
    const strangerDoc = await strangerDocRes.json() as any;
    expect(strangerDoc.is_public).toBe(1);
    expect(strangerDoc.currentUserRole).toBe('viewer');

    // Stranger accesses shares endpoint on public document
    const strangerSharesRes = await app.request(`/api/documents/${doc.id}/shares`, {
      headers: { Cookie: strangerCookie },
    }, env);
    expect(strangerSharesRes.status).toBe(200);
    const strangerShares = await strangerSharesRes.json() as any;
    expect(strangerShares.currentUserRole).toBe('viewer');
  });

  it('Rejects invalid email format and sharing with doc owner', async () => {
    const ownerCookie = await makeCookie(owner);

    const createRes = await app.request('/api/documents', {
      method: 'POST',
      headers: { Cookie: ownerCookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'Validation Test' }),
    }, env);
    const doc = await createRes.json() as any;

    // Invalid email
    const badEmailRes = await app.request(`/api/documents/${doc.id}/shares`, {
      method: 'POST',
      headers: { Cookie: ownerCookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'not-an-email', role: 'viewer' }),
    }, env);
    expect(badEmailRes.status).toBe(400);

    // Self-invite (document owner)
    const selfInviteRes = await app.request(`/api/documents/${doc.id}/shares`, {
      method: 'POST',
      headers: { Cookie: ownerCookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: owner.email, role: 'viewer' }),
    }, env);
    expect(selfInviteRes.status).toBe(400);
    const selfErr = await selfInviteRes.json() as any;
    expect(selfErr.error).toContain('Cannot share document with the document owner');
  });

  it('Anonymous / Incognito visitor can open public document on /app?doc= and view read-only preview', async () => {
    const ownerCookie = await makeCookie(owner);

    // Create public document
    const createRes = await app.request('/api/documents', {
      method: 'POST',
      headers: { Cookie: ownerCookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'Public Protocol Doc', content: '# Welcome to MarkSync' }),
    }, env);
    const doc = await createRes.json() as any;

    await app.request(`/api/documents/${doc.id}`, {
      method: 'PATCH',
      headers: { Cookie: ownerCookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({ is_public: true }),
    }, env);

    // 1. Incognito visitor GET /app?doc=<id> without cookie -> 200 OK (NOT redirect to /?login=required)
    const appRes = await app.request(`/app?doc=${doc.id}`, {}, env);
    expect(appRes.status).toBe(200);
    const appHtml = await appRes.text();
    expect(appHtml).toContain('Sign in');
    expect(appHtml).toContain('isPublicVisitor = true');
    expect(appHtml).toContain('editor-toolbar');

    // 2. Incognito visitor GET /?doc=<id> without cookie -> 200 OK with public visitor app
    const rootRes = await app.request(`/?doc=${doc.id}`, {}, env);
    expect(rootRes.status).toBe(200);
    const rootHtml = await rootRes.text();
    expect(rootHtml).toContain('isPublicVisitor = true');

    // 3. Incognito visitor GET /api/documents/:id -> 200 OK with role viewer
    const apiDocRes = await app.request(`/api/documents/${doc.id}`, {}, env);
    expect(apiDocRes.status).toBe(200);
    const apiDoc = await apiDocRes.json() as any;
    expect(apiDoc.title).toBe('Public Protocol Doc');
    expect(apiDoc.userRole).toBe('viewer');

    // 4. Incognito visitor GET /api/documents/:id/shares -> 200 OK
    const apiSharesRes = await app.request(`/api/documents/${doc.id}/shares`, {}, env);
    expect(apiSharesRes.status).toBe(200);
    const apiShares = await apiSharesRes.json() as any;
    expect(apiShares.currentUserRole).toBe('viewer');

    // 5. Incognito visitor cannot edit document (PATCH -> 401)
    const editRes = await app.request(`/api/documents/${doc.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'Hacked Title' }),
    }, env);
    expect(editRes.status).toBe(401);
  });

  it('Workspace includes GitLab-style editor toolbar and refined light mode share modal styling', async () => {
    const ownerCookie = await makeCookie(owner);
    const res = await app.request('/app', {
      headers: { Cookie: ownerCookie },
    }, env);
    expect(res.status).toBe(200);
    const html = await res.text();

    // Toolbar presence and key actions matching GitLab comment toolbar
    expect(html).toContain('id="editor-toolbar"');
    expect(html).toContain("formatDoc('heading')");
    expect(html).toContain("formatDoc('bold')");
    expect(html).toContain("formatDoc('italic')");
    expect(html).toContain("formatDoc('strike')");
    expect(html).toContain("formatDoc('quote')");
    expect(html).toContain("formatDoc('code')");
    expect(html).toContain("formatDoc('link')");
    expect(html).toContain("formatDoc('bullet')");
    expect(html).toContain("formatDoc('numbered')");
    expect(html).toContain("formatDoc('task')");
    expect(html).toContain("formatDoc('table')");
    expect(html).toContain("formatDoc('attachment')");
    expect(html).toContain("formatDoc('divider')");
    expect(html).toContain("formatDoc('comment')");

    // Light mode CSS rules for share modal and editor toolbar
    expect(html).toContain('body.theme-light #share-modal div[class*="bg-slate-950"]');
    expect(html).toContain('body.theme-light #editor-toolbar');
  });
});
