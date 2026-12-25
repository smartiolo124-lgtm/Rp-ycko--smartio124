export type SlotId = 1 | 2 | 3;

export type ActiveTab =
  | 'me'
  | 'live'
  | 'overview'
  | 'inventory'
  | 'garage'
  | 'hideout'
  | 'parents'
  | 'work'
  | 'trucking'
  | 'manufacturing'
  | 'trading'
  | 'loans'
  | 'casino'
  | 'atm'
  | 'slots';

export type OutfitId =
  | 'basic_tshirt'
  | 'tracksuit_black'
  | 'streetwear_bomber'
  | 'leather_jacket'
  | 'suit_business'
  | 'luxury_designer'
  | 'prestige_silk_polo'
  | 'prestige_cashmere_blazer'
  | 'prestige_monogram_streetwear'
  | 'prestige_bespoke_tuxedo'
  | 'prestige_fur_shearling_vip'
  | 'prestige_royal_diamond_gala';

export interface OutfitSpec {
  id: OutfitId;
  name: string;
  shortName: string;
  price: number;
  icon: string;
  shopTier?: 'standard' | 'prestige';
  styleTag: string;
  effectSummary: string;
  description: string;
  nightStealthBonus: number;
  courtBonus: number;
  jobInterviewBonus: number;
  stressReliefBonus: number;
  prestigeBonus: number;
  topDownShirtHex: string;
}

export type ModularClothingSlot = 'top' | 'bottom' | 'shoes';

export type ModularClothingTier = 'used' | 'budget' | 'branded' | 'premium' | 'luxury';

export interface ModularWardrobeState {
  ownedTopIds: string[];
  ownedBottomIds: string[];
  ownedShoeIds: string[];
  equippedTopId: string;
  equippedBottomId: string;
  equippedShoeId: string;
}

export interface PlayerElectronicsState {
  ownedIds: string[];
  /** Stored portable powerbank charge in battery-percent equivalents (0 .. maxCapacityPct, e.g. 100, 200, 300) */
  powerBankChargePct: number;
  /** Last in-game date ISO or minute marker for remote PC/laptop task cooldown tracking */
  lastRemoteGigDate?: string | null;
  remoteGigsToday?: number;
  /** Number of sports cars photographed with a camera */
  spottedPhotosCount?: number;
  /** Recent photographed car keys with ISO date to prevent spam payouts on the exact same car */
  spottedCarLog?: Record<string, string>;
}

export interface PlayerHomeGymState {
  ownedIds: string[];
  totalHomeWorkouts: number;
  lastWorkoutDate?: string | null;
  workoutsToday?: number;
}

export type OnlineOrderItemKind = 'clothing' | 'electronics' | 'home_gym';

export interface OnlineOrderItem {
  kind: OnlineOrderItemKind;
  itemId: string;
  name: string;
  price: number;
}

export interface OnlineOrderRecord {
  id: string;
  storeName: string;
  storeKey: string;
  items: OnlineOrderItem[];
  totalPaid: number;
  deliveryFee: number;
  orderedDate: string;
  orderedTotalMinutes: number;
  deliverAtTotalMinutes: number;
  pickedUp: boolean;
}

export interface BrowserForumComment {
  id: string;
  threadId: string;
  author: string;
  text: string;
  date: string;
}

export type WatchId =
  | 'watch_sport_digital'
  | 'watch_minimal_leather'
  | 'watch_steel_chrono'
  | 'watch_diver_ceramic'
  | 'watch_bicolor_steel_gold'
  | 'watch_solid_gold_18k'
  | 'watch_rose_gold_chrono'
  | 'watch_gold_diamond_bezel'
  | 'watch_tourbillon_imperial';

export interface WatchSpec {
  id: WatchId;
  name: string;
  shortName: string;
  brandTierLabel: string;
  materialLabel: string;
  price: number;
  icon: string;
  effectSummary: string;
  description: string;
  prestigeBonus: number;
  jobInterviewBonus: number;
  courtBonus: number;
  stressReliefBonus: number;
  caseHex: string;
  dialHex: string;
  strapHex: string;
  hasDiamonds?: boolean;
}

export type AtmTypeId = 'bank' | 'network' | 'express';
export type AtmMachineId = AtmTypeId;

export interface AtmMachineSpec {
  id: AtmTypeId;
  name: string;
  subtitle: string;
  feeRate: number; // e.g. 0, 0.025, 0.08
  feeLabel: string;
  dailyLimit: number;
  description: string;
}

export interface AtmDailyUsage {
  date: string; // YYYY-MM-DD (resets automatically when game date changes at 00:00)
  bank: number;
  network: number;
  express: number;
  depositBank?: number;
  depositNetwork?: number;
  depositExpress?: number;
}

export type LegalStatus =
  | 'NIEPOSZUKIWANY'
  | 'GRZYWNA_DO_ZAPLATY'
  | 'PODEJRZANY'
  | 'POSZUKIWANY'
  | 'SKAZANY';

export type CaseProceedingStatus =
  | 'NIEWYKRYTA'
  | 'W_TRAKCIE_DOCHODZENIA'
  | 'PODEJRZANY'
  | 'ZATRZYMANY'
  | 'OSKARZONY'
  | 'WINNY'
  | 'NIEWINNY'
  | 'UMORZONA';

export type JudgeStyle = 'lagodny' | 'umiarkowany' | 'surowy';

export interface JudgeProfile {
  id: string;
  name: string;
  title: string;
  style: JudgeStyle;
  styleLabel: string;
  description: string;
}

export type HeavyCrimeKind =
  | 'drug_transport'
  | 'smuggling'
  | 'large_illegal_possession'
  | 'violent_crime'
  | 'armed_robbery';

export type HeavyArrestStep = 1 | 2 | 3 | 4 | 5 | 6 | 7;

export interface HeavyArrestProcedureState {
  id: string;
  caseNumber: string;
  protocolNumber: string;
  crimeKind: HeavyCrimeKind;
  crimeTitle: string;
  charges: string[];
  seizedEvidence: string[];
  confiscatedCash: number;
  basePrisonDays: number;
  baseFineAmount: number;
  victimDamagesPln: number;
  severity: CourtCaseSeverity;
  evidenceStrength: CourtEvidenceStrength;
  currentStep: HeavyArrestStep;
  startedDate: string;
  interrogationCompleted: boolean;
  selectedPlea?: CourtDefensePlea;
  ownVersionText?: string;
  indicatedWitnesses?: string[];
  presentedEvidence?: string[];
  lawyerRequested?: boolean;
  prosecutorName: string;
  prosecutorMotionForDetention: boolean;
  prosecutorMotionGrounds: string[];
  judgeProfile: JudgeProfile;
  detentionDecision?: 'applied' | 'refused_preventive_measures';
  detentionDaysApplied?: number;
  preventiveMeasuresApplied?: string[];
  smugglingBaronId?: SmugglingBaronId;
  smugglingBaronAlias?: string;
  smugglingCargoKg?: number;
}

export interface PreventiveMeasureRecord {
  id: string;
  caseNumber: string;
  measures: Array<'dozor_policji' | 'poreczenie_majatkowe' | 'zakaz_opuszczania_kraju'>;
  bailAmountPaid?: number;
  appliedDate: string;
  active: boolean;
}

export interface CriminalCaseRegistryEntry {
  id: string;
  caseNumber: string;
  title: string;
  crimeCategory: string;
  startedDate: string;
  updatedDate: string;
  proceedingStatus: CaseProceedingStatus;
  perpetratorKnown: boolean;
  evidenceSummary: string[];
  protocolNumber?: string;
  prosecutorName?: string;
  judgeName?: string;
  judgeStyle?: JudgeStyle;
  verdictSummary?: string;
  timeline: Array<{
    date: string;
    stage: string;
    status: CaseProceedingStatus;
    detail: string;
  }>;
}

export type PrisonRegimeType = 'zamkniety' | 'polotwarty';

export interface PrisonPassRecord {
  id: string;
  requestedDate: string;
  durationDays: number;
  justification: string;
  regimeAtRequest: PrisonRegimeType;
  behaviorAtRequest: number;
  escapeRisk: 'niskie' | 'umiarkowane' | 'wysokie';
  status: 'active' | 'returned_on_time' | 'violated_overdue' | 'rejected';
  decisionReason: string;
  returnDeadlineTotalMinutes?: number;
  returnDeadlineDate?: string;
  pausedPrisonRemainingMinutes?: number;
  pausedPrisonSentence?: PrisonSentence;
}

export interface SdeViolationRecord {
  id: string;
  date: string;
  timeLabel: string;
  locationLabel: string;
  description: string;
  reportedToCourt: boolean;
  consequence: 'warning' | 'revoked_to_prison';
}

export interface ElectronicMonitoringSdeState {
  active: boolean;
  caseNumber: string;
  reason: string;
  grantedDate: string;
  totalMinutes: number;
  remainingMinutes: number;
  allowedStartHour: number;
  allowedEndHour: number;
  scheduleLabel: string;
  residenceLabel: string;
  householdConsentConfirmed: boolean;
  technicalConditionsMet: boolean;
  violationsCount: number;
  violations: SdeViolationRecord[];
  lastViolationTotalMin?: number;
}

export interface PoliceInvestigation {
  id: string;
  crimeLabel: string;
  startedDate: string;
  totalMinutes: number; // 12–48h in game minutes (720..2880)
  remainingMinutes: number;
  identificationChance: number; // 0.05..0.95
  wasDaylight: boolean;
  alarmTriggered: boolean;
  severity: 'break_in' | 'car_theft' | 'homicide';
  estimatedFine: number;
  estimatedPrisonDays: number;
  proceedingStatus?: CaseProceedingStatus;
  perpetratorIdentified?: boolean;
  hasWitnesses?: boolean;
  hasCctvFootage?: boolean;
  hasFingerprints?: boolean;
  caseRegistryId?: string;
  isFailedVehicleTheft?: boolean;
  vehicleLabel?: string;
  vehicleValuePln?: number;
}

export interface CourtFine {
  id: string;
  reason: string;
  amount: number;
  issuedDate: string;
  dueDate: string;
  paid: boolean;
  paidDate?: string;
  paymentMethod?: 'bank' | 'cash' | 'arrest_converted';
  authority?: string;
  ticketNumber?: string;
  penaltyPoints?: number;
  location?: string;
  installmentsCount?: number;
  installmentAmount?: number;
  installmentsPaid?: number;
  nextInstallmentDueDate?: string;
  vehicleRestitutionPln?: number;
  finePenaltyPln?: number;
}

export type PrisonAppealMode = 'self' | 'lawyer';

export type PrisonAppealStatus = 'pending' | 'accepted_reduced' | 'accepted_released' | 'rejected';

export interface PrisonAppealRecord {
  mode: PrisonAppealMode;
  filedDate: string;
  costPaid: number;
  successChance: number;
  reviewTotalMinutes: number;
  reviewRemainingMinutes: number;
  status: PrisonAppealStatus;
  resolvedDate?: string;
  reductionPct?: number;
  outcomeSummary?: string;
}

export interface PrisonSentence {
  reason: string;
  startedDate: string;
  totalMinutes: number;
  remainingMinutes: number;
  postReleaseFineAmount?: number;
  caseNumber?: string;
  defensePlea?: CourtDefensePlea;
  emotionalStance?: CourtEmotionalStance;
  voluntarySurrender?: boolean;
  wasFirstOffender?: boolean;
  severity?: CourtCaseSeverity;
  appeal?: PrisonAppealRecord | null;
  regime?: PrisonRegimeType;
  judgeName?: string;
  judgeStyle?: JudgeStyle;
}

export interface PretrialDetention {
  reason: string;
  startedDate: string;
  totalMinutes: number; // 3–14 days in minutes
  remainingMinutes: number;
  baseVerdictDays: number;
  baseVerdictFine: number;
  lawyerHired: boolean;
  lawyerFee: number;
  smugglingBaronId?: SmugglingBaronId;
  smugglingBaronAlias?: string;
  smugglingCargoKg?: number;
  cooperatedWithPolice?: boolean;
  caseNumber?: string;
  protocolNumber?: string;
  prosecutorName?: string;
  judgeProfile?: JudgeProfile;
  detentionGrounds?: string[];
  releaseMotionSubmitted?: boolean;
  releaseMotionResult?: 'pending' | 'granted' | 'rejected';
  releaseMotionNote?: string;
  periodReviewCount?: number;
}

export interface LegalNotification {
  id: string;
  text: string;
  tone: 'info' | 'warning' | 'danger' | 'success';
  date: string;
}

export type VerdictTabStatus = 'new' | 'in_progress' | 'completed';

export type CourtDefensePlea = 'guilty' | 'not_guilty' | 'refuse_testimony' | 'own_version';

export type CourtEmotionalStance = 'remorseful' | 'crying' | 'sad' | 'cold';

export type CourtEvidenceStrength = 'strong' | 'weak';

export type CourtCaseStatus = 'awaiting_plea' | 'under_review';

export type CourtCaseSeverity =
  | 'break_in'
  | 'car_theft'
  | 'dui'
  | 'unpaid_fines'
  | 'no_license'
  | 'bike_robbery'
  | 'financial_crime'
  | 'drug_possession_small'
  | 'drug_possession_large'
  | 'homicide';

export interface CourtCaseRecord {
  id: string;
  caseNumber: string;
  charges: string[];
  summary: string;
  evidenceItems: string[];
  evidenceStrength: CourtEvidenceStrength;
  severity: CourtCaseSeverity;
  filedDate: string;
  basePrisonDays: number;
  baseFineAmount: number;
  lawyerHired?: boolean;
  voluntarySurrender?: boolean;
  pleaDealBonusPct?: number;
  status: CourtCaseStatus;
  selectedPlea?: CourtDefensePlea;
  selectedStance?: CourtEmotionalStance;
  reviewTotalMinutes?: number;
  reviewRemainingMinutes?: number;
  // Expanded RP defense & judicial metadata
  proceedingStatus?: CaseProceedingStatus;
  ownVersionText?: string;
  indicatedWitnesses?: string[];
  presentedEvidence?: string[];
  victimDamagesPln?: number;
  judgeProfile?: JudgeProfile;
  prosecutorName?: string;
  detentionProtocolNumber?: string;
  // DUI / Judicial Driving Ban metadata
  isFirstDuiNoPrison?: boolean;
  duiPromile?: number;
  duiBanMonths?: number;
  duiCarLabel?: string;
  duiEquivalentValueFine?: number;
  duiOffenseLabel?: string;
  // Refused Mandat / Police Stop Evidence attached to mSĄD case
  policeEvidencePhotos?: PoliceRadarPhoto[];
  policeBreathReadings?: string[];
  policeDrugSummary?: string;
  policeOffenseKey?: string;
}

export interface SuspendedSentenceRecord {
  id: string;
  verdictId: string;
  caseNumber: string;
  reason: string;
  prisonDaysToServe: number;
  suspendedMonthsLabel: string;
  probationTotalMinutes: number;
  probationRemainingMinutes: number;
  startedDate: string;
  fineAmount?: number;
}

export interface LegalVerdictRecord {
  id: string;
  caseNumber: string;
  reason: string;
  courtName: string;
  issuedDate: string;
  completedDate?: string;
  prisonDays: number;
  fineAmount?: number;
  status: VerdictTabStatus;
  isConviction: boolean;
  outcomeType?: 'conviction' | 'dismissed' | 'acquitted' | 'fine_only' | 'suspended' | 'parole' | 'sde_electronic';
  defensePlea?: CourtDefensePlea;
  emotionalStance?: CourtEmotionalStance;
  probationDays?: number;
  probationLabel?: string;
  suspendedId?: string;
  revoked?: boolean;
  appealNote?: string;
  proceedingStatus?: CaseProceedingStatus;
  judgeName?: string;
  judgeStyle?: JudgeStyle;
  ownVersionText?: string;
  indicatedWitnesses?: string[];
  presentedEvidence?: string[];
  mitigatingFactors?: string[];
  aggravatingFactors?: string[];
}

