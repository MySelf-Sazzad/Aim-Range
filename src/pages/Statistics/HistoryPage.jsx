import React, { useMemo, useState } from 'react';
import { History, ChevronRight } from 'lucide-react';
import { AppLayout } from '../../layouts/AppLayout.jsx';
import { useApp } from '../../context/AppContext.jsx';
import { TRAINING_MODE_LIST, TRAINING_MODES } from '../../game/modes/ModeConfig.js';
import { WEAPON_LIST, getWeaponConfig } from '../../game/weapons/WeaponConfig.js';
import { Button, EmptyState, PageHeader } from '../../components/ui/index.jsx';

function ComparisonTile({ label, a, b, lowerBetter = false }) {
  const diff = Number((b - a).toFixed(1));
  const improved = lowerBetter ? diff < 0 : diff > 0;
  const neutral = diff === 0;

  return (
    <div className="border border-line bg-black/15 p-3.5">
      <div className="eyebrow text-[8px]">{label}</div>
      <div className="mono mt-2 flex items-baseline gap-1.5 text-[13px] text-ink">
        {a}
        <ChevronRight className="h-3 w-3 text-faint" />
        {b}
      </div>
      <div className={`mono mt-1 text-[10px] ${neutral ? 'text-faint' : improved ? 'text-ok' : 'text-danger'}`}>
        {diff >= 0 ? `+${diff}` : diff}
      </div>
    </div>
  );
}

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

  const sessionKey = (session, idx) => String(session.sessionId ?? `row-${idx}`);

  // Track selections by session id so a background history sync cannot shift
  // the comparison onto a different run.
  const sessionA =
    compareIds[0] !== undefined
      ? filtered.find((session, idx) => sessionKey(session, idx) === compareIds[0]) || null
      : null;
  const sessionB =
    compareIds[1] !== undefined
      ? filtered.find((session, idx) => sessionKey(session, idx) === compareIds[1]) || null
      : null;

  return (
    <AppLayout>
      <div className="space-y-6">
        <PageHeader
          eyebrow="Review / log"
          title="Training log."
          description="Every recorded session, with side-by-side comparison for any two runs. Select two rows to inspect the delta."
          actions={
            <div className="flex flex-wrap gap-1.5">
              <select
                value={modeFilter}
                onChange={(e) => {
                  setModeFilter(e.target.value);
                  setCompareIds([]);
                }}
                className="field !w-auto"
              >
                <option value="all">All drills</option>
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
                className="field !w-auto"
              >
                <option value="all">All weapons</option>
                {WEAPON_LIST.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name}
                  </option>
                ))}
              </select>
            </div>
          }
        />

        {sessionA && sessionB && (
          <div className="panel overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4">
              <div>
                <div className="eyebrow">Side by side</div>
                <h2 className="mt-1 font-display text-lg font-medium text-ink">Session comparison</h2>
              </div>
              <Button variant="ghost" size="sm" onClick={() => setCompareIds([])}>
                Clear selection
              </Button>
            </div>
            <div className="grid grid-cols-2 gap-2 p-5 sm:grid-cols-3 lg:grid-cols-5">
              <ComparisonTile label="Score" a={sessionA.score} b={sessionB.score} />
              <ComparisonTile label="Accuracy %" a={sessionA.accuracy} b={sessionB.accuracy} />
              <ComparisonTile label="Headshots" a={sessionA.headshots} b={sessionB.headshots} />
              <ComparisonTile
                label="Avg reaction (ms)"
                a={sessionA.avgReactionMs || 0}
                b={sessionB.avgReactionMs || 0}
                lowerBetter
              />
              <ComparisonTile
                label="Targets destroyed"
                a={sessionA.targetsDestroyed}
                b={sessionB.targetsDestroyed}
              />
            </div>
          </div>
        )}

        <div className="panel overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4">
            <div>
              <div className="eyebrow">Recorded runs</div>
              <h2 className="mt-1 font-display text-lg font-medium text-ink">
                {filtered.length} {filtered.length === 1 ? 'session' : 'sessions'}
              </h2>
            </div>
            <span className="mono text-[8.5px] uppercase tracking-[0.1em] text-faint">
              {compareIds.length}/2 selected for comparison
            </span>
          </div>

          {filtered.length === 0 ? (
            <EmptyState
              icon={History}
              title="No sessions match these filters"
              description="Adjust the drill or weapon filter, or run a new session to populate the log."
              action={
                <Button variant="accent" to="/training">
                  Open drill catalog
                </Button>
              }
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="data-table">
                <thead>
                  <tr>
                    <th className="w-16">Pair</th>
                    <th>Date</th>
                    <th>Drill</th>
                    <th>Weapon</th>
                    <th>Difficulty</th>
                    <th>Hits / shots</th>
                    <th>HS</th>
                    <th>Reaction</th>
                    <th>Accuracy</th>
                    <th className="text-right">Score</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((session, idx) => {
                    const key = sessionKey(session, idx);
                    const checked = compareIds.includes(key);
                    return (
                      <tr key={key} className={checked ? 'bg-accent/[0.035]' : undefined}>
                        <td>
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleCompare(key)}
                            className="checkbox"
                            aria-label="Select session for comparison"
                          />
                        </td>
                        <td className="mono whitespace-nowrap text-[10.5px] text-faint">
                          {new Date(session.createdAt).toLocaleString('en-US', {
                            month: 'short',
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </td>
                        <td>
                          <span className="font-medium text-ink">
                            {TRAINING_MODES[session.modeId]?.shortName || session.modeId}
                          </span>
                        </td>
                        <td>{getWeaponConfig(session.weaponId).name}</td>
                        <td className="capitalize">{session.difficulty}</td>
                        <td className="mono">
                          {session.totalHits} / {session.totalShots}
                        </td>
                        <td className="mono">{session.headshots}</td>
                        <td className="mono">{session.avgReactionMs ? `${session.avgReactionMs} ms` : '—'}</td>
                        <td className="mono text-ok">{session.accuracy}%</td>
                        <td className="mono text-right text-[12.5px] font-medium text-ink">
                          {Number(session.score).toLocaleString()}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <p className="mono text-center text-[8.5px] uppercase leading-relaxed tracking-[0.1em] text-faint">
          Sessions are stored locally in this browser and synced to your profile when signed in
        </p>
      </div>
    </AppLayout>
  );
}
