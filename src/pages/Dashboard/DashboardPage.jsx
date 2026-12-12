import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Play,
  ArrowUpRight,
  Crosshair,
  Target,
  Clock,
  Award,
  Zap,
  ChevronRight,
} from 'lucide-react';
import { AppLayout } from '../../layouts/AppLayout.jsx';
import { useApp } from '../../context/AppContext.jsx';
import { computeDashboardStats } from '../../services/statistics.js';
import { SimpleLineChart } from '../../components/ScoreBoard/PerformanceCharts.jsx';
import { TRAINING_MODES } from '../../game/modes/ModeConfig.js';
import { getWeaponConfig } from '../../game/weapons/WeaponConfig.js';
import { calculateCmPer360, calculateEDPI } from '../../game/systems/SensitivitySystem.js';
import {
  Badge,
  Button,
  EmptyState,
  PageHeader,
  StatTile,
} from '../../components/ui/index.jsx';

function formatDuration(sec) {
  const mins = Math.floor(sec / 60);
  const rem = Math.round(sec % 60);
  return mins > 0 ? `${mins}m ${rem}s` : `${rem}s`;
}

function SetupItem({ label, value, hint, to, dotColor }) {
  return (
    <Link
      to={to}
      className="group flex items-center justify-between gap-3 px-4 py-4 transition-colors hover:bg-white/[0.02]"
    >
      <div className="min-w-0">
        <div className="eyebrow text-[8.5px]">{label}</div>
        <div className="mt-1.5 flex items-center gap-2 truncate text-[12px] font-medium text-ink">
          {dotColor && <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ backgroundColor: dotColor }} />}
          <span className="truncate">{value}</span>
        </div>
        <div className="mono mt-1 truncate text-[8.5px] uppercase tracking-[0.1em] text-faint">{hint}</div>
      </div>
      <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-faint transition-all group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-accent" strokeWidth={1.6} />
    </Link>
  );
}

