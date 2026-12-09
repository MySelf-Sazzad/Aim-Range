import React from 'react';
import { AppLayout } from '../../layouts/AppLayout.jsx';
import { useApp } from '../../context/AppContext.jsx';
import { computeDashboardStats } from '../../services/statistics.js';
import { SimpleBarChart, SimpleLineChart } from '../../components/ScoreBoard/PerformanceCharts.jsx';
import { TRAINING_MODE_LIST } from '../../game/modes/ModeConfig.js';

export function StatisticsPage() {
  const { sessions } = useApp();
  const stats = computeDashboardStats(sessions);

  return (
    <AppLayout>
      <div className="space-y-6">
        <div>
          <h1 className="font-display text-3xl font-bold text-white uppercase">Player Statistics</h1>
          <p className="text-sm text-zinc-400">
            Daily &amp; weekly training telemetry, weapon proficiency, and personal records across all 10 modes.
          </p>
        </div>

        {/* Summary KPI Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="esports-panel rounded-xl p-4">
            <div className="text-xs text-zinc-400">Total Shots Fired</div>
            <div className="font-mono-num mt-1 text-2xl font-bold text-white">{stats.totalShots.toLocaleString()}</div>
          </div>
          <div className="esports-panel rounded-xl p-4">
            <div className="text-xs text-zinc-400">Total Hits Landed</div>
            <div className="font-mono-num mt-1 text-2xl font-bold text-emerald-400">{stats.totalHits.toLocaleString()}</div>
          </div>
          <div className="esports-panel rounded-xl p-4">
            <div className="text-xs text-zinc-400">Total Headshots</div>
            <div className="font-mono-num mt-1 text-2xl font-bold text-cyan-400">{stats.totalHeadshots.toLocaleString()}</div>
          </div>
          <div className="esports-panel rounded-xl p-4">
            <div className="text-xs text-zinc-400">Overall Headshot %</div>
            <div className="font-mono-num mt-1 text-2xl font-bold text-red-400">{stats.headshotPct}%</div>
          </div>
        </div>

        {/* Daily & Weekly Graphs */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="esports-panel rounded-xl p-5">
            <h2 className="font-display text-lg font-bold text-white uppercase mb-2">Daily Average Score</h2>
            <SimpleBarChart data={stats.dailySeries} dataKey="avgScore" color="#ff4655" />
          </div>

          <div className="esports-panel rounded-xl p-5">
            <h2 className="font-display text-lg font-bold text-white uppercase mb-2">Weekly Average Accuracy (%)</h2>
            <SimpleBarChart data={stats.weeklySeries} dataKey="avgAccuracy" color="#34d399" unit="%" />
          </div>
        </div>

        {/* Reaction Time Trend */}
        <div className="esports-panel rounded-xl p-5">
          <h2 className="font-display text-lg font-bold text-white uppercase mb-2">Average Reaction Time Trend (ms)</h2>
          <SimpleLineChart
            data={stats.trendSeries.filter((d) => d.reactionMs > 0)}
            dataKey="reactionMs"
            color="#f59e0b"
            unit="ms"
            title="reaction trend"
          />
        </div>

        {/* Weapon & Mode Breakdown */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="esports-panel rounded-xl p-5">
            <h2 className="font-display text-lg font-bold text-white uppercase mb-3">Weapon Breakdown</h2>
            {stats.weaponBreakdown.length === 0 ? (
              <p className="text-xs text-zinc-500">No weapon telemetry recorded yet.</p>
            ) : (
              <div className="space-y-3">
                {stats.weaponBreakdown.map((w) => (
                  <div key={w.id} className="rounded-lg border border-white/10 bg-black/30 p-3 flex items-center justify-between text-xs">
                    <div>
                      <div className="font-semibold text-white">{w.name}</div>
                      <div className="text-zinc-500">{w.sessions} sessions</div>
                    </div>
                    <div className="flex gap-5 font-mono-num">
                      <div>
                        <span className="text-zinc-500 block text-[10px]">AVG ACC</span>
                        <span className="text-emerald-400 font-semibold">{w.avgAccuracy}%</span>
                      </div>
                      <div>
                        <span className="text-zinc-500 block text-[10px]">HS %</span>
                        <span className="text-cyan-400 font-semibold">{w.headshotPct}%</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="esports-panel rounded-xl p-5">
            <h2 className="font-display text-lg font-bold text-white uppercase mb-3">Personal Records by Mode</h2>
            <div className="grid grid-cols-2 gap-2.5 text-xs">
              {TRAINING_MODE_LIST.map((m) => (
                <div key={m.id} className="rounded-lg border border-white/10 bg-black/30 p-3 flex items-center justify-between">
                  <span className="text-zinc-300 truncate pr-2">{m.shortName}</span>
                  <span className="font-mono-num font-bold text-amber-400">
                    {stats.personalBestsByMode[m.id] ? stats.personalBestsByMode[m.id].toLocaleString() : '—'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
