import { Rect, Vec2 } from './worldRegionData';

export type RailwayStationId =
  | 'station_gryfow'
  | 'station_zakopane'
  | 'station_nowe_miasto'
  | 'station_miasto_centrum'
  | 'station_torun'
  | 'station_katowice'
  | 'station_gdansk'
  | 'station_ustka';

export type RailwayOperator = 'PKP Intercity' | 'POLREGIO' | 'PKP Cargo';

export type TrainVisualStyle = 'pendolino' | 'intercity_tlk' | 'polregio' | 'cargo';

export interface RailwayStationSpec {
  id: RailwayStationId;
  code: string;
  name: string;
  shortName: string;
  city: string;
  region: string;
  platformNumber: number;
  buildingRect: Rect;
  platformRect: Rect;
  accessRoadRect: Rect;
  doorSide: 'north' | 'south';
  walkPoint: Vec2;
  platformPoint: Vec2;
  curbPoint: Vec2;
  carParkSpot: { x: number; y: number; angle: number };
  trackStopPoint: Vec2;
  trackDistancePx: number;
  trackHeadingAngle: number;
  platformSide: 'north' | 'south';
}

export interface RailwayTrainSpec {
  id: string;
  number: string;
  name: string;
  operator: RailwayOperator;
  style: TrainVisualStyle;
  isPassenger: boolean;
  cycleMinutes: number; // Full loop time in in-game minutes
  phaseOffsetMinutes: number; // Schedule phase offset
  dwellMinutes: number; // Stop duration at each station (in-game minutes)
  carCount: number; // Including locomotive / lead car
  carLength: number;
  carWidth: number;
  carGap: number;
  maxSpeedKmh: number;
  ticketMultiplier: number;
  primaryHex: string;
  secondaryHex: string;
  accentHex: string;
}

export interface LiveTrainCarPose {
  index: number;
  x: number;
  y: number;
  angle: number;
  length: number;
  width: number;
  isLead: boolean;
  isTail: boolean;
  wagonKind: 'loco' | 'passenger' | 'dining' | 'coal' | 'container' | 'tank';
}

export interface LiveTrainSnapshot {
  spec: RailwayTrainSpec;
  distancePx: number;
  x: number;
  y: number;
  angle: number;
  speedKmh: number;
  status: 'at_station' | 'arriving' | 'departing' | 'cruising';
  doorsOpen: boolean;
  currentStation: RailwayStationSpec | null;
  nextStation: RailwayStationSpec;
  etaMinutes: number;
  dwellRemainingMinutes: number;
  cars: LiveTrainCarPose[];
}

export interface StationTimetableRow {
  id: string;
  trainId: string;
  trainNumber: string;
  trainName: string;
  operator: RailwayOperator;
  style: TrainVisualStyle;
  isPassenger: boolean;
  arrivalMinutesOfDay: number;
  departureMinutesOfDay: number;
  arrivalTimeStr: string;
  departureTimeStr: string;
  etaMinutes: number;
  status: 'NA PERONIE' | 'WJAZD' | 'PLANOWY' | 'PRZEJAZD';
  platformNumber: number;
  nextStopLabel: string;
  routeSummary: string;
}

export interface RailTicketQuote {
  fromStation: RailwayStationSpec;
  toStation: RailwayStationSpec;
  distanceKm: number;
  stopsCount: number;
  durationMinutes: number;
  pricePln: number;
  trainClass: 'REG' | 'IC';
  nextDepartureStr: string;
  estimatedArrivalStr: string;
  waitMinutes: number;
  trainId: string;
  trainNumber: string;
  trainName: string;
}

export interface RailwayLevelCrossingSpec {
  id: string;
  x: number;
  y: number;
  trackAxis: 'ew' | 'ns';
  roadLabel: string;
  roadWidth: number;
}

// ============================================================================
// CLOSED-LOOP POLAND GRAND RAILWAY TRACK (ZERO SELF-INTERSECTIONS)
// Covers all 45×45 km: Mountains -> Metropolia -> Midlands -> Baltic Coast
// ============================================================================
export const RAILWAY_LOOP_WAYPOINTS: Vec2[] = [
  { x: 6360, y: 5640 },   // 0: NW Mountains (Gryfów-Zdrój West)
  { x: 40900, y: 5640 },  // 1: NE Mountains (Zakopane-Podhale East)
  { x: 40900, y: 8620 },  // 2: East Metropolia North Turn
  { x: 9160, y: 8620 },   // 3: West Metropolia North Turn (passes Nowe Miasto & Miasto Centrum)
  { x: 9160, y: 24180 },  // 4: Stary Toruń North Turn
  { x: 40900, y: 24180 }, // 5: Katowice-Południe East Turn
  { x: 40900, y: 38120 }, // 6: Baltic Coast East Turn (runs cleanly east of Czarny Bór Prison)
  { x: 6360, y: 38120 },  // 7: Baltic Coast West Turn (passes Gdańsk-Port & Ustka-Morska)
];

interface TrackSegment {
  from: Vec2;
  to: Vec2;
  length: number;
  startDist: number;
  angle: number;
  dx: number;
  dy: number;
}

