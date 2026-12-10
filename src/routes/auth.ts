import { Hono } from 'hono';
import { TAILWIND_CSS_VERSION } from '../generated/tailwindCss.js';
import { ensureUser } from '../utils/user.js';
import {
  getSession,
  setSession,
  clearSession,
  getOAuthStateCookie,
  setOAuthStateCookie,
  clearOAuthStateCookie,
  getGoogleOAuthCredentials,
  buildGoogleAuthUrl,
  exchangeGoogleCode,
  fetchGoogleUserInfo,
  type UserSession,
} from '../utils/auth.js';

export const authRoutes = new Hono();

/** Only allow same-origin relative paths for post-login redirects. */
function safeNext(next: unknown): string {
  if (typeof next !== 'string') return '';
  if (!next.startsWith('/') || next.startsWith('//')) return '';
  return next;
}

// 1. Google OAuth Entry Point
authRoutes.get('/google', (c) => {
  const { clientId, redirectUri } = getGoogleOAuthCredentials(c);
  const next = safeNext(c.req.query('next'));

  if (!clientId) {
    // If Google Client ID is not configured yet, show guidance + instant dev login option
    const devUrl = `${new URL(c.req.url).origin}/auth/dev-login${next ? `?next=${encodeURIComponent(next)}` : ''}`;
    return c.html(`
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>AzMD — Google OAuth Configuration</title>
        <link rel="icon" type="image/svg+xml" href="/azmd-logo.svg">
        <link rel="stylesheet" href="/tailwind.css?v=${TAILWIND_CSS_VERSION}">
        <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;600;700;800&family=JetBrains+Mono:wght@400;600&display=swap" rel="stylesheet">
      </head>
      <body class="bg-slate-950 text-slate-100 min-h-screen flex items-center justify-center p-4 font-['Plus_Jakarta_Sans',sans-serif]">
        <div class="max-w-md w-full bg-slate-900 border border-slate-800 rounded-2xl p-6 sm:p-8 shadow-2xl space-y-6">
          <div class="flex items-center gap-3">
            <div class="size-10 rounded-xl bg-brand-500/20 border border-brand-500/30 flex items-center justify-center text-brand-400 font-bold font-mono">
              #
            </div>
            <div>
              <h1 class="text-lg font-bold text-white">Google OAuth Setup</h1>
              <p class="text-xs text-slate-400">AzMD Authentication Service</p>
            </div>
          </div>

          <div class="p-4 bg-amber-500/10 border border-amber-500/30 rounded-xl text-xs text-amber-300 space-y-2">
            <div class="font-semibold flex items-center gap-1.5">
              <span>⚠️ GOOGLE_CLIENT_ID not detected in environment</span>
            </div>
            <p class="text-slate-300">
              To enable live Google Sign-In, configure <code class="bg-slate-800 px-1 py-0.5 rounded text-amber-200">GOOGLE_CLIENT_ID</code> and <code class="bg-slate-800 px-1 py-0.5 rounded text-amber-200">GOOGLE_CLIENT_SECRET</code> in Cloudflare Worker secrets or local <code class="bg-slate-800 px-1 py-0.5 rounded text-amber-200">.env</code>.
            </p>
          </div>

          <div class="space-y-3">
            <h2 class="text-xs font-semibold uppercase tracking-wider text-slate-400">Authorized Redirect URI:</h2>
            <div class="p-3 bg-slate-950 border border-slate-800 rounded-lg font-mono text-[11px] text-emerald-400 break-all select-all">
              ${redirectUri}
            </div>
          </div>

          <div class="pt-2 border-t border-slate-800 flex flex-col gap-3">
            <a href="${devUrl}" class="w-full py-3 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold text-xs text-center transition flex items-center justify-center gap-2">
              <span>Continue with Dev Account (Azhari M.)</span>
              <span>→</span>
            </a>
            <a href="/" class="w-full py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs text-center transition">
              Back to Landing Page
            </a>
          </div>
        </div>
      </body>
      </html>
    `, 200);
  }

  // Generate crypto-random state string (carry the post-login redirect alongside it)
  const state = crypto.randomUUID();
  setOAuthStateCookie(c, next ? `${state}|${encodeURIComponent(next)}` : state);

  const authUrl = buildGoogleAuthUrl(clientId, redirectUri, state);
  return c.redirect(authUrl);
});

