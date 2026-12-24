import {
  A1_X_LEFT,
  A1_X_RIGHT,
  A2_FULL_Y_BOTTOM,
  A2_FULL_Y_TOP,
  A4_Y_BOTTOM,
  A4_Y_TOP,
  DE_DX,
  MC_DX,
  MC_DY,
  NORTH_DY,
  Rect,
  SEA_BEACH_Y_BOTTOM,
  SK_DX,
  SK_DY,
  SK_D1_Y_BOTTOM,
  SK_D1_Y_TOP,
  WORLD_H_45,
  WORLD_W_45,
  WORLD_X_MIN,
  WORLD_Y_MIN,
} from './worldRegionData';

export interface WalkableForestTree {
  x: number;
  y: number;
  r: number;
  kind: 'pine' | 'oak' | 'birch';
}

export interface WalkableForestShrub {
  x: number;
  y: number;
  r: number;
  kind: 'bush' | 'fern' | 'berry';
}

export interface WalkableForestLog {
  x: number;
  y: number;
  len: number;
  angle: number;
}

export interface WalkableHighwayForest {
  id: string;
  name: string;
  highwayBadge: 'A2' | 'A4' | 'A1' | 'S7' | 'S8' | 'D1';
  rect: Rect;
  entranceSide: 'north' | 'south' | 'east' | 'west';
  entranceX: number;
  entranceY: number;
  trees: WalkableForestTree[];
  shrubs: WalkableForestShrub[];
  logs: WalkableForestLog[];
  mushrooms: Array<{ x: number; y: number }>;
}

export interface GiantCorporateCampus {
  id: string;
  name: string;
  sector: string;
  rect: Rect;
  brandHex: string;
  roofHex: string;
  accentHex: string;
  hasHelipad: boolean;
  hasSolarRoof: boolean;
  hallCount: number;
}

export type CountrysideTileKind = 'houses' | 'farmland' | 'corp_zone' | 'nature';

export interface CountrysideHouseSpec {
  x: number;
  y: number;
  w: number;
  h: number;
  roofHex: string;
  facadeHex: string;
  yardHex: string;
  hasGarage: boolean;
  hasFence: boolean;
  roofStyle: 'gable' | 'hip' | 'modern';
  driveSide: 'n' | 's' | 'e' | 'w';
}

export interface CountrysideFieldSpec {
  x: number;
  y: number;
  w: number;
  h: number;
  crop: 'wheat' | 'rapeseed' | 'plowed' | 'corn' | 'meadow';
  horizontalRows: boolean;
  hasBales: boolean;
  hasBarn: boolean;
}

export interface CountrysideCorpHallSpec {
  x: number;
  y: number;
  w: number;
  h: number;
  label: string;
  accentHex: string;
  kind: 'logistics' | 'solar_farm' | 'office_park';
}

export interface CountrysideNatureProp {
  x: number;
  y: number;
  r: number;
  kind: 'grass_tuft' | 'bush' | 'tree_pine' | 'tree_oak' | 'flower_patch';
  hueVariant: number;
}

export interface CountrysideTileContent {
  tx: number;
  ty: number;
  x: number;
  y: number;
  size: number;
  kind: CountrysideTileKind;
  houses: CountrysideHouseSpec[];
  fields: CountrysideFieldSpec[];
  corpHalls: CountrysideCorpHallSpec[];
  props: CountrysideNatureProp[];
}

export const COUNTRYSIDE_TILE_SIZE = 640;

