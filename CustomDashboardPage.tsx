import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Download,
  Eye,
  EyeOff,
  FilePlus,
  Maximize2,
  Minimize2,
  RotateCcw,
  Save,
  Trash2,
  Upload,
} from 'lucide-react';
import { formatWesternNumber } from '../i18n/translations';
import type { Language } from '../types/dashboard';
import {
  BackupEntry,
  ChartDef,
  ChartKind,
  ChartType,
  createEmptyConfig,
  DashboardConfigV1,
  KpiDef,
  KpiOperation,
  LIMITS,
  listBackups,
  listDashboards,
  loadDashboard,
  makeId,
  parseDashboardConfigText,
  pushBackup,
  RegistryEntry,
  saveDashboard,
  serializeDashboardConfig,
  deleteDashboard,
  suggestDefaultFileName,
} from './dashboardConfig';
import { SimpleChart } from './SimpleChart';
import {
  achievementPercent,
  applyTableFilters,
  computeKpi,
  countByColumn,
  dateBounds,
  DatumOut,
  loadTableFile,
  LoadedFile,
  MISSING_KEY,
  sumBinaryColumns,
  suggestLabel,
  TableRecord,
} from './tableEngine';
import { useCountUp } from './useCountUp';

interface CustomDashboardPageProps {
  lang: Language;
  statsEnabled: boolean;
}

type Lang2 = 'ar' | 'en';

const TX: Record<Lang2, Record<string, string>> = {
  en: {
    title: 'Another Dashboard',
    subtitle: 'Build independent dashboards from your own Excel, CSV or JSON files, without writing code.',
    create: 'New dashboard',
    newName: 'Dashboard',
    dashboardName: 'Dashboard name',
    selectDashboard: 'Dashboard',
    delete: 'Delete',
    confirmDelete: 'Delete this dashboard and its backups? This cannot be undone.',
    noDashboards: 'You have no dashboards yet. Create one to start.',
    chooseFile: 'Choose data file',
    fileHint: '.xlsx, .xls, .csv or .json. Files are read in this browser only and are not uploaded.',
    noFile: 'No data file loaded yet. Charts appear once data is loaded.',
    reconnect: 'Configuration loaded. Choose the same data file again to rebuild the charts.',
    sheet: 'Sheet',
    profile: 'Fields and labels',
    field: 'Field',
    kind: 'Type',
    filled: 'Filled',
    samples: 'Sample values',
    labelAr: 'Arabic label',
    labelEn: 'English label',
    suggest: 'Suggest',
    dateColumn: 'Date field',
    dateFrom: 'From',
    dateTo: 'To',
    dateRange: 'Available dates',
    resetFilters: 'Clear all filters',
    activeFilters: 'Active filters',
    records: 'Records',
    shown: 'After filters',
    excludedDates: 'Excluded: unreadable date',
    addChart: 'Add chart',
    sourceKind: 'Chart source',
    byField: 'One field (groups rows by its values)',
    byGroup: 'Group of Yes/No fields (counts Yes)',
    field2: 'Field',
    groupColumns: 'Yes/No fields',
    noBinary: 'No Yes/No fields found in this file.',
    titleAr: 'Title (Arabic)',
    titleEn: 'Title (English)',
    chartStyle: 'Style',
    add: 'Add',
    charts: 'Charts',
    noCharts: 'No charts yet. Add one above.',
    up: 'Move up',
    down: 'Move down',
    hide: 'Hide',
    show: 'Show',
    fullWidth: 'Full width',
    remove: 'Remove',
    clickToFilter: 'Click a bar or slice to filter the whole dashboard',
    kpis: 'Summary cards and targets',
    kpiField: 'Field',
    operation: 'Operation',
    target: 'Target (optional)',
    targetShort: 'Target',
    addKpi: 'Add card',
    achieved: 'Achieved',
    achievement: 'Achievement',
    noTarget: 'No target set',
    skipped: 'values were not numeric and were skipped',
    layout: 'Layout',
    oneCol: 'One column',
    twoCol: 'Two columns',
    showValues: 'Show values and percentages',
    exportCfg: 'Export configuration',
    importCfg: 'Import configuration',
    importPreview: 'Import preview',
    previewName: 'Name',
    previewSource: 'Data file',
    previewCounts: 'Charts / Cards / Filters',
    importAsNew: 'Import as new dashboard',
    importReplace: 'Replace current dashboard',
    cancel: 'Cancel',
    confirmReplace: 'Replace this dashboard settings? A backup of the current settings is saved first.',
    backups: 'Backups',
    saveSnapshot: 'Save backup',
    restore: 'Restore',
    noBackups: 'No backups yet.',
    missingColumn: 'This field is not in the loaded file.',
    noData: 'No data to show.',
    missingLabel: 'Not specified',
    otherLabel: 'Other',
    loaded: 'Loaded',
    records2: 'records',
    exported: 'Configuration exported.',
    exportFallback: 'The file was downloaded. Your browser decides which folder it goes to.',
    importOk: 'Configuration is valid. Review it below before importing.',
    savedBackup: 'Backup saved.',
    restored: 'Backup restored.',
    fileNeeded: 'Load the data file first.',
    chooseOneField: 'Choose a field and a title.',
    needYesFields: 'Choose at least one Yes/No field.',
    stats: 'Statistics',
    saved: 'Saved in this browser.',
    loading: 'Reading file…',
    ERR_EMPTY: 'The file has no usable rows.',
    ERR_UNSUPPORTED_FILE: 'Unsupported file type. Use .xlsx, .xls, .csv or .json.',
    ERR_FILE_TOO_LARGE: 'The file is too large (limit 25 MB).',
    ERR_SHEET_NOT_FOUND: 'The selected sheet was not found.',
    ERR_INVALID_JSON: 'The file is not valid JSON.',
    ERR_SECRET: 'Import refused: the file contains credential-like fields (passwords, tokens or keys). Remove them and export again.',
    ERR_VERSION: 'This configuration version is not supported by this app.',
    ERR_GENERIC: 'The configuration is invalid. Details:',
    ERR_READ: 'The file could not be read.',
  },
  ar: {
    title: 'لوحة معلومات أخرى',
    subtitle: 'أنشئ لوحات معلومات مستقلة من ملفاتك في Excel أو CSV أو JSON دون كتابة أي شفرة.',
    create: 'لوحة جديدة',
    newName: 'لوحة',
    dashboardName: 'اسم اللوحة',
    selectDashboard: 'اللوحة',
    delete: 'حذف',
    confirmDelete: 'هل تريد حذف هذه اللوحة ونسخها الاحتياطية؟ لا يمكن التراجع عن ذلك.',
    noDashboards: 'لا توجد لوحات بعد. أنشئ لوحة للبدء.',
    chooseFile: 'اختيار ملف البيانات',
    fileHint: 'ملفات .xlsx أو .xls أو .csv أو .json. تُقرأ الملفات داخل المتصفح فقط ولا تُرفع إلى أي مكان.',
    noFile: 'لم يُحمّل ملف بيانات بعد. تظهر الرسوم بعد تحميل البيانات.',
    reconnect: 'تم تحميل الإعدادات. اختر ملف البيانات نفسه مرة أخرى لإعادة بناء الرسوم.',
    sheet: 'الورقة',
    profile: 'الحقول والتسميات',
    field: 'الحقل',
    kind: 'النوع',
    filled: 'القيم غير الفارغة',
    samples: 'قيم نموذجية',
    labelAr: 'التسمية العربية',
    labelEn: 'التسمية الإنجليزية',
    suggest: 'اقتراح',
    dateColumn: 'حقل التاريخ',
    dateFrom: 'من',
    dateTo: 'إلى',
    dateRange: 'نطاق التواريخ المتاح',
    resetFilters: 'إزالة جميع الفلاتر',
    activeFilters: 'الفلاتر النشطة',
    records: 'السجلات',
    shown: 'بعد الفلترة',
    excludedDates: 'مستبعد: تاريخ غير مقروء',
    addChart: 'إضافة رسم',
    sourceKind: 'مصدر الرسم',
    byField: 'حقل واحد (تجميع السجلات حسب قيمه)',
    byGroup: 'مجموعة حقول نعم/لا (عدّ الإجابات «نعم»)',
    field2: 'الحقل',
    groupColumns: 'حقول نعم/لا',
    noBinary: 'لا توجد حقول نعم/لا في هذا الملف.',
    titleAr: 'العنوان (عربي)',
    titleEn: 'العنوان (إنجليزي)',
    chartStyle: 'النمط',
    add: 'إضافة',
    charts: 'الرسوم',
    noCharts: 'لا توجد رسوم بعد. أضف رسمًا من الأعلى.',
    up: 'نقل للأعلى',
    down: 'نقل للأسفل',
    hide: 'إخفاء',
    show: 'إظهار',
    fullWidth: 'عرض كامل',
    remove: 'حذف',
    clickToFilter: 'انقر على عمود أو شريحة لفلترة اللوحة كاملة',
    kpis: 'بطاقات الملخص والأهداف',
    kpiField: 'الحقل',
    operation: 'طريقة الحساب',
    target: 'الهدف (اختياري)',
    targetShort: 'الهدف',
    addKpi: 'إضافة بطاقة',
    achieved: 'المنجز',
    achievement: 'نسبة الإنجاز',
    noTarget: 'لم يُحدد هدف',
    skipped: 'قيمة غير رقمية تم تجاهلها',
    layout: 'التخطيط',
    oneCol: 'عمود واحد',
    twoCol: 'عمودان',
    showValues: 'إظهار القيم والنسب',
    exportCfg: 'تصدير الإعدادات',
    importCfg: 'استيراد الإعدادات',
    importPreview: 'معاينة الاستيراد',
    previewName: 'الاسم',
    previewSource: 'ملف البيانات',
    previewCounts: 'الرسوم / البطاقات / الفلاتر',
    importAsNew: 'استيراد كلوحة جديدة',
    importReplace: 'استبدال اللوحة الحالية',
    cancel: 'إلغاء',
    confirmReplace: 'هل تريد استبدال إعدادات هذه اللوحة؟ سيتم حفظ نسخة احتياطية من الإعدادات الحالية أولاً.',
    backups: 'النسخ الاحتياطية',
    saveSnapshot: 'حفظ نسخة',
    restore: 'استعادة',
    noBackups: 'لا توجد نسخ احتياطية بعد.',
    missingColumn: 'هذا الحقل غير موجود في الملف المحمّل.',
    noData: 'لا توجد بيانات للعرض.',
    missingLabel: 'غير محدد',
    otherLabel: 'أخرى',
    loaded: 'تم تحميل',
    records2: 'سجل',
    exported: 'تم تصدير الإعدادات.',
    exportFallback: 'تم تنزيل الملف. المتصفح هو من يحدد مجلد التنزيل.',
    importOk: 'الإعدادات صالحة. راجعها أدناه قبل الاستيراد.',
    savedBackup: 'تم حفظ النسخة الاحتياطية.',
    restored: 'تمت استعادة النسخة الاحتياطية.',
    fileNeeded: 'حمّل ملف البيانات أولاً.',
    chooseOneField: 'اختر حقلاً وأدخل عنواناً.',
    needYesFields: 'اختر حقل نعم/لا واحداً على الأقل.',
    stats: 'الإحصائيات',
    saved: 'محفوظ في هذا المتصفح.',
    loading: 'جارٍ قراءة الملف…',
    ERR_EMPTY: 'لا توجد صفوف صالحة في الملف.',
    ERR_UNSUPPORTED_FILE: 'نوع الملف غير مدعوم. استخدم .xlsx أو .xls أو .csv أو .json.',
    ERR_FILE_TOO_LARGE: 'حجم الملف كبير جداً (الحد 25 ميغابايت).',
    ERR_SHEET_NOT_FOUND: 'لم يتم العثور على الورقة المحددة.',
    ERR_INVALID_JSON: 'الملف ليس بصيغة JSON صالحة.',
    ERR_SECRET: 'تم رفض الاستيراد: الملف يحتوي على حقول تشبه بيانات الاعتماد (كلمات مرور أو رموز أو مفاتيح). احذفها ثم أعد التصدير.',
    ERR_VERSION: 'إصدار الإعدادات هذا غير مدعوم في هذا التطبيق.',
    ERR_GENERIC: 'الإعدادات غير صالحة. التفاصيل:',
    ERR_READ: 'تعذرت قراءة الملف.',
  },
};

