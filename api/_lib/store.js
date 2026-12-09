import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';

const HASH_SALT = process.env.JWT_SECRET || 'aim_range_visitor_salt_v1';
const TMP_STORE_PATH = path.join(os.tmpdir(), 'aim-range-vercel-analytics.json');

function getRedisConfig() {
  let url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL || '';
  let token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN || '';

  if (!url || !token) {
    // Support custom Vercel Storage variable prefixes (e.g. MYPREFIX_KV_REST_API_URL)
    for (const key of Object.keys(process.env)) {
      if (key.endsWith('_KV_REST_API_URL') || key.endsWith('_REDIS_REST_URL')) {
        const tokenKey = key.replace(/_URL$/, '_TOKEN');
        if (process.env[key] && process.env[tokenKey]) {
          url = process.env[key];
          token = process.env[tokenKey];
          break;
        }
      }
    }
  }

  return url && token ? { url: url.replace(/\/+$/, ''), token } : null;
}

async function redisCommand(redis, commandParts) {
  const res = await fetch(redis.url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${redis.token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(commandParts),
  });
  const data = await res.json();
  if (!res.ok || data.error) {
    throw new Error(data.error || `Redis error (${res.status})`);
  }
  return data.result;
}

function hgetallArrayToMap(raw) {
  const out = {};
  if (!raw) return out;
  if (Array.isArray(raw)) {
    for (let i = 0; i + 1 < raw.length; i += 2) {
      try {
        out[raw[i]] = JSON.parse(raw[i + 1]);
      } catch {
        // ignore malformed entry
      }
    }
    return out;
  }
  if (typeof raw === 'object') {
    for (const [k, v] of Object.entries(raw)) {
      try {
        out[k] = typeof v === 'string' ? JSON.parse(v) : v;
      } catch {
        // ignore malformed entry
      }
    }
  }
  return out;
}

function getTmpStore() {
  if (!globalThis.__aimRangeTmpAnalytics) {
    try {
      if (fs.existsSync(TMP_STORE_PATH)) {
        globalThis.__aimRangeTmpAnalytics = JSON.parse(fs.readFileSync(TMP_STORE_PATH, 'utf8'));
      }
    } catch {
      // ignore
    }
    if (!globalThis.__aimRangeTmpAnalytics) {
      globalThis.__aimRangeTmpAnalytics = { nextId: 1, visitors: {}, daily: {} };
    }
  }
  return globalThis.__aimRangeTmpAnalytics;
}

function saveTmpStore(store) {
  try {
    fs.writeFileSync(TMP_STORE_PATH, JSON.stringify(store));
  } catch {
    // ignore /tmp write failure
  }
}

export function resolveClientIp(req) {
  const fwd = req.headers?.['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.trim()) {
    return fwd.split(',')[0].trim();
  }
  const realIp = req.headers?.['x-real-ip'];
  if (typeof realIp === 'string' && realIp.trim()) {
    return realIp.trim();
  }
  return req.ip || req.socket?.remoteAddress || 'unknown';
}

export function hashVisitorIp(ipString) {
  const normalized = String(ipString || 'unknown').replace(/^::ffff:/, '');
  return crypto.createHmac('sha256', HASH_SALT).update(normalized).digest('hex').slice(0, 32);
}

