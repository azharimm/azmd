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
    expect(html).toContain('html[data-theme="light"] a[href="/auth/logout"]:hover');
    expect(html).toContain('#fee2e2');
    expect(html).toContain('#e11d48');
    expect(html).toContain('Open Workspace');
  });

  it('Issue 4: landing page mockup isolates avatars from "3 editing" text to prevent overlapping', async () => {
    const res = await app.request('/');
    expect(res.status).toBe(200);
    const html = await res.text();

    // "3 editing" must sit next to .av-stack as a sibling, not inside .av-stack
    expect(html).toContain('<span class="av-stack">');
    expect(html).toContain('<span class="editing">3 editing</span>');
    expect(html).toMatch(/<span class="av-stack">[\s\S]*?<\/span><\/span>\s*<span class="editing">3 editing<\/span>/);
  });

  it('Issue 5: landing page desktop navigation links remain visible on hover in light mode', async () => {
    const res = await app.request('/');
    expect(res.status).toBe(200);
    const html = await res.text();

    expect(html).toContain('.nav-links a:hover,.nav-links a.on{color:var(--text)}');
    expect(html).toContain('html[data-theme="light"]');
    expect(html).toContain('--text:var(--slate-900)');
  });

  it('renders Tanggap AI support chat widget script and CSP permits it', async () => {
    const res = await app.request('/');
    expect(res.status).toBe(200);
    const html = await res.text();

    expect(html).toContain('src="https://tanggap-ai-sandbox.azhari-marzan.workers.dev/widget.js"');
    expect(html).toContain('data-organization-id="org_ba7d4f2db78a4647a004"');
    expect(html).toContain('defer');

    const csp = res.headers.get('Content-Security-Policy');
    expect(csp).toContain('https://tanggap-ai-sandbox.azhari-marzan.workers.dev');
    expect(csp).toContain("media-src 'self' data: blob: https:");
    expect(res.headers.get('Permissions-Policy')).toContain('microphone=(self)');
  });

  it('Fase 3 workspace redesign: ships design tokens, sliding view segmented control, split handle, and theme sync', async () => {
    const session = await signSession({
      userId: 'usr_owner_f3',
      email: 'owner@example.com',
      name: 'Owner F3',
      avatar: 'https://example.com/avatar.png',
      provider: 'dev',
    }, env.SESSION_SECRET);

    const res = await app.request('/app', {
      headers: { Cookie: 'marksync_session=' + session }
    }, env);
    expect(res.status).toBe(200);
    const html = await res.text();

    expect(html).toContain('--brand-500:#10b981');
    expect(html).toContain('id="view-seg"');
    expect(html).toContain('id="view-seg-thumb"');
    expect(html).toContain('id="split-handle"');
    expect(html).toContain('initSplitHandle');
    expect(html).toContain("document.documentElement.setAttribute('data-theme', isLight ? 'light' : 'dark')");
    expect(html).toContain('html[data-theme="light"] #share-btn');
    expect(html).toContain('id="mobile-subbar"');
    expect(html).toContain('id="sync-pill"');
    expect(html).toContain('class="inspector-tabs-inner"');
    expect(html).toContain('class="share-m-head"');
  });

  it('landing page substitutes all {{LOCKUP}}, {{LOGO_BIG}}, {{Y}}, {{N}} placeholders without leftover braces', async () => {
    const res = await app.request('/');
    expect(res.status).toBe(200);
    const html = await res.text();

    expect(html).not.toContain('{{LOCKUP}}');
    expect(html).not.toContain('{{LOGO}}');
    expect(html).not.toContain('{{LOGO_BIG}}');
    expect(html).not.toContain('{{Y}}');
    expect(html).not.toContain('{{N}}');
    expect(html).not.toContain('{<svg');
    expect(html).not.toContain('{<span class="yes"');
    expect(html).not.toContain('{<span class="nope"');
  });

  it('removes pane-header Live badges, prevents duplicate theme toggle visibility, and includes workspace transitions', async () => {
    const session = await signSession({
      userId: 'u_ui_polish',
      email: 'polish@example.com',
      name: 'Polish Tester',
      avatar: 'https://example.com/avatar.png',
      provider: 'dev',
    }, env.SESSION_SECRET);

    const res = await app.request('/app', {
      headers: { Cookie: 'marksync_session=' + session }
    }, env);
    expect(res.status).toBe(200);
    const html = await res.text();

    // 1. Live badges removed from Markdown Source & Rendered Preview headers
    expect(html).not.toContain('id="editor-sync-badge"');
    expect(html).not.toContain('Rendered Preview</span>\n            <span class="size-1 rounded-full bg-slate-700"></span>');
    expect(html).toContain('id="sync-pill"');

    // 2. Single visible theme toggle button per breakpoint
    expect(html).toContain('#m-theme-btn { display: none !important; }');
    expect(html).toContain('#theme-toggle-btn { display: none !important; }');

    // 3. Smooth animations & transitions present
    expect(html).toContain('main.app-main[data-view="raw"]');
    expect(html).toContain('#doc-sidebar.side-closed');
    expect(html).toContain('#suggestions-drawer.insp-open');
    expect(html).toContain('.app-pop-menu.is-open');
    expect(html).toContain('.app-modal.is-open');
    expect(html).toContain('.app-modal > div');
    expect(html).not.toContain('#share-modal > div, #delete-modal > div');
    expect(html).toContain('.app-toast.is-open');
    expect(html).toContain('.doc-hover');
    expect(html).toContain('#share-btn::after');

    // 4. Persists view mode across reloads in localStorage
    expect(html).toContain("const LAYOUT_STORAGE_KEY = 'marksync_layout'");
    expect(html).toContain('localStorage.setItem(LAYOUT_STORAGE_KEY, mode)');
    expect(html).toContain('setLayout(currentLayout, false, false)');

    // 5. Collaborative remote cursor label uses app sans font instead of serif baseTheme default
    expect(html).toContain('.cm-editor .cm-ySelectionInfo');
    expect(html).toContain("font-family: var(--font-sans, 'Plus Jakarta Sans'");

    // 6. Sidebar loading skeleton respects light mode immediately
    expect(html).toContain('html[data-theme="light"] #sidebar-docs-loading [class*="bg-slate-800"]');
    expect(html).toContain('body.theme-light #sidebar-docs-loading [class*="bg-slate-800"]');

    // 7. AzMD branding & wordmark in workspace
    expect(html).toContain('<title>AzMD Workspace</title>');
    expect(html).toContain('href="/azmd-logo.svg"');
    expect(html).toContain('class="azmd-wordmark"');
  });
});
