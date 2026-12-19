import {
  MOTIVATION_DEFINITIONS,
  RISK_DEFINITIONS,
  SERVICE_DEFINITIONS,
} from '../data/dataDictionary';
import type {
  AnalyticsResult,
  BeneficiaryRow,
  CategoryValue,
  ChartDatum,
  ChartId,
  FilterState,
  GenderValue,
  ServiceIndicatorId,
} from '../types/dashboard';

export const EMPTY_FILTERS: FilterState = {
  dateFrom: '',
  dateTo: '',
  governorate: '',
  district: '',
  site: '',
  employee: '',
  nationality: '',
  category: '',
  gender: '',
  ageGroup: '',
  service: '',
  risk: '',
  motivation: '',
  futurePlan: '',
};

const PALETTE_PRIMARY = [
  '#7D1828',
  '#3599B8',
  '#4AC5BB',
  '#9C3346',
  '#F4D25A',
  '#FB8281',
  '#A14C5C',
  '#5D5A60',
  '#C77B89',
];

const GENDER_COLORS: Record<GenderValue, string> = {
  Male: '#3599B8',
  Female: '#9C3346',
};

const CATEGORY_COLORS: Record<CategoryValue, string> = {
  Man: '#7D1828',
  Woman: '#9C3346',
  Boy: '#3599B8',
  Girl: '#FB8281',
};

export function applyFilters(rows: BeneficiaryRow[], filters: FilterState): BeneficiaryRow[] {
  return rows.filter((row) => {
    if (filters.dateFrom && row.date < filters.dateFrom) return false;
    if (filters.dateTo && row.date > filters.dateTo) return false;
    if (filters.governorate && row.governorate !== filters.governorate) return false;
    if (filters.district && row.district !== filters.district) return false;
    if (filters.site && row.site !== filters.site) return false;
    if (filters.employee && row.employee !== filters.employee) return false;
    if (filters.nationality && row.nationality !== filters.nationality) return false;
    if (filters.category && row.category !== filters.category) return false;
    if (filters.gender && row.gender !== filters.gender) return false;
    if (filters.ageGroup && row.ageGroup !== filters.ageGroup) return false;
    if (filters.service && row.svc[filters.service as ServiceIndicatorId] !== 1) return false;
    if (filters.risk && row.risk[filters.risk] !== 1) return false;
    if (filters.motivation && row.mot[filters.motivation] !== 1) return false;
    if (filters.futurePlan && row.futureIntention !== filters.futurePlan) return false;
    return true;
  });
}

function toSortedDatum(counts: Map<string, number>, sortChronological = false): ChartDatum[] {
  const total = Array.from(counts.values()).reduce((sum, n) => sum + n, 0);
  const entries = Array.from(counts.entries()).sort((a, b) => {
    if (sortChronological) return a[0].localeCompare(b[0]);
    if (b[1] !== a[1]) return b[1] - a[1];
    return a[0].localeCompare(b[0]);
  });

  return entries.map(([key, count], idx) => ({
    key,
    label: key,
    count,
    percent: total > 0 ? (count / total) * 100 : 0,
    color: PALETTE_PRIMARY[idx % PALETTE_PRIMARY.length],
  }));
}

function buildGenderDatum(rows: BeneficiaryRow[]): ChartDatum[] {
  let male = 0;
  let female = 0;
  for (const r of rows) {
    if (r.gender === 'Male') male += 1;
    else if (r.gender === 'Female') female += 1;
  }
  const total = male + female;
  const items: Array<{ key: GenderValue; count: number }> = [
    { key: 'Male', count: male },
    { key: 'Female', count: female },
  ];
  items.sort((a, b) => b.count - a.count);
  return items.map((item) => ({
    key: item.key,
    label: item.key,
    count: item.count,
    percent: total > 0 ? (item.count / total) * 100 : 0,
    color: GENDER_COLORS[item.key],
  }));
}

function buildCategoryDatum(rows: BeneficiaryRow[]): ChartDatum[] {
  const counts: Record<CategoryValue, number> = {
    Man: 0,
    Woman: 0,
    Boy: 0,
    Girl: 0,
  };
  for (const r of rows) {
    if (r.category === 'Man' || r.category === 'Woman' || r.category === 'Boy' || r.category === 'Girl') {
      counts[r.category] += 1;
    }
  }
  const total = counts.Man + counts.Woman + counts.Boy + counts.Girl;
  const order: CategoryValue[] = ['Man', 'Woman', 'Boy', 'Girl'];
  order.sort((a, b) => counts[b] - counts[a]);
  return order.map((cat) => ({
    key: cat,
    label: cat,
    count: counts[cat],
    percent: total > 0 ? (counts[cat] / total) * 100 : 0,
    color: CATEGORY_COLORS[cat],
  }));
}

