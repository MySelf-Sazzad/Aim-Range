import bcrypt from 'bcryptjs';
import { execute, queryOne } from '../config/db.js';
import { signToken } from '../middleware/auth.js';

export async function register(req, res) {
  try {
    const { username, email, password, avatarUrl } = req.body || {};
    const cleanUser = String(username || '').trim();
    const cleanEmail = String(email || '').trim().toLowerCase();

    if (cleanUser.length < 3 || cleanUser.length > 24 || !/^[a-zA-Z0-9_.-]+$/.test(cleanUser)) {
      return res.status(400).json({
        error: 'Username must be 3-24 characters (letters, numbers, _, ., -)',
      });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return res.status(400).json({ error: 'Valid email address is required' });
    }
    if (!password || String(password).length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters' });
    }

    const existing = await queryOne(
      'SELECT id FROM users WHERE username = ? OR email = ?',
      [cleanUser, cleanEmail]
    );
    if (existing) {
      return res.status(409).json({ error: 'Username or email is already registered' });
    }

    const hash = await bcrypt.hash(String(password), 10);
    const result = await execute(
      'INSERT INTO users (username, email, password_hash, avatar_url) VALUES (?, ?, ?, ?)',
      [cleanUser, cleanEmail, hash, avatarUrl || null]
    );

    const user = {
      id: result.insertId,
      username: cleanUser,
      email: cleanEmail,
      avatarUrl: avatarUrl || null,
    };

    // Initialize default weapon preferences
    await execute(
      'INSERT INTO weapon_preferences (user_id, default_weapon, weapon_stats_json) VALUES (?, ?, ?)',
      [user.id, 'vandal', JSON.stringify({})]
    );

    const token = signToken(user);
    return res.status(201).json({ token, user });
  } catch (err) {
    console.error('[Auth Register]', err);
    return res.status(500).json({ error: 'Registration failed' });
  }
}

export async function login(req, res) {
  try {
    const { identifier, password } = req.body || {};
    const cleanId = String(identifier || '').trim();
    if (!cleanId || !password) {
      return res.status(400).json({ error: 'Username/email and password are required' });
    }

    const row = await queryOne(
      'SELECT id, username, email, password_hash, avatar_url, created_at FROM users WHERE email = ? OR username = ?',
      [cleanId.toLowerCase(), cleanId]
    );
    if (!row) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const ok = await bcrypt.compare(String(password), row.password_hash);
    if (!ok) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const user = {
      id: row.id,
      username: row.username,
      email: row.email,
      avatarUrl: row.avatar_url,
      createdAt: row.created_at,
    };
    const token = signToken(user);
    return res.json({ token, user });
  } catch (err) {
    console.error('[Auth Login]', err);
    return res.status(500).json({ error: 'Login failed' });
  }
}

export async function getMe(req, res) {
  try {
    const row = await queryOne(
      'SELECT id, username, email, avatar_url, created_at FROM users WHERE id = ?',
      [req.user.id]
    );
    if (!row) return res.status(404).json({ error: 'User not found' });
    return res.json({
      user: {
        id: row.id,
        username: row.username,
        email: row.email,
        avatarUrl: row.avatar_url,
        createdAt: row.created_at,
      },
    });
  } catch (err) {
    console.error('[Auth Me]', err);
    return res.status(500).json({ error: 'Failed to load profile' });
  }
}

export async function updateProfile(req, res) {
  try {
    const body = req.body || {};
    const { username, avatarUrl } = body;
    const cleanUser = String(username || '').trim();
    if (cleanUser && (cleanUser.length < 3 || cleanUser.length > 24 || !/^[a-zA-Z0-9_.-]+$/.test(cleanUser))) {
      return res.status(400).json({ error: 'Invalid username format' });
    }

    if (cleanUser) {
      const conflict = await queryOne(
        'SELECT id FROM users WHERE username = ? AND id != ?',
        [cleanUser, req.user.id]
      );
      if (conflict) {
        return res.status(409).json({ error: 'Username already taken' });
      }
    }

    const updates = [];
    const params = [];
    if (cleanUser) {
      updates.push('username = ?');
      params.push(cleanUser);
    }
    // Only touch the avatar when the client explicitly sends the field, so a
    // username-only update never clears an existing avatar.
    if (Object.prototype.hasOwnProperty.call(body, 'avatarUrl')) {
      const cleanAvatar =
        typeof avatarUrl === 'string' && avatarUrl.trim() ? avatarUrl.trim().slice(0, 500) : null;
      updates.push('avatar_url = ?');
      params.push(cleanAvatar);
    }
    if (updates.length > 0) {
      await execute(`UPDATE users SET ${updates.join(', ')} WHERE id = ?`, [...params, req.user.id]);
    }

    const updated = await queryOne(
      'SELECT id, username, email, avatar_url, created_at FROM users WHERE id = ?',
      [req.user.id]
    );

    // Keep leaderboard display name synced
    await execute('UPDATE leaderboard SET username = ? WHERE user_id = ?', [
      updated.username,
      req.user.id,
    ]);

    return res.json({
      user: {
        id: updated.id,
        username: updated.username,
        email: updated.email,
        avatarUrl: updated.avatar_url,
        createdAt: updated.created_at,
      },
    });
  } catch (err) {
    console.error('[Profile Update]', err);
    return res.status(500).json({ error: 'Failed to update profile' });
  }
}
