import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'aimforge_dev_secret_key_change_in_prod';

// Pre-computed bcrypt hashes — credentials are never stored in plaintext in source code or client bundles.
const ADMIN_USERNAME_HASH =
  process.env.ADMIN_USERNAME_HASH ||
  '$2a$10$Pr79gH0dGrTvSKm2nuj3YuJKA4utQYteRXb/Ax8YvCPh7TWwDCxZa';

const ADMIN_PASSWORD_HASH =
  process.env.ADMIN_PASSWORD_HASH ||
  '$2a$10$6xCEQQmMNS9VFq2C8U0hx.6PhYYtIHX1pm1Jr1vZ.gh.xj8JLaJwi';

export async function verifyAdminCredentials(username, password) {
  const cleanUser = String(username || '').trim();
  const cleanPass = String(password || '').trim();
  if (!cleanUser || !cleanPass) return false;

  const [userOk, passOk] = await Promise.all([
    bcrypt.compare(cleanUser, ADMIN_USERNAME_HASH),
    bcrypt.compare(cleanPass, ADMIN_PASSWORD_HASH),
  ]);
  return Boolean(userOk && passOk);
}

export function signAdminToken() {
  return jwt.sign({ role: 'admin' }, JWT_SECRET, { expiresIn: '7d' });
}

export function verifyAdminRequest(req) {
  const header = req.headers?.authorization || req.headers?.Authorization || '';
  const token = typeof header === 'string' && header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) {
    return { ok: false, status: 401, error: 'Admin authentication required' };
  }
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    if (decoded?.role !== 'admin') {
      return { ok: false, status: 403, error: 'Admin privileges required' };
    }
    return { ok: true, admin: decoded };
  } catch {
    return { ok: false, status: 401, error: 'Invalid or expired admin session' };
  }
}

export function parseJsonBody(req) {
  if (!req.body) return {};
  if (typeof req.body === 'object' && !Buffer.isBuffer(req.body)) return req.body;
  try {
    const raw = Buffer.isBuffer(req.body) ? req.body.toString('utf8') : String(req.body);
    return JSON.parse(raw);
  } catch {
    return {};
  }
}
