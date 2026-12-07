import { describe, expect, it, beforeEach } from 'bun:test';
import { Database } from 'bun:sqlite';
import fs from 'node:fs';
import { app } from '../src/index.js';
import { signSession, type UserSession } from '../src/utils/auth.js';

const SECRET = 'super-secret-test-key-32chars-ok!';

function createMockD1() {
  const sqlite = new Database(':memory:');
  sqlite.exec(fs.readFileSync('migrations/0001_initial.sql', 'utf8'));
  const requestsMigration = 'migrations/0002_access_requests.sql';
  if (fs.existsSync(requestsMigration)) {
    sqlite.exec(fs.readFileSync(requestsMigration, 'utf8'));
  }
  const commentsMigration = 'migrations/0003_comments.sql';
  if (fs.existsSync(commentsMigration)) {
    sqlite.exec(fs.readFileSync(commentsMigration, 'utf8'));
  }
  const suggestionsMigration = 'migrations/0004_suggestions.sql';
  if (fs.existsSync(suggestionsMigration)) {
    sqlite.exec(fs.readFileSync(suggestionsMigration, 'utf8'));
  }
  const versionsMigration = 'migrations/0005_versions.sql';
  if (fs.existsSync(versionsMigration)) {
    sqlite.exec(fs.readFileSync(versionsMigration, 'utf8'));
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

  it('Non-owner collaborator cannot invite other users; editors may toggle visibility but viewers cannot', async () => {
    const ownerCookie = await makeCookie(owner);

    const createRes = await app.request('/api/documents', {
      method: 'POST',
      headers: { Cookie: ownerCookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'Confidential Roadmap' }),
    }, env);
    const doc = await createRes.json() as any;

    // Invite Alice as editor, Bob as viewer
    await app.request(`/api/documents/${doc.id}/shares`, {
      method: 'POST',
      headers: { Cookie: ownerCookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: alice.email, role: 'editor' }),
    }, env);
    await app.request(`/api/documents/${doc.id}/shares`, {
      method: 'POST',
      headers: { Cookie: ownerCookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'bob@example.com', role: 'viewer' }),
    }, env);

    const aliceCookie = await makeCookie(alice);

    // Alice tries to invite someone else -> owner only
    const rogueInviteRes = await app.request(`/api/documents/${doc.id}/shares`, {
      method: 'POST',
      headers: { Cookie: aliceCookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'bob@example.com', role: 'viewer' }),
    }, env);
    expect(rogueInviteRes.status).toBe(403);

    // Editors are allowed to switch link sharing
    const editorToggleRes = await app.request(`/api/documents/${doc.id}`, {
      method: 'PATCH',
      headers: { Cookie: aliceCookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({ is_public: true }),
    }, env);
    expect(editorToggleRes.status).toBe(200);

    // Viewers cannot switch link sharing
    const bob: UserSession = {
      userId: 'usr_bob_999',
      name: 'Bob Viewer',
      email: 'bob@example.com',
      avatar: '',
      provider: 'google',
      exp: Math.floor(Date.now() / 1000) + 3600,
    };
    const bobCookie = await makeCookie(bob);
    const viewerToggleRes = await app.request(`/api/documents/${doc.id}`, {
      method: 'PATCH',
      headers: { Cookie: bobCookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({ is_public: false }),
    }, env);
    expect(viewerToggleRes.status).toBe(403);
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

  it('Private document: stranger gets NO_ACCESS, requests access, owner approves as viewer', async () => {
    const ownerCookie = await makeCookie(owner);
    const createRes = await app.request('/api/documents', {
      method: 'POST',
      headers: { Cookie: ownerCookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'Secret Plan' }),
    }, env);
    const doc = await createRes.json() as any;

    const strangerCookie = await makeCookie(stranger);

    // 1. Stranger hits the document -> 403 NO_ACCESS with metadata
    const deniedRes = await app.request(`/api/documents/${doc.id}`, {
      headers: { Cookie: strangerCookie },
    }, env);
    expect(deniedRes.status).toBe(403);
    const denied = await deniedRes.json() as any;
    expect(denied.code).toBe('NO_ACCESS');
    expect(denied.document.title).toBe('Secret Plan');
    expect(denied.owner.email).toBe(owner.email);
    expect(denied.accessRequest).toBeNull();

    // 2. Stranger requests editor access
    const reqRes = await app.request(`/api/documents/${doc.id}/access-requests`, {
      method: 'POST',
      headers: { Cookie: strangerCookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({ role: 'editor' }),
    }, env);
    expect(reqRes.status).toBe(201);
    const reqData = await reqRes.json() as any;
    expect(reqData.request.status).toBe('pending');
    expect(reqData.request.requested_role).toBe('editor');

    // 3. Stranger sees request pending on retry
    const deniedAgain = await app.request(`/api/documents/${doc.id}`, {
      headers: { Cookie: strangerCookie },
    }, env);
    const deniedAgainData = await deniedAgain.json() as any;
    expect(deniedAgainData.accessRequest.status).toBe('pending');

    // 4. Owner notification inbox lists the request
    const inboxRes = await app.request('/api/documents/access-requests/pending', {
      headers: { Cookie: ownerCookie },
    }, env);
    expect(inboxRes.status).toBe(200);
    const inbox = await inboxRes.json() as any;
    expect(inbox.requests.length).toBe(1);
    expect(inbox.requests[0].doc_title).toBe('Secret Plan');
    expect(inbox.requests[0].user_email).toBe(stranger.email);

    // 5. Owner approves as viewer (not the requested editor role)
    const approveRes = await app.request(`/api/documents/${doc.id}/access-requests/${reqData.request.id}/approve`, {
      method: 'POST',
      headers: { Cookie: ownerCookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({ role: 'viewer' }),
    }, env);
    expect(approveRes.status).toBe(200);
    const approveData = await approveRes.json() as any;
    expect(approveData.role).toBe('viewer');

    // 6. Stranger now has viewer access
    const allowedRes = await app.request(`/api/documents/${doc.id}`, {
      headers: { Cookie: strangerCookie },
    }, env);
    expect(allowedRes.status).toBe(200);
    const allowed = await allowedRes.json() as any;
    expect(allowed.currentUserRole).toBe('viewer');

    // 7. Inbox is cleared
    const inboxAfter = await app.request('/api/documents/access-requests/pending', {
      headers: { Cookie: ownerCookie },
    }, env);
    const inboxAfterData = await inboxAfter.json() as any;
    expect(inboxAfterData.requests.length).toBe(0);
  });

  it('Owner can decline an access request', async () => {
    const ownerCookie = await makeCookie(owner);
    const createRes = await app.request('/api/documents', {
      method: 'POST',
      headers: { Cookie: ownerCookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'Decline Flow' }),
    }, env);
    const doc = await createRes.json() as any;

    const strangerCookie = await makeCookie(stranger);
    const reqRes = await app.request(`/api/documents/${doc.id}/access-requests`, {
      method: 'POST',
      headers: { Cookie: strangerCookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({ role: 'viewer' }),
    }, env);
    const reqData = await reqRes.json() as any;

    const declineRes = await app.request(`/api/documents/${doc.id}/access-requests/${reqData.request.id}/decline`, {
      method: 'POST',
      headers: { Cookie: ownerCookie },
    }, env);
    expect(declineRes.status).toBe(200);

    const deniedRes = await app.request(`/api/documents/${doc.id}`, {
      headers: { Cookie: strangerCookie },
    }, env);
    expect(deniedRes.status).toBe(403);
    const denied = await deniedRes.json() as any;
    expect(denied.accessRequest.status).toBe('declined');

    // Only the owner can approve/decline
    const rogueApprove = await app.request(`/api/documents/${doc.id}/access-requests/${reqData.request.id}/approve`, {
      method: 'POST',
      headers: { Cookie: strangerCookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({ role: 'editor' }),
    }, env);
    expect(rogueApprove.status).toBe(403);
  });

  it('Public document: logged-in non-collaborator can request editor access', async () => {
    const ownerCookie = await makeCookie(owner);
    const createRes = await app.request('/api/documents', {
      method: 'POST',
      headers: { Cookie: ownerCookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'Open Handbook' }),
    }, env);
    const doc = await createRes.json() as any;

    await app.request(`/api/documents/${doc.id}`, {
      method: 'PATCH',
      headers: { Cookie: ownerCookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({ is_public: true }),
    }, env);

    const strangerCookie = await makeCookie(stranger);

    // Read-only public access
    const readRes = await app.request(`/api/documents/${doc.id}`, {
      headers: { Cookie: strangerCookie },
    }, env);
    expect(readRes.status).toBe(200);
    const readData = await readRes.json() as any;
    expect(readData.currentUserRole).toBe('viewer');

    // Viewer cannot switch link sharing (modal hides the section)
    const sharesRes = await app.request(`/api/documents/${doc.id}/shares`, {
      headers: { Cookie: strangerCookie },
    }, env);
    const sharesData = await sharesRes.json() as any;
    expect(sharesData.currentUserRole).toBe('viewer');
    expect(sharesData.canManageLinkSharing).toBe(false);

    // Request editor access
    const reqRes = await app.request(`/api/documents/${doc.id}/access-requests`, {
      method: 'POST',
      headers: { Cookie: strangerCookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({ role: 'editor' }),
    }, env);
    expect(reqRes.status).toBe(201);

    const inboxRes = await app.request('/api/documents/access-requests/pending', {
      headers: { Cookie: ownerCookie },
    }, env);
    const inbox = await inboxRes.json() as any;
    expect(inbox.requests.length).toBe(1);

    // Owner approves editor access
    const reqData = await reqRes.json() as any;
    const approveRes = await app.request(`/api/documents/${doc.id}/access-requests/${reqData.request.id}/approve`, {
      method: 'POST',
      headers: { Cookie: ownerCookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({ role: 'editor' }),
    }, env);
    expect(approveRes.status).toBe(200);

    const editRes = await app.request(`/api/documents/${doc.id}`, {
      headers: { Cookie: strangerCookie },
    }, env);
    const editData = await editRes.json() as any;
    expect(editData.currentUserRole).toBe('editor');
  });

  it('Signed-out visitor gets the no-access state with collaboration request form', async () => {
    const ownerCookie = await makeCookie(owner);
    const createRes = await app.request('/api/documents', {
      method: 'POST',
      headers: { Cookie: ownerCookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'Private Notes' }),
    }, env);
    const doc = await createRes.json() as any;

    const res = await app.request(`/app?doc=${doc.id}`, {}, env);
    expect(res.status).toBe(200);
    const html = await res.text();
    expect(html).toContain('id="no-access-state"');
    expect(html).toContain('id="access-request-role"');
    expect(html).toContain('You don\'t have access');
    expect(html).toContain('initialNoAccess');
    expect(html).toContain('id="login-modal"');
  });

  it('Workspace ships login modal, share-request UI and owner notification menu', async () => {
    const ownerCookie = await makeCookie(owner);
    const res = await app.request('/app', {
      headers: { Cookie: ownerCookie },
    }, env);
    expect(res.status).toBe(200);
    const html = await res.text();

    expect(html).toContain('id="login-modal"');
    expect(html).toContain('handleShareClick');
    expect(html).toContain('id="share-public-section"');
    expect(html).toContain('id="share-request-access"');
    expect(html).toContain('id="notif-btn"');
    expect(html).toContain('respondAccessRequest');
    expect(html).toContain('loadNotifications');
    expect(html).toContain('connectInbox');
    expect(html).toContain('/api/notifications/ws');
  });

  it('Access requests, approvals and role changes are pushed to the realtime inbox', async () => {
    const events: Array<{ userId: string; event: any }> = [];
    env.USER_INBOX = {
      idFromName: (name: string) => name,
      get: (name: string) => ({
        fetch: async (_url: string, init: any) => {
          events.push({ userId: name, event: JSON.parse(init.body) });
          return new Response(JSON.stringify({ ok: true }), { status: 200 });
        },
      }),
    };

    const ownerCookie = await makeCookie(owner);
    const strangerCookie = await makeCookie(stranger);

    const createRes = await app.request('/api/documents', {
      method: 'POST',
      headers: { Cookie: ownerCookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'Realtime Inbox' }),
    }, env);
    const doc = await createRes.json() as any;

    const reqRes = await app.request(`/api/documents/${doc.id}/access-requests`, {
      method: 'POST',
      headers: { Cookie: strangerCookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({ role: 'editor' }),
    }, env);
    expect(reqRes.status).toBe(201);
    const reqData = await reqRes.json() as any;

    // Request lands in the owner's inbox immediately.
    const ownerEvent = events.find(e => e.userId === owner.userId && e.event.type === 'access_request');
    expect(ownerEvent).toBeDefined();
    expect(ownerEvent!.event.request.id).toBe(reqData.request.id);
    expect(ownerEvent!.event.request.doc_title).toBe('Realtime Inbox');
    expect(ownerEvent!.event.request.requested_role).toBe('editor');

    // Owner approves: requester gets access, owner's other tabs clear the item.
    const approveRes = await app.request(`/api/documents/${doc.id}/access-requests/${reqData.request.id}/approve`, {
      method: 'POST',
      headers: { Cookie: ownerCookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({ role: 'editor' }),
    }, env);
    expect(approveRes.status).toBe(200);

    const approval = events.find(e => e.userId === stranger.userId && e.event.type === 'access_request_update');
    expect(approval).toBeDefined();
    expect(approval!.event.status).toBe('approved');
    expect(approval!.event.role).toBe('editor');

    const resolved = events.find(e => e.userId === owner.userId && e.event.type === 'access_request_resolved');
    expect(resolved).toBeDefined();

    // Later role changes are pushed to the collaborator as well.
    await app.request(`/api/documents/${doc.id}/shares/${stranger.userId}`, {
      method: 'PATCH',
      headers: { Cookie: ownerCookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({ role: 'viewer' }),
    }, env);

    const roleChange = events.find(e => e.userId === stranger.userId && e.event.type === 'share_update');
    expect(roleChange).toBeDefined();
    expect(roleChange!.event.role).toBe('viewer');
  });

  it('Realtime inbox endpoint rejects signed-out visitors', async () => {
    const res = await app.request('/api/notifications/ws', {}, env);
    expect(res.status).toBe(401);
  });

  it('Owner actions work with a stale session id that maps to the canonical account', async () => {
    const staleOwner: UserSession = {
      userId: 'usr_stale_dev',
      name: owner.name,
      email: owner.email,
      avatar: owner.avatar,
      provider: 'dev',
      exp: Math.floor(Date.now() / 1000) + 3600,
    };
    const ownerCookie = await makeCookie(owner);
    const staleCookie = await makeCookie(staleOwner);

    const createRes = await app.request('/api/documents', {
      method: 'POST',
      headers: { Cookie: ownerCookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'Stale Session' }),
    }, env);
    const doc = await createRes.json() as any;

    const reqRes = await app.request(`/api/documents/${doc.id}/access-requests`, {
      method: 'POST',
      headers: { Cookie: await makeCookie(stranger), 'Content-Type': 'application/json' },
      body: JSON.stringify({ role: 'editor' }),
    }, env);
    const reqData = await reqRes.json() as any;

    const approveRes = await app.request(`/api/documents/${doc.id}/access-requests/${reqData.request.id}/approve`, {
      method: 'POST',
      headers: { Cookie: staleCookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({ role: 'viewer' }),
    }, env);

    expect(approveRes.status).toBe(200);
    const approveData = await approveRes.json() as any;
    expect(approveData.role).toBe('viewer');
  });

  it('Realtime pushInboxEvent broadcasts to both canonical id and email alias', async () => {
    const receivedTargets: string[] = [];
    const localEnv = {
      ...env,
      USER_INBOX: {
        idFromName: (name: string) => name,
        get: (name: string) => ({
          fetch: async () => {
            receivedTargets.push(name);
            return new Response(JSON.stringify({ ok: true, delivered: 1 }), { status: 200 });
          },
        }),
      },
    };

    const ownerCookie = await makeCookie(owner);
    const strangerCookie = await makeCookie(stranger);

    const docRes = await app.request('/api/documents', {
      method: 'POST',
      headers: { Cookie: ownerCookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'Multi Target Realtime' }),
    }, localEnv);
    const doc = await docRes.json() as any;

    await app.request(`/api/documents/${doc.id}/access-requests`, {
      method: 'POST',
      headers: { Cookie: strangerCookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({ role: 'editor' }),
    }, localEnv);

    // Both owner.userId and owner.email were notified
    expect(receivedTargets).toContain(owner.userId);
    expect(receivedTargets).toContain(owner.email.toLowerCase());
  });

  it('Workspace HTML includes collaborator presence deduplication, "(you)" tooltip, and clean leave handling', async () => {
    const ownerCookie = await makeCookie(owner);
    const res = await app.request('/app', {
      headers: { Cookie: ownerCookie },
    }, env);

    expect(res.status).toBe(200);
    const html = await res.text();

    // Verifies active user presence indicator & (you) tooltip logic
    expect(html).toContain("escapeHtml(c.name) + (c.isMe ? ' (you)' : '')");
    expect(html).toContain('referrerpolicy="no-referrer"');
    expect(html).toContain('userMap.set(key');
    expect(html).toContain('collaborators.some(c => !c.isMe)');
    expect(html).toContain('collaborators.sort((a, b) => (a.isMe ? 1 : 0) - (b.isMe ? 1 : 0))');

    // Verifies collaborator leave flow cleanup and redirect
    expect(html).toContain("showToast('You left the document')");
    expect(html).toContain("url.searchParams.delete('doc')");
    expect(html).toContain('cleanupCollab()');
  });

  it('Phase 4 Part 2: GET /api/documents/:id/comments returns comments and messages for collaborators', async () => {
    const ownerCookie = await makeCookie(owner);
    // 1. Create a document
    const createRes = await app.request('/api/documents', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: ownerCookie,
      },
      body: JSON.stringify({ title: 'Comment Testing Document' }),
    }, env);
    expect(createRes.status).toBe(201);
    const created = (await createRes.json()) as any;
    const docId = created.id;

    // 2. Insert dummy comment and messages into D1
    const commentId = 'c_test_123';
    await mockD1.prepare(`
      INSERT INTO document_comments (id, doc_id, user_id, selected_text, rel_from, rel_to, status, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).bind(
      commentId,
      docId,
      owner.userId,
      'testing text',
      JSON.stringify({ type: 'codemirror', index: 0 }),
      JSON.stringify({ type: 'codemirror', index: 12 }),
      'open',
      1700000000,
      1700000000
    ).run();

    await mockD1.prepare(`
      INSERT INTO comment_messages (id, comment_id, user_id, content, created_at)
      VALUES (?, ?, ?, ?, ?)
    `).bind('m_1', commentId, owner.userId, 'Initial comment question', 1700000001).run();

    await mockD1.prepare(`
      INSERT INTO comment_messages (id, comment_id, user_id, content, created_at)
      VALUES (?, ?, ?, ?, ?)
    `).bind('m_2', commentId, owner.userId, 'Follow-up reply', 1700000002).run();

    // 3. Fetch comments endpoint as unauthenticated visitor -> 401
    const unauthRes = await app.request(`/api/documents/${docId}/comments`, {}, env);
    expect(unauthRes.status).toBe(401);

    // 4. Fetch comments as owner -> 200 with thread
    const commentsRes = await app.request(`/api/documents/${docId}/comments`, {
      headers: { Cookie: ownerCookie },
    }, env);
    expect(commentsRes.status).toBe(200);
    const data = (await commentsRes.json()) as any;
    expect(data.comments).toBeInstanceOf(Array);
    expect(data.comments.length).toBe(1);

    const first = data.comments[0];
    expect(first.id).toBe(commentId);
    expect(first.selectedText).toBe('testing text');
    expect(first.status).toBe('open');
    expect(first.messages.length).toBe(2);
    expect(first.messages[0].content).toBe('Initial comment question');
    expect(first.messages[1].content).toBe('Follow-up reply');
  });

  it('Phase 4 Part 2: Workspace HTML renders inline comment trigger, popovers, and CM6 gutter extensions', async () => {
    const ownerCookie = await makeCookie(owner);
    const res = await app.request('/app', {
      headers: { Cookie: ownerCookie },
    }, env);

    expect(res.status).toBe(200);
    const html = await res.text();

    // 1. Floating selection action bar (Comment always; Suggest in Suggesting mode)
    expect(html).toContain('id="floating-selection-bar"');
    expect(html).toContain('id="floating-comment-btn"');
    expect(html).toContain('id="floating-suggest-btn"');
    expect(html).toContain('openCommentFormForCurrentSelection');
    expect(html).toContain('openCommentThread');

    // 2. Comment Popover card
    expect(html).toContain('id="comment-popover"');
    expect(html).toContain('id="comment-popover-content"');
    expect(html).toContain('submitCurrentComment');
    expect(html).toContain('submitCommentReply');
    expect(html).toContain('toggleResolveComment');
    expect(html).toContain('deleteComment');

    // 3. CodeMirror & Preview highlights and markers
    expect(html).toContain('.cm-comment-highlight');
    expect(html).toContain('.cm-comment-gutter-marker');
    expect(html).toContain('.preview-comment-highlight');
    expect(html).toContain('CommentGutterMarker');
    expect(html).toContain('syncCommentDecorations');
    expect(html).toContain('applyCommentDecorations');
    expect(html).toContain('id="sync-pill"');
    expect(html).toContain('id="sync-status-text"');
    expect(html).not.toContain('id="editor-sync-badge"');
  });

  it('Phase 4 Part 2: Restricts guest commenting and displays login prompt', async () => {
    // 1. Check workspace HTML contains guest guards for comment form and replies
    const ownerCookie = await makeCookie(owner);
    const res = await app.request('/app', {
      headers: { Cookie: ownerCookie },
    }, env);
    expect(res.status).toBe(200);
    const html = await res.text();

    expect(html).toContain("openLoginModal('comment')");
    expect(html).toContain('Sign in to leave a comment');
    expect(html).toContain('Sign in to reply');
    expect(html).toContain('Sign in to join the conversation');
    expect(html).toContain('login-modal-title');
    expect(html).toContain('login-modal-desc');

    // 2. Light mode styling rules exist for comment card and quote box
    expect(html).toContain('body.theme-light .comment-card');
    expect(html).toContain('body.theme-light .comment-quote-box');
    expect(html).toContain('background-color: #fef3c7 !important');
    expect(html).toContain('color: #78350f !important');
    expect(html).toContain('body.theme-light .cm-comment-highlight');
  });

  it('renders Document Loading Skeleton state and helper lifecycle functions in workspace HTML', async () => {
    const ownerCookie = await makeCookie(owner);
    const res = await app.request('/app', {
      headers: { Cookie: ownerCookie },
    }, env);
    expect(res.status).toBe(200);
    const html = await res.text();

    // 1. Loading skeleton markup & pill
    expect(html).toContain('id="doc-loading-skeleton"');
    expect(html).toContain('id="doc-loading-pill"');
    expect(html).toContain('Syncing Document');
    expect(html).toContain('skeleton-gutter');
    expect(html).toContain('skeleton-pane-editor');
    expect(html).toContain('skeleton-pane-preview');
    expect(html).toContain('Memuat Dokumen...');

    // 2. Ensure raw syntax text is removed from skeleton editor pane
    expect(html).not.toContain('```typescript');
    expect(html).not.toContain('<span class="text-slate-600 font-bold">#</span>');

    // 3. Lifecycle functions & light mode styles
    expect(html).toContain('showDocLoadingState');
    expect(html).toContain('hideDocLoadingState');
    expect(html).toContain('body.theme-light #doc-loading-skeleton');
    expect(html).toContain('body.theme-light #doc-loading-skeleton .skeleton-pane-editor');
    expect(html).toContain('body.theme-light #doc-loading-pill');
    expect(html).toContain('body.theme-light #doc-loading-skeleton > div:first-child');
  });

  it('Phase 4 Part 3: GET /api/documents/:id/suggestions returns suggestions list with user details', async () => {
    // 1. Create document
    const ownerCookie = await makeCookie(owner);
    const createRes = await app.request('/api/documents', {
      method: 'POST',
      headers: { Cookie: ownerCookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'Suggestions API Test Doc' }),
    }, env);
    expect(createRes.status).toBe(201);
    const doc = (await createRes.json()) as any;
    const docId = doc.id;

    // 2. Insert dummy suggestion into D1
    const sugId = 'sug_test_abc123';
    await mockD1.prepare(`
      INSERT INTO document_suggestions (
        id, doc_id, user_id, original_text, suggested_text, description,
        rel_from, rel_to, status, reviewed_by, reviewed_at, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).bind(
      sugId,
      docId,
      owner.userId,
      'Old draft text',
      'New proposed text',
      'Fix terminology',
      JSON.stringify({ type: 'rel', tindex: 0 }),
      JSON.stringify({ type: 'rel', tindex: 14 }),
      'pending',
      null,
      null,
      1700000000,
      1700000000
    ).run();

    // 3. Fetch suggestions unauthenticated -> 401
    const unauthRes = await app.request(`/api/documents/${docId}/suggestions`, {}, env);
    expect(unauthRes.status).toBe(401);

    // 4. Fetch suggestions as owner -> 200 with list
    const res = await app.request(`/api/documents/${docId}/suggestions`, {
      headers: { Cookie: ownerCookie },
    }, env);
    expect(res.status).toBe(200);
    const data = (await res.json()) as any;
    expect(data.suggestions).toBeInstanceOf(Array);
    expect(data.suggestions.length).toBe(1);

    const first = data.suggestions[0];
    expect(first.id).toBe(sugId);
    expect(first.originalText).toBe('Old draft text');
    expect(first.suggestedText).toBe('New proposed text');
    expect(first.description).toBe('Fix terminology');
    expect(first.status).toBe('pending');
    expect(first.userName).toBe(owner.name);
    expect(first.userEmail).toBe(owner.email);
  });

  it('Phase 4 Part 3: Workspace HTML renders Suggesting Mode switcher, Suggestions Drawer, and CodeMirror suggesting extensions', async () => {
    const ownerCookie = await makeCookie(owner);
    const res = await app.request('/app', {
      headers: { Cookie: ownerCookie },
    }, env);

    expect(res.status).toBe(200);
    const html = await res.text();

    // 1. Mode Switcher in topbar
    expect(html).toContain('id="mode-switcher-btn"');
    expect(html).toContain('id="mode-dropdown"');
    expect(html).toContain('id="mode-label"');
    expect(html).toContain('setEditorMode(\'editing\')');
    expect(html).toContain('setEditorMode(\'suggesting\')');
    expect(html).toContain('setEditorMode(\'viewing\')');

    // 2. Suggestions Drawer & header button
    expect(html).toContain('id="suggestions-toggle-btn"');
    expect(html).toContain('id="suggestions-count-badge"');
    expect(html).toContain('id="suggestions-drawer"');
    expect(html).toContain('id="drawer-suggestions-list"');
    expect(html).toContain('setSuggestionsFilter(\'pending\')');
    expect(html).toContain('setSuggestionsFilter(\'all\')');

    // 2b. Inspector shell unifies Comments + Suggestions tabs
    expect(html).toContain('id="inspector-tab-comments"');
    expect(html).toContain('id="inspector-tab-suggestions"');
    expect(html).toContain('id="inspector-tab-btn-comments"');
    expect(html).toContain('id="inspector-tab-btn-suggestions"');
    expect(html).toContain('id="drawer-comments-list"');
    expect(html).toContain('id="comments-count-badge"');
    expect(html).toContain('id="inspector-backdrop"');
    expect(html).toContain('inspector-filter-active');
    expect(html).toContain('id="com-tab-open"');
    expect(html).toContain('id="com-tab-resolved"');
    expect(html).toContain('id="com-tab-all"');
    expect(html).toContain('toggleInspector');
    expect(html).toContain('setInspectorTab');
    expect(html).toContain('setCommentsFilter');
    expect(html).toContain('renderCommentsDrawerList');
    expect(html).toContain('jumpToComment');
    expect(html).toContain('submitInspectorReply');
    expect(html).toContain('focusInspectorComment');
    expect(html).toContain('focusInspectorSuggestion');
    expect(html).toContain('inspector-card');
    expect(html).toContain('inspector-suggestion-');

    // 3. Floating suggest trigger & popover
    expect(html).toContain('id="floating-suggest-btn"');
    expect(html).toContain('id="suggestion-popover"');
    expect(html).toContain('id="suggestion-popover-content"');
    expect(html).toContain('openSuggestionFormForCurrentSelection');
    expect(html).toContain('submitSuggestionProposal');
    expect(html).toContain('acceptSuggestion');
    expect(html).toContain('rejectSuggestion');
    expect(html).toContain('jumpToSuggestion');

    // 4. CodeMirror & Preview styles and decorations
    expect(html).toContain('.suggestion-del');
    expect(html).toContain('.suggestion-add');
    expect(html).toContain('.cm-suggestion-gutter-marker');
    expect(html).toContain('.preview-suggestion-del');
    expect(html).toContain('.preview-suggestion-add');
    expect(html).toContain('SuggestionGutterMarker');
    expect(html).toContain('syncSuggestionDecorations');
    expect(html).toContain('applySuggestionDecorations');

    // 5. Light mode styles for dropdowns, triggers, and suggestion inputs
    expect(html).toContain('body.theme-light #mode-dropdown');
    expect(html).toContain('body.theme-light #suggestions-toggle-btn');
    expect(html).toContain('body.theme-light #notif-btn');
    expect(html).toContain('body.theme-light #floating-suggest-btn');
    expect(html).toContain('body.theme-light #suggestion-popover textarea');
    expect(html).toContain('body.theme-light #no-access-state');
    expect(html).toContain('body.theme-light #google-menu a[href="/auth/logout"]:hover');
    expect(html).toContain('body.theme-light #suggestions-drawer .inspector-card');
    expect(html).toContain('body.theme-light #suggestions-drawer .inspector-tab-active');
    expect(html).toContain('body.theme-light #suggestions-drawer .inspector-filter-active');

    // 6. Direct editing mode restriction to document owner
    expect(html).toContain("optEditing.classList.add('hidden')");
    expect(html).toContain('Direct editing is only available to the document owner');
  });

  it('Phase 4 Part 3: Mode switcher is owner-only, mode syncs via Yjs settings, suggesting intercepts direct edits, and viewing enables comments', async () => {
    const ownerCookie = await makeCookie(owner);
    const appRes = await app.request('/app', {
      headers: { Cookie: ownerCookie },
    }, env);
    expect(appRes.status).toBe(200);
    const html = await appRes.text();

    // 1. Mode switcher container is hidden by default in markup and strictly visible only for owner
    expect(html).toContain('id="mode-switcher-container" class="hidden relative shrink-0"');
    expect(html).toContain('container.classList.remove(\'hidden\');');
    expect(html).toContain('container.classList.add(\'hidden\');');
    expect(html).toContain('if (activeDocRole !== \'owner\') return;');

    // 2. Mode changes synchronize across room peers via Yjs settings map
    expect(html).toContain("currentYDoc.getMap('settings').set('editorMode', mode)");
    expect(html).toContain("const ysettings = ydoc.getMap('settings')");
    expect(html).toContain('syncEditorModeFromDoc()');

    // 3. Suggesting mode intercepts empty selection typing, deletions, cut, paste, and drop
    expect(html).toContain('// Empty selection (cursor position only)');
    expect(html).toContain('openSuggestionFormWithInitial(sel.from, sel.from, \'\', insertChar, coords)');
    expect(html).toContain('openSuggestionFormWithInitial(from, to, charToDelete, \'\', coords)');
    expect(html).toContain('paste(event, cmView)');
    expect(html).toContain('drop(event, cmView)');
    expect(html).toContain('Direct formatting is disabled in Suggesting mode');
    expect(html).toContain('Document is read-only in Viewing mode');

    // 4. Comment is available in every mode; Suggest appears additionally in Suggesting mode
    expect(html).toContain('// Comment is always available; Suggest appears additionally in Suggesting mode');
    expect(html).toContain("positionFloatingSelectionBar(coords.left, coords.top - 36, activeEditorMode === 'suggesting')");
    expect(html).toContain("positionFloatingSelectionBar(rect.left + rect.width / 2, rect.top - 36, activeEditorMode === 'suggesting')");
    expect(html).toContain('hideFloatingSelectionBar');
    expect(html).toContain('floating-selection-bar');
    expect(html).toContain("bar.classList.toggle('grouped', Boolean(showSuggest))");
    expect(html).toContain('#floating-selection-bar.grouped');
    expect(html).toContain('body.theme-light #floating-selection-bar.grouped');

    // 5. Suggestions Drawer rendering and timeAgo timestamp helper
    expect(html).toContain('function timeAgo(ts)');
    expect(html).toContain('renderSuggestionsDrawerList');
    expect(html).toContain('drawer-suggestions-list');

    // 6. Suggestion actions follow the role matrix: owner reviews, author withdraws, others read-only
    expect(html).toContain('Only the document owner can accept suggestions');
    expect(html).toContain('Only the document owner can reject suggestions');
    expect(html).toContain("'<span>Withdraw</span>'");
    expect(html).toContain('Awaiting owner review');
  });

  it('Phase 5 Part 1: version history snapshots, preview, permissions, and restore', async () => {
    const ownerCookie = await makeCookie(owner);
    const aliceCookie = await makeCookie(alice);
    const strangerCookie = await makeCookie(stranger);

    const createRes = await app.request('/api/documents', {
      method: 'POST',
      headers: { Cookie: ownerCookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'Versioned Doc', content: '# Version one' }),
    }, env);
    expect(createRes.status).toBe(201);
    const doc = await createRes.json() as any;

    // Initial snapshot recorded at creation
    const initialListRes = await app.request(`/api/documents/${doc.id}/versions`, {
      headers: { Cookie: ownerCookie },
    }, env);
    expect(initialListRes.status).toBe(200);
    const initialList = await initialListRes.json() as any;
    expect(initialList.versions.length).toBe(1);
    expect(initialList.versions[0].source).toBe('initial');

    // Manual checkpoint
    const manualRes = await app.request(`/api/documents/${doc.id}/versions`, {
      method: 'POST',
      headers: { Cookie: ownerCookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({ label: 'First checkpoint' }),
    }, env);
    expect(manualRes.status).toBe(201);
    const manual = await manualRes.json() as any;
    expect(manual.version.label).toBe('First checkpoint');
    expect(manual.version.source).toBe('manual');
    expect(manual.version.wordCount).toBeGreaterThan(0);

    const listRes = await app.request(`/api/documents/${doc.id}/versions`, {
      headers: { Cookie: ownerCookie },
    }, env);
    const list = await listRes.json() as any;
    expect(list.versions.length).toBe(2);

    const detailRes = await app.request(`/api/documents/${doc.id}/versions/${manual.version.id}`, {
      headers: { Cookie: ownerCookie },
    }, env);
    expect(detailRes.status).toBe(200);
    const detail = await detailRes.json() as any;
    expect(detail.version.content).toBe('# Version one');

    // Change current content, then restore the checkpoint
    await app.request(`/api/documents/${doc.id}`, {
      method: 'PATCH',
      headers: { Cookie: ownerCookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({ content: '# Version two' }),
    }, env);

    const restoreRes = await app.request(`/api/documents/${doc.id}/versions/${manual.version.id}/restore`, {
      method: 'POST',
      headers: { Cookie: ownerCookie, 'Content-Type': 'application/json' },
    }, env);
    expect(restoreRes.status).toBe(200);
    const restored = await restoreRes.json() as any;
    expect(restored.content).toBe('# Version one');

    const docAfter = await app.request(`/api/documents/${doc.id}`, { headers: { Cookie: ownerCookie } }, env);
    const docAfterData = await docAfter.json() as any;
    expect(docAfterData.content).toBe('# Version one');

    // Current state was backed up, and the restore was recorded
    const listAfterRes = await app.request(`/api/documents/${doc.id}/versions`, {
      headers: { Cookie: ownerCookie },
    }, env);
    const listAfter = await listAfterRes.json() as any;
    const sources = listAfter.versions.map((v: any) => v.source);
    expect(sources).toContain('restore-backup');
    expect(sources).toContain('restore');

    const backup = listAfter.versions.find((v: any) => v.source === 'restore-backup');
    const backupDetailRes = await app.request(`/api/documents/${doc.id}/versions/${backup.id}`, {
      headers: { Cookie: ownerCookie },
    }, env);
    const backupDetail = await backupDetailRes.json() as any;
    expect(backupDetail.version.content).toBe('# Version two');

    // Viewer is locked out of history
    const inviteViewerRes = await app.request(`/api/documents/${doc.id}/shares`, {
      method: 'POST',
      headers: { Cookie: ownerCookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: alice.email, role: 'viewer' }),
    }, env);
    expect(inviteViewerRes.status).toBe(201);
    const inviteViewerData = await inviteViewerRes.json() as any;
    const aliceShareUserId = inviteViewerData.share.user_id;
    // First access adopts the invited placeholder account
    await app.request(`/api/documents/${doc.id}`, { headers: { Cookie: aliceCookie } }, env);

    const viewerList = await app.request(`/api/documents/${doc.id}/versions`, {
      headers: { Cookie: aliceCookie },
    }, env);
    expect(viewerList.status).toBe(403);
    const viewerCreate = await app.request(`/api/documents/${doc.id}/versions`, {
      method: 'POST',
      headers: { Cookie: aliceCookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({ label: 'nope' }),
    }, env);
    expect(viewerCreate.status).toBe(403);
    const viewerRestore = await app.request(`/api/documents/${doc.id}/versions/${manual.version.id}/restore`, {
      method: 'POST',
      headers: { Cookie: aliceCookie, 'Content-Type': 'application/json' },
    }, env);
    expect(viewerRestore.status).toBe(403);

    // Editor may save snapshots but not restore
    await app.request(`/api/documents/${doc.id}/shares/${aliceShareUserId}`, {
      method: 'PATCH',
      headers: { Cookie: ownerCookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({ role: 'editor' }),
    }, env);
    const editorCreate = await app.request(`/api/documents/${doc.id}/versions`, {
      method: 'POST',
      headers: { Cookie: aliceCookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({ label: 'Editor checkpoint' }),
    }, env);
    expect(editorCreate.status).toBe(201);
    const editorRestore = await app.request(`/api/documents/${doc.id}/versions/${manual.version.id}/restore`, {
      method: 'POST',
      headers: { Cookie: aliceCookie, 'Content-Type': 'application/json' },
    }, env);
    expect(editorRestore.status).toBe(403);

    // Stranger has no access at all
    const strangerList = await app.request(`/api/documents/${doc.id}/versions`, {
      headers: { Cookie: strangerCookie },
    }, env);
    expect(strangerList.status).toBe(403);
  });

  it('Phase 5 Part 1: Workspace HTML renders the History tab, version modal, and diff styles', async () => {
    const ownerCookie = await makeCookie(owner);
    const res = await app.request('/app', { headers: { Cookie: ownerCookie } }, env);
    const html = await res.text();

    expect(html).toContain('id="inspector-tab-btn-history"');
    expect(html).toContain('id="inspector-tab-history"');
    expect(html).toContain('id="drawer-versions-list"');
    expect(html).toContain('id="version-label-input"');
    expect(html).toContain('id="save-version-btn"');
    expect(html).toContain('id="version-preview-modal"');
    expect(html).toContain('id="version-preview-body"');
    expect(html).toContain('id="version-restore-btn"');
    expect(html).toContain('loadVersions');
    expect(html).toContain('renderVersionsList');
    expect(html).toContain('saveManualVersion');
    expect(html).toContain('openVersionPreview');
    expect(html).toContain('renderVersionDiffHtml');
    expect(html).toContain('restoreSelectedVersion');
    expect(html).toContain('closeVersionPreview');
    expect(html).toContain('body.theme-light #suggestions-drawer .inspector-tab-active.tab-sky');
    expect(html).toContain('.version-line-add');
    expect(html).toContain('.version-line-del');
    expect(html).toContain('body.theme-light #version-preview-modal .version-modal-card');
    expect(html).toContain('body.theme-light #version-preview-modal #version-preview-body pre');
    expect(html).toContain('body.theme-light #version-preview-modal .version-tab-active');
  });

  it('Phase 5 Part 2: Workspace HTML renders export menu and version export actions', async () => {
    const ownerCookie = await makeCookie(owner);
    const res = await app.request('/app', { headers: { Cookie: ownerCookie } }, env);
    const html = await res.text();

    expect(html).toContain('id="export-btn"');
    expect(html).toContain('id="export-menu"');
    expect(html).toContain('Markdown (.md)');
    expect(html).toContain('HTML (.html)');
    expect(html).toContain('Print / Save as PDF');
    expect(html).toContain('Export a version...');
    expect(html).toContain('id="version-export-md"');
    expect(html).toContain('id="version-export-html"');
    expect(html).toContain('exportCurrentDocument');
    expect(html).toContain('printCurrentDocument');
    expect(html).toContain('openHistoryForExport');
    expect(html).toContain('exportSelectedVersion');
    expect(html).toContain('buildExportHtml');
    expect(html).toContain('sanitizeExportHtml');
    expect(html).toContain('sanitizeExportHtml(parsed)');
    expect(html).toContain('safeExportFileName');
    expect(html).toContain('body.theme-light #export-menu');
    expect(html).toContain('body.theme-light #export-btn');
  });
});



