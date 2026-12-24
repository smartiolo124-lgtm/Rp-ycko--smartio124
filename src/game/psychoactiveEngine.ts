/**
 * Unified psychoactive substance simulation engine:
 * - Per-substance 5-phase timelines, tolerance, physical & psychological addiction
 * - Dangerous mixing / interaction evaluation & overdose events
 * - Naloxone reversal (opioid poisonings), EMS rescue, hospital diagnostics & treatment
 * - Non-guaranteed survival & permanent character death archive (ZGON)
 * - Fictional anonymous market (cichy-rynek.local) with virtual wallet, orders, ratings, notifications
 * - Domestic & cross-border illegal transport missions (separate from legal freight)
 * - Single unified live vitals calculator (HealthVitalsSnapshot) integrated with existing SaveGame stats
 *
 * Strictly fictional game simulation mechanics — no real-world concealment instructions,
 * addresses, URLs, or external services.
 */

import {
  PSYCHOACTIVE_CATALOG,
  PSYCHOACTIVE_IDS,
  PHASE_LABELS_PL,
  SIDE_EFFECT_LABELS,
  PsychoactiveId,
  SideEffectId,
  SubstancePhaseId,
  SubstanceInteractionResult,
  evaluateSubstanceInteractions,
  getTotalPhaseMinutes,
  resolvePhaseForElapsed,
} from './psychoactiveCatalog';
import {
  PermanentDeathReason,
  archiveDeceasedCharacter,
  getDeathReasonLabelPL,
} from './deathArchive';
import { applyAddictionTrigger, applyDetoxToAddiction, applyTherapyToAddiction } from './addiction';
import { addDaysISO } from './catalog';
import { BankTransaction, CourtFine, LifeEventItem, SaveGame } from './types';

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function round1(v: number): number {
  return Math.round(v * 10) / 10;
}

function fmtTime(minutes: number): string {
  const m = ((Math.floor(minutes) % 1440) + 1440) % 1440;
  const hh = String(Math.floor(m / 60)).padStart(2, '0');
  const mm = String(m % 60).padStart(2, '0');
  return `${hh}:${mm}`;
}

function makeId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

function appendEvent(save: SaveGame, item: Omit<LifeEventItem, 'id'>): SaveGame {
  const entry: LifeEventItem = { id: makeId('ev'), ...item };
  return {
    ...save,
    events: [entry, ...(save.events || [])].slice(0, 60),
  };
}

function appendBankTx(
  save: SaveGame,
  title: string,
  counterparty: string,
  amount: number,
  category: BankTransaction['category'] = 'living'
): BankTransaction[] {
  const nextBal = round1((save.bankBalance || 0) + amount);
  const tx: BankTransaction = {
    id: makeId('tx'),
    date: save.currentDate,
    title,
    counterparty,
    category,
    amount: round1(amount),
    balanceAfter: nextBal,
  };
  return [tx, ...(save.transactions || [])].slice(0, 120);
}

// ============================================================================
// TYPES
// ============================================================================

export interface SubstanceUserStats {
  tolerance: number; // 0..100
  physicalAddiction: number; // 0..100
  psychAddiction: number; // 0..100
  totalUses: number;
  lastUsedDate: string | null;
  lastUsedTimeMinutes: number;
  cleanDaysStreak: number;
  withdrawalActive: boolean;
  withdrawalSeverity: number; // 0..100
  overdoseCount: number;
  hookedAfterFirstUse?: boolean;
  lastAutoDoseTotalMinutes?: number;
}

export interface AutoSubstanceDoseNotice {
  id: string;
  substanceId: PsychoactiveId;
  substanceName: string;
  icon: string;
  doseUnits: number;
  unitLabel: string;
  extraDoseUnits: number;
  purchasedUnits: number;
  costPln: number;
  paymentSourceLabel?: 'gotówka' | 'konto' | 'portfel CichyRynek';
  date: string;
  timeMinutes: number;
}

export interface UnfulfilledCravingState {
  substanceId: PsychoactiveId;
  substanceName: string;
  icon: string;
  reason: string;
  severityPct: number; // 0..100
}

export interface ActiveSubstanceSession {
  id: string;
  substanceId: PsychoactiveId;
  doseUnits: number;
  startedDate: string;
  startedTimeMinutes: number;
  elapsedMinutes: number;
  currentPhase: SubstancePhaseId;
  phaseProgressPct: number;
  totalDurationMinutes: number;
  intensity: number; // 0.2..2.5 scaled by dose & tolerance
}

export interface UsageHistoryEntry {
  id: string;
  date: string;
  timeMinutes: number;
  substanceId: PsychoactiveId;
  substanceName: string;
  doseUnits: number;
  wasMixed: boolean;
  interactionSummary?: string;
}

export interface PoisoningHistoryEntry {
  id: string;
  date: string;
  timeMinutes: number;
  substances: string[];
  severity: 'umiarkowane' | 'ciężkie' | 'krytyczne' | 'śmiertelne';
  cause: string;
  outcome: string;
  naloxoneUsed: boolean;
  ambulanceCalled: boolean;
}

export interface HospitalizationHistoryEntry {
  id: string;
  admittedDate: string;
  dischargedDate: string;
  daysStayed: number;
  reason: string;
  diagnostics: string[];
  treatment: string;
  outcome: 'wyleczono' | 'powikłania_trwałe' | 'wypis_na_żądanie' | 'zgon';
  sequelae?: string;
  billPln: number;
}

export interface PermanentHealthConsequence {
  id: string;
  date: string;
  organ: 'układ_oddechowy' | 'serce' | 'wątroba' | 'układ_nerwowy' | 'nerki';
  label: string;
  healthCapPenalty: number; // reduces max effective overall health %
  fitnessPenalty: number;
}

export interface UsageSymptomsSnapshot {
  heartRateBpm: number;
  respirationPct: number;
  consciousnessPct: number;
  temperatureC: number;
}

export type OverdoseStage =
  | 'crisis'
  | 'bystander_checked'
  | 'ambulance_enroute'
  | 'diagnostics'
  | 'hospital_treatment'
  | 'stabilized';

export interface OverdoseEventState {
  id: string;
  startedDate: string;
  startedTimeMinutes: number;
  substanceIds: PsychoactiveId[];
  involvesOpioid: boolean;
  involvesAlcohol: boolean;
  severity: 'ciężkie' | 'krytyczne';
  causeSummary: string;
  symptoms: string[];
  consciousnessPct: number; // 0..100
  respirationPct: number; // 0..100
  heartRateBpm: number;
  seizures: boolean;
  stage: OverdoseStage;
  naloxoneAdministered: boolean;
  naloxoneEffective: boolean;
  bystanderAttempted: boolean;
  bystanderHelped: boolean;
  ambulanceCalled: boolean;
  ambulanceMinutesEta: number;
  diagnosticsResults: string[];
  logMessages: string[];
  survivalChancePct: number; // transparent only inside medical engine, UI shows risk band
  minutesInCrisis: number;
}

export interface HospitalizationStayState {
  id: string;
  admittedDate: string;
  reason: string;
  diagnostics: string[];
  treatmentPlan: string;
  remainingMinutes: number;
  totalMinutes: number;
  billPln: number;
  riskOfPermanentDamagePct: number;
  riskOfFatalComplicationPct: number;
  resolved: boolean;
}

export interface AnonMarketVendor {
  id: string;
  handle: string;
  specialty: 'opioids' | 'psychedelics' | 'stimulants' | 'benzos_depressants' | 'other' | 'mix';
  rating: number; // 1..5
  reviewCount: number;
  completedOrders: number;
  reliabilityPct: number; // 0..100
  deliverySpeedLabel: string;
  reviews: Array<{ id: string; author: string; rating: number; comment: string; date: string }>;
}

export type AnonOrderStatus =
  | 'opłacone'
  | 'pakowanie'
  | 'w_drodze'
  | 'gotowe_do_odbioru'
  | 'odebrane'
  | 'zagubione'
  | 'przechwycone_przez_policję';

export interface AnonMarketOrderItem {
  substanceId: PsychoactiveId;
  qty: number;
  unitPricePln: number;
}

export interface AnonMarketOrder {
  id: string;
  orderCode: string;
  createdDate: string;
  createdTimeMinutes: number;
  vendorId: string;
  vendorHandle: string;
  items: AnonMarketOrderItem[];
  totalPln: number;
  status: AnonOrderStatus;
  etaMinutes: number;
  elapsedMinutes: number;
  pickupCode: string;
  locationLabel: string;
  rated: boolean;
  outcomeNote?: string;
}

export interface AnonMarketNotification {
  id: string;
  date: string;
  timeMinutes: number;
  title: string;
  body: string;
  tone: 'info' | 'success' | 'warning' | 'danger';
  read: boolean;
}

export interface AnonMarketState {
  alias: string;
  memberSinceDate: string;
  walletBalancePln: number;
  reputation: number; // 0..100
  completedOrders: number;
  lostOrders: number;
  interceptedOrders: number;
  vendors: AnonMarketVendor[];
  orders: AnonMarketOrder[];
  notifications: AnonMarketNotification[];
}

export type TransportRouteScope = 'krajowy' | 'międzynarodowy';
export type TransportRiskLevel = 'niskie' | 'średnie' | 'wysokie' | 'ekstremalne';
export type TransportMissionStatus =
  | 'available'
  | 'accepted'
  | 'in_transit'
  | 'checkpoint'
  | 'completed'
  | 'failed_confiscated'
  | 'failed_arrested'
  | 'declined';

export interface TransportMission {
  id: string;
  code: string;
  scope: TransportRouteScope;
  title: string;
  origin: string;
  destination: string;
  countryLabel: string;
  distanceKm: number;
  cargoCategoryLabel: string;
  cargoWeightLabel: string;
  payoutPln: number;
  fineIfCaughtPln: number;
  prisonDaysIfCaught: number;
  riskLevel: TransportRiskLevel;
  checkpointChancePct: number;
  reputationDeltaOnSuccess: number;
  reputationDeltaOnFail: number;
  status: TransportMissionStatus;
  progressStep: number; // 0..3
  checkpointSummary?: string;
  outcomeNote?: string;
  createdDate: string;
  expiresDate: string;
}

export interface TransportMissionsState {
  lastRefreshedDate: string;
  completedCount: number;
  failedCount: number;
  totalEarnedPln: number;
  reputation: number; // 0..100 (street courier reputation)
  missions: TransportMission[];
}

export interface ExtendedPsychoactiveState {
  inventory: Partial<Record<PsychoactiveId, number>>;
  naloxoneCount: number;
  stats: Partial<Record<PsychoactiveId, SubstanceUserStats>>;
  activeSessions: ActiveSubstanceSession[];
  organDamagePct: number; // 0..100 cumulative
  exhaustionPct: number; // 0..100
  permanentConsequences: PermanentHealthConsequence[];
  activeOverdose: OverdoseEventState | null;
  activeHospitalStay: HospitalizationStayState | null;
  usageHistory: UsageHistoryEntry[];
  poisoningHistory: PoisoningHistoryEntry[];
  hospitalizationHistory: HospitalizationHistoryEntry[];
  lastTreatmentDate: string | null;
  lastJobWarningDate: string | null;
  totalDosesTaken: number;
  totalOverdoses: number;
  totalHospitalizations: number;
  anonMarket: AnonMarketState;
  transport: TransportMissionsState;
  autoDoseNotice?: AutoSubstanceDoseNotice | null;
  unfulfilledCraving?: UnfulfilledCravingState | null;
}

export interface HealthVitalsSnapshot {
  overallHealthPct: number; // 0..100 (single unified figure)
  maxHealthCapPct: number; // reduced by permanent consequences
  physicalConditionPct: number; // 0..100
  mentalConditionPct: number; // 0..100
  heartRateBpm: number;
  respirationPct: number; // 0..100
  consciousnessPct: number; // 0..100
  temperatureC: number;
  exhaustionPct: number; // 0..100
  organDamagePct: number; // 0..100
  drivingImpairmentPct: number; // 0..100
  policeRiskBonusPct: number; // 0..100
  activeSideEffects: SideEffectId[];
  poisoningSymptoms: string[];
  currentThreatLevel: 'brak' | 'niski' | 'podwyższony' | 'wysoki' | 'krytyczny';
  currentThreatLabel: string;
  interaction: SubstanceInteractionResult;
  healthStatusLabel: string;
  recommendedAction: string;
}

// ============================================================================
// INITIALIZERS
// ============================================================================

function createInitialVendors(currentDate: string): AnonMarketVendor[] {
  return [
    {
      id: 'v_cichy',
      handle: 'CichyKurier_PL',
      specialty: 'mix',
      rating: 4.6,
      reviewCount: 48,
      completedOrders: 312,
      reliabilityPct: 86,
      deliverySpeedLabel: '35–75 min (paczkomat fikcyjny)',
      reviews: [
        { id: 'r1', author: 'Anon#402', rating: 5, comment: 'Szybka aktualizacja statusu, zero zbędnych pytań.', date: currentDate },
        { id: 'r2', author: 'SzaryWiatr', rating: 4, comment: 'Raz było opóźnienie, ale kod odbioru działał poprawnie.', date: currentDate },
      ],
    },
    {
      id: 'v_nocny',
      handle: 'NocnyAptekarz',
      specialty: 'benzos_depressants',
      rating: 4.3,
      reviewCount: 31,
      completedOrders: 189,
      reliabilityPct: 81,
      deliverySpeedLabel: '50–100 min',
      reviews: [
        { id: 'r3', author: 'KtośZBloku', rating: 4, comment: 'Prosty system, dobrze oznaczona kategoria depresantów.', date: currentDate },
      ],
    },
    {
      id: 'v_mgla',
      handle: 'MgłaPsychodeliczna',
      specialty: 'psychedelics',
      rating: 4.8,
      reviewCount: 27,
      completedOrders: 144,
      reliabilityPct: 90,
      deliverySpeedLabel: '45–90 min',
      reviews: [
        { id: 'r4', author: 'Orbita99', rating: 5, comment: 'Pełna dyskrecja w fikcyjnym systemie, wysoka reputacja.', date: currentDate },
      ],
    },
    {
      id: 'v_iskra',
      handle: 'VoltExpress',
      specialty: 'stimulants',
      rating: 4.0,
      reviewCount: 54,
      completedOrders: 267,
      reliabilityPct: 75,
      deliverySpeedLabel: '25–60 min',
      reviews: [
        { id: 'r5', author: 'SzybkiDuch', rating: 3, comment: 'Szybko, ale bywa wyższe ryzyko przechwycenia paczki.', date: currentDate },
      ],
    },
    {
      id: 'v_cień',
      handle: 'CieńPółnocy',
      specialty: 'opioids',
      rating: 3.9,
      reviewCount: 19,
      completedOrders: 94,
      reliabilityPct: 68,
      deliverySpeedLabel: '60–120 min (wysokie ryzyko)',
      reviews: [
        { id: 'r6', author: 'NocnyCień', rating: 4, comment: 'Ryzykowne zamówienia, trzeba uważać na komunikaty.', date: currentDate },
      ],
    },
  ];
}

