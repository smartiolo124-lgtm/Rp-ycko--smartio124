import { OwnedCar } from './cars';
import { SaveGame } from './types';
import { DE_DX, Rect, Vec2 } from './worldRegionData';

// ============================================================================
// OFF-CITY RACE TRACK: TOR WYŚCIGOWY „BURSZTYN RING” (NIEMCY)
// Relocated into expanded southern Germany territory south of Berlin & Grünwald,
// connected via DE_TRACK_CONNECTOR_RECT.
// ============================================================================

export const RACE_TRACK_NAME = 'Tor Wyścigowy „Bursztyn Ring” (Niemcy)';
export const RACE_TRACK_SHORT_NAME = '🏁 Tor Wyścigowy (Niemcy)';

const RACE_TRACK_SHIFT_X = -9200 + DE_DX;

export const RACE_TRACK_ZONE_BOUNDS: Rect = {
  x: 3080 + RACE_TRACK_SHIFT_X,
  y: 31860,
  w: 3080,
  h: 5820,
};

// Access road connecting DE_TRACK_CONNECTOR_RECT (y=31800) -> Race Track Paddock
export const RACE_TRACK_ACCESS_ROAD_RECT: Rect = {
  x: 4540 + RACE_TRACK_SHIFT_X,
  y: 31850,
  w: 140,
  h: 520,
};

// Paddock & Pit Lane apron
export const RACE_TRACK_PADDOCK_RECT: Rect = {
  x: 3920 + RACE_TRACK_SHIFT_X,
  y: 32360,
  w: 1360,
  h: 460,
};

// Pit Entry/Exit asphalt apron joining Paddock directly to Start/Finish straight
export const RACE_TRACK_PIT_APRON_RECT: Rect = {
  x: 4100 + RACE_TRACK_SHIFT_X,
  y: 32780,
  w: 1000,
  h: 190,
};

// Paddock Office / Registration / Pit-Stop Service building (north of paddock)
export const RACE_TRACK_OFFICE_RECT: Rect = {
  x: 4020 + RACE_TRACK_SHIFT_X,
  y: 32160,
  w: 460,
  h: 180,
};

// Pit Lane Rental Garages (east of access road, north of paddock)
export const RACE_TRACK_GARAGE_RECT: Rect = {
  x: 4740 + RACE_TRACK_SHIFT_X,
  y: 32160,
  w: 480,
  h: 180,
};

export const RACE_TRACK_PADDOCK_INTERACT_POS: Vec2 = { x: 4250 + RACE_TRACK_SHIFT_X, y: 32395 };
export const RACE_TRACK_PARK_SPOT = { x: 4380 + RACE_TRACK_SHIFT_X, y: 32510, angle: 0 };
export const RACE_TRACK_GRID_START_POS = { x: 4322 + RACE_TRACK_SHIFT_X, y: 32944, angle: 0 };

export const RACE_TRACK_ASPHALT_HALF_W = 84;
export const RACE_TRACK_KERB_HALF_W = 100;
export const RACE_TRACK_GRAVEL_HALF_W = 148;

export const RACE_TRACK_CONTROL_POINTS: Vec2[] = [
  { x: 4600 + RACE_TRACK_SHIFT_X, y: 32960 }, // 0: Start/Finish Straight (eastbound)
  { x: 5420 + RACE_TRACK_SHIFT_X, y: 32980 }, // 1: Braking zone T1
  { x: 5820 + RACE_TRACK_SHIFT_X, y: 33320 }, // 2: T1 Łuk Północny
  { x: 5860 + RACE_TRACK_SHIFT_X, y: 34050 }, // 3: East Sweeper
  { x: 5520 + RACE_TRACK_SHIFT_X, y: 34520 }, // 4: T2 Szykana Leśna (in)
  { x: 5180 + RACE_TRACK_SHIFT_X, y: 34880 }, // 5: T3 Szykana Leśna (out)
  { x: 5780 + RACE_TRACK_SHIFT_X, y: 35500 }, // 6: T4 Patelnia Południowa (Drift Sweeper)
  { x: 5720 + RACE_TRACK_SHIFT_X, y: 36620 }, // 7: SE Corner
  { x: 5080 + RACE_TRACK_SHIFT_X, y: 37220 }, // 8: T5 Nawrót Drift Arena
  { x: 4240 + RACE_TRACK_SHIFT_X, y: 37200 }, // 9: Back Straight (westbound)
  { x: 3540 + RACE_TRACK_SHIFT_X, y: 36820 }, // 10: T7 Szybki Lewy
  { x: 3420 + RACE_TRACK_SHIFT_X, y: 36020 }, // 11: T8 Omega Entry
  { x: 3960 + RACE_TRACK_SHIFT_X, y: 35420 }, // 12: Omega Infield Apex
  { x: 3920 + RACE_TRACK_SHIFT_X, y: 34820 }, // 13: West Link
  { x: 3420 + RACE_TRACK_SHIFT_X, y: 34260 }, // 14: T9 Łuk Zachodni
  { x: 3480 + RACE_TRACK_SHIFT_X, y: 33420 }, // 15: T10 Ostatni Zakręt
  { x: 3920 + RACE_TRACK_SHIFT_X, y: 32980 }, // 16: Exit onto Main Straight
];

