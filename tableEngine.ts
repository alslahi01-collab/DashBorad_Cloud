/**
 * Data Transformation Layer for custom dashboards.
 *
 * Works on any flat table (Excel sheet, CSV, or JSON array), without assuming
 * a fixed schema. Source values are never modified: normalized values are
 * computed on the fly and the original values stay in the loaded rows.
 *
 * Rules that matter for correctness:
 *  - Empty cells are reported as "missing", never converted to zero.
 *  - Identifiers and case numbers are never summed (only Count / Unique Count apply).
 *  - Records, unique people and services are counted separately.
 *  - Rows with unparseable dates are not silently dropped: they are counted and reported.
 */
import * as XLSX from 'xlsx';
import { extractItemsFromJsonPayload } from '../utils/dataIngestion';
import { LIMITS } from './dashboardConfig';

export type TableRecord = Record<string, unknown>;
export type ColumnKind = 'number' | 'date' | 'binary' | 'text' | 'empty';

export interface ColumnProfile {
  name: string;
  kind: ColumnKind;
  nonEmpty: number;
  distinct: number;
  samples: string[];
}

export interface LoadedFile {
  sheetNames: string[];
  sheet: string | null;
  rows: TableRecord[];
  columns: ColumnProfile[];
}

export interface DatumOut {
  key: string;
  count: number;
  percent: number;
}

export const MISSING_KEY = '__missing__';
export const OTHER_KEY = '__other__';
const MAX_SLICES = 25;
const PROFILE_SCAN_LIMIT = 20000;

// ---------- value helpers ----------

export function isMissing(v: unknown): boolean {
  if (v === null || v === undefined) return true;
  if (typeof v === 'string') return v.trim() === '';
  if (typeof v === 'number') return !Number.isFinite(v);
  return false;
}

const TRUE_WORDS = new Set(['yes', 'y', 'true', '1', 'نعم', 'صح']);
const FALSE_WORDS = new Set(['no', 'n', 'false', '0', 'لا', 'خطأ']);

/** Yes/No, True/False, نعم/لا, 1/0 -> 1 | 0 ; anything else -> null (unknown, never zero). */
export function toBinary(v: unknown): 0 | 1 | null {
  if (isMissing(v)) return null;
  if (typeof v === 'boolean') return v ? 1 : 0;
  if (typeof v === 'number') return v === 1 ? 1 : v === 0 ? 0 : null;
  const s = String(v).trim().toLowerCase();
  if (TRUE_WORDS.has(s)) return 1;
  if (FALSE_WORDS.has(s)) return 0;
  return null;
}

export function toNumber(v: unknown): number | null {
  if (isMissing(v)) return null;
  if (typeof v === 'number') return Number.isFinite(v) ? v : null;
  if (typeof v === 'boolean') return null;
  const s = String(v).trim().replace(/,/g, '');
  if (!/^-?\d+(\.\d+)?$/.test(s)) return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function validIso(y: number, m: number, d: number): string | null {
  if (m < 1 || m > 12 || d < 1 || d > 31) return null;
  const check = new Date(Date.UTC(y, m - 1, d));
  if (check.getUTCFullYear() !== y || check.getUTCMonth() !== m - 1 || check.getUTCDate() !== d) return null;
  return `${y}-${pad2(m)}-${pad2(d)}`;
}

/**
 * Converts a cell to YYYY-MM-DD, or null when it is not a valid date.
 * Text dates are read as YYYY-MM-DD or DD/MM/YYYY (day first), the usual format in the region.
 */
export function toIsoDate(v: unknown): string | null {
  if (isMissing(v)) return null;
  if (v instanceof Date) {
    return Number.isNaN(v.getTime()) ? null : v.toISOString().slice(0, 10);
  }
  if (typeof v === 'number') {
    // Excel serial date range (approx. 1955 to 2118)
    if (v > 20000 && v < 80000) {
      const ms = Date.UTC(1899, 11, 30) + Math.round(v) * 86400000;
      return new Date(ms).toISOString().slice(0, 10);
    }
    return null;
  }
  const s = String(v).trim();
  let m = s.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/);
  if (m) return validIso(Number(m[1]), Number(m[2]), Number(m[3]));
  m = s.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})/);
  if (m) return validIso(Number(m[3]), Number(m[2]), Number(m[1]));
  return null;
}

/** Stable display string used as the grouping key for a cell. */
export function displayValue(v: unknown): string {
  if (isMissing(v)) return MISSING_KEY;
  if (v instanceof Date) return toIsoDate(v) ?? MISSING_KEY;
  if (typeof v === 'number') return String(v);
  if (typeof v === 'boolean') return v ? 'true' : 'false';
  return String(v).trim();
}

// ---------- loading ----------

