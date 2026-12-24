import {
  A1_X_LEFT,
  A1_X_RIGHT,
  A2_FULL_Y_BOTTOM,
  A2_FULL_Y_TOP,
  COAST_DW214_CENTER_Y,
  DE_DX,
  DK11_CENTER_X,
  DK15_CENTER_Y,
  DK28_CENTER_Y,
  DK58_CENTER_X,
  DW305_CENTER_X,
  DW400_CENTER_Y,
  DW721_CENTER_Y,
  MAIN_REGION_X_MAX,
  MAIN_REGION_X_MIN,
  MC_DX,
  MC_DY,
  NORTH_DY,
  PX_PER_KM,
  Rect,
  S11_X_LEFT,
  S11_X_RIGHT,
  S17_X_LEFT,
  S17_X_RIGHT,
  SK_DX,
  SK_DY,
  Vec2,
  WORLD_RIVERS,
} from './worldRegionData';

export type BusStopCountry = 'PL' | 'DE' | 'SK';
export type IntercityBusOperator = 'PKS' | 'FLIXBUS';
export type IntercityBusStopKind = 'terminal' | 'layby';

export interface IntercityBusStopSpec {
  id: string;
  stopNumber: number;
  code: string;
  kind: IntercityBusStopKind;
  country: BusStopCountry;
  name: string;
  shortName: string;
  cityOrRoute: string;
  roadCode: string;
  kmMarker: number;
  platformCount: number;
  buildingRect?: Rect;
  bayRect: Rect;
  shelterPos: Vec2;
  walkPoint: Vec2;
  busStopPoint: Vec2;
  busAngle: number;
  baySide: 'north' | 'south' | 'east' | 'west';
  domesticBusAvailable: boolean;
  flixbusAvailable: boolean;
}

export interface IntercityTimetableRow {
  id: string;
  lineCode: string;
  operator: IntercityBusOperator;
  carrierName: string;
  destinationStop: IntercityBusStopSpec;
  departureMinutesOfDay: number;
  departureTimeStr: string;
  arrivalTimeStr: string;
  waitMinutes: number;
  durationMinutes: number;
  distanceKm: number;
  pricePln: number;
  isDriverTicketAvailable: boolean;
  isInternational: boolean;
  status: 'NA STANOWISKU' | 'PODJEŻDŻA' | 'PLANOWY';
  platformNumber: number;
}

export interface IntercityTicketQuote {
  operator: IntercityBusOperator;
  fromStop: IntercityBusStopSpec;
  toStop: IntercityBusStopSpec;
  distanceKm: number;
  pksBasePricePln: number;
  pricePln: number;
  carCostEstimatePln: number;
  savingsVsCarPln: number;
  waitMinutes: number;
  durationMinutes: number;
  departureTimeStr: string;
  arrivalTimeStr: string;
  lineCode: string;
  carrierName: string;
  isDomesticOnly: boolean;
  isAllowed: boolean;
  blockedReason?: string;
}

export interface LiveIntercityCoach {
  id: string;
  operator: IntercityBusOperator;
  lineCode: string;
  destinationLabel: string;
  fromStopId: string;
  toStopId: string;
  pickupStopNumber: number;
  x: number;
  y: number;
  angle: number;
  startX: number;
  startY: number;
  stopX: number;
  stopY: number;
  exitX: number;
  exitY: number;
  phase: 'approaching' | 'boarding' | 'departing';
  progress: number;
  doorsOpen: boolean;
  blinkerSide: 'left' | 'right' | 'hazard' | null;
}

export interface ActiveFlixBusOrder {
  id: string;
  pickupStopId: string;
  pickupStopNumber: number;
  pickupStopName: string;
  destinationStopId: string;
  destinationStopName: string;
  paymentMethod: 'cash' | 'bank';
  paidOnBooking: boolean;
  pricePln: number;
  waitMinutes: number;
  durationMinutes: number;
  distanceKm: number;
  carCostEstimatePln: number;
  orderedAtTotalMin: number;
  readyAtTotalMin: number;
}