export interface RaceTrackSamplePoint {
  x: number;
  y: number;
  angle: number;
  distFromStartPx: number;
  progress: number; // 0..1 around loop
  curvature: number; // abs angular change per distance (higher = tighter corner)
  sectorName: string;
}

function catmullRomPoint(p0: Vec2, p1: Vec2, p2: Vec2, p3: Vec2, t: number): Vec2 {
  const t2 = t * t;
  const t3 = t2 * t;
  return {
    x:
      0.5 *
      (2 * p1.x +
        (-p0.x + p2.x) * t +
        (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 +
        (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3),
    y:
      0.5 *
      (2 * p1.y +
        (-p0.y + p2.y) * t +
        (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 +
        (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3),
  };
}

function sectorLabelForProgress(progress: number): string {
  if (progress < 0.09 || progress >= 0.94) return 'Prosta Start/Meta';
  if (progress < 0.21) return 'Zakręt T1 · Łuk Północny';
  if (progress < 0.36) return 'Szykana T2–T3';
  if (progress < 0.53) return 'Patelnia Drift T4–T5';
  if (progress < 0.68) return 'Nawrót Południowy T6';
  if (progress < 0.82) return 'Sekcja Omega T7–T8';
  return 'Łuk Zachodni T9–T10';
}

export const RACE_TRACK_SAMPLES: RaceTrackSamplePoint[] = (() => {
  const pts: Vec2[] = [];
  const cps = RACE_TRACK_CONTROL_POINTS;
  const n = cps.length;
  const subSteps = 30;
  for (let i = 0; i < n; i++) {
    const p0 = cps[(i - 1 + n) % n];
    const p1 = cps[i];
    const p2 = cps[(i + 1) % n];
    const p3 = cps[(i + 2) % n];
    for (let s = 0; s < subSteps; s++) {
      pts.push(catmullRomPoint(p0, p1, p2, p3, s / subSteps));
    }
  }

  let accDist = 0;
  const dists: number[] = [0];
  for (let i = 1; i < pts.length; i++) {
    accDist += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
    dists.push(accDist);
  }
  const closingLen = Math.hypot(pts[0].x - pts[pts.length - 1].x, pts[0].y - pts[pts.length - 1].y);
  const totalLen = Math.max(1, accDist + closingLen);

  return pts.map((p, idx) => {
    const prev = pts[(idx - 1 + pts.length) % pts.length];
    const next = pts[(idx + 1) % pts.length];
    const a1 = Math.atan2(p.y - prev.y, p.x - prev.x);
    const a2 = Math.atan2(next.y - p.y, next.x - p.x);
    let dAng = a2 - a1;
    while (dAng > Math.PI) dAng -= Math.PI * 2;
    while (dAng < -Math.PI) dAng += Math.PI * 2;
    const progress = dists[idx] / totalLen;
    return {
      x: Math.round(p.x * 10) / 10,
      y: Math.round(p.y * 10) / 10,
      angle: Math.atan2(next.y - prev.y, next.x - prev.x),
      distFromStartPx: dists[idx],
      progress,
      curvature: Math.abs(dAng),
      sectorName: sectorLabelForProgress(progress),
    };
  });
})();

export const RACE_TRACK_TOTAL_LENGTH_PX = (() => {
  const last = RACE_TRACK_SAMPLES[RACE_TRACK_SAMPLES.length - 1];
  const first = RACE_TRACK_SAMPLES[0];
  if (!last || !first) return 10000;
  return last.distFromStartPx + Math.hypot(first.x - last.x, first.y - last.y);
})();

export interface RaceTrackPointEval {
  closestDistPx: number;
  sampleIndex: number;
  progress: number;
  tangentAngle: number;
  signedLateralPx: number;
  surface: 'asphalt' | 'kerb' | 'gravel' | 'paddock' | 'outside';
  curvature: number;
  sectorName: string;
  closestPoint: Vec2;
}

export function isPointInRect(x: number, y: number, r: Rect, pad = 0): boolean {
  return (
    x >= r.x - pad &&
    x <= r.x + r.w + pad &&
    y >= r.y - pad &&
    y <= r.y + r.h + pad
  );
}

export function isPointInRaceTrackZone(x: number, y: number, pad = 0): boolean {
  return isPointInRect(x, y, RACE_TRACK_ZONE_BOUNDS, pad);
}

export function isPointInRaceTrackPaddock(x: number, y: number, pad = 0): boolean {
  return (
    isPointInRect(x, y, RACE_TRACK_PADDOCK_RECT, pad) ||
    isPointInRect(x, y, RACE_TRACK_PIT_APRON_RECT, pad) ||
    isPointInRect(x, y, RACE_TRACK_ACCESS_ROAD_RECT, pad)
  );
}

export function evaluatePointOnRaceTrack(x: number, y: number): RaceTrackPointEval {
  const n = RACE_TRACK_SAMPLES.length;
  let bestSegIdx = 0;
  let bestT = 0;
  let bestX = RACE_TRACK_SAMPLES[0]?.x ?? x;
  let bestY = RACE_TRACK_SAMPLES[0]?.y ?? y;
  let bestDistSq = Infinity;

  for (let i = 0; i < n; i++) {
    const s0 = RACE_TRACK_SAMPLES[i];
    const s1 = RACE_TRACK_SAMPLES[(i + 1) % n];
    const vx = s1.x - s0.x;
    const vy = s1.y - s0.y;
    const lenSq = vx * vx + vy * vy;
    const t = lenSq > 1e-4 ? Math.max(0, Math.min(1, ((x - s0.x) * vx + (y - s0.y) * vy) / lenSq)) : 0;
    const px = s0.x + vx * t;
    const py = s0.y + vy * t;
    const dx = x - px;
    const dy = y - py;
    const d2 = dx * dx + dy * dy;
    if (d2 < bestDistSq) {
      bestDistSq = d2;
      bestSegIdx = i;
      bestT = t;
      bestX = px;
      bestY = py;
    }
  }

  const s0 = RACE_TRACK_SAMPLES[bestSegIdx];
  const s1 = RACE_TRACK_SAMPLES[(bestSegIdx + 1) % n];
  const dist = Math.sqrt(bestDistSq);

  let dAng = s1.angle - s0.angle;
  while (dAng > Math.PI) dAng -= Math.PI * 2;
  while (dAng < -Math.PI) dAng += Math.PI * 2;
  const tangentAngle = s0.angle + dAng * bestT;

  const p1Progress = bestSegIdx === n - 1 ? 1.0 : s1.progress;
  const progress = (s0.progress + (p1Progress - s0.progress) * bestT) % 1;
  const curvature = s0.curvature + (s1.curvature - s0.curvature) * bestT;
  const sectorName = sectorLabelForProgress(progress);

  const nx = -Math.sin(tangentAngle);
  const ny = Math.cos(tangentAngle);
  const signedLateralPx = (x - bestX) * nx + (y - bestY) * ny;

  let surface: RaceTrackPointEval['surface'] = 'outside';
  if (dist <= RACE_TRACK_ASPHALT_HALF_W) {
    surface = 'asphalt';
  } else if (dist <= RACE_TRACK_KERB_HALF_W) {
    surface = 'kerb';
  } else if (isPointInRaceTrackPaddock(x, y, 8)) {
    surface = 'paddock';
  } else if (dist <= RACE_TRACK_GRAVEL_HALF_W) {
    surface = 'gravel';
  }

  return {
    closestDistPx: dist,
    sampleIndex: bestSegIdx,
    progress,
    tangentAngle,
    signedLateralPx,
    surface,
    curvature,
    sectorName,
    closestPoint: { x: bestX, y: bestY },
  };
}

export function isPointOnRaceTrackDrivableSurface(x: number, y: number, extraAllowancePx = 0): boolean {
  if (!isPointInRaceTrackZone(x, y, 40)) return false;
  if (isPointInRaceTrackPaddock(x, y, extraAllowancePx)) return true;
  const ev = evaluatePointOnRaceTrack(x, y);
  return ev.closestDistPx <= RACE_TRACK_GRAVEL_HALF_W + Math.min(8, extraAllowancePx * 0.25);
}

export function sampleRaceTrackAtProgress(progress: number, lateralOffsetPx = 0): {
  x: number;
  y: number;
  angle: number;
  curvature: number;
} {
  const n = RACE_TRACK_SAMPLES.length;
  const norm = ((progress % 1) + 1) % 1;
  const targetDist = norm * RACE_TRACK_TOTAL_LENGTH_PX;

  let lo = 0;
  let hi = n - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (RACE_TRACK_SAMPLES[mid].distFromStartPx <= targetDist) {
      lo = mid;
    } else {
      hi = mid - 1;
    }
  }

  const i0 = lo;
  const i1 = (i0 + 1) % n;
  const s0 = RACE_TRACK_SAMPLES[i0];
  const s1 = RACE_TRACK_SAMPLES[i1];
  const d0 = s0.distFromStartPx;
  const d1 = i0 === n - 1 ? RACE_TRACK_TOTAL_LENGTH_PX : s1.distFromStartPx;
  const segLen = Math.max(0.001, d1 - d0);
  const frac = Math.max(0, Math.min(1, (targetDist - d0) / segLen));

  const cx = s0.x + (s1.x - s0.x) * frac;
  const cy = s0.y + (s1.y - s0.y) * frac;
  let dAng = s1.angle - s0.angle;
  while (dAng > Math.PI) dAng -= Math.PI * 2;
  while (dAng < -Math.PI) dAng += Math.PI * 2;
  const ang = s0.angle + dAng * frac;
  const nx = -Math.sin(ang);
  const ny = Math.cos(ang);
  return {
    x: cx + nx * lateralOffsetPx,
    y: cy + ny * lateralOffsetPx,
    angle: ang,
    curvature: Math.max(s0.curvature, s1.curvature),
  };
}

// ============================================================================
// TRACK LAP PACKAGES, RENTAL FLEET & RACING PARTICIPANTS
// ============================================================================

export interface RaceTrackLapPackageSpec {
  id: 'laps_1' | 'laps_3' | 'laps_5' | 'laps_10' | 'track_day_25';
  laps: number;
  label: string;
  subtitle: string;
  pricePln: number;
  discountBadge?: string;
}

export const RACE_TRACK_LAP_PACKAGES: RaceTrackLapPackageSpec[] = [
  {
    id: 'laps_1',
    laps: 1,
    label: '1 Okrążenie Zapoznawcze',
    subtitle: 'Pojedyncze szybkie kółko pomiarowe lub drift',
    pricePln: 290,
  },
  {
    id: 'laps_3',
    laps: 3,
    label: 'Pakiet 3 Okrążenia',
    subtitle: 'Idealny na krótki wyścig grupowy lub rozgrzewkę',
    pricePln: 790,
    discountBadge: '-9%',
  },
  {
    id: 'laps_5',
    laps: 5,
    label: 'Pakiet 5 Okrążeń',
    subtitle: 'Pełna sesja wyścigowa lub trening driftu',
    pricePln: 1190,
    discountBadge: '-18%',
  },
  {
    id: 'laps_10',
    laps: 10,
    label: 'Pakiet 10 Okrążeń PRO',
    subtitle: 'Długa sesja wyścigowa z zapasem kółek',
    pricePln: 2100,
    discountBadge: '-28%',
  },
  {
    id: 'track_day_25',
    laps: 25,
    label: 'Track Day Pass (25 Okrążeń)',
    subtitle: 'Całodniowy karnet na wielkie ściganie i drift',
    pricePln: 4500,
    discountBadge: '-38%',
  },
];

export const TRACK_INSTRUCTOR_FEE_PER_LAP_PLN = 120;

export interface RaceTrackRentalCarSpec {
  id: string;
  brand: string;
  modelName: string;
  subtitle: string;
  drive: 'RWD' | 'AWD';
  bodyType: 'coupe' | 'hatchback' | 'supercar' | 'sedan';
  hp: number;
  torqueNm: number;
  massKg: number;
  topSpeedKmh: number;
  paintHex: string;
  paintName: string;
  feePerLapPln: number;
  baseValuePln: number;
  driftReady: boolean;
}

export const RACE_TRACK_RENTAL_CARS: RaceTrackRentalCarSpec[] = [
  {
    id: 'track_bmw_m3_drift',
    brand: 'BMW',
    modelName: 'M3 E46 Drift Spec',
    subtitle: 'Lekki tylnonapędowy driftowóz z hydraulicznym ręcznym i szperą',
    drive: 'RWD',
    bodyType: 'coupe',
    hp: 380,
    torqueNm: 430,
    massKg: 1360,
    topSpeedKmh: 268,
    paintHex: '#2563eb',
    paintName: 'Estoril Track Blue',
    feePerLapPln: 240,
    baseValuePln: 220000,
    driftReady: true,
  },
  {
    id: 'track_audi_rs3',
    brand: 'Audi',
    modelName: 'RS 3 Track Edition',
    subtitle: '5-cylindrowe turbo z trybem RS Torque Splitter do driftu',
    drive: 'AWD',
    bodyType: 'hatchback',
    hp: 400,
    torqueNm: 500,
    massKg: 1570,
    topSpeedKmh: 290,
    paintHex: '#84cc16',
    paintName: 'Kyalami Green',
    feePerLapPln: 290,
    baseValuePln: 335000,
    driftReady: true,
  },
  {
    id: 'track_amg_a45s',
    brand: 'Mercedes-AMG',
    modelName: 'A 45 S 4MATIC+ Track',
    subtitle: 'Hot-hatch z fabrycznym trybem Drift Mode i klatką Clubsport',
    drive: 'AWD',
    bodyType: 'hatchback',
    hp: 421,
    torqueNm: 500,
    massKg: 1550,
    topSpeedKmh: 278,
    paintHex: '#f59e0b',
    paintName: 'Sun Yellow',
    feePerLapPln: 310,
    baseValuePln: 350000,
    driftReady: true,
  },
  {
    id: 'track_porsche_gt3',
    brand: 'Porsche',
    modelName: '911 GT3 (992) Clubsport',
    subtitle: 'Wolnossący bokser 9000 obr./min i ogromny docisk aero na zakrętach',
    drive: 'RWD',
    bodyType: 'coupe',
    hp: 510,
    torqueNm: 470,
    massKg: 1435,
    topSpeedKmh: 318,
    paintHex: '#ef4444',
    paintName: 'Guards Red',
    feePerLapPln: 520,
    baseValuePln: 990000,
    driftReady: true,
  },
  {
    id: 'track_ferrari_pista',
    brand: 'Ferrari',
    modelName: '488 Pista Challenge',
    subtitle: 'Torowe V8 BiTurbo 720 KM — ekstremalne tempo i drapieżny tył',
    drive: 'RWD',
    bodyType: 'supercar',
    hp: 720,
    torqueNm: 770,
    massKg: 1385,
    topSpeedKmh: 340,
    paintHex: '#dc2626',
    paintName: 'Rosso Corsa',
    feePerLapPln: 890,
    baseValuePln: 1750000,
    driftReady: true,
  },
];

export function buildEphemeralTrackRentalCar(spec: RaceTrackRentalCarSpec): OwnedCar {
  return {
    id: `track_rental_${spec.id}`,
    config: {
      brand: spec.brand,
      modelId: spec.id,
      modelName: `${spec.modelName} [TOR]`,
      bodyType: spec.bodyType,
      trimLevel: 3,
      trimName: 'Track Spec',
      engineId: `${spec.id}_eng`,
      engineLabel: `${spec.hp} KM · ${spec.drive}`,
      drive: spec.drive,
      hp: spec.hp,
      baseStockHp: spec.hp,
      torqueNm: spec.torqueNm,
      massKg: spec.massKg,
      topSpeedKmh: spec.topSpeedKmh,
      redlineRpm: spec.id === 'track_porsche_gt3' ? 9000 : 7500,
      paintId: 'track_paint',
      paintName: spec.paintName,
      paintHex: spec.paintHex,
      paintMetalness: 0.4,
      paintRoughness: 0.25,
      wheelId: 'track_wheel',
      wheelSizeInch: 19,
      wheelHex: '#0f172a',
      wheelStyle: 'motorsport',
      blackPack: true,
      caliperId: 'caliper_red',
      caliperHex: '#ef4444',
      interiorId: 'alcantara',
      interiorHex: '#0f172a',
      interiorAccentHex: '#f59e0b',
      interiorMaterial: 'alcantara',
      spoilerStyle: 'gt_wing',
      exhaustStyle: 'titanium_quad',
      isLowered: true,
      aeroBodyKit: true,
    },
    year: 2025,
    mileageKm: 4200,
    purchasePrice: spec.baseValuePln,
    currentValue: spec.baseValuePln,
    monthlyUpkeep: 0,
    acquiredDate: '2025-01-01',
    source: 'showroom',
    scenery: 'street',
    plateNumber: 'TOR PRO',
    fuelType: 'Benzyna',
    gearbox: 'Automatyczna PDK/DCT',
    technicalCondition: 'Idealny',
    visualCondition: 'Idealny',
    fuelPct: 100,
    fuelQuality: 'premium',
    techPct: 100,
    tireHealthPct: 100,
    ocPolicyActive: false,
    acPolicyActive: false,
    isRental: true,
    isTrackRentalCar: true,
    hasTrackUninsuredDamage: true,
    awdDisconnected: spec.drive === 'AWD',
  };
}

export interface RaceTrackAiRacer {
  id: string;
  driverName: string;
  carLabel: string;
  paintHex: string;
  hp: number;
  topSpeedKmh: number;
  skillMult: number;
  x: number;
  y: number;
  angle: number;
  speedPx: number;
  progress: number; // 0..1 along current lap
  lapsCompleted: number;
  crossedStart: boolean;
  maxProgressInLap: number;
  laneOffsetPx: number; // lateral offset from center line (-46 .. +46)
  finished: boolean;
  finishSec: number | null;
}

export function computeRaceTrackScore(
  lapsCompleted: number,
  progress: number,
  crossedStart: boolean
): number {
  if (!crossedStart && lapsCompleted === 0 && progress > 0.5) {
    return progress - 1;
  }
  return lapsCompleted + progress;
}

const TRACK_AI_ROSTER: Array<{
  id: string;
  driverName: string;
  carLabel: string;
  paintHex: string;
  hp: number;
  topSpeedKmh: number;
  skillMult: number;
  laneOffsetPx: number;
}> = [
  {
    id: 'ai_tomek',
    driverName: 'Tomek „Apex”',
    carLabel: 'Porsche 911 GT3 RS',
    paintHex: '#f97316',
    hp: 525,
    topSpeedKmh: 296,
    skillMult: 0.96,
    laneOffsetPx: -26,
  },
  {
    id: 'ai_kuba',
    driverName: 'Kuba M4',
    carLabel: 'BMW M4 Competition',
    paintHex: '#eab308',
    hp: 510,
    topSpeedKmh: 290,
    skillMult: 0.91,
    laneOffsetPx: 26,
  },
  {
    id: 'ai_marta',
    driverName: 'Marta Drift',
    carLabel: 'Nissan GT-R Nismo',
    paintHex: '#e11d48',
    hp: 600,
    topSpeedKmh: 305,
    skillMult: 0.88,
    laneOffsetPx: -26,
  },
  {
    id: 'ai_marek',
    driverName: 'Marek AMG',
    carLabel: 'Mercedes-AMG GT R',
    paintHex: '#10b981',
    hp: 585,
    topSpeedKmh: 302,
    skillMult: 0.84,
    laneOffsetPx: 26,
  },
];

export function spawnRaceTrackAiRacers(count = 4, targetPacingHp = 420): RaceTrackAiRacer[] {
  const chosen = TRACK_AI_ROSTER.slice(0, Math.max(1, Math.min(TRACK_AI_ROSTER.length, count)));
  // Gentle balance scale so races stay fun & competitive whether player drives 150 HP or 700 HP
  const perfScale = Math.max(0.68, Math.min(1.08, 0.72 + Math.min(700, targetPacingHp) / 1450));
  return chosen.map((r, idx) => {
    const gridBackPx = 56 + idx * 58;
    const startProg = ((1 - gridBackPx / RACE_TRACK_TOTAL_LENGTH_PX) % 1 + 1) % 1;
    const pose = sampleRaceTrackAtProgress(startProg, r.laneOffsetPx);
    return {
      id: r.id,
      driverName: r.driverName,
      carLabel: r.carLabel,
      paintHex: r.paintHex,
      hp: r.hp,
      topSpeedKmh: Math.round(r.topSpeedKmh * perfScale),
      skillMult: r.skillMult,
      x: pose.x,
      y: pose.y,
      angle: pose.angle,
      speedPx: 0,
      progress: startProg,
      lapsCompleted: 0,
      crossedStart: false,
      maxProgressInLap: 0,
      laneOffsetPx: r.laneOffsetPx,
      finished: false,
      finishSec: null,
    };
  });
}

export function getInstructorLiveTip(evalPt: RaceTrackPointEval, speedKmh: number, driftActive: boolean): {
  title: string;
  tone: 'info' | 'brake' | 'drift' | 'apex';
} {
  if (evalPt.surface === 'gravel') {
    return {
      title: '⚠️ Żwir! Odpuść lekko gaz i wróć płynnie na asfalt (bez szarpania kierownicą)!',
      tone: 'brake',
    };
  }
  const lookAheadProg = (evalPt.progress + 0.032) % 1;
  const ahead = sampleRaceTrackAtProgress(lookAheadProg);
  if (ahead.curvature > 0.14 && speedKmh > 115) {
    return {
      title: `🛑 Hamowanie przed ${evalPt.sectorName}! Zredukuj prędkość przed wejściem w zakręt!`,
      tone: 'brake',
    };
  }
  if (evalPt.curvature > 0.11 || driftActive) {
    return {
      title: driftActive
        ? '💨 Świetny poślizg! Kontruj kierownicą i dawkuj gaz płynnie do wyjścia!'
        : '🔥 Zacieśnij do wewnętrznej tarki (Apex), potem otwieraj gaz na wyjściu!',
      tone: driftActive ? 'drift' : 'apex',
    };
  }
  if (evalPt.sectorName === 'Prosta Start/Meta') {
    return {
      title: '🚀 Prosta Start/Meta — pełny gaz! Wykorzystaj całą szerokość toru.',
      tone: 'info',
    };
  }
  return {
    title: `🏁 Instruktor: Utrzymuj linię wyścigową (${evalPt.sectorName})`,
    tone: 'info',
  };
}

export function getOrCreateRaceTrackState(save: SaveGame): NonNullable<SaveGame['raceTrack']> {
  const existing = save.raceTrack;
  return {
    lapsRemaining: existing?.lapsRemaining ?? 0,
    totalLapsCompleted: existing?.totalLapsCompleted ?? 0,
    bestLapSec: existing?.bestLapSec ?? null,
    bestDriftComboPts: existing?.bestDriftComboPts ?? 0,
    totalDriftPoints: existing?.totalDriftPoints ?? 0,
    totalRacesEntered: existing?.totalRacesEntered ?? 0,
    totalRacesWon: existing?.totalRacesWon ?? 0,
    totalUninsuredRepairPaidPln: existing?.totalUninsuredRepairPaidPln ?? 0,
    disclaimerAccepted: existing?.disclaimerAccepted ?? false,
    activeRental: existing?.activeRental ?? null,
  };
}

export function calculateTrackDamageBillPln(
  carValuePln: number,
  techLossPct: number,
  isRental: boolean
): number {
  const baseScale = Math.max(120000, carValuePln || 180000);
  const raw = Math.round((techLossPct * Math.min(2200, Math.max(180, baseScale * 0.00055))) / 50) * 50;
  return Math.max(isRental ? 450 : 350, raw);
}
