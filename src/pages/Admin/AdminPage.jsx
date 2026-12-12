import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ShieldCheck,
  Users,
  Activity,
  Gamepad2,
  Calendar,
  Globe,
  RefreshCw,
  LogOut,
  Lock,
  ArrowLeft,
  AlertCircle,
  ArrowUpRight,
} from 'lucide-react';
import {
  adminLogin,
  fetchAdminStats,
  getAdminToken,
  setAdminToken,
} from '../../services/analytics.js';
import { TRAINING_MODES } from '../../game/modes/ModeConfig.js';
import { Badge, Button, LogoMark, StatTile } from '../../components/ui/index.jsx';

export function AdminPage() {
  const [token, setToken] = useState(() => getAdminToken());
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  const [stats, setStats] = useState(null);
  const [statsError, setStatsError] = useState('');
  const [loadingStats, setLoadingStats] = useState(false);

  const loadStats = useCallback(async () => {
    if (!getAdminToken()) return;
    setLoadingStats(true);
    setStatsError('');
    try {
      const data = await fetchAdminStats();
      setStats(data);
    } catch (err) {
      if (err.status === 401 || err.status === 403) {
        setAdminToken('');
        setToken('');
        setStats(null);
      } else {
        setStatsError(err.message);
      }
    } finally {
      setLoadingStats(false);
    }
  }, []);

  useEffect(() => {
    if (!token) return undefined;
    loadStats();
    const timer = setInterval(loadStats, 10_000);
    return () => clearInterval(timer);
  }, [token, loadStats]);

  const handleLogin = async (e) => {
    e.preventDefault();
    setAuthError('');
    setAuthLoading(true);
    try {
      const res = await adminLogin(username, password);
      setToken(res.token);
      setPassword('');
    } catch (err) {
      setAuthError(err.message || 'Invalid credentials');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = () => {
    setAdminToken('');
    setToken('');
    setStats(null);
    setUsername('');
    setPassword('');
  };

  const chartDays = useMemo(() => {
    const rows = stats?.dailyHistory ? [...stats.dailyHistory].reverse().slice(-14) : [];
    const maxVal = Math.max(1, ...rows.map((r) => r.totalVisitors));
    return rows.map((r) => ({
      ...r,
      totalPct: Math.round((r.totalVisitors / maxVal) * 100),
      newPct: Math.round((r.newVisitors / maxVal) * 100),
    }));
  }, [stats]);

  if (!token) {
    return (
      <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-void p-4">
        <div className="range-grid pointer-events-none absolute inset-0 opacity-30 [mask-image:radial-gradient(ellipse_at_center,black,transparent_70%)]" />
        <div className="relative w-full max-w-sm">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-[11px] text-faint transition-colors hover:text-ink"
          >
            <ArrowLeft className="h-3 w-3" strokeWidth={1.7} />
            Back to AIM RANGE
          </Link>

          <div className="panel mt-4 overflow-hidden">
            <div className="border-b border-line px-6 py-5">
              <div className="flex items-center gap-3">
                <span className="grid h-9 w-9 place-items-center rounded-lg border border-line bg-white/[0.02] text-accent">
                  <Lock className="h-4 w-4" strokeWidth={1.6} />
                </span>
                <div>
                  <div className="eyebrow">Restricted</div>
                  <h1 className="mt-0.5 font-display text-lg font-medium tracking-[-0.02em] text-ink">
                    Owner console
                  </h1>
                </div>
              </div>
            </div>

            <form onSubmit={handleLogin} className="space-y-4 p-6">
              {authError && (
                <div className="flex items-center gap-2 rounded-lg border border-danger/25 bg-danger/[0.06] px-3 py-2 text-[11px] text-danger">
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" strokeWidth={1.8} />
                  <span>{authError}</span>
                </div>
              )}

              <label className="block">
                <span className="eyebrow mb-1.5 block">Admin username</span>
                <input
                  type="text"
                  required
                  autoComplete="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="field"
                />
              </label>

              <label className="block">
                <span className="eyebrow mb-1.5 block">Admin password</span>
                <input
                  type="password"
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="field"
                />
              </label>

              <Button variant="accent" size="lg" type="submit" disabled={authLoading} className="w-full">
                <ShieldCheck className="h-4 w-4" strokeWidth={1.7} />
                {authLoading ? 'Verifying…' : 'Unlock console'}
              </Button>

              <p className="mono text-center text-[8px] uppercase leading-relaxed tracking-[0.1em] text-faint">
                Access is logged · telemetry refreshes every 10 seconds
              </p>
            </form>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-void">
      <header className="sticky top-0 z-30 border-b border-line bg-void/90 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-[1400px] items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <span className="grid h-8 w-8 place-items-center rounded-[7px] border border-line bg-surface text-accent">
              <LogoMark className="h-[18px] w-[18px]" />
            </span>
            <div>
              <div className="flex items-baseline gap-1">
                <span className="font-display text-[15px] font-semibold tracking-[-0.025em] text-ink">AIMRANGE</span>
                <Badge tone="neutral" className="ml-1">
                  Admin
                </Badge>
              </div>
              <div className="mono mt-0.5 text-[8px] uppercase tracking-[0.14em] text-faint">
                Live telemetry · auto-refresh 10s
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" as={Link} to="/">
              View site
              <ArrowUpRight className="h-3 w-3" strokeWidth={1.7} />
            </Button>
            <Button variant="outline" size="sm" onClick={loadStats} disabled={loadingStats}>
              <RefreshCw className={`h-3 w-3 ${loadingStats ? 'animate-spin' : ''}`} strokeWidth={1.7} />
              Refresh
            </Button>
            <Button variant="danger" size="sm" onClick={handleLogout}>
              <LogOut className="h-3 w-3" strokeWidth={1.7} />
              Lock
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1400px] space-y-6 px-4 py-6 sm:px-6 lg:py-8">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-6">
          <div>
            <div className="eyebrow">Owner / analytics</div>
            <h1 className="mt-2 font-display text-[30px] font-medium leading-[1.05] tracking-[-0.03em] text-ink sm:text-[38px]">
              Visitor & player telemetry<span className="text-accent">.</span>
            </h1>
            <p className="mt-2 max-w-2xl text-[12px] leading-relaxed text-muted">
              Automatic IP-based tracking across guest and player visits. No visitor login required.
            </p>
          </div>
          <span className="mono inline-flex items-center gap-2 rounded border border-line bg-white/[0.02] px-2.5 py-1 text-[8.5px] uppercase tracking-[0.14em] text-faint">
            <span className="h-1 w-1 rounded-full bg-accent animate-pulse-soft" />
            {loadingStats ? 'Syncing' : 'Live'}
          </span>
        </div>

        {statsError && (
          <div className="rounded-lg border border-danger/25 bg-danger/[0.06] px-4 py-3 text-[11px] text-danger">
            {statsError}
          </div>
        )}

        {stats?.storageMode === 'ephemeral-tmp' && (
          <div className="flex items-start gap-2.5 rounded-lg border border-warn/25 bg-warn/[0.05] px-4 py-3 text-[11px] leading-relaxed text-warn">
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" strokeWidth={1.7} />
            <div>
              <strong className="font-medium">Serverless memory mode active.</strong> Live active users and visits
              work now, but Vercel container memory resets periodically. Connect Upstash Redis under{' '}
              <span className="text-ink">Storage</span> to persist 10-day and lifetime counts.
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5 lg:gap-4">
          <div className="panel border-accent/25 p-4 sm:p-5">
            <div className="flex items-center justify-between gap-3">
              <span className="eyebrow">Active now</span>
              <span className="mono inline-flex items-center gap-1.5 text-[8px] uppercase tracking-[0.12em] text-accent">
                <span className="h-1 w-1 rounded-full bg-accent animate-pulse-soft" />
                Live
              </span>
            </div>
            <div className="mono mt-3 text-[30px] font-medium leading-none text-ink">{stats?.activeNow ?? 0}</div>
            <div className="mt-2.5 flex items-center gap-1.5 text-[10.5px] text-muted">
              <Gamepad2 className="h-3 w-3 text-faint" strokeWidth={1.6} />
              {stats?.playingNow ?? 0} practicing in 3D range
            </div>
          </div>

          <StatTile label="Today's visitors" value={stats?.today?.totalVisitors ?? 0} hint={`${stats?.today?.newVisitors ?? 0} new · ${stats?.today?.returningVisitors ?? 0} returning`} icon={Users} />
          <StatTile label="Played today" value={stats?.today?.playersCount ?? 0} hint={`${stats?.today?.drillsPlayed ?? 0} drills started`} icon={Activity} />
          <StatTile label="Yesterday" value={stats?.yesterday?.totalVisitors ?? 0} hint={`${stats?.yesterday?.playersCount ?? 0} played`} icon={Calendar} />
          <StatTile
            label="Lifetime visitors"
            value={stats?.lifetime?.totalUniqueVisitors ?? 0}
            hint={`${stats?.lifetime?.totalDaysTracked ?? 0} days · ${stats?.lifetime?.totalDrillsPlayed ?? 0} drills`}
            icon={Globe}
            emphasis
          />
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="panel p-5 lg:col-span-7">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="eyebrow">Traffic</div>
                <h2 className="mt-1 font-display text-lg font-medium text-ink">Daily visitors · last 14 days</h2>
              </div>
              <div className="flex items-center gap-3 text-[9px] text-faint">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-[2px] bg-accent" /> New
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-[2px] bg-muted/50" /> Returning
                </span>
              </div>
            </div>

            {chartDays.length === 0 ? (
              <div className="flex h-44 items-center justify-center text-[11px] text-faint">
                No visitor traffic recorded yet.
              </div>
            ) : (
              <div className="mt-5 flex h-48 items-end gap-2 border-b border-line pb-2">
                {chartDays.map((day) => {
                  const retPct = Math.max(0, day.totalPct - day.newPct);
                  return (
                    <div
                      key={day.date}
                      title={`${day.date}: ${day.totalVisitors} visitors (${day.newVisitors} new, ${day.returningVisitors} returning, ${day.playersCount} played)`}
                      className="group flex h-full flex-1 flex-col items-center justify-end gap-1.5"
                    >
                      <span className="mono text-[9px] text-muted opacity-0 transition-opacity group-hover:opacity-100">
                        {day.totalVisitors}
                      </span>
                      <div className="flex h-32 w-full max-w-[28px] flex-col justify-end overflow-hidden rounded-t-[2px] bg-white/[0.04]">
                        {retPct > 0 && (
                          <div style={{ height: `${retPct}%` }} className="w-full bg-muted/40" />
                        )}
                        {day.newPct > 0 && (
                          <div style={{ height: `${day.newPct}%` }} className="w-full bg-accent/85" />
                        )}
                      </div>
                      <span className="mono text-[8px] text-faint">{day.date.slice(5)}</span>
                    </div>
                  );
                })}
              </div>
            )}

            {stats?.topModes?.length > 0 && (
              <div className="mt-5 border-t border-line pt-4">
                <div className="eyebrow mb-2.5">Top modes practiced</div>
                <div className="flex flex-wrap gap-1.5">
                  {stats.topModes.map((m) => (
                    <span
                      key={m.modeId}
                      className="inline-flex items-center gap-1.5 rounded border border-line bg-black/20 px-2 py-1 text-[10px] text-muted"
                    >
                      {TRAINING_MODES[m.modeId]?.name || m.modeId}
                      <span className="mono text-[10px] font-medium text-accent">{m.visitors}</span>
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="panel p-5 lg:col-span-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="eyebrow">Activity</div>
                <h2 className="mt-1 font-display text-lg font-medium text-ink">Live · last 5 minutes</h2>
              </div>
              <span className="mono text-[8.5px] uppercase tracking-[0.12em] text-faint">
                {stats?.liveSessions?.length || 0} online
              </span>
            </div>

            {!stats?.liveSessions?.length ? (
              <div className="flex h-44 flex-col items-center justify-center gap-1.5 text-center">
                <span className="mono text-[9px] uppercase tracking-[0.14em] text-faint">Quiet</span>
                <span className="text-[11px] text-faint">No active visitors in the last 5 minutes.</span>
              </div>
            ) : (
              <div className="mt-4 max-h-64 space-y-1.5 overflow-y-auto pr-1">
                {stats.liveSessions.map((v) => (
                  <div
                    key={v.visitorLabel}
                    className="flex items-center justify-between gap-3 rounded-lg border border-line bg-black/15 px-3 py-2.5"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="truncate text-[11px] font-medium text-ink">{v.visitorLabel}</span>
                        <Badge tone={v.isPlaying ? 'accent' : 'neutral'}>
                          {v.isPlaying ? 'Practicing' : 'Browsing'}
                        </Badge>
                        {v.isNew && <Badge tone="ok">New</Badge>}
                      </div>
                      <div className="mt-0.5 truncate text-[10px] text-faint">
                        {v.isPlaying && v.modeId
                          ? `${TRAINING_MODES[v.modeId]?.shortName || v.modeId} · ${v.weaponId || 'vandal'}`
                          : `Page: ${v.page}`}
                      </div>
                    </div>
                    <span className="mono shrink-0 text-[9px] text-faint">
                      {v.lastSeenAgoSec <= 15 ? 'just now' : `${v.lastSeenAgoSec}s ago`}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="panel overflow-hidden">
          <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
            <div>
              <div className="eyebrow">Archive</div>
              <h2 className="mt-1 font-display text-lg font-medium text-ink">Daily breakdown log</h2>
            </div>
            <Badge tone="neutral">UTC</Badge>
          </div>
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Date (UTC)</th>
                  <th>Total visitors</th>
                  <th>New users</th>
                  <th>Returning</th>
                  <th>Played in range</th>
                  <th className="text-right">Drills played</th>
                </tr>
              </thead>
              <tbody>
                {(stats?.dailyHistory || []).map((row) => (
                  <tr key={row.date}>
                    <td className="mono text-ink">{row.date}</td>
                    <td className="mono">{row.totalVisitors}</td>
                    <td className="mono text-ok">{row.newVisitors}</td>
                    <td className="mono text-muted">{row.returningVisitors}</td>
                    <td className="mono">{row.playersCount}</td>
                    <td className="mono text-right text-ink">{row.drillsPlayed}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="mono flex flex-wrap items-center justify-between gap-2 border-t border-line pt-4 text-[8px] uppercase tracking-[0.12em] text-faint">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="h-3 w-3" strokeWidth={1.7} />
            Owner session authenticated
          </span>
          <span>Auto-refresh every 10s · IP-based visitor tracking</span>
        </div>
      </main>
    </div>
  );
}
