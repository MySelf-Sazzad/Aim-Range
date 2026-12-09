const API_BASE = import.meta.env.VITE_API_URL || '/api';

export async function pingVisitorActivity({
  page = '/',
  isPlaying = false,
  modeId = null,
  weaponId = null,
  eventType = 'visit',
} = {}) {
  try {
    await fetch(`${API_BASE}/analytics/ping`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      keepalive: true,
      body: JSON.stringify({ page, isPlaying, modeId, weaponId, eventType }),
    });
  } catch {
    // Analytics must never interrupt guest or offline gameplay
  }
}

const ADMIN_TOKEN_KEY = 'aim_range_admin_token';

export function getAdminToken() {
  try {
    return sessionStorage.getItem(ADMIN_TOKEN_KEY) || '';
  } catch {
    return '';
  }
}

export function setAdminToken(token) {
  try {
    if (token) sessionStorage.setItem(ADMIN_TOKEN_KEY, token);
    else sessionStorage.removeItem(ADMIN_TOKEN_KEY);
  } catch {
    // Ignore storage restriction
  }
}

export async function adminLogin(username, password) {
  const res = await fetch(`${API_BASE}/admin/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });
  const text = await res.text();
  let data = {};
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error('Admin API unreachable (non-JSON response). Ensure Vercel deployment includes api/ routes.');
  }
  if (!res.ok || !data.token) {
    throw new Error(data.error || 'Authentication failed');
  }
  setAdminToken(data.token);
  return data;
}

export async function fetchAdminStats() {
  const token = getAdminToken();
  const res = await fetch(`${API_BASE}/admin/stats`, {
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || 'Failed to load analytics');
    err.status = res.status;
    throw err;
  }
  return data;
}
