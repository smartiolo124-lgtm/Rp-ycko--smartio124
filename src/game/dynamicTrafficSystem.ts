// =========================================================================
// DYNAMIC 20 KM RADIUS & DAY/NIGHT TRAFFIC SYSTEM
// Spawns traffic on all active Poland (PL), Germany (DE), and Slovakia (SK)
// roads within 20 km (6000 px) of the player, scaled by road type & time of day.
// =========================================================================

import { kmToWorldPx } from './worldRegionData';

export const TRAFFIC_SPAWN_RADIUS_KM = 20;
export const TRAFFIC_SPAWN_RADIUS_PX = kmToWorldPx(TRAFFIC_SPAWN_RADIUS_KM); // 6000 px
export const TRAFFIC_CULL_RADIUS_PX = kmToWorldPx(22); // 6600 px (small hysteresis buffer)

export type TrafficRoadCategory =
  | 'motorway'
  | 'expressway'
  | 'metro_city'
  | 'regional_city'
  | 'national_road'
  | 'village_local';

export interface ActiveTrafficCorridor {
  roadId: string;
  axis: 'ew' | 'ns';
  category: TrafficRoadCategory;
  min: number; // x min for 'ew', y min for 'ns'
  max: number; // x max for 'ew', y max for 'ns'
  /** Lane 0 = West (-x) for 'ew', North (-y) for 'ns'. Multiple values allowed for multi-lane roads. */
  lane0Coords: readonly number[];
  /** Lane 1 = East (+x) for 'ew', South (+y) for 'ns'. Multiple values allowed for multi-lane roads. */
  lane1Coords: readonly number[];
  /** Base weight relative to other nearby corridors */
  weight: number;
  country: 'PL' | 'DE' | 'SK';
}

export interface TimeOfDayTrafficProfile {
  periodId:
    | 'deep_night'
    | 'dawn'
    | 'morning_rush'
    | 'daytime'
    | 'afternoon_rush'
    | 'evening'
    | 'late_night';
  periodLabel: string;
  densityLabel: string;
  /** 0.0..1.05 scaling factor applied to road capacity */
  densityFactor: number;
  /** Multiplier for spawn interval (higher = slower spawns) */
  intervalFactor: number;
  isNightQuiet: boolean;
}

export interface ComputedTrafficDensity {
  maxCars: number;
  spawnIntervalSec: number;
  isNightQuiet: boolean;
  periodId: TimeOfDayTrafficProfile['periodId'];
  periodLabel: string;
  densityLabel: string;
  densityFactor: number;
  roadCategory: TrafficRoadCategory;
  spawnRadiusKm: number;
  spawnRadiusPx: number;
}

export function getTimeOfDayTrafficProfile(currentTimeMinutes: number): TimeOfDayTrafficProfile {
  const m = ((Math.floor(currentTimeMinutes) % 1440) + 1440) % 1440;
  // 00:00 - 04:59 (Głęboka noc)
  if (m < 300) {
    return {
      periodId: 'deep_night',
      periodLabel: 'Głęboka noc',
      densityLabel: 'Bardzo małe',
      densityFactor: 0.2,
      intervalFactor: 3.4,
      isNightQuiet: true,
    };
  }
  // 05:00 - 06:59 (Świt / wczesny poranek)
  if (m < 420) {
    return {
      periodId: 'dawn',
      periodLabel: 'Świt',
      densityLabel: 'Umiarkowane',
      densityFactor: 0.55,
      intervalFactor: 1.55,
      isNightQuiet: false,
    };
  }
  // 07:00 - 09:29 (Poranny szczyt)
  if (m <= 570) {
    return {
      periodId: 'morning_rush',
      periodLabel: 'Poranny szczyt',
      densityLabel: 'Bardzo duże',
      densityFactor: 1.0,
      intervalFactor: 0.72,
      isNightQuiet: false,
    };
  }
  // 09:30 - 15:29 (Dzień)
  if (m < 930) {
    return {
      periodId: 'daytime',
      periodLabel: 'Dzień',
      densityLabel: 'Duże',
      densityFactor: 0.8,
      intervalFactor: 0.92,
      isNightQuiet: false,
    };
  }
  // 15:30 - 18:59 (Popołudniowy szczyt)
  if (m <= 1139) {
    return {
      periodId: 'afternoon_rush',
      periodLabel: 'Popołudniowy szczyt',
      densityLabel: 'Bardzo duże',
      densityFactor: 1.05,
      intervalFactor: 0.68,
      isNightQuiet: false,
    };
  }
  // 19:00 - 21:59 (Wieczór)
  if (m < 1320) {
    return {
      periodId: 'evening',
      periodLabel: 'Wieczór',
      densityLabel: 'Umiarkowane',
      densityFactor: 0.58,
      intervalFactor: 1.45,
      isNightQuiet: false,
    };
  }
  // 22:00 - 23:59 (Późna noc)
  return {
    periodId: 'late_night',
    periodLabel: 'Późna noc',
    densityLabel: 'Małe',
    densityFactor: 0.3,
    intervalFactor: 2.5,
    isNightQuiet: true,
  };
}

