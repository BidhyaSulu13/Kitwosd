import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import pool from '../config/database.js';
import { compareSecret, createSession, destroySession } from '../services/sessionStore.js';
import { getRequestSession } from '../middleware/requireAdmin.js';

const loginAttempts = new Map();
const MAX_ATTEMPTS = 8;
const WINDOW_MS = 15 * 60 * 1000;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

let credentialsTableReady = false;

async function ensureCredentialsTable() {
  if (credentialsTableReady) return;
  await pool.query(`
    CREATE TABLE IF NOT EXISTS admin_credentials (
      id INT PRIMARY KEY,
      email VARCHAR(255) NOT NULL,
      password_hash VARCHAR(255) NOT NULL,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    )
  `);
  credentialsTableReady = true;
}

function hashPassword(password) {
  const salt = randomBytes(16).toString('hex');
  const derived = scryptSync(String(password), salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPasswordHash(password, storedHash) {
  const [salt, keyHex] = String(storedHash || '').split(':');
  if (!salt || !keyHex) return false;
  const derived = scryptSync(String(password ?? ''), salt, 64);
  const expected = Buffer.from(keyHex, 'hex');
  if (derived.length !== expected.length) return false;
  return timingSafeEqual(derived, expected);
}

async function getActiveCredentials() {
  const fallbackEmail = process.env.ADMIN_EMAIL || 'kitwosditcenter@gmail.com';
  const fallbackPassword = process.env.ADMIN_PASSWORD || 'kitwosd@12345itcenter';
  try {
    await ensureCredentialsTable();
    const [rows] = await pool.query('SELECT email, password_hash FROM admin_credentials WHERE id = 1 LIMIT 1');
    if (rows.length > 0 && rows[0].email && rows[0].password_hash) {
      return { email: rows[0].email, passwordHash: rows[0].password_hash, fallbackPassword: null };
    }
  } catch (err) {
    console.error('Could not read admin_credentials table, using env fallback:', err.message);
  }
  return { email: fallbackEmail, passwordHash: null, fallbackPassword };
}

function verifyActivePassword(provided, creds) {
  if (creds.passwordHash) return verifyPasswordHash(provided, creds.passwordHash);
  return compareSecret(provided, creds.fallbackPassword);
}

function extractToken(request) {
  return (request.headers.cookie || '')
    .split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith('kitwosd_admin='))
    ?.slice('kitwosd_admin='.length);
}

function cookie(token, maxAge, secure) {
  return `kitwosd_admin=${token}; HttpOnly; Path=/; SameSite=Lax; Max-Age=${maxAge}${secure ? '; Secure' : ''}`;
}

export async function login(request, body, secure) {
  const ip = request.socket.remoteAddress || 'unknown';
  const attempt = loginAttempts.get(ip);
  if (attempt && attempt.expiresAt > Date.now() && attempt.count >= MAX_ATTEMPTS) {
    return { status: 429, body: { error: 'Too many attempts. Please try again in a few minutes.' } };
  }

  const creds = await getActiveCredentials();
  const emailMatches = compareSecret(String(body?.email || '').trim().toLowerCase(), creds.email.toLowerCase());
  const passwordMatches = verifyActivePassword(body?.password, creds);
  if (!emailMatches || !passwordMatches) {
    const current = attempt && attempt.expiresAt > Date.now() ? attempt : { count: 0, expiresAt: Date.now() + WINDOW_MS };
    loginAttempts.set(ip, { ...current, count: current.count + 1 });
    return { status: 401, body: { error: 'Email or password is incorrect.' } };
  }

  loginAttempts.delete(ip);
  const token = createSession(creds.email);
  return {
    status: 200,
    headers: { 'Set-Cookie': cookie(token, 12 * 60 * 60, secure) },
    body: { authenticated: true, email: creds.email },
  };
}

export async function logout(request, secure) {
  destroySession(extractToken(request));
  return { status: 200, headers: { 'Set-Cookie': cookie('', 0, secure) }, body: { authenticated: false } };
}

export async function currentSession(request) {
  const session = getRequestSession(request);
  return session
    ? { status: 200, body: { authenticated: true, email: session.email } }
    : { status: 401, body: { authenticated: false } };
}

export async function updateCredentials(request, body, secure) {
  const session = getRequestSession(request);
  if (!session) return { status: 401, body: { error: 'Administrator login required.' } };

  const currentPassword = String(body?.currentPassword || '');
  const newEmailRaw = String(body?.newEmail || '').trim();
  const newPassword = String(body?.newPassword || '');

  if (!currentPassword) {
    return { status: 400, body: { error: 'Please enter your current password to confirm.' } };
  }

  const creds = await getActiveCredentials();
  if (!verifyActivePassword(currentPassword, creds)) {
    return { status: 401, body: { error: 'Current password is incorrect.' } };
  }

  const nextEmail = newEmailRaw || creds.email;
  if (!EMAIL_RE.test(nextEmail)) {
    return { status: 400, body: { error: 'Please enter a valid email address.' } };
  }
  if (newPassword && newPassword.length < 8) {
    return { status: 400, body: { error: 'New password must be at least 8 characters.' } };
  }
  if (nextEmail.toLowerCase() === creds.email.toLowerCase() && !newPassword) {
    return { status: 400, body: { error: 'Enter a new email or a new password to update.' } };
  }

  const nextHash = newPassword
    ? hashPassword(newPassword)
    : (creds.passwordHash || hashPassword(currentPassword));

  await ensureCredentialsTable();
  await pool.query(
    `INSERT INTO admin_credentials (id, email, password_hash)
     VALUES (1, ?, ?)
     ON DUPLICATE KEY UPDATE email = VALUES(email), password_hash = VALUES(password_hash)`,
    [nextEmail, nextHash]
  );

  destroySession(extractToken(request));
  const nextToken = createSession(nextEmail);
  return {
    status: 200,
    headers: { 'Set-Cookie': cookie(nextToken, 12 * 60 * 60, secure) },
    body: { updated: true, email: nextEmail },
  };
}