export type HomeSearchWarrantPhase = 'warrant_presented' | 'completed';

export type HomeSearchWarrantTriggerBasis =
  | 'high_suspicion'
  | 'recent_similar_conviction'
  | 'both';

export interface HomeSearchSeizedItem {
  id: string;
  category: 'relay_suitcase' | 'militaria_gear' | 'stolen_parts' | 'stolen_car' | 'under_bed_cash';
  label: string;
  locationFound: string;
  evidenceWeight: 'high' | 'medium';
  estimatedValue?: number;
}

export interface HomeSearchWarrantRecord {
  id: string;
  warrantNumber: string;
  courtName: string;
  issuedDate: string;
  crimeLabel: string;
  severity: 'break_in' | 'car_theft' | 'homicide';
  estimatedFine: number;
  estimatedPrisonDays: number;
  triggerBasis: HomeSearchWarrantTriggerBasis;
  triggerReasons: string[];
  phase: HomeSearchWarrantPhase;
  roomsChecked?: string[];
  seizedItems?: HomeSearchSeizedItem[];
  foundEvidence?: boolean;
  hideoutRemainedSafe?: boolean;
  resultingCaseNumber?: string;
  outcomeSummary?: string;
}

export interface DrivingBanRecord {
  active: boolean;
  issuedDate: string;
  untilDate: string | null; // null if lifetime
  lifetime: boolean;
  months: number;
  reason: string;
  caseNumber: string;
  promile?: number;
}

export interface PlayerNewsArticle {
  id: string;
  date: string;
  category: 'police_dui' | 'court' | 'general';
  source: string;
  title: string;
  body: string;
  promile?: number;
  carLabel?: string;
  urgent?: boolean;
}

export type SafeTierId = 'safe_mini' | 'safe_medium' | 'safe_large' | 'safe_vault';

export interface PlayerSafeState {
  ownedSafeId: SafeTierId | null;
  storedCash: number;
  purchasedAtDate?: string;
}

export interface RobberyReportRecord {
  id: string;
  caseNumber?: string;
  date: string;
  timeMinutes: number;
  locationLabel: string;
  groupSize: number;
  weaponUsed: 'knife' | 'firearm';
  robbersDesc: string;
  cashStolen: number;
  playerInjured: boolean;
  reportedToPolice: boolean;
  reportedChannel?: 'telefon_112' | 'komisariat';
  reportedAtDate?: string;
  reportedAtTimeMinutes?: number;
  status: 'unreported' | 'poszukiwania' | 'zatrzymano_sprawce' | 'umorzono';
  cashRecovered?: number;
  resolutionNote?: string;
  resolveAfterEpochMinutes?: number;
}

export interface DriverRobberyCrimeRecord {
  id: string;
  date: string;
  driverName?: string;
  carLabel?: string;
  plateNumber: string;
  moneyStolen?: number;
  reportedToPolice: boolean;
  type?: string;
  victimName?: string;
  vehicleLabel?: string;
  vehicleValue?: number;
  cashStolen?: number;
  weaponUsed?: string;
  witnessesCount?: number;
  wantedLevelAfter?: number;
  locationLabel?: string;
}

export interface StolenVehicleCrimeRecord {
  id: string;
  date: string;
  brand: string;
  modelName: string;
  plateNumber: string;
  estimatedValue: number;
  driverName: string;
  storedInHideout: boolean;
  carId?: string;
  victimName?: string;
  method?: string;
}

export type RestraintMode = 'hands' | 'legs' | 'hands_and_legs';
export type RestrainedCaptiveLocation = 'escorting' | 'backseat' | 'trunk' | 'home';

export interface RestrainedCaptiveRecord {
  id: string;
  name: string;
  age: number;
  shirtHex: string;
  hairHex: string;
  skinHex: string;
  restraint: RestraintMode;
  location: RestrainedCaptiveLocation;
  vehicleCarId?: string;
  homePropertyId?: string;
  homeLabel?: string;
  cashOnHand: number;
  cashTaken: boolean;
  bankBalancePln: number;
  onlineLoanMaxPln: number;
  onlineLoanTaken: boolean;
  phoneStolen: boolean;
  phoneModel?: string;
  phoneValuePln?: number;
  sourceBrand?: string;
  sourceModelName?: string;
  sourcePlateNumber?: string;
  capturedDate: string;
  capturedTimeMinutes: number;
}

export interface LegalState {
  status: LegalStatus;
  wantedByPolice: boolean;
  wantedReason: string | null;
  wantedSeverity: 'break_in' | 'car_theft' | 'homicide' | null;
  wantedEstimatedFine: number;
  wantedEstimatedPrisonDays: number;
  wantedLevel?: number;
  wantedPlates?: string[];
  activeInvestigation: PoliceInvestigation | null;
  activeHomeSearchWarrant?: HomeSearchWarrantRecord | null;
  lastHomeSearchWarrantDate?: string | null;
  homeSearchHistoryCount?: number;
  pretrialDetention: PretrialDetention | null;
  courtFines: CourtFine[];
  prisonSentence: PrisonSentence | null;
  verdicts?: LegalVerdictRecord[];
  pendingCourtCases?: CourtCaseRecord[];
  suspendedSentences?: SuspendedSentenceRecord[];
  drivingBan?: DrivingBanRecord | null;
  duiArrestsCount?: number;
  speedingRecidivismDates?: string[]; // Daty mandatów za prędkość +31 km/h i więcej (okno recydywy 2 lata)
  licenseSuspensionUntilDate?: string | null; // Administracyjne zatrzymanie prawa jazdy na 3 mies. (>50 km/h w zabudowanym)
  licenseSuspensionReason?: string | null;
  lastLegalNotice: LegalNotification | null;
  // Expanded RP Police, Prosecutor, Court & Penitentiary State
  activeHeavyArrestProcedure?: HeavyArrestProcedureState | null;
  preventiveMeasures?: PreventiveMeasureRecord[];
  caseRegistry?: CriminalCaseRegistryEntry[];
  electronicMonitoringSde?: ElectronicMonitoringSdeState | null;
  pendingPoliceRobberyReports?: PendingPoliceRobberyReport[];
  pendingSpeedCameraTickets?: PendingSpeedCameraTicket[];
  pendingRoadOffenses?: RecordedTrafficOffense[];
}

export type TrafficOffenseCategory = 'drift_dangerous' | 'collision_accident' | 'tech_admin';

export interface RecordedTrafficOffense {
  id: string;
  code: string;
  category: TrafficOffenseCategory;
  label: string;
  finePln: number;
  penaltyPoints: number;
  recordedDate: string;
  recordedTimeLabel: string;
  locationLabel: string;
  carId: string;
  carLabel: string;
  plateNumber: string;
  details?: string;
}

export interface PendingSpeedCameraTicket {
  id: string;
  cameraId: string;
  locationLabel: string;
  capturedDate: string;
  capturedTimeLabel: string;
  deliverOnDate: string; // 1–3 months in-game after capturedDate
  willArrive: boolean; // false very rarely (~6% chance): photo unreadable / dropped
  speedKmh: number;
  limitKmh: number;
  inBuiltUpArea: boolean;
  carLabel: string;
  plateNumber: string;
  finePLN: number;
  penaltyPoints: number;
}

export interface PendingPoliceRobberyReport {
  id: string;
  remainingMinutes: number;
  totalMinutes?: number;
  crimeTitle: string;
  crimeDesc: string;
  estimatedFine: number;
  estimatedPrisonDays: number;
  wantedDelta?: number;
  stolenPlate?: string;
  wasDaylight?: boolean;
  witnessesCount?: number;
  victimVehicleLabel?: string;
  victimVehicleValue?: number;
  isFailedVehicleTheft?: boolean;
}

export interface VictimRelativeContact {
  id: string;
  name: string;
  relation: string;
  phoneHint: string;
  maxAmount: number;
  trustBias: number;
  contacted: boolean;
  status: 'idle' | 'accepted' | 'rejected';
  requestedAmount?: number;
  receivedAmount?: number;
  pretextId?: string;
  sentText?: string;
  replyText?: string;
}

export interface StolenVictimPhoneRecord {
  id: string;
  victimName: string;
  phoneModel: string;
  phoneValuePln: number;
  stolenDate: string;
  vehicleLabel: string;
  plateNumber: string;
  policeTraceTriggered: boolean;
  disposedStatus: 'active' | 'sold' | 'discarded';
  relatives: VictimRelativeContact[];
}

export type PrisonBehaviorId = 'normal' | 'friendly' | 'serious' | 'angry';

export type PrisonInmateId = 'kosa' | 'mlody' | 'borys' | 'cichy';

export interface PrisonInmateState {
  id: PrisonInmateId;
  relation: number; // -100 .. +100
  cooldownUntilTotalMin: number; // total elapsed game minutes
  perkUsedCount: number;
}

export interface PrisonDailyLogEntry {
  id: string;
  date: string;
  text: string;
  tone: 'positive' | 'neutral' | 'warning' | 'negative';
}

export interface PrisonState {
  behavior: PrisonBehaviorId;
  inmates: Record<PrisonInmateId, PrisonInmateState>;
  dailyLogs: PrisonDailyLogEntry[];
  kosaContactUnlocked: boolean;
  lastFatigueAutoAngryMin?: number;
  goodBehavior?: number; // 0..100 (starts at 50)
  disciplinaryInfractions?: number;
  lastWorkDate?: string;
  lastResocDate?: string;
  lastParoleDeniedDate?: string;
  regime?: PrisonRegimeType;
  activePass?: PrisonPassRecord | null;
  passHistory?: PrisonPassRecord[];
  lastPassGrantedDate?: string | null;
  passDaysUsedThisYear?: number;
  passYearTracker?: number;
  assignedCellNumber?: 1 | 2 | 3 | 4;
  lastGuardCheckDate?: string;
}

export type PropertyId =
  | 'dirty_old_block'
  | 'prl_block_2room'
  | 'studio_block'
  | 'flat_2room'
  | 'modern_block_3room'
  | 'apt_center'
  | 'apt_marina'
  | 'loft_industrial'
  | 'townhouse_row'
  | 'house_suburb'
  | 'house_garden'
  | 'house_modern_barn'
  | 'villa_pool'
  | 'penthouse_sky'
  | 'penthouse_marina'
  | 'villa_konstancin'
  | 'villa_hyper_cliff'
  | 'palace_royal'
  | 'cottage_gryfow_mtn'
  | 'chalet_zakopane_vip'
  | 'flat_stary_torun'
  | 'apt_katowice_south'
  | 'farm_zlotopolice'
  | 'cottage_sosnowa'
  | 'villa_ustka_sea'
  | 'house_hel_peninsula';

export type HotelId =
  | 'hotel_transit'
  | 'hotel_business'
  | 'hotel_spa_resort'
  | 'hotel_presidential'
  | 'hotel_penthouse_100k'
  | 'hotel_diamond_250k';

export type NightclubId =
  | 'club_puls'
  | 'club_underground'
  | 'club_onyx_vip'
  | 'club_mirage_100k';

export interface RealEstateState {
  propertyId: PropertyId;
  mode: 'rent' | 'owned';
  ownedPropertyIds: PropertyId[];
  evictionWarnings: number;
  extraGarageSlots: number;
  rentAutoPay?: boolean;
  rentLastPaidMonth?: string;
  rentPaidMonths?: string[];
  partnerOwnedProperties?: Record<
    string,
    {
      profileId: string;
      ownerName: string;
      ownershipType: 'owned' | 'rent';
      saleApproved: boolean;
      propertyName?: string;
    }
  >;
}

export type HideoutId =
  | 'shed_forest'
  | 'barn_suburbs'
  | 'warehouse_outskirts'
  | 'bunker_hangar';

export interface HideoutSpec {
  id: HideoutId;
  tier: 1 | 2 | 3 | 4;
  name: string;
  shortName: string;
  locationLabel: string;
  subtitle: string;
  buyPrice: number;
  carSlots: number; // Capacity for stolen/hidden cars
  bikeSlots: number; // Capacity for stolen/hidden bikes
  cashLimit: number; // Capacity for stashed cash vault
  features: string[];
  accentHex: string;
}

export interface HideoutState {
  ownedHideoutIds: HideoutId[];
  activeHideoutId: HideoutId | null;
  storedCash: number;
  storedCars: import('./cars').OwnedCar[];
  storedBikes: OwnedBike[];
}

export interface LiveVehiclePosition {
  x: number;
  y: number;
  angle: number;
  locationId?: string;
}

export type ConsumableItemId = 'energol' | 'coffee' | 'espresso';

export type InventoryCategory = 'alcohol' | 'drinks' | 'food' | 'stimulants' | 'militaria' | 'medicine';

export type MilitariaSlot = 'gloves' | 'balaclava' | 'knife' | 'gas_pistol' | 'lethal_firearm' | 'ammo';

export interface EquippedMilitariaGear {
  glovesId: string | null;
  balaclavaId: string | null;
  weaponId: string | null;
}

export interface MilitariaPurchaseRecord {
  id: string;
  itemId: string;
  itemName: string;
  slot: MilitariaSlot;
  paymentMethod: 'cash' | 'bank' | 'crypto_card';
  date: string;
  price: number;
}

export type BikeModelId =
  | 'bike_city_classic'
  | 'bike_trekking_cross'
  | 'bike_mtb_hardtail'
  | 'bike_road_aero'
  | 'bike_ebike_city'
  | 'bike_enduro_full'
  | 'bike_emtb_carbon_pro';

export interface BikeSpec {
  id: BikeModelId;
  name: string;
  categoryLabel: string;
  price: number;
  speedKmh: number;
  isElectric: boolean;
  workRestCostPct: number;
  frameColor: string;
  accentColor: string;
  description: string;
}

export interface OwnedBike {
  id: string;
  modelId: BikeModelId;
  name: string;
  categoryLabel: string;
  price: number;
  fenceValue: number;
  speedKmh: number;
  isElectric: boolean;
  workRestCostPct: number;
  frameColor: string;
  accentColor: string;
  acquiredDate: string;
  isStolen: boolean;
}

export interface InventoryItems {
  energol: number;
  coffee: number;
  espresso: number;
}

export interface BackpackItemStack {
  itemId: string;
  quantity: number;
  packUnitsLeft?: number;
  purchasedPaymentMethod?: 'cash' | 'bank';
}

export interface DailyEnergolUsage {
  date: string;
  count: number;
}

export type DriveStyle = 'calm' | 'normal' | 'nervous' | 'aggressive' | 'sport';
export type EditableDriveStyle = 'calm' | 'normal' | 'nervous' | 'aggressive';
export type DrivingCameraMode = 'topdown' | 'cockpit';

export interface ActiveDrivingSession {
  isDriving: boolean;
  carId: string;
  originLabel: string;
  destinationId: string;
  destinationLabel: string;
  walkPoint: { x: number; y: number };
  curbPoint: { x: number; y: number };
  carParkSpot: { x: number; y: number; angle: number };
  progressPct: number; // 0..100
  totalDistanceKm: number;
  drivenKm: number;
  speedKmh: number;
  targetCruiseSpeedKmh?: number; // 30..140 km/h ACC cruise control target
  autopilot: boolean;
  driveStyle: DriveStyle;
  cameraMode: DrivingCameraMode;
  // Chop-shop escape drive (Opcja 2: Odjedź i pojedź do Dziupli)
  isChopShopEscape?: boolean;
  stolenEscapeCar?: import('./cars').OwnedCar;
  chopShopPayout?: number; // exact 75% of marketValue in cash
  chopShopMarketValue?: number;
  chopShopWasNightWindow?: boolean; // true for 22:00 - 05:00 (+35%), false for 06:00 - 21:59 (-35%)
  witnessReportedPlate?: boolean;
  pursuitActive?: boolean;
  pursuitPoliceDistanceM?: number;
  pursuitEscapedOnce?: boolean;
}

