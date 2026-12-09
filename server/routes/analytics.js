import crypto from 'node:crypto';
import express from 'express';
import { execute, query, queryOne } from '../config/db.js';

const router = express.Router();
const HASH_SALT = process.env.JWT_SECRET || 'aim_range_visitor_salt_v1';

export function formatUtcDateTime(ms = Date.now()) {
  return new Date(ms).toISOString().slice(0, 19).replace('T', ' ');
}

export function formatUtcDate(ms = Date.now()) {
  return new Date(ms).toISOString().slice(0, 10);
}

export function resolveClientIp(req) {
  const fwd = req.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.trim()) {
    return fwd.split(',')[0].trim();
  }
  const realIp = req.headers['x-real-ip'];
  if (typeof realIp === 'string' && realIp.trim()) {
    return realIp.trim();
  }
  return req.ip || req.socket?.remoteAddress || 'unknown';
}

export function hashVisitorIp(ipString) {
  const normalized = String(ipString || 'unknown').replace(/^::ffff:/, '');
  return crypto.createHmac('sha256', HASH_SALT).update(normalized).digest('hex').slice(0, 32);
}

/**
 * Anonymous visitor & live gameplay tracking (zero login required; 1 IP hash = 1 visitor).
 */
router.post('/ping', async (req, res) => {
  try {
    const body = req.body || {};
    const nowMs = Date.now();
    const nowStr = formatUtcDateTime(nowMs);
    const todayStr = formatUtcDate(nowMs);

    const ip = resolveClientIp(req);
    const visitorKey = hashVisitorIp(ip);

    const page = typeof body.page === 'string' ? body.page.slice(0, 120) : '/';
    const isPlaying = body.isPlaying ? 1 : 0;
    const modeId = typeof body.modeId === 'string' && body.modeId.trim() ? body.modeId.trim().slice(0, 40) : null;
    const weaponId =
      typeof body.weaponId === 'string' && body.weaponId.trim() ? body.weaponId.trim().slice(0, 32) : null;
    const eventType = String(body.eventType || 'visit');
    const drillIncrement = eventType === 'play_start' ? 1 : 0;
    const markedPlayed = isPlaying || eventType === 'play_start' || eventType === 'play_complete' ? 1 : 0;

    let existingVisitor = await queryOne(
      'SELECT visitor_key, first_seen_at FROM site_visitors WHERE visitor_key = ?',
      [visitorKey]
    );

    if (!existingVisitor) {
      try {
        await execute(
          `INSERT INTO site_visitors
           (visitor_key, first_seen_at, last_seen_at, last_page, is_playing, current_mode, current_weapon, total_hits, total_drills_played)
           VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?)`,
          [visitorKey, nowStr, nowStr, page, isPlaying, modeId, weaponId, drillIncrement]
        );
        existingVisitor = { visitor_key: visitorKey, first_seen_at: nowStr };
      } catch {
        existingVisitor = await queryOne(
          'SELECT visitor_key, first_seen_at FROM site_visitors WHERE visitor_key = ?',
          [visitorKey]
        );
      }
    } else {
      await execute(
        `UPDATE site_visitors
         SET last_seen_at = ?, last_page = ?, is_playing = ?,
             current_mode = COALESCE(?, current_mode),
             current_weapon = COALESCE(?, current_weapon),
             total_hits = total_hits + 1,
             total_drills_played = total_drills_played + ?
         WHERE visitor_key = ?`,
        [nowStr, page, isPlaying, modeId, weaponId, drillIncrement, visitorKey]
      );
    }

    const firstDate = String(existingVisitor?.first_seen_at || nowStr).slice(0, 10);
    const isNewToday = firstDate === todayStr ? 1 : 0;

    const existingDaily = await queryOne(
      'SELECT id FROM daily_visits WHERE visit_date = ? AND visitor_key = ?',
      [todayStr, visitorKey]
    );

    if (!existingDaily) {
      try {
        await execute(
          `INSERT INTO daily_visits
           (visit_date, visitor_key, is_new_user, played_today, drills_played_today, visit_hits, first_seen_at, last_seen_at)
           VALUES (?, ?, ?, ?, ?, 1, ?, ?)`,
          [todayStr, visitorKey, isNewToday, markedPlayed, drillIncrement, nowStr, nowStr]
        );
      } catch {
        await execute(
          `UPDATE daily_visits
           SET last_seen_at = ?,
               played_today = CASE WHEN ? = 1 THEN 1 ELSE played_today END,
               drills_played_today = drills_played_today + ?,
               visit_hits = visit_hits + 1
           WHERE visit_date = ? AND visitor_key = ?`,
          [nowStr, markedPlayed, drillIncrement, todayStr, visitorKey]
        );
      }
    } else {
      await execute(
        `UPDATE daily_visits
         SET last_seen_at = ?,
             played_today = CASE WHEN ? = 1 THEN 1 ELSE played_today END,
             drills_played_today = drills_played_today + ?,
             visit_hits = visit_hits + 1
         WHERE visit_date = ? AND visitor_key = ?`,
        [nowStr, markedPlayed, drillIncrement, todayStr, visitorKey]
      );
    }

    return res.json({ tracked: true });
  } catch (err) {
    console.error('[Analytics Ping Error]', err);
    return res.status(500).json({ error: 'Analytics tracking failed' });
  }
});

