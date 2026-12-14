import { compareSecret, createSession, destroySession } from '../services/sessionStore.js';
import { getRequestSession } from '../middleware/requireAdmin.js';

const loginAttempts = new Map();
const MAX_ATTEMPTS = 8;
const WINDOW_MS = 15 * 60 * 1000;

function cookie(token, maxAge, secure) {
  return `kitwosd_admin=${token}; HttpOnly; Path=/; SameSite=Lax; Max-Age=${maxAge}${secure ? '; Secure' : ''}`;
}

export async function login(request, body, secure) {
  const ip = request.socket.remoteAddress || 'unknown';
  const attempt = loginAttempts.get(ip);
  if (attempt && attempt.expiresAt > Date.now() && attempt.count >= MAX_ATTEMPTS) {
    return { status: 429, body: { error: 'Too many attempts. Please try again in a few minutes.' } };
  }

  const expectedEmail = process.env.ADMIN_EMAIL || 'kitwosditcenter@gmail.com';
  const expectedPassword = process.env.ADMIN_PASSWORD || 'kitwosd@12345itcenter';
  const emailMatches = compareSecret(String(body?.email || '').trim().toLowerCase(), expectedEmail.toLowerCase());
  const passwordMatches = compareSecret(body?.password, expectedPassword);
  if (!emailMatches || !passwordMatches) {
    const current = attempt && attempt.expiresAt > Date.now() ? attempt : { count: 0, expiresAt: Date.now() + WINDOW_MS };
    loginAttempts.set(ip, { ...current, count: current.count + 1 });
    return { status: 401, body: { error: 'Email or password is incorrect.' } };
  }

  loginAttempts.delete(ip);
  const token = createSession(expectedEmail);
  return {
    status: 200,
    headers: { 'Set-Cookie': cookie(token, 12 * 60 * 60, secure) },
    body: { authenticated: true, email: expectedEmail },
  };
}

export async function logout(request, secure) {
  const token = (request.headers.cookie || '').split(';').map((part) => part.trim()).find((part) => part.startsWith('kitwosd_admin='))?.slice('kitwosd_admin='.length);
  destroySession(token);
  return { status: 200, headers: { 'Set-Cookie': cookie('', 0, secure) }, body: { authenticated: false } };
}

export async function currentSession(request) {
  const session = getRequestSession(request);
  return session
    ? { status: 200, body: { authenticated: true, email: session.email } }
    : { status: 401, body: { authenticated: false } };
}