export interface DrivingControlLogEntry {
  id: string;
  date: string;
  reason:
    | 'no_license'
    | 'dui'
    | 'stolen'
    | 'speeding'
    | 'no_lights'
    | 'no_ac'
    | 'chop_shop_pursuit'
    | 'dangerous_driving'
    | 'tech_check'
    | 'collision';
  carLabel: string;
  speedKmh: number;
  fineAmount: number;
  towed: boolean;
  sentToCourt: boolean;
}

export interface StrippedCarPartsPackage {
  id: string;
  carLabel: string;
  carYear: number;
  partsNames: string[];
  partsCount: number;
  cashValue: number;
  marketValuePct: number;
  acquiredDate: string;
}

export interface PolicePursuitLogEntry {
  id: string;
  date: string;
  carLabel: string;
  wasNightWindow: boolean;
  outcome: 'escaped_to_chop_shop' | 'caught';
  payoutOrConfiscatedCash: number;
}

export type CarSleepTerrainId = 'roadside' | 'forest' | 'gas_station' | 'alley' | 'garage';

export type TransactionCategory =
  | 'allowance'
  | 'salary'
  | 'family_loan'
  | 'bank_loan'
  | 'trading'
  | 'casino'
  | 'living'
  | 'education'
  | 'car'
  | 'phone'
  | 'atm'
  | 'business'
  | 'event';

export interface BankTransaction {
  id: string;
  date: string; // YYYY-MM-DD
  title: string;
  counterparty: string;
  category: TransactionCategory;
  amount: number; // positive = income, negative = expense
  balanceAfter: number;
  flaggedSuspicious?: boolean;
  suspicionReason?: string;
}

export interface FamilyLoan {
  id: string;
  lender: 'Mama' | 'Tata' | 'Rodzice';
  principal: number;
  remaining: number;
  reason: string;
  borrowedDate: string; // YYYY-MM-DD
  dueDate: string; // YYYY-MM-DD
  overdue: boolean;
  repaid: boolean;
}

export type BlikRequestContactGroup = 'rodzice' | 'znajomi';

export interface BlikRequestRecord {
  id: string;
  senderName: string;
  contactGroup: BlikRequestContactGroup;
  amount: number;
  remaining: number;
  reason: string;
  date: string; // YYYY-MM-DD
  status: 'approved' | 'rejected' | 'repaid';
}

export type BankLoanProductId =
  | 'overdraft'
  | 'cash_standard'
  | 'consumer_plus'
  | 'payday_fast'
  | 'auto_cash'
  | 'private_lender'
  | 'consolidation'
  | 'business_vip'
  | 'mortgage_flex'
  | 'cash_pkobp'
  | 'cash_vistula'
  | 'car_mbank_moto'
  | 'car_vistula'
  | 'car_pkobp'
  | 'mortgage_bph'
  | 'mortgage_pkobp'
  | 'investment_vistula'
  | 'investment_mbank'
  | 'consolidation_pkobp'
  | 'consolidation_mbank'
  | 'biz_working_mbank'
  | 'biz_working_agro'
  | 'biz_working_pkobp'
  | 'biz_investment_mbank'
  | 'biz_investment_agro'
  | 'short_term_szybkakasa'
  | 'short_term_mbank'
  | 'non_bank_capitalfast'
  | 'non_bank_extraloan'
  | 'non_bank_szybkakasa'
  | 'leasing_car_euro'
  | 'leasing_car_mbank'
  | 'leasing_machinery_agro'
  | 'leasing_machinery_euro';

export type BankInstitutionId =
  | 'mbank'
  | 'pkobp'
  | 'vistula'
  | 'bph_hipoteczny'
  | 'agro_biznes'
  | 'euroleasing'
  | 'szybkakasa'
  | 'capitalfast'
  | 'extraloan';

export type FinancingCategory =
  | 'cash'
  | 'car'
  | 'mortgage'
  | 'business_working'
  | 'business_investment'
  | 'investment'
  | 'consolidation'
  | 'leasing_car'
  | 'leasing_machinery'
  | 'overdraft_personal'
  | 'overdraft_business'
  | 'short_term'
  | 'non_bank';

export type InstallmentType = 'equal' | 'decreasing';

export type CollateralType =
  | 'none'
  | 'savings_pledge'
  | 'portfolio_pledge'
  | 'vehicle'
  | 'real_estate'
  | 'business_plot';

export type GuarantorOptionId =
  | 'none'
  | 'mama_guarantor'
  | 'mama_coborrower'
  | 'tata_guarantor'
  | 'tata_coborrower'
  | 'partner_coborrower'
  | 'business_partner';

export type CollectionStage =
  | 'none'
  | 'reminder'
  | 'payment_demand'
  | 'windykacja'
  | 'bailiff'
  | 'insolvent';

export interface LoanProduct {
  id: BankLoanProductId;
  name: string;
  lender: string;
  description: string;
  minAmount: number;
  maxAmount: number;
  apr: number; // RRSO %
  termOptions: number[]; // months
  minCreditScore: number;
  requiresFullTimeJob: boolean;
  riskNote: string;
}

export interface BankLoan {
  id: string;
  productId: BankLoanProductId;
  name: string;
  lender: string;
  principal: number;
  apr: number;
  monthlyInstallment: number;
  totalMonths: number;
  remainingMonths: number;
  remainingBalance: number;
  startDate: string;
  nextDueDate: string;
  missedPayments: number;
  penaltyAccrued: number;
  status: 'active' | 'overdue' | 'collection' | 'paid';
  bankId?: BankInstitutionId;
  financingCategory?: FinancingCategory;
  scope?: 'personal' | 'business';
  installmentType?: InstallmentType;
  commissionFee?: number;
  downPaymentAmount?: number;
  collateralType?: CollateralType;
  collateralAssetId?: string;
  collateralLabel?: string;
  collateralValue?: number;
  coBorrowerName?: string;
  guarantorName?: string;
  guarantorRole?: GuarantorOptionId;
  negotiatedDiscountPct?: number;
  baseApr?: number;
  paidInstallmentsCount?: number;
  totalInterestPaid?: number;
  earlyRepaymentCount?: number;
  refinancedFromLoanIds?: string[];
  collectionStage?: CollectionStage;
  paymentDemandDate?: string;
  isNonBank?: boolean;
}

export interface OverdraftFacility {
  active: boolean;
  bankId: BankInstitutionId;
  bankName: string;
  limitPln: number;
  usedPln: number;
  apr: number;
  accruedInterestPln: number;
  grantedDate: string | null;
  lastInterestBilledMonth?: string | null;
  missedInterestCount: number;
  status: 'inactive' | 'active' | 'frozen' | 'collection';
}

export interface LeasingContract {
  id: string;
  kind: 'car' | 'machinery';
  bankId: BankInstitutionId;
  lessorName: string;
  assetName: string;
  machineryId?: string;
  scope: 'personal' | 'business';
  assetValuePln: number;
  downPaymentPln: number;
  financedAmountPln: number;
  monthlyPaymentPln: number;
  buyoutPricePln: number;
  apr: number;
  totalMonths: number;
  remainingMonths: number;
  remainingDebtPln: number;
  startDate: string;
  nextDueDate: string;
  missedPayments: number;
  penaltyAccrued: number;
  status: 'active' | 'overdue' | 'collection' | 'bought_out' | 'repossessed';
  dailyRevenueBoostPln?: number;
  dailyCostReductionPct?: number;
}

export type BikEventType =
  | 'on_time_payment'
  | 'early_payoff'
  | 'late_payment'
  | 'payment_demand'
  | 'collection'
  | 'bailiff'
  | 'inquiry_approved'
  | 'inquiry_rejected'
  | 'refinance'
  | 'insolvency'
  | 'overdraft'
  | 'other';

export interface BikHistoryEntry {
  id: string;
  date: string;
  eventType: BikEventType;
  title: string;
  detail: string;
  delta0to100: number;
  scoreAfter0to100: number;
  loanId?: string;
}

export interface CreditApplicationRecord {
  id: string;
  date: string;
  bankId: BankInstitutionId;
  bankName: string;
  productId: string;
  productName: string;
  financingCategory: FinancingCategory;
  scope: 'personal' | 'business';
  requestedAmount: number;
  downPaymentPln: number;
  termMonths: number;
  offeredApr: number;
  approved: boolean;
  reasons: string[];
  bikScoreAtDecision: number;
  dtiAtDecisionPct: number;
  coBorrowerOrGuarantor?: string;
  collateralLabel?: string;
}

export interface LoanRepaymentHistoryEntry {
  id: string;
  date: string;
  loanId: string;
  loanName: string;
  lender: string;
  kind:
    | 'scheduled'
    | 'manual'
    | 'early_partial'
    | 'early_full'
    | 'consolidated'
    | 'refinanced'
    | 'garnished'
    | 'missed';
  amountPln: number;
  principalPartPln: number;
  interestPartPln: number;
  penaltyPartPln: number;
  remainingAfterPln: number;
}

export interface CollectionDemandNotice {
  id: string;
  date: string;
  loanId: string;
  loanName: string;
  lender: string;
  stage: 'payment_demand' | 'termination' | 'windykacja' | 'bailiff' | 'insolvency';
  amountDemandedPln: number;
  dueByDate: string;
  message: string;
  resolved: boolean;
}

export interface InsolvencyState {
  isInsolvent: boolean;
  declaredDate: string | null;
  rehabilitationUntilDate: string | null;
  writtenOffDebtTotalPln: number;
  garnishedTotalPln: number;
  seizedAssetsLog: string[];
  insolvencyCount: number;
}

export interface AprNegotiationRecord {
  discountPct: number;
  attempts: number;
  lastDate: string;
  locked: boolean;
  note: string;
}

export interface BankingSystemState {
  bikScore: number; // 0-100
  bikHistory: BikHistoryEntry[];
  creditApplications: CreditApplicationRecord[];
  repaymentHistory: LoanRepaymentHistoryEntry[];
  collectionNotices: CollectionDemandNotice[];
  personalOverdraft: OverdraftFacility;
  businessOverdraft: OverdraftFacility;
  leasingContracts: LeasingContract[];
  insolvency: InsolvencyState;
  negotiationCache: Record<string, AprNegotiationRecord>;
}

export type CarLoanApplicationStatus =
  | 'pending'
  | 'approved'
  | 'rejected'
  | 'completed'
  | 'cancelled';

export interface CarLoanCreditSnapshot {
  creditScore: number;
  hasLegalJob: boolean;
  jobTitle?: string | null;
  activeBankLoansCount: number;
  hasOverdueOrCollection: boolean;
  legalStatus: LegalStatus;
  bankAccountBlocked: boolean;
}

export interface CarLoanApplication {
  id: string;
  dealershipId: string;
  brand: string;
  modelId: string;
  modelName: string;
  carPrice: number;
  submittedDate: string;
  waitDays: number; // 1..7 (max 7 days)
  decisionDate: string;
  status: CarLoanApplicationStatus;
  approvedApr?: number;
  decisionDateActual?: string;
  decisionReasons?: string[];
  creditSnapshot?: CarLoanCreditSnapshot;
  parkSpot?: LiveVehiclePosition;
}

export type PendingVehicleOrderStatus =
  | 'in_production'
  | 'ready_for_pickup'
  | 'delivered'
  | 'cancelled';

export interface PendingVehicleOrder {
  id: string;
  dealershipId: string;
  brand: string;
  modelId: string;
  modelName: string;
  orderedDate: string;
  leadTimeDays: number; // 7..180 days (1 week to 6 months)
  deliveryDate: string;
  status: PendingVehicleOrderStatus;
  paymentMode: 'bank' | 'cash' | 'mixed_card_cash' | 'salon_finance' | 'leasing';
  totalPricePln: number;
  amountPaidPln: number;
  financedPrincipalPln?: number;
  loanTermMonths?: number;
  monthlyPaymentPln?: number;
  linkedLoanId?: string;
  linkedLeasingId?: string;
  draft: import('./cars').SavedModelDraftConfig;
  configOverride?: import('./cars').CarConfiguration;
  parkSpot?: LiveVehiclePosition;
  deliveredDate?: string;
  deliveredCarId?: string;
}

export type SmugglingBaronId = 'el_toro' | 'korsarz' | 'waz' | 'szejk';

export type SmugglingCarTier = 'small' | 'medium' | 'van';

export interface SmugglingChatMessage {
  id: string;
  sender: 'stranger' | 'baron' | 'player' | 'system';
  text: string;
  date: string;
  offeredAmount?: number;
}

export interface SmugglingOffer {
  id: string;
  baronId: SmugglingBaronId;
  baronAlias: string;
  country: string;
  routeLabel: string;
  distanceKm: number;
  cargoLabel: string;
  cargoKg: number;
  requiredTier: SmugglingCarTier;
  initialOfferPln: number;
  currentOfferPln: number;
  maxWillingPln: number;
  negotiationRounds: number;
  status: 'unread' | 'negotiating' | 'agreed' | 'in_progress' | 'rejected' | 'completed' | 'busted';
  createdDate: string;
  messages: SmugglingChatMessage[];
}

export interface SmugglingRouteLogEntry {
  stage: number;
  title: string;
  detail: string;
  tone: 'info' | 'positive' | 'warning' | 'danger';
}

export interface SmugglingActiveRun {
  offerId: string;
  baronId: SmugglingBaronId;
  baronAlias: string;
  country: string;
  routeLabel: string;
  cargoLabel: string;
  cargoKg: number;
  agreedPayoutPln: number;
  carId: string;
  carLabel: string;
  carTier: SmugglingCarTier;
  stage: 1 | 2 | 3 | 4;
  detectionRiskPct: number;
  stressDeltaTotal: number;
  log: SmugglingRouteLogEntry[];
  resolvedOutcome: 'success' | 'busted' | null;
  resolvedSummary?: string;
}

export interface SmugglingState {
  offers: SmugglingOffer[];
  blockedBaronIds: SmugglingBaronId[];
  completedRunsCount: number;
  caughtRunsCount: number;
  totalCashEarned: number;
  activeRun: SmugglingActiveRun | null;
  firstOfferEligibleDate?: string;
}

export interface ImpoundedCarRecord {
  id: string;
  car: import('./cars').OwnedCar;
  impoundedDate: string;
  reason: string;
  releaseFee: number;
}

export type StreetSubstanceId = 'cannabis' | 'white_powder';

export type SubstanceUseHidingPlace =
  | 'apartment'
  | 'wc_toilet'
  | 'zabka_alley'
  | 'parked_car'
  | 'far_from_road'
  | 'open_street';

export interface StreetSubstanceInventory {
  cannabisGrams: number;
  whitePowderGrams: number;
}

export interface StreetSubstanceState {
  backpack: StreetSubstanceInventory;
  underBedStash: StreetSubstanceInventory;
  cannabisPhaseMinutesLeft: number;
  cannabisEuphoriaActive: boolean;
  cannabisSessionGrams?: number;
  cannabisLastDoseMinutesAgo?: number;
  powderPhaseMinutesLeft: number;
  powderOverdoseActive: boolean;
  powderComedownMinutesLeft: number;
  powderRecentSessionGrams: number;
  powderLastDoseMinutesAgo: number;
  firstPowderUseDate: string | null;
  monthsSinceFirstPowderUse: number;
  powderTotalGramsUsed: number;
  powderUsageMonthsCount: number;
  powderTolerance: number; // 0..100
  lastPowderUseDate: string | null;
  abstinenceDays: number;
  sceneryGrayscalePct: number; // 0..65
  sceneryContrastPct: number; // 84..145
  scenerySaturatePct: number; // 45..155
  wokeUpGroggyAndSad: boolean;
  wokeUpGroggyDate: string | null;
  alleyDealsCount: number;
  lastAlleyDealDate: string | null;
}

