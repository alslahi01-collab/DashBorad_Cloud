import type { Language, ServiceIndicatorId, TargetsConfig } from '../types/dashboard';

export interface DictionaryItem<T extends string = string> {
  id: T;
  token: string;
  en: string;
  ar: string;
  defaultTarget?: number;
}

// Section 12.6 & 12.12 — Exact 9 Services in definition order
export const SERVICE_DEFINITIONS: DictionaryItem<ServiceIndicatorId>[] = [
  {
    id: 'svc_awareness_session_yn',
    token: 'awareness_session',
    en: 'Awareness Session',
    ar: 'جلسة توعية',
    defaultTarget: 10000,
  },
  {
    id: 'svc_dry_food_yn',
    token: 'dry_food',
    en: 'Dry Food',
    ar: 'غذاء جاف',
    defaultTarget: 10000,
  },
  {
    id: 'svc_dignity_kit_yn',
    token: 'dignity_kit',
    en: 'Dignity Kit',
    ar: 'حقيبة كرامة',
    defaultTarget: 5000,
  },
  {
    id: 'svc_emergency_free_call_yn',
    token: 'emergency_free_call',
    en: 'Emergency Free Call',
    ar: 'مكالمة طوارئ مجانية',
    defaultTarget: 5000,
  },
  {
    id: 'svc_cash_medical_referral_yn',
    token: 'cash_medical_referral',
    en: 'Cash Medical Referral',
    ar: 'إحالة طبية نقدية',
    defaultTarget: 500,
  },
  {
    id: 'svc_first_aid_yn',
    token: 'first_aid',
    en: 'First Aid',
    ar: 'إسعافات أولية',
    defaultTarget: 500,
  },
  {
    id: 'svc_meal_voucher_yn',
    token: 'meal_voucher',
    en: 'Meal Voucher',
    ar: 'قسيمة وجبة',
    defaultTarget: 5000,
  },
  {
    id: 'svc_crisis_counselling_yn',
    token: 'crisis_counselling',
    en: 'Crisis Counselling',
    ar: 'استشارة أزمات',
    defaultTarget: 10000,
  },
  {
    id: 'svc_cash_transportation_yn',
    token: 'cash_transportation',
    en: 'Cash Transportation',
    ar: 'نقل نقدي',
    defaultTarget: 10000,
  },
];

export const DEFAULT_TARGETS: TargetsConfig = {
  svc_awareness_session_yn: 10000,
  svc_dry_food_yn: 10000,
  svc_dignity_kit_yn: 5000,
  svc_emergency_free_call_yn: 5000,
  svc_cash_medical_referral_yn: 500,
  svc_first_aid_yn: 500,
  svc_meal_voucher_yn: 5000,
  svc_crisis_counselling_yn: 10000,
  svc_cash_transportation_yn: 10000,
};

