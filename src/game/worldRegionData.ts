export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Vec2 {
  x: number;
  y: number;
}

// ============================================================================
// 200 KM UNIFIED POLISH REGION WORLD CONSTANTS & REAL-WORLD DISTANCE SCALE
// ============================================================================
// Main Polish region spans x: 8000..68000 (60,000 px = exactly 200.0 km road scale)
// Foreign extended road corridors protrude physically outside the baseplate:
//   - LEFT  (NIEMCY):   x: 0..8000     (A2, A4, DK-92 — no Poland terrain underneath)
//   - RIGHT (SŁOWACJA): x: 68000..76000 (A2/E30, A4, DK-28 — border plaza & export hub)
export const WORLD_W_45 = 76000;
export const WORLD_H_45 = 46000;

export const MAIN_REGION_X_MIN = 8000;
export const MAIN_REGION_X_MAX = 68000;
export const MAIN_REGION_Y_MIN = 0;
export const MAIN_REGION_Y_MAX = 46000;
export const MAIN_REGION_BOUNDS: Rect = {
  x: MAIN_REGION_X_MIN,
  y: MAIN_REGION_Y_MIN,
  w: MAIN_REGION_X_MAX - MAIN_REGION_X_MIN,
  h: MAIN_REGION_Y_MAX - MAIN_REGION_Y_MIN,
};

export const WORLD_KM_SPAN = 200;
export const PX_PER_KM = (MAIN_REGION_X_MAX - MAIN_REGION_X_MIN) / WORLD_KM_SPAN; // 300 px = 1.0 km
export const KM_PER_PX = 1 / PX_PER_KM; // ~0.003333 km per world px (3.33 m/px)

export function worldPxToKm(px: number): number {
  return Math.max(0, px) * KM_PER_PX;
}

export function kmToWorldPx(km: number): number {
  return Math.max(0, km) * PX_PER_KM;
}

export function formatDistanceKm(px: number): string {
  const km = worldPxToKm(px);
  if (km < 1) {
    return `${Math.max(10, Math.round(km * 1000 / 10) * 10)} m`;
  }
  return km >= 10 ? `${km.toFixed(0)} km` : `${km.toFixed(1)} km`;
}

// Legacy heartland shift so Warszawa (core city 0..5620) sits dead-center
// inside the 200 km region while preserving every home, shop, bank, dealership & MORD route.
export const MC_DX = 28000;
export const MC_DY = 18500;

// Baltic Sea is on the NORTHERN edge of the region (matching Poland & reference map)
export const SEA_IS_NORTH = true;
export const SEA_WATER_Y_TOP = 0;
export const SEA_WATER_Y_BOTTOM = 4200;
export const SEA_BEACH_Y_TOP = 4200;
export const SEA_BEACH_Y_BOTTOM = 5180;

export interface WorldRiverSpec {
  id: string;
  name: string;
  rect: Rect;
  bankMargin: number;
}

export interface WorldBridgeSpec {
  id: string;
  name: string;
  roadBadge: string;
  rect: Rect;
  axis: 'ns' | 'ew';
}

export interface WorldViaductSpec {
  id: string;
  name: string;
  upperRoadBadge: string;
  lowerRoadBadge: string;
  rect: Rect;
  upperAxis: 'ns' | 'ew';
}

export interface WorldTollBoothSpec {
  id: string;
  name: string;
  highway: 'A1' | 'A2' | 'A4';
  feePln: number;
  rect: Rect;
  axis: 'ns' | 'ew';
}

export interface WorldDirectionSignSpec {
  id: string;
  x: number;
  y: number;
  kind: 'motorway' | 'express' | 'national' | 'local' | 'motorway_blue' | 'voivodeship_yellow';
  routeCode: string;
  title: string;
  subtitle: string;
  lines: string[];
}

export interface WorldMockupBuildingSpec {
  id: string;
  city: 'main' | 'torun' | 'katowice' | 'ustka' | 'gdansk' | 'zakopane' | 'gryfow';
  rect: Rect;
  roofHex: string;
  facadeHex: string;
  accentHex: string;
  label: string;
  kind: 'tenement' | 'tower' | 'factory' | 'chalet' | 'port_crane' | 'warehouse';
}

export interface WorldFieldSpec extends Rect {
  id: string;
  rect: Rect;
  crop: 'wheat' | 'rapeseed' | 'meadow' | 'plowed' | 'orchard';
  kind: 'wheat' | 'rapeseed' | 'meadow' | 'plowed' | 'orchard';
}

export interface WorldMountainMassifSpec {
  id: string;
  name: string;
  rect: Rect;
  peakHeightLabel: string;
  elevationM: number;
  snowCap: boolean;
  hasSnowCap: boolean;
}

export interface WorldSettlementSpec {
  id: string;
  name: string;
  kind: 'capital' | 'city' | 'village';
  x: number;
  y: number;
  radiusPx: number;
  description: string;
}

export interface ForeignBorderCorridorSpec {
  id: string;
  country: 'NIEMCY' | 'SŁOWACJA';
  side: 'west' | 'east';
  roadCode: 'A2' | 'A4' | 'DK92' | 'DK28';
  label: string;
  rect: Rect;
  borderLineX: number;
  destinationHint: string;
}

// ============================================================================
// EXACT SETTLEMENT LAYOUT: 1 MAIN CITY + 4 SMALL CITIES + 3 SMALL VILLAGES
// ============================================================================
export const WORLD_SETTLEMENTS: WorldSettlementSpec[] = [
  // 1 Main City (Central)
  {
    id: 'warszawa',
    name: 'Warszawa',
    kind: 'capital',
    x: MC_DX + 2810, // 30810
    y: MC_DY + 960, // 19460
    radiusPx: 3200,
    description: 'Główna metropolia w centrum regionu — centrum finansowe, szkoły, salony, bank i komenda.',
  },
  // Exactly 4 Small Cities
  {
    id: 'miasto_polnocne',
    name: 'Miasto Północne',
    kind: 'city',
    x: 36800,
    y: 6200,
    radiusPx: 2100,
    description: 'Nadmorskie miasto portowe przy Bałtyku — molo, latarnia, plaża i północny koniec A1.',
  },
  {
    id: 'miasto_zachodnie',
    name: 'Miasto Zachodnie',
    kind: 'city',
    x: 15800,
    y: 16200,
    radiusPx: 1950,
    description: 'Zachodni ośrodek regionu przy S11 i drodze na Niemcy.',
  },
  {
    id: 'miasto_wschodnie',
    name: 'Miasto Wschodnie',
    kind: 'city',
    x: 56200,
    y: 15200,
    radiusPx: 1950,
    description: 'Wschodnie miasto usługowo-przemysłowe przy S17 i DK-15.',
  },
  {
    id: 'miasto_gorskie',
    name: 'Miasto Górskie',
    kind: 'city',
    x: 18600,
    y: 35600,
    radiusPx: 2050,
    description: 'Podgórskie miasto na skrzyżowaniu A4, S8 i tras prowadzących w góry na południu.',
  },
  // Exactly 3 Small Villages
  {
    id: 'wies_zielona',
    name: 'Wieś Zielona',
    kind: 'village',
    x: 22200,
    y: 19400,
    radiusPx: 1100,
    description: 'Spokojna wieś rolnicza między Miastem Zachodnim a Warszawą.',
  },
  {
    id: 'wies_lesna',
    name: 'Wieś Leśna',
    kind: 'village',
    x: 47200,
    y: 15200,
    radiusPx: 1100,
    description: 'Leśna osada między Warszawą a Miastem Wschodnim.',
  },
  {
    id: 'wies_dolna',
    name: 'Wieś Dolna',
    kind: 'village',
    x: 41000,
    y: 31800,
    radiusPx: 1100,
    description: 'Mała wieś na południu, przy A1/DW-400 niedaleko podnóża gór.',
  },
];

// ============================================================================
// REGIONAL MOTORWAYS (A1, A2, A4), EXPRESSWAYS (S7, S8, S11, S17) & ROADS
// ============================================================================

// Coast-to-Coast Paid Autostrada A2 (y: 21920..22240, center y = 22080)
// Extends physically outside the Poland baseplate to NIEMCY (left) & SŁOWACJA/E30 (right)
export const A2_FULL_Y_TOP = MC_DY + 3420; // 21920
export const A2_FULL_Y_BOTTOM = MC_DY + 3740; // 22240
export const A2_WEST_EXT_RECT: Rect = { x: 0, y: A2_FULL_Y_TOP, w: MC_DX + 8, h: 320 }; // NIEMCY (0) -> Warszawa West Ring (28008)
export const A2_EAST_EXT_RECT: Rect = { x: MC_DX + 25600, y: A2_FULL_Y_TOP, w: MAIN_REGION_X_MAX - (MC_DX + 25600), h: 320 }; // 53600..68000