export type AssetCategory = 'ETF' | 'Obligacje' | 'Akcje' | 'Krypto';

export interface PricePoint {
  date: string;
  price: number;
}

export interface MarketAsset {
  symbol: string;
  name: string;
  category: AssetCategory;
  description: string;
  currentPrice: number;
  previousPrice: number;
  dailyVolatility: number; // e.g., 0.008 for ETF, 0.045 for crypto
  annualDrift: number; // e.g., 0.08 = +8%/yr
  juniorAllowed: boolean; // allowed before 18
  history: PricePoint[];
}

export interface PortfolioHolding {
  symbol: string;
  quantity: number;
  avgCost: number;
}

export interface JobOffer {
  id: string;
  title: string;
  employer: string;
  category: 'dorywcza' | 'etat';
  minAge: number;
  minKnowledge: number;
  minCreditScore?: number;
  grossMonthly: number;
  energyCost: number;
  stressGain: number;
  knowledgeGain: number;
  shiftStartMinutes: number; // minutes from 00:00 (e.g., 480 = 08:00)
  shiftHours: number; // duration of a single shift in hours (e.g., 8)
  workDays: number[]; // JS getUTCDay() 0=Sun..6=Sat
  workDaysLabel: string; // e.g. 'Pn–Pt', 'Pn–Sob', 'Sob–Nd'
  description: string;
  /** Optional minimum education tier (0=Podstawowe, 1=W trakcie szkoły, 2=Zawodowe, 3=Średnie/Matura, 4=Policealne, 5=Wyższe). */
  minEducationRank?: number;
  /** Optional recommended/minimum total work experience in months. */
  minExperienceMonths?: number;
  /** Optional Polish sector label for filtering and hiring relevance. */
  sector?: string;
  /** True when the offer is abroad ("Za granicą" on OLX). */
  isAbroad?: boolean;
  /** Country name in Polish (e.g. 'Niemcy', 'Holandia', 'Norwegia'). */
  country?: string;
  /** Country flag emoji (e.g. '🇩🇪'). */
  countryFlag?: string;
  /** Optional city label displayed on OLX listing. */
  cityLabel?: string;
  /** True when employer permits working on Saturdays and Sundays. */
  allowWeekends?: boolean;
  /** Maximum configurable shift length per day (e.g. 14 for abroad jobs). */
  maxDailyHours?: number;
  /** True when candidate can choose between formal contract ("umowa") and undeclared ("na_czarno"). */
  supportsBlackMarketContract?: boolean;
  /** Net cash multiplier applied when working "na czarno" (e.g. 1.35 = +35% more in hand, no insurance). */
  blackMarketPayMultiplier?: number;
}

export interface OvertimeAgreement {
  jobId: string;
  /** Extra hours per shift agreed with employer: 0 (standard), 2 (10h+), 4 (12h), 6 (14h). */
  extraHoursPerShift: number;
  workSaturday: boolean;
  workSunday: boolean;
  /** Whether extra unlawful hours / weekends are paid "pod stołem" in cash. */
  underTableCash: boolean;
  agreedAtDate: string;
}

export interface WorkShiftOverlayEvent {
  id: string;
  jobId: string;
  jobTitle: string;
  employer: string;
  category: 'dorywcza' | 'etat';
  date: string;
  startMinutes: number;
  endMinutes: number;
  shiftHours: number;
  payNet: number;
  accruedTotalAfterShift: number;
  accruedShiftsCount: number;
  monthEndDate: string;
  monthEndPayoutSent: number;
  wasTired: boolean;
  wasSeverelyTired: boolean;
  restBeforeShift: number;
  restAfterShift: number;
  energyBeforeShift: number;
  anxietyBefore: number;
  anxietyAfter: number;
  anxietyGain: number;
  stressBefore: number;
  stressAfter: number;
  stressGain: number;
  commuteLabel: string;
}

export type CareerEmploymentType =
  | 'etat'
  | 'dorywcza'
  | 'zabka'
  | 'inpost'
  | 'trucking'
  | 'police'
  | 'uber';

export type CareerTerminationStatus =
  | 'active'
  | 'quit'
  | 'switched'
  | 'fired_disciplinary'
  | 'completed';

export interface CareerHistoryEntry {
  id: string;
  jobId: string;
  title: string;
  employer: string;
  employmentType: CareerEmploymentType;
  contractLabel: string;
  startDate: string;
  endDate: string | null;
  status: CareerTerminationStatus;
  terminationModeLabel: string;
  monthsWorked: number;
  shiftsCompleted: number;
  totalEarnedNetPln: number;
  totalEarnedGrossPln: number;
  lastMonthlyNetPln?: number;
  certificateNumber?: string;
  certificateIssuedDate?: string;
  certificateNote?: string;
}

export interface ParentMoneyOffer {
  type:
    | 'loan'
    | 'gift'
    | 'car_showroom'
    | 'car_used'
    | 'family_car_loan'
    | 'help_parents'
    | 'phone_gift'
    | 'moto_gift'
    | 'license_permission';
  amount: number;
  reason: string;
  dueDays: number;
  vehicleId?: string;
  carModelId?: string;
  listingId?: string;
  carLabel?: string;
  phoneId?: string;
  phoneLabel?: string;
  motoModelId?: string;
  motoLabel?: string;
  licenseCategory?: 'AM' | 'A1' | 'A2' | 'B';
  dueDate?: string;
  accepted?: boolean;
  declined?: boolean;
}

export interface ChatMessage {
  id: string;
  role: 'player' | 'parent';
  senderName: string;
  text: string;
  date: string;
  offer?: ParentMoneyOffer;
}

export interface LifeEventItem {
  id: string;
  date: string;
  title: string;
  description: string;
  tone: 'positive' | 'neutral' | 'warning' | 'negative';
  amount?: number;
}

export interface TimeSummary {
  fromDate: string;
  toDate: string;
  daysAdvanced: number;
  reasonLabel: string;
  netCashChange: number;
  highlights: string[];
}

export type StartingProfileId = 'custom' | 'saver' | 'allowance' | 'tech';

export type EducationBackgroundId =
  | 'podstawowe'
  | 'zawodowa'
  | 'technikum'
  | 'liceum'
  | 'studia_lic'
  | 'studia_mgr';

export type FamilyRelationId =
  | 'brak_kontaktu'
  | 'toksyczne'
  | 'chlodne'
  | 'normalne'
  | 'bliskie'
  | 'wzorowe';

export type ParentsWealthId =
  | 'zaden'
  | 'niski'
  | 'sredni'
  | 'wysoki'
  | 'bardzo_wysoki'
  | 'milionerzy';

export type FriendsRelationId =
  | 'brak'
  | 'zazdrosni'
  | 'obojetni'
  | 'wspierajacy'
  | 'pelni_podziwu';

export type SecondarySchoolTrackId = 'zawodowka' | 'technikum' | 'liceum';

export type SecondarySchoolFocusArea =
  | 'auto_tech'
  | 'it'
  | 'finance'
  | 'trade'
  | 'gastro'
  | 'medical'
  | 'humanities'
  | 'sport'
  | 'logistics'
  | 'construction';

export interface SecondarySchoolProgramSpec {
  id: string;
  track: SecondarySchoolTrackId;
  trackLabel: string;
  name: string;
  shortName: string;
  durationYears: 3 | 4 | 5;
  subtitle: string;
  keySubjects: string[];
  knowledgeBonus: number;
  salaryBonusPct: number;
  bikBonus: number;
  focusArea: SecondarySchoolFocusArea;
  graduationTitle: string;
}

export interface ParentsVehicleSpec {
  id: string;
  vehicleId?: string;
  hasCar: boolean;
  brand: string;
  modelName: string;
  year: number;
  carClass: 'hatchback' | 'sedan' | 'coupe' | 'suv' | 'supercar' | 'boxy_suv';
  paintHex: string;
  paintName: string;
  estimatedValuePln: number;
  label: string;
  note: string;
  plateNumber?: string;
  engineLabel?: string;
  displacementCc?: number;
  hp?: number;
  fuelType?: string;
  gearbox?: string;
  drive?: 'FWD' | 'RWD' | 'AWD';
  mileageKm?: number;
  fuelPct?: number;
  techPct?: number;
  photoUrl?: string;
  catalogSource?: 'showroom' | 'used';
  catalogModelId?: string;
  keyProfile?: import('./carKeys').CarKeyProfile;
  isLoanedToPlayer?: boolean;
  vehicleStatus?: 'active' | 'skradziony';
  stolenDate?: string;
  stolenLocation?: string;
  hasAlarm?: boolean;
  hasImmobilizer?: boolean;
  primaryOwnerRole?: 'Mama' | 'Tata' | 'Rodzice' | 'mama' | 'tata';
  trunkItems?: BackpackItemStack[];
  engineSpec?: string;
  powerHp?: number;
  transmission?: string;
  drivetrain?: string;
  colorName?: string;
}

export type FamilyResidenceZone =
  | 'centrum'
  | 'miasto'
  | 'przedmiescia'
  | 'obrzeza'
  | 'wies';

export type FamilyWealthTier =
  | 'biedna'
  | 'przecietna'
  | 'dobra'
  | 'zamozna'
  | 'zadluzona'
  | 'bardzo_bogata';

export type Rect = { x: number; y: number; w: number; h: number };

export type ParentEmploymentStatus =
  | 'company'
  | 'unemployed'
  | 'casual'
  | 'business_owner';

export interface ParentBusinessSpec {
  id: string;
  ownerRole: 'Mama' | 'Tata' | 'mama' | 'tata';
  ownerName: string;
  name: string;
  industry: string;
  industryLabel?: string;
  industryCategory?:
    | 'handel'
    | 'gastronomia'
    | 'warsztat'
    | 'uslugi'
    | 'it_biuro'
    | 'transport'
    | 'budownictwo'
    | 'produkcja';
  icon: string;
  buildingId: string;
  buildingLabel: string;
  district: string;
  address: string;
  rect: { x: number; y: number; w: number; h: number };
  walkPoint: { x: number; y: number };
  curbPoint?: { x: number; y: number };
  revenueMonthlyPln?: number;
  costsMonthlyPln?: number;
  ownerIncomeMonthlyPln?: number;
  monthlyRevenuePln?: number;
  monthlyCostsPln?: number;
  ownerMonthlyIncomePln?: number;
  employeesCount: number;
  roofHex?: string;
  accentHex?: string;
}

export interface ParentProfileSpec {
  role: 'Mama' | 'Tata' | 'mama' | 'tata';
  firstName: string;
  lastName: string;
  fullName: string;
  age: number;
  profession: string;
  occupation?: string;
  employmentStatus: ParentEmploymentStatus;
  employerName: string;
  employerOrCompanyName?: string;
  monthlySalaryNet: number;
  monthlySalaryPln?: number;
  savingsPln?: number;
  loanDebtPln?: number;
  monthlyExpensesPln?: number;
  businessId?: string | null;
  workStartMinutes?: number;
  workEndMinutes?: number;
  workDays?: number[];
}

export interface FamilyPropertySpec {
  zone: FamilyResidenceZone;
  zoneLabel?: string;
  buildingId: string;
  propertyId?: PropertyId | null;
  propertyType?: string;
  propertyTypeLabel?: string;
  address: string;
  district: string;
  areaSqm: number;
  roomsCount: number;
  conditionLabel: string;
  conditionPct: number;
  valuePln?: number;
  marketValuePln?: number;
  hasMortgage: boolean;
  mortgageRemainingPln: number;
  monthlyMortgagePln: number;
  monthlyUpkeepPln?: number;
  monthlyMaintenancePln?: number;
  isRented?: boolean;
  monthlyRentPln?: number;
}

export interface FamilyProfileState {
  seed?: number;
  surname: string;
  wealthTier: FamilyWealthTier;
  wealthTierLabel?: string;
  mappedParentsWealth?: ParentsWealthId;
  legacyWealthId: ParentsWealthId;
  residenceZone: FamilyResidenceZone;
  residence: FamilyPropertySpec;
  mother?: ParentProfileSpec;
  father?: ParentProfileSpec;
  mama: ParentProfileSpec;
  tata: ParentProfileSpec;
  siblings?: FamilySiblingSpec[];
  businesses: ParentBusinessSpec[];
  familySavingsPln?: number;
  familyDebtPln?: number;
  monthlyExpensesPln?: number;
  monthlyNetIncomePln?: number;
  householdSavingsPln: number;
  householdDebtPln: number;
  totalMonthlyIncomePln: number;
  totalMonthlyExpensesPln: number;
}

export type FamilySiblingGender = 'siostra' | 'brat';

export interface FamilySiblingSpec {
  id: string;
  gender: FamilySiblingGender;
  relationLabel: 'Siostra' | 'Brat';
  firstName: string;
  lastName: string;
  age: number;
  occupation: string;
  hasDrivingLicense: boolean;
  relationshipWarmth: number;
}

export type SchoolPeerGender = 'female' | 'male';
export type SchoolPeerRelationKind = 'acquaintance' | 'friend' | 'close_friend' | 'dating' | 'ex';

export interface SchoolSocialPeer {
  id: string;
  name: string;
  gender: SchoolPeerGender;
  age: number;
  classLabel: string;
  personality: string;
  hobby: string;
  avatarColorHex: string;
  hairColorHex: string;
  shirtColorHex: string;
  relation: SchoolPeerRelationKind;
  closeness: number;
  romance: number;
  metDate: string;
  lastInteractedDate?: string;
  lastDialogue?: string;
  datesCount: number;
}

export interface SchoolSocialState {
  peers: SchoolSocialPeer[];
  activePartnerId: string | null;
  lastMeetDate?: string;
}

export type PoliceTheftKind =
  | 'whole_vehicle'
  | 'cash_stash'
  | 'trunk_items'
  | 'cash_and_items'
  | 'caly_pojazd'
  | 'gotowka_ze_schowka'
  | 'przedmioty_z_bagaznika'
  | 'zawartosc_i_gotowka';
export type PoliceTheftReportStatus =
  | 'przyjete'
  | 'w_toku'
  | 'nieodnaleziono'
  | 'odnaleziono';

export interface PoliceTheftReport {
  id: string;
  caseNumber: string;
  reportChannel: 'komisariat' | 'telefon_mobywatel';
  filedDate: string;
  filedTimeMinutes: number;
  theftKind: PoliceTheftKind;
  vehicleId?: string;
  brand: string;
  modelName: string;
  plateNumber: string;
  colorName: string;
  incidentLocation: string;
  incidentTimeLabel: string;
  stolenDescription: string;
  stolenCashPln: number;
  stolenVehicleValuePln: number;
  stolenItemsCount: number;
  status: PoliceTheftReportStatus;
  statusNote: string;
  lastUpdatedDate: string;
  expectedResolveDate: string;
  recoveryChance: number;
  recoveredProcessed?: boolean;
}

export type PoliceDrugSubstanceCode =
  | 'AMP'
  | 'MET'
  | 'THC'
  | 'COC'
  | 'OPI'
  | 'BZO'
  | 'KET'
  | 'MTD';
export type PoliceDrugStripOutcome = 'POS' | 'NEG' | 'INVALID';

export interface PoliceRadarPhoto {
  id: string;
  photoIndex: 1 | 2;
  measuredSpeedKmh: number;
  limitKmh: number;
  dateStr: string;
  timeStr: string;
  plateNumber: string;
  carLabel: string;
  carColor: string;
  locationLabel: string;
  unreadable: boolean;
  unreadableReason?: string;
}

export interface PoliceRadarEvidence {
  measuredSpeedKmh: number;
  limitKmh: number;
  overSpeedKmh: number;
  photos: PoliceRadarPhoto[];
  contested: boolean;
  contestAccepted?: boolean;
  contestNote?: string;
}

