import * as XLSX from 'xlsx';
import {
  MOTIVATION_DEFINITIONS,
  REFERRAL_COLUMNS,
  RISK_DEFINITIONS,
  SERVICE_DEFINITIONS,
} from '../data/dataDictionary';
import type {
  BeneficiaryRow,
  CategoryValue,
  ConnectionSourceType,
  GenderValue,
  KoboParsedUrl,
  ServiceIndicatorId,
} from '../types/dashboard';

export function parseKoboUrl(rawUrl: string): KoboParsedUrl {
  const empty: KoboParsedUrl = {
    valid: false,
    origin: '',
    assetUid: '',
    exportSettingUid: '',
    format: 'json',
    limit: null,
    isExportSetting: false,
  };
  try {
    const u = new URL(rawUrl.trim());
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return empty;
    const path = u.pathname;
    const assetMatch = path.match(/\/assets\/([A-Za-z0-9_-]+)/i);
    const exportMatch = path.match(/\/export-settings\/([A-Za-z0-9_-]+)/i);
    const formatParam = (u.searchParams.get('format') || '').toLowerCase();
    const limitParam = u.searchParams.get('limit');
    let format: 'json' | 'xlsx' | 'xls' | 'csv' = 'json';

    if (path.toLowerCase().endsWith('.xlsx') || formatParam === 'xlsx') format = 'xlsx';
    else if (path.toLowerCase().endsWith('.xls') || formatParam === 'xls') format = 'xls';
    else if (path.toLowerCase().endsWith('.csv') || formatParam === 'csv') format = 'csv';
    else if (path.toLowerCase().endsWith('.json') || formatParam === 'json') format = 'json';

    return {
      valid: true,
      origin: u.origin,
      assetUid: assetMatch?.[1] || '',
      exportSettingUid: exportMatch?.[1] || '',
      format,
      limit: limitParam && !Number.isNaN(Number(limitParam)) ? Number(limitParam) : null,
      isExportSetting: Boolean(exportMatch),
    };
  } catch {
    return empty;
  }
}

export function normalizeExternalSourceUrl(rawUrl: string, sourceType: ConnectionSourceType): string {
  const trimmed = rawUrl.trim();
  try {
    const u = new URL(trimmed);

    if (sourceType === 'gdrive' || u.hostname.includes('drive.google.com') || u.hostname.includes('docs.google.com')) {
      const sheetMatch = u.pathname.match(/\/spreadsheets\/d\/([A-Za-z0-9_-]+)/);
      if (sheetMatch) {
        return `https://docs.google.com/spreadsheets/d/${sheetMatch[1]}/export?format=xlsx`;
      }
      const fileMatch = u.pathname.match(/\/file\/d\/([A-Za-z0-9_-]+)/);
      if (fileMatch) {
        return `https://drive.google.com/uc?export=download&id=${fileMatch[1]}`;
      }
      const idParam = u.searchParams.get('id');
      if (idParam && u.hostname.includes('drive.google.com')) {
        return `https://drive.google.com/uc?export=download&id=${idParam}`;
      }
    }

    if (
      sourceType === 'onedrive' ||
      u.hostname.includes('onedrive.live.com') ||
      u.hostname.includes('1drv.ms') ||
      u.hostname.includes('sharepoint.com')
    ) {
      if (!u.searchParams.has('download')) {
        u.searchParams.set('download', '1');
      }
      return u.toString();
    }

    return trimmed;
  } catch {
    return trimmed;
  }
}

// Section 12.2: Missing value check
function isMissingValue(value: unknown): boolean {
  if (value === undefined || value === null) return true;
  if (typeof value === 'string') {
    const t = value.trim();
    if (!t) return true;
    const low = t.toLowerCase();
    return low === 'null' || low === 'none' || low === 'nan' || low === 'n/a' || t === '-';
  }
  return false;
}

function cleanText(value: unknown): string {
  if (isMissingValue(value)) return '';
  return String(value).trim().replace(/\s+/g, ' ');
}

// Section 12.2: Yes/No flag cleaning
export function isYesFlag(value: unknown): boolean {
  if (value === true || value === 1) return true;
  if (typeof value === 'string') {
    const v = value.trim().toLowerCase();
    return v === 'yes' || v === 'true' || v === '1' || v === 'نعم';
  }
  return false;
}

// Section 12.1: Header cleaning
export function cleanHeaderSegment(rawKey: string): string {
  const trimmed = rawKey.trim();
  const slashIdx = trimmed.lastIndexOf('/');
  const segment = slashIdx >= 0 ? trimmed.slice(slashIdx + 1) : trimmed;
  return segment
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, '_')
    .replace(/_+/g, '_');
}

function cleanFullPathKey(rawKey: string): string {
  return rawKey
    .split('/')
    .map((part) =>
      part
        .trim()
        .toLowerCase()
        .replace(/[\s-]+/g, '_')
        .replace(/_+/g, '_'),
    )
    .join('/');
}