export async function recordVisitorPing(req, body = {}) {
  const nowMs = Date.now();
  const nowIso = new Date(nowMs).toISOString();
  const todayStr = nowIso.slice(0, 10);

  const visitorKey = hashVisitorIp(resolveClientIp(req));
  const page = typeof body.page === 'string' ? body.page.slice(0, 120) : '/';
  const isPlaying = Boolean(body.isPlaying);
  const modeId =
    typeof body.modeId === 'string' && body.modeId.trim() ? body.modeId.trim().slice(0, 40) : null;
  const weaponId =
    typeof body.weaponId === 'string' && body.weaponId.trim() ? body.weaponId.trim().slice(0, 32) : null;
  const eventType = String(body.eventType || 'visit');
  const drillInc = eventType === 'play_start' ? 1 : 0;
  const markedPlayed = isPlaying || eventType === 'play_start' || eventType === 'play_complete';

  const redis = getRedisConfig();
  if (redis) {
    const rawVis = await redisCommand(redis, ['HGET', 'aim:visitors', visitorKey]);
    let vis = rawVis ? JSON.parse(rawVis) : null;
    if (!vis) {
      const seqId = await redisCommand(redis, ['INCR', 'aim:visitor_seq']);
      vis = {
        id: Number(seqId || 1),
        visitorKey,
        firstSeenAt: nowIso,
        lastSeenAt: nowIso,
        lastPage: page,
        isPlaying,
        currentMode: modeId,
        currentWeapon: weaponId,
        totalHits: 1,
        totalDrillsPlayed: drillInc,
      };
    } else {
      vis.lastSeenAt = nowIso;
      vis.lastPage = page;
      vis.isPlaying = isPlaying;
      if (modeId) vis.currentMode = modeId;
      if (weaponId) vis.currentWeapon = weaponId;
      vis.totalHits = Number(vis.totalHits || 0) + 1;
      vis.totalDrillsPlayed = Number(vis.totalDrillsPlayed || 0) + drillInc;
    }

    const rawDay = await redisCommand(redis, ['HGET', `aim:daily:${todayStr}`, visitorKey]);
    let dayRec = rawDay ? JSON.parse(rawDay) : null;
    const isNewToday = String(vis.firstSeenAt).slice(0, 10) === todayStr;

    if (!dayRec) {
      dayRec = {
        isNew: isNewToday,
        played: markedPlayed,
        drills: drillInc,
        hits: 1,
      };
    } else {
      dayRec.played = Boolean(dayRec.played || markedPlayed);
      dayRec.drills = Number(dayRec.drills || 0) + drillInc;
      dayRec.hits = Number(dayRec.hits || 0) + 1;
    }

    await Promise.all([
      redisCommand(redis, ['HSET', 'aim:visitors', visitorKey, JSON.stringify(vis)]),
      redisCommand(redis, ['HSET', `aim:daily:${todayStr}`, visitorKey, JSON.stringify(dayRec)]),
      redisCommand(redis, ['SADD', 'aim:dates', todayStr]),
    ]);
    return { tracked: true, storageMode: 'upstash-kv' };
  }

  // Fallback ephemeral store (persists in warm Vercel serverless container + /tmp)
  const store = getTmpStore();
  let vis = store.visitors[visitorKey];
  if (!vis) {
    vis = {
      id: store.nextId++,
      visitorKey,
      firstSeenAt: nowIso,
      lastSeenAt: nowIso,
      lastPage: page,
      isPlaying,
      currentMode: modeId,
      currentWeapon: weaponId,
      totalHits: 1,
      totalDrillsPlayed: drillInc,
    };
    store.visitors[visitorKey] = vis;
  } else {
    vis.lastSeenAt = nowIso;
    vis.lastPage = page;
    vis.isPlaying = isPlaying;
    if (modeId) vis.currentMode = modeId;
    if (weaponId) vis.currentWeapon = weaponId;
    vis.totalHits = Number(vis.totalHits || 0) + 1;
    vis.totalDrillsPlayed = Number(vis.totalDrillsPlayed || 0) + drillInc;
  }

  if (!store.daily[todayStr]) store.daily[todayStr] = {};
  const existingDay = store.daily[todayStr][visitorKey];
  const isNewToday = String(vis.firstSeenAt).slice(0, 10) === todayStr;
  if (!existingDay) {
    store.daily[todayStr][visitorKey] = {
      isNew: isNewToday,
      played: markedPlayed,
      drills: drillInc,
      hits: 1,
    };
  } else {
    existingDay.played = Boolean(existingDay.played || markedPlayed);
    existingDay.drills = Number(existingDay.drills || 0) + drillInc;
    existingDay.hits = Number(existingDay.hits || 0) + 1;
  }

  saveTmpStore(store);
  return { tracked: true, storageMode: 'ephemeral-tmp' };
}

