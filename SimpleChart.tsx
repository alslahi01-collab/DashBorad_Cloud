import React from 'react';
import type { ChartType } from './dashboardConfig';
import type { DatumOut } from './tableEngine';
import { MISSING_KEY, OTHER_KEY } from './tableEngine';

export const PALETTE = [
  '#7D1828',
  '#3599B8',
  '#4AC5BB',
  '#9C3346',
  '#F4D25A',
  '#FB8281',
  '#A14C5C',
  '#5D5A60',
  '#C77B89',
];

export interface ChartLabels {
  missing: string;
  other: string;
  noData: string;
}

export interface SimpleChartProps {
  data: DatumOut[];
  labelFor: (key: string) => string;
  chartType: ChartType;
  labels: ChartLabels;
  /** Called with the group key when a slice is clicked (cross-filtering). */
  onSelect?: (key: string) => void;
  activeKey?: string | null;
  isRtl: boolean;
  showValues: boolean;
}

function display(key: string, labelFor: (k: string) => string, labels: ChartLabels): string {
  if (key === MISSING_KEY) return labels.missing;
  if (key === OTHER_KEY) return labels.other;
  return labelFor(key);
}

export const SimpleChart: React.FC<SimpleChartProps> = ({
  data,
  labelFor,
  chartType,
  labels,
  onSelect,
  activeKey,
  isRtl,
  showValues,
}) => {
  const visible = data.filter((d) => d.count > 0);
  if (!visible.length) {
    return <p className="py-10 text-center text-sm text-[#5D5A60]">{labels.noData}</p>;
  }

  const max = Math.max(...visible.map((d) => d.count), 1);
  const interactive = !!onSelect;

  const handleKey = (key: string) => (e: React.KeyboardEvent) => {
    if (!onSelect) return;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onSelect(key);
    }
  };

  const wrapClass = (key: string) =>
    `${interactive ? 'cursor-pointer hover:opacity-80 focus-visible:outline-2 focus-visible:outline-[#7D1828]' : ''} ${
      activeKey && activeKey !== key ? 'opacity-45' : ''
    } transition-opacity duration-200 motion-reduce:transition-none`;

  if (chartType === 'donut') {
    const total = visible.reduce((s, d) => s + d.count, 0) || 1;
    let acc = 0;
    const r = 42;
    const c = 2 * Math.PI * r;
    return (
      <div className="flex flex-col sm:flex-row items-center gap-5">
        <svg viewBox="0 0 120 120" className="w-40 h-40 shrink-0 -rotate-90" role="img" aria-label="donut">
          {visible.map((d, i) => {
            const len = (d.count / total) * c;
            const offset = -acc;
            acc += len;
            return (
              <circle
                key={d.key}
                cx="60"
                cy="60"
                r={r}
                fill="none"
                stroke={PALETTE[i % PALETTE.length]}
                strokeWidth="18"
                strokeDasharray={`${len} ${c - len}`}
                strokeDashoffset={offset}
                className={wrapClass(d.key)}
                role={interactive ? 'button' : undefined}
                aria-label={`${display(d.key, labelFor, labels)}: ${d.count}`}
                tabIndex={interactive ? 0 : -1}
                onClick={interactive ? () => onSelect?.(d.key) : undefined}
                onKeyDown={interactive ? handleKey(d.key) : undefined}
              >
                <title>{`${display(d.key, labelFor, labels)}: ${d.count}`}</title>
              </circle>
            );
          })}
        </svg>
        <ul className="w-full space-y-1.5 text-sm">
          {visible.map((d, i) => (
            <li key={d.key} className="flex items-center justify-between gap-3">
              <span className="flex items-center gap-2 min-w-0">
                <span className="w-3 h-3 rounded-sm shrink-0" style={{ background: PALETTE[i % PALETTE.length] }} />
                <span className="truncate">{display(d.key, labelFor, labels)}</span>
              </span>
              {showValues && (
                <span className="tabular-nums shrink-0 text-[#5D5A60]">
                  {d.count} · {d.percent.toFixed(1)}%
                </span>
              )}
            </li>
          ))}
        </ul>
      </div>
    );
  }

  if (chartType === 'bar') {
    return (
      <ul className="space-y-2.5">
        {visible.map((d, i) => (
          <li
            key={d.key}
            role={interactive ? 'button' : undefined}
            tabIndex={interactive ? 0 : undefined}
            onClick={interactive ? () => onSelect?.(d.key) : undefined}
            onKeyDown={interactive ? handleKey(d.key) : undefined}
            className={wrapClass(d.key)}
          >
            <div className="flex justify-between text-xs mb-1 gap-2">
              <span className="truncate">{display(d.key, labelFor, labels)}</span>
              {showValues && (
                <span className="tabular-nums shrink-0">
                  {d.count} · {d.percent.toFixed(1)}%
                </span>
              )}
            </div>
            <div className="h-3 rounded-full bg-[#E5D8DC] overflow-hidden">
              <div
                className="h-full rounded-full transition-[width] duration-500 ease-out motion-reduce:transition-none"
                style={{
                  width: `${(d.count / max) * 100}%`,
                  background: PALETTE[i % PALETTE.length],
                  transformOrigin: isRtl ? 'right' : 'left',
                }}
              />
            </div>
          </li>
        ))}
      </ul>
    );
  }

  if (chartType === 'line') {
    const W = 600;
    const H = 220;
    const pad = 28;
    const step = visible.length > 1 ? (W - pad * 2) / (visible.length - 1) : 0;
    const pts = visible.map((d, i) => ({
      x: pad + i * step,
      y: H - pad - (d.count / max) * (H - pad * 2),
      d,
    }));
    return (
      <div className="overflow-x-auto">
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full min-w-[320px] h-auto" role="img" aria-label="line chart">
          <polyline
            fill="none"
            stroke="#7D1828"
            strokeWidth="3"
            strokeLinejoin="round"
            strokeLinecap="round"
            points={pts.map((p) => `${p.x},${p.y}`).join(' ')}
          />
          {pts.map((p) => (
            <g key={p.d.key} className={wrapClass(p.d.key)}>
              <circle
                cx={p.x}
                cy={p.y}
                r="5.5"
                fill="#7D1828"
                role={interactive ? 'button' : undefined}
                aria-label={`${display(p.d.key, labelFor, labels)}: ${p.d.count}`}
                tabIndex={interactive ? 0 : -1}
                onClick={interactive ? () => onSelect?.(p.d.key) : undefined}
                onKeyDown={interactive ? handleKey(p.d.key) : undefined}
              >
                <title>{`${display(p.d.key, labelFor, labels)}: ${p.d.count}`}</title>
              </circle>
              {showValues && (
                <text x={p.x} y={p.y - 10} textAnchor="middle" fontSize="11" fill="#25252A">
                  {p.d.count}
                </text>
              )}
              {visible.length <= 12 && (
                <text x={p.x} y={H - 8} textAnchor="middle" fontSize="10" fill="#5D5A60">
                  {display(p.d.key, labelFor, labels).slice(0, 10)}
                </text>
              )}
            </g>
          ))}
        </svg>
      </div>
    );
  }

  // column
  return (
    <div className="overflow-x-auto">
      <div className="flex items-end gap-2 h-56 min-w-[320px]" style={{ direction: 'ltr' }}>
        {visible.map((d, i) => (
          <div
            key={d.key}
            role={interactive ? 'button' : undefined}
            tabIndex={interactive ? 0 : undefined}
            onClick={interactive ? () => onSelect?.(d.key) : undefined}
            onKeyDown={interactive ? handleKey(d.key) : undefined}
            className={`flex-1 min-w-[28px] h-full flex flex-col justify-end items-center gap-1 ${wrapClass(d.key)}`}
            title={`${display(d.key, labelFor, labels)}: ${d.count}`}
          >
            {showValues && <span className="text-[11px] tabular-nums text-[#25252A]">{d.count}</span>}
            <div
              className="w-full rounded-t-md transition-[height] duration-500 ease-out motion-reduce:transition-none"
              style={{
                height: `${(d.count / max) * 80}%`,
                background: PALETTE[i % PALETTE.length],
                minHeight: '4px',
              }}
            />
            <span className="text-[10px] text-center text-[#5D5A60] truncate w-full">
              {display(d.key, labelFor, labels).slice(0, 12)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};
