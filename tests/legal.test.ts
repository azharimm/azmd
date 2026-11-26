import { describe, expect, it } from 'bun:test';
import { app } from '../src/index.js';
import { signSession } from '../src/utils/auth.js';

describe('Privacy Policy & Terms of Service Suite', () => {
  const env = { SESSION_SECRET: 'marksync-dev-secret-key-do-not-use-in-prod' };

  it('GET /terms renders Terms of Service page with expected sections and active tab', async () => {
    const res = await app.request('/terms', {}, env);
    expect(res.status).toBe(200);
    expect(res.headers.get('Content-Type')).toContain('text/html');

    const html = await res.text();
    expect(html).toContain('<title>Terms of Service — MarkSync</title>');
    expect(html).toMatch(/<h1[^>]*>Terms of Service<\/h1>/);
    expect(html).toContain('Terms Summary at a Glance');
    expect(html).toContain('Acceptance of Terms');
    expect(html).toContain('Content Ownership & Intellectual Property');
    expect(html).toContain('You retain 100% ownership of your content');
    expect(html).toContain('Sharing, Roles & Public Links');
    expect(html).toContain('Acceptable Use Policy');
    expect(html).toContain('Disclaimers & Limitation of Liability');
    expect(html).toContain('Contact & Inquiries');
    expect(html).toContain('https://marksync.my.id/terms');

    // Tab highlight
    expect(html).toContain('Terms of Service</a>');
    expect(html).toContain('Privacy Policy</a>');
    expect(html).toContain('bg-brand-500 text-slate-950 font-bold shadow-xs">Terms of Service');

    // Tanggap AI chat support widget
    expect(html).toContain('src="https://tanggapi.my.id/widget.js"');
  });

  it('GET /terms-of-service permanently redirects (301) to /terms', async () => {
    const res = await app.request('/terms-of-service', {}, env);
    expect(res.status).toBe(301);
    expect(res.headers.get('Location')).toBe('/terms');
  });

  it('GET /privacy renders Privacy Policy page with expected sections and active tab', async () => {
    const res = await app.request('/privacy', {}, env);
    expect(res.status).toBe(200);
    expect(res.headers.get('Content-Type')).toContain('text/html');

    const html = await res.text();
    expect(html).toContain('<title>Privacy Policy — MarkSync</title>');
    expect(html).toMatch(/<h1[^>]*>Privacy Policy<\/h1>/);
    expect(html).toContain('Privacy Summary at a Glance');
    expect(html).toContain('Information We Collect');
    expect(html).toContain('Account & Authentication Information');
    expect(html).toContain('Google OAuth 2.0');
    expect(html).toContain('Documents, Content & Collaboration Data');
    expect(html).toContain('How We Use Your Information');
    expect(html).toContain('Real-Time Multiplayer Synchronization');
    expect(html).toContain('Third-Party Sub-Processors');
    expect(html).toContain('Cloudflare, Inc.');
    expect(html).toContain('Tanggap AI');
    expect(html).toContain('Data Retention, Export & Deletion');
    expect(html).toContain('Your Privacy Rights');
    expect(html).toContain('privacy@marksync.my.id');
    expect(html).toContain('https://marksync.my.id/privacy');

    // Tab highlight
    expect(html).toContain('bg-brand-500 text-slate-950 font-bold shadow-xs">Privacy Policy');

    // Tanggap AI chat support widget
    expect(html).toContain('src="https://tanggapi.my.id/widget.js"');
  });

  it('GET /privacy-policy permanently redirects (301) to /privacy', async () => {
    const res = await app.request('/privacy-policy', {}, env);
    expect(res.status).toBe(301);
    expect(res.headers.get('Location')).toBe('/privacy');
  });

  it('renders authenticated user profile in legal navigation when session exists', async () => {
    const session = await signSession({
      userId: 'usr_legal_test',
      email: 'legal@example.com',
      name: 'Legal Tester',
      avatar: 'https://example.com/legal-avatar.png',
      provider: 'dev',
    }, env.SESSION_SECRET);

    const res = await app.request('/privacy', {
      headers: { Cookie: 'marksync_session=' + session }
    }, env);
    expect(res.status).toBe(200);
    const html = await res.text();

    expect(html).toContain('href="/app"');
    expect(html).toContain('Workspace');
    expect(html).toContain('https://example.com/legal-avatar.png');
  });

  it('landing page footer links to Terms of Service and Privacy Policy', async () => {
    const res = await app.request('/', {}, env);
    expect(res.status).toBe(200);
    const html = await res.text();

    expect(html).toContain('href="/terms"');
    expect(html).toContain('Terms of Service</a>');
    expect(html).toContain('href="/privacy"');
    expect(html).toContain('Privacy Policy</a>');
    expect(html).toContain('body.theme-light footer a');
    expect(html).toContain('#64748b !important');
  });

  it('workspace user menu in appHtml links to Terms of Service and Privacy Policy', async () => {
    const session = await signSession({
      userId: 'usr_owner_menu',
      email: 'owner@example.com',
      name: 'Owner Menu',
      avatar: 'https://example.com/avatar.png',
      provider: 'dev',
    }, env.SESSION_SECRET);

    const res = await app.request('/app', {
      headers: { Cookie: 'marksync_session=' + session }
    }, env);
    expect(res.status).toBe(200);
    const html = await res.text();

    expect(html).toContain('href="/terms"');
    expect(html).toContain('href="/privacy"');
    expect(html).toContain('Terms of Service');
    expect(html).toContain('Privacy Policy');
  });
});