const CATEGORY_BASE_CAPACITY: Record<TrafficRoadCategory, { baseMax: number; baseIntervalSec: number; minNight: number }> = {
  motorway: { baseMax: 52, baseIntervalSec: 0.42, minNight: 10 },
  expressway: { baseMax: 42, baseIntervalSec: 0.55, minNight: 8 },
  metro_city: { baseMax: 36, baseIntervalSec: 0.68, minNight: 6 },
  regional_city: { baseMax: 26, baseIntervalSec: 0.92, minNight: 4 },
  national_road: { baseMax: 24, baseIntervalSec: 1.05, minNight: 4 },
  village_local: { baseMax: 14, baseIntervalSec: 1.55, minNight: 2 },
};

/** Exact shortest Euclidean distance from point (px, py) to an axis-aligned road segment. */
export function distanceToCorridor(corridor: ActiveTrafficCorridor, px: number, py: number): number {
  if (corridor.axis === 'ew') {
    const cx = Math.max(corridor.min, Math.min(corridor.max, px));
    const midY = (corridor.lane0Coords[0] + corridor.lane1Coords[0]) / 2;
    return Math.hypot(px - cx, py - midY);
  }
  const cy = Math.max(corridor.min, Math.min(corridor.max, py));
  const midX = (corridor.lane0Coords[0] + corridor.lane1Coords[0]) / 2;
  return Math.hypot(px - midX, py - cy);
}

/** Filters active corridors within the given radius (default 20 km = 6000 px), closest first. */
export function getActiveCorridorsWithinRadius(
  corridors: readonly ActiveTrafficCorridor[],
  playerX: number,
  playerY: number,
  radiusPx: number = TRAFFIC_SPAWN_RADIUS_PX
): Array<{ corridor: ActiveTrafficCorridor; distPx: number }> {
  const out: Array<{ corridor: ActiveTrafficCorridor; distPx: number }> = [];
  for (let i = 0; i < corridors.length; i++) {
    const c = corridors[i];
    const d = distanceToCorridor(c, playerX, playerY);
    if (d <= radiusPx) {
      out.push({ corridor: c, distPx: d });
    }
  }
  out.sort((a, b) => a.distPx - b.distPx);
  return out;
}

/** Picks a spawn coordinate on the given corridor strictly inside `radiusPx` of `(playerX, playerY)`. */
export function pickSpawnCoordOnCorridorWithinRadius(
  corridor: ActiveTrafficCorridor,
  lane: 0 | 1,
  playerX: number,
  playerY: number,
  radiusPx: number = TRAFFIC_SPAWN_RADIUS_PX,
  minClearFromPlayerPx = 460
): { x: number; y: number } | null {
  const pad = 48;
  const fixedList = lane === 0 ? corridor.lane0Coords : corridor.lane1Coords;
  const fixedCoord = fixedList[Math.floor(Math.random() * fixedList.length)];
  const pAlong = corridor.axis === 'ew' ? playerX : playerY;
  const pPerp = corridor.axis === 'ew' ? playerY : playerX;
  const dPerp = Math.abs(fixedCoord - pPerp);

  if (dPerp >= radiusPx) return null;
  const maxAlongDelta = Math.sqrt(Math.max(0, radiusPx * radiusPx - dPerp * dPerp));
  const segMin = Math.max(corridor.min + pad, pAlong - maxAlongDelta);
  const segMax = Math.min(corridor.max - pad, pAlong + maxAlongDelta);
  if (segMin >= segMax) return null;

  // Prefer spawning within comfortable approaching range (520..3200 px) when possible,
  // while still honoring the full 20 km (6000 px) radius window.
  const preferredSpan = Math.min(maxAlongDelta, 3200);
  const pMin = Math.max(segMin, pAlong - preferredSpan);
  const pMax = Math.min(segMax, pAlong + preferredSpan);

  for (let attempt = 0; attempt < 8; attempt++) {
    const usePreferred = attempt < 6 && pMax > pMin + 120;
    const lo = usePreferred ? pMin : segMin;
    const hi = usePreferred ? pMax : segMax;
    const along = lo + Math.random() * (hi - lo);
    const x = corridor.axis === 'ew' ? along : fixedCoord;
    const y = corridor.axis === 'ew' ? fixedCoord : along;
    const dist = Math.hypot(x - playerX, y - playerY);
    if (dist <= radiusPx && dist >= minClearFromPlayerPx) {
      return { x, y };
    }
  }

  // Fallback check: try segment midpoint or edge inside radius if player is very close
  const candidates = [segMin, segMax, (segMin + segMax) / 2];
  for (const along of candidates) {
    const x = corridor.axis === 'ew' ? along : fixedCoord;
    const y = corridor.axis === 'ew' ? fixedCoord : along;
    const dist = Math.hypot(x - playerX, y - playerY);
    if (dist <= radiusPx && dist >= minClearFromPlayerPx * 0.6) {
      return { x, y };
    }
  }
  return null;
}

