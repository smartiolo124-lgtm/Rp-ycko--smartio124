import { addDaysISO, getExactAge } from './catalog';
import { generateBusinessIban, generatePolishNip, generatePolishRegon } from './business';
import { applyHappinessDelta } from './happiness';
import {
  DistributionChannelId,
  ExecutiveCourseId,
  ExecutiveCourseSpec,
  LaunchAuditCheck,
  LaunchAuditReport,
  ManufacturingB2BContract,
  ManufacturingCertId,
  ManufacturingCertSpec,
  ManufacturingCompanyState,
  ManufacturingCrisis,
  ManufacturingCrisisId,
  ManufacturingDailyReport,
  ManufacturingLaunchConfig,
  ManufacturingLegalForm,
  ManufacturingLedgerItem,
  ManufacturingProductSku,
  ManufacturingSectorId,
  ManufacturingSectorSpec,
  ManufacturingStaffCounts,
  ManufacturingSupplierSpec,
  ProductTierId,
  SalaryTierId,
  StaffRoleId,
  SupplierTierId,
} from './manufacturingTypes';
import { awardSkillExperience, getSkillDomainSpec, getSkillScoresMap } from './skillsExperience';
import {
  computeMfgServiceMonthlyCost,
  computeTotalMfgServicesMonthlyCost,
  getBusinessServiceById,
  normalizeHiredServices,
} from './businessServices';
import { BusinessServiceId, LifeEventItem, PlayerNewsArticle, SaveGame } from './types';

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

function hasConvictionLocal(save: SaveGame): boolean {
  const legal = save.legal;
  if (legal?.verdicts?.some((v) => v.isConviction)) return true;
  if (legal?.prisonSentence && legal.prisonSentence.remainingMinutes > 0) return true;
  if (legal?.verdicts === undefined && (save.jailMonthsServed || 0) > 0) return true;
  return false;
}

function isInPrisonLocal(save: SaveGame): boolean {
  const legal = save.legal;
  return Boolean(
    (legal?.prisonSentence && legal.prisonSentence.remainingMinutes > 0) ||
      (legal?.pretrialDetention && legal.pretrialDetention.remainingMinutes > 0)
  );
}

function makeNews(
  date: string,
  title: string,
  body: string,
  urgent = false,
  source = 'Puls Biznesu & Giełda'
): PlayerNewsArticle {
  return {
    id: `mfg_news_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    date,
    category: 'general',
    source,
    title,
    body,
    urgent,
  };
}

function makeEvent(
  date: string,
  title: string,
  description: string,
  tone: 'positive' | 'neutral' | 'warning' | 'negative',
  amount?: number
): LifeEventItem {
  return {
    id: `mfg_ev_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    date,
    title,
    description,
    tone,
    amount,
  };
}

export const MANUFACTURING_LEGAL_FORMS: Array<{
  id: ManufacturingLegalForm;
  name: string;
  shortName: string;
  setupFee: number;
  revenueBonusPct: number;
  dividendTaxRate: number;
  minShareCapital: number;
  debtLimitFactor: number;
  summary: string;
}> = [
  {
    id: 'sp_zoo',
    name: 'Spółka z o.o. (Produkcyjna)',
    shortName: 'Sp. z o.o.',
    setupFee: 12000,
    revenueBonusPct: 0,
    dividendTaxRate: 0.19,
    minShareCapital: 5000,
    debtLimitFactor: 0.25,
    summary: 'Standard dla zakładów produkcyjnych. 19% podatek od wypłacanej dywidendy.',
  },
  {
    id: 'psa',
    name: 'Prosta Spółka Akcyjna (P.S.A.)',
    shortName: 'P.S.A.',
    setupFee: 24000,
    revenueBonusPct: 4,
    dividendTaxRate: 0.19,
    minShareCapital: 1,
    debtLimitFactor: 0.3,
    summary: 'Nowoczesna struktura skalowalna (+4% zaufania B2B i sieci handlowych).',
  },
  {
    id: 'sa',
    name: 'Spółka Akcyjna (S.A.)',
    shortName: 'S.A.',
    setupFee: 100000,
    revenueBonusPct: 10,
    dividendTaxRate: 0.19,
    minShareCapital: 100000,
    debtLimitFactor: 0.4,
    summary: 'Forma dla dużych imperiów przemysłowych (+10% kontraktów B2B i eksportowych).',
  },
];

export const MANUFACTURING_CERTS: ManufacturingCertSpec[] = [
  {
    id: 'haccp_brc',
    code: 'HACCP / BRC',
    name: 'Bezpieczeństwo żywności HACCP & BRC',
    cost: 28000,
    monthlyMaintenance: 1400,
    qualityBonus: 8,
    complianceBonus: 18,
    defectReductionPct: 28,
    summary: 'Obowiązkowe przy napojach, żywności, suplementach i karmach. Chroni przed zamknięciem przez Sanepid.',
  },
  {
    id: 'iso_9001',
    code: 'ISO 9001',
    name: 'System Zarządzania Jakością ISO 9001',
    cost: 34000,
    monthlyMaintenance: 1600,
    qualityBonus: 10,
    complianceBonus: 14,
    defectReductionPct: 22,
    summary: 'Zwiększa zaufanie dużych sieci handlowych i ogranicza reklamacje produkcyjne.',
  },
  {
    id: 'gmp_lab',
    code: 'GMP / GLP',
    name: 'Dobra Praktyka Produkcyjna GMP',
    cost: 48000,
    monthlyMaintenance: 2400,
    qualityBonus: 14,
    complianceBonus: 20,
    defectReductionPct: 35,
    summary: 'Wymagane dla suplementów i kosmetyków premium. Bardzo niski odsetek wadliwych partii.',
  },
  {
    id: 'ce_rohs',
    code: 'CE / RoHS',
    name: 'Deklaracja Zgodności CE & RoHS',
    cost: 52000,
    monthlyMaintenance: 1900,
    qualityBonus: 10,
    complianceBonus: 22,
    defectReductionPct: 30,
    summary: 'Niezbędne do sprzedaży elektroniki w Unii Europejskiej bez blokady UOKiK.',
  },
  {
    id: 'eco_bio',
    code: 'EKO / BIO UE',
    name: 'Certyfikat Ekologiczny BIO',
    cost: 26000,
    monthlyMaintenance: 1200,
    qualityBonus: 9,
    complianceBonus: 8,
    defectReductionPct: 8,
    summary: 'Pozwala na wyższą marżę w kanałach premium i łatwiejszy eksport do Niemiec.',
  },
];

export const MANUFACTURING_SUPPLIERS: ManufacturingSupplierSpec[] = [
  {
    id: 'budget',
    name: 'Dostawca dyskontowy (najniższa cena)',
    badge: 'Ryzykowny',
    priceMultiplier: 0.84,
    qualityBonus: -14,
    defectRiskDelta: 4.2,
    summary: 'Tanie surowce, ale wysokie ryzyko skażonej lub wadliwej partii i kar od sieci.',
  },
  {
    id: 'reliable',
    name: 'Sprawdzony hurt krajowy',
    badge: 'Stabilny',
    priceMultiplier: 1.0,
    qualityBonus: 2,
    defectRiskDelta: 0.4,
    summary: 'Powtarzalna jakość i terminowość — bezpieczny standard dla rozwijającej się marki.',
  },
  {
    id: 'certified_premium',
    name: 'Certyfikowany dostawca Premium UE',
    badge: 'Zero błędów',
    priceMultiplier: 1.24,
    qualityBonus: 12,
    defectRiskDelta: -1.6,
    summary: 'Najwyższa czystość składników, mniejsze straty na linii i bonus do opinii klientów.',
  },
];

export const PRODUCT_TIER_META: Record<
  ProductTierId,
  {
    label: string;
    costMult: number;
    priceRefMult: number;
    qualityTarget: number;
    demandMult: number;
    summary: string;
  }
> = {
  economy: {
    label: 'Ekonomiczny',
    costMult: 0.78,
    priceRefMult: 0.76,
    qualityTarget: 62,
    demandMult: 1.22,
    summary: 'Niska cena i duży wolumen, ale cienka marża i wrażliwość na błędy.',
  },
  standard: {
    label: 'Standardowy',
    costMult: 1.0,
    priceRefMult: 1.0,
    qualityTarget: 76,
    demandMult: 1.0,
    summary: 'Zbilansowana cena i jakość pod markety i hurt.',
  },
  premium: {
    label: 'Premium',
    costMult: 1.38,
    priceRefMult: 1.52,
    qualityTarget: 86,
    demandMult: 0.78,
    summary: 'Wyższa marża jednostkowa, lecz wymaga wysokiej kontroli jakości.',
  },
  luxury: {
    label: 'Luksusowy / Craft',
    costMult: 1.95,
    priceRefMult: 2.35,
    qualityTarget: 93,
    demandMult: 0.54,
    summary: 'Najwyższa marża, zero tolerancji dla jakichkolwiek wpadek jakościowych.',
  },
};

export const SALARY_TIER_META: Record<
  SalaryTierId,
  { label: string; wageMult: number; moraleTarget: number; qualityDelta: number; summary: string }
> = {
  low: {
    label: 'Płaca minimalna (-18%)',
    wageMult: 0.82,
    moraleTarget: 42,
    qualityDelta: -10,
    summary: 'Oszczędność na pensjach, ale szybki spadek morale, błędy na linii i rotacja.',
  },
  market: {
    label: 'Stawka rynkowa (100%)',
    wageMult: 1.0,
    moraleTarget: 72,
    qualityDelta: 2,
    summary: 'Uczciwe wynagrodzenie zapewniające stabilną pracę załogi.',
  },
  competitive: {
    label: 'Powyżej rynku (+24%)',
    wageMult: 1.24,
    moraleTarget: 92,
    qualityDelta: 9,
    summary: 'Najlepsi specjaliści, wysokie morale i minimalne ryzyko błędu ludzkiego.',
  },
};

export const DISTRIBUTION_CHANNEL_META: Record<
  DistributionChannelId,
  { label: string; priceMult: number; demandMult: number; minRep: number; summary: string }
> = {
  own_online: {
    label: 'Własny sklep online (D2C)',
    priceMult: 1.15,
    demandMult: 0.62,
    minRep: 0,
    summary: 'Najwyższa marża na sztuce, ale mniejsza skala sprzedaży bez dużego marketingu.',
  },
  wholesale: {
    label: 'Hurtownie regionalne',
    priceMult: 0.88,
    demandMult: 1.0,
    minRep: 20,
    summary: 'Pewny zbyt i przewidywalne płatności przy umiarkowanej marży.',
  },
  retail_chains: {
    label: 'Duże sieci handlowe',
    priceMult: 0.78,
    demandMult: 1.48,
    minRep: 55,
    summary: 'Ogromny wolumen dzienny, ale twarde negocjacje cenowe i kary za opóźnienia.',
  },
  export_eu: {
    label: 'Eksport UE (DACH / Beneluks)',
    priceMult: 1.04,
    demandMult: 1.3,
    minRep: 68,
    summary: 'Wysokie przychody w euro i stabilny zbyt — wymaga certyfikatów i perfekcyjnej jakości.',
  },
};

export const EXECUTIVE_COURSES: ExecutiveCourseSpec[] = [
  {
    id: 'course_management_basics',
    title: 'Akademia Zarządzania Firmą i Płynnością',
    provider: 'Szkoła Biznesu',
    emoji: '📊',
    cost: 8500,
    durationDays: 5,
    managementBoost: 14,
    knowledgeBoost: 4,
    summary: 'Budżetowanie, marża jednostkowa, cashflow i podstawy kierowania zespołem produkcyjnym.',
  },
  {
    id: 'course_mini_mba',
    title: 'Program Executive Mini-MBA (Dyrektor Operacyjny)',
    provider: 'Polska Izba Przemysłowa',
    emoji: '🎓',
    cost: 34000,
    durationDays: 14,
    managementBoost: 28,
    knowledgeBoost: 10,
    summary: 'Intensywny kurs strategiczny dla przyszłych właścicieli fabryk i spółek kapitałowych.',
  },
  {
    id: 'course_lean_manufacturing',
    title: 'Lean Manufacturing & Inżynieria Produkcji',
    provider: 'Instytut Jakości Przemysłowej',
    emoji: '⚙️',
    cost: 16500,
    durationDays: 8,
    managementBoost: 10,
    knowledgeBoost: 6,
    secondaryBoost: { domain: 'logistics', amount: 18 },
    summary: 'Optymalizacja linii, zapasów surowców, planowanie zmian oraz eliminacja strat na hali.',
  },
  {
    id: 'course_haccp_gmp_iso',
    title: 'Audytor Wewnętrzny HACCP / GMP / ISO 9001',
    provider: 'Centrum Norm i Certyfikacji',
    emoji: '🧪',
    cost: 19000,
    durationDays: 7,
    managementBoost: 9,
    knowledgeBoost: 6,
    secondaryBoost: { domain: 'gastronomy', amount: 18 },
    unlocksCertDiscountPct: 12,
    summary: 'Przygotowanie do kontroli Sanepidu, GIS i UOKiK. Dodatkowo -12% kosztu certyfikacji firmy.',
  },
  {
    id: 'course_b2b_negotiations',
    title: 'Negocjacje B2B z Sieciami Handlowymi',
    provider: 'Akademia Sprzedaży Strategicznej',
    emoji: '🤝',
    cost: 14000,
    durationDays: 6,
    managementBoost: 11,
    knowledgeBoost: 5,
    secondaryBoost: { domain: 'retail', amount: 18 },
    summary: 'Jak zdobywać kontrakty w sieciach detalicznych i unikać niekorzystnych kar umownych.',
  },
];

