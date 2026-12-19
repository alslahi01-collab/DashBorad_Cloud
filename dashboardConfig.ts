/**
 * Dashboard Configuration Engine (schema v1).
 *
 * Each custom dashboard is an independent entity with its own ID and its own
 * configuration. Configurations are plain JSON, validated on import, and never
 * contain credentials: the schema has no field for passwords, tokens or API keys,
 * and the validator refuses any file that contains one.
 *
 * Data rows are NOT stored in the configuration. Only the file name and sheet name
 * are recorded, so the user re-selects the file after importing a configuration.
 */

export const CONFIG_SCHEMA_VERSION = 1 as const;

export type ChartKind = 'dimension' | 'group';
export type ChartType = 'column' | 'bar' | 'line' | 'donut';
export type KpiOperation = 'count' | 'uniqueCount' | 'sum' | 'average' | 'min' | 'max';

export interface LocalizedText {
  ar: string;
  en: string;
}

export interface ChartDef {
  chartId: string;
  kind: ChartKind;
  /** Used when kind === 'dimension': group rows by this column. */
  column?: string;
  /** Used when kind === 'group': count of 1 / Yes values per column. */
  columns?: string[];
  title: LocalizedText;
  chartType: ChartType;
  visible: boolean;
  fullWidth: boolean;
}

export interface KpiDef {
  kpiId: string;
  column: string;
  operation: KpiOperation;
  label: LocalizedText;
  target: number | null;
}

export interface DashboardConfigV1 {
  schemaVersion: 1;
  dashboardId: string;
  name: string;
  updatedAt: string;
  source: {
    type: 'local-file';
    fileName: string;
    sheet: string | null;
  };
  dateColumn: string | null;
  filters: {
    dateFrom: string;
    dateTo: string;
    equals: Record<string, string>;
  };
  fieldLabels: Record<string, LocalizedText>;
  layout: {
    columns: 1 | 2;
    showValues: boolean;
  };
  charts: ChartDef[];
  kpis: KpiDef[];
}

export const LIMITS = {
  maxFileBytes: 2 * 1024 * 1024,
  maxCharts: 40,
  maxKpis: 20,
  maxGroupColumns: 30,
  maxFieldLabels: 300,
  maxEqualsFilters: 10,
  maxText: 200,
  maxBackups: 5,
} as const;

const CHART_TYPES: readonly ChartType[] = ['column', 'bar', 'line', 'donut'];
const KPI_OPS: readonly KpiOperation[] = ['count', 'uniqueCount', 'sum', 'average', 'min', 'max'];
const SECRET_KEY_RE = /(token|password|passwd|secret|api[_-]?key|apikey|authorization|credential|private[_-]?key)/i;
const SECRET_URL_RE = /^[a-z][a-z0-9+.-]*:\/\/[^/\s:@]+:[^/\s@]+@/i;
const SECRET_QUERY_RE = /[?&](token|key|sig|signature|password|secret|access_token)=/i;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export type ValidationResult =
  | { ok: true; value: DashboardConfigV1; warnings: string[] }
  | { ok: false; errors: string[] };

// ---------- helpers ----------

export function makeId(prefix = 'dash'): string {
  const rand =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 12)
      : Math.random().toString(36).slice(2, 14);
  return `${prefix}_${rand}`;
}

function nowIso(): string {
  return new Date().toISOString();
}

function clampText(value: unknown, fallback = ''): string {
  if (typeof value !== 'string') return fallback;
  return value.slice(0, LIMITS.maxText);
}

function localized(value: unknown): LocalizedText {
  const obj = (value && typeof value === 'object' ? value : {}) as Record<string, unknown>;
  return { ar: clampText(obj.ar), en: clampText(obj.en) };
}