const TRACK_SEGMENTS: TrackSegment[] = (() => {
  const segs: TrackSegment[] = [];
  let acc = 0;
  for (let i = 0; i < RAILWAY_LOOP_WAYPOINTS.length; i++) {
    const from = RAILWAY_LOOP_WAYPOINTS[i];
    const to = RAILWAY_LOOP_WAYPOINTS[(i + 1) % RAILWAY_LOOP_WAYPOINTS.length];
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const length = Math.hypot(dx, dy);
    segs.push({
      from,
      to,
      length,
      startDist: acc,
      angle: Math.atan2(dy, dx),
      dx: dx / (length || 1),
      dy: dy / (length || 1),
    });
    acc += length;
  }
  return segs;
})();

export const RAILWAY_TOTAL_TRACK_LENGTH_PX = TRACK_SEGMENTS.reduce(
  (sum, s) => sum + s.length,
  0
);

export function normalizeTrackDistance(distPx: number): number {
  const len = RAILWAY_TOTAL_TRACK_LENGTH_PX;
  return ((distPx % len) + len) % len;
}

export function sampleRailwayTrackPose(distPx: number): { x: number; y: number; angle: number } {
  const d = normalizeTrackDistance(distPx);
  for (const seg of TRACK_SEGMENTS) {
    if (d >= seg.startDist && d <= seg.startDist + seg.length) {
      const t = d - seg.startDist;
      return {
        x: seg.from.x + seg.dx * t,
        y: seg.from.y + seg.dy * t,
        angle: seg.angle,
      };
    }
  }
  const first = TRACK_SEGMENTS[0];
  return { x: first.from.x, y: first.from.y, angle: first.angle };
}

function findDistanceAlongTrack(targetX: number, targetY: number): {
  distPx: number;
  angle: number;
} {
  let bestDist = 0;
  let bestAngle = 0;
  let bestErr = Infinity;
  for (const seg of TRACK_SEGMENTS) {
    const vx = targetX - seg.from.x;
    const vy = targetY - seg.from.y;
    const proj = Math.max(0, Math.min(seg.length, vx * seg.dx + vy * seg.dy));
    const px = seg.from.x + seg.dx * proj;
    const py = seg.from.y + seg.dy * proj;
    const err = Math.hypot(targetX - px, targetY - py);
    if (err < bestErr) {
      bestErr = err;
      bestDist = seg.startDist + proj;
      bestAngle = seg.angle;
    }
  }
  return { distPx: bestDist, angle: bestAngle };
}

// ============================================================================
// 8 ENTERABLE RAILWAY STATIONS (DWORCE KOLEJOWE PKP)
// Ordered clockwise along the track loop!
// ============================================================================
function makeStation(spec: {
  id: RailwayStationId;
  code: string;
  name: string;
  shortName: string;
  city: string;
  region: string;
  platformNumber: number;
  buildingRect: Rect;
  platformRect: Rect;
  accessRoadRect: Rect;
  doorSide: 'north' | 'south';
  trackStopPoint: Vec2;
  platformSide: 'north' | 'south';
}): RailwayStationSpec {
  const projected = findDistanceAlongTrack(spec.trackStopPoint.x, spec.trackStopPoint.y);
  const doorX = spec.buildingRect.x + spec.buildingRect.w / 2;
  const walkY =
    spec.doorSide === 'south'
      ? spec.buildingRect.y + spec.buildingRect.h + 24
      : spec.buildingRect.y - 24;
  const curbY =
    spec.doorSide === 'south'
      ? spec.buildingRect.y + spec.buildingRect.h + 44
      : spec.buildingRect.y - 44;

  const platformY = spec.platformRect.y + spec.platformRect.h / 2;

  return {
    ...spec,
    walkPoint: { x: doorX, y: walkY },
    platformPoint: { x: doorX, y: platformY },
    curbPoint: { x: doorX, y: curbY },
    carParkSpot: {
      x: doorX - 88,
      y: curbY,
      angle: spec.doorSide === 'south' ? -Math.PI / 2 : Math.PI / 2,
    },
    trackDistancePx: projected.distPx,
    trackHeadingAngle: projected.angle,
  };
}

