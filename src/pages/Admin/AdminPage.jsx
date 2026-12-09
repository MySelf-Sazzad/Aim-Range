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
} from 'lucide-react';
import {
  adminLogin,
  fetchAdminStats,
  getAdminToken,
  setAdminToken,
} from '../../services/analytics.js';
import { TRAINING_MODES } from '../../game/modes/ModeConfig.js';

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
      <div className="min-h-screen bg-[#090b0f] text-zinc-100 tactical-grid flex items-center justify-center p-4">
        <div className="w-full max-w-md space-y-5">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs text-zinc-400 hover:text-white transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to AIM RANGE
          </Link>

          <div className="esports-panel rounded-xl p-6 sm:p-8 border border-white/10">
            <div className="flex items-center gap-3 mb-5">
              <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-red-600/20 border border-red-500/40 text-red-400">
                <Lock className="h-5 w-5" />
              </div>
              <div>
                <h1 className="font-display text-2xl font-bold text-white uppercase">Admin Analytics</h1>
                <p className="text-xs text-zinc-400">Restricted owner telemetry access</p>
              </div>
            </div>

            {authError && (
              <div className="mb-4 flex items-center gap-2 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2.5 text-xs text-rose-300">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{authError}</span>
              </div>
            )}

            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-zinc-300 mb-1">Admin Username</label>
                <input
                  type="text"
                  required
                  autoComplete="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full rounded-lg border border-white/10 bg-black/50 px-3.5 py-2.5 text-sm text-white focus:border-red-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-300 mb-1">Admin Password</label>
                <input
                  type="password"
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-lg border border-white/10 bg-black/50 px-3.5 py-2.5 text-sm text-white focus:border-red-500 focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={authLoading}
                className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-red-600 hover:bg-red-500 disabled:opacity-50 py-2.5 text-sm font-semibold text-white cursor-pointer"
              >
                <ShieldCheck className="h-4 w-4" />
                {authLoading ? 'Verifying...' : 'Unlock Admin Panel'}
              </button>
            </form>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#090b0f] text-zinc-100 tactical-grid p-4 sm:p-8">
      <div className="mx-auto max-w-7xl space-y-6">
        {/* Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-5">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-red-400">
              <ShieldCheck className="h-4 w-4" />
              AIM RANGE Owner Control
            </div>
            <h1 className="font-display text-3xl font-bold text-white uppercase mt-1">
              Live Visitor &amp; Player Analytics
            </h1>
            <p className="text-xs text-zinc-400 mt-0.5">
              Automatic IP-based tracking across all guest and player visits (no login required for visitors). Auto-refreshes every 10s.
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <Link
              to="/"
              className="rounded-lg border border-white/10 bg-white/5 hover:bg-white/10 px-3 py-2 text-xs font-medium text-zinc-300"
            >
              View Site
            </Link>
            <button
              type="button"
              onClick={loadStats}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 hover:bg-white/10 px-3 py-2 text-xs font-medium text-zinc-200 cursor-pointer"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loadingStats ? 'animate-spin' : ''}`} />
              Refresh
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/30 bg-rose-500/10 hover:bg-rose-500/20 px-3 py-2 text-xs font-medium text-rose-300 cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              Lock / Sign Out
            </button>
          </div>
        </div>

        {statsError && (
          <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs text-rose-300">
            {statsError}
          </div>
        )}

        {stats?.storageMode === 'ephemeral-tmp' && (
          <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-xs text-amber-200 flex items-start gap-2">
            <AlertCircle className="h-4 w-4 text-amber-400 shrink-0 mt-0.5" />
            <div>
              <strong className="text-white">Serverless Memory Mode Active:</strong> Live active users &amp; visits work right now, but Vercel serverless container memory resets periodically. To save 10-day / lifetime counts permanently, open your Vercel project → <strong>Storage → Connect Upstash Redis</strong> (zero code changes needed).
            </div>
          </div>
        )}

        {/* Primary KPI Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          <div className="esports-panel rounded-xl p-5 border border-emerald-500/30">
            <div className="flex items-center justify-between text-xs uppercase tracking-wider text-zinc-400">
              <span>Active Right Now</span>
              <span className="inline-flex items-center gap-1.5 text-emerald-400 font-semibold">
                <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                Live
              </span>
            </div>
            <div className="font-mono-num text-4xl font-bold text-white mt-2">
              {stats?.activeNow ?? 0}
            </div>
            <div className="mt-1.5 text-xs text-emerald-300 flex items-center gap-1.5">
              <Gamepad2 className="h-3.5 w-3.5" />
              <span>{stats?.playingNow ?? 0} practicing in 3D range now</span>
            </div>
          </div>

          <div className="esports-panel rounded-xl p-5">
            <div className="flex items-center justify-between text-xs uppercase tracking-wider text-zinc-400">
              <span>Today&apos;s Visitors</span>
              <Users className="h-4 w-4 text-sky-400" />
            </div>
            <div className="font-mono-num text-4xl font-bold text-white mt-2">
              {stats?.today?.totalVisitors ?? 0}
            </div>
            <div className="mt-1.5 flex items-center gap-2 text-xs">
              <span className="text-emerald-400 font-medium">{stats?.today?.newVisitors ?? 0} New</span>
              <span className="text-zinc-600">•</span>
              <span className="text-sky-400 font-medium">{stats?.today?.returningVisitors ?? 0} Returning</span>
            </div>
          </div>

          <div className="esports-panel rounded-xl p-5">
            <div className="flex items-center justify-between text-xs uppercase tracking-wider text-zinc-400">
              <span>Played Today</span>
              <Activity className="h-4 w-4 text-red-400" />
            </div>
            <div className="font-mono-num text-4xl font-bold text-white mt-2">
              {stats?.today?.playersCount ?? 0}
            </div>
            <div className="mt-1.5 text-xs text-zinc-400">
              <span className="font-mono-num text-white">{stats?.today?.drillsPlayed ?? 0}</span> drills started today
            </div>
          </div>

          <div className="esports-panel rounded-xl p-5">
            <div className="flex items-center justify-between text-xs uppercase tracking-wider text-zinc-400">
              <span>Yesterday</span>
              <Calendar className="h-4 w-4 text-amber-400" />
            </div>
            <div className="font-mono-num text-4xl font-bold text-white mt-2">
              {stats?.yesterday?.totalVisitors ?? 0}
            </div>
            <div className="mt-1.5 text-xs text-zinc-400">
              <span className="font-mono-num text-white">{stats?.yesterday?.playersCount ?? 0}</span> played yesterday
            </div>
          </div>

          <div className="esports-panel rounded-xl p-5 border border-red-500/30">
            <div className="flex items-center justify-between text-xs uppercase tracking-wider text-zinc-400">
              <span>Lifetime Visitors</span>
              <Globe className="h-4 w-4 text-red-400" />
            </div>
            <div className="font-mono-num text-4xl font-bold text-red-400 mt-2">
              {stats?.lifetime?.totalUniqueVisitors ?? 0}
            </div>
            <div className="mt-1.5 text-xs text-zinc-400">
              {stats?.lifetime?.totalDaysTracked ?? 0} days tracked •{' '}
              <span className="font-mono-num text-white">{stats?.lifetime?.totalDrillsPlayed ?? 0}</span> drills
            </div>
          </div>
        </div>

        {/* Daily Chart + Live Sessions Feed */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 esports-panel rounded-xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-bold text-white uppercase">
                Daily Visitors (Last 14 Days)
              </h2>
              <div className="flex items-center gap-3 text-[11px] text-zinc-400">
                <span className="inline-flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-sm bg-emerald-500" /> New
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-sm bg-sky-500" /> Returning
                </span>
              </div>
            </div>

            {chartDays.length === 0 ? (
              <div className="h-44 flex items-center justify-center text-xs text-zinc-500">
                No visitor traffic recorded yet.
              </div>
            ) : (
              <div className="h-48 flex items-end gap-2 pt-4 border-b border-white/10 pb-2">
                {chartDays.map((day) => {
                  const retPct = Math.max(0, day.totalPct - day.newPct);
                  return (
                    <div
                      key={day.date}
                      title={`${day.date}: ${day.totalVisitors} visitors (${day.newVisitors} new, ${day.returningVisitors} returning, ${day.playersCount} played)`}
                      className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end group"
                    >
                      <span className="text-[10px] font-mono-num text-zinc-300 opacity-80 group-hover:opacity-100">
                        {day.totalVisitors}
                      </span>
                      <div className="w-full max-w-[28px] flex flex-col justify-end rounded-t overflow-hidden bg-white/5 h-32">
                        {retPct > 0 && (
                          <div style={{ height: `${retPct}%` }} className="w-full bg-sky-500/85" />
                        )}
                        {day.newPct > 0 && (
                          <div style={{ height: `${day.newPct}%` }} className="w-full bg-emerald-500/90" />
                        )}
                      </div>
                      <span className="text-[9px] font-mono-num text-zinc-500">
                        {day.date.slice(5)}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}

            {stats?.topModes?.length > 0 && (
              <div className="pt-2">
                <div className="text-[11px] uppercase tracking-wider text-zinc-400 mb-2">
                  Top Modes Practiced
                </div>
                <div className="flex flex-wrap gap-2">
                  {stats.topModes.map((m) => (
                    <span
                      key={m.modeId}
                      className="inline-flex items-center gap-1.5 rounded-md border border-white/10 bg-black/35 px-2.5 py-1 text-xs text-zinc-200"
                    >
                      <span>{TRAINING_MODES[m.modeId]?.name || m.modeId}</span>
                      <span className="font-mono-num text-red-400 font-semibold">{m.visitors}</span>
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="lg:col-span-5 esports-panel rounded-xl p-6 space-y-4">
            <h2 className="font-display text-xl font-bold text-white uppercase">
              Live Activity (Last 5 Minutes)
            </h2>
            {!stats?.liveSessions?.length ? (
              <p className="text-xs text-zinc-500 py-8 text-center">No active visitors in the last 5 minutes.</p>
            ) : (
              <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                {stats.liveSessions.map((v) => (
                  <div
                    key={v.visitorLabel}
                    className="flex items-center justify-between rounded-lg border border-white/10 bg-black/35 px-3 py-2 text-xs"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-white">{v.visitorLabel}</span>
                        <span
                          className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                            v.isPlaying
                              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                              : 'bg-zinc-800 text-zinc-300'
                          }`}
                        >
                          {v.isPlaying ? 'Practicing' : 'Browsing'}
                        </span>
                        {v.isNew && (
                          <span className="rounded bg-sky-500/15 px-1.5 py-0.5 text-[10px] text-sky-300">
                            New
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-zinc-400 mt-0.5">
                        {v.isPlaying && v.modeId
                          ? `${TRAINING_MODES[v.modeId]?.shortName || v.modeId} • ${v.weaponId || 'vandal'}`
                          : `Page: ${v.page}`}
                      </div>
                    </div>
                    <span className="font-mono-num text-[11px] text-zinc-500">
                      {v.lastSeenAgoSec <= 15 ? 'just now' : `${v.lastSeenAgoSec}s ago`}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Full Daily History Table */}
        <div className="esports-panel rounded-xl p-6 space-y-4">
          <h2 className="font-display text-xl font-bold text-white uppercase">
            Daily Breakdown Log
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-white/10 text-zinc-400 uppercase tracking-wider">
                  <th className="py-2.5 pr-4">Date (UTC)</th>
                  <th className="py-2.5 pr-4">Total Visitors</th>
                  <th className="py-2.5 pr-4">New Users</th>
                  <th className="py-2.5 pr-4">Returning Users</th>
                  <th className="py-2.5 pr-4">Played in Range</th>
                  <th className="py-2.5">Drills Played</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {(stats?.dailyHistory || []).map((row) => (
                  <tr key={row.date} className="hover:bg-white/[0.02]">
                    <td className="py-2.5 pr-4 font-mono-num text-white font-medium">{row.date}</td>
                    <td className="py-2.5 pr-4 font-mono-num text-white">{row.totalVisitors}</td>
                    <td className="py-2.5 pr-4 font-mono-num text-emerald-400">{row.newVisitors}</td>
                    <td className="py-2.5 pr-4 font-mono-num text-sky-400">{row.returningVisitors}</td>
                    <td className="py-2.5 pr-4 font-mono-num text-amber-300">{row.playersCount}</td>
                    <td className="py-2.5 font-mono-num text-zinc-300">{row.drillsPlayed}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
