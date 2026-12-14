import { currentSession, login, logout } from '../controllers/authController.js';

export async function handleAuthRoute(request, url, body, secure) {
  if (url.pathname === '/api/auth/login' && request.method === 'POST') return login(request, body, secure);
  if (url.pathname === '/api/auth/logout' && request.method === 'POST') return logout(request, secure);
  if (url.pathname === '/api/auth/me' && request.method === 'GET') return currentSession(request);
  return null;
}