export const RAILWAY_STATIONS: RailwayStationSpec[] = [
  makeStation({
    id: 'station_gryfow',
    code: 'GRY',
    name: 'Dworzec Sudecki PKP „Gryfów-Zdrój” (Karkonosze · DW-721)',
    shortName: '🚆 Dworzec PKP Gryfów-Zdrój',
    city: 'Gryfów-Zdrój',
    region: 'Karkonosze (Północny Zachód)',
    platformNumber: 1,
    buildingRect: { x: 7420, y: 5360, w: 420, h: 214 },
    platformRect: { x: 7340, y: 5574, w: 580, h: 40 },
    accessRoadRect: { x: 7570, y: 5300, w: 120, h: 72 },
    doorSide: 'north',
    trackStopPoint: { x: 7630, y: 5640 },
    platformSide: 'north',
  }),
  makeStation({
    id: 'station_zakopane',
    code: 'ZAK',
    name: 'Dworzec Górski PKP „Zakopane-Podhale” (Tatry · DW-721)',
    shortName: '🚆 Dworzec PKP Zakopane-Podhale',
    city: 'Zakopane-Podhale',
    region: 'Tatry Wschodnie (Północny Wschód)',
    platformNumber: 1,
    buildingRect: { x: 35620, y: 5360, w: 420, h: 214 },
    platformRect: { x: 35540, y: 5574, w: 580, h: 40 },
    accessRoadRect: { x: 35770, y: 5300, w: 120, h: 72 },
    doorSide: 'north',
    trackStopPoint: { x: 35830, y: 5640 },
    platformSide: 'north',
  }),
  makeStation({
    id: 'station_nowe_miasto',
    code: 'NMB',
    name: 'Dworzec Wschodni PKP „Nowe Miasto Bursztynowe”',
    shortName: '🚆 Dworzec PKP Nowe Miasto',
    city: 'Nowe Miasto Bursztynowe',
    region: 'Metropolia Wschód',
    platformNumber: 2,
    buildingRect: { x: 32300, y: 8686, w: 440, h: 214 },
    platformRect: { x: 32220, y: 8646, w: 600, h: 40 },
    accessRoadRect: { x: 32460, y: 8900, w: 120, h: 492 },
    doorSide: 'south',
    trackStopPoint: { x: 32520, y: 8620 },
    platformSide: 'south',
  }),
  makeStation({
    id: 'station_miasto_centrum',
    code: 'MCG',
    name: 'Dworzec Główny PKP „Miasto Centrum” (Aleja Salonów)',
    shortName: '🚆 Dworzec Główny Miasto Centrum',
    city: 'Miasto Centrum',
    region: 'Metropolia Centrum',
    platformNumber: 1,
    buildingRect: { x: 12900, y: 8686, w: 440, h: 214 },
    platformRect: { x: 12820, y: 8646, w: 600, h: 40 },
    accessRoadRect: { x: 13060, y: 8900, w: 120, h: 492 },
    doorSide: 'south',
    trackStopPoint: { x: 13120, y: 8620 },
    platformSide: 'south',
  }),
  makeStation({
    id: 'station_torun',
    code: 'TOR',
    name: 'Dworzec Główny PKP „Stary Toruń” (DK-15)',
    shortName: '🚆 Dworzec PKP Stary Toruń',
    city: 'Stary Toruń',
    region: 'Kujawy / Centrum Zachód',
    platformNumber: 1,
    buildingRect: { x: 10180, y: 24246, w: 420, h: 214 },
    platformRect: { x: 10100, y: 24206, w: 580, h: 40 },
    accessRoadRect: { x: 10330, y: 24460, w: 120, h: 1290 },
    doorSide: 'south',
    trackStopPoint: { x: 10390, y: 24180 },
    platformSide: 'south',
  }),
  makeStation({
    id: 'station_katowice',
    code: 'KAT',
    name: 'Dworzec Główny PKP „Katowice-Południe”',
    shortName: '🚆 Dworzec PKP Katowice-Południe',
    city: 'Katowice-Południe',
    region: 'Śląsk / Centrum Wschód',
    platformNumber: 2,
    buildingRect: { x: 35000, y: 24246, w: 440, h: 214 },
    platformRect: { x: 34920, y: 24206, w: 600, h: 40 },
    accessRoadRect: { x: 35160, y: 24455, w: 120, h: 65 },
    doorSide: 'south',
    trackStopPoint: { x: 35220, y: 24180 },
    platformSide: 'south',
  }),
  makeStation({
    id: 'station_gdansk',
    code: 'GDA',
    name: 'Dworzec Morski PKP „Gdańsk-Port” (Bałtyk · DW-214)',
    shortName: '🚆 Dworzec PKP Gdańsk-Port',
    city: 'Gdańsk-Port',
    region: 'Wybrzeże Bałtyckie',
    platformNumber: 1,
    buildingRect: { x: 21420, y: 38186, w: 440, h: 214 },
    platformRect: { x: 21340, y: 38146, w: 600, h: 40 },
    accessRoadRect: { x: 21580, y: 38395, w: 120, h: 60 },
    doorSide: 'south',
    trackStopPoint: { x: 21640, y: 38120 },
    platformSide: 'south',
  }),
  makeStation({
    id: 'station_ustka',
    code: 'UST',
    name: 'Dworzec Nadmorski PKP „Ustka-Morska” (Bałtyk · DW-214)',
    shortName: '🚆 Dworzec PKP Ustka-Morska',
    city: 'Ustka-Morska',
    region: 'Wybrzeże Zachodnie',
    platformNumber: 1,
    buildingRect: { x: 8220, y: 38186, w: 420, h: 214 },
    platformRect: { x: 8140, y: 38146, w: 580, h: 40 },
    accessRoadRect: { x: 8370, y: 38395, w: 120, h: 60 },
    doorSide: 'south',
    trackStopPoint: { x: 8430, y: 38120 },
    platformSide: 'south',
  }),
].sort((a, b) => a.trackDistancePx - b.trackDistancePx);

