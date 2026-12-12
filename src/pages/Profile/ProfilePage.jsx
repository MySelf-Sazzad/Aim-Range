import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { User, Save, CheckCircle2, AlertCircle, Shield } from 'lucide-react';
import { AppLayout } from '../../layouts/AppLayout.jsx';
import { useApp } from '../../context/AppContext.jsx';
import { updateUserProfile } from '../../services/auth.js';
import { computeDashboardStats } from '../../services/statistics.js';

const AVATAR_PRESETS = [
  'https://api.dicebear.com/9.x/shapes/svg?seed=VandalRed&backgroundColor=090b0f',
  'https://api.dicebear.com/9.x/shapes/svg?seed=PhantomCyan&backgroundColor=090b0f',
  'https://api.dicebear.com/9.x/shapes/svg?seed=SheriffGold&backgroundColor=090b0f',
  'https://api.dicebear.com/9.x/shapes/svg?seed=GhostEmerald&backgroundColor=090b0f',
];

export function ProfilePage() {
  const { user, isGuest, setUser, sessions, crosshairProfiles } = useApp();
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
        <div>
          <h1 className="font-display text-3xl font-bold text-white uppercase">Player Profile</h1>
          <p className="text-sm text-zinc-400">Manage your AIM RANGE identity, avatar, and synced configurations.</p>
        </div>

        {isGuest ? (
          <div className="esports-panel rounded-xl p-8 text-center space-y-4">
            <Shield className="h-10 w-10 text-zinc-500 mx-auto" />
            <h2 className="font-display text-2xl font-bold text-white uppercase">Currently in Guest Mode</h2>
            <p className="text-sm text-zinc-400 max-w-md mx-auto">
              You have completed <strong className="text-white">{stats.totalSessions}</strong> local training sessions.
              Sign in or create an account to save your profile, sync crosshairs across devices, and appear on the global leaderboard.
            </p>
            <Link
              to="/auth"
              className="inline-flex items-center gap-2 rounded-lg bg-red-600 hover:bg-red-500 px-5 py-2.5 text-sm font-semibold text-white"
            >
              Sign In or Register
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
            <form onSubmit={handleSave} className="md:col-span-7 esports-panel rounded-xl p-6 space-y-5">
              <div className="flex items-center gap-4">
                <div className="h-16 w-16 rounded-xl border border-red-500/40 bg-black/40 flex items-center justify-center overflow-hidden">
                  {avatarUrl ? (
                    <img src={avatarUrl} alt={username} className="h-full w-full object-cover" />
                  ) : (
                    <User className="h-8 w-8 text-red-400" />
                  )}
                </div>
                <div>
                  <div className="font-display text-2xl font-bold text-white">{user.username}</div>
                  <div className="text-xs text-zinc-400">{user.email}</div>
                </div>
              </div>

              {message && (
                <div className="flex items-center gap-2 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-300">
                  <CheckCircle2 className="h-4 w-4" />
                  {message}
                </div>
              )}
              {error && (
                <div className="flex items-center gap-2 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
                  <AlertCircle className="h-4 w-4" />
                  {error}
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-zinc-300 mb-1">Display Username</label>
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  minLength={3}
                  maxLength={24}
                  className="w-full rounded-lg border border-white/10 bg-black/40 px-3.5 py-2.5 text-sm text-white focus:border-red-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-300 mb-1">Profile Picture URL</label>
                <input
                  type="url"
                  value={avatarUrl}
                  onChange={(e) => setAvatarUrl(e.target.value)}
                  placeholder="https://..."
                  className="w-full rounded-lg border border-white/10 bg-black/40 px-3.5 py-2.5 text-sm text-white focus:border-red-500 focus:outline-none"
                />
                <div className="mt-2 flex items-center gap-2">
                  <span className="text-[11px] text-zinc-500">Presets:</span>
                  {AVATAR_PRESETS.map((url, idx) => (
                    <button
                      type="button"
                      key={idx}
                      onClick={() => setAvatarUrl(url)}
                      className="h-8 w-8 rounded-md border border-white/15 overflow-hidden hover:border-red-500 cursor-pointer"
                    >
                      <img src={url} alt={`Preset ${idx + 1}`} className="h-full w-full object-cover" />
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-lg bg-red-600 hover:bg-red-500 px-5 py-2.5 text-xs font-semibold text-white cursor-pointer"
              >
                <Save className="h-4 w-4" />
                {saving ? 'Saving...' : 'Save Profile'}
              </button>
            </form>

            <div className="md:col-span-5 esports-panel rounded-xl p-6 space-y-4">
              <h2 className="font-display text-lg font-bold text-white uppercase">Account Telemetry</h2>
              <div className="space-y-3 text-xs">
                <div className="flex justify-between border-b border-white/10 pb-2">
                  <span className="text-zinc-400">Completed Sessions</span>
                  <span className="font-mono-num font-bold text-white">{stats.totalSessions}</span>
                </div>
                <div className="flex justify-between border-b border-white/10 pb-2">
                  <span className="text-zinc-400">Saved Crosshair Profiles</span>
                  <span className="font-mono-num font-bold text-white">{crosshairProfiles.length}</span>
                </div>
                <div className="flex justify-between border-b border-white/10 pb-2">
                  <span className="text-zinc-400">Personal Best Score</span>
                  <span className="font-mono-num font-bold text-red-400">{stats.bestScore.toLocaleString()}</span>
                </div>
                <div className="flex justify-between pb-2">
                  <span className="text-zinc-400">Average Accuracy</span>
                  <span className="font-mono-num font-bold text-emerald-400">{stats.avgAccuracy}%</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </AppLayout>
  );
}
