import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';

const tmpDb = path.join(os.tmpdir(), `aimforge-test-${Date.now()}.sqlite`);
process.env.DB_TYPE = 'sqlite';
process.env.SQLITE_PATH = tmpDb;
process.env.JWT_SECRET = 'test_secret_aimforge';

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

test('Full API lifecycle: health, register, login, settings, validated score submit, leaderboard', async () => {
  // 1. Health
  const healthRes = await fetch(`${baseUrl}/health`);
  assert.equal(healthRes.status, 200);

  // 2. Register
  const regRes = await fetch(`${baseUrl}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      username: 'TestAgent01',
      email: 'agent01@aimforge.gg',
      password: 'password123',
    }),
  });
  assert.equal(regRes.status, 201);
  const regData = await regRes.json();
  assert.ok(regData.token);
  const token = regData.token;

  // 3. Save & retrieve settings
  const saveSetRes = await fetch(`${baseUrl}/settings`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      sensitivity: { dpi: 1600, sensitivity: 0.22 },
      defaultWeapon: 'phantom',
    }),
  });
  assert.equal(saveSetRes.status, 200);

  const getSetRes = await fetch(`${baseUrl}/settings`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const getSetData = await getSetRes.json();
  assert.equal(getSetData.settings.sensitivity.dpi, 1600);
  assert.equal(getSetData.defaultWeapon, 'phantom');

  // 4. Reject forged score (422)
  const badScoreRes = await fetch(`${baseUrl}/training/results`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      modeId: 'static',
      difficulty: 'normal',
      weaponId: 'vandal',
      durationSeconds: 60,
      score: 5000000,
      accuracy: 100,
      totalShots: 10,
      totalHits: 10,
      totalMisses: 0,
    }),
  });
  assert.equal(badScoreRes.status, 422);

  // 5. Submit valid training result
  const goodScoreRes = await fetch(`${baseUrl}/training/results`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      modeId: 'static',
      difficulty: 'normal',
      weaponId: 'vandal',
      durationSeconds: 60,
      score: 6400,
      accuracy: 85,
      totalShots: 40,
      totalHits: 34,
      totalMisses: 6,
      headshots: 34,
      bodyshots: 0,
      headshotPercentage: 100,
      avgReactionMs: 235,
      bestReactionMs: 180,
      targetsDestroyed: 34,
      scorePerMinute: 6400,
      shotsPerMinute: 40,
    }),
  });
  assert.equal(goodScoreRes.status, 201);

  // 6. Verify history & leaderboard
  const histRes = await fetch(`${baseUrl}/training/history`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const histData = await histRes.json();
  assert.equal(histData.sessions.length, 1);
  assert.equal(histData.sessions[0].score, 6400);

  const lbRes = await fetch(`${baseUrl}/leaderboard?timeframe=all&modeId=static&weaponId=vandal`);
  const lbData = await lbRes.json();
  assert.equal(lbData.entries.length, 1);
  assert.equal(lbData.entries[0].username, 'TestAgent01');
  assert.equal(lbData.entries[0].score, 6400);

  // 7. Anonymous IP visitor tracking (no login required) + bcrypt-gated Admin analytics panel
  const ping = (ip, payload) =>
    fetch(`${baseUrl}/analytics/ping`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-forwarded-for': ip },
      body: JSON.stringify(payload),
    });

  const p1 = await ping('203.0.113.10', { page: '/', isPlaying: false, eventType: 'visit' });
  assert.equal(p1.status, 200);
  // Same IP refreshing twice counts as 1 unique visitor today
  await ping('203.0.113.10', { page: '/training', isPlaying: false, eventType: 'visit' });
  // Second unique IP practicing in 3D arena
  await ping('203.0.113.25', {
    page: '/arena',
    isPlaying: true,
    modeId: 'single-bot',
    weaponId: 'vandal',
    eventType: 'play_start',
  });

  // Regular player token rejected from admin stats (403)
  const nonAdminStats = await fetch(`${baseUrl}/admin/stats`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  assert.equal(nonAdminStats.status, 403);

  // Wrong admin credentials rejected (401)
  const badAdmin = await fetch(`${baseUrl}/admin/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: 'admin', password: 'wrong password' }),
  });
  assert.equal(badAdmin.status, 401);

  // Valid bcrypt admin login & stats inspection
  const goodAdmin = await fetch(`${baseUrl}/admin/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: 'admin', password: 'aim admin range' }),
  });
  assert.equal(goodAdmin.status, 200);
  const { token: adminToken } = await goodAdmin.json();
  assert.ok(adminToken);

  const adminStatsRes = await fetch(`${baseUrl}/admin/stats`, {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  assert.equal(adminStatsRes.status, 200);
  const stats = await adminStatsRes.json();
  assert.equal(stats.today.totalVisitors, 2);
  assert.equal(stats.today.newVisitors, 2);
  assert.equal(stats.today.playersCount, 1);
  assert.equal(stats.today.drillsPlayed, 1);
  assert.equal(stats.activeNow, 2);
  assert.equal(stats.playingNow, 1);
  assert.equal(stats.lifetime.totalUniqueVisitors, 2);
  assert.ok(stats.liveSessions.some((s) => s.isPlaying && s.modeId === 'single-bot'));
});

test('Vercel serverless /api admin login, ping, and stats handlers work end-to-end', async () => {
  const pingHandler = (await import('../api/analytics/ping.js')).default;
  const loginHandler = (await import('../api/admin/login.js')).default;
  const statsHandler = (await import('../api/admin/stats.js')).default;

  const mockRes = () => {
    const out = { statusCode: 200, body: null };
    return {
      out,
      status(code) {
        out.statusCode = code;
        return this;
      },
      json(payload) {
        out.body = payload;
        return this;
      },
    };
  };

  // Track two IPs through Vercel ping handler
  const rPing1 = mockRes();
  await pingHandler(
    {
      method: 'POST',
      headers: { 'x-forwarded-for': '198.51.100.12' },
      body: { page: '/', isPlaying: false, eventType: 'visit' },
    },
    rPing1
  );
  assert.equal(rPing1.out.statusCode, 200);
  assert.equal(rPing1.out.body.tracked, true);

  const rPing2 = mockRes();
  await pingHandler(
    {
      method: 'POST',
      headers: { 'x-forwarded-for': '198.51.100.44' },
      body: { page: '/arena', isPlaying: true, modeId: 'bot-reflex', weaponId: 'sheriff', eventType: 'play_start' },
    },
    rPing2
  );
  assert.equal(rPing2.out.statusCode, 200);

  // Admin login handler rejects bad password and issues token for exact credentials
  const rBad = mockRes();
  await loginHandler({ method: 'POST', headers: {}, body: { username: 'admin', password: 'bad' } }, rBad);
  assert.equal(rBad.out.statusCode, 401);

  const rGood = mockRes();
  await loginHandler(
    { method: 'POST', headers: {}, body: { username: 'admin', password: 'aim admin range' } },
    rGood
  );
  assert.equal(rGood.out.statusCode, 200);
  assert.ok(rGood.out.body.token);

  // Admin stats handler returns exact tracked counts
  const rStats = mockRes();
  await statsHandler(
    { method: 'GET', headers: { authorization: `Bearer ${rGood.out.body.token}` } },
    rStats
  );
  assert.equal(rStats.out.statusCode, 200);
  assert.equal(rStats.out.body.today.totalVisitors, 2);
  assert.equal(rStats.out.body.today.playersCount, 1);
  assert.equal(rStats.out.body.playingNow, 1);
  assert.equal(rStats.out.body.lifetime.totalUniqueVisitors, 2);
});