// Far-East Border Approach Highway & International Customs Complex (SŁOWACJA / E30)
// Sits physically outside the main Poland region edge (x: 68000..76000)
export const BORDER_ROAD_START_X = MAIN_REGION_X_MAX; // 68000
export const BORDER_ROAD_END_X = 75800;
export const BORDER_CHECKPOINT_LINE_X = 72000;
export const BORDER_FOREIGN_START_X = 72400;
export const BORDER_HIGHWAY_RECT: Rect = {
  x: BORDER_ROAD_START_X,
  y: A2_FULL_Y_TOP,
  w: BORDER_ROAD_END_X - BORDER_ROAD_START_X,
  h: 320,
};
export const BORDER_PLAZA_RECT: Rect = {
  x: 70840,
  y: A2_FULL_Y_TOP - 300,
  w: 2300,
  h: 920,
};
export const BORDER_INSPECTION_BAY_RECT: Rect = {
  x: 71300,
  y: A2_FULL_Y_TOP - 260,
  w: 1320,
  h: 250,
};
export const BORDER_SOUTH_PARKING_RECT: Rect = {
  x: 71300,
  y: A2_FULL_Y_BOTTOM + 10,
  w: 1320,
  h: 250,
};
export const BORDER_BOOTH_TRIGGER_RECT: Rect = {
  x: 71640,
  y: A2_FULL_Y_TOP - 10,
  w: 440,
  h: 340,
};
export const BORDER_DROPOFF_COMPOUND_RECT: Rect = {
  x: 73900,
  y: A2_FULL_Y_TOP - 360,
  w: 920,
  h: 360,
};
export const BORDER_DROPOFF_PAD_RECT: Rect = {
  x: 73950,
  y: A2_FULL_Y_TOP - 60,
  w: 820,
  h: 390,
};
export const BORDER_TURNAROUND_RECT: Rect = {
  x: 75100,
  y: A2_FULL_Y_TOP - 80,
  w: 680,
  h: 480,
};

// Southern Paid Autostrada A4 (y: 35500..35820, center y = 35660)
// Spans NIEMCY (x=0) -> Miasto Górskie -> S8/S7/A1/S17/DK-58 -> SŁOWACJA (x=76000)
export const A4_Y_TOP = 35500;
export const A4_Y_BOTTOM = 35820;
export const A4_CENTER_Y = 35660;
export const A4_MAIN_RECT: Rect = { x: 0, y: A4_Y_TOP, w: WORLD_W_45, h: 320 };
export const A4_WB_LANES = [35536, 35584] as const;
export const A4_EB_LANES = [35736, 35784] as const;

// North-South Paid Autostrada A1 (x: 40840..41160, center x = 41000)
// Connects Miasto Północne (Baltic coast) -> A2 -> Wieś Dolna -> A4 -> Southern Mountain Pass
export const A1_X_LEFT = 40840;
export const A1_X_RIGHT = 41160;
export const A1_CENTER_X = 41000;
export const A1_Y_TOP = 5400;
export const A1_Y_BOTTOM = 40760;
export const A1_SB_LANES = [40870, 40912, 40954] as const;
export const A1_NB_LANES = [41046, 41088, 41130] as const;
export const A1_RECT: Rect = { x: A1_X_LEFT, y: A1_Y_TOP, w: 320, h: A1_Y_BOTTOM - A1_Y_TOP };

// Free Expressway S7 North Extension (Baltic coast -> Warszawa S7) & South Extension (A2 -> A4 -> Mountains)
export const S7_NORTH_EXT_RECT: Rect = {
  x: MC_DX + 6460, // 34460
  y: 5400,
  w: 280,
  h: MC_DY + 388 - 5400,
};
export const S7_SOUTH_EXT_RECT: Rect = {
  x: MC_DX + 6460, // 34460
  y: A2_FULL_Y_BOTTOM,
  w: 280,
  h: 40760 - A2_FULL_Y_BOTTOM,
};

// Free Expressway S8 West & East Connectors (Miasto Górskie <-> Warszawa <-> Miasto Wschodnie <-> East Border)
// Connects seamlessly with legacy Warszawa S8 (y: MC_DY+1020..1240 = 19520..19740)
export const S8_WEST_VERT_RECT: Rect = { x: 18460, y: 24940, w: 240, h: A4_Y_BOTTOM - 24940 }; // Miasto Górskie up toward Warszawa
export const S8_WEST_HORIZ_RECT: Rect = { x: 18460, y: 24940, w: MC_DX - 18460 + 240, h: 240 }; // jog east to Warszawa West Ring
export const S8_WEST_APPROACH_RECT: Rect = { x: MC_DX + 8, y: MC_DY + 1020, w: 240, h: 24940 - (MC_DY + 1020) };
export const S8_EAST_TO_CITY_RECT: Rect = { x: 53600, y: MC_DY + 1020, w: 2740, h: 220 }; // Warszawa East -> S17/Miasto Wschodnie
export const S8_EAST_NORTH_SPUR_RECT: Rect = { x: 56080, y: 15140, w: 240, h: MC_DY + 1240 - 15140 };

// Free Expressway S11 (West North-South corridor: Baltic Coast -> Miasto Zachodnie -> A2 -> Miasto Górskie -> Mountains)
export const S11_X_LEFT = 15680;
export const S11_X_RIGHT = 15920;
export const S11_CENTER_X = 15800;
export const S11_SB_LANES = [15714, 15762] as const;
export const S11_NB_LANES = [15838, 15886] as const;
export const S11_RECT: Rect = { x: S11_X_LEFT, y: 5400, w: 240, h: 40760 - 5400 };

// Free Expressway S17 (East North-South corridor: Baltic Coast -> Miasto Wschodnie -> A2 -> A4 -> Mountains)
export const S17_X_LEFT = 56080;
export const S17_X_RIGHT = 56320;
export const S17_CENTER_X = 56200;
export const S17_SB_LANES = [56114, 56162] as const;
export const S17_NB_LANES = [56238, 56286] as const;
export const S17_RECT: Rect = { x: S17_X_LEFT, y: 5400, w: 240, h: 40760 - 5400 };

// Western National Road DK-11 / DK-47 (x: 11140..11260, center x = 11200)
export const DK11_WEST_RECT: Rect = { x: 11140, y: 5400, w: 120, h: 40760 - 5400 };
export const DK11_CENTER_X = 11200;

// Midland National Road DW-305 (x: 22140..22260, center x = 22200: Baltic -> Wieś Zielona -> A2 -> A4 -> Mountains)
export const DW305_MID_RECT: Rect = { x: 22140, y: 5400, w: 120, h: 40760 - 5400 };
export const DW305_CENTER_X = 22200;

// Far-East National Road DK-58 (x: 63140..63260, center x = 63200)
export const DK58_EAST_RECT: Rect = { x: 63140, y: 5400, w: 120, h: 40760 - 5400 };
export const DK58_CENTER_X = 63200;

// Western Germany DK-92 spur (x: 1600..15680, y: 16140..16260 — leaves Poland at x=8000 toward NIEMCY)
export const DK92_WEST_GERMANY_RECT: Rect = { x: 1600, y: 16140, w: 14080, h: 120 };

// Mountain Scenic Corridor DK-28 (Southern high mountain belt y: 40640..40760, exits East to SŁOWACJA!)
export const DK28_MOUNTAIN_PASS_RECT: Rect = { x: 11140, y: 40640, w: 63060, h: 120 };
export const DK28_CENTER_Y = 40700;
export const MOUNTAIN_TUNNEL_WEST_RECT: Rect = { x: 13800, y: 40618, w: 920, h: 164 };
export const MOUNTAIN_TUNNEL_EAST_RECT: Rect = { x: 59000, y: 40618, w: 920, h: 164 };

// Foothills East-West Highway DW-721 (y: 37900..38020, center y = 37960)
export const DW721_FOOTHILLS_RECT: Rect = { x: 11140, y: 37900, w: 52120, h: 120 };
export const DW721_CENTER_Y = 37960;

// Midland East-West National Corridor DK-15 (y: 15140..15260, center y = 15200)
// Connects DK-11 -> Miasto Zachodnie -> DW-305 -> S7 -> A1 -> Wieś Leśna -> Miasto Wschodnie -> DK-58
export const DK15_MIDLAND_RECT: Rect = { x: 11140, y: 15140, w: 52120, h: 120 };
export const DK15_CENTER_Y = 15200;

// A1 <-> DK-15 Interchange Ramp & Loop Connector
export const A1_DK15_RAMP_EW_RECT: Rect = { x: 40280, y: 14120, w: 560, h: 100 };
export const A1_DK15_RAMP_NS_RECT: Rect = { x: 40280, y: 14120, w: 100, h: 1020 };

// Lower Midland East-West Route DW-400 (y: 31740..31860, center y = 31800)
// Connects DK-11 -> S11 -> DW-305 -> S7 -> Wieś Dolna (A1) -> S17 -> Prison Czarny Bór -> DK-58
export const DW400_SOUTH_MID_RECT: Rect = { x: 11140, y: 31740, w: 52120, h: 120 };
export const DW400_CENTER_Y = 31800;

