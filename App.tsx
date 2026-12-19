import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Eye } from 'lucide-react';
import { ActiveChipsBar } from './components/ActiveChipsBar';
import { ChartCard } from './components/ChartCard';
import { ConnectionPanel } from './components/ConnectionPanel';
import { FilterBar } from './components/FilterBar';
import { IconAsset } from './components/IconAsset';
import { KpiRow } from './components/KpiRow';
import { Sidebar } from './components/Sidebar';
import { TargetsDrawer } from './components/TargetsDrawer';
import { TargetsSection } from './components/TargetsSection';
import { DEFAULT_TARGETS, SERVICE_DEFINITIONS } from './data/dataDictionary';
import { generateDemoDataset } from './data/demoData';
import {
  DEFAULT_CHART_TYPES,
  formatWesternNumber,
  localizeLabel,
  TRANSLATIONS,
} from './i18n/translations';
import type {
  BeneficiaryRow,
  ChartDatum,
  ChartId,
  ChartType,
  ConnectionSourceType,
  FilterState,
  Language,
  SavedConnectionConfig,
  TargetsConfig,
} from './types/dashboard';
import { applyFilters, computeAnalytics, EMPTY_FILTERS } from './utils/analytics';
import {
  fetchRemoteDataset,
  parseLocalFile,
  RemoteFetchError,
  testRemoteConnection,
  type RemoteLoadProgress,
} from './utils/dataIngestion';
import { buildSharedCopyFilename, generateSharedHtmlCopy } from './utils/exportSharedCopy';
import { assetUrl } from './utils/assetUrl';
import { CustomDashboardPage } from './custom/CustomDashboardPage';

const TARGETS_STORAGE_KEY = 'drc_dashboard_targets_v2';
const CONNECTION_STORAGE_KEY = 'drc_dashboard_connection_v1';

function loadSavedTargets(): TargetsConfig {
  try {
    const raw = localStorage.getItem(TARGETS_STORAGE_KEY);
    if (!raw) return DEFAULT_TARGETS;
    const parsed = JSON.parse(raw) as Partial<TargetsConfig>;
    const result = { ...DEFAULT_TARGETS };
    for (const def of SERVICE_DEFINITIONS) {
      const val = parsed[def.id];
      if (typeof val === 'number' && Number.isFinite(val) && val >= 0) {
        result[def.id] = Math.floor(val);
      }
    }
    return result;
  } catch {
    return DEFAULT_TARGETS;
  }
}

