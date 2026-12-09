import React from 'react';
import { Award, RotateCcw, LayoutDashboard, ArrowRight, TrendingUp, TrendingDown } from 'lucide-react';

export function ResultsModal({ result, personalBest, previousAttempt, saveStatus, onReplay, onSelectMode, onDashboard }) {
  if (!result) return null;

  const isNewRecord = personalBest ? result.score >= personalBest && result.score > 0 : result.score > 0;
  const scoreDelta = previousAttempt ? result.score - previousAttempt.score : null;
  const accDelta = previousAttempt ? (result.accuracy - previousAttempt.accuracy).toFixed(1) : null;

  const metrics = [
    { label: 'Score', value: result.score.toLocaleString(), highlight: true },
    { label: 'Accuracy', value: `${result.accuracy}%` },
    { label: 'Total Shots', value: result.totalShots },
    { label: 'Hits / Misses', value: `${result.totalHits} / ${result.totalMisses}` },
    { label: 'Headshots', value: `${result.headshots} (${result.headshotPercentage}%)` },
    { label: 'Avg Reaction', value: result.avgReactionMs ? `${result.avgReactionMs} ms` : '—' },
    { label: 'Best Reaction', value: result.bestReactionMs ? `${result.bestReactionMs} ms` : '—' },
    { label: 'Targets Destroyed', value: result.targetsDestroyed },
    { label: 'Score / Min', value: result.scorePerMinute.toLocaleString() },
    { label: 'Shots / Min', value: result.shotsPerMinute },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4">
      <div className="w-full max-w-3xl esports-panel rounded-xl border border-white/15 p-6 sm:p-8 shadow-2xl">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/10 pb-5">
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded bg-red-600/20 border border-red-500/40 px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wider text-red-400">
                Training Complete
              </span>
              {isNewRecord && (
                <span className="inline-flex items-center gap-1 rounded bg-amber-500/20 border border-amber-400/40 px-2.5 py-0.5 text-xs font-semibold text-amber-300">
                  <Award className="h-3.5 w-3.5" />
                  Personal Best
                </span>
              )}
            </div>
            <h2 className="font-display mt-2 text-3xl font-bold text-white uppercase tracking-wide">
              {result.modeName}
            </h2>
            <p className="text-sm text-zinc-400">
              Weapon: <span className="text-zinc-200 font-medium">{result.weaponName}</span> • Difficulty:{' '}
              <span className="text-zinc-200 font-medium capitalize">{result.difficulty}</span> • Duration:{' '}
              <span className="text-zinc-200 font-medium">{result.durationSeconds}s</span>
            </p>
          </div>

          <div className="text-right">
            <div className="text-xs uppercase tracking-wider text-zinc-500">Personal Best</div>
            <div className="font-mono-num text-2xl font-bold text-amber-400">
              {Math.max(personalBest || 0, result.score).toLocaleString()}
            </div>
            {saveStatus && (
              <div className="mt-1 text-xs text-zinc-400">{saveStatus}</div>
            )}
          </div>
        </div>

        {/* Metrics Grid */}
        <div className="mt-6 grid grid-cols-2 sm:grid-cols-5 gap-3">
          {metrics.map((m) => (
            <div
              key={m.label}
              className={`rounded-lg border p-3 ${
                m.highlight
                  ? 'border-red-500/40 bg-red-500/10'
                  : 'border-white/10 bg-white/[0.03]'
              }`}
            >
              <div className="text-[11px] uppercase tracking-wider text-zinc-400">{m.label}</div>
              <div
                className={`font-mono-num mt-1 text-lg font-bold ${
                  m.highlight ? 'text-red-400' : 'text-white'
                }`}
              >
                {m.value}
              </div>
            </div>
          ))}
        </div>

        {/* Previous Attempt Comparison */}
        {previousAttempt && (
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-white/10 bg-black/30 px-4 py-3 text-sm">
            <span className="text-zinc-400">
              Comparison vs previous <span className="text-zinc-200">{result.modeName}</span> attempt (Score:{' '}
              <span className="font-mono-num text-zinc-200">{previousAttempt.score.toLocaleString()}</span>, Acc:{' '}
              <span className="font-mono-num text-zinc-200">{previousAttempt.accuracy}%</span>)
            </span>
            <div className="flex items-center gap-4 font-mono-num font-semibold">
              <span className={`inline-flex items-center gap-1 ${scoreDelta >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                {scoreDelta >= 0 ? <TrendingUp className="h-4 w-4" /> : <TrendingDown className="h-4 w-4" />}
                {scoreDelta >= 0 ? `+${scoreDelta}` : scoreDelta} pts
              </span>
              <span className={Number(accDelta) >= 0 ? 'text-emerald-400' : 'text-rose-400'}>
                {Number(accDelta) >= 0 ? `+${accDelta}%` : `${accDelta}%`} acc
              </span>
            </div>
          </div>
        )}

        {/* Actions */}
        <div className="mt-6 flex flex-wrap items-center justify-end gap-3">
          <button
            onClick={onDashboard}
            className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-white/5 hover:bg-white/10 px-4 py-2.5 text-sm font-medium text-zinc-200 cursor-pointer"
          >
            <LayoutDashboard className="h-4 w-4" />
            Dashboard
          </button>
          <button
            onClick={onSelectMode}
            className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-white/5 hover:bg-white/10 px-4 py-2.5 text-sm font-medium text-zinc-200 cursor-pointer"
          >
            <span>Change Mode</span>
            <ArrowRight className="h-4 w-4" />
          </button>
          <button
            onClick={onReplay}
            className="inline-flex items-center gap-2 rounded-lg bg-red-600 hover:bg-red-500 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-red-600/25 cursor-pointer"
          >
            <RotateCcw className="h-4 w-4" />
            Play Again
          </button>
        </div>
      </div>
    </div>
  );
}
