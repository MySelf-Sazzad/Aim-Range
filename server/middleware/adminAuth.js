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

export function requireAdmin(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) {
    return res.status(401).json({ error: 'Admin authentication required' });
  }
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    if (decoded?.role !== 'admin') {
      return res.status(403).json({ error: 'Admin privileges required' });
    }
    req.admin = decoded;
    return next();
  } catch {
    return res.status(401).json({ error: 'Invalid or expired admin session' });
  }
}
