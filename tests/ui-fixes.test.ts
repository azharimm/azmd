import { describe, expect, it } from 'bun:test';
import { app } from '../src/index.js';
import { signSession } from '../src/utils/auth.js';

describe('UI Polish & Responsive Issues', () => {
  const env = { SESSION_SECRET: 'marksync-dev-secret-key-do-not-use-in-prod' };

  it('Issue 1: workspace sidebar toggle has light-mode hover override and clean contrast', async () => {
    const session = await signSession({
      userId: 'usr_owner',
      email: 'owner@example.com',
      name: 'Owner User',
      avatar: 'https://example.com/avatar.png',
      provider: 'dev',
    }, env.SESSION_SECRET);

    const res = await app.request('/app', {
      headers: { Cookie: 'marksync_session=' + session }
    }, env);
    expect(res.status).toBe(200);
    const html = await res.text();

    expect(html).toContain('id="sidebar-toggle-btn"');
    expect(html).toContain('body.theme-light #sidebar-toggle-btn:hover');
    expect(html).toContain('body.theme-light #doc-sidebar button[title="Close sidebar"]:hover');
  });

  it('Issue 2: mobile view header buttons are responsive and do not collide', async () => {
    const session = await signSession({
      userId: 'usr_owner',
      email: 'owner@example.com',
      name: 'Owner User',
      avatar: 'https://example.com/avatar.png',
      provider: 'dev',
    }, env.SESSION_SECRET);

    const res = await app.request('/app', {
      headers: { Cookie: 'marksync_session=' + session }
    }, env);
    const html = await res.text();

    // Left container is responsive and doc title is protected from visual overflow
    expect(html).toContain('class="flex items-center gap-1 sm:gap-2 min-w-0"');
    expect(html).toContain('class="flex items-center gap-1 sm:gap-1.5 min-w-0 overflow-hidden"');
    // Collaborator avatars are hidden on small mobile viewports
    expect(html).toContain('id="collab-presence" class="hidden md:flex');
    // Export dropdown and theme toggle are hidden on small viewports in the topbar
    expect(html).toMatch(/id="export-btn"[\s\S]*?hidden sm:block|hidden sm:block[\s\S]*?id="export-btn"/);
    expect(html).toContain('id="theme-toggle-btn"');
    expect(html).toContain('hidden sm:inline-flex');
    // Export and theme actions are cleanly available inside the mobile user menu
    expect(html).toContain('id="google-menu"');
    expect(html).toContain('exportCurrentDocument(\'md\')');
  });

  it('mode switcher dropdown is accessible and not clipped by overflow-hidden on outer container', async () => {
    const session = await signSession({
      userId: 'usr_owner',
      email: 'owner@example.com',
      name: 'Owner User',
      avatar: 'https://example.com/avatar.png',
      provider: 'dev',
    }, env.SESSION_SECRET);

    const res = await app.request('/app', {
      headers: { Cookie: 'marksync_session=' + session }
    }, env);
    const html = await res.text();

    // Mode switcher button and dropdown exist
    expect(html).toContain('id="mode-switcher-container"');
    expect(html).toContain('id="mode-switcher-btn"');
    expect(html).toContain('onclick="toggleModeDropdown(event)"');
    expect(html).toContain('id="mode-dropdown"');
    expect(html).toContain('onclick="setEditorMode(\'editing\')"');
    expect(html).toContain('onclick="setEditorMode(\'suggesting\')"');
    expect(html).toContain('onclick="setEditorMode(\'viewing\')"');

    // Ensure the parent container of mode-switcher-container does not have overflow-hidden
    const headerLeftMatch = html.match(/<div class="([^"]*?)">\s*<button id="sidebar-toggle-btn"[\s\S]*?<div id="mode-switcher-container"/);
    expect(headerLeftMatch).not.toBeNull();
    if (headerLeftMatch) {
      expect(headerLeftMatch[1]).not.toContain('overflow-hidden');
    }
  });

  it('Issue 3: landing page logout button has dedicated light mode hover styling', async () => {
    const session = await signSession({
      userId: 'usr_test',
      email: 'test@example.com',
      name: 'Test User',
      avatar: 'https://example.com/avatar.png',
      provider: 'dev',
    }, env.SESSION_SECRET);

    const res = await app.request('/', {
      headers: { Cookie: 'marksync_session=' + session }
    }, env);
    expect(res.status).toBe(200);
    const html = await res.text();

    expect(html).toContain('a[href="/auth/logout"]');
    expect(html).toContain('body.theme-light a[href="/auth/logout"]:hover');
    expect(html).toContain('#fee2e2');
    expect(html).toContain('#e11d48');
  });

  it('Issue 4: landing page mockup isolates avatars from "3 editing" text to prevent overlapping', async () => {
    const res = await app.request('/');
    expect(res.status).toBe(200);
    const html = await res.text();

    // "3 editing" must NOT be a direct child of -space-x-2
    expect(html).toContain('class="flex items-center gap-2 shrink-0"');
    expect(html).toContain('class="flex items-center -space-x-2"');
    expect(html).toContain('<span class="hidden sm:inline text-[10px] text-slate-500 font-medium">3 editing</span>');
    expect(html).toMatch(/class="flex items-center -space-x-2">[\s\S]*?<\/div>\s*<span class="hidden sm:inline text-\[10px\] text-slate-500 font-medium">3 editing<\/span>/);
    // Light mode ring color
    expect(html).toContain('body.theme-light #editor-mockup .mockup-avatar');
    expect(html).toContain('--tw-ring-color: #f1f5f9');
  });

  it('Issue 5: landing page desktop navigation links remain visible on hover in light mode', async () => {
    const res = await app.request('/');
    expect(res.status).toBe(200);
    const html = await res.text();

    expect(html).toContain('body.theme-light header nav a:hover');
    expect(html).toContain('body.theme-light header nav a');
    expect(html).toContain('#0f172a !important');
  });

  it('renders Tanggap AI support chat widget script and CSP permits it', async () => {
    const res = await app.request('/');
    expect(res.status).toBe(200);
    const html = await res.text();

    expect(html).toContain('src="https://tanggapi.my.id/widget.js"');
    expect(html).toContain('data-organization-id="org_ed23e8c8451b492f88c9"');
    expect(html).toContain('defer');

    const csp = res.headers.get('Content-Security-Policy');
    expect(csp).toContain('https://tanggapi.my.id');
  });
});
