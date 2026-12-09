import { apiRequest, setStoredToken } from './api.js';

export async function registerUser({ username, email, password, avatarUrl }) {
  const data = await apiRequest('/auth/register', {
    method: 'POST',
    body: JSON.stringify({ username, email, password, avatarUrl }),
  });
  setStoredToken(data.token);
  return data;
}

export async function loginUser({ identifier, password }) {
  const data = await apiRequest('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ identifier, password }),
  });
  setStoredToken(data.token);
  return data;
}

export async function fetchCurrentUser() {
  return apiRequest('/auth/me');
}

export async function updateUserProfile({ username, avatarUrl }) {
  return apiRequest('/auth/profile', {
    method: 'PUT',
    body: JSON.stringify({ username, avatarUrl }),
  });
}

export function logoutUser() {
  setStoredToken(null);
}
