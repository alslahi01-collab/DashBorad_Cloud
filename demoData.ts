import {
  MOTIVATION_DEFINITIONS,
  RISK_DEFINITIONS,
  SERVICE_DEFINITIONS,
} from './dataDictionary';
import type {
  BeneficiaryRow,
  CategoryValue,
  GenderValue,
  ServiceIndicatorId,
} from '../types/dashboard';

const GOVERNORATE_DATA: Array<{ gov: string; districts: Array<{ dist: string; sub: string; sites: string[] }> }> = [
  {
    gov: 'Aden',
    districts: [
      { dist: 'Dar Sad', sub: 'Dar Sad', sites: ['Al-Basateen Center', 'Dar Sad Transit Point'] },
      { dist: 'Al Buraiqeh', sub: 'Al Buraiqeh', sites: ['Kharaz Reception Point', 'Ras Al-Ara Hub'] },
    ],
  },
  {
    gov: 'Lahj',
    districts: [
      { dist: 'Al Madaribah', sub: 'Ras Al-Ara', sites: ['Ras Al-Ara Coastal Point', 'Al-Arah Mobile Desk'] },
      { dist: 'Tuban', sub: 'Al Hawtah', sites: ['Saber'] },
    ],
  },
  {
    gov: 'Marib',
    districts: [
      { dist: 'Marib City', sub: 'Marib City', sites: ['Al-Jufainah Center', 'Marib Migrant Desk'] },
      { dist: 'Al Wadi', sub: 'Al Wadi', sites: ['Al-Wadi Transit Hub'] },
    ],
  },
];

const EMPLOYEES = [
  'A. Al-Mansoori',
  'S. Al-Harazi',
  'M. Ba-Wazir',
  'N. Al-Ansi',
  'K. Al-Qadhi',
  'R. Al-Haddad',
];

const NATIONALITIES = ['Ethiopian', 'Somali', 'Yemeni', 'Eritrean', 'Sudanese', 'South Sudanese'];

const FUTURE_PLANS_POOL = [
  'KSA (Saudi Arabia)',
  'Stay in Yemen',
  'Voluntary Return',
  'Seek Asylum in Yemen',
  'Oman',
  "I haven't decided yet",
];

const CATEGORY_DEMOGRAPHICS: Array<{
  category: CategoryValue;
  gender: GenderValue;
  ageGroups: string[];
  weight: number;
}> = [
  { category: 'Man', gender: 'Male', ageGroups: ['18-59', '18-59', '60+'], weight: 42 },
  { category: 'Woman', gender: 'Female', ageGroups: ['18-59', '18-59', '60+'], weight: 28 },
  { category: 'Boy', gender: 'Male', ageGroups: ['1-9', '10-17', '10-17'], weight: 18 },
  { category: 'Girl', gender: 'Female', ageGroups: ['1-9', '10-17', '10-17'], weight: 12 },
];