export interface PoliceBreathTestRecord {
  measurementNumber: 1 | 2;
  promile: number;
  formatted: string;
  led: 'green' | 'red';
  statusLabel: string;
  timeLabel: string;
  refused?: boolean;
  takenToStation?: boolean;
}

export interface PoliceDrugTestRecord {
  timeLabel: string;
  results: Record<PoliceDrugSubstanceCode, PoliceDrugStripOutcome>;
  overallOutcome: PoliceDrugStripOutcome;
  notes: string[];
}

export interface IssuedMandatDocument {
  id: string;
  offenseKey: string;
  series: string;
  number: string;
  issuedDate: string;
  issuedTime: string;
  playerName: string;
  pesel: string;
  address: string;
  vehicleData: string;
  vehicleBrandModel: string;
  plateNumber: string;
  offenseDescription: string;
  location: string;
  amountPln: number;
  amountWords: string;
  penaltyPoints: number;
  paymentType: 'kredytowany' | 'gotówkowy';
  paymentInfo: string;
  officerName: string;
  officerRank: string;
  officerBadge: string;
  status: 'PRZYJĘTY';
  savedToDocuments: boolean;
  linkedFineId?: string;
}

export interface PoliceControlHistoryEntry {
  id: string;
  offenseKey: string;
  date: string;
  timeLabel: string;
  locationLabel: string;
  officerName: string;
  carLabel: string;
  plateNumber: string;
  reason: string;
  radar?: PoliceRadarEvidence;
  breathTests: PoliceBreathTestRecord[];
  drugTest?: PoliceDrugTestRecord;
  mandatId?: string;
  additionalMandatIds?: string[];
  courtCaseId?: string;
  totalFinePln?: number;
  totalPoints?: number;
  registrationDetained?: boolean;
  licenseSeized?: boolean;
  vehicleImpounded?: boolean;
  drivingProhibited?: boolean;
  techCheckFailed?: boolean;
  resolution:
    | 'warning'
    | 'mandat_accepted'
    | 'mandat_refused_court'
    | 'arrest_station'
    | 'bribe'
    | 'escape';
  summaryText: string;
}

export interface PoliceStationInterventionLog {
  id: string;
  date: string;
  timeLabel: string;
  roomId: 'reception' | 'waiting_room' | 'interrogation' | 'commander_office' | 'officers_office';
  category:
    | 'weryfikacja'
    | 'dokumentacja'
    | 'przesluchanie'
    | 'adwokat'
    | 'decyzja'
    | 'zatrzymanie'
    | 'dowodzenie';
  title: string;
  details: string;
  officerName: string;
}

export interface PoliceStationDetentionSession {
  id: string;
  startedDate: string;
  startedTime: string;
  reason: string;
  arrestingOfficer: string;
  carLabel?: string;
  plateNumber?: string;
  identityVerified: boolean;
  documentationDrafted: boolean;
  interrogated: boolean;
  interrogationStatement?: string;
  lawyerContacted: boolean;
  lawyerName?: string;
  breathReadingLabel?: string;
  drugSummaryLabel?: string;
  decision?: 'released_warning' | 'released_bail' | 'released_mandat' | 'detained_custody';
  resolved: boolean;
}

export type PoliceRankId =
  | 'brak'
  | 'posterunkowy'
  | 'sierzant'
  | 'aspirant'
  | 'komisarz'
  | 'przelozony_komendy';

export interface PoliceCareerState {
  enrolled: boolean;
  rankId: PoliceRankId;
  rankLabel: string;
  badgeNumber: string;
  xp: number;
  isCommander: boolean;
  joinedDate?: string;
  shiftsCompleted: number;
}

export type PoliceOfficerDutyStatus =
  | 'na_patrolu'
  | 'interwencja'
  | 'kontrola_drogowa'
  | 'zatrzymanie'
  | 'na_komendzie'
  | 'przerwa';

export interface PoliceOfficerUnit {
  id: string;
  fullName: string;
  rankLabel: string;
  badgeNumber: string;
  callsign: string;
  unitType: 'WRD' | 'Patrol' | 'Kryminalny' | 'Dyżurny';
  dutyStatus: PoliceOfficerDutyStatus;
  zoneLabel: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  assignedTaskId?: string | null;
  activeIncidentLabel?: string;
  stopsToday: number;
  arrestsToday: number;
}

export interface PoliceDispatchTask {
  id: string;
  title: string;
  zoneLabel: string;
  targetX: number;
  targetY: number;
  assignedOfficerId: string;
  priority: 'niski' | 'sredni' | 'wysoki';
  status: 'oczekuje' | 'w_trakcie' | 'zakonczone';
  progressPct: number;
  createdTimeLabel: string;
}

export interface PoliceOfficerReport {
  id: string;
  officerName: string;
  callsign: string;
  date: string;
  timeLabel: string;
  title: string;
  summary: string;
  fineAmountPln?: number;
  status: 'oczekuje' | 'zatwierdzony' | 'odrzucony';
}

export interface PoliceComplaintRecord {
  id: string;
  citizenName: string;
  officerName: string;
  date: string;
  reason: string;
  severity: 'niska' | 'srednia' | 'wysoka';
  status: 'nowa' | 'wyjasniona' | 'upomnienie' | 'odrzucona';
  commanderNote?: string;
}

export interface PoliceBriefingEntry {
  id: string;
  date: string;
  timeLabel: string;
  commanderName: string;
  focusLabel: string;
  notes: string;
}

export interface PoliceCommanderState {
  officers: PoliceOfficerUnit[];
  tasks: PoliceDispatchTask[];
  reports: PoliceOfficerReport[];
  complaints: PoliceComplaintRecord[];
  briefings: PoliceBriefingEntry[];
  stats: {
    stopsCount: number;
    ticketsIssued: number;
    arrestsCount: number;
    complaintsResolved: number;
    reportsApproved: number;
  };
}

export interface PoliceSystemState {
  controlHistory: PoliceControlHistoryEntry[];
  issuedMandaty: IssuedMandatDocument[];
  stationLogs: PoliceStationInterventionLog[];
  activeDetentionSession: PoliceStationDetentionSession | null;
  career: PoliceCareerState;
  commander: PoliceCommanderState;
}

export type TheftInsurerId = 'pzu_autoprotect' | 'warta_kradziez' | 'allianz_mobilnosc' | 'link4_safedrive';
export type TheftPolicyDurationMonths = 1 | 6 | 12;

export interface VehicleTheftPolicy {
  id: string;
  policyNumber: string;
  vehicleId: string;
  vehicleLabel: string;
  vehicleKind: 'car' | 'moto' | 'quad' | 'truck';
  plateNumber: string;
  insurerId: TheftInsurerId;
  insurerName: string;
  durationMonths: TheftPolicyDurationMonths;
  premiumPaidPln: number;
  coverageLimitPln: number;
  deductiblePct: number;
  deductiblePln: number;
  coversContents: boolean;
  contentsCoverageLimitPln: number;
  exclusions: string[];
  startDate: string;
  endDate: string;
  status: 'active' | 'expired' | 'cancelled' | 'claimed';
  cancelledDate?: string;
}

export type VehicleTheftClaimStatus =
  | 'zlozone'
  | 'weryfikacja'
  | 'wyplacone'
  | 'odmowa';

export interface VehicleTheftClaim {
  id: string;
  claimNumber: string;
  policyId: string;
  policyNumber: string;
  insurerName: string;
  vehicleId: string;
  vehicleLabel: string;
  theftKind: PoliceTheftKind;
  policeCaseNumber?: string;
  submittedDate: string;
  resolveDate: string;
  claimedAmountPln: number;
  deductibleAppliedPln: number;
  approvedPayoutPln: number;
  status: VehicleTheftClaimStatus;
  decisionReason: string;
  wasUnlockedAtTheft?: boolean;
  vehicleRecovered?: boolean;
  paidDate?: string;
}

export interface ParentCarPromiseState {
  offered: boolean;
  status: 'none' | 'active' | 'fulfilled' | 'missed';
  speaker: 'Mama' | 'Tata';
  speechText: string;
  offeredDate: string | null;
  requiredGrades: number;
  requiredKnowledge: number;
  promisedTierLabel: string;
  rewardMode: 'used' | 'showroom';
  rewardModelId: string;
  rewardEstimatedPln: number;
  fulfilledDate?: string | null;
  deliveredCarLabel?: string | null;
  noticePending?: boolean;
}

export type PlayerGender = 'male' | 'female';

export type CharacterPresetId =
  | 'kuba_street'
  | 'maja_urban'
  | 'oskar_classic'
  | 'zuzia_vibe'
  | 'natan_sport'
  | 'lena_minimal'
  | 'kacper_prestige'
  | 'wiktoria_studio';

export type CharacterHairStyle =
  | 'short_fade'
  | 'textured_crop'
  | 'curly_top'
  | 'slick_back'
  | 'long_straight'
  | 'wavy_bob'
  | 'high_ponytail'
  | 'layered_waves';

export interface PlayerAppearance {
  presetId: CharacterPresetId;
  gender: PlayerGender;
  skinHex: string;
  hairStyle: CharacterHairStyle;
  hairHex: string;
  eyeHex: string;
}

export type StartSchoolMode = 'later' | 'enroll' | 'graduated' | 'skip';

export interface CharacterStartPreferences {
  education: EducationBackgroundId;
  familyRelation: FamilyRelationId;
  parentsWealth: ParentsWealthId;
  friendsRelation: FriendsRelationId;
  appearance?: PlayerAppearance;
  parentsVehicle?: ParentsVehicleSpec;
  familyProfile?: FamilyProfileState;
  parentsVehicles?: ParentsVehicleSpec[];
  autoDrivingLicenseEnabled?: boolean;
  autoDrivingLicenseCategory?: import('./catalog').DrivingLicenseCategoryCode;
  startSchoolMode?: StartSchoolMode;
  startSchoolProgramId?: string | null;
}

export interface EducationBackgroundOption {
  id: EducationBackgroundId;
  label: string;
  shortLabel: string;
  subtitle: string;
  minAge: number;
  knowledgeBase: number;
  gradesBase: number;
  bikBonus: number;
  salaryBonusPct: number;
  isSchoolInProgressAt17: boolean;
}

export interface FamilyRelationOption {
  id: FamilyRelationId;
  label: string;
  shortLabel: string;
  subtitle: string;
  trustBase: number;
  stressDelta: number;
  happinessDelta: number;
  allowanceMult: number;
  loanLimitMult: number;
  allowsParentSupport: boolean;
}

export interface ParentsWealthOption {
  id: ParentsWealthId;
  label: string;
  shortLabel: string;
  subtitle: string;
  startingCashBase: number;
  allowanceBase: number;
  maxFamilyLoanBase: number;
}

export interface FriendsRelationOption {
  id: FriendsRelationId;
  label: string;
  shortLabel: string;
  subtitle: string;
  hangoutHappinessMult: number;
  hangoutStressDelta: number;
  blikAllowed: boolean;
  initialFollowers: number;
  happinessDelta: number;
}

export interface StartingProfile {
  id: StartingProfileId;
  name: string;
  subtitle: string;
  startingCash: number;
  baseAllowance: number;
  startingKnowledge: number;
  startingTrust: number;
  startingGrades: number;
}

export interface PhoneCallRecord {
  id: string;
  contactId: string;
  contactName: string;
  phoneNumber: string;
  role: 'parent' | 'olx_seller' | 'dealer' | 'bank_advisor' | 'emergency_112' | 'random_number' | 'school_friend' | 'rental_agency' | 'dating_contact';
  date: string;
  summary: string;
  listingId?: string;
  rentalContractId?: string;
  isIncoming?: boolean;
}

export interface AiThreadMessage {
  id: string;
  sender: 'player' | 'ai';
  senderName: string;
  text: string;
  date: string;
  negotiatedPrice?: number;
  actionBillContractId?: string;
}

export interface AiContactThread {
  id: string;
  contactName: string;
  phoneNumber: string;
  role: 'olx_seller' | 'dealer' | 'bank_advisor' | 'emergency_112' | 'random_number' | 'school_friend' | 'rental_agency' | 'dating_contact';
  listingId?: string;
  rentalContractId?: string;
  unread?: boolean;
  messages: AiThreadMessage[];
}

export interface GalleryPhoto {
  id: string;
  title: string;
  date: string;
  scenery: string;
  dataUrl: string;
  isSportsCar?: boolean;
  usedFlash?: boolean;
  cameraModel?: string;
  photoRating?: number; // 1..5 stars
  spotterRewardPln?: number;
  carLabel?: string;
  carHp?: number;
  mediaType?: 'photo' | 'video';
  videoDataUrl?: string;
  durationSec?: number;
  speedKmh?: number;
  carAngleLabel?: string;
  locationLabel?: string;
  isDrivingCapture?: boolean;
}

export interface PhoneNote {
  id: string;
  title: string;
  content: string;
  updatedDate: string;
}

export type PhoneChargeSource = 'dom' | 'budynek' | 'auto' | 'brak';

export interface OwnedPhoneRecord {
  phoneId: string;
  colorId: import('./phones').PhoneColorId;
  insuranceTier: import('./phones').PhoneInsuranceTier;
  batteryHealthPct: number; // 50-100
  maxChargeCapPct: number; // 100 while health >= 80; 72-85 when degraded
  screenBurnIn: boolean;
  screenBurnInSeverity: number; // 0-100
  usageMinutes: number;
  carChargeMinutes: number;
  zeroDrainCount: number;
  purchaseDate: string;
  purchasePricePaid: number;
  standardClaimRejectedBattery?: boolean;
  standardClaimRejectedScreen?: boolean;
  lastClaimRejectionReason?: string | null;
}
export type PlayerLocationZone = 'dom' | 'budynek' | 'zewnatrz' | 'auto' | 'wiezienie';

export interface PlayerLocationState {
  zone: PlayerLocationZone;
  label?: string;
  x: number;
  y: number;
}

export type InstagramMotifId =
  | 'fast_cars'
  | 'cash'
  | 'luxury'
  | 'gambling_trading'
  | 'nightlife'
  | 'masked_dark'
  | 'fitness_chill';

export type InstagramDetailId =
  | 'luxury_interior'
  | 'speed_200'
  | 'visible_plates'
  | 'night_drift_spot'
  | 'luxury_ebike'
  | 'cash_wads'
  | 'cash_bag'
  | 'balance_screen'
  | 'designer_shopping'
  | 'club_party'
  | 'masked_balaclava'
  | 'gym_physique';

export type InstagramFaceVisibility = 'face_visible' | 'face_hidden';
export type InstagramTimeOfDay = 'day' | 'night';
export type InstagramPostSource = 'external_upload' | 'game_gallery' | 'game_snapshot';

export interface InstagramComment {
  id: string;
  authorHandle: string;
  authorLabel: string;
  text: string;
  tone: 'hype' | 'suspicious' | 'police_warning' | 'envy';
  likes: number;
}

export interface InstagramPost {
  id: string;
  imageDataUrl: string;
  source: InstagramPostSource;
  motifs: InstagramMotifId[];
  details: InstagramDetailId[];
  faceVisibility: InstagramFaceVisibility;
  timeOfDay: InstagramTimeOfDay;
  locationTag: string;
  caption: string;
  hashtags: string[];
  likesCount: number;
  likedByMe: boolean;
  comments: InstagramComment[];
  createdDate: string;
  createdTimeMinutes: number;
  osintRiskDelta: number;
  osintFlagSummary?: string;
}

export interface InstagramState {
  handle: string;
  bio: string;
  avatarMode: 'character' | 'custom';
  customAvatarDataUrl: string | null;
  followersCount: number;
  policeSurveillanceLevel: number; // 0..100
  osintNotes: string[];
  posts: InstagramPost[];
}

export type HappinessStageId =
  | 'depressive'
  | 'sad'
  | 'moderate'
  | 'neutral'
  | 'improved'
  | 'smiling'
  | 'joy'
  | 'fulfilled'
  | 'euphoria'
  | 'excited';

