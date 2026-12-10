import { describe, expect, it } from 'bun:test';
import { app } from '../src/index.js';
import {
  signSession,
  verifySession,
  buildGoogleAuthUrl,
  type UserSession,
} from '../src/utils/auth.js';

describe('MarkSync Phase 1 — Auth & Landing Page Suite', () => {
  it('GET /api/health should return 200 with status ok and phase info', async () => {
    const res = await app.request('/api/health');
    expect(res.status).toBe(200);
    const data = await res.json() as any;
    expect(data.status).toBe('ok');
    expect(data.name).toBe('AzMD');
    expect(data.phase).toContain('Phase 3');
  });

  it('GET /logo.svg should return SVG logo with correct Content-Type', async () => {
    const res = await app.request('/logo.svg');
    expect(res.status).toBe(200);
    expect(res.headers.get('Content-Type')).toContain('image/svg+xml');
    const svg = await res.text();
    expect(svg).toContain('<svg');
    expect(svg).toContain('viewBox="0 0 64 64"');
    expect(svg).toContain('#10B981');
  });

  it('GET / should render Landing Page with refined UI for anonymous visitor', async () => {
    const res = await app.request('/');
    expect(res.status).toBe(200);
    const html = await res.text();
    expect(html).toContain('AzMD');
    expect(html).toContain('class="azmd-lockup"');
    expect(html).toContain('Start Collaborating (Free)');
    expect(html.replace(/<[^>]+>/g, '')).toContain('Sub-15ms CRDT Multiplayer');
    expect(html).not.toContain('Interactive Demo');
    expect(html).not.toContain('Continue with Google');
  });

  it('GET /app should redirect anonymous visitor to /?login=required', async () => {
    const res = await app.request('/app');
    expect(res.status).toBe(302);
    expect(res.headers.get('Location')).toBe('/?login=required');
  });

  it('GET /auth/me should return authenticated: false when no session', async () => {
    const res = await app.request('/auth/me');
    expect(res.status).toBe(200);
    const data = await res.json() as any;
    expect(data.authenticated).toBe(false);
    expect(data.user).toBeNull();
  });

  it('GET /auth/google without GOOGLE_CLIENT_ID should show setup guidance & dev login', async () => {
    const res = await app.request('/auth/google');
    expect(res.status).toBe(200);
    const html = await res.text();
    expect(html).toContain('Google OAuth Setup');
    expect(html).toContain('GOOGLE_CLIENT_ID not detected');
    expect(html).toContain('/auth/dev-login');
  });

  it('buildGoogleAuthUrl should format valid Google OAuth URL', () => {
    const url = buildGoogleAuthUrl('test-client-id', 'http://localhost:3001/auth/google/callback', 'state-123');
    expect(url).toContain('https://accounts.google.com/o/oauth2/v2/auth');
    expect(url).toContain('client_id=test-client-id');
    expect(url).toContain('state=state-123');
    expect(url).toContain('response_type=code');
    expect(url).toContain('scope=openid+email+profile');
  });

  it('GET /auth/dev-login should set session cookie and redirect to /app', async () => {
    const res = await app.request('/auth/dev-login');
    expect(res.status).toBe(302);
    expect(res.headers.get('Location')).toBe('/app');
    const setCookie = res.headers.get('Set-Cookie');
    expect(setCookie).toBeTruthy();
    expect(setCookie).toContain('marksync_session=');
    expect(setCookie).toContain('HttpOnly');
  });

  it('Session signing and verification with HMAC-SHA256 should prevent tampering', async () => {
    const secret = 'super-secret-test-key-32chars-ok!';
    const userSession: UserSession = {
      userId: 'usr_123',
      name: 'Test Tester',
      email: 'test@example.com',
      avatar: 'https://example.com/avatar.png',
      provider: 'dev',
      exp: Math.floor(Date.now() / 1000) + 3600,
    };

    const token = await signSession(userSession, secret);
    expect(token).toContain('.');

    // Valid verification
    const verified = await verifySession(token, secret);
    expect(verified).not.toBeNull();
    expect(verified?.email).toBe('test@example.com');
    expect(verified?.userId).toBe('usr_123');

    // Tampered payload
    const [payload, sig] = token.split('.');
    const tamperedPayload = Buffer.from(JSON.stringify({ ...userSession, email: 'hacker@evil.com' })).toString('base64url');
    const tamperedToken = `${tamperedPayload}.${sig}`;
    const tamperedResult = await verifySession(tamperedToken, secret);
    expect(tamperedResult).toBeNull();

    // Wrong secret
    const wrongSecretResult = await verifySession(token, 'different-secret-key-32chars-min!!');
    expect(wrongSecretResult).toBeNull();
  });

  it('GET /auth/me with session cookie should return authenticated: true and user profile', async () => {
    // Perform dev-login to obtain cookie
    const loginRes = await app.request('/auth/dev-login');
    const rawCookie = loginRes.headers.get('Set-Cookie') || '';
    const cookieHeader = rawCookie.split(';')[0] || '';

    const meRes = await app.request('/auth/me', {
      headers: {
        Cookie: cookieHeader,
      },
    });

    expect(meRes.status).toBe(200);
    const data = await meRes.json() as any;
    expect(data.authenticated).toBe(true);
    expect(data.user.name).toBe('Azhari Muhammad M');
    expect(data.user.email).toBe('azhari.marzan@gmail.com');
  });

  it('GET /app with session cookie should return 200 and render authenticated workspace', async () => {
    const loginRes = await app.request('/auth/dev-login');
    const rawCookie = loginRes.headers.get('Set-Cookie') || '';
    const cookieHeader = rawCookie.split(';')[0] || '';

    const appRes = await app.request('/app', {
      headers: {
        Cookie: cookieHeader,
      },
    });

    expect(appRes.status).toBe(200);
    const html = await appRes.text();
    expect(html).toContain('Azhari Muhammad M');
    expect(html).toContain('azhari.marzan@gmail.com');
    expect(html).toContain('cm-editor');
    expect(html).toContain('collab-presence');
    expect(html).toContain('/assets/collab.bundle.js');
    expect(html).toContain('doc-sidebar');

    // Ensure the embedded client-side script has zero syntax errors
    const match = html.match(/<script type="module">([\s\S]*?)<\/script>/);
    expect(match).not.toBeNull();
    const script = match![1] as string;
    const transpiler = new Bun.Transpiler({ loader: 'js' });
    expect(() => transpiler.transformSync(script)).not.toThrow();
  });

  it('GET /auth/logout should clear session cookie and redirect to /?logged_out=1', async () => {
    const res = await app.request('/auth/logout');
    expect(res.status).toBe(302);
    expect(res.headers.get('Location')).toBe('/?logged_out=1');
    const setCookie = res.headers.get('Set-Cookie');
    expect(setCookie).toBeTruthy();
    expect(setCookie).toContain('Max-Age=0');
  });

  it('GET /auth/google/callback should reject invalid or missing state', async () => {
    const res = await app.request('/auth/google/callback?code=mock_code&state=random_unmatched_state');
    expect(res.status).toBe(400);
    const text = await res.text();
    expect(text).toContain('Invalid or expired OAuth state parameter');
  });
});