// Section 12.7 — Exact 15 Protection Risks (risk_01..risk_15)
export const RISK_DEFINITIONS: DictionaryItem[] = [
  {
    id: 'abduction_kidnapping_disappearance_arrest',
    token: 'risk_01',
    en: 'Abduction and Detention',
    ar: 'الاختطاف والاحتجاز',
  },
  {
    id: 'attacks_civilians_killings_civilian_objects',
    token: 'risk_02',
    en: 'Attacks on Civilians',
    ar: 'الهجمات على المدنيين',
  },
  {
    id: 'child_family_separation',
    token: 'risk_03',
    en: 'Child Family Separation',
    ar: 'انفصال الأطفال عن الأسرة',
  },
  {
    id: 'child_early_forced_marriage',
    token: 'risk_04',
    en: 'Early Forced Marriage',
    ar: 'الزواج المبكر والقسري',
  },
  {
    id: 'discrimination_stigmatization_denial_access',
    token: 'risk_05',
    en: 'Discrimination and Denial of Access',
    ar: 'التمييز والحرمان من الوصول',
  },
  {
    id: 'disinformation_denial_info_access',
    token: 'risk_06',
    en: 'Disinformation and Denial of Information',
    ar: 'التضليل والحرمان من المعلومات',
  },
  {
    id: 'forced_recruitment_child_armed_groups',
    token: 'risk_07',
    en: 'Forced Recruitment',
    ar: 'التجنيد القسري',
  },
  {
    id: 'gbv_incident',
    token: 'risk_08',
    en: 'GBV Incident',
    ar: 'حادثة عنف قائم على النوع الاجتماعي',
  },
  {
    id: 'legal_identity_justice_access_barriers',
    token: 'risk_09',
    en: 'Legal Identity and Justice Barriers',
    ar: 'عوائق الهوية القانونية والعدالة',
  },
  {
    id: 'mines_explosive_ordnance',
    token: 'risk_10',
    en: 'Mines and Explosive Ordnance',
    ar: 'الألغام والذخائر المتفجرة',
  },
  {
    id: 'psychological_emotional_abuse',
    token: 'risk_11',
    en: 'Psychological and Emotional Abuse',
    ar: 'الإساءة النفسية والعاطفية',
  },
  {
    id: 'theft_extortion_property_destruction',
    token: 'risk_12',
    en: 'Theft, Extortion and Property Destruction',
    ar: 'السرقة والابتزاز وتدمير الممتلكات',
  },
  {
    id: 'torture_cruel_degrading_treatment',
    token: 'risk_13',
    en: 'Torture and Cruel Treatment',
    ar: 'التعذيب والمعاملة القاسية',
  },
  {
    id: 'trafficking_forced_labour_slavery',
    token: 'risk_14',
    en: 'Trafficking and Forced Labour',
    ar: 'الاتجار والعمل القسري',
  },
  {
    id: 'movement_restrictions_siege_displacement',
    token: 'risk_15',
    en: 'Movement Restrictions and Displacement',
    ar: 'قيود الحركة والنزوح',
  },
];

