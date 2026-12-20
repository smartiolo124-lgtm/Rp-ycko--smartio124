export type ManufacturingSectorId =
  | 'beverages'
  | 'snacks_food'
  | 'cosmetics'
  | 'supplements'
  | 'apparel'
  | 'furniture'
  | 'pet_food'
  | 'electronics';

export type ManufacturingLegalForm = 'sp_zoo' | 'psa' | 'sa';

export type ProductTierId = 'economy' | 'standard' | 'premium' | 'luxury';

export type SupplierTierId = 'budget' | 'reliable' | 'certified_premium';

export type StaffRoleId = 'operators' | 'qc_specialists' | 'sales_b2b' | 'plant_managers';

export type SalaryTierId = 'low' | 'market' | 'competitive';

export type ManufacturingCertId =
  | 'iso_9001'
  | 'haccp_brc'
  | 'gmp_lab'
  | 'ce_rohs'
  | 'eco_bio';

export type DistributionChannelId =
  | 'own_online'
  | 'wholesale'
  | 'retail_chains'
  | 'export_eu';

export type ManufacturingCrisisId =
  | 'defective_batch'
  | 'line_breakdown'
  | 'raw_material_spike'
  | 'sanepid_audit_hit'
  | 'supplier_fraud'
  | 'chain_payment_delay'
  | 'pr_scandal';

export type ExecutiveCourseId =
  | 'course_management_basics'
  | 'course_mini_mba'
  | 'course_lean_manufacturing'
  | 'course_haccp_gmp_iso'
  | 'course_b2b_negotiations';

export interface ManufacturingProductTemplate {
  id: string;
  name: string;
  unitLabel: string;
  baseMaterialCost: number;
  basePackagingCost: number;
  baseEnergyPerUnit: number;
  suggestedRetailPrice: number;
  materialsPerUnit: number;
}

export interface ManufacturingSectorSpec {
  id: ManufacturingSectorId;
  name: string;
  shortName: string;
  pkdCode: string;
  emoji: string;
  accentHex: string;
  description: string;
  minManagementSkill: number;
  minKnowledge: number;
  secondarySkillDomain: import('./types').SkillDomainId;
  minSecondarySkill: number;
  setupRegistrationCost: number;
  setupLineCost: number;
  setupFacilityDeposit: number;
  mandatoryCertIds: ManufacturingCertId[];
  recommendedCertIds: ManufacturingCertId[];
  minWorkingCapitalBuffer: number;
  minTotalCapitalRequired: number;
  monthlyFacilityRent: number;
  monthlyAccountingAndInsurance: number;
  monthlyUtilitiesBase: number;
  baseUnitLabel: string;
  rawMaterialUnitName: string;
  rawMaterialBaseCost: number;
  baseLineCapacityPerDay: number;
  baseWarehouseCapacity: number;
  regulatoryAuthorityName: string;
  strictnessRating: 1 | 2 | 3 | 4 | 5;
  productTemplates: ManufacturingProductTemplate[];
  baseOperatorWage: number;
  baseQcWage: number;
  baseSalesWage: number;
  baseManagerWage: number;
}

export interface ExecutiveCourseSpec {
  id: ExecutiveCourseId;
  title: string;
  provider: string;
  emoji: string;
  cost: number;
  durationDays: number;
  managementBoost: number;
  knowledgeBoost: number;
  secondaryBoost?: {
    domain: import('./types').SkillDomainId;
    amount: number;
  };
  unlocksCertDiscountPct?: number;
  summary: string;
}

export interface ManufacturingCertSpec {
  id: ManufacturingCertId;
  code: string;
  name: string;
  cost: number;
  monthlyMaintenance: number;
  qualityBonus: number;
  complianceBonus: number;
  defectReductionPct: number;
  summary: string;
}

export interface ManufacturingSupplierSpec {
  id: SupplierTierId;
  name: string;
  badge: string;
  priceMultiplier: number;
  qualityBonus: number;
  defectRiskDelta: number;
  summary: string;
}

export interface ManufacturingProductSku {
  id: string;
  name: string;
  templateId: string;
  unitLabel: string;
  tier: ProductTierId;
  unitPrice: number; // Wholesale/sale price received per sold unit
  dailyTargetUnits: number;
  materialsPerUnit: number;
  baseMaterialCost: number;
  basePackagingCost: number;
  baseEnergyPerUnit: number;
  active: boolean;
  totalProduced: number;
  totalSold: number;
  totalDefective: number;
  createdAtDate: string;
}

export interface ManufacturingB2BContract {
  id: string;
  clientName: string;
  channel: DistributionChannelId;
  emoji: string;
  skuId: string | null;
  dailyRequiredUnits: number;
  priceMultiplier: number; // vs SKU unit price (wholesale ~0.78–0.92, export ~0.95–1.08)
  minQualityRequired: number;
  minReputationRequired: number;
  penaltyPerMissedUnit: number;
  breachCancellationFee: number;
  daysTotal: number;
  daysLeft: number;
  consecutiveMissDays: number;
  status: 'offered' | 'active' | 'completed' | 'breached';
  signedAtDate?: string;
  totalDeliveredUnits: number;
  totalRevenue: number;
}