function makeRng(seedInit: number): () => number {
  let s = seedInit >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function hashTile(tx: number, ty: number): number {
  let h = (tx * 374761393 + ty * 668265263) ^ 0x5bf03635;
  h = ((h ^ (h >> 13)) * 1274126177) >>> 0;
  return h;
}

function buildWalkableForest(
  id: string,
  name: string,
  highwayBadge: WalkableHighwayForest['highwayBadge'],
  rect: Rect,
  entranceSide: WalkableHighwayForest['entranceSide'],
  seed: number
): WalkableHighwayForest {
  const rng = makeRng(seed);
  const entranceX =
    entranceSide === 'west'
      ? rect.x
      : entranceSide === 'east'
        ? rect.x + rect.w
        : Math.round(rect.x + rect.w * 0.5);
  const entranceY =
    entranceSide === 'north'
      ? rect.y
      : entranceSide === 'south'
        ? rect.y + rect.h
        : Math.round(rect.y + rect.h * 0.5);

  const isPathClear = (px: number, py: number, pad: number): boolean => {
    // Keep main walkable dirt trail clear from entrance into central clearing
    const cx = rect.x + rect.w * 0.5;
    const cy = rect.y + rect.h * 0.5;
    if (entranceSide === 'north' || entranceSide === 'south') {
      if (Math.abs(px - cx) < 58 + pad) {
        if (entranceSide === 'south' && py >= cy - 40) return false;
        if (entranceSide === 'north' && py <= cy + 40) return false;
      }
    } else {
      if (Math.abs(py - cy) < 58 + pad) {
        if (entranceSide === 'east' && px >= cx - 40) return false;
        if (entranceSide === 'west' && px <= cx + 40) return false;
      }
    }
    // Central mossy clearing
    const dcx = px - cx;
    const dcy = py - cy;
    if (dcx * dcx + dcy * dcy < (95 + pad) * (95 + pad)) return false;
    return true;
  };

  const trees: WalkableForestTree[] = [];
  const treeCount = Math.min(88, Math.max(24, Math.round((rect.w * rect.h) / 36000)));
  for (let i = 0; i < treeCount; i++) {
    const x = Math.round(rect.x + 42 + rng() * Math.max(20, rect.w - 84));
    const y = Math.round(rect.y + 42 + rng() * Math.max(20, rect.h - 84));
    if (!isPathClear(x, y, 22)) continue;
    const roll = rng();
    const kind: WalkableForestTree['kind'] = roll < 0.62 ? 'pine' : roll < 0.88 ? 'oak' : 'birch';
    trees.push({ x, y, r: Math.round(28 + rng() * 18), kind });
  }

  const shrubs: WalkableForestShrub[] = [];
  const shrubCount = Math.min(110, Math.max(30, Math.round((rect.w * rect.h) / 28000)));
  for (let i = 0; i < shrubCount; i++) {
    const x = Math.round(rect.x + 26 + rng() * Math.max(20, rect.w - 52));
    const y = Math.round(rect.y + 26 + rng() * Math.max(20, rect.h - 52));
    if (!isPathClear(x, y, 6)) continue;
    const roll = rng();
    const kind: WalkableForestShrub['kind'] = roll < 0.45 ? 'bush' : roll < 0.8 ? 'fern' : 'berry';
    shrubs.push({ x, y, r: Math.round(10 + rng() * 10), kind });
  }

  const logs: WalkableForestLog[] = [];
  const logCount = Math.min(12, Math.max(4, Math.round((rect.w * rect.h) / 180000)));
  for (let i = 0; i < logCount; i++) {
    const x = Math.round(rect.x + 90 + rng() * Math.max(40, rect.w - 180));
    const y = Math.round(rect.y + 90 + rng() * Math.max(40, rect.h - 180));
    if (!isPathClear(x, y, 16)) continue;
    logs.push({
      x,
      y,
      len: Math.round(38 + rng() * 28),
      angle: rng() * Math.PI,
    });
  }

  const mushrooms: Array<{ x: number; y: number }> = [];
  const mushCount = Math.min(36, Math.max(10, Math.round((rect.w * rect.h) / 90000)));
  for (let i = 0; i < mushCount; i++) {
    mushrooms.push({
      x: Math.round(rect.x + 48 + rng() * Math.max(20, rect.w - 96)),
      y: Math.round(rect.y + 48 + rng() * Math.max(20, rect.h - 96)),
    });
  }

  return { id, name, highwayBadge, rect, entranceSide, entranceX, entranceY, trees, shrubs, logs, mushrooms };
}

// ============================================================================
// WALKABLE FORESTS ALONGSIDE HIGHWAYS (A2, A4, A1, S7, S8, D1)
// Player can walk straight inside from the highway shoulder/MOP along dirt trails!
// ============================================================================
export const WALKABLE_HIGHWAY_FORESTS: WalkableHighwayForest[] = [
  // Autostrada A2 (North & South sides across Poland)
  buildWalkableForest('wf_a2_n1', 'Las Bolimowski (A2)', 'A2', { x: 11800, y: A2_FULL_Y_TOP - 980, w: 2800, h: 900 }, 'south', 1001),
  buildWalkableForest('wf_a2_s1', 'Puszcza Zachodnia (A2)', 'A2', { x: 14600, y: A2_FULL_Y_BOTTOM + 80, w: 3200, h: 960 }, 'north', 1002),
  buildWalkableForest('wf_a2_n2', 'Bór Sochaczewski (A2)', 'A2', { x: 20400, y: A2_FULL_Y_TOP - 1020, w: 3100, h: 940 }, 'south', 1003),
  buildWalkableForest('wf_a2_s2', 'Las Mazowiecki (A2)', 'A2', { x: 23000, y: A2_FULL_Y_BOTTOM + 80, w: 2900, h: 920 }, 'north', 1004),
  buildWalkableForest('wf_a2_s3', 'Las Sękociński (A2)', 'A2', { x: MC_DX + 2600, y: A2_FULL_Y_BOTTOM + 80, w: 2800, h: 920 }, 'north', 1005),
  buildWalkableForest('wf_a2_n3', 'Bór Miński (A2)', 'A2', { x: 36800, y: A2_FULL_Y_TOP - 960, w: 2600, h: 880 }, 'south', 1006),
  buildWalkableForest('wf_a2_s4', 'Las Siedlecki (A2)', 'A2', { x: 43200, y: A2_FULL_Y_BOTTOM + 80, w: 3400, h: 960 }, 'north', 1007),
  buildWalkableForest('wf_a2_n4', 'Puszcza Podlaska (A2)', 'A2', { x: 49200, y: A2_FULL_Y_TOP - 980, w: 3200, h: 900 }, 'south', 1008),
  buildWalkableForest('wf_a2_s5', 'Bór Wschodni (A2)', 'A2', { x: 55400, y: A2_FULL_Y_BOTTOM + 80, w: 3600, h: 980 }, 'north', 1009),
  buildWalkableForest('wf_a2_n5', 'Las Nadgraniczny (A2)', 'A2', { x: 61200, y: A2_FULL_Y_TOP - 960, w: 3000, h: 880 }, 'south', 1010),

  // Autostrada A4 (South Poland)
  buildWalkableForest('wf_a4_n1', 'Bory Dolnośląskie (A4)', 'A4', { x: 13200, y: A4_Y_TOP - 980, w: 3400, h: 900 }, 'south', 2001),
  buildWalkableForest('wf_a4_s1', 'Las Podgórski (A4)', 'A4', { x: 24800, y: A4_Y_BOTTOM + 80, w: 3200, h: 900 }, 'north', 2002),
  buildWalkableForest('wf_a4_n2', 'Las Jurajski (A4)', 'A4', { x: 35600, y: A4_Y_TOP - 940, w: 3000, h: 860 }, 'south', 2003),
  buildWalkableForest('wf_a4_s2', 'Puszcza Karpacka (A4)', 'A4', { x: 45400, y: A4_Y_BOTTOM + 80, w: 3600, h: 940 }, 'north', 2004),
  buildWalkableForest('wf_a4_n3', 'Bór Rzeszowski (A4)', 'A4', { x: 54800, y: A4_Y_TOP - 960, w: 3200, h: 880 }, 'south', 2005),

  // Autostrada A1 (North-South)
  buildWalkableForest('wf_a1_w1', 'Bory Tucholskie (A1)', 'A1', { x: A1_X_LEFT - 1020, y: 12000, w: 940, h: 2800 }, 'east', 3001),
  buildWalkableForest('wf_a1_e1', 'Puszcza Mazurska (A1)', 'A1', { x: A1_X_RIGHT + 80, y: 16800, w: 980, h: 2900 }, 'west', 3002),
  buildWalkableForest('wf_a1_w2', 'Las Piotrkowski (A1)', 'A1', { x: A1_X_LEFT - 980, y: 26800, w: 900, h: 2800 }, 'east', 3003),
  buildWalkableForest('wf_a1_e2', 'Bór Świętokrzyski (A1)', 'A1', { x: A1_X_RIGHT + 80, y: 31200, w: 940, h: 2600 }, 'west', 3004),

  // Ekspresówka S7 & S8
  buildWalkableForest('wf_s7_e1', 'Las Chotomowski (S7)', 'S7', { x: MC_DX + 6820, y: 12400, w: 940, h: 2600 }, 'west', 4001),
  buildWalkableForest('wf_s7_w1', 'Bór Nadarzyński (S7)', 'S7', { x: MC_DX + 5440, y: 26400, w: 940, h: 2600 }, 'east', 4002),
  buildWalkableForest('wf_s8_n1', 'Las Lipowski (S8)', 'S8', { x: MC_DX + 10600, y: MC_DY - 40, w: 2600, h: 860 }, 'south', 4003),
  buildWalkableForest('wf_s8_s1', 'Puszcza Kampinoska (S8)', 'S8', { x: MC_DX + 14800, y: MC_DY + 1320, w: 2800, h: 860 }, 'north', 4004),

  // Germany A2 & Slovakia D1 corridors
  buildWalkableForest('wf_de_a2', 'Brandenburger Wald (A2)', 'A2', { x: -46000, y: A2_FULL_Y_TOP - 1040, w: 4600, h: 960 }, 'south', 5001),
  buildWalkableForest('wf_sk_d1', 'Malokarpatský Les (D1)', 'D1', { x: 73400 + SK_DX, y: SK_D1_Y_BOTTOM + 90, w: 3600, h: 960 }, 'north', 5002),
];

export function getWalkableForestAtPoint(x: number, y: number): WalkableHighwayForest | null {
  for (let i = 0; i < WALKABLE_HIGHWAY_FORESTS.length; i++) {
    const f = WALKABLE_HIGHWAY_FORESTS[i];
    if (x >= f.rect.x && x <= f.rect.x + f.rect.w && y >= f.rect.y && y <= f.rect.y + f.rect.h) {
      return f;
    }
  }
  return null;
}

// ============================================================================
// ZAJAZDY LEŚNE & PARKINGI LEŚNE (Roadside forest rest stops + parking bays)
// ============================================================================
export interface ForestRestAreaSpec {
  id: string;
  name: string;
  roadBadge: string;
  kind: 'zajazd_lesny' | 'parking_lesny';
  bayRect: Rect;
  accessRect: Rect;
  trailRect?: Rect;
  stalls: Rect[];
  shelterPos: { x: number; y: number };
  benchPositions: Array<{ x: number; y: number }>;
  signPos: { x: number; y: number };
  forestId: string;
  forestName: string;
  side: 'north' | 'south' | 'east' | 'west';
  parkSpot: { x: number; y: number; angle: number };
}

function makeHighwayForestRestArea(
  f: WalkableHighwayForest,
  index: number
): ForestRestAreaSpec {
  const isHorizontalCorridor = f.entranceSide === 'north' || f.entranceSide === 'south';
  const kind: ForestRestAreaSpec['kind'] = index % 2 === 0 ? 'zajazd_lesny' : 'parking_lesny';
  const cleanTitle = f.name.replace(/\s*\([^)]+\)\s*$/, '');
  const prefix = kind === 'zajazd_lesny' ? 'Zajazd Leśny' : 'Parking Leśny';

  if (isHorizontalCorridor) {
    // Avoid overlapping DK92 (x=39700..39820) or DK50 / Rondo S8 (x=44160)
    let cx = f.entranceX;
    if (f.id === 'wf_s8_n1') cx = 40120;
    else if (f.id === 'wf_s8_s1') cx = 44540;

    const bayW = 240;
    const bayH = 74;
    const bx = Math.round(cx - bayW * 0.5);

    if (f.entranceSide === 'south') {
      // Forest is north of road; entranceY is bottom of forest
      const roadTopY =
        f.highwayBadge === 'S8'
          ? MC_DY + 1000
          : f.highwayBadge === 'A4'
            ? A4_Y_TOP
            : A2_FULL_Y_TOP;
      const by = Math.max(f.entranceY - 4, roadTopY - 82);
      const accessTop = by + bayH - 4;
      const accessH = Math.max(20, roadTopY - accessTop + 10);
      const bayRect: Rect = { x: bx, y: by, w: bayW, h: bayH };
      const accessRect: Rect = { x: Math.round(cx - 88), y: accessTop, w: 176, h: accessH };
      const trailRect: Rect | undefined =
        by > f.entranceY
          ? { x: Math.round(cx - 24), y: f.entranceY - 8, w: 48, h: by - f.entranceY + 14 }
          : undefined;
      const stalls: Rect[] = [0, 1, 2, 3].map((i) => ({
        x: bx + 16 + i * 54,
        y: by + 10,
        w: 44,
        h: 48,
      }));
      return {
        id: `fra_${f.id}`,
        name: `${prefix} „${cleanTitle}”`,
        roadBadge: f.highwayBadge,
        kind,
        bayRect,
        accessRect,
        trailRect,
        stalls,
        shelterPos: { x: bx + bayW - 32, y: by - 16 },
        benchPositions: [
          { x: bx + 26, y: by - 14 },
          { x: bx + bayW - 76, y: by - 14 },
        ],
        signPos: { x: bx + 34, y: by + bayH + 6 },
        forestId: f.id,
        forestName: f.name,
        side: 'north',
        parkSpot: { x: stalls[1].x + 22, y: stalls[1].y + 24, angle: -Math.PI / 2 },
      };
    } else {
      // Forest is south of road; entranceY is top of forest
      const roadBotY =
        f.highwayBadge === 'S8'
          ? MC_DY + 1240
          : f.highwayBadge === 'A4'
            ? A4_Y_BOTTOM
            : f.highwayBadge === 'D1'
              ? SK_D1_Y_BOTTOM
              : A2_FULL_Y_BOTTOM;
      const by = roadBotY + 8;
      const bayRect: Rect = { x: bx, y: by, w: bayW, h: bayH };
      const accessRect: Rect = { x: Math.round(cx - 88), y: roadBotY - 10, w: 176, h: 24 };
      const trailRect: Rect | undefined =
        f.entranceY > by + bayH
          ? { x: Math.round(cx - 24), y: by + bayH - 4, w: 48, h: f.entranceY - (by + bayH) + 12 }
          : undefined;
      const stalls: Rect[] = [0, 1, 2, 3].map((i) => ({
        x: bx + 16 + i * 54,
        y: by + 16,
        w: 44,
        h: 48,
      }));
      return {
        id: `fra_${f.id}`,
        name: `${prefix} „${cleanTitle}”`,
        roadBadge: f.highwayBadge,
        kind,
        bayRect,
        accessRect,
        trailRect,
        stalls,
        shelterPos: { x: bx + bayW - 32, y: by + bayH + 16 },
        benchPositions: [
          { x: bx + 26, y: by + bayH + 14 },
          { x: bx + bayW - 76, y: by + bayH + 14 },
        ],
        signPos: { x: bx + 34, y: by - 14 },
        forestId: f.id,
        forestName: f.name,
        side: 'south',
        parkSpot: { x: stalls[1].x + 22, y: stalls[1].y + 24, angle: Math.PI / 2 },
      };
    }
  }

  // Vertical corridor (A1, S7)
  const cy = f.entranceY;
  const bayW = 74;
  const bayH = 240;
  const by = Math.round(cy - bayH * 0.5);

  if (f.entranceSide === 'east') {
    // Forest is west of road
    const roadLeftX = f.highwayBadge === 'S7' ? MC_DX + 6460 : A1_X_LEFT;
    const bx = roadLeftX - 82;
    const bayRect: Rect = { x: bx, y: by, w: bayW, h: bayH };
    const accessRect: Rect = { x: roadLeftX - 14, y: Math.round(cy - 88), w: 24, h: 176 };
    const stalls: Rect[] = [0, 1, 2, 3].map((i) => ({
      x: bx + 10,
      y: by + 16 + i * 54,
      w: 48,
      h: 44,
    }));
    return {
      id: `fra_${f.id}`,
      name: `${prefix} „${cleanTitle}”`,
      roadBadge: f.highwayBadge,
      kind,
      bayRect,
      accessRect,
      stalls,
      shelterPos: { x: bx - 16, y: by + bayH - 32 },
      benchPositions: [{ x: bx - 14, y: by + 32 }],
      signPos: { x: bx + bayW + 6, y: by + 32 },
      forestId: f.id,
      forestName: f.name,
      side: 'west',
      parkSpot: { x: stalls[1].x + 24, y: stalls[1].y + 22, angle: Math.PI },
    };
  } else {
    // Forest is east of road
    const roadRightX = f.highwayBadge === 'S7' ? MC_DX + 6740 : A1_X_RIGHT;
    const bx = roadRightX + 8;
    const bayRect: Rect = { x: bx, y: by, w: bayW, h: bayH };
    const accessRect: Rect = { x: roadRightX - 10, y: Math.round(cy - 88), w: 24, h: 176 };
    const stalls: Rect[] = [0, 1, 2, 3].map((i) => ({
      x: bx + 16,
      y: by + 16 + i * 54,
      w: 48,
      h: 44,
    }));
    return {
      id: `fra_${f.id}`,
      name: `${prefix} „${cleanTitle}”`,
      roadBadge: f.highwayBadge,
      kind,
      bayRect,
      accessRect,
      stalls,
      shelterPos: { x: bx + bayW + 16, y: by + bayH - 32 },
      benchPositions: [{ x: bx + bayW + 14, y: by + 32 }],
      signPos: { x: bx - 14, y: by + 32 },
      forestId: f.id,
      forestName: f.name,
      side: 'east',
      parkSpot: { x: stalls[1].x + 24, y: stalls[1].y + 22, angle: 0 },
    };
  }
}