function mulberry32(seed: number) {
  let a = seed;
  return function () {
    let t = (a += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function generateDemoDataset(): BeneficiaryRow[] {
  const rng = mulberry32(20260317);
  const rows: BeneficiaryRow[] = [];
  const totalCount = 196;
  const baseDate = new Date('2026-12-03T00:00:00Z');

  for (let i = 0; i < totalCount; i++) {
    const dayOffset = Math.floor(rng() * 14);
    const d = new Date(baseDate.getTime() + dayOffset * 86400000);
    const date = d.toISOString().slice(0, 10);

    const govObj = GOVERNORATE_DATA[Math.floor(rng() * GOVERNORATE_DATA.length)];
    const distObj = govObj.districts[Math.floor(rng() * govObj.districts.length)];
    const site = distObj.sites[Math.floor(rng() * distObj.sites.length)];
    const employee = EMPLOYEES[Math.floor(rng() * EMPLOYEES.length)];

    const natRoll = rng();
    const nationality =
      natRoll < 0.44
        ? NATIONALITIES[0]
        : natRoll < 0.72
          ? NATIONALITIES[1]
          : natRoll < 0.85
            ? NATIONALITIES[2]
            : natRoll < 0.93
              ? NATIONALITIES[3]
              : natRoll < 0.97
                ? NATIONALITIES[4]
                : NATIONALITIES[5];

    const demoRoll = rng() * 100;
    let demo = CATEGORY_DEMOGRAPHICS[0];
    let acc = 0;
    for (const item of CATEGORY_DEMOGRAPHICS) {
      acc += item.weight;
      if (demoRoll <= acc) {
        demo = item;
        break;
      }
    }

    const ageGroup = demo.ageGroups[Math.floor(rng() * demo.ageGroups.length)];

    // Initialize exact 9 service flags
    const svc = {} as Record<ServiceIndicatorId, 0 | 1>;
    for (const def of SERVICE_DEFINITIONS) {
      svc[def.id] = 0;
    }
    if (rng() < 0.92) {
      const count = 1 + Math.floor(rng() * 3);
      for (let s = 0; s < count; s++) {
        const idx = Math.floor(Math.pow(rng(), 1.35) * SERVICE_DEFINITIONS.length);
        svc[SERVICE_DEFINITIONS[idx].id] = 1;
      }
    }

    // Initialize exact 15 risk flags
    const risk: Record<string, 0 | 1> = {};
    for (const def of RISK_DEFINITIONS) {
      risk[def.id] = 0;
    }
    if (rng() < 0.84) {
      const count = 1 + Math.floor(rng() * 3);
      for (let r = 0; r < count; r++) {
        const idx = Math.floor(Math.pow(rng(), 1.35) * RISK_DEFINITIONS.length);
        const riskId = RISK_DEFINITIONS[idx].id;
        if (
          (riskId === 'child_family_separation' || riskId === 'child_early_forced_marriage') &&
          demo.category !== 'Boy' &&
          demo.category !== 'Girl'
        ) {
          continue;
        }
        risk[riskId] = 1;
      }
    }

    // Initialize exact 22 motivation flags
    const mot: Record<string, 0 | 1> = {};
    for (const def of MOTIVATION_DEFINITIONS) {
      mot[def.id] = 0;
    }
    if (rng() < 0.95) {
      const count = 1 + Math.floor(rng() * 3);
      for (let m = 0; m < count; m++) {
        const idx = Math.floor(Math.pow(rng(), 1.45) * MOTIVATION_DEFINITIONS.length);
        mot[MOTIVATION_DEFINITIONS[idx].id] = 1;
      }
    }

    // Future intention
    let futureIntention = '';
    if (rng() < 0.93) {
      const fRoll = rng();
      futureIntention =
        fRoll < 0.42
          ? FUTURE_PLANS_POOL[0]
          : fRoll < 0.65
            ? FUTURE_PLANS_POOL[1]
            : fRoll < 0.80
              ? FUTURE_PLANS_POOL[2]
              : fRoll < 0.90
                ? FUTURE_PLANS_POOL[3]
                : fRoll < 0.95
                  ? FUTURE_PLANS_POOL[4]
                  : FUTURE_PLANS_POOL[5];
    }

    // Voucher number used (separate from svc_meal_voucher_yn per Section 12.4 & 12.11)
    const voucherUsed: 0 | 1 = svc.svc_meal_voucher_yn === 1 || rng() < 0.14 ? 1 : 0;

    rows.push({
      id: `demo-${i + 1}`,
      parentId: `p-${Math.floor(i / 2) + 1001}`,
      parentUuid: `uuid-${Math.floor(i / 2) + 1001}`,
      casePhotoId: `CP-${10000 + i}`,
      caseIndex: String((i % 2) + 1),
      date,
      governorate: govObj.gov,
      district: distObj.dist,
      subDistrict: distObj.sub,
      site,
      employee,
      nationality,
      category: demo.category,
      gender: demo.gender,
      ageGroup,
      voucherUsed,
      svc,
      risk,
      mot,
      referrals: {},
      futureIntention,
    });
  }

  return rows;
}