/** Walks any JSON value and reports secret-looking keys or URLs with credentials. */
export function findSecretProblems(value: unknown, path = '$', out: string[] = []): string[] {
  if (out.length >= 20) return out;
  if (Array.isArray(value)) {
    value.forEach((item, i) => findSecretProblems(item, `${path}[${i}]`, out));
  } else if (value && typeof value === 'object') {
    for (const [key, child] of Object.entries(value as Record<string, unknown>)) {
      if (SECRET_KEY_RE.test(key)) out.push(`${path}.${key}`);
      findSecretProblems(child, `${path}.${key}`, out);
    }
  } else if (typeof value === 'string') {
    if (SECRET_URL_RE.test(value) || SECRET_QUERY_RE.test(value)) out.push(`${path} (URL with credentials)`);
  }
  return out;
}

// ---------- defaults ----------

export function createEmptyConfig(name: string): DashboardConfigV1 {
  return {
    schemaVersion: CONFIG_SCHEMA_VERSION,
    dashboardId: makeId(),
    name: clampText(name, 'Dashboard'),
    updatedAt: nowIso(),
    source: { type: 'local-file', fileName: '', sheet: null },
    dateColumn: null,
    filters: { dateFrom: '', dateTo: '', equals: {} },
    fieldLabels: {},
    layout: { columns: 2, showValues: true },
    charts: [],
    kpis: [],
  };
}

// ---------- validation ----------