export const MANUFACTURING_SECTORS: ManufacturingSectorSpec[] = [
  {
    id: 'beverages',
    name: 'Rozlewnia napojów i energetyków',
    shortName: 'Napoje & Energetyki',
    pkdCode: '11.07.Z',
    emoji: '🥤',
    accentHex: '#06b6d4',
    description: 'Produkcja napojów gazowanych, energetyków, izotoników, soków craft oraz wód smakowych w puszkach i butelkach PET/szkło.',
    minManagementSkill: 45,
    minKnowledge: 55,
    secondarySkillDomain: 'gastronomy',
    minSecondarySkill: 20,
    setupRegistrationCost: 22000,
    setupLineCost: 245000,
    setupFacilityDeposit: 58000,
    mandatoryCertIds: ['haccp_brc'],
    recommendedCertIds: ['iso_9001', 'eco_bio'],
    minWorkingCapitalBuffer: 125000,
    minTotalCapitalRequired: 450000,
    monthlyFacilityRent: 24000,
    monthlyAccountingAndInsurance: 6800,
    monthlyUtilitiesBase: 14500,
    baseUnitLabel: 'puszka/butelka',
    rawMaterialUnitName: 'kg koncentratu / opakowań',
    rawMaterialBaseCost: 1.9,
    baseLineCapacityPerDay: 900,
    baseWarehouseCapacity: 18000,
    regulatoryAuthorityName: 'Sanepid / IJHARS',
    strictnessRating: 5,
    baseOperatorWage: 5800,
    baseQcWage: 8200,
    baseSalesWage: 7900,
    baseManagerWage: 13500,
    productTemplates: [
      {
        id: 'bev_energy',
        name: 'VOLT-X Energy 250 ml',
        unitLabel: 'puszka',
        baseMaterialCost: 1.05,
        basePackagingCost: 0.72,
        baseEnergyPerUnit: 0.18,
        suggestedRetailPrice: 3.6,
        materialsPerUnit: 1,
      },
      {
        id: 'bev_iso',
        name: 'HydroPulse Izotonik 500 ml',
        unitLabel: 'butelka',
        baseMaterialCost: 1.15,
        basePackagingCost: 0.68,
        baseEnergyPerUnit: 0.16,
        suggestedRetailPrice: 3.9,
        materialsPerUnit: 1,
      },
      {
        id: 'bev_craft_cola',
        name: 'Kola Rzemieślnicza 330 ml',
        unitLabel: 'butelka',
        baseMaterialCost: 1.35,
        basePackagingCost: 0.95,
        baseEnergyPerUnit: 0.2,
        suggestedRetailPrice: 4.8,
        materialsPerUnit: 1,
      },
      {
        id: 'bev_juice',
        name: 'Sok NFC Tłoczony 750 ml',
        unitLabel: 'butelka',
        baseMaterialCost: 2.8,
        basePackagingCost: 1.1,
        baseEnergyPerUnit: 0.28,
        suggestedRetailPrice: 7.4,
        materialsPerUnit: 1.5,
      },
    ],
  },
  {
    id: 'snacks_food',
    name: 'Zakład przekąsek i słodyczy',
    shortName: 'Przekąski & Słodycze',
    pkdCode: '10.82.Z',
    emoji: '🍟',
    accentHex: '#f59e0b',
    description: 'Chipsy ziemniaczane, batony proteinowe, czekolada rzemieślnicza i prażone orzechy z dystrybucją do sieci handlowych.',
    minManagementSkill: 45,
    minKnowledge: 55,
    secondarySkillDomain: 'gastronomy',
    minSecondarySkill: 22,
    setupRegistrationCost: 24000,
    setupLineCost: 285000,
    setupFacilityDeposit: 66000,
    mandatoryCertIds: ['haccp_brc'],
    recommendedCertIds: ['iso_9001', 'eco_bio'],
    minWorkingCapitalBuffer: 145000,
    minTotalCapitalRequired: 520000,
    monthlyFacilityRent: 26500,
    monthlyAccountingAndInsurance: 7400,
    monthlyUtilitiesBase: 16200,
    baseUnitLabel: 'szt./paczka',
    rawMaterialUnitName: 'kg składników spożywczych',
    rawMaterialBaseCost: 2.3,
    baseLineCapacityPerDay: 780,
    baseWarehouseCapacity: 16000,
    regulatoryAuthorityName: 'Sanepid / IJHARS',
    strictnessRating: 5,
    baseOperatorWage: 5900,
    baseQcWage: 8500,
    baseSalesWage: 8200,
    baseManagerWage: 14000,
    productTemplates: [
      {
        id: 'snk_chips',
        name: 'Chipsy Kettle Sól Morska 130 g',
        unitLabel: 'paczka',
        baseMaterialCost: 1.75,
        basePackagingCost: 0.65,
        baseEnergyPerUnit: 0.25,
        suggestedRetailPrice: 4.9,
        materialsPerUnit: 1,
      },
      {
        id: 'snk_bar',
        name: 'Baton Proteinowy 60 g',
        unitLabel: 'szt.',
        baseMaterialCost: 2.4,
        basePackagingCost: 0.52,
        baseEnergyPerUnit: 0.19,
        suggestedRetailPrice: 5.8,
        materialsPerUnit: 1,
      },
      {
        id: 'snk_choc',
        name: 'Czekolada Bean-to-Bar 90 g',
        unitLabel: 'tabliczka',
        baseMaterialCost: 4.1,
        basePackagingCost: 1.15,
        baseEnergyPerUnit: 0.35,
        suggestedRetailPrice: 10.9,
        materialsPerUnit: 1.5,
      },
    ],
  },
  {
    id: 'cosmetics',
    name: 'Laboratorium kosmetyków i perfum',
    shortName: 'Kosmetyki & Perfumy',
    pkdCode: '20.42.Z',
    emoji: '🧴',
    accentHex: '#ec4899',
    description: 'Nowoczesna produkcja kremów, serum, perfum niszowych i kosmetyków do pielęgnacji pod marką własną.',
    minManagementSkill: 50,
    minKnowledge: 60,
    secondarySkillDomain: 'management',
    minSecondarySkill: 35,
    setupRegistrationCost: 28000,
    setupLineCost: 390000,
    setupFacilityDeposit: 78000,
    mandatoryCertIds: ['gmp_lab'],
    recommendedCertIds: ['iso_9001', 'eco_bio'],
    minWorkingCapitalBuffer: 184000,
    minTotalCapitalRequired: 680000,
    monthlyFacilityRent: 31000,
    monthlyAccountingAndInsurance: 9200,
    monthlyUtilitiesBase: 14000,
    baseUnitLabel: 'flakon/słoik',
    rawMaterialUnitName: 'jednostki ekstraktów/bazy',
    rawMaterialBaseCost: 4.8,
    baseLineCapacityPerDay: 420,
    baseWarehouseCapacity: 11000,
    regulatoryAuthorityName: 'Sanepid / GIS / UOKiK',
    strictnessRating: 5,
    baseOperatorWage: 6400,
    baseQcWage: 10500,
    baseSalesWage: 9200,
    baseManagerWage: 15800,
    productTemplates: [
      {
        id: 'cos_serum',
        name: 'Serum Witamina C 30 ml',
        unitLabel: 'flakon',
        baseMaterialCost: 9.2,
        basePackagingCost: 4.6,
        baseEnergyPerUnit: 0.75,
        suggestedRetailPrice: 32,
        materialsPerUnit: 1,
      },
      {
        id: 'cos_perfume',
        name: 'Woda Perfumowana EDP 50 ml',
        unitLabel: 'flakon',
        baseMaterialCost: 14.5,
        basePackagingCost: 7.4,
        baseEnergyPerUnit: 0.9,
        suggestedRetailPrice: 54,
        materialsPerUnit: 1.5,
      },
      {
        id: 'cos_cream',
        name: 'Krem Nawilżający SPF 50 ml',
        unitLabel: 'słoiczek',
        baseMaterialCost: 7.4,
        basePackagingCost: 3.5,
        baseEnergyPerUnit: 0.65,
        suggestedRetailPrice: 26,
        materialsPerUnit: 1,
      },
    ],
  },
  {
    id: 'supplements',
    name: 'Produkcja suplementów diety',
    shortName: 'Suplementy Diety',
    pkdCode: '10.89.Z',
    emoji: '💊',
    accentHex: '#8b5cf6',
    description: 'Białka WPC, kreatyna, witaminy i przedtreningówki. Ogromne marże, ale zero tolerancji GIS dla błędów w składzie.',
    minManagementSkill: 52,
    minKnowledge: 62,
    secondarySkillDomain: 'gastronomy',
    minSecondarySkill: 20,
    setupRegistrationCost: 32000,
    setupLineCost: 430000,
    setupFacilityDeposit: 88000,
    mandatoryCertIds: ['haccp_brc', 'gmp_lab'],
    recommendedCertIds: ['iso_9001'],
    minWorkingCapitalBuffer: 200000,
    minTotalCapitalRequired: 750000,
    monthlyFacilityRent: 33000,
    monthlyAccountingAndInsurance: 10500,
    monthlyUtilitiesBase: 15500,
    baseUnitLabel: 'opakowanie',
    rawMaterialUnitName: 'kg surowców aktywnych',
    rawMaterialBaseCost: 6.4,
    baseLineCapacityPerDay: 360,
    baseWarehouseCapacity: 10000,
    regulatoryAuthorityName: 'GIS / Sanepid',
    strictnessRating: 5,
    baseOperatorWage: 6500,
    baseQcWage: 11200,
    baseSalesWage: 9500,
    baseManagerWage: 16500,
    productTemplates: [
      {
        id: 'sup_wpc',
        name: 'Białko WPC 80 900 g',
        unitLabel: 'torba',
        baseMaterialCost: 22.0,
        basePackagingCost: 3.8,
        baseEnergyPerUnit: 1.1,
        suggestedRetailPrice: 54,
        materialsPerUnit: 2,
      },
      {
        id: 'sup_creatine',
        name: 'Kreatyna Monohydrat 500 g',
        unitLabel: 'puszka',
        baseMaterialCost: 11.5,
        basePackagingCost: 2.9,
        baseEnergyPerUnit: 0.7,
        suggestedRetailPrice: 31,
        materialsPerUnit: 1,
      },
      {
        id: 'sup_vitd',
        name: 'Witamina D3+K2 120 kaps.',
        unitLabel: 'słoiczek',
        baseMaterialCost: 6.2,
        basePackagingCost: 2.4,
        baseEnergyPerUnit: 0.55,
        suggestedRetailPrice: 19,
        materialsPerUnit: 1,
      },
    ],
  },
  {
    id: 'apparel',
    name: 'Szwalnia i marka odzieżowa',
    shortName: 'Odzież & Streetwear',
    pkdCode: '14.13.Z',
    emoji: '👕',
    accentHex: '#3b82f6',
    description: 'Projektowanie i szycie bluz heavyweight, kurtek technicznych i spodni pod własnym brandem.',
    minManagementSkill: 42,
    minKnowledge: 50,
    secondarySkillDomain: 'retail',
    minSecondarySkill: 22,
    setupRegistrationCost: 18000,
    setupLineCost: 205000,
    setupFacilityDeposit: 52000,
    mandatoryCertIds: ['iso_9001'],
    recommendedCertIds: ['eco_bio'],
    minWorkingCapitalBuffer: 115000,
    minTotalCapitalRequired: 390000,
    monthlyFacilityRent: 21000,
    monthlyAccountingAndInsurance: 6200,
    monthlyUtilitiesBase: 9800,
    baseUnitLabel: 'szt. odzieży',
    rawMaterialUnitName: 'belki tkanin i dodatków',
    rawMaterialBaseCost: 9.5,
    baseLineCapacityPerDay: 240,
    baseWarehouseCapacity: 8000,
    regulatoryAuthorityName: 'UOKiK / Inspekcja Handlowa',
    strictnessRating: 3,
    baseOperatorWage: 5500,
    baseQcWage: 7600,
    baseSalesWage: 8100,
    baseManagerWage: 12800,
    productTemplates: [
      {
        id: 'app_hoodie',
        name: 'Bluza Heavyweight 480 gsm',
        unitLabel: 'szt.',
        baseMaterialCost: 42,
        basePackagingCost: 5.5,
        baseEnergyPerUnit: 2.2,
        suggestedRetailPrice: 112,
        materialsPerUnit: 1.5,
      },
      {
        id: 'app_tee',
        name: 'T-shirt Organic Boxy 260 gsm',
        unitLabel: 'szt.',
        baseMaterialCost: 18.5,
        basePackagingCost: 3.2,
        baseEnergyPerUnit: 1.1,
        suggestedRetailPrice: 52,
        materialsPerUnit: 1,
      },
      {
        id: 'app_cargo',
        name: 'Spodnie Cargo Ripstop',
        unitLabel: 'szt.',
        baseMaterialCost: 49,
        basePackagingCost: 5.0,
        baseEnergyPerUnit: 2.4,
        suggestedRetailPrice: 128,
        materialsPerUnit: 2,
      },
    ],
  },
  {
    id: 'furniture',
    name: 'Manufaktura mebli i wnętrz',
    shortName: 'Meble & Wnętrza',
    pkdCode: '31.09.Z',
    emoji: '🪑',
    accentHex: '#b45309',
    description: 'Biurka dębowe i gamingowe, regały loftowe i stoły z litego drewna. Duże koszty maszyn CNC i transportu.',
    minManagementSkill: 48,
    minKnowledge: 56,
    secondarySkillDomain: 'construction',
    minSecondarySkill: 22,
    setupRegistrationCost: 26000,
    setupLineCost: 495000,
    setupFacilityDeposit: 95000,
    mandatoryCertIds: ['iso_9001'],
    recommendedCertIds: ['eco_bio'],
    minWorkingCapitalBuffer: 234000,
    minTotalCapitalRequired: 850000,
    monthlyFacilityRent: 39000,
    monthlyAccountingAndInsurance: 9800,
    monthlyUtilitiesBase: 19500,
    baseUnitLabel: 'mebel',
    rawMaterialUnitName: 'zestawy drewna i stali',
    rawMaterialBaseCost: 42,
    baseLineCapacityPerDay: 52,
    baseWarehouseCapacity: 1400,
    regulatoryAuthorityName: 'UOKiK / PIP / PSP',
    strictnessRating: 4,
    baseOperatorWage: 6800,
    baseQcWage: 8900,
    baseSalesWage: 9400,
    baseManagerWage: 15500,
    productTemplates: [
      {
        id: 'fur_desk',
        name: 'Biurko Dębowe Elektryczne 160 cm',
        unitLabel: 'szt.',
        baseMaterialCost: 410,
        basePackagingCost: 48,
        baseEnergyPerUnit: 24,
        suggestedRetailPrice: 980,
        materialsPerUnit: 2,
      },
      {
        id: 'fur_shelf',
        name: 'Regał Loft Stal & Drewno',
        unitLabel: 'szt.',
        baseMaterialCost: 245,
        basePackagingCost: 35,
        baseEnergyPerUnit: 16,
        suggestedRetailPrice: 610,
        materialsPerUnit: 1.5,
      },
      {
        id: 'fur_table',
        name: 'Stół Jadalniany 200 cm',
        unitLabel: 'szt.',
        baseMaterialCost: 580,
        basePackagingCost: 65,
        baseEnergyPerUnit: 32,
        suggestedRetailPrice: 1390,
        materialsPerUnit: 3,
      },
    ],
  },
  {
    id: 'pet_food',
    name: 'Wytwórnia karmy dla zwierząt',
    shortName: 'Karma Premium',
    pkdCode: '10.92.Z',
    emoji: '🐾',
    accentHex: '#10b981',
    description: 'Bezzbożowa karma sucha, mokre puszki i przysmaki liofilizowane dla psów i kotów.',
    minManagementSkill: 46,
    minKnowledge: 56,
    secondarySkillDomain: 'agriculture',
    minSecondarySkill: 20,
    setupRegistrationCost: 25000,
    setupLineCost: 355000,
    setupFacilityDeposit: 72000,
    mandatoryCertIds: ['haccp_brc'],
    recommendedCertIds: ['iso_9001', 'eco_bio'],
    minWorkingCapitalBuffer: 168000,
    minTotalCapitalRequired: 620000,
    monthlyFacilityRent: 28500,
    monthlyAccountingAndInsurance: 8200,
    monthlyUtilitiesBase: 17000,
    baseUnitLabel: 'worek/pakiet',
    rawMaterialUnitName: 'kg mięsa i dodatków',
    rawMaterialBaseCost: 3.4,
    baseLineCapacityPerDay: 320,
    baseWarehouseCapacity: 8500,
    regulatoryAuthorityName: 'Inspekcja Weterynaryjna / PIW',
    strictnessRating: 5,
    baseOperatorWage: 6100,
    baseQcWage: 9200,
    baseSalesWage: 8500,
    baseManagerWage: 14500,
    productTemplates: [
      {
        id: 'pet_dry',
        name: 'Karma Sucha Bezzbożowa 3 kg',
        unitLabel: 'worek',
        baseMaterialCost: 18.5,
        basePackagingCost: 3.4,
        baseEnergyPerUnit: 1.5,
        suggestedRetailPrice: 44,
        materialsPerUnit: 2,
      },
      {
        id: 'pet_wet',
        name: 'Zestaw Mokrej Karmy 6×400 g',
        unitLabel: 'pakiet',
        baseMaterialCost: 16.0,
        basePackagingCost: 4.5,
        baseEnergyPerUnit: 1.4,
        suggestedRetailPrice: 39,
        materialsPerUnit: 1.5,
      },
      {
        id: 'pet_treats',
        name: 'Przysmaki Liofilizowane 150 g',
        unitLabel: 'opakowanie',
        baseMaterialCost: 9.2,
        basePackagingCost: 2.1,
        baseEnergyPerUnit: 1.1,
        suggestedRetailPrice: 25,
        materialsPerUnit: 1,
      },
    ],
  },
  {
    id: 'electronics',
    name: 'Fabryka elektroniki użytkowej',
    shortName: 'Elektronika & Audio',
    pkdCode: '26.40.Z',
    emoji: '🎧',
    accentHex: '#6366f1',
    description: 'Słuchawki TWS, ładowarki GaN, głośniki Bluetooth i inteligentne lampy. Ogromny kapitał i najwyższy prestiż na rynku.',
    minManagementSkill: 60,
    minKnowledge: 68,
    secondarySkillDomain: 'it_digital',
    minSecondarySkill: 32,
    setupRegistrationCost: 48000,
    setupLineCost: 760000,
    setupFacilityDeposit: 142000,
    mandatoryCertIds: ['ce_rohs', 'iso_9001'],
    recommendedCertIds: [],
    minWorkingCapitalBuffer: 300000,
    minTotalCapitalRequired: 1250000,
    monthlyFacilityRent: 49000,
    monthlyAccountingAndInsurance: 14500,
    monthlyUtilitiesBase: 26000,
    baseUnitLabel: 'urządzenie',
    rawMaterialUnitName: 'zestawy PCB i komponentów',
    rawMaterialBaseCost: 34,
    baseLineCapacityPerDay: 145,
    baseWarehouseCapacity: 4200,
    regulatoryAuthorityName: 'UOKiK / UKE / Inspekcja Handlowa',
    strictnessRating: 5,
    baseOperatorWage: 7400,
    baseQcWage: 12600,
    baseSalesWage: 11200,
    baseManagerWage: 19500,
    productTemplates: [
      {
        id: 'el_tws',
        name: 'Słuchawki ANC Pro TWS',
        unitLabel: 'szt.',
        baseMaterialCost: 92,
        basePackagingCost: 14,
        baseEnergyPerUnit: 4.5,
        suggestedRetailPrice: 229,
        materialsPerUnit: 1.5,
      },
      {
        id: 'el_gan',
        name: 'Powerbank GaN 100W 20000 mAh',
        unitLabel: 'szt.',
        baseMaterialCost: 84,
        basePackagingCost: 12,
        baseEnergyPerUnit: 4.0,
        suggestedRetailPrice: 199,
        materialsPerUnit: 1.5,
      },
      {
        id: 'el_speaker',
        name: 'Głośnik Bluetooth SoundCube',
        unitLabel: 'szt.',
        baseMaterialCost: 125,
        basePackagingCost: 19,
        baseEnergyPerUnit: 6.2,
        suggestedRetailPrice: 299,
        materialsPerUnit: 2,
      },
    ],
  },
];