/** Computes weighted road-category + time-of-day traffic density for the player's current 20 km area. */
export function computeTrafficDensityForLocation(
  corridors: readonly ActiveTrafficCorridor[],
  currentTimeMinutes: number,
  playerX?: number,
  playerY?: number
): ComputedTrafficDensity {
  const profile = getTimeOfDayTrafficProfile(currentTimeMinutes);

  if (typeof playerX !== 'number' || typeof playerY !== 'number') {
    const base = CATEGORY_BASE_CAPACITY.metro_city;
    return {
      maxCars: Math.max(base.minNight, Math.round(base.baseMax * profile.densityFactor)),
      spawnIntervalSec: Number((base.baseIntervalSec * profile.intervalFactor).toFixed(2)),
      isNightQuiet: profile.isNightQuiet,
      periodId: profile.periodId,
      periodLabel: profile.periodLabel,
      densityLabel: profile.densityLabel,
      densityFactor: profile.densityFactor,
      roadCategory: 'metro_city',
      spawnRadiusKm: TRAFFIC_SPAWN_RADIUS_KM,
      spawnRadiusPx: TRAFFIC_SPAWN_RADIUS_PX,
    };
  }

  const nearby = getActiveCorridorsWithinRadius(corridors, playerX, playerY, TRAFFIC_SPAWN_RADIUS_PX);
  if (nearby.length === 0) {
    return {
      maxCars: 0,
      spawnIntervalSec: 3.5,
      isNightQuiet: profile.isNightQuiet,
      periodId: profile.periodId,
      periodLabel: profile.periodLabel,
      densityLabel: 'Brak dróg w pobliżu',
      densityFactor: profile.densityFactor,
      roadCategory: 'village_local',
      spawnRadiusKm: TRAFFIC_SPAWN_RADIUS_KM,
      spawnRadiusPx: TRAFFIC_SPAWN_RADIUS_PX,
    };
  }

  // Pick dominant road category near player (very close road overrides distant motorway)
  const veryClose = nearby.filter((n) => n.distPx <= 1100);
  const sample = veryClose.length > 0 ? veryClose : nearby.slice(0, 6);
  const priorityOrder: TrafficRoadCategory[] = [
    'motorway',
    'expressway',
    'metro_city',
    'regional_city',
    'national_road',
    'village_local',
  ];
  let roadCategory: TrafficRoadCategory = sample[0].corridor.category;
  for (const p of priorityOrder) {
    if (sample.some((n) => n.corridor.category === p)) {
      roadCategory = p;
      break;
    }
  }

  const base = CATEGORY_BASE_CAPACITY[roadCategory];
  // Scale slightly upward if player is in a dense multi-road hub (Warszawa / Berlin / Bratysława)
  const hubBoost = nearby.length >= 10 ? 1.12 : nearby.length >= 6 ? 1.05 : 1.0;
  const maxCars = Math.min(
    60,
    Math.max(base.minNight, Math.round(base.baseMax * profile.densityFactor * hubBoost))
  );
  const spawnIntervalSec = Number(
    Math.max(0.24, base.baseIntervalSec * profile.intervalFactor / hubBoost).toFixed(2)
  );

  return {
    maxCars,
    spawnIntervalSec,
    isNightQuiet: profile.isNightQuiet,
    periodId: profile.periodId,
    periodLabel: profile.periodLabel,
    densityLabel: profile.densityLabel,
    densityFactor: profile.densityFactor,
    roadCategory,
    spawnRadiusKm: TRAFFIC_SPAWN_RADIUS_KM,
    spawnRadiusPx: TRAFFIC_SPAWN_RADIUS_PX,
  };
}