export async function buildAdminAnalyticsSummary() {
  const nowMs = Date.now();
  const todayStr = formatUtcDate(nowMs);
  const yesterdayStr = formatUtcDate(nowMs - 86_400_000);
  const cutoffActiveStr = formatUtcDateTime(nowMs - 90_000); // Active in last 90 seconds
  const cutoffLiveFeedStr = formatUtcDateTime(nowMs - 5 * 60_000); // Last 5 minutes feed

  const [
    activeNowRow,
    playingNowRow,
    todayRow,
    yesterdayRow,
    lifetimeRow,
    dailyRows,
    liveVisitorRows,
    modeRows,
  ] = await Promise.all([
    queryOne('SELECT COUNT(*) AS cnt FROM site_visitors WHERE last_seen_at >= ?', [cutoffActiveStr]),
    queryOne(
      'SELECT COUNT(*) AS cnt FROM site_visitors WHERE last_seen_at >= ? AND is_playing = 1',
      [cutoffActiveStr]
    ),
    queryOne(
      `SELECT COUNT(*) AS totalVisitors,
              SUM(CASE WHEN is_new_user = 1 THEN 1 ELSE 0 END) AS newVisitors,
              SUM(CASE WHEN is_new_user = 0 THEN 1 ELSE 0 END) AS returningVisitors,
              SUM(CASE WHEN played_today = 1 THEN 1 ELSE 0 END) AS playersCount,
              SUM(drills_played_today) AS drillsPlayed,
              SUM(visit_hits) AS totalHits
       FROM daily_visits WHERE visit_date = ?`,
      [todayStr]
    ),
    queryOne(
      `SELECT COUNT(*) AS totalVisitors,
              SUM(CASE WHEN is_new_user = 1 THEN 1 ELSE 0 END) AS newVisitors,
              SUM(CASE WHEN is_new_user = 0 THEN 1 ELSE 0 END) AS returningVisitors,
              SUM(CASE WHEN played_today = 1 THEN 1 ELSE 0 END) AS playersCount,
              SUM(drills_played_today) AS drillsPlayed
       FROM daily_visits WHERE visit_date = ?`,
      [yesterdayStr]
    ),
    queryOne(
      `SELECT COUNT(*) AS totalUniqueVisitors,
              SUM(total_drills_played) AS totalDrillsPlayed,
              SUM(total_hits) AS totalVisits
       FROM site_visitors`
    ),
    query(
      `SELECT visit_date AS date,
              COUNT(*) AS totalVisitors,
              SUM(CASE WHEN is_new_user = 1 THEN 1 ELSE 0 END) AS newVisitors,
              SUM(CASE WHEN is_new_user = 0 THEN 1 ELSE 0 END) AS returningVisitors,
              SUM(CASE WHEN played_today = 1 THEN 1 ELSE 0 END) AS playersCount,
              SUM(drills_played_today) AS drillsPlayed
       FROM daily_visits
       GROUP BY visit_date
       ORDER BY visit_date DESC
       LIMIT 30`
    ),
    query(
      `SELECT id, first_seen_at, last_seen_at, last_page, is_playing, current_mode, current_weapon, total_drills_played
       FROM site_visitors
       WHERE last_seen_at >= ?
       ORDER BY last_seen_at DESC
       LIMIT 25`,
      [cutoffLiveFeedStr]
    ),
    query(
      `SELECT current_mode AS modeId, COUNT(*) AS visitors
       FROM site_visitors
       WHERE current_mode IS NOT NULL AND current_mode != ''
       GROUP BY current_mode
       ORDER BY visitors DESC
       LIMIT 10`
    ),
  ]);

  const toDayStats = (date, r) => ({
    date,
    totalVisitors: Number(r?.totalVisitors || 0),
    newVisitors: Number(r?.newVisitors || 0),
    returningVisitors: Number(r?.returningVisitors || 0),
    playersCount: Number(r?.playersCount || 0),
    drillsPlayed: Number(r?.drillsPlayed || 0),
  });

  const liveSessions = liveVisitorRows.map((v) => {
    const lastSeenMs = new Date(String(v.last_seen_at).replace(' ', 'T') + 'Z').getTime();
    const agoSec = Math.max(0, Math.round((nowMs - lastSeenMs) / 1000));
    const isNew = String(v.first_seen_at).slice(0, 10) === todayStr;
    return {
      visitorLabel: `Visitor #${v.id}`,
      status: v.is_playing ? 'Playing' : 'Browsing',
      isPlaying: Boolean(v.is_playing),
      isNew,
      page: v.last_page || '/',
      modeId: v.current_mode || null,
      weaponId: v.current_weapon || null,
      drillsPlayed: Number(v.total_drills_played || 0),
      lastSeenAgoSec: agoSec,
    };
  });

  return {
    generatedAt: new Date(nowMs).toISOString(),
    activeNow: Number(activeNowRow?.cnt || 0),
    playingNow: Number(playingNowRow?.cnt || 0),
    today: toDayStats(todayStr, todayRow),
    yesterday: toDayStats(yesterdayStr, yesterdayRow),
    lifetime: {
      totalUniqueVisitors: Number(lifetimeRow?.totalUniqueVisitors || 0),
      totalDrillsPlayed: Number(lifetimeRow?.totalDrillsPlayed || 0),
      totalVisits: Number(lifetimeRow?.totalVisits || 0),
      totalDaysTracked: dailyRows.length,
    },
    dailyHistory: dailyRows.map((r) => toDayStats(String(r.date).slice(0, 10), r)),
    liveSessions,
    topModes: modeRows.map((m) => ({ modeId: m.modeId, visitors: Number(m.visitors || 0) })),
  };
}

export default router;