// Wieś Zielona local road connecting DW-305 directly to Warszawa
export const WIES_ZIELONA_ROAD_RECT: Rect = { x: 22140, y: 19340, w: MC_DX - 22140 + 40, h: 120 };

// Miasto Zachodnie Grid (around x: 15800, y: 16200)
export const TORUN_SOUTH_BLVD_RECT: Rect = { x: 14200, y: 17120, w: 3900, h: 112 };
export const TORUN_EAST_RING_RECT: Rect = { x: 17980, y: 15140, w: 120, h: 2092 };
export const TORUN_MARKET_AVE_RECT: Rect = { x: 16640, y: 14100, w: 110, h: 3020 };
export const TORUN_NORTH_LOOP_RECT: Rect = { x: 14200, y: 14100, w: 2550, h: 104 };

// Miasto Wschodnie Grid (around x: 56200, y: 15200)
export const KATOWICE_WEST_RING_RECT: Rect = { x: 53900, y: 14000, w: 120, h: 2900 };
export const KATOWICE_SOUTH_BLVD_RECT: Rect = { x: 53900, y: 16780, w: 5100, h: 120 };
export const KATOWICE_EAST_AVE_RECT: Rect = { x: 58880, y: 14000, w: 120, h: 2900 };
export const KATOWICE_NORTH_AVE_RECT: Rect = { x: 53900, y: 14000, w: 5100, h: 112 };

// Isolated Farm & Forest Dirt Lanes near the 3 villages
export const PODGORZYN_FARM_DIRT_RECT: Rect = { x: 32800, y: 36340, w: 72, h: 1560 };
export const ZLOTOPOLICE_DIRT_LANE_RECT: Rect = { x: 47160, y: 15260, w: 72, h: 1840 };
export const ZLOTOPOLICE_DIRT_BRANCH_RECT: Rect = { x: 47160, y: 17028, w: 1480, h: 72 };
export const SOSNOWA_FOREST_DIRT_RECT: Rect = { x: 42300, y: 29900, w: 72, h: 1840 };
export const SOSNOWA_FOREST_SPUR_RECT: Rect = { x: 42300, y: 29900, w: 1440, h: 72 };

// Northern Baltic Coast Highway DW-214 (y: 6040..6200) & Seaside Promenade DW-216 (y: 5340..5480)
export const COAST_DW214_RECT: Rect = { x: 11140, y: 6040, w: 52120, h: 160 };
export const COAST_DW214_CENTER_Y = 6120;
export const COAST_PROMENADE_DW216_RECT: Rect = { x: 15680, y: 5340, w: 47580, h: 140 };
export const COAST_DW216_CENTER_Y = 5410;
export const COAST_LOOP_USTKA_W_RECT: Rect = { x: 35100, y: 5480, w: 110, h: 560 };
export const COAST_LOOP_USTKA_E_RECT: Rect = { x: 38600, y: 5480, w: 110, h: 560 };
export const COAST_LOOP_GDANSK_W_RECT: Rect = { x: 40000, y: 5480, w: 110, h: 560 };
export const COAST_LOOP_GDANSK_E_RECT: Rect = { x: 42500, y: 5480, w: 110, h: 560 };
export const COAST_LOOP_HEL_E_RECT: Rect = { x: 63140, y: 5340, w: 120, h: 860 };

// Foreign border road corridors metadata (physical roads outside main region bounds)
export const FOREIGN_BORDER_CORRIDORS: ForeignBorderCorridorSpec[] = [
  {
    id: 'border_germany_a2',
    country: 'NIEMCY',
    side: 'west',
    roadCode: 'A2',
    label: 'A2 → NIEMCY (Berlin / Frankfurt n. Odrą)',
    rect: { x: 0, y: A2_FULL_Y_TOP, w: MAIN_REGION_X_MIN, h: 320 },
    borderLineX: MAIN_REGION_X_MIN,
    destinationHint: 'Korytarz zachodni pod dalszy rozwój transportu międzynarodowego',
  },
  {
    id: 'border_germany_a4',
    country: 'NIEMCY',
    side: 'west',
    roadCode: 'A4',
    label: 'A4 → NIEMCY (Drezno / Görlitz)',
    rect: { x: 0, y: A4_Y_TOP, w: MAIN_REGION_X_MIN, h: 320 },
    borderLineX: MAIN_REGION_X_MIN,
    destinationHint: 'Południowa autostrada transgraniczna do Niemiec',
  },
  {
    id: 'border_germany_dk92',
    country: 'NIEMCY',
    side: 'west',
    roadCode: 'DK92',
    label: 'DK-92 → NIEMCY',
    rect: { x: 1600, y: 16140, w: MAIN_REGION_X_MIN - 1600, h: 120 },
    borderLineX: MAIN_REGION_X_MIN,
    destinationHint: 'Droga krajowa z Miasta Zachodniego na zachód',
  },
  {
    id: 'border_slovakia_a2',
    country: 'SŁOWACJA',
    side: 'east',
    roadCode: 'A2',
    label: 'A2 / E30 → SŁOWACJA (Terminal & Odprawa Celna)',
    rect: BORDER_HIGHWAY_RECT,
    borderLineX: MAIN_REGION_X_MAX,
    destinationHint: 'Główny terminal międzynarodowy i wyjazd wschodni',
  },
  {
    id: 'border_slovakia_a4',
    country: 'SŁOWACJA',
    side: 'east',
    roadCode: 'A4',
    label: 'A4 → SŁOWACJA (Koszyce / Poprad)',
    rect: { x: MAIN_REGION_X_MAX, y: A4_Y_TOP, w: WORLD_W_45 - MAIN_REGION_X_MAX, h: 320 },
    borderLineX: MAIN_REGION_X_MAX,
    destinationHint: 'Południowa autostrada międzynarodowa na Słowację',
  },
  {
    id: 'border_slovakia_dk28',
    country: 'SŁOWACJA',
    side: 'east',
    roadCode: 'DK28',
    label: 'DK-28 → SŁOWACJA (Przełęcz Górska)',
    rect: { x: MAIN_REGION_X_MAX, y: 40640, w: 6200, h: 120 },
    borderLineX: MAIN_REGION_X_MAX,
    destinationHint: 'Górskie przejście graniczne na południu',
  },
];

// ============================================================================
// REGIONAL LANDMARKS, SERVICES, SHOPS, PHARMACIES & AUTO WORKSHOPS
// ============================================================================

// Miasto Górskie (SW Mountains gateway around x: 18600, y: 35600..37900)
export const GRYFOW_V2_GAS_RECT: Rect = { x: 16200, y: 37560, w: 334, h: 224 };
export const GRYFOW_V2_TOWN_HALL_RECT: Rect = { x: 17100, y: 37550, w: 320, h: 230 };
export const GRYFOW_V2_MARKET_RECT: Rect = { x: 17600, y: 37540, w: 440, h: 240 };
export const GRYFOW_V2_ZABKA_RECT: Rect = { x: 18820, y: 37570, w: 190, h: 210 };
export const PHARMACY_GRYFOW_RECT: Rect = { x: 19120, y: 37570, w: 175, h: 210 };
export const WORKSHOP_GRYFOW_RECT: Rect = { x: 19400, y: 37560, w: 290, h: 220 };
export const GRYFOW_V2_INN_RECT: Rect = { x: 19820, y: 37550, w: 320, h: 230 };
export const GRYFOW_COTTAGE_PROP_RECT: Rect = { x: 20280, y: 37545, w: 340, h: 235 };
export const MOUNTAIN_WEST_CHALET_RECT: Rect = { x: 18200, y: 40300, w: 440, h: 255 };

// Southern Foothills service cluster near Wieś Dolna
export const PODGORZYN_V2_COTTAGE_1_RECT: Rect = { x: 33500, y: 37570, w: 230, h: 190 };
export const PODGORZYN_V2_INN_RECT: Rect = { x: 33880, y: 37540, w: 340, h: 240 };
export const PODGORZYN_V2_COTTAGE_2_RECT: Rect = { x: 34900, y: 37570, w: 230, h: 190 };
export const PODGORZYN_FARMHOUSE_RECT: Rect = { x: 32940, y: 36380, w: 280, h: 200 };

// SE Mountains service stop (along DW-721 / S17 corridor)
export const ZAKOPANE_GAS_RECT: Rect = { x: 54750, y: 37560, w: 334, h: 224 };
export const ZAKOPANE_MARKET_RECT: Rect = { x: 55350, y: 37540, w: 440, h: 240 };
export const ZAKOPANE_ZABKA_RECT: Rect = { x: 56520, y: 37570, w: 190, h: 210 };
export const PHARMACY_ZAKOPANE_RECT: Rect = { x: 56820, y: 37570, w: 175, h: 210 };
export const WORKSHOP_ZAKOPANE_RECT: Rect = { x: 57100, y: 37560, w: 290, h: 220 };
export const ZAKOPANE_INN_RECT: Rect = { x: 57520, y: 37550, w: 320, h: 230 };
export const ZAKOPANE_CHALET_PROP_RECT: Rect = { x: 57980, y: 37540, w: 380, h: 245 };
export const MOUNTAIN_EAST_CHALET_RECT: Rect = { x: 56600, y: 40300, w: 460, h: 255 };