function fmtNum(n: number, decimals = 0): string {
  const v = decimals > 0 ? Number(n.toFixed(decimals)) : Math.round(n);
  return formatWesternNumber(v);
}

function errorText(lang: Lang2, codes: string[]): string {
  const tx = TX[lang];
  const first = codes[0] || '';
  if (first.startsWith('SECRET_FIELDS')) return tx.ERR_SECRET;
  if (first.startsWith('UNSUPPORTED_VERSION') || first === 'MISSING_SCHEMA_VERSION') return tx.ERR_VERSION;
  if (first === 'INVALID_JSON' || first === 'NOT_OBJECT') return tx.ERR_INVALID_JSON;
  if (first === 'FILE_TOO_LARGE') return tx.ERR_FILE_TOO_LARGE;
  return `${tx.ERR_GENERIC} ${codes.join(', ')}`;
}

function mapLoadError(lang: Lang2, err: unknown): string {
  const tx = TX[lang];
  const msg = err instanceof Error ? err.message : '';
  if (msg === 'EMPTY') return tx.ERR_EMPTY;
  if (msg === 'UNSUPPORTED_FILE') return tx.ERR_UNSUPPORTED_FILE;
  if (msg === 'FILE_TOO_LARGE') return tx.ERR_FILE_TOO_LARGE;
  if (msg === 'SHEET_NOT_FOUND') return tx.ERR_SHEET_NOT_FOUND;
  if (err instanceof SyntaxError) return tx.ERR_INVALID_JSON;
  return tx.ERR_READ;
}

