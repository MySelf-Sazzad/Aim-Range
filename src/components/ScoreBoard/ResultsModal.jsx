import React from 'react';
import { Award, RotateCcw, LayoutDashboard, ArrowRight, TrendingUp, TrendingDown } from 'lucide-react';
import { Badge, Button, InlineStat } from '../ui/index.jsx';

export function ResultsModal({ result, personalBest, previousAttempt, saveStatus, onReplay, onSelectMode, onDashboard }) {
  if (!result) return null;

  const isNewRecord = result.score > (personalBest || 0);
  const scoreDelta = previousAttempt ? result.score - previousAttempt.score : null;
  const accDelta = previousAttempt ? (result.accuracy - previousAttempt.accuracy).toFixed(1) : null;

  const primaryMetrics = [
    { label: 'Accuracy', value: `${result.accuracy}%` },
    { label: 'Avg reaction', value: result.avgReactionMs ? `${result.avgReactionMs} ms` : '—' },
    { label: 'Headshots', value: `${result.headshots}`, hint: `${result.headshotPercentage}% of hits` },
    { label: 'Targets down', value: result.targetsDestroyed },
  ];

  const secondaryMetrics = [
    { label: 'Shots fired', value: result.totalShots },
    { label: 'Hits', value: result.totalHits },
    { label: 'Misses', value: result.totalMisses },
    { label: 'Score / min', value: result.scorePerMinute.toLocaleString() },
    { label: 'Shots / min', value: result.shotsPerMinute },
    { label: 'Best reaction', value: result.bestReactionMs ? `${result.bestReactionMs} ms` : '—' },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md">
      <div className="panel relative w-full max-w-3xl overflow-hidden">
        <div className="scan-line" />

        <div className="relative flex flex-wrap items-start justify-between gap-4 border-b border-line px-6 py-5 sm:px-7">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="eyebrow">Session complete</span>
              {isNewRecord && (
                <Badge tone="accent">
                  <Award className="h-2.5 w-2.5" strokeWidth={2} />
                  Personal best
                </Badge>
              )}
            </div>
            <h2 className="mt-2 font-display text-[26px] font-medium leading-tight tracking-[-0.03em] text-ink">
              {result.modeName}
            </h2>
            <p className="mono mt-1.5 text-[9px] uppercase tracking-[0.1em] text-faint">
              {result.weaponName} · {result.difficulty} · {result.durationSeconds}s
            </p>
          </div>

          <div className="text-right">
            <div className="eyebrow">Best on record</div>
            <div className="mono mt-1.5 text-xl font-medium text-accent">
              {Math.max(personalBest || 0, result.score).toLocaleString()}
            </div>
            {saveStatus && <div className="mt-1 text-[10px] text-faint">{saveStatus}</div>}
          </div>
        </div>

        <div className="relative grid grid-cols-1 gap-6 px-6 py-6 sm:px-7 md:grid-cols-12">
          <div className="md:col-span-5">
            <div className="eyebrow">Final score</div>
            <div className="mono mt-2 text-[54px] font-medium leading-none tracking-[-0.04em] text-ink sm:text-[64px]">
              {result.score.toLocaleString()}
            </div>
            {previousAttempt && (
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <span
                  className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 font-mono text-[10px] ${
                    scoreDelta >= 0
                      ? 'border-ok/25 bg-ok/[0.08] text-ok'
                      : 'border-danger/25 bg-danger/[0.08] text-danger'
                  }`}
                >
                  {scoreDelta >= 0 ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
                  {scoreDelta >= 0 ? `+${scoreDelta}` : scoreDelta} pts
                </span>
                <span
                  className={`mono text-[10.5px] ${
                    Number(accDelta) >= 0 ? 'text-ok' : 'text-danger'
                  }`}
                >
                  {Number(accDelta) >= 0 ? `+${accDelta}` : accDelta}% accuracy
                </span>
              </div>
            )}

            <div className="mt-6 grid grid-cols-2 gap-x-6 gap-y-4 border-t border-line pt-5">
              {primaryMetrics.map((metric) => (
                <InlineStat key={metric.label} label={metric.label} value={metric.value} />
              ))}
            </div>
          </div>

          <div className="md:col-span-7 md:border-l md:border-line md:pl-6">
            <div className="eyebrow">Full telemetry</div>
            <dl className="mt-3 divide-y divide-line">
              {secondaryMetrics.map((metric) => (
                <div key={metric.label} className="flex items-center justify-between gap-3 py-2">
                  <dt className="text-[11px] text-faint">{metric.label}</dt>
                  <dd className="mono text-[11.5px] font-medium text-muted">{metric.value}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-4 text-[10.5px] leading-relaxed text-faint">
              This run has been added to your training log. Personal records and verified leaderboard entries update
              automatically when signed in.
            </p>
          </div>
        </div>

        <div className="relative flex flex-wrap items-center justify-between gap-3 border-t border-line bg-black/20 px-6 py-4 sm:px-7">
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="md" onClick={onDashboard}>
              <LayoutDashboard className="h-3.5 w-3.5" strokeWidth={1.7} />
              Dashboard
            </Button>
            <Button variant="ghost" size="md" onClick={onSelectMode}>
              Change drill
              <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.7} />
            </Button>
          </div>
          <Button variant="accent" size="md" onClick={onReplay}>
            <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.9} />
            Run it again
          </Button>
        </div>
      </div>
    </div>
  );
}
