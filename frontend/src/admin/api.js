export const API_ORIGIN = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');
export const API_BASE = `${API_ORIGIN}/api`;

async function request(path, options = {}) {
  let response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      credentials: 'include',
      cache: 'no-store',
      ...options,
      headers: {
        ...(options.body ? { 'Content-Type': 'application/json' } : {}),
        ...options.headers,
      },
    });
  } catch {
    throw new Error('Could not reach the server. Please check your connection and try again.');
  }
  const data = await response.json().catch(() => ({}));
  if (
    response.status === 401 &&
    path !== '/auth/login' &&
    path !== '/auth/logout' &&
    typeof window !== 'undefined'
  ) {
    window.dispatchEvent(new CustomEvent('kitwosd:session-expired'));
  }
  if (!response.ok) throw new Error(data.error || 'Something went wrong. Please try again.');
  return data;
}

export const api = {
  getContent: () => request('/content'),
  getInbox: () => request('/content/inbox'),
  getAdmissions: () => request('/content/admissions'),
  getSubscribers: () => request('/content/subscribers'),
  getEventParticipants: () => request('/content/eventParticipants'),
  login: (credentials) => request('/auth/login', { method: 'POST', body: JSON.stringify(credentials) }),
  logout: () => request('/auth/logout', { method: 'POST' }),
  session: () => request('/auth/me'),
  updateCredentials: (payload) => request('/auth/credentials', { method: 'PUT', body: JSON.stringify(payload) }),
  replaceCollection: (name, value) => request(`/content/${encodeURIComponent(name)}`, { method: 'PUT', body: JSON.stringify(value) }),
  createItem: (name, value) => request(`/content/${encodeURIComponent(name)}`, { method: 'POST', body: JSON.stringify(value) }),
  updateItem: (name, id, value) => request(`/content/${encodeURIComponent(name)}/${encodeURIComponent(id)}`, { method: 'PUT', body: JSON.stringify(value) }),
  deleteItem: (name, id) => request(`/content/${encodeURIComponent(name)}/${encodeURIComponent(id)}`, { method: 'DELETE' }),
};