// Miasto Zachodnie (West, x: 15800, y: 15200)
export const TORUN_ZABKA_RECT: Rect = { x: 14450, y: 14840, w: 190, h: 210 };
export const PHARMACY_TORUN_RECT: Rect = { x: 14740, y: 14840, w: 175, h: 210 };
export const WORKSHOP_TORUN_RECT: Rect = { x: 15020, y: 14830, w: 290, h: 220 };
export const GAS_STATION_TORUN_RECT: Rect = { x: 16060, y: 14830, w: 334, h: 224 };
export const TORUN_FLAT_PROP_RECT: Rect = { x: 17200, y: 14800, w: 360, h: 240 };

// Wieś Leśna (East-center, x: 47200, y: 15200) & A1 MOP
export const ZLOTOPOLICE_SHOP_RECT: Rect = { x: 46520, y: 14840, w: 220, h: 200 };
export const ZLOTOPOLICE_FARM_PROP_RECT: Rect = { x: 47520, y: 14800, w: 360, h: 240 };
export const ZLOTOPOLICE_ISOLATED_COTTAGE_RECT: Rect = { x: 48720, y: 16880, w: 260, h: 190 };
export const ZLOTOPOLICE_BARN_RECT: Rect = { x: 46600, y: 15460, w: 340, h: 210 };
export const ZLOTOPOLICE_SILO_RECT: Rect = { x: 46970, y: 15490, w: 72, h: 72 };
export const A1_MOP_NORTH_RECT: Rect = { x: 41240, y: 12200, w: 380, h: 240 };
export const A1_MOP_SOUTH_RECT: Rect = { x: 41240, y: 27800, w: 380, h: 240 };

// Wieś Dolna (South-center, x: 41000, y: 31800) & Deep Forest Prison
export const SOSNOWA_SHOP_RECT: Rect = { x: 41320, y: 31440, w: 210, h: 200 };
export const WORKSHOP_SOSNOWA_RECT: Rect = { x: 41660, y: 31430, w: 280, h: 210 };
export const SOSNOWA_COTTAGE_PROP_RECT: Rect = { x: 42120, y: 31400, w: 350, h: 235 };
export const SOSNOWA_ISOLATED_CABIN_RECT: Rect = { x: 43820, y: 29820, w: 250, h: 185 };

// Hidden Large Prison Complex in the Deep Eastern Pine Forest ("Zakład Karny i Areszt Śledczy Czarny Bór" off DW-400)
export const PRISON_COMPLEX_COMPOUND_RECT: Rect = { x: 59100, y: 29700, w: 1200, h: 980 };
export const PRISON_GATEHOUSE_RECT: Rect = { x: 59520, y: 30460, w: 360, h: 210 };
export const PRISON_ACCESS_ROAD_RECT: Rect = { x: 59640, y: 30670, w: 120, h: 1080 };
export const PRISON_CELLBLOCK_A_RECT: Rect = { x: 59160, y: 29780, w: 340, h: 580 };
export const PRISON_CELLBLOCK_B_RECT: Rect = { x: 59900, y: 29780, w: 340, h: 580 };
export const PRISON_CELLBLOCK_C_RECT: Rect = { x: 59530, y: 29760, w: 340, h: 220 };
export const PRISON_YARD_RECT: Rect = { x: 59520, y: 30010, w: 360, h: 420 };

// Miasto Wschodnie (East, x: 56200, y: 15200)
export const KATOWICE_ZABKA_RECT: Rect = { x: 54320, y: 14840, w: 190, h: 210 };
export const PHARMACY_KATOWICE_RECT: Rect = { x: 54620, y: 14840, w: 175, h: 210 };
export const WORKSHOP_KATOWICE_RECT: Rect = { x: 54920, y: 14830, w: 290, h: 220 };
export const GAS_STATION_KATOWICE_RECT: Rect = { x: 55340, y: 14830, w: 334, h: 224 };
export const KATOWICE_APT_PROP_RECT: Rect = { x: 57280, y: 14800, w: 390, h: 245 };

// Miasto Północne (North Baltic Coast, x: 35000..43000, y: 5340..6200)
export const USTKA_VILLA_PROP_RECT: Rect = { x: 35560, y: 5640, w: 420, h: 245 };
export const USTKA_FISH_TAVERN_RECT: Rect = { x: 36180, y: 5640, w: 340, h: 240 };
export const USTKA_HOTEL_BALTIC_RECT: Rect = { x: 36680, y: 5640, w: 420, h: 240 };
export const USTKA_ZABKA_RECT: Rect = { x: 37260, y: 5655, w: 190, h: 215 };
export const PHARMACY_USTKA_RECT: Rect = { x: 37560, y: 5655, w: 175, h: 215 };
export const WORKSHOP_USTKA_RECT: Rect = { x: 37860, y: 5650, w: 290, h: 220 };
export const GAS_STATION_USTKA_RECT: Rect = { x: 38260, y: 5645, w: 334, h: 224 };
export const USTKA_PIER_RECT: Rect = { x: 36540, y: 2300, w: 480, h: 2150 };

export const GDANSK_ZABKA_RECT: Rect = { x: 40200, y: 5655, w: 190, h: 215 };
export const PHARMACY_GDANSK_RECT: Rect = { x: 40500, y: 5655, w: 175, h: 215 };
export const WORKSHOP_GDANSK_RECT: Rect = { x: 41300, y: 5650, w: 290, h: 220 };
export const GAS_STATION_GDANSK_RECT: Rect = { x: 41720, y: 5645, w: 334, h: 224 };

export const HEL_ZABKA_RECT: Rect = { x: 56650, y: 5655, w: 190, h: 215 };
export const HEL_HOUSE_PROP_RECT: Rect = { x: 57180, y: 5640, w: 360, h: 240 };
export const HEL_LIGHTHOUSE_RECT: Rect = { x: 62200, y: 4920, w: 230, h: 248 };

// ============================================================================
// SOUTHERN MOUNTAINS, RIVERS, BRIDGES, VIADUCTS, TOLLS, FIELDS, MOCKUPS, SIGNS
// ============================================================================

export const WORLD_MOUNTAIN_MASSIFS: WorldMountainMassifSpec[] = [
  // Extensive Southern Mountain Range forming the natural southern border of the 200 km region
  { id: 'mtn_sw_1', name: 'Sudety Zachodnie', rect: { x: 8400, y: 41200, w: 8600, h: 4200 }, peakHeightLabel: '1603 m n.p.m.', elevationM: 1603, snowCap: true, hasSnowCap: true },
  { id: 'mtn_sw_2', name: 'Pasmo Karkonoskie', rect: { x: 17800, y: 41400, w: 8200, h: 4000 }, peakHeightLabel: '1480 m n.p.m.', elevationM: 1480, snowCap: true, hasSnowCap: true },
  { id: 'mtn_sc_1', name: 'Beskidy Zachodnie', rect: { x: 26800, y: 41600, w: 7200, h: 3800 }, peakHeightLabel: '1725 m n.p.m.', elevationM: 1725, snowCap: true, hasSnowCap: true },
  { id: 'mtn_sc_2', name: 'Pasmo Giewont & Babia', rect: { x: 35000, y: 41350, w: 5400, h: 4100 }, peakHeightLabel: '1987 m n.p.m.', elevationM: 1987, snowCap: true, hasSnowCap: true },
  { id: 'mtn_se_1', name: 'Tatry Wysokie', rect: { x: 41500, y: 41100, w: 10800, h: 4300 }, peakHeightLabel: '2499 m n.p.m.', elevationM: 2499, snowCap: true, hasSnowCap: true },
  { id: 'mtn_se_2', name: 'Tatry Wschodnie & Rysy', rect: { x: 53000, y: 41300, w: 8600, h: 4100 }, peakHeightLabel: '2340 m n.p.m.', elevationM: 2340, snowCap: true, hasSnowCap: true },
  { id: 'mtn_se_3', name: 'Bieszczady Graniczne', rect: { x: 62200, y: 41500, w: 5600, h: 3900 }, peakHeightLabel: '1346 m n.p.m.', elevationM: 1346, snowCap: false, hasSnowCap: false },
];

export const WORLD_RIVERS: WorldRiverSpec[] = [
  {
    id: 'river_wisla',
    name: 'Rzeka Wisła',
    rect: { x: MAIN_REGION_X_MIN, y: 26800, w: MAIN_REGION_X_MAX - MAIN_REGION_X_MIN, h: 460 },
    bankMargin: 32,
  },
  {
    id: 'river_gorska',
    name: 'Rzeka Dunajec Górski',
    rect: { x: MAIN_REGION_X_MIN, y: 39200, w: MAIN_REGION_X_MAX - MAIN_REGION_X_MIN, h: 240 },
    bankMargin: 28,
  },
];