export function getSectorSpec(id: ManufacturingSectorId): ManufacturingSectorSpec {
  return MANUFACTURING_SECTORS.find((s) => s.id === id) ?? MANUFACTURING_SECTORS[0];
}

export function getCertSpec(id: ManufacturingCertId): ManufacturingCertSpec {
  return MANUFACTURING_CERTS.find((c) => c.id === id) ?? MANUFACTURING_CERTS[0];
}

export function getLegalFormSpec(id: ManufacturingLegalForm) {
  return MANUFACTURING_LEGAL_FORMS.find((l) => l.id === id) ?? MANUFACTURING_LEGAL_FORMS[0];
}

export function getSupplierSpec(id: SupplierTierId) {
  return MANUFACTURING_SUPPLIERS.find((s) => s.id === id) ?? MANUFACTURING_SUPPLIERS[1];
}

export function getCertDiscountFactor(save: SaveGame): number {
  const completed = save.manufacturing?.completedCourses || [];
  return completed.includes('course_haccp_gmp_iso') ? 0.88 : 1.0;
}

export function getRoleMonthlyWage(
  sector: ManufacturingSectorSpec,
  role: StaffRoleId,
  salaryTier: SalaryTierId
): number {
  const base =
    role === 'operators'
      ? sector.baseOperatorWage
      : role === 'qc_specialists'
        ? sector.baseQcWage
        : role === 'sales_b2b'
          ? sector.baseSalesWage
          : sector.baseManagerWage;
  return Math.round(base * SALARY_TIER_META[salaryTier].wageMult);
}

export function computeMonthlyPayroll(
  sector: ManufacturingSectorSpec,
  staff: ManufacturingStaffCounts,
  salaryTier: SalaryTierId
): number {
  return (
    staff.operators * getRoleMonthlyWage(sector, 'operators', salaryTier) +
    staff.qc_specialists * getRoleMonthlyWage(sector, 'qc_specialists', salaryTier) +
    staff.sales_b2b * getRoleMonthlyWage(sector, 'sales_b2b', salaryTier) +
    staff.plant_managers * getRoleMonthlyWage(sector, 'plant_managers', salaryTier)
  );
}

export function computeSkuUnitCost(
  sku: Pick<ManufacturingProductSku, 'tier' | 'baseMaterialCost' | 'basePackagingCost' | 'baseEnergyPerUnit'>,
  supplierTier: SupplierTierId,
  lineLevel: number
): number {
  const tierMult = PRODUCT_TIER_META[sku.tier].costMult;
  const supMult = getSupplierSpec(supplierTier).priceMultiplier;
  const levelDiscount = Math.max(0.76, 1 - (lineLevel - 1) * 0.06);
  return round2(
    (sku.baseMaterialCost * supMult * tierMult + sku.basePackagingCost * tierMult + sku.baseEnergyPerUnit) *
      levelDiscount
  );
}

export function computeProductionCapacityPerDay(
  sector: ManufacturingSectorSpec,
  lineLevel: number,
  staff: ManufacturingStaffCounts
): number {
  const levelMult = 1 + (lineLevel - 1) * 0.42;
  const operatorFactor = Math.min(2.6, 0.28 + staff.operators * 0.28);
  const managerBonus = staff.plant_managers > 0 ? 1 + Math.min(0.35, staff.plant_managers * 0.14) : 0.82;
  return Math.max(0, Math.round(sector.baseLineCapacityPerDay * levelMult * operatorFactor * managerBonus));
}

export function computeWarehouseCapacity(sector: ManufacturingSectorSpec, warehouseLevel: number): number {
  return Math.round(sector.baseWarehouseCapacity * (1 + (warehouseLevel - 1) * 0.65));
}

export function getFacilityUpgradeCost(
  kind: 'line' | 'warehouse' | 'qc_lab',
  currentLevel: number
): number {
  const base = kind === 'line' ? 145000 : kind === 'warehouse' ? 88000 : 110000;
  return Math.round(base * Math.pow(1.68, currentLevel - 1));
}