function generateTransportMissions(currentDate: string, rep: number): TransportMission[] {
  const expires = addDaysISO(currentDate, 3);
  const templates: Array<Omit<TransportMission, 'id' | 'code' | 'status' | 'progressStep' | 'createdDate' | 'expiresDate'>> = [
    {
      scope: 'krajowy',
      title: 'Przewóz przesyłki — trasa krajowa S7',
      origin: 'Warszawa',
      destination: 'Kraków',
      countryLabel: 'Polska (kraj)',
      distanceKm: 295,
      cargoCategoryLabel: 'Paczka o nieznanej zawartości',
      cargoWeightLabel: '3 kg',
      payoutPln: 2600,
      fineIfCaughtPln: 6500,
      prisonDaysIfCaught: 21,
      riskLevel: 'niskie',
      checkpointChancePct: 18,
      reputationDeltaOnSuccess: 4,
      reputationDeltaOnFail: -8,
    },
    {
      scope: 'krajowy',
      title: 'Pilny transport nocny — A2 Zachód',
      origin: 'Łódź',
      destination: 'Poznań',
      countryLabel: 'Polska (kraj)',
      distanceKm: 215,
      cargoCategoryLabel: 'Zabezpieczony ładunek kategorii B',
      cargoWeightLabel: '8 kg',
      payoutPln: 4200,
      fineIfCaughtPln: 12000,
      prisonDaysIfCaught: 45,
      riskLevel: 'średnie',
      checkpointChancePct: 30,
      reputationDeltaOnSuccess: 7,
      reputationDeltaOnFail: -12,
    },
    {
      scope: 'międzynarodowy',
      title: 'Przejazd transgraniczny — kierunek Niemcy',
      origin: 'Szczecin',
      destination: 'Berlin (fikcyjny punkt odbioru)',
      countryLabel: 'Niemcy',
      distanceKm: 155,
      cargoCategoryLabel: 'Ładunek nielegalny (klasa C)',
      cargoWeightLabel: '12 kg',
      payoutPln: 11500,
      fineIfCaughtPln: 28000,
      prisonDaysIfCaught: 90,
      riskLevel: 'wysokie',
      checkpointChancePct: 44,
      reputationDeltaOnSuccess: 12,
      reputationDeltaOnFail: -18,
    },
    {
      scope: 'międzynarodowy',
      title: 'Trasa południowa — granica czeska',
      origin: 'Wrocław',
      destination: 'Praga (fikcyjny punkt odbioru)',
      countryLabel: 'Czechy',
      distanceKm: 270,
      cargoCategoryLabel: 'Ładunek wrażliwy (syntetyki)',
      cargoWeightLabel: '6 kg',
      payoutPln: 8900,
      fineIfCaughtPln: 22000,
      prisonDaysIfCaught: 75,
      riskLevel: 'wysokie',
      checkpointChancePct: 39,
      reputationDeltaOnSuccess: 10,
      reputationDeltaOnFail: -15,
    },
    {
      scope: 'międzynarodowy',
      title: 'Korytarz zachodni — Holandia',
      origin: 'Poznań',
      destination: 'Rotterdam (fikcyjny punkt odbioru)',
      countryLabel: 'Holandia',
      distanceKm: 980,
      cargoCategoryLabel: 'Duża partia hurtowa (wysokie ryzyko)',
      cargoWeightLabel: '25 kg',
      payoutPln: 26500,
      fineIfCaughtPln: 60000,
      prisonDaysIfCaught: 180,
      riskLevel: 'ekstremalne',
      checkpointChancePct: 58,
      reputationDeltaOnSuccess: 18,
      reputationDeltaOnFail: -25,
    },
    {
      scope: 'międzynarodowy',
      title: 'Kanał alpejski — Słowacja / Austria',
      origin: 'Katowice',
      destination: 'Wiedeń (fikcyjny punkt odbioru)',
      countryLabel: 'Austria',
      distanceKm: 390,
      cargoCategoryLabel: 'Przesyłka wysokiego ryzyka',
      cargoWeightLabel: '10 kg',
      payoutPln: 14800,
      fineIfCaughtPln: 36000,
      prisonDaysIfCaught: 120,
      riskLevel: 'wysokie',
      checkpointChancePct: 48,
      reputationDeltaOnSuccess: 14,
      reputationDeltaOnFail: -20,
    },
  ];

  const repBonus = 1 + Math.max(0, rep - 20) * 0.004;
  return templates.map((t, idx) => ({
    ...t,
    id: makeId(`tr${idx}`),
    code: `TR-${String(100 + Math.floor(Math.random() * 899))}`,
    payoutPln: Math.round((t.payoutPln * repBonus) / 100) * 100,
    status: 'available',
    progressStep: 0,
    createdDate: currentDate,
    expiresDate: expires,
  }));
}

export function createInitialPsychoactiveState(currentDate: string): ExtendedPsychoactiveState {
  const randomTag = Math.floor(100 + Math.random() * 899);
  return {
    inventory: {},
    naloxoneCount: 0,
    stats: {},
    activeSessions: [],
    organDamagePct: 0,
    exhaustionPct: 0,
    permanentConsequences: [],
    activeOverdose: null,
    activeHospitalStay: null,
    usageHistory: [],
    poisoningHistory: [],
    hospitalizationHistory: [],
    lastTreatmentDate: null,
    lastJobWarningDate: null,
    totalDosesTaken: 0,
    totalOverdoses: 0,
    totalHospitalizations: 0,
    autoDoseNotice: null,
    unfulfilledCraving: null,
    anonMarket: {
      alias: `Cień_${randomTag}`,
      memberSinceDate: currentDate,
      walletBalancePln: 0,
      reputation: 15,
      completedOrders: 0,
      lostOrders: 0,
      interceptedOrders: 0,
      vendors: createInitialVendors(currentDate),
      orders: [],
      notifications: [
        {
          id: makeId('n'),
          date: currentDate,
          timeMinutes: 600,
          title: 'Witaj w fikcyjnej sieci CichyRynek',
          body: 'Doładuj wirtualny portfel, przeglądaj kategorie i śledź status przesyłek. Uwaga: zamówienia niosą ryzyko zagubienia lub przechwycenia.',
          tone: 'info',
          read: false,
        },
      ],
    },
    transport: {
      lastRefreshedDate: currentDate,
      completedCount: 0,
      failedCount: 0,
      totalEarnedPln: 0,
      reputation: 10,
      missions: generateTransportMissions(currentDate, 10),
    },
  };
}

export function ensurePsychoactiveState(save: SaveGame): ExtendedPsychoactiveState {
  const base = createInitialPsychoactiveState(save.currentDate || '2026-01-01');
  const raw = save.psychoactive;
  if (!raw || typeof raw !== 'object') return base;
  return {
    ...base,
    ...raw,
    inventory: { ...(raw.inventory || {}) },
    stats: { ...(raw.stats || {}) },
    activeSessions: Array.isArray(raw.activeSessions) ? raw.activeSessions : [],
    permanentConsequences: Array.isArray(raw.permanentConsequences) ? raw.permanentConsequences : [],
    usageHistory: Array.isArray(raw.usageHistory) ? raw.usageHistory : [],
    poisoningHistory: Array.isArray(raw.poisoningHistory) ? raw.poisoningHistory : [],
    hospitalizationHistory: Array.isArray(raw.hospitalizationHistory) ? raw.hospitalizationHistory : [],
    autoDoseNotice: raw.autoDoseNotice ?? null,
    unfulfilledCraving: raw.unfulfilledCraving ?? null,
    anonMarket: {
      ...base.anonMarket,
      ...(raw.anonMarket || {}),
      vendors:
        raw.anonMarket && Array.isArray(raw.anonMarket.vendors) && raw.anonMarket.vendors.length > 0
          ? raw.anonMarket.vendors
          : base.anonMarket.vendors,
      orders: raw.anonMarket && Array.isArray(raw.anonMarket.orders) ? raw.anonMarket.orders : [],
      notifications:
        raw.anonMarket && Array.isArray(raw.anonMarket.notifications)
          ? raw.anonMarket.notifications
          : base.anonMarket.notifications,
    },
    transport: {
      ...base.transport,
      ...(raw.transport || {}),
      missions:
        raw.transport && Array.isArray(raw.transport.missions) && raw.transport.missions.length > 0
          ? raw.transport.missions
          : base.transport.missions,
    },
  };
}

function getOrInitUserStats(p: ExtendedPsychoactiveState, id: PsychoactiveId): SubstanceUserStats {
  const existing = p.stats[id];
  if (existing) return existing;
  return {
    tolerance: 0,
    physicalAddiction: 0,
    psychAddiction: 0,
    totalUses: 0,
    lastUsedDate: null,
    lastUsedTimeMinutes: 0,
    cleanDaysStreak: 0,
    withdrawalActive: false,
    withdrawalSeverity: 0,
    overdoseCount: 0,
  };
}

// ============================================================================
// SINGLE UNIFIED HEALTH VITALS CALCULATOR
// ============================================================================

export function computeLiveHealthVitals(save: SaveGame): HealthVitalsSnapshot {
  const p = ensurePsychoactiveState(save);
  const activeSessions = p.activeSessions || [];
  const activeIds = activeSessions.map((s) => s.substanceId);
  const alcoholIntox = clamp(Number(save.intoxicationLevel) || 0, 0, 100);
  const interaction = evaluateSubstanceInteractions(activeIds, alcoholIntox);

  const energy = clamp(Number(save.energy) ?? 80, 0, 100);
  const rest = clamp(Number(save.restLevel) ?? 80, 0, 100);
  const stress = clamp(Number(save.stress) ?? 15, 0, 100);
  const anxiety = clamp(Number(save.anxietyLevel) ?? 5, 0, 100);
  const fitness = clamp(Number(save.fitnessLevel) ?? 60, 0, 100);
  const mood = clamp(Number(save.happiness) ?? 65, 0, 100);
  const existingSymptoms = save.healthAndWelfare?.activeSymptoms || [];

  const capPenalty = p.permanentConsequences.reduce((acc, c) => acc + c.healthCapPenalty, 0);
  const maxHealthCapPct = clamp(100 - capPenalty, 30, 100);

  let heartRate = 72 + (stress > 50 ? (stress - 50) * 0.3 : 0) + (anxiety > 40 ? (anxiety - 40) * 0.25 : 0);
  let respiration = 100;
  let consciousness = 100;
  let temperature = 36.6;
  let drivingImpairment = alcoholIntox >= 15 ? Math.min(100, alcoholIntox * 1.15) : 0;
  const sideEffectsSet = new Set<SideEffectId>();
  const poisoningSymptoms: string[] = [];

  for (const session of activeSessions) {
    const spec = PSYCHOACTIVE_CATALOG[session.substanceId];
    if (!spec) continue;
    const phase = spec.phases[session.currentPhase];
    const mult = clamp(session.intensity, 0.35, 2.2);
    heartRate += phase.heartRateDelta * mult;
    respiration += phase.respirationDelta * mult;
    consciousness += phase.consciousnessDelta * mult;
    temperature += phase.temperatureDelta * mult;
    drivingImpairment = Math.max(drivingImpairment, phase.drivingImpairment * Math.min(1.4, mult));
    for (const se of phase.activeSideEffects) sideEffectsSet.add(se);
  }

  // Apply mixing penalties
  respiration -= interaction.respirationPenalty;
  heartRate += interaction.heartRiskDelta;
  consciousness -= interaction.consciousnessPenalty;
  temperature += interaction.temperaturePenalty;

  // Apply alcohol depressant effect if intoxicated
  if (alcoholIntox >= 20) {
    consciousness -= (alcoholIntox - 15) * 0.25;
    respiration -= Math.max(0, alcoholIntox - 40) * 0.22;
  }

  // Withdrawal effects
  let maxWithdrawal = 0;
  for (const id of PSYCHOACTIVE_IDS) {
    const st = p.stats[id];
    if (st && st.withdrawalActive && st.withdrawalSeverity > 0) {
      maxWithdrawal = Math.max(maxWithdrawal, st.withdrawalSeverity);
      sideEffectsSet.add('withdrawal_symptoms');
      if (st.withdrawalSeverity >= 30) {
        sideEffectsSet.add('tremor');
        sideEffectsSet.add('sweating');
        sideEffectsSet.add('insomnia');
      }
      if (st.withdrawalSeverity >= 55) {
        sideEffectsSet.add('nausea_vomiting');
        sideEffectsSet.add('depressed_mood');
        heartRate += 12;
      }
    }
  }

  // Existing clinic symptoms integration (single health system)
  for (const sym of existingSymptoms) {
    const lbl = `${sym.id} ${sym.label}`.toLowerCase();
    if (lbl.includes('respir') || lbl.includes('flu') || lbl.includes('kaszel') || lbl.includes('oddech')) {
      respiration -= sym.severity * 0.12;
    }
    if (lbl.includes('fever') || lbl.includes('infect') || lbl.includes('gorączk')) {
      temperature += sym.severity * 0.018;
    }
    if (lbl.includes('exhaust') || lbl.includes('burnout') || lbl.includes('zmęcz') || lbl.includes('wypal')) {
      consciousness -= sym.severity * 0.1;
    }
  }

  // Active overdose overrides live vitals to critical readings
  if (p.activeOverdose) {
    heartRate = p.activeOverdose.heartRateBpm;
    respiration = p.activeOverdose.respirationPct;
    consciousness = p.activeOverdose.consciousnessPct;
    poisoningSymptoms.push(...p.activeOverdose.symptoms);
    sideEffectsSet.add('respiratory_depression');
    sideEffectsSet.add('confusion');
  }

  if (p.organDamagePct >= 25) sideEffectsSet.add('organ_damage');

  // Legacy substances integration
  if ((save.substances?.cannabisPhaseMinutesLeft || 0) > 0) {
    drivingImpairment = Math.max(drivingImpairment, 45);
    sideEffectsSet.add('time_distortion');
    sideEffectsSet.add('concentration_loss');
  }
  if ((save.substances?.powderPhaseMinutesLeft || 0) > 0) {
    heartRate += 22;
    drivingImpairment = Math.max(drivingImpairment, 55);
    sideEffectsSet.add('tachycardia');
  }

  // Collect poisoning symptom descriptions
  if (respiration < 72) poisoningSymptoms.push('Niebezpiecznie płytki lub spowolniony oddech');
  if (heartRate >= 125) poisoningSymptoms.push('Poważna tachykardia (bardzo szybkie tętno)');
  if (heartRate <= 50) poisoningSymptoms.push('Groźna bradykardia (zbyt wolne tętno)');
  if (consciousness < 65) poisoningSymptoms.push('Zaburzenia świadomości / ryzyko utraty przytomności');
  if (temperature >= 38.6) poisoningSymptoms.push('Przegrzanie organizmu (hipertermia)');
  if (interaction.riskLevel === 'krytyczny' || interaction.riskLevel === 'ekstremalny') {
    poisoningSymptoms.push(interaction.summaryLabel);
  }
  if (maxWithdrawal >= 40) poisoningSymptoms.push('Silny zespół odstawienny');

  const exhaustionPct = clamp(
    Math.round(p.exhaustionPct * 0.65 + (100 - energy) * 0.2 + (100 - rest) * 0.15),
    0,
    100
  );

  const clinicPenalty = existingSymptoms.reduce((acc, s) => acc + s.severity * 0.18, 0);
  const physicalConditionPct = clamp(
    Math.round(
      (fitness * 0.4 + energy * 0.35 + rest * 0.25) -
        p.organDamagePct * 0.45 -
        maxWithdrawal * 0.2 -
        clinicPenalty -
        (p.activeOverdose ? 38 : 0) -
        (100 - respiration) * 0.35
    ),
    0,
    maxHealthCapPct
  );

  const mentalConditionPct = clamp(
    Math.round(
      (mood * 0.45 + (100 - stress) * 0.3 + (100 - anxiety) * 0.25) -
        maxWithdrawal * 0.22 -
        (interaction.severityScore >= 70 ? 18 : 0) -
        (p.activeOverdose ? 35 : 0)
    ),
    0,
    100
  );

  const rawHealth =
    physicalConditionPct * 0.58 +
    mentalConditionPct * 0.22 +
    Math.min(respiration, 100) * 0.12 +
    Math.min(consciousness, 100) * 0.08 -
    (p.activeOverdose ? 22 : 0) -
    (p.activeHospitalStay ? 12 : 0);

  const overallHealthPct = clamp(Math.round(rawHealth), 0, maxHealthCapPct);

  const policeRiskBonusPct = clamp(
    Math.round(
      drivingImpairment * 0.55 +
        (activeSessions.length > 0 ? 14 : 0) +
        (p.anonMarket.interceptedOrders * 8) +
        (p.transport.failedCount * 10)
    ),
    0,
    100
  );

  let currentThreatLevel: HealthVitalsSnapshot['currentThreatLevel'] = 'brak';
  let currentThreatLabel = 'Stabilny — brak bezpośredniego zagrożenia życia';
  let recommendedAction = 'Dbaj o sen, regenerację i unikaj ryzykownych substancji.';

  if (p.activeOverdose || respiration < 55 || consciousness < 38 || overallHealthPct <= 18) {
    currentThreatLevel = 'krytyczny';
    currentThreatLabel = 'KRYTYCZNE ZAGROŻENIE ŻYCIA — ryzyko zatrzymania oddechu lub śpiączki';
    recommendedAction = 'Natychmiast wezwij pogotowie (112) lub podaj Nalokson (przy opioidach)!';
  } else if (
    interaction.riskLevel === 'ekstremalny' ||
    interaction.riskLevel === 'krytyczny' ||
    respiration < 72 ||
    heartRate >= 135 ||
    heartRate <= 48 ||
    overallHealthPct <= 35
  ) {
    currentThreatLevel = 'wysoki';
    currentThreatLabel = 'Wysokie zagrożenie zatruciem lub powikłaniami krążeniowymi';
    recommendedAction = 'Przerwij przyjmowanie substancji, monitoruj oddech i rozważ wizytę na SOR / lekarza.';
  } else if (
    maxWithdrawal >= 35 ||
    activeSessions.length > 0 ||
    existingSymptoms.length > 0 ||
    overallHealthPct <= 58 ||
    exhaustionPct >= 70
  ) {
    currentThreatLevel = 'podwyższony';
    currentThreatLabel = 'Podwyższone obciążenie organizmu';
    recommendedAction = 'Odpocznij, nawadniaj się. Przy objawach odstawienia umów lekarza lub detoks.';
  } else if (p.organDamagePct >= 15 || overallHealthPct <= 75) {
    currentThreatLevel = 'niski';
    currentThreatLabel = 'Umiarkowane zmęczenie / wczesne obciążenie narządów';
    recommendedAction = 'Ogranicz używki i popraw kondycję oraz sen.';
  }

  const healthStatusLabel =
    overallHealthPct >= 82
      ? 'Bardzo dobry'
      : overallHealthPct >= 62
        ? 'Dobry'
        : overallHealthPct >= 42
          ? 'Osłabiony'
          : overallHealthPct >= 22
            ? 'Poważny'
            : 'Krytyczny';

  return {
    overallHealthPct,
    maxHealthCapPct,
    physicalConditionPct,
    mentalConditionPct,
    heartRateBpm: Math.round(clamp(heartRate, 28, 210)),
    respirationPct: Math.round(clamp(respiration, 5, 100)),
    consciousnessPct: Math.round(clamp(consciousness, 0, 100)),
    temperatureC: Math.round(clamp(temperature, 34.5, 42.0) * 10) / 10,
    exhaustionPct,
    organDamagePct: Math.round(clamp(p.organDamagePct, 0, 100)),
    drivingImpairmentPct: Math.round(clamp(drivingImpairment, 0, 100)),
    policeRiskBonusPct,
    activeSideEffects: Array.from(sideEffectsSet),
    poisoningSymptoms,
    currentThreatLevel,
    currentThreatLabel,
    interaction,
    healthStatusLabel,
    recommendedAction,
  };
}