async function saveTextFile(text: string, suggestedName: string): Promise<'picker' | 'download'> {
  type PickerWindow = Window & {
    showSaveFilePicker?: (opts: unknown) => Promise<{
      createWritable: () => Promise<{ write: (d: string) => Promise<void>; close: () => Promise<void> }>;
    }>;
  };
  const w = window as PickerWindow;
  if (typeof w.showSaveFilePicker === 'function') {
    try {
      const handle = await w.showSaveFilePicker({
        suggestedName,
        types: [{ description: 'Dashboard configuration', accept: { 'application/json': ['.json'] } }],
      });
      const writable = await handle.createWritable();
      await writable.write(text);
      await writable.close();
      return 'picker';
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') throw err;
      // fall through to the download path
    }
  }
  const blob = new Blob([text], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = suggestedName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  return 'download';
}

const OPERATIONS: KpiOperation[] = ['count', 'uniqueCount', 'sum', 'average', 'min', 'max'];
const CHART_TYPES: ChartType[] = ['column', 'bar', 'line', 'donut'];
const CHART_TYPE_LABEL: Record<ChartType, Record<Lang2, string>> = {
  column: { en: 'Columns', ar: 'أعمدة' },
  bar: { en: 'Bars', ar: 'أشرطة' },
  line: { en: 'Line', ar: 'خطي' },
  donut: { en: 'Donut', ar: 'دائري' },
};

const KpiCard: React.FC<{
  kpi: KpiDef;
  label: string;
  value: number | null;
  skipped: number;
  lang: Lang2;
  animate: boolean;
}> = ({ kpi, label, value, skipped, lang, animate }) => {
  const tx = TX[lang];
  const animated = useCountUp(value, animate);
  const shown = value === null ? '—' : fmtNum(animated, Number.isInteger(value) ? 0 : 1);
  const pct = achievementPercent(value, kpi.target);
  return (
    <div className="rounded-2xl bg-white border border-[#E5D8DC] p-4 shadow-sm">
      <div className="text-xs font-semibold text-[#5D5A60] truncate">{label}</div>
      <div className="mt-1 text-2xl font-extrabold text-[#7D1828] tabular-nums">{shown}</div>
      {kpi.target !== null && (
        <div className="mt-2 text-xs text-[#5D5A60] space-y-0.5">
          <div>
            {tx.targetShort}: <span className="tabular-nums">{fmtNum(kpi.target)}</span>
          </div>
          <div>
            {tx.achievement}:{' '}
            <span className="tabular-nums font-semibold">{pct === null ? '—' : `${pct.toFixed(1)}%`}</span>
          </div>
        </div>
      )}
      {kpi.target === null && <div className="mt-2 text-xs text-[#5D5A60]">{tx.noTarget}</div>}
      {skipped > 0 && (
        <div className="mt-2 text-[11px] text-[#9C3346]">
          {fmtNum(skipped)} {tx.skipped}
        </div>
      )}
    </div>
  );
};

export const CustomDashboardPage: React.FC<CustomDashboardPageProps> = ({ lang: appLang, statsEnabled }) => {
  const lang: Lang2 = appLang === 'ar' ? 'ar' : 'en';
  const tx = TX[lang];
  const isRtl = lang === 'ar';
  const otherLang: Lang2 = lang === 'ar' ? 'en' : 'ar';

  const [registry, setRegistry] = useState<RegistryEntry[]>(() => listDashboards());
  const [config, setConfig] = useState<DashboardConfigV1 | null>(null);
  const [table, setTable] = useState<LoadedFile | null>(null);
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<{ type: 'ok' | 'error' | 'info'; text: string } | null>(null);
  const [importPreview, setImportPreview] = useState<{ config: DashboardConfigV1; warnings: string[] } | null>(null);
  const [backups, setBackups] = useState<BackupEntry[]>([]);
  const [newChart, setNewChart] = useState<{
    kind: ChartKind;
    column: string;
    groupColumns: string[];
    titleAr: string;
    titleEn: string;
    chartType: ChartType;
  }>({ kind: 'dimension', column: '', groupColumns: [], titleAr: '', titleEn: '', chartType: 'column' });
  const [newKpi, setNewKpi] = useState<{
    column: string;
    operation: KpiOperation;
    labelAr: string;
    labelEn: string;
    target: string;
  }>({ column: '', operation: 'count', labelAr: '', labelEn: '', target: '' });

  const fileRef = useRef<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const importInputRef = useRef<HTMLInputElement | null>(null);

  // Restore last opened dashboard on mount
  useEffect(() => {
    const list = listDashboards();
    setRegistry(list);
    if (list.length) {
      const first = loadDashboard(list[0].dashboardId);
      if (first) setConfig(first);
    }
  }, []);

  // Autosave every change to this dashboard only
  useEffect(() => {
    if (!config) return;
    saveDashboard(config);
    setRegistry(listDashboards());
  }, [config]);

  // Refresh backups when dashboard changes
  useEffect(() => {
    setBackups(config ? listBackups(config.dashboardId) : []);
  }, [config?.dashboardId]);

  const update = (mutator: (c: DashboardConfigV1) => DashboardConfigV1) =>
    setConfig((prev) => (prev ? mutator(prev) : prev));

  const columns = table?.columns ?? [];
  const columnByName = useMemo(() => new Map(columns.map((c) => [c.name, c])), [columns]);
  const fieldLabel = (col: string): string => {
    const l = config?.fieldLabels[col];
    return (l && (l[lang] || l[otherLang])) || col;
  };

  // ----- dashboard management -----
  const handleCreate = () => {
    const n = registry.length + 1;
    const cfg = createEmptyConfig(`${tx.newName} ${n}`);
    setTable(null);
    setConfig(cfg);
    setStatus({ type: 'info', text: tx.noFile });
  };

  const handleSelect = (id: string) => {
    const cfg = loadDashboard(id);
    if (!cfg) {
      setStatus({ type: 'error', text: tx.ERR_GENERIC });
      return;
    }
    setTable(null);
    fileRef.current = null;
    setConfig(cfg);
    setStatus({ type: 'info', text: cfg.source.fileName ? tx.reconnect : tx.noFile });
  };

  const handleDelete = () => {
    if (!config) return;
    if (!window.confirm(tx.confirmDelete)) return;
    deleteDashboard(config.dashboardId);
    const list = listDashboards();
    setRegistry(list);
    setTable(null);
    fileRef.current = null;
    if (list.length) {
      setConfig(loadDashboard(list[0].dashboardId));
    } else {
      setConfig(null);
    }
  };

  // ----- data file -----
  const loadFile = async (file: File, sheet?: string | null) => {
    setLoading(true);
    setStatus({ type: 'info', text: tx.loading });
    try {
      const loaded = await loadTableFile(file, sheet);
      fileRef.current = file;
      setTable(loaded);
      update((c) => ({
        ...c,
        source: { type: 'local-file', fileName: file.name.replace(/[\\/]/g, '_'), sheet: loaded.sheet },
      }));
      setStatus({
        type: 'ok',
        text: `${tx.loaded} ${formatWesternNumber(loaded.rows.length)} ${tx.records2}${loaded.sheet ? ` — ${loaded.sheet}` : ''}.`,
      });
    } catch (err) {
      setTable(null);
      setStatus({ type: 'error', text: mapLoadError(lang, err) });
    } finally {
      setLoading(false);
    }
  };

  // ----- export / import -----
  const handleExport = async () => {
    if (!config) return;
    try {
      const text = serializeDashboardConfig(config);
      const how = await saveTextFile(text, suggestDefaultFileName(config));
      setStatus({ type: 'ok', text: how === 'download' ? `${tx.exported} ${tx.exportFallback}` : tx.exported });
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
      setStatus({ type: 'error', text: tx.ERR_GENERIC });
    }
  };

  const handleImportFile = async (file: File) => {
    if (file.size > LIMITS.maxFileBytes) {
      setStatus({ type: 'error', text: tx.ERR_FILE_TOO_LARGE });
      return;
    }
    try {
      const text = await file.text();
      const result = parseDashboardConfigText(text);
      if (!result.ok) {
        setImportPreview(null);
        setStatus({ type: 'error', text: errorText(lang, result.errors) });
        return;
      }
      setImportPreview({ config: result.value, warnings: result.warnings });
      setStatus({ type: 'ok', text: tx.importOk });
    } catch {
      setStatus({ type: 'error', text: tx.ERR_INVALID_JSON });
    }
  };

  const confirmImport = (mode: 'new' | 'replace') => {
    if (!importPreview) return;
    if (mode === 'new') {
      const cfg: DashboardConfigV1 = { ...importPreview.config, dashboardId: makeId() };
      saveDashboard(cfg);
      setConfig(cfg);
    } else {
      if (!config) return;
      if (!window.confirm(tx.confirmReplace)) return;
      pushBackup(config);
      const cfg: DashboardConfigV1 = { ...importPreview.config, dashboardId: config.dashboardId };
      setConfig(cfg);
    }
    setTable(null);
    fileRef.current = null;
    setImportPreview(null);
    setStatus({ type: 'info', text: tx.reconnect });
  };

  // ----- backups -----
  const handleSnapshot = () => {
    if (!config) return;
    pushBackup(config);
    setBackups(listBackups(config.dashboardId));
    setStatus({ type: 'ok', text: tx.savedBackup });
  };

  const handleRestore = (entry: BackupEntry) => {
    if (!config) return;
    pushBackup(config);
    setConfig({ ...entry.config, dashboardId: config.dashboardId, updatedAt: new Date().toISOString() });
    setBackups(listBackups(config.dashboardId));
    setStatus({ type: 'ok', text: tx.restored });
  };

  // ----- filters -----
  const filterSpec = useMemo(
    () => ({
      dateColumn: config?.dateColumn ?? null,
      dateFrom: config?.filters.dateFrom ?? '',
      dateTo: config?.filters.dateTo ?? '',
      equals: config?.filters.equals ?? {},
    }),
    [config],
  );

  const toggleEquals = (col: string, key: string) => {
    update((c) => {
      const eq = { ...c.filters.equals };
      if (eq[col] === key) delete eq[col];
      else eq[col] = key;
      return { ...c, filters: { ...c.filters, equals: eq } };
    });
  };

  const removeEquals = (col: string) =>
    update((c) => {
      const eq = { ...c.filters.equals };
      delete eq[col];
      return { ...c, filters: { ...c.filters, equals: eq } };
    });

  const clearFilters = () =>
    update((c) => ({ ...c, filters: { dateFrom: '', dateTo: '', equals: {} } }));

  // ----- computed data -----
  const computed = useMemo(() => {
    if (!config || !table) return null;
    const filtered = applyTableFilters(table.rows, filterSpec);
    const rows: TableRecord[] = filtered.rows;
    const colSet = new Set(table.columns.map((c) => c.name));

    const chartData = new Map<string, { data: DatumOut[] | null; missing: boolean }>();
    for (const ch of config.charts) {
      if (ch.kind === 'dimension') {
        if (!ch.column || !colSet.has(ch.column)) {
          chartData.set(ch.chartId, { data: null, missing: true });
          continue;
        }
        const isDate = table.columns.find((c) => c.name === ch.column)?.kind === 'date';
        chartData.set(ch.chartId, { data: countByColumn(rows, ch.column, isDate), missing: false });
      } else {
        const cols = (ch.columns ?? []).filter((c) => colSet.has(c));
        if (!cols.length) {
          chartData.set(ch.chartId, { data: null, missing: true });
          continue;
        }
        chartData.set(ch.chartId, { data: sumBinaryColumns(rows, cols), missing: false });
      }
    }

    const kpiData = new Map<string, { value: number | null; skipped: number; missing: boolean }>();
    for (const k of config.kpis) {
      if (!colSet.has(k.column)) {
        kpiData.set(k.kpiId, { value: null, skipped: 0, missing: true });
        continue;
      }
      const r = computeKpi(rows, k.column, k.operation);
      kpiData.set(k.kpiId, { ...r, missing: false });
    }

    const bounds = config.dateColumn && colSet.has(config.dateColumn) ? dateBounds(table.rows, config.dateColumn) : null;
    return { rows, excluded: filtered.excludedInvalidDate, chartData, kpiData, bounds };
  }, [config, table, filterSpec]);

  // ----- builders -----
  const addChart = () => {
    if (!config) return;
    const titleOk = newChart.titleAr.trim() || newChart.titleEn.trim();
    if (!titleOk) {
      setStatus({ type: 'error', text: tx.chooseOneField });
      return;
    }
    if (newChart.kind === 'dimension' && !newChart.column) {
      setStatus({ type: 'error', text: tx.chooseOneField });
      return;
    }
    if (newChart.kind === 'group' && !newChart.groupColumns.length) {
      setStatus({ type: 'error', text: tx.needYesFields });
      return;
    }
    const def: ChartDef = {
      chartId: makeId('chart'),
      kind: newChart.kind,
      title: { ar: newChart.titleAr.trim(), en: newChart.titleEn.trim() },
      chartType: newChart.chartType,
      visible: true,
      fullWidth: false,
    };
    if (newChart.kind === 'dimension') def.column = newChart.column;
    else def.columns = [...newChart.groupColumns];
    update((c) => ({ ...c, charts: [...c.charts, def].slice(0, LIMITS.maxCharts) }));
    setNewChart((p) => ({ ...p, titleAr: '', titleEn: '' }));
  };

  const patchChart = (id: string, patch: Partial<ChartDef>) =>
    update((c) => ({ ...c, charts: c.charts.map((ch) => (ch.chartId === id ? { ...ch, ...patch } : ch)) }));

  const moveChart = (id: string, dir: -1 | 1) =>
    update((c) => {
      const idx = c.charts.findIndex((ch) => ch.chartId === id);
      const target = idx + dir;
      if (idx < 0 || target < 0 || target >= c.charts.length) return c;
      const next = [...c.charts];
      [next[idx], next[target]] = [next[target], next[idx]];
      return { ...c, charts: next };
    });

  const removeChart = (id: string) =>
    update((c) => ({ ...c, charts: c.charts.filter((ch) => ch.chartId !== id) }));

  const addKpi = () => {
    if (!config || !newKpi.column) return;
    const target = newKpi.target.trim() === '' ? null : Number(newKpi.target);
    if (target !== null && !Number.isFinite(target)) return;
    const def: KpiDef = {
      kpiId: makeId('kpi'),
      column: newKpi.column,
      operation: newKpi.operation,
      label: { ar: newKpi.labelAr.trim(), en: newKpi.labelEn.trim() },
      target,
    };
    update((c) => ({ ...c, kpis: [...c.kpis, def].slice(0, LIMITS.maxKpis) }));
    setNewKpi((p) => ({ ...p, labelAr: '', labelEn: '', target: '' }));
  };

  const removeKpi = (id: string) => update((c) => ({ ...c, kpis: c.kpis.filter((k) => k.kpiId !== id) }));

  const setLabel = (col: string, which: Lang2, value: string) =>
    update((c) => {
      const cur = c.fieldLabels[col] ?? { ar: '', en: '' };
      const labels = { ...c.fieldLabels, [col]: { ...cur, [which]: value.slice(0, 200) } };
      return { ...c, fieldLabels: labels };
    });

  const showValues = !!config && config.layout.showValues && statsEnabled;
  const gridCols = config?.layout.columns === 1 ? 'grid-cols-1' : 'grid-cols-1 lg:grid-cols-2';
  const visibleCharts = config ? config.charts.filter((c) => c.visible) : [];
  const hiddenCount = config ? config.charts.length - visibleCharts.length : 0;
  const activeEq = config ? Object.entries(config.filters.equals) : [];
  const hasFilters = activeEq.length > 0 || !!config?.filters.dateFrom || !!config?.filters.dateTo;

  const chartTitle = (ch: ChartDef): string => {
    const own = ch.title[lang].trim() || ch.title[otherLang].trim();
    if (own) return own;
    if (ch.kind === 'dimension' && ch.column) return fieldLabel(ch.column);
    return (ch.columns ?? []).map(fieldLabel).join(', ') || '—';
  };

  const binaryColumns = columns.filter((c) => c.kind === 'binary').map((c) => c.name);
  const dimensionOptions = columns.filter((c) => c.kind !== 'empty');

  return (
    <div dir={isRtl ? 'rtl' : 'ltr'} className="space-y-5">
      {/* HEADER */}
      <header
        style={{ borderRadius: '22px', background: 'linear-gradient(135deg, #7D1828 0%, #9C3346 100%)' }}
        className="px-5 sm:px-7 py-5 text-white shadow-lg"
      >
        <h1 className="text-lg sm:text-2xl font-extrabold tracking-tight">{tx.title}</h1>
        <p className="text-xs sm:text-sm text-white/85 mt-0.5">{tx.subtitle}</p>
      </header>

      {/* DASHBOARD MANAGEMENT */}
      <section className="rounded-[22px] border border-[#D7B2B9] bg-white/70 p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-end gap-3">
          <label className="flex flex-col gap-1 text-xs font-semibold text-[#5D5A60]">
            {tx.selectDashboard}
            <select
              className="min-w-[200px] rounded-xl border border-[#D7B2B9] bg-white px-3 py-2 text-sm"
              value={config?.dashboardId ?? ''}
              onChange={(e) => handleSelect(e.target.value)}
              disabled={!registry.length}
            >
              {!config && <option value="">—</option>}
              {registry.map((e) => (
                <option key={e.dashboardId} value={e.dashboardId}>
                  {e.name}
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            onClick={handleCreate}
            className="inline-flex items-center gap-2 rounded-xl bg-[#7D1828] px-3.5 py-2 text-sm font-semibold text-white hover:bg-[#9C3346] focus-visible:outline-2 focus-visible:outline-[#7D1828] transition-colors"
          >
            <FilePlus className="w-4 h-4" aria-hidden="true" />
            {tx.create}
          </button>
          {config && (
            <>
              <label className="flex flex-col gap-1 text-xs font-semibold text-[#5D5A60] min-w-[200px] flex-1">
                {tx.dashboardName}
                <input
                  className="rounded-xl border border-[#D7B2B9] bg-white px-3 py-2 text-sm"
                  value={config.name}
                  maxLength={LIMITS.maxText}
                  onChange={(e) => update((c) => ({ ...c, name: e.target.value }))}
                />
              </label>
              <button
                type="button"
                onClick={handleDelete}
                className="inline-flex items-center gap-2 rounded-xl border border-[#D7B2B9] bg-white px-3.5 py-2 text-sm font-semibold text-[#9C3346] hover:bg-[#F3F4F6] transition-colors"
              >
                <Trash2 className="w-4 h-4" aria-hidden="true" />
                {tx.delete}
              </button>
            </>
          )}
        </div>

        {!config && <p className="text-sm text-[#5D5A60]">{tx.noDashboards}</p>}

        {config && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleExport}
              className="inline-flex items-center gap-2 rounded-xl bg-white border border-[#D7B2B9] px-3 py-2 text-xs sm:text-sm font-semibold text-[#7D1828] hover:bg-[#F3F4F6] transition-colors"
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              {tx.exportCfg}
            </button>
            <button
              type="button"
              onClick={() => importInputRef.current?.click()}
              className="inline-flex items-center gap-2 rounded-xl bg-white border border-[#D7B2B9] px-3 py-2 text-xs sm:text-sm font-semibold text-[#7D1828] hover:bg-[#F3F4F6] transition-colors"
            >
              <Upload className="w-4 h-4" aria-hidden="true" />
              {tx.importCfg}
            </button>
            <input
              ref={importInputRef}
              type="file"
              accept=".json,application/json"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void handleImportFile(f);
                e.target.value = '';
              }}
            />
          </div>
        )}

        {status && (
          <p
            role="status"
            className={`text-sm rounded-xl px-3 py-2 ${
              status.type === 'error'
                ? 'bg-[#FDECEC] text-[#9C3346]'
                : status.type === 'ok'
                  ? 'bg-[#E8F7F5] text-[#1E6E66]'
                  : 'bg-[#F3F4F6] text-[#25252A]'
            }`}
          >
            {status.text}
          </p>
        )}

        {/* IMPORT PREVIEW */}
        {importPreview && (
          <div className="rounded-2xl border border-[#D7B2B9] bg-white p-4 space-y-3">
            <h2 className="text-sm font-bold text-[#7D1828]">{tx.importPreview}</h2>
            <dl className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-sm">
              <div>
                <dt className="text-xs text-[#5D5A60]">{tx.previewName}</dt>
                <dd className="font-semibold">{importPreview.config.name}</dd>
              </div>
              <div>
                <dt className="text-xs text-[#5D5A60]">{tx.previewSource}</dt>
                <dd className="font-semibold break-all">
                  {importPreview.config.source.fileName || '—'}
                  {importPreview.config.source.sheet ? ` · ${importPreview.config.source.sheet}` : ''}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#5D5A60]">{tx.previewCounts}</dt>
                <dd className="font-semibold tabular-nums">
                  {importPreview.config.charts.length} / {importPreview.config.kpis.length} /{' '}
                  {Object.keys(importPreview.config.filters.equals).length}
                </dd>
              </div>
            </dl>
            <p className="text-xs text-[#5D5A60]">{tx.reconnect}</p>
            {importPreview.warnings.length > 0 && (
              <p className="text-xs text-[#9C3346]">{importPreview.warnings.join(', ')}</p>
            )}
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => confirmImport('new')}
                className="rounded-xl bg-[#7D1828] px-3.5 py-2 text-sm font-semibold text-white hover:bg-[#9C3346] transition-colors"
              >
                {tx.importAsNew}
              </button>
              {config && (
                <button
                  type="button"
                  onClick={() => confirmImport('replace')}
                  className="rounded-xl border border-[#7D1828] px-3.5 py-2 text-sm font-semibold text-[#7D1828] hover:bg-[#F3F4F6] transition-colors"
                >
                  {tx.importReplace}
                </button>
              )}
              <button
                type="button"
                onClick={() => setImportPreview(null)}
                className="rounded-xl border border-[#D7B2B9] px-3.5 py-2 text-sm font-semibold text-[#5D5A60] hover:bg-[#F3F4F6] transition-colors"
              >
                {tx.cancel}
              </button>
            </div>
          </div>
        )}
      </section>

      {config && (
        <>
          {/* DATA SOURCE */}
          <section className="rounded-[22px] border border-[#D7B2B9] bg-white/70 p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={loading}
                className="inline-flex items-center gap-2 rounded-xl bg-[#7D1828] px-3.5 py-2 text-sm font-semibold text-white hover:bg-[#9C3346] disabled:opacity-60 transition-colors"
              >
                <Upload className="w-4 h-4" aria-hidden="true" />
                {tx.chooseFile}
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".xlsx,.xls,.csv,.json"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) void loadFile(f);
                  e.target.value = '';
                }}
              />
              {table && table.sheetNames.length > 1 && (
                <label className="flex items-center gap-2 text-sm">
                  <span className="font-semibold text-[#5D5A60]">{tx.sheet}</span>
                  <select
                    className="rounded-xl border border-[#D7B2B9] bg-white px-3 py-1.5 text-sm"
                    value={table.sheet ?? ''}
                    onChange={(e) => {
                      if (fileRef.current) void loadFile(fileRef.current, e.target.value);
                    }}
                  >
                    {table.sheetNames.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              <span className="text-xs text-[#5D5A60]">{tx.fileHint}</span>
            </div>
            {!table && <p className="text-sm text-[#5D5A60]">{config.source.fileName ? tx.reconnect : tx.noFile}</p>}
            {table && (
              <p className="text-sm">
                <span className="font-semibold">{config.source.fileName}</span> ·{' '}
                <span className="tabular-nums">{formatWesternNumber(table.rows.length)}</span> {tx.records}
              </p>
            )}

            {/* FIELD PROFILE */}
            {table && (
              <details className="rounded-xl border border-[#E5D8DC] bg-white p-3">
                <summary className="cursor-pointer text-sm font-bold text-[#7D1828]">{tx.profile}</summary>
                <div className="mt-3 overflow-x-auto">
                  <table className="min-w-full text-xs">
                    <thead>
                      <tr className="text-start text-[#5D5A60]">
                        <th className="p-2 text-start">{tx.field}</th>
                        <th className="p-2 text-start">{tx.labelAr}</th>
                        <th className="p-2 text-start">{tx.labelEn}</th>
                        <th className="p-2 text-start">{tx.kind}</th>
                        <th className="p-2 text-start">{tx.filled}</th>
                        <th className="p-2 text-start">{tx.samples}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {table.columns.map((col) => {
                        const label = config.fieldLabels[col.name] ?? { ar: '', en: '' };
                        return (
                          <tr key={col.name} className="border-t border-[#E5D8DC] align-top">
                            <td className="p-2 font-mono break-all">{col.name}</td>
                            <td className="p-2">
                              <input
                                className="w-40 rounded-lg border border-[#D7B2B9] px-2 py-1"
                                value={label.ar}
                                placeholder={suggestLabel(col.name)}
                                onChange={(e) => setLabel(col.name, 'ar', e.target.value)}
                              />
                            </td>
                            <td className="p-2">
                              <input
                                className="w-40 rounded-lg border border-[#D7B2B9] px-2 py-1"
                                value={label.en}
                                placeholder={suggestLabel(col.name)}
                                onChange={(e) => setLabel(col.name, 'en', e.target.value)}
                              />
                              <button
                                type="button"
                                onClick={() => {
                                  const s = suggestLabel(col.name);
                                  setLabel(col.name, 'en', s);
                                }}
                                className="ms-2 text-[#7D1828] underline underline-offset-2"
                              >
                                {tx.suggest}
                              </button>
                            </td>
                            <td className="p-2">{col.kind}</td>
                            <td className="p-2 tabular-nums">
                              {formatWesternNumber(col.nonEmpty)} / {formatWesternNumber(table.rows.length)}
                            </td>
                            <td className="p-2 text-[#5D5A60]">{col.samples.join(' · ')}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </details>
            )}
          </section>

          {/* FILTERS */}
          <section className="rounded-[22px] border border-[#D7B2B9] bg-white/70 p-4 sm:p-5 space-y-3">
            <div className="flex flex-wrap items-end gap-3">
              <label className="flex flex-col gap-1 text-xs font-semibold text-[#5D5A60]">
                {tx.dateColumn}
                <select
                  className="min-w-[180px] rounded-xl border border-[#D7B2B9] bg-white px-3 py-2 text-sm"
                  value={config.dateColumn ?? ''}
                  onChange={(e) => update((c) => ({ ...c, dateColumn: e.target.value || null }))}
                >
                  <option value="">—</option>
                  {dimensionOptions.map((c) => (
                    <option key={c.name} value={c.name}>
                      {fieldLabel(c.name)}
                    </option>
                  ))}
                </select>
              </label>
              <label className="flex flex-col gap-1 text-xs font-semibold text-[#5D5A60]">
                {tx.dateFrom}
                <input
                  type="date"
                  className="rounded-xl border border-[#D7B2B9] bg-white px-3 py-2 text-sm"
                  value={config.filters.dateFrom}
                  min={computed?.bounds?.min}
                  max={computed?.bounds?.max}
                  disabled={!config.dateColumn}
                  onChange={(e) => update((c) => ({ ...c, filters: { ...c.filters, dateFrom: e.target.value } }))}
                />
              </label>
              <label className="flex flex-col gap-1 text-xs font-semibold text-[#5D5A60]">
                {tx.dateTo}
                <input
                  type="date"
                  className="rounded-xl border border-[#D7B2B9] bg-white px-3 py-2 text-sm"
                  value={config.filters.dateTo}
                  min={computed?.bounds?.min}
                  max={computed?.bounds?.max}
                  disabled={!config.dateColumn}
                  onChange={(e) => update((c) => ({ ...c, filters: { ...c.filters, dateTo: e.target.value } }))}
                />
              </label>
              {computed?.bounds && (
                <span className="text-xs text-[#5D5A60] pb-2">
                  {tx.dateRange}: {computed.bounds.min} → {computed.bounds.max}
                </span>
              )}
              <button
                type="button"
                onClick={clearFilters}
                disabled={!hasFilters}
                className="inline-flex items-center gap-2 rounded-xl border border-[#D7B2B9] bg-white px-3 py-2 text-xs sm:text-sm font-semibold text-[#7D1828] hover:bg-[#F3F4F6] disabled:opacity-40 transition-colors"
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
                {tx.resetFilters}
              </button>
            </div>

            {activeEq.length > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold text-[#5D5A60]">{tx.activeFilters}:</span>
                {activeEq.map(([col, val]) => (
                  <button
                    key={col}
                    type="button"
                    onClick={() => removeEquals(col)}
                    className="rounded-full bg-[#7D1828] text-white text-xs px-3 py-1 hover:bg-[#9C3346]"
                    aria-label={`${fieldLabel(col)}: ${val}`}
                  >
                    {fieldLabel(col)}: {val === MISSING_KEY ? tx.missingLabel : val} ×
                  </button>
                ))}
              </div>
            )}

            {table && computed && (
              <p className="text-xs text-[#5D5A60] tabular-nums">
                {tx.shown}: <span className="font-semibold">{formatWesternNumber(computed.rows.length)}</span> /{' '}
                {formatWesternNumber(table.rows.length)}
                {computed.excluded > 0 && (
                  <span className="ms-3 text-[#9C3346]">
                    {tx.excludedDates}: {formatWesternNumber(computed.excluded)}
                  </span>
                )}
              </p>
            )}
          </section>

          {/* KPI CARDS */}
          <section className="rounded-[22px] border border-[#D7B2B9] bg-white/70 p-4 sm:p-5 space-y-4">
            <h2 className="text-sm font-bold text-[#7D1828]">{tx.kpis}</h2>
            <div className="flex flex-wrap items-end gap-3">
              <label className="flex flex-col gap-1 text-xs font-semibold text-[#5D5A60]">
                {tx.kpiField}
                <select
                  className="min-w-[180px] rounded-xl border border-[#D7B2B9] bg-white px-3 py-2 text-sm"
                  value={newKpi.column}
                  onChange={(e) => setNewKpi((p) => ({ ...p, column: e.target.value }))}
                >
                  <option value="">—</option>
                  {columns.map((c) => (
                    <option key={c.name} value={c.name}>
                      {fieldLabel(c.name)}
                    </option>
                  ))}
                </select>
              </label>
              <label className="flex flex-col gap-1 text-xs font-semibold text-[#5D5A60]">
                {tx.operation}
                <select
                  className="rounded-xl border border-[#D7B2B9] bg-white px-3 py-2 text-sm"
                  value={newKpi.operation}
                  onChange={(e) => setNewKpi((p) => ({ ...p, operation: e.target.value as KpiOperation }))}
                >
                  {OPERATIONS.map((op) => (
                    <option key={op} value={op}>
                      {op}
                    </option>
                  ))}
                </select>
              </label>
              <label className="flex flex-col gap-1 text-xs font-semibold text-[#5D5A60]">
                {tx.titleAr}
                <input
                  className="rounded-xl border border-[#D7B2B9] bg-white px-3 py-2 text-sm"
                  value={newKpi.labelAr}
                  onChange={(e) => setNewKpi((p) => ({ ...p, labelAr: e.target.value }))}
                />
              </label>
              <label className="flex flex-col gap-1 text-xs font-semibold text-[#5D5A60]">
                {tx.titleEn}
                <input
                  className="rounded-xl border border-[#D7B2B9] bg-white px-3 py-2 text-sm"
                  value={newKpi.labelEn}
                  onChange={(e) => setNewKpi((p) => ({ ...p, labelEn: e.target.value }))}
                />
              </label>
              <label className="flex flex-col gap-1 text-xs font-semibold text-[#5D5A60]">
                {tx.target}
                <input
                  type="number"
                  className="w-32 rounded-xl border border-[#D7B2B9] bg-white px-3 py-2 text-sm"
                  value={newKpi.target}
                  onChange={(e) => setNewKpi((p) => ({ ...p, target: e.target.value }))}
                />
              </label>
              <button
                type="button"
                onClick={addKpi}
                disabled={!newKpi.column}
                className="rounded-xl bg-[#7D1828] px-3.5 py-2 text-sm font-semibold text-white hover:bg-[#9C3346] disabled:opacity-40 transition-colors"
              >
                {tx.addKpi}
              </button>
            </div>

            {config.kpis.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
                {config.kpis.map((k) => {
                  const d = computed?.kpiData.get(k.kpiId);
                  const label = (k.label[lang] || k.label[otherLang] || `${fieldLabel(k.column)} · ${k.operation}`) as string;
                  return (
                    <div key={k.kpiId} className="relative">
                      {d?.missing ? (
                        <div className="rounded-2xl border border-dashed border-[#9C3346] p-4 text-xs text-[#9C3346]">
                          {label}: {tx.missingColumn}
                        </div>
                      ) : (
                        <KpiCard
                          kpi={k}
                          label={label}
                          value={d?.value ?? null}
                          skipped={d?.skipped ?? 0}
                          lang={lang}
                          animate={true}
                        />
                      )}
                      <button
                        type="button"
                        onClick={() => removeKpi(k.kpiId)}
                        aria-label={tx.remove}
                        className="absolute top-2 end-2 p-1 rounded-lg text-[#5D5A60] hover:bg-[#F3F4F6]"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* CHART BUILDER */}
          <section className="rounded-[22px] border border-[#D7B2B9] bg-white/70 p-4 sm:p-5 space-y-4">
            <h2 className="text-sm font-bold text-[#7D1828]">{tx.addChart}</h2>
            <div className="flex flex-wrap items-end gap-3">
              <label className="flex flex-col gap-1 text-xs font-semibold text-[#5D5A60]">
                {tx.sourceKind}
                <select
                  className="min-w-[220px] rounded-xl border border-[#D7B2B9] bg-white px-3 py-2 text-sm"
                  value={newChart.kind}
                  onChange={(e) => setNewChart((p) => ({ ...p, kind: e.target.value as ChartKind }))}
                >
                  <option value="dimension">{tx.byField}</option>
                  <option value="group">{tx.byGroup}</option>
                </select>
              </label>
              {newChart.kind === 'dimension' ? (
                <label className="flex flex-col gap-1 text-xs font-semibold text-[#5D5A60]">
                  {tx.field2}
                  <select
                    className="min-w-[200px] rounded-xl border border-[#D7B2B9] bg-white px-3 py-2 text-sm"
                    value={newChart.column}
                    onChange={(e) => setNewChart((p) => ({ ...p, column: e.target.value }))}
                  >
                    <option value="">—</option>
                    {dimensionOptions.map((c) => (
                      <option key={c.name} value={c.name}>
                        {fieldLabel(c.name)}
                      </option>
                    ))}
                  </select>
                </label>
              ) : (
                <fieldset className="flex flex-col gap-1 text-xs font-semibold text-[#5D5A60] max-w-md">
                  <legend>{tx.groupColumns}</legend>
                  {binaryColumns.length === 0 && <span className="font-normal">{tx.noBinary}</span>}
                  <div className="flex flex-wrap gap-2">
                    {binaryColumns.map((c) => {
                      const checked = newChart.groupColumns.includes(c);
                      return (
                        <label
                          key={c}
                          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-normal cursor-pointer ${
                            checked ? 'bg-[#7D1828] text-white border-[#7D1828]' : 'bg-white border-[#D7B2B9]'
                          }`}
                        >
                          <input
                            type="checkbox"
                            className="sr-only"
                            checked={checked}
                            onChange={() =>
                              setNewChart((p) => ({
                                ...p,
                                groupColumns: checked
                                  ? p.groupColumns.filter((x) => x !== c)
                                  : [...p.groupColumns, c],
                              }))
                            }
                          />
                          {fieldLabel(c)}
                        </label>
                      );
                    })}
                  </div>
                </fieldset>
              )}
              <label className="flex flex-col gap-1 text-xs font-semibold text-[#5D5A60]">
                {tx.titleAr}
                <input
                  className="rounded-xl border border-[#D7B2B9] bg-white px-3 py-2 text-sm"
                  value={newChart.titleAr}
                  onChange={(e) => setNewChart((p) => ({ ...p, titleAr: e.target.value }))}
                />
              </label>
              <label className="flex flex-col gap-1 text-xs font-semibold text-[#5D5A60]">
                {tx.titleEn}
                <input
                  className="rounded-xl border border-[#D7B2B9] bg-white px-3 py-2 text-sm"
                  value={newChart.titleEn}
                  onChange={(e) => setNewChart((p) => ({ ...p, titleEn: e.target.value }))}
                />
              </label>
              <label className="flex flex-col gap-1 text-xs font-semibold text-[#5D5A60]">
                {tx.chartStyle}
                <select
                  className="rounded-xl border border-[#D7B2B9] bg-white px-3 py-2 text-sm"
                  value={newChart.chartType}
                  onChange={(e) => setNewChart((p) => ({ ...p, chartType: e.target.value as ChartType }))}
                >
                  {CHART_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {CHART_TYPE_LABEL[t][lang]}
                    </option>
                  ))}
                </select>
              </label>
              <button
                type="button"
                onClick={addChart}
                className="rounded-xl bg-[#7D1828] px-3.5 py-2 text-sm font-semibold text-white hover:bg-[#9C3346] transition-colors"
              >
                {tx.add}
              </button>
            </div>

            {/* LAYOUT */}
            <div className="flex flex-wrap items-center gap-4 text-sm">
              <span className="font-semibold text-[#5D5A60]">{tx.layout}</span>
              <label className="inline-flex items-center gap-2">
                <input
                  type="radio"
                  name="cols"
                  checked={config.layout.columns === 1}
                  onChange={() => update((c) => ({ ...c, layout: { ...c.layout, columns: 1 } }))}
                />
                {tx.oneCol}
              </label>
              <label className="inline-flex items-center gap-2">
                <input
                  type="radio"
                  name="cols"
                  checked={config.layout.columns === 2}
                  onChange={() => update((c) => ({ ...c, layout: { ...c.layout, columns: 2 } }))}
                />
                {tx.twoCol}
              </label>
              <label className="inline-flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={config.layout.showValues}
                  onChange={(e) => update((c) => ({ ...c, layout: { ...c.layout, showValues: e.target.checked } }))}
                />
                {tx.showValues}
              </label>
              <button
                type="button"
                onClick={handleSnapshot}
                className="inline-flex items-center gap-2 rounded-xl bg-white border border-[#D7B2B9] px-3 py-1.5 text-xs font-semibold text-[#7D1828] hover:bg-[#F3F4F6]"
              >
                <Save className="w-3.5 h-3.5" aria-hidden="true" />
                {tx.saveSnapshot}
              </button>
            </div>

            {/* CHART LIST */}
            {config.charts.length > 0 && (
              <ul className="space-y-2">
                {config.charts.map((ch, i) => (
                  <li
                    key={ch.chartId}
                    className="flex flex-wrap items-center gap-2 rounded-xl border border-[#E5D8DC] bg-white px-3 py-2 text-sm"
                  >
                    <span className="font-semibold me-auto min-w-0 truncate">{chartTitle(ch)}</span>
                    <select
                      aria-label={tx.chartStyle}
                      className="rounded-lg border border-[#D7B2B9] px-2 py-1 text-xs"
                      value={ch.chartType}
                      onChange={(e) => patchChart(ch.chartId, { chartType: e.target.value as ChartType })}
                    >
                      {CHART_TYPES.map((t) => (
                        <option key={t} value={t}>
                          {CHART_TYPE_LABEL[t][lang]}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      aria-label={ch.visible ? tx.hide : tx.show}
                      title={ch.visible ? tx.hide : tx.show}
                      onClick={() => patchChart(ch.chartId, { visible: !ch.visible })}
                      className="p-1.5 rounded-lg hover:bg-[#F3F4F6]"
                    >
                      {ch.visible ? <EyeOff className="w-4 h-4" aria-hidden="true" /> : <Eye className="w-4 h-4" aria-hidden="true" />}
                    </button>
                    <button
                      type="button"
                      aria-label={tx.fullWidth}
                      title={tx.fullWidth}
                      onClick={() => patchChart(ch.chartId, { fullWidth: !ch.fullWidth })}
                      className="p-1.5 rounded-lg hover:bg-[#F3F4F6]"
                    >
                      {ch.fullWidth ? <Minimize2 className="w-4 h-4" aria-hidden="true" /> : <Maximize2 className="w-4 h-4" aria-hidden="true" />}
                    </button>
                    <button
                      type="button"
                      aria-label={tx.up}
                      disabled={i === 0}
                      onClick={() => moveChart(ch.chartId, -1)}
                      className="p-1.5 rounded-lg hover:bg-[#F3F4F6] disabled:opacity-30"
                    >
                      <ArrowUp className="w-4 h-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      aria-label={tx.down}
                      disabled={i === config.charts.length - 1}
                      onClick={() => moveChart(ch.chartId, 1)}
                      className="p-1.5 rounded-lg hover:bg-[#F3F4F6] disabled:opacity-30"
                    >
                      <ArrowDown className="w-4 h-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      aria-label={tx.remove}
                      onClick={() => removeChart(ch.chartId)}
                      className="p-1.5 rounded-lg text-[#9C3346] hover:bg-[#F3F4F6]"
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* RENDERED CHARTS */}
          <section aria-label={tx.charts} className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-[#7D1828]">{tx.charts}</h2>
              <span className="text-xs text-[#5D5A60]">{tx.clickToFilter}</span>
            </div>
            {config.charts.length === 0 && <p className="text-sm text-[#5D5A60]">{tx.noCharts}</p>}
            {hiddenCount > 0 && (
              <button
                type="button"
                onClick={() => update((c) => ({ ...c, charts: c.charts.map((ch) => ({ ...ch, visible: true })) }))}
                className="text-xs font-semibold text-[#7D1828] underline underline-offset-2"
              >
                {tx.show} ({hiddenCount})
              </button>
            )}
            <div className={`grid gap-4 ${gridCols}`}>
              {visibleCharts.map((ch) => {
                const d = computed?.chartData.get(ch.chartId);
                const isGroup = ch.kind === 'group';
                const isDateChart =
                  !isGroup && !!ch.column && table?.columns.find((c) => c.name === ch.column)?.kind === 'date';
                const activeKey = !isGroup && ch.column ? config.filters.equals[ch.column] ?? null : null;
                return (
                  <article
                    key={ch.chartId}
                    className={`rounded-[18px] bg-white border border-[#E5D8DC] p-4 shadow-sm ${ch.fullWidth ? 'lg:col-span-2' : ''}`}
                  >
                    <h3 className="text-sm font-bold mb-3">{chartTitle(ch)}</h3>
                    {d?.missing || (!table && !d) ? (
                      <p className="py-8 text-center text-sm text-[#9C3346]">
                        {table ? tx.missingColumn : tx.noFile}
                      </p>
                    ) : (
                      <SimpleChart
                        data={d?.data ?? []}
                        labelFor={isGroup ? fieldLabel : (k) => k}
                        chartType={ch.chartType}
                        labels={{ missing: tx.missingLabel, other: tx.otherLabel, noData: tx.noData }}
                        onSelect={!isGroup && !isDateChart && ch.column ? (k) => toggleEquals(ch.column as string, k) : undefined}
                        activeKey={activeKey}
                        isRtl={isRtl}
                        showValues={showValues}
                      />
                    )}
                  </article>
                );
              })}
            </div>
          </section>

          {/* BACKUPS */}
          <section className="rounded-[22px] border border-[#D7B2B9] bg-white/70 p-4 sm:p-5 space-y-3">
            <h2 className="text-sm font-bold text-[#7D1828]">{tx.backups}</h2>
            {backups.length === 0 && <p className="text-sm text-[#5D5A60]">{tx.noBackups}</p>}
            <ul className="space-y-2">
              {backups.map((b) => (
                <li
                  key={b.savedAt}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E5D8DC] bg-white px-3 py-2 text-sm"
                >
                  <span className="tabular-nums">
                    {b.name} · {new Date(b.savedAt).toLocaleString(lang === 'ar' ? 'ar' : 'en')}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleRestore(b)}
                    className="rounded-lg border border-[#7D1828] px-2.5 py-1 text-xs font-semibold text-[#7D1828] hover:bg-[#F3F4F6]"
                  >
                    {tx.restore}
                  </button>
                </li>
              ))}
            </ul>
          </section>

          <p className="text-xs text-[#5D5A60]">{tx.saved}</p>
        </>
      )}
      {loading && <span className="sr-only" role="status">{tx.loading}</span>}
    </div>
  );
};

export default CustomDashboardPage;
