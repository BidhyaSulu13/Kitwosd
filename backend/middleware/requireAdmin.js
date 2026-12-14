import { getSession } from '../services/sessionStore.js';

export function getRequestSession(request) {
  const cookie = request.headers.cookie || '';
  const token = cookie.split(';').map((part) => part.trim()).find((part) => part.startsWith('kitwosd_admin='))?.slice('kitwosd_admin='.length);
  return getSession(token);
}

export function requireAdmin(request) {
  return getRequestSession(request);
}
