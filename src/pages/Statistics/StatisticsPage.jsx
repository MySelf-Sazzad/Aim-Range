import React from 'react';
import {
  Activity,
  BarChart3,
  Crosshair,
  Target,
  Timer,
  Trophy,
} from 'lucide-react';
import { AppLayout } from '../../layouts/AppLayout.jsx';
import { useApp } from '../../context/AppContext.jsx';
import { computeDashboardStats } from '../../services/statistics.js';
import { SimpleBarChart, SimpleLineChart } from '../../components/ScoreBoard/PerformanceCharts.jsx';
import { TRAINING_MODE_LIST } from '../../game/modes/ModeConfig.js';
import { EmptyState, PageHeader, StatTile } from '../../components/ui/index.jsx';

function ChartPanel({ eyebrow, title, meta, children, className }) {
  return (
    <div className={`panel p-5 ${className || ''}`}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="eyebrow">{eyebrow}</div>
          <h2 className="mt-1 font-display text-lg font-medium text-ink">{title}</h2>
        </div>
        {meta && <span className="mono text-[8.5px] uppercase tracking-[0.1em] text-faint">{meta}</span>}
      </div>
      <div className="mt-4">{children}</div>
    </div>
  );
}

export function StatisticsPage() {
  const { sessions } = useApp();
  const stats = computeDashboardStats(sessions);

  return (
    <AppLayout>
      <div className="space-y-6">
        <PageHeader
          eyebrow="Review / analytics"
          title="Performance telemetry."
          description="Shots, hits, headshots, and reaction times across every recorded session. Daily and weekly aggregates reveal whether the work is compounding."
          actions={
            <span className="mono hidden items-center gap-2 text-[9px] uppercase tracking-[0.12em] text-faint sm:flex">
              <span className="h-1 w-1 rounded-full bg-accent" />
              {stats.totalSessions} sessions indexed
            </span>
          }
        />

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
          <StatTile label="Shots fired" value={stats.totalShots.toLocaleString()} hint="All-time trigger pulls" icon={Crosshair} />
          <StatTile label="Hits landed" value={stats.totalHits.toLocaleString()} hint={`${stats.avgAccuracy}% overall accuracy`} icon={Target} />
          <StatTile label="Headshots" value={stats.totalHeadshots.toLocaleString()} hint={`${stats.headshotPct}% of all hits`} icon={Activity} />
          <StatTile
            label="Fastest reaction"
            value={stats.bestReactionMs ? `${stats.bestReactionMs} ms` : '—'}
            hint="Personal reaction record"
            icon={Timer}
            emphasis
          />
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <ChartPanel
            eyebrow="Daily aggregate"
            title="Average score by day"
            meta="Last 7 days"
          >
            <SimpleBarChart data={stats.dailySeries} dataKey="avgScore" color="#cdff3f" />
          </ChartPanel>

          <ChartPanel
            eyebrow="Weekly aggregate"
            title="Average accuracy by week"
            meta="Last 6 weeks"
          >
            <SimpleBarChart data={stats.weeklySeries} dataKey="avgAccuracy" color="#f1f2e9" unit="%" />
          </ChartPanel>
        </div>

        <ChartPanel
          eyebrow="Reaction"
          title="Reaction time trend"
          meta="Lower is better"
        >
          <SimpleLineChart
            data={stats.trendSeries.filter((d) => d.reactionMs > 0)}
            dataKey="reactionMs"
            color="#cdff3f"
            unit="ms"
            title="reaction trend"
          />
        </ChartPanel>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="panel overflow-hidden">
            <div className="flex items-center justify-between border-b border-line px-5 py-4">
              <div>
                <div className="eyebrow">Arsenal</div>
                <h2 className="mt-1 font-display text-lg font-medium text-ink">Weapon breakdown</h2>
              </div>
              <BarChart3 className="h-4 w-4 text-faint" strokeWidth={1.6} />
            </div>
            {stats.weaponBreakdown.length === 0 ? (
              <EmptyState
                icon={Crosshair}
                title="No weapon telemetry yet"
                description="Complete a session with any weapon to populate this breakdown."
              />
            ) : (
              <div className="divide-y divide-line">
                {stats.weaponBreakdown.map((weapon) => (
                  <div key={weapon.id} className="flex items-center justify-between gap-4 px-5 py-3.5">
                    <div className="min-w-0">
                      <div className="text-[12px] font-medium text-ink">{weapon.name}</div>
                      <div className="mono mt-0.5 text-[8.5px] uppercase tracking-[0.1em] text-faint">
                        {weapon.sessions} {weapon.sessions === 1 ? 'session' : 'sessions'}
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-6">
                      <div className="text-right">
                        <div className="eyebrow text-[8px]">Accuracy</div>
                        <div className="mono mt-1 text-[12px] text-ok">{weapon.avgAccuracy}%</div>
                      </div>
                      <div className="text-right">
                        <div className="eyebrow text-[8px]">Headshot</div>
                        <div className="mono mt-1 text-[12px] text-ink">{weapon.headshotPct}%</div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="panel overflow-hidden">
            <div className="flex items-center justify-between border-b border-line px-5 py-4">
              <div>
                <div className="eyebrow">Records</div>
                <h2 className="mt-1 font-display text-lg font-medium text-ink">Personal best by drill</h2>
              </div>
              <Trophy className="h-4 w-4 text-faint" strokeWidth={1.6} />
            </div>
            <div className="grid grid-cols-1 divide-y divide-line sm:grid-cols-2 sm:divide-y-0">
              {TRAINING_MODE_LIST.map((mode, index) => (
                <div
                  key={mode.id}
                  className={`flex items-center justify-between gap-3 px-5 py-3 ${
                    index % 2 === 0 ? 'sm:border-r sm:border-line' : ''
                  } ${index > 1 ? 'sm:border-t sm:border-line' : ''}`}
                >
                  <div className="min-w-0">
                    <span className="mono mr-2 text-[8.5px] text-faint">
                      {String(mode.number).padStart(2, '0')}
                    </span>
                    <span className="truncate text-[11.5px] text-muted">{mode.shortName}</span>
                  </div>
                  <span
                    className={`mono shrink-0 text-[12px] font-medium ${
                      stats.personalBestsByMode[mode.id] ? 'text-ink' : 'text-faint'
                    }`}
                  >
                    {stats.personalBestsByMode[mode.id]
                      ? stats.personalBestsByMode[mode.id].toLocaleString()
                      : '—'}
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
