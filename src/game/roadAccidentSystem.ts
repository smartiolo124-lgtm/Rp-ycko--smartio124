import type { OwnedCar } from './cars';
import { addDaysISO, formatPLN, getExactAge } from './catalog';
import { archiveDeceasedCharacter } from './deathArchive';
import { calculateInsuredMedicalCost } from './healthInsurance';
import { formatTimeMinutesClock } from './vehicleTheftSystem';
import type { CourtCaseRecord, LegalState, LegalStatus, LifeEventItem, SaveGame } from './types';

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function uid(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

// ============================================================================
// 1. CORE TYPES
// ============================================================================

export type AccidentSeverity = 'scrape' | 'minor' | 'moderate' | 'severe' | 'catastrophic';

export type AccidentObstacleType =
  | 'vehicle'
  | 'bus'
  | 'truck'
  | 'parked_car'
  | 'building'
  | 'guardrail'
  | 'curb'
  | 'pedestrian'
  | 'barrier';

export type PedestrianInjuryOutcome =
  | 'minor'
  | 'serious'
  | 'unconscious'
  | 'critical'
  | 'fatal';

export type FaultVerdictType =
  | 'driver_fault'
  | 'pedestrian_fault'
  | 'shared_fault'
  | 'no_driver_fault';

export type PlayerInjurySeverity =
  | 'none'
  | 'bruises'
  | 'limb_injury'
  | 'severe'
  | 'unconscious'
  | 'critical'
  | 'fatal';

export interface VehicleDamageState {
  frontCrushPct: number; // 0..100
  rearCrushPct: number; // 0..100
  sideCrushPct: number; // 0..100
  sideHitSide?: 'left' | 'right';
  impactSeed?: number;
  engineDisabled: boolean;
  wheelsDamaged: boolean;
  windowsBroken: boolean;
  bodyDeformed: boolean;
  rolledOver: boolean;
  immobilized: boolean;
  offRoad: boolean;
  needsFireBrigade: boolean;
  lastCrashDate?: string;
  lastCrashSummary?: string;
}

export interface OtherDriverIncidentInfo {
  present: boolean;
  name: string;
  gender: 'male' | 'female';
  brand: string;
  modelName: string;
  plateNumber: string;
  marketValue: number;
  cashOnHand: number;
  phoneValuePln: number;
  injuryLabel: string;
  status: 'alive' | 'injured' | 'unconscious' | 'killed';
  killedMethod?: 'firearm' | 'knife' | 'beating';
  killedWeaponName?: string;
  damageState?: VehicleDamageState;
}

export interface AccidentEvidenceItem {
  id: string;
  kind: 'cctv' | 'witness' | 'skid_marks' | 'vehicle_damage' | 'speed_analysis' | 'expert_opinion' | 'sobriety_test';
  title: string;
  detail: string;
  favors: 'driver' | 'other' | 'neutral';
}

export interface PedestrianIncidentInfo {
  pedId: string;
  pedName: string;
  injury: PedestrianInjuryOutcome;
  injuryLabel: string;
  onCrosswalk: boolean;
  jaywalking: boolean;
  suddenEntry: boolean;
  visibleToDriver: boolean;
  survivalChancePct: number;
}

export interface OccupantInjuryResult {
  severity: PlayerInjurySeverity;
  label: string;
  description: string;
  seatbeltFastened: boolean;
  interiorImpact: boolean;
  energyDelta: number;
  stressDelta: number;
  hospitalDays: number;
  recoveryDays: number;
  treatmentCostPln: number;
  cannotWork: boolean;
  cannotDrive: boolean;
}

export interface FaultDeterminationResult {
  verdict: FaultVerdictType;
  verdictLabel: string;
  summary: string;
  factors: string[];
  evidence: AccidentEvidenceItem[];
  recommendedFinePln: number;
  recommendedPenaltyPoints: number;
  retainLicense: boolean;
  criminalCase: boolean;
  estimatedPrisonDays: number;
  compensationPln: number;
}

export type PlayerFaultStatementAnswer = 'admit' | 'deny' | 'unsure';

export interface AccidentClaimBreakdown {
  playerInjuryCompPln: number;
  playerVehicleLossPln: number;
  otherInjuryCompPln: number;
  otherVehicleLossPln: number;
  hospitalAutoPaidPln: number;
  coveredByOc: boolean;
  driverOutOfPocketOtherPln: number;
}

export interface AccidentReportRecord {
  id: string;
  reportNumber: string;
  date: string;
  timeLabel: string;
  locationLabel: string;
  severity: AccidentSeverity;
  obstacleType: AccidentObstacleType;
  speedKmh: number;
  relativeSpeedKmh: number;
  impactAngleDeg: number;
  carId: string;
  carLabel: string;
  plateNumber: string;
  damageState: VehicleDamageState;
  playerInjury: OccupantInjuryResult;
  passengerInjury?: OccupantInjuryResult;
  pedestrian?: PedestrianIncidentInfo;
  fault: FaultDeterminationResult;
  fledScene: boolean;
  fleeMethod?: 'car' | 'foot';
  servicesCalled: {
    police: boolean;
    ambulance: boolean;
    fire: boolean;
  };
  servicesAutoDispatched?: boolean;
  hospitalAutoPaid?: boolean;
  hospitalAutoPaidPln?: number;
  playerFaultAnswer?: PlayerFaultStatementAnswer | null;
  driverClaimRequested?: boolean;
  driverClaimPayoutPln?: number;
  otherPartyClaimPaidPln?: number;
  otherPartyClaimCoveredByOc?: boolean;
  otherDriverKilled?: boolean;
  otherDriverName?: string;
  legalOutcomeSummary: string;
  resolved: boolean;
}

export interface HospitalizationState {
  active: boolean;
  phase: 'hospital' | 'recovery';
  hospitalDaysRemaining: number;
  recoveryDaysRemaining: number;
  totalHospitalDays: number;
  totalRecoveryDays: number;
  injurySeverity: PlayerInjurySeverity;
  injuryLabel: string;
  treatmentCostPln: number;
  hospitalAutoPaid?: boolean;
  cannotWork: boolean;
  cannotDrive: boolean;
  admittedDate: string;
  reason: string;
}

export interface ActiveRoadAccidentScene {
  id: string;
  severity: AccidentSeverity;
  obstacleType: AccidentObstacleType;
  speedKmh: number;
  relativeSpeedKmh: number;
  impactAngleDeg: number;
  speedLimitKmh: number;
  locationLabel: string;
  carId: string;
  carLabel: string;
  plateNumber: string;
  carValuePln: number;
  techDamagePct: number;
  tireDamagePct: number;
  hasValidOc: boolean;
  damageState: VehicleDamageState;
  seatbeltFastened: boolean;
  hasPassenger: boolean;
  passengerSeatbeltFastened: boolean;
  playerInjury: OccupantInjuryResult;
  passengerInjury?: OccupantInjuryResult;
  pedestrian?: PedestrianIncidentInfo;
  otherDriver?: OtherDriverIncidentInfo;
  witnessesCount: number;
  witnessNames: string[];
  fault: FaultDeterminationResult;
  baseFault: FaultDeterminationResult;
  isHeadOn: boolean;
  isIntoxicated: boolean;
  airbagsDeployed: boolean;
  // Live post-crash state
  policeCalled: boolean;
  ambulanceCalled: boolean;
  fireCalled: boolean;
  servicesAutoDispatched: boolean;
  highDriverFaultRisk: boolean;
  driverFaultProbabilityPct: number;
  playerFaultAnswer: PlayerFaultStatementAnswer | null;
  playerFaultStatementNote?: string;
  driverClaimRequested: boolean;
  otherPartyClaimSettled: boolean;
  claimBreakdown: AccidentClaimBreakdown;
  stayedAtScene: boolean;
  startedAtMs: number;
  resolvedReport?: AccidentReportRecord;
}

export const ACCIDENT_SEVERITY_LABELS: Record<AccidentSeverity, string> = {
  scrape: 'Drobne otarcie',
  minor: 'Lekka stłuczka',
  moderate: 'Średnia kolizja',
  severe: 'Poważny wypadek',
  catastrophic: 'Wypadek katastrofalny',
};

export const OBSTACLE_LABELS: Record<AccidentObstacleType, string> = {
  vehicle: 'Inny samochód',
  bus: 'Autobus miejski',
  truck: 'Ciężarówka',
  parked_car: 'Zaparkowany pojazd',
  building: 'Ściana budynku',
  guardrail: 'Barierka energochłonna',
  curb: 'Krawężnik / wyspa',
  pedestrian: 'Pieszy',
  barrier: 'Przeszkoda drogowa',
};

export const PEDESTRIAN_INJURY_LABELS: Record<PedestrianInjuryOutcome, string> = {
  minor: 'Lekkie obrażenia',
  serious: 'Poważne obrażenia',
  unconscious: 'Utrata przytomności',
  critical: 'Stan krytyczny',
  fatal: 'Śmierć na miejscu',
};

export const FAULT_VERDICT_LABELS: Record<FaultVerdictType, string> = {
  driver_fault: 'Wina kierowcy',
  pedestrian_fault: 'Wina pieszego',
  shared_fault: 'Współwina',
  no_driver_fault: 'Brak winy kierowcy',
};

// ============================================================================
// 2. PHYSICS & STRUCTURAL STRENGTH HELPERS
// ============================================================================

export function getVehicleSafetyStrength(car?: OwnedCar | null): number {
  if (!car) return 1.0;
  if (car.motoSpec) return 0.35; // motorcycles offer minimal crash cage
  if (car.isTruckCatC || car.config.isTruckCatC) return 1.48;
  const body = car.config.bodyType;
  if (body === 'suv' || body === 'boxy_suv') return 1.24;
  if (body === 'sedan') return 1.08;
  if (body === 'coupe' || body === 'supercar') return 1.12;
  return 0.94; // hatchback / city
}

export function getEstimatedVehicleMassKg(car?: OwnedCar | null): number {
  if (!car) return 1450;
  if (car.motoSpec) return car.motoSpec.weightKg || 190;
  if (car.isTruckCatC || car.config.isTruckCatC) return car.gvwKg ? Math.min(18000, Math.round(car.gvwKg * 0.65)) : 9500;
  const body = car.config.bodyType;
  if (body === 'boxy_suv') return 2250;
  if (body === 'suv') return 2080;
  if (body === 'sedan') return 1560;
  if (body === 'supercar') return 1480;
  if (body === 'coupe') return 1420;
  return 1280;
}

export function getObstacleMassAndRigidity(obstacle: AccidentObstacleType): {
  massKg: number;
  rigidity: number;
} {
  switch (obstacle) {
    case 'truck':
      return { massKg: 14000, rigidity: 1.42 };
    case 'bus':
      return { massKg: 11500, rigidity: 1.35 };
    case 'building':
      return { massKg: 999999, rigidity: 1.48 };
    case 'guardrail':
    case 'barrier':
      return { massKg: 12000, rigidity: 1.05 };
    case 'vehicle':
      return { massKg: 1500, rigidity: 1.0 };
    case 'parked_car':
      return { massKg: 1450, rigidity: 0.92 };
    case 'curb':
      return { massKg: 999999, rigidity: 0.65 };
    case 'pedestrian':
      return { massKg: 78, rigidity: 0.14 };
    default:
      return { massKg: 1500, rigidity: 1.0 };
  }
}

export interface CollisionPhysicsEvaluation {
  severity: AccidentSeverity;
  effectiveDeltaVKmh: number;
  energyScore: number; // 0..200+
  techDamagePct: number;
  tireDamagePct: number;
  damageState: VehicleDamageState;
  airbagsDeployed: boolean;
  triggersMmiCrash: boolean;
  triggersCrashLock: boolean;
}

export function evaluateVehicleCollisionPhysics(params: {
  car?: OwnedCar | null;
  speedKmh: number;
  relativeSpeedKmh: number;
  impactAngleDeg: number; // 0 = frontal, 90 = side, 180 = rear
  obstacleType: AccidentObstacleType;
  isHeadOn?: boolean;
  isOffRoad?: boolean;
  sideHitSide?: 'left' | 'right';
  currentDate?: string;
}): CollisionPhysicsEvaluation {
  const {
    car,
    speedKmh,
    relativeSpeedKmh,
    impactAngleDeg,
    obstacleType,
    isHeadOn = false,
    isOffRoad = false,
    sideHitSide,
    currentDate,
  } = params;

  const absSpd = Math.max(0, speedKmh);
  const absRel = Math.max(0, relativeSpeedKmh);
  const effectiveSpeed = Math.max(absSpd * 0.85, absRel);

  const playerMass = getEstimatedVehicleMassKg(car);
  const safetyStrength = getVehicleSafetyStrength(car);
  const obs = getObstacleMassAndRigidity(obstacleType);
  const massFactor =
    obstacleType === 'pedestrian'
      ? 0.12
      : clamp(obs.massKg / (playerMass + obs.massKg), 0.32, 1.0) * 1.45;
  const angleNorm = clamp(Math.abs(((impactAngleDeg % 360) + 360) % 360), 0, 360);
  const isRear = angleNorm > 135 && angleNorm < 225;
  const isSide = (angleNorm >= 45 && angleNorm <= 135) || (angleNorm >= 225 && angleNorm <= 315);
  const angleFactor = isHeadOn ? 1.28 : isSide ? 1.12 : isRear ? 0.86 : 1.0;

  const effectiveDeltaVKmh = Math.round(effectiveSpeed * massFactor * (obs.rigidity * 0.82) * angleFactor);
  const energyScore = Math.round(
    (effectiveDeltaVKmh * effectiveDeltaVKmh) / (95 * Math.max(0.75, safetyStrength))
  );

  // Strict threshold: no road accident when driving below 35 km/h!
  let severity: AccidentSeverity;
  if (absSpd < 35) {
    severity = absSpd < 18 && absRel < 18 ? 'scrape' : 'minor';
  } else if (obstacleType === 'pedestrian') {
    severity = absSpd >= 68 ? 'severe' : absSpd >= 36 ? 'moderate' : 'minor';
  } else if (absRel < 16 && absSpd < 18) {
    severity = 'scrape';
  } else if (absRel < 32 && absSpd < 36 && !isHeadOn) {
    severity = 'minor';
  } else if (effectiveDeltaVKmh < 58 && energyScore < 32) {
    severity = 'moderate';
  } else if (effectiveDeltaVKmh < 96 && energyScore < 82) {
    severity = 'severe';
  } else {
    severity = 'catastrophic';
  }

  // Crush scales directly and proportionally with collision force/speed
  const continuousCrush = clamp(
    Math.round((Math.max(effectiveDeltaVKmh, absRel * 0.88) / 145) * 86),
    3,
    90
  );
  const [minBand, maxBand]: [number, number] =
    severity === 'catastrophic'
      ? [64, 92]
      : severity === 'severe'
        ? [42, 68]
        : severity === 'moderate'
          ? [18, 42]
          : severity === 'minor'
            ? [6, 20]
            : [2, 8];
  const proportionalCrush = clamp(continuousCrush, minBand, maxBand);

  const prev = car?.damageState;
  const frontAdd = !isSide && !isRear ? proportionalCrush : 0;
  const rearAdd = isRear ? Math.max(2, Math.round(proportionalCrush * 0.92)) : 0;
  const sideAdd = isSide ? Math.max(2, Math.round(proportionalCrush * 0.95)) : 0;

  const frontCrushPct = clamp((prev?.frontCrushPct ?? 0) + (obstacleType === 'pedestrian' ? Math.round(frontAdd * 0.42) : frontAdd), 0, 100);
  const rearCrushPct = clamp((prev?.rearCrushPct ?? 0) + rearAdd, 0, 100);
  const sideCrushPct = clamp((prev?.sideCrushPct ?? 0) + sideAdd, 0, 100);
  const resolvedSideHit: 'left' | 'right' | undefined = isSide
    ? (sideHitSide ?? (angleNorm > 180 ? 'left' : 'right'))
    : prev?.sideHitSide;

  const rolledOver =
    obstacleType !== 'pedestrian' &&
    ((severity === 'catastrophic' && (isSide || isOffRoad || Math.random() < 0.42)) ||
      (severity === 'severe' && isSide && absSpd >= 78 && Math.random() < 0.24));
  const engineDisabled =
    Boolean(prev?.engineDisabled) ||
    (obstacleType !== 'pedestrian' &&
      (severity === 'catastrophic' ||
        (severity === 'severe' && (frontCrushPct >= 48 || Math.random() < 0.65))));
  const wheelsDamaged =
    Boolean(prev?.wheelsDamaged) ||
    (obstacleType !== 'pedestrian' &&
      (severity === 'catastrophic' ||
        severity === 'severe' ||
        (severity === 'moderate' && (isSide || obstacleType === 'curb' || Math.random() < 0.4))));
  const windowsBroken =
    Boolean(prev?.windowsBroken) ||
    severity === 'catastrophic' ||
    severity === 'severe' ||
    (obstacleType === 'pedestrian' && absSpd >= 42) ||
    rolledOver;
  const bodyDeformed =
    Boolean(prev?.bodyDeformed) ||
    frontCrushPct >= 28 ||
    rearCrushPct >= 28 ||
    sideCrushPct >= 28 ||
    rolledOver;
  const immobilized =
    Boolean(prev?.immobilized) ||
    engineDisabled ||
    rolledOver ||
    severity === 'catastrophic' ||
    (severity === 'severe' && (wheelsDamaged || frontCrushPct >= 52));
  const needsFireBrigade =
    obstacleType !== 'pedestrian' &&
    (rolledOver ||
      severity === 'catastrophic' ||
      (severity === 'severe' && frontCrushPct >= 62 && Math.random() < 0.45));

  const techDamagePct =
    obstacleType === 'pedestrian'
      ? severity === 'severe'
        ? 14
        : severity === 'moderate'
          ? 7
          : severity === 'minor'
            ? 2
            : 0
      : severity === 'catastrophic'
        ? clamp(Math.round(58 + Math.random() * 24), 52, 88)
        : severity === 'severe'
          ? clamp(Math.round(34 + Math.random() * 20), 28, 58)
          : severity === 'moderate'
            ? clamp(Math.round(14 + Math.random() * 12), 10, 28)
            : severity === 'minor'
              ? clamp(Math.round(3 + Math.random() * 5), 2, 9)
              : Math.random() < 0.45
                ? 1
                : 0;

  const tireDamagePct =
    obstacleType === 'pedestrian'
      ? severity === 'severe'
        ? 6
        : 2
      : severity === 'catastrophic'
        ? 36
        : severity === 'severe'
          ? 20
          : severity === 'moderate'
            ? 10
            : severity === 'minor'
              ? 3
              : 0;

  const airbagsDeployed =
    obstacleType !== 'pedestrian' &&
    (severity === 'catastrophic' ||
      severity === 'severe' ||
      (severity === 'moderate' && isHeadOn));

  const triggersMmiCrash =
    absSpd >= 35 &&
    (severity === 'severe' ||
      severity === 'catastrophic' ||
      (obstacleType === 'pedestrian' && severity === 'moderate'));

  const triggersCrashLock = triggersMmiCrash || immobilized;

  const damageState: VehicleDamageState = {
    frontCrushPct,
    rearCrushPct,
    sideCrushPct,
    sideHitSide: resolvedSideHit,
    impactSeed: prev?.impactSeed ?? Math.random(),
    engineDisabled,
    wheelsDamaged,
    windowsBroken,
    bodyDeformed,
    rolledOver,
    immobilized,
    offRoad: Boolean(isOffRoad || prev?.offRoad || (severity === 'catastrophic' && Math.random() < 0.55)),
    needsFireBrigade,
    lastCrashDate: currentDate,
    lastCrashSummary: `${ACCIDENT_SEVERITY_LABELS[severity]} (${OBSTACLE_LABELS[obstacleType]}, ${Math.round(absRel)} km/h)`,
  };

  return {
    severity,
    effectiveDeltaVKmh,
    energyScore,
    techDamagePct,
    tireDamagePct,
    damageState,
    airbagsDeployed,
    triggersMmiCrash,
    triggersCrashLock,
  };
}

// ============================================================================
// 3. PEDESTRIAN HIT EVALUATION (70+ km/h very high fatality, NEVER 100%)
// ============================================================================

export function evaluatePedestrianCollision(params: {
  pedId: string;
  pedName: string;
  speedKmh: number;
  car?: OwnedCar | null;
  onCrosswalk: boolean;
  jaywalking: boolean;
  suddenEntry: boolean;
  visibleToDriver: boolean;
}): PedestrianIncidentInfo {
  const { pedId, pedName, speedKmh, car, onCrosswalk, jaywalking, suddenEntry, visibleToDriver } = params;
  const mass = getEstimatedVehicleMassKg(car);
  const massMult = car?.motoSpec ? 0.62 : clamp(mass / 1500, 0.82, 1.45);
  const effSpd = speedKmh * massMult;

  // Survival curve: high speed 70+ km/h has very high fatality, NEVER 100% (capped at 90% fatal)
  let fatalProb = 0;
  let critProb = 0;
  let uncProb = 0;
  let seriousProb = 0;

  if (effSpd >= 95) {
    fatalProb = 0.86;
    critProb = 0.11;
    uncProb = 0.025;
    seriousProb = 0.005;
  } else if (effSpd >= 70) {
    const t = clamp((effSpd - 70) / 25, 0, 1);
    fatalProb = 0.56 + t * 0.28; // 56% .. 84% (never 100%)
    critProb = 0.28 - t * 0.15;
    uncProb = 0.11 - t * 0.07;
    seriousProb = Math.max(0.01, 1 - fatalProb - critProb - uncProb);
  } else if (effSpd >= 50) {
    fatalProb = 0.18;
    critProb = 0.28;
    uncProb = 0.26;
    seriousProb = 0.24;
  } else if (effSpd >= 32) {
    fatalProb = 0.03;
    critProb = 0.1;
    uncProb = 0.2;
    seriousProb = 0.42;
  } else {
    fatalProb = 0;
    critProb = 0.01;
    uncProb = 0.06;
    seriousProb = 0.25;
  }

  // Clamp fatal probability strictly below 0.92
  fatalProb = Math.min(0.9, fatalProb);

  const roll = Math.random();
  let injury: PedestrianInjuryOutcome;
  if (roll < fatalProb) injury = 'fatal';
  else if (roll < fatalProb + critProb) injury = 'critical';
  else if (roll < fatalProb + critProb + uncProb) injury = 'unconscious';
  else if (roll < fatalProb + critProb + uncProb + seriousProb) injury = 'serious';
  else injury = 'minor';

  return {
    pedId,
    pedName,
    injury,
    injuryLabel: PEDESTRIAN_INJURY_LABELS[injury],
    onCrosswalk,
    jaywalking,
    suddenEntry,
    visibleToDriver,
    survivalChancePct: Math.round((1 - fatalProb) * 100),
  };
}

// ============================================================================
// 4. OCCUPANT INJURY ENGINE (DRIVER + PASSENGER, INDIVIDUAL SEATBELTS)
// ============================================================================

export function evaluateOccupantInjuries(params: {
  severity: AccidentSeverity;
  effectiveDeltaVKmh: number;
  car?: OwnedCar | null;
  seatbeltFastened: boolean;
  isHeadOn: boolean;
  rolledOver: boolean;
  obstacleType: AccidentObstacleType;
  roleLabel: 'Kierowca' | 'Pasażer';
}): OccupantInjuryResult {
  const {
    severity,
    effectiveDeltaVKmh,
    car,
    seatbeltFastened,
    isHeadOn,
    rolledOver,
    obstacleType,
    roleLabel,
  } = params;

  if (obstacleType === 'pedestrian' || severity === 'scrape') {
    return {
      severity: 'none',
      label: 'Brak poważnych obrażeń',
      description: `${roleLabel} bez obrażeń fizycznych (możliwy silny szok emocjonalny).`,
      seatbeltFastened,
      interiorImpact: false,
      energyDelta: obstacleType === 'pedestrian' ? -6 : 0,
      stressDelta: obstacleType === 'pedestrian' ? 28 : 2,
      hospitalDays: 0,
      recoveryDays: 0,
      treatmentCostPln: 0,
      cannotWork: false,
      cannotDrive: false,
    };
  }

  const safety = getVehicleSafetyStrength(car);
  const beltFactor = seatbeltFastened ? 0.52 : 1.38;
  const rolloverBoost = rolledOver ? 1.28 : 1.0;
  const headOnBoost = isHeadOn ? 1.22 : 1.0;
  const traumaScore = (effectiveDeltaVKmh * beltFactor * rolloverBoost * headOnBoost) / Math.max(0.6, safety);

  // Death MUST remain RARE (only on extreme catastrophic impacts, never guaranteed!)
  let fatalChance = 0;
  if (!seatbeltFastened && severity === 'catastrophic' && effectiveDeltaVKmh >= 102) {
    fatalChance = clamp((effectiveDeltaVKmh - 100) / 140, 0.06, 0.24);
  } else if (seatbeltFastened && severity === 'catastrophic' && effectiveDeltaVKmh >= 138 && rolledOver) {
    fatalChance = 0.05;
  }

  const r = Math.random();
  let sev: PlayerInjurySeverity;
  if (r < fatalChance) {
    sev = 'fatal';
  } else if (traumaScore >= 115 || (severity === 'catastrophic' && !seatbeltFastened && r < 0.45)) {
    sev = 'critical';
  } else if (traumaScore >= 86) {
    sev = 'unconscious';
  } else if (traumaScore >= 62) {
    sev = 'severe';
  } else if (traumaScore >= 38) {
    sev = 'limb_injury';
  } else if (traumaScore >= 20 || severity === 'moderate') {
    sev = 'bruises';
  } else {
    sev = 'none';
  }

  const interiorImpact = !seatbeltFastened && (sev === 'limb_injury' || sev === 'severe' || sev === 'unconscious' || sev === 'critical' || sev === 'fatal');

  const meta: Record<
    PlayerInjurySeverity,
    { label: string; desc: string; hDays: number; rDays: number; cost: number; eDelta: number; sDelta: number; noWork: boolean; noDrive: boolean }
  > = {
    none: {
      label: 'Brak poważnych obrażeń',
      desc: seatbeltFastened
        ? `${roleLabel} był zapięty w pasy bezpieczeństwa — wyszedł z kolizji bez obrażeń.`
        : `${roleLabel} miał dużo szczęścia i uniknął obrażeń mimo braku pasów.`,
      hDays: 0,
      rDays: 0,
      cost: 0,
      eDelta: -4,
      sDelta: 10,
      noWork: false,
      noDrive: false,
    },
    bruises: {
      label: 'Stłuczenia i otarcia',
      desc: `${roleLabel} doznał powierzchownych stłuczeń klatki piersiowej i barków${interiorImpact ? ' (uderzenie o element wnętrza)' : ''}.`,
      hDays: 0,
      rDays: 2,
      cost: 280,
      eDelta: -14,
      sDelta: 22,
      noWork: false,
      noDrive: false,
    },
    limb_injury: {
      label: 'Uraz kończyn / złamanie',
      desc: `${roleLabel} doznał bolesnego urazu kończyny wymagającego zaopatrzenia ortopedycznego${interiorImpact ? ' po uderzeniu o deskę rozdzielczą / drzwi' : ''}.`,
      hDays: 1,
      rDays: 6,
      cost: 1650,
      eDelta: -26,
      sDelta: 30,
      noWork: true,
      noDrive: true,
    },
    severe: {
      label: 'Poważne obrażenia wielonarządowe',
      desc: `${roleLabel} odniósł poważne obrażenia wymagające natychmiastowego transportu karetką na SOR i hospitalizacji.`,
      hDays: 4,
      rDays: 10,
      cost: 4800,
      eDelta: -42,
      sDelta: 42,
      noWork: true,
      noDrive: true,
    },
    unconscious: {
      label: 'Utrata przytomności (wstrząs mózgu)',
      desc: `${roleLabel} stracił przytomność wskutek silnego przeciążenia${interiorImpact ? ' i uderzenia głową o elementy kabiny (brak pasów)' : ''}. Wymaga pilnej pomocy ratowników.`,
      hDays: 5,
      rDays: 12,
      cost: 6200,
      eDelta: -58,
      sDelta: 48,
      noWork: true,
      noDrive: true,
    },
    critical: {
      label: 'Stan krytyczny (zagrożenie życia)',
      desc: `${roleLabel} znajduje się w stanie krytycznym — konieczna natychmiastowa akcja ratunkowa, OIOM oraz długa rekonwalescencja.`,
      hDays: 9,
      rDays: 18,
      cost: 11500,
      eDelta: -72,
      sDelta: 56,
      noWork: true,
      noDrive: true,
    },
    fatal: {
      label: 'Śmierć na miejscu',
      desc: `${roleLabel} poniósł śmierć wskutek ekstremalnych obrażeń powypadkowych.`,
      hDays: 0,
      rDays: 0,
      cost: 0,
      eDelta: -100,
      sDelta: 100,
      noWork: true,
      noDrive: true,
    },
  };

  const m = meta[sev];
  return {
    severity: sev,
    label: m.label,
    description: m.desc,
    seatbeltFastened,
    interiorImpact,
    energyDelta: m.eDelta,
    stressDelta: m.sDelta,
    hospitalDays: m.hDays,
    recoveryDays: m.rDays,
    treatmentCostPln: m.cost,
    cannotWork: m.noWork,
    cannotDrive: m.noDrive,
  };
}

// ============================================================================
// 5. POLICE & COURT FAULT DETERMINATION (PEDESTRIAN & VEHICLE ACCIDENTS)
// ============================================================================

export function determinePedestrianFault(params: {
  ped: PedestrianIncidentInfo;
  speedKmh: number;
  speedLimitKmh: number;
  isIntoxicated: boolean;
  locationLabel: string;
}): FaultDeterminationResult {
  const { ped, speedKmh, speedLimitKmh, isIntoxicated, locationLabel } = params;
  const overspeed = Math.max(0, Math.round(speedKmh - speedLimitKmh));
  const factors: string[] = [];
  const evidence: AccidentEvidenceItem[] = [];

  if (ped.onCrosswalk) {
    factors.push('Pieszy znajdował się na wyznaczonym przejściu dla pieszych');
  } else if (ped.jaywalking) {
    factors.push('Pieszy przechodził poza przejściem dla pieszych w miejscu niedozwolonym');
  }
  if (ped.suddenEntry) {
    factors.push('Pieszy wtargnął bezpośrednio przed nadjeżdżający pojazd');
  }
  if (overspeed > 10) {
    factors.push(`Kierowca przekroczył dopuszczalną prędkość o ${overspeed} km/h (${Math.round(speedKmh)} / ${speedLimitKmh} km/h)`);
  } else {
    factors.push(`Prędkość pojazdu była zbliżona do dopuszczalnej (${Math.round(speedKmh)} / ${speedLimitKmh} km/h)`);
  }
  if (!ped.visibleToDriver) {
    factors.push('Ograniczona widoczność pieszego (zmrok / warunki atmosferyczne / zasłonięty widok)');
  }
  if (isIntoxicated) {
    factors.push('Kierowca znajdował się pod wpływem alkoholu lub środków odurzających!');
  }

  // Generate realistic evidence pool
  const hasCctv = Math.random() < 0.72;
  if (hasCctv) {
    evidence.push({
      id: uid('evd'),
      kind: 'cctv',
      title: 'Nagranie z monitoringu miejskiego',
      detail: `Kamera przy ${locationLabel} zarejestrowała moment wejścia pieszego i tor jazdy pojazdu.`,
      favors: ped.jaywalking && ped.suddenEntry && overspeed <= 10 && !isIntoxicated ? 'driver' : 'other',
    });
  }
  evidence.push({
    id: uid('evd'),
    kind: 'witness',
    title: 'Zeznania świadków zdarzenia',
    detail: ped.suddenEntry
      ? 'Przechodnie potwierdzili nagłe wejście poszkodowanego prosto pod maskę.'
      : 'Świadek relacjonuje, że pieszy był widoczny przed chwilą uderzenia.',
    favors: ped.suddenEntry ? 'driver' : 'other',
  });
  evidence.push({
    id: uid('evd'),
    kind: 'skid_marks',
    title: 'Ślady hamowania na jezdni',
    detail:
      overspeed > 15
        ? `Długość śladów potwierdza wysoką prędkość (${Math.round(speedKmh)} km/h) przed uderzeniem.`
        : 'Krótkie ślady wskazują na natychmiastową próbę hamowania awaryjnego.',
    favors: overspeed > 15 ? 'other' : 'driver',
  });
  evidence.push({
    id: uid('evd'),
    kind: 'sobriety_test',
    title: 'Badanie trzeźwości i toksykologia',
    detail: isIntoxicated
      ? 'Wynik POZYTYWNY — obecność alkoholu/substancji w organizmie kierowcy.'
      : 'Wynik NEGATYWNY — kierowca był trzeźwy.',
    favors: isIntoxicated ? 'other' : 'driver',
  });

  if (ped.injury === 'fatal' || ped.injury === 'critical') {
    evidence.push({
      id: uid('evd'),
      kind: 'expert_opinion',
      title: 'Opinia biegłego z zakresu rekonstrukcji wypadków',
      detail:
        ped.suddenEntry && overspeed <= 12 && !isIntoxicated
          ? 'Biegły wykazał brak technicznej możliwości zatrzymania pojazdu przed nagle wkraczającym pieszym.'
          : 'Biegły oszacował drogę hamowania i uznał, że przy zachowaniu prędkości bezpiecznej można było uniknąć wypadku.',
      favors: ped.suddenEntry && overspeed <= 12 && !isIntoxicated ? 'driver' : 'other',
    });
  }

  // Balanced fault scoring — NEVER auto-blames driver OR pedestrian!
  let driverFaultScore = 0;
  let pedFaultScore = 0;

  if (isIntoxicated) driverFaultScore += 55;
  if (overspeed >= 30) driverFaultScore += 42;
  else if (overspeed >= 15) driverFaultScore += 24;
  else if (overspeed >= 6) driverFaultScore += 10;
  if (ped.onCrosswalk) driverFaultScore += 45;
  if (ped.visibleToDriver && !ped.suddenEntry) driverFaultScore += 20;

  if (ped.jaywalking) pedFaultScore += 40;
  if (ped.suddenEntry) pedFaultScore += 36;
  if (!ped.visibleToDriver) pedFaultScore += 14;

  let verdict: FaultVerdictType;
  let summary: string;
  if (pedFaultScore >= 55 && driverFaultScore <= 18 && !isIntoxicated && !ped.onCrosswalk) {
    verdict = Math.random() < 0.35 ? 'no_driver_fault' : 'pedestrian_fault';
    summary =
      verdict === 'no_driver_fault'
        ? 'Postępowanie wykazało, że pieszy wtargnął w miejscu niedozwolonym bez możliwości uniknięcia potrącenia. Brak winy kierowcy.'
        : 'Ustalono wyłączną winę pieszego: przechodził poza przejściem i nagle wbiegł przed prawidłowo jadący pojazd.';
  } else if (driverFaultScore >= 30 && pedFaultScore >= 30) {
    verdict = 'shared_fault';
    summary = 'Oboje uczestnicy przyczynili się do zdarzenia: pieszy zachował się nieprawidłowo, jednak kierowca nie zachował należytej ostrożności / prędkości.';
  } else if (driverFaultScore >= pedFaultScore) {
    verdict = 'driver_fault';
    summary = ped.onCrosswalk
      ? 'Kierowca nie ustąpił pierwszeństwa pieszemu na przejściu dla pieszych.'
      : isIntoxicated
        ? 'Kierowca spowodował potrącenie prowadząc pod wpływem alkoholu lub narkotyków.'
        : 'Kierowca nie zachował bezpiecznej prędkości i ostrożności, doprowadzając do potrącenia.';
  } else {
    verdict = 'pedestrian_fault';
    summary = 'Ustalono, że główną przyczyną potrącenia było nieprawidłowe zachowanie pieszego na jezdni.';
  }

  const isSeriousOutcome = ped.injury === 'serious' || ped.injury === 'unconscious' || ped.injury === 'critical' || ped.injury === 'fatal';
  const driverLiable = verdict === 'driver_fault' || verdict === 'shared_fault';

  const recommendedFinePln = !driverLiable
    ? 0
    : verdict === 'shared_fault'
      ? isSeriousOutcome
        ? 1500
        : 800
      : isIntoxicated
        ? 6000
        : ped.injury === 'fatal'
          ? 5000
          : isSeriousOutcome
            ? 3000
            : 1500;
  const recommendedPenaltyPoints = !driverLiable ? 0 : verdict === 'shared_fault' ? 8 : 15;
  const retainLicense = driverLiable && (isIntoxicated || ped.injury === 'fatal' || (verdict === 'driver_fault' && ped.injury === 'critical'));
  const criminalCase = driverLiable && (isIntoxicated || ped.injury === 'fatal' || ped.injury === 'critical' || (verdict === 'driver_fault' && ped.injury === 'unconscious'));
  const estimatedPrisonDays = !criminalCase
    ? 0
    : ped.injury === 'fatal'
      ? isIntoxicated
        ? 1800
        : 900
      : ped.injury === 'critical'
        ? isIntoxicated
          ? 900
          : 420
        : 180;
  const compensationPln = !driverLiable
    ? 0
    : verdict === 'shared_fault'
      ? isSeriousOutcome
        ? 8500
        : 2000
      : ped.injury === 'fatal'
        ? 45000
        : ped.injury === 'critical'
          ? 24000
          : ped.injury === 'serious' || ped.injury === 'unconscious'
            ? 12000
            : 2500;

  return {
    verdict,
    verdictLabel: FAULT_VERDICT_LABELS[verdict],
    summary,
    factors,
    evidence,
    recommendedFinePln,
    recommendedPenaltyPoints,
    retainLicense,
    criminalCase,
    estimatedPrisonDays,
    compensationPln,
  };
}

export function determineVehicleCrashFault(params: {
  obstacleType: AccidentObstacleType;
  severity: AccidentSeverity;
  speedKmh: number;
  speedLimitKmh: number;
  isHeadOn: boolean;
  isIntoxicated: boolean;
  locationLabel: string;
}): FaultDeterminationResult {
  const { obstacleType, severity, speedKmh, speedLimitKmh, isHeadOn, isIntoxicated, locationLabel } = params;
  const overspeed = Math.max(0, Math.round(speedKmh - speedLimitKmh));
  const factors: string[] = [];
  const evidence: AccidentEvidenceItem[] = [];

  // Realistic varied causes so crashes aren't always identical
  const otherForcedRightOfWay =
    (obstacleType === 'vehicle' || obstacleType === 'bus' || obstacleType === 'truck') &&
    !isIntoxicated &&
    overspeed <= 18 &&
    Math.random() < 0.32;

  if (isIntoxicated) factors.push('Kierowca pod wpływem alkoholu / substancji odurzających');
  if (overspeed > 12) factors.push(`Przekroczenie prędkości o ${overspeed} km/h`);
  if (isHeadOn) factors.push('Zderzenie czołowe — przekroczenie osi jezdni lub niebezpieczne wyprzedzanie');
  if (otherForcedRightOfWay) factors.push('Drugi uczestnik ruchu wymusił pierwszeństwo przejazdu');
  else if (obstacleType === 'vehicle' || obstacleType === 'parked_car') {
    factors.push('Niezachowanie bezpiecznej odległości lub nieustąpienie pierwszeństwa');
  }
  if (obstacleType === 'building' || obstacleType === 'guardrail' || obstacleType === 'curb') {
    factors.push('Niedostosowanie prędkości do warunków drogowych / utrata panowania nad pojazdem');
  }

  evidence.push({
    id: uid('evd'),
    kind: 'vehicle_damage',
    title: 'Oględziny uszkodzeń pojazdów',
    detail: `Udokumentowano kąt uderzenia i strefy zgniotu (${OBSTACLE_LABELS[obstacleType]}).`,
    favors: otherForcedRightOfWay ? 'driver' : 'neutral',
  });
  evidence.push({
    id: uid('evd'),
    kind: 'speed_analysis',
    title: 'Analiza prędkości i śladów hamowania',
    detail: `Szacowana prędkość przed zderzeniem: ${Math.round(speedKmh)} km/h (limit: ${speedLimitKmh} km/h).`,
    favors: overspeed > 15 ? 'other' : 'driver',
  });
  if (Math.random() < 0.65) {
    evidence.push({
      id: uid('evd'),
      kind: 'cctv',
      title: 'Zapis z kamery drogowej / wideorejestratora',
      detail: `Nagrania z okolicy ${locationLabel} zabezpieczone jako materiał dowodowy.`,
      favors: otherForcedRightOfWay ? 'driver' : isIntoxicated || overspeed > 20 ? 'other' : 'neutral',
    });
  }
  if (severity === 'severe' || severity === 'catastrophic') {
    evidence.push({
      id: uid('evd'),
      kind: 'expert_opinion',
      title: 'Opinia biegłego sądowego',
      detail: otherForcedRightOfWay
        ? 'Biegły potwierdził nagłe zajechanie drogi przez drugi pojazd.'
        : 'Biegły wskazał nadmierną prędkość lub błąd kierowcy jako bezpośrednią przyczynę zdarzenia.',
      favors: otherForcedRightOfWay ? 'driver' : 'other',
    });
  }

  let verdict: FaultVerdictType;
  let summary: string;
  if (otherForcedRightOfWay) {
    verdict = Math.random() < 0.4 ? 'no_driver_fault' : 'shared_fault';
    summary =
      verdict === 'no_driver_fault'
        ? 'Analiza wykazała wymuszenie pierwszeństwa przez drugiego kierowcę. Brak winy gracza.'
        : 'Drugi kierowca wymusił pierwszeństwo, jednak prędkość Twojego pojazdu zwiększyła skutki zderzenia (współwina).';
  } else {
    verdict = 'driver_fault';
    summary = isIntoxicated
      ? 'Spowodowanie wypadku pod wpływem alkoholu / narkotyków.'
      : isHeadOn
        ? 'Spowodowanie czołowego zderzenia na pasie ruchu.'
        : 'Niezachowanie bezpiecznej odległości lub nadmierna prędkość doprowadziły do kolizji.';
  }

  const driverLiable = verdict === 'driver_fault' || verdict === 'shared_fault';
  const severePlus = severity === 'severe' || severity === 'catastrophic';
  return {
    verdict,
    verdictLabel: FAULT_VERDICT_LABELS[verdict],
    summary,
    factors,
    evidence,
    recommendedFinePln: !driverLiable
      ? 0
      : verdict === 'shared_fault'
        ? 1000
        : isIntoxicated
          ? 5000
          : severePlus
            ? 3000
            : 1000,
    recommendedPenaltyPoints: !driverLiable ? 0 : verdict === 'shared_fault' ? 6 : severePlus ? 15 : 10,
    retainLicense: driverLiable && (isIntoxicated || (severity === 'catastrophic' && verdict === 'driver_fault')),
    criminalCase: driverLiable && (isIntoxicated || severity === 'catastrophic'),
    estimatedPrisonDays: driverLiable && isIntoxicated ? 540 : driverLiable && severity === 'catastrophic' ? 240 : 0,
    compensationPln: !driverLiable ? 0 : severePlus ? 8000 : 1500,
  };
}

export function computeAccidentClaimBreakdown(params: {
  severity: AccidentSeverity;
  obstacleType: AccidentObstacleType;
  carValuePln: number;
  techDamagePct: number;
  tireDamagePct: number;
  playerInjury: OccupantInjuryResult;
  fault: FaultDeterminationResult;
  hasValidOc: boolean;
  isIntoxicated: boolean;
}): AccidentClaimBreakdown {
  const {
    severity,
    obstacleType,
    carValuePln,
    techDamagePct,
    tireDamagePct,
    playerInjury,
    fault,
    hasValidOc,
    isIntoxicated,
  } = params;

  const safeCarVal = Math.max(12000, carValuePln || 45000);
  const lossFactor = clamp((techDamagePct + tireDamagePct * 0.35) / 100, 0, 0.9);
  const playerVehicleLossPln =
    techDamagePct > 0 || tireDamagePct > 0
      ? Math.max(450, Math.round((safeCarVal * lossFactor) / 50) * 50)
      : 0;

  let baseInjuryComp = 0;
  switch (playerInjury.severity) {
    case 'critical':
      baseInjuryComp = 42000;
      break;
    case 'unconscious':
      baseInjuryComp = 24000;
      break;
    case 'severe':
      baseInjuryComp = 16000;
      break;
    case 'limb_injury':
      baseInjuryComp = 6500;
      break;
    case 'bruises':
      baseInjuryComp = 1800;
      break;
    case 'none':
    default:
      baseInjuryComp = severity === 'scrape' ? 0 : 600;
      break;
  }
  const playerInjuryCompPln = baseInjuryComp + Math.max(0, playerInjury.hospitalDays) * 750;

  const driverLiable = fault.verdict === 'driver_fault' || fault.verdict === 'shared_fault';
  const sharedFactor = fault.verdict === 'shared_fault' ? 0.5 : 1;

  let otherInjuryCompPln = 0;
  let otherVehicleLossPln = 0;
  if (driverLiable && obstacleType !== 'curb') {
    if (obstacleType === 'pedestrian') {
      otherInjuryCompPln = Math.round(fault.compensationPln);
      otherVehicleLossPln = Math.round(fault.compensationPln * 0.08);
    } else if (obstacleType === 'building' || obstacleType === 'guardrail' || obstacleType === 'barrier') {
      const infra =
        severity === 'catastrophic' ? 9500 : severity === 'severe' ? 4800 : severity === 'moderate' ? 1800 : 900;
      otherVehicleLossPln = Math.round(infra * sharedFactor);
    } else {
      const baseOtherInj =
        severity === 'catastrophic' ? 18000 : severity === 'severe' ? 7500 : 1800;
      const baseOtherVeh =
        (obstacleType === 'truck' ? 28000 : obstacleType === 'bus' ? 24000 : 14000) *
        (severity === 'catastrophic' ? 1.4 : severity === 'severe' ? 1.0 : 0.45);
      otherInjuryCompPln = Math.round((baseOtherInj * sharedFactor) / 50) * 50;
      otherVehicleLossPln = Math.round((baseOtherVeh * sharedFactor) / 50) * 50;
    }
  }

  const coveredByOc = Boolean(driverLiable && hasValidOc && !isIntoxicated);
  const driverOutOfPocketOtherPln = driverLiable
    ? coveredByOc
      ? 0
      : otherInjuryCompPln + otherVehicleLossPln
    : 0;

  return {
    playerInjuryCompPln,
    playerVehicleLossPln,
    otherInjuryCompPln,
    otherVehicleLossPln,
    hospitalAutoPaidPln: Math.max(0, playerInjury.treatmentCostPln),
    coveredByOc,
    driverOutOfPocketOtherPln,
  };
}

export function applyPlayerFaultStatement(
  scene: ActiveRoadAccidentScene,
  answer: PlayerFaultStatementAnswer
): ActiveRoadAccidentScene {
  const base = scene.baseFault;
  const overspeed = Math.max(0, Math.round(scene.speedKmh - scene.speedLimitKmh));
  const hasDriverEvidence = base.evidence.some((ev) => ev.favors === 'driver');

  let nextFault: FaultDeterminationResult = { ...base };
  let note = '';

  if (answer === 'admit') {
    const verdict: FaultVerdictType =
      base.verdict === 'shared_fault' ? 'shared_fault' : 'driver_fault';
    const reducedFine =
      !scene.isIntoxicated && scene.pedestrian?.injury !== 'fatal' && base.recommendedFinePln > 0
        ? Math.round((base.recommendedFinePln * 0.85) / 50) * 50
        : base.recommendedFinePln;
    nextFault = {
      ...base,
      verdict,
      verdictLabel: FAULT_VERDICT_LABELS[verdict],
      recommendedFinePln: Math.max(verdict === 'driver_fault' ? 500 : 400, reducedFine),
    };
    note = !scene.isIntoxicated && reducedFine < base.recommendedFinePln
      ? 'Przyznałeś się do winy — współpraca obniżyła mandat o 15%.'
      : 'Przyznałeś się do spowodowania zdarzenia. Roszczenia kierowane są przeciwko Tobie.';
  } else if (answer === 'deny') {
    const hardEvidenceAgainst =
      scene.isIntoxicated ||
      overspeed > 22 ||
      Boolean(scene.pedestrian?.onCrosswalk && overspeed > 8);
    if (!hardEvidenceAgainst && (hasDriverEvidence || base.verdict === 'shared_fault' || (!scene.isHeadOn && overspeed <= 12))) {
      const flippedVerdict: FaultVerdictType =
        scene.obstacleType === 'pedestrian' ? 'pedestrian_fault' : 'no_driver_fault';
      nextFault = {
        ...base,
        verdict: flippedVerdict,
        verdictLabel: FAULT_VERDICT_LABELS[flippedVerdict],
        summary:
          flippedVerdict === 'pedestrian_fault'
            ? 'Po złożeniu wyjaśnień i analizie dowodów uznano wyłączną winę pieszego.'
            : 'Po złożeniu wyjaśnień i weryfikacji śladów wykluczono Twoją winę za wypadek.',
        recommendedFinePln: 0,
        recommendedPenaltyPoints: 0,
        retainLicense: false,
        criminalCase: false,
        estimatedPrisonDays: 0,
        compensationPln: 0,
      };
      note = 'Twoje wyjaśnienia zostały przyjęte — brak Twojej winy! Możesz wnioskować o zadośćuczynienie i zwrot strat pojazdu.';
    } else if (!hardEvidenceAgainst && overspeed <= 22 && base.verdict === 'driver_fault') {
      nextFault = {
        ...base,
        verdict: 'shared_fault',
        verdictLabel: FAULT_VERDICT_LABELS.shared_fault,
        summary: 'Policja uwzględniła część Twoich wyjaśnień — ustalono współwinę uczestników.',
        recommendedFinePln: Math.max(500, Math.round((base.recommendedFinePln * 0.5) / 50) * 50),
        recommendedPenaltyPoints: Math.max(4, Math.round(base.recommendedPenaltyPoints * 0.5)),
        retainLicense: false,
        criminalCase: false,
        estimatedPrisonDays: 0,
        compensationPln: Math.round(base.compensationPln * 0.5),
      };
      note = 'Policja uwzględniła część Twoich argumentów — zakwalifikowano zdarzenie jako współwinę.';
    } else {
      note = 'Policja odrzuciła odmowę winy na podstawie twardych dowodów (prędkość / trzeźwość / monitoring).';
    }
  } else {
    note = 'Wybrano odpowiedź „Nie wiem” — policja oparła rozstrzygnięcie wyłącznie na dowodach z miejsca zdarzenia.';
  }

  const nextBreakdown = computeAccidentClaimBreakdown({
    severity: scene.severity,
    obstacleType: scene.obstacleType,
    carValuePln: scene.carValuePln,
    techDamagePct: scene.techDamagePct,
    tireDamagePct: scene.tireDamagePct,
    playerInjury: scene.playerInjury,
    fault: nextFault,
    hasValidOc: scene.hasValidOc,
    isIntoxicated: scene.isIntoxicated,
  });

  return {
    ...scene,
    fault: nextFault,
    playerFaultAnswer: answer,
    playerFaultStatementNote: note,
    claimBreakdown: nextBreakdown,
    driverClaimRequested:
      nextFault.verdict === 'no_driver_fault' || nextFault.verdict === 'pedestrian_fault'
        ? scene.driverClaimRequested
        : false,
  };
}

// ============================================================================
// 6. CREATE FULL ACCIDENT SCENE & APPLY IMMEDIATE DAMAGE / DEATH
// ============================================================================

export function isPlayerHeavilyInjured(
  injury: OccupantInjuryResult | PlayerInjurySeverity,
  energyPct?: number
): boolean {
  const sev = typeof injury === 'string' ? injury : injury.severity;
  if (
    sev === 'severe' ||
    sev === 'unconscious' ||
    sev === 'critical' ||
    sev === 'fatal'
  ) {
    return true;
  }
  if (typeof injury !== 'string' && injury.cannotDrive && injury.hospitalDays >= 3) {
    return true;
  }
  if (
    typeof energyPct === 'number' &&
    energyPct <= 8 &&
    typeof injury !== 'string' &&
    injury.hospitalDays > 0
  ) {
    return true;
  }
  return false;
}

const ACCIDENT_DRIVER_MALE_NAMES = [
  'Krzysztof Kowalski',
  'Marek Zieliński',
  'Tomasz Wiśniewski',
  'Piotr Kamiński',
  'Andrzej Lewandowski',
  'Michał Dąbrowski',
];
const ACCIDENT_DRIVER_FEMALE_NAMES = [
  'Anna Nowak',
  'Katarzyna Wójcik',
  'Magdalena Mazur',
  'Agnieszka Krawczyk',
  'Monika Piotrowska',
];
const ACCIDENT_WITNESS_NAMES = [
  'Janina M.',
  'Tomasz R.',
  'Karolina P.',
  'Grzegorz W.',
  'Patrycja S.',
  'Rafał D.',
  'Ewa B.',
  'Łukasz K.',
];

export function buildRoadAccidentScene(params: {
  save: SaveGame;
  car?: OwnedCar | null;
  carLabel: string;
  plateNumber: string;
  locationLabel: string;
  speedKmh: number;
  relativeSpeedKmh: number;
  impactAngleDeg: number;
  speedLimitKmh: number;
  obstacleType: AccidentObstacleType;
  isHeadOn?: boolean;
  isOffRoad?: boolean;
  sideHitSide?: 'left' | 'right';
  witnessesCount?: number;
  otherDriverInput?: {
    name?: string;
    gender?: 'male' | 'female';
    brand?: string;
    modelName?: string;
    plateNumber?: string;
    marketValue?: number;
    hasDriverInside?: boolean;
  };
  isIntoxicated: boolean;
  seatbeltFastened: boolean;
  hasPassenger: boolean;
  passengerSeatbeltFastened: boolean;
  pedestrianInput?: {
    pedId: string;
    pedName: string;
    onCrosswalk: boolean;
    jaywalking: boolean;
    suddenEntry: boolean;
    visibleToDriver: boolean;
  };
}): {
  physics: CollisionPhysicsEvaluation;
  scene: ActiveRoadAccidentScene | null;
  nextState: SaveGame;
  isFatalPlayerCrash: boolean;
} {
  const {
    save,
    car,
    carLabel,
    plateNumber,
    locationLabel,
    speedKmh,
    relativeSpeedKmh,
    impactAngleDeg,
    speedLimitKmh,
    obstacleType,
    isHeadOn = false,
    isOffRoad = false,
    sideHitSide,
    witnessesCount: explicitWitnessesCount,
    otherDriverInput,
    isIntoxicated,
    seatbeltFastened,
    hasPassenger,
    passengerSeatbeltFastened,
    pedestrianInput,
  } = params;

  const physics = evaluateVehicleCollisionPhysics({
    car,
    speedKmh,
    relativeSpeedKmh,
    impactAngleDeg,
    obstacleType,
    isHeadOn,
    isOffRoad,
    sideHitSide,
    currentDate: save.currentDate,
  });

  // Apply realistic car damage immediately
  const updatedCars = (save.ownedCars || []).map((c) => {
    if (!car || c.id !== car.id) return c;
    const nextTech = clamp(Math.round((c.techPct ?? 100) - physics.techDamagePct), 0, 100);
    const nextTire = clamp(Math.round((c.tireHealthPct ?? 100) - physics.tireDamagePct), 0, 100);
    return {
      ...c,
      techPct: nextTech,
      tireHealthPct: nextTire,
      damageState: physics.damageState,
      technicalCondition:
        nextTech < 25
          ? ('Bardzo zły' as const)
          : nextTech < 55
            ? ('Słaby' as const)
            : nextTech < 80
              ? ('Przeciętny' as const)
              : c.technicalCondition,
      drivingProhibited: physics.damageState.immobilized ? true : c.drivingProhibited,
      drivingProhibitedReason: physics.damageState.immobilized
        ? `Pojazd unieruchomiony po wypadku (${ACCIDENT_SEVERITY_LABELS[physics.severity]})`
        : c.drivingProhibitedReason,
    };
  });

  const pedInfo = pedestrianInput
    ? evaluatePedestrianCollision({
        ...pedestrianInput,
        speedKmh,
        car,
      })
    : undefined;

  const playerInjury = evaluateOccupantInjuries({
    severity: physics.severity,
    effectiveDeltaVKmh: physics.effectiveDeltaVKmh,
    car,
    seatbeltFastened,
    isHeadOn,
    rolledOver: physics.damageState.rolledOver,
    obstacleType,
    roleLabel: 'Kierowca',
  });

  const passengerInjury = hasPassenger
    ? evaluateOccupantInjuries({
        severity: physics.severity,
        effectiveDeltaVKmh: physics.effectiveDeltaVKmh,
        car,
        seatbeltFastened: passengerSeatbeltFastened,
        isHeadOn,
        rolledOver: physics.damageState.rolledOver,
        obstacleType,
        roleLabel: 'Pasażer',
      })
    : undefined;

  const baseNext: SaveGame = {
    ...save,
    ownedCars: updatedCars,
    stress: clamp(Math.round((save.stress ?? 0) + playerInjury.stressDelta), 0, 100),
    energy: clamp(Math.round((save.energy ?? 80) + playerInjury.energyDelta), 1, 100),
  };

  // Permanent player death (VERY RARE — only catastrophic collisions!)
  if (playerInjury.severity === 'fatal') {
    const age = getExactAge(save.birthDate, save.currentDate);
    const netWorth = Math.round((save.bankBalance ?? save.balance) + (save.cashBalance ?? 0));
    const summary = `Tragiczny wypadek drogowy (${OBSTACLE_LABELS[obstacleType]}) przy prędkości ${Math.round(relativeSpeedKmh)} km/h na ${locationLabel}. ${seatbeltFastened ? 'Mimo zapiętych pasów siła zderzenia przekroczyła wytrzymałość kabiny.' : 'Brak zapiętych pasów bezpieczeństwa drastycznie zwiększył śmiertelne obrażenia.'}`;
    const lastEvents = [
      `${save.currentDate}: ${ACCIDENT_SEVERITY_LABELS[physics.severity]} — ${carLabel} (${Math.round(relativeSpeedKmh)} km/h)`,
      ...(save.events || []).slice(0, 4).map((e) => `${e.date}: ${e.title}`),
    ];
    archiveDeceasedCharacter({
      pesel: save.pesel || '',
      playerName: save.playerName,
      createdAt: save.createdAt || '',
      birthDate: save.birthDate,
      deathDate: save.currentDate,
      deathTimeMinutes: Math.round(save.currentTimeMinutes ?? 0),
      ageYears: age.years,
      ageMonths: age.months,
      reason: 'fatal_car_crash',
      causeLabel: 'Śmiertelny wypadek komunikacyjny',
      summary,
      lifeSummary: `Majątek w chwili śmierci: ${formatPLN(netWorth)}. Zdarzenie: ${locationLabel}.`,
      achievements: [],
      lastEvents,
      netWorthAtDeath: netWorth,
      overdoseCount: 0,
      hospitalizationsCount: 0,
    });

    return {
      physics,
      scene: null,
      isFatalPlayerCrash: true,
      nextState: {
        ...baseNext,
        careerEnded: {
          reason: 'fatal_car_crash',
          date: save.currentDate,
          timeMinutes: Math.round(save.currentTimeMinutes ?? 0),
          speedKmh: Math.round(relativeSpeedKmh),
          carLabel,
          locationLabel,
          hadSeatbelt: seatbeltFastened,
          summary,
          causeLabel: 'Śmiertelny wypadek komunikacyjny',
          ageYears: age.years,
          ageMonths: age.months,
          lastEvents,
          netWorthAtDeath: netWorth,
        },
      },
    };
  }

  // Minor scrapes, light fender-benders, and collisions below 35 km/h do NOT trigger MMI "WYPADEK" or lock the car!
  if (!physics.triggersMmiCrash && (!pedInfo || speedKmh < 35)) {
    return {
      physics,
      scene: null,
      isFatalPlayerCrash: false,
      nextState: baseNext,
    };
  }

  const fault = pedInfo
    ? determinePedestrianFault({
        ped: pedInfo,
        speedKmh,
        speedLimitKmh,
        isIntoxicated,
        locationLabel,
      })
    : determineVehicleCrashFault({
        obstacleType,
        severity: physics.severity,
        speedKmh,
        speedLimitKmh,
        isHeadOn,
        isIntoxicated,
        locationLabel,
      });

  const hasValidOc = Boolean(car?.ocPolicyActive ?? true);
  const carValuePln = Math.max(12000, car?.currentValue || 45000);
  const overspeedNow = Math.max(0, Math.round(speedKmh - speedLimitKmh));
  const driverFaultProbabilityPct =
    fault.verdict === 'driver_fault'
      ? isIntoxicated
        ? 96
        : clamp(Math.round(70 + overspeedNow * 0.6 + (isHeadOn ? 12 : 0)), 65, 96)
      : fault.verdict === 'shared_fault'
        ? 58
        : clamp(Math.round(18 + overspeedNow * 0.4), 10, 42);
  const highDriverFaultRisk =
    fault.verdict === 'driver_fault' ||
    fault.verdict === 'shared_fault' ||
    driverFaultProbabilityPct >= 55;

  const claimBreakdown = computeAccidentClaimBreakdown({
    severity: physics.severity,
    obstacleType,
    carValuePln,
    techDamagePct: physics.techDamagePct,
    tireDamagePct: physics.tireDamagePct,
    playerInjury,
    fault,
    hasValidOc,
    isIntoxicated,
  });

  const witnessesCount = clamp(
    typeof explicitWitnessesCount === 'number'
      ? explicitWitnessesCount
      : Math.floor(2 + Math.random() * 2.4),
    0,
    5
  );
  const witnessNames = Array.from({ length: witnessesCount }, (_, idx) => {
    return ACCIDENT_WITNESS_NAMES[(idx + Math.floor(Math.random() * ACCIDENT_WITNESS_NAMES.length)) % ACCIDENT_WITNESS_NAMES.length];
  });

  const hasOtherVehicleDriver =
    (obstacleType === 'vehicle' || obstacleType === 'bus' || obstacleType === 'truck' || obstacleType === 'parked_car') &&
    (obstacleType === 'parked_car' ? Boolean(otherDriverInput?.hasDriverInside) : otherDriverInput?.hasDriverInside !== false);

  const otherDriver: OtherDriverIncidentInfo | undefined = hasOtherVehicleDriver
    ? (() => {
        const g: 'male' | 'female' =
          otherDriverInput?.gender ?? (Math.random() < 0.35 ? 'female' : 'male');
        const pool = g === 'female' ? ACCIDENT_DRIVER_FEMALE_NAMES : ACCIDENT_DRIVER_MALE_NAMES;
        const name =
          otherDriverInput?.name || pool[Math.floor(Math.random() * pool.length)];
        const status: 'alive' | 'injured' | 'unconscious' =
          physics.severity === 'catastrophic'
            ? 'unconscious'
            : physics.severity === 'severe'
              ? 'injured'
              : 'alive';
        const injuryLabel =
          status === 'unconscious'
            ? 'Nieprzytomny w kabinie'
            : status === 'injured'
              ? 'Ranny, przytomny'
              : 'Przytomny, lekko potłuczony';
        const crushVal = clamp(
          Math.round(Math.max(physics.damageState.frontCrushPct, physics.damageState.sideCrushPct, physics.damageState.rearCrushPct) * 0.85),
          6,
          82
        );
        return {
          present: true,
          name,
          gender: g,
          brand:
            otherDriverInput?.brand ||
            (obstacleType === 'bus' ? 'Solaris' : obstacleType === 'truck' ? 'MAN' : 'Škoda'),
          modelName:
            otherDriverInput?.modelName ||
            (obstacleType === 'bus' ? 'Urbino 12' : obstacleType === 'truck' ? 'TGX' : 'Octavia'),
          plateNumber:
            otherDriverInput?.plateNumber ||
            `WA ${Math.floor(10000 + Math.random() * 89999)}`,
          marketValue: otherDriverInput?.marketValue || 58000,
          cashOnHand: Math.round(180 + Math.random() * 1400),
          phoneValuePln: Math.round(650 + Math.random() * 1500),
          injuryLabel,
          status,
          damageState: {
            frontCrushPct: isHeadOn ? crushVal : Math.round(crushVal * 0.35),
            rearCrushPct: 0,
            sideCrushPct: !isHeadOn ? crushVal : Math.round(crushVal * 0.25),
            sideHitSide: Math.random() < 0.5 ? 'left' : 'right',
            impactSeed: Math.random(),
            engineDisabled: physics.severity === 'catastrophic' || physics.severity === 'severe',
            wheelsDamaged: physics.severity === 'catastrophic' || physics.severity === 'severe',
            windowsBroken: physics.severity === 'catastrophic' || physics.severity === 'severe',
            bodyDeformed: crushVal >= 24,
            rolledOver: false,
            immobilized: physics.severity === 'catastrophic' || physics.severity === 'severe',
            offRoad: false,
            needsFireBrigade: physics.damageState.needsFireBrigade,
          },
        };
      })()
    : undefined;

  const scene: ActiveRoadAccidentScene = {
    id: uid('acc'),
    severity: physics.severity,
    obstacleType,
    speedKmh: Math.round(speedKmh),
    relativeSpeedKmh: Math.round(relativeSpeedKmh),
    impactAngleDeg: Math.round(impactAngleDeg),
    speedLimitKmh,
    locationLabel,
    carId: car?.id || '',
    carLabel,
    plateNumber,
    carValuePln,
    techDamagePct: physics.techDamagePct,
    tireDamagePct: physics.tireDamagePct,
    hasValidOc,
    damageState: physics.damageState,
    seatbeltFastened,
    hasPassenger,
    passengerSeatbeltFastened,
    playerInjury,
    passengerInjury,
    pedestrian: pedInfo,
    otherDriver,
    witnessesCount,
    witnessNames,
    fault,
    baseFault: fault,
    isHeadOn,
    isIntoxicated,
    airbagsDeployed: physics.airbagsDeployed,
    // Emergency services are dispatched automatically upon car accident
    policeCalled: true,
    ambulanceCalled: true,
    fireCalled: Boolean(
      physics.damageState.needsFireBrigade ||
        physics.severity === 'severe' ||
        physics.severity === 'catastrophic'
    ),
    servicesAutoDispatched: true,
    highDriverFaultRisk,
    driverFaultProbabilityPct,
    playerFaultAnswer: null,
    driverClaimRequested: false,
    otherPartyClaimSettled: false,
    claimBreakdown,
    stayedAtScene: false,
    startedAtMs: typeof performance !== 'undefined' ? performance.now() : Date.now(),
  };

  return {
    physics,
    scene,
    isFatalPlayerCrash: false,
    nextState: baseNext,
  };
}

// ============================================================================
// 7. RESOLVE POST-ACCIDENT DECISION (STAY / SERVICES / FLEE CAR / FLEE FOOT)
// ============================================================================

function deriveLegalStatusLocal(legal: LegalState, currentDate: string): LegalStatus {
  if (legal.prisonSentence) return 'SKAZANY';
  if (legal.wantedByPolice) return 'POSZUKIWANY';
  if ((legal.courtFines || []).some((f) => !f.paid) || (legal.pendingCourtCases || []).length > 0) {
    return 'GRZYWNA_DO_ZAPLATY';
  }
  return 'NIEPOSZUKIWANY';
}

export function killAccidentOtherDriver(
  save: SaveGame,
  scene: ActiveRoadAccidentScene,
  params: {
    method: 'firearm' | 'knife' | 'beating';
    weaponName: string;
    policeArrivedOnScene?: boolean;
  }
): {
  nextState: SaveGame;
  nextScene: ActiveRoadAccidentScene;
  reportedToPolice: boolean;
  shouldTriggerPoliceChase: boolean;
  message: string;
} {
  if (isPlayerHeavilyInjured(scene.playerInjury, save.energy)) {
    return {
      nextState: save,
      nextScene: scene,
      reportedToPolice: false,
      shouldTriggerPoliceChase: false,
      message: 'Jesteś ciężko ranny i niezdolny do ataku na drugiego kierowcę!',
    };
  }
  const od = scene.otherDriver;
  if (!od || !od.present || od.status === 'killed') {
    return {
      nextState: save,
      nextScene: scene,
      reportedToPolice: false,
      shouldTriggerPoliceChase: false,
      message: 'Na miejscu nie ma żywego kierowcy drugiego pojazdu.',
    };
  }

  const { method, weaponName, policeArrivedOnScene = false } = params;
  const witnessesPresent = Math.max(0, scene.witnessesCount || 0);
  const gunshotHeard = method === 'firearm';
  const reportedToPolice = witnessesPresent > 0 || policeArrivedOnScene || gunshotHeard;
  const cashLoot = Math.max(0, od.cashOnHand || 0) + Math.max(0, od.phoneValuePln || 0);
  const verb =
    method === 'firearm'
      ? 'Zastrzeliłeś drugiego kierowcę'
      : method === 'knife'
        ? 'Zadźgałeś drugiego kierowcę nożem'
        : 'Pobiłeś drugiego kierowcę na śmierć';

  const legal: LegalState = { ...save.legal };
  if (reportedToPolice) {
    legal.wantedByPolice = true;
    legal.wantedLevel = clamp((legal.wantedLevel || 0) + 3, 2, 5);
    legal.wantedPlates = Array.from(
      new Set([...(legal.wantedPlates || []), scene.plateNumber].filter(Boolean))
    ).slice(0, 12);
    const caseNum = `II K ${Math.floor(100 + Math.random() * 899)}/${save.currentDate.slice(0, 4)}`;
    const homicideCase: CourtCaseRecord = {
      id: uid('case_hom'),
      caseNumber: caseNum,
      severity: 'homicide',
      summary: `${verb} (${od.name}, ${od.brand} ${od.modelName}) bezpośrednio po wypadku na ${scene.locationLabel}.`,
      charges: [
        'Art. 148 KK — Zabójstwo uczestnika zdarzenia drogowego',
        `Użyte narzędzie: ${weaponName}`,
      ],
      evidenceItems: [
        ...(witnessesPresent > 0
          ? [`Zeznania ${witnessesPresent} świadków na miejscu wypadku`]
          : []),
        ...(policeArrivedOnScene ? ['Interwencja patrolu Policji obecnego na miejscu'] : []),
        ...(gunshotHeard ? ['Zgłoszenie strzałów z broni palnej (112)'] : []),
      ],
      baseFineAmount: 35000,
      basePrisonDays: 1825,
      evidenceStrength: witnessesPresent > 0 || policeArrivedOnScene ? 'strong' : 'weak',
      filedDate: save.currentDate,
      victimDamagesPln: 50000,
      status: 'awaiting_plea',
    };
    legal.pendingCourtCases = [homicideCase, ...(legal.pendingCourtCases || [])];
    legal.status = deriveLegalStatusLocal(legal, save.currentDate);
  }

  const nextOtherDriver: OtherDriverIncidentInfo = {
    ...od,
    status: 'killed',
    injuryLabel: 'Zabity na miejscu',
    killedMethod: method,
    killedWeaponName: weaponName,
  };

  // Update evidence & fault summary: if unobserved, dead driver can no longer contest fault
  const updatedEvidence: AccidentEvidenceItem[] = [
    ...scene.fault.evidence.filter((e) => e.kind !== 'witness'),
    {
      id: uid('evd_kill'),
      kind: 'witness',
      title: reportedToPolice
        ? 'Alarm 112: Zabójstwo drugiego kierowcy na miejscu wypadku!'
        : 'Brak zeznań drugiego uczestnika (nie żyje)',
      detail: reportedToPolice
        ? `${witnessesPresent > 0 ? `Świadkowie (${witnessesPresent}) widzieli atak` : 'Patrol/strzały zaalarmowały służby'} na ${od.name}.`
        : `Kierowca ${od.name} nie żyje — brak świadków mogących podważyć Twoją wersję zdarzeń.`,
      favors: reportedToPolice ? 'other' : 'driver',
    },
  ];

  const nextFault: FaultDeterminationResult = reportedToPolice
    ? {
        ...scene.fault,
        verdict: 'driver_fault',
        verdictLabel: FAULT_VERDICT_LABELS.driver_fault,
        summary: `Świadkowie/służby zgłosiły zabójstwo kierowcy ${od.name} po kolizji!`,
        criminalCase: true,
        retainLicense: true,
        estimatedPrisonDays: Math.max(scene.fault.estimatedPrisonDays, 1825),
        evidence: updatedEvidence,
      }
    : {
        ...scene.fault,
        evidence: updatedEvidence,
      };

  const nextScene: ActiveRoadAccidentScene = {
    ...scene,
    otherDriver: nextOtherDriver,
    fault: nextFault,
    policeCalled: reportedToPolice ? true : scene.policeCalled,
  };

  const ev: LifeEventItem = {
    id: uid('ev_acc_kill'),
    date: save.currentDate,
    title: `💀 ${verb} po wypadku`,
    description: `${verb} (${od.name}, ${od.brand} ${od.modelName}) przy użyciu: ${weaponName} na ${scene.locationLabel}. Łup: ${formatPLN(cashLoot)}. ${
      reportedToPolice ? 'Świadkowie / policja wszczęli pościg!' : 'Brak naocznych świadków ataku.'
    }`,
    tone: 'negative',
    amount: cashLoot > 0 ? cashLoot : undefined,
  };

  const nextState: SaveGame = {
    ...save,
    cashBalance: Math.round(((save.cashBalance || 0) + cashLoot) * 100) / 100,
    illegalEarningsTotal: Math.round(((save.illegalEarningsTotal || 0) + cashLoot) * 100) / 100,
    energy: clamp((save.energy || 80) - (method === 'beating' ? 14 : 3), 2, 100),
    stress: clamp((save.stress || 0) + 26, 0, 100),
    murderCount: (save.murderCount || 0) + 1,
    criminalRecordCount: (save.criminalRecordCount || 0) + 1,
    legal,
    events: [ev, ...(save.events || [])].slice(0, 140),
  };

  const message = reportedToPolice
    ? `💀 ${verb} (+${formatPLN(cashLoot)}). 🚨 Świadkowie/policja widzieli atak — wszczęto pościg i sprawę o zabójstwo!`
    : `💀 ${verb} (+${formatPLN(cashLoot)}). Brak naocznych świadków — drugi kierowca już nie zezna przeciwko Tobie.`;

  return {
    nextState,
    nextScene,
    reportedToPolice,
    shouldTriggerPoliceChase: reportedToPolice,
    message,
  };
}

export function finalizeRoadAccidentScene(
  save: SaveGame,
  scene: ActiveRoadAccidentScene,
  action: 'resolve_stay' | 'flee_car' | 'flee_foot'
): {
  nextState: SaveGame;
  report: AccidentReportRecord;
  message: string;
  shouldTriggerPoliceChase: boolean;
} {
  const heavilyInjured = isPlayerHeavilyInjured(scene.playerInjury, save.energy);
  const fled = !heavilyInjured && (action === 'flee_car' || action === 'flee_foot');
  const fleeMethod: 'car' | 'foot' | undefined = fled
    ? action === 'flee_car'
      ? 'car'
      : 'foot'
    : undefined;
  const nowLabel = formatTimeMinutesClock(save.currentTimeMinutes);
  const reportNumber = `WYP-${save.currentDate.slice(2, 4)}/${Math.floor(1000 + Math.random() * 8999)}`;

  let next = save;
  const legal: LegalState = { ...next.legal };
  let legalOutcomeSummary = '';
  let shouldTriggerPoliceChase = false;

  if (fled) {
    const heavyVictim =
      Boolean(scene.pedestrian && (scene.pedestrian.injury === 'fatal' || scene.pedestrian.injury === 'critical' || scene.pedestrian.injury === 'serious')) ||
      scene.severity === 'catastrophic';
    const recognized = Math.random() < (heavyVictim ? 0.88 : 0.65);
    const wantedBump = heavyVictim ? 4 : 2;
    legal.wantedByPolice = true;
    legal.wantedLevel = clamp((legal.wantedLevel || 0) + wantedBump, 1, 5);
    if (recognized) {
      legal.wantedPlates = Array.from(new Set([...(legal.wantedPlates || []), scene.plateNumber])).slice(0, 12);
    }
    const fleeFine = heavyVictim ? 8000 : 5000;
    const fleePoints = 15;
    legal.courtFines = [
      {
        id: uid('fine'),
        ticketNumber: reportNumber,
        authority: 'Policja Ruchu Drogowego',
        location: scene.locationLabel,
        penaltyPoints: fleePoints,
        reason: heavyVictim
          ? 'Ucieczka z miejsca ciężkiego wypadku / pozostawienie poszkodowanego bez pomocy'
          : 'Ucieczka z miejsca zdarzenia drogowego',
        amount: fleeFine,
        issuedDate: save.currentDate,
        dueDate: addDaysISO(save.currentDate, 14),
        paid: false,
      },
      ...(legal.courtFines || []),
    ];
    if (recognized && heavyVictim) {
      const cc: CourtCaseRecord = {
        id: uid('case'),
        caseNumber: `II K ${Math.floor(100 + Math.random() * 899)}/${save.currentDate.slice(0, 4)}`,
        severity: scene.pedestrian?.injury === 'fatal' ? 'homicide' : scene.isIntoxicated ? 'dui' : 'car_theft',
        summary: `Świadkowie / monitoring wskazali pojazd ${scene.carLabel} (${scene.plateNumber}). ${scene.pedestrian ? `Poszkodowany pieszy: ${scene.pedestrian.injuryLabel}.` : ''}`,
        charges: [
          'Art. 177 / 178 KK — Spowodowanie wypadku i ucieczka z miejsca zdarzenia',
          'Nieudzielenie pomocy osobie poszkodowanej (Art. 162 KK)',
        ],
        evidenceItems: scene.fault.evidence.map((ev) => `${ev.title}: ${ev.detail}`),
        baseFineAmount: fleeFine + scene.fault.compensationPln,
        basePrisonDays: Math.max(365, scene.fault.estimatedPrisonDays + 365),
        evidenceStrength: recognized ? 'strong' : 'weak',
        filedDate: save.currentDate,
        victimDamagesPln: scene.fault.compensationPln,
        status: 'awaiting_plea',
      };
      legal.pendingCourtCases = [cc, ...(legal.pendingCourtCases || [])];
    }
    legalOutcomeSummary = recognized
      ? `Uciekłeś ${fleeMethod === 'foot' ? 'pieszo' : 'samochodem'}! Monitoring i świadkowie zidentyfikowali pojazd ${scene.plateNumber}. Wszczęto poszukiwania i postępowanie (+${fleePoints} pkt, mandat ${formatPLN(fleeFine)}).`
      : `Oddaliłeś się z miejsca wypadku ${fleeMethod === 'foot' ? 'pieszo' : 'samochodem'}. Policja prowadzi dochodzenie — grożą bardzo surowe konsekwencje.`;
    shouldTriggerPoliceChase = Math.random() < (heavyVictim ? 0.72 : 0.45);
  } else {
    // Stayed at scene — apply FAIR evidence-based fault outcome!
    const f = scene.fault;
    if (f.verdict === 'no_driver_fault' || f.verdict === 'pedestrian_fault') {
      legalOutcomeSummary = `Policja ustaliła: ${f.verdictLabel}. Brak mandatu i punktów karnych dla kierowcy (${f.summary}).`;
    } else {
      if (f.recommendedFinePln > 0) {
        legal.courtFines = [
          {
            id: uid('fine'),
            ticketNumber: reportNumber,
            authority: 'Policja Ruchu Drogowego',
            location: scene.locationLabel,
            penaltyPoints: f.recommendedPenaltyPoints,
            reason: `Zdarzenie drogowe (${reportNumber}): ${f.verdictLabel}`,
            amount: f.recommendedFinePln,
            issuedDate: save.currentDate,
            dueDate: addDaysISO(save.currentDate, 14),
            paid: false,
          },
          ...(legal.courtFines || []),
        ];
      }
      if (f.retainLicense) {
        const banMonths = f.criminalCase ? 6 : 3;
        legal.drivingBan = {
          active: true,
          issuedDate: save.currentDate,
          reason: `Zatrzymanie prawa jazdy po wypadku (${reportNumber})`,
          untilDate: addDaysISO(save.currentDate, banMonths * 30),
          months: banMonths,
          caseNumber: reportNumber,
          lifetime: false,
        };
      }
      if (f.criminalCase) {
        const cc: CourtCaseRecord = {
          id: uid('case'),
          caseNumber: `II K ${Math.floor(100 + Math.random() * 899)}/${save.currentDate.slice(0, 4)}`,
          severity: scene.pedestrian?.injury === 'fatal' ? 'homicide' : scene.isIntoxicated ? 'dui' : 'car_theft',
          summary: `${f.summary} ${scene.pedestrian ? `Stan pieszego: ${scene.pedestrian.injuryLabel}.` : ''}`,
          charges: [`Art. 177 KK — ${f.verdictLabel} w wypadku drogowym`],
          evidenceItems: f.evidence.map((ev) => `${ev.title}: ${ev.detail}`),
          baseFineAmount: f.recommendedFinePln + f.compensationPln,
          basePrisonDays: f.estimatedPrisonDays,
          evidenceStrength: scene.isIntoxicated || f.evidence.some((e) => e.kind === 'cctv') ? 'strong' : 'weak',
          filedDate: save.currentDate,
          victimDamagesPln: f.compensationPln,
          status: 'awaiting_plea',
        };
        legal.pendingCourtCases = [cc, ...(legal.pendingCourtCases || [])];
      }
      legalOutcomeSummary = `${f.verdictLabel}. Mandat/grzywna: ${formatPLN(f.recommendedFinePln)} · +${f.recommendedPenaltyPoints} pkt${f.retainLicense ? ' · ZATRZYMANE PRAWO JAZDY' : ''}${f.criminalCase ? ' · Sprawa skierowana do sądu' : ''}.`;
    }
  }

  legal.status = deriveLegalStatusLocal(legal, save.currentDate);

  // Automatic Hospital / Treatment Payment & Bidirectional Claims Settlement
  let nextHospitalization: HospitalizationState | null | undefined = save.hospitalization;
  let nextBank = typeof next.bankBalance === 'number' ? next.bankBalance : next.balance;
  const rawHospitalCostPln = Math.max(0, scene.playerInjury.treatmentCostPln);
  const hospitalBilling = calculateInsuredMedicalCost(save, rawHospitalCostPln, {
    isWorkInjury: false,
    severity:
      scene.playerInjury.severity === 'fatal'
        ? 'critical'
        : scene.playerInjury.severity === 'unconscious'
          ? 'severe'
          : scene.playerInjury.severity === 'limb_injury'
            ? 'moderate'
            : 'minor',
  });
  const hospitalCostPln = hospitalBilling.costPln;
  let hospitalAutoPaid = false;
  let hospitalAutoPaidPln = 0;

  if (!fled && (scene.playerInjury.hospitalDays > 0 || scene.playerInjury.recoveryDays > 0 || hospitalCostPln > 0)) {
    if (hospitalCostPln > 0) {
      nextBank = Math.round((nextBank - hospitalCostPln) * 100) / 100;
      hospitalAutoPaid = true;
      hospitalAutoPaidPln = hospitalCostPln;
    }
    if (scene.playerInjury.hospitalDays > 0 || scene.playerInjury.recoveryDays > 0) {
      nextHospitalization = {
        active: true,
        phase: scene.playerInjury.hospitalDays > 0 ? 'hospital' : 'recovery',
        hospitalDaysRemaining: scene.playerInjury.hospitalDays,
        recoveryDaysRemaining: scene.playerInjury.recoveryDays,
        totalHospitalDays: scene.playerInjury.hospitalDays,
        totalRecoveryDays: scene.playerInjury.recoveryDays,
        injurySeverity: scene.playerInjury.severity,
        injuryLabel: scene.playerInjury.label,
        treatmentCostPln: hospitalCostPln,
        hospitalAutoPaid: true,
        cannotWork: scene.playerInjury.cannotWork,
        cannotDrive: scene.playerInjury.cannotDrive,
        admittedDate: save.currentDate,
        reason: `Wypadek na ${scene.locationLabel} (${OBSTACLE_LABELS[scene.obstacleType]})`,
      };
    }
  }

  let driverClaimPayoutPln = 0;
  let otherPartyClaimPaidPln = 0;
  let otherPartyClaimCoveredByOc = false;
  const claimsNotes: string[] = [];

  if (hospitalBilling.coveredByInsurance && rawHospitalCostPln > 0 && !fled) {
    claimsNotes.push('Szpital opłacony z ubezpieczenia (umowa o pracę / NFZ): 0,00 zł');
  } else if (hospitalAutoPaid && hospitalAutoPaidPln > 0) {
    claimsNotes.push(
      hospitalBilling.insurance.isAbroadUninsured
        ? `Szpital (BRAK UBEZP. — praca na czarno za granicą!): -${formatPLN(hospitalAutoPaidPln)}`
        : `Szpital opłacony automatycznie: -${formatPLN(hospitalAutoPaidPln)}`
    );
  }

  if (!fled) {
    const fVerdict = scene.fault.verdict;
    const isNotPlayerFault = fVerdict === 'no_driver_fault' || fVerdict === 'pedestrian_fault';
    if (isNotPlayerFault && scene.driverClaimRequested) {
      driverClaimPayoutPln =
        scene.claimBreakdown.playerInjuryCompPln + scene.claimBreakdown.playerVehicleLossPln;
      if (driverClaimPayoutPln > 0) {
        nextBank = Math.round((nextBank + driverClaimPayoutPln) * 100) / 100;
        claimsNotes.push(
          `Wypłacono zadośćuczynienie + straty pojazdu: +${formatPLN(driverClaimPayoutPln)}`
        );
      }
    } else if (!isNotPlayerFault) {
      const otherTotal =
        scene.claimBreakdown.otherInjuryCompPln + scene.claimBreakdown.otherVehicleLossPln;
      if (otherTotal > 0) {
        if (scene.claimBreakdown.coveredByOc) {
          otherPartyClaimCoveredByOc = true;
          claimsNotes.push(
            `Roszczenie poszkodowanego (${formatPLN(otherTotal)}) pokryte z polisy OC`
          );
        } else {
          otherPartyClaimPaidPln = otherTotal;
          nextBank = Math.round((nextBank - otherTotal) * 100) / 100;
          claimsNotes.push(
            `Roszczenie poszkodowanego (zadośćuczynienie + straty pojazdu): -${formatPLN(otherTotal)}`
          );
        }
      }
    }
  }

  const fullSummary =
    claimsNotes.length > 0
      ? `${legalOutcomeSummary} ${claimsNotes.join(' · ')}.`
      : legalOutcomeSummary;

  const report: AccidentReportRecord = {
    id: scene.id,
    reportNumber,
    date: save.currentDate,
    timeLabel: nowLabel,
    locationLabel: scene.locationLabel,
    severity: scene.severity,
    obstacleType: scene.obstacleType,
    speedKmh: scene.speedKmh,
    relativeSpeedKmh: scene.relativeSpeedKmh,
    impactAngleDeg: scene.impactAngleDeg,
    carId: scene.carId,
    carLabel: scene.carLabel,
    plateNumber: scene.plateNumber,
    damageState: scene.damageState,
    playerInjury: scene.playerInjury,
    passengerInjury: scene.passengerInjury,
    pedestrian: scene.pedestrian,
    fault: scene.fault,
    fledScene: fled,
    fleeMethod,
    servicesCalled: {
      police: scene.policeCalled || !fled,
      ambulance: scene.ambulanceCalled || scene.playerInjury.hospitalDays > 0,
      fire: scene.fireCalled || scene.damageState.needsFireBrigade,
    },
    servicesAutoDispatched: scene.servicesAutoDispatched,
    hospitalAutoPaid,
    hospitalAutoPaidPln,
    playerFaultAnswer: scene.playerFaultAnswer,
    driverClaimRequested: scene.driverClaimRequested,
    driverClaimPayoutPln,
    otherPartyClaimPaidPln,
    otherPartyClaimCoveredByOc,
    otherDriverKilled: scene.otherDriver?.status === 'killed',
    otherDriverName: scene.otherDriver?.name,
    legalOutcomeSummary: heavilyInjured && (action === 'flee_car' || action === 'flee_foot')
      ? `${fullSummary} Ciężki stan zdrowia uniemożliwił ucieczkę — ZRM zabrał kierowcę do szpitala.`
      : fullSummary,
    resolved: true,
  };

  const lifeEv: LifeEventItem = {
    id: uid('ev'),
    date: save.currentDate,
    title: `${ACCIDENT_SEVERITY_LABELS[scene.severity]} (${reportNumber})`,
    description: `${OBSTACLE_LABELS[scene.obstacleType]} na ${scene.locationLabel}. ${fullSummary}`,
    tone: fled || scene.fault.verdict === 'driver_fault' ? 'warning' : 'neutral',
  };

  next = {
    ...next,
    balance: nextBank,
    bankBalance: nextBank,
    legal,
    hospitalization: nextHospitalization,
    accidentReports: [report, ...(next.accidentReports || [])].slice(0, 40),
    events: [lifeEv, ...(next.events || [])].slice(0, 140),
  };

  return {
    nextState: next,
    report,
    message: fullSummary,
    shouldTriggerPoliceChase,
  };
}

// ============================================================================
// 8. DAILY HOSPITALIZATION & RECOVERY TICK
// ============================================================================

export function tickHospitalizationDaily(state: SaveGame): {
  nextState: SaveGame;
  highlight?: string;
} {
  const h = state.hospitalization;
  if (!h || !h.active) return { nextState: state };

  if (h.hospitalDaysRemaining > 0) {
    const left = h.hospitalDaysRemaining - 1;
    if (left > 0) {
      return {
        nextState: {
          ...state,
          hospitalization: { ...h, phase: 'hospital', hospitalDaysRemaining: left },
        },
        highlight: `Hospitalizacja (${h.injuryLabel}): pozostało ${left} dni na oddziale.`,
      };
    }
    if (h.recoveryDaysRemaining > 0) {
      return {
        nextState: {
          ...state,
          hospitalization: {
            ...h,
            phase: 'recovery',
            hospitalDaysRemaining: 0,
          },
        },
        highlight: `Wypis ze szpitala! Rozpoczyna się rekonwalescencja (${h.recoveryDaysRemaining} dni).`,
      };
    }
    return {
      nextState: { ...state, hospitalization: null },
      highlight: `Zakończono leczenie szpitalne po wypadku (${h.injuryLabel}). Wracasz do pełni sił!`,
    };
  }

  if (h.recoveryDaysRemaining > 0) {
    const left = h.recoveryDaysRemaining - 1;
    if (left > 0) {
      return {
        nextState: {
          ...state,
          hospitalization: { ...h, phase: 'recovery', recoveryDaysRemaining: left },
        },
      };
    }
    return {
      nextState: { ...state, hospitalization: null },
      highlight: `Koniec rekonwalescencji (${h.injuryLabel})! Możesz już normalnie pracować i prowadzić pojazdy.`,
    };
  }

  return { nextState: { ...state, hospitalization: null } };
}
