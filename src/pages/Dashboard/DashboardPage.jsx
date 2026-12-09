import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Play, Clock, Target, Crosshair, Zap, Award, User, ArrowUpRight } from 'lucide-react';
import { AppLayout } from '../../layouts/AppLayout.jsx';
import { useApp } from '../../context/AppContext.jsx';
import { computeDashboardStats } from '../../services/statistics.js';
import { SimpleLineChart } from '../../components/ScoreBoard/PerformanceCharts.jsx';
import { TRAINING_MODES } from '../../game/modes/ModeConfig.js';
import { getWeaponConfig } from '../../game/weapons/WeaponConfig.js';

export function DashboardPage() {
  const { user, isGuest, sessions, gameplay } = useApp();
  const navigate = useNavigate();
  const stats = computeDashboardStats(sessions);

  const formatDuration = (sec) => {
    const mins = Math.floor(sec / 60);
    const rem = sec % 60;
    return mins > 0 ? `${mins}m ${rem}s` : `${rem}s`;
  };

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Player Header */}
        <div className="esports-panel rounded-xl p-6 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="h-14 w-14 rounded-xl border border-red-500/40 bg-red-500/15 flex items-center justify-center overflow-hidden">
              {user?.avatarUrl ? (
                <img src={user.avatarUrl} alt={user.username} className="h-full w-full object-cover" />
              ) : (
                <User className="h-7 w-7 text-red-400" />
              )}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-display text-2xl sm:text-3xl font-bold text-white uppercase">
                  {user ? user.username : 'Guest Operator'}
                </h1>
                <span className="rounded border border-white/10 bg-white/5 px-2 py-0.5 text-[11px] text-zinc-400">
                  {isGuest ? 'Local Guest Profile' : 'Verified Agent'}
                </span>
              </div>
              <p className="text-xs text-zinc-400 mt-0.5">
                {isGuest
                  ? 'Training stats are saved locally in your browser. Sign in to sync globally & compete on leaderboards.'
                  : 'All sessions synced to database and validated on global leaderboards.'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {isGuest && (
              <Link
                to="/auth"
                className="rounded-lg border border-white/15 bg-white/5 hover:bg-white/10 px-4 py-2.5 text-xs font-semibold text-zinc-200"
              >
                Sign In / Register
              </Link>
            )}
            <button
              onClick={() =>
                navigate(`/arena?mode=${gameplay.defaultMode || 'static'}&weapon=${gameplay.defaultWeapon || 'vandal'}`)
              }
              className="inline-flex items-center gap-2 rounded-lg bg-red-600 hover:bg-red-500 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white cursor-pointer"
            >
              <Play className="h-4 w-4 fill-current" />
              Start Quick Session
            </button>
          </div>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: 'Total Sessions', value: stats.totalSessions, icon: Target, color: 'text-white' },
            { label: 'Practice Time', value: formatDuration(stats.totalPracticeSeconds), icon: Clock, color: 'text-sky-400' },
            { label: 'Average Accuracy', value: `${stats.avgAccuracy}%`, icon: Crosshair, color: 'text-emerald-400' },
            { label: 'Best Score', value: stats.bestScore.toLocaleString(), icon: Award, color: 'text-red-400' },
            { label: 'Best Reaction', value: stats.bestReactionMs ? `${stats.bestReactionMs} ms` : '—', icon: Zap, color: 'text-amber-400' },
            { label: 'Most-Used Weapon', value: stats.mostUsedWeapon || '—', icon: Target, color: 'text-zinc-200' },
            { label: 'Favorite Mode', value: stats.favoriteMode || '—', icon: Target, color: 'text-zinc-200' },
            { label: 'Headshot Rate', value: `${stats.headshotPct}%`, icon: Crosshair, color: 'text-cyan-400' },
          ].map((kpi) => {
            const Icon = kpi.icon;
            return (
              <div key={kpi.label} className="esports-panel rounded-xl p-4">
                <div className="flex items-center justify-between text-xs text-zinc-400">
                  <span>{kpi.label}</span>
                  <Icon className="h-4 w-4 text-zinc-500" />
                </div>
                <div className={`font-mono-num mt-2 text-xl sm:text-2xl font-bold truncate ${kpi.color}`}>
                  {kpi.value}
                </div>
              </div>
            );
          })}
        </div>

        {/* Charts Row */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="esports-panel rounded-xl p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-display text-lg font-bold text-white uppercase">Score Progression</h2>
              <Link to="/statistics" className="text-xs text-red-400 hover:text-red-300 flex items-center gap-1">
                Full Analytics <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>
            <SimpleLineChart data={stats.trendSeries} dataKey="score" color="#ff4655" title="score progression" />
          </div>

          <div className="esports-panel rounded-xl p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-display text-lg font-bold text-white uppercase">Accuracy Trend (%)</h2>
              <span className="text-xs text-zinc-500">Last 20 sessions</span>
            </div>
            <SimpleLineChart data={stats.trendSeries} dataKey="accuracy" color="#34d399" unit="%" title="accuracy trend" />
          </div>
        </div>

        {/* Recent Training History */}
        <div className="esports-panel rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-lg font-bold text-white uppercase">Recent Training History</h2>
            <Link to="/history" className="text-xs text-red-400 hover:text-red-300">
              View All &amp; Compare →
            </Link>
          </div>

          {sessions.length === 0 ? (
            <div className="rounded-lg border border-white/10 bg-black/30 p-8 text-center">
              <p className="text-sm text-zinc-400">No training sessions recorded yet.</p>
              <button
                onClick={() => navigate('/training')}
                className="mt-3 inline-flex items-center gap-2 rounded-lg bg-red-600 hover:bg-red-500 px-4 py-2 text-xs font-semibold text-white cursor-pointer"
              >
                Choose a Mode &amp; Start
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-white/10 text-zinc-500 uppercase">
                    <th className="py-2.5 pr-4">Mode</th>
                    <th className="py-2.5 pr-4">Weapon</th>
                    <th className="py-2.5 pr-4">Difficulty</th>
                    <th className="py-2.5 pr-4">Score</th>
                    <th className="py-2.5 pr-4">Accuracy</th>
                    <th className="py-2.5 pr-4">Avg Reaction</th>
                    <th className="py-2.5">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {sessions.slice(0, 6).map((s, idx) => (
                    <tr key={s.sessionId || idx} className="hover:bg-white/[0.02]">
                      <td className="py-3 pr-4 font-medium text-white">
                        {TRAINING_MODES[s.modeId]?.name || s.modeId}
                      </td>
                      <td className="py-3 pr-4 text-zinc-300">{getWeaponConfig(s.weaponId).name}</td>
                      <td className="py-3 pr-4 capitalize text-zinc-400">{s.difficulty}</td>
                      <td className="py-3 pr-4 font-mono-num font-bold text-red-400">
                        {Number(s.score).toLocaleString()}
                      </td>
                      <td className="py-3 pr-4 font-mono-num text-emerald-400">{s.accuracy}%</td>
                      <td className="py-3 pr-4 font-mono-num text-zinc-300">
                        {s.avgReactionMs ? `${s.avgReactionMs} ms` : '—'}
                      </td>
                      <td className="py-3">
                        <button
                          onClick={() =>
                            navigate(`/arena?mode=${s.modeId}&weapon=${s.weaponId}&difficulty=${s.difficulty}`)
                          }
                          className="text-red-400 hover:text-red-300 font-medium cursor-pointer"
                        >
                          Replay
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </AppLayout>
  );
}