export const WORLD_BRIDGES: WorldBridgeSpec[] = [
  // Bridges over Wisła River (y: 26800..27260)
  { id: 'br_wisla_dk11', name: 'Most DK-11 na Wiśle', roadBadge: 'DK11', rect: { x: 11132, y: 26780, w: 136, h: 500 }, axis: 'ns' },
  { id: 'br_wisla_s11', name: 'Most Ekspresowy S11', roadBadge: 'S11', rect: { x: 15670, y: 26780, w: 260, h: 500 }, axis: 'ns' },
  { id: 'br_wisla_s8', name: 'Most Ekspresowy S8', roadBadge: 'S8', rect: { x: 18450, y: 26780, w: 260, h: 500 }, axis: 'ns' },
  { id: 'br_wisla_dw305', name: 'Most DW-305 nad Wisłą', roadBadge: 'DW305', rect: { x: 22132, y: 26780, w: 136, h: 500 }, axis: 'ns' },
  { id: 'br_wisla_s7', name: 'Most Ekspresowy S7', roadBadge: 'S7', rect: { x: 34450, y: 26780, w: 300, h: 500 }, axis: 'ns' },
  { id: 'br_wisla_a1', name: 'Wielki Most Autostradowy A1', roadBadge: 'A1', rect: { x: 40830, y: 26780, w: 340, h: 500 }, axis: 'ns' },
  { id: 'br_wisla_s17', name: 'Most S17 Wschód', roadBadge: 'S17', rect: { x: 56070, y: 26780, w: 260, h: 500 }, axis: 'ns' },
  { id: 'br_wisla_dk58', name: 'Most DK-58 nad Wisłą', roadBadge: 'DK58', rect: { x: 63132, y: 26780, w: 136, h: 500 }, axis: 'ns' },
  // Bridges over Southern Mountain River Dunajec (y: 39200..39440)
  { id: 'br_gorska_dk47', name: 'Most DK-11 nad Dunajcem', roadBadge: 'DK11', rect: { x: 11132, y: 39180, w: 136, h: 280 }, axis: 'ns' },
  { id: 'br_gorska_s11', name: 'Most Ekspresowy S11', roadBadge: 'S11', rect: { x: 15670, y: 39180, w: 260, h: 280 }, axis: 'ns' },
  { id: 'br_gorska_dw305', name: 'Most DW-305 Górski', roadBadge: 'DW305', rect: { x: 22132, y: 39180, w: 136, h: 280 }, axis: 'ns' },
  { id: 'br_gorska_s7', name: 'Most Ekspresowy S7', roadBadge: 'S7', rect: { x: 34450, y: 39180, w: 300, h: 280 }, axis: 'ns' },
  { id: 'br_gorska_a1', name: 'Most Autostradowy A1', roadBadge: 'A1', rect: { x: 40830, y: 39180, w: 340, h: 280 }, axis: 'ns' },
  { id: 'br_gorska_s17', name: 'Most Ekspresowy S17', roadBadge: 'S17', rect: { x: 56070, y: 39180, w: 260, h: 280 }, axis: 'ns' },
  { id: 'br_gorska_dk58', name: 'Most DK-58 nad Dunajcem', roadBadge: 'DK58', rect: { x: 63132, y: 39180, w: 136, h: 280 }, axis: 'ns' },
];

export const WORLD_VIADUCTS: WorldViaductSpec[] = [
  {
    id: 'viaduct_a1_s8',
    name: 'Wiadukt Autostrady A1 nad S8',
    upperRoadBadge: 'A1',
    lowerRoadBadge: 'S8',
    rect: { x: A1_X_LEFT - 12, y: MC_DY + 960, w: 344, h: 320 },
    upperAxis: 'ns',
  },
  {
    id: 'viaduct_a1_dk15',
    name: 'Wiadukt Autostrady A1 nad DK-15',
    upperRoadBadge: 'A1',
    lowerRoadBadge: 'DK15',
    rect: { x: A1_X_LEFT - 12, y: 15060, w: 344, h: 280 },
    upperAxis: 'ns',
  },
  {
    id: 'viaduct_a1_a4',
    name: 'Węzeł Autostradowy A1 / A4',
    upperRoadBadge: 'A1',
    lowerRoadBadge: 'A4',
    rect: { x: A1_X_LEFT - 16, y: A4_Y_TOP - 20, w: 352, h: 360 },
    upperAxis: 'ns',
  },
  {
    id: 'viaduct_s11_a2',
    name: 'Węzeł & Wiadukt S11 nad A2',
    upperRoadBadge: 'S11',
    lowerRoadBadge: 'A2',
    rect: { x: S11_X_LEFT - 12, y: A2_FULL_Y_TOP - 40, w: 264, h: 400 },
    upperAxis: 'ns',
  },
  {
    id: 'viaduct_s17_dk15',
    name: 'Wiadukt S17 nad DK-15 (Miasto Wschodnie)',
    upperRoadBadge: 'S17',
    lowerRoadBadge: 'DK15',
    rect: { x: S17_X_LEFT - 12, y: 15060, w: 264, h: 280 },
    upperAxis: 'ns',
  },
];

export const WORLD_TOLL_BOOTHS: WorldTollBoothSpec[] = [
  {
    id: 'toll_a2_west',
    name: 'PPO A2 Zachód (Pobór Opłat)',
    highway: 'A2',
    feePln: 28,
    rect: { x: 20400, y: A2_FULL_Y_TOP - 8, w: 160, h: 336 },
    axis: 'ew',
  },
  {
    id: 'toll_a2_east',
    name: 'PPO A2 Wschód (Pobór Opłat)',
    highway: 'A2',
    feePln: 28,
    rect: { x: 58400, y: A2_FULL_Y_TOP - 8, w: 160, h: 336 },
    axis: 'ew',
  },
  {
    id: 'toll_a1_north',
    name: 'PPO A1 Północ (Bursztynowa)',
    highway: 'A1',
    feePln: 28,
    rect: { x: A1_X_LEFT - 8, y: 10800, w: 336, h: 160 },
    axis: 'ns',
  },
  {
    id: 'toll_a1_south',
    name: 'PPO A1 Południe (Góry)',
    highway: 'A1',
    feePln: 28,
    rect: { x: A1_X_LEFT - 8, y: 29400, w: 336, h: 160 },
    axis: 'ns',
  },
  {
    id: 'toll_a4_west',
    name: 'PPO A4 Zachód (Niemcy / Góry)',
    highway: 'A4',
    feePln: 24,
    rect: { x: 13200, y: A4_Y_TOP - 8, w: 160, h: 336 },
    axis: 'ew',
  },
  {
    id: 'toll_a4_east',
    name: 'PPO A4 Wschód (Słowacja)',
    highway: 'A4',
    feePln: 24,
    rect: { x: 60200, y: A4_Y_TOP - 8, w: 160, h: 336 },
    axis: 'ew',
  },
];

