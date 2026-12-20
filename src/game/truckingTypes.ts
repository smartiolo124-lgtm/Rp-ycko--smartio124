// ============================================================================
// PROFESSIONAL TRUCK DRIVER CAREER SYSTEM — TYPES & DATA SCHEMAS
// ============================================================================

export type TruckingSubTab =
  | 'credentials'
  | 'school'
  | 'tachograph'
  | 'jobs'
  | 'exchange'
  | 'vans'
  | 'orders'
  | 'trucks'
  | 'itd'
  | 'history'
  | 'company';

export type TruckingCourseId = 'cat_c' | 'cat_ce' | 'kod_95' | 'adr';

export type TachographMode = 'driving' | 'other_work' | 'availability' | 'rest';

export type TruckBrand =
  | 'Scania'
  | 'Volvo'
  | 'Mercedes-Benz'
  | 'DAF'
  | 'MAN'
  | 'Renault Trucks'
  | 'Iveco';

export type TruckBodyTypeId = 'kontener' | 'plandeka' | 'chlodnia' | 'skrzynia' | 'wywrotka';

export interface TruckBodyVariantSpec {
  id: string;
  bodyType: TruckBodyTypeId;
  bodyTypeLabel: 'Kontener' | 'Plandeka' | 'Chłodnia' | 'Skrzynia otwarta' | 'Wywrotka';
  wheelbaseLabel: string;
  cargoLengthM: number;
  cargoWidthM: number;
  cargoHeightM: number;
  cargoVolumeM3: number;
  payloadKg: number;
  priceDeltaPln: number;
}

export type TrailerTypeId =
  | 'curtainsider'
  | 'reefer'
  | 'tanker'
  | 'tipper'
  | 'car_carrier'
  | 'container'
  | 'lowboy';

export type CargoTypeId =
  | 'food'
  | 'construction'
  | 'bulk_aggregates'
  | 'cars'
  | 'containers'
  | 'fuel'
  | 'hazmat'
  | 'machinery'
  | 'refrigerated';

export type TruckJobRoleId =
  | 'local'
  | 'national'
  | 'international'
  | 'reefer'
  | 'tanker'
  | 'adr'
  | 'oversize';

export interface TruckCourseQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface TruckPracticalTask {
  id: string;
  title: string;
  scenario: string;
  options: Array<{
    label: string;
    isCorrect: boolean;
    feedback: string;
  }>;
}

export interface TruckCourseSpec {
  id: TruckingCourseId;
  title: string;
  shortTitle: string;
  price: number;
  retakeExamFee: number;
  minAge: number;
  requiresCatB: boolean;
  requiresMedical: boolean;
  requiresPsych: boolean;
  prerequisiteCourseIds: TruckingCourseId[];
  totalTheoryLessons: number;
  theoryPassPct: number;
  practicalPassPct: number;
  validityYears: number;
  description: string;
  lessons: Array<{
    title: string;
    summary: string;
    keyRule: string;
  }>;
  theoryQuestions: TruckCourseQuestion[];
  practicalTasks: TruckPracticalTask[];
}

export interface TruckCourseProgress {
  courseId: TruckingCourseId;
  enrolled: boolean;
  enrolledDate: string | null;
  completedLessons: number;
  theoryPassed: boolean;
  theoryBestScorePct: number;
  theoryAttempts: number;
  practicalPassed: boolean;
  practicalBestScorePct: number;
  practicalAttempts: number;
  completedDate: string | null;
}

export interface DriverCredentialsState {
  licenseNumber: string;
  hasCatC: boolean;
  catCIssuedDate: string | null;
  catCExpiresDate: string | null;
  hasCatCE: boolean;
  catCEIssuedDate: string | null;
  catCEExpiresDate: string | null;
  hasKod95: boolean;
  kod95IssuedDate: string | null;
  kod95ExpiresDate: string | null;
  hasDriverCard: boolean;
  driverCardNumber: string | null;
  driverCardIssuedDate: string | null;
  driverCardExpiresDate: string | null;
  hasAdr: boolean;
  adrIssuedDate: string | null;
  adrExpiresDate: string | null;
  hasMedicalExam: boolean;
  medicalExamDate: string | null;
  medicalExpiresDate: string | null;
  hasPsychExam: boolean;
  psychExamDate: string | null;
  psychExpiresDate: string | null;
}

