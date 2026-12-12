import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';

const tmpDb = path.join(os.tmpdir(), `aimforge-regression-${Date.now()}.sqlite`);
process.env.DB_TYPE = 'sqlite';
process.env.SQLITE_PATH = tmpDb;
process.env.JWT_SECRET = 'test_secret_regression';

const { initDatabase } = await import('../server/config/db.js');
const { createApp } = await import('../server/index.js');

await initDatabase();
const app = createApp();
const server = app.listen(0);
const port = server.address().port;
const baseUrl = `http://127.0.0.1:${port}/api`;

test.after(() => {
  server.close();
  if (fs.existsSync(tmpDb)) {
    try { fs.unlinkSync(tmpDb); } catch {}
  }
});

async function registerUser(overrides = {}) {
  const res = await fetch(`${baseUrl}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      username: `RegAgent${Math.floor(Math.random() * 1e6)}`,
      email: `reg${Math.floor(Math.random() * 1e9)}@aimforge.gg`,
      password: 'password123',
      ...overrides,
    }),
  });
  assert.equal(res.status, 201);
  return res.json();
}

const authGet = (token, url) => fetch(`${baseUrl}${url}`, { headers: { Authorization: `Bearer ${token}` } });
const authPut = (token, url, body) =>
  fetch(`${baseUrl}${url}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify(body),
  });

test('Partial settings PUT preserves untouched settings columns', async () => {
  const { token } = await registerUser();

  // First write both sensitivity and audio.
  const first = await authPut(token, '/settings', {
    sensitivity: { dpi: 1600, sensitivity: 0.22 },
    audio: { masterVolume: 0.4, muted: false },
  });
  assert.equal(first.status, 200);

  // Now a partial PUT that only includes audio must NOT wipe sensitivity.
  const second = await authPut(token, '/settings', {
    audio: { masterVolume: 0.9, muted: true },
  });
  assert.equal(second.status, 200);

  const res = await authGet(token, '/settings');
  const data = await res.json();
  assert.equal(data.settings.sensitivity.dpi, 1600);
  assert.equal(data.settings.sensitivity.sensitivity, 0.22);
  assert.equal(data.settings.audio.masterVolume, 0.9);
  assert.equal(data.settings.audio.muted, true);

  // And a gameplay-only PUT must keep both prior columns intact.
  await authPut(token, '/settings', { gameplay: { defaultMode: 'gridshot' } });
  const res2 = await authGet(token, '/settings');
  const data2 = await res2.json();
  assert.equal(data2.settings.sensitivity.dpi, 1600);
  assert.equal(data2.settings.audio.masterVolume, 0.9);
  assert.equal(data2.settings.gameplay.defaultMode, 'gridshot');
});

test('Crosshair profiles round-trip with exactly one active profile', async () => {
  const { token } = await registerUser();

  const save = await authPut(token, '/settings', {
    crosshairProfiles: [
      { id: 'p-one', name: 'One', color: '#00f5ff', innerLength: 4 },
      { id: 'p-two', name: 'Two', color: '#ff2e4c', innerLength: 2 },
    ],
    activeCrosshairId: 'p-two',
  });
  assert.equal(save.status, 200);

  const res = await authGet(token, '/settings');
  const data = await res.json();
  assert.equal(data.crosshairProfiles.length, 2);
  const active = data.crosshairProfiles.filter((c) => c.isActive);
  assert.equal(active.length, 1);
  assert.equal(active[0].id, 'p-two');
  assert.equal(active[0].name, 'Two');
});

test('Profile update preserves stored avatar unless avatarUrl is explicitly sent', async () => {
  const avatar = 'https://example.com/avatar.png';
  const { token } = await registerUser({ avatarUrl: avatar });

  // Username-only update (no avatarUrl key) must keep the avatar.
  const rename = await authPut(token, '/auth/profile', { username: 'RenamedAgent' });
  assert.equal(rename.status, 200);
  const renamed = await rename.json();
  assert.equal(renamed.user.username, 'RenamedAgent');
  assert.equal(renamed.user.avatarUrl, avatar);

  const meRes = await authGet(token, '/auth/me');
  const me = await meRes.json();
  assert.equal(me.user.avatarUrl, avatar);

  // Explicit null clears the avatar.
  const clear = await authPut(token, '/auth/profile', { username: 'RenamedAgent', avatarUrl: null });
  assert.equal(clear.status, 200);
  const cleared = await clear.json();
  assert.equal(cleared.user.avatarUrl, null);

  // Invalid username is rejected.
  const bad = await authPut(token, '/auth/profile', { username: 'no' });
  assert.equal(bad.status, 400);
});