export type TrafficVehicleLightingMode = 'off' | 'drl' | 'dusk_low' | 'night_low' | 'night_high';
export type TrafficLightingStyle = 'halogen' | 'xenon_led';

export interface TrafficHeadlightState {
  mode: TrafficVehicleLightingMode;
  style: TrafficLightingStyle;
  /** 0..1 daytime running lights / position lamps intensity */
  drlIntensity: number;
  /** 0..1 main dipped/high-beam projection cone intensity */
  headlightIntensity: number;
  /** 0..1 additional long-range high beam factor (dims smoothly for oncoming/ahead traffic) */
  highBeamFactor: number;
  /** 0..1 rear taillight intensity */
  taillightIntensity: number;
  /** Effective forward light cone length in world px */
  beamLengthPx: number;
  /** Effective cone tip half-width in world px */
  beamHalfWidthPx: number;
  /** RGB string for beam fill */
  beamColorRgb: string;
  /** RGB string for headlamp lens flare */
  lensColorRgb: string;
}

function clamp01(val: number): number {
  return val <= 0 ? 0 : val >= 1 ? 1 : val;
}

function smoothstep01(t: number): number {
  const x = clamp01(t);
  return x * x * (3 - 2 * x);
}

/**
 * Computes realistic continuous 24h vehicle headlight, DRL, high-beam & taillight state
 * for dynamic traffic vehicles spawning within 20 km of the player.
 */