export interface TachographLogEntry {
  id: string;
  date: string;
  startTimeMinutes: number;
  endTimeMinutes: number;
  durationMinutes: number;
  mode: TachographMode;
  note: string;
}

export interface TachographWarning {
  id: string;
  date: string;
  timeMinutes: number;
  code:
    | 'NO_CARD'
    | 'CONTINUOUS_45H'
    | 'DAILY_9H_10H'
    | 'WEEKLY_56H'
    | 'BIWEEKLY_90H'
    | 'DAILY_REST_SHORT';
  severity: 'warning' | 'violation';
  message: string;
}

export interface TachographState {
  cardInserted: boolean;
  mode: TachographMode;
  currentSpeedKmh: number;
  /** Continuous driving since last valid 45m (or 15+30m) break */
  continuousDrivingMin: number;
  /** Accumulated break minutes within current driving block */
  breakAccumulatedMin: number;
  /** Whether a first qualifying >=15m split break was taken */
  splitBreakFirstPartDone: boolean;
  /** Driving today (limit 540m = 9h, or 600m = 10h max 2x/week) */
  dailyDrivingMin: number;
  /** Total work time today (driving + other_work) */
  dailyWorkMin: number;
  /** Total rest accumulated in current continuous rest block */
  currentRestBlockMin: number;
  /** Total rest today */
  dailyRestMin: number;
  /** Extended 10h driving days used this week (max 2) */
  extendedDaysUsedThisWeek: number;
  /** Driving this week (max 3360m = 56h) */
  weeklyDrivingMin: number;
  /** Driving last week (for 90h biweekly check) */
  previousWeekDrivingMin: number;
  /** Rest accumulated this week */
  weeklyRestMin: number;
  /** Track week reset date (ISO YYYY-MM-DD) */
  weekStartDate: string;
  lastTickDate: string;
  activeInfringements: string[];
  warnings: TachographWarning[];
  activityLog: TachographLogEntry[];
}

export interface TruckCatalogSpec {
  id: string;
  brand: TruckBrand;
  model: string;
  year: number;
  price: number;
  horsepower: number;
  displacementL: number;
  engineLabel?: string;
  torqueNm: number;
  initialMileageKm: number;
  gearbox: string;
  axleConfig: '4x2' | '6x2' | '6x4';
  drivetrainLabel: string;
  gvwTons: number;
  dmcLabel: string;
  isNewModel?: boolean;
  requiredLicenseCategory?: 'C' | 'CE';
  isSoloRigidTruck?: boolean;
  hasTrailer?: boolean;
  defaultBodyType?: TruckBodyTypeId;
  bodyVariants?: TruckBodyVariantSpec[];
  fuelConsumptionLPer100Km: number;
  fuelTankLiters: number;
  monthlyInsurance: number;
  leaseDownPaymentPct: number;
  leaseMonths: 24 | 36 | 48;
  leaseMonthlyRate: number;
  creditDownPaymentPct: number;
  creditDefaultMonths: 24 | 36 | 48 | 60;
  creditAprPct: number;
  exteriorImage: string;
  interiorImage: string;
  accentHex: string;
  highlights: string;
}