export type StartingHappinessMood =
  | 'random'
  | 'depressive'
  | 'sad'
  | 'moderate'
  | 'neutral'
  | 'improved'
  | 'smiling';

export interface HappinessHistoryEntry {
  id: string;
  date: string;
  delta: number;
  newValue: number;
  stageLabel: string;
  stageEmoji: string;
  reason: string;
  synthetic?: boolean;
}

export interface HappinessNotice {
  id: string;
  delta: number;
  newValue: number;
  stageEmoji: string;
  stageLabel: string;
  reason: string;
  date: string;
  tone: 'positive' | 'negative' | 'synthetic';
}

export interface CasinoBetRecord {
  id: string;
  gameTitle: string;
  stake: number;
  payout: number;
  net: number;
  detail: string;
  date: string;
  timeMinutes: number;
  isWin: boolean;
}

export interface SaveGame {
  slotId: SlotId;
  version: number;
  lastSavedAt: string; // ISO timestamp
  createdAt: string;
  playerName: string;
  profileId: StartingProfileId;
  appearance?: PlayerAppearance;
  startPreferences?: CharacterStartPreferences;
  iban: string;
  pesel: string; // Unikalny, stały 11-cyfrowy numer PESEL przypisany do profilu gracza

  // Calendar & Age
  birthDate: string; // YYYY-MM-DD
  currentDate: string; // YYYY-MM-DD
  currentTimeMinutes: number; // 0-1439 (minutes since 00:00)
  timeSpeed: number; // 1-10 simulation speed multiplier

  // Finances (strictly separated: bankBalance in mBank, cashBalance in header wallet, casinoBalance in Total Casino)
  balance: number; // Mirror of bankBalance for backwards compatibility
  bankBalance: number; // Electronic funds on bank account (mBank)
  cashBalance: number; // Physical cash in player's wallet (top-right header)
  cash?: number;
  driverRobberyHistory?: DriverRobberyCrimeRecord[];
  stolenVehicleRecords?: StolenVehicleCrimeRecord[];
  restrainedCaptives?: RestrainedCaptiveRecord[];
  casinoBalance?: number; // Dedicated Total Casino account balance
  casinoCashWagerRequired?: number; // Remaining cash-deposit turnover target required before bank withdrawal
  casinoCashWagerProgress?: number; // Amount already wagered toward cash-deposit turnover target
  underBedCash?: number; // Physical cash stashed under the bedroom bed at home (max 40 000 PLN)
  tableCash?: number; // Physical cash placed openly on the living room table at home (unlimited)
  atmDailyUsage: AtmDailyUsage; // Daily ATM withdrawal totals (reset at 00:00)
  savingsBalance: number;
  baseAllowance: number;
  housing: 'parents' | 'rent';
  creditScore: number; // BIK 300-850
  transactions: BankTransaction[];

  // Financial & Police Investigation Tracking
  suspiciousBankDepositCount?: number;
  monthlyCashDepositsTotal?: number;
  monthlyCashDepositsMonth?: string;
  bankAccountBlockedUntilDate?: string | null;
  bankAccountBlockReason?: string | null;
  nbpNoDocDepositsRecentCount?: number;
  nbpNoDocDepositsRecentTotal?: number;
  nbpNoDocLastDepositDate?: string | null;
  nbpAmlSuspicionLevel?: number; // 0..100
  militariaPurchaseHistory?: MilitariaPurchaseRecord[];

  // Character stats
  energy: number; // 0-100
  stress: number; // 0-100
  happiness?: number; // 0-100 (Szczęście / Samopoczucie)
  happinessStageLabel?: string;
  startingHappinessMood?: StartingHappinessMood;
  happinessHistory?: HappinessHistoryEntry[];
  lastHappinessNotice?: HappinessNotice | null;
  arousalLevel?: number; // 0-100 (🔥 Podniecony)
  idleDaysCount?: number;
  lastMeaningfulActivityDate?: string;
  instagramFollowerMilestonesClaimed?: number[];
  knowledge: number; // 0-100
  trust: number; // 0-100 (Parents trust)
  grades: number; // 1.0 - 6.0
  inSchool: boolean;
  schoolYear: number; // 0 (przed wyborem po 8. klasie) lub 1..5 (Szkoła średnia)
  schoolTypeId?: 'primary' | 'liceum' | 'technikum' | 'zawodowka_1' | 'zawodowka_2' | 'policealna';
  schoolAttitude?: number; // 0-100 (Nastawienie do szkoły)
  schoolAttendanceDaysLeftInYear?: number; // Pozostałe dni realnej obecności (np. 3 dni)
  schoolHistory?: any[];
  schoolDiplomas?: any[];
  schoolSubjectGrades?: Record<string, number>;
  graduatedHighSchool: boolean;
  hasCompletedPrimarySchool?: boolean;
  schoolEnrollmentPending?: boolean;
  schoolRecruitmentFirstPromptDone?: boolean;
  secondarySchoolTrack?: SecondarySchoolTrackId | null;
  secondarySchoolProgramId?: string | null;
  secondarySchoolProgramName?: string | null;
  secondarySchoolDurationYears?: number;
  schoolActionCountToday: number;
  schoolSchedule?: SchoolDailyScheduleState;
  schoolSocial?: SchoolSocialState;

  // Work
  currentJobId: string | null;
  monthsWorkedTotal: number;
  monthsWorkedCurrentJob: number;
  completedWorkMinigames?: number; // Łącznie ukończonych minigierek w pracy (co 10 = +5% bonusu)
  olxEmploymentContract?: {
    jobId: string;
    employer: string;
    jobTitle: string;
    category: 'etat' | 'dorywcza';
    payoutMethod: 'bank' | 'cash';
    bankAccountIban?: string;
    shiftMode: 'single' | 'two_shift' | 'three_shift' | 'fixed';
    shiftModeLabel: string;
    workStartHour: number;
    workEndHour: number;
    dailyHours: number;
    employerMinHours: number;
    employerWindowLabel: string;
    noticePeriodLabel: string;
    signedAtDate: string;
    signerName: string;
    workPeriodStartDate?: string;
    workPeriodEndDate?: string;
    /** Formal signed contract ('umowa' = insured, 0 zł treatment) vs undeclared cash work ('na_czarno' = higher pay, no health insurance). */
    contractType?: 'umowa' | 'na_czarno';
    isAbroad?: boolean;
    country?: string;
    workWeekends?: boolean;
  } | null;
  workSchedulePeriods?: Record<
    string,
    {
      startDate: string;
      endDate: string;
      startHour?: number;
      endHour?: number;
      updatedAtDate?: string;
    }
  >;
  signedLegalDocuments?: Array<{
    id: string;
    kind: 'employment_etat' | 'vehicle_private_sale' | 'vehicle_installment' | 'vehicle_leasing';
    title: string;
    counterparty: string;
    summary: string;
    amountPln: number;
    signedDate: string;
    signerName: string;
    bankAccountIban?: string;
  }>;
  workCommuteMode?: 'walk' | 'bike';
  lastWorkedShiftDate?: string | null;
  accruedWorkPayNet?: number; // Naliczona wypłata netto za zmiany w bieżącym miesiącu (wysyłana pod koniec miesiąca)
  accruedWorkShiftsCount?: number;
  accruedWorkJobId?: string | null;
  lastSalaryPaidMonth?: string | null; // YYYY-MM ostatniego wypłaconego miesiąca
  anxietyLevel?: number; // 0-100 (🧠 Lęki — rośnie gdy idziesz zmęczony do pracy)
  careerHistory?: CareerHistoryEntry[];
  industryExperience?: Partial<Record<SkillDomainId, number>>;
  interactiveJobs?: import('./interactiveJobs').InteractiveJobsState;
  jobCareer?: Record<string, import('./jobCareerSystem').JobCareerRecord>;
  mord?: import('./mordSystem').MordState;
  bankAml?: import('./bankAmlSystem').BankAmlState;
  adulthoodHousing?: import('./adulthoodHousing').AdulthoodHousingState;
  trucking?: import('./truckingTypes').TruckingState;
  uberDriver?: import('./uberDriverSystem').UberDriverState;
  chauffeur?: import('./chauffeurSystem').ChauffeurState;
  automotivePortals?: import('./automotiveWebPortals').AutomotivePortalsState;
  p2pCarRental?: import('./p2pCarRentalTypes').P2PCarRentalState;
  healthAndWelfare?: import('./healthWelfare').HealthAndWelfareState;

  // Loans & Comprehensive Banking System
  familyLoans: FamilyLoan[];
  bankLoans: BankLoan[];
  banking?: BankingSystemState;
  blikRequests?: BlikRequestRecord[];
  carLoanApplications?: CarLoanApplication[];
  pendingVehicleOrders?: PendingVehicleOrder[];
  usedCarMarket?: import('./usedCarMarketSystem').UsedCarMarketState;
  usedAuctions200?: import('./usedAuction200Engine').UsedAuctions200State;
  autoCopart?: import('./autoCopartEngine').AutoCopartState;
  familyLoansRepaidOnTime: number;

  // Trading
  market: MarketAsset[];
  holdings: Record<string, PortfolioHolding>;
  realizedPnL: number;

  // Casino stats & bet history
  casinoWagered: number;
  casinoWon: number;
  casinoRounds: number;
  casinoHistory?: CasinoBetRecord[];

  // Smartphone & Lifestyle
  activePhoneId: string;
  ownedPhoneIds: string[];
  ownedPhones?: OwnedPhoneRecord[];
  stolenVictimPhones?: StolenVictimPhoneRecord[];
  phoneScale?: import('./phones').PhoneDisplayScale;
  phoneWallpaper?: string;
  installedPhoneApps?: string[];
  phoneBatteryPct?: number; // 0-100 persisted smartphone battery %
  phoneCharging?: boolean; // true while charger is plugged in
  phoneChargeSource?: PhoneChargeSource; // 'dom' | 'budynek' | 'auto' | 'brak'
  playerLocation?: PlayerLocationState;
  carsCatalogVersion?: number;
  ownedCars: import('./cars').OwnedCar[];
  mechanicOrders?: MechanicServiceOrder[];
  ownedBikes?: OwnedBike[];
  selectedBikeId?: string | null;
  isRidingBikeInLive?: boolean;
  olxListings: import('./cars').OlxCarListing[];
  savedModelConfigs?: Record<string, import('./cars').SavedModelDraftConfig>;
  favoriteCarModelIds?: string[];
  comparedCarModelIds?: string[];
  callHistory: PhoneCallRecord[];
  aiThreads: Record<string, AiContactThread>;
  phoneNotes: PhoneNote[];
  galleryPhotos: GalleryPhoto[];

  // Family Messages & Support Tracking
  chatHistory: ChatMessage[];
  familyProfile?: FamilyProfileState;
  parentsVehicle?: ParentsVehicleSpec;
  parentsVehicles?: ParentsVehicleSpec[];
  parentCarPromise?: ParentCarPromiseState;
  lastParentGiftDate?: string;
  lastParentCarGiftDate?: string;
  lastParentPhoneGiftDate?: string;
  lastParentMotoGiftDate?: string;
  parentLicensePermissions?: Array<'AM' | 'A1' | 'A2' | 'B'>;
  lastParentCheckinTrustDate?: string;
  policeTheftReports?: PoliceTheftReport[];
  vehicleTheftPolicies?: VehicleTheftPolicy[];
  vehicleTheftClaims?: VehicleTheftClaim[];
  ledger?: import('./ledger').LedgerEntry[];

  // Illegal Work ("Kradzież na walizkę"), Drug Smuggling & Criminal Record
  hasRelaySuitcasePro?: boolean;
  relaySuitcaseTier?: 'none' | 'budget_old' | 'mid_range' | 'universal_all';
  stolenCarsCount?: number;
  illegalEarningsTotal?: number;
  criminalRecordCount?: number;
  criminalStressExperience?: number;
  jailMonthsServed?: number;
  lastJailReleaseDate?: string | null;
  smuggling?: SmugglingState;
  impoundedCars?: ImpoundedCarRecord[];

  // Dynamic Legal Status (NIEPOSZUKIWANY / PODEJRZANY / POSZUKIWANY / SKAZANY)
  legal: LegalState;
  hasDrivingLicense?: boolean;
  drivingLicenseDate?: string;
  unlicensedStopsCount?: number;
  drivingControlHistory?: DrivingControlLogEntry[];

  // Real Estate (Domy.pl), Out-of-Town Hideouts (Dziuple), Active Vehicle & Live City State
  realEstate: RealEstateState;
  hideout?: HideoutState;
  selectedCarId: string | null;
  parkedVehiclePos: LiveVehiclePosition | null;
  intoxicationLevel: number; // 0-100 (20-54: Wstawiony, 55+: Pijany)

  // Rest / Fatigue, Inventory Backpack & Active Driving Session
  restLevel: number; // 0-100 (⚡ Wypoczęcie; <40 triggers fatigue penalties & microsleep)
  fitnessLevel?: number; // 0-100 (💪 Kondycja / Siła)
  gymMembershipUntilDate?: string | null; // YYYY-MM-DD (karnet na Ogromną Siłownię)
  prison?: PrisonState;
  inventory: InventoryItems;
  backpack: BackpackItemStack[];
  strippedPartsInventory?: StrippedCarPartsPackage[];
  chopShopDeliveriesCount?: number;
  chopShopEarningsTotal?: number;
  strippedPartsTotalEarned?: number;
  pursuitHistory?: PolicePursuitLogEntry[];
  fridgeItems?: BackpackItemStack[];
  underBedGear?: BackpackItemStack[];
  equippedGear?: EquippedMilitariaGear;
  heldItemId?: string | null;
  overtimeAgreement?: OvertimeAgreement | null;
  murderCount?: number;
  ownedOutfitIds?: OutfitId[];
  equippedOutfitId?: OutfitId;
  ownedWatchIds?: WatchId[];
  equippedWatchId?: WatchId | null;
  outfitDisguiseUsedInvestigationId?: string | null;
  hydrationSoberMinutes?: number;
  dailyEnergolUsage: DailyEnergolUsage;
  recentCrimeInStolenOrLoot: boolean;
  activeDrive: ActiveDrivingSession | null;

  // Street substances (Cygan behind Żabka), tolerance & visual filters
  substances?: StreetSubstanceState;

  // Addiction bar (0-100) & category breakdown (casino, alcohol, nicotine, substances)
  addictionLevel?: number;
  addiction?: AddictionState;

  // Media articles (Newsy app) & reputation impact
  newsArticles?: PlayerNewsArticle[];

  // Instagram social profile & OSINT surveillance
  instagram?: InstagramState;

  // Offshore Bitcoin & Crypto Laundering Card (BitCard / Pralnia Krypto)
  cryptoCard?: CryptoCardState;

  // One-time migration flag for clearing active judicial driving ban & case
  judicialBanClearedV1?: boolean;

  // School friend car theft & hideout delivery crew (Kacper "Kapi")
  schoolFriendCarCrew?: SchoolFriendCarCrewState;

  // Public Transit (Autobus miejski Linia 105, bilety po 2 zł, Karta Miejska 100 zł/mies.)
  busTransit?: BusTransitState;

  // Narodowy Bank Polski (NBP) large-deposit (>100 000 zł) compliance & verification queue
  nbpPendingDeposits?: NbpPendingDeposit[];

  // Suburban S8 Night Car Meets, Contacts, Reputation & Illegal Street Racing
  carMeet?: CarMeetState;

  // Off-City Race Track („Bursztyn Ring”) laps, rentals, best lap & drift records
  raceTrack?: RaceTrackState;

  // mBank mBiznes — player's own registered company & purchasable commercial plots on the map
  business?: MBiznesState;

  // Player-owned Land Plots, Custom Top-Down Construction, Autokomis, Warehouses & Parkings
  customProperties?: import('./customPropertiesEngine').CustomPropertySystemState;

