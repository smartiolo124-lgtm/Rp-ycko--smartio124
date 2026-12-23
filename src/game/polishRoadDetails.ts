import {
  A2_X_RIGHT,
  A2_Y_BOTTOM,
  A2_Y_TOP,
  CROSS_STREET_1_RECT,
  CROSS_STREET_2_RECT,
  DK50_RECT,
  DK92_RECT,
  FAR_SOUTH_Y_BOTTOM,
  FAR_SOUTH_Y_TOP,
  MC_DX,
  MC_DY,
  RURAL_NORTH_LINK_RECT,
  S7_X_LEFT,
  S7_X_RIGHT,
  S7_Y_BOTTOM,
  S7_Y_TOP,
  S8_X_LEFT,
  S8_X_RIGHT,
  S8_Y_BOTTOM,
  S8_Y_TOP,
  SOUTH_BLVD_Y_BOTTOM,
  SOUTH_BLVD_Y_TOP,
  STREET_Y_BOTTOM,
  STREET_Y_TOP,
} from './liveWorld';
import {
  BORDER_ROAD_END_X,
  BORDER_ROAD_START_X,
  COAST_DW214_RECT,
  DE_DX,
  DK15_MIDLAND_RECT,
  DW305_MID_RECT,
  DW400_SOUTH_MID_RECT,
  DW721_FOOTHILLS_RECT,
  NORTH_DY,
  S11_RECT,
  S17_RECT,
  S8_WEST_VERT_RECT,
  SK_D1_Y_BOTTOM,
  SK_D1_Y_TOP,
  SK_DX,
  SK_DY,
} from './worldRegionData';

// Spacing in world px for Polish U-1a hectometer posts ("co 100 m" visually clean & crisp)
export const HECTOMETER_SPACING_PX = 160;

export interface HectometerCorridor {
  id: string;
  roadCode: string; // Badge displayed inside the red rectangle on U-1a post
  badgeColor: string; // '#dc2626' (A/S/DK) or '#facc15' (DW)
  badgeTextColor: string;
  orientation: 'h' | 'v';
  start: number;
  end: number;
  fixedCoord: number; // y for 'h', x for 'v'
  baseKm: number;
  isMotorwayOrExpress: boolean;
}

export const HECTOMETER_CORRIDORS: HectometerCorridor[] = [
  { id: 'a2', roadCode: 'A2', badgeColor: '#dc2626', badgeTextColor: '#ffffff', orientation: 'h', start: -11200 + DE_DX, end: A2_X_RIGHT - 160, fixedCoord: A2_Y_BOTTOM + 10, baseKm: 234, isMotorwayOrExpress: true },
  { id: 's8', roadCode: 'S8', badgeColor: '#dc2626', badgeTextColor: '#ffffff', orientation: 'h', start: S8_X_LEFT + 80, end: S8_X_RIGHT - 80, fixedCoord: S8_Y_BOTTOM + 9, baseKm: 17, isMotorwayOrExpress: true },
  { id: 's8w', roadCode: 'S8', badgeColor: '#dc2626', badgeTextColor: '#ffffff', orientation: 'v', start: S8_WEST_VERT_RECT.y + 80, end: S8_WEST_VERT_RECT.y + S8_WEST_VERT_RECT.h - 80, fixedCoord: S8_WEST_VERT_RECT.x - 9, baseKm: 64, isMotorwayOrExpress: true },
  { id: 's11', roadCode: 'S11', badgeColor: '#dc2626', badgeTextColor: '#ffffff', orientation: 'v', start: S11_RECT.y + 120, end: S11_RECT.y + S11_RECT.h - 120, fixedCoord: S11_RECT.x - 9, baseKm: 88, isMotorwayOrExpress: true },
  { id: 's17', roadCode: 'S17', badgeColor: '#dc2626', badgeTextColor: '#ffffff', orientation: 'v', start: S17_RECT.y + 120, end: S17_RECT.y + S17_RECT.h - 120, fixedCoord: S17_RECT.x + S17_RECT.w + 9, baseKm: 41, isMotorwayOrExpress: true },
  { id: 'dk92', roadCode: '92', badgeColor: '#dc2626', badgeTextColor: '#ffffff', orientation: 'v', start: DK92_RECT.y + 80, end: DK92_RECT.y + DK92_RECT.h - 80, fixedCoord: DK92_RECT.x - 8, baseKm: 45, isMotorwayOrExpress: false },
  { id: 'dk50', roadCode: '50', badgeColor: '#dc2626', badgeTextColor: '#ffffff', orientation: 'v', start: DK50_RECT.y + 80, end: DK50_RECT.y + DK50_RECT.h - 80, fixedCoord: DK50_RECT.x - 8, baseKm: 28, isMotorwayOrExpress: false },
  { id: 'dk15', roadCode: '15', badgeColor: '#dc2626', badgeTextColor: '#ffffff', orientation: 'h', start: DK15_MIDLAND_RECT.x + 80, end: DK15_MIDLAND_RECT.x + DK15_MIDLAND_RECT.w - 80, fixedCoord: DK15_MIDLAND_RECT.y + DK15_MIDLAND_RECT.h + 8, baseKm: 112, isMotorwayOrExpress: false },
  { id: 'dw214', roadCode: '214', badgeColor: '#facc15', badgeTextColor: '#0f172a', orientation: 'h', start: COAST_DW214_RECT.x + 80, end: COAST_DW214_RECT.x + COAST_DW214_RECT.w - 80, fixedCoord: COAST_DW214_RECT.y + COAST_DW214_RECT.h + 8, baseKm: 62, isMotorwayOrExpress: false },
  { id: 'dw305', roadCode: '305', badgeColor: '#facc15', badgeTextColor: '#0f172a', orientation: 'v', start: DW305_MID_RECT.y + 120, end: DW305_MID_RECT.y + DW305_MID_RECT.h - 120, fixedCoord: DW305_MID_RECT.x - 8, baseKm: 14, isMotorwayOrExpress: false },
  { id: 'dw400', roadCode: '400', badgeColor: '#facc15', badgeTextColor: '#0f172a', orientation: 'h', start: DW400_SOUTH_MID_RECT.x + 80, end: DW400_SOUTH_MID_RECT.x + DW400_SOUTH_MID_RECT.w - 80, fixedCoord: DW400_SOUTH_MID_RECT.y + DW400_SOUTH_MID_RECT.h + 8, baseKm: 23, isMotorwayOrExpress: false },
  { id: 'dw721', roadCode: '721', badgeColor: '#facc15', badgeTextColor: '#0f172a', orientation: 'h', start: DW721_FOOTHILLS_RECT.x + 80, end: DW721_FOOTHILLS_RECT.x + DW721_FOOTHILLS_RECT.w - 80, fixedCoord: DW721_FOOTHILLS_RECT.y + DW721_FOOTHILLS_RECT.h + 8, baseKm: 5, isMotorwayOrExpress: false },
  { id: 'rural_link', roadCode: '631', badgeColor: '#facc15', badgeTextColor: '#0f172a', orientation: 'h', start: RURAL_NORTH_LINK_RECT.x + 80, end: RURAL_NORTH_LINK_RECT.x + RURAL_NORTH_LINK_RECT.w - 80, fixedCoord: RURAL_NORTH_LINK_RECT.y + RURAL_NORTH_LINK_RECT.h + 8, baseKm: 8, isMotorwayOrExpress: false },
  { id: 'sk_d1', roadCode: 'D1', badgeColor: '#1d4ed8', badgeTextColor: '#ffffff', orientation: 'h', start: BORDER_ROAD_START_X + 200, end: BORDER_ROAD_END_X - 200, fixedCoord: SK_D1_Y_BOTTOM + 10, baseKm: 1, isMotorwayOrExpress: true },
];

