import React, { useState } from 'react';
import { Check, Copy, EyeOff, Table2 } from 'lucide-react';
import {
  formatWesternNumber,
  formatWesternPercent,
  localizeLabel,
  TRANSLATIONS,
} from '../i18n/translations';
import type { ChartDatum, ChartId, ChartType, Language } from '../types/dashboard';
import { copyChartReportToClipboard } from '../utils/chartClipboard';
import { IconAsset } from './IconAsset';

interface ChartCardProps {
  chartId: ChartId;
  title: string;
  icon: string;
  lang: Language;
  data: ChartDatum[];
  chartType: ChartType;
  onChangeChartType: (type: ChartType) => void;
  globalStatsOn: boolean;
  localStatsOn: boolean;
  onToggleLocalStats: () => void;
  onHideChart: () => void;
  activeFilterValue?: string;
  onSelectDatum?: (key: string) => void;
  filterContextSuffix?: string;
  fullWidth?: boolean;
}

export const ChartCard: React.FC<ChartCardProps> = ({
  chartId,
  title,
  icon,
  lang,
  data,
  chartType,
  onChangeChartType,
  globalStatsOn,
  localStatsOn,
  onToggleLocalStats,
  onHideChart,
  activeFilterValue,
  onSelectDatum,
  filterContextSuffix,
  fullWidth = false,
}) => {
  const t = TRANSLATIONS[lang];
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const showStatsTable = globalStatsOn && localStatsOn;
  const totalCount = data.reduce((sum, d) => sum + d.count, 0);
  const maxCount = data.reduce((m, d) => Math.max(m, d.count), 0) || 1;
  const hoveredDatum = hoveredKey ? data.find((d) => d.key === hoveredKey) || null : null;

  const isGenderOrCategory =
    chartId.endsWith('Gender') || chartId.endsWith('Category');

  const getDisplayLabel = (d: ChartDatum) => {
    if (chartId === 'countByDay' || chartId === 'countByEmployee') {
      return d.label;
    }
    if (chartId === 'countByAgeGroup') {
      return d.label === 'Unknown' ? localizeLabel('Unknown', lang) : d.label;
    }
    return localizeLabel(d.label, lang);
  };

  const chartTypeOptions: Array<{ type: ChartType; label: string }> = [
    { type: 'column', label: t.charts.types.column },
    { type: 'bar', label: t.charts.types.bar },
    { type: 'line', label: t.charts.types.line },
    { type: 'donut', label: t.charts.types.donut },
  ];

  const handleCopyReport = async () => {
    const ok = await copyChartReportToClipboard({
      title,
      subtitle: filterContextSuffix || undefined,
      chartType,
      data: data.map((d) => ({ ...d, displayLabel: getDisplayLabel(d) })),
      lang,
      colLabel: t.charts.colLabel,
      colCount: t.charts.colCount,
      colPercent: t.charts.colPercent,
      totalLabel: t.charts.totalLabel,
    });
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    }
  };

  const renderVisualization = () => {
    if (data.length === 0 || totalCount === 0) {
      return (
        <div className="h-[270px] flex items-center justify-center text-xs text-[#5D5A60] text-center px-4">
          {t.charts.noData}
        </div>
      );
    }

    if (chartType === 'bar') {
      return (
        <div className="h-[270px] overflow-y-auto pe-1 flex flex-col justify-center gap-2.5 py-1">
          {data.map((d) => {
            const label = getDisplayLabel(d);
            const widthPct = Math.max(2, (d.count / maxCount) * 100);
            const isActive = activeFilterValue === d.key;
            const isDimmed = Boolean(activeFilterValue && !isActive);

            return (
              <button
                key={d.key}
                type="button"
                onClick={() => onSelectDatum?.(d.key)}
                onMouseEnter={() => setHoveredKey(d.key)}
                onMouseLeave={() => setHoveredKey(null)}
                className={`group w-full text-start rounded-lg px-2 py-1 transition-all ${
                  isActive ? 'bg-[#E5D8DC]/55 ring-1 ring-[#7D1828]' : 'hover:bg-[#F3F4F6]'
                } ${isDimmed ? 'opacity-50' : 'opacity-100'}`}
              >
                <div className="flex items-center justify-between gap-2 text-xs mb-1">
                  <span className="font-semibold text-[#25252A] truncate">{label}</span>
                  <span className="font-mono tabular-nums-western text-[#5D5A60] shrink-0">
                    <strong className="text-[#25252A]">{formatWesternNumber(d.count)}</strong> (
                    {formatWesternPercent(d.percent)})
                  </span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-[#F3F4F6] overflow-hidden">
                  <div
                    className="h-full rounded-full transition-[width] duration-300 smooth-ease"
                    style={{
                      width: `${widthPct}%`,
                      backgroundColor: d.color || '#7D1828',
                    }}
                  />
                </div>
              </button>
            );
          })}
        </div>
      );
    }

    if (chartType === 'column') {
      const svgW = fullWidth ? 760 : 520;
      const svgH = 260;
      const padL = 44;
      const padR = 16;
      const padT = 28;
      const padB = 54;
      const plotW = svgW - padL - padR;
      const plotH = svgH - padT - padB;
      const slotW = plotW / Math.max(1, data.length);
      const barW = Math.min(54, Math.max(14, slotW * 0.62));
      const yTicks = [0, 0.25, 0.5, 0.75, 1];

      return (
        <div className="h-[270px] w-full relative">
          <svg
            viewBox={`0 0 ${svgW} ${svgH}`}
            className="w-full h-full overflow-visible"
            preserveAspectRatio="none"
          >
            {/* Horizontal grid lines */}
            {yTicks.map((ratio) => {
              const y = padT + plotH * (1 - ratio);
              const val = Math.round(maxCount * ratio);
              return (
                <g key={ratio}>
                  <line
                    x1={padL}
                    x2={svgW - padR}
                    y1={y}
                    y2={y}
                    stroke="#E5D8DC"
                    strokeDasharray={ratio === 0 ? undefined : '3 3'}
                    strokeWidth="1"
                  />
                  <text
                    x={padL - 8}
                    y={y + 3.5}
                    textAnchor="end"
                    className="fill-[#5D5A60] text-[10px] font-mono"
                  >
                    {formatWesternNumber(val)}
                  </text>
                </g>
              );
            })}

            {/* Columns */}
            {data.map((d, idx) => {
              const barH = Math.max(3, (d.count / maxCount) * plotH);
              const x = padL + idx * slotW + (slotW - barW) / 2;
              const y = padT + plotH - barH;
              const label = getDisplayLabel(d);
              const isActive = activeFilterValue === d.key;
              const isDimmed = Boolean(activeFilterValue && !isActive);
              const maxChars = data.length > 8 ? 10 : data.length > 5 ? 13 : 18;
              const shortLabel = label.length > maxChars ? `${label.slice(0, maxChars - 1)}…` : label;

              return (
                <g
                  key={d.key}
                  onClick={() => onSelectDatum?.(d.key)}
                  onMouseEnter={() => setHoveredKey(d.key)}
                  onMouseLeave={() => setHoveredKey(null)}
                  className="cursor-pointer transition-opacity duration-150"
                  style={{ opacity: isDimmed ? 0.45 : 1 }}
                >
                  <rect
                    x={x}
                    y={y}
                    width={barW}
                    height={barH}
                    rx={6}
                    fill={d.color || '#7D1828'}
                    stroke={isActive ? '#25252A' : 'none'}
                    strokeWidth={isActive ? 2 : 0}
                  />
                  {/* Value + % label fitting cleanly above bar */}
                  {data.length <= 9 && (
                    <text
                      x={x + barW / 2}
                      y={Math.max(12, y - 6)}
                      textAnchor="middle"
                      className="fill-[#25252A] text-[10px] font-semibold font-mono"
                    >
                      {formatWesternNumber(d.count)} ({formatWesternPercent(d.percent)})
                    </text>
                  )}
                  <text
                    x={x + barW / 2}
                    y={svgH - padB + 18}
                    textAnchor={data.length > 6 ? 'end' : 'middle'}
                    transform={
                      data.length > 6 ? `rotate(-25 ${x + barW / 2} ${svgH - padB + 18})` : undefined
                    }
                    className="fill-[#25252A] text-[10.5px] font-medium"
                  >
                    {shortLabel}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      );
    }

    if (chartType === 'line') {
      const svgW = fullWidth ? 760 : 520;
      const svgH = 260;
      const padL = 44;
      const padR = 20;
      const padT = 24;
      const padB = 48;
      const plotW = svgW - padL - padR;
      const plotH = svgH - padT - padB;
      const yTicks = [0, 0.25, 0.5, 0.75, 1];

      const points = data.map((d, idx) => {
        const x =
          data.length === 1 ? padL + plotW / 2 : padL + (idx / (data.length - 1)) * plotW;
        const y = padT + plotH - (d.count / maxCount) * plotH;
        return { x, y, d };
      });

      const linePath = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
      const areaPath =
        points.length > 0
          ? `${linePath} L ${points[points.length - 1].x} ${padT + plotH} L ${points[0].x} ${padT + plotH} Z`
          : '';

      const labelStep = Math.max(1, Math.ceil(data.length / 7));

      return (
        <div className="h-[270px] w-full">
          <svg viewBox={`0 0 ${svgW} ${svgH}`} className="w-full h-full overflow-visible">
            <defs>
              <linearGradient id={`area-${chartId}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#7D1828" stopOpacity="0.24" />
                <stop offset="100%" stopColor="#7D1828" stopOpacity="0.02" />
              </linearGradient>
            </defs>

            {yTicks.map((ratio) => {
              const y = padT + plotH * (1 - ratio);
              const val = Math.round(maxCount * ratio);
              return (
                <g key={ratio}>
                  <line
                    x1={padL}
                    x2={svgW - padR}
                    y1={y}
                    y2={y}
                    stroke="#E5D8DC"
                    strokeDasharray={ratio === 0 ? undefined : '3 3'}
                    strokeWidth="1"
                  />
                  <text
                    x={padL - 8}
                    y={y + 3.5}
                    textAnchor="end"
                    className="fill-[#5D5A60] text-[10px] font-mono"
                  >
                    {formatWesternNumber(val)}
                  </text>
                </g>
              );
            })}

            {points.length > 1 && <path d={areaPath} fill={`url(#area-${chartId})`} />}
            {points.length > 1 && (
              <path d={linePath} fill="none" stroke="#7D1828" strokeWidth="2.5" strokeLinejoin="round" />
            )}

            {points.map(({ x, y, d }, idx) => {
              const label = getDisplayLabel(d);
              const isActive = activeFilterValue === d.key;
              const isHovered = hoveredKey === d.key;
              const showTick = idx % labelStep === 0 || idx === points.length - 1;
              const shortLabel = label.length > 12 ? `${label.slice(0, 11)}…` : label;

              return (
                <g
                  key={d.key}
                  onClick={() => onSelectDatum?.(d.key)}
                  onMouseEnter={() => setHoveredKey(d.key)}
                  onMouseLeave={() => setHoveredKey(null)}
                  className="cursor-pointer"
                >
                  <circle
                    cx={x}
                    cy={y}
                    r={isActive || isHovered ? 6 : 4}
                    fill={isActive ? '#3599B8' : '#7D1828'}
                    stroke="#FFFFFF"
                    strokeWidth="2"
                  />
                  {(isHovered || points.length <= 10) && (
                    <text
                      x={x}
                      y={y - 10}
                      textAnchor="middle"
                      className="fill-[#25252A] text-[10px] font-semibold font-mono"
                    >
                      {formatWesternNumber(d.count)}
                    </text>
                  )}
                  {showTick && (
                    <text
                      x={x}
                      y={svgH - padB + 18}
                      textAnchor="middle"
                      className="fill-[#5D5A60] text-[10px] font-mono"
                    >
                      {shortLabel}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
        </div>
      );
    }

    // Donut chart
    const size = 188;
    const cx = size / 2;
    const cy = size / 2;
    const r = 64;
    const strokeW = 26;
    const circ = 2 * Math.PI * r;
    let cumulativeRatio = 0;

    return (
      <div className="h-[270px] flex flex-col sm:flex-row items-center justify-center gap-4 px-2">
        <div className="relative w-[184px] h-[184px] shrink-0">
          <svg viewBox={`0 0 ${size} ${size}`} className="w-full h-full -rotate-90">
            <circle cx={cx} cy={cy} r={r} fill="none" stroke="#F3F4F6" strokeWidth={strokeW} />
            {data.map((d) => {
              const ratio = totalCount > 0 ? d.count / totalCount : 0;
              if (ratio <= 0) return null;
              const dash = ratio * circ;
              const offset = -cumulativeRatio * circ;
              cumulativeRatio += ratio;
              const isActive = activeFilterValue === d.key;
              const isDimmed = Boolean(activeFilterValue && !isActive);

              return (
                <circle
                  key={d.key}
                  cx={cx}
                  cy={cy}
                  r={r}
                  fill="none"
                  stroke={d.color || '#7D1828'}
                  strokeWidth={isActive ? strokeW + 4 : strokeW}
                  strokeDasharray={`${dash} ${circ - dash}`}
                  strokeDashoffset={offset}
                  onClick={() => onSelectDatum?.(d.key)}
                  onMouseEnter={() => setHoveredKey(d.key)}
                  onMouseLeave={() => setHoveredKey(null)}
                  className="cursor-pointer transition-all duration-150"
                  style={{ opacity: isDimmed ? 0.45 : 1 }}
                />
              );
            })}
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
            <span className="text-[11px] font-medium text-[#5D5A60]">{t.charts.totalLabel}</span>
            <span className="text-xl font-bold text-[#25252A] tabular-nums-western">
              {formatWesternNumber(totalCount)}
            </span>
          </div>
        </div>

        <div className="w-full max-h-[240px] overflow-y-auto space-y-1.5">
          {data.map((d) => {
            const label = getDisplayLabel(d);
            const isActive = activeFilterValue === d.key;
            const isDimmed = Boolean(activeFilterValue && !isActive);
            return (
              <button
                key={d.key}
                type="button"
                onClick={() => onSelectDatum?.(d.key)}
                onMouseEnter={() => setHoveredKey(d.key)}
                onMouseLeave={() => setHoveredKey(null)}
                className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-xs transition-colors ${
                  isActive ? 'bg-[#E5D8DC]/60 ring-1 ring-[#7D1828]' : 'hover:bg-[#F3F4F6]'
                } ${isDimmed ? 'opacity-50' : 'opacity-100'}`}
              >
                <span className="flex items-center gap-2 min-w-0">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: d.color || '#7D1828' }}
                  />
                  <span className="font-semibold text-[#25252A] truncate">{label}</span>
                </span>
                <span className="font-mono tabular-nums-western text-[#5D5A60] shrink-0">
                  <strong className="text-[#25252A]">{formatWesternNumber(d.count)}</strong> ·{' '}
                  {formatWesternPercent(d.percent)}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <article className="chart-surface rounded-2xl p-4 sm:p-5 flex flex-col justify-between">
      {/* Card Header */}
      <div className="flex flex-wrap items-start justify-between gap-2 pb-3 border-b border-[#E5D8DC]/70">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="w-8 h-8 rounded-xl bg-[#E5D8DC]/65 flex items-center justify-center shrink-0">
            <IconAsset name={icon} alt={title} className="w-4 h-4" />
          </span>
          <div className="min-w-0">
            <h3 className="text-sm font-bold text-[#25252A] truncate">
              {title}
              {filterContextSuffix ? (
                <span className="font-normal text-[#7D1828] text-xs ms-1.5">
                  · {filterContextSuffix}
                </span>
              ) : null}
            </h3>
            <p className="text-[11px] text-[#5D5A60] tabular-nums-western">
              {isGenderOrCategory
                ? `${t.charts.totalLabel}: ${formatWesternNumber(totalCount)}`
                : `${t.charts.totalLabel}: ${formatWesternNumber(totalCount)} · ${t.charts.clickToFilter}`}
            </p>
          </div>
        </div>

        {/* Chart controls */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <div className="inline-flex items-center rounded-lg bg-[#F3F4F6] p-0.5">
            {chartTypeOptions.map((opt) => (
              <button
                key={opt.type}
                type="button"
                onClick={() => onChangeChartType(opt.type)}
                className={`px-2 py-1 rounded-md text-[11px] font-semibold transition-colors whitespace-nowrap ${
                  chartType === opt.type
                    ? 'bg-white text-[#7D1828] shadow-xs'
                    : 'text-[#5D5A60] hover:text-[#25252A]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onToggleLocalStats}
            title={t.charts.toggleStats}
            className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg border text-[11px] font-semibold transition-colors whitespace-nowrap ${
              showStatsTable
                ? 'border-[#7D1828]/40 bg-[#E5D8DC]/50 text-[#7D1828]'
                : 'border-[#E5D8DC] bg-white text-[#5D5A60] hover:text-[#25252A]'
            }`}
          >
            <Table2 className="w-3.5 h-3.5" />
            <span>{t.charts.toggleStats}</span>
          </button>

          <button
            type="button"
            onClick={handleCopyReport}
            title={t.charts.copyReport}
            className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg border text-[11px] font-semibold transition-colors whitespace-nowrap ${
              copied
                ? 'border-[#4AC5BB] bg-[#4AC5BB]/15 text-[#25252A]'
                : 'border-[#E5D8DC] bg-white text-[#5D5A60] hover:bg-[#F3F4F6] hover:text-[#7D1828]'
            }`}
          >
            {copied ? <Check className="w-3.5 h-3.5 text-[#3599B8]" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? t.charts.copiedReport : t.charts.copyReport}</span>
          </button>

          <button
            type="button"
            onClick={onHideChart}
            title={t.charts.hideChart}
            aria-label={t.charts.hideChart}
            className="p-1.5 rounded-lg border border-[#E5D8DC] bg-white text-[#5D5A60] hover:bg-[#F3F4F6] hover:text-[#7D1828] transition-colors"
          >
            <EyeOff className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Hover Tooltip Bar (never clips outside chart frame!) */}
      <div className="min-h-[24px] flex items-center justify-end text-[11px] text-[#5D5A60] pt-1.5 tabular-nums-western">
        {hoveredDatum ? (
          <span className="font-medium text-[#7D1828]">
            {getDisplayLabel(hoveredDatum)}: <strong>{formatWesternNumber(hoveredDatum.count)}</strong> (
            {formatWesternPercent(hoveredDatum.percent)})
          </span>
        ) : (
          <span>&nbsp;</span>
        )}
      </div>

      {/* Fixed-height Visualization Viewport */}
      <div className="w-full">{renderVisualization()}</div>

      {/* Statistics Table */}
      {showStatsTable && data.length > 0 && (
        <div className="mt-3 pt-3 border-t border-[#E5D8DC]/80 max-h-[185px] overflow-y-auto">
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="border-b border-[#E5D8DC] text-[#5D5A60] text-[11px]">
                <th className="py-1.5 text-start font-semibold">{t.charts.colLabel}</th>
                <th className="py-1.5 text-end font-semibold">{t.charts.colCount}</th>
                <th className="py-1.5 text-end font-semibold">{t.charts.colPercent}</th>
              </tr>
            </thead>
            <tbody>
              {data.map((d) => {
                const label = getDisplayLabel(d);
                const isActive = activeFilterValue === d.key;
                return (
                  <tr
                    key={d.key}
                    onClick={() => onSelectDatum?.(d.key)}
                    className={`border-b border-[#F3F4F6] cursor-pointer transition-colors ${
                      isActive ? 'bg-[#E5D8DC]/50 font-semibold' : 'hover:bg-[#F3F4F6]/80'
                    }`}
                  >
                    <td className="py-1.5 text-start text-[#25252A] flex items-center gap-2">
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: d.color || '#7D1828' }}
                      />
                      <span className="truncate">{label}</span>
                    </td>
                    <td className="py-1.5 text-end font-mono tabular-nums-western text-[#25252A]">
                      {formatWesternNumber(d.count)}
                    </td>
                    <td className="py-1.5 text-end font-mono tabular-nums-western text-[#5D5A60]">
                      {formatWesternPercent(d.percent)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr className="bg-[#F3F4F6]/70 font-bold text-[#25252A]">
                <td className="py-1.5 px-1 text-start">{t.charts.totalLabel}</td>
                <td className="py-1.5 text-end font-mono tabular-nums-western">
                  {formatWesternNumber(totalCount)}
                </td>
                <td className="py-1.5 text-end font-mono tabular-nums-western">
                  {totalCount > 0 ? '100.0%' : '0.0%'}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      )}
    </article>
  );
};