export function computeAnalytics(filteredRows: BeneficiaryRow[]): AnalyticsResult {
  let men = 0;
  let women = 0;
  let boys = 0;
  let girls = 0;
  let mealVouchers = 0;

  const serviceCounts = {} as Record<ServiceIndicatorId, number>;
  for (const def of SERVICE_DEFINITIONS) {
    serviceCounts[def.id] = 0;
  }

  const dayCounts = new Map<string, number>();
  const ageCounts = new Map<string, number>();
  const natCounts = new Map<string, number>();
  const empCounts = new Map<string, number>();

  const riskCounts = new Map<string, number>();
  for (const def of RISK_DEFINITIONS) riskCounts.set(def.id, 0);

  const motCounts = new Map<string, number>();
  for (const def of MOTIVATION_DEFINITIONS) motCounts.set(def.id, 0);

  const futurePlanCounts = new Map<string, number>();

  const serviceRows: BeneficiaryRow[] = [];
  const riskRows: BeneficiaryRow[] = [];
  const motivationRows: BeneficiaryRow[] = [];
  const futureRows: BeneficiaryRow[] = [];

  for (const row of filteredRows) {
    if (row.category === 'Man') men += 1;
    else if (row.category === 'Woman') women += 1;
    else if (row.category === 'Boy') boys += 1;
    else if (row.category === 'Girl') girls += 1;

    mealVouchers += row.voucherUsed;

    dayCounts.set(row.date, (dayCounts.get(row.date) || 0) + 1);
    ageCounts.set(row.ageGroup, (ageCounts.get(row.ageGroup) || 0) + 1);
    natCounts.set(row.nationality, (natCounts.get(row.nationality) || 0) + 1);
    empCounts.set(row.employee, (empCounts.get(row.employee) || 0) + 1);

    let hasService = false;
    for (const def of SERVICE_DEFINITIONS) {
      if (row.svc[def.id] === 1) {
        serviceCounts[def.id] += 1;
        hasService = true;
      }
    }
    if (hasService) serviceRows.push(row);

    let hasRisk = false;
    for (const [k, v] of Object.entries(row.risk)) {
      if (v === 1) {
        riskCounts.set(k, (riskCounts.get(k) || 0) + 1);
        hasRisk = true;
      }
    }
    if (hasRisk) riskRows.push(row);

    let hasMot = false;
    for (const [k, v] of Object.entries(row.mot)) {
      if (v === 1) {
        motCounts.set(k, (motCounts.get(k) || 0) + 1);
        hasMot = true;
      }
    }
    if (hasMot) motivationRows.push(row);

    if (row.futureIntention) {
      futureRows.push(row);
      futurePlanCounts.set(row.futureIntention, (futurePlanCounts.get(row.futureIntention) || 0) + 1);
    }
  }

  const serviceMap = new Map<string, number>();
  for (const def of SERVICE_DEFINITIONS) {
    if (serviceCounts[def.id] > 0) serviceMap.set(def.id, serviceCounts[def.id]);
  }

  // Keep only non-zero entries in Risks & Motivations charts (or all defined with >0) so charts stay clean & readable
  const nonZeroRisks = new Map<string, number>();
  for (const [k, v] of riskCounts.entries()) {
    if (v > 0) nonZeroRisks.set(k, v);
  }
  const nonZeroMots = new Map<string, number>();
  for (const [k, v] of motCounts.entries()) {
    if (v > 0) nonZeroMots.set(k, v);
  }

  // Section 12.13: Count by Age Group shows 1-9, 10-17, 18-59, 60+, Unknown only if present
  const ageDatum = toSortedDatum(ageCounts);

  const charts: Record<ChartId, ChartDatum[]> = {
    countByDay: toSortedDatum(dayCounts, true),
    countByCategory: buildCategoryDatum(filteredRows),
    countByGender: buildGenderDatum(filteredRows),
    countByAgeGroup: ageDatum,
    countByNationality: toSortedDatum(natCounts),
    countByEmployee: toSortedDatum(empCounts),

    servicesMain: toSortedDatum(serviceMap),
    servicesByGender: buildGenderDatum(serviceRows),
    servicesByCategory: buildCategoryDatum(serviceRows),

    risksMain: toSortedDatum(nonZeroRisks),
    risksByGender: buildGenderDatum(riskRows),
    risksByCategory: buildCategoryDatum(riskRows),

    motivationsMain: toSortedDatum(nonZeroMots),
    motivationsByGender: buildGenderDatum(motivationRows),
    motivationsByCategory: buildCategoryDatum(motivationRows),

    futureMain: toSortedDatum(futurePlanCounts),
    futureByGender: buildGenderDatum(futureRows),
    futureByCategory: buildCategoryDatum(futureRows),
  };

  return {
    kpis: {
      totalRecords: filteredRows.length,
      men,
      women,
      boys,
      girls,
      mealVouchers,
      serviceCounts,
    },
    charts,
  };
}