export function computeTrafficVehicleLightingState(params: {
  currentTimeMinutes: number;
  vehicleKind?: string;
  carClass?: 'compact' | 'sedan' | 'suv' | 'sport';
  headlightStyle?: TrafficLightingStyle;
  vehicleSeed?: number;
  isInTunnel?: boolean;
  isLitUrbanArea?: boolean;
  oncomingDistPx?: number;
  fogDensity?: number;
  rainIntensity?: number;
  snowIntensity?: number;
  requiresHeadlights?: boolean;
  speed?: number;
  abandonedForPlayer?: boolean;
  engineRunning?: boolean;
  isIdlingShopCar?: boolean;
}): TrafficHeadlightState {
  const style: TrafficLightingStyle =
    params.headlightStyle ??
    (params.vehicleKind === 'police' || params.carClass === 'sport' || params.carClass === 'suv'
      ? 'xenon_led'
      : 'halogen');
  const beamColorRgb = style === 'xenon_led' ? '224, 242, 254' : '254, 243, 199';
  const lensColorRgb = style === 'xenon_led' ? '240, 249, 255' : '254, 249, 195';

  if (params.abandonedForPlayer || params.engineRunning === false) {
    return {
      mode: 'off',
      style,
      drlIntensity: 0,
      headlightIntensity: 0,
      highBeamFactor: 0,
      taillightIntensity: 0,
      beamLengthPx: 0,
      beamHalfWidthPx: 0,
      beamColorRgb,
      lensColorRgb,
    };
  }

  const m = ((params.currentTimeMinutes % 1440) + 1440) % 1440;
  const seed = clamp01(params.vehicleSeed ?? 0.5);
  // Individual drivers switch lights at slightly staggered thresholds around dusk/dawn
  const staggerOffset = (seed - 0.5) * 0.24;

  let baseHeadlight = 0.08;
  let baseDrl = 0.92;
  let baseTail = 0.14;
  let isNightPhase = false;

  if (m >= 1065 && m < 1170) {
    // 17:45 - 19:29: Late afternoon / golden hour ramp
    const t = smoothstep01((m - 1065) / 105 + staggerOffset);
    baseHeadlight = 0.08 + t * 0.46;
    baseTail = 0.14 + t * 0.38;
    baseDrl = 0.92 - t * 0.22;
  } else if (m >= 1170 && m < 1260) {
    // 19:30 - 20:59: Dusk transition into full night headlights
    const t = smoothstep01((m - 1170) / 90 + staggerOffset * 0.75);
    baseHeadlight = 0.54 + t * 0.42;
    baseTail = 0.52 + t * 0.38;
    baseDrl = 0.7 - t * 0.35;
    isNightPhase = t > 0.65;
  } else if (m >= 1260 || m < 270) {
    // 21:00 - 04:29: Full night
    baseHeadlight = 0.96;
    baseTail = 0.92;
    baseDrl = 0.38;
    isNightPhase = true;
  } else if (m >= 270 && m < 390) {
    // 04:30 - 06:29: Dawn ramp down into daytime DRL
    const inv = 1 - smoothstep01((m - 270) / 120 + staggerOffset);
    baseHeadlight = 0.08 + inv * 0.88;
    baseTail = 0.14 + inv * 0.78;
    baseDrl = 0.92 - inv * 0.52;
    isNightPhase = inv > 0.7;
  }

  // Weather & tunnel enforcement
  const weatherBoost = Math.max(
    params.requiresHeadlights ? 0.44 : 0,
    clamp01(params.fogDensity ?? 0) * 0.78,
    clamp01(params.rainIntensity ?? 0) * 0.52,
    clamp01(params.snowIntensity ?? 0) * 0.58
  );
  if (weatherBoost > 0) {
    baseHeadlight = Math.max(baseHeadlight, weatherBoost);
    baseTail = Math.max(baseTail, Math.min(0.85, weatherBoost + 0.18));
  }
  if (params.isInTunnel) {
    baseHeadlight = Math.max(baseHeadlight, 0.88);
    baseTail = Math.max(baseTail, 0.82);
  }
  if (params.isIdlingShopCar) {
    baseHeadlight = Math.max(baseHeadlight, 0.45);
    baseTail = Math.max(baseTail, 0.42);
  }

  // High beams (drogowe) on dark open roads when moving & no oncoming/close vehicle ahead
  let highBeamFactor = 0;
  const speedNow = params.speed ?? 0;
  if (
    isNightPhase &&
    !params.isLitUrbanArea &&
    !params.isInTunnel &&
    !params.isIdlingShopCar &&
    speedNow > 75 &&
    (params.fogDensity ?? 0) < 0.35
  ) {
    const distAhead = params.oncomingDistPx ?? 9999;
    // Smoothly dip high beams between 720 px and 320 px when approaching another vehicle/player
    highBeamFactor = smoothstep01((distAhead - 320) / 400) * 0.85;
  }

  const headlightIntensity = clamp01(baseHeadlight + highBeamFactor * 0.04);
  const mode: TrafficVehicleLightingMode =
    highBeamFactor > 0.25
      ? 'night_high'
      : headlightIntensity >= 0.72
        ? 'night_low'
        : headlightIntensity >= 0.22
          ? 'dusk_low'
          : 'drl';

  const isMoto = params.vehicleKind === 'motorcycle';
  const isHeavy = params.vehicleKind === 'semi_truck' || params.vehicleKind === 'bus';
  const isSporty = params.carClass === 'sport' || params.vehicleKind === 'police';

  const baseReach = isMoto ? 98 : isHeavy ? 142 : isSporty ? 136 : 122;
  const nightReach = isMoto ? 48 : isHeavy ? 72 : isSporty ? 68 : 58;
  const highReach = isMoto ? 34 : isHeavy ? 64 : isSporty ? 68 : 56;
  const beamLengthPx =
    baseReach * (0.28 + 0.72 * headlightIntensity) +
    nightReach * clamp01((headlightIntensity - 0.3) / 0.7) +
    highReach * highBeamFactor;

  const beamHalfWidthPx =
    (isMoto ? 14 : isHeavy ? 30 : isSporty ? 25 : 23) + highBeamFactor * 6;

  return {
    mode,
    style,
    drlIntensity: clamp01(baseDrl),
    headlightIntensity,
    highBeamFactor,
    taillightIntensity: clamp01(baseTail),
    beamLengthPx,
    beamHalfWidthPx,
    beamColorRgb,
    lensColorRgb,
  };
}

/**
 * Computes smooth adaptive target speed when trailing a lead vehicle in the same lane,
 * avoiding abrupt full-slam stops at long distance.
 */
export function computeSmoothTrafficFollowTarget(params: {
  leadDistPx: number;
  leadSpeed: number;
  ownMaxSpeed: number;
  safeGapPx?: number;
  lookAheadPx?: number;
}): number {
  const safeGap = params.safeGapPx ?? 88;
  const lookAhead = params.lookAheadPx ?? 245;
  if (params.leadDistPx <= safeGap) {
    return 0;
  }
  if (params.leadDistPx >= lookAhead) {
    return params.ownMaxSpeed;
  }
  const t = smoothstep01((params.leadDistPx - safeGap) / Math.max(1, lookAhead - safeGap));
  const matchSpeed = Math.max(0, Math.min(params.ownMaxSpeed, params.leadSpeed * 0.94));
  return matchSpeed + (params.ownMaxSpeed - matchSpeed) * t;
}