function appendLedger(
  ledger: ManufacturingLedgerItem[],
  date: string,
  title: string,
  amount: number,
  balanceAfter: number,
  kind: ManufacturingLedgerItem['kind']
): ManufacturingLedgerItem[] {
  const item: ManufacturingLedgerItem = {
    id: `mledger_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    date,
    title,
    amount: round2(amount),
    balanceAfter: round2(balanceAfter),
    kind,
  };
  return [item, ...ledger].slice(0, 120);
}

export function evaluateLaunchAudit(
  save: SaveGame,
  config: ManufacturingLaunchConfig
): LaunchAuditReport {
  const sector = getSectorSpec(config.sectorId);
  const legal = getLegalFormSpec(config.legalForm);
  const age = getExactAge(save.birthDate, save.currentDate);
  const skills = getSkillScoresMap(save);
  const certDiscount = getCertDiscountFactor(save);
  const template =
    sector.productTemplates.find((t) => t.id === config.firstProductTemplateId) ??
    sector.productTemplates[0];

  const certCostTotal = Math.round(
    config.certIds.reduce((sum, id) => sum + getCertSpec(id).cost, 0) * certDiscount
  );
  const rawMaterialCost = Math.round(
    config.initialRawMaterials * sector.rawMaterialBaseCost * getSupplierSpec(config.supplierTier).priceMultiplier
  );
  const estimatedStartupCost =
    sector.setupRegistrationCost +
    legal.setupFee +
    sector.setupLineCost +
    sector.setupFacilityDeposit +
    certCostTotal +
    rawMaterialCost;

  const monthlyPayrollEst = computeMonthlyPayroll(
    sector,
    {
      operators: config.initialOperators,
      qc_specialists: config.initialQc,
      sales_b2b: config.initialSales,
      plant_managers: config.initialManagers,
    },
    config.salaryTier
  );
  const monthlyCerts = config.certIds.reduce((s, id) => s + getCertSpec(id).monthlyMaintenance, 0);
  const monthlyFixedEst =
    sector.monthlyFacilityRent +
    sector.monthlyAccountingAndInsurance +
    sector.monthlyUtilitiesBase +
    monthlyCerts +
    monthlyPayrollEst +
    config.marketingBudgetMonthly;
  const estimatedWorkingReserve = Math.max(sector.minWorkingCapitalBuffer, Math.round(monthlyFixedEst * 1.5));
  const totalRequiredCash = estimatedStartupCost + estimatedWorkingReserve;

  const unitCostAvg = computeSkuUnitCost(
    {
      tier: config.firstProductTier,
      baseMaterialCost: template.baseMaterialCost,
      basePackagingCost: template.basePackagingCost,
      baseEnergyPerUnit: template.baseEnergyPerUnit,
    },
    config.supplierTier,
    1
  );
  const effectiveUnitSalePrice = round2(
    config.firstProductPrice * DISTRIBUTION_CHANNEL_META[config.distributionChannel].priceMult
  );
  const unitMarginAvg = round2(effectiveUnitSalePrice - unitCostAvg);
  const marginPct = unitCostAvg > 0 ? Math.round((unitMarginAvg / effectiveUnitSalePrice) * 100) : 0;

  const checks: LaunchAuditCheck[] = [];

  // 1. Age & clean criminal record (hard blockers)
  checks.push({
    id: 'age_18',
    label: 'Pełnoletność założyciela (18+)',
    detail: age.years >= 18 ? `Spełniono (${age.years} lat).` : `Wymagane 18+ lat (masz ${age.years}).`,
    status: age.years >= 18 ? 'pass' : 'fail',
    critical: true,
  });

  const convicted = hasConvictionLocal(save);
  const imprisoned = isInPrisonLocal(save);
  checks.push({
    id: 'clean_record',
    label: 'Niekaralność i zdolność prawna (KRS)',
    detail:
      imprisoned
        ? 'Nie możesz założyć spółki podczas pobytu w więzieniu.'
        : convicted
          ? 'Wyrok karny w rejestrze uniemożliwia wpis do zarządu spółki produkcyjnej.'
          : 'Brak przeszkód prawnych.',
    status: convicted || imprisoned ? 'fail' : 'pass',
    critical: true,
  });

  // 2. Management skill & general knowledge
  checks.push({
    id: 'management_skill',
    label: `Umiejętność zarządzania (min. ${sector.minManagementSkill} pkt)`,
    detail:
      skills.management >= sector.minManagementSkill
        ? `Świetne przygotowanie (${skills.management} pkt).`
        : `Masz tylko ${skills.management} pkt. Ukończ kurs menedżerski lub pracuj w biurze/finansach.`,
    status:
      skills.management >= sector.minManagementSkill
        ? 'pass'
        : skills.management >= sector.minManagementSkill - 12
          ? 'warn'
          : 'fail',
    critical: skills.management < sector.minManagementSkill - 12,
  });

  checks.push({
    id: 'knowledge_score',
    label: `Wiedza ogólna (min. ${sector.minKnowledge} pkt)`,
    detail:
      save.knowledge >= sector.minKnowledge
        ? `Spełniono (${save.knowledge} pkt).`
        : `Za niska wiedza (${save.knowledge} pkt). Łatwo o kosztowne błędy prawne i finansowe.`,
    status:
      save.knowledge >= sector.minKnowledge
        ? 'pass'
        : save.knowledge >= sector.minKnowledge - 12
          ? 'warn'
          : 'fail',
    critical: save.knowledge < sector.minKnowledge - 12,
  });

  const secScore = skills[sector.secondarySkillDomain];
  const secSpec = getSkillDomainSpec(sector.secondarySkillDomain);
  checks.push({
    id: 'sector_skill',
    label: `Doświadczenie branżowe: ${secSpec.shortName} (min. ${sector.minSecondarySkill} pkt)`,
    detail:
      secScore >= sector.minSecondarySkill
        ? `Spełniono (${secScore} pkt).`
        : `Masz ${secScore} pkt. Ukończ kurs branżowy lub zdobądź praktykę, by uniknąć błędów produkcji.`,
    status: secScore >= sector.minSecondarySkill ? 'pass' : 'warn',
    critical: false,
  });

  // 3. Founder sobriety / mental state
  const impaired = Boolean(
    (save.intoxicationLevel || 0) >= 20 ||
      (save.substances?.cannabisPhaseMinutesLeft || 0) > 0 ||
      (save.substances?.powderPhaseMinutesLeft || 0) > 0 ||
      (save.stress || 0) >= 75
  );
  checks.push({
    id: 'founder_focus',
    label: 'Czysty umysł i gotowość zarządcza',
    detail: impaired
      ? 'Nie zakładaj firmy pod wpływem używek ani przy skrajnym stresie (≥ 75%).'
      : 'Trzeźwa ocena sytuacji i stabilny stan psychiczny.',
    status: impaired ? 'fail' : 'pass',
    critical: impaired,
  });

  // 4. Capital & buffer
  const deposit = Math.max(0, Math.round(config.initialCapitalDeposit));
  checks.push({
    id: 'bank_funds',
    label: `Środki na koncie bankowym (${deposit.toLocaleString('pl-PL')} zł)`,
    detail:
      save.bankBalance >= deposit
        ? `Dostępne saldo bankowe: ${Math.round(save.bankBalance).toLocaleString('pl-PL')} zł.`
        : `Brakuje ${Math.round(deposit - save.bankBalance).toLocaleString('pl-PL')} zł na koncie bankowym.`,
    status: save.bankBalance >= deposit ? 'pass' : 'fail',
    critical: true,
  });

  checks.push({
    id: 'capital_reserve',
    label: `Pełny kapitał + poduszka płynności (${totalRequiredCash.toLocaleString('pl-PL')} zł)`,
    detail:
      deposit >= totalRequiredCash
        ? `Rezerwa po uruchomieniu: +${(deposit - estimatedStartupCost).toLocaleString('pl-PL')} zł na koncie firmy.`
        : deposit >= estimatedStartupCost + 40000
          ? `Pokrywa start, ale rezerwa to tylko ${(deposit - estimatedStartupCost).toLocaleString('pl-PL')} zł (zalecane min. ${estimatedWorkingReserve.toLocaleString('pl-PL')} zł).`
          : `Za mały kapitał na uruchomienie zakładu! Sam start wymaga ${estimatedStartupCost.toLocaleString('pl-PL')} zł.`,
    status:
      deposit >= totalRequiredCash
        ? 'pass'
        : deposit >= estimatedStartupCost + 40000
          ? 'warn'
          : 'fail',
    critical: deposit < estimatedStartupCost + 40000,
  });

  // 5. Company & product name
  const validNames = config.companyName.trim().length >= 3 && config.firstProductName.trim().length >= 3;
  checks.push({
    id: 'brand_names',
    label: 'Nazwa spółki i pierwszego produktu',
    detail: validNames
      ? `„${config.companyName.trim()}” · „${config.firstProductName.trim()}”`
      : 'Podaj poprawne nazwy (min. 3 znaki każda).',
    status: validNames ? 'pass' : 'fail',
    critical: true,
  });

  // 6. Mandatory certifications
  const missingMandatory = sector.mandatoryCertIds.filter((c) => !config.certIds.includes(c));
  checks.push({
    id: 'mandatory_certs',
    label: `Obowiązkowe certyfikaty (${sector.regulatoryAuthorityName})`,
    detail:
      missingMandatory.length === 0
        ? 'Wszystkie wymagane normy prawne i bezpieczeństwa zaznaczone.'
        : `Brakuje: ${missingMandatory.map((c) => getCertSpec(c).code).join(', ')}! Grozi natychmiastowe zamknięcie i kara.`,
    status: missingMandatory.length === 0 ? 'pass' : 'fail',
    critical: missingMandatory.length > 0,
  });

  // 7. Unit economics / zero-loss pricing
  checks.push({
    id: 'unit_margin',
    label: `Kalkulacja marży (${effectiveUnitSalePrice.toFixed(2)} zł netto sprzedaży vs ${unitCostAvg.toFixed(2)} zł kosztu)`,
    detail:
      unitMarginAvg <= 0
        ? `BŁĄD KRYTYCZNY: sprzedajesz ze stratą ${unitMarginAvg.toFixed(2)} zł na każdej sztuce!`
        : marginPct < 18
          ? `Bardzo niska marża (${marginPct}%). Koszty stałe szybko pochłoną kapitał — zalecane min. 22%.`
          : `Zdrowa marża jednostkowa: +${unitMarginAvg.toFixed(2)} zł/szt. (${marginPct}%).`,
    status: unitMarginAvg <= 0 ? 'fail' : marginPct < 18 ? 'warn' : 'pass',
    critical: unitMarginAvg <= 0,
  });

  // 8. Staffing (no missing critical roles)
  const hasLineStaff = config.initialOperators >= 2 && config.initialQc >= 1 && config.initialManagers >= 1;
  checks.push({
    id: 'critical_staff',
    label: 'Obsada kluczowych stanowisk (min. 2 oper., 1 QC, 1 kierownik)',
    detail: hasLineStaff
      ? `Zapewniona pełna kontrola produkcji i jakości (${config.initialOperators} op. / ${config.initialQc} QC / ${config.initialSales} B2B / ${config.initialManagers} kier.).`
      : config.initialOperators === 0
        ? 'BŁĄD: 0 operatorów oznacza zatrzymaną linię produkcyjną!'
        : `Brakuje ${config.initialQc < 1 ? 'specjalisty QC (ryzyko wad!) ' : ''}${config.initialManagers < 1 ? 'kierownika produkcji (chaos!) ' : ''}${config.initialOperators < 2 ? 'operatorów linii' : ''}.`,
    status: config.initialOperators === 0 ? 'fail' : hasLineStaff ? 'pass' : 'warn',
    critical: config.initialOperators === 0,
  });

  // 9. Supplier quality & initial raw materials
  const minRaw = Math.max(200, config.firstProductDailyTarget * 10);
  checks.push({
    id: 'raw_materials',
    label: `Początkowy zapas surowców (zalecane min. ${minRaw.toLocaleString('pl-PL')} jedn.)`,
    detail:
      config.initialRawMaterials >= minRaw
        ? `Zapas na ponad 10 dni ciągłej produkcji.`
        : config.initialRawMaterials < config.firstProductDailyTarget * 3
          ? 'Krytycznie mało surowca — zakład stanie już w pierwszym tygodniu!'
          : 'Mały zapas buforowy — szybko uzupełnij magazyn po starcie.',
    status:
      config.initialRawMaterials >= minRaw
        ? 'pass'
        : config.initialRawMaterials < config.firstProductDailyTarget * 3
          ? 'fail'
          : 'warn',
    critical: config.initialRawMaterials < config.firstProductDailyTarget * 3,
  });

  checks.push({
    id: 'supplier_choice',
    label: 'Jakość łańcucha dostaw',
    detail:
      config.supplierTier === 'budget'
        ? 'Uwaga: najtańszy dostawca drastycznie zwiększa ryzyko wadliwej partii i wycofania towaru!'
        : `Wybrano: ${getSupplierSpec(config.supplierTier).name}.`,
    status: config.supplierTier === 'budget' ? 'warn' : 'pass',
    critical: false,
  });

  const criticalFailures = checks.filter((c) => c.critical && c.status === 'fail');
  const warnings = checks.filter((c) => c.status === 'warn' || (!c.critical && c.status === 'fail'));
  const passCount = checks.filter((c) => c.status === 'pass').length;
  const readinessScorePct = Math.round((passCount / checks.length) * 100);

  return {
    canLaunchStrict: criticalFailures.length === 0 && warnings.length === 0,
    canLaunchRisky: criticalFailures.length === 0,
    readinessScorePct,
    criticalFailures,
    warnings,
    allChecks: checks,
    estimatedStartupCost,
    estimatedWorkingReserve,
    totalRequiredCash,
    unitCostAvg,
    unitMarginAvg,
  };
}

function generateB2BContractOffers(
  sector: ManufacturingSectorSpec,
  skus: ManufacturingProductSku[],
  reputation: number,
  salesCount: number,
  currentDate: string
): ManufacturingB2BContract[] {
  const activeSku = skus.find((s) => s.active) ?? skus[0];
  if (!activeSku) return [];

  const pool = [
    {
      clientName: 'Hurtownia Regionalna „PolHurt”',
      channel: 'wholesale' as DistributionChannelId,
      emoji: '📦',
      priceMultiplier: 0.88,
      dailyMult: 0.35,
      minQuality: 58,
      minRep: 15,
      days: 30,
    },
    {
      clientName: 'Sieć Convenience „Sklep24 Express”',
      channel: 'retail_chains' as DistributionChannelId,
      emoji: '🏪',
      priceMultiplier: 0.84,
      dailyMult: 0.55,
      minQuality: 70,
      minRep: 40,
      days: 45,
    },
    {
      clientName: 'Dyskont Krajowy „MaxiMarket”',
      channel: 'retail_chains' as DistributionChannelId,
      emoji: '🛒',
      priceMultiplier: 0.78,
      dailyMult: 0.85,
      minQuality: 76,
      minRep: 55,
      days: 60,
    },
    {
      clientName: 'Grupa Dystrybucyjna „AlpenHandel DE”',
      channel: 'export_eu' as DistributionChannelId,
      emoji: '🇪🇺',
      priceMultiplier: 1.04,
      dailyMult: 0.7,
      minQuality: 84,
      minRep: 68,
      days: 60,
    },
  ];

  const baseDaily = Math.max(20, Math.round(sector.baseLineCapacityPerDay * 0.45));
  const offerCount = Math.min(pool.length, 2 + Math.min(2, salesCount));

  return pool.slice(0, offerCount).map((p, idx) => {
    const qty = Math.max(10, Math.round(baseDaily * p.dailyMult * (0.9 + Math.random() * 0.25)));
    const penaltyPerUnit = round2(activeSku.unitPrice * 0.45);
    return {
      id: `b2b_${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 6)}`,
      clientName: p.clientName,
      channel: p.channel,
      emoji: p.emoji,
      skuId: activeSku.id,
      dailyRequiredUnits: qty,
      priceMultiplier: p.priceMultiplier,
      minQualityRequired: p.minQuality,
      minReputationRequired: Math.max(0, p.minRep - (reputation >= 80 ? 5 : 0)),
      penaltyPerMissedUnit: penaltyPerUnit,
      breachCancellationFee: Math.round(qty * activeSku.unitPrice * 6),
      daysTotal: p.days,
      daysLeft: p.days,
      consecutiveMissDays: 0,
      status: 'offered',
      totalDeliveredUnits: 0,
      totalRevenue: 0,
    };
  });
}

export function completeExecutiveCourse(
  save: SaveGame,
  courseId: ExecutiveCourseId
): { ok: boolean; nextSave: SaveGame; message: string } {
  const course = EXECUTIVE_COURSES.find((c) => c.id === courseId);
  if (!course) return { ok: false, nextSave: save, message: 'Nie znaleziono kursu.' };
  if (isInPrisonLocal(save)) {
    return { ok: false, nextSave: save, message: 'Nie możesz odbywać kursów podczas pobytu w więzieniu.' };
  }
  const already = save.manufacturing?.completedCourses || [];
  if (already.includes(courseId)) {
    return { ok: false, nextSave: save, message: 'Ten kurs został już ukończony.' };
  }
  if (save.bankBalance < course.cost) {
    return {
      ok: false,
      nextSave: save,
      message: `Brak środków na koncie bankowym (potrzeba ${course.cost.toLocaleString('pl-PL')} zł).`,
    };
  }

  let next = awardSkillExperience(save, {
    management: course.managementBoost,
    ...(course.secondaryBoost ? { [course.secondaryBoost.domain]: course.secondaryBoost.amount } : {}),
  });

  const nextCompleted = [...already, courseId];
  const prevMfg = next.manufacturing;
  next = {
    ...next,
    bankBalance: round2(next.bankBalance - course.cost),
    knowledge: Math.min(100, (next.knowledge || 0) + course.knowledgeBoost),
    currentDate: addDaysISO(next.currentDate, course.durationDays),
    events: [
      makeEvent(
        addDaysISO(next.currentDate, course.durationDays),
        `Ukończono kurs: ${course.title}`,
        `+${course.managementBoost} Zarządzanie · +${course.knowledgeBoost} Wiedza. Czas trwania: ${course.durationDays} dni.`,
        'positive',
        -course.cost
      ),
      ...(next.events || []),
    ].slice(0, 80),
    manufacturing: prevMfg
      ? {
          ...prevMfg,
          completedCourses: nextCompleted,
        }
      : {
          status: 'none',
          companyName: '',
          sectorId: 'beverages',
          legalForm: 'sp_zoo',
          nip: '',
          regon: '',
          iban: '',
          foundedDate: '',
          companyBalance: 0,
          debtLimit: 0,
          negativeBalanceDays: 0,
          totalRevenueAllTime: 0,
          totalExpensesAllTime: 0,
          totalNetProfitAllTime: 0,
          totalTaxesPaidAllTime: 0,
          totalPenaltiesPaidAllTime: 0,
          totalDividendsPaidAllTime: 0,
          monthlyAccruedRevenue: 0,
          monthlyAccruedCosts: 0,
          marketingBudgetMonthly: 0,
          lineLevel: 1,
          warehouseLevel: 1,
          qcLabLevel: 1,
          ownedCerts: [],
          supplierTier: 'reliable',
          distributionChannel: 'wholesale',
          rawMaterialUnits: 0,
          finishedStockUnits: 0,
          warehouseCapacity: 0,
          staff: { operators: 0, qc_specialists: 0, sales_b2b: 0, plant_managers: 0 },
          salaryTier: 'market',
          teamMorale: 75,
          qualityScore: 75,
          reputation: 50,
          complianceScore: 80,
          efficiencyScore: 75,
          defectRatePct: 2.5,
          mistakeCount: 0,
          skus: [],
          contracts: [],
          activeCrisis: null,
          lastDailyReport: null,
          recentReports: [],
          ledger: [],
          completedCourses: nextCompleted,
          totalUnitsProducedAllTime: 0,
          totalUnitsSoldAllTime: 0,
          totalUnitsDefectiveAllTime: 0,
        },
  };
  next = applyHappinessDelta(next, 3, 'Ukończono kurs menedżerski');

  return {
    ok: true,
    nextSave: next,
    message: `Ukończono „${course.title}”! Zarządzanie +${course.managementBoost} pkt, Wiedza +${course.knowledgeBoost} pkt.`,
  };
}

export function launchManufacturingCompany(
  save: SaveGame,
  config: ManufacturingLaunchConfig
): { ok: boolean; nextSave: SaveGame; message: string } {
  if (save.manufacturing && save.manufacturing.status === 'active') {
    return { ok: false, nextSave: save, message: 'Prowadzisz już aktywną firmę produkcyjną.' };
  }

  const audit = evaluateLaunchAudit(save, config);
  if (audit.criticalFailures.length > 0) {
    return {
      ok: false,
      nextSave: save,
      message: `Nie można uruchomić firmy — błędy krytyczne: ${audit.criticalFailures[0].label}.`,
    };
  }
  if (!audit.canLaunchStrict && !config.acknowledgeRisks) {
    return {
      ok: false,
      nextSave: save,
      message:
        'Plan firmy zawiera ostrzeżenia ryzyka! Popraw wszystkie błędy, aby wystartować perfekcyjnie, albo świadomie potwierdź ryzyko.',
    };
  }

  const sector = getSectorSpec(config.sectorId);
  const legal = getLegalFormSpec(config.legalForm);
  const template =
    sector.productTemplates.find((t) => t.id === config.firstProductTemplateId) ??
    sector.productTemplates[0];
  const openingCompanyBalance = round2(config.initialCapitalDeposit - audit.estimatedStartupCost);
  const startingErrors = audit.warnings.length;
  const startingQuality = clamp(
    74 +
      (config.supplierTier === 'certified_premium' ? 10 : config.supplierTier === 'budget' ? -15 : 0) +
      config.initialQc * 4 +
      config.certIds.reduce((s, id) => s + Math.round(getCertSpec(id).qualityBonus * 0.6), 0) -
      startingErrors * 4,
    30,
    98
  );
  const startingCompliance = clamp(
    65 +
      config.certIds.reduce((s, id) => s + getCertSpec(id).complianceBonus, 0) -
      (startingErrors > 0 ? startingErrors * 6 : 0),
    35,
    100
  );
  const startingRep = clamp(42 + (legal.id === 'sa' ? 14 : legal.id === 'psa' ? 7 : 0) + (startingErrors === 0 ? 12 : -startingErrors * 4), 20, 85);

  const firstSku: ManufacturingProductSku = {
    id: `sku_${Date.now()}`,
    name: config.firstProductName.trim(),
    templateId: template.id,
    unitLabel: template.unitLabel,
    tier: config.firstProductTier,
    unitPrice: round2(config.firstProductPrice),
    dailyTargetUnits: Math.max(10, Math.round(config.firstProductDailyTarget)),
    materialsPerUnit: template.materialsPerUnit,
    baseMaterialCost: template.baseMaterialCost,
    basePackagingCost: template.basePackagingCost,
    baseEnergyPerUnit: template.baseEnergyPerUnit,
    active: true,
    totalProduced: 0,
    totalSold: 0,
    totalDefective: 0,
    createdAtDate: save.currentDate,
  };

  const staff: ManufacturingStaffCounts = {
    operators: Math.max(1, config.initialOperators),
    qc_specialists: Math.max(0, config.initialQc),
    sales_b2b: Math.max(0, config.initialSales),
    plant_managers: Math.max(0, config.initialManagers),
  };

  const offers = generateB2BContractOffers(sector, [firstSku], startingRep, staff.sales_b2b, save.currentDate);
  const debtLimit = Math.round(sector.minTotalCapitalRequired * legal.debtLimitFactor);

  let ledger: ManufacturingLedgerItem[] = [];
  ledger = appendLedger(
    ledger,
    save.currentDate,
    `Wniesienie kapitału założycielskiego (${legal.shortName})`,
    config.initialCapitalDeposit,
    config.initialCapitalDeposit,
    'transfer'
  );
  ledger = appendLedger(
    ledger,
    save.currentDate,
    'Rejestracja, linia produkcyjna, kaucja, certyfikaty i surowce',
    -audit.estimatedStartupCost,
    openingCompanyBalance,
    'investment'
  );

  const newCompany: ManufacturingCompanyState = {
    status: 'active',
    companyName: config.companyName.trim(),
    sectorId: config.sectorId,
    legalForm: config.legalForm,
    nip: generatePolishNip(),
    regon: generatePolishRegon(),
    iban: generateBusinessIban(),
    foundedDate: save.currentDate,
    companyBalance: openingCompanyBalance,
    debtLimit,
    negativeBalanceDays: 0,
    totalRevenueAllTime: 0,
    totalExpensesAllTime: audit.estimatedStartupCost,
    totalNetProfitAllTime: -audit.estimatedStartupCost,
    totalTaxesPaidAllTime: 0,
    totalPenaltiesPaidAllTime: 0,
    totalDividendsPaidAllTime: 0,
    monthlyAccruedRevenue: 0,
    monthlyAccruedCosts: 0,
    marketingBudgetMonthly: Math.max(0, Math.round(config.marketingBudgetMonthly)),
    lineLevel: 1,
    warehouseLevel: 1,
    qcLabLevel: 1,
    ownedCerts: [...config.certIds],
    supplierTier: config.supplierTier,
    distributionChannel: config.distributionChannel,
    rawMaterialUnits: Math.max(0, Math.round(config.initialRawMaterials)),
    finishedStockUnits: 0,
    warehouseCapacity: computeWarehouseCapacity(sector, 1),
    staff,
    salaryTier: config.salaryTier,
    teamMorale: SALARY_TIER_META[config.salaryTier].moraleTarget,
    qualityScore: startingQuality,
    reputation: startingRep,
    complianceScore: startingCompliance,
    efficiencyScore: startingErrors === 0 ? 86 : Math.max(45, 76 - startingErrors * 7),
    defectRatePct: startingErrors === 0 ? 1.2 : round2(2.6 + startingErrors * 1.4),
    mistakeCount: startingErrors,
    skus: [firstSku],
    contracts: offers,
    activeCrisis: null,
    lastDailyReport: null,
    recentReports: [],
    ledger,
    completedCourses: save.manufacturing?.completedCourses || [],
    totalUnitsProducedAllTime: 0,
    totalUnitsSoldAllTime: 0,
    totalUnitsDefectiveAllTime: 0,
    auditRiskLaunched: !audit.canLaunchStrict,
    startupErrorsCount: startingErrors,
  };

  let next = awardSkillExperience(save, { management: 6 });
  next = {
    ...next,
    bankBalance: round2(next.bankBalance - config.initialCapitalDeposit),
    manufacturing: newCompany,
    events: [
      makeEvent(
        save.currentDate,
        `Uruchomiono firmę produkcyjną: ${newCompany.companyName}`,
        `${sector.emoji} ${sector.name} (${legal.shortName}) · ${startingErrors === 0 ? 'Start perfekcyjny (0 błędów audytu)!' : `Start z ryzykiem (${startingErrors} ostrzeżeń audytu).`}`,
        startingErrors === 0 ? 'positive' : 'warning',
        -config.initialCapitalDeposit
      ),
      ...(next.events || []),
    ].slice(0, 80),
    newsArticles: [
      makeNews(
        save.currentDate,
        `Nowy gracz na rynku: „${newCompany.companyName}” otwiera zakład`,
        `${save.playerName} zainwestował(a) ${config.initialCapitalDeposit.toLocaleString('pl-PL')} zł w uruchomienie firmy w branży „${sector.shortName}”. Pierwszym produktem jest ${firstSku.name}.`,
        false
      ),
      ...(next.newsArticles || []),
    ].slice(0, 30),
  };
  next = applyHappinessDelta(next, startingErrors === 0 ? 10 : 5, 'Otwarcie własnej firmy produkcyjnej');

  return {
    ok: true,
    nextSave: next,
    message:
      startingErrors === 0
        ? `Gratulacje! „${newCompany.companyName}” uruchomiona perfekcyjnie (0 błędów). Konto firmy: ${openingCompanyBalance.toLocaleString('pl-PL')} zł.`
        : `„${newCompany.companyName}” uruchomiona z ${startingErrors} ostrzeżeniami ryzyka — monitoruj jakość, zapasy i płynność!`,
  };
}

function rollManufacturingCrisis(
  mfg: ManufacturingCompanyState,
  sector: ManufacturingSectorSpec,
  date: string
): ManufacturingCrisis | null {
  if (mfg.activeCrisis) return mfg.activeCrisis;
  const hired = normalizeHiredServices(mfg.hiredServices);
  const supRisk = getSupplierSpec(mfg.supplierTier).defectRiskDelta;
  const qcMitigation = Math.min(0.6, mfg.staff.qc_specialists * 0.14 + (mfg.qcLabLevel - 1) * 0.08);
  const managerMitigation = mfg.staff.plant_managers > 0 ? 0.28 : -0.3;
  let serviceRiskFactor = 1;
  if (hired.includes('accountant')) serviceRiskFactor -= 0.16;
  if (hired.includes('cleaning_company')) serviceRiskFactor -= 0.22;
  if (hired.includes('bhp_fire_service')) serviceRiskFactor -= 0.22;
  if (hired.includes('eco_legal_service')) serviceRiskFactor -= 0.25;
  serviceRiskFactor = Math.max(0.28, serviceRiskFactor);

  const baseChance =
    (0.011 + Math.max(0, 75 - mfg.qualityScore) * 0.0007 + Math.max(0, supRisk) * 0.004 + (mfg.auditRiskLaunched ? 0.008 : 0)) *
    Math.max(0.28, 1 - qcMitigation - managerMitigation) *
    serviceRiskFactor;

  if (Math.random() >= baseChance) return null;

  const pick: ManufacturingCrisisId = (() => {
    const r = Math.random();
    if (mfg.supplierTier === 'budget' && r < 0.42) return 'supplier_fraud';
    if (mfg.complianceScore < 65 && !hired.includes('cleaning_company') && !hired.includes('eco_legal_service') && r < 0.6) {
      return 'sanepid_audit_hit';
    }
    if (r < 0.24) return 'defective_batch';
    if (r < 0.46) return hired.includes('bhp_fire_service') ? 'raw_material_spike' : 'line_breakdown';
    if (r < 0.64) return 'raw_material_spike';
    if (r < 0.8) return hired.includes('accountant') ? 'raw_material_spike' : 'chain_payment_delay';
    return hired.includes('eco_legal_service') ? 'raw_material_spike' : 'pr_scandal';
  })();

  const scale = Math.max(1, mfg.lineLevel * 0.85);
  const map: Record<ManufacturingCrisisId, Omit<ManufacturingCrisis, 'id' | 'startedDate'>> = {
    defective_batch: {
      title: 'Wadliwa partia na rynku — groźba wycofania!',
      severity: 'critical',
      description: `Klienci zgłaszają wady produktu. Brak natychmiastowego wycofania i badań obniży reputację i sprowadzi karę ${sector.regulatoryAuthorityName}.`,
      daysLeft: 6,
      dailyCostDrain: Math.round(6200 * scale),
      dailyReputationDrop: 4.5,
      fullFixCost: Math.round(58000 * scale),
      partialFixCost: Math.round(24000 * scale),
    },
    line_breakdown: {
      title: 'Poważna awaria głównej linii produkcyjnej',
      severity: 'critical',
      description: 'Zatrzymanie maszyn na hali. Produkcja jest zablokowana do czasu interwencji serwisu.',
      daysLeft: 5,
      dailyCostDrain: Math.round(4100 * scale),
      dailyReputationDrop: 1.8,
      fullFixCost: Math.round(46000 * scale),
      partialFixCost: Math.round(22000 * scale),
      blocksProduction: true,
    },
    raw_material_spike: {
      title: 'Nagły skok cen surowców u dostawców',
      severity: 'high',
      description: 'Zawirowania na rynku surowców podnoszą koszty operacyjne zakładu.',
      daysLeft: 8,
      dailyCostDrain: Math.round(3200 * scale),
      dailyReputationDrop: 0.5,
      fullFixCost: Math.round(34000 * scale),
      partialFixCost: Math.round(16000 * scale),
    },
    sanepid_audit_hit: {
      title: `Niezapowiedziana kontrola: ${sector.regulatoryAuthorityName}`,
      severity: 'critical',
      description: 'Inspektorzy wykryli uchybienia w dokumentacji i higienie. Grozi wysoka grzywna i wstrzymanie sprzedaży.',
      daysLeft: 6,
      dailyCostDrain: Math.round(5600 * scale),
      dailyReputationDrop: 3.8,
      fullFixCost: Math.round(64000 * scale),
      partialFixCost: Math.round(28000 * scale),
    },
    supplier_fraud: {
      title: 'Nieuczciwy dostawca — zanieczyszczony surowiec',
      severity: 'critical',
      description: 'Tańszy dostawca wysłał partię niespełniającą norm. Trzeba zabezpieczyć linię i wymienić zapas.',
      daysLeft: 5,
      dailyCostDrain: Math.round(4800 * scale),
      dailyReputationDrop: 3.2,
      fullFixCost: Math.round(52000 * scale),
      partialFixCost: Math.round(23000 * scale),
    },
    chain_payment_delay: {
      title: 'Opóźnienie płatności od dużego kontrahenta',
      severity: 'high',
      description: 'Sieć handlowa wstrzymała rozliczenie faktur. Presja na płynność firmy.',
      daysLeft: 7,
      dailyCostDrain: Math.round(5100 * scale),
      dailyReputationDrop: 0.8,
      fullFixCost: Math.round(30000 * scale),
      partialFixCost: Math.round(14000 * scale),
    },
    pr_scandal: {
      title: 'Kryzys wizerunkowy w mediach społecznościowych',
      severity: 'high',
      description: 'Negatywna recenzja viralowa uderza w sprzedaż bezpośrednią i morale załogi.',
      daysLeft: 6,
      dailyCostDrain: Math.round(2900 * scale),
      dailyReputationDrop: 4.0,
      fullFixCost: Math.round(38000 * scale),
      partialFixCost: Math.round(15000 * scale),
    },
  };

  return { id: pick, startedDate: date, ...map[pick] };
}

export function tickManufacturingDay(
  save: SaveGame,
  nextDate: string,
  isFirstOfMonth: boolean
): { nextState: SaveGame; highlight: string | null } {
  const mfg = save.manufacturing;
  if (!mfg || mfg.status !== 'active') return { nextState: save, highlight: null };

  const sector = getSectorSpec(mfg.sectorId);
  const legal = getLegalFormSpec(mfg.legalForm);
  const sup = getSupplierSpec(mfg.supplierTier);
  const sal = SALARY_TIER_META[mfg.salaryTier];
  const notes: string[] = [];

  let balance = mfg.companyBalance;
  let ledger = mfg.ledger || [];
  let revToday = 0;
  let varCostsToday = 0;
  let penaltiesToday = 0;
  let fixedDrainToday = 0;
  let totalTaxes = mfg.totalTaxesPaidAllTime;
  let totalPenalties = mfg.totalPenaltiesPaidAllTime;
  let monthlyRev = mfg.monthlyAccruedRevenue;
  let monthlyCosts = mfg.monthlyAccruedCosts;

  let rawMaterials = mfg.rawMaterialUnits;
  let finishedStock = mfg.finishedStockUnits;
  let morale = mfg.teamMorale;
  let quality = mfg.qualityScore;
  let reputation = mfg.reputation;
  let compliance = mfg.complianceScore;
  let mistakeCount = mfg.mistakeCount;

  const hiredServices = normalizeHiredServices(mfg.hiredServices);
  const hasAccountant = hiredServices.includes('accountant');
  const hasCleaning = hiredServices.includes('cleaning_company');
  const hasBhp = hiredServices.includes('bhp_fire_service');
  const hasEcoLegal = hiredServices.includes('eco_legal_service');

  // Morale & quality drift based on management quality & preventive services
  morale = clamp(
    morale +
      (sal.moraleTarget - morale) * 0.08 +
      (mfg.staff.plant_managers > 0 ? 0.35 : -0.7) +
      (hasBhp ? 0.25 : 0),
    10,
    100
  );
  const certQualityBonus = mfg.ownedCerts.reduce((s, id) => s + getCertSpec(id).qualityBonus * 0.15, 0);
  const qcFactor = mfg.staff.qc_specialists * 2.4 + (mfg.qcLabLevel - 1) * 3.5;
  const targetQuality = clamp(
    60 +
      sup.qualityBonus +
      sal.qualityDelta +
      certQualityBonus +
      qcFactor +
      (mfg.staff.plant_managers > 0 ? 5 : -10) +
      (hasCleaning ? 3 : 0),
    20,
    99
  );
  quality = clamp(quality + (targetQuality - quality) * 0.12, 10, 100);

  const missingMandatory = sector.mandatoryCertIds.filter((c) => !mfg.ownedCerts.includes(c)).length;
  const serviceComplianceDaily =
    (hasCleaning ? 1.4 : 0) +
    (hasBhp ? 0.8 : 0) +
    (hasEcoLegal ? 0.8 : 0) +
    (hasAccountant ? 0.6 : 0);
  compliance = clamp(
    compliance +
      (missingMandatory > 0 ? -2.2 : mfg.staff.qc_specialists > 0 ? 0.25 : -0.65) +
      serviceComplianceDaily,
    10,
    100
  );

  // Marketing gently supports reputation
  if (mfg.marketingBudgetMonthly >= 12000) {
    reputation = clamp(reputation + 0.35, 5, 100);
  } else if (mfg.marketingBudgetMonthly === 0) {
    reputation = clamp(reputation - 0.1, 5, 100);
  }

  // Defect rate calculation
  const certDefectCut = mfg.ownedCerts.reduce((s, id) => s + getCertSpec(id).defectReductionPct, 0);
  const rawDefectPct =
    3.6 +
    sup.defectRiskDelta -
    mfg.staff.qc_specialists * 0.55 -
    (mfg.qcLabLevel - 1) * 0.45 -
    (mfg.staff.plant_managers > 0 ? 0.65 : -1.8) -
    certDefectCut * 0.04 +
    Math.max(0, 65 - morale) * 0.06;
  const defectRatePct = round2(clamp(rawDefectPct, 0.3, 24));

  // Production across active SKUs
  const lineCapToday = mfg.activeCrisis?.blocksProduction
    ? 0
    : computeProductionCapacityPerDay(sector, mfg.lineLevel, mfg.staff);
  let capRemaining = lineCapToday;
  let producedToday = 0;
  let defectiveToday = 0;

  if (mfg.activeCrisis?.blocksProduction) {
    notes.push('Produkcja wstrzymana przez awarię linii!');
  }

  const nextSkus = mfg.skus.map((sku) => {
    if (!sku.active || capRemaining <= 0) return sku;
    const freeSpace = Math.max(0, mfg.warehouseCapacity - finishedStock);
    if (freeSpace <= 0) {
      notes.push('Magazyn wyrobów gotowych pełny — produkcja ograniczona!');
      return sku;
    }
    const maxByRaw = Math.floor(rawMaterials / Math.max(0.1, sku.materialsPerUnit));
    if (maxByRaw <= 0) {
      notes.push(`Brak surowców dla „${sku.name}” — zamów dostawę!`);
      return sku;
    }

    const runUnits = Math.min(sku.dailyTargetUnits, capRemaining, freeSpace, maxByRaw);
    if (runUnits <= 0) return sku;

    capRemaining -= runUnits;
    rawMaterials = round2(Math.max(0, rawMaterials - runUnits * sku.materialsPerUnit));

    const defects = Math.round(runUnits * (defectRatePct / 100));
    const goodUnits = Math.max(0, runUnits - defects);
    finishedStock += goodUnits;
    producedToday += runUnits;
    defectiveToday += defects;

    const unitCost = computeSkuUnitCost(sku, mfg.supplierTier, mfg.lineLevel);
    // Material already paid upon delivery; charge packaging + energy + line wear (~48% of unit cost)
    const runOpCost = round2(runUnits * unitCost * 0.48);
    varCostsToday = round2(varCostsToday + runOpCost);

    return {
      ...sku,
      totalProduced: sku.totalProduced + goodUnits,
      totalDefective: sku.totalDefective + defects,
    };
  });

  if (defectiveToday > 0 && defectRatePct >= 6) {
    reputation = clamp(reputation - 0.8, 5, 100);
    mistakeCount += 1;
    notes.push(`Wysoki odsetek wadliwych sztuk (${defectRatePct}%) — sprawdź QC i dostawcę!`);
  }

  // Fulfill active B2B contracts first (priority!)
  let soldContractsToday = 0;
  let nextContracts = mfg.contracts.map((c) => {
    if (c.status !== 'active') return c;
    const sku = nextSkus.find((s) => s.id === c.skuId) ?? nextSkus[0];
    if (!sku) return c;

    const qualityOk = quality >= c.minQualityRequired - 3;
    const deliverUnits = qualityOk ? Math.min(finishedStock, c.dailyRequiredUnits) : 0;
    const missed = Math.max(0, c.dailyRequiredUnits - deliverUnits);
    let revC = 0;

    if (deliverUnits > 0) {
      finishedStock -= deliverUnits;
      soldContractsToday += deliverUnits;
      const unitSalePrice = round2(sku.unitPrice * c.priceMultiplier);
      revC = round2(deliverUnits * unitSalePrice);
      revToday = round2(revToday + revC);
      sku.totalSold += deliverUnits;
    }

    let consecutiveMiss = c.consecutiveMissDays;
    let status: ManufacturingB2BContract['status'] = c.status;

    if (missed > 0) {
      consecutiveMiss += 1;
      const pen = round2(missed * c.penaltyPerMissedUnit);
      penaltiesToday = round2(penaltiesToday + pen);
      reputation = clamp(reputation - 1.2, 5, 100);
      mistakeCount += 1;
      notes.push(
        qualityOk
          ? `Brak ${missed} szt. dla ${c.clientName} — kara -${pen.toLocaleString('pl-PL')} zł!`
          : `Odrzucona dostawa dla ${c.clientName} (niska jakość ${Math.round(quality)}% < ${c.minQualityRequired}%) — kara -${pen.toLocaleString('pl-PL')} zł!`
      );
      if (consecutiveMiss >= 4) {
        status = 'breached';
        penaltiesToday = round2(penaltiesToday + c.breachCancellationFee);
        reputation = clamp(reputation - 8, 5, 100);
        notes.push(`ZERWANO KONTRAKT z ${c.clientName}! Kara umowna -${c.breachCancellationFee.toLocaleString('pl-PL')} zł.`);
      }
    } else {
      consecutiveMiss = 0;
      reputation = clamp(reputation + 0.12, 5, 100);
    }

    const daysLeft = c.daysLeft - 1;
    if (status === 'active' && daysLeft <= 0) {
      status = 'completed';
      reputation = clamp(reputation + 3, 5, 100);
      notes.push(`Zakończono z sukcesem kontrakt B2B z ${c.clientName}!`);
    }

    return {
      ...c,
      daysLeft: Math.max(0, daysLeft),
      consecutiveMissDays: consecutiveMiss,
      status,
      totalDeliveredUnits: c.totalDeliveredUnits + deliverUnits,
      totalRevenue: round2(c.totalRevenue + revC),
    };
  });

  // Direct market sales for remaining finished stock
  let soldDirectToday = 0;
  const channelMeta = DISTRIBUTION_CHANNEL_META[mfg.distributionChannel];
  const primaryActiveSku = nextSkus.find((s) => s.active) ?? nextSkus[0];
  if (primaryActiveSku && finishedStock > 0) {
    const repFactor = 0.45 + (reputation / 100) * 0.95;
    const mktFactor = 1 + Math.min(0.65, mfg.marketingBudgetMonthly / 45000);
    const salesTeamFactor = 1 + Math.min(0.85, mfg.staff.sales_b2b * 0.22);
    const legalBonus = 1 + legal.revenueBonusPct / 100;
    const tierDemand = PRODUCT_TIER_META[primaryActiveSku.tier].demandMult;
    const demandToday = Math.max(
      12,
      Math.round(
        sector.baseLineCapacityPerDay *
          0.42 *
          channelMeta.demandMult *
          repFactor *
          mktFactor *
          salesTeamFactor *
          tierDemand
      )
    );
    soldDirectToday = Math.min(finishedStock, demandToday);
    if (soldDirectToday > 0) {
      finishedStock -= soldDirectToday;
      const salePrice = round2(primaryActiveSku.unitPrice * channelMeta.priceMult * legalBonus);
      const directRev = round2(soldDirectToday * salePrice);
      revToday = round2(revToday + directRev);
      primaryActiveSku.totalSold += soldDirectToday;
    }
  }

  // Active crisis tick
  let nextCrisis = mfg.activeCrisis ? { ...mfg.activeCrisis } : null;
  let newsAdditions: PlayerNewsArticle[] = [];
  let eventAdditions: LifeEventItem[] = [];

  if (nextCrisis) {
    fixedDrainToday = round2(fixedDrainToday + nextCrisis.dailyCostDrain);
    reputation = clamp(reputation - nextCrisis.dailyReputationDrop, 5, 100);
    nextCrisis.daysLeft -= 1;
    if (nextCrisis.daysLeft <= 0) {
      const unresolvedPenalty = Math.round(nextCrisis.fullFixCost * 0.65);
      penaltiesToday = round2(penaltiesToday + unresolvedPenalty);
      notes.push(`Kryzys „${nextCrisis.title}” wygasł z ogromnymi stratami (-${unresolvedPenalty.toLocaleString('pl-PL')} zł).`);
      nextCrisis = null;
    }
  } else {
    const rolled = rollManufacturingCrisis(
      { ...mfg, qualityScore: quality, complianceScore: compliance, reputation, teamMorale: morale },
      sector,
      nextDate
    );
    if (rolled) {
      nextCrisis = rolled;
      notes.push(`🚨 NOWY KRYZYS: ${rolled.title}`);
      newsAdditions.push(
        makeNews(
          nextDate,
          `Problemy w „${mfg.companyName}”: ${rolled.title}`,
          rolled.description,
          true
        )
      );
      eventAdditions.push(
        makeEvent(nextDate, `Kryzys w firmie: ${rolled.title}`, rolled.description, 'negative')
      );
    }
  }

  // Apply daily cash changes
  const dailyNet = round2(revToday - varCostsToday - penaltiesToday - fixedDrainToday);
  balance = round2(balance + dailyNet);
  monthlyRev = round2(monthlyRev + revToday);
  monthlyCosts = round2(monthlyCosts + varCostsToday + penaltiesToday + fixedDrainToday);
  totalPenalties = round2(totalPenalties + penaltiesToday);

  if (dailyNet !== 0) {
    ledger = appendLedger(
      ledger,
      nextDate,
      `Wynik dzienny produkcji (${producedToday} szt. · sprzedano ${soldContractsToday + soldDirectToday} szt.)`,
      dailyNet,
      balance,
      dailyNet >= 0 ? 'revenue' : penaltiesToday > 0 ? 'penalty' : 'fixed_cost'
    );
  }

  // Monthly settlement on 1st of month
  if (isFirstOfMonth) {
    const monthlyPayroll = computeMonthlyPayroll(sector, mfg.staff, mfg.salaryTier);
    const monthlyCerts = mfg.ownedCerts.reduce((s, id) => s + getCertSpec(id).monthlyMaintenance, 0);
    const monthlyServices = computeTotalMfgServicesMonthlyCost(hiredServices, mfg.lineLevel);
    const baseAccounting = hasAccountant
      ? Math.round(sector.monthlyAccountingAndInsurance * 0.5)
      : sector.monthlyAccountingAndInsurance;
    const monthlyOverhead =
      sector.monthlyFacilityRent +
      baseAccounting +
      sector.monthlyUtilitiesBase +
      monthlyCerts +
      monthlyServices +
      mfg.marketingBudgetMonthly +
      monthlyPayroll;
    const profitBeforeTax = Math.max(0, monthlyRev - monthlyCosts - monthlyOverhead);
    const rawCit = profitBeforeTax * 0.19;
    const citTax = round2(hasAccountant ? rawCit * 0.88 : rawCit);

    balance = round2(balance - monthlyOverhead - citTax);
    totalTaxes = round2(totalTaxes + citTax);
    fixedDrainToday = round2(fixedDrainToday + monthlyOverhead + citTax);

    ledger = appendLedger(
      ledger,
      nextDate,
      `Rozliczenie miesięczne (płace, hala, media, certyfikaty, marketing${monthlyServices > 0 ? ', usługi prewencyjne' : ''})`,
      -monthlyOverhead,
      round2(balance + citTax),
      'payroll'
    );
    if (citTax > 0) {
      ledger = appendLedger(
        ledger,
        nextDate,
        `Podatek dochodowy CIT (19%${hasAccountant ? ' · -12% opt. księgowej' : ''})`,
        -citTax,
        balance,
        'tax'
      );
    }
    notes.push(
      `Rozliczono miesiąc: koszty stałe i płace -${monthlyOverhead.toLocaleString('pl-PL')} zł${citTax > 0 ? `, CIT -${citTax.toLocaleString('pl-PL')} zł` : ''}.`
    );
    monthlyRev = 0;
    monthlyCosts = 0;

    // Refresh B2B offers monthly if few open
    const offeredCount = nextContracts.filter((c) => c.status === 'offered').length;
    if (offeredCount < 2) {
      const freshOffers = generateB2BContractOffers(sector, nextSkus, reputation, mfg.staff.sales_b2b, nextDate);
      nextContracts = [...nextContracts.filter((c) => c.status === 'active'), ...freshOffers, ...nextContracts.filter((c) => c.status !== 'active' && c.status !== 'offered').slice(0, 5)];
    }
  }

  // Negative balance / bankruptcy tracking
  let negativeDays = balance < 0 ? mfg.negativeBalanceDays + 1 : 0;
  let status: ManufacturingCompanyState['status'] = 'active';
  let endedDate: string | undefined;
  let endReason: string | undefined;
  let nextHappinessSave = save;

  if (balance < -mfg.debtLimit || negativeDays >= 20) {
    status = 'bankrupt';
    endedDate = nextDate;
    endReason =
      balance < -mfg.debtLimit
        ? `Przekroczono maksymalny limit zadłużenia (-${mfg.debtLimit.toLocaleString('pl-PL')} zł).`
        : 'Utrata płynności finansowej przez 20 kolejnych dni.';
    newsAdditions.push(
      makeNews(
        nextDate,
        `UPADŁOŚĆ! „${mfg.companyName}” ogłasza niewypłacalność`,
        `${endReason} Sąd ogłosił likwidację zakładu należącego do ${save.playerName}.`,
        true
      )
    );
    eventAdditions.push(
      makeEvent(nextDate, `Upadłość firmy: ${mfg.companyName}`, endReason, 'negative', balance)
    );
    nextHappinessSave = applyHappinessDelta(nextHappinessSave, -18, 'Upadłość własnej firmy produkcyjnej');
  }

  const efficiencyScore = clamp(
    Math.round(
      quality * 0.35 +
        morale * 0.25 +
        compliance * 0.2 +
        Math.min(100, (1 - defectRatePct / 24) * 100) * 0.2
    ),
    5,
    100
  );

  const report: ManufacturingDailyReport = {
    date: nextDate,
    unitsProduced: producedToday,
    unitsDefective: defectiveToday,
    unitsSoldDirect: soldDirectToday,
    unitsSoldContracts: soldContractsToday,
    revenue: revToday,
    variableCosts: varCostsToday,
    penalties: penaltiesToday,
    fixedDrain: fixedDrainToday,
    netResult: round2(revToday - varCostsToday - penaltiesToday - fixedDrainToday),
    notes,
  };

  const totalRevAll = round2(mfg.totalRevenueAllTime + revToday);
  const totalExpAll = round2(mfg.totalExpensesAllTime + varCostsToday + penaltiesToday + fixedDrainToday);

  const updatedMfg: ManufacturingCompanyState = {
    ...mfg,
    status,
    endedDate,
    endReason,
    companyBalance: balance,
    negativeBalanceDays: negativeDays,
    totalRevenueAllTime: totalRevAll,
    totalExpensesAllTime: totalExpAll,
    totalNetProfitAllTime: round2(totalRevAll - totalExpAll),
    totalTaxesPaidAllTime: totalTaxes,
    totalPenaltiesPaidAllTime: totalPenalties,
    monthlyAccruedRevenue: monthlyRev,
    monthlyAccruedCosts: monthlyCosts,
    rawMaterialUnits: rawMaterials,
    finishedStockUnits: finishedStock,
    teamMorale: round2(morale),
    qualityScore: round2(quality),
    reputation: round2(reputation),
    complianceScore: round2(compliance),
    efficiencyScore,
    defectRatePct,
    mistakeCount,
    skus: nextSkus,
    contracts: nextContracts,
    activeCrisis: nextCrisis,
    lastDailyReport: report,
    recentReports: [report, ...(mfg.recentReports || [])].slice(0, 14),
    ledger,
    totalUnitsProducedAllTime: mfg.totalUnitsProducedAllTime + producedToday,
    totalUnitsSoldAllTime: mfg.totalUnitsSoldAllTime + soldDirectToday + soldContractsToday,
    totalUnitsDefectiveAllTime: mfg.totalUnitsDefectiveAllTime + defectiveToday,
  };

  const nextState: SaveGame = {
    ...nextHappinessSave,
    manufacturing: updatedMfg,
    stress:
      status === 'bankrupt'
        ? clamp((nextHappinessSave.stress || 0) + 28, 0, 100)
        : nextCrisis
          ? clamp((nextHappinessSave.stress || 0) + 1.5, 0, 100)
          : nextHappinessSave.stress,
    events: eventAdditions.length > 0 ? [...eventAdditions, ...(nextHappinessSave.events || [])].slice(0, 80) : nextHappinessSave.events,
    newsArticles:
      newsAdditions.length > 0
        ? [...newsAdditions, ...(nextHappinessSave.newsArticles || [])].slice(0, 30)
        : nextHappinessSave.newsArticles,
  };

  const highlight =
    status === 'bankrupt'
      ? `UPADŁOŚĆ firmy ${mfg.companyName}!`
      : nextCrisis && !mfg.activeCrisis
        ? `Kryzys w firmie: ${nextCrisis.title}`
        : null;

  return { nextState, highlight };
}

// ==================== PLAYER MANAGEMENT ACTIONS ====================

export function buyRawMaterials(
  save: SaveGame,
  units: number
): { ok: boolean; nextSave: SaveGame; message: string } {
  const mfg = save.manufacturing;
  if (!mfg || mfg.status !== 'active') return { ok: false, nextSave: save, message: 'Brak aktywnej firmy.' };
  const qty = Math.max(0, Math.round(units));
  if (qty <= 0) return { ok: false, nextSave: save, message: 'Podaj liczbę jednostek surowca.' };

  const sector = getSectorSpec(mfg.sectorId);
  const sup = getSupplierSpec(mfg.supplierTier);
  const cost = round2(qty * sector.rawMaterialBaseCost * sup.priceMultiplier);
  if (mfg.companyBalance < cost) {
    return { ok: false, nextSave: save, message: `Brak środków na koncie firmy (koszt: ${cost.toLocaleString('pl-PL')} zł).` };
  }

  const nextBalance = round2(mfg.companyBalance - cost);
  return {
    ok: true,
    nextSave: {
      ...save,
      manufacturing: {
        ...mfg,
        companyBalance: nextBalance,
        rawMaterialUnits: round2(mfg.rawMaterialUnits + qty),
        totalExpensesAllTime: round2(mfg.totalExpensesAllTime + cost),
        totalNetProfitAllTime: round2(mfg.totalNetProfitAllTime - cost),
        ledger: appendLedger(
          mfg.ledger,
          save.currentDate,
          `Dostawa surowców: +${qty.toLocaleString('pl-PL')} jedn. (${sup.name})`,
          -cost,
          nextBalance,
          'materials'
        ),
      },
    },
    message: `Kupiono ${qty.toLocaleString('pl-PL')} jedn. surowców za ${cost.toLocaleString('pl-PL')} zł.`,
  };
}

export function changeSupplierTier(
  save: SaveGame,
  supplierTier: SupplierTierId
): { ok: boolean; nextSave: SaveGame; message: string } {
  const mfg = save.manufacturing;
  if (!mfg || mfg.status !== 'active') return { ok: false, nextSave: save, message: 'Brak aktywnej firmy.' };
  return {
    ok: true,
    nextSave: {
      ...save,
      manufacturing: { ...mfg, supplierTier },
    },
    message: `Zmieniono dostawcę na: ${getSupplierSpec(supplierTier).name}.`,
  };
}

export function changeDistributionChannel(
  save: SaveGame,
  channel: DistributionChannelId
): { ok: boolean; nextSave: SaveGame; message: string } {
  const mfg = save.manufacturing;
  if (!mfg || mfg.status !== 'active') return { ok: false, nextSave: save, message: 'Brak aktywnej firmy.' };
  const meta = DISTRIBUTION_CHANNEL_META[channel];
  if (mfg.reputation < meta.minRep) {
    return {
      ok: false,
      nextSave: save,
      message: `Kanał „${meta.label}” wymaga min. ${meta.minRep}% reputacji (masz ${Math.round(mfg.reputation)}%).`,
    };
  }
  return {
    ok: true,
    nextSave: {
      ...save,
      manufacturing: { ...mfg, distributionChannel: channel },
    },
    message: `Główny kanał sprzedaży zmieniony na: ${meta.label}.`,
  };
}

export function updateStaffCount(
  save: SaveGame,
  role: StaffRoleId,
  delta: number
): { ok: boolean; nextSave: SaveGame; message: string } {
  const mfg = save.manufacturing;
  if (!mfg || mfg.status !== 'active') return { ok: false, nextSave: save, message: 'Brak aktywnej firmy.' };
  const nextVal = Math.max(role === 'operators' ? 1 : 0, Math.min(25, mfg.staff[role] + delta));
  if (nextVal === mfg.staff[role]) {
    return { ok: false, nextSave: save, message: 'Osiągnięto limit dla tego stanowiska.' };
  }
  const hiring = delta > 0;
  const sector = getSectorSpec(mfg.sectorId);
  const onboardingFee = hiring ? Math.round(getRoleMonthlyWage(sector, role, mfg.salaryTier) * 0.25) : 0;
  if (hiring && mfg.companyBalance < onboardingFee) {
    return {
      ok: false,
      nextSave: save,
      message: `Brak środków na rekrutację (${onboardingFee.toLocaleString('pl-PL')} zł).`,
    };
  }
  const nextBalance = round2(mfg.companyBalance - onboardingFee);
  return {
    ok: true,
    nextSave: {
      ...save,
      manufacturing: {
        ...mfg,
        companyBalance: nextBalance,
        teamMorale: clamp(mfg.teamMorale + (hiring ? 1.5 : -3), 10, 100),
        staff: { ...mfg.staff, [role]: nextVal },
        ledger: hiring
          ? appendLedger(mfg.ledger, save.currentDate, `Rekrutacja pracownika (${role})`, -onboardingFee, nextBalance, 'payroll')
          : mfg.ledger,
      },
    },
    message: hiring ? `Zatrudniono pracownika (opłata rekrutacyjna -${onboardingFee.toLocaleString('pl-PL')} zł).` : 'Zredukowano etat.',
  };
}

export function changeSalaryTier(
  save: SaveGame,
  salaryTier: SalaryTierId
): { ok: boolean; nextSave: SaveGame; message: string } {
  const mfg = save.manufacturing;
  if (!mfg || mfg.status !== 'active') return { ok: false, nextSave: save, message: 'Brak aktywnej firmy.' };
  return {
    ok: true,
    nextSave: {
      ...save,
      manufacturing: { ...mfg, salaryTier },
    },
    message: `Ustawiono politykę płac: ${SALARY_TIER_META[salaryTier].label}.`,
  };
}

export function addProductSku(
  save: SaveGame,
  payload: {
    name: string;
    templateId: string;
    tier: ProductTierId;
    unitPrice: number;
    dailyTargetUnits: number;
  }
): { ok: boolean; nextSave: SaveGame; message: string } {
  const mfg = save.manufacturing;
  if (!mfg || mfg.status !== 'active') return { ok: false, nextSave: save, message: 'Brak aktywnej firmy.' };
  if (mfg.skus.length >= 6) {
    return { ok: false, nextSave: save, message: 'Maksymalnie 6 aktywnych linii produktowych w zakładzie.' };
  }
  const cleanName = payload.name.trim();
  if (cleanName.length < 3) {
    return { ok: false, nextSave: save, message: 'Nazwa produktu musi mieć min. 3 znaki.' };
  }
  const sector = getSectorSpec(mfg.sectorId);
  const template = sector.productTemplates.find((t) => t.id === payload.templateId) ?? sector.productTemplates[0];
  const rAndDCost = 18000;
  if (mfg.companyBalance < rAndDCost) {
    return { ok: false, nextSave: save, message: `Wdrożenie nowego produktu (receptura i opakowania) kosztuje ${rAndDCost.toLocaleString('pl-PL')} zł.` };
  }
  const nextBalance = round2(mfg.companyBalance - rAndDCost);
  const newSku: ManufacturingProductSku = {
    id: `sku_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
    name: cleanName,
    templateId: template.id,
    unitLabel: template.unitLabel,
    tier: payload.tier,
    unitPrice: Math.max(0.5, round2(payload.unitPrice)),
    dailyTargetUnits: Math.max(5, Math.round(payload.dailyTargetUnits)),
    materialsPerUnit: template.materialsPerUnit,
    baseMaterialCost: template.baseMaterialCost,
    basePackagingCost: template.basePackagingCost,
    baseEnergyPerUnit: template.baseEnergyPerUnit,
    active: true,
    totalProduced: 0,
    totalSold: 0,
    totalDefective: 0,
    createdAtDate: save.currentDate,
  };
  return {
    ok: true,
    nextSave: {
      ...save,
      manufacturing: {
        ...mfg,
        companyBalance: nextBalance,
        skus: [...mfg.skus, newSku],
        totalExpensesAllTime: round2(mfg.totalExpensesAllTime + rAndDCost),
        ledger: appendLedger(mfg.ledger, save.currentDate, `Wdrożenie produktu: ${cleanName}`, -rAndDCost, nextBalance, 'investment'),
      },
    },
    message: `Uruchomiono nowy produkt „${cleanName}” (-${rAndDCost.toLocaleString('pl-PL')} zł).`,
  };
}