export function getTotalPsychoactiveDrivingImpairment(save: SaveGame): number {
  return computeLiveHealthVitals(save).drivingImpairmentPct;
}

export function getPsychoactivePoliceRiskBonus(save: SaveGame): number {
  return computeLiveHealthVitals(save).policeRiskBonusPct;
}

// ============================================================================
// PERMANENT DEATH (ZGON)
// ============================================================================

export function triggerPermanentDeath(
  save: SaveGame,
  reason: PermanentDeathReason,
  customCauseLabel?: string,
  customSummary?: string
): SaveGame {
  const p = ensurePsychoactiveState(save);
  const bYear = Number((save.birthDate || '2006-01-01').slice(0, 4)) || 2006;
  const bMonth = Number((save.birthDate || '2006-01-01').slice(5, 7)) || 1;
  const cYear = Number((save.currentDate || '2026-01-01').slice(0, 4)) || 2026;
  const cMonth = Number((save.currentDate || '2026-01-01').slice(5, 7)) || 1;
  const totalMonths = Math.max(0, (cYear - bYear) * 12 + (cMonth - bMonth));
  const ageYears = Math.floor(totalMonths / 12);
  const ageMonths = totalMonths % 12;

  const netWorth = Math.round(
    (save.bankBalance || 0) +
      (save.cashBalance || 0) +
      (save.savingsBalance || 0) +
      (save.underBedCash || 0) +
      (save.tableCash || 0)
  );

  const achievements: string[] = [];
  if (save.graduatedHighSchool) achievements.push('Ukończona szkoła średnia');
  if (save.hasDrivingLicense) achievements.push('Zdobyte prawo jazdy');
  if ((save.ownedCars?.length || 0) > 0) achievements.push(`Posiadane pojazdy: ${save.ownedCars.length}`);
  if ((save.monthsWorkedTotal || 0) >= 1) achievements.push(`Staż pracy: ${save.monthsWorkedTotal} mies.`);
  if (netWorth >= 50000) achievements.push(`Zgromadzony majątek: ${netWorth.toLocaleString('pl-PL')} zł`);
  if (p.transport.completedCount > 0) achievements.push(`Ukończone zlecenia transportowe: ${p.transport.completedCount}`);
  if (achievements.length === 0) achievements.push('Rozpoczęty rozdział życiowy w mieście');

  const lastEvents = (save.events || []).slice(0, 6).map((e) => `${e.date}: ${e.title}`);
  const causeLabel = customCauseLabel || getDeathReasonLabelPL(reason);
  const summary =
    customSummary ||
    `${save.playerName} zmarł(a) w wieku ${ageYears} lat (${ageMonths} mies.). Przyczyna: ${causeLabel}.`;
  const lifeSummary = `Przeżyte lata: ${ageYears} lat i ${ageMonths} mies. | Majątek w chwili zgonu: ${netWorth.toLocaleString(
    'pl-PL'
  )} zł | Zatrucia: ${p.totalOverdoses} | Hospitalizacje: ${p.totalHospitalizations}.`;

  archiveDeceasedCharacter({
    pesel: save.pesel,
    playerName: save.playerName,
    createdAt: save.createdAt,
    birthDate: save.birthDate,
    deathDate: save.currentDate,
    deathTimeMinutes: save.currentTimeMinutes,
    ageYears,
    ageMonths,
    reason,
    causeLabel,
    summary,
    lifeSummary,
    achievements,
    lastEvents,
    netWorthAtDeath: netWorth,
    overdoseCount: p.totalOverdoses,
    hospitalizationsCount: p.totalHospitalizations,
  });

  const updatedPsycho: ExtendedPsychoactiveState = {
    ...p,
    activeOverdose: null,
    activeHospitalStay: null,
    poisoningHistory:
      p.activeOverdose
        ? [
            {
              id: makeId('ph'),
              date: save.currentDate,
              timeMinutes: save.currentTimeMinutes,
              substances: p.activeOverdose.substanceIds.map((id) => PSYCHOACTIVE_CATALOG[id].name),
              severity: 'śmiertelne' as const,
              cause: causeLabel,
              outcome: 'Zgon mimo prób ratowania / brak reakcji organizmu.',
              naloxoneUsed: p.activeOverdose.naloxoneAdministered,
              ambulanceCalled: p.activeOverdose.ambulanceCalled,
            },
            ...p.poisoningHistory,
          ].slice(0, 40)
        : p.poisoningHistory,
  };

  return {
    ...save,
    energy: 0,
    psychoactive: updatedPsycho,
    careerEnded: {
      reason,
      date: save.currentDate,
      timeMinutes: save.currentTimeMinutes,
      speedKmh: 0,
      carLabel: '',
      locationLabel: 'Miasto / Szpital',
      hadSeatbelt: true,
      summary,
      causeLabel,
      ageYears,
      ageMonths,
      lifeSummary,
      achievements,
      lastEvents,
      netWorthAtDeath: netWorth,
      overdoseCount: p.totalOverdoses,
      hospitalizationsCount: p.totalHospitalizations,
    },
  };
}

// ============================================================================
// TAKING A DOSE, INTERACTIONS & OVERDOSE
// ============================================================================

function toEpochMinutes(dateISO: string, timeMinutes: number): number {
  const ms = Date.parse(`${dateISO}T00:00:00Z`);
  const days = Number.isFinite(ms) ? Math.floor(ms / 86400000) : 0;
  return days * 1440 + Math.floor(timeMinutes || 0);
}

export function isStronglyAddictiveSubstance(id: PsychoactiveId): boolean {
  const spec = PSYCHOACTIVE_CATALOG[id];
  return Boolean(spec && (spec.addictionPotential >= 75 || (spec.dangerLevel >= 4 && spec.addictionPotential >= 70)));
}

export function getMicroDoseUnits(id: PsychoactiveId): number {
  const spec = PSYCHOACTIVE_CATALOG[id];
  return Math.max(0.1, round1(spec.defaultDose * 0.35));
}

export function computeOverdoseRiskProfile(
  save: SaveGame,
  substanceId: PsychoactiveId,
  doseUnits?: number
): {
  overdoseScore: number;
  effectiveThreshold: number;
  toleranceReductionPct: number;
} {
  const spec = PSYCHOACTIVE_CATALOG[substanceId];
  const p = ensurePsychoactiveState(save);
  const prevStats = getOrInitUserStats(p, substanceId);
  const prevVitals = computeLiveHealthVitals(save);
  const dose = Math.max(0.1, round1(doseUnits ?? spec.defaultDose));

  const tolNorm = clamp(prevStats.tolerance / 100, 0, 1);
  const tolFactor = 1 + tolNorm * 2.2;
  const tolRiskDamping = 1 - tolNorm * 0.62;
  const effectiveThreshold = round1(spec.overdoseThreshold * tolFactor);

  const activeSameDose =
    p.activeSessions
      .filter((s) => s.substanceId === substanceId)
      .reduce((sum, s) => sum + s.doseUnits, 0) + dose;
  const allActiveIds = Array.from(new Set([...p.activeSessions.map((s) => s.substanceId), substanceId]));
  const alcoholIntox = clamp(Number(save.intoxicationLevel) || 0, 0, 100);
  const interaction = evaluateSubstanceInteractions(allActiveIds, alcoholIntox);

  const healthRiskMult = prevVitals.overallHealthPct < 45 ? 1.65 : prevVitals.overallHealthPct < 65 ? 1.25 : 1.0;
  const priorOdMult = 1 + Math.min(0.6, p.totalOverdoses * 0.14);
  const doseRatio = activeSameDose / Math.max(0.5, effectiveThreshold);
  const overdoseScore =
    (doseRatio * interaction.overdoseRiskBoost * healthRiskMult * priorOdMult +
      (spec.isOpioid && interaction.riskLevel === 'ekstremalny' ? 1.15 : 0)) *
    tolRiskDamping;

  return {
    overdoseScore: Math.round(overdoseScore * 1000) / 1000,
    effectiveThreshold,
    toleranceReductionPct: Math.round((1 - tolRiskDamping / tolFactor) * 100),
  };
}

function isPsychoactiveAutoUseBlocked(save: SaveGame): string | null {
  if (save.careerEnded) return 'Postać nie żyje.';
  const p = ensurePsychoactiveState(save);
  if (p.activeOverdose) return 'Trwa stan przedawkowania / akcja ratunkowa.';
  if (p.activeHospitalStay) return 'Pobyt w szpitalu blokuje dostęp do substancji.';
  if ((save.legal?.prisonSentence?.remainingMinutes || 0) > 0 || (save.legal?.pretrialDetention?.remainingMinutes || 0) > 0) {
    return 'Osadzenie w zakładzie karnym / areszcie uniemożliwia zdobycie dawki.';
  }
  if (save.legal?.activeHeavyArrestProcedure) {
    return 'Zatrzymanie przez policję uniemożliwia zażycie dawki.';
  }
  return null;
}

function purchasePsychoactivePackIfAffordable(
  save: SaveGame,
  substanceId: PsychoactiveId
): {
  purchased: boolean;
  nextState: SaveGame;
  unitsAdded: number;
  costPln: number;
  paymentSourceLabel?: 'gotówka' | 'konto' | 'portfel CichyRynek';
} {
  const spec = PSYCHOACTIVE_CATALOG[substanceId];
  const p = ensurePsychoactiveState(save);
  const packUnits = spec.defaultDose;
  const costPln = Math.max(1, Math.round(spec.basePricePln));

  const walletAvail = p.anonMarket.walletBalancePln || 0;
  const cashAvail = save.cashBalance || 0;
  const bankAvail = save.bankBalance || 0;

  let nextSave: SaveGame = save;
  let paymentSourceLabel: 'gotówka' | 'konto' | 'portfel CichyRynek' | undefined;

  if (walletAvail >= costPln) {
    nextSave = {
      ...save,
      psychoactive: {
        ...p,
        inventory: {
          ...p.inventory,
          [substanceId]: round1((p.inventory[substanceId] || 0) + packUnits),
        },
        anonMarket: {
          ...p.anonMarket,
          walletBalancePln: round1(walletAvail - costPln),
        },
      },
    };
    paymentSourceLabel = 'portfel CichyRynek';
  } else if (cashAvail >= costPln) {
    nextSave = {
      ...save,
      cashBalance: round1(cashAvail - costPln),
      psychoactive: {
        ...p,
        inventory: {
          ...p.inventory,
          [substanceId]: round1((p.inventory[substanceId] || 0) + packUnits),
        },
      },
    };
    paymentSourceLabel = 'gotówka';
  } else if (bankAvail >= costPln) {
    const nextBank = round1(bankAvail - costPln);
    nextSave = {
      ...save,
      bankBalance: nextBank,
      balance: nextBank,
      transactions: appendBankTx(save, `Szybki zakup (${spec.shortName})`, 'Płatność automatyczna', -costPln, 'living'),
      psychoactive: {
        ...p,
        inventory: {
          ...p.inventory,
          [substanceId]: round1((p.inventory[substanceId] || 0) + packUnits),
        },
      },
    };
    paymentSourceLabel = 'konto';
  } else if (cashAvail + bankAvail >= costPln) {
    const bankPart = round1(costPln - cashAvail);
    const nextBank = round1(bankAvail - bankPart);
    nextSave = {
      ...save,
      cashBalance: 0,
      bankBalance: nextBank,
      balance: nextBank,
      transactions: appendBankTx(save, `Szybki zakup (${spec.shortName})`, 'Płatność automatyczna', -bankPart, 'living'),
      psychoactive: {
        ...p,
        inventory: {
          ...p.inventory,
          [substanceId]: round1((p.inventory[substanceId] || 0) + packUnits),
        },
      },
    };
    paymentSourceLabel = 'konto';
  } else {
    return { purchased: false, nextState: save, unitsAdded: 0, costPln: 0 };
  }

  return {
    purchased: true,
    nextState: nextSave,
    unitsAdded: packUnits,
    costPln,
    paymentSourceLabel,
  };
}