export const WORLD_DIRECTION_SIGNS: WorldDirectionSignSpec[] = [
  { id: 'dir_s11_a2', x: 15540, y: 21840, kind: 'express', routeCode: 'S11', title: '↑ S11 Miasto Zachodnie', subtitle: '← A2 NIEMCY · ↓ Miasto Górskie', lines: ['↑ S11 Miasto Zachodnie / Bałtyk', '← A2 NIEMCY · → A2 Warszawa', '↓ S11 Miasto Górskie / A4'] },
  { id: 'dir_s7_main', x: 34800, y: 18790, kind: 'express', routeCode: 'S7', title: '↑ S7 Miasto Północne / Bałtyk', subtitle: '← Warszawa · → S8 Miasto Wschodnie', lines: ['↑ S7 Miasto Północne / Wybrzeże', '← Warszawa Centrum', '→ S8 A1 / Miasto Wschodnie'] },
  { id: 'dir_a1_a2', x: 40740, y: 21820, kind: 'motorway_blue', routeCode: 'A1', title: '↑ A1 Miasto Północne (Bałtyk)', subtitle: '← A2 NIEMCY · ↓ A4 / Góry', lines: ['↑ A1 Miasto Północne', '← A2 Warszawa · → A2 SŁOWACJA', '↓ A1 Wieś Dolna / A4 / Góry'] },
  { id: 'dir_s8_a1', x: 40620, y: 19430, kind: 'express', routeCode: 'S8', title: '↑ A1 Bałtyk / Miasto Północne', subtitle: '→ S8 Miasto Wschodnie', lines: ['↑ A1 Miasto Północne', '→ S8 Miasto Wschodnie', '↓ A1 Wieś Dolna / A4'] },
  { id: 'dir_dk15_torun', x: 16800, y: 15060, kind: 'national', routeCode: 'DK15', title: '← DK-92 NIEMCY', subtitle: '→ DK-15 Warszawa / Miasto Wschodnie', lines: ['← DK-92 NIEMCY', '→ DK-15 Wieś Leśna / Miasto Wschodnie', '↓ S11 A2 / Miasto Górskie'] },
  { id: 'dir_a1_dk15_ramp', x: 40200, y: 15050, kind: 'motorway_blue', routeCode: 'A1', title: '↑ Wjazd A1 (Północ/Południe)', subtitle: '← Miasto Zachodnie · → Wieś Leśna', lines: ['↑ A1 Miasto Północne / Warszawa', '← Miasto Zachodnie · → Wieś Leśna', '↓ A1 Wieś Dolna / A4'] },
  { id: 'dir_s17_east', x: 55980, y: 15060, kind: 'express', routeCode: 'S17', title: '↑ S17 Wybrzeże Bałtyckie', subtitle: '← Wieś Leśna · ↓ A2 / A4 / SŁOWACJA', lines: ['↑ S17 Wybrzeże', '← DK-15 Wieś Leśna', '↓ S17 A2 / A4 / SŁOWACJA'] },
  { id: 'dir_dw214_north', x: 40700, y: 6260, kind: 'voivodeship_yellow', routeCode: 'DW214', title: '← DW-214 Miasto Północne', subtitle: '↓ A1 Warszawa / Góry', lines: ['← Miasto Północne (Port & Plaża)', '↓ A1 Warszawa / A4 / Góry', '→ DW-214 Wybrzeże Wschodnie'] },
  { id: 'dir_a4_gorskie', x: 18340, y: 35420, kind: 'motorway_blue', routeCode: 'A4', title: '← A4 NIEMCY · ↑ S8 Warszawa', subtitle: '→ A4 SŁOWACJA · ↓ Góry', lines: ['← A4 NIEMCY (Drezno)', '↑ S8 Warszawa · ↑ S11 A2', '→ A4 A1 / SŁOWACJA'] },
  { id: 'dir_prison_czarny_bor', x: 59480, y: 31670, kind: 'voivodeship_yellow', routeCode: 'SW', title: '↑ Zakład Karny „Czarny Bór” (Las)', subtitle: '← DW-400 Wieś Dolna · → DK-58', lines: ['↑ Zakład Karny i Areszt Śledczy', '⚠️ Teren Zamknięty Służby Więziennej', '← DW-400 · → DK-58'] },
  { id: 'dir_border_west_a2', x: 8420, y: 21820, kind: 'motorway_blue', routeCode: 'D', title: '← GRANICA PAŃSTWA: NIEMCY (A2)', subtitle: 'Wyjazd poza region · Berlin / Frankfurt', lines: ['← NIEMCY (A2 Zachód)', '→ A2 Miasto Zachodnie / Warszawa', 'Transport międzynarodowy UE'] },
  { id: 'dir_border_west_a4', x: 8420, y: 35400, kind: 'motorway_blue', routeCode: 'D', title: '← GRANICA PAŃSTWA: NIEMCY (A4)', subtitle: 'Wyjazd poza region · Drezno / Görlitz', lines: ['← NIEMCY (A4 Zachód)', '→ A4 Miasto Górskie / A1', 'Południowy korytarz UE'] },
  { id: 'dir_border_east_approach', x: 67600, y: 21820, kind: 'motorway_blue', routeCode: 'SK', title: '→ SŁOWACJA / GRANICA WSCHÓD (A2/E30)', subtitle: 'Kontrola celna · Terminal międzynarodowy', lines: ['→ SŁOWACJA (E30 / A2)', '🛃 Odprawa paszportowa i celna', '⚠️ Wyrywkowe kontrole pojazdów'] },
  { id: 'dir_border_plaza', x: 70660, y: 21820, kind: 'express', routeCode: 'PL/SK', title: '🛃 PRZEJŚCIE GRANICZNE — ZWOLNIJ!', subtitle: '↑ Zatoka kontroli · → SŁOWACJA', lines: ['↓ Przygotuj dokumenty', '↑ Zatoka Kontroli Szczegółowej', '→ Punkt odbioru za granicą'] },
  { id: 'dir_border_east_a4', x: 67400, y: 35400, kind: 'motorway_blue', routeCode: 'SK', title: '→ GRANICA PAŃSTWA: SŁOWACJA (A4)', subtitle: 'Wyjazd poza region · Koszyce / Poprad', lines: ['→ SŁOWACJA (A4 Wschód)', '← A4 A1 / Miasto Górskie', 'Południowy korytarz transgraniczny'] },
];

const mkField = (
  id: string,
  rect: Rect,
  crop: 'wheat' | 'rapeseed' | 'meadow' | 'plowed' | 'orchard'
): WorldFieldSpec => ({
  id,
  ...rect,
  rect,
  crop,
  kind: crop,
});

export const WORLD_FIELDS: WorldFieldSpec[] = [
  // Northern coastal plains & agricultural belts
  mkField('fld_n1', { x: 12200, y: 7400, w: 3000, h: 2400 }, 'wheat'),
  mkField('fld_n2', { x: 17000, y: 7600, w: 4600, h: 2800 }, 'rapeseed'),
  mkField('fld_n3', { x: 24200, y: 7600, w: 5800, h: 3200 }, 'meadow'),
  mkField('fld_n4', { x: 43200, y: 7600, w: 6200, h: 3000 }, 'wheat'),
  mkField('fld_n5', { x: 50800, y: 7800, w: 4600, h: 2600 }, 'plowed'),
  // West & Central farming belts around Wieś Zielona & Warszawa
  mkField('fld_m1', { x: 11800, y: 17800, w: 3400, h: 3000 }, 'wheat'),
  mkField('fld_m2', { x: 19400, y: 16200, w: 2400, h: 2600 }, 'rapeseed'),
  mkField('fld_m3', { x: 23000, y: 16400, w: 4200, h: 2400 }, 'orchard'),
  mkField('fld_m4', { x: 23000, y: 22800, w: 4800, h: 2800 }, 'wheat'),
  mkField('fld_m5', { x: 28800, y: 23200, w: 4800, h: 2800 }, 'rapeseed'),
  // East belts around Wieś Leśna & Miasto Wschodnie
  mkField('fld_e1', { x: 42200, y: 12000, w: 5600, h: 2400 }, 'meadow'),
  mkField('fld_e2', { x: 42600, y: 16400, w: 3800, h: 2600 }, 'plowed'),
  mkField('fld_e3', { x: 48600, y: 17800, w: 4200, h: 3200 }, 'wheat'),
  mkField('fld_e4', { x: 57800, y: 17600, w: 4600, h: 3200 }, 'orchard'),
  // South belts around Wieś Dolna & foothills
  mkField('fld_s1', { x: 12400, y: 28200, w: 2800, h: 2800 }, 'meadow'),
  mkField('fld_s2', { x: 23600, y: 28200, w: 5600, h: 2800 }, 'wheat'),
  mkField('fld_s3', { x: 35600, y: 28000, w: 4600, h: 2800 }, 'rapeseed'),
  mkField('fld_s4', { x: 42600, y: 32600, w: 5800, h: 2400 }, 'meadow'),
  mkField('fld_s5', { x: 49800, y: 32600, w: 5600, h: 2400 }, 'wheat'),
];

export const EXTRA_FOREST_RECTS: Rect[] = [
  // Extensive regional forests preserving Poland's green undeveloped landscape
  { x: 9200, y: 7400, w: 1800, h: 5200 },
  { x: 16800, y: 11200, w: 4800, h: 3000 },
  { x: 23200, y: 11400, w: 6800, h: 3200 },
  { x: 35600, y: 10800, w: 4600, h: 3600 },
  { x: 48200, y: 10800, w: 6800, h: 2600 },
  { x: 57400, y: 7600, w: 4800, h: 4800 },
  // Central-West & South woodlands
  { x: 9000, y: 23400, w: 1800, h: 6400 },
  { x: 11800, y: 23200, w: 3200, h: 2800 },
  { x: 29400, y: 28200, w: 4400, h: 2800 },
  { x: 43200, y: 23200, w: 5600, h: 2800 },
  { x: 50000, y: 23000, w: 5200, h: 3000 },
  { x: 57400, y: 23200, w: 4800, h: 3000 },
  // Deep Eastern Pine Forest around Czarny Bór Prison
  { x: 57200, y: 28600, w: 1600, h: 2800 },
  { x: 60500, y: 28600, w: 2200, h: 2800 },
  // Foothill forests north of the southern mountain range
  { x: 11800, y: 36400, w: 3200, h: 1200 },
  { x: 23400, y: 36400, w: 8600, h: 1200 },
  { x: 42200, y: 36400, w: 9800, h: 1200 },
  { x: 58600, y: 36400, w: 4200, h: 1200 },
  { x: 12400, y: 39600, w: 5600, h: 800 },
  { x: 43000, y: 39600, w: 6800, h: 800 },
];

