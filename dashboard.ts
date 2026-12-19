export type Language = 'en' | 'ar';

export type GenderValue = 'Male' | 'Female';
export type CategoryValue = 'Man' | 'Woman' | 'Boy' | 'Girl';

export type ChartType = 'column' | 'bar' | 'line' | 'donut';

export type ConnectionSourceType = 'kobo' | 'local' | 'gdrive' | 'onedrive' | 'url';

export type ServiceIndicatorId =
  | 'svc_awareness_session_yn'
  | 'svc_dry_food_yn'
  | 'svc_dignity_kit_yn'
  | 'svc_emergency_free_call_yn'
  | 'svc_cash_medical_referral_yn'
  | 'svc_first_aid_yn'
  | 'svc_meal_voucher_yn'
  | 'svc_crisis_counselling_yn'
  | 'svc_cash_transportation_yn';

export type TargetsConfig = Record<ServiceIndicatorId, number>;

export type ChartId =
  | 'countByDay'
  | 'countByCategory'
  | 'countByGender'
  | 'countByAgeGroup'
  | 'countByNationality'
  | 'countByEmployee'
  | 'servicesMain'
  | 'servicesByGender'
  | 'servicesByCategory'
  | 'risksMain'
  | 'risksByGender'
  | 'risksByCategory'
  | 'motivationsMain'
  | 'motivationsByGender'
  | 'motivationsByCategory'
  | 'futureMain'
  | 'futureByGender'
  | 'futureByCategory';

export interface BeneficiaryRow {
  id: string;
  parentId: string;
  parentUuid: string;
  casePhotoId: string;
  caseIndex: string;
  date: string; // YYYY-MM-DD
  governorate: string;
  district: string;
  subDistrict: string;
  site: string;
  employee: string;
  nationality: string;
  category: CategoryValue | '';
  gender: GenderValue | '';
  ageGroup: string;
  voucherUsed: 0 | 1;
  svc: Record<ServiceIndicatorId, 0 | 1>;
  risk: Record<string, 0 | 1>;
  mot: Record<string, 0 | 1>;
  referrals: Record<string, 0 | 1>;
  futureIntention: string;
}

export interface FilterState {
  dateFrom: string;
  dateTo: string;
  governorate: string;
  district: string;
  site: string;
  employee: string;
  nationality: string;
  category: string;
  gender: string;
  ageGroup: string;
  service: string;
  risk: string;
  motivation: string;
  futurePlan: string;
}

export interface ChartDatum {
  key: string;
  label: string;
  count: number;
  percent: number;
  color?: string;
}

export interface KoboParsedUrl {
  valid: boolean;
  origin: string;
  assetUid: string;
  exportSettingUid: string;
  format: 'json' | 'xlsx' | 'xls' | 'csv';
  limit: number | null;
  isExportSetting: boolean;
}

export interface SavedConnectionConfig {
  sourceType: ConnectionSourceType;
  url: string;
  autoSyncMinutes: number;
}

export interface KpiSummary {
  totalRecords: number;
  men: number;
  women: number;
  boys: number;
  girls: number;
  mealVouchers: number;
  serviceCounts: Record<ServiceIndicatorId, number>;
}

export interface AnalyticsResult {
  kpis: KpiSummary;
  charts: Record<ChartId, ChartDatum[]>;
}
