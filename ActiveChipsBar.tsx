import React from 'react';
import { X } from 'lucide-react';
import { localizeLabel, TRANSLATIONS } from '../i18n/translations';
import type { FilterState, Language } from '../types/dashboard';
import { IconAsset } from './IconAsset';

export interface ActiveChip {
  key: keyof FilterState;
  label: string;
  value: string;
}

export function getActiveChips(filters: FilterState, lang: Language): ActiveChip[] {
  const t = TRANSLATIONS[lang];
  const entries: Array<keyof FilterState> = [
    'dateFrom',
    'dateTo',
    'governorate',
    'district',
    'site',
    'employee',
    'nationality',
    'category',
    'gender',
    'ageGroup',
    'service',
    'risk',
    'motivation',
    'futurePlan',
  ];

  const chips: ActiveChip[] = [];
  for (const key of entries) {
    const val = filters[key];
    if (!val) continue;
    const displayValue = key === 'dateFrom' || key === 'dateTo' ? val : localizeLabel(val, lang);
    chips.push({
      key,
      label: t.filters.filterLabels[key],
      value: displayValue,
    });
  }
  return chips;
}

interface ActiveChipsBarProps {
  lang: Language;
  filters: FilterState;
  onRemoveFilter: (key: keyof FilterState) => void;
  onClearAll: () => void;
  clearLabel?: string;
  className?: string;
}

export const ActiveChipsBar: React.FC<ActiveChipsBarProps> = ({
  lang,
  filters,
  onRemoveFilter,
  onClearAll,
  clearLabel,
  className = '',
}) => {
  const chips = getActiveChips(filters, lang);
  if (chips.length === 0) return null;
  const t = TRANSLATIONS[lang];

  return (
    <div
      className={`flex flex-wrap items-center justify-start gap-2 ${className}`}
      role="region"
      aria-label={t.filters.activeFilters}
    >
      <span className="text-xs font-semibold text-[#5D5A60] me-1">{t.filters.activeFilters}:</span>
      {chips.map((chip) => (
        <button
          key={chip.key}
          type="button"
          onClick={() => onRemoveFilter(chip.key)}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#E5D8DC]/75 border border-[#C77B89]/60 text-xs font-medium text-[#7D1828] hover:bg-[#D7B2B9]/75 transition-colors tabular-nums-western whitespace-nowrap"
          title={`${chip.label}: ${chip.value}`}
        >
          <span className="text-[#5D5A60]">{chip.label}:</span>
          <span className="font-semibold">{chip.value}</span>
          <X className="w-3.5 h-3.5 text-[#7D1828]" />
        </button>
      ))}
      <button
        type="button"
        onClick={onClearAll}
        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white border border-[#D7B2B9] text-xs font-semibold text-[#7D1828] hover:bg-[#F3F4F6] transition-colors whitespace-nowrap"
      >
        <IconAsset name="filter-clear.svg" alt="" className="w-3.5 h-3.5" />
        <span>{clearLabel || t.filters.clearAllFilters}</span>
      </button>
    </div>
  );
};
