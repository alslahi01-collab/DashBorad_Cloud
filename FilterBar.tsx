import React, { useMemo } from 'react';
import { Lock } from 'lucide-react';
import { localizeLabel, TRANSLATIONS } from '../i18n/translations';
import type { BeneficiaryRow, FilterState, Language } from '../types/dashboard';
import { ActiveChipsBar } from './ActiveChipsBar';
import { IconAsset } from './IconAsset';

interface FilterBarProps {
  lang: Language;
  allRows: BeneficiaryRow[];
  filters: FilterState;
  onChangeFilter: (key: keyof FilterState, value: string) => void;
  onRemoveFilter: (key: keyof FilterState) => void;
  onClearFilters: () => void;
  onExportSharedCopy: () => void;
  restrictDateInSharedCopy: boolean;
  onToggleRestrictDate: (checked: boolean) => void;
  dateLocked?: boolean;
  isSharedCopy?: boolean;
}

export const FilterBar: React.FC<FilterBarProps> = ({
  lang,
  allRows,
  filters,
  onChangeFilter,
  onRemoveFilter,
  onClearFilters,
  onExportSharedCopy,
  restrictDateInSharedCopy,
  onToggleRestrictDate,
  dateLocked = false,
  isSharedCopy = false,
}) => {
  const t = TRANSLATIONS[lang];

  const options = useMemo(() => {
    const uniq = (arr: string[]) => Array.from(new Set(arr.filter(Boolean))).sort((a, b) => a.localeCompare(b));
    return {
      governorates: uniq(allRows.map((r) => r.governorate)),
      districts: uniq(
        allRows
          .filter((r) => !filters.governorate || r.governorate === filters.governorate)
          .map((r) => r.district),
      ),
      sites: uniq(
        allRows
          .filter(
            (r) =>
              (!filters.governorate || r.governorate === filters.governorate) &&
              (!filters.district || r.district === filters.district),
          )
          .map((r) => r.site),
      ),
      employees: uniq(allRows.map((r) => r.employee)),
      nationalities: uniq(allRows.map((r) => r.nationality)),
      categories: ['Man', 'Woman', 'Boy', 'Girl'],
      genders: ['Male', 'Female'],
      ageGroups: uniq(allRows.map((r) => r.ageGroup)),
    };
  }, [allRows, filters.governorate, filters.district]);

  const selectClass =
    'w-full px-2.5 py-2 rounded-xl border border-[#D7B2B9] bg-white text-xs font-medium text-[#25252A] focus:outline-none focus:ring-2 focus:ring-[#7D1828] transition-shadow';
  const labelClass = 'block text-[11px] font-semibold text-[#5D5A60] mb-1 truncate';

  return (
    <section aria-label="Filters" className="chart-surface rounded-2xl p-4 sm:p-5 space-y-3.5">
      {/* Main 10 filter controls */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 xl:grid-cols-10 gap-2.5">
        {/* Date From */}
        <div>
          <label htmlFor="filter-date-from" className={labelClass}>
            {t.filters.dateFrom}
          </label>
          <input
            id="filter-date-from"
            type="date"
            disabled={dateLocked}
            value={filters.dateFrom}
            onChange={(e) => onChangeFilter('dateFrom', e.target.value)}
            className={`${selectClass} font-mono tabular-nums-western ${
              dateLocked ? 'bg-[#F3F4F6] text-[#5D5A60] cursor-not-allowed opacity-75' : ''
            }`}
          />
        </div>

        {/* Date To */}
        <div>
          <label htmlFor="filter-date-to" className={labelClass}>
            {t.filters.dateTo}
          </label>
          <input
            id="filter-date-to"
            type="date"
            disabled={dateLocked}
            value={filters.dateTo}
            onChange={(e) => onChangeFilter('dateTo', e.target.value)}
            className={`${selectClass} font-mono tabular-nums-western ${
              dateLocked ? 'bg-[#F3F4F6] text-[#5D5A60] cursor-not-allowed opacity-75' : ''
            }`}
          />
        </div>

        {/* Governorate */}
        <div>
          <label htmlFor="filter-governorate" className={labelClass}>
            {t.filters.governorate}
          </label>
          <select
            id="filter-governorate"
            value={filters.governorate}
            onChange={(e) => onChangeFilter('governorate', e.target.value)}
            className={selectClass}
          >
            <option value="">{t.filters.all}</option>
            {options.governorates.map((g) => (
              <option key={g} value={g}>
                {localizeLabel(g, lang)}
              </option>
            ))}
          </select>
        </div>

        {/* District */}
        <div>
          <label htmlFor="filter-district" className={labelClass}>
            {t.filters.district}
          </label>
          <select
            id="filter-district"
            value={filters.district}
            onChange={(e) => onChangeFilter('district', e.target.value)}
            className={selectClass}
          >
            <option value="">{t.filters.all}</option>
            {options.districts.map((d) => (
              <option key={d} value={d}>
                {localizeLabel(d, lang)}
              </option>
            ))}
          </select>
        </div>

        {/* Site */}
        <div>
          <label htmlFor="filter-site" className={labelClass}>
            {t.filters.site}
          </label>
          <select
            id="filter-site"
            value={filters.site}
            onChange={(e) => onChangeFilter('site', e.target.value)}
            className={selectClass}
          >
            <option value="">{t.filters.all}</option>
            {options.sites.map((s) => (
              <option key={s} value={s}>
                {localizeLabel(s, lang)}
              </option>
            ))}
          </select>
        </div>

        {/* Employee */}
        <div>
          <label htmlFor="filter-employee" className={labelClass}>
            {t.filters.employee}
          </label>
          <select
            id="filter-employee"
            value={filters.employee}
            onChange={(e) => onChangeFilter('employee', e.target.value)}
            className={selectClass}
          >
            <option value="">{t.filters.all}</option>
            {options.employees.map((emp) => (
              <option key={emp} value={emp}>
                {emp}
              </option>
            ))}
          </select>
        </div>

        {/* Nationality */}
        <div>
          <label htmlFor="filter-nationality" className={labelClass}>
            {t.filters.nationality}
          </label>
          <select
            id="filter-nationality"
            value={filters.nationality}
            onChange={(e) => onChangeFilter('nationality', e.target.value)}
            className={selectClass}
          >
            <option value="">{t.filters.all}</option>
            {options.nationalities.map((nat) => (
              <option key={nat} value={nat}>
                {localizeLabel(nat, lang)}
              </option>
            ))}
          </select>
        </div>

        {/* Category */}
        <div>
          <label htmlFor="filter-category" className={labelClass}>
            {t.filters.category}
          </label>
          <select
            id="filter-category"
            value={filters.category}
            onChange={(e) => onChangeFilter('category', e.target.value)}
            className={selectClass}
          >
            <option value="">{t.filters.all}</option>
            {options.categories.map((cat) => (
              <option key={cat} value={cat}>
                {localizeLabel(cat, lang)}
              </option>
            ))}
          </select>
        </div>

        {/* Gender */}
        <div>
          <label htmlFor="filter-gender" className={labelClass}>
            {t.filters.gender}
          </label>
          <select
            id="filter-gender"
            value={filters.gender}
            onChange={(e) => onChangeFilter('gender', e.target.value)}
            className={selectClass}
          >
            <option value="">{t.filters.all}</option>
            {options.genders.map((g) => (
              <option key={g} value={g}>
                {localizeLabel(g, lang)}
              </option>
            ))}
          </select>
        </div>

        {/* Age Group */}
        <div>
          <label htmlFor="filter-age-group" className={labelClass}>
            {t.filters.ageGroup}
          </label>
          <select
            id="filter-age-group"
            value={filters.ageGroup}
            onChange={(e) => onChangeFilter('ageGroup', e.target.value)}
            className={selectClass}
          >
            <option value="">{t.filters.all}</option>
            {options.ageGroups.map((ag) => (
              <option key={ag} value={ag}>
                {ag}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Action toolbar: Clear filters + Export shared copy + Restrict date checkbox + Active chips */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#E5D8DC]/70">
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onClearFilters}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-[#D7B2B9] bg-white text-xs font-semibold text-[#7D1828] hover:bg-[#F3F4F6] transition-colors whitespace-nowrap"
          >
            <IconAsset name="filter-clear.svg" alt="" className="w-4 h-4" />
            <span>{t.filters.clearFilters}</span>
          </button>

          {!isSharedCopy && (
            <>
              <button
                type="button"
                onClick={onExportSharedCopy}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#7D1828] text-white text-xs font-semibold hover:bg-[#9C3346] shadow-sm transition-colors whitespace-nowrap"
              >
                <IconAsset name="export-shared-copy.svg" alt="" className="w-4 h-4" />
                <span>{t.filters.exportSharedCopy}</span>
              </button>

              <label className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#F3F4F6]/80 border border-[#E5D8DC] text-xs font-medium text-[#25252A] cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={restrictDateInSharedCopy}
                  onChange={(e) => onToggleRestrictDate(e.target.checked)}
                  className="w-3.5 h-3.5 accent-[#7D1828] rounded cursor-pointer"
                />
                <span>{t.filters.restrictDateInCopy}</span>
              </label>
            </>
          )}

          {dateLocked && (
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#7D1828]">
              <Lock className="w-3.5 h-3.5" />
              <span>{t.filters.dateLockedNotice}</span>
            </span>
          )}
        </div>
      </div>

      {/* Active filter chips */}
      <ActiveChipsBar
        lang={lang}
        filters={filters}
        onRemoveFilter={onRemoveFilter}
        onClearAll={onClearFilters}
        clearLabel={t.filters.clearFilters}
      />
    </section>
  );
};