export interface UsedTruckOffer {
  id: string;
  baseSpecId: string;
  brand: TruckBrand;
  model: string;
  year: number;
  price: number;
  priceNet?: number;
  priceGross?: number;
  baseMarketPrice: number;
  horsepower: number;
  displacementL: number;
  engineLabel: string;
  torqueNm?: number;
  euroNorm?: string;
  gearbox: string;
  axleConfig: '4x2';
  drivetrainLabel: string;
  gvwTons: number;
  dmcLabel: string;
  fuelTankLiters?: number;
  fuelConsumptionLPer100Km?: number;
  curbWeightKg?: number;
  cabType?: string;
  mileageKm: number;
  declaredConditionLabel: 'Bardzo dobry' | 'Dobry' | 'Przeciętny' | 'Słaby';
  trueConditionPct: number;
  trueConditionLabel: 'Bardzo dobry' | 'Dobry' | 'Przeciętny' | 'Słaby';
  engineWearPct?: number; // 0-100 (wyższe = większe zużycie)
  clutchGearboxWearPct?: number; // 0-100 (wyższe = większe zużycie)
  tireConditionPct?: number; // 0-100 (wyższe = lepszy bieżnik/stan)
  suspensionConditionPct?: number; // 0-100 (wyższe = lepszy stan)
  serviceHistory?: string[];
  bodyVariant?: TruckBodyVariantSpec;
  requiredLicenseCategory: 'C' | 'CE';
  isSoloRigidTruck: boolean;
  isTractorUnit?: boolean;
  hasTrailer: boolean;
  city: string;
  sellerName: string;
  exteriorImage: string;
  interiorImage: string;
  faults: string[];
  estimatedRepairCost: number;
  inspected: boolean;
  inspectionFeePln: number;
  highlights: string;
}

export type TruckLiveStatus =
  | 'w_trasie'
  | 'zaladunek'
  | 'rozladunek'
  | 'postoj'
  | 'awaria'
  | 'powrot_do_bazy';

export interface TruckRentalMetadata {
  contractId?: string;
  startDate: string;
  endDate: string;
  daysRented: number;
  dailyRatePln: number;
  baseRentalCostPln: number;
  otherDriverSurchargePct: number;
  totalPaidPln: number;
  otherDriverDeclared: boolean;
  employeePesel?: string | null;
  assignedEmployeeName?: string | null;
  portalName?: string;
  accumulatedWearPenaltyPln: number;
  scuffIncidents: number;
  breakdownCount: number;
  criminalCaseFiled?: boolean;
  criminalCaseNumber?: string;
}

export interface OwnedTruck {
  uid: string;
  specId: string;
  brand: TruckBrand;
  model: string;
  plate: string;
  year: number;
  purchaseType: 'owned' | 'credit' | 'leased' | 'rented';
  purchaseDate: string;
  purchasePrice: number;
  mileageKm: number;
  conditionPct: number; // 0-100
  fuelLiters: number;
  fuelTankLiters: number;
  leaseMonthlyPayment: number;
  leaseMonthsRemaining: number;
  creditMonthlyPayment?: number;
  creditMonthsRemaining?: number;
  creditTotalMonths?: number;
  creditRemainingPrincipal?: number;
  creditAprPct?: number;
  rentalMeta?: TruckRentalMetadata;
  horsepower?: number;
  displacementL?: number;
  engineLabel?: string;
  torqueNm?: number;
  euroNorm?: string;
  gearbox?: string;
  axleConfig?: '4x2' | '6x2' | '6x4';
  drivetrainLabel?: string;
  dmcLabel?: string;
  fuelConsumptionLPer100Km?: number;
  curbWeightKg?: number;
  priceNet?: number;
  priceGross?: number;
  engineWearPct?: number; // 0-100
  clutchGearboxWearPct?: number; // 0-100
  tireConditionPct?: number; // 0-100
  suspensionConditionPct?: number; // 0-100
  serviceHistory?: string[];
  minorFaults?: string[];
  isTractorUnit?: boolean;
  monthlyInsurance: number;
  assignedDriverId: string | null; // null = player's truck or unassigned
  assignedTrailerUid?: string | null;
  paintHex?: string;
  companyLiveryLabel?: string;
  liveStatus?: TruckLiveStatus;
  currentLocationLabel?: string;
  lastServicedDate?: string;
  requiredLicenseCategory?: 'C' | 'CE';
  isSoloRigidTruck?: boolean;
  hasTrailer?: boolean;
  isUsedPurchase?: boolean;
  bodyType?: TruckBodyTypeId;
  bodyTypeLabel?: string;
  wheelbaseLabel?: string;
  cargoLengthM?: number;
  cargoWidthM?: number;
  cargoHeightM?: number;
  cargoVolumeM3?: number;
  payloadKg?: number;
  exteriorImage?: string;
  linkedOwnedCarId?: string;
  keyProfile?: import('./carKeys').CarKeyProfile;
  parkedPos?: import('./types').LiveVehiclePosition | null;
  keyStoredAtHome?: boolean;
}