export type PolishSignKind =
  | 'd6_pedestrian' // Blue pedestrian crossing sign with fluorescent yellow-green backing
  | 'stop_b20' // Red octagon STOP
  | 'yield_a7' // Inverted yellow/red yield triangle
  | 'priority_d1' // Yellow diamond priority road
  | 'uneven_a11' // Yellow triangle warning — bumps/potholes (nierówna droga)
  | 'curve_a1' // Yellow triangle warning — dangerous curve
  | 'wrong_way_f24' // Fluorescent yellow STOP Zły kierunek
  | 'speed_limit_b33' // Extra speed limit disc with optional T-1 distance plate
  | 'border_pl_d' // Blue border crossing plaque PL | D (Niemcy)
  | 'border_pl_sk' // Blue border crossing plaque PL | SK (Słowacja)
  | 'road_badge_pl' // Compact road number plaque (A2/S8/S7/DK92/DW721)
  | 'de_ortstafel' // German yellow town entry sign (Zeichen 310)
  | 'de_ortsende' // German yellow town exit sign with red diagonal (Zeichen 311)
  | 'de_autobahn_blue' // German blue Autobahn / Richtgeschwindigkeit sign (A2 ∞ / 130)
  | 'de_umweltzone' // German green Umweltzone plaque (Zeichen 270.1)
  | 'de_apotheke_a' // German red Apotheke "A" sign
  | 'de_polizei' // German blue Polizei plaque
  | 'sk_obec' // Slovak white town entry sign (IS 36a)
  | 'sk_dialnica_d1' // Slovak blue D1/E30 eZnámka highway plaque
  | 'sk_pozor_sr'; // Slovak Polícia SR blue/red plaque

export interface PolishExtraSign {
  x: number;
  y: number;
  kind: PolishSignKind;
  value?: string; // e.g. '50', '70', '100 m', 'A2', 'S8'
  plate?: string; // Optional T-1 sub-plate text e.g. '100 m', '500 m'
}

export interface PolishConfirmationBoard {
  x: number;
  y: number;
  isMotorway: boolean; // blue (A1/A2/A4) vs green (S7/S8/DK)
  roadCode: string; // 'A2', 'A4', 'A1', 'S8', 'S7', '62'
  eCode?: string; // 'E 30', 'E 40', 'E 28', 'E 67'
  exitNumber?: string; // e.g. '39', '12', '23'
  rows: Array<{ name: string; km: string; intlBadge?: string }>;
  exitRoad?: string;
  exitName?: string;
  distLabel?: string;
}

export interface RoadPothole {
  id: string;
  x: number;
  y: number;
  rx: number;
  ry: number;
  angle: number;
  depth: 'shallow' | 'medium' | 'deep';
  hasPuddle: boolean;
}