export function getRailwayStationById(id: string): RailwayStationSpec | undefined {
  return RAILWAY_STATIONS.find((s) => s.id === id);
}

// ============================================================================
// LEVEL CROSSINGS (PRZEJAZDY KOLEJOWE Z ROGATKAMI I SYGNALIZATORAMI)
// ============================================================================
export const RAILWAY_LEVEL_CROSSINGS: RailwayLevelCrossingSpec[] = [
  // Track y = 5640 crossings
  { id: 'xing_s11_n', x: 6840, y: 5640, trackAxis: 'ew', roadLabel: 'S11', roadWidth: 240 },
  { id: 'xing_s7_n', x: 16100, y: 5640, trackAxis: 'ew', roadLabel: 'S7', roadWidth: 280 },
  { id: 'xing_a1_n', x: 22500, y: 5640, trackAxis: 'ew', roadLabel: 'A1', roadWidth: 320 },
  { id: 'xing_s17_n', x: 36500, y: 5640, trackAxis: 'ew', roadLabel: 'S17', roadWidth: 240 },
  // Track y = 8620 crossings
  { id: 'xing_s7_mc', x: 16100, y: 8620, trackAxis: 'ew', roadLabel: 'S7', roadWidth: 280 },
  { id: 'xing_a1_mc', x: 22500, y: 8620, trackAxis: 'ew', roadLabel: 'A1', roadWidth: 320 },
  { id: 'xing_s17_mc', x: 36500, y: 8620, trackAxis: 'ew', roadLabel: 'S17', roadWidth: 240 },
  // Track x = 9160 crossings
  { id: 'xing_a2_w', x: 9160, y: 12580, trackAxis: 'ns', roadLabel: 'A2', roadWidth: 320 },
  // Track x = 6360 crossings
  { id: 'xing_a2_fw', x: 6360, y: 12580, trackAxis: 'ns', roadLabel: 'A2', roadWidth: 320 },
  { id: 'xing_dk15_fw', x: 6360, y: 25800, trackAxis: 'ns', roadLabel: 'DK15', roadWidth: 120 },
  { id: 'xing_dw400_fw', x: 6360, y: 31800, trackAxis: 'ns', roadLabel: 'DW400', roadWidth: 120 },
  // Track y = 24180 crossings
  { id: 'xing_dw305_m', x: 14200, y: 24180, trackAxis: 'ew', roadLabel: 'DW305', roadWidth: 120 },
  { id: 'xing_a1_m', x: 22500, y: 24180, trackAxis: 'ew', roadLabel: 'A1', roadWidth: 320 },
  { id: 'xing_s17_m', x: 36500, y: 24180, trackAxis: 'ew', roadLabel: 'S17', roadWidth: 240 },
  // Track x = 40900 crossings
  { id: 'xing_dk15_e', x: 40900, y: 25800, trackAxis: 'ns', roadLabel: 'DK15', roadWidth: 120 },
  { id: 'xing_dw400_e', x: 40900, y: 31800, trackAxis: 'ns', roadLabel: 'DW400', roadWidth: 120 },
  // Track y = 38120 crossings
  { id: 'xing_s11_s', x: 6840, y: 38120, trackAxis: 'ew', roadLabel: 'S11', roadWidth: 240 },
  { id: 'xing_dw305_s', x: 14200, y: 38120, trackAxis: 'ew', roadLabel: 'DW305', roadWidth: 120 },
  { id: 'xing_a1_s', x: 22500, y: 38120, trackAxis: 'ew', roadLabel: 'A1', roadWidth: 320 },
  { id: 'xing_s17_s', x: 36500, y: 38120, trackAxis: 'ew', roadLabel: 'S17', roadWidth: 240 },
];