function summarizeFromMaps(visitorsMap, dailyByDate, storageMode) {
  const nowMs = Date.now();
  const todayStr = new Date(nowMs).toISOString().slice(0, 10);
  const yesterdayStr = new Date(nowMs - 86_400_000).toISOString().slice(0, 10);
  const cutoffActiveMs = nowMs - 90_000;
  const cutoffFeedMs = nowMs - 5 * 60_000;

  const visitors = Object.values(visitorsMap);
  let activeNow = 0;
  let playingNow = 0;
  let totalDrillsPlayed = 0;
  let totalVisits = 0;
  const liveSessions = [];
  const modeCounts = {};

  for (const v of visitors) {
    const lastMs = new Date(v.lastSeenAt).getTime();
    totalDrillsPlayed += Number(v.totalDrillsPlayed || 0);
    totalVisits += Number(v.totalHits || 0);

    if (lastMs >= cutoffActiveMs) {
      activeNow++;
      if (v.isPlaying) playingNow++;
    }
    if (lastMs >= cutoffFeedMs) {
      liveSessions.push({
        visitorLabel: `Visitor #${v.id}`,
        status: v.isPlaying ? 'Playing' : 'Browsing',
        isPlaying: Boolean(v.isPlaying),
        isNew: String(v.firstSeenAt).slice(0, 10) === todayStr,
        page: v.lastPage || '/',
        modeId: v.currentMode || null,
        weaponId: v.currentWeapon || null,
        drillsPlayed: Number(v.totalDrillsPlayed || 0),
        lastSeenAgoSec: Math.max(0, Math.round((nowMs - lastMs) / 1000)),
        _lastMs: lastMs,
      });
    }
    if (v.currentMode) {
      modeCounts[v.currentMode] = (modeCounts[v.currentMode] || 0) + 1;
    }
  }

  liveSessions.sort((a, b) => b._lastMs - a._lastMs);
  const trimmedLive = liveSessions.slice(0, 25).map(({ _lastMs, ...rest }) => rest);

  const summarizeDay = (date, map = {}) => {
    const entries = Object.values(map);
    let newVisitors = 0;
    let returningVisitors = 0;
    let playersCount = 0;
    let drillsPlayed = 0;
    for (const d of entries) {
      if (d.isNew) newVisitors++;
      else returningVisitors++;
      if (d.played) playersCount++;
      drillsPlayed += Number(d.drills || 0);
    }
    return {
      date,
      totalVisitors: entries.length,
      newVisitors,
      returningVisitors,
      playersCount,
      drillsPlayed,
    };
  };

  const sortedDates = Object.keys(dailyByDate).sort().reverse().slice(0, 30);
  const dailyHistory = sortedDates.map((d) => summarizeDay(d, dailyByDate[d]));
  const topModes = Object.entries(modeCounts)
    .map(([modeId, count]) => ({ modeId, visitors: count }))
    .sort((a, b) => b.visitors - a.visitors)
    .slice(0, 10);

  return {
    generatedAt: new Date(nowMs).toISOString(),
    storageMode,
    activeNow,
    playingNow,
    today: summarizeDay(todayStr, dailyByDate[todayStr]),
    yesterday: summarizeDay(yesterdayStr, dailyByDate[yesterdayStr]),
    lifetime: {
      totalUniqueVisitors: visitors.length,
      totalDrillsPlayed,
      totalVisits,
      totalDaysTracked: Object.keys(dailyByDate).length,
    },
    dailyHistory,
    liveSessions: trimmedLive,
    topModes,
  };
}

export async function getAnalyticsSummary() {
  const redis = getRedisConfig();
  if (redis) {
    const [rawVisitors, dates] = await Promise.all([
      redisCommand(redis, ['HGETALL', 'aim:visitors']),
      redisCommand(redis, ['SMEMBERS', 'aim:dates']),
    ]);
    const visitorsMap = hgetallArrayToMap(rawVisitors);
    const sortedDates = (Array.isArray(dates) ? dates : []).sort().reverse().slice(0, 30);
    const dayMaps = await Promise.all(
      sortedDates.map(async (d) => [d, hgetallArrayToMap(await redisCommand(redis, ['HGETALL', `aim:daily:${d}`]))])
    );
    const dailyByDate = Object.fromEntries(dayMaps);
    return summarizeFromMaps(visitorsMap, dailyByDate, 'upstash-kv');
  }

  const store = getTmpStore();
  return summarizeFromMaps(store.visitors, store.daily, 'ephemeral-tmp');
}