function makeRegionalForestRestArea(cfg: {
  id: string;
  name: string;
  roadBadge: string;
  kind: 'zajazd_lesny' | 'parking_lesny';
  side: 'north' | 'south' | 'east' | 'west';
  roadEdge: number;
  centerAlong: number;
  forestId: string;
  forestName: string;
  trailTargetEdge?: number;
}): ForestRestAreaSpec {
  const { id, name, roadBadge, kind, side, roadEdge, centerAlong, forestId, forestName, trailTargetEdge } = cfg;
  if (side === 'north' || side === 'south') {
    const bayW = 250;
    const bayH = 78;
    const bx = Math.round(centerAlong - bayW * 0.5);
    const by = side === 'north' ? roadEdge - bayH - 8 : roadEdge + 8;
    const accessRect: Rect = {
      x: Math.round(centerAlong - 92),
      y: side === 'north' ? roadEdge - 14 : roadEdge - 10,
      w: 184,
      h: 24,
    };
    const trailRect: Rect | undefined =
      typeof trailTargetEdge === 'number'
        ? side === 'north'
          ? {
              x: Math.round(centerAlong - 22),
              y: Math.min(by, trailTargetEdge) - 10,
              w: 44,
              h: Math.max(24, by - trailTargetEdge + 24),
            }
          : {
              x: Math.round(centerAlong - 22),
              y: by + bayH - 6,
              w: 44,
              h: Math.max(24, trailTargetEdge - (by + bayH) + 24),
            }
        : undefined;
    const stalls: Rect[] = [0, 1, 2, 3].map((i) => ({
      x: bx + 18 + i * 56,
      y: side === 'north' ? by + 10 : by + 18,
      w: 44,
      h: 48,
    }));
    return {
      id,
      name,
      roadBadge,
      kind,
      bayRect: { x: bx, y: by, w: bayW, h: bayH },
      accessRect,
      trailRect,
      stalls,
      shelterPos: {
        x: bx + bayW - 34,
        y: side === 'north' ? by - 22 : by + bayH + 22,
      },
      benchPositions: [
        { x: bx + 28, y: side === 'north' ? by - 16 : by + bayH + 16 },
        { x: bx + bayW - 82, y: side === 'north' ? by - 16 : by + bayH + 16 },
      ],
      signPos: { x: bx + 34, y: side === 'north' ? by + bayH + 6 : by - 14 },
      forestId,
      forestName,
      side,
      parkSpot: {
        x: stalls[1].x + 22,
        y: stalls[1].y + 24,
        angle: side === 'north' ? -Math.PI / 2 : Math.PI / 2,
      },
    };
  }

  // East / West vertical roadside
  const bayW = 78;
  const bayH = 250;
  const by = Math.round(centerAlong - bayH * 0.5);
  const bx = side === 'west' ? roadEdge - bayW - 8 : roadEdge + 8;
  const accessRect: Rect = {
    x: side === 'west' ? roadEdge - 14 : roadEdge - 10,
    y: Math.round(centerAlong - 92),
    w: 24,
    h: 184,
  };
  const trailRect: Rect | undefined =
    typeof trailTargetEdge === 'number'
      ? side === 'west'
        ? {
            x: Math.min(bx, trailTargetEdge) - 10,
            y: Math.round(centerAlong - 22),
            w: Math.max(24, bx - trailTargetEdge + 24),
            h: 44,
          }
        : {
            x: bx + bayW - 6,
            y: Math.round(centerAlong - 22),
            w: Math.max(24, trailTargetEdge - (bx + bayW) + 24),
            h: 44,
          }
      : undefined;
  const stalls: Rect[] = [0, 1, 2, 3].map((i) => ({
    x: side === 'west' ? bx + 10 : bx + 18,
    y: by + 18 + i * 56,
    w: 48,
    h: 44,
  }));
  return {
    id,
    name,
    roadBadge,
    kind,
    bayRect: { x: bx, y: by, w: bayW, h: bayH },
    accessRect,
    trailRect,
    stalls,
    shelterPos: {
      x: side === 'west' ? bx - 22 : bx + bayW + 22,
      y: by + bayH - 34,
    },
    benchPositions: [
      { x: side === 'west' ? bx - 16 : bx + bayW + 16, y: by + 32 },
    ],
    signPos: { x: side === 'west' ? bx + bayW + 6 : bx - 14, y: by + 32 },
    forestId,
    forestName,
    side,
    parkSpot: {
      x: stalls[1].x + 24,
      y: stalls[1].y + 22,
      angle: side === 'west' ? Math.PI : 0,
    },
  };
}