export interface OwnedTrailer {
  uid: string;
  type: TrailerTypeId;
  name: string;
  plate?: string;
  assignedTruckUid?: string | null;
  mileageKm?: number;
  colorHex?: string;
  lastServicedDate?: string;
  purchaseDate: string;
  purchasePrice: number;
  conditionPct: number;
}

export interface TruckJobOffer {
  id: string;
  companyName: string;
  roleId: TruckJobRoleId;
  roleTitle: string;
  transportTypeLabel: string;
  monthlySalaryNet: number;
  perOrderBonusPct: number;
  requiredCatC: boolean;
  requiredCatCE: boolean;
  requiredKod95: boolean;
  requiredDriverCard: boolean;
  requiredAdr: boolean;
  truckModelName: string;
  typicalDistanceKm: number;
  sampleLoadCity: string;
  sampleUnloadCity: string;
  deliveryDeadlineHours: number;
  description: string;
}

export type CompanyBonusPolicyTier = 'standard' | 'motywacyjny' | 'ekspresowy';

export interface ActiveTruckEmployment {
  offerId: string;
  companyName: string;
  roleId: TruckJobRoleId;
  roleTitle: string;
  truckModelName: string;
  monthlySalaryNet: number;
  perOrderBonusPct: number;
  hiredDate: string;
  completedOrdersInJob: number;
  totalEarnedInJob: number;
  onTimeOrdersInJob?: number;
  lateOrdersInJob?: number;
  onTimeStreakInJob?: number;
  monthlyOrdersCount?: number;
  monthlyOnTimeCount?: number;
  totalPunctualityBonusesEarned?: number;
}

export interface EmploymentHistoryEntry {
  id: string;
  companyName: string;
  roleTitle: string;
  startDate: string;
  endDate: string;
  completedOrders: number;
  totalEarned: number;
  reason: string;
}

export interface FreightOrder {
  id: string;
  clientCompany: string;
  originCity: string;
  destinationCity: string;
  scope?: 'krajowe' | 'miedzynarodowe';
  countryPairLabel?: string;
  cargoType: CargoTypeId;
  cargoLabel: string;
  trailerType: TrailerTypeId;
  trailerLabel: string;
  weightTons: number;
  distanceKm: number;
  payoutPln: number;
  onTimeBonusPln: number;
  deadlineHours: number;
  requiresCatCE: boolean;
  requiresAdr: boolean;
  reeferTargetTempC: number | null;
  estimatedTollPln: number;
  isCompanyJobOrder?: boolean;
}

export interface ActiveFreightOrder extends FreightOrder {
  acceptedDate: string;
  acceptedTimeMinutes: number;
  elapsedMinutes: number;
  distanceCompletedKm: number;
  isDrivingNow: boolean;
  cargoSecured: boolean;
  cmrVerified: boolean;
  reeferUnitOn: boolean;
  reeferCurrentTempC: number | null;
  cargoDamagePct: number; // 0-100
  fuelUsedLiters: number;
  tollsPaidPln: number;
  truckUid: string | null; // null if driving employer's company truck
  truckName: string;
  inspectionsThisTrip: number;
}

export interface CompletedFreightRecord {
  id: string;
  date: string;
  clientCompany: string;
  route: string;
  cargoLabel: string;
  distanceKm: number;
  basePayout: number;
  bonusPayout: number;
  expressBonus?: number;
  qualityBonus?: number;
  streakBonus?: number;
  streakAtDelivery?: number;
  deductions: number;
  netPayout: number;
  onTime: boolean;
  damagePct: number;
  vehicleName: string;
}

export interface ItdInspectionCheckItem {
  label: string;
  passed: boolean;
  detail: string;
  finePln: number;
}

export interface ItdInspectionRecord {
  id: string;
  date: string;
  timeMinutes: number;
  agency: 'ITD' | 'Policja Drogowa';
  location: string;
  checks: ItdInspectionCheckItem[];
  totalFinePln: number;
  finePaid: boolean;
  mandatoryRestMinutes: number;
  summary: string;
}

