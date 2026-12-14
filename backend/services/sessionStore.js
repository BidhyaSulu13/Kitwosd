import { randomBytes, timingSafeEqual } from 'node:crypto';

const sessions = new Map();
const SESSION_TTL_MS = 12 * 60 * 60 * 1000;

export function compareSecret(provided, expected) {
  const input = Buffer.from(String(provided ?? ''));
  const stored = Buffer.from(String(expected ?? ''));
  if (input.length !== stored.length) return false;
  return timingSafeEqual(input, stored);
}

export function createSession(email) {
  const token = randomBytes(32).toString('hex');
  sessions.set(token, { email, expiresAt: Date.now() + SESSION_TTL_MS });
  return token;
}

export function getSession(token) {
  if (!token) return null;
  const session = sessions.get(token);
  if (!session) return null;
  if (session.expiresAt < Date.now()) {
    sessions.delete(token);
    return null;
  }
  return session;
}

export function destroySession(token) {
  if (token) sessions.delete(token);
}