export function updateProductSku(
  save: SaveGame,
  skuId: string,
  patch: Partial<Pick<ManufacturingProductSku, 'unitPrice' | 'dailyTargetUnits' | 'active' | 'tier'>>
): { ok: boolean; nextSave: SaveGame; message: string } {
  const mfg = save.manufacturing;
  if (!mfg || mfg.status !== 'active') return { ok: false, nextSave: save, message: 'Brak aktywnej firmy.' };
  const nextSkus = mfg.skus.map((s) =>
    s.id === skuId
      ? {
          ...s,
          ...(patch.unitPrice !== undefined ? { unitPrice: Math.max(0.5, round2(patch.unitPrice)) } : {}),
          ...(patch.dailyTargetUnits !== undefined
            ? { dailyTargetUnits: Math.max(5, Math.round(patch.dailyTargetUnits)) }
            : {}),
          ...(patch.active !== undefined ? { active: patch.active } : {}),
          ...(patch.tier !== undefined ? { tier: patch.tier } : {}),
        }
      : s
  );
  return {
    ok: true,
    nextSave: { ...save, manufacturing: { ...mfg, skus: nextSkus } },
    message: 'Zaktualizowano parametry produktu.',
  };
}

export function buyCertification(
  save: SaveGame,
  certId: ManufacturingCertId
): { ok: boolean; nextSave: SaveGame; message: string } {
  const mfg = save.manufacturing;
  if (!mfg || mfg.status !== 'active') return { ok: false, nextSave: save, message: 'Brak aktywnej firmy.' };
  if (mfg.ownedCerts.includes(certId)) return { ok: false, nextSave: save, message: 'Certyfikat już posiadany.' };
  const spec = getCertSpec(certId);
  const cost = Math.round(spec.cost * getCertDiscountFactor(save));
  if (mfg.companyBalance < cost) {
    return { ok: false, nextSave: save, message: `Brak środków na certyfikat ${spec.code} (${cost.toLocaleString('pl-PL')} zł).` };
  }
  const nextBalance = round2(mfg.companyBalance - cost);
  return {
    ok: true,
    nextSave: {
      ...save,
      manufacturing: {
        ...mfg,
        companyBalance: nextBalance,
        ownedCerts: [...mfg.ownedCerts, certId],
        qualityScore: clamp(mfg.qualityScore + spec.qualityBonus * 0.5, 0, 100),
        complianceScore: clamp(mfg.complianceScore + spec.complianceBonus, 0, 100),
        reputation: clamp(mfg.reputation + 4, 0, 100),
        ledger: appendLedger(mfg.ledger, save.currentDate, `Certyfikacja ${spec.code}`, -cost, nextBalance, 'investment'),
      },
    },
    message: `Uzyskano certyfikat ${spec.code} (-${cost.toLocaleString('pl-PL')} zł)!`,
  };
}