// Section 12.8 — Exact 22 Migration Motivations
export const MOTIVATION_DEFINITIONS: DictionaryItem[] = [
  {
    id: 'w_m_i_was_unemployed',
    token: 'i_was_unemployed',
    en: 'Unemployment',
    ar: 'البطالة',
  },
  {
    id: 'w_m_not_earning_enough_in_job',
    token: 'not_earning_enough_in_job',
    en: 'Low Income',
    ar: 'دخل منخفض',
  },
  {
    id: 'w_m_difficult_to_do_business',
    token: 'difficult_to_do_business',
    en: 'Business Difficulties',
    ar: 'صعوبات ممارسة الأعمال',
  },
  {
    id: 'w_m_war_armed_conflict_terrorism',
    token: 'war_armed_conflict_terrorism',
    en: 'Conflict & Terrorism',
    ar: 'النزاع والإرهاب',
  },
  {
    id: 'w_m_forced_recruitment',
    token: 'forced_recruitment',
    en: 'Forced Recruitment',
    ar: 'التجنيد القسري',
  },
  {
    id: 'w_m_ethnic_violence_conflict',
    token: 'ethnic_violence_conflict',
    en: 'Ethnic Conflict',
    ar: 'النزاع العرقي',
  },
  {
    id: 'w_m_political_unrest_rights',
    token: 'political_unrest_rights',
    en: 'Political Unrest',
    ar: 'الاضطراب السياسي',
  },
  {
    id: 'w_m_crime_general_insecurity',
    token: 'crime_general_insecurity',
    en: 'Crime & Insecurity',
    ar: 'الجريمة وانعدام الأمن',
  },
  {
    id: 'w_m_sexual_gender_based_violence',
    token: 'sexual_gender_based_violence',
    en: 'SGBV',
    ar: 'العنف الجنسي والقائم على النوع الاجتماعي',
  },
  {
    id: 'w_m_discrimination_persecution',
    token: 'discrimination_persecution',
    en: 'Discrimination & Persecution',
    ar: 'التمييز والاضطهاد',
  },
  {
    id: 'w_m_lack_freedom_repressive_government',
    token: 'lack_freedom_repressive_government',
    en: 'Restrictions on Freedoms',
    ar: 'قيود الحريات',
  },
  {
    id: 'w_m_domestic_violence_forced_marriage',
    token: 'domestic_violence_forced_marriage',
    en: 'Domestic Violence & Forced Marriage',
    ar: 'العنف الأسري والزواج القسري',
  },
  {
    id: 'w_m_joining_family_friends_abroad',
    token: 'joining_family_friends_abroad',
    en: 'Family Reunification',
    ar: 'لم شمل الأسرة',
  },
  {
    id: 'w_m_lack_good_health_facilities',
    token: 'lack_good_health_facilities',
    en: 'Poor Health Services',
    ar: 'ضعف الخدمات الصحية',
  },
  {
    id: 'w_m_lack_good_educational_opportunities',
    token: 'lack_good_educational_opportunities',
    en: 'Lack of Education',
    ar: 'نقص التعليم',
  },
  {
    id: 'w_m_insufficient_access_basic_services',
    token: 'insufficient_access_basic_services',
    en: 'Lack of Basic Services',
    ar: 'نقص الخدمات الأساسية',
  },
  {
    id: 'w_m_corruption_gov_politics_police',
    token: 'corruption_gov_politics_police',
    en: 'Corruption',
    ar: 'الفساد',
  },
  {
    id: 'w_m_natural_hazards_disasters',
    token: 'natural_hazards_disasters',
    en: 'Natural Disasters',
    ar: 'الكوارث الطبيعية',
  },
  {
    id: 'w_m_livestock_crop_disease',
    token: 'livestock_crop_disease',
    en: 'Crop & Livestock Diseases',
    ar: 'أمراض المحاصيل والمواشي',
  },
  {
    id: 'w_m_others_leaving_wanted_migrate',
    token: 'others_leaving_wanted_migrate',
    en: 'Migration of Others',
    ar: 'هجرة الآخرين',
  },
  {
    id: 'w_m_wanted_new_different_experience',
    token: 'wanted_new_different_experience',
    en: 'Seeking New Experiences',
    ar: 'البحث عن تجارب جديدة',
  },
  {
    id: 'w_m_other_motivated',
    token: 'other_motivated',
    en: 'Other',
    ar: 'أخرى',
  },
];

// Section 12.9 — Exact 14 Referral columns (cleaned, stored, NOT displayed as Services)
export const REFERRAL_COLUMNS: string[] = [
  'svc_re_child_protectionyn',
  'svc_re_gbv_servicesyn',
  'svc_re_legal_assistanceyn',
  'svc_re_mhpssyn',
  'svc_re_health_servicesyn',
  'svc_re_cashyn',
  'svc_re_safe_shelteryn',
  'svc_re_documentationyn',
  'svc_re_voluntary_return_reintegrationyn',
  'svc_re_resettlementyn',
  'svc_re_family_reunificationyn',
  'svc_re_human_trafficking_responseyn',
  'svc_re_livelihoods_trainingyn',
  'svc_re_other_servicesyn',
];

export const SERVICE_BY_ID = new Map(SERVICE_DEFINITIONS.map((s) => [s.id, s]));
export const RISK_BY_ID = new Map(RISK_DEFINITIONS.map((r) => [r.id, r]));
export const MOTIVATION_BY_ID = new Map(MOTIVATION_DEFINITIONS.map((m) => [m.id, m]));

export function getServiceLabel(id: string, lang: Language): string {
  const found = SERVICE_BY_ID.get(id as ServiceIndicatorId);
  return found ? found[lang] : id;
}

export function getRiskLabel(id: string, lang: Language): string {
  const found = RISK_BY_ID.get(id);
  return found ? found[lang] : id;
}

export function getMotivationLabel(id: string, lang: Language): string {
  const found = MOTIVATION_BY_ID.get(id);
  if (found) return found[lang];
  return id
    .replace(/^w_m_/, '')
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}