export interface TruckingFineRecord {
  id: string;
  date: string;
  agency: 'ITD' | 'Policja Drogowa';
  reason: string;
  amountPln: number;
  paid: boolean;
}

export interface AiDriverCourseHistoryEntry {
  id: string;
  date: string;
  orderId: string;
  route: string;
  cargoLabel: string;
  distanceKm: number;
  grossRevenuePln: number;
  netProfitPln: number;
  xpEarned: number;
  onTime: boolean;
  incidentSummary: string | null;
}

export type DriverRankId =
  | 'Stażysta'
  | 'Młodszy Kierowca'
  | 'Kierowca Flotowy'
  | 'Starszy Kierowca'
  | 'Mistrz Transportu';

export interface AiCompanyDriver {
  id: string;
  fullName: string;
  firstName?: string;
  lastName?: string;
  pesel?: string;
  age: number;
  experienceYears: number;
  skillRating: number; // 1..100
  ecoDrivingRating: number; // 1..100
  safetyRating?: number; // 1..100
  cargoCareRating?: number; // 1..100
  level?: number;
  xp?: number;
  xpToNextLevel?: number;
  rank?: DriverRankId;
  hasCatCE: boolean;
  hasAdr: boolean;
  monthlySalaryPln: number;
  accruedSalaryPln?: number;
  hiredDate: string;
  assignedTruckUid: string | null;
  activeDispatchId?: string | null;
  currentLocationLabel?: string;
  totalOrdersCompleted: number;
  onTimeOrders?: number;
  lateOrders?: number;
  lastDeliveryOnTime?: boolean;
  totalRevenueGenerated: number;
  workHistoryNote: string;
  tripHistory?: AiDriverCourseHistoryEntry[];
  status: 'active_route' | 'resting' | 'idle_no_truck';
}

export interface CompanyActiveDispatch {
  id: string;
  order: FreightOrder;
  driverId: string | null;
  driverName: string;
  truckUid: string;
  truckName: string;
  trailerUid: string | null;
  trailerName: string | null;
  isPlayerSelfOrder: boolean;
  phase: 'loading' | 'en_route' | 'unloading' | 'breakdown' | 'returning';
  progressKm: number;
  totalDistanceKm: number;
  loadingMinutesLeft: number;
  unloadingMinutesLeft: number;
  breakdownMinutesLeft: number;
  returningProgressPct: number;
  elapsedMinutes: number;
  currentSpeedKmh: number;
  currentLocationLabel: string;
  worldX: number;
  worldY: number;
  angle: number;
  incidents: string[];
  fuelUsedLiters: number;
  fuelCostPln: number;
  tollsPaidPln: number;
  repairCostPln: number;
  delayPenaltyPln: number;
  cargoDamagePct: number;
  cargoDamagePenaltyPln: number;
  accruedDriverWagePln: number;
  startedDate: string;
  startedTimeMinutes: number;
}

export interface CompanyTripSettlementReport {
  id: string;
  date: string;
  timeLabel: string;
  orderId: string;
  dispatchId: string;
  route: string;
  scope: 'krajowe' | 'miedzynarodowe';
  cargoLabel: string;
  distanceKm: number;
  driverId: string | null;
  driverName: string;
  isPlayerDriven: boolean;
  truckUid: string;
  truckName: string;
  trailerName: string | null;
  grossRevenuePln: number;
  punctualityBonusPln: number;
  fuelCostPln: number;
  tollCostPln: number;
  driverWagePln: number;
  taxAndCompanyFeesPln: number;
  repairAndDamageCostPln: number;
  delayAndCargoPenaltyPln: number;
  netProfitPln: number;
  driverXpEarned: number;
  driverLevelBefore: number;
  driverLevelAfter: number;
  onTime: boolean;
  cargoDamagePct: number;
  incidents: string[];
  summaryNote: string;
}

