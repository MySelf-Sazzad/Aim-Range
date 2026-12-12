import React, { useEffect, useState } from 'react';
import { Trophy, RefreshCw } from 'lucide-react';
import { AppLayout } from '../../layouts/AppLayout.jsx';
import { apiRequest } from '../../services/api.js';
import { TRAINING_MODE_LIST, TRAINING_MODES } from '../../game/modes/ModeConfig.js';
import { WEAPON_LIST, getWeaponConfig } from '../../game/weapons/WeaponConfig.js';

const TIMEFRAMES = [
  { id: 'daily', label: 'Daily' },
  { id: 'weekly', label: 'Weekly' },
  { id: 'monthly', label: 'Monthly' },
  { id: 'all', label: 'All Time' },
];

export function LeaderboardPage() {
  const [timeframe, setTimeframe] = useState('all');
  const [modeId, setModeId] = useState('all');
  const [weaponId, setWeaponId] = useState('all');
  const [sortBy, setSortBy] = useState('score');
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchBoard = async () => {
    setLoading(true);
    setError('');
    try {
      const q = new URLSearchParams({ timeframe, modeId, weaponId, sortBy });
      const data = await apiRequest(`/leaderboard?${q.toString()}`);
      setEntries(data.entries || []);
    } catch (err) {
      setError(err.message || 'Unable to connect to leaderboard server');
      setEntries([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBoard();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timeframe, modeId, weaponId, sortBy]);

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl font-bold text-white uppercase flex items-center gap-2.5">
              <Trophy className="h-7 w-7 text-amber-400" />
              Global Leaderboard
            </h1>
            <p className="text-sm text-zinc-400">
              All rankings are server-validated against weapon fire-rate ceilings, accuracy math, and reaction thresholds.
            </p>
          </div>
          <button
            onClick={fetchBoard}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 hover:bg-white/10 px-3.5 py-2 text-xs font-medium text-zinc-200 cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>

        {/* Filters */}
        <div className="esports-panel rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex rounded-lg bg-black/45 p-1 border border-white/10">
            {TIMEFRAMES.map((tf) => (
              <button
                key={tf.id}
                onClick={() => setTimeframe(tf.id)}
                className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  timeframe === tf.id ? 'bg-red-600 text-white' : 'text-zinc-400 hover:text-white'
                }`}
              >
                {tf.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap gap-2.5">
            <select
              value={modeId}
              onChange={(e) => setModeId(e.target.value)}
              className="rounded-lg border border-white/10 bg-black/50 px-3 py-2 text-xs text-zinc-200"
            >
              <option value="all">All Training Modes</option>
              {TRAINING_MODE_LIST.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>

            <select
              value={weaponId}
              onChange={(e) => setWeaponId(e.target.value)}
              className="rounded-lg border border-white/10 bg-black/50 px-3 py-2 text-xs text-zinc-200"
            >
              <option value="all">All Weapons</option>
              {WEAPON_LIST.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name}
                </option>
              ))}
            </select>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="rounded-lg border border-white/10 bg-black/50 px-3 py-2 text-xs text-zinc-200"
            >
              <option value="score">Sort: Highest Score</option>
              <option value="accuracy">Sort: Accuracy %</option>
              <option value="reaction">Sort: Fastest Reaction</option>
            </select>
          </div>
        </div>

        {/* Table */}
        <div className="esports-panel rounded-xl p-5 overflow-x-auto">
          {loading ? (
            <div className="py-12 text-center text-sm text-zinc-400">Loading verified rankings...</div>
          ) : error ? (
            <div className="py-10 text-center text-sm text-rose-400">{error}</div>
          ) : entries.length === 0 ? (
            <div className="py-12 text-center text-sm text-zinc-400">
              No verified runs recorded for this filter yet. Sign in and complete a session to claim #1!
            </div>
          ) : (
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-white/10 text-zinc-500 uppercase">
                  <th className="py-2.5 pr-4">Rank</th>
                  <th className="py-2.5 pr-4">Player</th>
                  <th className="py-2.5 pr-4">Mode</th>
                  <th className="py-2.5 pr-4">Weapon</th>
                  <th className="py-2.5 pr-4">Difficulty</th>
                  <th className="py-2.5 pr-4">Score</th>
                  <th className="py-2.5 pr-4">Accuracy</th>
                  <th className="py-2.5">Avg Reaction</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {entries.map((row, idx) => (
                  <tr key={row.id} className="hover:bg-white/[0.02]">
                    <td className="py-3 pr-4 font-mono-num font-bold">
                      <span
                        className={
                          idx === 0
                            ? 'text-amber-400'
                            : idx === 1
                            ? 'text-zinc-200'
                            : idx === 2
                            ? 'text-amber-600'
                            : 'text-zinc-500'
                        }
                      >
                        #{idx + 1}
                      </span>
                    </td>
                    <td className="py-3 pr-4 font-semibold text-white">{row.username}</td>
                    <td className="py-3 pr-4 text-zinc-300">
                      {TRAINING_MODES[row.modeId]?.shortName || row.modeId}
                    </td>
                    <td className="py-3 pr-4 text-zinc-300">{getWeaponConfig(row.weaponId).name}</td>
                    <td className="py-3 pr-4 capitalize text-zinc-400">{row.difficulty}</td>
                    <td className="py-3 pr-4 font-mono-num font-bold text-red-400">
                      {Number(row.score).toLocaleString()}
                    </td>
                    <td className="py-3 pr-4 font-mono-num text-emerald-400">{row.accuracy}%</td>
                    <td className="py-3 font-mono-num text-amber-300">
                      {row.avgReactionMs ? `${row.avgReactionMs} ms` : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </AppLayout>
  );
}