export function flattenRecord(obj: Record<string, unknown>, prefix = '', out: TableRecord = {}, depth = 0): TableRecord {
  for (const [rawKey, v] of Object.entries(obj)) {
    const key = (prefix ? `${prefix}.${rawKey}` : rawKey).trim();
    if (!key) continue;
    if (v && typeof v === 'object' && !Array.isArray(v) && !(v instanceof Date) && depth < 5) {
      flattenRecord(v as Record<string, unknown>, key, out, depth + 1);
    } else if (Array.isArray(v)) {
      // multi-select style values: kept as text, never summed
      out[key] = v.map((x) => (x && typeof x === 'object' ? JSON.stringify(x) : String(x))).join(', ');
    } else {
      out[key] = v;
    }
  }
  return out;
}

export function profileColumns(rows: TableRecord[]): ColumnProfile[] {
  const names = new Set<string>();
  for (const r of rows.slice(0, PROFILE_SCAN_LIMIT)) Object.keys(r).forEach((k) => names.add(k));

  return [...names].map((name) => {
    let nonEmpty = 0;
    let allBinary = true;
    let allNumber = true;
    let allDate = true;
    const distinct = new Set<string>();
    const samples: string[] = [];

    for (const r of rows.slice(0, PROFILE_SCAN_LIMIT)) {
      const v = r[name];
      if (isMissing(v)) continue;
      nonEmpty++;
      if (distinct.size < 10000) distinct.add(displayValue(v));
      if (samples.length < 5 && !samples.includes(displayValue(v))) {
        samples.push(displayValue(v).slice(0, 60));
      }
      if (toBinary(v) === null) allBinary = false;
      if (toNumber(v) === null) allNumber = false;
      const isDateLike = v instanceof Date || (typeof v === 'string' && toIsoDate(v) !== null);
      if (!isDateLike) allDate = false;
    }

    let kind: ColumnKind = 'text';
    if (nonEmpty === 0) kind = 'empty';
    else if (allBinary && distinct.size <= 2) kind = 'binary';
    else if (allDate) kind = 'date';
    else if (allNumber) kind = 'number';

    return { name, kind, nonEmpty, distinct: distinct.size, samples };
  });
}

export function listSheetNames(buffer: ArrayBuffer): string[] {
  const wb = XLSX.read(buffer, { type: 'array', cellDates: true });
  return wb.SheetNames;
}

function readSheetRows(buffer: ArrayBuffer, sheetName: string): TableRecord[] {
  const wb = XLSX.read(buffer, { type: 'array', cellDates: true });
  const ws = wb.Sheets[sheetName];
  if (!ws) throw new Error('SHEET_NOT_FOUND');
  const raw = XLSX.utils.sheet_to_json<Record<string, unknown>>(ws, { defval: '' });
  return raw.map((r) => flattenRecord(r));
}

/**
 * Loads a user-selected file. For workbooks, `sheetName` selects the sheet
 * (the first one is used when omitted). JSON files may be a plain array or
 * an object that contains an array.
 */
export async function loadTableFile(file: File, sheetName?: string | null): Promise<LoadedFile> {
  if (file.size > LIMITS.maxFileBytes * 12) throw new Error('FILE_TOO_LARGE');
  const lower = file.name.toLowerCase();

  if (lower.endsWith('.json')) {
    const json: unknown = JSON.parse(await file.text());
    const { items } = extractItemsFromJsonPayload(json);
    const rows = (items as unknown[])
      .filter((x): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x))
      .map((x) => flattenRecord(x));
    if (!rows.length) throw new Error('EMPTY');
    return { sheetNames: [], sheet: null, rows, columns: profileColumns(rows) };
  }

  if (!/\.(xlsx|xls|csv)$/.test(lower)) throw new Error('UNSUPPORTED_FILE');

  const buffer = await file.arrayBuffer();
  const sheetNames = listSheetNames(buffer);
  if (!sheetNames.length) throw new Error('EMPTY');
  const sheet = sheetName && sheetNames.includes(sheetName) ? sheetName : sheetNames[0];
  const rows = readSheetRows(buffer, sheet);
  if (!rows.length) throw new Error('EMPTY');
  return { sheetNames, sheet, rows, columns: profileColumns(rows) };
}

/** Suggested display name: underscores and dashes removed, spacing tidied. Users can edit it. */
export function suggestLabel(columnName: string): string {
  return columnName.replace(/[_\-]+/g, ' ').replace(/\s+/g, ' ').trim();
}

// ---------- filtering ----------

export interface FilterSpec {
  dateColumn: string | null;
  dateFrom: string;
  dateTo: string;
  equals: Record<string, string>;
}

export interface FilterResult {
  rows: TableRecord[];
  /** Rows excluded because their date could not be read while a date filter was active. */
  excludedInvalidDate: number;
}

