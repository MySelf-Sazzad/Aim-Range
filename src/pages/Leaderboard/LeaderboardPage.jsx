import React, { useEffect, useState } from 'react';
import { RefreshCw, Trophy } from 'lucide-react';
import { AppLayout } from '../../layouts/AppLayout.jsx';
import { apiRequest } from '../../services/api.js';
import { TRAINING_MODE_LIST, TRAINING_MODES } from '../../game/modes/ModeConfig.js';
import { WEAPON_LIST, getWeaponConfig } from '../../game/weapons/WeaponConfig.js';
import {
  Badge,
  Button,
  EmptyState,
  PageHeader,
  Segmented,
} from '../../components/ui/index.jsx';

const TIMEFRAMES = [
  { id: 'daily', label: 'Daily' },
  { id: 'weekly', label: 'Weekly' },
  { id: 'monthly', label: 'Monthly' },
  { id: 'all', label: 'All time' },
];

function PodiumEntry({ entry, rank }) {
  return (
    <div
      className={`flex flex-col justify-between gap-5 border-line p-5 ${
        rank === 1 ? 'border-accent/30 bg-accent/[0.025]' : ''
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="mono text-[9px] uppercase tracking-[0.14em] text-faint">
            Rank {String(rank).padStart(2, '0')}
          </div>
          <div className="mt-2 truncate font-display text-lg font-medium tracking-[-0.02em] text-ink">
            {entry.username}
          </div>
          <div className="mt-0.5 truncate text-[10.5px] text-faint">
            {TRAINING_MODES[entry.modeId]?.shortName || entry.modeId} · {getWeaponConfig(entry.weaponId).name}
          </div>
        </div>
        <span className={`mono text-2xl font-medium ${rank === 1 ? 'text-accent' : 'text-line-strong'}`}>
          {String(rank).padStart(2, '0')}
        </span>
      </div>
      <div className="flex items-end justify-between gap-3 border-t border-line pt-3">
        <div>
          <div className="eyebrow text-[8px]">Score</div>
          <div className="mono mt-1 text-lg font-medium text-ink">{Number(entry.score).toLocaleString()}</div>
        </div>
        <div className="text-right">
          <div className="eyebrow text-[8px]">Acc</div>
          <div className="mono mt-1 text-[12px] text-ok">{entry.accuracy}%</div>
        </div>
      </div>
    </div>
  );
}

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

  const podium = entries.slice(0, 3);

  return (
    <AppLayout>
      <div className="space-y-6">
        <PageHeader
          eyebrow="Rankings / verified"
          title="Global leaderboard."
          description="Every run is server-validated against weapon fire-rate ceilings, accuracy math, and reaction thresholds. Only real performances reach the board."
          actions={
            <Button variant="outline" size="md" onClick={fetchBoard} disabled={loading}>
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} strokeWidth={1.7} />
              Refresh
            </Button>
          }
        />

        <div className="panel flex flex-wrap items-center justify-between gap-3 p-3">
          <Segmented options={TIMEFRAMES} value={timeframe} onChange={setTimeframe} />
          <div className="flex flex-wrap gap-1.5">
            <select value={modeId} onChange={(e) => setModeId(e.target.value)} className="field !w-auto">
              <option value="all">All drills</option>
              {TRAINING_MODE_LIST.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
            <select value={weaponId} onChange={(e) => setWeaponId(e.target.value)} className="field !w-auto">
              <option value="all">All weapons</option>
              {WEAPON_LIST.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name}
                </option>
              ))}
            </select>
            <select value={sortBy} onChange={(e) => setSortBy(e.target.value)} className="field !w-auto">
              <option value="score">Highest score</option>
              <option value="accuracy">Accuracy</option>
              <option value="reaction">Fastest reaction</option>
            </select>
          </div>
        </div>

        {loading ? (
          <div className="panel flex h-64 items-center justify-center">
            <span className="mono flex items-center gap-2 text-[9.5px] uppercase tracking-[0.14em] text-faint">
              <RefreshCw className="h-3.5 w-3.5 animate-spin" strokeWidth={1.7} />
              Querying verified rankings
            </span>
          </div>
        ) : error ? (
          <div className="panel">
            <EmptyState
              icon={Trophy}
              title="Leaderboard unavailable"
              description={error}
              action={
                <Button variant="outline" onClick={fetchBoard}>
                  Retry connection
                </Button>
              }
            />
          </div>
        ) : entries.length === 0 ? (
          <div className="panel">
            <EmptyState
              icon={Trophy}
              title="No verified runs for this filter"
              description="Sign in, complete a session, and submit a clean run to claim the first slot on this board."
              action={
                <Button variant="accent" to="/training">
                  Open drill catalog
                </Button>
              }
            />
          </div>
        ) : (
          <>
            {podium.length > 0 && (
              <div className="panel grid grid-cols-1 overflow-hidden sm:grid-cols-3 sm:divide-x sm:divide-line">
                {podium.map((entry, index) => (
                  <PodiumEntry key={entry.id} entry={entry} rank={index + 1} />
                ))}
              </div>
            )}

            <div className="panel overflow-hidden">
              <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
                <div>
                  <div className="eyebrow">Full standings</div>
                  <h2 className="mt-1 font-display text-lg font-medium text-ink">
                    {entries.length} verified {entries.length === 1 ? 'entry' : 'entries'}
                  </h2>
                </div>
                <Badge tone="neutral">{TIMEFRAMES.find((frame) => frame.id === timeframe)?.label}</Badge>
              </div>

              <div className="overflow-x-auto">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th className="w-16">Rank</th>
                      <th>Player</th>
                      <th>Drill</th>
                      <th>Weapon</th>
                      <th>Difficulty</th>
                      <th>Accuracy</th>
                      <th>Reaction</th>
                      <th className="text-right">Score</th>
                    </tr>
                  </thead>
                  <tbody>
                    {entries.map((row, idx) => (
                      <tr key={row.id}>
                        <td>
                          <span
                            className={`mono text-[11px] font-medium ${
                              idx === 0
                                ? 'text-accent'
                                : idx === 1
                                  ? 'text-ink'
                                  : idx === 2
                                    ? 'text-muted'
                                    : 'text-faint'
                            }`}
                          >
                            {String(idx + 1).padStart(2, '0')}
                          </span>
                        </td>
                        <td>
                          <span className="font-medium text-ink">{row.username}</span>
                        </td>
                        <td>{TRAINING_MODES[row.modeId]?.shortName || row.modeId}</td>
                        <td>{getWeaponConfig(row.weaponId).name}</td>
                        <td className="capitalize">{row.difficulty}</td>
                        <td className="mono text-ok">{row.accuracy}%</td>
                        <td className="mono">{row.avgReactionMs ? `${row.avgReactionMs} ms` : '—'}</td>
                        <td className="mono text-right text-[12.5px] font-medium text-ink">
                          {Number(row.score).toLocaleString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}

        <p className="mono text-center text-[8.5px] uppercase leading-relaxed tracking-[0.1em] text-faint">
          Validation rejects runs above fire-rate ceilings or below reaction thresholds · scores may settle after review
        </p>
      </div>
    </AppLayout>
  );
}
