import { execute, query, queryOne } from '../config/db.js';
import { validateTrainingSubmission } from '../utils/scoreValidator.js';

export async function submitTrainingResult(req, res) {
  try {
    const validation = validateTrainingSubmission(req.body);
    if (!validation.valid) {
      return res.status(422).json({
        error: 'Training result failed server-side validation',
        details: validation.errors,
      });
    }

    const {
      modeId,
      difficulty,
      weaponId,
      durationSeconds,
      settings = {},
      score,
      accuracy,
      totalShots,
      totalHits,
      totalMisses,
      headshots = 0,
      bodyshots = 0,
      headshotPercentage = 0,
      avgReactionMs = 0,
      bestReactionMs = 0,
      targetsDestroyed = 0,
      scorePerMinute = 0,
      shotsPerMinute = 0,
    } = req.body;

    // 1. Insert session
    const sessionRes = await execute(
      `INSERT INTO training_sessions (user_id, mode_id, difficulty, weapon_id, duration_seconds, settings_json)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [req.user.id, modeId, difficulty, weaponId, Math.round(durationSeconds), JSON.stringify(settings)]
    );

    // 2. Insert result
    const resultRes = await execute(
      `INSERT INTO training_results (
        session_id, user_id, score, accuracy, total_shots, total_hits, total_misses,
        headshots, bodyshots, headshot_percentage, avg_reaction_ms, best_reaction_ms,
        targets_destroyed, score_per_minute, shots_per_minute
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        sessionRes.insertId,
        req.user.id,
        Math.round(score),
        Number(Number(accuracy).toFixed(2)),
        totalShots,
        totalHits,
        totalMisses,
        headshots,
        bodyshots,
        Number(Number(headshotPercentage).toFixed(2)),
        Math.round(avgReactionMs),
        Math.round(bestReactionMs),
        targetsDestroyed,
        Math.round(scorePerMinute),
        Math.round(shotsPerMinute),
      ]
    );

    // 3. Insert into global leaderboard (if score > 0)
    if (score > 0) {
      await execute(
        `INSERT INTO leaderboard (
          user_id, username, result_id, mode_id, difficulty, weapon_id,
          score, accuracy, avg_reaction_ms, best_reaction_ms
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          req.user.id,
          req.user.username,
          resultRes.insertId,
          modeId,
          difficulty,
          weaponId,
          Math.round(score),
          Number(Number(accuracy).toFixed(2)),
          Math.round(avgReactionMs),
          Math.round(bestReactionMs),
        ]
      );
    }

    const bestRow = await queryOne(
      `SELECT MAX(r.score) as bestScore
       FROM training_results r
       JOIN training_sessions s ON s.id = r.session_id
       WHERE r.user_id = ? AND s.mode_id = ?`,
      [req.user.id, modeId]
    );

    return res.status(201).json({
      sessionId: sessionRes.insertId,
      resultId: resultRes.insertId,
      personalBestForMode: bestRow?.bestScore || Math.round(score),
    });
  } catch (err) {
    console.error('[Training Submit]', err);
    return res.status(500).json({ error: 'Failed to record training session' });
  }
}

export async function getTrainingHistory(req, res) {
  try {
    const limit = Math.min(200, Math.max(1, Number(req.query.limit || 50)));
    const modeFilter = req.query.modeId;
    const weaponFilter = req.query.weaponId;

    const conditions = ['s.user_id = ?'];
    const params = [req.user.id];

    if (modeFilter && modeFilter !== 'all') {
      conditions.push('s.mode_id = ?');
      params.push(modeFilter);
    }
    if (weaponFilter && weaponFilter !== 'all') {
      conditions.push('s.weapon_id = ?');
      params.push(weaponFilter);
    }

    const rows = await query(
      `SELECT
        s.id as sessionId,
        s.mode_id as modeId,
        s.difficulty,
        s.weapon_id as weaponId,
        s.duration_seconds as durationSeconds,
        s.created_at as createdAt,
        r.score,
        r.accuracy,
        r.total_shots as totalShots,
        r.total_hits as totalHits,
        r.total_misses as totalMisses,
        r.headshots,
        r.bodyshots,
        r.headshot_percentage as headshotPercentage,
        r.avg_reaction_ms as avgReactionMs,
        r.best_reaction_ms as bestReactionMs,
        r.targets_destroyed as targetsDestroyed,
        r.score_per_minute as scorePerMinute,
        r.shots_per_minute as shotsPerMinute
       FROM training_sessions s
       JOIN training_results r ON r.session_id = s.id
       WHERE ${conditions.join(' AND ')}
       ORDER BY s.created_at DESC
       LIMIT ?`,
      [...params, limit]
    );

    return res.json({ sessions: rows });
  } catch (err) {
    console.error('[Training History]', err);
    return res.status(500).json({ error: 'Failed to load training history' });
  }
}