export function takePsychoactiveDose(
  save: SaveGame,
  substanceId: PsychoactiveId,
  doseUnits?: number,
  options?: { isAutoMicroDose?: boolean }
): { nextState: SaveGame; message: string; triggeredOverdose: boolean } {
  if (save.careerEnded) {
    return { nextState: save, message: 'Postać nie żyje (ZGON).', triggeredOverdose: false };
  }
  const spec = PSYCHOACTIVE_CATALOG[substanceId];
  const p = ensurePsychoactiveState(save);
  const minAllowedDose = Math.max(0.1, round1(spec.defaultDose * 0.25));
  const dose = round1(Math.max(minAllowedDose, doseUnits ?? spec.defaultDose));
  const owned = Number(p.inventory[substanceId] || 0);
  if (owned + 0.001 < dose) {
    return {
      nextState: save,
      message: `Brak wystarczającej ilości (${spec.name}). Posiadasz: ${owned} ${spec.unitLabel}.`,
      triggeredOverdose: false,
    };
  }

  const prevVitals = computeLiveHealthVitals(save);
  const prevStats = getOrInitUserStats(p, substanceId);
  const tolNorm = clamp(prevStats.tolerance / 100, 0, 1);
  // Higher tolerance visibly expands the organism's threshold and dampens acute poisoning risk
  const tolFactor = 1 + tolNorm * 2.2;
  const tolRiskDamping = 1 - tolNorm * 0.62;
  const intensity = clamp((dose / spec.defaultDose) / (0.85 + prevStats.tolerance * 0.011), 0.28, 2.5);

  // Strongly addictive substances hook the player practically after the very first dose
  const singleUseJumpMap: Partial<Record<PsychoactiveId, { bar: number; phys: number; psych: number }>> = {
    fentanyl: { bar: 76, phys: 78, psych: 74 },
    heroina: { bar: 74, phys: 74, psych: 72 },
    crack: { bar: 72, phys: 64, psych: 78 },
    crystal_meth: { bar: 72, phys: 62, psych: 76 },
    oksykodon: { bar: 62, phys: 64, psych: 58 },
    morfina: { bar: 56, phys: 58, psych: 52 },
    kokaina: { bar: 55, phys: 44, psych: 62 },
    metadon: { bar: 54, phys: 56, psych: 48 },
    xanax: { bar: 52, phys: 48, psych: 54 },
    klonazepam: { bar: 50, phys: 48, psych: 50 },
    amfetamina: { bar: 48, phys: 40, psych: 56 },
    diazepam: { bar: 46, phys: 44, psych: 46 },
    ghb: { bar: 46, phys: 44, psych: 48 },
  };
  const jumpCfg = singleUseJumpMap[substanceId];
  const isStrongAddictive = isStronglyAddictiveSubstance(substanceId);
  const prevGlobalAddiction = save.addictionLevel || 0;
  const triggeredInstantStrongAddiction = Boolean(
    (jumpCfg && jumpCfg.bar >= 40 && prevGlobalAddiction < 40) ||
      (isStrongAddictive && !prevStats.hookedAfterFirstUse && prevStats.totalUses === 0)
  );

  const nextInventory = { ...p.inventory, [substanceId]: round1(Math.max(0, owned - dose)) };
  const doseRatioToDefault = dose / Math.max(0.1, spec.defaultDose);
  const rawPhys = clamp(
    round1(prevStats.physicalAddiction + spec.physicalAddictionGain * Math.max(0.5, doseRatioToDefault)),
    0,
    100
  );
  const rawPsych = clamp(
    round1(prevStats.psychAddiction + spec.psychAddictionGain * Math.max(0.5, doseRatioToDefault)),
    0,
    100
  );
  const toleranceAdaptationGain =
    spec.toleranceBuildGain * Math.max(0.45, doseRatioToDefault) +
    (prevStats.totalUses > 0 ? Math.min(3.5, prevStats.totalUses * 0.35) : 0);

  const nowTotalMinutes = toEpochMinutes(save.currentDate, save.currentTimeMinutes);
  const nextStats: SubstanceUserStats = {
    ...prevStats,
    tolerance: clamp(round1(prevStats.tolerance + toleranceAdaptationGain), 0, 100),
    physicalAddiction: jumpCfg ? Math.max(rawPhys, jumpCfg.phys) : rawPhys,
    psychAddiction: jumpCfg ? Math.max(rawPsych, jumpCfg.psych) : rawPsych,
    totalUses: prevStats.totalUses + 1,
    lastUsedDate: save.currentDate,
    lastUsedTimeMinutes: save.currentTimeMinutes,
    cleanDaysStreak: 0,
    withdrawalActive: false,
    withdrawalSeverity: Math.max(0, prevStats.withdrawalSeverity - 45),
    hookedAfterFirstUse: prevStats.hookedAfterFirstUse || isStrongAddictive,
    lastAutoDoseTotalMinutes: options?.isAutoMicroDose ? nowTotalMinutes : prevStats.lastAutoDoseTotalMinutes,
  };

  const session: ActiveSubstanceSession = {
    id: makeId('ses'),
    substanceId,
    doseUnits: dose,
    startedDate: save.currentDate,
    startedTimeMinutes: save.currentTimeMinutes,
    elapsedMinutes: 0,
    currentPhase: 'onset',
    phaseProgressPct: 0,
    totalDurationMinutes: getTotalPhaseMinutes(spec),
    intensity,
  };

  const nextActiveSessions = [...p.activeSessions, session];
  const allActiveIds = nextActiveSessions.map((s) => s.substanceId);
  const alcoholIntox = clamp(Number(save.intoxicationLevel) || 0, 0, 100);
  const interaction = evaluateSubstanceInteractions(allActiveIds, alcoholIntox);

  // Calculate cumulative dose of this substance currently active
  const activeSameDose = nextActiveSessions
    .filter((s) => s.substanceId === substanceId)
    .reduce((sum, s) => sum + s.doseUnits, 0);

  // Evaluate overdose probability (adapted tolerance strongly reduces poisoning/overdose risk)
  const healthRiskMult = prevVitals.overallHealthPct < 45 ? 1.65 : prevVitals.overallHealthPct < 65 ? 1.25 : 1.0;
  const priorOdMult = 1 + Math.min(0.6, p.totalOverdoses * 0.14);
  const effectiveThreshold = spec.overdoseThreshold * tolFactor;
  const doseRatio = activeSameDose / Math.max(0.5, effectiveThreshold);
  let overdoseScore =
    (doseRatio * interaction.overdoseRiskBoost * healthRiskMult * priorOdMult +
      (spec.isOpioid && interaction.riskLevel === 'ekstremalny' ? 1.15 : 0)) *
    tolRiskDamping;

  if (options?.isAutoMicroDose && interaction.riskLevel !== 'ekstremalny' && doseRatioToDefault <= 0.5) {
    overdoseScore = Math.min(overdoseScore, 0.72);
  }

  let triggeredOverdose = false;
  let odEvent: OverdoseEventState | null = p.activeOverdose;

  const extremeMixProb = clamp(0.72 * (1 - tolNorm * 0.55), 0.18, 0.72);
  const criticalMixProb = clamp(0.42 * (1 - tolNorm * 0.58), 0.1, 0.42);
  if (overdoseScore >= 1.18 || (interaction.riskLevel === 'ekstremalny' && Math.random() < extremeMixProb)) {
    triggeredOverdose = true;
  } else if (overdoseScore >= 0.88 && Math.random() < (overdoseScore - 0.76) * 0.82) {
    triggeredOverdose = true;
  } else if (interaction.riskLevel === 'krytyczny' && Math.random() < criticalMixProb) {
    triggeredOverdose = true;
  }

  let nextSave: SaveGame = save;
  const organHit =
    spec.organDamagePerUse *
    doseRatioToDefault *
    (1 - tolNorm * 0.35) *
    (interaction.severityScore >= 70 ? 1.8 : 1);

  if (triggeredOverdose) {
    const involvesOpioid = allActiveIds.some((id) => PSYCHOACTIVE_CATALOG[id].isOpioid);
    const involvesAlcohol = alcoholIntox >= 15;
    const isCritical =
      interaction.riskLevel === 'ekstremalny' ||
      interaction.riskLevel === 'krytyczny' ||
      spec.isOpioid ||
      overdoseScore >= 1.5;

    const symptoms: string[] = [];
    if (involvesOpioid || interaction.respirationPenalty >= 20) {
      symptoms.push('Skrajnie spowolniony i płytki oddech');
    }
    if (spec.isStimulant) {
      symptoms.push('Gwałtowne kołatanie serca i bóle w klatce piersiowej');
      symptoms.push('Silne drgawki i nadmierna potliwość');
    } else {
      symptoms.push('Nagła utrata przytomności lub brak reakcji na bodźce');
    }
    if (interaction.warnings.length > 0) {
      symptoms.push('Objawy ciężkiego zatrucia mieszanką substancji');
    }

    const baseSurvival = isCritical ? 54 : 74;
    const survivalChancePct = clamp(
      Math.round(
        baseSurvival -
          interaction.fatalChanceBoost * 38 -
          (100 - prevVitals.overallHealthPct) * 0.25 -
          p.organDamagePct * 0.22 +
          Math.round(tolNorm * 14) +
          (p.naloxoneCount > 0 && involvesOpioid ? 6 : 0)
      ),
      12,
      92
    );

    odEvent = {
      id: makeId('od'),
      startedDate: save.currentDate,
      startedTimeMinutes: save.currentTimeMinutes,
      substanceIds: Array.from(new Set(allActiveIds)),
      involvesOpioid,
      involvesAlcohol,
      severity: isCritical ? 'krytyczne' : 'ciężkie',
      causeSummary:
        interaction.warnings.length > 0
          ? `${spec.name} + niebezpieczna interakcja (${interaction.summaryLabel})`
          : `Przedawkowanie: ${spec.name} (${dose} ${spec.unitLabel})`,
      symptoms,
      consciousnessPct: isCritical ? 22 : 42,
      respirationPct: involvesOpioid ? (isCritical ? 28 : 48) : isCritical ? 58 : 74,
      heartRateBpm: spec.isStimulant ? 168 : involvesOpioid ? 42 : 52,
      seizures: spec.isStimulant || interaction.severityScore >= 80 || Math.random() < 0.35,
      stage: 'crisis',
      naloxoneAdministered: false,
      naloxoneEffective: false,
      bystanderAttempted: false,
      bystanderHelped: false,
      ambulanceCalled: false,
      ambulanceMinutesEta: 0,
      diagnosticsResults: [],
      logMessages: [
        `${fmtTime(save.currentTimeMinutes)} — Wystąpiło ostre przedawkowanie / zatrucie (${spec.name}).`,
        ...interaction.warnings.slice(0, 2),
      ],
      survivalChancePct,
      minutesInCrisis: 0,
    };

    nextStats.overdoseCount += 1;
  }

  const usageEntry: UsageHistoryEntry = {
    id: makeId('uh'),
    date: save.currentDate,
    timeMinutes: save.currentTimeMinutes,
    substanceId,
    substanceName: spec.name,
    doseUnits: dose,
    wasMixed: allActiveIds.length >= 2 || alcoholIntox >= 15,
    interactionSummary: interaction.warnings.length > 0 ? interaction.summaryLabel : undefined,
  };

  const nextPsycho: ExtendedPsychoactiveState = {
    ...p,
    inventory: nextInventory,
    stats: { ...p.stats, [substanceId]: nextStats },
    activeSessions: nextActiveSessions,
    organDamagePct: clamp(round1(p.organDamagePct + organHit), 0, 100),
    activeOverdose: odEvent,
    usageHistory: [usageEntry, ...p.usageHistory].slice(0, 80),
    totalDosesTaken: p.totalDosesTaken + 1,
    totalOverdoses: triggeredOverdose ? p.totalOverdoses + 1 : p.totalOverdoses,
    unfulfilledCraving: null,
    autoDoseNotice: options?.isAutoMicroDose ? p.autoDoseNotice : null,
  };

  nextSave = { ...nextSave, psychoactive: nextPsycho };

  // Sync with existing addiction system (single integrated addiction bar)
  const addRes = applyAddictionTrigger(nextSave, 'substances', {
    doseGrams: dose,
    isHardSubstance: spec.dangerLevel >= 3 || isStrongAddictive,
    isOverdose: triggeredOverdose,
    minJumpLevel: jumpCfg?.bar,
    itemId: substanceId,
  });
  nextSave = addRes.nextState;

  // Apply mild family trust hit if high addiction is visible
  if ((nextSave.addictionLevel || 0) >= 60 && Math.random() < 0.28) {
    nextSave = { ...nextSave, trust: clamp((nextSave.trust || 50) - 2, 0, 100) };
  }

  const instantAddictionNote = triggeredInstantStrongAddiction
    ? ` Postać uzależniła się już po pierwszym razie (${Math.round(nextSave.addictionLevel || 0)}%) — od teraz może samowolnie kupować i zażywać małe dawki!`
    : '';

  nextSave = appendEvent(nextSave, {
    date: save.currentDate,
    title: triggeredOverdose
      ? `🚨 PRZEDAWKOWANIE: ${spec.name}`
      : triggeredInstantStrongAddiction
        ? `🟠 Natychmiastowe uzależnienie: ${spec.name}`
        : options?.isAutoMicroDose
          ? `${spec.icon} Automatycznie zażyto małą dawkę: ${spec.name}`
          : `Użyto substancji: ${spec.name}`,
    description: triggeredOverdose
      ? `Stan krytyczny! ${odEvent?.causeSummary}. Natychmiast podejmij akcję ratunkową.${instantAddictionNote}`
      : `Dawka: ${dose} ${spec.unitLabel}. Tolerancja: ${Math.round(nextStats.tolerance)}% (mniejsze ryzyko zatrucia).${instantAddictionNote} ${interaction.warnings.length > 0 ? interaction.summaryLabel : ''}`,
    tone: triggeredOverdose ? 'negative' : triggeredInstantStrongAddiction || interaction.severityScore >= 70 ? 'warning' : 'neutral',
  });

  const msg = triggeredOverdose
    ? `🚨 KRYTYCZNE PRZEDAWKOWANIE (${spec.name})! Uruchomiono procedurę ratunkową.${instantAddictionNote}`
    : `Przyjęto ${dose} ${spec.unitLabel} — ${spec.name}. Tolerancja: ${Math.round(nextStats.tolerance)}%.${instantAddictionNote}${
        interaction.warnings.length > 0 ? ` UWAGA: ${interaction.summaryLabel}!` : ''
      }`;

  return { nextState: nextSave, message: msg, triggeredOverdose };
}

export function dismissAutoDoseNotice(save: SaveGame): SaveGame {
  const p = ensurePsychoactiveState(save);
  if (!p.autoDoseNotice) return save;
  return {
    ...save,
    psychoactive: {
      ...p,
      autoDoseNotice: null,
    },
  };
}

export function takeMoreCravedSubstance(
  save: SaveGame,
  substanceId: PsychoactiveId
): { nextState: SaveGame; message: string; triggeredOverdose: boolean } {
  const blocked = isPsychoactiveAutoUseBlocked(save);
  const spec = PSYCHOACTIVE_CATALOG[substanceId];
  const p = ensurePsychoactiveState(save);
  if (blocked) {
    const nextStats = p.stats[substanceId];
    const sev = clamp(
      Math.round(Math.max(nextStats?.physicalAddiction || 0, nextStats?.psychAddiction || 0, 75)),
      65,
      100
    );
    return {
      nextState: {
        ...save,
        psychoactive: {
          ...p,
          autoDoseNotice: null,
          unfulfilledCraving: {
            substanceId,
            substanceName: spec.name,
            icon: spec.icon,
            reason: blocked,
            severityPct: sev,
          },
        },
      },
      message: `${blocked} Silny głód substancji (${spec.name}) narasta.`,
      triggeredOverdose: false,
    };
  }

  let working = save;
  const extraDose = spec.defaultDose;
  const owned = Number(ensurePsychoactiveState(working).inventory[substanceId] || 0);
  if (owned + 0.001 < extraDose) {
    const buyRes = purchasePsychoactivePackIfAffordable(working, substanceId);
    if (buyRes.purchased) {
      working = buyRes.nextState;
    } else if (owned < Math.max(0.1, round1(spec.defaultDose * 0.25))) {
      const nextStats = p.stats[substanceId];
      const sev = clamp(
        Math.round(Math.max(nextStats?.physicalAddiction || 0, nextStats?.psychAddiction || 0, 78)),
        65,
        100
      );
      return {
        nextState: {
          ...working,
          psychoactive: {
            ...ensurePsychoactiveState(working),
            autoDoseNotice: null,
            unfulfilledCraving: {
              substanceId,
              substanceName: spec.name,
              icon: spec.icon,
              reason: `Brak środków (${spec.basePricePln} zł) na dokupienie kolejnej dawki.`,
              severityPct: sev,
            },
          },
        },
        message: `Brak zapasu i środków (${spec.basePricePln} zł) na większą dawkę ${spec.name} — świat traci kolory przez silny głód!`,
        triggeredOverdose: false,
      };
    }
  }

  const availAfter = Number(ensurePsychoactiveState(working).inventory[substanceId] || 0);
  const actualDose = Math.min(extraDose, availAfter);
  return takePsychoactiveDose(working, substanceId, actualDose);
}

