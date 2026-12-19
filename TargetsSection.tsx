import React from 'react';
import { SERVICE_DEFINITIONS } from '../data/dataDictionary';
import { formatWesternNumber, TRANSLATIONS } from '../i18n/translations';
import type { KpiSummary, Language, TargetsConfig } from '../types/dashboard';
import { IconAsset } from './IconAsset';

interface TargetsSectionProps {
  lang: Language;
  kpis: KpiSummary;
  targets: TargetsConfig;
}

const INDICATOR_COLORS = [
  '#7D1828',
  '#9C3346',
  '#3599B8',
  '#4AC5BB',
  '#A14C5C',
  '#FB8281',
  '#7D1828',
  '#3599B8',
  '#4AC5BB',
];

export const TargetsSection: React.FC<TargetsSectionProps> = ({ lang, kpis, targets }) => {
  const t = TRANSLATIONS[lang];

  return (
    <section aria-label={t.targets.sectionTitle} className="chart-surface rounded-2xl p-4 sm:p-5">
      <div className="flex items-center gap-2.5 mb-4">
        <span className="w-7 h-7 rounded-lg bg-[#E5D8DC]/70 flex items-center justify-center">
          <IconAsset name="progress-targets.svg" alt={t.targets.sectionTitle} className="w-4 h-4" />
        </span>
        <h2 className="text-sm sm:text-base font-bold text-[#25252A]">{t.targets.sectionTitle}</h2>
      </div>

      {/* 3 cards per row in exact 9-indicator order */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
        {SERVICE_DEFINITIONS.map((def, idx) => {
          const achieved = kpis.serviceCounts[def.id] || 0;
          const target = Number(targets[def.id]) || 0;
          const hasValidTarget = target > 0;
          const rawPct = hasValidTarget ? Math.round((achieved / target) * 100) : 0;
          const clampedPct = hasValidTarget ? Math.min(100, Math.max(0, (achieved / target) * 100)) : 0;
          const remaining = hasValidTarget ? Math.max(target - achieved, 0) : 0;
          const color = INDICATOR_COLORS[idx % INDICATOR_COLORS.length];

          // Semicircular gauge math (radius = 48, arc length = pi * 48)
          const r = 48;
          const semiLen = Math.PI * r;
          const dashOffset = semiLen - (clampedPct / 100) * semiLen;

          return (
            <div
              key={def.id}
              className="flex flex-col items-center text-center p-4 rounded-xl bg-[#F3F4F6]/70 border border-[#E5D8DC]/85 transition-colors hover:bg-[#F3F4F6]"
            >
              <div className="text-xs sm:text-sm font-bold text-[#25252A] mb-2 truncate w-full">
                {def[lang]}
              </div>

              {hasValidTarget ? (
                <div className="relative w-[136px] h-[76px] flex items-end justify-center">
                  <svg viewBox="0 0 120 68" className="w-full h-full overflow-visible" aria-hidden="true">
                    <path
                      d="M 12 60 A 48 48 0 0 1 108 60"
                      fill="none"
                      stroke="#E5D8DC"
                      strokeWidth="10"
                      strokeLinecap="round"
                    />
                    <path
                      d="M 12 60 A 48 48 0 0 1 108 60"
                      fill="none"
                      stroke={color}
                      strokeWidth="10"
                      strokeLinecap="round"
                      strokeDasharray={semiLen}
                      strokeDashoffset={dashOffset}
                      className="transition-[stroke-dashoffset] duration-300 smooth-ease"
                    />
                  </svg>
                  <span className="absolute bottom-1 text-base font-extrabold font-mono tabular-nums-western text-[#25252A]">
                    {formatWesternNumber(rawPct)}%
                  </span>
                </div>
              ) : (
                <div className="min-h-[76px] flex items-center justify-center px-3 py-2 rounded-xl bg-white/80 border border-[#D7B2B9] text-xs font-semibold text-[#7D1828]">
                  {t.targets.missingTargetPrompt}
                </div>
              )}

              {/* Achieved / Target / Remaining */}
              <div className="mt-3 pt-2.5 border-t border-[#E5D8DC]/75 w-full grid grid-cols-3 gap-1 text-[11px] tabular-nums-western">
                <div>
                  <div className="text-[#5D5A60]">{t.targets.achieved}</div>
                  <div className="font-bold text-[#25252A] font-mono">{formatWesternNumber(achieved)}</div>
                </div>
                <div>
                  <div className="text-[#5D5A60]">{t.targets.target}</div>
                  <div className="font-bold text-[#7D1828] font-mono">{formatWesternNumber(target)}</div>
                </div>
                <div>
                  <div className="text-[#5D5A60]">{t.targets.remaining}</div>
                  <div className="font-bold text-[#3599B8] font-mono">{formatWesternNumber(remaining)}</div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};
