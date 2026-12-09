import { TRAINING_MODES } from '../game/modes/ModeConfig.js';
import { getWeaponConfig } from '../game/weapons/WeaponConfig.js';

export function computeDashboardStats(sessions = []) {
  if (!sessions || sessions.length === 0) {
    return {
      totalSessions: 0,
      totalPracticeSeconds: 0,
      avgAccuracy: 0,
      bestScore: 0,
      bestReactionMs: 0,
      mostUsedWeapon: null,
      favoriteMode: null,
      totalShots: 0,
      totalHits: 0,
      totalHeadshots: 0,
      headshotPct: 0,
      trendSeries: [],
      dailySeries: [],
      weeklySeries: [],
      weaponBreakdown: [],
      modeBreakdown: [],
      personalBestsByMode: {},
    };
  }

  let totalPracticeSeconds = 0;
  let accSum = 0;
  let bestScore = 0;
  let bestReactionMs = Infinity;
  let totalShots = 0;
  let totalHits = 0;
  let totalHeadshots = 0;

  const weaponCounts = {};
  const weaponStats = {};
  const modeCounts = {};
  const modeStats = {};
  const personalBestsByMode = {};
  const dailyMap = {};
  const weeklyMap = {};

  for (const s of sessions) {
    totalPracticeSeconds += Number(s.durationSeconds || 0);
    accSum += Number(s.accuracy || 0);
    if (Number(s.score || 0) > bestScore) bestScore = Number(s.score);
    if (Number(s.bestReactionMs || 0) > 0 && Number(s.bestReactionMs) < bestReactionMs) {
      bestReactionMs = Number(s.bestReactionMs);
    }
    totalShots += Number(s.totalShots || 0);
    totalHits += Number(s.totalHits || 0);
    totalHeadshots += Number(s.headshots || 0);

    const wId = s.weaponId || 'vandal';
    weaponCounts[wId] = (weaponCounts[wId] || 0) + 1;
    if (!weaponStats[wId]) weaponStats[wId] = { sessions: 0, accSum: 0, shots: 0, hs: 0, hits: 0 };
    weaponStats[wId].sessions += 1;
    weaponStats[wId].accSum += Number(s.accuracy || 0);
    weaponStats[wId].shots += Number(s.totalShots || 0);
    weaponStats[wId].hits += Number(s.totalHits || 0);
    weaponStats[wId].hs += Number(s.headshots || 0);

    const mId = s.modeId || 'static';
    modeCounts[mId] = (modeCounts[mId] || 0) + 1;
    if (!modeStats[mId]) modeStats[mId] = { sessions: 0, scoreSum: 0, accSum: 0, bestScore: 0 };
    modeStats[mId].sessions += 1;
    modeStats[mId].scoreSum += Number(s.score || 0);
    modeStats[mId].accSum += Number(s.accuracy || 0);
    modeStats[mId].bestScore = Math.max(modeStats[mId].bestScore, Number(s.score || 0));

    if (!personalBestsByMode[mId] || Number(s.score) > personalBestsByMode[mId]) {
      personalBestsByMode[mId] = Number(s.score);
    }

    const dt = new Date(s.createdAt || Date.now());
    const dayKey = dt.toISOString().slice(0, 10);
    if (!dailyMap[dayKey]) dailyMap[dayKey] = { label: dayKey.slice(5), sessions: 0, scoreSum: 0, accSum: 0 };
    dailyMap[dayKey].sessions += 1;
    dailyMap[dayKey].scoreSum += Number(s.score || 0);
    dailyMap[dayKey].accSum += Number(s.accuracy || 0);

    // Week start (Monday)
    const weekDate = new Date(dt);
    const day = weekDate.getDay() || 7;
    weekDate.setDate(weekDate.getDate() - day + 1);
    const weekKey = weekDate.toISOString().slice(0, 10);
    if (!weeklyMap[weekKey]) weeklyMap[weekKey] = { label: `Wk ${weekKey.slice(5)}`, sessions: 0, scoreSum: 0, accSum: 0 };
    weeklyMap[weekKey].sessions += 1;
    weeklyMap[weekKey].scoreSum += Number(s.score || 0);
    weeklyMap[weekKey].accSum += Number(s.accuracy || 0);
  }

  const mostUsedWeaponId = Object.entries(weaponCounts).sort((a, b) => b[1] - a[1])[0]?.[0];
  const favoriteModeId = Object.entries(modeCounts).sort((a, b) => b[1] - a[1])[0]?.[0];

  // Reverse chronological -> chronological for trend line
  const ordered = [...sessions].reverse().slice(-20);
  const trendSeries = ordered.map((s, idx) => ({
    index: idx + 1,
    score: Number(s.score || 0),
    accuracy: Number(s.accuracy || 0),
    reactionMs: Number(s.avgReactionMs || 0),
    label: `#${idx + 1}`,
  }));

  const dailySeries = Object.entries(dailyMap)
    .sort((a, b) => a[0].localeCompare(b[0]))
    .slice(-14)
    .map(([, d]) => ({
      label: d.label,
      sessions: d.sessions,
      avgScore: Math.round(d.scoreSum / d.sessions),
      avgAccuracy: Math.round((d.accSum / d.sessions) * 10) / 10,
    }));

  const weeklySeries = Object.entries(weeklyMap)
    .sort((a, b) => a[0].localeCompare(b[0]))
    .slice(-8)
    .map(([, w]) => ({
      label: w.label,
      sessions: w.sessions,
      avgScore: Math.round(w.scoreSum / w.sessions),
      avgAccuracy: Math.round((w.accSum / w.sessions) * 10) / 10,
    }));

  const weaponBreakdown = Object.entries(weaponStats).map(([id, st]) => ({
    id,
    name: getWeaponConfig(id).name,
    sessions: st.sessions,
    avgAccuracy: Math.round((st.accSum / st.sessions) * 10) / 10,
    headshotPct: st.hits > 0 ? Math.round((st.hs / st.hits) * 1000) / 10 : 0,
  }));

  const modeBreakdown = Object.entries(modeStats).map(([id, st]) => ({
    id,
    name: TRAINING_MODES[id]?.shortName || id,
    sessions: st.sessions,
    bestScore: st.bestScore,
    avgScore: Math.round(st.scoreSum / st.sessions),
    avgAccuracy: Math.round((st.accSum / st.sessions) * 10) / 10,
  }));

  return {
    totalSessions: sessions.length,
    totalPracticeSeconds,
    avgAccuracy: Math.round((accSum / sessions.length) * 10) / 10,
    bestScore,
    bestReactionMs: bestReactionMs === Infinity ? 0 : bestReactionMs,
    mostUsedWeapon: mostUsedWeaponId ? getWeaponConfig(mostUsedWeaponId).name : null,
    favoriteMode: favoriteModeId ? TRAINING_MODES[favoriteModeId]?.name : null,
    totalShots,
    totalHits,
    totalHeadshots,
    headshotPct: totalHits > 0 ? Math.round((totalHeadshots / totalHits) * 1000) / 10 : 0,
    trendSeries,
    dailySeries,
    weeklySeries,
    weaponBreakdown,
    modeBreakdown,
    personalBestsByMode,
  };
}