export function upgradeFacility(
  save: SaveGame,
  kind: 'line' | 'warehouse' | 'qc_lab'
): { ok: boolean; nextSave: SaveGame; message: string } {
  const mfg = save.manufacturing;
  if (!mfg || mfg.status !== 'active') return { ok: false, nextSave: save, message: 'Brak aktywnej firmy.' };
  const currentLevel = kind === 'line' ? mfg.lineLevel : kind === 'warehouse' ? mfg.warehouseLevel : mfg.qcLabLevel;
  if (currentLevel >= 5) return { ok: false, nextSave: save, message: 'Osiągnięto maksymalny poziom (5/5).' };
  const cost = getFacilityUpgradeCost(kind, currentLevel);
  if (mfg.companyBalance < cost) {
    return { ok: false, nextSave: save, message: `Brak środków na modernizację (${cost.toLocaleString('pl-PL')} zł).` };
  }
  const sector = getSectorSpec(mfg.sectorId);
  const nextBalance = round2(mfg.companyBalance - cost);
  const nextLine = kind === 'line' ? mfg.lineLevel + 1 : mfg.lineLevel;
  const nextWh = kind === 'warehouse' ? mfg.warehouseLevel + 1 : mfg.warehouseLevel;
  const nextQc = kind === 'qc_lab' ? mfg.qcLabLevel + 1 : mfg.qcLabLevel;
  const label =
    kind === 'line'
      ? 'Rozbudowa linii produkcyjnej'
      : kind === 'warehouse'
        ? 'Rozbudowa magazynu'
        : 'Modernizacja laboratorium QC';

  return {
    ok: true,
    nextSave: {
      ...save,
      manufacturing: {
        ...mfg,
        companyBalance: nextBalance,
        lineLevel: nextLine,
        warehouseLevel: nextWh,
        qcLabLevel: nextQc,
        warehouseCapacity: computeWarehouseCapacity(sector, nextWh),
        qualityScore: kind === 'qc_lab' ? clamp(mfg.qualityScore + 6, 0, 100) : mfg.qualityScore,
        ledger: appendLedger(mfg.ledger, save.currentDate, `${label} (poz. ${currentLevel + 1})`, -cost, nextBalance, 'investment'),
      },
    },
    message: `${label} ukończona (poziom ${currentLevel + 1}/5, -${cost.toLocaleString('pl-PL')} zł).`,
  };
}