export function DashboardPage() {
  const { user, isGuest, sessions, gameplay, activeCrosshair, sensitivity } = useApp();
  const navigate = useNavigate();
  const stats = computeDashboardStats(sessions);

  const edpi = calculateEDPI(sensitivity.dpi, sensitivity.sensitivity);
  const cm360 = calculateCmPer360(sensitivity.dpi, sensitivity.sensitivity);
  const defaultMode = TRAINING_MODES[gameplay.defaultMode] || TRAINING_MODES.static;
  const defaultWeapon = getWeaponConfig(gameplay.defaultWeapon);
  const today = new Date().toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });

  return (
    <AppLayout>
      <div className="space-y-6">
        <PageHeader
          eyebrow={`Overview / ${today}`}
          title={
            <>
              Welcome back, {user ? user.username : 'operator'}
              <span className="text-accent">.</span>
            </>
          }
          description={
            isGuest
              ? 'You are training as a guest. Sessions are stored locally in this browser — sign in to sync history, settings, and verified leaderboard runs.'
              : 'Every session is synced to your profile. Review the signal, adjust the setup, and go again.'
          }
          actions={
            <>
              {isGuest && (
                <Button to="/auth" variant="outline">
                  Sync progress
                </Button>
              )}
              <Button
                variant="accent"
                onClick={() =>
                  navigate(
                    `/arena?mode=${gameplay.defaultMode || 'static'}&weapon=${gameplay.defaultWeapon || 'vandal'}`
                  )
                }
              >
                <Play className="h-3.5 w-3.5 fill-current" />
                Start session
              </Button>
            </>
          }
        />

        <div className="panel grid grid-cols-1 divide-y divide-line sm:grid-cols-2 sm:divide-y-0 sm:divide-x lg:grid-cols-4">
          <SetupItem
            label="Default drill"
            value={defaultMode.shortName}
            hint={`Mode ${String(defaultMode.number).padStart(2, '0')} / ${defaultMode.category}`}
            to="/training"
          />
          <SetupItem
            label="Primary weapon"
            value={defaultWeapon.name}
            hint={defaultWeapon.firingModeLabel}
            to="/weapons"
          />
          <SetupItem
            label="Active crosshair"
            value={activeCrosshair.name}
            hint="1:1 render sync"
            to="/crosshair"
            dotColor={activeCrosshair.color}
          />
          <SetupItem
            label="Mouse calibration"
            value={`${edpi} eDPI`}
            hint={`${cm360} cm / 360°`}
            to="/sensitivity"
          />
        </div>

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
          <StatTile label="Sessions" value={stats.totalSessions} hint="All-time recorded runs" icon={Target} />
          <StatTile
            label="Practice time"
            value={formatDuration(stats.totalPracticeSeconds)}
            hint="Cumulative range time"
            icon={Clock}
          />
          <StatTile
            label="Avg accuracy"
            value={`${stats.avgAccuracy}%`}
            hint="Across every session"
            icon={Crosshair}
          />
          <StatTile
            label="Best score"
            value={stats.bestScore.toLocaleString()}
            hint="Personal record"
            icon={Award}
            emphasis
          />
        </div>

        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          <div className="panel p-5 xl:col-span-8">
            <div className="mb-3 flex items-start justify-between gap-3">
              <div>
                <div className="eyebrow">Score progression</div>
                <h2 className="mt-1 font-display text-lg font-medium text-ink">Session output</h2>
              </div>
              <Link to="/statistics" className="link-arrow">
                Analytics <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>
            <SimpleLineChart
              data={stats.trendSeries}
              dataKey="score"
              color="#cdff3f"
              title="score progression"
            />
          </div>

          <div className="panel flex flex-col p-5 xl:col-span-4">
            <div className="flex items-center justify-between">
              <div className="eyebrow">Performance signal</div>
              <span className="mono text-[8.5px] uppercase tracking-[0.12em] text-faint">
                {sessions.length > 0 ? `${sessions.length} runs` : 'Empty'}
              </span>
            </div>
            <div className="mt-2 flex-1 divide-y divide-line">
              {[
                {
                  label: 'Best reaction',
                  value: stats.bestReactionMs ? `${stats.bestReactionMs} ms` : '—',
                  icon: Zap,
                },
                {
                  label: 'Headshot share',
                  value: `${stats.headshotPct}%`,
                  icon: Crosshair,
                },
                {
                  label: 'Favourite drill',
                  value: stats.favoriteMode || '—',
                  icon: Target,
                },
                {
                  label: 'Most-used weapon',
                  value: stats.mostUsedWeapon || '—',
                  icon: Award,
                },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <div key={item.label} className="flex items-center justify-between gap-3 py-3.5">
                    <span className="flex items-center gap-2 text-[11.5px] text-muted">
                      <Icon className="h-3.5 w-3.5 text-faint" strokeWidth={1.6} />
                      {item.label}
                    </span>
                    <span className="mono text-[12px] font-medium text-ink">{item.value}</span>
                  </div>
                );
              })}
            </div>
            <Link to="/statistics" className="link-arrow mt-3 border-t border-line pt-3.5">
              Read full telemetry <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>

        <div className="panel p-5">
          <div className="mb-3 flex items-start justify-between gap-3">
            <div>
              <div className="eyebrow">Accuracy</div>
              <h2 className="mt-1 font-display text-lg font-medium text-ink">Consistency trend</h2>
            </div>
            <span className="mono text-[8.5px] uppercase tracking-[0.12em] text-faint">
              Last {Math.min(stats.trendSeries.length, 20)} sessions
            </span>
          </div>
          <SimpleLineChart
            data={stats.trendSeries}
            dataKey="accuracy"
            color="#f1f2e9"
            unit="%"
            title="accuracy trend"
          />
        </div>

        <div className="panel overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4">
            <div>
              <div className="eyebrow">Training log</div>
              <h2 className="mt-1 font-display text-lg font-medium text-ink">Recent sessions</h2>
            </div>
            <Link to="/history" className="link-arrow">
              Full history <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {sessions.length === 0 ? (
            <EmptyState
              icon={Target}
              title="No sessions recorded"
              description="The range is calibrated and waiting. Run a drill to start building your baseline."
              action={
                <Button variant="accent" onClick={() => navigate('/training')}>
                  Choose a drill <ChevronRight className="h-3.5 w-3.5" />
                </Button>
              }
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Drill</th>
                    <th>Weapon</th>
                    <th>Difficulty</th>
                    <th>Score</th>
                    <th>Accuracy</th>
                    <th>Reaction</th>
                    <th>Date</th>
                    <th className="text-right">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {sessions.slice(0, 6).map((session, index) => (
                    <tr key={session.sessionId || index}>
                      <td>
                        <span className="font-medium text-ink">
                          {TRAINING_MODES[session.modeId]?.shortName || session.modeId}
                        </span>
                      </td>
                      <td>{getWeaponConfig(session.weaponId).name}</td>
                      <td className="capitalize">{session.difficulty}</td>
                      <td className="mono font-medium text-ink">{Number(session.score).toLocaleString()}</td>
                      <td className="mono text-ok">{session.accuracy}%</td>
                      <td className="mono">{session.avgReactionMs ? `${session.avgReactionMs} ms` : '—'}</td>
                      <td className="mono text-[10.5px] text-faint">
                        {session.createdAt
                          ? new Date(session.createdAt).toLocaleDateString('en-US', {
                              month: 'short',
                              day: 'numeric',
                            })
                          : '—'}
                      </td>
                      <td className="text-right">
                        <button
                          onClick={() =>
                            navigate(
                              `/arena?mode=${session.modeId}&weapon=${session.weaponId}&difficulty=${session.difficulty}`
                            )
                          }
                          className="inline-flex items-center gap-1 text-[11px] font-medium text-muted transition-colors hover:text-accent"
                        >
                          Replay <Play className="h-2.5 w-2.5 fill-current" />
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