export interface CompanyBaseTierSpec {
  level: 1 | 2 | 3;
  name: string;
  upgradeCost: number;
  maxTrucks: number;
  maxDrivers: number;
  repairDiscountPct: number;
  contractBonusPct: number;
  description: string;
}

export interface CompanyLedgerEntry {
  id: string;
  date: string;
  type: 'income' | 'expense';
  category:
    | 'order'
    | 'ai_driver'
    | 'bonus'
    | 'fuel'
    | 'tolls'
    | 'repairs'
    | 'fines'
    | 'leasing'
    | 'insurance'
    | 'taxes'
    | 'salary'
    | 'purchase';
  title: string;
  amountPln: number;
}

export interface TransportCompanyState {
  founded: boolean;
  name: string;
  foundedDate: string | null;
  baseLevel: 1 | 2 | 3;
  trailers: OwnedTrailer[];
  drivers: AiCompanyDriver[];
  driverCandidates: AiCompanyDriver[];
  activeContractTitle: string | null;
  activeContractDailyBonus: number;
  activeContractDaysLeft: number;
  totalRevenue: number;
  totalExpenses: number;
  lastMonthlySettleMonth: string | null;
  bonusPolicyTier?: CompanyBonusPolicyTier;
  punctualityScorePct?: number;
  onTimeDeliveriesCount?: number;
  lateDeliveriesCount?: number;
  totalPunctualityBonusesPln?: number;
  companyFreightBoard?: FreightOrder[];
  companyFreightBoardLastRefreshDate?: string;
  activeDispatches?: CompanyActiveDispatch[];
  settlementReports?: CompanyTripSettlementReport[];
  unreadSettlementIds?: string[];
  companyColorHex?: string;
}

export interface TruckingEconomySummary {
  totalSalaryAndOrdersIncome: number;
  totalBonuses: number;
  totalFuelSpent: number;
  totalTollsSpent: number;
  totalRepairsSpent: number;
  totalFinesPaid: number;
  totalLeasingPaid: number;
  totalInsurancePaid: number;
  totalTaxesPaid: number;
}

export interface LiveTruckPositionEntry {
  x: number;
  y: number;
  angle: number;
  trailerAngle?: number;
  updatedAtMs?: number;
  speedKmh?: number;
  liveStatus?: TruckLiveStatus;
  locationLabel?: string;
  driverName?: string | null;
  routeSummary?: string;
  isPlayerInside?: boolean;
}

export interface LivePlayerScenerySnapshot {
  vehicleCarId: string | null;
  truckUid: string | null;
  vehicleName: string | null;
  isTruckCatC: boolean;
  mode: 'walking' | 'manual_drive' | 'auto_drive' | 'passenger' | 'inside';
  engineRunning: boolean;
  speedKmh: number;
  locationLabel: string;
  x: number;
  y: number;
  updatedAtMs: number;
}

export interface TruckingState {
  credentials: DriverCredentialsState;
  courses: Record<TruckingCourseId, TruckCourseProgress>;
  tachograph: TachographState;
  activeEmployment: ActiveTruckEmployment | null;
  employmentHistory: EmploymentHistoryEntry[];
  freightBoard: FreightOrder[];
  freightBoardLastRefreshDate: string;
  activeOrder: ActiveFreightOrder | null;
  completedOrders: CompletedFreightRecord[];
  ownedTrucks: OwnedTruck[];
  activeTruckUid: string | null;
  usedTruckMarket?: UsedTruckOffer[];
  usedTractorMarket?: UsedTruckOffer[];
  pendingInspection: ItdInspectionRecord | null;
  inspectionHistory: ItdInspectionRecord[];
  finesHistory: TruckingFineRecord[];
  totalDrivenKm: number;
  experiencePoints: number;
  onTimeStreak?: number;
  bestOnTimeStreak?: number;
  totalOnTimeOrders?: number;
  totalLateOrders?: number;
  economy: TruckingEconomySummary;
  ledger: CompanyLedgerEntry[];
  company: TransportCompanyState;
  lastMonthlyBillingMonth: string | null;
  liveTruckPositions?: Record<string, LiveTruckPositionEntry>;
  livePlayerScenery?: LivePlayerScenerySnapshot | null;
}