export const FOREST_REST_AREAS: ForestRestAreaSpec[] = [
  ...WALKABLE_HIGHWAY_FORESTS.map((f, idx) => makeHighwayForestRestArea(f, idx)),
  // Regional Zajazdy Leśne & Parkingi Leśne alongside S8 & Lasy Państwowe (FOREST_OBSTACLE_RECTS)
  makeRegionalForestRestArea({
    id: 'fra_s8_lipowa',
    name: 'Zajazd Leśny „S8 Lipowa”',
    roadBadge: 'S8',
    kind: 'zajazd_lesny',
    side: 'south',
    roadEdge: MC_DY + 1240,
    centerAlong: MC_DX + 7950,
    forestId: 'las_lipowa_s8',
    forestName: 'Lasy Państwowe · Bór Lipowski',
    trailTargetEdge: MC_DY + 1340,
  }),
  makeRegionalForestRestArea({
    id: 'fra_s8_brzozowka',
    name: 'Parking Leśny „Brzozówka S8”',
    roadBadge: 'S8',
    kind: 'parking_lesny',
    side: 'south',
    roadEdge: MC_DY + 1240,
    centerAlong: MC_DX + 12760,
    forestId: 'las_brzozowka_s8',
    forestName: 'Lasy Państwowe · Knyszyński Gaj',
    trailTargetEdge: MC_DY + 1340,
  }),
  makeRegionalForestRestArea({
    id: 'fra_s8_sloneczna',
    name: 'Zajazd Leśny „Słoneczna Polana”',
    roadBadge: 'S8',
    kind: 'zajazd_lesny',
    side: 'south',
    roadEdge: MC_DY + 1240,
    centerAlong: MC_DX + 17850,
    forestId: 'las_sloneczna_s8',
    forestName: 'Lasy Państwowe · Puszcza Słoneczna',
    trailTargetEdge: MC_DY + 1340,
  }),
  makeRegionalForestRestArea({
    id: 'fra_dk11_north',
    name: 'Parking Leśny „Bór DK-11 Północ”',
    roadBadge: 'DK11',
    kind: 'parking_lesny',
    side: 'west',
    roadEdge: 11140,
    centerAlong: 9950,
    forestId: 'las_dk11_north',
    forestName: 'Lasy Państwowe · Bór Notecki',
    trailTargetEdge: 11000,
  }),
  makeRegionalForestRestArea({
    id: 'fra_dk11_south',
    name: 'Zajazd Leśny „Dolny Bór DK-11”',
    roadBadge: 'DK11',
    kind: 'zajazd_lesny',
    side: 'west',
    roadEdge: 11140,
    centerAlong: 26400,
    forestId: 'las_dk11_south',
    forestName: 'Lasy Państwowe · Bory Zielone',
    trailTargetEdge: 10800,
  }),
  makeRegionalForestRestArea({
    id: 'fra_dk15_west',
    name: 'Zajazd Leśny „Gaj DK-15”',
    roadBadge: 'DK15',
    kind: 'zajazd_lesny',
    side: 'north',
    roadEdge: 15140,
    centerAlong: 26500,
    forestId: 'las_dk15_west',
    forestName: 'Lasy Państwowe · Puszcza Centralna',
    trailTargetEdge: 14600,
  }),
  makeRegionalForestRestArea({
    id: 'fra_dk15_east',
    name: 'Parking Leśny „Leśniczówka DK-15”',
    roadBadge: 'DK15',
    kind: 'parking_lesny',
    side: 'north',
    roadEdge: 15140,
    centerAlong: 51400,
    forestId: 'las_dk15_east',
    forestName: 'Lasy Państwowe · Bór Wschodni',
    trailTargetEdge: 14720,
  }),
  makeRegionalForestRestArea({
    id: 'fra_s17_czarny_bor',
    name: 'Zajazd Leśny „Czarny Bór S17”',
    roadBadge: 'S17',
    kind: 'zajazd_lesny',
    side: 'east',
    roadEdge: 56320,
    centerAlong: 29900,
    forestId: 'las_czarny_bor',
    forestName: 'Lasy Państwowe · Czarny Bór',
    trailTargetEdge: 57200,
  }),
  makeRegionalForestRestArea({
    id: 'fra_s11_zachod',
    name: 'Parking Leśny „Wielkopolski S11”',
    roadBadge: 'S11',
    kind: 'parking_lesny',
    side: 'west',
    roadEdge: 15680,
    centerAlong: 24600,
    forestId: 'las_s11_zachod',
    forestName: 'Lasy Państwowe · Puszcza Zachodnia',
    trailTargetEdge: 15000,
  }),
  makeRegionalForestRestArea({
    id: 'fra_dw400_sosnowa',
    name: 'Zajazd Leśny „Sosnowa Polana”',
    roadBadge: 'DW400',
    kind: 'zajazd_lesny',
    side: 'north',
    roadEdge: 31740,
    centerAlong: 42620,
    forestId: 'las_dw400_sosnowa',
    forestName: 'Lasy Państwowe · Bór Sosnowy',
    trailTargetEdge: 31320,
  }),
  makeRegionalForestRestArea({
    id: 'fra_dw721_podgorze',
    name: 'Zajazd Leśny „Podgórze DW-721”',
    roadBadge: 'DW721',
    kind: 'zajazd_lesny',
    side: 'north',
    roadEdge: 37900,
    centerAlong: 27600,
    forestId: 'las_dw721_west',
    forestName: 'Lasy Państwowe · Regiel Dolny',
    trailTargetEdge: 37600,
  }),
  makeRegionalForestRestArea({
    id: 'fra_dw721_beskid',
    name: 'Parking Leśny „Beskidzki DW-721”',
    roadBadge: 'DW721',
    kind: 'parking_lesny',
    side: 'north',
    roadEdge: 37900,
    centerAlong: 47000,
    forestId: 'las_dw721_east',
    forestName: 'Lasy Państwowe · Puszcza Beskidzka',
    trailTargetEdge: 37600,
  }),
  makeRegionalForestRestArea({
    id: 'fra_dk28_przelecz',
    name: 'Parking Leśny „Przełęcz Górska DK-28”',
    roadBadge: 'DK28',
    kind: 'parking_lesny',
    side: 'north',
    roadEdge: 40640,
    centerAlong: 46400,
    forestId: 'las_dk28_przelecz',
    forestName: 'Lasy Państwowe · Regiel Górny',
    trailTargetEdge: 40400,
  }),
];