export function formatBusClockMinutes(mins: number): string {
  const m = ((Math.floor(mins) % 1440) + 1440) % 1440;
  const hh = String(Math.floor(m / 60)).padStart(2, '0');
  const mm = String(m % 60).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function getCountryFlagEmoji(country: BusStopCountry): string {
  if (country === 'DE') return '🇩🇪';
  if (country === 'SK') return '🇸🇰';
  return '🇵🇱';
}

export function getCountryLabelPl(country: BusStopCountry): string {
  if (country === 'DE') return 'Niemcy';
  if (country === 'SK') return 'Słowacja';
  return 'Polska';
}

// ============================================================================
// 7 POLISH CITY BUS TERMINALS + 2 INTERNATIONAL FLIXBUS TERMINALS
// ============================================================================
const RAW_TERMINALS: Omit<IntercityBusStopSpec, 'stopNumber'>[] = [
  {
    id: 'bus_term_warszawa',
    code: 'WAW-PKS',
    kind: 'terminal',
    country: 'PL',
    name: 'Dworzec Autobusowy Warszawa Centralna PKS',
    shortName: 'Dworzec PKS Warszawa',
    cityOrRoute: 'Warszawa',
    roadCode: 'Bulwar Południowy',
    kmMarker: 0,
    platformCount: 8,
    buildingRect: { x: MC_DX + 1890, y: MC_DY + 1258, w: 350, h: 195 },
    bayRect: { x: MC_DX + 1915, y: MC_DY + 1180, w: 300, h: 36 },
    shelterPos: { x: MC_DX + 2065, y: MC_DY + 1232 },
    walkPoint: { x: MC_DX + 2065, y: MC_DY + 1235 },
    busStopPoint: { x: MC_DX + 2065, y: MC_DY + 1168 },
    busAngle: 0,
    baySide: 'south',
    domesticBusAvailable: true,
    flixbusAvailable: true,
  },
  {
    id: 'bus_term_nowe_miasto',
    code: 'NMB-PKS',
    kind: 'terminal',
    country: 'PL',
    name: 'Dworzec Autobusowy Nowe Miasto Bursztynowe',
    shortName: 'Dworzec Nowe Miasto',
    cityOrRoute: 'Nowe Miasto',
    roadCode: 'Aleja Bursztynowa',
    kmMarker: 71,
    platformCount: 5,
    buildingRect: { x: MC_DX + 21020, y: MC_DY + 705, w: 430, h: 200 },
    bayRect: { x: MC_DX + 21080, y: MC_DY + 566, w: 310, h: 36 },
    shelterPos: { x: MC_DX + 21235, y: MC_DY + 644 },
    walkPoint: { x: MC_DX + 21235, y: MC_DY + 650 },
    busStopPoint: { x: MC_DX + 21235, y: MC_DY + 550 },
    busAngle: 0,
    baySide: 'south',
    domesticBusAvailable: true,
    flixbusAvailable: true,
  },
  {
    id: 'bus_term_zachodnie',
    code: 'TOR-PKS',
    kind: 'terminal',
    country: 'PL',
    name: 'Dworzec Autobusowy Miasto Zachodnie (Toruń)',
    shortName: 'Dworzec Miasto Zachodnie',
    cityOrRoute: 'Miasto Zachodnie',
    roadCode: 'S11 / DK-15',
    kmMarker: 51,
    platformCount: 5,
    buildingRect: { x: 16920, y: 17280, w: 380, h: 190 },
    bayRect: { x: 16970, y: 17232, w: 280, h: 36 },
    shelterPos: { x: 17110, y: 17254 },
    walkPoint: { x: 17110, y: 17260 },
    busStopPoint: { x: 17110, y: 17202 },
    busAngle: 0,
    baySide: 'south',
    domesticBusAvailable: true,
    flixbusAvailable: true,
  },
  {
    id: 'bus_term_wschodnie',
    code: 'KAT-PKS',
    kind: 'terminal',
    country: 'PL',
    name: 'Dworzec Autobusowy Miasto Wschodnie (Katowice)',
    shortName: 'Dworzec Miasto Wschodnie',
    cityOrRoute: 'Miasto Wschodnie',
    roadCode: 'S17 / DK-15',
    kmMarker: 92,
    platformCount: 6,
    buildingRect: { x: 57620, y: 16945, w: 380, h: 190 },
    bayRect: { x: 57670, y: 16900, w: 280, h: 36 },
    shelterPos: { x: 57810, y: 16922 },
    walkPoint: { x: 57810, y: 16928 },
    busStopPoint: { x: 57810, y: 16870 },
    busAngle: 0,
    baySide: 'south',
    domesticBusAvailable: true,
    flixbusAvailable: true,
  },
  {
    id: 'bus_term_gorskie',
    code: 'GRY-PKS',
    kind: 'terminal',
    country: 'PL',
    name: 'Dworzec Autobusowy Miasto Górskie (Gryfów)',
    shortName: 'Dworzec Miasto Górskie',
    cityOrRoute: 'Miasto Górskie',
    roadCode: 'S8 / DW-721',
    kmMarker: 74,
    platformCount: 4,
    buildingRect: { x: 18120, y: 38075, w: 380, h: 190 },
    bayRect: { x: 18170, y: 38020, w: 280, h: 36 },
    shelterPos: { x: 18310, y: 38044 },
    walkPoint: { x: 18310, y: 38050 },
    busStopPoint: { x: 18310, y: 37990 },
    busAngle: 0,
    baySide: 'south',
    domesticBusAvailable: true,
    flixbusAvailable: true,
  },
  {
    id: 'bus_term_tatry',
    code: 'ZAK-PKS',
    kind: 'terminal',
    country: 'PL',
    name: 'Dworzec Autobusowy Podnóże Tatr (Zakopane)',
    shortName: 'Dworzec Zakopane PKS',
    cityOrRoute: 'Zakopane / Tatry',
    roadCode: 'S17 / DW-721',
    kmMarker: 108,
    platformCount: 5,
    buildingRect: { x: 55620, y: 38075, w: 380, h: 190 },
    bayRect: { x: 55670, y: 38020, w: 280, h: 36 },
    shelterPos: { x: 55810, y: 38044 },
    walkPoint: { x: 55810, y: 38050 },
    busStopPoint: { x: 55810, y: 37990 },
    busAngle: 0,
    baySide: 'south',
    domesticBusAvailable: true,
    flixbusAvailable: true,
  },
  {
    id: 'bus_term_polnocne',
    code: 'BAL-PKS',
    kind: 'terminal',
    country: 'PL',
    name: 'Dworzec Autobusowy Miasto Północne (Bałtyk)',
    shortName: 'Dworzec Miasto Północne',
    cityOrRoute: 'Miasto Północne (Bałtyk)',
    roadCode: 'DW-214',
    kmMarker: 350,
    platformCount: 5,
    buildingRect: { x: 39060, y: 6255 + NORTH_DY, w: 380, h: 190 },
    bayRect: { x: 39110, y: 6200 + NORTH_DY, w: 280, h: 36 },
    shelterPos: { x: 39250, y: 6226 + NORTH_DY },
    walkPoint: { x: 39250, y: 6232 + NORTH_DY },
    busStopPoint: { x: 39250, y: 6168 + NORTH_DY },
    busAngle: 0,
    baySide: 'south',
    domesticBusAvailable: true,
    flixbusAvailable: true,
  },
];

const FOREIGN_TERMINALS: Omit<IntercityBusStopSpec, 'stopNumber'>[] = [
  {
    id: 'bus_term_berlin_de',
    code: 'BER-ZOB',
    kind: 'terminal',
    country: 'DE',
    name: 'Berlin ZOB (Dworzec Autobusowy · Niemcy)',
    shortName: 'Berlin ZOB (FlixBus)',
    cityOrRoute: 'Berlin (Niemcy)',
    roadCode: 'Autobahn A2 / Unter den Linden',
    kmMarker: 850,
    platformCount: 10,
    buildingRect: { x: -3780 + DE_DX, y: 23555, w: 380, h: 190 },
    bayRect: { x: -3730 + DE_DX, y: 23500, w: 280, h: 36 },
    shelterPos: { x: -3590 + DE_DX, y: 23526 },
    walkPoint: { x: -3590 + DE_DX, y: 23532 },
    busStopPoint: { x: -3590 + DE_DX, y: 23468 },
    busAngle: 0,
    baySide: 'south',
    domesticBusAvailable: false,
    flixbusAvailable: true,
  },
  {
    id: 'bus_term_bratyslawa_sk',
    code: 'BTS-NIVY',
    kind: 'terminal',
    country: 'SK',
    name: 'Bratysława Mlynské Nivy (Dworzec · Słowacja)',
    shortName: 'Bratysława Nivy (FlixBus)',
    cityOrRoute: 'Bratysława (Słowacja)',
    roadCode: 'D1 / Dunajské nábrežie',
    kmMarker: 205,
    platformCount: 8,
    buildingRect: { x: 80220 + SK_DX, y: 23555 + SK_DY, w: 380, h: 190 },
    bayRect: { x: 80270 + SK_DX, y: 23500 + SK_DY, w: 280, h: 36 },
    shelterPos: { x: 80410 + SK_DX, y: 23526 + SK_DY },
    walkPoint: { x: 80410 + SK_DX, y: 23532 + SK_DY },
    busStopPoint: { x: 80410 + SK_DX, y: 23468 + SK_DY },
    busAngle: 0,
    baySide: 'south',
    domesticBusAvailable: false,
    flixbusAvailable: true,
  },
];

// ============================================================================
// PROCEDURAL POLISH LAYBY BUS STOPS (ZATOCZKI CO 2–15 KM W POLSCE POZA MIASTEM)
// ============================================================================
interface CorridorSpec {
  id: string;
  roadCode: string;
  regionHint: string;
  axis: 'ew' | 'ns';
  coord: number; // fixed y (for ew) or fixed x (for ns)
  roadEdgeOffset: number; // offset from coord to outer edge where bay attaches
  minPos: number;
  maxPos: number;
  stepKmPattern: number[]; // varied between 2.2 km and 14.5 km!
  avoidZones: Array<[number, number]>;
}

const MAJOR_NS_CROSSINGS_X: Array<[number, number]> = [
  [DK11_CENTER_X - 420, DK11_CENTER_X + 420],
  [S11_X_LEFT - 420, S11_X_RIGHT + 420],
  [DW305_CENTER_X - 420, DW305_CENTER_X + 420],
  [MC_DX - 500, MC_DX + 6950], // Warszawa city & S7
  [MC_DX + 11500, MC_DX + 12100], // DK-92
  [MC_DX + 15800, MC_DX + 16500], // DK-50
  [S17_X_LEFT - 420, S17_X_RIGHT + 420],
  [A1_X_LEFT - 450, A1_X_RIGHT + 450],
  [MC_DX + 19500, MC_DX + 25800], // Nowe Miasto
  [DK58_CENTER_X - 420, DK58_CENTER_X + 420],
];

const MAJOR_EW_CROSSINGS_Y: Array<[number, number]> = [
  [COAST_DW214_CENTER_Y - 520, COAST_DW214_CENTER_Y + 520],
  [DK15_CENTER_Y - 420, DK15_CENTER_Y + 420],
  [MC_DY - 450, MC_DY + 2550], // Warszawa & S8 E-W
  [A2_FULL_Y_TOP - 450, A2_FULL_Y_BOTTOM + 450],
  [24940 - 420, 24940 + 420], // S8 West horiz
  [DW400_CENTER_Y - 420, DW400_CENTER_Y + 420],
  [DW721_CENTER_Y - 420, DW721_CENTER_Y + 420],
  [DK28_CENTER_Y - 420, DK28_CENTER_Y + 420],
];

function isOverlappingAnyZone(pos: number, zones: Array<[number, number]>): boolean {
  for (let i = 0; i < zones.length; i++) {
    if (pos >= zones[i][0] && pos <= zones[i][1]) return true;
  }
  return false;
}

function isNearWorldRiver(x: number, y: number): boolean {
  for (const r of WORLD_RIVERS) {
    if (
      x >= r.rect.x - 240 &&
      x <= r.rect.x + r.rect.w + 240 &&
      y >= r.rect.y - 240 &&
      y <= r.rect.y + r.rect.h + 240
    ) {
      return true;
    }
  }
  return false;
}

const LAYBY_CORRIDORS: CorridorSpec[] = [
  // East-West Polish Corridors
  {
    id: 'a2',
    roadCode: 'A2',
    regionHint: 'Autostrada A2',
    axis: 'ew',
    coord: 22080,
    roadEdgeOffset: 162, // sits south of A2_FULL_Y_BOTTOM (22240)
    minPos: MAIN_REGION_X_MIN + 1400,
    maxPos: MAIN_REGION_X_MAX - 1600,
    stepKmPattern: [11.5, 4.2, 13.8, 7.6, 12.4, 3.5, 14.1, 9.2],
    avoidZones: [
      ...MAJOR_NS_CROSSINGS_X,
      [MC_DX + 7600, MC_DX + 9700], // West Toll & MOP
      [MC_DX + 13800, MC_DX + 15100], // Auto Centrum
      [MC_DX + 17200, MC_DX + 19200], // East Toll & MOP
    ],
  },
  {
    id: 'dk15',
    roadCode: 'DK-15',
    regionHint: 'Trasa DK-15',
    axis: 'ew',
    coord: DK15_CENTER_Y,
    roadEdgeOffset: 62,
    minPos: 12000,
    maxPos: 62400,
    stepKmPattern: [8.4, 3.1, 12.2, 6.4, 14.0, 2.8, 10.6],
    avoidZones: [
      ...MAJOR_NS_CROSSINGS_X,
      [14100, 18150], // Miasto Zachodnie
      [46200, 48200], // Wieś Leśna core
      [53700, 59200], // Miasto Wschodnie
    ],
  },
  {
    id: 'dw400',
    roadCode: 'DW-400',
    regionHint: 'Droga DW-400',
    axis: 'ew',
    coord: DW400_CENTER_Y,
    roadEdgeOffset: 62,
    minPos: 12000,
    maxPos: 62400,
    stepKmPattern: [9.5, 4.8, 13.5, 3.2, 11.4, 7.0, 14.2],
    avoidZones: [
      ...MAJOR_NS_CROSSINGS_X,
      [40500, 42600], // Wieś Dolna
      [59000, 60400], // Czarny Bór Prison gatehouse access
    ],
  },
  {
    id: 'dw721',
    roadCode: 'DW-721',
    regionHint: 'Podgórze DW-721',
    axis: 'ew',
    coord: DW721_CENTER_Y,
    roadEdgeOffset: 62,
    minPos: 12000,
    maxPos: 62400,
    stepKmPattern: [6.8, 12.5, 3.4, 14.0, 5.2, 10.8],
    avoidZones: [
      ...MAJOR_NS_CROSSINGS_X,
      [16000, 20750], // Miasto Górskie
      [32700, 35300], // Podgórzyn
      [54500, 58500], // Zakopane
    ],
  },
  {
    id: 'dk28',
    roadCode: 'DK-28',
    regionHint: 'Przełęcz DK-28',
    axis: 'ew',
    coord: DK28_CENTER_Y,
    roadEdgeOffset: 62,
    minPos: 12200,
    maxPos: 62400,
    stepKmPattern: [10.2, 4.5, 13.6, 8.2, 2.9, 14.3],
    avoidZones: [
      ...MAJOR_NS_CROSSINGS_X,
      [13650, 14900], // West Tunnel
      [58850, 60100], // East Tunnel
    ],
  },
  {
    id: 'dw214',
    roadCode: 'DW-214',
    regionHint: 'Wybrzeże DW-214',
    axis: 'ew',
    coord: COAST_DW214_CENTER_Y,
    roadEdgeOffset: 82,
    minPos: 12200,
    maxPos: 62400,
    stepKmPattern: [7.5, 3.6, 12.8, 5.4, 13.9, 9.1],
    avoidZones: [
      ...MAJOR_NS_CROSSINGS_X,
      [35000, 42700], // Ustka + Miasto Północne + Gdańsk
      [56400, 57700], // Hel buildings
    ],
  },
  // North-South Polish Corridors (connecting mountains -> heartland -> Baltic coast)
  {
    id: 's7',
    roadCode: 'S7',
    regionHint: 'Ekspresówka S7',
    axis: 'ns',
    coord: MC_DX + 6600, // 34600
    roadEdgeOffset: 142,
    minPos: 6200,
    maxPos: 39800,
    stepKmPattern: [4.2, 11.8, 6.5, 13.4, 2.9, 9.6],
    avoidZones: MAJOR_EW_CROSSINGS_Y,
  },
  {
    id: 'a1',
    roadCode: 'A1',
    regionHint: 'Autostrada A1',
    axis: 'ns',
    coord: 41000,
    roadEdgeOffset: 162,
    minPos: 6200,
    maxPos: 39800,
    stepKmPattern: [12.0, 5.1, 14.2, 3.8, 10.6],
    avoidZones: [
      ...MAJOR_EW_CROSSINGS_Y,
      [12000, 12600], // MOP North
      [27600, 28200], // MOP South
    ],
  },
  {
    id: 's11',
    roadCode: 'S11',
    regionHint: 'Trasa S11',
    axis: 'ns',
    coord: 15800,
    roadEdgeOffset: 122,
    minPos: COAST_DW214_CENTER_Y + 1200,
    maxPos: 39800,
    stepKmPattern: [14.4, 13.6, 12.8, 14.0, 11.2, 4.4, 9.5, 13.2],
    avoidZones: [
      ...MAJOR_EW_CROSSINGS_Y,
      [13900, 17400], // Miasto Zachodnie
      [35000, 38400], // Miasto Górskie
    ],
  },
  {
    id: 's17',
    roadCode: 'S17',
    regionHint: 'Trasa S17',
    axis: 'ns',
    coord: 56200,
    roadEdgeOffset: 122,
    minPos: COAST_DW214_CENTER_Y + 1200,
    maxPos: 39800,
    stepKmPattern: [14.1, 13.2, 14.5, 12.5, 8.6, 3.8, 11.9],
    avoidZones: [
      ...MAJOR_EW_CROSSINGS_Y,
      [13800, 17100], // Miasto Wschodnie
      [37300, 38400], // Zakopane
    ],
  },
  {
    id: 'dk11',
    roadCode: 'DK-11',
    regionHint: 'Krajowa DK-11',
    axis: 'ns',
    coord: DK11_CENTER_X,
    roadEdgeOffset: 62,
    minPos: 6500,
    maxPos: 39800,
    stepKmPattern: [6.4, 12.2, 3.5, 13.8, 8.0],
    avoidZones: MAJOR_EW_CROSSINGS_Y,
  },
  {
    id: 'dw305',
    roadCode: 'DW-305',
    regionHint: 'Trasa DW-305',
    axis: 'ns',
    coord: DW305_CENTER_X,
    roadEdgeOffset: 62,
    minPos: 6500,
    maxPos: 39800,
    stepKmPattern: [5.5, 10.4, 2.7, 13.1, 7.2],
    avoidZones: MAJOR_EW_CROSSINGS_Y,
  },
  {
    id: 'dk58',
    roadCode: 'DK-58',
    regionHint: 'Krajowa DK-58',
    axis: 'ns',
    coord: DK58_CENTER_X,
    roadEdgeOffset: 62,
    minPos: 6500,
    maxPos: 39800,
    stepKmPattern: [7.2, 13.0, 4.1, 11.8, 9.4],
    avoidZones: MAJOR_EW_CROSSINGS_Y,
  },
  {
    id: 'dw544',
    roadCode: 'DW-544',
    regionHint: 'Trasa Północna DW-544',
    axis: 'ns',
    coord: 32360,
    roadEdgeOffset: 82,
    minPos: COAST_DW214_CENTER_Y + 1400,
    maxPos: 7600,
    stepKmPattern: [14.2, 12.6, 13.8, 11.4, 14.5, 9.8],
    avoidZones: MAJOR_EW_CROSSINGS_Y,
  },
];

function buildPolishLaybys(): Omit<IntercityBusStopSpec, 'stopNumber'>[] {
  const laybys: Omit<IntercityBusStopSpec, 'stopNumber'>[] = [];
  const allTerminalWalks = RAW_TERMINALS.map((t) => t.walkPoint);

  for (const corridor of LAYBY_CORRIDORS) {
    let cursor = corridor.minPos;
    let stepIdx = 0;
    let localSeq = 1;

    while (cursor <= corridor.maxPos) {
      const x = corridor.axis === 'ew' ? cursor : corridor.coord;
      const y = corridor.axis === 'ns' ? cursor : corridor.coord;

      const nearTerminal = allTerminalWalks.some(
        (tw) => Math.hypot(x - tw.x, y - tw.y) < 1100
      );

      if (
        !nearTerminal &&
        !isOverlappingAnyZone(cursor, corridor.avoidZones) &&
        !isNearWorldRiver(x, y)
      ) {
        const kmFromStart = Math.max(
          2,
          Math.round((cursor - corridor.minPos) / PX_PER_KM)
        );
        const id = `layby_${corridor.id}_${localSeq}`;
        const code = `${corridor.roadCode}-${String(localSeq).padStart(2, '0')}`;

        if (corridor.axis === 'ew') {
          const edgeY = corridor.coord + corridor.roadEdgeOffset;
          laybys.push({
            id,
            code,
            kind: 'layby',
            country: 'PL',
            name: `Zatoczka Autobusowa · ${corridor.regionHint} (km ${kmFromStart})`,
            shortName: `Zatoczka ${corridor.roadCode} km ${kmFromStart}`,
            cityOrRoute: corridor.regionHint,
            roadCode: corridor.roadCode,
            kmMarker: kmFromStart,
            platformCount: 1,
            bayRect: { x: x - 115, y: edgeY - 2, w: 230, h: 34 },
            shelterPos: { x, y: edgeY + 46 },
            walkPoint: { x, y: edgeY + 42 },
            busStopPoint: { x, y: edgeY + 14 },
            busAngle: 0,
            baySide: 'south',
            domesticBusAvailable: true,
            flixbusAvailable: true,
          });
        } else {
          const edgeX = corridor.coord + corridor.roadEdgeOffset;
          laybys.push({
            id,
            code,
            kind: 'layby',
            country: 'PL',
            name: `Zatoczka Autobusowa · ${corridor.regionHint} (km ${kmFromStart})`,
            shortName: `Zatoczka ${corridor.roadCode} km ${kmFromStart}`,
            cityOrRoute: corridor.regionHint,
            roadCode: corridor.roadCode,
            kmMarker: kmFromStart,
            platformCount: 1,
            bayRect: { x: edgeX - 2, y: y - 115, w: 34, h: 230 },
            shelterPos: { x: edgeX + 46, y },
            walkPoint: { x: edgeX + 42, y },
            busStopPoint: { x: edgeX + 14, y },
            busAngle: Math.PI / 2,
            baySide: 'east',
            domesticBusAvailable: true,
            flixbusAvailable: true,
          });
        }
        localSeq += 1;
      }

      const stepKm =
        corridor.stepKmPattern[stepIdx % corridor.stepKmPattern.length];
      cursor += Math.round(stepKm * PX_PER_KM);
      stepIdx += 1;
    }
  }

  return laybys;
}

const POLISH_LAYBYS_RAW = buildPolishLaybys();

export const INTERCITY_BUS_STOPS: IntercityBusStopSpec[] = [
  ...RAW_TERMINALS,
  ...POLISH_LAYBYS_RAW,
  ...FOREIGN_TERMINALS,
].map((stop, idx) => ({
  ...stop,
  stopNumber: idx + 1,
}));

export const INTERCITY_TERMINALS: IntercityBusStopSpec[] =
  INTERCITY_BUS_STOPS.filter((s) => s.kind === 'terminal');

export const INTERCITY_LAYBYS: IntercityBusStopSpec[] =
  INTERCITY_BUS_STOPS.filter((s) => s.kind === 'layby');

export const INTERCITY_TERMINAL_BUILDING_RECTS: Rect[] = INTERCITY_TERMINALS.map(
  (t) => t.buildingRect
).filter((r): r is Rect => Boolean(r));

export function getIntercityStopById(
  id: string | null | undefined
): IntercityBusStopSpec | undefined {
  if (!id) return undefined;
  return INTERCITY_BUS_STOPS.find((s) => s.id === id);
}

export function getIntercityStopByNumber(
  stopNumber: number
): IntercityBusStopSpec | undefined {
  if (!Number.isFinite(stopNumber)) return undefined;
  return INTERCITY_BUS_STOPS.find((s) => s.stopNumber === Math.round(stopNumber));
}

export function getNearestIntercityStop(
  x: number,
  y: number,
  maxDist = 140
): IntercityBusStopSpec | null {
  let best: IntercityBusStopSpec | null = null;
  let bestD = maxDist;
  for (const s of INTERCITY_BUS_STOPS) {
    const dShelter = Math.hypot(x - s.shelterPos.x, y - s.shelterPos.y);
    const dWalk = Math.hypot(x - s.walkPoint.x, y - s.walkPoint.y);
    const d = Math.min(dShelter, dWalk);
    if (d < bestD) {
      bestD = d;
      best = s;
    }
  }
  return best;
}

export function getAvailableDestinationsForOperator(
  fromStopId: string,
  operator: IntercityBusOperator
): IntercityBusStopSpec[] {
  const from = getIntercityStopById(fromStopId);
  if (!from) return [];
  if (operator === 'PKS') {
    // Regular PKS buses ONLY travel inside Poland!
    if (from.country !== 'PL') return [];
    return INTERCITY_BUS_STOPS.filter(
      (s) => s.id !== from.id && s.country === 'PL'
    );
  }
  // FlixBus travels domestically AND internationally!
  return INTERCITY_BUS_STOPS.filter((s) => s.id !== from.id);
}

export function computeRouteDistanceKm(
  a: IntercityBusStopSpec,
  b: IntercityBusStopSpec
): number {
  const euclidPx = Math.hypot(a.walkPoint.x - b.walkPoint.x, a.walkPoint.y - b.walkPoint.y);
  // Real road network detour multiplier (~1.14x)
  const km = Math.max(2, Math.round((euclidPx * 1.14) / PX_PER_KM));
  return km;
}

export function computeIntercityTicketQuote(
  fromStopId: string,
  toStopId: string,
  operator: IntercityBusOperator,
  currentTimeMinutes: number
): IntercityTicketQuote | null {
  const fromStop = getIntercityStopById(fromStopId);
  const toStop = getIntercityStopById(toStopId);
  if (!fromStop || !toStop || fromStop.id === toStop.id) return null;

  const isInternational = fromStop.country !== 'PL' || toStop.country !== 'PL';
  const distanceKm = computeRouteDistanceKm(fromStop, toStop);

  // Regular domestic bus pricing: cheap (~0.21 PLN/km + 7 PLN base)
  const pksBasePricePln = Math.max(9, Math.round(7 + distanceKm * 0.21));
  // FlixBus is 2x more expensive than PKS for the same route!
  const pricePln = operator === 'FLIXBUS' ? pksBasePricePln * 2 : pksBasePricePln;

  // Car total travel cost (fuel ~0.62 PLN/km + wear/service ~0.26 PLN/km + highway tolls)
  const tollEstimate = distanceKm >= 35 ? Math.round(distanceKm * 0.14) : 0;
  const carCostEstimatePln = Math.max(
    pricePln + 8,
    Math.round(8 + distanceKm * 0.88 + tollEstimate)
  );
  const savingsVsCarPln = Math.max(0, carCostEstimatePln - pricePln);

  // Wait times: PKS is quick (4–14 min), FlixBus has a noticeably longer wait period (18–54 min)!
  const phaseHash =
    ((fromStop.stopNumber * 17 + toStop.stopNumber * 31) % 9) + 1;
  const pksWaitMin = 4 + (phaseHash % 10); // 4..13 min
  const flixWaitMin = Math.min(54, Math.max(18, 16 + phaseHash * 2 + Math.round(distanceKm * 0.045)));
  const waitMinutes = operator === 'FLIXBUS' ? flixWaitMin : pksWaitMin;

  // Travel speed: ~72 km/h PKS, ~84 km/h FlixBus (+ border check if international)
  const avgKmh = operator === 'FLIXBUS' ? 84 : 72;
  const borderExtraMin = isInternational ? 20 : 0;
  const durationMinutes = Math.max(
    6,
    Math.round((distanceKm / avgKmh) * 60) + borderExtraMin
  );

  const depMin = currentTimeMinutes + waitMinutes;
  const arrMin = depMin + durationMinutes;

  const lineNum = 100 + ((fromStop.stopNumber * 7 + toStop.stopNumber * 13) % 790);
  const lineCode =
    operator === 'FLIXBUS' ? `FLX-${lineNum}` : `PKS-${lineNum}`;
  const carrierName =
    operator === 'FLIXBUS'
      ? isInternational
        ? 'FlixBus International'
        : 'FlixBus Polska'
      : fromStop.kind === 'terminal'
        ? 'PKS Międzymiastowy'
        : 'PKS Polbus Krajowy';

  let isAllowed = true;
  let blockedReason: string | undefined;
  if (operator === 'PKS' && isInternational) {
    isAllowed = false;
    blockedReason =
      'Autobusy krajowe PKS kursują wyłącznie po Polsce. Do podróży zagranicznych zamów FlixBus.';
  }

  return {
    operator,
    fromStop,
    toStop,
    distanceKm,
    pksBasePricePln,
    pricePln,
    carCostEstimatePln,
    savingsVsCarPln,
    waitMinutes,
    durationMinutes,
    departureTimeStr: formatBusClockMinutes(depMin),
    arrivalTimeStr: formatBusClockMinutes(arrMin),
    lineCode,
    carrierName,
    isDomesticOnly: operator === 'PKS',
    isAllowed,
    blockedReason,
  };
}

// ============================================================================
// DETERMINISTIC LIVE TIMETABLE FOR EVERY TERMINAL & ROADSIDE ZATOCZKA
// ============================================================================
export function getIntercityTimetableForStop(
  stopId: string,
  currentTimeMinutes: number,
  limit = 10
): IntercityTimetableRow[] {
  const origin = getIntercityStopById(stopId);
  if (!origin) return [];

  const curMin = ((Math.floor(currentTimeMinutes) % 1440) + 1440) % 1440;
  const rows: IntercityTimetableRow[] = [];

  // Candidate polish destinations (prefer main terminals + regional stops)
  const polishHubs = INTERCITY_TERMINALS.filter(
    (t) => t.country === 'PL' && t.id !== origin.id
  );
  const nearbyLaybys = INTERCITY_LAYBYS.filter(
    (l) => l.id !== origin.id && computeRouteDistanceKm(origin, l) <= 45
  ).slice(0, 4);

  const pksTargets = [...polishHubs, ...nearbyLaybys];

  // Generate PKS domestic-only schedule slots (every ~18–24 min at terminals, ~25–35 min at laybys)
  if (origin.country === 'PL' && pksTargets.length > 0) {
    const cadence = origin.kind === 'terminal' ? 18 : 26;
    const baseOffset = (origin.stopNumber * 7) % cadence;
    const slotsCount = origin.kind === 'terminal' ? 7 : 5;

    for (let i = 0; i < slotsCount; i++) {
      const slotIndex =
        Math.floor((curMin - baseOffset) / cadence) + i;
      const depAbs = slotIndex * cadence + baseOffset;
      const waitMinutes = depAbs - curMin;
      if (waitMinutes < -1) continue;

      const clampedWait = Math.max(0, waitMinutes);
      const dest =
        pksTargets[(Math.abs(slotIndex) + origin.stopNumber) % pksTargets.length];
      const distKm = computeRouteDistanceKm(origin, dest);
      const durationMinutes = Math.max(6, Math.round((distKm / 72) * 60));
      const pricePln = Math.max(9, Math.round(7 + distKm * 0.21));
      const lineNum = 200 + ((origin.stopNumber * 11 + i * 37) % 690);

      rows.push({
        id: `tt_pks_${origin.id}_${i}_${depAbs}`,
        lineCode: `PKS-${lineNum}`,
        operator: 'PKS',
        carrierName: 'PKS Krajowy (tylko PL)',
        destinationStop: dest,
        departureMinutesOfDay: ((depAbs % 1440) + 1440) % 1440,
        departureTimeStr: formatBusClockMinutes(depAbs),
        arrivalTimeStr: formatBusClockMinutes(depAbs + durationMinutes),
        waitMinutes: clampedWait,
        durationMinutes,
        distanceKm: distKm,
        pricePln,
        isDriverTicketAvailable: true,
        isInternational: false,
        status:
          clampedWait <= 1
            ? 'NA STANOWISKU'
            : clampedWait <= 6
              ? 'PODJEŻDŻA'
              : 'PLANOWY',
        platformNumber:
          origin.kind === 'terminal'
            ? ((i + origin.stopNumber) % Math.max(1, origin.platformCount - 1)) + 1
            : 1,
      });
    }
  }

  // Generate FlixBus slots (PL + DE + SK — longer intervals & 2x price!)
  const flixTargets = [
    ...FOREIGN_TERMINALS.filter((f) => f.id !== origin.id),
    ...polishHubs.slice(0, 3),
  ].map((s) => getIntercityStopById(s.id)!).filter(Boolean);

  if (flixTargets.length > 0) {
    const cadence = origin.kind === 'terminal' ? 42 : 55;
    const baseOffset = (origin.stopNumber * 13 + 11) % cadence;
    for (let i = 0; i < 4; i++) {
      const slotIndex = Math.floor((curMin - baseOffset) / cadence) + i;
      const depAbs = slotIndex * cadence + baseOffset;
      const waitMinutes = depAbs - curMin;
      if (waitMinutes < 0) continue;

      const dest =
        flixTargets[(Math.abs(slotIndex) + origin.stopNumber) % flixTargets.length];
      const distKm = computeRouteDistanceKm(origin, dest);
      const pksEq = Math.max(9, Math.round(7 + distKm * 0.21));
      const pricePln = pksEq * 2; // 2x droższy!
      const isInternational = origin.country !== 'PL' || dest.country !== 'PL';
      const durationMinutes =
        Math.max(8, Math.round((distKm / 84) * 60)) + (isInternational ? 20 : 0);
      const lineNum = 800 + ((origin.stopNumber * 19 + i * 29) % 190);

      rows.push({
        id: `tt_flx_${origin.id}_${i}_${depAbs}`,
        lineCode: `FLX-${lineNum}`,
        operator: 'FLIXBUS',
        carrierName: isInternational ? 'FlixBus International' : 'FlixBus Polska',
        destinationStop: dest,
        departureMinutesOfDay: ((depAbs % 1440) + 1440) % 1440,
        departureTimeStr: formatBusClockMinutes(depAbs),
        arrivalTimeStr: formatBusClockMinutes(depAbs + durationMinutes),
        waitMinutes,
        durationMinutes,
        distanceKm: distKm,
        pricePln,
        isDriverTicketAvailable: false,
        isInternational,
        status: waitMinutes <= 2 ? 'NA STANOWISKU' : waitMinutes <= 10 ? 'PODJEŻDŻA' : 'PLANOWY',
        platformNumber: origin.platformCount,
      });
    }
  }

  return rows
    .sort((a, b) => a.waitMinutes - b.waitMinutes)
    .slice(0, limit);
}

export function createLiveCoachAtStop(params: {
  fromStop: IntercityBusStopSpec;
  toStop: IntercityBusStopSpec;
  operator: IntercityBusOperator;
  lineCode: string;
  startAtBay?: boolean;
}): LiveIntercityCoach {
  const { fromStop, toStop, operator, lineCode, startAtBay = false } = params;
  const ang = fromStop.busAngle;
  const fwdX = Math.cos(ang);
  const fwdY = Math.sin(ang);
  const stopX = fromStop.busStopPoint.x;
  const stopY = fromStop.busStopPoint.y;
  const startX = stopX - fwdX * 640;
  const startY = stopY - fwdY * 640;
  const exitX = stopX + fwdX * 720;
  const exitY = stopY + fwdY * 720;

  return {
    id: `coach_${operator}_${Date.now()}`,
    operator,
    lineCode,
    destinationLabel: `${getCountryFlagEmoji(toStop.country)} ${toStop.shortName}`,
    fromStopId: fromStop.id,
    toStopId: toStop.id,
    pickupStopNumber: fromStop.stopNumber,
    x: startAtBay ? stopX : startX,
    y: startAtBay ? stopY : startY,
    angle: ang,
    startX,
    startY,
    stopX,
    stopY,
    exitX,
    exitY,
    phase: startAtBay ? 'boarding' : 'approaching',
    progress: startAtBay ? 1 : 0,
    doorsOpen: startAtBay,
    blinkerSide: startAtBay ? 'hazard' : 'right',
  };
}