// ============================================================================
// NALOXONE, EMS RESCUE & HOSPITAL TREATMENT
// ============================================================================

export function buyNaloxone(
  save: SaveGame,
  qty: number,
  payMethod: 'bank' | 'cash'
): { nextState: SaveGame; message: string } {
  const unitPrice = 95;
  const total = unitPrice * Math.max(1, qty);
  const avail = payMethod === 'bank' ? save.bankBalance || 0 : save.cashBalance || 0;
  if (avail < total) {
    return {
      nextState: save,
      message: `Brak środków (${total} zł) na zakup Naloksonu (${payMethod === 'bank' ? 'konto' : 'gotówka'}).`,
    };
  }
  const p = ensurePsychoactiveState(save);
  const nextSave: SaveGame = {
    ...save,
    bankBalance: payMethod === 'bank' ? round1((save.bankBalance || 0) - total) : save.bankBalance,
    balance: payMethod === 'bank' ? round1((save.bankBalance || 0) - total) : save.balance,
    cashBalance: payMethod === 'cash' ? round1((save.cashBalance || 0) - total) : save.cashBalance,
    transactions:
      payMethod === 'bank'
        ? appendBankTx(save, `Apteka: Nalokson (${qty} szt.)`, 'Apteka dyżurna', -total, 'living')
        : save.transactions,
    psychoactive: {
      ...p,
      naloxoneCount: (p.naloxoneCount || 0) + qty,
    },
  };
  return {
    nextState: nextSave,
    message: `Zakupiono Nalokson (${qty} szt.) za ${total} zł. Zawsze dostępny w panelu MOJE ZDROWIE i przy ratunku.`,
  };
}

export function administerNaloxone(save: SaveGame): { nextState: SaveGame; message: string } {
  const p = ensurePsychoactiveState(save);
  if (!p.activeOverdose) {
    return { nextState: save, message: 'Brak aktywnego przedawkowania opioidowego.' };
  }
  if ((p.naloxoneCount || 0) <= 0) {
    return { nextState: save, message: 'Nie posiadasz zestawu Naloksonu!' };
  }
  const od = p.activeOverdose;
  if (od.naloxoneAdministered) {
    return { nextState: save, message: 'Nalokson został już podany podczas tego zdarzenia.' };
  }

  const effective = od.involvesOpioid;
  const updatedOd: OverdoseEventState = {
    ...od,
    naloxoneAdministered: true,
    naloxoneEffective: effective,
    respirationPct: effective ? clamp(od.respirationPct + 42, 35, 92) : od.respirationPct,
    consciousnessPct: effective ? clamp(od.consciousnessPct + 32, 30, 82) : od.consciousnessPct,
    heartRateBpm: effective ? Math.max(58, od.heartRateBpm) : od.heartRateBpm,
    survivalChancePct: effective ? clamp(od.survivalChancePct + 26, 20, 94) : od.survivalChancePct,
    logMessages: [
      ...od.logMessages,
      effective
        ? `${fmtTime(save.currentTimeMinutes)} — Podano Nalokson! Oddech stopniowo wraca, ale nadal wymagany jest kontakt z lekarzem/112.`
        : `${fmtTime(save.currentTimeMinutes)} — Podano Nalokson, lecz nie działa na substancje nieopioidowe. Wezwij 112!`,
    ],
  };

  return {
    nextState: {
      ...save,
      psychoactive: {
        ...p,
        naloxoneCount: Math.max(0, p.naloxoneCount - 1),
        activeOverdose: updatedOd,
      },
    },
    message: effective
      ? 'Nalokson odwrócił część działania opioidów! Stan nadal wymaga obserwacji medycznej.'
      : 'Nalokson nie zadziałał — zatrucie nie pochodzi z opioidów. Konieczne pogotowie (112).',
  };
}

export function triggerBystanderIntervention(save: SaveGame): { nextState: SaveGame; message: string } {
  const p = ensurePsychoactiveState(save);
  const od = p.activeOverdose;
  if (!od || od.bystanderAttempted) {
    return { nextState: save, message: 'Próba pomocy świadka została już podjęta.' };
  }
  const helped = Math.random() < 0.62;
  const updatedOd: OverdoseEventState = {
    ...od,
    stage: 'bystander_checked',
    bystanderAttempted: true,
    bystanderHelped: helped,
    ambulanceCalled: helped ? true : od.ambulanceCalled,
    ambulanceMinutesEta: helped && !od.ambulanceCalled ? 8 : od.ambulanceMinutesEta,
    respirationPct: helped ? clamp(od.respirationPct + 12, 10, 95) : od.respirationPct,
    survivalChancePct: helped ? clamp(od.survivalChancePct + 10, 15, 95) : od.survivalChancePct,
    logMessages: [
      ...od.logMessages,
      helped
        ? `${fmtTime(save.currentTimeMinutes)} — Świadek zdarzenia ułożył Cię w pozycji bezpiecznej i wezwał pogotowie (112)!`
        : `${fmtTime(save.currentTimeMinutes)} — Nikt w pobliżu nie zareagował na czas. Musisz wezwać pomoc samodzielnie!`,
    ],
  };
  return {
    nextState: { ...save, psychoactive: { ...p, activeOverdose: updatedOd } },
    message: helped
      ? 'Świadek pomógł i wezwał zespół ratownictwa medycznego!'
      : 'Brak reakcji świadków — natychmiast wezwij karetkę (112).',
  };
}

export function callEmergencyAmbulance(save: SaveGame): { nextState: SaveGame; message: string } {
  const p = ensurePsychoactiveState(save);
  const od = p.activeOverdose;
  if (!od) {
    // Allow preventive EMS call if player health is critically low
    const vitals = computeLiveHealthVitals(save);
    const stay: HospitalizationStayState = {
      id: makeId('hosp'),
      admittedDate: save.currentDate,
      reason: 'Nagłe pogorszenie stanu zdrowia / wezwanie karetki 112',
      diagnostics: ['Morfologia i elektrolity', 'EKG i pomiar saturacji', 'Badanie toksykologiczne'],
      treatmentPlan: 'Nawodnienie dożylne, stabilizacja krążeniowo-oddechowa, obserwacja na SOR.',
      remainingMinutes: 180,
      totalMinutes: 180,
      billPln: 650,
      riskOfPermanentDamagePct: vitals.organDamagePct >= 35 ? 18 : 5,
      riskOfFatalComplicationPct: vitals.overallHealthPct <= 20 ? 12 : 1,
      resolved: false,
    };
    return {
      nextState: appendEvent(
        {
          ...save,
          psychoactive: { ...p, activeHospitalStay: stay },
        },
        {
          date: save.currentDate,
          title: '🚑 Przyjęcie na SOR / Szpital',
          description: 'Zespół ratownictwa przewiózł Cię na diagnostykę i leczenie stabilizacyjne.',
          tone: 'warning',
        }
      ),
      message: 'Pogotowie (112) przyjęło zgłoszenie i przewiozło Cię do szpitala.',
    };
  }
  const eta = 6 + Math.floor(Math.random() * 8);
  const updatedOd: OverdoseEventState = {
    ...od,
    ambulanceCalled: true,
    ambulanceMinutesEta: eta,
    stage: 'ambulance_enroute',
    survivalChancePct: clamp(od.survivalChancePct + 12, 15, 95),
    logMessages: [
      ...od.logMessages,
      `${fmtTime(save.currentTimeMinutes)} — Dyspozytor 112 wysłał karetkę (przewidywany dojazd: ${eta} min).`,
    ],
  };
  return {
    nextState: { ...save, psychoactive: { ...p, activeOverdose: updatedOd } },
    message: `Wezwano karetkę (112). Dojazd zespołu: ok. ${eta} min.`,
  };
}

export function advanceEmergencyRescue(save: SaveGame): {
  nextState: SaveGame;
  outcome: 'progress' | 'hospitalized' | 'death';
  message: string;
} {
  const p = ensurePsychoactiveState(save);
  const od = p.activeOverdose;
  if (!od) return { nextState: save, outcome: 'progress', message: 'Brak aktywnego zdarzenia.' };

  // Step 1: ambulance arrives -> diagnostics
  if (od.stage === 'ambulance_enroute' || od.stage === 'bystander_checked' || od.stage === 'crisis') {
    if (!od.ambulanceCalled) {
      // No ambulance called yet: risky deterioration
      const worsenedRespiration = clamp(od.respirationPct - 10, 5, 100);
      const worsenedConsciousness = clamp(od.consciousnessPct - 12, 0, 100);
      const deathRoll = Math.random() * 100;
      if (worsenedRespiration <= 14 || deathRoll > od.survivalChancePct) {
        const dead = triggerPermanentDeath(
          save,
          'substance_overdose',
          `Brak pomocy przy przedawkowaniu (${od.causeSummary})`,
          `Z powodu nieotrzymania pomocy medycznej na czas ${save.playerName} zmarł(a) wskutek zatrzymania oddechu i ciężkiego zatrucia.`
        );
        return { nextState: dead, outcome: 'death', message: 'ZGON — zatrzymanie oddechu z powodu braku pomocy.' };
      }
      const nextOd: OverdoseEventState = {
        ...od,
        respirationPct: worsenedRespiration,
        consciousnessPct: worsenedConsciousness,
        minutesInCrisis: od.minutesInCrisis + 5,
        survivalChancePct: clamp(od.survivalChancePct - 8, 5, 95),
        logMessages: [...od.logMessages, `${fmtTime(save.currentTimeMinutes)} — Stan się pogarsza! Natychmiast wezwij 112.`],
      };
      return {
        nextState: { ...save, psychoactive: { ...p, activeOverdose: nextOd } },
        outcome: 'progress',
        message: 'Stan krytyczny pogarsza się bez pomocy ratowników!',
      };
    }

    const diagnostics = [
      `Panel toksykologiczny: wykryto ${od.substanceIds.map((id) => PSYCHOACTIVE_CATALOG[id].name).join(', ')}`,
      `Saturacja / wydolność oddechowa: ${od.respirationPct}%`,
      `Akcja serca (EKG): ${od.heartRateBpm} uderzeń/min`,
      od.seizures ? 'Obserwacja neurologiczna: potwierdzone drgawki' : 'Obserwacja neurologiczna: głębokie zaburzenie świadomości',
    ];

    const nextOd: OverdoseEventState = {
      ...od,
      stage: 'diagnostics',
      ambulanceMinutesEta: 0,
      diagnosticsResults: diagnostics,
      logMessages: [
        ...od.logMessages,
        `${fmtTime(save.currentTimeMinutes)} — Karetka przyjechała. Przewóz do szpitala i wstępna diagnostyka.`,
      ],
    };
    return {
      nextState: {
        ...save,
        currentTimeMinutes: (save.currentTimeMinutes + 15) % 1440,
        psychoactive: { ...p, activeOverdose: nextOd },
      },
      outcome: 'progress',
      message: 'Karetka dotarła i przewiozła Cię na diagnostykę szpitalną.',
    };
  }

  // Step 2: diagnostics -> survival roll (NO GUARANTEED SURVIVAL!)
  const survivalRoll = Math.random() * 100;
  if (survivalRoll > od.survivalChancePct) {
    const dead = triggerPermanentDeath(
      save,
      'substance_overdose',
      od.causeSummary,
      `Mimo podjętych działań ratowniczych i hospitalizacji nie udało się uratować ${save.playerName}. Przyczyna: ${od.causeSummary}.`
    );
    return {
      nextState: dead,
      outcome: 'death',
      message: 'ZGON — mimo akcji ratunkowej organizm nie przetrwał zatrucia.',
    };
  }

  const stayMinutes = od.severity === 'krytyczne' ? 360 : 210;
  const billPln = od.severity === 'krytyczne' ? 2800 : 1450;
  const hospitalStay: HospitalizationStayState = {
    id: makeId('hosp'),
    admittedDate: save.currentDate,
    reason: `Leczenie zatrucia: ${od.causeSummary}`,
    diagnostics: od.diagnosticsResults,
    treatmentPlan: od.involvesOpioid
      ? 'Monitorowanie oddechu, tlenoterapia, podtrzymanie antagonisty opioidowego, płukanie/nawodnienie i konsultacja toksykologiczna.'
      : 'Intensywna płynoterapia, stabilizacja kardiologiczna, kontrola drgawek i obserwacja na oddziale toksykologii.',
    remainingMinutes: stayMinutes,
    totalMinutes: stayMinutes,
    billPln,
    riskOfPermanentDamagePct: od.severity === 'krytyczne' ? 34 : 16,
    riskOfFatalComplicationPct: od.severity === 'krytyczne' ? 14 : 5,
    resolved: false,
  };

  const poisonEntry: PoisoningHistoryEntry = {
    id: makeId('ph'),
    date: save.currentDate,
    timeMinutes: save.currentTimeMinutes,
    substances: od.substanceIds.map((id) => PSYCHOACTIVE_CATALOG[id].name),
    severity: od.severity,
    cause: od.causeSummary,
    outcome: 'Przeżycie — przewieziono do szpitala na hospitalizację.',
    naloxoneUsed: od.naloxoneAdministered,
    ambulanceCalled: od.ambulanceCalled,
  };

  return {
    nextState: appendEvent(
      {
        ...save,
        currentTimeMinutes: (save.currentTimeMinutes + 20) % 1440,
        psychoactive: {
          ...p,
          activeOverdose: null,
          activeHospitalStay: hospitalStay,
          poisoningHistory: [poisonEntry, ...p.poisoningHistory].slice(0, 40),
          activeSessions: p.activeSessions.map((s) => ({
            ...s,
            currentPhase: 'recovery',
            elapsedMinutes: Math.max(0, s.totalDurationMinutes - 45),
          })),
        },
      },
      {
        date: save.currentDate,
        title: '🏥 Hospitalizacja po zatruciu',
        description: `Udało się ustabilizować funkcje życiowe. Rozpoczęto leczenie szpitalne (${Math.round(stayMinutes / 60)} godz.).`,
        tone: 'warning',
      }
    ),
    outcome: 'hospitalized',
    message: 'Funkcje życiowe ustabilizowane — rozpoczęto hospitalizację na oddziale.',
  };
}