export default function App() {
  const [lang, setLang] = useState<Language>('en');
  const [sidebarExpanded, setSidebarExpanded] = useState(false);
  const [view, setView] = useState<'main' | 'custom'>('main');

  // Connection state
  const [connectionOpen, setConnectionOpen] = useState(false);
  const [connectionSucceeded, setConnectionSucceeded] = useState(false);
  const [sourceType, setSourceType] = useState<ConnectionSourceType>('kobo');
  const [sourceUrl, setSourceUrl] = useState('');
  const [apiToken, setApiToken] = useState('');
  const [autoSyncMinutes, setAutoSyncMinutes] = useState(0);
  const [loadingConnection, setLoadingConnection] = useState(false);
  const [loadProgress, setLoadProgress] = useState<RemoteLoadProgress | null>(null);
  const [connectionStatus, setConnectionStatus] = useState<{
    type: 'success' | 'error' | 'info';
    text: string;
  } | null>(null);

  // Data state (demo loads immediately so page is never empty)
  const [rows, setRows] = useState<BeneficiaryRow[]>(() => generateDemoDataset());
  const [datasetSourceLabel, setDatasetSourceLabel] = useState<string | null>(null);

  // Targets state
  const [targetsOpen, setTargetsOpen] = useState(false);
  const [targets, setTargets] = useState<TargetsConfig>(loadSavedTargets);

  // Filter state
  const [filters, setFilters] = useState<FilterState>(EMPTY_FILTERS);
  const [restrictDateInSharedCopy, setRestrictDateInSharedCopy] = useState(true);

  // Chart UI states
  const [statsEnabled, setStatsEnabled] = useState(true);
  const [chartTypes, setChartTypes] = useState<Record<ChartId, ChartType>>(DEFAULT_CHART_TYPES);
  const [localStats, setLocalStats] = useState<Partial<Record<ChartId, boolean>>>({});
  const [hiddenCharts, setHiddenCharts] = useState<Partial<Record<ChartId, boolean>>>({});

  const connectionPanelRef = useRef<HTMLElement | null>(null);
  const connectionButtonRef = useRef<HTMLButtonElement | null>(null);

  const t = TRANSLATIONS[lang];

  // Sync HTML lang & dir attributes
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  }, [lang]);

  // Persist targets
  useEffect(() => {
    try {
      localStorage.setItem(TARGETS_STORAGE_KEY, JSON.stringify(targets));
    } catch {
      // ignore storage quota errors
    }
  }, [targets]);

  // Connection area auto-hide rule (Section 7.2):
  // After a successful connection/load/import/refresh, hide whole connection area when click or focus moves outside it.
  useEffect(() => {
    if (!connectionOpen || !connectionSucceeded) return;

    const handleOutside = (event: MouseEvent | FocusEvent) => {
      const target = event.target as Node | null;
      if (!target) return;
      if (connectionPanelRef.current?.contains(target)) return;
      if (connectionButtonRef.current?.contains(target)) return;
      setConnectionOpen(false);
    };

    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('focusin', handleOutside);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('focusin', handleOutside);
    };
  }, [connectionOpen, connectionSucceeded]);

  const mapRemoteErrorToText = useCallback(
    (err: unknown): string => {
      if (err instanceof RemoteFetchError) {
        switch (err.code) {
          case 'MISSING_URL':
            return t.errors.missingUrl;
          case 'AUTH':
            return t.errors.koboAuth;
          case 'NOT_FOUND':
            return t.errors.koboNotFound;
          case 'EMPTY':
            return t.errors.emptyDataset;
          case 'PARSE':
            return t.errors.parseFailed;
          default:
            return t.errors.corsOrNetwork;
        }
      }
      return t.errors.corsOrNetwork;
    },
    [t],
  );

  const handleConnectRemote = useCallback(async () => {
    if (!sourceUrl.trim()) {
      setConnectionSucceeded(false);
      setConnectionStatus({ type: 'error', text: t.errors.missingUrl });
      return;
    }

    setLoadingConnection(true);
    setLoadProgress({ stage: 'connecting' });
    setConnectionStatus(null);

    try {
      const loadedRows = await fetchRemoteDataset(sourceUrl, apiToken, sourceType, setLoadProgress);
      setRows(loadedRows);
      setFilters(EMPTY_FILTERS);
      setDatasetSourceLabel(t.connection.sources[sourceType]);
      setConnectionSucceeded(true);
      setConnectionStatus({
        type: 'success',
        text: `${t.connection.statusSuccess} — ${formatWesternNumber(loadedRows.length)} ${t.connection.recordsUnit}.`,
      });
    } catch (err) {
      setConnectionSucceeded(false);
      setConnectionStatus({ type: 'error', text: mapRemoteErrorToText(err) });
    } finally {
      setLoadingConnection(false);
      setLoadProgress(null);
    }
  }, [apiToken, mapRemoteErrorToText, sourceType, sourceUrl, t]);

  const handleTestRemote = useCallback(async () => {
    if (!sourceUrl.trim()) {
      setConnectionSucceeded(false);
      setConnectionStatus({ type: 'error', text: t.errors.missingUrl });
      return;
    }

    setLoadingConnection(true);
    setLoadProgress({ stage: 'connecting' });
    setConnectionStatus(null);

    try {
      const res = await testRemoteConnection(sourceUrl, apiToken, sourceType);
      setConnectionSucceeded(true);
      setConnectionStatus({
        type: 'success',
        text: `${t.connection.statusTestOk} (${res.format}).`,
      });
    } catch (err) {
      setConnectionSucceeded(false);
      setConnectionStatus({ type: 'error', text: mapRemoteErrorToText(err) });
    } finally {
      setLoadingConnection(false);
      setLoadProgress(null);
    }
  }, [apiToken, mapRemoteErrorToText, sourceType, sourceUrl, t]);

  const handleImportLocalFile = useCallback(
    async (file: File) => {
      setLoadingConnection(true);
      setLoadProgress({ stage: 'parsing' });
      setConnectionStatus(null);

      try {
        const loadedRows = await parseLocalFile(file);
        setRows(loadedRows);
        setFilters(EMPTY_FILTERS);
        setDatasetSourceLabel(file.name);
        setConnectionSucceeded(true);
        setConnectionStatus({
          type: 'success',
          text: `${t.connection.statusSuccess} (${file.name}) — ${formatWesternNumber(loadedRows.length)} ${t.connection.recordsUnit}.`,
        });
      } catch (err) {
        setConnectionSucceeded(false);
        setConnectionStatus({ type: 'error', text: mapRemoteErrorToText(err) });
      } finally {
        setLoadingConnection(false);
        setLoadProgress(null);
      }
    },
    [mapRemoteErrorToText, t],
  );

  // Auto-sync timer for active remote connections
  useEffect(() => {
    if (autoSyncMinutes <= 0 || sourceType === 'local' || !sourceUrl.trim() || !connectionSucceeded) {
      return;
    }
    const timer = window.setInterval(() => {
      void handleConnectRemote();
    }, autoSyncMinutes * 60 * 1000);
    return () => window.clearInterval(timer);
  }, [autoSyncMinutes, connectionSucceeded, handleConnectRemote, sourceType, sourceUrl]);

  const handleSaveConnection = () => {
    try {
      const cfg: SavedConnectionConfig = {
        sourceType,
        url: sourceUrl.trim(),
        autoSyncMinutes,
      };
      localStorage.setItem(CONNECTION_STORAGE_KEY, JSON.stringify(cfg));
      setConnectionStatus({ type: 'info', text: t.connection.statusSaved });
    } catch {
      // ignore
    }
  };

  const handleLoadSavedConnection = () => {
    try {
      const raw = localStorage.getItem(CONNECTION_STORAGE_KEY);
      if (!raw) {
        setConnectionStatus({ type: 'info', text: t.connection.statusNoSaved });
        return;
      }
      const cfg = JSON.parse(raw) as SavedConnectionConfig;
      if (cfg.sourceType) setSourceType(cfg.sourceType);
      if (typeof cfg.url === 'string') setSourceUrl(cfg.url);
      if (typeof cfg.autoSyncMinutes === 'number') setAutoSyncMinutes(cfg.autoSyncMinutes);
      setConnectionStatus({ type: 'info', text: t.connection.statusLoaded });
    } catch {
      setConnectionStatus({ type: 'info', text: t.connection.statusNoSaved });
    }
  };

  const handleForgetConnection = () => {
    try {
      localStorage.removeItem(CONNECTION_STORAGE_KEY);
    } catch {
      // ignore
    }
    setSourceUrl('');
    setApiToken('');
    setAutoSyncMinutes(0);
    setConnectionSucceeded(false);
    setConnectionStatus({ type: 'info', text: t.connection.statusForgotten });
  };

  const handleRestoreDemo = () => {
    const demo = generateDemoDataset();
    setRows(demo);
    setFilters(EMPTY_FILTERS);
    setDatasetSourceLabel(null);
    setConnectionSucceeded(true);
    setConnectionStatus({
      type: 'success',
      text: `${t.connection.activeSourceDemo} (${formatWesternNumber(demo.length)} ${t.connection.recordsUnit}).`,
    });
  };

  // Filtered rows & reconciled analytics
  const filteredRows = useMemo(() => applyFilters(rows, filters), [rows, filters]);
  const analytics = useMemo(() => computeAnalytics(filteredRows), [filteredRows]);

  const activeFilterSummary = useMemo(() => {
    const parts: string[] = [];
    if (filters.governorate) parts.push(localizeLabel(filters.governorate, lang));
    if (filters.gender) parts.push(localizeLabel(filters.gender, lang));
    if (filters.category) parts.push(localizeLabel(filters.category, lang));
    if (filters.nationality) parts.push(localizeLabel(filters.nationality, lang));
    if (filters.dateFrom || filters.dateTo) {
      parts.push(`${filters.dateFrom || '...'} → ${filters.dateTo || '...'}`);
    }
    return parts.slice(0, 2).join(' · ');
  }, [filters, lang]);

  const handleChangeFilter = (key: keyof FilterState, value: string) => {
    setFilters((prev) => {
      const next = { ...prev, [key]: value };
      if (key === 'governorate') {
        next.district = '';
        next.site = '';
      } else if (key === 'district') {
        next.site = '';
      }
      return next;
    });
  };

  const handleToggleCrossFilter = (key: keyof FilterState, value: string) => {
    setFilters((prev) => ({
      ...prev,
      [key]: prev[key] === value ? '' : value,
    }));
  };

  const handleRemoveFilter = (key: keyof FilterState) => {
    handleChangeFilter(key, '');
  };

  const handleClearFilters = () => {
    setFilters(EMPTY_FILTERS);
  };

  const handleExportSharedCopy = () => {
    const html = generateSharedHtmlCopy({
      allRows: rows,
      filters,
      targets,
      lang,
      chartTypes,
      statsEnabled,
      restrictDateFilter: restrictDateInSharedCopy,
    });
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = buildSharedCopyFilename();
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const hiddenCount = Object.values(hiddenCharts).filter(Boolean).length;

  const renderChart = (
    id: ChartId,
    title: string,
    icon: string,
    data: ChartDatum[],
    filterKey?: keyof FilterState,
    fullWidth = false,
  ) => {
    if (hiddenCharts[id]) return null;
    return (
      <ChartCard
        key={id}
        chartId={id}
        title={title}
        icon={icon}
        lang={lang}
        data={data}
        chartType={chartTypes[id]}
        onChangeChartType={(nextType) => setChartTypes((prev) => ({ ...prev, [id]: nextType }))}
        globalStatsOn={statsEnabled}
        localStatsOn={localStats[id] !== false}
        onToggleLocalStats={() =>
          setLocalStats((prev) => ({ ...prev, [id]: prev[id] === false }))
        }
        onHideChart={() => setHiddenCharts((prev) => ({ ...prev, [id]: true }))}
        activeFilterValue={filterKey ? filters[filterKey] : undefined}
        onSelectDatum={filterKey ? (val) => handleToggleCrossFilter(filterKey, val) : undefined}
        filterContextSuffix={activeFilterSummary}
        fullWidth={fullWidth}
      />
    );
  };

  const groupedSections: Array<{
    key: string;
    groupTitle: string;
    groupIcon: string;
    mainId: ChartId;
    mainTitle: string;
    mainIcon: string;
    mainFilterKey: keyof FilterState;
    genderId: ChartId;
    genderTitle: string;
    genderIcon: string;
    categoryId: ChartId;
    categoryTitle: string;
    categoryIcon: string;
  }> = [
    {
      key: 'services',
      groupTitle: t.groups.services,
      groupIcon: 'group-services.svg',
      mainId: 'servicesMain',
      mainTitle: t.charts.servicesMain,
      mainIcon: 'group-services.svg',
      mainFilterKey: 'service',
      genderId: 'servicesByGender',
      genderTitle: t.charts.servicesByGender,
      genderIcon: 'chart-services-by-gender.svg',
      categoryId: 'servicesByCategory',
      categoryTitle: t.charts.servicesByCategory,
      categoryIcon: 'chart-services-by-category.svg',
    },
    {
      key: 'risks',
      groupTitle: t.groups.risks,
      groupIcon: 'group-risks.svg',
      mainId: 'risksMain',
      mainTitle: t.charts.risksMain,
      mainIcon: 'group-risks.svg',
      mainFilterKey: 'risk',
      genderId: 'risksByGender',
      genderTitle: t.charts.risksByGender,
      genderIcon: 'chart-risks-by-gender.svg',
      categoryId: 'risksByCategory',
      categoryTitle: t.charts.risksByCategory,
      categoryIcon: 'chart-risks-by-category.svg',
    },
    {
      key: 'motivations',
      groupTitle: t.groups.motivations,
      groupIcon: 'group-motivations.svg',
      mainId: 'motivationsMain',
      mainTitle: t.charts.motivationsMain,
      mainIcon: 'group-motivations.svg',
      mainFilterKey: 'motivation',
      genderId: 'motivationsByGender',
      genderTitle: t.charts.motivationsByGender,
      genderIcon: 'chart-motivations-by-gender.svg',
      categoryId: 'motivationsByCategory',
      categoryTitle: t.charts.motivationsByCategory,
      categoryIcon: 'chart-motivations-by-category.svg',
    },
    {
      key: 'futurePlans',
      groupTitle: t.groups.futurePlans,
      groupIcon: 'group-future-plans.svg',
      mainId: 'futureMain',
      mainTitle: t.charts.futureMain,
      mainIcon: 'group-future-plans.svg',
      mainFilterKey: 'futurePlan',
      genderId: 'futureByGender',
      genderTitle: t.charts.futureByGender,
      genderIcon: 'chart-future-by-gender.svg',
      categoryId: 'futureByCategory',
      categoryTitle: t.charts.futureByCategory,
      categoryIcon: 'chart-future-by-category.svg',
    },
  ];

  return (
    <div className="relative min-h-screen bg-[#F3F4F6] text-[#25252A] overflow-x-hidden">
      {/* Subtle DRC Report World Map Watermark Background */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 flex items-center justify-center overflow-hidden"
      >
        <img
          src={assetUrl('assets/aistudio/_______________________________________________456d09e2.png')}
          alt=""
          className="w-full max-w-[1440px] h-auto object-contain opacity-[0.065] select-none"
        />
      </div>

      <Sidebar
        lang={lang}
        expanded={sidebarExpanded}
        onSetExpanded={setSidebarExpanded}
        connectionOpen={connectionOpen}
        onToggleConnection={() => setConnectionOpen((prev) => !prev)}
        targetsOpen={targetsOpen}
        onToggleTargets={() => setTargetsOpen((prev) => !prev)}
        onToggleLanguage={() => setLang((prev) => (prev === 'en' ? 'ar' : 'en'))}
        statsEnabled={statsEnabled}
        onToggleStatistics={() => setStatsEnabled((prev) => !prev)}
        connectionButtonRef={connectionButtonRef}
        view={view}
        onChangeView={(next) => {
          if (next === 'custom') {
            setConnectionOpen(false);
            setTargetsOpen(false);
          }
          setView(next);
        }}
      />

      {view === 'custom' ? (
        <main
          className={`relative z-10 transition-[padding] duration-200 smooth-ease px-4 sm:px-6 lg:px-7 py-4 sm:py-6 ${
            sidebarExpanded ? 'lg:ps-[258px]' : 'lg:ps-[94px]'
          }`}
        >
          <CustomDashboardPage lang={lang} statsEnabled={statsEnabled} />
        </main>
      ) : (
      <main
        className={`relative z-10 transition-[padding] duration-200 smooth-ease px-4 sm:px-6 lg:px-7 py-4 sm:py-6 space-y-5 ${
          sidebarExpanded ? 'lg:ps-[258px]' : 'lg:ps-[94px]'
        }`}
      >
        {/* 1. HEADER */}
        <header
          style={{
            borderRadius: '22px',
            background: 'linear-gradient(135deg, #7D1828 0%, #9C3346 100%)',
          }}
          className="px-5 sm:px-7 py-5 text-white shadow-lg flex flex-wrap items-center justify-between gap-4"
        >
          <div className="flex items-center gap-4 sm:gap-5 min-w-0">
            <div className="rounded-2xl bg-white/10 px-3 py-2 flex items-center justify-center shrink-0 border border-white/15">
              <img
                src={assetUrl('assets/aistudio/__________________cda7952a.png')}
                alt="Danish Refugee Council (DRC)"
                className="h-10 sm:h-12 w-auto object-contain"
              />
            </div>
            <div className="min-w-0">
              <h1 className="text-lg sm:text-2xl font-extrabold tracking-tight text-balance">
                {t.appTitle}
              </h1>
              <p className="text-xs sm:text-sm text-white/85 mt-0.5">{t.appSubtitle}</p>
            </div>
          </div>

          <div className="text-xs text-white/85 tabular-nums-western">
            {datasetSourceLabel
              ? `${t.connection.activeSourceLive}: ${datasetSourceLabel}`
              : t.connection.activeSourceDemo}{' '}
            · <strong>{formatWesternNumber(rows.length)}</strong> {t.connection.recordsUnit}
          </div>
        </header>

        {/* 2. CONNECTION AREA */}
        {connectionOpen && (
          <ConnectionPanel
            panelRef={connectionPanelRef}
            lang={lang}
            sourceType={sourceType}
            onChangeSourceType={(tp) => {
              setSourceType(tp);
              setConnectionStatus(null);
            }}
            url={sourceUrl}
            onChangeUrl={setSourceUrl}
            token={apiToken}
            onChangeToken={setApiToken}
            autoSyncMinutes={autoSyncMinutes}
            onChangeAutoSync={setAutoSyncMinutes}
            loading={loadingConnection}
            progress={loadProgress}
            statusMessage={connectionStatus}
            activeDatasetLabel={
              datasetSourceLabel
                ? `${t.connection.activeSourceLive}: ${datasetSourceLabel}`
                : t.connection.activeSourceDemo
            }
            rowCount={rows.length}
            onConnect={handleConnectRemote}
            onTest={handleTestRemote}
            onRefresh={handleConnectRemote}
            onImportFile={handleImportLocalFile}
            onSaveConnection={handleSaveConnection}
            onLoadSavedConnection={handleLoadSavedConnection}
            onForgetConnection={handleForgetConnection}
            onRestoreDemo={handleRestoreDemo}
            onHide={() => setConnectionOpen(false)}
          />
        )}

        {/* 3. DATE FILTER, MAIN FILTERS, CLEAR FILTERS, EXPORT SHARED COPY & CHECKBOX */}
        <FilterBar
          lang={lang}
          allRows={rows}
          filters={filters}
          onChangeFilter={handleChangeFilter}
          onRemoveFilter={handleRemoveFilter}
          onClearFilters={handleClearFilters}
          onExportSharedCopy={handleExportSharedCopy}
          restrictDateInSharedCopy={restrictDateInSharedCopy}
          onToggleRestrictDate={setRestrictDateInSharedCopy}
        />

        {/* 4. PROGRESS AGAINST TARGETS (3 per row, NO meal vouchers target) */}
        <TargetsSection lang={lang} kpis={analytics.kpis} targets={targets} />

        {/* 5. KPI ROW (EXACTLY 6 CARDS IN ONE ROW) */}
        <KpiRow
          lang={lang}
          kpis={analytics.kpis}
          activeCategory={filters.category}
          onSelectCategory={(cat) => handleToggleCrossFilter('category', cat)}
        />

        {/* Restore hidden charts pill if user hid any chart */}
        {hiddenCount > 0 && (
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setHiddenCharts({})}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-[#D7B2B9] text-xs font-semibold text-[#7D1828] hover:bg-[#F3F4F6] transition-colors tabular-nums-western"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>
                {t.charts.showHiddenCharts} ({formatWesternNumber(hiddenCount)}) — {t.charts.restoreAll}
              </span>
            </button>
          </div>
        )}

        {/* 6A. GENERAL CHARTS (6 charts) */}
        <section aria-label={t.groups.generalTitle} className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {renderChart('countByDay', t.charts.countByDay, 'chart-count-by-day.svg', analytics.charts.countByDay)}
          {renderChart(
            'countByCategory',
            t.charts.countByCategory,
            'chart-count-by-category.svg',
            analytics.charts.countByCategory,
            'category',
          )}
          {renderChart(
            'countByGender',
            t.charts.countByGender,
            'chart-count-by-gender.svg',
            analytics.charts.countByGender,
            'gender',
          )}
          {renderChart(
            'countByAgeGroup',
            t.charts.countByAgeGroup,
            'chart-count-by-age-group.svg',
            analytics.charts.countByAgeGroup,
            'ageGroup',
          )}
          {renderChart(
            'countByNationality',
            t.charts.countByNationality,
            'chart-count-by-nationality.svg',
            analytics.charts.countByNationality,
            'nationality',
          )}
          {renderChart(
            'countByEmployee',
            t.charts.countByEmployee,
            'chart-count-by-employee.svg',
            analytics.charts.countByEmployee,
            'employee',
          )}
        </section>

        {/* 6B. GROUPED FRAMED SECTIONS: Services, Risks, Motivations, Future Plans */}
        <div className="space-y-6">
          {groupedSections.map((grp) => (
            <div key={grp.key} className="space-y-2.5">
              {/* Active filter chips bar above each group ONLY when any filter is active */}
              <ActiveChipsBar
                lang={lang}
                filters={filters}
                onRemoveFilter={handleRemoveFilter}
                onClearAll={handleClearFilters}
              />

              <section
                aria-label={grp.groupTitle}
                className="rounded-[22px] border border-[#D7B2B9] bg-white/55 p-4 sm:p-5 space-y-4"
              >
                {/* Pill group title */}
                <div className="flex items-center justify-start">
                  <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#7D1828] text-white text-xs sm:text-sm font-bold shadow-xs">
                    <IconAsset
                      name={grp.groupIcon}
                      alt=""
                      className="w-4 h-4 brightness-0 invert"
                    />
                    <span>{grp.groupTitle}</span>
                  </span>
                </div>

                {/* Top full-width main chart */}
                <div>
                  {renderChart(
                    grp.mainId,
                    grp.mainTitle,
                    grp.mainIcon,
                    analytics.charts[grp.mainId],
                    grp.mainFilterKey,
                    true,
                  )}
                </div>

                {/* Bottom 2 columns: Gender | Category */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {renderChart(
                    grp.genderId,
                    grp.genderTitle,
                    grp.genderIcon,
                    analytics.charts[grp.genderId],
                    'gender',
                  )}
                  {renderChart(
                    grp.categoryId,
                    grp.categoryTitle,
                    grp.categoryIcon,
                    analytics.charts[grp.categoryId],
                    'category',
                  )}
                </div>
              </section>
            </div>
          ))}
        </div>

        {/* FOOTER PROTECTION & CONFIDENTIALITY NOTICE */}
        <footer className="chart-surface rounded-2xl px-5 sm:px-7 py-5 text-center space-y-2">
          <div className="text-xs sm:text-sm font-bold text-[#7D1828]">{t.footer.title}</div>
          <p className="text-xs text-[#5D5A60] leading-relaxed max-w-4xl mx-auto">
            {t.footer.body}
          </p>
          <div className="pt-2 border-t border-[#E5D8DC]/75 text-xs font-semibold text-[#25252A] tabular-nums-western">
            {t.footer.attribution}
          </div>
        </footer>
      </main>
      )}

      {/* Targets edit drawer */}
      <TargetsDrawer
        open={targetsOpen}
        lang={lang}
        targets={targets}
        onSave={setTargets}
        onClose={() => setTargetsOpen(false)}
      />
    </div>
  );
}