export function validateDashboardConfig(input: unknown): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return { ok: false, errors: ['NOT_OBJECT'] };
  }

  const secretHits = findSecretProblems(input);
  if (secretHits.length) {
    return { ok: false, errors: [`SECRET_FIELDS:${secretHits.join(', ')}`] };
  }

  const raw = input as Record<string, unknown>;

  if (raw.schemaVersion === undefined) {
    return { ok: false, errors: ['MISSING_SCHEMA_VERSION'] };
  }
  if (raw.schemaVersion !== CONFIG_SCHEMA_VERSION) {
    return { ok: false, errors: [`UNSUPPORTED_VERSION:${String(raw.schemaVersion)}`] };
  }

  const dashboardId = clampText(raw.dashboardId).trim();
  if (!/^[A-Za-z0-9_-]{4,64}$/.test(dashboardId)) errors.push('INVALID_DASHBOARD_ID');

  const name = clampText(raw.name).trim();
  if (!name) errors.push('MISSING_NAME');

  // source
  const src = (raw.source && typeof raw.source === 'object' ? raw.source : {}) as Record<string, unknown>;
  if (src.type !== 'local-file') errors.push('UNSUPPORTED_SOURCE_TYPE');
  const source = {
    type: 'local-file' as const,
    fileName: clampText(src.fileName).replace(/[\\/]/g, '_'),
    sheet: typeof src.sheet === 'string' ? clampText(src.sheet) : null,
  };

  // filters
  const f = (raw.filters && typeof raw.filters === 'object' ? raw.filters : {}) as Record<string, unknown>;
  const dateFrom = typeof f.dateFrom === 'string' && DATE_RE.test(f.dateFrom) ? f.dateFrom : '';
  const dateTo = typeof f.dateTo === 'string' && DATE_RE.test(f.dateTo) ? f.dateTo : '';
  if (f.dateFrom && !dateFrom) errors.push('INVALID_DATE_FROM');
  if (f.dateTo && !dateTo) errors.push('INVALID_DATE_TO');
  if (dateFrom && dateTo && dateFrom > dateTo) errors.push('DATE_RANGE_REVERSED');

  const equals: Record<string, string> = {};
  const rawEq = (f.equals && typeof f.equals === 'object' ? f.equals : {}) as Record<string, unknown>;
  for (const [col, val] of Object.entries(rawEq)) {
    if (Object.keys(equals).length >= LIMITS.maxEqualsFilters) {
      warnings.push('EQUALS_FILTERS_TRUNCATED');
      break;
    }
    if (typeof val === 'string') equals[clampText(col)] = clampText(val);
  }

  // labels
  const fieldLabels: Record<string, LocalizedText> = {};
  const rawLabels = (raw.fieldLabels && typeof raw.fieldLabels === 'object' ? raw.fieldLabels : {}) as Record<string, unknown>;
  for (const [col, val] of Object.entries(rawLabels)) {
    if (Object.keys(fieldLabels).length >= LIMITS.maxFieldLabels) {
      warnings.push('FIELD_LABELS_TRUNCATED');
      break;
    }
    fieldLabels[clampText(col)] = localized(val);
  }

  // layout
  const lay = (raw.layout && typeof raw.layout === 'object' ? raw.layout : {}) as Record<string, unknown>;
  const layout = {
    columns: (lay.columns === 1 ? 1 : 2) as 1 | 2,
    showValues: lay.showValues !== false,
  };

  // charts
  const charts: ChartDef[] = [];
  const seenChartIds = new Set<string>();
  const rawCharts = Array.isArray(raw.charts) ? raw.charts : [];
  if (rawCharts.length > LIMITS.maxCharts) errors.push('TOO_MANY_CHARTS');
  rawCharts.slice(0, LIMITS.maxCharts).forEach((item, i) => {
    const c = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
    const chartId = clampText(c.chartId).trim();
    if (!chartId || seenChartIds.has(chartId)) {
      errors.push(`CHART_${i}_INVALID_OR_DUPLICATE_ID`);
      return;
    }
    seenChartIds.add(chartId);
    const kind: ChartKind | null = c.kind === 'dimension' || c.kind === 'group' ? c.kind : null;
    if (!kind) {
      errors.push(`CHART_${i}_UNKNOWN_KIND`);
      return;
    }
    const chartType: ChartType = CHART_TYPES.includes(c.chartType as ChartType)
      ? (c.chartType as ChartType)
      : 'column';
    const def: ChartDef = {
      chartId,
      kind,
      title: localized(c.title),
      chartType,
      visible: c.visible !== false,
      fullWidth: c.fullWidth === true,
    };
    if (kind === 'dimension') {
      const col = clampText(c.column).trim();
      if (!col) errors.push(`CHART_${i}_MISSING_COLUMN`);
      def.column = col;
    } else {
      const cols = Array.isArray(c.columns) ? c.columns.map((x) => clampText(x).trim()).filter(Boolean) : [];
      if (!cols.length) errors.push(`CHART_${i}_MISSING_COLUMNS`);
      if (cols.length > LIMITS.maxGroupColumns) errors.push(`CHART_${i}_TOO_MANY_COLUMNS`);
      def.columns = cols.slice(0, LIMITS.maxGroupColumns);
    }
    charts.push(def);
  });

  // KPIs
  const kpis: KpiDef[] = [];
  const rawKpis = Array.isArray(raw.kpis) ? raw.kpis : [];
  if (rawKpis.length > LIMITS.maxKpis) errors.push('TOO_MANY_KPIS');
  rawKpis.slice(0, LIMITS.maxKpis).forEach((item, i) => {
    const k = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
    const kpiId = clampText(k.kpiId).trim();
    const operation = KPI_OPS.includes(k.operation as KpiOperation) ? (k.operation as KpiOperation) : null;
    const column = clampText(k.column).trim();
    if (!kpiId || !operation || !column) {
      errors.push(`KPI_${i}_INVALID`);
      return;
    }
    const target = typeof k.target === 'number' && Number.isFinite(k.target) ? k.target : null;
    kpis.push({ kpiId, column, operation, label: localized(k.label), target });
  });

  const dateColumn = typeof raw.dateColumn === 'string' && raw.dateColumn ? clampText(raw.dateColumn) : null;

  if (errors.length) return { ok: false, errors };

  const value: DashboardConfigV1 = {
    schemaVersion: CONFIG_SCHEMA_VERSION,
    dashboardId,
    name,
    updatedAt: typeof raw.updatedAt === 'string' ? clampText(raw.updatedAt) : nowIso(),
    source,
    dateColumn,
    filters: { dateFrom, dateTo, equals },
    fieldLabels,
    layout,
    charts,
    kpis,
  };
  return { ok: true, value, warnings };
}