// ============================================================================
// 4 SCHEDULED TRAINS RUNNING SIMULTANEOUSLY AROUND THE ENTIRE MAP
// 3 Passenger Trains (180-min loop, phased 60 min apart -> train every hour!)
// 1 PKP Cargo Freight Train (150-min continuous loop)
// ============================================================================
export const RAILWAY_TRAINS: RailwayTrainSpec[] = [
  {
    id: 'train_ic_101',
    number: 'EIP 101',
    name: 'Pendolino „Bursztyn Express”',
    operator: 'PKP Intercity',
    style: 'pendolino',
    isPassenger: true,
    cycleMinutes: 180,
    phaseOffsetMinutes: 0,
    dwellMinutes: 4,
    carCount: 5,
    carLength: 108,
    carWidth: 34,
    carGap: 6,
    maxSpeedKmh: 200,
    ticketMultiplier: 1.45,
    primaryHex: '#f8fafc',
    secondaryHex: '#0f2d69',
    accentHex: '#ef4444',
  },
  {
    id: 'train_tlk_204',
    number: 'IC 204',
    name: 'Intercity „Tatry–Bałtyk”',
    operator: 'PKP Intercity',
    style: 'intercity_tlk',
    isPassenger: true,
    cycleMinutes: 180,
    phaseOffsetMinutes: 60,
    dwellMinutes: 4,
    carCount: 5,
    carLength: 104,
    carWidth: 34,
    carGap: 6,
    maxSpeedKmh: 160,
    ticketMultiplier: 1.25,
    primaryHex: '#1d4ed8',
    secondaryHex: '#e2e8f0',
    accentHex: '#f97316',
  },
  {
    id: 'train_reg_307',
    number: 'REG 307',
    name: 'Polregio „Pętla Polski”',
    operator: 'POLREGIO',
    style: 'polregio',
    isPassenger: true,
    cycleMinutes: 180,
    phaseOffsetMinutes: 120,
    dwellMinutes: 4,
    carCount: 4,
    carLength: 98,
    carWidth: 34,
    carGap: 5,
    maxSpeedKmh: 130,
    ticketMultiplier: 1.0,
    primaryHex: '#dc2626',
    secondaryHex: '#f1f5f9',
    accentHex: '#f59e0b',
  },
  {
    id: 'train_cargo_809',
    number: 'CARGO 809',
    name: 'PKP Cargo „Węgiel & Kontenery”',
    operator: 'PKP Cargo',
    style: 'cargo',
    isPassenger: false,
    cycleMinutes: 150,
    phaseOffsetMinutes: 30,
    dwellMinutes: 0,
    carCount: 7,
    carLength: 96,
    carWidth: 34,
    carGap: 7,
    maxSpeedKmh: 100,
    ticketMultiplier: 1.0,
    primaryHex: '#0369a1',
    secondaryHex: '#334155',
    accentHex: '#84cc16',
  },
];

interface TrainStopTiming {
  station: RailwayStationSpec;
  arrivalCycleMin: number;
  departureCycleMin: number;
}

/**
 * Computes exact per-cycle arrival & departure times for each station for a given train.
 * Total cycle = sum(travel legs) + sum(station dwells).
 */
function buildTrainCycleSchedule(train: RailwayTrainSpec): TrainStopTiming[] {
  const n = RAILWAY_STATIONS.length;
  const totalDwell = train.isPassenger ? n * train.dwellMinutes : 0;
  const totalTravelMin = Math.max(20, train.cycleMinutes - totalDwell);
  const timings: TrainStopTiming[] = [];

  let cursorMin = 0;
  for (let i = 0; i < n; i++) {
    const st = RAILWAY_STATIONS[i];
    const prevSt = RAILWAY_STATIONS[(i - 1 + n) % n];
    const legDist =
      i === 0
        ? st.trackDistancePx
        : st.trackDistancePx - prevSt.trackDistancePx;

    if (i === 0) {
      cursorMin = (legDist / RAILWAY_TOTAL_TRACK_LENGTH_PX) * totalTravelMin;
    } else {
      cursorMin += (legDist / RAILWAY_TOTAL_TRACK_LENGTH_PX) * totalTravelMin;
    }

    const arrivalCycleMin = cursorMin;
    const departureCycleMin = arrivalCycleMin + (train.isPassenger ? train.dwellMinutes : 0);
    timings.push({
      station: st,
      arrivalCycleMin,
      departureCycleMin,
    });
    cursorMin = departureCycleMin;
  }
  return timings;
}

const TRAIN_CYCLE_SCHEDULES: Record<string, TrainStopTiming[]> = Object.fromEntries(
  RAILWAY_TRAINS.map((t) => [t.id, buildTrainCycleSchedule(t)])
);

