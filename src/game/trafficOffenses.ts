import { OwnedCar } from './cars';
import { addDaysISO, formatPLN } from './catalog';
import { formatTimeMinutesClock } from './vehicleTheftSystem';
import type {
  ImpoundedCarRecord,
  LegalState,
  LegalStatus,
  LifeEventItem,
  RecordedTrafficOffense,
  SaveGame,
  TrafficOffenseCategory,
} from './types';

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function round2(v: number): number {
  return Math.round(v * 100) / 100;
}

function tUid(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

function appendLifeEventLocal(
  state: SaveGame,
  ev: {
    title: string;
    description: string;
    tone: LifeEventItem['tone'] | 'info';
    amount?: number;
  }
): SaveGame {
  const normalizedTone: LifeEventItem['tone'] = ev.tone === 'info' ? 'neutral' : ev.tone;
  const item: LifeEventItem = {
    id: tUid('ev'),
    date: state.currentDate,
    title: ev.title,
    description: ev.description,
    tone: normalizedTone,
    ...(typeof ev.amount === 'number' ? { amount: ev.amount } : {}),
  };
  return {
    ...state,
    events: [item, ...(state.events || [])].slice(0, 140),
  };
}

// ============================================================================
// 1. DRIFT CAPABILITY & STYLE DEFINITIONS
// ============================================================================

export type DriftStyleId = 'spokojny' | 'agresywny';

export interface DriftStyleSpec {
  id: DriftStyleId;
  label: string;
  subtitle: string;
  targetSlipRad: number;
  tireWearMult: number;
  smokeIntensity: number;
  criticalRiskPerSec: number;
}

export const DRIFT_STYLE_SPECS: Record<DriftStyleId, DriftStyleSpec> = {
  spokojny: {
    id: 'spokojny',
    label: 'Spokojny',
    subtitle: 'Kontrolowany, płynny poślizg w zakręcie bez ryzyka utraty panowania',
    targetSlipRad: 0.46,
    tireWearMult: 1.0,
    smokeIntensity: 0.65,
    criticalRiskPerSec: 0,
  },
  agresywny: {
    id: 'agresywny',
    label: 'Agresywny',
    subtitle: 'Głęboki kąt bokiem i pełny gaz — ryzyko sytuacji krytycznej!',
    targetSlipRad: 0.88,
    tireWearMult: 2.35,
    smokeIntensity: 1.35,
    criticalRiskPerSec: 0.16,
  },
};

export interface CarDriftCapability {
  supported: boolean;
  nativeDrive: 'FWD' | 'RWD' | 'AWD';
  effectiveDrive: 'FWD' | 'RWD' | 'AWD';
  canToggleAwdDisconnect: boolean;
  awdDisconnected: boolean;
  reasonLabel: string;
}

export function getCarDriftCapability(car: OwnedCar | null): CarDriftCapability {
  if (!car) {
    return {
      supported: false,
      nativeDrive: 'FWD',
      effectiveDrive: 'FWD',
      canToggleAwdDisconnect: false,
      awdDisconnected: false,
      reasonLabel: 'Brak aktywnego pojazdu',
    };
  }
  if (car.motoSpec) {
    return {
      supported: false,
      nativeDrive: 'RWD',
      effectiveDrive: 'RWD',
      canToggleAwdDisconnect: false,
      awdDisconnected: false,
      reasonLabel: 'Jednoślad — dostępna jazda na jednym kole',
    };
  }
  const nativeDrive = car.config.drive;
  const awdDisconnected = Boolean(car.awdDisconnected);
  if (nativeDrive === 'RWD') {
    return {
      supported: true,
      nativeDrive: 'RWD',
      effectiveDrive: 'RWD',
      canToggleAwdDisconnect: false,
      awdDisconnected: false,
      reasonLabel: 'Napęd na tył (RWD) — gotowy do driftu',
    };
  }
  if (nativeDrive === 'AWD') {
    return {
      supported: awdDisconnected,
      nativeDrive: 'AWD',
      effectiveDrive: awdDisconnected ? 'RWD' : 'AWD',
      canToggleAwdDisconnect: true,
      awdDisconnected,
      reasonLabel: awdDisconnected
        ? 'AWD rozłączony (tryb RWD) — gotowy do driftu'
        : 'Napęd na 4 koła (AWD) — rozłącz przód, aby driftować',
    };
  }
  return {
    supported: false,
    nativeDrive: 'FWD',
    effectiveDrive: 'FWD',
    canToggleAwdDisconnect: false,
    awdDisconnected: false,
    reasonLabel: 'Napęd na przód (FWD) — brak możliwości driftu',
  };
}

export function toggleCarAwdDisconnect(
  state: SaveGame,
  carId: string
): { nextState: SaveGame; disconnected: boolean; error?: string; message?: string } {
  const car = (state.ownedCars || []).find((c) => c.id === carId);
  if (!car) return { nextState: state, disconnected: false, error: 'Nie znaleziono pojazdu.' };
  if (car.config.drive !== 'AWD') {
    return {
      nextState: state,
      disconnected: false,
      error: 'Rozłączenie przedniej osi jest dostępne wyłącznie w pojazdach z napędem na wszystkie koła (AWD).',
    };
  }
  const nextVal = !car.awdDisconnected;
  const updatedCars = (state.ownedCars || []).map((c) =>
    c.id === carId ? { ...c, awdDisconnected: nextVal } : c
  );
  return {
    nextState: { ...state, ownedCars: updatedCars },
    disconnected: nextVal,
    message: nextVal
      ? 'Rozłączono przedni napęd (AWD → RWD). Auto gotowe do poślizgu!'
      : 'Załączono pełny napęd na wszystkie koła (AWD).',
  };
}

// ============================================================================
// 2. EXACT POLISH TRAFFIC OFFENSES CATALOGS (DRIFT, DANGEROUS, COLLISIONS)
// ============================================================================

export interface TrafficOffenseDefinition {
  code: string;
  category: TrafficOffenseCategory;
  label: string;
  finePln: number;
  penaltyPoints: number;
}

export const DRIFT_AND_DANGEROUS_OFFENSES: Record<string, TrafficOffenseDefinition> = {
  drift_parking: {
    code: 'drift_parking',
    category: 'drift_dangerous',
    label: 'Drift na parkingu',
    finePln: 500,
    penaltyPoints: 5,
  },
  drift_public_road: {
    code: 'drift_public_road',
    category: 'drift_dangerous',
    label: 'Drift na drodze publicznej',
    finePln: 1500,
    penaltyPoints: 10,
  },
  drift_hazard: {
    code: 'drift_hazard',
    category: 'drift_dangerous',
    label: 'Drift stwarzający zagrożenie',
    finePln: 2500,
    penaltyPoints: 15,
  },
  burnout: {
    code: 'burnout',
    category: 'drift_dangerous',
    label: 'Celowe palenie gumy',
    finePln: 800,
    penaltyPoints: 6,
  },
  wheelie: {
    code: 'wheelie',
    category: 'drift_dangerous',
    label: 'Jazda na jednym kole',
    finePln: 1000,
    penaltyPoints: 8,
  },
  dangerous_overtaking: {
    code: 'dangerous_overtaking',
    category: 'drift_dangerous',
    label: 'Niebezpieczne wyprzedzanie',
    finePln: 1500,
    penaltyPoints: 10,
  },
  sudden_braking: {
    code: 'sudden_braking',
    category: 'drift_dangerous',
    label: 'Gwałtowne hamowanie bez powodu',
    finePln: 500,
    penaltyPoints: 5,
  },
  slalom: {
    code: 'slalom',
    category: 'drift_dangerous',
    label: 'Slalom między pojazdami',
    finePln: 2000,
    penaltyPoints: 12,
  },
  street_racing: {
    code: 'street_racing',
    category: 'drift_dangerous',
    label: 'Wyścigi uliczne',
    finePln: 5000,
    penaltyPoints: 15,
  },
  cutting_off: {
    code: 'cutting_off',
    category: 'drift_dangerous',
    label: 'Celowe zajeżdżanie drogi',
    finePln: 1500,
    penaltyPoints: 10,
  },
};

export const COLLISION_AND_ACCIDENT_OFFENSES: Record<string, TrafficOffenseDefinition> = {
  light_bump_vehicle: {
    code: 'light_bump_vehicle',
    category: 'collision_accident',
    label: 'Lekkie uderzenie w inny pojazd',
    finePln: 500,
    penaltyPoints: 6,
  },
  causing_collision: {
    code: 'causing_collision',
    category: 'collision_accident',
    label: 'Spowodowanie kolizji',
    finePln: 1000,
    penaltyPoints: 10,
  },
  fleeing_collision: {
    code: 'fleeing_collision',
    category: 'collision_accident',
    label: 'Ucieczka z miejsca kolizji',
    finePln: 5000,
    penaltyPoints: 15,
  },
  parked_hit_and_run: {
    code: 'parked_hit_and_run',
    category: 'collision_accident',
    label: 'Uszkodzenie zaparkowanego auta i odjazd',
    finePln: 2000,
    penaltyPoints: 12,
  },
  pedestrian_hit: {
    code: 'pedestrian_hit',
    category: 'collision_accident',
    label: 'Potrącenie pieszego',
    finePln: 3000,
    penaltyPoints: 15,
  },
  serious_accident: {
    code: 'serious_accident',
    category: 'collision_accident',
    label: 'Spowodowanie poważnego wypadku',
    finePln: 5000,
    penaltyPoints: 15,
  },
  ignoring_aid_duty: {
    code: 'ignoring_aid_duty',
    category: 'collision_accident',
    label: 'Zignorowanie obowiązku udzielenia pomocy',
    finePln: 5000,
    penaltyPoints: 0,
  },
};

export const ALL_TRAFFIC_OFFENSE_DEFINITIONS: Record<string, TrafficOffenseDefinition> = {
  ...DRIFT_AND_DANGEROUS_OFFENSES,
  ...COLLISION_AND_ACCIDENT_OFFENSES,
};

function deriveLocalStatus(legal: LegalState, currentDate: string): LegalStatus {
  if (legal.prisonSentence) return 'SKAZANY';
  if (legal.wantedByPolice) return 'POSZUKIWANY';
  const unpaid = (legal.courtFines || []).some((f) => !f.paid);
  const pending = (legal.pendingCourtCases || []).length > 0;
  const activeBan =
    legal.drivingBan?.active &&
    (legal.drivingBan.lifetime ||
      !legal.drivingBan.untilDate ||
      legal.drivingBan.untilDate > currentDate);
  if (unpaid || pending || activeBan) return 'GRZYWNA_DO_ZAPLATY';
  return 'NIEPOSZUKIWANY';
}

export function recordRoadTrafficViolation(
  state: SaveGame,
  params: {
    offenseCode: string;
    carId: string;
    carLabel: string;
    plateNumber: string;
    locationLabel: string;
    details?: string;
    wantedDelta?: number;
  }
): { nextState: SaveGame; recorded: RecordedTrafficOffense | null } {
  const def = ALL_TRAFFIC_OFFENSE_DEFINITIONS[params.offenseCode];
  if (!def) return { nextState: state, recorded: null };

  const legal = state.legal;
  const existingPending = Array.isArray(legal.pendingRoadOffenses) ? legal.pendingRoadOffenses : [];
  const nextWantedLvl = params.wantedDelta
    ? clamp((legal.wantedLevel || 0) + params.wantedDelta, 0, 5)
    : legal.wantedLevel;

  // Prevent accumulating multiple pending tickets for the same offense reason/code on the same vehicle
  const normalizedDefLabel = def.label.trim().toLowerCase().replace(/\s+/g, ' ');
  const alreadyPendingSameReason = existingPending.some(
    (o) =>
      o.carId === params.carId &&
      (o.code === def.code || o.label.trim().toLowerCase().replace(/\s+/g, ' ') === normalizedDefLabel)
  );
  if (alreadyPendingSameReason) {
    if (nextWantedLvl !== legal.wantedLevel) {
      const updatedLegalBase: LegalState = {
        ...legal,
        wantedLevel: nextWantedLvl,
      };
      return {
        recorded: null,
        nextState: {
          ...state,
          legal: {
            ...updatedLegalBase,
            status: deriveLocalStatus(updatedLegalBase, state.currentDate),
          },
        },
      };
    }
    return { nextState: state, recorded: null };
  }

  const entry: RecordedTrafficOffense = {
    id: tUid('off'),
    code: def.code,
    category: def.category,
    label: def.label,
    finePln: def.finePln,
    penaltyPoints: def.penaltyPoints,
    recordedDate: state.currentDate,
    recordedTimeLabel: formatTimeMinutesClock(state.currentTimeMinutes),
    locationLabel: params.locationLabel,
    carId: params.carId,
    carLabel: params.carLabel,
    plateNumber: params.plateNumber || 'WA 00000',
    details: params.details,
  };

  const updatedLegalBase: LegalState = {
    ...legal,
    wantedLevel: nextWantedLvl,
    pendingRoadOffenses: [entry, ...existingPending].slice(0, 12),
  };

  return {
    recorded: entry,
    nextState: {
      ...state,
      legal: {
        ...updatedLegalBase,
        status: deriveLocalStatus(updatedLegalBase, state.currentDate),
      },
    },
  };
}

export function clearPendingRoadOffenses(state: SaveGame, processedIds?: string[]): SaveGame {
  const existing = state.legal.pendingRoadOffenses || [];
  if (existing.length === 0) return state;
  const nextPending =
    processedIds && processedIds.length > 0
      ? existing.filter((o) => !processedIds.includes(o.id))
      : [];
  return {
    ...state,
    legal: {
      ...state.legal,
      pendingRoadOffenses: nextPending,
    },
  };
}

// ============================================================================
// 3. CRITICAL SITUATION MINIGAME (0.5x SLOW-MO) & CRASH SCENARIOS
// ============================================================================

export type CriticalCrashTarget =
  | 'lucky_escape'
  | 'curb'
  | 'guardrail'
  | 'building'
  | 'traffic_vehicle'
  | 'parked_car'
  | 'pedestrian'
  | 'serious_accident';

export interface ActiveCriticalSituation {
  id: string;
  carId: string;
  carLabel: string;
  plateNumber: string;
  locationLabel: string;
  scenarioTitle: string;
  scenarioDescription: string;
  speedKmh: number;
  requiredDirection: 'left' | 'right';
  /** -100 .. +100 where 0 is stabilized; crossing +-96 loses control */
  instabilityPct: number;
  /** 0 .. 100 recovery progress */
  recoveryPct: number;
  elapsedSec: number;
  maxDurationSec: number;
  contextHints: {
    hasNearbyTraffic: boolean;
    hasNearbyParked: boolean;
    hasNearbyPedestrian: boolean;
    nearBuilding: boolean;
  };
}

export interface CriticalSituationOutcome {
  recovered: boolean;
  crashTarget: CriticalCrashTarget;
  title: string;
  description: string;
  techDamagePct: number;
  tireDamagePct: number;
  stressDelta: number;
  energyDelta: number;
  needsPostCrashDecision: boolean;
  offenseCode?: string;
}

const CRITICAL_SCENARIOS: Array<{ title: string; desc: string }> = [
  {
    title: 'Uślizg tylnej osi na koleinach',
    desc: 'Tył auta gwałtownie ucieka w bok przy dużym kącie poślizgu. Błyskawicznie kontruj kierownicą!',
  },
  {
    title: 'Niespodziewany brak przyczepności w zakręcie',
    desc: 'Opony straciły trakcję na śliskim asfalcie! Szybko skoryguj tor jazdy zanim wypadniesz z pasa.',
  },
  {
    title: 'Przeciążenie w agresywnym poślizgu (Snap Oversteer)',
    desc: 'Auto gwałtownie przerzuca masę na drugą stronę — kontruj naprzemiennie, aby nie uderzyć w przeszkodę!',
  },
  {
    title: 'Utrata stabilności przy wyjściu z zakrętu',
    desc: 'Tylne koła szarpią na nierównym poboczu! Utrzymaj kontrę kierownicą w tempie 0,5x.',
  },
];

export function createCriticalSituationState(params: {
  carId: string;
  carLabel: string;
  plateNumber: string;
  locationLabel: string;
  speedKmh: number;
  steerDir: number;
  hasNearbyTraffic: boolean;
  hasNearbyParked: boolean;
  hasNearbyPedestrian: boolean;
  nearBuilding: boolean;
}): ActiveCriticalSituation {
  const sc = CRITICAL_SCENARIOS[Math.floor(Math.random() * CRITICAL_SCENARIOS.length)];
  const dir: 'left' | 'right' =
    params.steerDir > 0.1 ? 'left' : params.steerDir < -0.1 ? 'right' : Math.random() < 0.5 ? 'left' : 'right';
  return {
    id: tUid('crit'),
    carId: params.carId,
    carLabel: params.carLabel,
    plateNumber: params.plateNumber,
    locationLabel: params.locationLabel,
    scenarioTitle: sc.title,
    scenarioDescription: sc.desc,
    speedKmh: Math.max(45, Math.round(params.speedKmh)),
    requiredDirection: dir,
    instabilityPct: dir === 'left' ? 42 : -42,
    recoveryPct: 18,
    elapsedSec: 0,
    maxDurationSec: 4.5,
    contextHints: {
      hasNearbyTraffic: params.hasNearbyTraffic,
      hasNearbyParked: params.hasNearbyParked,
      hasNearbyPedestrian: params.hasNearbyPedestrian,
      nearBuilding: params.nearBuilding,
    },
  };
}

export function resolveCriticalFailureOutcome(sit: ActiveCriticalSituation): CriticalSituationOutcome {
  // Rare ~7.5% lucky escape: car spins out onto wide shoulder/grass with 0 damage!
  if (Math.random() < 0.075) {
    return {
      recovered: false,
      crashTarget: 'lucky_escape',
      title: 'Niesamowite szczęście — auto nie ucierpiało!',
      description:
        'Mimo pełnego obrotu i utraty panowania nad autem wpadłeś na szerokie, równe pobocze bez żadnych przeszkód. Samochód wyszedł z tego bez najmniejszej rysy!',
      techDamagePct: 0,
      tireDamagePct: 3,
      stressDelta: 12,
      energyDelta: 4,
      needsPostCrashDecision: false,
    };
  }

  // Contextual weighted pool of varied crash scenarios
  const pool: CriticalCrashTarget[] = ['curb', 'guardrail', 'curb', 'guardrail'];
  if (sit.contextHints.nearBuilding) pool.push('building', 'building');
  if (sit.contextHints.hasNearbyTraffic) pool.push('traffic_vehicle', 'traffic_vehicle');
  if (sit.contextHints.hasNearbyParked) pool.push('parked_car', 'parked_car');
  if (sit.contextHints.hasNearbyPedestrian) pool.push('pedestrian');
  if (sit.speedKmh >= 95) pool.push('serious_accident', 'building');

  const chosen = pool[Math.floor(Math.random() * pool.length)];

  switch (chosen) {
    case 'pedestrian':
      return {
        recovered: false,
        crashTarget: 'pedestrian',
        title: 'Potrącenie pieszego!',
        description:
          'Wyrzucony bokiem pojazd wjechał na chodnik i potrącił przechodnia! Poszkodowany leży na asfalcie i pilnie potrzebuje pomocy.',
        techDamagePct: 16,
        tireDamagePct: 6,
        stressDelta: 28,
        energyDelta: -10,
        needsPostCrashDecision: true,
        offenseCode: 'pedestrian_hit',
      };
    case 'serious_accident':
      return {
        recovered: false,
        crashTarget: 'serious_accident',
        title: 'Poważny wypadek drogowy!',
        description:
          'Przy dużej prędkości samochód z impetem wypadł z jezdni, uderzając w barierę energochłonną i element infrastruktury. Aktywowały się poduszki powietrzne!',
        techDamagePct: 34,
        tireDamagePct: 14,
        stressDelta: 32,
        energyDelta: -16,
        needsPostCrashDecision: true,
        offenseCode: 'serious_accident',
      };
    case 'traffic_vehicle':
      return {
        recovered: false,
        crashTarget: 'traffic_vehicle',
        title: 'Kolizja z innym pojazdem!',
        description:
          'Nie opanowałeś poślizgu i uderzyłeś w przejeżdżający obok samochód. Kierowca drugiego auta zatrzymuje się z awaryjnymi światłami.',
        techDamagePct: 18,
        tireDamagePct: 7,
        stressDelta: 20,
        energyDelta: -6,
        needsPostCrashDecision: true,
        offenseCode: sit.speedKmh >= 85 ? 'causing_collision' : 'light_bump_vehicle',
      };
    case 'parked_car':
      return {
        recovered: false,
        crashTarget: 'parked_car',
        title: 'Uderzenie w zaparkowany samochód!',
        description:
          'Tył auta zniósł w bok i wgniecił bok zaparkowanego przy ulicy pojazdu. Świadkowie na chodniku widzieli całe zdarzenie.',
        techDamagePct: 13,
        tireDamagePct: 5,
        stressDelta: 15,
        energyDelta: -4,
        needsPostCrashDecision: true,
        offenseCode: 'causing_collision',
      };
    case 'building':
      return {
        recovered: false,
        crashTarget: 'building',
        title: 'Kolizja ze ścianą budynku!',
        description:
          'Auto nie zmieściło się w zakręcie i bokiem uderzyło w elewację pobliskiego budynku. Karoseria i zawieszenie mocno ucierpiały.',
        techDamagePct: 24,
        tireDamagePct: 9,
        stressDelta: 22,
        energyDelta: -8,
        needsPostCrashDecision: false,
        offenseCode: 'causing_collision',
      };
    case 'guardrail':
      return {
        recovered: false,
        crashTarget: 'guardrail',
        title: 'Uderzenie w barierkę ochronną!',
        description:
          'Samochód z impetem otarł się i uderzył w stalową barierkę przy drodze, sypiąc iskrami po całym pasie.',
        techDamagePct: 15,
        tireDamagePct: 6,
        stressDelta: 16,
        energyDelta: -4,
        needsPostCrashDecision: false,
        offenseCode: 'causing_collision',
      };
    case 'curb':
    default:
      return {
        recovered: false,
        crashTarget: 'curb',
        title: 'Twarde uderzenie w krawężnik!',
        description:
          'Tylne koło z dużym hukiem uderzyło o wysoki betonowy krawężnik — felga, opona i geometria zawieszenia zostały uszkodzone.',
        techDamagePct: 10,
        tireDamagePct: 12,
        stressDelta: 12,
        energyDelta: -2,
        needsPostCrashDecision: false,
      };
  }
}

export function applyCriticalSituationOutcome(
  state: SaveGame,
  params: {
    carId: string;
    carLabel: string;
    plateNumber: string;
    locationLabel: string;
    outcome: CriticalSituationOutcome;
  }
): SaveGame {
  const { outcome } = params;
  const updatedCars = (state.ownedCars || []).map((c) => {
    if (c.id !== params.carId) return c;
    const prevTech = typeof c.techPct === 'number' ? c.techPct : 100;
    const prevTire = typeof c.tireHealthPct === 'number' ? c.tireHealthPct : 100;
    return {
      ...c,
      techPct: clamp(Math.round(prevTech - outcome.techDamagePct), 5, 100),
      tireHealthPct: clamp(Math.round(prevTire - outcome.tireDamagePct), 5, 100),
    };
  });

  const touched = updatedCars.find((c) => c.id === params.carId);
  const nextParents =
    touched?.isFamilyLoaner && state.parentsVehicle?.hasCar
      ? { ...state.parentsVehicle, techPct: touched.techPct }
      : state.parentsVehicle;

  let next: SaveGame = {
    ...state,
    ownedCars: updatedCars,
    parentsVehicle: nextParents,
    startPreferences:
      nextParents && state.startPreferences
        ? { ...state.startPreferences, parentsVehicle: nextParents }
        : state.startPreferences,
    stress: clamp(Math.round((state.stress || 0) + outcome.stressDelta), 0, 100),
    energy: clamp(Math.round((state.energy || 0) + outcome.energyDelta), 0, 100),
    restLevel: clamp(Math.round((state.restLevel ?? 85) + outcome.energyDelta), 0, 100),
  };

  if (outcome.offenseCode) {
    next = recordRoadTrafficViolation(next, {
      offenseCode: outcome.offenseCode,
      carId: params.carId,
      carLabel: params.carLabel,
      plateNumber: params.plateNumber,
      locationLabel: params.locationLabel,
      details: outcome.title,
    }).nextState;
  }

  next = appendLifeEventLocal(next, {
    title: outcome.recovered
      ? `Opanowano poślizg w sytuacji krytycznej (${params.carLabel})`
      : outcome.title,
    description: `${outcome.description} (${params.locationLabel})`,
    tone: outcome.recovered || outcome.crashTarget === 'lucky_escape' ? 'info' : 'warning',
  });

  return next;
}

export function resolvePostCrashDecision(
  state: SaveGame,
  params: {
    carId: string;
    carLabel: string;
    plateNumber: string;
    locationLabel: string;
    crashTarget: CriticalCrashTarget;
    choice: 'stay_and_help' | 'flee_scene' | 'ignore_aid';
  }
): { nextState: SaveGame; message: string; shouldTriggerImmediatePolice: boolean } {
  let next = state;

  if (params.choice === 'stay_and_help') {
    const aidCost = params.crashTarget === 'pedestrian' || params.crashTarget === 'serious_accident' ? 350 : 0;
    next = {
      ...next,
      stress: clamp(Math.round((next.stress || 0) + 6), 0, 100),
      trust: clamp(Math.round((next.trust || 50) + 3), 0, 100),
    };
    next = appendLifeEventLocal(next, {
      title: 'Zatrzymanie po kolizji i udzielenie pomocy',
      description: `Pozostałeś na miejscu zdarzenia (${params.locationLabel}), zabezpieczyłeś teren i udzieliłeś pomocy uczestnikom.`,
      tone: 'info',
    });
    return {
      nextState: next,
      message:
        aidCost > 0
          ? 'Zabezpieczyłeś miejsce wypadku, wezwałeś pogotowie i udzieliłeś pierwszej pomocy. Patrol Policji spisze protokół na miejscu.'
          : 'Zostałeś na miejscu kolizji i spisałeś dane z uczestnikiem. Uniknąłeś zarzutu ucieczki!',
      shouldTriggerImmediatePolice:
        params.crashTarget === 'pedestrian' || params.crashTarget === 'serious_accident',
    };
  }

  if (params.choice === 'ignore_aid') {
    const res = recordRoadTrafficViolation(next, {
      offenseCode: 'ignoring_aid_duty',
      carId: params.carId,
      carLabel: params.carLabel,
      plateNumber: params.plateNumber,
      locationLabel: params.locationLabel,
      details: 'Oddalenie się bez udzielenia pomocy poszkodowanemu',
      wantedDelta: 2,
    });
    next = {
      ...res.nextState,
      trust: clamp(Math.round((res.nextState.trust || 50) - 10), 0, 100),
      stress: clamp(Math.round((res.nextState.stress || 0) + 14), 0, 100),
    };
    return {
      nextState: next,
      message:
        'Zignorowałeś obowiązek udzielenia pomocy! Świadkowie zapisali numery rejestracyjne — grozi Ci mandat 5 000 zł i odpowiedzialność karna.',
      shouldTriggerImmediatePolice: Math.random() < 0.65,
    };
  }

  // flee_scene
  const fleeCode =
    params.crashTarget === 'parked_car' ? 'parked_hit_and_run' : 'fleeing_collision';
  const res = recordRoadTrafficViolation(next, {
    offenseCode: fleeCode,
    carId: params.carId,
    carLabel: params.carLabel,
    plateNumber: params.plateNumber,
    locationLabel: params.locationLabel,
    details: 'Ucieczka z miejsca zdarzenia drogowego',
    wantedDelta: params.crashTarget === 'pedestrian' || params.crashTarget === 'serious_accident' ? 3 : 2,
  });
  next = {
    ...res.nextState,
    stress: clamp(Math.round((res.nextState.stress || 0) + 16), 0, 100),
    legal: {
      ...res.nextState.legal,
      wantedPlates: Array.from(
        new Set([...(res.nextState.legal.wantedPlates || []), params.plateNumber])
      ).slice(0, 10),
    },
  };
  return {
    nextState: next,
    message:
      fleeCode === 'parked_hit_and_run'
        ? 'Odjechałeś po uszkodzeniu zaparkowanego auta! Tablice mogły zostać zapamiętane (grozi 2 000 zł + 12 pkt).'
        : 'Uciekłeś z miejsca kolizji! Policja poszukuje pojazdu w ruchu (grozi 5 000 zł + 15 pkt).',
    shouldTriggerImmediatePolice: Math.random() < 0.45,
  };
}

// ============================================================================
// 4. POLICE SANCTIONS: IMPOUNDMENT, REGISTRATION DETENTION, DRIVING PROHIBITION
// ============================================================================

export function detainVehicleRegistration(
  state: SaveGame,
  carId: string,
  reason: string,
  prohibitDriving: boolean
): SaveGame {
  const updatedCars = (state.ownedCars || []).map((c) =>
    c.id === carId
      ? {
          ...c,
          registrationDetained: true,
          registrationDetainedReason: reason,
          registrationDetainedDate: state.currentDate,
          drivingProhibited: prohibitDriving ? true : c.drivingProhibited,
          drivingProhibitedReason: prohibitDriving ? reason : c.drivingProhibitedReason,
        }
      : c
  );
  return { ...state, ownedCars: updatedCars };
}

export function recoverDetainedRegistration(
  state: SaveGame,
  carId: string,
  payMethod: 'bank' | 'cash' = 'bank'
): { nextState: SaveGame; error?: string; message?: string } {
  const car = (state.ownedCars || []).find((c) => c.id === carId);
  if (!car) return { nextState: state, error: 'Nie znaleziono pojazdu.' };
  if (!car.registrationDetained) {
    return { nextState: state, error: 'Ten pojazd ma ważny dowód rejestracyjny.' };
  }
  const tech = car.techPct ?? 100;
  const tires = car.tireHealthPct ?? 100;
  if (tech < 75 || tires < 45) {
    return {
      nextState: state,
      error: `Przed odbiorem dowodu napraw pojazd w warsztacie / ASO (wymagane min. 75% stanu tech. [masz ${Math.round(tech)}%] i 45% opon [masz ${Math.round(tires)}%]).`,
    };
  }

  const fee = 250;
  let next = state;
  if (payMethod === 'cash') {
    if ((state.cashBalance || 0) < fee) {
      return { nextState: state, error: `Brak gotówki na opłatę zwrotu dowodu (${formatPLN(fee)}).` };
    }
    next = { ...next, cashBalance: round2((state.cashBalance || 0) - fee) };
  } else {
    const bank = typeof state.bankBalance === 'number' ? state.bankBalance : state.balance;
    if (bank < fee) {
      return { nextState: state, error: `Brak środków w mBanku (${formatPLN(fee)}).` };
    }
    const nextBank = round2(
      (typeof next.bankBalance === 'number' ? next.bankBalance : next.balance) - fee
    );
    next = {
      ...next,
      balance: round2(next.balance - fee),
      bankBalance: nextBank,
      transactions: [
        {
          id: tUid('tx'),
          date: state.currentDate,
          title: `Odbiór zatrzymanego dowodu rejestracyjnego (${car.plateNumber})`,
          counterparty: 'Wydział Komunikacji / KMP',
          category: 'car' as const,
          amount: -fee,
          balanceAfter: nextBank,
        },
        ...(next.transactions || []),
      ].slice(0, 120),
    };
  }

  next = {
    ...next,
    ownedCars: (next.ownedCars || []).map((c) =>
      c.id === carId
        ? {
            ...c,
            registrationDetained: false,
            registrationDetainedReason: undefined,
            registrationDetainedDate: undefined,
            drivingProhibited: false,
            drivingProhibitedReason: undefined,
            inspectionValidUntilDate: addDaysISO(state.currentDate, 365),
          }
        : c
    ),
  };

  next = appendLifeEventLocal(next, {
    title: `Odzyskano dowód rejestracyjny (${car.plateNumber})`,
    description: `Po pozytywnym badaniu technicznym odebrano dowód rejestracyjny pojazdu ${car.config.brand} ${car.config.modelName} (opłata ${formatPLN(fee)}).`,
    tone: 'info',
    amount: -fee,
  });

  return {
    nextState: next,
    message: `Odebrano zatrzymany dowód rejestracyjny pojazdu ${car.plateNumber} i zniesiono zakaz jazdy!`,
  };
}

export function impoundPlayerCarToPoliceLot(
  state: SaveGame,
  carId: string,
  reason: string,
  customFeePln?: number
): { nextState: SaveGame; releaseFee: number } {
  const car = (state.ownedCars || []).find((c) => c.id === carId);
  if (!car) return { nextState: state, releaseFee: 0 };

  const releaseFee = customFeePln
    ? Math.max(800, Math.round(customFeePln))
    : clamp(Math.round((car.currentValue || 35000) * 0.04 + 1100), 1200, 9500);

  const rec: ImpoundedCarRecord = {
    id: tUid('impound'),
    car: {
      ...car,
      drivingProhibited: true,
      drivingProhibitedReason: reason,
    },
    impoundedDate: state.currentDate,
    reason,
    releaseFee,
  };

  const remaining = (state.ownedCars || []).filter((c) => c.id !== carId);
  let next: SaveGame = {
    ...state,
    ownedCars: remaining,
    selectedCarId:
      state.selectedCarId === carId ? (remaining[0]?.id ?? null) : state.selectedCarId,
    impoundedCars: [rec, ...(state.impoundedCars || [])].slice(0, 20),
    parkedVehiclePos: null,
    activeDrive: null,
  };

  next = appendLifeEventLocal(next, {
    title: `Odholowano auto na Parking Policyjny (${car.plateNumber})`,
    description: `${car.config.brand} ${car.config.modelName} trafił na Parking Policyjny (${reason}). Koszt wykupu: ${formatPLN(releaseFee)}.`,
    tone: 'warning',
  });

  return { nextState: next, releaseFee };
}

export interface TechnicalInspectionResult {
  passed: boolean;
  issues: string[];
  shouldDetainRegistration: boolean;
  shouldProhibitDriving: boolean;
  shouldImpound: boolean;
  recommendedFinePln: number;
}

export function evaluateVehicleTechnicalInspection(
  car: OwnedCar | null,
  currentDate: string
): TechnicalInspectionResult {
  if (!car) {
    return {
      passed: true,
      issues: [],
      shouldDetainRegistration: false,
      shouldProhibitDriving: false,
      shouldImpound: false,
      recommendedFinePln: 0,
    };
  }
  const issues: string[] = [];
  const tech = car.techPct ?? 100;
  const tires = car.tireHealthPct ?? 100;
  const expiredInspection = Boolean(
    car.inspectionValidUntilDate && car.inspectionValidUntilDate < currentDate
  );

  if (tech < 55) {
    issues.push(`Poważne uszkodzenia mechaniczne / powypadkowe (${Math.round(tech)}% sprawności)`);
  } else if (tech < 72) {
    issues.push(`Obniżony stan techniczny pojazdu (${Math.round(tech)}% sprawności)`);
  }
  if (tires < 35) {
    issues.push(`Łyse lub zniszczone opony poniżej normy (${Math.round(tires)}% bieżnika)`);
  }
  if (expiredInspection) {
    issues.push(`Brak ważnego badania technicznego (wygasło ${car.inspectionValidUntilDate})`);
  }
  if (car.registrationDetained) {
    issues.push('Pojazd figuruje w CEPIK z zatrzymanym dowodem rejestracyjnym');
  }
  if (car.drivingProhibited) {
    issues.push('Pojazd objęty aktywnym zakazem dalszej jazdy');
  }

  const severeFailure = tech < 50 || tires < 25 || Boolean(car.drivingProhibited);
  const detainReg = issues.length > 0;
  const prohibit = severeFailure || tech < 60 || tires < 30;
  const impound = Boolean(car.drivingProhibited) || tech < 35;

  return {
    passed: issues.length === 0,
    issues,
    shouldDetainRegistration: detainReg,
    shouldProhibitDriving: prohibit,
    shouldImpound: impound,
    recommendedFinePln: issues.length === 0 ? 0 : severeFailure ? 1500 : 500,
  };
}
