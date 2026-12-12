import React, { useId } from 'react';

export function SimpleLineChart({
  data = [],
  dataKey = 'score',
  color = '#cdff3f',
  unit = '',
  title,
}) {
  const gradientId = useId().replace(/:/g, '');

  if (!data || data.length === 0) {
    return (
      <div className="flex h-52 flex-col items-center justify-center gap-2 rounded-lg border border-line/70 bg-black/10 text-center">
        <span className="mono text-[9px] uppercase tracking-[0.14em] text-faint">No signal</span>
        <span className="text-xs text-faint">Complete a session to plot {title || 'this metric'}.</span>
      </div>
    );
  }

  const values = data.map((entry) => Number(entry[dataKey] || 0));
  const minVal = Math.min(...values);
  const maxVal = Math.max(...values);
  const span = maxVal - minVal || Math.max(1, maxVal * 0.1);
  const lower = Math.max(0, minVal - span * 0.15);
  const upper = maxVal + span * 0.15;

  const width = 600;
  const height = 200;
  const pad = { top: 14, right: 14, bottom: 26, left: 38 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const points = values.map((value, index) => {
    const x =
      values.length === 1
        ? pad.left + plotW / 2
        : pad.left + (index / (values.length - 1)) * plotW;
    const y = pad.top + plotH - ((value - lower) / (upper - lower || 1)) * plotH;
    return { x, y, value, label: data[index].label };
  });

  const pathD = points
    .map((point, index) => `${index === 0 ? 'M' : 'L'} ${point.x.toFixed(1)} ${point.y.toFixed(1)}`)
    .join(' ');
  const baseline = pad.top + plotH;
  const areaD = `${pathD} L ${points[points.length - 1].x.toFixed(1)} ${baseline} L ${points[0].x.toFixed(1)} ${baseline} Z`;
  const average = values.reduce((sum, value) => sum + value, 0) / values.length;
  const averageY = pad.top + plotH - ((average - lower) / (upper - lower || 1)) * plotH;
  const gridSteps = [0, 0.33, 0.66, 1];
  const last = points[points.length - 1];

  return (
    <div className="w-full">
      <svg viewBox={`0 0 ${width} ${height}`} className="h-52 w-full overflow-visible" role="img" aria-label={title || dataKey}>
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.16" />
            <stop offset="100%" stopColor={color} stopOpacity="0" />
          </linearGradient>
        </defs>

        {gridSteps.map((step) => {
          const y = pad.top + step * plotH;
          const value = Math.round(upper - step * (upper - lower));
          return (
            <g key={step}>
              <line
                x1={pad.left}
                y1={y}
                x2={width - pad.right}
                y2={y}
                stroke="rgba(241,242,233,0.055)"
                strokeDasharray={step === 1 ? '0' : '2 5'}
              />
              <text
                x={pad.left - 8}
                y={y + 3}
                textAnchor="end"
                fill="#6b6e61"
                style={{ fontFamily: 'var(--font-mono)', fontSize: 8 }}
              >
                {value}{unit}
              </text>
            </g>
          );
        })}

        <line
          x1={pad.left}
          y1={averageY}
          x2={width - pad.right}
          y2={averageY}
          stroke="rgba(241,242,233,0.18)"
          strokeDasharray="3 4"
        />
        <text
          x={width - pad.right}
          y={averageY - 5}
          textAnchor="end"
          fill="#6b6e61"
          style={{ fontFamily: 'var(--font-mono)', fontSize: 7.5, letterSpacing: '0.08em' }}
        >
          AVG
        </text>

        {points.length > 1 && <path d={areaD} fill={`url(#${gradientId})`} />}
        {points.length > 1 && (
          <path d={pathD} fill="none" stroke={color} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        )}

        {points.map((point, index) => (
          <g key={index} className="group">
            <circle cx={point.x} cy={point.y} r="7" fill="transparent" />
            <circle
              cx={point.x}
              cy={point.y}
              r="2.2"
              fill={index === points.length - 1 ? color : '#0a0b09'}
              stroke={color}
              strokeWidth="1.2"
            />
            <title>{`${point.label ?? `Run ${index + 1}`}: ${point.value}${unit}`}</title>
          </g>
        ))}

        {points.length > 0 && (
          <g>
            <circle cx={last.x} cy={last.y} r="6" fill="none" stroke={color} strokeOpacity="0.25" />
            <circle cx={last.x} cy={last.y} r="2.6" fill={color} />
          </g>
        )}

        <text
          x={pad.left}
          y={height - 6}
          fill="#6b6e61"
          style={{ fontFamily: 'var(--font-mono)', fontSize: 8 }}
        >
          {data[0]?.label ?? ''}
        </text>
        <text
          x={width - pad.right}
          y={height - 6}
          textAnchor="end"
          fill="#6b6e61"
          style={{ fontFamily: 'var(--font-mono)', fontSize: 8 }}
        >
          {data[data.length - 1]?.label ?? ''}
        </text>
      </svg>
    </div>
  );
}

export function SimpleBarChart({
  data = [],
  dataKey = 'avgScore',
  labelKey = 'label',
  color = '#cdff3f',
  unit = '',
}) {
  if (!data || data.length === 0) {
    return (
      <div className="flex h-44 flex-col items-center justify-center gap-2 rounded-lg border border-line/70 bg-black/10 text-center">
        <span className="mono text-[9px] uppercase tracking-[0.14em] text-faint">No signal</span>
        <span className="text-xs text-faint">No activity recorded yet.</span>
      </div>
    );
  }

  const maxVal = Math.max(...data.map((entry) => Number(entry[dataKey] || 0)), 1);

  return (
    <div className="flex h-44 items-end gap-1.5 pt-5">
      {data.map((entry, index) => {
        const value = Number(entry[dataKey] || 0);
        const pct = Math.max(2, (value / maxVal) * 100);
        return (
          <div key={index} className="group flex h-full flex-1 flex-col items-center justify-end gap-2">
            <span className="mono text-[8px] text-muted opacity-0 transition-opacity group-hover:opacity-100">
              {value}{unit}
            </span>
            <div
              className="w-full max-w-[36px] rounded-t-[2px] transition-opacity group-hover:opacity-100"
              style={{ height: `${pct}%`, backgroundColor: color, opacity: 0.72 }}
            />
            <span className="mono w-full truncate text-center text-[7.5px] uppercase tracking-[0.08em] text-faint">
              {entry[labelKey]}
            </span>
          </div>
        );
      })}
    </div>
  );
}

export function Sparkline({ data = [], dataKey = 'score', color = '#cdff3f', className }) {
  const values = data.slice(-12).map((entry) => Number(entry[dataKey] || 0));
  if (values.length < 2) return null;

  const max = Math.max(...values);
  const min = Math.min(...values);
  const points = values
    .map((value, index) => {
      const x = (index / (values.length - 1)) * 100;
      const y = 28 - ((value - min) / (max - min || 1)) * 24;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  return (
    <svg viewBox="0 0 100 30" preserveAspectRatio="none" className={className} aria-hidden="true">
      <polyline points={points} fill="none" stroke={color} strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}
