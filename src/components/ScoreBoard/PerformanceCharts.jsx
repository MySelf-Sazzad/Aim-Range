import React from 'react';

export function SimpleLineChart({ data = [], dataKey = 'score', color = '#ff4655', unit = '', title }) {
  if (!data || data.length === 0) {
    return (
      <div className="flex h-44 items-center justify-center rounded-lg border border-white/5 bg-black/25 text-xs text-zinc-500">
        Complete at least one session to view {title || 'chart'}.
      </div>
    );
  }

  const values = data.map((d) => Number(d[dataKey] || 0));
  const minVal = Math.min(...values);
  const maxVal = Math.max(...values, minVal + 1);
  const w = 520;
  const h = 160;
  const padX = 28;
  const padY = 18;
  const plotW = w - padX * 2;
  const plotH = h - padY * 2;

  const points = values.map((v, idx) => {
    const x = values.length === 1 ? padX + plotW / 2 : padX + (idx / (values.length - 1)) * plotW;
    const y = padY + plotH - ((v - minVal) / (maxVal - minVal || 1)) * plotH;
    return { x, y, v, label: data[idx].label };
  });

  const pathD = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
  const areaD = `${pathD} L ${points[points.length - 1].x.toFixed(1)} ${(padY + plotH).toFixed(1)} L ${points[0].x.toFixed(1)} ${(padY + plotH).toFixed(1)} Z`;

  return (
    <div className="w-full">
      <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-44 overflow-visible">
        <defs>
          <linearGradient id={`grad-${dataKey}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.32" />
            <stop offset="100%" stopColor={color} stopOpacity="0.0" />
          </linearGradient>
        </defs>

        {/* Horizontal grid lines */}
        {[0, 0.5, 1].map((t) => {
          const y = padY + t * plotH;
          const val = Math.round(maxVal - t * (maxVal - minVal));
          return (
            <g key={t}>
              <line x1={padX} y1={y} x2={w - padX} y2={y} stroke="rgba(255,255,255,0.07)" strokeDasharray="3 3" />
              <text x={padX - 6} y={y + 3} textAnchor="end" className="fill-zinc-500 text-[9px] font-mono">
                {val}{unit}
              </text>
            </g>
          );
        })}

        {points.length > 1 && <path d={areaD} fill={`url(#grad-${dataKey})`} />}
        {points.length > 1 && (
          <path d={pathD} fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        )}

        {points.map((p, idx) => (
          <g key={idx}>
            <circle cx={p.x} cy={p.y} r="3.5" fill="#0b0d13" stroke={color} strokeWidth="2" />
            <title>{`${p.label}: ${p.v}${unit}`}</title>
          </g>
        ))}
      </svg>
    </div>
  );
}

export function SimpleBarChart({ data = [], dataKey = 'avgScore', labelKey = 'label', color = '#38bdf8', unit = '' }) {
  if (!data || data.length === 0) {
    return (
      <div className="flex h-44 items-center justify-center rounded-lg border border-white/5 bg-black/25 text-xs text-zinc-500">
        No activity recorded yet.
      </div>
    );
  }

  const maxVal = Math.max(...data.map((d) => Number(d[dataKey] || 0)), 1);

  return (
    <div className="flex h-44 items-end gap-2 pt-4 pb-1 px-2">
      {data.map((d, idx) => {
        const val = Number(d[dataKey] || 0);
        const pct = Math.max(6, Math.round((val / maxVal) * 100));
        return (
          <div key={idx} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end group">
            <span className="text-[10px] font-mono text-zinc-400 opacity-0 group-hover:opacity-100 transition-opacity">
              {val}{unit}
            </span>
            <div className="w-full max-w-[34px] rounded-t-sm transition-all" style={{ height: `${pct}%`, backgroundColor: color, opacity: 0.85 }} />
            <span className="text-[10px] text-zinc-500 truncate max-w-full">{d[labelKey]}</span>
          </div>
        );
      })}
    </div>
  );
}