export function treatInHospitalAndRecover(
  save: SaveGame,
  earlyDischarge = false
): { nextState: SaveGame; outcome: 'recovered' | 'sequelae' | 'death'; message: string } {
  const p = ensurePsychoactiveState(save);
  const stay = p.activeHospitalStay;
  if (!stay) return { nextState: save, outcome: 'recovered', message: 'Brak aktywnej hospitalizacji.' };

  if (!earlyDischarge && Math.random() * 100 < stay.riskOfFatalComplicationPct) {
    const dead = triggerPermanentDeath(
      save,
      'organ_failure',
      'Niewydolność wielonarządowa w trakcie hospitalizacji',
      `Podczas leczenia szpitalnego doszło do nagłego załamania krążenia i niewydolności narządowej.`
    );
    return { nextState: dead, outcome: 'death', message: 'ZGON — powikłania narządowe podczas hospitalizacji.' };
  }

  let sequelaeText: string | undefined;
  let nextConsequences = [...p.permanentConsequences];
  let outcomeTag: HospitalizationHistoryEntry['outcome'] = earlyDischarge ? 'wypis_na_żądanie' : 'wyleczono';

  if (!earlyDischarge && Math.random() * 100 < stay.riskOfPermanentDamagePct) {
    const options: Array<Omit<PermanentHealthConsequence, 'id' | 'date'>> = [
      { organ: 'serce', label: 'Trwałe osłabienie wydolności serca (arytmia wysiłkowa)', healthCapPenalty: 10, fitnessPenalty: 12 },
      { organ: 'układ_oddechowy', label: 'Obniżona wydolność oddechowa po depresji oddechowej', healthCapPenalty: 9, fitnessPenalty: 10 },
      { organ: 'układ_nerwowy', label: 'Zaburzenia pamięci i koncentracji po niedotlenieniu', healthCapPenalty: 8, fitnessPenalty: 6 },
      { organ: 'wątroba', label: 'Przewlekłe uszkodzenie wątroby po toksycznym zatruciu', healthCapPenalty: 11, fitnessPenalty: 8 },
    ];
    const picked = options[Math.floor(Math.random() * options.length)];
    nextConsequences = [{ id: makeId('seq'), date: save.currentDate, ...picked }, ...nextConsequences].slice(0, 10);
    sequelaeText = picked.label;
    outcomeTag = 'powikłania_trwałe';
  }

  const bill = earlyDischarge ? Math.round(stay.billPln * 0.45) : stay.billPln;
  const histEntry: HospitalizationHistoryEntry = {
    id: makeId('hh'),
    admittedDate: stay.admittedDate,
    dischargedDate: save.currentDate,
    daysStayed: Math.max(1, Math.round(stay.totalMinutes / 360)),
    reason: stay.reason,
    diagnostics: stay.diagnostics,
    treatment: stay.treatmentPlan,
    outcome: outcomeTag,
    sequelae: sequelaeText,
    billPln: bill,
  };

  // Charge hospital bill (goes to bank debt/negative balance if uninsured)
  const nextBank = round1((save.bankBalance || 0) - bill);
  const nextSave: SaveGame = appendEvent(
    {
      ...save,
      bankBalance: nextBank,
      balance: nextBank,
      transactions: appendBankTx(save, 'Szpital — leczenie toksykologiczne', 'Szpital Miejski', -bill, 'living'),
      energy: earlyDischarge ? 38 : 65,
      restLevel: earlyDischarge ? 35 : 68,
      stress: clamp((save.stress || 20) + (sequelaeText ? 12 : -10), 0, 100),
      fitnessLevel: clamp((save.fitnessLevel || 60) - (sequelaeText ? 10 : 2), 10, 100),
      intoxicationLevel: 0,
      psychoactive: {
        ...p,
        activeHospitalStay: null,
        activeSessions: [],
        permanentConsequences: nextConsequences,
        hospitalizationHistory: [histEntry, ...p.hospitalizationHistory].slice(0, 30),
        totalHospitalizations: p.totalHospitalizations + 1,
        exhaustionPct: earlyDischarge ? 60 : 22,
      },
    },
    {
      date: save.currentDate,
      title: sequelaeText ? 'Wypis ze szpitala (trwałe powikłania)' : 'Wypis ze szpitala',
      description: sequelaeText
        ? `Koszt leczenia: ${bill} zł. Powikłanie: ${sequelaeText}`
        : earlyDischarge
          ? `Wypis na własne żądanie. Koszt: ${bill} zł. Ryzyko nawrotu pozostaje wysokie.`
          : `Zakończono leczenie i rekonwalescencję. Koszt: ${bill} zł.`,
      tone: sequelaeText ? 'negative' : 'positive',
      amount: -bill,
    }
  );

  return {
    nextState: nextSave,
    outcome: sequelaeText ? 'sequelae' : 'recovered',
    message: sequelaeText
      ? `Wypisano ze szpitala z trwałym powikłaniem: ${sequelaeText}. Rachunek: ${bill} zł.`
      : earlyDischarge
        ? `Wypisano na własne żądanie. Rachunek: ${bill} zł.`
        : `Zakończono leczenie szpitalne i stabilizację. Rachunek: ${bill} zł.`,
  };
}

// ============================================================================
// MEDICAL / PSYCHOLOGICAL / REHAB VISITS
// ============================================================================

export function attendAddictionTreatment(
  save: SaveGame,
  mode: 'gp' | 'psychologist' | 'psychiatrist' | 'detox_inpatient'
): { nextState: SaveGame; message: string } {
  const configs = {
    gp: { label: 'Lekarz rodzinny (POZ)', cost: 180, red: 6, organHeal: 4, moodBoost: 6, stressDrop: 8, energyCost: 6 },
    psychologist: { label: 'Psycholog uzależnień', cost: 260, red: 12, organHeal: 0, moodBoost: 14, stressDrop: 18, energyCost: 8 },
    psychiatrist: { label: 'Psychiatra', cost: 340, red: 16, organHeal: 2, moodBoost: 18, stressDrop: 22, energyCost: 10 },
    detox_inpatient: { label: 'Ośrodek leczenia uzależnień / Detoks', cost: 2400, red: 48, organHeal: 18, moodBoost: 24, stressDrop: 30, energyCost: 0 },
  };
  const cfg = configs[mode];
  const avail = save.bankBalance || 0;
  if (avail < cfg.cost) {
    return { nextState: save, message: `Brak środków na koncie bankowym (${cfg.cost} zł) — ${cfg.label}.` };
  }
  const p = ensurePsychoactiveState(save);
  const nextStats: Partial<Record<PsychoactiveId, SubstanceUserStats>> = { ...p.stats };
  for (const id of PSYCHOACTIVE_IDS) {
    const s = nextStats[id];
    if (!s) continue;
    nextStats[id] = {
      ...s,
      physicalAddiction: clamp(round1(s.physicalAddiction - (mode === 'detox_inpatient' ? 42 : cfg.red * 0.6)), 0, 100),
      psychAddiction: clamp(round1(s.psychAddiction - (mode === 'detox_inpatient' ? 38 : cfg.red * 0.9)), 0, 100),
      tolerance: clamp(round1(s.tolerance - (mode === 'detox_inpatient' ? 32 : 4)), 0, 100),
      withdrawalActive: mode === 'detox_inpatient' ? false : s.withdrawalActive,
      withdrawalSeverity: mode === 'detox_inpatient' ? 0 : Math.max(0, s.withdrawalSeverity - 22),
      hookedAfterFirstUse: mode === 'detox_inpatient' ? false : s.hookedAfterFirstUse,
    };
  }

  let nextSave: SaveGame = {
    ...save,
    bankBalance: round1(avail - cfg.cost),
    balance: round1(avail - cfg.cost),
    transactions: appendBankTx(save, cfg.label, 'Przychodnia / Ośrodek zdrowia', -cfg.cost, 'living'),
    happiness: clamp((save.happiness ?? 60) + cfg.moodBoost, 0, 100),
    stress: clamp((save.stress ?? 20) - cfg.stressDrop, 0, 100),
    anxietyLevel: clamp((save.anxietyLevel ?? 10) - cfg.stressDrop * 0.8, 0, 100),
    energy: clamp((save.energy ?? 70) - cfg.energyCost + (mode === 'detox_inpatient' ? 20 : 0), 5, 100),
    trust: clamp((save.trust ?? 50) + (mode === 'detox_inpatient' ? 10 : 3), 0, 100),
    psychoactive: {
      ...p,
      stats: nextStats,
      organDamagePct: clamp(round1(p.organDamagePct - cfg.organHeal), 0, 100),
      exhaustionPct: clamp(p.exhaustionPct - (mode === 'detox_inpatient' ? 30 : 8), 0, 100),
      activeSessions: mode === 'detox_inpatient' ? [] : p.activeSessions,
      unfulfilledCraving: mode === 'detox_inpatient' ? null : p.unfulfilledCraving,
      autoDoseNotice: mode === 'detox_inpatient' ? null : p.autoDoseNotice,
      lastTreatmentDate: save.currentDate,
    },
  };

  nextSave =
    mode === 'detox_inpatient'
      ? applyDetoxToAddiction(nextSave, 48)
      : applyTherapyToAddiction(nextSave, cfg.red);

  nextSave = appendEvent(nextSave, {
    date: save.currentDate,
    title: `Wizyta: ${cfg.label}`,
    description: `Obniżono poziom uzależnienia i poprawiono stan psychiczny/fizyczny. Koszt: ${cfg.cost} zł.`,
    tone: 'positive',
    amount: -cfg.cost,
  });

  return {
    nextState: nextSave,
    message: `Zakończono: ${cfg.label} (-${cfg.cost} zł). Poprawiono stan psychiczny i zredukowano objawy uzależnienia.`,
  };
}

// ============================================================================
// TIME SIMULATION TICKS
// ============================================================================

export function tickPsychoactiveMinutes(save: SaveGame, minutes: number): SaveGame {
  if (save.careerEnded || minutes <= 0) return save;
  const p = save.psychoactive;
  if (!p) return save;

  const hours = minutes / 60;
  let moodDelta = 0;
  let stressDelta = 0;
  let anxietyDelta = 0;
  let energyDelta = 0;
  let restDelta = 0;
  let exhaustionDelta = 0;
  let organDelta = 0;

  const nextSessions: ActiveSubstanceSession[] = [];
  for (const s of p.activeSessions) {
    const spec = PSYCHOACTIVE_CATALOG[s.substanceId];
    if (!spec) continue;
    const nextElapsed = s.elapsedMinutes + minutes;
    const resolved = resolvePhaseForElapsed(spec, nextElapsed);
    if (!resolved) continue; // finished all 5 phases

    const prof = spec.phases[resolved.phase];
    const mult = clamp(s.intensity, 0.4, 2.0);
    moodDelta += prof.moodDeltaPerHour * hours * mult;
    stressDelta += prof.stressDeltaPerHour * hours * mult;
    anxietyDelta += prof.anxietyDeltaPerHour * hours * mult;
    energyDelta += prof.energyDeltaPerHour * hours * mult;
    restDelta += prof.restDeltaPerHour * hours * mult;
    exhaustionDelta += prof.exhaustionDeltaPerHour * hours * mult;
    if (resolved.phase === 'peak' && spec.dangerLevel >= 4) {
      organDelta += 0.25 * hours;
    }

    nextSessions.push({
      ...s,
      elapsedMinutes: nextElapsed,
      currentPhase: resolved.phase,
      phaseProgressPct: resolved.phaseProgressPct,
    });
  }

  // Advance anonymous market orders pipeline
  let anon = p.anonMarket;
  if (anon && anon.orders.some((o) => o.status === 'opłacone' || o.status === 'pakowanie' || o.status === 'w_drodze')) {
    const nextNotifs = [...anon.notifications];
    let lost = anon.lostOrders;
    let intercepted = anon.interceptedOrders;
    const nextOrders = anon.orders.map((o) => {
      if (o.status !== 'opłacone' && o.status !== 'pakowanie' && o.status !== 'w_drodze') return o;
      const nextEl = o.elapsedMinutes + minutes;
      const ratio = nextEl / Math.max(1, o.etaMinutes);
      if (ratio >= 1) {
        const vendor = anon.vendors.find((v) => v.id === o.vendorId);
        const rel = vendor ? vendor.reliabilityPct : 80;
        const policeRisk = o.items.some((it) => PSYCHOACTIVE_CATALOG[it.substanceId].legalRiskLevel >= 4) ? 14 : 7;
        const roll = Math.random() * 100;
        if (roll < policeRisk) {
          intercepted += 1;
          nextNotifs.unshift({
            id: makeId('n'),
            date: save.currentDate,
            timeMinutes: save.currentTimeMinutes,
            title: `🚨 Zamówienie ${o.orderCode} przechwycone!`,
            body: 'Fikcyjna paczka została zabezpieczona podczas kontroli służb. Reputacja w sieci spadła.',
            tone: 'danger',
            read: false,
          });
          return { ...o, status: 'przechwycone_przez_policję' as const, elapsedMinutes: nextEl, outcomeNote: 'Przechwycono przez policję w trakcie transportu.' };
        }
        if (roll > rel) {
          lost += 1;
          nextNotifs.unshift({
            id: makeId('n'),
            date: save.currentDate,
            timeMinutes: save.currentTimeMinutes,
            title: `⚠️ Paczka ${o.orderCode} zaginęła`,
            body: 'Przesyłka nie dotarła do fikcyjnego punktu odbioru.',
            tone: 'warning',
            read: false,
          });
          return { ...o, status: 'zagubione' as const, elapsedMinutes: nextEl, outcomeNote: 'Przesyłka zagubiona przez kuriera.' };
        }
        nextNotifs.unshift({
          id: makeId('n'),
          date: save.currentDate,
          timeMinutes: save.currentTimeMinutes,
          title: `📦 Gotowe do odbioru: ${o.orderCode}`,
          body: `Punkt: ${o.locationLabel}. Kod odbioru: ${o.pickupCode}.`,
          tone: 'success',
          read: false,
        });
        return { ...o, status: 'gotowe_do_odbioru' as const, elapsedMinutes: nextEl };
      }
      if (ratio >= 0.45 && o.status !== 'w_drodze') {
        return { ...o, status: 'w_drodze' as const, elapsedMinutes: nextEl };
      }
      if (ratio >= 0.15 && o.status === 'opłacone') {
        return { ...o, status: 'pakowanie' as const, elapsedMinutes: nextEl };
      }
      return { ...o, elapsedMinutes: nextEl };
    });

    anon = {
      ...anon,
      orders: nextOrders,
      notifications: nextNotifs.slice(0, 30),
      lostOrders: lost,
      interceptedOrders: intercepted,
    };
  }

  // Advance hospital countdown
  let nextStay = p.activeHospitalStay;
  if (nextStay && !nextStay.resolved) {
    nextStay = { ...nextStay, remainingMinutes: Math.max(0, nextStay.remainingMinutes - minutes) };
  }

  // Advance overdose crisis timer
  let nextOd = p.activeOverdose;
  if (nextOd && nextOd.stage === 'ambulance_enroute' && nextOd.ambulanceMinutesEta > 0) {
    nextOd = { ...nextOd, ambulanceMinutesEta: Math.max(0, nextOd.ambulanceMinutesEta - minutes) };
  }

  const nextExhaustion = clamp(
    round1(p.exhaustionPct + exhaustionDelta + (nextSessions.length === 0 ? -1.4 * hours : 0)),
    0,
    100
  );

  let nextSave: SaveGame = {
    ...save,
    happiness: clamp(round1((save.happiness ?? 65) + moodDelta), 0, 100),
    stress: clamp(round1((save.stress ?? 15) + stressDelta), 0, 100),
    anxietyLevel: clamp(round1((save.anxietyLevel ?? 5) + anxietyDelta), 0, 100),
    energy: clamp(round1((save.energy ?? 80) + energyDelta), 0, 100),
    restLevel: clamp(round1((save.restLevel ?? 80) + restDelta), 0, 100),
    psychoactive: {
      ...p,
      activeSessions: nextSessions,
      exhaustionPct: nextExhaustion,
      organDamagePct: clamp(round1(p.organDamagePct + organDelta), 0, 100),
      anonMarket: anon,
      activeHospitalStay: nextStay,
      activeOverdose: nextOd,
    },
  };

  // Check passive overdose risk when mixing critically
  if (!nextOd && !nextStay && nextSessions.length >= 2) {
    const inter = evaluateSubstanceInteractions(
      nextSessions.map((s) => s.substanceId),
      nextSave.intoxicationLevel || 0
    );
    if (inter.riskLevel === 'ekstremalny' && Math.random() < 0.04 * (minutes / 10)) {
      const triggered: OverdoseEventState = {
        id: makeId('od'),
        startedDate: nextSave.currentDate,
        startedTimeMinutes: nextSave.currentTimeMinutes,
        substanceIds: Array.from(new Set(nextSessions.map((s) => s.substanceId))),
        involvesOpioid: nextSessions.some((s) => PSYCHOACTIVE_CATALOG[s.substanceId].isOpioid),
        involvesAlcohol: (nextSave.intoxicationLevel || 0) >= 15,
        severity: 'krytyczne',
        causeSummary: inter.summaryLabel,
        symptoms: ['Nagłe zahamowanie oddechu spowodowane interakcją substancji', 'Utrata przytomności'],
        consciousnessPct: 18,
        respirationPct: 26,
        heartRateBpm: 40,
        seizures: true,
        stage: 'crisis',
        naloxoneAdministered: false,
        naloxoneEffective: false,
        bystanderAttempted: false,
        bystanderHelped: false,
        ambulanceCalled: false,
        ambulanceMinutesEta: 0,
        diagnosticsResults: [],
        logMessages: [`${fmtTime(nextSave.currentTimeMinutes)} — Opóźniona krytyczna interakcja substancji!`],
        survivalChancePct: 44,
        minutesInCrisis: 0,
      };
      nextSave = {
        ...nextSave,
        psychoactive: {
          ...nextSave.psychoactive!,
          activeOverdose: triggered,
          totalOverdoses: nextSave.psychoactive!.totalOverdoses + 1,
        },
      };
    }
  }

  // Strongly addictive substance craving -> auto-purchase & voluntary micro-dosing (or gray craving if unable)
  const pAfterTick = ensurePsychoactiveState(nextSave);
  let cravedId: PsychoactiveId | null = null;
  let maxCraveScore = 0;
  for (const id of PSYCHOACTIVE_IDS) {
    if (!isStronglyAddictiveSubstance(id)) continue;
    const st = pAfterTick.stats[id];
    if (!st || st.totalUses < 1) continue;
    const isHooked = Boolean(st.hookedAfterFirstUse) || st.physicalAddiction >= 35 || st.psychAddiction >= 35;
    if (!isHooked) continue;
    const score = Math.max(st.physicalAddiction, st.psychAddiction) + (st.hookedAfterFirstUse ? 15 : 0);
    if (score > maxCraveScore) {
      maxCraveScore = score;
      cravedId = id;
    }
  }

  if (cravedId) {
    const cravedSpec = PSYCHOACTIVE_CATALOG[cravedId];
    const cravedStats = pAfterTick.stats[cravedId]!;
    const hasActiveHigh = pAfterTick.activeSessions.some(
      (s) =>
        s.substanceId === cravedId &&
        (s.currentPhase === 'onset' || s.currentPhase === 'peak' || s.currentPhase === 'offset')
    );

    if (hasActiveHigh) {
      if (pAfterTick.unfulfilledCraving) {
        nextSave = {
          ...nextSave,
          psychoactive: { ...pAfterTick, unfulfilledCraving: null },
        };
      }
    } else {
      const nowEpoch = toEpochMinutes(nextSave.currentDate, nextSave.currentTimeMinutes);
      const lastUsedEpoch = cravedStats.lastUsedDate
        ? toEpochMinutes(cravedStats.lastUsedDate, cravedStats.lastUsedTimeMinutes)
        : 0;
      const lastActionEpoch = Math.max(lastUsedEpoch, cravedStats.lastAutoDoseTotalMinutes ?? 0);
      const elapsedSinceAction = Math.max(minutes, nowEpoch - lastActionEpoch);
      const sessionAlreadyFinished = !pAfterTick.activeSessions.some((s) => s.substanceId === cravedId);

      if (elapsedSinceAction >= 45 || sessionAlreadyFinished) {
        const blocker = isPsychoactiveAutoUseBlocked(nextSave);
        const microDose = getMicroDoseUnits(cravedId);
        const cravingSeverity = clamp(
          Math.round(Math.max(cravedStats.physicalAddiction, cravedStats.psychAddiction, 78)),
          65,
          100
        );

        if (blocker) {
          const alreadyGray = pAfterTick.unfulfilledCraving?.substanceId === cravedId;
          nextSave = {
            ...nextSave,
            psychoactive: {
              ...pAfterTick,
              unfulfilledCraving: {
                substanceId: cravedId,
                substanceName: cravedSpec.name,
                icon: cravedSpec.icon,
                reason: blocker,
                severityPct: cravingSeverity,
              },
            },
          };
          if (!alreadyGray) {
            nextSave = appendEvent(nextSave, {
              date: nextSave.currentDate,
              title: `🌫️ Silny głód: ${cravedSpec.name}`,
              description: `${blocker} Świat traci barwy z powodu niezaspokojonego głodu substancji.`,
              tone: 'negative',
            });
          }
        } else {
          let workingSave = nextSave;
          let purchasedUnits = 0;
          let costPln = 0;
          let paymentSourceLabel: 'gotówka' | 'konto' | 'portfel CichyRynek' | undefined;
          const ownedNow = Number(pAfterTick.inventory[cravedId] || 0);

          if (ownedNow + 0.001 < microDose) {
            const buyRes = purchasePsychoactivePackIfAffordable(workingSave, cravedId);
            if (buyRes.purchased) {
              workingSave = buyRes.nextState;
              purchasedUnits = buyRes.unitsAdded;
              costPln = buyRes.costPln;
              paymentSourceLabel = buyRes.paymentSourceLabel;
            }
          }

          const availAfterBuy = Number(ensurePsychoactiveState(workingSave).inventory[cravedId] || 0);
          if (availAfterBuy + 0.001 >= microDose) {
            const doseRes = takePsychoactiveDose(workingSave, cravedId, microDose, {
              isAutoMicroDose: true,
            });
            const pAfterDose = ensurePsychoactiveState(doseRes.nextState);
            const notice: AutoSubstanceDoseNotice = {
              id: makeId('adn'),
              substanceId: cravedId,
              substanceName: cravedSpec.name,
              icon: cravedSpec.icon,
              doseUnits: microDose,
              unitLabel: cravedSpec.unitLabel,
              extraDoseUnits: cravedSpec.defaultDose,
              purchasedUnits,
              costPln,
              paymentSourceLabel,
              date: doseRes.nextState.currentDate,
              timeMinutes: doseRes.nextState.currentTimeMinutes,
            };
            nextSave = {
              ...doseRes.nextState,
              psychoactive: {
                ...pAfterDose,
                autoDoseNotice: notice,
                unfulfilledCraving: null,
              },
            };
          } else {
            const alreadyGray = pAfterTick.unfulfilledCraving?.substanceId === cravedId;
            nextSave = {
              ...nextSave,
              psychoactive: {
                ...pAfterTick,
                unfulfilledCraving: {
                  substanceId: cravedId,
                  substanceName: cravedSpec.name,
                  icon: cravedSpec.icon,
                  reason: `Brak zapasu i środków (${cravedSpec.basePricePln} zł) na zakup ${cravedSpec.shortName}.`,
                  severityPct: cravingSeverity,
                },
              },
            };
            if (!alreadyGray) {
              nextSave = appendEvent(nextSave, {
                date: nextSave.currentDate,
                title: `🌫️ Głód substancji: ${cravedSpec.name}`,
                description: `Brak pieniędzy (${cravedSpec.basePricePln} zł) i zapasu — postać rozpaczliwie pragnie substancji, świat staje się szary.`,
                tone: 'negative',
              });
            }
          }
        }
      }
    }
  } else if (pAfterTick.unfulfilledCraving) {
    nextSave = {
      ...nextSave,
      psychoactive: { ...pAfterTick, unfulfilledCraving: null },
    };
  }

  return nextSave;
}

