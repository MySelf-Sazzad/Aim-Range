import React, { useMemo, useState } from 'react';
import { AppLayout } from '../../layouts/AppLayout.jsx';
import { useApp } from '../../context/AppContext.jsx';
import { TRAINING_MODE_LIST, TRAINING_MODES } from '../../game/modes/ModeConfig.js';
import { WEAPON_LIST, getWeaponConfig } from '../../game/weapons/WeaponConfig.js';

export function HistoryPage() {
  const { sessions } = useApp();
  const [modeFilter, setModeFilter] = useState('all');
  const [weaponFilter, setWeaponFilter] = useState('all');
  const [compareIds, setCompareIds] = useState([]);

  const filtered = useMemo(() => {
    return sessions.filter((s) => {
      if (modeFilter !== 'all' && s.modeId !== modeFilter) return false;
      if (weaponFilter !== 'all' && s.weaponId !== weaponFilter) return false;
      return true;
    });
  }, [sessions, modeFilter, weaponFilter]);

  const toggleCompare = (idxKey) => {
    setCompareIds((prev) => {
      if (prev.includes(idxKey)) return prev.filter((id) => id !== idxKey);
      if (prev.length >= 2) return [prev[1], idxKey];
      return [...prev, idxKey];
    });
  };

  const sessionA = compareIds[0] !== undefined ? filtered[compareIds[0]] : null;
  const sessionB = compareIds[1] !== undefined ? filtered[compareIds[1]] : null;

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl font-bold text-white uppercase">Training History</h1>
            <p className="text-sm text-zinc-400">
              Review every recorded session and select any two runs to compare performance side-by-side.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <select
              value={modeFilter}
              onChange={(e) => {
                setModeFilter(e.target.value);
                setCompareIds([]);
              }}
              className="rounded-lg border border-white/10 bg-black/50 px-3 py-2 text-xs text-zinc-200"
            >
              <option value="all">All Modes</option>
              {TRAINING_MODE_LIST.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>

            <select
              value={weaponFilter}
              onChange={(e) => {
                setWeaponFilter(e.target.value);
                setCompareIds([]);
              }}
              className="rounded-lg border border-white/10 bg-black/50 px-3 py-2 text-xs text-zinc-200"
            >
              <option value="all">All Weapons</option>
              {WEAPON_LIST.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Comparison Panel */}
        {sessionA && sessionB && (
          <div className="esports-panel rounded-xl p-5 border border-red-500/40">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-display text-lg font-bold text-white uppercase">Session Comparison</h2>
              <button
                onClick={() => setCompareIds([])}
                className="text-xs text-zinc-400 hover:text-white cursor-pointer"
              >
                Clear Selection
              </button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
              {[
                { label: 'Score', a: sessionA.score, b: sessionB.score },
                { label: 'Accuracy %', a: sessionA.accuracy, b: sessionB.accuracy },
                { label: 'Headshots', a: sessionA.headshots, b: sessionB.headshots },
                { label: 'Avg Reaction (ms)', a: sessionA.avgReactionMs || 0, b: sessionB.avgReactionMs || 0, lowerBetter: true },
                { label: 'Targets Destroyed', a: sessionA.targetsDestroyed, b: sessionB.targetsDestroyed },
              ].map((m) => {
                const diff = Number((m.b - m.a).toFixed(1));
                const improved = m.lowerBetter ? diff < 0 : diff > 0;
                return (
                  <div key={m.label} className="rounded-lg border border-white/10 bg-black/35 p-3">
                    <div className="text-zinc-500">{m.label}</div>
                    <div className="font-mono-num mt-1 text-white font-semibold">
                      {m.a} → {m.b}
                    </div>
                    <div className={`font-mono-num text-[11px] ${improved ? 'text-emerald-400' : 'text-zinc-400'}`}>
                      {diff >= 0 ? `+${diff}` : diff}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* History Table */}
        <div className="esports-panel rounded-xl p-5 overflow-x-auto">
          {filtered.length === 0 ? (
            <p className="py-10 text-center text-sm text-zinc-500">No training sessions match the selected filters.</p>
          ) : (
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-white/10 text-zinc-500 uppercase">
                  <th className="py-2.5 pr-3">Compare</th>
                  <th className="py-2.5 pr-4">Date</th>
                  <th className="py-2.5 pr-4">Mode</th>
                  <th className="py-2.5 pr-4">Weapon</th>
                  <th className="py-2.5 pr-4">Difficulty</th>
                  <th className="py-2.5 pr-4">Score</th>
                  <th className="py-2.5 pr-4">Accuracy</th>
                  <th className="py-2.5 pr-4">Hits / Shots</th>
                  <th className="py-2.5 pr-4">HS</th>
                  <th className="py-2.5">Avg React</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {filtered.map((s, idx) => {
                  const checked = compareIds.includes(idx);
                  return (
                    <tr key={s.sessionId || idx} className={checked ? 'bg-red-500/10' : 'hover:bg-white/[0.02]'}>
                      <td className="py-3 pr-3">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleCompare(idx)}
                          className="accent-red-500 cursor-pointer"
                        />
                      </td>
                      <td className="py-3 pr-4 text-zinc-400 whitespace-nowrap">
                        {new Date(s.createdAt).toLocaleString()}
                      </td>
                      <td className="py-3 pr-4 font-medium text-white">
                        {TRAINING_MODES[s.modeId]?.shortName || s.modeId}
                      </td>
                      <td className="py-3 pr-4 text-zinc-300">{getWeaponConfig(s.weaponId).name}</td>
                      <td className="py-3 pr-4 capitalize text-zinc-400">{s.difficulty}</td>
                      <td className="py-3 pr-4 font-mono-num font-bold text-red-400">
                        {Number(s.score).toLocaleString()}
                      </td>
                      <td className="py-3 pr-4 font-mono-num text-emerald-400">{s.accuracy}%</td>
                      <td className="py-3 pr-4 font-mono-num text-zinc-300">
                        {s.totalHits} / {s.totalShots}
                      </td>
                      <td className="py-3 pr-4 font-mono-num text-cyan-400">{s.headshots}</td>
                      <td className="py-3 font-mono-num text-zinc-300">
                        {s.avgReactionMs ? `${s.avgReactionMs} ms` : '—'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </AppLayout>
  );
}
