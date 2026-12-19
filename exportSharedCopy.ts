import {
  MOTIVATION_DEFINITIONS,
  RISK_DEFINITIONS,
  SERVICE_DEFINITIONS,
} from '../data/dataDictionary';
import { TRANSLATIONS } from '../i18n/translations';
import type {
  BeneficiaryRow,
  ChartId,
  ChartType,
  FilterState,
  Language,
  TargetsConfig,
} from '../types/dashboard';

export interface SharedCopyPayloadOptions {
  allRows: BeneficiaryRow[];
  filters: FilterState;
  targets: TargetsConfig;
  lang: Language;
  chartTypes: Record<ChartId, ChartType>;
  statsEnabled: boolean;
  restrictDateFilter: boolean;
}

function safeJsonForScript(data: unknown): string {
  return JSON.stringify(data)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

export function buildSharedCopyFilename(): string {
  const now = new Date();
  const yyyy = String(now.getFullYear());
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  const hh = String(now.getHours()).padStart(2, '0');
  const min = String(now.getMinutes()).padStart(2, '0');
  return `drc_protection_dashboard_copy_${yyyy}${mm}${dd}_${hh}${min}.html`;
}

export function generateSharedHtmlCopy(opts: SharedCopyPayloadOptions): string {
  const { allRows, filters, targets, lang, chartTypes, statsEnabled, restrictDateFilter } = opts;

  // Include ONLY exported date period rows
  const periodSource = allRows.filter((r) => {
    if (filters.dateFrom && r.date < filters.dateFrom) return false;
    if (filters.dateTo && r.date > filters.dateTo) return false;
    return true;
  });

  // Section 12.13: Anonymise employee_name to Employee 01, Employee 02 in sorted order
  const uniqueEmployees = Array.from(
    new Set(periodSource.map((r) => r.employee).filter((e) => e && e !== 'Unknown')),
  ).sort((a, b) => a.localeCompare(b));

  const employeeAnonMap = new Map<string, string>();
  uniqueEmployees.forEach((emp, idx) => {
    employeeAnonMap.set(emp, `Employee ${String(idx + 1).padStart(2, '0')}`);
  });

  const periodRows = periodSource.map((r) => ({
    date: r.date,
    governorate: r.governorate,
    district: r.district,
    site: r.site,
    employee: employeeAnonMap.get(r.employee) || 'Unknown',
    nationality: r.nationality,
    category: r.category,
    gender: r.gender,
    ageGroup: r.ageGroup,
    voucherUsed: r.voucherUsed,
    svc: r.svc,
    risk: r.risk,
    mot: r.mot,
    futureIntention: r.futureIntention,
  }));

  const normalizedInitialFilters: FilterState = {
    ...filters,
    employee: filters.employee ? employeeAnonMap.get(filters.employee) || filters.employee : '',
  };

  const payload = {
    rows: periodRows,
    initialFilters: normalizedInitialFilters,
    targets,
    lang,
    chartTypes,
    statsEnabled,
    restrictDateFilter,
  };

  const sharedTranslations = {
    en: {
      appTitle: TRANSLATIONS.en.appTitle,
      appSubtitle: TRANSLATIONS.en.appSubtitle,
      sidebar: {
        language: TRANSLATIONS.en.sidebar.language,
        statistics: TRANSLATIONS.en.sidebar.statistics,
      },
      filters: {
        dateFrom: TRANSLATIONS.en.filters.dateFrom,
        dateTo: TRANSLATIONS.en.filters.dateTo,
        governorate: TRANSLATIONS.en.filters.governorate,
        district: TRANSLATIONS.en.filters.district,
        site: TRANSLATIONS.en.filters.site,
        employee: TRANSLATIONS.en.filters.employee,
        nationality: TRANSLATIONS.en.filters.nationality,
        category: TRANSLATIONS.en.filters.category,
        gender: TRANSLATIONS.en.filters.gender,
        ageGroup: TRANSLATIONS.en.filters.ageGroup,
        all: TRANSLATIONS.en.filters.all,
        clearFilters: TRANSLATIONS.en.filters.clearFilters,
        clearAllFilters: TRANSLATIONS.en.filters.clearAllFilters,
        activeFilters: TRANSLATIONS.en.filters.activeFilters,
        filterLabels: TRANSLATIONS.en.filters.filterLabels,
        dateLockedNotice: TRANSLATIONS.en.filters.dateLockedNotice,
      },
      targets: TRANSLATIONS.en.targets,
      kpis: TRANSLATIONS.en.kpis,
      groups: TRANSLATIONS.en.groups,
      charts: TRANSLATIONS.en.charts,
      footer: TRANSLATIONS.en.footer,
    },
    ar: {
      appTitle: TRANSLATIONS.ar.appTitle,
      appSubtitle: TRANSLATIONS.ar.appSubtitle,
      sidebar: {
        language: TRANSLATIONS.ar.sidebar.language,
        statistics: TRANSLATIONS.ar.sidebar.statistics,
      },
      filters: {
        dateFrom: TRANSLATIONS.ar.filters.dateFrom,
        dateTo: TRANSLATIONS.ar.filters.dateTo,
        governorate: TRANSLATIONS.ar.filters.governorate,
        district: TRANSLATIONS.ar.filters.district,
        site: TRANSLATIONS.ar.filters.site,
        employee: TRANSLATIONS.ar.filters.employee,
        nationality: TRANSLATIONS.ar.filters.nationality,
        category: TRANSLATIONS.ar.filters.category,
        gender: TRANSLATIONS.ar.filters.gender,
        ageGroup: TRANSLATIONS.ar.filters.ageGroup,
        all: TRANSLATIONS.ar.filters.all,
        clearFilters: TRANSLATIONS.ar.filters.clearFilters,
        clearAllFilters: TRANSLATIONS.ar.filters.clearAllFilters,
        activeFilters: TRANSLATIONS.ar.filters.activeFilters,
        filterLabels: TRANSLATIONS.ar.filters.filterLabels,
        dateLockedNotice: TRANSLATIONS.ar.filters.dateLockedNotice,
      },
      targets: TRANSLATIONS.ar.targets,
      kpis: TRANSLATIONS.ar.kpis,
      groups: TRANSLATIONS.ar.groups,
      charts: TRANSLATIONS.ar.charts,
      footer: TRANSLATIONS.ar.footer,
    },
  };

  const dictJson = safeJsonForScript({
    services: SERVICE_DEFINITIONS,
    risks: RISK_DEFINITIONS,
    motivations: MOTIVATION_DEFINITIONS,
  });
  const tJson = safeJsonForScript(sharedTranslations);
  const payloadJson = safeJsonForScript(payload);

  return `<!doctype html>
<html lang="${lang}" dir="${lang === 'ar' ? 'rtl' : 'ltr'}">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>DRC | Protection &amp; Mixed Migration Dashboard</title>
<style>
  :root {
    --primary: #7D1828;
    --secondary: #9C3346;
    --tint1: #C77B89;
    --tint2: #A14C5C;
    --dark: #5D5A60;
    --neutral: #B9BBC1;
    --light1: #D7B2B9;
    --light2: #E5D8DC;
    --blue: #3599B8;
    --teal: #4AC5BB;
    --gold: #F4D25A;
    --coral: #FB8281;
    --bg: #F3F4F6;
    --ink: #25252A;
  }
  * { box-sizing: border-box; }
  body {
    margin: 0;
    background: var(--bg);
    color: var(--ink);
    font-family: system-ui, -apple-system, 'Segoe UI', Roboto, Arial, sans-serif;
    line-height: 1.5;
  }
  .tnum { font-variant-numeric: tabular-nums; font-feature-settings: "tnum" 1, "lnum" 1; }
  .layout { display: flex; min-height: 100vh; }
  .sidebar {
    position: fixed; top: 0; bottom: 0; inset-inline-start: 0; width: 68px; z-index: 40;
    background: linear-gradient(180deg, #7D1828 0%, #4A0E18 55%, #2A0810 100%);
    color: #fff; padding: 12px 10px; display: flex; flex-direction: column; justify-content: space-between;
    transition: width 200ms cubic-bezier(0.16, 1, 0.3, 1); overflow: hidden; box-shadow: 4px 0 20px rgba(0,0,0,0.12);
  }
  .sidebar.expanded { width: 224px; }
  .main {
    flex: 1; width: 100%; padding: 16px 20px 32px;
    padding-inline-start: 88px; transition: padding-inline-start 200ms cubic-bezier(0.16, 1, 0.3, 1);
  }
  .main.shifted { padding-inline-start: 244px; }
  @media (max-width: 960px) {
    .sidebar { position: sticky; top: 0; width: 100% !important; height: auto; flex-direction: row; padding: 8px 14px; }
    .main, .main.shifted { padding: 14px; padding-inline-start: 14px; }
    .layout { flex-direction: column; }
  }
  .sb-btn {
    width: 100%; border: 0; background: transparent; color: #fff; cursor: pointer;
    display: flex; align-items: center; gap: 10px; padding: 10px 11px; border-radius: 12px;
    font-size: 13px; font-weight: 600; white-space: nowrap;
  }
  .sb-btn:hover, .sb-btn.active { background: rgba(255,255,255,0.18); }
  .header {
    border-radius: 22px; padding: 20px 26px; color: #fff;
    background: linear-gradient(135deg, #7D1828 0%, #9C3346 100%);
    box-shadow: 0 12px 28px -10px rgba(125,24,40,0.45);
    display: flex; align-items: center; gap: 16px; margin-bottom: 16px;
  }
  .header h1 { margin: 0; font-size: 20px; font-weight: 800; }
  .header p { margin: 4px 0 0; font-size: 13px; opacity: 0.9; }
  .card {
    background: #fff; border: 1px solid rgba(229,216,220,0.9);
    border-radius: 18px; padding: 16px 18px; box-shadow: 0 6px 20px -8px rgba(37,37,42,0.07);
    margin-bottom: 16px;
  }
  .filters-grid {
    display: grid; grid-template-columns: repeat(auto-fit, minmax(135px, 1fr)); gap: 10px;
  }
  .field label { display: block; font-size: 11px; font-weight: 700; color: var(--dark); margin-bottom: 4px; }
  .field select, .field input {
    width: 100%; padding: 7px 10px; border-radius: 10px; border: 1px solid var(--light1);
    font-size: 12px; background: #fff; color: var(--ink);
  }
  .field input:disabled { background: #F3F4F6; color: #5D5A60; cursor: not-allowed; opacity: 0.75; }
  .btn-outline {
    display: inline-flex; align-items: center; gap: 6px; padding: 7px 14px; border-radius: 10px;
    border: 1px solid var(--light1); background: #fff; color: var(--primary); font-size: 12px;
    font-weight: 700; cursor: pointer;
  }
  .btn-outline:hover { background: var(--bg); }
  .chips { display: flex; flex-wrap: wrap; align-items: center; justify-content: flex-start; gap: 8px; margin-top: 10px; }
  .chip {
    display: inline-flex; align-items: center; gap: 6px; padding: 4px 10px; border-radius: 999px;
    background: rgba(229,216,220,0.75); border: 1px solid rgba(199,123,137,0.65);
    color: var(--primary); font-size: 12px; font-weight: 600; cursor: pointer;
  }
  .targets-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; }
  @media (max-width: 900px) { .targets-grid { grid-template-columns: 1fr; } }
  .target-item {
    display: flex; flex-direction: column; align-items: center; text-align: center;
    padding: 14px; border-radius: 14px; background: rgba(243,244,246,0.75); border: 1px solid var(--light2);
  }
  .kpi-row { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 12px; margin-bottom: 16px; }
  @media (max-width: 1180px) { .kpi-row { grid-template-columns: repeat(3, minmax(0, 1fr)); } }
  @media (max-width: 640px) { .kpi-row { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
  .kpi-card {
    background: linear-gradient(145deg, rgba(255,255,255,0.96), rgba(255,255,255,0.82));
    border: 1px solid rgba(215,178,185,0.65); border-radius: 16px; padding: 14px 16px;
    box-shadow: 0 8px 22px -10px rgba(125,24,40,0.12);
  }
  .kpi-title { font-size: 12px; font-weight: 700; color: var(--dark); }
  .kpi-val { font-size: 26px; font-weight: 800; margin-top: 8px; }
  .charts-2col { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; margin-bottom: 18px; }
  @media (max-width: 900px) { .charts-2col { grid-template-columns: 1fr; } }
  .group-frame {
    position: relative; border: 1.5px solid var(--light1); border-radius: 20px;
    padding: 22px 16px 16px; margin-top: 20px; margin-bottom: 20px; background: rgba(255,255,255,0.45);
  }
  .group-pill {
    display: inline-flex; align-items: center; gap: 8px; padding: 5px 16px; border-radius: 999px;
    background: var(--primary); color: #fff; font-size: 13px; font-weight: 700;
    margin-bottom: 12px;
  }
  .chart-card {
    background: #fff; border: 1px solid rgba(229,216,220,0.9); border-radius: 16px;
    padding: 14px 16px; box-shadow: 0 6px 18px -8px rgba(37,37,42,0.06);
  }
  .chart-head {
    display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between;
    gap: 8px; padding-bottom: 10px; border-bottom: 1px solid rgba(229,216,220,0.7); margin-bottom: 10px;
  }
  .chart-title { font-size: 14px; font-weight: 700; margin: 0; }
  .type-tabs { display: inline-flex; background: var(--bg); padding: 2px; border-radius: 8px; gap: 2px; }
  .type-btn {
    border: 0; background: transparent; padding: 4px 8px; border-radius: 6px; font-size: 11px;
    font-weight: 600; color: var(--dark); cursor: pointer;
  }
  .type-btn.active { background: #fff; color: var(--primary); box-shadow: 0 1px 2px rgba(0,0,0,0.08); }
  .bar-row { width: 100%; border: 0; background: transparent; text-align: start; cursor: pointer; padding: 4px 6px; border-radius: 8px; }
  .bar-row:hover { background: var(--bg); }
  .bar-row.active { background: rgba(229,216,220,0.6); outline: 1px solid var(--primary); }
  .bar-track { height: 9px; border-radius: 999px; background: var(--bg); overflow: hidden; margin-top: 4px; }
  .bar-fill { height: 100%; border-radius: 999px; }
  table.stats { width: 100%; border-collapse: collapse; font-size: 12px; margin-top: 10px; }
  table.stats th, table.stats td { padding: 5px 6px; border-bottom: 1px solid #F3F4F6; }
  table.stats th { color: var(--dark); font-size: 11px; text-align: start; border-bottom-color: var(--light2); }
  .footer {
    margin-top: 24px; padding: 14px 18px; border-radius: 14px; background: #fff;
    border: 1px solid var(--light2); font-size: 12px; color: var(--dark); text-align: center;
  }
</style>
</head>
<body>
<div class="layout">
  <aside id="sidebar" class="sidebar" aria-label="Controls">
    <div style="display:flex;flex-direction:column;gap:6px;">
      <button id="sb-expand" class="sb-btn" type="button" onclick="toggleSidebar()">
        <svg width="22" height="22" viewBox="0 0 48 48" fill="none"><rect width="48" height="48" rx="12" fill="#7D1828"/><path d="M24 8L37 13.5V23.5C37 31.8 31.4 38.9 24 41C16.6 38.9 11 31.8 11 23.5V13.5L24 8Z" stroke="#fff" stroke-width="3"/><circle cx="24" cy="21" r="4.5" stroke="#F4D25A" stroke-width="2.5"/></svg>
        <span class="sb-label" style="display:none;">DRC Analytics</span>
      </button>
      <button id="sb-lang" class="sb-btn" type="button" onclick="toggleLang()">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M3.6 9h16.8M3.6 15h16.8M12 3a13.5 13.5 0 0 0 0 18M12 3a13.5 13.5 0 0 1 0 18"/></svg>
        <span class="sb-label" style="display:none;" id="sb-lang-text"></span>
      </button>
      <button id="sb-stats" class="sb-btn active" type="button" onclick="toggleGlobalStats()">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M9 10v10M15 10v10"/></svg>
        <span class="sb-label" style="display:none;" id="sb-stats-text"></span>
      </button>
    </div>
    <div style="font-size:11px;opacity:.7;text-align:center;" class="sb-label-mini">DRC</div>
  </aside>

  <main id="main" class="main">
    <header class="header">
      <svg width="44" height="44" viewBox="0 0 48 48" fill="none" style="flex-shrink:0;"><rect width="48" height="48" rx="12" fill="rgba(255,255,255,0.14)"/><path d="M24 8L37 13.5V23.5C37 31.8 31.4 38.9 24 41C16.6 38.9 11 31.8 11 23.5V13.5L24 8Z" stroke="#fff" stroke-width="2.5"/><circle cx="24" cy="21" r="4.5" stroke="#F4D25A" stroke-width="2.4"/><path d="M16.5 32.5C18.2 28.8 20.9 27 24 27C27.1 27 29.8 28.8 31.5 32.5" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/></svg>
      <div>
        <h1 id="hdr-title"></h1>
        <p id="hdr-subtitle"></p>
      </div>
    </header>

    <section class="card" id="filters-section"></section>
    <section class="card" id="targets-section"></section>
    <section class="kpi-row" id="kpi-section"></section>
    <section id="general-charts"></section>
    <section id="grouped-sections"></section>
    <footer class="footer" id="footer-box"></footer>
  </main>
</div>

<script>
const DICT = ${dictJson};
const T = ${tJson};
const PAYLOAD = ${payloadJson};
const ALL_ROWS = PAYLOAD.rows || [];
let state = {
  lang: PAYLOAD.lang || 'en',
  filters: Object.assign({}, PAYLOAD.initialFilters || {}),
  chartTypes: Object.assign({}, PAYLOAD.chartTypes || {}),
  statsEnabled: PAYLOAD.statsEnabled !== false,
  localStats: {},
  hiddenCharts: {},
  sidebarExpanded: false
};
const PALETTE = ['#7D1828','#3599B8','#4AC5BB','#9C3346','#F4D25A','#FB8281','#A14C5C','#5D5A60','#C77B89'];
const GENDER_COLORS = { Male: '#3599B8', Female: '#9C3346' };
const CATEGORY_COLORS = { Man: '#7D1828', Woman: '#9C3346', Boy: '#3599B8', Girl: '#FB8281' };
const AR_MAP = {
  Male:'ذكر', Female:'أنثى', Man:'رجل', Woman:'امرأة', Boy:'ولد', Girl:'فتاة', Unknown:'غير معروف',
  'KSA (Saudi Arabia)':'السعودية', 'Stay in Yemen':'البقاء في اليمن', 'Voluntary Return':'العودة الطوعية',
  'Seek Asylum in Yemen':'طلب اللجوء في اليمن', Oman:'عُمان', "I haven't decided yet":'لم أقرر بعد',
  Ethiopian:'إثيوبي', Somali:'صومالي', Yemeni:'يمني', Eritrean:'إريتري', Sudanese:'سوداني', 'South Sudanese':'جنوب سوداني',
  Aden:'عدن', Lahj:'لحج', Marib:'مأرب'
};
const SVC_MAP = new Map(DICT.services.map(s=>[s.id, s]));
const RSK_MAP = new Map(DICT.risks.map(r=>[r.id, r]));
const MOT_MAP = new Map(DICT.motivations.map(m=>[m.id, m]));
function loc(v){
  if(!v) return '';
  if(SVC_MAP.has(v)) return SVC_MAP.get(v)[state.lang];
  if(RSK_MAP.has(v)) return RSK_MAP.get(v)[state.lang];
  if(MOT_MAP.has(v)) return MOT_MAP.get(v)[state.lang];
  if(v.startsWith('w_m_')) return v.replace(/^w_m_/,'').replace(/_/g,' ').replace(/\\b\\w/g, c=>c.toUpperCase());
  return state.lang === 'ar' ? (AR_MAP[v] || v) : v;
}
function fmtN(n){ return new Intl.NumberFormat('en-US', {maximumFractionDigits:0}).format(Math.round(n)); }
function fmtP(n){ return new Intl.NumberFormat('en-US', {minimumFractionDigits:1, maximumFractionDigits:1}).format(n) + '%'; }
function esc(s){ return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }

function toggleSidebar(){
  state.sidebarExpanded = !state.sidebarExpanded;
  const sb = document.getElementById('sidebar');
  const mn = document.getElementById('main');
  sb.classList.toggle('expanded', state.sidebarExpanded);
  mn.classList.toggle('shifted', state.sidebarExpanded);
  document.querySelectorAll('.sb-label').forEach(el => { el.style.display = state.sidebarExpanded ? 'inline' : 'none'; });
}
document.getElementById('sidebar').addEventListener('mouseleave', () => {
  if(state.sidebarExpanded) toggleSidebar();
});
function toggleLang(){
  state.lang = state.lang === 'en' ? 'ar' : 'en';
  document.documentElement.lang = state.lang;
  document.documentElement.dir = state.lang === 'ar' ? 'rtl' : 'ltr';
  render();
}
function toggleGlobalStats(){
  state.statsEnabled = !state.statsEnabled;
  document.getElementById('sb-stats').classList.toggle('active', state.statsEnabled);
  render();
}
function setFilter(k, v){
  state.filters[k] = v;
  if(k === 'governorate'){ state.filters.district = ''; state.filters.site = ''; }
  if(k === 'district'){ state.filters.site = ''; }
  render();
}
function toggleCrossFilter(k, v){
  state.filters[k] = state.filters[k] === v ? '' : v;
  render();
}
function clearAllFilters(){
  const df = PAYLOAD.restrictDateFilter ? state.filters.dateFrom : '';
  const dt = PAYLOAD.restrictDateFilter ? state.filters.dateTo : '';
  state.filters = {
    dateFrom: df, dateTo: dt, governorate:'', district:'', site:'', employee:'',
    nationality:'', category:'', gender:'', ageGroup:'', service:'', risk:'', motivation:'', futurePlan:''
  };
  render();
}
function setChartType(id, type){ state.chartTypes[id] = type; render(); }
function toggleLocalStats(id){ state.localStats[id] = state.localStats[id] === false ? true : false; render(); }
function hideChart(id){ state.hiddenCharts[id] = true; render(); }
function restoreHiddenCharts(){ state.hiddenCharts = {}; render(); }

function getFilteredRows(){
  const f = state.filters;
  return ALL_ROWS.filter(r => {
    if(f.dateFrom && r.date < f.dateFrom) return false;
    if(f.dateTo && r.date > f.dateTo) return false;
    if(f.governorate && r.governorate !== f.governorate) return false;
    if(f.district && r.district !== f.district) return false;
    if(f.site && r.site !== f.site) return false;
    if(f.employee && r.employee !== f.employee) return false;
    if(f.nationality && r.nationality !== f.nationality) return false;
    if(f.category && r.category !== f.category) return false;
    if(f.gender && r.gender !== f.gender) return false;
    if(f.ageGroup && r.ageGroup !== f.ageGroup) return false;
    if(f.service && !(r.svc && r.svc[f.service] === 1)) return false;
    if(f.risk && !(r.risk && r.risk[f.risk] === 1)) return false;
    if(f.motivation && !(r.mot && r.mot[f.motivation] === 1)) return false;
    if(f.futurePlan && r.futureIntention !== f.futurePlan) return false;
    return true;
  });
}

function toSorted(map, chrono){
  const total = Array.from(map.values()).reduce((a,b)=>a+b, 0);
  const arr = Array.from(map.entries()).sort((a,b)=> chrono ? a[0].localeCompare(b[0]) : (b[1] - a[1] || a[0].localeCompare(b[0])));
  return arr.map(([key, count], i) => ({ key, label: key, count, percent: total ? (count/total)*100 : 0, color: PALETTE[i % PALETTE.length] }));
}
function buildGender(rows){
  let m = 0, f = 0;
  rows.forEach(r => { if(r.gender==='Male') m++; else if(r.gender==='Female') f++; });
  const tot = m + f;
  return [{key:'Male',count:m},{key:'Female',count:f}].sort((a,b)=>b.count-a.count).map(x=>({
    key: x.key, label: x.key, count: x.count, percent: tot ? (x.count/tot)*100 : 0, color: GENDER_COLORS[x.key]
  }));
}
function buildCategory(rows){
  const c = { Man:0, Woman:0, Boy:0, Girl:0 };
  rows.forEach(r => { if(c[r.category] !== undefined) c[r.category]++; });
  const tot = c.Man + c.Woman + c.Boy + c.Girl;
  return ['Man','Woman','Boy','Girl'].sort((a,b)=>c[b]-c[a]).map(k=>({
    key: k, label: k, count: c[k], percent: tot ? (c[k]/tot)*100 : 0, color: CATEGORY_COLORS[k]
  }));
}

function chipsHtml(t){
  const keys = ['dateFrom','dateTo','governorate','district','site','employee','nationality','category','gender','ageGroup','service','risk','motivation','futurePlan'];
  const active = keys.filter(k => state.filters[k]);
  if(!active.length) return '';
  return '<div class="chips"><span style="font-size:12px;font-weight:700;color:var(--dark)">'+esc(t.filters.activeFilters)+':</span>' +
    active.map(k => '<button class="chip" type="button" onclick="setFilter(\\''+k+'\\',\\'\\')"><span>'+esc(t.filters.filterLabels[k])+':</span><strong>'+esc((k==='dateFrom'||k==='dateTo')?state.filters[k]:loc(state.filters[k]))+'</strong> ×</button>').join('') +
    '<button class="btn-outline" type="button" onclick="clearAllFilters()">'+esc(t.filters.clearAllFilters)+'</button></div>';
}

function renderChartCard(id, title, data, filterKey, t){
  if(state.hiddenCharts[id]) return '';
  const type = state.chartTypes[id] || 'bar';
  const showStats = state.statsEnabled && state.localStats[id] !== false;
  const total = data.reduce((s,d)=>s+d.count, 0);
  const max = data.reduce((m,d)=>Math.max(m,d.count), 0) || 1;
  const activeVal = filterKey ? state.filters[filterKey] : '';
  const disp = d => {
    if(id==='countByDay'||id==='countByEmployee') return d.label;
    if(id==='countByAgeGroup') return d.label==='Unknown'?loc('Unknown'):d.label;
    return loc(d.label);
  };
  CHART_CACHE[id] = { title, data, disp };

  let viz = '';
  if(!data.length || !total){
    viz = '<div style="height:240px;display:flex;align-items:center;justify-content:center;font-size:12px;color:var(--dark)">'+esc(t.charts.noData)+'</div>';
  } else if(type === 'bar'){
    viz = '<div style="height:240px;overflow-y:auto;display:flex;flex-direction:column;justify-content:center;gap:6px;">' +
      data.map(d => {
        const w = Math.max(2, (d.count/max)*100);
        const cls = activeVal === d.key ? 'bar-row active' : 'bar-row';
        return '<button type="button" class="'+cls+'" onclick="'+(filterKey?'toggleCrossFilter(\\''+filterKey+'\\',\\''+esc(d.key).replace(/'/g,"\\\\'")+'\\')':'')+'">' +
          '<div style="display:flex;justify-content:space-between;font-size:12px;"><span style="font-weight:600">'+esc(disp(d))+'</span><span class="tnum"><strong>'+fmtN(d.count)+'</strong> ('+fmtP(d.percent)+')</span></div>' +
          '<div class="bar-track"><div class="bar-fill" style="width:'+w+'%;background:'+d.color+'"></div></div></button>';
      }).join('') + '</div>';
  } else if(type === 'column'){
    const svgW = 540, svgH = 240, padL = 40, padR = 12, padT = 24, padB = 46;
    const plotW = svgW - padL - padR, plotH = svgH - padT - padB;
    const slot = plotW / Math.max(1, data.length), barW = Math.min(52, Math.max(14, slot * 0.6));
    viz = '<svg viewBox="0 0 '+svgW+' '+svgH+'" style="width:100%;height:240px;">' +
      [0,0.5,1].map(r=>{ const y = padT + plotH*(1-r); return '<line x1="'+padL+'" x2="'+(svgW-padR)+'" y1="'+y+'" y2="'+y+'" stroke="#E5D8DC" stroke-dasharray="3 3"/><text x="'+(padL-6)+'" y="'+(y+3)+'" text-anchor="end" font-size="10" fill="#5D5A60">'+fmtN(max*r)+'</text>'; }).join('') +
      data.map((d,i)=>{
        const bh = Math.max(3,(d.count/max)*plotH), x = padL + i*slot + (slot-barW)/2, y = padT + plotH - bh;
        const lbl = disp(d); const sl = lbl.length > 14 ? lbl.slice(0,13)+'…' : lbl;
        return '<g style="cursor:pointer" onclick="'+(filterKey?'toggleCrossFilter(\\''+filterKey+'\\',\\''+esc(d.key).replace(/'/g,"\\\\'")+'\\')':'')+'">' +
          '<rect x="'+x+'" y="'+y+'" width="'+barW+'" height="'+bh+'" rx="5" fill="'+d.color+'"/>' +
          (data.length<=8?'<text x="'+(x+barW/2)+'" y="'+Math.max(12,y-5)+'" text-anchor="middle" font-size="10" font-weight="700" fill="#25252A">'+fmtN(d.count)+' ('+fmtP(d.percent)+')</text>':'') +
          '<text x="'+(x+barW/2)+'" y="'+(svgH-padB+16)+'" text-anchor="middle" font-size="10" fill="#25252A">'+esc(sl)+'</text></g>';
      }).join('') + '</svg>';
  } else if(type === 'line'){
    const svgW = 540, svgH = 240, padL = 40, padR = 16, padT = 20, padB = 42;
    const plotW = svgW - padL - padR, plotH = svgH - padT - padB;
    const pts = data.map((d,i)=>({ x: data.length===1 ? padL+plotW/2 : padL+(i/(data.length-1))*plotW, y: padT+plotH-(d.count/max)*plotH, d }));
    const path = pts.map((p,i)=>(i===0?'M':'L')+' '+p.x+' '+p.y).join(' ');
    viz = '<svg viewBox="0 0 '+svgW+' '+svgH+'" style="width:100%;height:240px;">' +
      (pts.length>1 ? '<path d="'+path+'" fill="none" stroke="#7D1828" stroke-width="2.5"/>' : '') +
      pts.map((p,i)=>'<circle cx="'+p.x+'" cy="'+p.y+'" r="4" fill="#7D1828" stroke="#fff" stroke-width="2"/>'+(i%Math.max(1,Math.ceil(pts.length/6))===0?'<text x="'+p.x+'" y="'+(svgH-padB+16)+'" text-anchor="middle" font-size="10" fill="#5D5A60">'+esc(disp(p.d))+'</text>':'')).join('') +
      '</svg>';
  } else {
    const r = 56, cx = 80, cy = 80, circ = 2*Math.PI*r;
    let acc = 0;
    viz = '<div style="display:flex;align-items:center;justify-content:center;gap:16px;min-height:240px;flex-wrap:wrap;">' +
      '<svg width="160" height="160" viewBox="0 0 160 160" style="transform:rotate(-90deg)">' +
      data.map(d=>{ const ratio=total?d.count/total:0; const dash=ratio*circ; const off=-acc*circ; acc+=ratio; return '<circle cx="'+cx+'" cy="'+cy+'" r="'+r+'" fill="none" stroke="'+d.color+'" stroke-width="24" stroke-dasharray="'+dash+' '+(circ-dash)+'" stroke-dashoffset="'+off+'"/>'; }).join('') +
      '</svg><div style="flex:1;min-width:150px;">' +
      data.map(d=>'<button type="button" class="bar-row" onclick="'+(filterKey?'toggleCrossFilter(\\''+filterKey+'\\',\\''+esc(d.key).replace(/'/g,"\\\\'")+'\\')':'')+'" style="display:flex;justify-content:space-between;align-items:center;font-size:12px;"><span><span style="display:inline-block;width:9px;height:9px;border-radius:50%;background:'+d.color+';margin-inline-end:6px;"></span>'+esc(disp(d))+'</span><span class="tnum"><strong>'+fmtN(d.count)+'</strong> · '+fmtP(d.percent)+'</span></button>').join('') +
      '</div></div>';
  }

  const statsTbl = showStats && data.length ? '<table class="stats tnum"><thead><tr><th>'+esc(t.charts.colLabel)+'</th><th style="text-align:end">'+esc(t.charts.colCount)+'</th><th style="text-align:end">'+esc(t.charts.colPercent)+'</th></tr></thead><tbody>' +
    data.map(d=>'<tr><td>'+esc(disp(d))+'</td><td style="text-align:end">'+fmtN(d.count)+'</td><td style="text-align:end">'+fmtP(d.percent)+'</td></tr>').join('') +
    '<tr style="font-weight:700;background:#F3F4F6"><td>'+esc(t.charts.totalLabel)+'</td><td style="text-align:end">'+fmtN(total)+'</td><td style="text-align:end">100.0%</td></tr></tbody></table>' : '';

  const typeBtns = ['column','bar','line','donut'].map(tp=>'<button type="button" class="type-btn '+(type===tp?'active':'')+'" onclick="setChartType(\\''+id+'\\',\\''+tp+'\\')">'+esc(t.charts.types[tp])+'</button>').join('');

  return '<article class="chart-card" data-chart-id="'+id+'"><div class="chart-head"><h3 class="chart-title">'+esc(title)+'</h3><div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;"><div class="type-tabs">'+typeBtns+'</div><button type="button" class="type-btn '+(showStats?'active':'')+'" onclick="toggleLocalStats(\\''+id+'\\')">'+esc(t.charts.toggleStats)+'</button><button type="button" class="type-btn" onclick="copySharedChart(\\''+id+'\\', this)">'+esc(t.charts.copyReport)+'</button><button type="button" class="type-btn" onclick="hideChart(\\''+id+'\\')">'+esc(t.charts.hideChart)+'</button></div></div>'+viz+statsTbl+'</article>';
}

const CHART_CACHE = {};
async function copySharedChart(id, btn){
  const item = CHART_CACHE[id];
  if(!item) return;
  const t = T[state.lang];
  const total = item.data.reduce((s,d)=>s+d.count,0);
  const tsv = [item.title, t.charts.colLabel+'\\t'+t.charts.colCount+'\\t'+t.charts.colPercent]
    .concat(item.data.map(d=>item.disp(d)+'\\t'+fmtN(d.count)+'\\t'+fmtP(d.percent)))
    .concat([t.charts.totalLabel+'\\t'+fmtN(total)+'\\t'+(total?'100.0%':'0.0%')]).join('\\n');

  let pngDataUrl = '';
  let pngBlob = null;
  try {
    const c = document.createElement('canvas');
    const W = 820, rowH = 26, chartH = 230, hdrH = 48;
    const H = hdrH + chartH + (item.data.length + 2) * rowH + 30;
    c.width = W * 2; c.height = H * 2;
    const ctx = c.getContext('2d');
    ctx.scale(2, 2);
    ctx.fillStyle = '#FFFFFF'; ctx.fillRect(0,0,W,H);
    ctx.fillStyle = '#7D1828'; ctx.fillRect(0,0,W,5);
    ctx.fillStyle = '#25252A'; ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.fillText(item.title, 24, 30);
    const maxV = item.data.reduce((m,d)=>Math.max(m,d.count),0) || 1;
    const step = Math.min(28, (chartH - 10) / Math.max(1, item.data.length));
    item.data.slice(0, 8).forEach((d, idx) => {
      const y = hdrH + idx * step;
      ctx.fillStyle = '#25252A'; ctx.font = '600 11px system-ui, sans-serif';
      ctx.fillText(item.disp(d).slice(0,28), 24, y + 13);
      ctx.fillStyle = '#F3F4F6'; ctx.fillRect(230, y + 4, 420, 10);
      ctx.fillStyle = d.color || '#7D1828'; ctx.fillRect(230, y + 4, Math.max(4, (d.count/maxV)*420), 10);
      ctx.fillStyle = '#25252A'; ctx.textAlign = 'right';
      ctx.fillText(fmtN(d.count)+' ('+fmtP(d.percent)+')', W - 24, y + 13);
      ctx.textAlign = 'left';
    });
    const tY = hdrH + chartH;
    ctx.fillStyle = '#E5D8DC'; ctx.fillRect(24, tY, W - 48, rowH);
    ctx.fillStyle = '#7D1828'; ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.fillText(t.charts.colLabel, 32, tY + 17);
    ctx.textAlign = 'right';
    ctx.fillText(t.charts.colCount, W - 140, tY + 17);
    ctx.fillText(t.charts.colPercent, W - 32, tY + 17);
    ctx.textAlign = 'left';
    item.data.forEach((d, idx) => {
      const ry = tY + (idx + 1) * rowH;
      ctx.fillStyle = '#25252A'; ctx.font = '11px system-ui, sans-serif';
      ctx.fillText(item.disp(d), 32, ry + 17);
      ctx.textAlign = 'right';
      ctx.fillText(fmtN(d.count), W - 140, ry + 17);
      ctx.fillText(fmtP(d.percent), W - 32, ry + 17);
      ctx.textAlign = 'left';
    });
    pngDataUrl = c.toDataURL('image/png');
    pngBlob = await new Promise(res => c.toBlob(res, 'image/png'));
  } catch(e) {}

  const imgHtml = pngDataUrl ? '<div style="margin-bottom:10px;"><img src="'+pngDataUrl+'" alt="'+esc(item.title)+'" style="max-width:100%;border:1px solid #E5D8DC;" /></div>' : '';
  const html = '<h3>'+esc(item.title)+'</h3>'+imgHtml+'<table border="1" cellpadding="5" cellspacing="0" style="border-collapse:collapse;font-size:12px;"><thead><tr style="background:#7D1828;color:#fff"><th>'+esc(t.charts.colLabel)+'</th><th>'+esc(t.charts.colCount)+'</th><th>'+esc(t.charts.colPercent)+'</th></tr></thead><tbody>'+
    item.data.map(d=>'<tr><td>'+esc(item.disp(d))+'</td><td align="right">'+fmtN(d.count)+'</td><td align="right">'+fmtP(d.percent)+'</td></tr>').join('')+
    '<tr style="font-weight:bold;background:#F3F4F6"><td>'+esc(t.charts.totalLabel)+'</td><td align="right">'+fmtN(total)+'</td><td align="right">'+(total?'100.0%':'0.0%')+'</td></tr></tbody></table>';
  const done = () => { const prev=btn.textContent; btn.textContent=t.charts.copiedReport; setTimeout(()=>{btn.textContent=prev;},1800); };
  if(typeof ClipboardItem !== 'undefined' && navigator.clipboard && navigator.clipboard.write){
    const clip = {'text/html':new Blob([html],{type:'text/html'}),'text/plain':new Blob([tsv],{type:'text/plain'})};
    if(pngBlob) clip['image/png'] = pngBlob;
    navigator.clipboard.write([new ClipboardItem(clip)]).then(done).catch(()=>{ navigator.clipboard.writeText(tsv).then(done); });
  } else if(navigator.clipboard && navigator.clipboard.writeText){
    navigator.clipboard.writeText(tsv).then(done);
  }
}

function render(){
  const t = T[state.lang];
  document.getElementById('hdr-title').textContent = t.appTitle;
  document.getElementById('hdr-subtitle').textContent = t.appSubtitle;
  document.getElementById('sb-lang-text').textContent = t.sidebar.language;
  document.getElementById('sb-stats-text').textContent = t.sidebar.statistics;
  document.getElementById('footer-box').innerHTML =
    '<div style="font-weight:700;color:#7D1828;margin-bottom:6px;">'+esc(t.footer.title)+'</div>' +
    '<div style="max-width:860px;margin:0 auto 8px;line-height:1.6;">'+esc(t.footer.body)+'</div>' +
    '<div style="padding-top:8px;border-top:1px solid #E5D8DC;font-weight:600;color:#25252A;" class="tnum">'+esc(t.footer.attribution)+'</div>';

  const filtered = getFilteredRows();
  const uniq = arr => Array.from(new Set(arr.filter(Boolean))).sort();
  const disAttr = PAYLOAD.restrictDateFilter ? 'disabled' : '';

  document.getElementById('filters-section').innerHTML =
    '<div class="filters-grid">' +
      '<div class="field"><label>'+esc(t.filters.dateFrom)+'</label><input class="tnum" type="date" '+disAttr+' value="'+esc(state.filters.dateFrom||'')+'" onchange="setFilter(\\'dateFrom\\',this.value)"/></div>' +
      '<div class="field"><label>'+esc(t.filters.dateTo)+'</label><input class="tnum" type="date" '+disAttr+' value="'+esc(state.filters.dateTo||'')+'" onchange="setFilter(\\'dateTo\\',this.value)"/></div>' +
      ['governorate','district','site','employee','nationality','category','gender','ageGroup'].map(fk => {
        const vals = fk==='category'?['Man','Woman','Boy','Girl']:fk==='gender'?['Male','Female']:uniq(ALL_ROWS.map(r=>r[fk]));
        return '<div class="field"><label>'+esc(t.filters[fk])+'</label><select onchange="setFilter(\\''+fk+'\\',this.value)"><option value="">'+esc(t.filters.all)+'</option>'+vals.map(v=>'<option value="'+esc(v)+'" '+(state.filters[fk]===v?'selected':'')+'>'+esc(fk==='employee'?v:(fk==='ageGroup'?(v==='Unknown'?loc('Unknown'):v):loc(v)))+'</option>').join('')+'</select></div>';
      }).join('') +
    '</div>' +
    '<div style="margin-top:12px;display:flex;align-items:center;gap:10px;flex-wrap:wrap;">' +
      '<button type="button" class="btn-outline" onclick="clearAllFilters()">'+esc(t.filters.clearFilters)+'</button>' +
      (PAYLOAD.restrictDateFilter ? '<span style="font-size:12px;color:#7D1828;font-weight:600;">'+esc(t.filters.dateLockedNotice)+'</span>' : '') +
      (Object.keys(state.hiddenCharts).length ? '<button type="button" class="btn-outline" onclick="restoreHiddenCharts()">'+esc(t.charts.restoreAll)+'</button>' : '') +
    '</div>' + chipsHtml(t);

  let men=0, women=0, boys=0, girls=0, vouchers=0;
  const svcCounts = {}; DICT.services.forEach(s => { svcCounts[s.id] = 0; });
  const dayM=new Map(), ageM=new Map(), natM=new Map(), empM=new Map();
  const rskM=new Map(), motM=new Map(), futM=new Map();
  const srvRows=[], rskRows=[], motRows=[], futRows=[];

  filtered.forEach(r => {
    if(r.category==='Man') men++; else if(r.category==='Woman') women++; else if(r.category==='Boy') boys++; else if(r.category==='Girl') girls++;
    vouchers += Number(r.voucherUsed||0);
    dayM.set(r.date, (dayM.get(r.date)||0)+1);
    ageM.set(r.ageGroup, (ageM.get(r.ageGroup)||0)+1);
    natM.set(r.nationality, (natM.get(r.nationality)||0)+1);
    empM.set(r.employee, (empM.get(r.employee)||0)+1);

    let hasS = false;
    DICT.services.forEach(s => { if(r.svc && r.svc[s.id]===1){ svcCounts[s.id]++; hasS=true; } });
    if(hasS) srvRows.push(r);

    let hasR = false;
    if(r.risk){ Object.keys(r.risk).forEach(k=>{ if(r.risk[k]===1){ rskM.set(k,(rskM.get(k)||0)+1); hasR=true; } }); }
    if(hasR) rskRows.push(r);

    let hasM = false;
    if(r.mot){ Object.keys(r.mot).forEach(k=>{ if(r.mot[k]===1){ motM.set(k,(motM.get(k)||0)+1); hasM=true; } }); }
    if(hasM) motRows.push(r);

    if(r.futureIntention){ futRows.push(r); futM.set(r.futureIntention,(futM.get(r.futureIntention)||0)+1); }
  });

  const svcM = new Map();
  DICT.services.forEach(s => { if(svcCounts[s.id] > 0) svcM.set(s.id, svcCounts[s.id]); });

  // Progress against targets (Section 12.12 — 9 service indicators, 3 per row, semicircular gauge)
  const tg = PAYLOAD.targets || {};
  const semiLen = Math.PI * 48;
  document.getElementById('targets-section').innerHTML =
    '<h2 style="margin:0 0 12px;font-size:15px;font-weight:800;">'+esc(t.targets.sectionTitle)+'</h2><div class="targets-grid">' +
    DICT.services.map((def, idx) => {
      const achieved = svcCounts[def.id] || 0;
      const target = Number(tg[def.id]) || 0;
      const hasValid = target > 0;
      const rawPct = hasValid ? Math.round((achieved / target) * 100) : 0;
      const clamp = hasValid ? Math.min(100, Math.max(0, (achieved / target) * 100)) : 0;
      const remaining = hasValid ? Math.max(target - achieved, 0) : 0;
      const dashOffset = semiLen - (clamp / 100) * semiLen;
      const col = PALETTE[idx % PALETTE.length];
      return '<div class="target-item">' +
        '<div style="font-size:13px;font-weight:700;margin-bottom:8px;">'+esc(def[state.lang])+'</div>' +
        (hasValid
          ? '<div style="position:relative;width:136px;height:76px;display:flex;align-items:flex-end;justify-content:center;">' +
              '<svg viewBox="0 0 120 68" style="width:100%;height:100%;overflow:visible;"><path d="M 12 60 A 48 48 0 0 1 108 60" fill="none" stroke="#E5D8DC" stroke-width="10" stroke-linecap="round"/><path d="M 12 60 A 48 48 0 0 1 108 60" fill="none" stroke="'+col+'" stroke-width="10" stroke-linecap="round" stroke-dasharray="'+semiLen+'" stroke-dashoffset="'+dashOffset+'"/></svg>' +
              '<span class="tnum" style="position:absolute;bottom:4px;font-size:16px;font-weight:800;">'+fmtN(rawPct)+'%</span></div>'
          : '<div style="min-height:76px;display:flex;align-items:center;justify-content:center;padding:8px 10px;border-radius:10px;background:#fff;border:1px solid var(--light1);font-size:12px;font-weight:600;color:var(--primary);">'+esc(t.targets.missingTargetPrompt)+'</div>') +
        '<div class="tnum" style="margin-top:10px;padding-top:8px;border-top:1px solid var(--light2);width:100%;display:grid;grid-template-columns:repeat(3,1fr);gap:4px;font-size:11px;">' +
          '<div><div style="color:var(--dark)">'+esc(t.targets.achieved)+'</div><strong>'+fmtN(achieved)+'</strong></div>' +
          '<div><div style="color:var(--dark)">'+esc(t.targets.target)+'</div><strong style="color:var(--primary)">'+fmtN(target)+'</strong></div>' +
          '<div><div style="color:var(--dark)">'+esc(t.targets.remaining)+'</div><strong style="color:var(--blue)">'+fmtN(remaining)+'</strong></div>' +
        '</div></div>';
    }).join('') + '</div>';

  // Exact 6 KPI cards
  const kpis = [
    { label: t.kpis.totalRecords, val: filtered.length, col: '#7D1828' },
    { label: t.kpis.men, val: men, col: '#7D1828' },
    { label: t.kpis.women, val: women, col: '#9C3346' },
    { label: t.kpis.boys, val: boys, col: '#3599B8' },
    { label: t.kpis.girls, val: girls, col: '#FB8281' },
    { label: t.kpis.mealVouchers, val: vouchers, col: '#4AC5BB' }
  ];
  document.getElementById('kpi-section').innerHTML = kpis.map(k =>
    '<div class="kpi-card"><div class="kpi-title">'+esc(k.label)+'</div><div class="kpi-val tnum" style="color:'+k.col+'">'+fmtN(k.val)+'</div></div>'
  ).join('');

  // General charts (6 charts)
  document.getElementById('general-charts').innerHTML = '<div class="charts-2col">' +
    renderChartCard('countByDay', t.charts.countByDay, toSorted(dayM, true), '', t) +
    renderChartCard('countByCategory', t.charts.countByCategory, buildCategory(filtered), 'category', t) +
    renderChartCard('countByGender', t.charts.countByGender, buildGender(filtered), 'gender', t) +
    renderChartCard('countByAgeGroup', t.charts.countByAgeGroup, toSorted(ageM, false), 'ageGroup', t) +
    renderChartCard('countByNationality', t.charts.countByNationality, toSorted(natM, false), 'nationality', t) +
    renderChartCard('countByEmployee', t.charts.countByEmployee, toSorted(empM, false), 'employee', t) +
    '</div>';

  const groups = [
    { title: t.groups.services, mainId:'servicesMain', mainTitle:t.charts.servicesMain, mainData:toSorted(svcM,false), mainFk:'service', gId:'servicesByGender', gTitle:t.charts.servicesByGender, cId:'servicesByCategory', cTitle:t.charts.servicesByCategory, rows:srvRows },
    { title: t.groups.risks, mainId:'risksMain', mainTitle:t.charts.risksMain, mainData:toSorted(rskM,false), mainFk:'risk', gId:'risksByGender', gTitle:t.charts.risksByGender, cId:'risksByCategory', cTitle:t.charts.risksByCategory, rows:rskRows },
    { title: t.groups.motivations, mainId:'motivationsMain', mainTitle:t.charts.motivationsMain, mainData:toSorted(motM,false), mainFk:'motivation', gId:'motivationsByGender', gTitle:t.charts.motivationsByGender, cId:'motivationsByCategory', cTitle:t.charts.motivationsByCategory, rows:motRows },
    { title: t.groups.futurePlans, mainId:'futureMain', mainTitle:t.charts.futureMain, mainData:toSorted(futM,false), mainFk:'futurePlan', gId:'futureByGender', gTitle:t.charts.futureByGender, cId:'futureByCategory', cTitle:t.charts.futureByCategory, rows:futRows }
  ];
  document.getElementById('grouped-sections').innerHTML = groups.map(g =>
    chipsHtml(t) +
    '<div class="group-frame"><div class="group-pill">'+esc(g.title)+'</div>' +
    '<div style="margin-bottom:16px;">'+renderChartCard(g.mainId, g.mainTitle, g.mainData, g.mainFk, t)+'</div>' +
    '<div class="charts-2col" style="margin-bottom:0;">' +
      renderChartCard(g.gId, g.gTitle, buildGender(g.rows), 'gender', t) +
      renderChartCard(g.cId, g.cTitle, buildCategory(g.rows), 'category', t) +
    '</div></div>'
  ).join('');
}
render();
</script>
</body>
</html>`;
}
