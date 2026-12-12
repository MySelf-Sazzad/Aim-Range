import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowUpRight,
  CheckCircle2,
  Crosshair,
  Save,
  Shield,
  Sparkles,
  User,
} from 'lucide-react';
import { AppLayout } from '../../layouts/AppLayout.jsx';
import { useApp } from '../../context/AppContext.jsx';
import { updateUserProfile } from '../../services/auth.js';
import { computeDashboardStats } from '../../services/statistics.js';
import { Button, PageHeader, StatTile } from '../../components/ui/index.jsx';

const AVATAR_PRESETS = [
  'https://api.dicebear.com/9.x/shapes/svg?seed=AimRange01&backgroundColor=10110e',
  'https://api.dicebear.com/9.x/shapes/svg?seed=AimRange02&backgroundColor=10110e',
  'https://api.dicebear.com/9.x/shapes/svg?seed=AimRange03&backgroundColor=10110e',
  'https://api.dicebear.com/9.x/shapes/svg?seed=AimRange04&backgroundColor=10110e',
];

export function ProfilePage() {
  const { user, isGuest, setUser, sessions, crosshairProfiles } = useApp();
  const navigate = useNavigate();
  const [username, setUsername] = useState(user?.username || '');
  const [avatarUrl, setAvatarUrl] = useState(user?.avatarUrl || '');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const stats = computeDashboardStats(sessions);

  const handleSave = async (e) => {
    e.preventDefault();
    if (isGuest) return;
    setSaving(true);
    setMessage('');
    setError('');
    try {
      const res = await updateUserProfile({ username, avatarUrl: avatarUrl || null });
      setUser(res.user);
      setMessage('Profile updated successfully');
    } catch (err) {
      setError(err.message || 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppLayout>
      <div className="max-w-4xl space-y-6">
        <PageHeader
          eyebrow="Account / identity"
          title="Profile."
          description="Manage your AIM RANGE identity, avatar, and the configurations synced to this account."
        />

        {isGuest ? (
          <div className="panel overflow-hidden">
            <div className="relative px-6 py-10 text-center sm:px-10">
              <div className="range-grid pointer-events-none absolute inset-0 opacity-40 [mask-image:radial-gradient(ellipse_at_center,black,transparent_72%)]" />
              <div className="relative">
                <div className="mx-auto grid h-12 w-12 place-items-center rounded-full border border-line bg-white/[0.02]">
                  <Shield className="h-5 w-5 text-faint" strokeWidth={1.6} />
                </div>
                <h2 className="mt-5 font-display text-2xl font-medium tracking-[-0.03em] text-ink">
                  You are training as a guest.
                </h2>
                <p className="mx-auto mt-2 max-w-md text-[12px] leading-relaxed text-muted">
                  {stats.totalSessions} local {stats.totalSessions === 1 ? 'session has' : 'sessions have'} been
                  recorded in this browser. Sign in to keep your profile, sync crosshairs across devices, and submit
                  runs to the global leaderboard.
                </p>
                <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
                  <Button variant="accent" to="/auth">
                    Sign in or register
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </Button>
                  <Button variant="outline" to="/dashboard">
                    Keep training locally
                  </Button>
                </div>
              </div>
            </div>
            <div className="grid grid-cols-3 divide-x divide-line border-t border-line">
              {[
                { label: 'Local sessions', value: stats.totalSessions },
                { label: 'Saved crosshairs', value: crosshairProfiles.length },
                { label: 'Personal best', value: stats.bestScore.toLocaleString() },
              ].map((item) => (
                <div key={item.label} className="px-5 py-4 text-center">
                  <div className="mono text-lg font-medium text-ink">{item.value}</div>
                  <div className="eyebrow mt-1 text-[8px]">{item.label}</div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
              <StatTile label="Sessions" value={stats.totalSessions} hint="Completed on this account" />
              <StatTile label="Avg accuracy" value={`${stats.avgAccuracy}%`} hint="Across all sessions" />
              <StatTile label="Personal best" value={stats.bestScore.toLocaleString()} hint="Highest recorded score" emphasis />
              <StatTile label="Crosshairs" value={crosshairProfiles.length} hint="Saved reticle profiles" />
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-12">
              <form onSubmit={handleSave} className="panel md:col-span-7">
                <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
                  <div>
                    <div className="eyebrow">Public identity</div>
                    <h2 className="mt-1 font-display text-lg font-medium text-ink">Display details</h2>
                  </div>
                  <Sparkles className="h-4 w-4 text-faint" strokeWidth={1.6} />
                </div>

                <div className="space-y-5 p-5">
                  <div className="flex items-center gap-4">
                    <div className="grid h-16 w-16 shrink-0 place-items-center overflow-hidden rounded-xl border border-line bg-black/30">
                      {avatarUrl ? (
                        <img src={avatarUrl} alt={username} className="h-full w-full object-cover" />
                      ) : (
                        <User className="h-7 w-7 text-faint" strokeWidth={1.5} />
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="truncate font-display text-xl font-medium tracking-[-0.02em] text-ink">
                        {user.username}
                      </div>
                      <div className="mono mt-0.5 truncate text-[10px] text-faint">{user.email}</div>
                    </div>
                  </div>

                  {message && (
                    <div className="flex items-center gap-2 rounded-lg border border-ok/25 bg-ok/[0.06] px-3 py-2 text-[11px] text-ok">
                      <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={1.8} />
                      {message}
                    </div>
                  )}
                  {error && (
                    <div className="flex items-center gap-2 rounded-lg border border-danger/25 bg-danger/[0.06] px-3 py-2 text-[11px] text-danger">
                      <AlertCircle className="h-3.5 w-3.5" strokeWidth={1.8} />
                      {error}
                    </div>
                  )}

                  <label className="block">
                    <span className="eyebrow mb-1.5 block">Display username</span>
                    <input
                      type="text"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      minLength={3}
                      maxLength={24}
                      className="field"
                    />
                  </label>

                  <div>
                    <label className="block">
                      <span className="eyebrow mb-1.5 block">Avatar URL</span>
                      <input
                        type="url"
                        value={avatarUrl}
                        onChange={(e) => setAvatarUrl(e.target.value)}
                        placeholder="https://…"
                        className="field"
                      />
                    </label>
                    <div className="mt-2.5 flex items-center gap-2">
                      <span className="eyebrow text-[8px]">Presets</span>
                      {AVATAR_PRESETS.map((url, idx) => (
                        <button
                          type="button"
                          key={idx}
                          onClick={() => setAvatarUrl(url)}
                          className={`h-8 w-8 overflow-hidden rounded-md border transition-colors ${
                            avatarUrl === url ? 'border-accent' : 'border-line hover:border-line-strong'
                          }`}
                          aria-label={`Avatar preset ${idx + 1}`}
                        >
                          <img src={url} alt="" className="h-full w-full object-cover" />
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3 border-t border-line bg-black/15 px-5 py-4">
                  <p className="text-[10px] text-faint">Changes apply to leaderboard entries immediately.</p>
                  <Button variant="accent" size="md" type="submit" disabled={saving}>
                    <Save className="h-3.5 w-3.5" strokeWidth={1.8} />
                    {saving ? 'Saving…' : 'Save profile'}
                  </Button>
                </div>
              </form>

              <div className="space-y-6 md:col-span-5">
                <div className="panel">
                  <div className="border-b border-line px-5 py-4">
                    <div className="eyebrow">Calibration</div>
                    <h2 className="mt-1 font-display text-lg font-medium text-ink">Synced setup</h2>
                  </div>
                  <div className="divide-y divide-line">
                    <Link
                      to="/crosshair"
                      className="group flex items-center justify-between gap-3 px-5 py-4 transition-colors hover:bg-white/[0.02]"
                    >
                      <div>
                        <div className="flex items-center gap-1.5 text-[12px] font-medium text-ink">
                          <Crosshair className="h-3.5 w-3.5 text-faint" strokeWidth={1.6} />
                          Crosshair profiles
                        </div>
                        <div className="mono mt-1 text-[9px] uppercase tracking-[0.08em] text-faint">
                          {crosshairProfiles.length} saved · 1:1 render sync
                        </div>
                      </div>
                      <ArrowUpRight className="h-3.5 w-3.5 text-faint transition-all group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-accent" />
                    </Link>
                    <Link
                      to="/sensitivity"
                      className="group flex items-center justify-between gap-3 px-5 py-4 transition-colors hover:bg-white/[0.02]"
                    >
                      <div>
                        <div className="flex items-center gap-1.5 text-[12px] font-medium text-ink">
                          <Shield className="h-3.5 w-3.5 text-faint" strokeWidth={1.6} />
                          Mouse calibration
                        </div>
                        <div className="mono mt-1 text-[9px] uppercase tracking-[0.08em] text-faint">
                          Valorant yaw scale · raw input
                        </div>
                      </div>
                      <ArrowUpRight className="h-3.5 w-3.5 text-faint transition-all group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-accent" />
                    </Link>
                  </div>
                </div>

                <div className="panel p-5">
                  <div className="eyebrow">Account telemetry</div>
                  <dl className="mt-3 divide-y divide-line">
                    {[
                      { label: 'Completed sessions', value: stats.totalSessions },
                      { label: 'Saved crosshairs', value: crosshairProfiles.length },
                      { label: 'Favorite drill', value: stats.favoriteMode || '—' },
                      { label: 'Most-used weapon', value: stats.mostUsedWeapon || '—' },
                    ].map((row) => (
                      <div key={row.label} className="flex items-center justify-between gap-3 py-2.5">
                        <dt className="text-[11px] text-faint">{row.label}</dt>
                        <dd className="mono text-[11.5px] font-medium text-muted">{row.value}</dd>
                      </div>
                    ))}
                  </dl>
                  <Button variant="outline" className="mt-4 w-full" onClick={() => navigate('/dashboard')}>
                    Return to dashboard
                  </Button>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </AppLayout>
  );
}