export interface ManufacturingStaffCounts {
  operators: number;
  qc_specialists: number;
  sales_b2b: number;
  plant_managers: number;
}

export interface ManufacturingCrisis {
  id: ManufacturingCrisisId;
  title: string;
  severity: 'high' | 'critical';
  description: string;
  startedDate: string;
  daysLeft: number;
  dailyCostDrain: number;
  dailyReputationDrop: number;
  fullFixCost: number;
  partialFixCost: number;
  partialApplied?: boolean;
  blocksProduction?: boolean;
}

export interface ManufacturingLedgerItem {
  id: string;
  date: string;
  title: string;
  amount: number;
  balanceAfter: number;
  kind:
    | 'revenue'
    | 'materials'
    | 'payroll'
    | 'fixed_cost'
    | 'penalty'
    | 'investment'
    | 'marketing'
    | 'tax'
    | 'transfer'
    | 'dividend'
    | 'crisis'
    | 'course';
}

export interface ManufacturingDailyReport {
  date: string;
  unitsProduced: number;
  unitsDefective: number;
  unitsSoldDirect: number;
  unitsSoldContracts: number;
  revenue: number;
  variableCosts: number;
  penalties: number;
  fixedDrain: number;
  netResult: number;
  notes: string[];
}

export interface LaunchAuditCheck {
  id: string;
  label: string;
  detail: string;
  status: 'pass' | 'warn' | 'fail';
  critical: boolean;
}

export interface LaunchAuditReport {
  canLaunchStrict: boolean;
  canLaunchRisky: boolean;
  readinessScorePct: number;
  criticalFailures: LaunchAuditCheck[];
  warnings: LaunchAuditCheck[];
  allChecks: LaunchAuditCheck[];
  estimatedStartupCost: number;
  estimatedWorkingReserve: number;
  totalRequiredCash: number;
  unitCostAvg: number;
  unitMarginAvg: number;
}

export interface ManufacturingLaunchConfig {
  companyName: string;
  sectorId: ManufacturingSectorId;
  legalForm: ManufacturingLegalForm;
  initialCapitalDeposit: number;
  firstProductName: string;
  firstProductTemplateId: string;
  firstProductTier: ProductTierId;
  firstProductPrice: number;
  firstProductDailyTarget: number;
  supplierTier: SupplierTierId;
  distributionChannel: DistributionChannelId;
  initialOperators: number;
  initialQc: number;
  initialSales: number;
  initialManagers: number;
  salaryTier: SalaryTierId;
  certIds: ManufacturingCertId[];
  initialRawMaterials: number;
  marketingBudgetMonthly: number;
  acknowledgeRisks?: boolean;
}

export interface ManufacturingCompanyState {
  status: 'none' | 'active' | 'liquidated' | 'bankrupt';
  companyName: string;
  sectorId: ManufacturingSectorId;
  legalForm: ManufacturingLegalForm;
  nip: string;
  regon: string;
  iban: string;
  foundedDate: string;
  endedDate?: string;
  endReason?: string;

  // Finances
  companyBalance: number;
  debtLimit: number;
  negativeBalanceDays: number;
  totalRevenueAllTime: number;
  totalExpensesAllTime: number;
  totalNetProfitAllTime: number;
  totalTaxesPaidAllTime: number;
  totalPenaltiesPaidAllTime: number;
  totalDividendsPaidAllTime: number;
  monthlyAccruedRevenue: number;
  monthlyAccruedCosts: number;
  marketingBudgetMonthly: number;

  // Facilities & upgrades
  lineLevel: number; // 1..5
  warehouseLevel: number; // 1..5
  qcLabLevel: number; // 1..5
  ownedCerts: ManufacturingCertId[];

  // Inventory & supply chain
  supplierTier: SupplierTierId;
  distributionChannel: DistributionChannelId;
  rawMaterialUnits: number;
  finishedStockUnits: number;
  warehouseCapacity: number;

  // Staff & HR
  staff: ManufacturingStaffCounts;
  salaryTier: SalaryTierId;
  teamMorale: number; // 0..100

  // Core health scores (0..100)
  qualityScore: number;
  reputation: number;
  complianceScore: number;
  efficiencyScore: number;
  defectRatePct: number;
  mistakeCount: number;

  // Products & contracts
  skus: ManufacturingProductSku[];
  contracts: ManufacturingB2BContract[];
  activeCrisis: ManufacturingCrisis | null;

  // History & audit
  lastDailyReport: ManufacturingDailyReport | null;
  recentReports: ManufacturingDailyReport[];
  ledger: ManufacturingLedgerItem[];
  lastInspectionDate?: string;
  completedCourses?: ExecutiveCourseId[];
  totalUnitsProducedAllTime: number;
  totalUnitsSoldAllTime: number;
  totalUnitsDefectiveAllTime: number;
  auditRiskLaunched?: boolean;
  startupErrorsCount?: number;
  hiredServices?: import('./types').BusinessServiceId[];
}