export function getForestRestAreaAtPoint(x: number, y: number, pad = 20): ForestRestAreaSpec | null {
  for (let i = 0; i < FOREST_REST_AREAS.length; i++) {
    const ra = FOREST_REST_AREAS[i];
    const b = ra.bayRect;
    if (x >= b.x - pad && x <= b.x + b.w + pad && y >= b.y - pad && y <= b.y + b.h + pad) {
      return ra;
    }
    const a = ra.accessRect;
    if (x >= a.x - pad && x <= a.x + a.w + pad && y >= a.y - pad && y <= a.y + a.h + pad) {
      return ra;
    }
  }
  return null;
}

export interface ActiveForestDepthHit {
  forestId: string;
  name: string;
  rect: Rect;
  /** 0.25 at forest edge -> 1.0 deep inside the woods (>= 95 px from edge) */
  depth01: number;
}

export function getAnyForestDepthAtPoint(
  x: number,
  y: number,
  extraForestRects?: ReadonlyArray<Rect>
): ActiveForestDepthHit | null {
  for (let i = 0; i < WALKABLE_HIGHWAY_FORESTS.length; i++) {
    const f = WALKABLE_HIGHWAY_FORESTS[i];
    const r = f.rect;
    if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) {
      const edgeDist = Math.min(x - r.x, r.x + r.w - x, y - r.y, r.y + r.h - y);
      const depth01 = Math.min(1, Math.max(0.28, edgeDist / 95));
      return { forestId: f.id, name: f.name, rect: r, depth01 };
    }
  }
  if (extraForestRects) {
    for (let i = 0; i < extraForestRects.length; i++) {
      const r = extraForestRects[i];
      if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) {
        const edgeDist = Math.min(x - r.x, r.x + r.w - x, y - r.y, r.y + r.h - y);
        const depth01 = Math.min(1, Math.max(0.28, edgeDist / 95));
        return {
          forestId: `forest_state_${i}`,
          name: 'Las Państwowy · Teren Leśny',
          rect: r,
          depth01,
        };
      }
    }
  }
  return null;
}