export function setMarketingBudget(
  save: SaveGame,
  budget: number
): { ok: boolean; nextSave: SaveGame; message: string } {
  const mfg = save.manufacturing;
  if (!mfg || mfg.status !== 'active') return { ok: false, nextSave: save, message: 'Brak aktywnej firmy.' };
  const clean = Math.max(0, Math.min(180000, Math.round(budget)));
  return {
    ok: true,
    nextSave: { ...save, manufacturing: { ...mfg, marketingBudgetMonthly: clean } },
    message: `Ustawiono miesięczny budżet marketingowy na ${clean.toLocaleString('pl-PL')} zł.`,
  };
}

export function signB2BContract(
  save: SaveGame,
  contractId: string
): { ok: boolean; nextSave: SaveGame; message: string } {
  const mfg = save.manufacturing;
  if (!mfg || mfg.status !== 'active') return { ok: false, nextSave: save, message: 'Brak aktywnej firmy.' };
  const contract = mfg.contracts.find((c) => c.id === contractId);
  if (!contract || contract.status !== 'offered') return { ok: false, nextSave: save, message: 'Oferta niedostępna.' };
  if (mfg.reputation < contract.minReputationRequired) {
    return { ok: false, nextSave: save, message: `Za niska reputacja (wymagane ${contract.minReputationRequired}%).` };
  }
  const activeCount = mfg.contracts.filter((c) => c.status === 'active').length;
  if (activeCount >= 4) return { ok: false, nextSave: save, message: 'Możesz prowadzić jednocześnie maks. 4 kontrakty B2B.' };

  return {
    ok: true,
    nextSave: {
      ...save,
      manufacturing: {
        ...mfg,
        contracts: mfg.contracts.map((c) =>
          c.id === contractId ? { ...c, status: 'active', signedAtDate: save.currentDate } : c
        ),
      },
      newsArticles: [
        makeNews(
          save.currentDate,
          `Kontrakt roku: „${mfg.companyName}” dostawcą dla ${contract.clientName}`,
          `Umowa obejmuje dostawy ${contract.dailyRequiredUnits} szt. dziennie przez ${contract.daysTotal} dni.`
        ),
        ...(save.newsArticles || []),
      ].slice(0, 30),
    },
    message: `Podpisano kontrakt B2B z ${contract.clientName}!`,
  };
}