// Deterministic pseudo-random helper so potholes never flicker or shift across reloads
function detHash(n: number): number {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

function generateCorridorPotholes(
  prefix: string,
  orientation: 'h' | 'v',
  start: number,
  end: number,
  centerCoord: number,
  laneSpread: number,
  stepPx: number,
  probability: number,
  deepChance: number
): RoadPothole[] {
  const out: RoadPothole[] = [];
  let idx = 0;
  for (let p = start; p < end; p += stepPx) {
    idx++;
    const h1 = detHash(p * 0.013 + centerCoord * 0.017 + idx);
    if (h1 > probability) continue;
    const h2 = detHash(p * 0.031 + centerCoord * 0.011 + idx * 3);
    const h3 = detHash(p * 0.071 + centerCoord * 0.029 + idx * 7);
    const h4 = detHash(p * 0.053 + centerCoord * 0.043 + idx * 11);
    const jitterAlong = (h2 - 0.5) * stepPx * 0.45;
    const laneOffset = (h3 - 0.5) * 2 * laneSpread;
    const rx = 9 + h4 * 12;
    const ry = 6 + h2 * 7;
    const depth: 'shallow' | 'medium' | 'deep' =
      h4 < deepChance ? 'deep' : h4 < deepChance + 0.4 ? 'medium' : 'shallow';
    out.push({
      id: `${prefix}_${idx}`,
      x: orientation === 'h' ? p + jitterAlong : centerCoord + laneOffset,
      y: orientation === 'h' ? centerCoord + laneOffset : p + jitterAlong,
      rx,
      ry,
      angle: (h2 - 0.5) * 1.4,
      depth,
      hasPuddle: h3 > 0.55 && depth !== 'shallow',
    });
  }
  return out;
}

export const ROAD_POTHOLES: RoadPothole[] = [
  // City avenues (occasional realistic urban potholes)
  ...generateCorridorPotholes('city_st', 'h', MC_DX + 180, MC_DX + 6250, (STREET_Y_TOP + STREET_Y_BOTTOM) / 2, 56, 460, 0.58, 0.25),
  ...generateCorridorPotholes('city_sb', 'h', MC_DX + 200, MC_DX + 6200, (SOUTH_BLVD_Y_TOP + SOUTH_BLVD_Y_BOTTOM) / 2, 46, 520, 0.52, 0.22),
  ...generateCorridorPotholes('city_fs', 'h', MC_DX + 200, MC_DX + 6200, (FAR_SOUTH_Y_TOP + FAR_SOUTH_Y_BOTTOM) / 2, 46, 480, 0.62, 0.3),
  // Provincial & national roads (more frequent wear & deep potholes!)
  ...generateCorridorPotholes('dk92', 'v', DK92_RECT.y + 180, DK92_RECT.y + DK92_RECT.h - 180, DK92_RECT.x + DK92_RECT.w / 2, 34, 340, 0.65, 0.38),
  ...generateCorridorPotholes('dk50', 'v', DK50_RECT.y + 180, DK50_RECT.y + DK50_RECT.h - 180, DK50_RECT.x + DK50_RECT.w / 2, 34, 360, 0.62, 0.35),
  ...generateCorridorPotholes('dk15', 'h', DK15_MIDLAND_RECT.x + 250, DK15_MIDLAND_RECT.x + DK15_MIDLAND_RECT.w - 250, DK15_MIDLAND_RECT.y + 60, 34, 720, 0.56, 0.32),
  ...generateCorridorPotholes('dw214', 'h', COAST_DW214_RECT.x + 260, COAST_DW214_RECT.x + COAST_DW214_RECT.w - 260, COAST_DW214_RECT.y + 80, 44, 760, 0.55, 0.3),
  ...generateCorridorPotholes('dw305', 'v', DW305_MID_RECT.y + 260, DW305_MID_RECT.y + DW305_MID_RECT.h - 260, DW305_MID_RECT.x + 60, 34, 680, 0.65, 0.4),
  ...generateCorridorPotholes('dw400', 'h', DW400_SOUTH_MID_RECT.x + 260, DW400_SOUTH_MID_RECT.x + DW400_SOUTH_MID_RECT.w - 260, DW400_SOUTH_MID_RECT.y + 60, 34, 700, 0.64, 0.38),
  ...generateCorridorPotholes('dw721', 'h', DW721_FOOTHILLS_RECT.x + 260, DW721_FOOTHILLS_RECT.x + DW721_FOOTHILLS_RECT.w - 260, DW721_FOOTHILLS_RECT.y + 60, 34, 680, 0.68, 0.42),
  ...generateCorridorPotholes('rlink', 'h', RURAL_NORTH_LINK_RECT.x + 120, RURAL_NORTH_LINK_RECT.x + RURAL_NORTH_LINK_RECT.w - 120, RURAL_NORTH_LINK_RECT.y + 60, 32, 240, 0.78, 0.45),
  // Occasional repaired/weathered patches on expressways S8 & S7 (rarer)
  ...generateCorridorPotholes('s8', 'h', S8_X_LEFT + 320, S8_X_RIGHT - 320, S8_Y_TOP + 54, 24, 1100, 0.42, 0.14),
  ...generateCorridorPotholes('s8b', 'h', S8_X_LEFT + 540, S8_X_RIGHT - 320, S8_Y_TOP + 186, 24, 1150, 0.4, 0.14),
  ...generateCorridorPotholes('s7', 'v', S7_Y_TOP + 240, S7_Y_BOTTOM - 240, S7_X_LEFT + 66, 24, 820, 0.38, 0.15),
  // Very rare expansion bumps on motorway A2
  ...generateCorridorPotholes('a2', 'h', -10800 + DE_DX, A2_X_RIGHT - 1200, A2_Y_TOP + 80, 32, 4200, 0.25, 0.06),
];

// Fast bucket lookup index by 400px grid cell for 60 FPS driving physics
const POTHOLE_CELL = 400;
const POTHOLE_GRID = new Map<string, RoadPothole[]>();
for (const ph of ROAD_POTHOLES) {
  const key = `${Math.floor(ph.x / POTHOLE_CELL)},${Math.floor(ph.y / POTHOLE_CELL)}`;
  const arr = POTHOLE_GRID.get(key);
  if (arr) arr.push(ph);
  else POTHOLE_GRID.set(key, [ph]);
}

export function getPotholeAtPoint(x: number, y: number, wheelRadius = 11): RoadPothole | null {
  const cx = Math.floor(x / POTHOLE_CELL);
  const cy = Math.floor(y / POTHOLE_CELL);
  for (let gx = cx - 1; gx <= cx + 1; gx++) {
    for (let gy = cy - 1; gy <= cy + 1; gy++) {
      const list = POTHOLE_GRID.get(`${gx},${gy}`);
      if (!list) continue;
      for (let i = 0; i < list.length; i++) {
        const ph = list[i];
        const dx = x - ph.x;
        const dy = y - ph.y;
        const hitR = Math.max(ph.rx, ph.ry) + wheelRadius * 0.6;
        if (dx * dx + dy * dy <= hitR * hitR) {
          return ph;
        }
      }
    }
  }
  return null;
}

// Rich Polish confirmation & motorway advance boards (matching user's attached reference images)
export const POLISH_CONFIRMATION_BOARDS: PolishConfirmationBoard[] = [
  {
    x: 4200 + MC_DX,
    y: A2_Y_TOP - 54,
    isMotorway: true,
    roadCode: 'A2',
    eCode: 'E 30',
    rows: [
      { name: 'Konin', km: '17' },
      { name: 'Poznań', km: '111' },
      { name: 'Świecko', km: '293', intlBadge: 'PL | D' },
    ],
  },
  {
    x: 11200 + MC_DX,
    y: A2_Y_TOP - 54,
    isMotorway: true,
    roadCode: 'A2',
    eCode: 'E 30',
    exitNumber: '39',
    exitRoad: '92',
    exitName: 'Siedlce / Miasto',
    distLabel: '1500 m',
    rows: [{ name: 'Warszawa', km: '' }],
  },
  {
    x: 10200 + MC_DX,
    y: S8_Y_TOP - 54,
    isMotorway: false,
    roadCode: 'S8',
    eCode: 'E 67',
    exitNumber: '12',
    exitRoad: '214',
    exitName: 'Wieś Lipowa',
    distLabel: '500 m',
    rows: [{ name: 'Warszawa / Gdańsk', km: '' }],
  },
  {
    x: 14900 + MC_DX,
    y: S8_Y_TOP - 54,
    isMotorway: false,
    roadCode: 'S8',
    eCode: 'E 28',
    exitNumber: '14',
    exitRoad: '50',
    exitName: 'Brzozówka',
    distLabel: '500 m',
    rows: [{ name: 'Nowe Miasto', km: '' }],
  },
  {
    x: DK92_RECT.x + DK92_RECT.w + 78,
    y: DK92_RECT.y + 720,
    isMotorway: false,
    roadCode: '62',
    rows: [
      { name: 'Zakroczym', km: '2' },
      { name: 'Wyszogród', km: '34' },
      { name: 'Płock', km: '71' },
      { name: 'Włocławek', km: '115' },
    ],
  },
  // German Autobahn A2 (BAB 2 / E30) confirmation boards
  {
    x: 3400 + DE_DX,
    y: A2_Y_TOP - 54,
    isMotorway: true,
    roadCode: 'A2',
    eCode: 'E 30',
    exitNumber: '8',
    exitRoad: 'B1',
    exitName: 'Berlin-Mitte / Alexanderplatz',
    distLabel: '500 m',
    rows: [
      { name: 'Berlin', km: '7' },
      { name: 'Potsdam', km: '34' },
      { name: 'Magdeburg', km: '148', intlBadge: 'D' },
    ],
  },
  {
    x: -7600 + DE_DX,
    y: A2_Y_TOP - 54,
    isMotorway: true,
    roadCode: 'A2',
    eCode: 'E 30',
    rows: [
      { name: 'Hannover', km: '286' },
      { name: 'Dortmund', km: '495', intlBadge: '∞' },
    ],
  },
  // Slovak Diaľnica D1 / E30 confirmation boards (SOUTH of Poland)
  {
    x: 75600 + SK_DX,
    y: SK_D1_Y_TOP - 54,
    isMotorway: true,
    roadCode: 'D1',
    eCode: 'E 30',
    exitNumber: '12',
    exitRoad: 'D2',
    exitName: 'Bratislava-Staré Mesto',
    distLabel: '500 m',
    rows: [
      { name: 'Bratislava', km: '4' },
      { name: 'Trnava', km: '48' },
      { name: 'Wien (A)', km: '69', intlBadge: 'SK' },
    ],
  },
  {
    x: 84200 + SK_DX,
    y: SK_D1_Y_TOP - 54,
    isMotorway: true,
    roadCode: 'D1',
    eCode: 'E 75',
    rows: [
      { name: 'Nitra', km: '88' },
      { name: 'Žilina', km: '198' },
      { name: 'Košice', km: '396', intlBadge: 'SK' },
    ],
  },
];

// Extra dense vertical Polish, German (StVO) & Slovak (ZDP) road signs
export const POLISH_EXTRA_VERTICAL_SIGNS: PolishExtraSign[] = [
  // Border crossing plaques on West (NIEMCY) & South (SŁOWACJA) exits
  { x: 7600, y: A2_Y_TOP - 28, kind: 'border_pl_d', value: 'NIEMCY' },
  { x: 40820, y: 45960, kind: 'border_pl_sk', value: 'SŁOWACJA' },

  // Authentic GERMAN (StVO) signs around Berlin, Lindendorf, Grünwald & A2
  { x: -560 + DE_DX, y: 20640, kind: 'de_ortstafel', value: 'Berlin', plate: 'Land Berlin' },
  { x: -7260 + DE_DX, y: 20640, kind: 'de_ortstafel', value: 'Berlin', plate: 'Charlottenburg' },
  { x: -560 + DE_DX, y: 23540, kind: 'de_ortsende', value: 'Berlin', plate: 'StVO 100' },
  { x: -3620 + DE_DX, y: 19340, kind: 'de_umweltzone', value: 'GRÜN', plate: 'Umweltzone' },
  { x: -7260 + DE_DX, y: 23480, kind: 'de_umweltzone', value: 'GRÜN', plate: 'Plakette' },
  { x: 6200, y: A2_Y_TOP - 28, kind: 'de_autobahn_blue', value: 'A2 ∞', plate: 'Richtg. 130' },
  { x: 1800, y: A2_Y_BOTTOM + 28, kind: 'de_autobahn_blue', value: 'A2 ∞', plate: '0,5‰' },
  { x: -8600 + DE_DX, y: A2_Y_TOP - 28, kind: 'de_autobahn_blue', value: 'A2 ∞', plate: 'Richtg. 130' },
  { x: -3040 + DE_DX, y: 19840, kind: 'de_apotheke_a', value: 'A', plate: 'Apotheke' },
  { x: -5650 + DE_DX, y: 21520, kind: 'de_polizei', value: 'POLIZEI', plate: '110' },
  { x: -6400 + DE_DX, y: 16080, kind: 'de_ortstafel', value: 'Lindendorf', plate: 'Brandenburg' },
  { x: -6200 + DE_DX, y: 28280, kind: 'de_ortstafel', value: 'Grünwald', plate: 'Kreis SPN' },
  { x: -6800 + DE_DX, y: 20650, kind: 'speed_limit_b33', value: '50', plate: 'Berlin' },
  { x: -2450 + DE_DX, y: 23520, kind: 'speed_limit_b33', value: '30', plate: 'Lärmschutz' },

  // Authentic SLOVAK (ZDP) signs around Bratysława, Horná Dolina, Tatranská Ves & D1/E30 (SOUTH of Poland)
  { x: 76500 + SK_DX, y: 20640 + SK_DY, kind: 'sk_obec', value: 'Bratislava', plate: 'Hlavné mesto' },
  { x: 83240 + SK_DX, y: 20640 + SK_DY, kind: 'sk_obec', value: 'Bratislava', plate: 'Ružinov' },
  { x: 25600, y: SK_D1_Y_TOP - 28, kind: 'sk_dialnica_d1', value: 'D1 E30', plate: 'eZnámka 130' },
  { x: 74900 + SK_DX, y: SK_D1_Y_BOTTOM + 28, kind: 'sk_dialnica_d1', value: 'D1 130', plate: '0,0‰ SK' },
  { x: 84800 + SK_DX, y: SK_D1_Y_TOP - 28, kind: 'sk_dialnica_d1', value: 'D1 130', plate: 'eZnámka' },
  { x: 80580 + SK_DX, y: 19840 + SK_DY, kind: 'de_apotheke_a', value: 'Dr+', plate: 'Lekáreň' },
  { x: 79460 + SK_DX, y: 21520 + SK_DY, kind: 'sk_pozor_sr', value: 'POLÍCIA', plate: '158 SR' },
  { x: 82200 + SK_DX, y: 15680 + SK_DY, kind: 'sk_obec', value: 'Horná Dolina', plate: 'Okres SK' },
  { x: 82100 + SK_DX, y: 28680 + SK_DY, kind: 'sk_obec', value: 'Tatranská Ves', plate: 'Prešov' },
  { x: 77400 + SK_DX, y: 20650 + SK_DY, kind: 'speed_limit_b33', value: '50', plate: 'Obec SK' },
  { x: 81400 + SK_DX, y: 23520 + SK_DY, kind: 'speed_limit_b33', value: '50', plate: 'ZDP' },

  // Motorway F-24 "STOP Zły kierunek" warning plaques at key ramps
  { x: S11_RECT.x - 26, y: A2_Y_TOP - 28, kind: 'wrong_way_f24' },

  // Priority (D-1) & Stop (B-20) & Yield (A-7) signs at major city, controlled minor, roundabout & rural junctions
  { x: MC_DX + 240, y: STREET_Y_TOP - 16, kind: 'priority_d1' },
  { x: MC_DX + 1680, y: STREET_Y_TOP - 16, kind: 'priority_d1' },
  { x: MC_DX + 3450, y: STREET_Y_TOP - 16, kind: 'priority_d1' },
  { x: MC_DX + 5020, y: STREET_Y_TOP - 16, kind: 'priority_d1' },
  { x: MC_DX + 1320, y: SOUTH_BLVD_Y_BOTTOM + 16, kind: 'priority_d1' },
  { x: MC_DX + 602, y: SOUTH_BLVD_Y_BOTTOM + 22, kind: 'stop_b20' },
  { x: MC_DX + 5470, y: STREET_Y_BOTTOM + 22, kind: 'stop_b20' },
  { x: MC_DX + 4415, y: MC_DY + 2735, kind: 'stop_b20' },
  { x: MC_DX + 4585, y: FAR_SOUTH_Y_BOTTOM + 22, kind: 'stop_b20' },
  { x: MC_DX + 4445, y: FAR_SOUTH_Y_TOP - 22, kind: 'stop_b20' },
  { x: MC_DX + 1500, y: FAR_SOUTH_Y_TOP - 16, kind: 'priority_d1' },
  { x: MC_DX + 3720, y: FAR_SOUTH_Y_BOTTOM + 16, kind: 'priority_d1' },
  { x: DK92_RECT.x - 150, y: S8_Y_TOP - 32, kind: 'yield_a7', plate: 'Rondo' },
  { x: DK50_RECT.x - 150, y: S8_Y_TOP - 32, kind: 'yield_a7', plate: 'Rondo' },
  { x: DK50_RECT.x + DK50_RECT.w + 22, y: MC_DY + 2335, kind: 'stop_b20' },
  { x: MC_DX + 20060, y: MC_DY + 2435, kind: 'stop_b20' },
  { x: 15740, y: 35600 - 110, kind: 'priority_d1' },
  { x: 18520, y: 35600 - 110, kind: 'priority_d1' },
  { x: 40940, y: 31740 - 110, kind: 'yield_a7', plate: 'Rondo' },
  { x: 40940, y: 6060 + NORTH_DY - 110, kind: 'priority_d1' },

  // A-11 "Nierówna droga" warning signs ahead of pothole clusters
  { x: MC_DX + 820, y: FAR_SOUTH_Y_TOP - 22, kind: 'uneven_a11', plate: '500 m' },
  { x: MC_DX + 2680, y: FAR_SOUTH_Y_BOTTOM + 22, kind: 'uneven_a11', plate: '400 m' },
  { x: DK92_RECT.x - 24, y: DK92_RECT.y + 420, kind: 'uneven_a11', plate: '1,2 km' },
  { x: DK92_RECT.x + DK92_RECT.w + 24, y: DK92_RECT.y + 1860, kind: 'uneven_a11', plate: '800 m' },
  { x: DK50_RECT.x - 24, y: DK50_RECT.y + 520, kind: 'uneven_a11', plate: '1 km' },
  { x: RURAL_NORTH_LINK_RECT.x + 140, y: RURAL_NORTH_LINK_RECT.y - 22, kind: 'uneven_a11', plate: '600 m' },
  { x: DW721_FOOTHILLS_RECT.x + 1800, y: DW721_FOOTHILLS_RECT.y - 22, kind: 'uneven_a11', plate: '2 km' },
  { x: DW721_FOOTHILLS_RECT.x + 14800, y: DW721_FOOTHILLS_RECT.y - 22, kind: 'curve_a1', plate: '100 m' },
  { x: DW400_SOUTH_MID_RECT.x + 4200, y: DW400_SOUTH_MID_RECT.y - 22, kind: 'uneven_a11', plate: '1,5 km' },
  { x: DW305_MID_RECT.x - 22, y: 12000, kind: 'uneven_a11', plate: '900 m' },
  { x: DK15_MIDLAND_RECT.x + 5600, y: DK15_MIDLAND_RECT.y - 22, kind: 'uneven_a11', plate: '1 km' },

  // Extra B-33 speed limits with T-1 distance sub-plates along major corridors
  { x: MC_DX + 1120, y: STREET_Y_TOP - 22, kind: 'speed_limit_b33', value: '50' },
  { x: MC_DX + 2780, y: STREET_Y_BOTTOM + 22, kind: 'speed_limit_b33', value: '40', plate: '100 m' },
  { x: MC_DX + 4480, y: STREET_Y_TOP - 22, kind: 'speed_limit_b33', value: '50' },
  { x: MC_DX + 2020, y: SOUTH_BLVD_Y_TOP - 22, kind: 'speed_limit_b33', value: '50' },
  { x: MC_DX + 4120, y: SOUTH_BLVD_Y_BOTTOM + 22, kind: 'speed_limit_b33', value: '30', plate: '100 m' },
  { x: MC_DX + 1060, y: FAR_SOUTH_Y_TOP - 22, kind: 'speed_limit_b33', value: '40' },
  { x: MC_DX + 4940, y: FAR_SOUTH_Y_BOTTOM + 22, kind: 'speed_limit_b33', value: '50' },
  { x: S8_X_LEFT + 950, y: S8_Y_TOP - 22, kind: 'speed_limit_b33', value: '120', plate: 'S8' },
  { x: S8_X_LEFT + 3400, y: S8_Y_BOTTOM + 22, kind: 'speed_limit_b33', value: '100', plate: '500 m' },
  { x: S8_X_LEFT + 5800, y: S8_Y_TOP - 22, kind: 'speed_limit_b33', value: '120', plate: 'S8' },
  { x: A2_Y_TOP + 2, y: A2_Y_TOP - 26, kind: 'speed_limit_b33', value: '140', plate: 'A2' },
  { x: MC_DX + 2200, y: A2_Y_TOP - 26, kind: 'speed_limit_b33', value: '140', plate: 'A2' },
  { x: MC_DX + 9200, y: A2_Y_BOTTOM + 26, kind: 'speed_limit_b33', value: '140', plate: 'A2' },
  { x: MC_DX + 14800, y: A2_Y_TOP - 26, kind: 'speed_limit_b33', value: '100', plate: '100 m' },
  { x: S11_RECT.x - 24, y: 18500, kind: 'speed_limit_b33', value: '120', plate: 'S11' },
  { x: S17_RECT.x + S17_RECT.w + 24, y: 21500, kind: 'speed_limit_b33', value: '120', plate: 'S17' },
  { x: DK92_RECT.x - 22, y: DK92_RECT.y + 920, kind: 'speed_limit_b33', value: '90', plate: '92' },
  { x: DK50_RECT.x - 22, y: DK50_RECT.y + 920, kind: 'speed_limit_b33', value: '90', plate: '50' },
  { x: DK15_MIDLAND_RECT.x + 8400, y: DK15_MIDLAND_RECT.y - 22, kind: 'speed_limit_b33', value: '90', plate: '15' },
  { x: DW721_FOOTHILLS_RECT.x + 7400, y: DW721_FOOTHILLS_RECT.y - 22, kind: 'speed_limit_b33', value: '70', plate: '721' },
  { x: DW400_SOUTH_MID_RECT.x + 8400, y: DW400_SOUTH_MID_RECT.y - 22, kind: 'speed_limit_b33', value: '70', plate: '400' },
  { x: COAST_DW214_RECT.x + 6200, y: COAST_DW214_RECT.y - 22, kind: 'speed_limit_b33', value: '70', plate: '214' },

  // Additional fluorescent D-6 school & priority signs in Lipowa, Brzozówka & Nowe Miasto
  { x: 5890 + MC_DX, y: FAR_SOUTH_Y_TOP - 22, kind: 'd6_pedestrian', plate: 'SZKOŁA' },
  { x: 5995 + MC_DX, y: FAR_SOUTH_Y_BOTTOM + 22, kind: 'speed_limit_b33', value: '30', plate: 'SZKOŁA' },
  { x: 21580 + MC_DX, y: STREET_Y_TOP - 22, kind: 'd6_pedestrian', plate: 'AMBER' },
  { x: 23900 + MC_DX, y: FAR_SOUTH_Y_TOP - 22, kind: 'd6_pedestrian', plate: 'MORD' },
];

export type PolishPavementMarkingKind =
  | 'hatch_diagonal' // Strefa wyłączona z ruchu — ukośne pasy (P-21a)
  | 'hatch_vertical' // Strefa wyłączona z ruchu — pionowe pasy (P-21b)
  | 'island_wedge' // Wyspa kanalizacyjna — klin (P-21)
  | 'island_rounded' // Wyspa kanalizacyjna — zaokrąglona (P-21)
  | 'bus_lane' // Pas autobusowy BUS z podwójną żółtą linią oddzielającą (P-22)
  | 'no_stopping_yellow' // Zakaz zatrzymywania — żółta kratka z przekątnymi (P-17 / kratka)
  | 'disabled_koperta' // Koperta dla niepełnosprawnych (P-20)
  | 'speed_bump' // Próg zwalniający — trójkąty ostrzegawcze (P-25)
  | 'yield_triangles' // Linia warunkowego zatrzymania / wjazd z posesji (P-13)
  | 'double_dashed' // Linia podwójna przerywana (P-5 / pas odwracalny)
  | 'temp_yellow'; // Tymczasowa żółta linia w strefie robót (P-1f / P-2)

export interface PolishPavementMarking {
  id: string;
  kind: PolishPavementMarkingKind;
  x: number;
  y: number;
  w: number;
  h: number;
  orientation?: 'ew' | 'ns';
  dir?: 1 | -1; // For wedge direction or arrow flow
  label?: string;
}

/**
 * Authentic Polish horizontal road markings (exclusively on Polish city, school, hospital & expressway roads —
 * never placed in DE/SK foreign territories).
 */
export const POLISH_PAVEMENT_MARKINGS: PolishPavementMarking[] = [
  // Strefy wyłączone z ruchu (P-21 ukośne i pionowe pasy) przy zjazdach i przed zwężeniami
  { id: 'pm_hatch_1', kind: 'hatch_diagonal', x: MC_DX + 1930, y: STREET_Y_TOP + 62, w: 120, h: 48, orientation: 'ew' },
  { id: 'pm_hatch_2', kind: 'hatch_vertical', x: MC_DX + 3720, y: STREET_Y_TOP + 62, w: 112, h: 48, orientation: 'ew' },
  { id: 'pm_hatch_3', kind: 'hatch_diagonal', x: MC_DX + 21680, y: STREET_Y_TOP + 62, w: 132, h: 48, orientation: 'ew' },

  // Wyspy kanalizacyjne (klin oraz zaokrąglona P-21) na rozjazdach i przy włączaniu do arterii
  { id: 'pm_isl_wedge_1', kind: 'island_wedge', x: MC_DX + 2180, y: STREET_Y_TOP + 64, w: 100, h: 46, dir: 1 },
  { id: 'pm_isl_round_1', kind: 'island_rounded', x: MC_DX + 3350, y: SOUTH_BLVD_Y_TOP + 54, w: 108, h: 36, dir: -1 },
  { id: 'pm_isl_wedge_2', kind: 'island_wedge', x: MC_DX + 23060, y: STREET_Y_TOP + 64, w: 104, h: 46, dir: 1 },

  // Wydzielone pasy autobusowe BUS (P-22) z podwójną żółtą linią oddzielającą
  { id: 'pm_bus_lane_1', kind: 'bus_lane', x: MC_DX + 1080, y: STREET_Y_BOTTOM - 34, w: 620, h: 30, orientation: 'ew', label: 'BUS' },
  { id: 'pm_bus_lane_2', kind: 'bus_lane', x: MC_DX + 4480, y: STREET_Y_BOTTOM - 34, w: 580, h: 30, orientation: 'ew', label: 'BUS' },
  { id: 'pm_bus_lane_3', kind: 'bus_lane', x: MC_DX + 21450, y: STREET_Y_BOTTOM - 34, w: 640, h: 30, orientation: 'ew', label: 'BUS' },

  // Żółty zakaz zatrzymywania / kratka przeciwblokadowa (przed Szpitalem, Komendą Policji i Szkołą)
  { id: 'pm_nostop_hosp', kind: 'no_stopping_yellow', x: MC_DX + 4675, y: STREET_Y_TOP + 8, w: 120, h: 64 },
  { id: 'pm_nostop_pol', kind: 'no_stopping_yellow', x: MC_DX + 5095, y: STREET_Y_TOP + 8, w: 112, h: 64 },
  { id: 'pm_nostop_mord', kind: 'no_stopping_yellow', x: MC_DX + 23760, y: FAR_SOUTH_Y_TOP + 8, w: 108, h: 58 },

  // Koperty dla niepełnosprawnych (P-20) w zatokach przy Urzędach, Szpitalu, Szkole i Galerii Amber
  { id: 'pm_kop_1', kind: 'disabled_koperta', x: MC_DX + 2750, y: STREET_Y_TOP - 44, w: 54, h: 34 },
  { id: 'pm_kop_2', kind: 'disabled_koperta', x: MC_DX + 4605, y: STREET_Y_TOP - 44, w: 54, h: 34 },
  { id: 'pm_kop_3', kind: 'disabled_koperta', x: MC_DX + 5660, y: FAR_SOUTH_Y_BOTTOM + 36, w: 54, h: 34 },
  { id: 'pm_kop_4', kind: 'disabled_koperta', x: MC_DX + 21660, y: STREET_Y_TOP - 44, w: 54, h: 34 },

  // Progi zwalniające P-25 (białe trójkąty ostrzegawcze przed przejściami i w strefie szkolnej/osiedlowej)
  { id: 'pm_bump_school_w', kind: 'speed_bump', x: MC_DX + 5810, y: FAR_SOUTH_Y_TOP + 8, w: 28, h: FAR_SOUTH_Y_BOTTOM - FAR_SOUTH_Y_TOP - 16 },
  { id: 'pm_bump_school_e', kind: 'speed_bump', x: MC_DX + 6085, y: FAR_SOUTH_Y_TOP + 8, w: 28, h: FAR_SOUTH_Y_BOTTOM - FAR_SOUTH_Y_TOP - 16 },
  { id: 'pm_bump_villa', kind: 'speed_bump', x: MC_DX + 1650, y: FAR_SOUTH_Y_TOP + 8, w: 26, h: FAR_SOUTH_Y_BOTTOM - FAR_SOUTH_Y_TOP - 16 },
  { id: 'pm_bump_lipowa', kind: 'speed_bump', x: MC_DX + 8890, y: 1580 + MC_DY, w: 26, h: 96 },

  // Linia warunkowego zatrzymania P-13 (odwrócone trójkąty) przy wyjazdach z ulic podporządkowanych i posesji
  { id: 'pm_yield_c1_n', kind: 'yield_triangles', x: CROSS_STREET_1_RECT.x + 8, y: STREET_Y_BOTTOM + 8, w: CROSS_STREET_1_RECT.w - 16, h: 14, orientation: 'ew', dir: -1 },
  { id: 'pm_yield_c2_s', kind: 'yield_triangles', x: CROSS_STREET_2_RECT.x + 8, y: SOUTH_BLVD_Y_TOP - 20, w: CROSS_STREET_2_RECT.w - 16, h: 14, orientation: 'ew', dir: 1 },
  { id: 'pm_yield_wside', kind: 'yield_triangles', x: MC_DX + 522, y: SOUTH_BLVD_Y_BOTTOM + 8, w: 64, h: 14, orientation: 'ew', dir: -1 },

  // Linia podwójna przerywana (P-5) na odcinku wielopasmowym w centrum oraz w Nowym Mieście
  { id: 'pm_ddash_1', kind: 'double_dashed', x: MC_DX + 2420, y: (STREET_Y_TOP + STREET_Y_BOTTOM) / 2, w: 460, h: 6, orientation: 'ew' },
  { id: 'pm_ddash_2', kind: 'double_dashed', x: MC_DX + 21840, y: (STREET_Y_TOP + STREET_Y_BOTTOM) / 2, w: 520, h: 6, orientation: 'ew' },

  // Tymczasowa linia żółta (oznakowanie tymczasowe robót drogowych na Alei Parkowej)
  { id: 'pm_temp_yel_1', kind: 'temp_yellow', x: MC_DX + 2940, y: (FAR_SOUTH_Y_TOP + FAR_SOUTH_Y_BOTTOM) / 2, w: 380, h: 5, orientation: 'ew' },
];