export function formatClockMinutes(totalMinutes: number): string {
  const norm = ((Math.floor(totalMinutes) % 1440) + 1440) % 1440;
  const h = Math.floor(norm / 60);
  const m = norm % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

/**
 * Smooth ease-in-out curve for realistic train acceleration & braking into/out of stations.
 */
function smoothLegProgress(u: number): number {
  const clamped = Math.max(0, Math.min(1, u));
  // Gentle ramp at start (first 8%) and end (last 8%) while cruising linearly in the middle
  const edge = 0.08;
  if (clamped < edge) {
    const t = clamped / edge;
    return edge * (0.5 * t * t) / (1 - edge);
  }
  if (clamped > 1 - edge) {
    const t = (1 - clamped) / edge;
    return 1 - (edge * (0.5 * t * t)) / (1 - edge);
  }
  const linearSpan = 1 - 2 * edge;
  const midProgress = (clamped - edge) / linearSpan;
  const edgeArea = (edge * 0.5) / (1 - edge);
  return edgeArea + midProgress * (1 - 2 * edgeArea);
}

/**
 * Computes the exact live position, coupled cars, speed, and station status of a train
 * synchronized deterministically to the in-game clock (`currentTimeMinutes` + optional fractional minute).
 */
export function computeTrainLiveSnapshot(
  train: RailwayTrainSpec,
  currentTimeMinutes: number,
  subMinuteFraction = 0
): LiveTrainSnapshot {
  const exactClock = currentTimeMinutes + Math.max(0, Math.min(0.999, subMinuteFraction));
  const cycleLen = train.cycleMinutes;
  const cycleTime = (((exactClock - train.phaseOffsetMinutes) % cycleLen) + cycleLen) % cycleLen;
  const schedule = TRAIN_CYCLE_SCHEDULES[train.id];
  const n = schedule.length;

  let distancePx = 0;
  let status: LiveTrainSnapshot['status'] = 'cruising';
  let currentStation: RailwayStationSpec | null = null;
  let nextStation: RailwayStationSpec = schedule[0].station;
  let etaMinutes = 0;
  let dwellRemainingMinutes = 0;
  let speedKmh = train.maxSpeedKmh;

  // 1. Check if train is currently dwelling at a station
  let matched = false;
  if (train.isPassenger) {
    for (let i = 0; i < n; i++) {
      const stop = schedule[i];
      if (cycleTime >= stop.arrivalCycleMin && cycleTime < stop.departureCycleMin) {
        distancePx = stop.station.trackDistancePx;
        status = 'at_station';
        currentStation = stop.station;
        nextStation = schedule[(i + 1) % n].station;
        dwellRemainingMinutes = Math.max(0, stop.departureCycleMin - cycleTime);
        const nextStop = schedule[(i + 1) % n];
        etaMinutes =
          nextStop.arrivalCycleMin >= cycleTime
            ? nextStop.arrivalCycleMin - cycleTime
            : nextStop.arrivalCycleMin + cycleLen - cycleTime;
        speedKmh = 0;
        matched = true;
        break;
      }
    }
  }

  // 2. Otherwise interpolate smoothly between previous departure and next arrival
  if (!matched) {
    let prevIdx = n - 1;
    let nextIdx = 0;

    for (let i = 0; i < n; i++) {
      const dep = schedule[i].departureCycleMin;
      const nextArr =
        i + 1 < n
          ? schedule[i + 1].arrivalCycleMin
          : schedule[0].arrivalCycleMin + cycleLen;

      const tCheck =
        i + 1 < n
          ? cycleTime
          : cycleTime < schedule[0].arrivalCycleMin
            ? cycleTime + cycleLen
            : cycleTime;

      if (tCheck >= dep && tCheck <= nextArr) {
        prevIdx = i;
        nextIdx = (i + 1) % n;
        const legDur = Math.max(0.001, nextArr - dep);
        const rawU = (tCheck - dep) / legDur;
        const easedU = train.isPassenger ? smoothLegProgress(rawU) : rawU;

        const prevDist = schedule[prevIdx].station.trackDistancePx;
        const nextDistRaw = schedule[nextIdx].station.trackDistancePx;
        const legDist =
          nextDistRaw >= prevDist
            ? nextDistRaw - prevDist
            : nextDistRaw + RAILWAY_TOTAL_TRACK_LENGTH_PX - prevDist;

        distancePx = normalizeTrackDistance(prevDist + legDist * easedU);
        nextStation = schedule[nextIdx].station;
        etaMinutes = Math.max(0, nextArr - tCheck);

        if (train.isPassenger && rawU < 0.08) {
          status = 'departing';
          speedKmh = Math.round(train.maxSpeedKmh * (rawU / 0.08));
        } else if (train.isPassenger && rawU > 0.92) {
          status = 'arriving';
          speedKmh = Math.round(train.maxSpeedKmh * ((1 - rawU) / 0.08));
        } else {
          status = 'cruising';
          speedKmh = train.maxSpeedKmh;
        }
        matched = true;
        break;
      }
    }

    if (!matched) {
      // Fallback linear position
      const frac = cycleTime / cycleLen;
      distancePx = normalizeTrackDistance(frac * RAILWAY_TOTAL_TRACK_LENGTH_PX);
      nextStation = schedule[0].station;
      etaMinutes = Math.max(0, schedule[0].arrivalCycleMin - cycleTime);
    }
  }

  const headPose = sampleRailwayTrackPose(distancePx);

  // Build coupled cars trailing cleanly along the track polyline!
  const cars: LiveTrainCarPose[] = [];
  const stepDist = train.carLength + train.carGap;
  for (let i = 0; i < train.carCount; i++) {
    const carDist = normalizeTrackDistance(distancePx - i * stepDist);
    const pose = sampleRailwayTrackPose(carDist);
    let wagonKind: LiveTrainCarPose['wagonKind'] = 'passenger';
    if (i === 0) {
      wagonKind = 'loco';
    } else if (!train.isPassenger) {
      wagonKind = i % 3 === 1 ? 'container' : i % 3 === 2 ? 'coal' : 'tank';
    } else if (train.style === 'pendolino' && i === 2) {
      wagonKind = 'dining';
    } else if (train.style === 'intercity_tlk' && i === 2) {
      wagonKind = 'dining';
    }

    cars.push({
      index: i,
      x: pose.x,
      y: pose.y,
      angle: pose.angle,
      length: train.carLength,
      width: train.carWidth,
      isLead: i === 0,
      isTail: i === train.carCount - 1,
      wagonKind,
    });
  }

  return {
    spec: train,
    distancePx,
    x: headPose.x,
    y: headPose.y,
    angle: headPose.angle,
    speedKmh,
    status,
    doorsOpen: status === 'at_station',
    currentStation,
    nextStation,
    etaMinutes,
    dwellRemainingMinutes,
    cars,
  };
}

export function getAllLiveTrainSnapshots(
  currentTimeMinutes: number,
  subMinuteFraction = 0
): LiveTrainSnapshot[] {
  return RAILWAY_TRAINS.map((train) =>
    computeTrainLiveSnapshot(train, currentTimeMinutes, subMinuteFraction)
  );
}

/**
 * Generates the official electronic Station Arrival & Departure Timetable (Tablica Przyjazdów i Odjazdów)
 * for any station, sorted chronologically from the current in-game time.
 */
export function getStationTimetable(
  stationId: RailwayStationId,
  currentTimeMinutes: number,
  maxRows = 12
): StationTimetableRow[] {
  const stationIdx = RAILWAY_STATIONS.findIndex((s) => s.id === stationId);
  if (stationIdx < 0) return [];
  const station = RAILWAY_STATIONS[stationIdx];
  const nextStation = RAILWAY_STATIONS[(stationIdx + 1) % RAILWAY_STATIONS.length];
  const afterNextStation = RAILWAY_STATIONS[(stationIdx + 2) % RAILWAY_STATIONS.length];

  const rows: StationTimetableRow[] = [];
  const normNow = ((Math.floor(currentTimeMinutes) % 1440) + 1440) % 1440;

  for (const train of RAILWAY_TRAINS) {
    const schedule = TRAIN_CYCLE_SCHEDULES[train.id];
    const stop = schedule[stationIdx];
    const cycleLen = train.cycleMinutes;

    // Generate upcoming occurrences over the next 12 hours
    const cyclesPerHorizon = Math.ceil(720 / cycleLen) + 1;
    const currentCycleIndex = Math.floor((normNow - train.phaseOffsetMinutes) / cycleLen);

    for (let c = currentCycleIndex - 1; c <= currentCycleIndex + cyclesPerHorizon; c++) {
      const arrAbs = c * cycleLen + train.phaseOffsetMinutes + stop.arrivalCycleMin;
      const depAbs = c * cycleLen + train.phaseOffsetMinutes + stop.departureCycleMin;

      // Include if currently at platform OR arriving in the future (within next 12 hours)
      if (depAbs < normNow - 0.1) continue;
      const eta = Math.max(0, Math.round(arrAbs - normNow));
      if (eta > 720) continue;

      let status: StationTimetableRow['status'] = 'PLANOWY';
      if (!train.isPassenger) {
        status = eta <= 2 ? 'PRZEJAZD' : 'PRZEJAZD';
      } else if (normNow >= arrAbs && normNow < depAbs) {
        status = 'NA PERONIE';
      } else if (eta <= 3) {
        status = 'WJAZD';
      }

      rows.push({
        id: `${train.id}_${c}_${stationId}`,
        trainId: train.id,
        trainNumber: train.number,
        trainName: train.name,
        operator: train.operator,
        style: train.style,
        isPassenger: train.isPassenger,
        arrivalMinutesOfDay: ((Math.round(arrAbs) % 1440) + 1440) % 1440,
        departureMinutesOfDay: ((Math.round(depAbs) % 1440) + 1440) % 1440,
        arrivalTimeStr: formatClockMinutes(Math.round(arrAbs)),
        departureTimeStr: formatClockMinutes(Math.round(depAbs)),
        etaMinutes: status === 'NA PERONIE' ? 0 : eta,
        status,
        platformNumber: station.platformNumber,
        nextStopLabel: nextStation.city,
        routeSummary: `przez ${nextStation.city} → ${afterNextStation.city}`,
      });
    }
  }

  rows.sort((a, b) => {
    if (a.status === 'NA PERONIE' && b.status !== 'NA PERONIE') return -1;
    if (b.status === 'NA PERONIE' && a.status !== 'NA PERONIE') return 1;
    return a.etaMinutes - b.etaMinutes;
  });

  return rows.slice(0, maxRows);
}

/**
 * Quotes a rail ticket between any two stations along the clockwise Poland railway loop,
 * synchronized with the next real scheduled departure from `fromStationId`.
 */
export function computeRailTicketQuote(
  fromStationId: RailwayStationId,
  toStationId: RailwayStationId,
  currentTimeMinutes: number,
  trainClass: 'REG' | 'IC' = 'IC'
): RailTicketQuote | null {
  const fromIdx = RAILWAY_STATIONS.findIndex((s) => s.id === fromStationId);
  const toIdx = RAILWAY_STATIONS.findIndex((s) => s.id === toStationId);
  if (fromIdx < 0 || toIdx < 0 || fromIdx === toIdx) return null;

  const fromStation = RAILWAY_STATIONS[fromIdx];
  const toStation = RAILWAY_STATIONS[toIdx];

  const stopsCount = (toIdx - fromIdx + RAILWAY_STATIONS.length) % RAILWAY_STATIONS.length;
  const distPx =
    toStation.trackDistancePx >= fromStation.trackDistancePx
      ? toStation.trackDistancePx - fromStation.trackDistancePx
      : toStation.trackDistancePx + RAILWAY_TOTAL_TRACK_LENGTH_PX - fromStation.trackDistancePx;

  const distanceKm = Math.max(12, Math.round(distPx / 260));

  // Match next scheduled passenger train from this station
  const timetable = getStationTimetable(fromStationId, currentTimeMinutes, 12).filter(
    (r) => r.isPassenger && (trainClass === 'IC' ? r.operator === 'PKP Intercity' : r.operator === 'POLREGIO')
  );
  const chosen = timetable[0] ?? getStationTimetable(fromStationId, currentTimeMinutes, 8).find((r) => r.isPassenger);

  // Exact scheduled travel time between the two stations on the 180-min loop
  const totalTravelTime = Math.max(12, Math.round((distPx / RAILWAY_TOTAL_TRACK_LENGTH_PX) * 148) + stopsCount * 4);
  const durationMinutes = trainClass === 'IC' ? Math.max(10, Math.round(totalTravelTime * 0.85)) : totalTravelTime;

  const basePrice = Math.round(11 + distanceKm * (trainClass === 'IC' ? 0.34 : 0.21));
  const pricePln = Math.max(12, Math.min(119, basePrice));

  const waitMinutes = chosen ? chosen.etaMinutes : 5;
  const departureMin = currentTimeMinutes + waitMinutes;
  const arrivalMin = departureMin + durationMinutes;

  return {
    fromStation,
    toStation,
    distanceKm,
    stopsCount,
    durationMinutes,
    pricePln,
    trainClass,
    nextDepartureStr: chosen ? chosen.departureTimeStr : formatClockMinutes(departureMin),
    estimatedArrivalStr: formatClockMinutes(arrivalMin),
    waitMinutes,
    trainId: chosen
      ? chosen.trainId
      : trainClass === 'IC'
        ? 'train_ic_101'
        : 'train_reg_307',
    trainNumber: chosen ? chosen.trainNumber : trainClass === 'IC' ? 'EIP 101' : 'REG 307',
    trainName: chosen ? chosen.trainName : trainClass === 'IC' ? 'Pendolino „Bursztyn Express”' : 'Polregio „Pętla Polski”',
  };
}

/**
 * Returns the integer minute offset >= 0 that lands a given passenger train cleanly
 * at the requested station's platform (`status === 'at_station'`) for immediate live boarding.
 */
export function computeTrainPlatformArrivalWaitMinutes(
  trainId: string,
  stationId: RailwayStationId,
  currentTimeMinutes: number
): number {
  const train = RAILWAY_TRAINS.find((t) => t.id === trainId && t.isPassenger);
  if (!train) return 0;
  const stationIdx = RAILWAY_STATIONS.findIndex((s) => s.id === stationId);
  if (stationIdx < 0) return 0;

  const snapNow = computeTrainLiveSnapshot(train, currentTimeMinutes, 0);
  if (
    snapNow.status === 'at_station' &&
    snapNow.currentStation?.id === stationId &&
    snapNow.dwellRemainingMinutes >= 0.4
  ) {
    return 0;
  }

  const schedule = TRAIN_CYCLE_SCHEDULES[train.id];
  const stop = schedule[stationIdx];
  const normNow = ((Math.floor(currentTimeMinutes) % 1440) + 1440) % 1440;
  const cycleLen = train.cycleMinutes;
  const baseCycle = Math.floor((normNow - train.phaseOffsetMinutes) / cycleLen);

  for (let c = baseCycle - 1; c <= baseCycle + 3; c++) {
    const arrAbs = c * cycleLen + train.phaseOffsetMinutes + stop.arrivalCycleMin;
    const depAbs = c * cycleLen + train.phaseOffsetMinutes + stop.departureCycleMin;
    // Land cleanly ~1 min after arrival so doors are wide open
    const targetAbs = Math.ceil(arrAbs + 0.6);
    if (targetAbs >= normNow && targetAbs < depAbs - 0.5) {
      return Math.max(0, targetAbs - normNow);
    }
  }
  return 0;
}

export function getNearestRailwayStation(
  x: number,
  y: number,
  maxDistance = 420
): RailwayStationSpec | null {
  let best: RailwayStationSpec | null = null;
  let bestD = maxDistance;
  for (const st of RAILWAY_STATIONS) {
    const cx = st.buildingRect.x + st.buildingRect.w / 2;
    const cy = st.buildingRect.y + st.buildingRect.h / 2;
    const d = Math.hypot(x - cx, y - cy);
    if (d < bestD) {
      bestD = d;
      best = st;
    }
  }
  return best;
}

export function isTrainApproachingCrossing(
  crossing: RailwayLevelCrossingSpec,
  trains: LiveTrainSnapshot[],
  warningRadiusPx = 680
): boolean {
  for (const t of trains) {
    for (const car of t.cars) {
      if (Math.hypot(car.x - crossing.x, car.y - crossing.y) <= warningRadiusPx) {
        return true;
      }
    }
  }
  return false;
}