// ---------- serialization ----------

/** Produces the JSON text for a file. Re-validates first so no invalid or secret data can be written. */
export function serializeDashboardConfig(config: DashboardConfigV1): string {
  const check = validateDashboardConfig(JSON.parse(JSON.stringify(config)));
  if (!check.ok) throw new Error(check.errors.join('; '));
  return JSON.stringify(check.value, null, 2);
}

export function parseDashboardConfigText(text: string): ValidationResult {
  if (text.length > LIMITS.maxFileBytes) return { ok: false, errors: ['FILE_TOO_LARGE'] };
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    return { ok: false, errors: ['INVALID_JSON'] };
  }
  return validateDashboardConfig(json);
}

export function suggestDefaultFileName(config: DashboardConfigV1): string {
  const slug = config.name.toLowerCase().replace(/[^a-z0-9\u0600-\u06FF]+/g, '-').replace(/^-+|-+$/g, '') || 'dashboard';
  const d = new Date();
  const stamp = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}-${String(d.getHours()).padStart(2, '0')}${String(d.getMinutes()).padStart(2, '0')}`;
  return `dashboard-${slug}-${stamp}.json`;
}

// ---------- storage (configurations only, never rows or credentials) ----------

const REGISTRY_KEY = 'dp:v1:registry';
const configKey = (id: string) => `dp:v1:dashboard:${id}`;
const backupsKey = (id: string) => `dp:v1:backups:${id}`;

export interface RegistryEntry {
  dashboardId: string;
  name: string;
  updatedAt: string;
}

export interface BackupEntry {
  savedAt: string;
  name: string;
  config: DashboardConfigV1;
}

function storage(): Storage | null {
  try {
    return typeof localStorage !== 'undefined' ? localStorage : null;
  } catch {
    return null;
  }
}

function readJson<T>(key: string): T | null {
  const s = storage();
  if (!s) return null;
  try {
    const raw = s.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function writeJson(key: string, value: unknown): boolean {
  const s = storage();
  if (!s) return false;
  try {
    s.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function listDashboards(): RegistryEntry[] {
  const list = readJson<RegistryEntry[]>(REGISTRY_KEY);
  return Array.isArray(list) ? list.filter((e) => e && typeof e.dashboardId === 'string') : [];
}

export function loadDashboard(id: string): DashboardConfigV1 | null {
  const stored = readJson<unknown>(configKey(id));
  if (!stored) return null;
  const check = validateDashboardConfig(stored);
  return check.ok ? check.value : null;
}

export function saveDashboard(config: DashboardConfigV1): boolean {
  const next: DashboardConfigV1 = { ...config, updatedAt: nowIso() };
  const ok = writeJson(configKey(next.dashboardId), next);
  const registry = listDashboards().filter((e) => e.dashboardId !== next.dashboardId);
  registry.push({ dashboardId: next.dashboardId, name: next.name, updatedAt: next.updatedAt });
  writeJson(REGISTRY_KEY, registry);
  return ok;
}

export function deleteDashboard(id: string): void {
  const s = storage();
  if (!s) return;
  try {
    s.removeItem(configKey(id));
    s.removeItem(backupsKey(id));
  } catch {
    // ignore
  }
  writeJson(REGISTRY_KEY, listDashboards().filter((e) => e.dashboardId !== id));
}

export function listBackups(id: string): BackupEntry[] {
  const list = readJson<BackupEntry[]>(backupsKey(id));
  return Array.isArray(list) ? list : [];
}

export function pushBackup(config: DashboardConfigV1): boolean {
  const entry: BackupEntry = { savedAt: nowIso(), name: config.name, config };
  const next = [entry, ...listBackups(config.dashboardId)].slice(0, LIMITS.maxBackups);
  return writeJson(backupsKey(config.dashboardId), next);
}