// 2. Google OAuth Callback
authRoutes.get('/google/callback', async (c) => {
  const url = new URL(c.req.url);
  const code = url.searchParams.get('code');
  const state = url.searchParams.get('state');
  const errorParam = url.searchParams.get('error');

  if (errorParam) {
    return c.html(`
      <div style="font-family: sans-serif; padding: 2rem; background: #0f172a; color: #f8fafc; min-height: 100vh;">
        <h2>Google Authentication Error</h2>
        <p style="color: #fb7185;">Error: ${errorParam}</p>
        <a href="/" style="color: #34d399;">Return to Home</a>
      </div>
    `, 400);
  }

  if (!code || !state) {
    return c.text('Missing authorization code or state', 400);
  }

  const expectedStateCookie = getOAuthStateCookie(c);
  const [expectedState, encodedNext] = (expectedStateCookie || '').split('|');
  if (!expectedState || expectedState !== state) {
    return c.text('Invalid or expired OAuth state parameter', 400);
  }
  clearOAuthStateCookie(c);
  let next = '';
  if (encodedNext) {
    try { next = safeNext(decodeURIComponent(encodedNext)); } catch {}
  }

  const { clientId, clientSecret, redirectUri } = getGoogleOAuthCredentials(c);
  if (!clientId || !clientSecret) {
    return c.text('Google OAuth credentials not configured on server', 500);
  }

  const tokenRes = await exchangeGoogleCode(clientId, clientSecret, code, redirectUri);
  if ('error' in tokenRes) {
    return c.html(`
      <div style="font-family: sans-serif; padding: 2rem; background: #0f172a; color: #f8fafc; min-height: 100vh;">
        <h2>Failed to exchange token with Google</h2>
        <p style="color: #fb7185;">${tokenRes.error}</p>
        <a href="/auth/google" style="color: #34d399;">Try Again</a>
      </div>
    `, 500);
  }

  const userInfo = await fetchGoogleUserInfo(tokenRes.access_token);
  if ('error' in userInfo) {
    return c.text(`Failed to get Google profile: ${userInfo.error}`, 500);
  }

  const session: UserSession = {
    userId: `usr_${userInfo.id}`,
    email: userInfo.email,
    name: userInfo.name,
    avatar: userInfo.picture,
    provider: 'google',
    exp: Math.floor(Date.now() / 1000) + 30 * 24 * 60 * 60, // 30 days
  };

  const db = (c.env as any)?.DB;
  if (db) {
    await ensureUser(db, session);
  }

  await setSession(c, session);
  return c.redirect(next || '/app');
});

// 3. Dev Login (for offline development or fast testing)
authRoutes.get('/dev-login', async (c) => {
  const emailParam = c.req.query('email');
  const nameParam = c.req.query('name');
  const session: UserSession = {
    userId: emailParam ? `usr_dev_${crypto.randomUUID().slice(0, 8)}` : 'usr_azharimm',
    email: emailParam || 'azhari.marzan@gmail.com',
    name: nameParam || (emailParam ? (emailParam.split('@')[0] || 'Dev User') : 'Azhari Muhammad M'),
    avatar: emailParam ? '' : 'https://avatars.githubusercontent.com/u/17226807?v=4',
    provider: 'dev',
    exp: Math.floor(Date.now() / 1000) + 30 * 24 * 60 * 60,
  };

  const db = (c.env as any)?.DB;
  if (db) {
    await ensureUser(db, session);
  }

  await setSession(c, session);
  return c.redirect(safeNext(c.req.query('next')) || '/app');
});

// 4. Current User Session Status
authRoutes.get('/me', async (c) => {
  const session = await getSession(c);
  if (!session) {
    return c.json({ authenticated: false, user: null }, 200);
  }
  return c.json({
    authenticated: true,
    user: {
      userId: session.userId,
      email: session.email,
      name: session.name,
      avatar: session.avatar,
      provider: session.provider,
    },
  });
});

// 5. Logout
authRoutes.get('/logout', (c) => {
  clearSession(c);
  return c.redirect('/?logged_out=1');
});

authRoutes.post('/logout', (c) => {
  clearSession(c);
  return c.json({ success: true });
});