  // Modular 3-slot wardrobe (tops/hoodies, bottoms/pants, shoes — replaces legacy preset outfits)
  modularWardrobe?: ModularWardrobeState;

  // Personal electronics (powerbanks, laptops, desktop PCs, desk accessories)
  electronics?: PlayerElectronicsState;

  // Home gym equipment (pull-up bar, dumbbells, bench, power rack, treadmill, infrared recovery)
  homeGym?: PlayerHomeGymState;

  // Online shopping orders awaiting home pickup or already delivered
  onlineOrders?: OnlineOrderRecord[];

  // E-MOBILITY (emobility.pl) + MOTO CENTER (motocenter.pl & salon stacjonarny)
  motoCart?: MotoCartItem[];
  motoOrders?: MotoOrderRecord[];
  motoServiceOrders?: MotoServiceOrder[];
  motoUsedListings?: MotoUsedListing[];
  motoCenterStock?: Record<string, number>;
  ownedMotoAccessories?: string[];

  // Interactive phone browser forum comments & liked post IDs
  forumComments?: BrowserForumComment[];
  forumLikedIds?: string[];

  // Car Key System (Key Fob, Keyless, Position & Effects Settings)
  carKeySettings?: import('./carKeys').CarKeyHudSettings;

  // Comprehensive Polish Police System (Radar, AlcoSensor, WipeAlyser, Mandat Karny, Komenda, Commander)
  policeSystem?: PoliceSystemState;

  // International Freight & Rental Vehicles (Bus 3,5 t / Ciężarówka kat. C / C+E)
  activeFreightRental?: ActiveFreightRental | null;
  internationalFreightStats?: InternationalFreightStats;

  // Smartphone & Browser Dating Portal (Blisko.pl)
  datingPortal?: import('./datingPortal').DatingPortalState;

  // Permanent per-vehicle custom photo scenery settings (Moje Pojazdy app)
  customVehicleScenery?: Record<string, CustomVehicleSceneryConfig>;

  // Home Safe (purchasable tiers with varying cash capacity — immune to night muggings)
  safeState?: PlayerSafeState;

  // Street Robbery / Night Mugging reports & police investigations
  robberyReports?: RobberyReportRecord[];

  // Own Production / Manufacturing Company (beverages, snacks, cosmetics, etc.)
  manufacturing?: import('./manufacturingTypes').ManufacturingCompanyState | null;

  // Wholesale illegal substances bought in bulk kg from anonymous .onion site for border runs
  wholesaleContraband?: import('./borderAndWholesale').WholesaleContrabandLoad[];
  borderCrossingStats?: import('./borderAndWholesale').BorderCrossingStats;

  // Expanded 22-substance psychoactive system, health vitals, anon market & transport missions
  psychoactive?: import('./psychoactiveEngine').ExtendedPsychoactiveState;

  // Permanent end-of-career record (ZGON — no continue/revive/undo allowed)
  careerEnded?: {
    reason:
      | 'fatal_car_crash'
      | 'murdered_in_robbery'
      | 'substance_overdose'
      | 'organ_failure'
      | 'medical_complication';
    date: string;
    timeMinutes: number;
    speedKmh: number;
    carLabel: string;
    locationLabel: string;
    hadSeatbelt: boolean;
    killerDesc?: string;
    summary: string;
    causeLabel?: string;
    ageYears?: number;
    ageMonths?: number;
    lifeSummary?: string;
    achievements?: string[];
    lastEvents?: string[];
    netWorthAtDeath?: number;
    overdoseCount?: number;
    hospitalizationsCount?: number;
  } | null;

  // Road accident reports & hospitalization / recovery tracking
  accidentReports?: import('./roadAccidentSystem').AccidentReportRecord[];
  hospitalization?: import('./roadAccidentSystem').HospitalizationState | null;

  // Garages, safe vehicle storage, workshop equipment & tuning parts store
  garageWorkshop?: import('./garageWorkshopSystem').GarageWorkshopState;

  // Crime system activation, accepted terms & per-profile toggle (disabled by default)
  crimeSystem?: import('./crimeActivation').CrimeSystemActivationState;

  // Underage parent purchase approvals & monthly allowance cap
  parentPurchaseMonth?: string;
  parentPurchaseMonthSpentPln?: number;
  parentPurchaseLastDate?: string;
  parentPurchaseApprovedCount?: number;

  // Events & Last Skip Summary
  events: LifeEventItem[];
  lastSummary: TimeSummary | null;
}

export interface CustomCockpitMirrorConfig {
  enabled: boolean;
  xPct: number;
  yPct: number;
  scalePct: number;
  useCustomPhoto?: boolean;
}

export interface CustomCockpitMmiConfig {
  enabled: boolean;
  xPct: number;
  yPct: number;
  scalePct: number;
  theme?: 'auto' | 'audi' | 'mercedes' | 'bmw';
}

export type CustomAmbientLedZoneId =
  | 'dash_upper'
  | 'dash_lower'
  | 'door_left'
  | 'door_right'
  | 'center_console'
  | 'footwell';

export interface CustomAmbientLedZoneConfig {
  id: CustomAmbientLedZoneId;
  label: string;
  enabled: boolean;
  xPct: number;
  yPct: number;
  widthPct: number;
  angleDeg: number;
}

export type CustomAmbientLedMode =
  | 'static'
  | 'breathe'
  | 'pulse'
  | 'wave'
  | 'rainbow'
  | 'rpm_sync';

export type CustomAmbientLedColorMode = 'solid' | 'gradient';

export interface CustomAmbientLedConfig {
  enabled: boolean;
  colorHex: string;
  colorMode?: CustomAmbientLedColorMode;
  secondaryColorHex?: string;
  tertiaryColorHex?: string;
  gradientPresetId?: string | null;
  mode?: CustomAmbientLedMode;
  pulseSpeedPct?: number; // 20..100 (default 55)
  autoDayNight?: boolean; // auto-adapt brightness and pulsing mode to day/dawn/dusk/night
  brightnessPct: number;
  zones: CustomAmbientLedZoneConfig[];
}

export interface CustomCockpitTopClusterConfig {
  xPct: number; // 12..88 (default 50)
  yPct: number; // 4..82 (default 10)
  scalePct: number; // 70..135 (default 100)
}

export interface CustomSceneWidgetLayout {
  xPct: number; // 4..96 viewport X center (%)
  yPct: number; // 4..96 viewport Y center (%)
  scalePct: number; // 45..200 scale (%)
  customized?: boolean; // when true, uses absolute viewport coordinates instead of default dock slot
}

export interface BuiltInCockpitLayoutConfig {
  dash?: {
    xPct: number; // -25..25
    yPct: number; // -20..20
    widthPct: number; // 50..130
    heightPct: number; // 28..82
    scalePct: number; // 60..145
    customized?: boolean;
  };
  wheel?: CustomSceneWidgetLayout;
  cluster?: CustomSceneWidgetLayout;
}

export interface CustomVehicleSceneryConfig {
  cockpitApplied: boolean;
  topDownApplied: boolean;
  topDownRotationDeg?: 0 | 90 | 180 | 270;
  cockpitPhotoSaved?: boolean;
  topDownPhotoSaved?: boolean;
  savedPermanentlyAt?: number;
  pairSideMirrors?: boolean;
  mirrors?: {
    left?: CustomCockpitMirrorConfig;
    right?: CustomCockpitMirrorConfig;
    center?: CustomCockpitMirrorConfig;
  };
  mmiScreen?: CustomCockpitMmiConfig;
  topCluster?: CustomCockpitTopClusterConfig;
  ambientLed?: CustomAmbientLedConfig;
  dashboardOnlyMode?: boolean;
  dashboardLayout?: {
    widthPct: number; // 50..130
    heightPct: number; // 28..82
    xPct: number; // -25..25
    yPct: number; // -20..20
    objectFit: 'cover' | 'contain' | 'fill';
  };
  steeringWheel?: {
    enabled: boolean;
    xPct: number; // 10..90
    yPct: number; // 40..98
    sizePx: number; // 110..380
    maxRotationDeg: number; // 90..450
  };
  customGauge?: {
    enabled: boolean;
    xPct: number; // 8..92
    yPct: number; // 30..94
    scalePct: number; // 45..180
    opacityPct: number; // 40..100
    showIn2DTopDown: boolean;
  };
  customNavi?: {
    enabled: boolean;
    xPct: number; // 10..90
    yPct: number; // 25..90
    scalePct: number; // 50..175
    opacityPct: number; // 40..100
  };
  exteriorDashboard?: {
    enabled: boolean;
    bottomOffsetPx: number; // 0..180
    widthPct: number; // 30..100
    heightPct: number; // 14..48
    opacityPct: number; // 35..100
    xPct: number; // 15..85
  };
  // Per-vehicle live drag-and-resize HUD & control widget layouts (cockpit & 2D view)
  turnSignals?: CustomSceneWidgetLayout;
  pedals?: CustomSceneWidgetLayout;
  shifter?: CustomSceneWidgetLayout;
  ignition?: CustomSceneWidgetLayout;
  controlsHud?: CustomSceneWidgetLayout;
  builtInCockpit?: BuiltInCockpitLayoutConfig;
  mirrorsCustomized?: boolean;
}

export interface ActiveFreightRental {
  vehicleId: string;
  vehicleName: string;
  category: 'van' | 'truck';
  requiredLicense: 'B' | 'C' | 'C+E';
  passType: 'single_trip' | 'pass_3d' | 'pass_7d';
  rentedDate: string;
  expiresDate: string;
  dailyCostPln: number;
  totalPaidPln: number;
  fuelType: 'Diesel' | 'Elektryczny';
  fuelConsumptionPer100: number;
  payloadKg: number;
  cargoVolumeM3: number;
  avgSpeedKmh: number;
  isRefrigerated?: boolean;
}

export interface InternationalFreightDeliveryLog {
  id: string;
  date: string;
  orderTitle: string;
  country: string;
  routeTo: string;
  vehicleLabel: string;
  routeMode: 'highway' | 'national';
  distanceKm: number;
  durationMinutes: number;
  grossPln: number;
  fuelCostPln: number;
  tollCostPln: number;
  rentalCostPln: number;
  netProfitPln: number;
}

export interface InternationalFreightStats {
  completedCount: number;
  totalDistanceKm: number;
  totalNetEarnedPln: number;
  totalFuelCostPln: number;
  totalTollCostPln: number;
  totalRentalCostPln: number;
  lastDeliveryDate?: string;
  recentDeliveries: InternationalFreightDeliveryLog[];
}

export type NbpSourceOfFundsId =
  | 'salary_savings'
  | 'trading_investments'
  | 'asset_sale'
  | 'casino_winnings'
  | 'family_gift'
  | 'cash_business';

export type NbpDepositDecisionStatus =
  | 'pending'
  | 'approved'
  | 'approved_by_bank_error'
  | 'tax_office'
  | 'police';

export interface NbpPendingDeposit {
  id: string;
  amount: number;
  declaredSource: NbpSourceOfFundsId;
  declaredSourceLabel: string;
  sourceDetails: string;
  signatureName: string;
  submittedDate: string;
  submittedTimeMinutes: number;
  totalMinutes: number;
  remainingMinutes: number;
  hasDiscrepancies: boolean;
  discrepancyReasons: string[];
  discrepancySeverity: 'none' | 'moderate' | 'severe';
  status: NbpDepositDecisionStatus;
  resolvedDate?: string;
  decisionTitle?: string;
  decisionSummary?: string;
  creditedAmount?: number;
  taxPenaltyAmount?: number;
}

export interface BusTransitState {
  singleTickets: number;
  monthlyPassExpiresDate: string | null; // YYYY-MM-DD (valid for 30 days)
  totalBusRides: number;
  fareDodgedRides: number;
  kanarFinesCount: number;
}

export interface SchoolDailyScheduleState {
  date: string; // YYYY-MM-DD
  completedLessonIds: string[]; // up to 5 lessons/day
  skippedLessonIds: string[]; // max 1 skipped lesson/day
  friendTalkedIds: string[];
  borrowedNotesBonus: boolean;
  totalLessonsCompleted: number;
  continuingAfter18: boolean;
}

export interface SchoolFriendCarCrewState {
  unlocked: boolean;
  active: boolean;
  triggeredDate?: string;
  triggeredCarLabel?: string;
  unreadOffer?: boolean;
  carsDeliveredCount: number;
  totalEarnedPln: number;
}

export type CryptoCardTierId = 'standard_virtual' | 'anon_titanium' | 'offshore_vip';

export type CryptoLaunderMethodId =
  | 'bitomat_p2p'
  | 'monero_mixer'
  | 'nft_arbitrage'
  | 'offshore_shell';

export interface CryptoWashHistoryItem {
  id: string;
  date: string;
  methodLabel: string;
  sourceLabel: string;
  grossCashPln: number;
  feePln: number;
  netCleanPln: number;
  destination: 'crypto_card' | 'mbank';
}

export interface CryptoCardState {
  activeTierId: CryptoCardTierId;
  unlockedTiers: CryptoCardTierId[];
  cardNumberMasked: string;
  walletAddress: string;
  cryptoBalancePln: number;
  totalLaunderedPln: number;
  dailyLaunderedDate: string;
  dailyLaunderedPln: number;
  history: CryptoWashHistoryItem[];
}

export type BusinessIndustryId =
  | 'cattle_farm'
  | 'zabka_franchise'
  | 'auto_mechanic'
  | 'bakery_cafe'
  | 'restaurant_bistro'
  | 'car_wash_detailing'
  | 'it_software_house'
  | 'transport_logistics'
  | 'barber_beauty'
  | 'building_materials'
  | 'orchard_agrotourism'
  | 'fitness_studio';

export type SkillDomainId =
  | 'automotive'
  | 'gastronomy'
  | 'retail'
  | 'logistics'
  | 'agriculture'
  | 'it_digital'
  | 'management'
  | 'construction';

export type BusinessLegalForm = 'jdg' | 'sp_zoo';

export type BusinessTaxForm = 'skala_12' | 'liniowy_19' | 'ryczalt_8_5';

export type BusinessDocumentId =
  | 'ceidg_krs'
  | 'mbiznes_account_contract'
  | 'nip_vat_tax'
  | 'zus_registration'
  | 'aml_kyc_rodo'
  | 'ebanking_mandate'
  | 'signature_card_activity';

export type BusinessPlotId =
  | 'plot_lipowa_farm'
  | 'plot_brzozowka_estate'
  | 'plot_city_west_osiedle'
  | 'plot_dk92_commercial'
  | 'plot_sloneczna_lake'
  | 'plot_city_east_s7_gate'
  | 'plot_city_s5_industrial'
  | 'plot_city_s5_east_hub'
  | 'plot_a2_logistics'
  | 'plot_east_city_plaza';

export interface SignedBusinessDocument {
  docId: BusinessDocumentId;
  signedAtDate: string;
  signatureText: string;
}

export type BusinessAuthorityId =
  | 'us_pit_cit'
  | 'us_vat'
  | 'zus'
  | 'gmina_property'
  | 'bdo_waste'
  | 'zaiks_license'
  | 'sanepid'
  | 'pip'
  | 'kas_fiscal'
  | 'psp_fire'
  | 'wios_eco'
  | 'uokik_trade'
  | 'itd_vet'
  | 'straz_pinb'
  | 'payroll_staff'
  | 'crisis_emergency'
  | 'b2b_services';

export type BusinessServiceId =
  | 'accountant'
  | 'cleaning_company'
  | 'bhp_fire_service'
  | 'eco_legal_service';

export type BusinessCrisisId =
  | 'demand_crash'
  | 'equipment_breakdown'
  | 'supply_shock'
  | 'staff_strike'
  | 'cashflow_insolvency'
  | 'catastrophic_incident'
  | 'pr_boycott'
  | 'macro_recession';