// ============================================================================
// GIANT CORPORATE CAMPUSES & MEGA-FIRMY (poza miastem pomiędzy drogami)
// ============================================================================
export const GIANT_CORPORATE_CAMPUSES: GiantCorporateCampus[] = [
  { id: 'corp_1', name: 'VOLTA GIGAFACTORY', sector: 'Akumulatory EV & AI', rect: { x: 10800, y: 17600, w: 2400, h: 1500 }, brandHex: '#0ea5e9', roofHex: '#0f172a', accentHex: '#38bdf8', hasHelipad: true, hasSolarRoof: true, hallCount: 3 },
  { id: 'corp_2', name: 'EURO-LOGISTIK MEGA HUB', sector: 'Centrum Logistyczne TIR', rect: { x: 19600, y: 16400, w: 2800, h: 1700 }, brandHex: '#f59e0b', roofHex: '#1e293b', accentHex: '#fbbf24', hasHelipad: true, hasSolarRoof: true, hallCount: 4 },
  { id: 'corp_3', name: 'ORLEN ENERGY CAMPUS', sector: 'Energia & Petrochemia', rect: { x: 24200, y: 14600, w: 2200, h: 1500 }, brandHex: '#ef4444', roofHex: '#1f2937', accentHex: '#f87171', hasHelipad: true, hasSolarRoof: false, hallCount: 3 },
  { id: 'corp_4', name: 'SOLARIS MOBILITY HQ', sector: 'Fabryka Autobusów & Pojazdów', rect: { x: 11200, y: 27400, w: 2500, h: 1600 }, brandHex: '#22c55e', roofHex: '#0f172a', accentHex: '#4ade80', hasHelipad: true, hasSolarRoof: true, hallCount: 3 },
  { id: 'corp_5', name: 'AUTO-TECH POLSKA', sector: 'Robotyka & Motoryzacja', rect: { x: 22400, y: 29400, w: 2600, h: 1550 }, brandHex: '#6366f1', roofHex: '#1e1b4b', accentHex: '#818cf8', hasHelipad: true, hasSolarRoof: true, hallCount: 3 },
  { id: 'corp_6', name: 'CYBERDATA EUROPE', sector: 'Centrum Danych & Chmura', rect: { x: 37200, y: 26600, w: 2300, h: 1500 }, brandHex: '#06b6d4', roofHex: '#082f49', accentHex: '#22d3ee', hasHelipad: true, hasSolarRoof: true, hallCount: 2 },
  { id: 'corp_7', name: 'MED-PHARMA GROUP', sector: 'Farmacja & Laboratoria', rect: { x: 43800, y: 16200, w: 2400, h: 1450 }, brandHex: '#10b981', roofHex: '#064e3b', accentHex: '#6ee7b7', hasHelipad: true, hasSolarRoof: true, hallCount: 3 },
  { id: 'corp_8', name: 'NORDIC STEEL POLSKA', sector: 'Huta & Konstrukcje Stalowe', rect: { x: 50400, y: 27600, w: 2900, h: 1650 }, brandHex: '#f97316', roofHex: '#1c1917', accentHex: '#fb923c', hasHelipad: false, hasSolarRoof: false, hallCount: 4 },
  { id: 'corp_9', name: 'AGRO-CORP CENTRAL', sector: 'Przetwórstwo & Magazyny', rect: { x: 31200, y: 31400, w: 2300, h: 1400 }, brandHex: '#84cc16', roofHex: '#1a2e05', accentHex: '#a3e635', hasHelipad: false, hasSolarRoof: true, hallCount: 3 },
  { id: 'corp_10', name: 'BALTIC CARGO CORP', sector: 'Spedycja Międzynarodowa', rect: { x: 44600, y: 8200, w: 2600, h: 1600 }, brandHex: '#2563eb', roofHex: '#172554', accentHex: '#60a5fa', hasHelipad: true, hasSolarRoof: true, hallCount: 4 },
  { id: 'corp_11', name: 'SOLARGRID EUROPE', sector: 'Odnawialne Źródła Energii', rect: { x: 16600, y: 7400, w: 2500, h: 1500 }, brandHex: '#eab308', roofHex: '#1e293b', accentHex: '#facc15', hasHelipad: false, hasSolarRoof: true, hallCount: 2 },
  { id: 'corp_12', name: 'TRANS-EUROPE EXPRESS', sector: 'Terminal Kolejowo-Drogowy', rect: { x: 58800, y: 18400, w: 2700, h: 1600 }, brandHex: '#dc2626', roofHex: '#18181b', accentHex: '#f87171', hasHelipad: true, hasSolarRoof: true, hallCount: 4 },
  { id: 'corp_13', name: 'AERO-DYNAMICS PL', sector: 'Przemysł Lotniczy & Kosmiczny', rect: { x: 35600, y: 32000, w: 2500, h: 1500 }, brandHex: '#8b5cf6', roofHex: '#1e1b4b', accentHex: '#c4b5fd', hasHelipad: true, hasSolarRoof: true, hallCount: 2 },
  { id: 'corp_14', name: 'CARPATHIA INDUSTRY', sector: 'Grupa Przemysłowa Południe', rect: { x: 38200, y: 36800, w: 2400, h: 1450 }, brandHex: '#14b8a6', roofHex: '#134e4a', accentHex: '#5eead4', hasHelipad: true, hasSolarRoof: false, hallCount: 3 },
  { id: 'corp_15', name: 'BRANDENBURG GIGAPARK', sector: 'Industriepark Ost DE', rect: { x: -34000, y: 16400, w: 3200, h: 1900 }, brandHex: '#3b82f6', roofHex: '#0f172a', accentHex: '#93c5fd', hasHelipad: true, hasSolarRoof: true, hallCount: 4 },
  { id: 'corp_16', name: 'ALPINA LOGISTICS SK', sector: 'Logistické Centrum D1', rect: { x: 24000, y: 50000 + (SK_DY - 32920), w: 2700, h: 1600 }, brandHex: '#ec4899', roofHex: '#1e293b', accentHex: '#f9a8d4', hasHelipad: true, hasSolarRoof: true, hallCount: 3 },
];