function toTitleCase(input: string): string {
  return input
    .trim()
    .replace(/[_]+/g, ' ')
    .replace(/\s+/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

const NATIONALITY_MAP: Record<string, string> = {
  ethiopian: 'Ethiopian',
  somali: 'Somali',
  eritrean: 'Eritrean',
  sudanese: 'Sudanese',
  yemeni: 'Yemeni',
  south_sudanese: 'South Sudanese',
  'south sudanese': 'South Sudanese',
};

function normalizeNationality(value: unknown): string {
  const cleaned = cleanText(value);
  if (!cleaned) return 'Unknown';
  const key = cleaned.toLowerCase().replace(/[\s-]+/g, '_');
  if (NATIONALITY_MAP[key]) return NATIONALITY_MAP[key];
  return toTitleCase(cleaned);
}

export function normalizeGender(value: unknown): GenderValue | '' {
  const cleaned = cleanText(value).toLowerCase();
  if (!cleaned) return '';
  if (cleaned === 'male' || cleaned === 'm' || cleaned === 'ذكر') return 'Male';
  if (cleaned === 'female' || cleaned === 'f' || cleaned === 'أنثى' || cleaned === 'انثى') return 'Female';
  return '';
}

export function normalizeCategory(value: unknown): CategoryValue | '' {
  const cleaned = cleanText(value).toLowerCase();
  if (!cleaned) return '';
  if (cleaned === 'man' || cleaned === 'men' || cleaned === 'رجل') return 'Man';
  if (cleaned === 'woman' || cleaned === 'women' || cleaned === 'امرأة' || cleaned === 'امراة') return 'Woman';
  if (cleaned === 'boy' || cleaned === 'boys' || cleaned === 'ولد') return 'Boy';
  if (cleaned === 'girl' || cleaned === 'girls' || cleaned === 'فتاة' || cleaned === 'بنت') return 'Girl';
  return '';
}

function deriveAgeAndGroup(
  rawAge: unknown,
  rawAgeGroup: unknown,
): { age: number | null; ageGroup: string } {
  const explicitGroup = cleanText(rawAgeGroup);
  const ageStr = cleanText(rawAge);
  const parsed = ageStr !== '' && !Number.isNaN(Number(ageStr)) ? Number(ageStr) : null;

  if (parsed === null || parsed < 0 || !Number.isFinite(parsed)) {
    if (
      explicitGroup === '1-9' ||
      explicitGroup === '10-17' ||
      explicitGroup === '18-59' ||
      explicitGroup === '60+'
    ) {
      return { age: null, ageGroup: explicitGroup };
    }
    return { age: null, ageGroup: 'Unknown' };
  }

  if (parsed === 0) {
    // Section 12.4: age 0 goes to 1-9 group label only if present in source, otherwise Unknown
    return { age: 0, ageGroup: explicitGroup === '1-9' ? '1-9' : 'Unknown' };
  }
  if (parsed >= 1 && parsed <= 9) return { age: parsed, ageGroup: '1-9' };
  if (parsed >= 10 && parsed <= 17) return { age: parsed, ageGroup: '10-17' };
  if (parsed >= 18 && parsed <= 59) return { age: parsed, ageGroup: '18-59' };
  return { age: parsed, ageGroup: '60+' };
}

// Section 12.10: Future intention mapping
export function normalizeFutureIntention(value: unknown): string {
  const raw = cleanText(value);
  if (!raw) return '';
  const cleaned = raw
    .toLowerCase()
    .replace(/[’‘`]/g, "'")
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (
    !cleaned ||
    cleaned === 'unknown' ||
    cleaned === 'غير معروف' ||
    cleaned === 'n/a' ||
    cleaned === 'na'
  ) {
    return '';
  }
  if (
    cleaned.includes('ksa') ||
    cleaned.includes('saudi') ||
    cleaned.includes('السعودية')
  ) {
    return 'KSA (Saudi Arabia)';
  }
  if (
    cleaned === 'stay yemen' ||
    cleaned.includes('stay in yemen') ||
    cleaned.includes('remain in yemen') ||
    cleaned.includes('البقاء في اليمن')
  ) {
    return 'Stay in Yemen';
  }
  if (
    cleaned.includes('voluntary return') ||
    cleaned === 'return home' ||
    cleaned.includes('return to country of origin') ||
    cleaned.includes('العودة الطوعية')
  ) {
    return 'Voluntary Return';
  }
  if (
    cleaned === 'asylum yemen' ||
    cleaned.includes('seek asylum') ||
    cleaned.includes('اللجوء في اليمن')
  ) {
    return 'Seek Asylum in Yemen';
  }
  if (
    cleaned === 'oman' ||
    cleaned.includes('sultanate of oman') ||
    cleaned === 'عمان' ||
    cleaned === 'عُمان' ||
    cleaned.includes('سلطنة عمان') ||
    cleaned.includes('سلطنة عُمان')
  ) {
    return 'Oman';
  }
  if (
    cleaned === 'undecided' ||
    cleaned === 'not decided' ||
    cleaned.includes("haven't decided") ||
    cleaned.includes('havent decided') ||
    cleaned.includes("don't know") ||
    cleaned.includes('dont know') ||
    cleaned.includes('لم أقرر') ||
    cleaned.includes('لم اقرر')
  ) {
    return "I haven't decided yet";
  }

  return toTitleCase(cleaned);
}

function normalizeDateString(value: unknown): string {
  if (isMissingValue(value)) return '';
  if (typeof value === 'number' && value > 20000 && value < 90000) {
    const utcDays = Math.floor(value - 25569);
    const d = new Date(utcDays * 86400 * 1000);
    if (!Number.isNaN(d.getTime())) return d.toISOString().slice(0, 10);
  }
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return value.toISOString().slice(0, 10);
  }
  const str = String(value).trim();
  const isoMatch = str.match(/^(\d{4}-\d{2}-\d{2})/);
  if (isoMatch) return isoMatch[1];
  const slashMatch = str.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
  if (slashMatch) {
    const [, a, b, year] = slashMatch;
    const first = Number(a);
    const second = Number(b);
    if (first > 12) {
      return `${year}-${String(second).padStart(2, '0')}-${String(first).padStart(2, '0')}`;
    }
    return `${year}-${String(first).padStart(2, '0')}-${String(second).padStart(2, '0')}`;
  }
  const parsed = new Date(str);
  if (!Number.isNaN(parsed.getTime())) return parsed.toISOString().slice(0, 10);
  return '';
}

interface LookupMap {
  byPath: Record<string, unknown>;
  byLeaf: Record<string, unknown>;
}

function stripHeaderPunctuation(key: string): string {
  return key
    .replace(/[?!.:,()'"؟]+/g, '')
    .replace(/_+/g, '_')
    .replace(/^_+|_+$/g, '');
}

function buildLookupMap(obj: Record<string, unknown>): LookupMap {
  const byPath: Record<string, unknown> = {};
  const byLeaf: Record<string, unknown> = {};

  for (const [rawKey, val] of Object.entries(obj)) {
    if (Array.isArray(val)) continue;
    if (val && typeof val === 'object' && !(val instanceof Date)) continue;

    const full = cleanFullPathKey(rawKey);
    const leaf = cleanHeaderSegment(rawKey);
    if (!(full in byPath) || isMissingValue(byPath[full])) {
      byPath[full] = val;
    }
    if (!(leaf in byLeaf) || isMissingValue(byLeaf[leaf])) {
      byLeaf[leaf] = val;
    }

    const cleanLeaf = stripHeaderPunctuation(leaf);
    if (cleanLeaf && (!(cleanLeaf in byLeaf) || isMissingValue(byLeaf[cleanLeaf]))) {
      byLeaf[cleanLeaf] = val;
    }
    const cleanFull = full
      .split('/')
      .map((part) => stripHeaderPunctuation(part))
      .join('/');
    if (cleanFull && (!(cleanFull in byPath) || isMissingValue(byPath[cleanFull]))) {
      byPath[cleanFull] = val;
    }
  }
  return { byPath, byLeaf };
}

function pickByPriority(
  childMap: LookupMap,
  parentMap: LookupMap,
  candidates: Array<{ scope: 'child' | 'parent' | 'either'; key: string }>,
): unknown {
  for (const c of candidates) {
    const norm = c.key.toLowerCase();
    const isPath = norm.includes('/');
    if (c.scope === 'child' || c.scope === 'either') {
      const val = isPath ? childMap.byPath[norm] : childMap.byLeaf[norm];
      if (!isMissingValue(val)) return val;
    }
    if (c.scope === 'parent' || c.scope === 'either') {
      const val = isPath ? parentMap.byPath[norm] : parentMap.byLeaf[norm];
      if (!isMissingValue(val)) return val;
    }
  }
  return undefined;
}

function isFuturePlanHeaderKey(rawKey: string): boolean {
  const k = rawKey.toLowerCase();
  if (k.endsWith('_other') || k.endsWith('_specify') || k.includes('other_future')) {
    return false;
  }
  return (
    k.includes('future_plan') ||
    k.includes('future_intention') ||
    k.includes('next_place_of_residence') ||
    (k.includes('future') &&
      (k.includes('intention') || k.includes('plan') || k.includes('residence'))) ||
    k.includes('الخطة_المستقبلية') ||
    k.includes('خطتك_المستقبلية') ||
    k.includes('النية_المستقبلية') ||
    k.includes('مكان_الإقامة_التالي') ||
    k.includes('مكان_الاقامة_التالي')
  );
}

function resolveFutureIntentionRaw(childMap: LookupMap, parentMap: LookupMap): unknown {
  const direct = pickByPriority(childMap, parentMap, [
    { scope: 'either', key: 'future_intention' },
    { scope: 'either', key: 'c_future_intention' },
    { scope: 'either', key: 'future_plan' },
    { scope: 'either', key: 'c_future_plan' },
    { scope: 'either', key: 'future_plans' },
    { scope: 'either', key: 'next_place_of_residence' },
    {
      scope: 'either',
      key: 'what_is_your_future_plan_or_intention_regarding_your_next_place_of_residence',
    },
    {
      scope: 'either',
      key: 'what_is_your_future_plan_or_intention_regarding_your_next_place_of_residence?',
    },
  ]);
  if (!isMissingValue(direct)) return direct;

  const mapsToSearch = [childMap.byLeaf, childMap.byPath, parentMap.byLeaf, parentMap.byPath];
  for (const map of mapsToSearch) {
    for (const [key, val] of Object.entries(map)) {
      if (!isMissingValue(val) && isFuturePlanHeaderKey(key)) {
        return val;
      }
    }
  }
  return undefined;
}

function splitTokens(val: unknown): string[] {
  const s = cleanText(val);
  if (!s) return [];
  return s
    .split(/[\s,;]+/)
    .map((t) => t.trim().toLowerCase())
    .filter(Boolean);
}

function normalizeSingleRow(
  parentRaw: Record<string, unknown>,
  childRaw: Record<string, unknown> | null,
  fallbackIndex: number,
): BeneficiaryRow {
  const parentMap = buildLookupMap(parentRaw);
  const childMap = childRaw ? buildLookupMap(childRaw) : { byPath: {}, byLeaf: {} };
  const mergedLeaf: Record<string, unknown> = { ...parentMap.byLeaf, ...childMap.byLeaf };

  const parentId = cleanText(
    pickByPriority(childMap, parentMap, [
      { scope: 'parent', key: '_id' },
      { scope: 'parent', key: 'parent_id' },
      { scope: 'parent', key: '_index' },
    ]),
  );

  const parentUuid = cleanText(
    pickByPriority(childMap, parentMap, [
      { scope: 'parent', key: '_uuid' },
      { scope: 'parent', key: 'meta/instanceid' },
      { scope: 'parent', key: 'meta/rootuuid' },
    ]),
  );

  const casePhotoId = cleanText(
    pickByPriority(childMap, parentMap, [
      { scope: 'either', key: 'case_photo_id' },
      { scope: 'either', key: 'c_photo_id' },
      { scope: 'either', key: 'photo_id' },
    ]),
  );

  const caseIndex = cleanText(
    pickByPriority(childMap, parentMap, [
      { scope: 'child', key: 'case_index' },
      { scope: 'child', key: '_index' },
      { scope: 'either', key: 'case_index' },
    ]),
  ) || String(fallbackIndex);

  // Date priority (12.4): c_registration_date > cover_info/registration_date > today > start > _submission_time
  const rawDate = pickByPriority(childMap, parentMap, [
    { scope: 'either', key: 'c_registration_date' },
    { scope: 'parent', key: 'cover_info/registration_date' },
    { scope: 'either', key: 'registration_date' },
    { scope: 'parent', key: 'today' },
    { scope: 'parent', key: 'start' },
    { scope: 'parent', key: '_submission_time' },
    { scope: 'either', key: 'date' },
  ]);
  const date = normalizeDateString(rawDate) || new Date().toISOString().slice(0, 10);

  // Governorate priority: c_governorate > cover_info/h_governorate > cover_info/governorate
  const governorate =
    cleanText(
      pickByPriority(childMap, parentMap, [
        { scope: 'either', key: 'c_governorate' },
        { scope: 'parent', key: 'cover_info/h_governorate' },
        { scope: 'either', key: 'h_governorate' },
        { scope: 'parent', key: 'cover_info/governorate' },
        { scope: 'either', key: 'governorate' },
      ]),
    ) || 'Unknown';

  // District priority: c_district > cover_info/h_district > cover_info/district
  const district =
    cleanText(
      pickByPriority(childMap, parentMap, [
        { scope: 'either', key: 'c_district' },
        { scope: 'parent', key: 'cover_info/h_district' },
        { scope: 'either', key: 'h_district' },
        { scope: 'parent', key: 'cover_info/district' },
        { scope: 'either', key: 'district' },
      ]),
    ) || 'Unknown';

  // Sub-district priority: c_sub_district > cover_info/h_sub_district > cover_info/sub_district
  const subDistrict =
    cleanText(
      pickByPriority(childMap, parentMap, [
        { scope: 'either', key: 'c_sub_district' },
        { scope: 'parent', key: 'cover_info/h_sub_district' },
        { scope: 'either', key: 'h_sub_district' },
        { scope: 'parent', key: 'cover_info/sub_district' },
        { scope: 'either', key: 'sub_district' },
      ]),
    ) || '';

  // Location site priority: c_location_site > cover_info/location_site > sub_district
  const site =
    cleanText(
      pickByPriority(childMap, parentMap, [
        { scope: 'either', key: 'c_location_site' },
        { scope: 'parent', key: 'cover_info/location_site' },
        { scope: 'either', key: 'location_site' },
        { scope: 'either', key: 'site' },
      ]),
    ) ||
    subDistrict ||
    'Unknown';

  // Employee priority (12.4): c_emp_name > emp_name > c_emp_code > emp_code > Unknown
  const employee =
    cleanText(
      pickByPriority(childMap, parentMap, [
        { scope: 'either', key: 'c_emp_name' },
        { scope: 'parent', key: 'emp_name' },
        { scope: 'either', key: 'emp_name' },
        { scope: 'either', key: 'c_emp_code' },
        { scope: 'parent', key: 'emp_code' },
        { scope: 'either', key: 'emp_code' },
      ]),
    ) || 'Unknown';

  const nationality = normalizeNationality(
    pickByPriority(childMap, parentMap, [
      { scope: 'either', key: 'nationality' },
      { scope: 'either', key: 'c_nationality' },
    ]),
  );

  const { age, ageGroup } = deriveAgeAndGroup(
    pickByPriority(childMap, parentMap, [
      { scope: 'either', key: 'age' },
      { scope: 'either', key: 'c_age' },
    ]),
    pickByPriority(childMap, parentMap, [
      { scope: 'either', key: 'age_group' },
      { scope: 'either', key: 'c_age_group' },
    ]),
  );

  const gender = normalizeGender(
    pickByPriority(childMap, parentMap, [
      { scope: 'either', key: 'gender' },
      { scope: 'either', key: 'c_gender' },
    ]),
  );

  let category = normalizeCategory(
    pickByPriority(childMap, parentMap, [
      { scope: 'either', key: 'category' },
      { scope: 'either', key: 'c_category' },
    ]),
  );

  // Derive category from gender + age when missing (Section 12.4)
  if (!category && gender && age !== null && age >= 0) {
    if (gender === 'Male') category = age >= 18 ? 'Man' : 'Boy';
    else if (gender === 'Female') category = age >= 18 ? 'Woman' : 'Girl';
  }

  // Meal Vouchers Distributed (12.4 & 12.11): non-empty voucher_number ONLY; never substitute svc_meal_voucher_yn
  const rawVoucher = pickByPriority(childMap, parentMap, [
    { scope: 'either', key: 'voucher_number' },
    { scope: 'either', key: 'c_voucher_number' },
  ]);
  const voucherUsed: 0 | 1 = !isMissingValue(rawVoucher) ? 1 : 0;

  // 12.6 Exact 9 Services
  const svc = {} as Record<ServiceIndicatorId, 0 | 1>;
  for (const def of SERVICE_DEFINITIONS) {
    svc[def.id] = isYesFlag(mergedLeaf[def.id]) ? 1 : 0;
  }
  const serviceTokens = splitTokens(mergedLeaf['services_received']);
  for (const tok of serviceTokens) {
    const match = SERVICE_DEFINITIONS.find((d) => d.token === tok || d.id === tok);
    if (match) svc[match.id] = 1;
  }

  // 12.7 Exact 15 Protection Risks
  const risk: Record<string, 0 | 1> = {};
  for (const def of RISK_DEFINITIONS) {
    risk[def.id] = isYesFlag(mergedLeaf[def.id]) ? 1 : 0;
  }
  const riskTokens = splitTokens(mergedLeaf['protection_risks']);
  for (const tok of riskTokens) {
    const match = RISK_DEFINITIONS.find((d) => d.token === tok || d.id === tok);
    if (match) risk[match.id] = 1;
  }

  // 12.8 Exact 22 Migration Motivations + any future w_m_* column
  const mot: Record<string, 0 | 1> = {};
  for (const def of MOTIVATION_DEFINITIONS) {
    mot[def.id] = isYesFlag(mergedLeaf[def.id]) ? 1 : 0;
  }
  for (const [k, v] of Object.entries(mergedLeaf)) {
    if (k.startsWith('w_m_') && isYesFlag(v)) {
      mot[k] = 1;
    }
  }
  const motTokens = splitTokens(mergedLeaf['what_motivated_you_to_migrate']);
  for (const tok of motTokens) {
    const normalizedId = tok.startsWith('w_m_') ? tok : `w_m_${tok}`;
    const match = MOTIVATION_DEFINITIONS.find((d) => d.id === normalizedId || d.token === tok);
    if (match) {
      mot[match.id] = 1;
    } else if (tok !== 'no' && tok !== 'none' && tok !== '0' && tok !== 'false') {
      mot[normalizedId] = 1;
    }
  }

  // 12.9 Exact 14 Referral columns (cleaned and stored, NOT displayed as Services)
  const referrals: Record<string, 0 | 1> = {};
  for (const refCol of REFERRAL_COLUMNS) {
    referrals[refCol] = isYesFlag(mergedLeaf[refCol]) ? 1 : 0;
  }

  const futureIntention = normalizeFutureIntention(
    resolveFutureIntentionRaw(childMap, parentMap),
  );

  return {
    id: `${parentId || parentUuid || 'row'}__${caseIndex}__${fallbackIndex}`,
    parentId,
    parentUuid,
    casePhotoId,
    caseIndex,
    date,
    governorate,
    district,
    subDistrict,
    site,
    employee,
    nationality,
    category,
    gender,
    ageGroup,
    voucherUsed,
    svc,
    risk,
    mot,
    referrals,
    futureIntention,
  };
}

export function flattenAndNormalizeRecords(rawItems: unknown[]): BeneficiaryRow[] {
  const rows: BeneficiaryRow[] = [];
  const seenKeys = new Set<string>();
  let seq = 0;

  for (const item of rawItems) {
    if (!item || typeof item !== 'object') continue;
    const parent = item as Record<string, unknown>;

    let nestedList: unknown[] | null = null;
    if (Array.isArray(parent.beneficiaries)) {
      nestedList = parent.beneficiaries;
    } else {
      for (const [k, v] of Object.entries(parent)) {
        if (Array.isArray(v) && v.length > 0 && typeof v[0] === 'object') {
          const low = k.toLowerCase();
          if (low.includes('beneficiar') || low.includes('repeat') || low.includes('cases')) {
            nestedList = v;
            break;
          }
        }
      }
    }

    if (nestedList && nestedList.length > 0) {
      for (let i = 0; i < nestedList.length; i++) {
        const child = nestedList[i];
        if (!child || typeof child !== 'object') continue;
        seq += 1;
        const normalized = normalizeSingleRow(parent, child as Record<string, unknown>, seq);

        let dedupeKey = '';
        if (normalized.casePhotoId && normalized.parentId) {
          dedupeKey = `p:${normalized.casePhotoId}|${normalized.parentId}|${normalized.caseIndex}`;
        } else if (normalized.parentUuid) {
          dedupeKey = `u:${normalized.parentUuid}|${normalized.caseIndex}`;
        }
        if (dedupeKey) {
          if (seenKeys.has(dedupeKey)) continue;
          seenKeys.add(dedupeKey);
        }
        rows.push(normalized);
      }
    } else if (!Array.isArray(parent.beneficiaries)) {
      seq += 1;
      const normalized = normalizeSingleRow(parent, null, seq);
      let dedupeKey = '';
      if (normalized.casePhotoId && normalized.parentId) {
        dedupeKey = `p:${normalized.casePhotoId}|${normalized.parentId}|${normalized.caseIndex}`;
      } else if (normalized.parentUuid) {
        dedupeKey = `u:${normalized.parentUuid}|${normalized.caseIndex}`;
      }
      if (dedupeKey) {
        if (seenKeys.has(dedupeKey)) continue;
        seenKeys.add(dedupeKey);
      }
      rows.push(normalized);
    }
  }

  return rows;
}

export function extractItemsFromJsonPayload(payload: unknown): { items: unknown[]; nextUrl: string | null } {
  if (Array.isArray(payload)) {
    return { items: payload, nextUrl: null };
  }
  if (payload && typeof payload === 'object') {
    const obj = payload as Record<string, unknown>;
    if (Array.isArray(obj.results)) {
      return {
        items: obj.results,
        nextUrl: typeof obj.next === 'string' && obj.next.trim() ? obj.next.trim() : null,
      };
    }
    if (Array.isArray(obj.beneficiaries)) {
      return { items: obj.beneficiaries, nextUrl: null };
    }
    if (Array.isArray(obj.data)) {
      return { items: obj.data, nextUrl: null };
    }
  }
  return { items: [], nextUrl: null };
}

// Section 12.1: Join Excel repeat-group sheet `beneficiaries` with parent sheet via _parent_index = _index
export function parseSpreadsheetBuffer(buffer: ArrayBuffer): Record<string, unknown>[] {
  const workbook = XLSX.read(buffer, { type: 'array', cellDates: true });
  if (!workbook.SheetNames.length) return [];

  const benSheetName =
    workbook.SheetNames.find((name) => name.trim().toLowerCase() === 'beneficiaries') ||
    workbook.SheetNames.find((name) => name.trim().toLowerCase().includes('beneficiar'));

  if (benSheetName && workbook.SheetNames.length > 1) {
    const nonBenSheets = workbook.SheetNames.filter((name) => name !== benSheetName);
    let parentSheetName = nonBenSheets[0];
    let parentRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(
      workbook.Sheets[parentSheetName],
      { defval: '' },
    );

    // If first non-beneficiaries sheet lacks _index/_id, prefer another sheet that holds parent rows
    if (nonBenSheets.length > 1 && parentRows.length > 0) {
      const firstMap = buildLookupMap(parentRows[0]);
      if (isMissingValue(firstMap.byLeaf['_index']) && isMissingValue(firstMap.byLeaf['_id'])) {
        for (const candidate of nonBenSheets.slice(1)) {
          const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(
            workbook.Sheets[candidate],
            { defval: '' },
          );
          if (rows.length > 0) {
            const cMap = buildLookupMap(rows[0]);
            if (!isMissingValue(cMap.byLeaf['_index']) || !isMissingValue(cMap.byLeaf['_id'])) {
              parentSheetName = candidate;
              parentRows = rows;
              break;
            }
          }
        }
      }
    }

    const childRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(
      workbook.Sheets[benSheetName],
      { defval: '' },
    );

    const parentByIndex = new Map<string, Record<string, unknown>>();
    const parentById = new Map<string, Record<string, unknown>>();
    for (const pRow of parentRows) {
      const pMap = buildLookupMap(pRow);
      const idxVal = cleanText(pMap.byLeaf['_index'] ?? pMap.byLeaf['index']);
      if (idxVal) {
        parentByIndex.set(idxVal, pRow);
      }
      const idVal = cleanText(pMap.byLeaf['_id'] ?? pMap.byLeaf['id']);
      if (idVal) {
        parentById.set(idVal, pRow);
      }
    }

    const joined: Record<string, unknown>[] = [];
    for (const cRow of childRows) {
      const cMap = buildLookupMap(cRow);
      const pIdx = cleanText(cMap.byLeaf['_parent_index'] ?? cMap.byLeaf['parent_index']);
      const subId = cleanText(cMap.byLeaf['_submission__id'] ?? cMap.byLeaf['_submission_id']);
      const matchedParent =
        (pIdx ? parentByIndex.get(pIdx) : undefined) ||
        (subId ? parentById.get(subId) : undefined) ||
        {};
      joined.push({
        ...matchedParent,
        beneficiaries: [cRow],
      });
    }
    if (joined.length > 0) return joined;
    return parentRows;
  }

  const primarySheet = workbook.Sheets[workbook.SheetNames[0]];
  return XLSX.utils.sheet_to_json<Record<string, unknown>>(primarySheet, { defval: '' });
}

export interface RemoteLoadProgress {
  stage: 'connecting' | 'paginating' | 'parsing';
  page?: number;
  rowsSoFar?: number;
}

export type RemoteErrorCode = 'MISSING_URL' | 'AUTH' | 'NOT_FOUND' | 'NETWORK_CORS' | 'EMPTY' | 'PARSE';

export class RemoteFetchError extends Error {
  code: RemoteErrorCode;
  detail?: string;
  constructor(code: RemoteErrorCode, detail?: string) {
    super(detail || code);
    this.code = code;
    this.detail = detail;
  }
}

async function callProxy(url: string, token: string, method: 'GET' | 'HEAD' = 'GET'): Promise<Response> {
  const res = await fetch('/api/proxy', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ url, token, method }),
  });

  if (!res.ok) {
    let upstreamStatus = res.status;
    let errText = '';
    try {
      const json = (await res.json()) as { status?: number; message?: string; error?: string };
      if (typeof json.status === 'number') upstreamStatus = json.status;
      errText = json.message || json.error || '';
    } catch {
      errText = res.statusText;
    }

    if (upstreamStatus === 401 || upstreamStatus === 403) {
      throw new RemoteFetchError('AUTH', errText);
    }
    if (upstreamStatus === 404) {
      throw new RemoteFetchError('NOT_FOUND', errText);
    }
    throw new RemoteFetchError('NETWORK_CORS', errText);
  }

  return res;
}

export async function testRemoteConnection(
  rawUrl: string,
  token: string,
  sourceType: ConnectionSourceType,
): Promise<{ ok: true; format: string }> {
  const normalizedUrl = normalizeExternalSourceUrl(rawUrl, sourceType);
  if (!normalizedUrl) throw new RemoteFetchError('MISSING_URL');

  const koboInfo = parseKoboUrl(normalizedUrl);
  let testUrl = normalizedUrl;
  if (sourceType === 'kobo' && koboInfo.valid && koboInfo.format === 'json' && !koboInfo.isExportSetting) {
    const u = new URL(normalizedUrl);
    u.searchParams.set('limit', '1');
    if (!u.searchParams.has('format')) u.searchParams.set('format', 'json');
    testUrl = u.toString();
  }

  const method = testUrl === normalizedUrl && koboInfo.format !== 'json' ? 'HEAD' : 'GET';
  const res = await callProxy(testUrl, token, method);
  const contentType = res.headers.get('X-Upstream-Content-Type') || res.headers.get('Content-Type') || '';
  return { ok: true, format: contentType || koboInfo.format };
}

export async function fetchRemoteDataset(
  rawUrl: string,
  token: string,
  sourceType: ConnectionSourceType,
  onProgress?: (progress: RemoteLoadProgress) => void,
): Promise<BeneficiaryRow[]> {
  const normalizedUrl = normalizeExternalSourceUrl(rawUrl, sourceType);
  if (!normalizedUrl) throw new RemoteFetchError('MISSING_URL');

  const koboInfo = parseKoboUrl(normalizedUrl);
  onProgress?.({ stage: 'connecting', page: 1, rowsSoFar: 0 });

  const expectSpreadsheet =
    koboInfo.format === 'xlsx' ||
    koboInfo.format === 'xls' ||
    koboInfo.format === 'csv' ||
    sourceType === 'gdrive' ||
    sourceType === 'onedrive';

  if (!expectSpreadsheet) {
    let currentUrl: string | null = normalizedUrl;
    let page = 0;
    const accumulatedRaw: unknown[] = [];

    while (currentUrl && page < 100) {
      page += 1;
      onProgress?.({ stage: 'paginating', page, rowsSoFar: accumulatedRaw.length });

      const res = await callProxy(currentUrl, token, 'GET');
      const contentType = (res.headers.get('X-Upstream-Content-Type') || res.headers.get('Content-Type') || '').toLowerCase();
      const buf = await res.arrayBuffer();
      const bytes = new Uint8Array(buf);
      const isXlsxMagic = bytes.length >= 2 && bytes[0] === 0x50 && bytes[1] === 0x4b;
      const isXlsMagic = bytes.length >= 2 && bytes[0] === 0xd0 && bytes[1] === 0xcf;

      if (
        isXlsxMagic ||
        isXlsMagic ||
        contentType.includes('spreadsheet') ||
        contentType.includes('excel') ||
        contentType.includes('zip') ||
        contentType.includes('octet-stream') ||
        contentType.includes('text/csv')
      ) {
        onProgress?.({ stage: 'parsing', rowsSoFar: accumulatedRaw.length });
        const sheetRows = parseSpreadsheetBuffer(buf);
        const normalized = flattenAndNormalizeRecords(sheetRows);
        if (!normalized.length) throw new RemoteFetchError('EMPTY');
        return normalized;
      }

      const text = new TextDecoder().decode(buf);
      let payload: unknown;
      try {
        payload = JSON.parse(text);
      } catch {
        try {
          const csvRows = parseSpreadsheetBuffer(buf);
          if (csvRows.length > 0) {
            const normalized = flattenAndNormalizeRecords(csvRows);
            if (!normalized.length) throw new RemoteFetchError('EMPTY');
            return normalized;
          }
        } catch {
          // ignore
        }
        throw new RemoteFetchError('PARSE');
      }

      const { items, nextUrl } = extractItemsFromJsonPayload(payload);
      accumulatedRaw.push(...items);
      currentUrl = nextUrl;
    }

    onProgress?.({ stage: 'parsing', rowsSoFar: accumulatedRaw.length });
    const normalized = flattenAndNormalizeRecords(accumulatedRaw);
    if (!normalized.length) throw new RemoteFetchError('EMPTY');
    return normalized;
  }

  const res = await callProxy(normalizedUrl, token, 'GET');
  onProgress?.({ stage: 'parsing', rowsSoFar: 0 });
  const contentType = (res.headers.get('X-Upstream-Content-Type') || res.headers.get('Content-Type') || '').toLowerCase();
  const buf = await res.arrayBuffer();

  if (contentType.includes('application/json')) {
    try {
      const text = new TextDecoder().decode(buf);
      const json = JSON.parse(text);
      const { items } = extractItemsFromJsonPayload(json);
      const normalized = flattenAndNormalizeRecords(items);
      if (!normalized.length) throw new RemoteFetchError('EMPTY');
      return normalized;
    } catch (err) {
      if (err instanceof RemoteFetchError) throw err;
      throw new RemoteFetchError('PARSE');
    }
  }

  try {
    const sheetRows = parseSpreadsheetBuffer(buf);
    const normalized = flattenAndNormalizeRecords(sheetRows);
    if (!normalized.length) throw new RemoteFetchError('EMPTY');
    return normalized;
  } catch (err) {
    if (err instanceof RemoteFetchError) throw err;
    throw new RemoteFetchError('PARSE');
  }
}

export async function parseLocalFile(file: File): Promise<BeneficiaryRow[]> {
  const lower = file.name.toLowerCase();
  if (lower.endsWith('.json')) {
    const text = await file.text();
    const json = JSON.parse(text);
    const { items } = extractItemsFromJsonPayload(json);
    const normalized = flattenAndNormalizeRecords(items);
    if (!normalized.length) throw new RemoteFetchError('EMPTY');
    return normalized;
  }

  const buffer = await file.arrayBuffer();
  const rows = parseSpreadsheetBuffer(buffer);
  const normalized = flattenAndNormalizeRecords(rows);
  if (!normalized.length) throw new RemoteFetchError('EMPTY');
  return normalized;
}