export const WORLD_MOCKUP_BUILDINGS: WorldMockupBuildingSpec[] = [
  // Miasto Zachodnie (west hub tenements & town blocks)
  { id: 'mk_torun_1', city: 'torun', rect: { x: 14450, y: 15520, w: 420, h: 260 }, roofHex: '#991b1b', facadeHex: '#fef3c7', accentHex: '#fbbf24', label: 'Kamienica Zachodnia #1', kind: 'tenement' },
  { id: 'mk_torun_2', city: 'torun', rect: { x: 15020, y: 15520, w: 480, h: 260 }, roofHex: '#7c2d12', facadeHex: '#fed7aa', accentHex: '#fb923c', label: 'Dom Kupiecki #2', kind: 'tenement' },
  { id: 'mk_torun_3', city: 'torun', rect: { x: 16080, y: 15520, w: 460, h: 280 }, roofHex: '#7f1d1d', facadeHex: '#fde68a', accentHex: '#f59e0b', label: 'Ratusz Miejski', kind: 'tenement' },
  { id: 'mk_torun_4', city: 'torun', rect: { x: 14500, y: 16300, w: 460, h: 280 }, roofHex: '#9a3412', facadeHex: '#ffedd5', accentHex: '#fb923c', label: 'Kwartał Zachodni #3', kind: 'tenement' },
  { id: 'mk_torun_5', city: 'torun', rect: { x: 16920, y: 15520, w: 480, h: 280 }, roofHex: '#334155', facadeHex: '#e2e8f0', accentHex: '#94a3b8', label: 'Centrum Handlowe Zachód', kind: 'warehouse' },
  // Miasto Wschodnie (east hub modern towers & logistics)
  { id: 'mk_kat_1', city: 'katowice', rect: { x: 54320, y: 14320, w: 540, h: 300 }, roofHex: '#0f172a', facadeHex: '#334155', accentHex: '#38bdf8', label: 'Centrum Biznesowe Wschód A', kind: 'tower' },
  { id: 'mk_kat_2', city: 'katowice', rect: { x: 55080, y: 14320, w: 560, h: 300 }, roofHex: '#1e293b', facadeHex: '#475569', accentHex: '#22d3ee', label: 'Centrum Biznesowe Wschód B', kind: 'tower' },
  { id: 'mk_kat_3', city: 'katowice', rect: { x: 56680, y: 14320, w: 560, h: 300 }, roofHex: '#0f172a', facadeHex: '#1e293b', accentHex: '#f59e0b', label: 'Hala Logistyczna Wschód', kind: 'warehouse' },
  { id: 'mk_kat_4', city: 'katowice', rect: { x: 54320, y: 15560, w: 620, h: 320 }, roofHex: '#334155', facadeHex: '#94a3b8', accentHex: '#fb923c', label: 'Zakłady Przemysłowe Wschód', kind: 'factory' },
  { id: 'mk_kat_5', city: 'katowice', rect: { x: 56720, y: 15560, w: 600, h: 320 }, roofHex: '#0c4a6e', facadeHex: '#bae6fd', accentHex: '#38bdf8', label: 'Apartamenty Wschodnie', kind: 'tower' },
  // Miasto Górskie (southern foothill chalets & town blocks)
  { id: 'mk_gryf_1', city: 'gryfow', rect: { x: 17120, y: 38160, w: 380, h: 220 }, roofHex: '#7c2d12', facadeHex: '#fef3c7', accentHex: '#fbbf24', label: 'Dom Zdrojowy', kind: 'tenement' },
  { id: 'mk_gryf_2', city: 'gryfow', rect: { x: 17680, y: 38160, w: 420, h: 220 }, roofHex: '#991b1b', facadeHex: '#f1f5f9', accentHex: '#f87171', label: 'Pensjonat Górski', kind: 'chalet' },
  { id: 'mk_gryf_3', city: 'gryfow', rect: { x: 18920, y: 38160, w: 420, h: 220 }, roofHex: '#451a03', facadeHex: '#fde68a', accentHex: '#f59e0b', label: 'Chata Podgórska', kind: 'chalet' },
  // Southern foothills chalets near S17
  { id: 'mk_zak_1', city: 'zakopane', rect: { x: 54800, y: 38160, w: 380, h: 220 }, roofHex: '#451a03', facadeHex: '#fde68a', accentHex: '#f59e0b', label: 'Willa Góralska', kind: 'chalet' },
  { id: 'mk_zak_2', city: 'zakopane', rect: { x: 56520, y: 38160, w: 420, h: 220 }, roofHex: '#7c2d12', facadeHex: '#fed7aa', accentHex: '#fb923c', label: 'Zajazd Tatrzański', kind: 'chalet' },
  // Miasto Północne coastal port cranes & seaside villas
  { id: 'mk_gdansk_1', city: 'gdansk', rect: { x: 42200, y: 5640, w: 540, h: 240 }, roofHex: '#1e3a8a', facadeHex: '#cbd5e1', accentHex: '#38bdf8', label: 'Magazyn Portowy', kind: 'warehouse' },
  { id: 'mk_gdansk_2', city: 'gdansk', rect: { x: 41850, y: 4680, w: 660, h: 300 }, roofHex: '#b91c1c', facadeHex: '#e2e8f0', accentHex: '#f97316', label: 'Terminal Portowy & Żurawie', kind: 'port_crane' },
  { id: 'mk_ustka_1', city: 'ustka', rect: { x: 35300, y: 5160, w: 380, h: 170 }, roofHex: '#0c4a6e', facadeHex: '#e0f2fe', accentHex: '#38bdf8', label: 'Apartamenty Plażowe', kind: 'chalet' },
];

export const EXTRA_TREES: Array<{ x: number; y: number; r: number }> = (() => {
  const trees: Array<{ x: number; y: number; r: number }> = [];
  let seed = 4219;
  const nextRand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (const fr of EXTRA_FOREST_RECTS) {
    const count = Math.min(20, Math.max(6, Math.round((fr.w * fr.h) / 680000)));
    for (let i = 0; i < count; i++) {
      trees.push({
        x: Math.round(fr.x + 80 + nextRand() * Math.max(40, fr.w - 160)),
        y: Math.round(fr.y + 80 + nextRand() * Math.max(40, fr.h - 160)),
        r: Math.round(26 + nextRand() * 14),
      });
    }
  }
  return trees;
})();

// ============================================================================
// SPATIAL HASH GRID FOR O(1) COLLISION & ROAD LOOKUPS (800 PX CELLS — MOBILE OPT)
// ============================================================================
export class SpatialRectGrid<T extends Rect> {
  private readonly cellSize: number;
  private readonly buckets = new Map<number, T[]>();

  constructor(items: readonly T[], cellSize = 800) {
    this.cellSize = cellSize;
    for (const item of items) {
      const minCx = Math.floor(item.x / cellSize);
      const maxCx = Math.floor((item.x + item.w) / cellSize);
      const minCy = Math.floor(item.y / cellSize);
      const maxCy = Math.floor((item.y + item.h) / cellSize);
      for (let cx = minCx; cx <= maxCx; cx++) {
        for (let cy = minCy; cy <= maxCy; cy++) {
          const key = (cx << 16) ^ cy;
          let arr = this.buckets.get(key);
          if (!arr) {
            arr = [];
            this.buckets.set(key, arr);
          }
          arr.push(item);
        }
      }
    }
  }

  query(x: number, y: number, pad = 0): T[] {
    const minCx = Math.floor((x - pad) / this.cellSize);
    const maxCx = Math.floor((x + pad) / this.cellSize);
    const minCy = Math.floor((y - pad) / this.cellSize);
    const maxCy = Math.floor((y + pad) / this.cellSize);
    if (minCx === maxCx && minCy === maxCy) {
      return this.buckets.get((minCx << 16) ^ minCy) ?? [];
    }
    const out: T[] = [];
    const seen = new Set<T>();
    for (let cx = minCx; cx <= maxCx; cx++) {
      for (let cy = minCy; cy <= maxCy; cy++) {
        const arr = this.buckets.get((cx << 16) ^ cy);
        if (!arr) continue;
        for (const item of arr) {
          if (!seen.has(item)) {
            seen.add(item);
            out.push(item);
          }
        }
      }
    }
    return out;
  }

  queryPoint(x: number, y: number, pad = 0): T[] {
    return this.query(x, y, pad);
  }
}

export class SpatialTreeGrid {
  private readonly cellSize: number;
  private readonly buckets = new Map<number, Array<{ x: number; y: number; r: number }>>();

  constructor(trees: ReadonlyArray<{ x: number; y: number; r: number }>, cellSize = 800) {
    this.cellSize = cellSize;
    for (const t of trees) {
      const cx = Math.floor(t.x / cellSize);
      const cy = Math.floor(t.y / cellSize);
      const key = (cx << 16) ^ cy;
      let arr = this.buckets.get(key);
      if (!arr) {
        arr = [];
        this.buckets.set(key, arr);
      }
      arr.push(t);
    }
  }