// City exclusion rectangles so procedural countryside never overwrites cities or coastal beaches
const CITY_EXCLUSION_RECTS: Rect[] = [
  // Warszawa core & immediate urban perimeter
  { x: MC_DX - 900, y: MC_DY - 700, w: 8200, h: 4200 },
  // Nowe Miasto (East city)
  { x: MC_DX + 18800, y: MC_DY - 600, w: 5800, h: 3600 },
  // Lipowa, Brzozówka, Słoneczna villages
  { x: MC_DX + 8800, y: MC_DY + 200, w: 2800, h: 1600 },
  { x: MC_DX + 14400, y: MC_DY + 200, w: 2400, h: 1600 },
  { x: MC_DX + 16200, y: MC_DY + 1900, w: 2400, h: 1200 },
  // Miasto Zachodnie (Toruń/west hub)
  { x: 13800, y: 14400, w: 4200, h: 2800 },
  // Miasto Wschodnie (Katowice/east hub)
  { x: 53600, y: 13600, w: 4400, h: 2800 },
  // Miasto Górskie & Zakopane foothill towns
  { x: 16400, y: 37200, w: 4200, h: 2400 },
  { x: 54000, y: 37200, w: 4000, h: 2200 },
  // Miasto Północne (Baltic coast hub)
  { x: 34200, y: 3200 + NORTH_DY, w: 10200, h: 4600 },
  // Berlin, Lindendorf, Grünwald (DE)
  { x: -7800 + DE_DX, y: 14600, w: 7200, h: 15600 },
  // Bratysława, Horná Dolina, Tatranská Ves (SK)
  { x: 76000 + SK_DX, y: 14400 + SK_DY, w: 8600, h: 15600 },
];

function rectsOverlap(a: Rect, b: Rect, pad = 0): boolean {
  return (
    a.x < b.x + b.w + pad &&
    a.x + a.w > b.x - pad &&
    a.y < b.y + b.h + pad &&
    a.y + a.h > b.y - pad
  );
}

const HOUSE_ROOFS = ['#991b1b', '#7c2d12', '#334155', '#475569', '#1e3a5f', '#78350f', '#14532d', '#44403c', '#9a3412'];
const HOUSE_FACADES = ['#f8fafc', '#fef3c7', '#e2e8f0', '#ffedd5', '#f1f5f9', '#fef9c3', '#e7e5e4', '#dbeafe'];
const YARD_COLORS = ['#3f6c36', '#45763a', '#4d7c3f', '#3d6938'];
const SATELLITE_CORP_NAMES = [
  'LOGI-POL',
  'EURO-MAGAZYN',
  'AGRO-TRANS',
  'SOLAR-PARK',
  'TECH-HUB',
  'FLEX-CARGO',
  'ECO-ENERGY',
  'STAL-BUD',
  'MEGA-HALE',
  'AUTO-SERWIS',
  'NORD-PACK',
  'BIO-FARM',
];
const SATELLITE_ACCENTS = ['#38bdf8', '#f59e0b', '#22c55e', '#a855f7', '#ef4444', '#14b8a6'];

const tileCache = new Map<string, CountrysideTileContent>();
const MAX_CACHED_TILES = 600;