export function tickPsychoactiveDaily(save: SaveGame, prevDate: string): SaveGame {
  if (save.careerEnded) return save;
  const p = ensurePsychoactiveState(save);
  const nextStats: Partial<Record<PsychoactiveId, SubstanceUserStats>> = { ...p.stats };
  let heavyWithdrawal = false;
  let maxPhysicalAddiction = 0;

  for (const id of PSYCHOACTIVE_IDS) {
    const s = nextStats[id];
    if (!s) continue;
    const spec = PSYCHOACTIVE_CATALOG[id];
    const usedYesterday = s.lastUsedDate === prevDate || s.lastUsedDate === save.currentDate;
    const nextTol = clamp(round1(s.tolerance - (usedYesterday ? 0 : spec.toleranceDecayPerDay)), 0, 100);
    const nextClean = usedYesterday ? 0 : s.cleanDaysStreak + 1;
    const nextPhys = clamp(round1(s.physicalAddiction - (usedYesterday ? 0 : nextClean >= 4 ? 1.8 : 0.7)), 0, 100);
    const nextPsych = clamp(round1(s.psychAddiction - (usedYesterday ? 0 : nextClean >= 5 ? 1.4 : 0.5)), 0, 100);
    const triggersWd = !usedYesterday && nextPhys >= spec.withdrawalThreshold;
    const wdSev = triggersWd ? clamp(round1(nextPhys * 1.15 - Math.max(0, nextClean - 4) * 5), 0, 100) : 0;
    if (wdSev >= 45) heavyWithdrawal = true;
    maxPhysicalAddiction = Math.max(maxPhysicalAddiction, nextPhys);

    nextStats[id] = {
      ...s,
      tolerance: nextTol,
      physicalAddiction: nextPhys,
      psychAddiction: nextPsych,
      cleanDaysStreak: nextClean,
      withdrawalActive: triggersWd,
      withdrawalSeverity: wdSev,
      hookedAfterFirstUse: nextPhys < 12 && nextPsych < 12 ? false : s.hookedAfterFirstUse,
    };
  }

  // Daily-life consequences: relationships/trust, work & possible job loss
  let nextSave: SaveGame = save;
  if (heavyWithdrawal) {
    nextSave = {
      ...nextSave,
      stress: clamp((nextSave.stress || 20) + 10, 0, 100),
      happiness: clamp((nextSave.happiness ?? 60) - 10, 0, 100),
      trust: clamp((nextSave.trust ?? 50) - 2, 0, 100),
    };
  }
  if (nextSave.currentJobId && maxPhysicalAddiction >= 72 && p.lastJobWarningDate !== save.currentDate) {
    if (Math.random() < 0.25) {
      nextSave = appendEvent(
        {
          ...nextSave,
          currentJobId: null,
          psychoactive: { ...p, stats: nextStats, lastJobWarningDate: save.currentDate },
        },
        {
          date: save.currentDate,
          title: '💼 Utrata pracy z powodu uzależnienia',
          description: 'Częste nieobecności i pogorszony stan zdrowia doprowadziły do rozwiązania umowy przez pracodawcę.',
          tone: 'negative',
        }
      );
      return nextSave;
    } else if (Math.random() < 0.45) {
      nextSave = appendEvent(
        { ...nextSave, psy: undefined } as SaveGame,
        {
          date: save.currentDate,
          title: '⚠️ Upomnienie w pracy',
          description: 'Przełożony zauważył spadek koncentracji i zmęczenie. Kolejne problemy mogą skutkować zwolnieniem.',
          tone: 'warning',
        }
      );
      delete (nextSave as any).psy;
    }
  }

  // Refresh transport missions if expired
  let nextTransport = p.transport;
  const allClosed = nextTransport.missions.every((m) => m.status !== 'available' && m.status !== 'accepted' && m.status !== 'in_transit' && m.status !== 'checkpoint');
  if (allClosed || nextTransport.missions.every((m) => m.expiresDate < save.currentDate)) {
    nextTransport = {
      ...nextTransport,
      lastRefreshedDate: save.currentDate,
      missions: generateTransportMissions(save.currentDate, nextTransport.reputation),
    };
  }

  // Organ failure check if organDamagePct is extreme
  if (p.organDamagePct >= 96 && !p.activeHospitalStay && !p.activeOverdose) {
    return triggerPermanentDeath(
      { ...nextSave, psychoactive: { ...p, stats: nextStats, transport: nextTransport } },
      'organ_failure',
      'Krańcowa niewydolność narządowa',
      'Długotrwałe toksyczne obciążenie organizmu doprowadziło do nieodwracalnej niewydolności narządów.'
    );
  }

  return {
    ...nextSave,
    psychoactive: {
      ...p,
      stats: nextStats,
      organDamagePct: clamp(round1(p.organDamagePct - (heavyWithdrawal ? 0 : 0.4)), 0, 100),
      transport: nextTransport,
    },
  };
}

// ============================================================================
// ANONYMOUS MARKET (__szaryrynek__ / cichy-rynek.local)
// ============================================================================

export function updateAnonAlias(save: SaveGame, alias: string): SaveGame {
  const clean = alias.trim().slice(0, 24) || 'Anon';
  const p = ensurePsychoactiveState(save);
  return { ...save, psychoactive: { ...p, anonMarket: { ...p.anonMarket, alias: clean } } };
}

export function topUpAnonWallet(save: SaveGame, amountPln: number): { nextState: SaveGame; message: string } {
  const amt = Math.round(amountPln);
  if (amt <= 0) return { nextState: save, message: 'Podaj poprawną kwotę.' };
  if ((save.bankBalance || 0) < amt) {
    return { nextState: save, message: `Brak środków na koncie (${amt} zł).` };
  }
  const p = ensurePsychoactiveState(save);
  const nextBal = round1((save.bankBalance || 0) - amt);
  return {
    nextState: {
      ...save,
      bankBalance: nextBal,
      balance: nextBal,
      transactions: appendBankTx(save, 'Transfer do portfela sieciowego (CichyRynek)', 'Bramka płatnicza (gra)', -amt, 'event'),
      psychoactive: {
        ...p,
        anonMarket: {
          ...p.anonMarket,
          walletBalancePln: round1(p.anonMarket.walletBalancePln + amt),
          notifications: [
            {
              id: makeId('n'),
              date: save.currentDate,
              timeMinutes: save.currentTimeMinutes,
              title: 'Doładowano portfel',
              body: `Wpłynęło +${amt} zł do wirtualnego portfela.`,
              tone: 'success' as const,
              read: false,
            },
            ...p.anonMarket.notifications,
          ].slice(0, 30),
        },
      },
    },
    message: `Doładowano portfel kwotą ${amt} zł.`,
  };
}

export function withdrawAnonWallet(save: SaveGame, amountPln: number): { nextState: SaveGame; message: string } {
  const amt = Math.round(amountPln);
  const p = ensurePsychoactiveState(save);
  if (amt <= 0 || p.anonMarket.walletBalancePln < amt) {
    return { nextState: save, message: 'Niewystarczające saldo portfela.' };
  }
  const fee = Math.round(amt * 0.04);
  const payout = amt - fee;
  const nextBank = round1((save.bankBalance || 0) + payout);
  return {
    nextState: {
      ...save,
      bankBalance: nextBank,
      balance: nextBank,
      transactions: appendBankTx(save, 'Wypłata z portfela sieciowego', 'Bramka zwrotna (gra)', payout, 'event'),
      psychoactive: {
        ...p,
        anonMarket: {
          ...p.anonMarket,
          walletBalancePln: round1(p.anonMarket.walletBalancePln - amt),
        },
      },
    },
    message: `Wypłacono ${payout} zł na konto (prowizja sieciowa: ${fee} zł).`,
  };
}