  query(x: number, y: number, pad = 64): Array<{ x: number; y: number; r: number }> {
    const minCx = Math.floor((x - pad) / this.cellSize);
    const maxCx = Math.floor((x + pad) / this.cellSize);
    const minCy = Math.floor((y - pad) / this.cellSize);
    const maxCy = Math.floor((y + pad) / this.cellSize);
    const out: Array<{ x: number; y: number; r: number }> = [];
    for (let cx = minCx; cx <= maxCx; cx++) {
      for (let cy = minCy; cy <= maxCy; cy++) {
        const arr = this.buckets.get((cx << 16) ^ cy);
        if (arr) out.push(...arr);
      }
    }
    return out;
  }

  queryPoint(x: number, y: number, pad = 64): Array<{ x: number; y: number; r: number }> {
    return this.query(x, y, pad);
  }
}

// ============================================================================
// REGIONAL ALIASES & LANDMARK EXPORTS FOR CANVAS & WORLD CONSUMERS
// ============================================================================
export const MTN_TUNNEL_WEST_RECT = MOUNTAIN_TUNNEL_WEST_RECT;
export const MTN_TUNNEL_EAST_RECT = MOUNTAIN_TUNNEL_EAST_RECT;
export const DK28_NORTH_PASS_RECT = DK28_MOUNTAIN_PASS_RECT;
export const DW721_FOOTHILL_RECT = DW721_FOOTHILLS_RECT;
export const DK11_WEST_CORRIDOR_RECT = DK11_WEST_RECT;
export const S11_WEST_EXPRESS_RECT = S11_RECT;
export const DW305_MID_WEST_RECT = DW305_MID_RECT;
export const S17_EAST_EXPRESS_RECT = S17_RECT;
export const DK58_FAR_EAST_RECT = DK58_EAST_RECT;
export const DK15_CENTRAL_EW_RECT = DK15_MIDLAND_RECT;
export const DW400_SOUTH_RURAL_RECT = DW400_SOUTH_MID_RECT;
export const DW214_COASTAL_BYPASS_RECT = COAST_DW214_RECT;
export const DW216_SEASIDE_PROMENADE_RECT = COAST_PROMENADE_DW216_RECT;
export const A1_DK15_RAMP_H_RECT = A1_DK15_RAMP_EW_RECT;
export const A1_DK15_RAMP_V_RECT = A1_DK15_RAMP_NS_RECT;
export const DIRT_ZLOTOPOLICE_NORTH_RECT = ZLOTOPOLICE_DIRT_LANE_RECT;
export const DIRT_ZLOTOPOLICE_FARM_RECT = ZLOTOPOLICE_DIRT_BRANCH_RECT;
export const DIRT_SOSNOWA_SOUTH_RECT = SOSNOWA_FOREST_DIRT_RECT;
export const DIRT_SOSNOWA_WOODS_RECT = SOSNOWA_FOREST_SPUR_RECT;

export const ZAKOPANE_WORKSHOP_RECT = WORKSHOP_ZAKOPANE_RECT;
export const ZAKOPANE_PHARMACY_RECT = PHARMACY_ZAKOPANE_RECT;
export const GRYFOW_PHARMACY_RECT = PHARMACY_GRYFOW_RECT;
export const GRYFOW_WORKSHOP_RECT = WORKSHOP_GRYFOW_RECT;
export const TORUN_PHARMACY_RECT = PHARMACY_TORUN_RECT;
export const TORUN_WORKSHOP_RECT = WORKSHOP_TORUN_RECT;
export const TORUN_GAS_RECT = GAS_STATION_TORUN_RECT;
export const SOSNOWA_WORKSHOP_RECT = WORKSHOP_SOSNOWA_RECT;
export const KATOWICE_PHARMACY_RECT = PHARMACY_KATOWICE_RECT;
export const KATOWICE_WORKSHOP_RECT = WORKSHOP_KATOWICE_RECT;
export const KATOWICE_GAS_RECT = GAS_STATION_KATOWICE_RECT;
export const USTKA_PHARMACY_RECT = PHARMACY_USTKA_RECT;
export const USTKA_WORKSHOP_RECT = WORKSHOP_USTKA_RECT;
export const GDANSK_PHARMACY_RECT = PHARMACY_GDANSK_RECT;
export const GDANSK_WORKSHOP_RECT = WORKSHOP_GDANSK_RECT;
export const GDANSK_GAS_RECT = GAS_STATION_GDANSK_RECT;

export const ZAKOPANE_CHALET_RECT = ZAKOPANE_MARKET_RECT;
export const STARY_TORUN_TOWN_HALL_RECT: Rect = { x: 16080, y: 15520, w: 460, h: 250 };
export const TORUN_MARKET_RECT = STARY_TORUN_TOWN_HALL_RECT;
export const KATOWICE_SPODEK_ARENA_RECT: Rect = { x: 56680, y: 14800, w: 540, h: 265 };
export const KATOWICE_SKY_RECT = KATOWICE_SPODEK_ARENA_RECT;
export const ZLOTOPOLICE_CHURCH_RECT: Rect = { x: 47000, y: 14820, w: 320, h: 220 };
export const SOSNOWA_MILL_RECT: Rect = { x: 42540, y: 31420, w: 360, h: 220 };
export const GDANSK_PORT_TERMINAL_RECT: Rect = { x: 42200, y: 5640, w: 540, h: 240 };
export const GDANSK_PORT_CRANES_RECT = GDANSK_PORT_TERMINAL_RECT;
export const GDANSK_CRANE_1_RECT: Rect = { x: 41850, y: 4680, w: 220, h: 220 };
export const GDANSK_CRANE_2_RECT: Rect = { x: 42300, y: 4680, w: 220, h: 220 };

export const DW721_WB_Y = DW721_CENTER_Y - 26;
export const DW721_EB_Y = DW721_CENTER_Y + 26;
export const DK28_MOUNTAIN_WB_Y = DK28_CENTER_Y - 26;
export const DK28_MOUNTAIN_EB_Y = DK28_CENTER_Y + 26;
export const DK15_WB_Y = DK15_CENTER_Y - 26;
export const DK15_EB_Y = DK15_CENTER_Y + 26;
export const DW400_WB_Y = DW400_CENTER_Y - 26;
export const DW400_EB_Y = DW400_CENTER_Y + 26;
export const DW214_COASTAL_WB_Y = COAST_DW214_CENTER_Y - 32;
export const DW214_COASTAL_EB_Y = COAST_DW214_CENTER_Y + 32;
export const DW216_PROMENADE_WB_Y = COAST_DW216_CENTER_Y - 28;
export const DW216_PROMENADE_EB_Y = COAST_DW216_CENTER_Y + 28;

export const EXTRA_PHARMACY_BUILDINGS: Array<{ id: string; title: string; rect: Rect }> = [
  { id: 'pharmacy_gryfow', title: 'APTEKA PODGÓRSKA · MIASTO GÓRSKIE', rect: PHARMACY_GRYFOW_RECT },
  { id: 'pharmacy_zakopane', title: 'APTEKA TATRZAŃSKA · PODHALE', rect: PHARMACY_ZAKOPANE_RECT },
  { id: 'pharmacy_torun', title: 'APTEKA MIEJSKA · MIASTO ZACHODNIE', rect: PHARMACY_TORUN_RECT },
  { id: 'pharmacy_katowice', title: 'APTEKA 24H · MIASTO WSCHODNIE', rect: PHARMACY_KATOWICE_RECT },
  { id: 'pharmacy_ustka', title: 'APTEKA NADMORSKA · MIASTO PÓŁNOCNE', rect: PHARMACY_USTKA_RECT },
  { id: 'pharmacy_gdansk', title: 'APTEKA PORTOWA · MIASTO PÓŁNOCNE', rect: PHARMACY_GDANSK_RECT },
];

export const EXTRA_WORKSHOP_BUILDINGS: Array<{ id: string; title: string; rect: Rect }> = [
  { id: 'workshop_gryfow', title: 'AUTO-SERWIS · MIASTO GÓRSKIE', rect: WORKSHOP_GRYFOW_RECT },
  { id: 'workshop_zakopane', title: 'SERWIS 4x4 & OPONY · PODHALE', rect: WORKSHOP_ZAKOPANE_RECT },
  { id: 'workshop_torun', title: 'AUTO-MECHANIKA · MIASTO ZACHODNIE', rect: WORKSHOP_TORUN_RECT },
  { id: 'workshop_sosnowa', title: 'WARSZTAT WIEJSKI · WIEŚ DOLNA', rect: WORKSHOP_SOSNOWA_RECT },
  { id: 'workshop_katowice', title: 'AUTO-TECH · MIASTO WSCHODNIE', rect: WORKSHOP_KATOWICE_RECT },
  { id: 'workshop_ustka', title: 'BALTIC GARAGE · MIASTO PÓŁNOCNE', rect: WORKSHOP_USTKA_RECT },
  { id: 'workshop_gdansk', title: 'PORT AUTO-SERWIS · MIASTO PÓŁNOCNE', rect: WORKSHOP_GDANSK_RECT },
];