export function getCountrysideTileContent(
  tx: number,
  ty: number,
  isBlockedRect: (r: Rect) => boolean
): CountrysideTileContent {
  const key = `${tx},${ty}`;
  const cached = tileCache.get(key);
  if (cached) return cached;

  const size = COUNTRYSIDE_TILE_SIZE;
  const x = tx * size;
  const y = ty * size;
  const tileRect: Rect = { x, y, w: size, h: size };

  const rng = makeRng(hashTile(tx, ty));
  const houses: CountrysideHouseSpec[] = [];
  const fields: CountrysideFieldSpec[] = [];
  const corpHalls: CountrysideCorpHallSpec[] = [];
  const props: CountrysideNatureProp[] = [];

  // Skip Baltic Sea / ocean, world outer edges, and major city boxes
  const inWorld =
    x + size > WORLD_X_MIN + 200 &&
    x < WORLD_W_45 - 200 &&
    y > SEA_BEACH_Y_BOTTOM + 120 &&
    y + size < WORLD_H_45 - 200;

  let blockedByCity = false;
  if (inWorld) {
    for (let i = 0; i < CITY_EXCLUSION_RECTS.length; i++) {
      if (rectsOverlap(tileRect, CITY_EXCLUSION_RECTS[i], 80)) {
        blockedByCity = true;
        break;
      }
    }
    if (!blockedByCity) {
      for (let i = 0; i < GIANT_CORPORATE_CAMPUSES.length; i++) {
        if (rectsOverlap(tileRect, GIANT_CORPORATE_CAMPUSES[i].rect, 60)) {
          blockedByCity = true;
          break;
        }
      }
    }
    if (!blockedByCity) {
      for (let i = 0; i < WALKABLE_HIGHWAY_FORESTS.length; i++) {
        if (rectsOverlap(tileRect, WALKABLE_HIGHWAY_FORESTS[i].rect, 40)) {
          blockedByCity = true;
          break;
        }
      }
    }
  }

  let kind: CountrysideTileKind = 'nature';

  if (inWorld && !blockedByCity) {
    const roll = rng();
    if (roll < 0.42) kind = 'houses';
    else if (roll < 0.74) kind = 'farmland';
    else if (roll < 0.81) kind = 'corp_zone';
    else kind = 'nature';

    if (kind === 'houses') {
      const slotCount = 4 + Math.floor(rng() * 3); // 4..6 candidate houses per tile
      const cols = slotCount > 4 ? 3 : 2;
      const rows = 2;
      const cellW = size / cols;
      const cellH = size / rows;
      let idx = 0;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          if (idx++ >= slotCount) break;
          const pad = 26;
          const hw = Math.round(78 + rng() * 52);
          const hh = Math.round(62 + rng() * 42);
          const hx = Math.round(x + c * cellW + pad + rng() * Math.max(8, cellW - hw - pad * 2));
          const hy = Math.round(y + r * cellH + pad + rng() * Math.max(8, cellH - hh - pad * 2));
          const lotRect: Rect = { x: hx - 22, y: hy - 22, w: hw + 44, h: hh + 44 };
          if (!isBlockedRect(lotRect)) {
            houses.push({
              x: hx,
              y: hy,
              w: hw,
              h: hh,
              roofHex: HOUSE_ROOFS[Math.floor(rng() * HOUSE_ROOFS.length)],
              facadeHex: HOUSE_FACADES[Math.floor(rng() * HOUSE_FACADES.length)],
              yardHex: YARD_COLORS[Math.floor(rng() * YARD_COLORS.length)],
              hasGarage: rng() < 0.65,
              hasFence: rng() < 0.78,
              roofStyle: rng() < 0.5 ? 'gable' : rng() < 0.8 ? 'hip' : 'modern',
              driveSide: (['s', 'n', 'w', 'e'] as const)[Math.floor(rng() * 4)],
            });
          }
        }
      }
      // Scatter lush garden trees & bushes around houses (never near roads)
      for (let i = 0; i < 14; i++) {
        const px = Math.round(x + 22 + rng() * (size - 44));
        const py = Math.round(y + 22 + rng() * (size - 44));
        if (isBlockedRect({ x: px - 34, y: py - 34, w: 68, h: 68 })) continue;
        let overlapsHouse = false;
        for (const h of houses) {
          if (px > h.x - 16 && px < h.x + h.w + 16 && py > h.y - 16 && py < h.y + h.h + 16) {
            overlapsHouse = true;
            break;
          }
        }
        if (overlapsHouse) continue;
        const pRoll = rng();
        props.push({
          x: px,
          y: py,
          r: Math.round(8 + rng() * 14),
          kind: pRoll < 0.35 ? 'bush' : pRoll < 0.62 ? 'grass_tuft' : pRoll < 0.82 ? 'tree_oak' : 'flower_patch',
          hueVariant: Math.floor(rng() * 3),
        });
      }
    } else if (kind === 'farmland') {
      const crops: CountrysideFieldSpec['crop'][] = ['wheat', 'rapeseed', 'plowed', 'corn', 'meadow'];
      const splitVert = rng() < 0.5;
      const plots: Rect[] = splitVert
        ? [
            { x: x + 28, y: y + 28, w: size * 0.5 - 40, h: size - 56 },
            { x: x + size * 0.5 + 12, y: y + 28, w: size * 0.5 - 40, h: size - 56 },
          ]
        : [
            { x: x + 28, y: y + 28, w: size - 56, h: size * 0.5 - 40 },
            { x: x + 28, y: y + size * 0.5 + 12, w: size - 56, h: size * 0.5 - 40 },
          ];
      for (const p of plots) {
        if (!isBlockedRect(p)) {
          const crop = crops[Math.floor(rng() * crops.length)];
          fields.push({
            x: p.x,
            y: p.y,
            w: p.w,
            h: p.h,
            crop,
            horizontalRows: rng() < 0.6,
            hasBales: crop === 'wheat' && rng() < 0.85,
            hasBarn: rng() < 0.25,
          });
        }
      }
      // Hedgerow bushes & trees bordering field edges
      for (let i = 0; i < 12; i++) {
        const edge = i % 2 === 0;
        const px = edge ? x + 12 + rng() * (size - 24) : x + (rng() < 0.5 ? 14 : size - 14);
        const py = edge ? y + (rng() < 0.5 ? 14 : size - 14) : y + 12 + rng() * (size - 24);
        if (isBlockedRect({ x: px - 34, y: py - 34, w: 68, h: 68 })) continue;
        props.push({
          x: Math.round(px),
          y: Math.round(py),
          r: Math.round(10 + rng() * 14),
          kind: rng() < 0.55 ? 'bush' : rng() < 0.8 ? 'tree_pine' : 'grass_tuft',
          hueVariant: Math.floor(rng() * 3),
        });
      }
    } else if (kind === 'corp_zone') {
      const cw = Math.round(280 + rng() * 190);
      const ch = Math.round(170 + rng() * 120);
      const cx = Math.round(x + (size - cw) * 0.5);
      const cy = Math.round(y + (size - ch) * 0.5);
      const lotRect: Rect = { x: cx - 32, y: cy - 32, w: cw + 64, h: ch + 64 };
      if (!isBlockedRect(lotRect)) {
        const corpKind: CountrysideCorpHallSpec['kind'] =
          rng() < 0.5 ? 'logistics' : rng() < 0.78 ? 'office_park' : 'solar_farm';
        corpHalls.push({
          x: cx,
          y: cy,
          w: cw,
          h: ch,
          label: SATELLITE_CORP_NAMES[Math.floor(rng() * SATELLITE_CORP_NAMES.length)],
          accentHex: SATELLITE_ACCENTS[Math.floor(rng() * SATELLITE_ACCENTS.length)],
          kind: corpKind,
        });
      }
    }

    // Fallback: if nothing could be placed on this stretch (houses/fields/corp blocked by nearby road edges),
    // replace empty space with lush grass tufts, bushes (krzewy), and trees (drzewa)!
    const isSparse = houses.length === 0 && fields.length === 0 && corpHalls.length === 0;
    const fillerCount = isSparse ? 34 : kind === 'nature' ? 32 : 8;
    for (let i = 0; i < fillerCount; i++) {
      const px = Math.round(x + 20 + rng() * (size - 40));
      const py = Math.round(y + 20 + rng() * (size - 40));
      if (isBlockedRect({ x: px - 38, y: py - 38, w: 76, h: 76 })) continue;
      if (corpHalls.some((c) => px > c.x - 24 && px < c.x + c.w + 24 && py > c.y - 24 && py < c.y + c.h + 24)) {
        continue;
      }
      const pRoll = rng();
      props.push({
        x: px,
        y: py,
        r: Math.round(pRoll < 0.35 ? 10 + rng() * 10 : pRoll < 0.65 ? 14 + rng() * 12 : 20 + rng() * 14),
        kind:
          pRoll < 0.28
            ? 'grass_tuft'
            : pRoll < 0.56
              ? 'bush'
              : pRoll < 0.72
                ? 'flower_patch'
                : pRoll < 0.87
                  ? 'tree_pine'
                  : 'tree_oak',
        hueVariant: Math.floor(rng() * 3),
      });
    }
  }

  const content: CountrysideTileContent = {
    tx,
    ty,
    x,
    y,
    size,
    kind,
    houses,
    fields,
    corpHalls,
    props,
  };

  if (tileCache.size >= MAX_CACHED_TILES) {
    const firstKey = tileCache.keys().next().value;
    if (firstKey !== undefined) tileCache.delete(firstKey);
  }
  tileCache.set(key, content);
  return content;
}