export function cancelB2BContract(
  save: SaveGame,
  contractId: string
): { ok: boolean; nextSave: SaveGame; message: string } {
  const mfg = save.manufacturing;
  if (!mfg || mfg.status !== 'active') return { ok: false, nextSave: save, message: 'Brak aktywnej firmy.' };
  const contract = mfg.contracts.find((c) => c.id === contractId);
  if (!contract || contract.status !== 'active') return { ok: false, nextSave: save, message: 'Brak aktywnego kontraktu.' };
  const fee = Math.round(contract.breachCancellationFee * 0.6);
  const nextBalance = round2(mfg.companyBalance - fee);
  return {
    ok: true,
    nextSave: {
      ...save,
      manufacturing: {
        ...mfg,
        companyBalance: nextBalance,
        reputation: clamp(mfg.reputation - 5, 5, 100),
        totalPenaltiesPaidAllTime: round2(mfg.totalPenaltiesPaidAllTime + fee),
        contracts: mfg.contracts.map((c) => (c.id === contractId ? { ...c, status: 'breached' } : c)),
        ledger: appendLedger(mfg.ledger, save.currentDate, `Rozwiązanie kontraktu ${contract.clientName}`, -fee, nextBalance, 'penalty'),
      },
    },
    message: `Rozwiązano kontrakt z ${contract.clientName} (opłata umowna -${fee.toLocaleString('pl-PL')} zł).`,
  };
}

export function refreshB2BOffers(
  save: SaveGame
): { ok: boolean; nextSave: SaveGame; message: string } {
  const mfg = save.manufacturing;
  if (!mfg || mfg.status !== 'active') return { ok: false, nextSave: save, message: 'Brak aktywnej firmy.' };
  const sector = getSectorSpec(mfg.sectorId);
  const fee = 3500;
  if (mfg.companyBalance < fee) return { ok: false, nextSave: save, message: `Brak środków (${fee.toLocaleString('pl-PL')} zł).` };
  const nextBalance = round2(mfg.companyBalance - fee);
  const fresh = generateB2BContractOffers(sector, mfg.skus, mfg.reputation, mfg.staff.sales_b2b, save.currentDate);
  return {
    ok: true,
    nextSave: {
      ...save,
      manufacturing: {
        ...mfg,
        companyBalance: nextBalance,
        contracts: [...mfg.contracts.filter((c) => c.status === 'active'), ...fresh],
        ledger: appendLedger(mfg.ledger, save.currentDate, 'Poszukiwanie nowych kontrahentów B2B', -fee, nextBalance, 'marketing'),
      },
    },
    message: `Pozyskano ${fresh.length} nowych ofert kontraktów B2B.`,
  };
}

export function resolveManufacturingCrisis(
  save: SaveGame,
  mode: 'full' | 'partial'
): { ok: boolean; nextSave: SaveGame; message: string } {
  const mfg = save.manufacturing;
  if (!mfg || mfg.status !== 'active' || !mfg.activeCrisis) {
    return { ok: false, nextSave: save, message: 'Brak aktywnego kryzysu.' };
  }
  const c = mfg.activeCrisis;
  const cost = mode === 'full' ? c.fullFixCost : c.partialFixCost;
  if (mfg.companyBalance < cost) {
    return { ok: false, nextSave: save, message: `Brak środków na interwencję (${cost.toLocaleString('pl-PL')} zł).` };
  }
  const nextBalance = round2(mfg.companyBalance - cost);
  if (mode === 'full') {
    return {
      ok: true,
      nextSave: {
        ...save,
        manufacturing: {
          ...mfg,
          companyBalance: nextBalance,
          activeCrisis: null,
          reputation: clamp(mfg.reputation + 2.5, 5, 100),
          complianceScore: clamp(mfg.complianceScore + 5, 5, 100),
          ledger: appendLedger(mfg.ledger, save.currentDate, `Pełne rozwiązanie kryzysu: ${c.title}`, -cost, nextBalance, 'crisis'),
        },
      },
      message: `Kryzys „${c.title}” całkowicie opanowany (-${cost.toLocaleString('pl-PL')} zł)!`,
    };
  }
  return {
    ok: true,
    nextSave: {
      ...save,
      manufacturing: {
        ...mfg,
        companyBalance: nextBalance,
        activeCrisis: {
          ...c,
          partialApplied: true,
          dailyCostDrain: Math.round(c.dailyCostDrain * 0.45),
          dailyReputationDrop: c.dailyReputationDrop * 0.4,
          blocksProduction: false,
        },
        ledger: appendLedger(mfg.ledger, save.currentDate, `Interwencja doraźna: ${c.title}`, -cost, nextBalance, 'crisis'),
      },
    },
    message: `Zastosowano rozwiązanie doraźne (-${cost.toLocaleString('pl-PL')} zł). Produkcja wznowiona, straty ograniczone.`,
  };
}

export function performQualityAudit(
  save: SaveGame
): { ok: boolean; nextSave: SaveGame; message: string } {
  const mfg = save.manufacturing;
  if (!mfg || mfg.status !== 'active') return { ok: false, nextSave: save, message: 'Brak aktywnej firmy.' };
  const cost = 9500;
  if (mfg.companyBalance < cost) return { ok: false, nextSave: save, message: `Koszt audytu zewnętrznego to ${cost.toLocaleString('pl-PL')} zł.` };
  const nextBalance = round2(mfg.companyBalance - cost);
  return {
    ok: true,
    nextSave: {
      ...save,
      manufacturing: {
        ...mfg,
        companyBalance: nextBalance,
        complianceScore: clamp(mfg.complianceScore + 16, 0, 100),
        qualityScore: clamp(mfg.qualityScore + 7, 0, 100),
        lastInspectionDate: save.currentDate,
        ledger: appendLedger(mfg.ledger, save.currentDate, 'Audyt jakości i zgodności HACCP/ISO', -cost, nextBalance, 'investment'),
      },
    },
    message: `Przeprowadzono audyt jakości: Normy +16%, Jakość +7% (-${cost.toLocaleString('pl-PL')} zł).`,
  };
}

export function transferCompanyFunds(
  save: SaveGame,
  direction: 'to_company' | 'to_personal_dividend',
  amount: number
): { ok: boolean; nextSave: SaveGame; message: string } {
  const mfg = save.manufacturing;
  if (!mfg || mfg.status !== 'active') return { ok: false, nextSave: save, message: 'Brak aktywnej firmy.' };
  const clean = round2(amount);
  if (!Number.isFinite(clean) || clean <= 0) {
    return { ok: false, nextSave: save, message: 'Podaj poprawną kwotę.' };
  }

  if (direction === 'to_company') {
    if (save.bankBalance < clean) {
      return { ok: false, nextSave: save, message: 'Niewystarczające środki na koncie osobistym.' };
    }
    const nextComp = round2(mfg.companyBalance + clean);
    return {
      ok: true,
      nextSave: {
        ...save,
        bankBalance: round2(save.bankBalance - clean),
        manufacturing: {
          ...mfg,
          companyBalance: nextComp,
          negativeBalanceDays: nextComp >= 0 ? 0 : mfg.negativeBalanceDays,
          ledger: appendLedger(mfg.ledger, save.currentDate, 'Dokapitalizowanie spółki z konta prywatnego', clean, nextComp, 'transfer'),
        },
      },
      message: `Wpłacono ${clean.toLocaleString('pl-PL')} zł na konto firmy.`,
    };
  }

  // Dividend payout (19% tax)
  if (mfg.companyBalance < clean) {
    return { ok: false, nextSave: save, message: 'Brak wystarczających środków na koncie firmy.' };
  }
  const legal = getLegalFormSpec(mfg.legalForm);
  const tax = round2(clean * legal.dividendTaxRate);
  const net = round2(clean - tax);
  const nextComp = round2(mfg.companyBalance - clean);
  return {
    ok: true,
    nextSave: {
      ...save,
      bankBalance: round2(save.bankBalance + net),
      manufacturing: {
        ...mfg,
        companyBalance: nextComp,
        totalTaxesPaidAllTime: round2(mfg.totalTaxesPaidAllTime + tax),
        totalDividendsPaidAllTime: round2(mfg.totalDividendsPaidAllTime + net),
        ledger: appendLedger(
          mfg.ledger,
          save.currentDate,
          `Wypłata dywidendy (netto ${net.toLocaleString('pl-PL')} zł · podatek 19%: ${tax.toLocaleString('pl-PL')} zł)`,
          -clean,
          nextComp,
          'dividend'
        ),
      },
    },
    message: `Wypłacono dywidendę: +${net.toLocaleString('pl-PL')} zł na konto osobiste (podatek 19%: -${tax.toLocaleString('pl-PL')} zł).`,
  };
}

export function liquidateCompany(
  save: SaveGame
): { ok: boolean; nextSave: SaveGame; message: string } {
  const mfg = save.manufacturing;
  if (!mfg || mfg.status !== 'active') return { ok: false, nextSave: save, message: 'Brak aktywnej firmy.' };
  const sector = getSectorSpec(mfg.sectorId);
  const recovery = Math.max(0, Math.round(mfg.companyBalance + sector.setupLineCost * 0.42 + sector.setupFacilityDeposit * 0.7));
  return {
    ok: true,
    nextSave: {
      ...save,
      bankBalance: round2(save.bankBalance + recovery),
      manufacturing: {
        ...mfg,
        status: 'liquidated',
        companyBalance: 0,
        endedDate: save.currentDate,
        endReason: 'Dobrowolna likwidacja i sprzedaż majątku zakładu.',
      },
      events: [
        makeEvent(
          save.currentDate,
          `Zlikwidowano firmę: ${mfg.companyName}`,
          `Odzyskany kapitał ze sprzedaży linii i kaucji: +${recovery.toLocaleString('pl-PL')} zł.`,
          'neutral',
          recovery
        ),
        ...(save.events || []),
      ].slice(0, 80),
    },
    message: `Zamknięto „${mfg.companyName}”. Na konto osobiste wróciło ${recovery.toLocaleString('pl-PL')} zł.`,
  };
}

export function toggleManufacturingService(
  save: SaveGame,
  serviceId: BusinessServiceId
): { ok: boolean; nextSave: SaveGame; message: string } {
  const mfg = save.manufacturing;
  if (!mfg || mfg.status !== 'active') {
    return { ok: false, nextSave: save, message: 'Brak aktywnej firmy produkcyjnej.' };
  }

  const spec = getBusinessServiceById(serviceId);
  const current = normalizeHiredServices(mfg.hiredServices);

  if (current.includes(serviceId)) {
    return {
      ok: true,
      nextSave: {
        ...save,
        manufacturing: {
          ...mfg,
          hiredServices: current.filter((id) => id !== serviceId),
        },
      },
      message: `${spec.emoji} Wypowiedziano umowę: ${spec.shortName}.`,
    };
  }

  const monthlyFee = computeMfgServiceMonthlyCost(serviceId, mfg.lineLevel);
  if (mfg.companyBalance < monthlyFee) {
    return {
      ok: false,
      nextSave: save,
      message: `Brakuje środków na koncie firmy (${monthlyFee.toLocaleString('pl-PL')} zł), aby wynająć: ${spec.shortName}.`,
    };
  }

  const nextComp = round2(mfg.companyBalance - monthlyFee);
  const nextCompliance = clamp(mfg.complianceScore + 10, 10, 100);
  const nextServices = [...current, serviceId];

  return {
    ok: true,
    nextSave: {
      ...save,
      manufacturing: {
        ...mfg,
        companyBalance: nextComp,
        totalExpensesAllTime: round2(mfg.totalExpensesAllTime + monthlyFee),
        complianceScore: round2(nextCompliance),
        hiredServices: nextServices,
        ledger: appendLedger(
          mfg.ledger,
          save.currentDate,
          `Wynajęcie usługi: ${spec.shortName} (1. mies.)`,
          -monthlyFee,
          nextComp,
          'fixed_cost'
        ),
      },
      events: [
        makeEvent(
          save.currentDate,
          `${spec.emoji} Wynajęto usługę: ${spec.shortName}`,
          `Firma „${mfg.companyName}” aktywowała stałą obsługę (${monthlyFee.toLocaleString('pl-PL')} zł/mies.). Ochrona: ${spec.preventsLabels.join(', ')}.`,
          'positive',
          -monthlyFee
        ),
        ...(save.events || []),
      ].slice(0, 80),
    },
    message: `${spec.emoji} Wynajęto „${spec.shortName}” (${monthlyFee.toLocaleString('pl-PL')} zł/mies.)! Zgodność i ochrona przed karami wzrosły.`,
  };
}
