import React from 'react';
import { formatWesternNumber, TRANSLATIONS } from '../i18n/translations';
import type { KpiSummary, Language } from '../types/dashboard';
import { IconAsset } from './IconAsset';

interface KpiRowProps {
  lang: Language;
  kpis: KpiSummary;
  onSelectCategory?: (category: 'Man' | 'Woman' | 'Boy' | 'Girl') => void;
  activeCategory?: string;
}

export const KpiRow: React.FC<KpiRowProps> = ({ lang, kpis, onSelectCategory, activeCategory }) => {
  const t = TRANSLATIONS[lang];

  const cards: Array<{
    key: string;
    label: string;
    value: number;
    icon: string;
    accentColor: string;
    categoryFilter?: 'Man' | 'Woman' | 'Boy' | 'Girl';
  }> = [
    {
      key: 'totalRecords',
      label: t.kpis.totalRecords,
      value: kpis.totalRecords,
      icon: 'kpi-total-beneficiaries.svg',
      accentColor: '#7D1828',
    },
    {
      key: 'men',
      label: t.kpis.men,
      value: kpis.men,
      icon: 'kpi-men.svg',
      accentColor: '#7D1828',
      categoryFilter: 'Man',
    },
    {
      key: 'women',
      label: t.kpis.women,
      value: kpis.women,
      icon: 'kpi-women.svg',
      accentColor: '#9C3346',
      categoryFilter: 'Woman',
    },
    {
      key: 'boys',
      label: t.kpis.boys,
      value: kpis.boys,
      icon: 'kpi-boys.svg',
      accentColor: '#3599B8',
      categoryFilter: 'Boy',
    },
    {
      key: 'girls',
      label: t.kpis.girls,
      value: kpis.girls,
      icon: 'kpi-girls.svg',
      accentColor: '#FB8281',
      categoryFilter: 'Girl',
    },
    {
      key: 'mealVouchers',
      label: t.kpis.mealVouchers,
      value: kpis.mealVouchers,
      icon: 'kpi-meal-vouchers.svg',
      accentColor: '#4AC5BB',
    },
  ];

  return (
    <section aria-label="Key Performance Indicators" className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-3.5">
      {cards.map((card) => {
        const isClickable = Boolean(card.categoryFilter && onSelectCategory);
        const isSelected = card.categoryFilter && activeCategory === card.categoryFilter;

        return (
          <div
            key={card.key}
            onClick={() => {
              if (card.categoryFilter && onSelectCategory) {
                onSelectCategory(card.categoryFilter);
              }
            }}
            role={isClickable ? 'button' : undefined}
            tabIndex={isClickable ? 0 : undefined}
            onKeyDown={(e) => {
              if (isClickable && (e.key === 'Enter' || e.key === ' ')) {
                e.preventDefault();
                card.categoryFilter && onSelectCategory?.(card.categoryFilter);
              }
            }}
            className={`kpi-glass rounded-2xl p-4 flex flex-col justify-between gap-2.5 transition-all duration-150 smooth-ease ${
              isClickable ? 'cursor-pointer hover:-translate-y-0.5 hover:shadow-md' : ''
            } ${isSelected ? 'ring-2 ring-[#7D1828] bg-white' : ''}`}
          >
            <div className="flex items-start justify-between gap-2">
              <span className="text-xs font-semibold text-[#5D5A60] leading-snug">{card.label}</span>
              <span className="w-8 h-8 rounded-xl bg-[#E5D8DC]/55 flex items-center justify-center shrink-0">
                <IconAsset name={card.icon} alt={card.label} className="w-4 h-4" />
              </span>
            </div>

            <div className="flex items-baseline justify-between gap-2">
              <span
                className="text-2xl lg:text-[26px] font-bold tracking-tight tabular-nums-western"
                style={{ color: card.accentColor }}
              >
                {formatWesternNumber(card.value)}
              </span>
              {card.key !== 'totalRecords' && card.key !== 'mealVouchers' && kpis.totalRecords > 0 && (
                <span className="text-xs font-mono tabular-nums-western text-[#5D5A60]">
                  {((card.value / kpis.totalRecords) * 100).toFixed(1)}%
                </span>
              )}
            </div>
          </div>
        );
      })}
    </section>
  );
};