export function applyTableFilters(rows: TableRecord[], spec: FilterSpec): FilterResult {
  const dateActive = !!spec.dateColumn && (!!spec.dateFrom || !!spec.dateTo);
  const eqEntries = Object.entries(spec.equals);
  let excludedInvalidDate = 0;
  const out: TableRecord[] = [];

  for (const r of rows) {
    let ok = true;
    for (const [col, val] of eqEntries) {
      if (displayValue(r[col]) !== val) {
        ok = false;
        break;
      }
    }
    if (!ok) continue;
    if (dateActive && spec.dateColumn) {
      const iso = toIsoDate(r[spec.dateColumn]);
      if (!iso) {
        excludedInvalidDate++;
        continue;
      }
      if (spec.dateFrom && iso < spec.dateFrom) continue;
      if (spec.dateTo && iso > spec.dateTo) continue;
    }
    out.push(r);
  }
  return { rows: out, excludedInvalidDate };
}

/** Earliest and latest valid date in a column, for the date picker bounds. */
export function dateBounds(rows: TableRecord[], column: string): { min: string; max: string } | null {
  let min: string | null = null;
  let max: string | null = null;
  for (const r of rows) {
    const iso = toIsoDate(r[column]);
    if (!iso) continue;
    if (!min || iso < min) min = iso;
    if (!max || iso > max) max = iso;
  }
  return min && max ? { min, max } : null;
}

// ---------- aggregation ----------

function percentOf(count: number, total: number): number {
  return total > 0 ? (count / total) * 100 : 0;
}

/**
 * Groups rows by a column. Date columns are grouped by day in ascending order.
 * Other columns are sorted by count, with the smallest groups merged into "Other".
 * Missing values get their own bucket, so totals always reconcile.
 */
export function countByColumn(rows: TableRecord[], column: string, isDate: boolean): DatumOut[] {
  const total = rows.length;
  const counts = new Map<string, number>();
  for (const r of rows) {
    const key = isDate ? (toIsoDate(r[column]) ?? MISSING_KEY) : displayValue(r[column]);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }

  if (isDate) {
    return [...counts.entries()]
      .sort(([a], [b]) => (a === MISSING_KEY ? 1 : b === MISSING_KEY ? -1 : a.localeCompare(b)))
      .map(([key, count]) => ({ key, count, percent: percentOf(count, total) }));
  }

  const sorted = [...counts.entries()]
    .filter(([key]) => key !== MISSING_KEY)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  const top = sorted.slice(0, MAX_SLICES);
  const restCount = sorted.slice(MAX_SLICES).reduce((s, [, c]) => s + c, 0);
  const result: DatumOut[] = top.map(([key, count]) => ({ key, count, percent: percentOf(count, total) }));
  if (restCount > 0) result.push({ key: OTHER_KEY, count: restCount, percent: percentOf(restCount, total) });
  const missing = counts.get(MISSING_KEY) ?? 0;
  if (missing > 0) result.push({ key: MISSING_KEY, count: missing, percent: percentOf(missing, total) });
  return result;
}

/**
 * Counts "1 / Yes" answers for each column in a group. The denominator is all rows,
 * so percentages show the share of records that answered yes.
 */
export function sumBinaryColumns(rows: TableRecord[], columns: string[]): DatumOut[] {
  const total = rows.length;
  return columns.map((col) => {
    let count = 0;
    for (const r of rows) if (toBinary(r[col]) === 1) count++;
    return { key: col, count, percent: percentOf(count, total) };
  });
}

export type KpiOperation = 'count' | 'uniqueCount' | 'sum' | 'average' | 'min' | 'max';

export interface KpiResult {
  value: number | null;
  /** Number of values that could not be used by a numeric operation. */
  skipped: number;
}

export function computeKpi(rows: TableRecord[], column: string, op: KpiOperation): KpiResult {
  if (op === 'count') {
    const n = rows.reduce((s, r) => s + (isMissing(r[column]) ? 0 : 1), 0);
    return { value: n, skipped: 0 };
  }
  if (op === 'uniqueCount') {
    const set = new Set<string>();
    for (const r of rows) if (!isMissing(r[column])) set.add(displayValue(r[column]));
    return { value: set.size, skipped: 0 };
  }
  const nums: number[] = [];
  let skipped = 0;
  for (const r of rows) {
    if (isMissing(r[column])) continue;
    const n = toNumber(r[column]);
    if (n === null) skipped++;
    else nums.push(n);
  }
  if (!nums.length) return { value: null, skipped };
  if (op === 'sum') return { value: nums.reduce((a, b) => a + b, 0), skipped };
  if (op === 'average') return { value: nums.reduce((a, b) => a + b, 0) / nums.length, skipped };
  if (op === 'min') return { value: Math.min(...nums), skipped };
  return { value: Math.max(...nums), skipped };
}

/** Achievement against a target. A zero or missing target yields null, never a fake percentage. */
export function achievementPercent(value: number | null, target: number | null): number | null {
  if (value === null || target === null || target === 0) return null;
  return (value / target) * 100;
}
