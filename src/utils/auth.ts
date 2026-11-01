import type { Context } from 'hono';
import { getCookie, setCookie, deleteCookie } from 'hono/cookie';

export interface UserSession {
  userId: string;
  email: string;
  name: string;
  avatar: string;
  provider: 'google' | 'dev' | 'guest';
  exp?: number;
}

const DEFAULT_SECRET = 'marksync-dev-secret-key-32chars-min!!';
const SESSION_COOKIE_NAME = 'marksync_session';
const STATE_COOKIE_NAME = 'marksync_oauth_state';

function getSecret(c: Context): string {
  // Support both process.env (Bun) and Cloudflare Workers env bindings
  const envSecret = (c.env as any)?.SESSION_SECRET || (typeof process !== 'undefined' ? process.env?.SESSION_SECRET : undefined);
  return envSecret || DEFAULT_SECRET;
}

async function getCryptoKey(secret: string): Promise<CryptoKey> {
  const enc = new TextEncoder();
  return crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify']
  );
}

function base64UrlEncode(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]!);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlDecode(str: string): Uint8Array {
  str = str.replace(/-/g, '+').replace(/_/g, '/');
  while (str.length % 4) str += '=';
  const binary = atob(str);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export async function signSession(session: UserSession, secret: string): Promise<string> {
  const enc = new TextEncoder();
  const payloadStr = JSON.stringify(session);
  const payloadB64 = base64UrlEncode(enc.encode(payloadStr));

  const key = await getCryptoKey(secret);
  const signatureBuffer = await crypto.subtle.sign('HMAC', key, enc.encode(payloadB64));
  const sigB64 = base64UrlEncode(new Uint8Array(signatureBuffer));

  return `${payloadB64}.${sigB64}`;
}

export async function verifySession(token: string, secret: string): Promise<UserSession | null> {
  try {
    const parts = token.split('.');
    if (parts.length !== 2 || !parts[0] || !parts[1]) return null;
    const payloadB64 = parts[0];
    const sigB64 = parts[1];
    const enc = new TextEncoder();

    const key = await getCryptoKey(secret);
    const signatureBytes = base64UrlDecode(sigB64);
    const isValid = await crypto.subtle.verify(
      'HMAC',
      key,
      signatureBytes as any,
      enc.encode(payloadB64)
    );

    if (!isValid) return null;

    const payloadBytes = base64UrlDecode(payloadB64);
    const payloadStr = new TextDecoder().decode(payloadBytes);
    const session: UserSession = JSON.parse(payloadStr);

    if (session.exp && session.exp < Math.floor(Date.now() / 1000)) {
      return null; // Expired
    }

    return session;
  } catch {
    return null;
  }
}

export async function getSession(c: Context): Promise<UserSession | null> {
  const cookie = getCookie(c, SESSION_COOKIE_NAME) || c.req.query('token');
  if (!cookie) return null;
  const secret = getSecret(c);
  return verifySession(cookie, secret);
}

export async function setSession(c: Context, session: UserSession): Promise<void> {
  const secret = getSecret(c);
  const token = await signSession(session, secret);
  const isHttps = c.req.url.startsWith('https://');

  setCookie(c, SESSION_COOKIE_NAME, token, {
    path: '/',
    httpOnly: true,
    secure: isHttps,
    sameSite: 'Lax',
    maxAge: 30 * 24 * 60 * 60, // 30 days
  });
}

export function clearSession(c: Context): void {
  deleteCookie(c, SESSION_COOKIE_NAME, { path: '/' });
}

export function getOAuthStateCookie(c: Context): string | undefined {
  return getCookie(c, STATE_COOKIE_NAME);
}

export function setOAuthStateCookie(c: Context, state: string): void {
  const isHttps = c.req.url.startsWith('https://');
  setCookie(c, STATE_COOKIE_NAME, state, {
    path: '/',
    httpOnly: true,
    secure: isHttps,
    sameSite: 'Lax',
    maxAge: 600, // 10 minutes
  });
}

export function clearOAuthStateCookie(c: Context): void {
  deleteCookie(c, STATE_COOKIE_NAME, { path: '/' });
}

export function getGoogleOAuthCredentials(c: Context): {
  clientId?: string;
  clientSecret?: string;
  redirectUri: string;
} {
  const env = (c.env as any) || {};
  const procEnv = typeof process !== 'undefined' ? process.env : {};

  const clientId = env.GOOGLE_CLIENT_ID || procEnv?.GOOGLE_CLIENT_ID;
  const clientSecret = env.GOOGLE_CLIENT_SECRET || procEnv?.GOOGLE_CLIENT_SECRET;

  const url = new URL(c.req.url);
  const redirectUri = env.GOOGLE_REDIRECT_URI || procEnv?.GOOGLE_REDIRECT_URI || `${url.origin}/auth/google/callback`;

  return { clientId, clientSecret, redirectUri };
}

export function buildGoogleAuthUrl(clientId: string, redirectUri: string, state: string): string {
  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: 'code',
    scope: 'openid email profile',
    state,
    access_type: 'online',
    prompt: 'select_account',
  });
  return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
}

export async function exchangeGoogleCode(
  clientId: string,
  clientSecret: string,
  code: string,
  redirectUri: string
): Promise<{ access_token: string; id_token?: string } | { error: string }> {
  try {
    const res = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        grant_type: 'authorization_code',
      }),
    });

    const data = await res.json() as any;
    if (!res.ok) {
      return { error: data.error_description || data.error || 'Failed to exchange token with Google' };
    }
    return data;
  } catch (err: any) {
    return { error: err.message || 'Network error connecting to Google OAuth' };
  }
}

export async function fetchGoogleUserInfo(accessToken: string): Promise<{
  id: string;
  email: string;
  name: string;
  picture: string;
} | { error: string }> {
  try {
    const res = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });

    const data = await res.json() as any;
    if (!res.ok) {
      return { error: data.error_description || 'Failed to fetch user info from Google' };
    }

    return {
      id: data.sub,
      email: data.email,
      name: data.name || data.email.split('@')[0],
      picture: data.picture || '',
    };
  } catch (err: any) {
    return { error: err.message || 'Network error fetching Google user info' };
  }
}
