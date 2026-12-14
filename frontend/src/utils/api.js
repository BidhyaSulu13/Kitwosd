export const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000';

export async function fetchSiteData() {
  const res = await fetch(`${API_BASE}/api/site-data`);
  if (!res.ok) throw new Error('Failed to load site data');
  return res.json();
}

export async function submitAdmission(formData) {
  const res = await fetch(`${API_BASE}/api/admissions`, {
    method: 'POST',
    body: formData,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Failed to submit admission');
  return data;
}

export async function submitContact(formData) {
  const res = await fetch(`${API_BASE}/api/contacts`, {
    method: 'POST',
    body: formData,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Failed to submit message');
  return data;
}

export async function adminLogin(email, password) {
  const res = await fetch(`${API_BASE}/api/admin/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Login failed');
  return data.token;
}

export async function adminRequest(path, token, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      ...(options.headers || {}),
    },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Request failed');
  return data;
}