export interface BusinessCrisisState {
  id: BusinessCrisisId;
  title: string;
  categoryLabel: string;
  severity: 'high' | 'critical';
  description: string;
  startedDate: string;
  totalDays: number;
  daysLeft: number;
  affectedPlotId?: BusinessPlotId;
  affectedPlotName?: string;
  revenueMultiplier: number;
  operatingCostMultiplier: number;
  dailyExtraDrainPln: number;
  dailyReputationDrop: number;
  fullFixCost: number;
  partialFixCost: number;
  partialApplied?: boolean;
  lastOwnerInterventionDate?: string;
  initialDamagePln: number;
}

export interface BusinessCrisisHistoryItem {
  id: string;
  crisisId: BusinessCrisisId;
  title: string;
  startedDate: string;
  endedDate: string;
  outcome: 'resolved_full' | 'resolved_partial' | 'survived' | 'bankruptcy_hit';
  totalCostPaid: number;
}

export interface BusinessObligationItem {
  id: string;
  category: 'tax' | 'fine' | 'payroll' | 'crisis';
  authorityId: BusinessAuthorityId;
  authorityName: string;
  authorityShort: string;
  emoji: string;
  title: string;
  description: string;
  plotId?: BusinessPlotId;
  plotName?: string;
  issuedDate: string;
  dueDate: string;
  amount: number;
  interestAccrued: number;
  status: 'unpaid' | 'paid' | 'cancelled' | 'enforced';
  appealed?: boolean;
  appealNote?: string;
  forcesPlotClosure?: boolean;
}

export interface BusinessInspectionLogItem {
  id: string;
  date: string;
  authorityId: BusinessAuthorityId;
  authorityName: string;
  emoji: string;
  plotId: BusinessPlotId;
  plotName: string;
  outcome: 'passed' | 'warning' | 'fine' | 'closure';
  summary: string;
  fineAmount: number;
}

export interface OwnedBusinessPlot {
  plotId: BusinessPlotId;
  purchasedDate: string;
  purchasePrice: number;
  industryId: BusinessIndustryId | null; // null until player equips/launches a specific activity
  customUnitName?: string;
  level: number; // 1..5 building & equipment upgrade tier
  employees: number; // 0..5 hired workers
  isOpen: boolean;
  reputation: number; // 0..100 local client reputation
  lastOwnerShiftDate?: string;
  ownerShiftsToday?: number;
  totalRevenueEarned: number;
  totalNetProfitEarned: number;
  monthlyAccruedPayroll?: number; // Employee salary accrued this month before 1st-of-month payroll billing
  // Compliance & Inspection condition meters (0..100, default 88)
  hygieneScore?: number; // Sanepid / HACCP / Czystość
  bhpFireScore?: number; // PIP / BHP / PSP Straż Pożarna
  taxDocsScore?: number; // Kasa fiskalna / KAS / BDO / UOKiK / Legalizacje
  closedByAuthorityReason?: string | null; // Sealed by Sanepid / PSP / WIOŚ until remediated
  closedByAuthorityId?: BusinessAuthorityId | null;
  lastInspectionDate?: string;
  unpreparedOutcome?: 'prepared' | 'stumbling' | 'lucky_success';
  competenceScoreAtStart?: number;
  stumbleCount?: number;
  lastStumbleDate?: string | null;
}

export interface MBiznesLedgerItem {
  id: string;
  date: string;
  title: string;
  amount: number; // positive = revenue/deposit, negative = cost/tax/fine/withdrawal
  balanceAfter: number;
  kind: 'revenue' | 'cost' | 'tax_zus' | 'payroll' | 'fine' | 'crisis' | 'transfer' | 'investment';
}

export interface MBiznesState {
  status: 'none' | 'pending_branch_signing' | 'active';
  applicationRef: string;
  companyName: string;
  legalForm: BusinessLegalForm;
  taxForm: BusinessTaxForm;
  primaryIndustryId: BusinessIndustryId;
  activityDescription: string;
  appliedDate: string;
  activatedDate?: string;
  nip: string;
  regon: string;
  businessIban: string;
  signedDocuments: Partial<Record<BusinessDocumentId, SignedBusinessDocument>>;
  businessBalance: number; // Separate mBiznes Konto Firmowe balance in mBank
  monthlyAccruedRevenue: number;
  monthlyAccruedCosts: number;
  totalRevenueAllTime: number;
  totalNetProfitAllTime: number;
  ownedPlots: OwnedBusinessPlot[];
  ledger: MBiznesLedgerItem[];
  obligations?: BusinessObligationItem[];
  inspectionHistory?: BusinessInspectionLogItem[];
  totalTaxesPaidAllTime?: number;
  totalFinesPaidAllTime?: number;
  totalPayrollPaidAllTime?: number;
  totalCrisisLossesAllTime?: number;
  autoPayTaxes?: boolean;
  autoPaySalaries?: boolean;
  hiredServices?: BusinessServiceId[];
  activeCrisis?: BusinessCrisisState | null;
  crisisHistory?: BusinessCrisisHistoryItem[];
  lastCrisisEndedDate?: string;
  primaryReadinessOutcome?: 'prepared' | 'stumbling' | 'lucky_success';
  primaryCompetenceAtStart?: number;
}

export type MechanicFacilityType = 'independent_mechanic' | 'aso_centrum';

export interface MechanicTuningPatch {
  windowTintPct?: import('./cars').CarWindowTintPct;
  spoilerStyle?: import('./cars').CarSpoilerStyle;
  exhaustStyle?: import('./cars').CarExhaustStyle;
  chipTuningStage?: 0 | 1 | 2 | 3;
  aeroBodyKit?: boolean;
  isLowered?: boolean;
  paintHex?: string;
  paintName?: string;
  isMattePaint?: boolean;
  wheelStyle?: import('./cars').CarWheelSpokeStyle;
  wheelHex?: string;
  wheelSizeInch?: number;
  caliperHex?: string;
  blackPack?: boolean;
}

export interface MechanicServiceOrder {
  id: string;
  carId: string;
  carLabel: string;
  facilityType: MechanicFacilityType;
  facilityName: string;
  kind: 'repair' | 'tuning' | 'mixed' | 'custom_build';
  repairFaultIds: string[];
  repairFullOverhaul: boolean;
  tuningModIds: string[];
  tuningPatch?: MechanicTuningPatch;
  queueAheadCount: number;
  queueWaitMinutes: number;
  workDurationMinutes: number;
  totalMinutes: number;
  remainingMinutes: number;
  startedDate: string;
  startedTimeMinutes: number;
  isExpressPriority: boolean;
  costPaid: number;
  originalCost: number;
  coveredByWarranty?: boolean;
  coveredByAcTier?: boolean;
  courtesyCarGranted?: boolean;
  status: 'queued' | 'in_progress' | 'completed';
  summaryText: string;
  completedDate?: string;
}

export type AddictionSourceKey = 'casino' | 'alcohol' | 'nicotine' | 'substances' | 'recovery';

export interface AddictionState {
  level: number; // 0..100
  casinoPoints: number;
  alcoholPoints: number;
  nicotinePoints: number;
  substancesPoints: number;
  recentCasinoRoundsWindow: number;
  recentAlcoholDrinksWindow: number;
  recentNicotineUsesWindow: number;
  recentSubstanceUsesWindow: number;
  lastActivityDate: string | null;
  lastSource: AddictionSourceKey | null;
  lastAlcoholUseEpochMin?: number;
  lastNicotineUseEpochMin?: number;
  lastSubstanceUseEpochMin?: number;
  lastAlcoholItemId?: string;
  lastNicotineItemId?: string;
  lastSubstanceId?: string;
}

export type MotoStoreSource = 'emobility' | 'motocenter';

export type MotoVehicleCategory =
  | 'escooter'
  | 'electric_cross'
  | 'motorcycle_budget'
  | 'motorcycle_brand'
  | 'quad'
  | 'cross_budget'
  | 'motocross'
  | 'enduro';

export type MotoLicenseCategory = 'Bez prawa jazdy (14+ / DDR)' | 'AM' | 'A1' | 'A2' | 'A' | 'B';

export type MotoDeliveryMethod = 'standard' | 'express' | 'pickup';

export type MotoOrderStatus =
  | 'Oczekuje na płatność'
  | 'Opłacone'
  | 'Przygotowywane'
  | 'Wysłane'
  | 'Dostarczone'
  | 'Anulowane';

export type MotoPaymentMethod = 'bank' | 'cash' | 'installments';

export type MotoStrokeType = '2T' | '4T';

export interface MotoEngineSwapEntry {
  id: string;
  date: string;
  fromLabel: string;
  toLabel: string;
  fromCc: number;
  toCc: number;
  fromHp: number;
  toHp: number;
  costPaid: number;
  note: string;
}

export interface MotoEvTechSpecs {
  nominalPowerW: number;
  peakPowerW: number;
  batteryVoltageV: number;
  batteryCapacityWh: number;
  rangeKm: number;
  topSpeedKmh: number;
  chargingTimeHours: string;
  weightKg: number;
  driveType: string;
  homologationCategory: string;
  hasHomologation: boolean;
  canRegisterInPoland: boolean;
  requiredLicense: MotoLicenseCategory;
}

export interface OwnedMotoMetadata {
  modelId: string;
  storeSource: MotoStoreSource;
  motoCategory: MotoVehicleCategory;
  isElectric: boolean;
  displacementCc?: number;
  strokeType?: MotoStrokeType;
  hp: number;
  kw: number;
  torqueNm: number;
  topSpeedKmh: number;
  fuelConsumptionLabel: string;
  weightKg: number;
  hasHomologation: boolean;
  homologationCategory: string;
  canRegisterInPoland: boolean;
  requiredLicense: MotoLicenseCategory;
  documentsIssued: string[];
  evSpecs?: MotoEvTechSpecs;
  colorName: string;
  colorHex: string;
  equipmentPackIds: string[];
  equipmentPackNames: string[];
  batteryHealthPct?: number;
  motohours?: number;
  specsApproximate?: boolean;
  engineSwapHistory?: MotoEngineSwapEntry[];
  lastServiceDate?: string;
  tireConditionPct?: number;
  brakeConditionPct?: number;
  oilConditionPct?: number;
  chargerFault?: boolean;
}

export interface MotoConfiguredBuild {
  modelId: string;
  storeSource: MotoStoreSource;
  displacementCc?: number;
  strokeType?: MotoStrokeType;
  engineVariantId?: string;
  engineVariantLabel: string;
  colorId: string;
  colorName: string;
  colorHex: string;
  year: number;
  equipmentPackIds: string[];
  equipmentPackNames: string[];
  hp: number;
  kw: number;
  torqueNm: number;
  topSpeedKmh: number;
  weightKg: number;
  fuelConsumptionLabel: string;
  hasHomologation: boolean;
  homologationCategory: string;
  canRegisterInPoland: boolean;
  requiredLicense: MotoLicenseCategory;
  totalPrice: number;
  specsApproximate: boolean;
}

export interface MotoCartItem {
  id: string;
  storeSource: MotoStoreSource;
  kind: 'vehicle' | 'accessory';
  modelId?: string;
  accessoryId?: string;
  title: string;
  subtitle: string;
  quantity: number;
  unitPrice: number;
  configSnapshot?: MotoConfiguredBuild;
}

export interface MotoOrderRecord {
  id: string;
  orderNumber: string;
  storeSource: MotoStoreSource;
  storeName: string;
  items: MotoCartItem[];
  subtotalPln: number;
  deliveryMethod: MotoDeliveryMethod;
  deliveryLabel: string;
  deliveryFeePln: number;
  totalPln: number;
  paymentMethod: MotoPaymentMethod;
  installmentMonths?: 3 | 6 | 12 | 24;
  monthlyInstallmentPln?: number;
  status: MotoOrderStatus;
  orderedDate: string;
  orderedTotalMinutes: number;
  estimatedDeliveryTotalMinutes: number;
  deliveredDate?: string;
  vehiclesGranted?: boolean;
}

export interface MotoUsedListing {
  id: string;
  modelId: string;
  storeSource: MotoStoreSource;
  motoCategory: MotoVehicleCategory;
  title: string;
  brand: string;
  year: number;
  isElectric: boolean;
  displacementCc?: number;
  strokeType?: MotoStrokeType;
  hp: number;
  kw: number;
  mileageKm: number;
  motohours?: number;
  batteryHealthPct?: number;
  conditionLabel: 'Idealny' | 'Bardzo dobry' | 'Dobry' | 'Do regulacji / serwisu';
  technicalScorePct: number;
  visualScorePct: number;
  ownersCount: number;
  accidentHistory: 'Bezwypadkowy' | 'Po małym szlifie / przewrotce' | 'Naprawiany powypadkowy';
  documentsStatus: string;
  hasHomologation: boolean;
  homologationCategory: string;
  canRegisterInPoland: boolean;
  requiredLicense: MotoLicenseCategory;
  colorName: string;
  colorHex: string;
  originalPrice: number;
  currentPrice: number;
  minAcceptablePrice: number;
  negotiatedRounds: number;
  sellerName: string;
  city: string;
  postedDate: string;
  description: string;
}

export type MotoServiceTypeId =
  | 'oil_filter'
  | 'tires'
  | 'engine_overhaul'
  | 'brakes'
  | 'suspension'
  | 'diagnostics'
  | 'battery_replace'
  | 'charger_repair'
  | 'tech_inspection'
  | 'engine_swap';

export interface MotoServiceOrder {
  id: string;
  carId: string;
  vehicleLabel: string;
  serviceType: MotoServiceTypeId;
  serviceLabel: string;
  costPaid: number;
  durationMinutes: number;
  remainingMinutes: number;
  startedDate: string;
  completedDate?: string;
  status: 'in_progress' | 'completed';
  swapTargetEngineLabel?: string;
  swapTargetCc?: number;
  swapTargetStroke?: MotoStrokeType;
  swapTargetHp?: number;
  swapTargetKw?: number;
  swapTargetTopSpeedKmh?: number;
  swapTargetHomologation?: {
    hasHomologation: boolean;
    category: string;
    canRegister: boolean;
    license: MotoLicenseCategory;
  };
}

export type CarMeetPrestigeTier =
  | 'none'
  | 'gruz'
  | 'budget'
  | 'respect'
  | 'envy_admire'
  | 'showstopper';

export interface CarMeetContactRecord {
  id: string;
  name: string;
  roleLabel: string;
  carLabel: string;
  carHp: number;
  trustLevel: number;
  metDate: string;
  lastTalkedDate: string;
  notes: string;
}

export interface CarMeetState {
  reputation: number;
  racesWon: number;
  racesLost: number;
  totalMeetsVisited: number;
  lastVisitDate: string | null;
  lastMeetRewardDate: string | null;
  metContacts: CarMeetContactRecord[];
  appealScore?: number; // 0..100 aktualna Atrakcyjność Zlotowa gracza
  totalSportDriveKm?: number; // łączny dystans przejechany sportowymi autami
  popularityBonusFollowers?: number; // łączni obserwujący zdobyci dzięki Atrakcyjności Zlotowej
  relationBonusAppliedCount?: number; // ile razy aktywowano premię relacji podczas jazdy sportowym autem
}

export interface RaceTrackRentalState {
  rentalCarId: string;
  carLabel: string;
  withInstructor: boolean;
  lapsPaid: number;
  damageBillPln: number;
  techPctRemaining: number;
}

export interface RaceTrackState {
  lapsRemaining: number;
  totalLapsCompleted: number;
  bestLapSec: number | null;
  bestDriftComboPts: number;
  totalDriftPoints: number;
  totalRacesEntered: number;
  totalRacesWon: number;
  totalUninsuredRepairPaidPln: number;
  disclaimerAccepted: boolean;
  activeRental: RaceTrackRentalState | null;
}

export interface SaveSlotsStore {
  activeSlotId: SlotId | null;
  slots: Record<SlotId, SaveGame | null>;
}
