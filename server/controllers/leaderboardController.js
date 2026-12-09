import { getDbType, query } from '../config/db.js';

export async function getLeaderboard(req, res) {
  try {
    const {
      timeframe = 'all',
      modeId = 'all',
      weaponId = 'all',
      sortBy = 'score',
      limit = 50,
    } = req.query;

    const conditions = [];
    const params = [];

    if (modeId && modeId !== 'all') {
      conditions.push('mode_id = ?');
      params.push(modeId);
    }

    if (weaponId && weaponId !== 'all') {
      conditions.push('weapon_id = ?');
      params.push(weaponId);
    }

    const isMysql = getDbType() === 'mysql';
    if (timeframe === 'daily') {
      conditions.push(isMysql ? 'created_at >= NOW() - INTERVAL 1 DAY' : "created_at >= datetime('now', '-1 day')");
    } else if (timeframe === 'weekly') {
      conditions.push(isMysql ? 'created_at >= NOW() - INTERVAL 7 DAY' : "created_at >= datetime('now', '-7 day')");
    } else if (timeframe === 'monthly') {
      conditions.push(isMysql ? 'created_at >= NOW() - INTERVAL 30 DAY' : "created_at >= datetime('now', '-30 day')");
    }

    if (sortBy === 'reaction') {
      conditions.push('avg_reaction_ms > 0');
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    let orderClause = 'ORDER BY score DESC, accuracy DESC';
    if (sortBy === 'accuracy') {
      orderClause = 'ORDER BY accuracy DESC, score DESC';
    } else if (sortBy === 'reaction') {
      orderClause = 'ORDER BY avg_reaction_ms ASC, score DESC';
    }

    const safeLimit = Math.min(100, Math.max(5, Number(limit) || 50));

    const rows = await query(
      `SELECT
        id,
        user_id as userId,
        username,
        mode_id as modeId,
        difficulty,
        weapon_id as weaponId,
        score,
        accuracy,
        avg_reaction_ms as avgReactionMs,
        best_reaction_ms as bestReactionMs,
        created_at as createdAt
       FROM leaderboard
       ${whereClause}
       ${orderClause}
       LIMIT ?`,
      [...params, safeLimit]
    );

    return res.json({ entries: rows });
  } catch (err) {
    console.error('[Leaderboard Get]', err);
    return res.status(500).json({ error: 'Failed to load leaderboard' });
  }
}