export function placeAnonMarketOrder(
  save: SaveGame,
  vendorId: string,
  items: Array<{ substanceId: PsychoactiveId; qty: number }>
): { nextState: SaveGame; message: string } {
  const p = ensurePsychoactiveState(save);
  const validItems = items.filter((i) => i.qty > 0);
  if (validItems.length === 0) return { nextState: save, message: 'Koszyk jest pusty.' };
  const vendor = p.anonMarket.vendors.find((v) => v.id === vendorId) || p.anonMarket.vendors[0];

  const orderItems: AnonMarketOrderItem[] = validItems.map((i) => ({
    substanceId: i.substanceId,
    qty: Math.round(i.qty),
    unitPricePln: PSYCHOACTIVE_CATALOG[i.substanceId].basePricePln,
  }));
  const totalPln = orderItems.reduce((sum, it) => sum + it.qty * it.unitPricePln, 0);

  if (p.anonMarket.walletBalancePln < totalPln) {
    return { nextState: save, message: `Brak środków w portfelu wirtualnym (wymagane ${totalPln} zł).` };
  }

  const locations = [
    'Fikcyjny automat paczkowy #14 (Północ)',
    'Fikcyjny punkt odbioru #07 (Centrum)',
    'Fikcyjna skrytka magazynowa #22 (Zachód)',
    'Fikcyjny punkt nocny #03 (Południe)',
  ];
  const orderCode = `CR-${Math.floor(1000 + Math.random() * 8999)}`;
  const pickupCode = `${Math.floor(100000 + Math.random() * 899999)}`;
  const etaMinutes = 25 + Math.floor(Math.random() * 45);

  const order: AnonMarketOrder = {
    id: makeId('ord'),
    orderCode,
    createdDate: save.currentDate,
    createdTimeMinutes: save.currentTimeMinutes,
    vendorId: vendor.id,
    vendorHandle: vendor.handle,
    items: orderItems,
    totalPln,
    status: 'opłacone',
    etaMinutes,
    elapsedMinutes: 0,
    pickupCode,
    locationLabel: locations[Math.floor(Math.random() * locations.length)],
    rated: false,
  };

  return {
    nextState: {
      ...save,
      psychoactive: {
        ...p,
        anonMarket: {
          ...p.anonMarket,
          walletBalancePln: round1(p.anonMarket.walletBalancePln - totalPln),
          orders: [order, ...p.anonMarket.orders].slice(0, 40),
          notifications: [
            {
              id: makeId('n'),
              date: save.currentDate,
              timeMinutes: save.currentTimeMinutes,
              title: `Złożono zamówienie ${orderCode}`,
              body: `Sprzedawca: ${vendor.handle}. Kwota: ${totalPln} zł. Szacowany czas: ${etaMinutes} min gry.`,
              tone: 'info' as const,
              read: false,
            },
            ...p.anonMarket.notifications,
          ].slice(0, 30),
        },
      },
    },
    message: `Zamówienie ${orderCode} opłacone (${totalPln} zł). Śledź status w zakładce Zamówienia.`,
  };
}

export function pickupAnonMarketOrder(save: SaveGame, orderId: string): { nextState: SaveGame; message: string } {
  const p = ensurePsychoactiveState(save);
  const order = p.anonMarket.orders.find((o) => o.id === orderId);
  if (!order || order.status !== 'gotowe_do_odbioru') {
    return { nextState: save, message: 'To zamówienie nie jest jeszcze gotowe do odbioru.' };
  }

  const nextInventory = { ...p.inventory };
  for (const it of order.items) {
    nextInventory[it.substanceId] = round1((nextInventory[it.substanceId] || 0) + it.qty);
  }

  const nextOrders = p.anonMarket.orders.map((o) =>
    o.id === orderId ? { ...o, status: 'odebrane' as const, outcomeNote: 'Odebrano i dodano do ekwipunku.' } : o
  );

  return {
    nextState: appendEvent(
      {
        ...save,
        psychoactive: {
          ...p,
          inventory: nextInventory,
          anonMarket: {
            ...p.anonMarket,
            reputation: clamp(p.anonMarket.reputation + 2, 0, 100),
            completedOrders: p.anonMarket.completedOrders + 1,
            orders: nextOrders,
            notifications: [
              {
                id: makeId('n'),
                date: save.currentDate,
                timeMinutes: save.currentTimeMinutes,
                title: `Odebrano ${order.orderCode}`,
                body: 'Zawartość została przeniesiona do zakładki Substancje i uzależnienia.',
                tone: 'success' as const,
                read: false,
              },
              ...p.anonMarket.notifications,
            ].slice(0, 30),
          },
        },
      },
      {
        date: save.currentDate,
        title: `Odebrano przesyłkę ${order.orderCode}`,
        description: `Dodano zamówione pozycje do ekwipunku (${order.items.length} poz.).`,
        tone: 'neutral',
      }
    ),
    message: `Odebrano zamówienie ${order.orderCode}. Możesz je teraz podejrzeć w aplikacji Substancje.`,
  };
}

export function rateAnonVendor(
  save: SaveGame,
  orderId: string,
  rating: number,
  comment: string
): SaveGame {
  const p = ensurePsychoactiveState(save);
  const order = p.anonMarket.orders.find((o) => o.id === orderId);
  if (!order || order.rated) return save;
  const clampedRating = clamp(Math.round(rating), 1, 5);
  const nextVendors = p.anonMarket.vendors.map((v) => {
    if (v.id !== order.vendorId) return v;
    const totalScore = v.rating * v.reviewCount + clampedRating;
    const nextCount = v.reviewCount + 1;
    return {
      ...v,
      rating: Math.round((totalScore / nextCount) * 10) / 10,
      reviewCount: nextCount,
      reviews: [
        {
          id: makeId('rev'),
          author: p.anonMarket.alias,
          rating: clampedRating,
          comment: comment.trim().slice(0, 140) || 'Transakcja zakończona.',
          date: save.currentDate,
        },
        ...v.reviews,
      ].slice(0, 12),
    };
  });
  return {
    ...save,
    psychoactive: {
      ...p,
      anonMarket: {
        ...p.anonMarket,
        vendors: nextVendors,
        orders: p.anonMarket.orders.map((o) => (o.id === orderId ? { ...o, rated: true } : o)),
      },
    },
  };
}

export function markAnonNotificationsRead(save: SaveGame): SaveGame {
  const p = ensurePsychoactiveState(save);
  return {
    ...save,
    psychoactive: {
      ...p,
      anonMarket: {
        ...p.anonMarket,
        notifications: p.anonMarket.notifications.map((n) => ({ ...n, read: true })),
      },
    },
  };
}

// ============================================================================
// DOMESTIC & CROSS-BORDER ILLEGAL TRANSPORT MISSIONS
// ============================================================================

export function refreshTransportMissions(save: SaveGame): SaveGame {
  const p = ensurePsychoactiveState(save);
  const active = p.transport.missions.filter(
    (m) => m.status === 'accepted' || m.status === 'in_transit' || m.status === 'checkpoint'
  );
  const fresh = generateTransportMissions(save.currentDate, p.transport.reputation);
  return {
    ...save,
    psychoactive: {
      ...p,
      transport: {
        ...p.transport,
        lastRefreshedDate: save.currentDate,
        missions: [...active, ...fresh],
      },
    },
  };
}

export function acceptTransportMission(save: SaveGame, missionId: string): { nextState: SaveGame; message: string } {
  const p = ensurePsychoactiveState(save);
  if (p.transport.missions.some((m) => m.status === 'accepted' || m.status === 'in_transit' || m.status === 'checkpoint')) {
    return { nextState: save, message: 'Masz już aktywne zlecenie transportowe — najpierw je zakończ lub odrzuć.' };
  }
  const target = p.transport.missions.find((m) => m.id === missionId);
  if (!target || target.status !== 'available') {
    return { nextState: save, message: 'To zlecenie nie jest już dostępne.' };
  }
  return {
    nextState: {
      ...save,
      psychoactive: {
        ...p,
        transport: {
          ...p.transport,
          missions: p.transport.missions.map((m) =>
            m.id === missionId ? { ...m, status: 'accepted' as const, progressStep: 1 } : m
          ),
        },
      },
    },
    message: `Przyjęto zlecenie ${target.code}: ${target.origin} → ${target.destination}.`,
  };
}

export function declineTransportMission(save: SaveGame, missionId: string): SaveGame {
  const p = ensurePsychoactiveState(save);
  return {
    ...save,
    psychoactive: {
      ...p,
      transport: {
        ...p.transport,
        missions: p.transport.missions.map((m) =>
          m.id === missionId ? { ...m, status: 'declined' as const, outcomeNote: 'Zlecenie odrzucone przez gracza.' } : m
        ),
      },
    },
  };
}

export function advanceTransportMissionStep(
  save: SaveGame,
  missionId: string
): { nextState: SaveGame; outcome: 'transit' | 'checkpoint' | 'completed' | 'confiscated' | 'arrested'; message: string } {
  const p = ensurePsychoactiveState(save);
  const m = p.transport.missions.find((item) => item.id === missionId);
  if (!m) return { nextState: save, outcome: 'transit', message: 'Nie znaleziono zlecenia.' };

  if (m.status === 'accepted') {
    // Move to route transit & decide if a border/police check happens
    const vitals = computeLiveHealthVitals(save);
    const checkChance = clamp(m.checkpointChancePct + Math.round(vitals.policeRiskBonusPct * 0.25), 10, 92);
    const hitCheck = Math.random() * 100 < checkChance;
    if (hitCheck) {
      return {
        nextState: {
          ...save,
          currentTimeMinutes: (save.currentTimeMinutes + 45) % 1440,
          psychoactive: {
            ...p,
            transport: {
              ...p.transport,
              missions: p.transport.missions.map((item) =>
                item.id === missionId
                  ? {
                      ...item,
                      status: 'checkpoint' as const,
                      progressStep: 2,
                      checkpointSummary:
                        m.scope === 'międzynarodowy'
                          ? `Kontrola graniczna / służb celnych przed wjazdem: ${m.countryLabel}.`
                          : 'Rutynowa kontrola drogowa policji na trasie krajowej.',
                    }
                  : item
              ),
            },
          },
        },
        outcome: 'checkpoint',
        message: `🚨 ${m.scope === 'międzynarodowy' ? 'Kontrola graniczna' : 'Kontrola policyjna'}! Sprawdź wynik przejazdu.`,
      };
    }

    return {
      nextState: {
        ...save,
        currentTimeMinutes: (save.currentTimeMinutes + 60) % 1440,
        psychoactive: {
          ...p,
          transport: {
            ...p.transport,
            missions: p.transport.missions.map((item) =>
              item.id === missionId ? { ...item, status: 'in_transit' as const, progressStep: 2 } : item
            ),
          },
        },
      },
      outcome: 'transit',
      message: 'Przejazd bez kontroli — zbliżasz się do celu.',
    };
  }

  if (m.status === 'checkpoint') {
    const roll = Math.random() * 100;
    // Higher-risk missions have higher confiscation/arrest chance
    const arrestThreshold = m.riskLevel === 'ekstremalne' ? 42 : m.riskLevel === 'wysokie' ? 30 : 18;
    const confiscateThreshold = arrestThreshold + 28;

    if (roll < arrestThreshold) {
      const fine: CourtFine = {
        id: makeId('fine'),
        reason: `Przewóz nielegalnych substancji (${m.origin} → ${m.destination})`,
        amount: m.fineIfCaughtPln,
        issuedDate: save.currentDate,
        dueDate: addDaysISO(save.currentDate, 30),
        paid: false,
        authority: m.scope === 'międzynarodowy' ? 'Straż Graniczna / Sąd' : 'Policja / Sąd',
      };
      const nextLegal = {
        ...save.legal,
        status: 'SKAZANY' as const,
        wantedByPolice: false,
        courtFines: [fine, ...(save.legal.courtFines || [])],
        prisonSentence: {
          reason: `Nielegalny transport (${m.countryLabel})`,
          startedDate: save.currentDate,
          totalMinutes: m.prisonDaysIfCaught * 1440,
          remainingMinutes: m.prisonDaysIfCaught * 1440,
          postReleaseFineAmount: m.fineIfCaughtPln,
        },
      };
      return {
        nextState: appendEvent(
          {
            ...save,
            criminalRecordCount: (save.criminalRecordCount || 0) + 1,
            trust: clamp((save.trust || 50) - 18, 0, 100),
            stress: clamp((save.stress || 20) + 32, 0, 100),
            legal: nextLegal,
            psychoactive: {
              ...p,
              transport: {
                ...p.transport,
                failedCount: p.transport.failedCount + 1,
                reputation: clamp(p.transport.reputation + m.reputationDeltaOnFail, 0, 100),
                missions: p.transport.missions.map((item) =>
                  item.id === missionId
                    ? {
                        ...item,
                        status: 'failed_arrested' as const,
                        progressStep: 3,
                        outcomeNote: `Areszt i wyrok: ${m.prisonDaysIfCaught} dni oraz grzywna ${m.fineIfCaughtPln} zł.`,
                      }
                    : item
                ),
              },
            },
          },
          {
            date: save.currentDate,
            title: '⛓️ Zatrzymanie i kara więzienia (transport)',
            description: `Wykryto ładunek na kontroli (${m.countryLabel}). Grzywna: ${m.fineIfCaughtPln} zł, kara: ${m.prisonDaysIfCaught} dni.`,
            tone: 'negative',
            amount: -m.fineIfCaughtPln,
          }
        ),
        outcome: 'arrested',
        message: `Zatrzymanie! Konfiskata ładunku, grzywna ${m.fineIfCaughtPln} zł i kara ${m.prisonDaysIfCaught} dni więzienia.`,
      };
    }

    if (roll < confiscateThreshold) {
      const finePln = Math.round(m.fineIfCaughtPln * 0.55);
      const fine: CourtFine = {
        id: makeId('fine'),
        reason: `Konfiskata ładunku na trasie ${m.origin} → ${m.destination}`,
        amount: finePln,
        issuedDate: save.currentDate,
        dueDate: addDaysISO(save.currentDate, 21),
        paid: false,
        authority: m.scope === 'międzynarodowy' ? 'Służby Celne' : 'Policja',
      };
      return {
        nextState: appendEvent(
          {
            ...save,
            criminalRecordCount: (save.criminalRecordCount || 0) + 1,
            trust: clamp((save.trust || 50) - 8, 0, 100),
            stress: clamp((save.stress || 20) + 18, 0, 100),
            legal: {
              ...save.legal,
              status: save.legal.status === 'NIEPOSZUKIWANY' ? ('PODEJRZANY' as const) : save.legal.status,
              courtFines: [fine, ...(save.legal.courtFines || [])],
            },
            psychoactive: {
              ...p,
              transport: {
                ...p.transport,
                failedCount: p.transport.failedCount + 1,
                reputation: clamp(p.transport.reputation + m.reputationDeltaOnFail, 0, 100),
                missions: p.transport.missions.map((item) =>
                  item.id === missionId
                    ? {
                        ...item,
                        status: 'failed_confiscated' as const,
                        progressStep: 3,
                        outcomeNote: `Konfiskata przesyłki, grzywna ${finePln} zł i wpis do akt.`,
                      }
                    : item
                ),
              },
            },
          },
          {
            date: save.currentDate,
            title: '🚨 Konfiskata ładunku i zarzuty',
            description: `Przesyłka została zatrzymana. Nałożono grzywnę ${finePln} zł.`,
            tone: 'negative',
            amount: -finePln,
          }
        ),
        outcome: 'confiscated',
        message: `Konfiskata towaru! Nałożono grzywnę ${finePln} zł i wszczęto postępowanie.`,
      };
    }
    // Passed checkpoint -> complete below
  }

  // Complete mission & pay out in cash
  return {
    nextState: appendEvent(
      {
        ...save,
        cashBalance: round1((save.cashBalance || 0) + m.payoutPln),
        illegalEarningsTotal: round1((save.illegalEarningsTotal || 0) + m.payoutPln),
        stress: clamp((save.stress || 20) + 10, 0, 100),
        psychoactive: {
          ...p,
          transport: {
            ...p.transport,
            completedCount: p.transport.completedCount + 1,
            totalEarnedPln: round1(p.transport.totalEarnedPln + m.payoutPln),
            reputation: clamp(p.transport.reputation + m.reputationDeltaOnSuccess, 0, 100),
            missions: p.transport.missions.map((item) =>
              item.id === missionId
                ? {
                    ...item,
                    status: 'completed' as const,
                    progressStep: 3,
                    outcomeNote: `Zakończono pomyślnie. Wypłata: +${m.payoutPln.toLocaleString('pl-PL')} zł (gotówka).`,
                  }
                : item
            ),
          },
        },
      },
      {
        date: save.currentDate,
        title: `Dostarczono transport (${m.code})`,
        description: `${m.origin} → ${m.destination}. Wynagrodzenie: +${m.payoutPln.toLocaleString('pl-PL')} zł (gotówka).`,
        tone: 'positive',
        amount: m.payoutPln,
      }
    ),
    outcome: 'completed',
    message: `Zlecenie ${m.code} ukończone! Wypłacono +${m.payoutPln.toLocaleString('pl-PL')} zł (gotówka).`,
  };
}

export { SIDE_EFFECT_LABELS, PHASE_LABELS_PL };
