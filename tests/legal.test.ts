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
    expect(html).toContain('<title>Terms of Service — AzMD</title>');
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
    expect(html).toContain('class="legal-tab is-active" aria-current="page">Terms of Service</a>');
    expect(html).toContain('html[data-theme="light"]');

    // No Tanggap AI chat support widget
    expect(html).not.toContain('tanggapi.my.id');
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
    expect(html).toContain('<title>Privacy Policy — AzMD</title>');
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
    expect(html).toContain('Data Retention, Export & Deletion');
    expect(html).toContain('Your Privacy Rights');
    expect(html).toContain('privacy@marksync.my.id');
    expect(html).toContain('https://marksync.my.id/privacy');

    // Tab highlight
    expect(html).toContain('class="legal-tab is-active" aria-current="page">Privacy Policy</a>');
    expect(html).toContain('html[data-theme="light"]');

    // No Tanggap AI chat support widget
    expect(html).not.toContain('tanggapi.my.id');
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
    expect(html).toContain('html[data-theme="light"]');
    expect(html).toContain('--muted:var(--slate-500)');
    expect(html).toContain('.foot nav a:hover{color:var(--text)}');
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

  it('GET /robots.txt serves directives for search crawlers with sitemap declaration', async () => {
    const res = await app.request('/robots.txt', {}, env);
    expect(res.status).toBe(200);
    expect(res.headers.get('Content-Type')).toContain('text/plain');

    const txt = await res.text();
    expect(txt).toContain('User-agent: *');
    expect(txt).toContain('Allow: /');
    expect(txt).toContain('Allow: /terms');
    expect(txt).toContain('Allow: /privacy');
    expect(txt).toContain('Disallow: /app');
    expect(txt).toContain('Disallow: /api/');
    expect(txt).toContain('Disallow: /auth/');
    expect(txt).toContain('Sitemap: https://marksync.my.id/sitemap.xml');
  });

  it('GET /sitemap.xml serves XML sitemap with landing, terms, and privacy pages', async () => {
    const res = await app.request('/sitemap.xml', {}, env);
    expect(res.status).toBe(200);
    expect(res.headers.get('Content-Type')).toContain('xml');

    const xml = await res.text();
    expect(xml).toContain('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">');
    expect(xml).toContain('<loc>https://marksync.my.id/</loc>');
    expect(xml).toContain('<loc>https://marksync.my.id/terms</loc>');
    expect(xml).toContain('<loc>https://marksync.my.id/privacy</loc>');
  });

  it('GET /apple-touch-icon.png serves raster 180x180 PNG and head links are present', async () => {
    const iconRes = await app.request('/apple-touch-icon.png', {}, env);
    expect(iconRes.status).toBe(200);
    expect(iconRes.headers.get('Content-Type')).toContain('image/png');
    const bytes = await iconRes.arrayBuffer();
    expect(bytes.byteLength).toBeGreaterThan(100);

    // Verify presence in landing page, legal page, and workspace app
    const landingRes = await app.request('/', {}, env);
    expect(await landingRes.text()).toContain('rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png"');

    const legalRes = await app.request('/terms', {}, env);
    expect(await legalRes.text()).toContain('rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png"');

    const session = await signSession({
      userId: 'usr_owner_icon',
      email: 'owner@example.com',
      name: 'Owner Icon',
      avatar: 'https://example.com/avatar.png',
      provider: 'dev',
    }, env.SESSION_SECRET);
    const appRes = await app.request('/app', { headers: { Cookie: 'marksync_session=' + session } }, env);
    expect(await appRes.text()).toContain('rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png"');
  });

  it('serves AzMD logo, lockup, and favicon across endpoints and navbar', async () => {
    const logoRes = await app.request('/azmd-logo.svg', {}, env);
    expect(logoRes.status).toBe(200);
    const svg = await logoRes.text();
    expect(svg).toContain('viewBox="0 0 64 64"');
    expect(svg).toContain('#10B981');

    const legacyLogoRes = await app.request('/marksync-logo.svg', {}, env);
    expect(legacyLogoRes.status).toBe(200);

    const icoRes = await app.request('/favicon.ico', {}, env);
    expect(icoRes.status).toBe(200);
    expect(icoRes.headers.get('Content-Type')).toContain('image/x-icon');

    const landing = await (await app.request('/', {}, env)).text();
    expect(landing).toContain('viewBox="0 0 64 64"');
    expect(landing).toContain('class="azmd-lockup"');
    expect(landing).toContain('#10B981');
  });
});
