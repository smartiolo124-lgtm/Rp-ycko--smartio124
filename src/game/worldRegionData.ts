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
// 45×45 KM UNIFIED REGIONAL WORLD CONSTANTS & LEGACY HEARTLAND SHIFT
// ============================================================================
export const WORLD_W_45 = 56800;
export const WORLD_H_45 = 45000;

// Shift applied to the original Main City -> A2 -> Nowe Miasto heartland
// so it sits cleanly in the upper-central belt (x: 9500..35100, y: 9000..12740)
export const MC_DX = 9500;
export const MC_DY = 9000;

export const SEA_BEACH_Y_TOP = 39600;
export const SEA_WATER_Y_TOP = 41150;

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
  highway: 'A1' | 'A2';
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

// ============================================================================
// REGIONAL HIGHWAY & ROAD CORRIDORS (45,000 × 45,000)
// ============================================================================

// Coast-to-Coast Paid Autostrada A2 (y: 12420..12740, center y = 12580)
export const A2_FULL_Y_TOP = MC_DY + 3420; // 12420
export const A2_FULL_Y_BOTTOM = MC_DY + 3740; // 12740
export const A2_WEST_EXT_RECT: Rect = { x: 40, y: A2_FULL_Y_TOP, w: MC_DX - 32, h: 320 }; // connects Far West DK-11 & S11 to Main City West Ring
export const A2_EAST_EXT_RECT: Rect = { x: MC_DX + 25600, y: A2_FULL_Y_TOP, w: 44960 - (MC_DX + 25600), h: 320 }; // 35100..44960

// Far-East Dead-Straight Border Approach Highway & International Border Crossing Complex
export const BORDER_ROAD_START_X = 44960;
export const BORDER_ROAD_END_X = 56400;
export const BORDER_CHECKPOINT_LINE_X = 52460;
export const BORDER_FOREIGN_START_X = 52850;
export const BORDER_HIGHWAY_RECT: Rect = {
  x: BORDER_ROAD_START_X,
  y: A2_FULL_Y_TOP,
  w: BORDER_ROAD_END_X - BORDER_ROAD_START_X,
  h: 320,
};
export const BORDER_PLAZA_RECT: Rect = {
  x: 51300,
  y: A2_FULL_Y_TOP - 300, // 12120
  w: 2300,
  h: 920, // 12120..13040
};
export const BORDER_INSPECTION_BAY_RECT: Rect = {
  x: 51760,
  y: A2_FULL_Y_TOP - 260, // 12160
  w: 1320,
  h: 250,
};
export const BORDER_SOUTH_PARKING_RECT: Rect = {
  x: 51760,
  y: A2_FULL_Y_BOTTOM + 10, // 12750
  w: 1320,
  h: 250,
};
export const BORDER_BOOTH_TRIGGER_RECT: Rect = {
  x: 52100,
  y: A2_FULL_Y_TOP - 10,
  w: 440,
  h: 340,
};
export const BORDER_DROPOFF_COMPOUND_RECT: Rect = {
  x: 54450,
  y: A2_FULL_Y_TOP - 360, // 12060
  w: 920,
  h: 360,
};
export const BORDER_DROPOFF_PAD_RECT: Rect = {
  x: 54500,
  y: A2_FULL_Y_TOP - 60,
  w: 820,
  h: 390,
};
export const BORDER_TURNAROUND_RECT: Rect = {
  x: 55700,
  y: A2_FULL_Y_TOP - 80,
  w: 680,
  h: 480,
};

// North-South Paid Autostrada A1 (x: 22340..22660, center x = 22500)
// Passes cleanly between DK-92 (21200) and Wieś Brzozówka / Auto Centrum A2 (22700+)
export const A1_X_LEFT = 22340;
export const A1_X_RIGHT = 22660;
export const A1_CENTER_X = 22500;
export const A1_Y_TOP = 2300;
export const A1_Y_BOTTOM = 38600;
export const A1_SB_LANES = [22370, 22412, 22454] as const;
export const A1_NB_LANES = [22546, 22588, 22630] as const;
export const A1_RECT: Rect = { x: A1_X_LEFT, y: A1_Y_TOP, w: 320, h: A1_Y_BOTTOM - A1_Y_TOP };

// Free Expressway S11 (West North-South corridor: Karkonosze -> A2 -> Stary Toruń -> Ustka-Morska)
export const S11_X_LEFT = 6720;
export const S11_X_RIGHT = 6960;
export const S11_CENTER_X = 6840;
export const S11_SB_LANES = [6754, 6802] as const;
export const S11_NB_LANES = [6878, 6926] as const;
export const S11_RECT: Rect = { x: S11_X_LEFT, y: 2300, w: 240, h: 36300 };

// Free Expressway S17 (East North-South corridor: Tatry/Zakopane -> A2 -> Katowice-Południe -> Hel/Baltic)
export const S17_X_LEFT = 36380;
export const S17_X_RIGHT = 36620;
export const S17_CENTER_X = 36500;
export const S17_SB_LANES = [36414, 36462] as const;
export const S17_NB_LANES = [36538, 36586] as const;
export const S17_RECT: Rect = { x: S17_X_LEFT, y: 2300, w: 240, h: 36300 };

// Free Expressway S7 North Extension (from Metropolia S7 north up through Foothills to DK-28 Mountain Spine)
export const S7_NORTH_EXT_RECT: Rect = {
  x: MC_DX + 6460, // 15960
  y: 2300,
  w: 280,
  h: MC_DY + 388 - 2300,
};

// Western National Road DK-47 / DK-11 (x: 2740..2860, center x = 2800: Karkonosze -> West A2 -> Coast West)
export const DK11_WEST_RECT: Rect = { x: 2740, y: 2300, w: 120, h: 36300 };
export const DK11_CENTER_X = 2800;

// Midland National Road DW-305 (x: 14140..14260, center x = 14200: A2 Central -> Wisła -> DK-15 -> Gdańsk West)
export const DW305_MID_RECT: Rect = { x: 14140, y: A2_FULL_Y_BOTTOM, w: 120, h: 38600 - A2_FULL_Y_BOTTOM };
export const DW305_CENTER_X = 14200;

// Far-East National Road DK-58 (x: 41740..41860, center x = 41800: Tatry East -> A2 East -> Hel Peninsula)
export const DK58_EAST_RECT: Rect = { x: 41740, y: 2300, w: 120, h: 36300 };
export const DK58_CENTER_X = 41800;

// Mountain Scenic Corridor DK-28 (Upper Top Belt y: 2300..2420, connects NW Karkonosze <-> Foothills <-> NE Tatry)
export const DK28_MOUNTAIN_PASS_RECT: Rect = { x: 1800, y: 2300, w: 40800, h: 120 };
export const DK28_CENTER_Y = 2360;
export const MOUNTAIN_TUNNEL_WEST_RECT: Rect = { x: 4700, y: 2278, w: 860, h: 164 };
export const MOUNTAIN_TUNNEL_EAST_RECT: Rect = { x: 39200, y: 2278, w: 860, h: 164 };

// Foothills / Mountain Towns East-West Highway DW-721 (y: 5200..5320, center y = 5260)
// Connects DK-47 West (2800) -> Gryfów-Zdrój -> S11 (6840) -> S7 (16100) -> Podgórzyn -> A1 (22500) -> Zakopane-Podhale -> S17 (36500) -> DK-58 (41800)
export const DW721_FOOTHILLS_RECT: Rect = { x: 2740, y: 5200, w: 39120, h: 120 };
export const DW721_CENTER_Y = 5260;

// Midland East-West National Corridor DK-15 (y: 25740..25860, center y = 25800)
// Connects DK-11 (2800) -> Stary Toruń -> DW-305 (14200) -> Złotopolice -> A1 Viaduct (22500) -> Katowice-Południe -> DK-58 (41800)
export const DK15_MIDLAND_RECT: Rect = { x: 2740, y: 25740, w: 39120, h: 120 };
export const DK15_CENTER_Y = 25800;

// A1 <-> DK-15 Interchange Ramp & Loop Connector (allows switching cleanly between elevated A1 and DK-15)
export const A1_DK15_RAMP_EW_RECT: Rect = { x: 21780, y: 24720, w: 560, h: 100 };
export const A1_DK15_RAMP_NS_RECT: Rect = { x: 21780, y: 24720, w: 100, h: 1020 };

// Lower Midland East-West Route DW-400 (y: 31740..31860, center y = 31800)
// Connects DK-11 -> S11 -> DW-305 -> A1 -> Wieś Sosnowa (27200) -> S17 -> DK-58
export const DW400_SOUTH_MID_RECT: Rect = { x: 2740, y: 31740, w: 39120, h: 120 };
export const DW400_CENTER_Y = 31800;

// Stary Toruń City Grid (x: 5600..11200, y: 24400..29000)
export const TORUN_SOUTH_BLVD_RECT: Rect = { x: 6720, y: 27360, w: 4280, h: 112 }; // ul. Kopernika
export const TORUN_EAST_RING_RECT: Rect = { x: 10880, y: 25740, w: 120, h: 1732 }; // ul. Piernikowa
export const TORUN_MARKET_AVE_RECT: Rect = { x: 9240, y: 24600, w: 110, h: 2760 }; // ul. Staromiejska
export const TORUN_NORTH_LOOP_RECT: Rect = { x: 6960, y: 24600, w: 2390, h: 104 };

// Katowice-Południe City Grid (x: 32600..38800, y: 24300..29200)
export const KATOWICE_WEST_RING_RECT: Rect = { x: 32900, y: 24500, w: 120, h: 3100 };
export const KATOWICE_SOUTH_BLVD_RECT: Rect = { x: 32900, y: 27480, w: 5600, h: 120 }; // al. Spodka
export const KATOWICE_EAST_AVE_RECT: Rect = { x: 38380, y: 24500, w: 120, h: 3100 };
export const KATOWICE_NORTH_AVE_RECT: Rect = { x: 32900, y: 24500, w: 5600, h: 112 };

// Isolated Farm & Forest Dirt Lanes
export const PODGORZYN_FARM_DIRT_RECT: Rect = { x: 20400, y: 3680, w: 72, h: 1560 };
export const ZLOTOPOLICE_DIRT_LANE_RECT: Rect = { x: 17360, y: 25860, w: 72, h: 1840 };
export const ZLOTOPOLICE_DIRT_BRANCH_RECT: Rect = { x: 17360, y: 27628, w: 1480, h: 72 };
export const SOSNOWA_FOREST_DIRT_RECT: Rect = { x: 28200, y: 29900, w: 72, h: 1840 };
export const SOSNOWA_FOREST_SPUR_RECT: Rect = { x: 28200, y: 29900, w: 1440, h: 72 };

// South Baltic Coast Highway DW-214 (y: 38440..38600) & Seaside Promenade DW-216 (y: 39260..39400)
export const COAST_DW214_RECT: Rect = { x: 2740, y: 38440, w: 40180, h: 160 };
export const COAST_DW214_CENTER_Y = 38520;
export const COAST_PROMENADE_DW216_RECT: Rect = { x: 5200, y: 39260, w: 37720, h: 140 };
export const COAST_DW216_CENTER_Y = 39330;
export const COAST_LOOP_USTKA_W_RECT: Rect = { x: 5200, y: 38600, w: 110, h: 660 };
export const COAST_LOOP_USTKA_E_RECT: Rect = { x: 10200, y: 38600, w: 110, h: 660 };
export const COAST_LOOP_GDANSK_W_RECT: Rect = { x: 20700, y: 38600, w: 110, h: 660 };
export const COAST_LOOP_GDANSK_E_RECT: Rect = { x: 24200, y: 38600, w: 110, h: 660 };
export const COAST_LOOP_HEL_E_RECT: Rect = { x: 42800, y: 38440, w: 120, h: 960 };

// ============================================================================
// REGIONAL LANDMARKS, SERVICES, SHOPS, PHARMACIES & AUTO WORKSHOPS
// ============================================================================

// NW Mountains: Karkonosze & Gryfów-Zdrój
export const GRYFOW_V2_GAS_RECT: Rect = { x: 3100, y: 4920, w: 334, h: 224 };
export const GRYFOW_V2_TOWN_HALL_RECT: Rect = { x: 5480, y: 4910, w: 320, h: 230 };
export const GRYFOW_V2_MARKET_RECT: Rect = { x: 5980, y: 4900, w: 440, h: 240 };
export const GRYFOW_V2_ZABKA_RECT: Rect = { x: 7160, y: 4930, w: 190, h: 210 };
export const PHARMACY_GRYFOW_RECT: Rect = { x: 7440, y: 4930, w: 175, h: 210 };
export const WORKSHOP_GRYFOW_RECT: Rect = { x: 7720, y: 4920, w: 290, h: 220 };
export const GRYFOW_V2_INN_RECT: Rect = { x: 8120, y: 4910, w: 320, h: 230 };
export const GRYFOW_COTTAGE_PROP_RECT: Rect = { x: 8560, y: 4905, w: 340, h: 235 };
export const MOUNTAIN_WEST_CHALET_RECT: Rect = { x: 7400, y: 1980, w: 440, h: 255 };

// North Foothills: Podgórzyn
export const PODGORZYN_V2_COTTAGE_1_RECT: Rect = { x: 18380, y: 4930, w: 230, h: 190 };
export const PODGORZYN_V2_INN_RECT: Rect = { x: 18780, y: 4900, w: 340, h: 240 };
export const PODGORZYN_V2_COTTAGE_2_RECT: Rect = { x: 19280, y: 4930, w: 230, h: 190 };
export const PODGORZYN_FARMHOUSE_RECT: Rect = { x: 20540, y: 3720, w: 280, h: 200 };

// NE Mountains: Tatry Wschodnie & Zakopane-Podhale
export const ZAKOPANE_GAS_RECT: Rect = { x: 34950, y: 4920, w: 334, h: 224 };
export const ZAKOPANE_MARKET_RECT: Rect = { x: 35550, y: 4900, w: 440, h: 240 };
export const ZAKOPANE_ZABKA_RECT: Rect = { x: 36850, y: 4930, w: 190, h: 210 };
export const PHARMACY_ZAKOPANE_RECT: Rect = { x: 37140, y: 4930, w: 175, h: 210 };
export const WORKSHOP_ZAKOPANE_RECT: Rect = { x: 37420, y: 4920, w: 290, h: 220 };
export const ZAKOPANE_INN_RECT: Rect = { x: 37820, y: 4910, w: 320, h: 230 };
export const ZAKOPANE_CHALET_PROP_RECT: Rect = { x: 38260, y: 4900, w: 380, h: 245 };
export const MOUNTAIN_EAST_CHALET_RECT: Rect = { x: 37600, y: 1980, w: 460, h: 255 };

// West Midlands: Stary Toruń
export const TORUN_ZABKA_RECT: Rect = { x: 7350, y: 25480, w: 190, h: 210 };
export const PHARMACY_TORUN_RECT: Rect = { x: 7650, y: 25480, w: 175, h: 210 };
export const WORKSHOP_TORUN_RECT: Rect = { x: 7940, y: 25470, w: 290, h: 220 };
export const GAS_STATION_TORUN_RECT: Rect = { x: 8360, y: 25470, w: 334, h: 224 };
export const TORUN_FLAT_PROP_RECT: Rect = { x: 9600, y: 25440, w: 360, h: 240 };

// Central Midlands: Wieś Złotopolice & A1 MOP
export const ZLOTOPOLICE_SHOP_RECT: Rect = { x: 16400, y: 25480, w: 220, h: 200 };
export const ZLOTOPOLICE_FARM_PROP_RECT: Rect = { x: 17650, y: 25440, w: 360, h: 240 };
export const ZLOTOPOLICE_ISOLATED_COTTAGE_RECT: Rect = { x: 18920, y: 27480, w: 260, h: 190 };
export const ZLOTOPOLICE_BARN_RECT: Rect = { x: 16820, y: 26120, w: 340, h: 210 };
export const ZLOTOPOLICE_SILO_RECT: Rect = { x: 17190, y: 26150, w: 72, h: 72 };
export const A1_MOP_NORTH_RECT: Rect = { x: 22740, y: 17200, w: 380, h: 240 };
export const A1_MOP_SOUTH_RECT: Rect = { x: 22740, y: 31200, w: 380, h: 240 };

// East Midlands: Wieś Sosnowa & Katowice-Południe
export const SOSNOWA_SHOP_RECT: Rect = { x: 26900, y: 31480, w: 210, h: 200 };
export const WORKSHOP_SOSNOWA_RECT: Rect = { x: 27240, y: 31470, w: 280, h: 210 };
export const SOSNOWA_COTTAGE_PROP_RECT: Rect = { x: 28620, y: 31440, w: 350, h: 235 };
export const SOSNOWA_ISOLATED_CABIN_RECT: Rect = { x: 29720, y: 29820, w: 250, h: 185 };

// Hidden Large Prison Complex in the Deep Eastern Pine Forest ("Zakład Karny i Areszt Śledczy Czarny Bór" off DW-400)
export const PRISON_COMPLEX_COMPOUND_RECT: Rect = { x: 39100, y: 29700, w: 1200, h: 980 };
export const PRISON_GATEHOUSE_RECT: Rect = { x: 39520, y: 30460, w: 360, h: 210 };
export const PRISON_ACCESS_ROAD_RECT: Rect = { x: 39640, y: 30670, w: 120, h: 1080 };
export const PRISON_CELLBLOCK_A_RECT: Rect = { x: 39160, y: 29780, w: 340, h: 580 };
export const PRISON_CELLBLOCK_B_RECT: Rect = { x: 39900, y: 29780, w: 340, h: 580 };
export const PRISON_CELLBLOCK_C_RECT: Rect = { x: 39530, y: 29760, w: 340, h: 220 };
export const PRISON_YARD_RECT: Rect = { x: 39520, y: 30010, w: 360, h: 420 };

export const KATOWICE_ZABKA_RECT: Rect = { x: 34200, y: 25480, w: 190, h: 210 };
export const PHARMACY_KATOWICE_RECT: Rect = { x: 34520, y: 25480, w: 175, h: 210 };
export const WORKSHOP_KATOWICE_RECT: Rect = { x: 34820, y: 25470, w: 290, h: 220 };
export const GAS_STATION_KATOWICE_RECT: Rect = { x: 35240, y: 25470, w: 334, h: 224 };
export const KATOWICE_APT_PROP_RECT: Rect = { x: 36920, y: 25440, w: 390, h: 245 };

// South Baltic Coast: Ustka-Morska, Gdańsk-Port, Hel-Bursztyn
export const USTKA_VILLA_PROP_RECT: Rect = { x: 5560, y: 38820, w: 420, h: 245 };
export const USTKA_FISH_TAVERN_RECT: Rect = { x: 7160, y: 38820, w: 340, h: 240 };
export const USTKA_HOTEL_BALTIC_RECT: Rect = { x: 7640, y: 38820, w: 420, h: 240 };
export const USTKA_ZABKA_RECT: Rect = { x: 8200, y: 38835, w: 190, h: 215 };
export const PHARMACY_USTKA_RECT: Rect = { x: 8500, y: 38835, w: 175, h: 215 };
export const WORKSHOP_USTKA_RECT: Rect = { x: 8790, y: 38830, w: 290, h: 220 };
export const GAS_STATION_USTKA_RECT: Rect = { x: 9220, y: 38825, w: 334, h: 224 };
export const USTKA_PIER_RECT: Rect = { x: 7600, y: 39580, w: 480, h: 2150 };

export const GDANSK_ZABKA_RECT: Rect = { x: 20960, y: 38835, w: 190, h: 215 };
export const PHARMACY_GDANSK_RECT: Rect = { x: 21270, y: 38835, w: 175, h: 215 };
export const WORKSHOP_GDANSK_RECT: Rect = { x: 21560, y: 38830, w: 290, h: 220 };
export const GAS_STATION_GDANSK_RECT: Rect = { x: 22920, y: 38825, w: 334, h: 224 };

export const HEL_ZABKA_RECT: Rect = { x: 37200, y: 38835, w: 190, h: 215 };
export const HEL_HOUSE_PROP_RECT: Rect = { x: 37720, y: 38820, w: 360, h: 240 };
export const HEL_LIGHTHOUSE_RECT: Rect = { x: 42150, y: 39520, w: 230, h: 248 };

// ============================================================================
// MOUNTAINS, RIVERS, BRIDGES, VIADUCTS, TOLLS, FIELDS, MOCKUPS, SIGNS
// ============================================================================

export const WORLD_MOUNTAIN_MASSIFS: WorldMountainMassifSpec[] = [
  // NW Corner: Karkonosze
  { id: 'mtn_nw_1', name: 'Śnieżka Zachodnia', rect: { x: 120, y: 120, w: 4600, h: 1780 }, peakHeightLabel: '1603 m n.p.m.', elevationM: 1603, snowCap: true, hasSnowCap: true },
  { id: 'mtn_nw_2', name: 'Czarny Grzbiet', rect: { x: 5200, y: 140, w: 5400, h: 1620 }, peakHeightLabel: '1480 m n.p.m.', elevationM: 1480, snowCap: true, hasSnowCap: true },
  { id: 'mtn_nw_3', name: 'Szrenica & Kocioł', rect: { x: 140, y: 2640, w: 2320, h: 2400 }, peakHeightLabel: '1362 m n.p.m.', elevationM: 1362, snowCap: false, hasSnowCap: false },
  { id: 'mtn_nw_4', name: 'Przełęcz Karkonoska', rect: { x: 11200, y: 160, w: 3200, h: 1550 }, peakHeightLabel: '1290 m n.p.m.', elevationM: 1290, snowCap: false, hasSnowCap: false },
  // NE Corner: Tatry Wschodnie
  { id: 'mtn_ne_1', name: 'Giewont & Kasprowy', rect: { x: 31200, y: 160, w: 4600, h: 1620 }, peakHeightLabel: '1987 m n.p.m.', elevationM: 1987, snowCap: true, hasSnowCap: true },
  { id: 'mtn_ne_2', name: 'Rysy & Morskie Oko', rect: { x: 36400, y: 120, w: 5400, h: 1720 }, peakHeightLabel: '2499 m n.p.m.', elevationM: 2499, snowCap: true, hasSnowCap: true },
  { id: 'mtn_ne_3', name: 'Tatry Bielskie', rect: { x: 42150, y: 140, w: 2700, h: 3600 }, peakHeightLabel: '2152 m n.p.m.', elevationM: 2152, snowCap: true, hasSnowCap: true },
];

export const WORLD_RIVERS: WorldRiverSpec[] = [
  {
    id: 'river_gorska',
    name: 'Rzeka Bóbr / Dunajec Górski',
    rect: { x: 0, y: 4160, w: WORLD_W_45, h: 240 },
    bankMargin: 28,
  },
  {
    id: 'river_wisla',
    name: 'Rzeka Wisła',
    rect: { x: 0, y: 20480, w: WORLD_W_45, h: 460 },
    bankMargin: 32,
  },
];

export const WORLD_BRIDGES: WorldBridgeSpec[] = [
  // Bridges over Northern Mountain River (y: 4160..4400)
  { id: 'br_gorska_dk47', name: 'Most DK-47 nad Bobrem', roadBadge: 'DK47', rect: { x: 2732, y: 4140, w: 136, h: 280 }, axis: 'ns' },
  { id: 'br_gorska_s11', name: 'Most Ekspresowy S11', roadBadge: 'S11', rect: { x: 6710, y: 4140, w: 260, h: 280 }, axis: 'ns' },
  { id: 'br_gorska_s7', name: 'Most Ekspresowy S7', roadBadge: 'S7', rect: { x: 15950, y: 4140, w: 300, h: 280 }, axis: 'ns' },
  { id: 'br_gorska_a1', name: 'Most Autostradowy A1', roadBadge: 'A1', rect: { x: 22330, y: 4140, w: 340, h: 280 }, axis: 'ns' },
  { id: 'br_gorska_s17', name: 'Most Ekspresowy S17', roadBadge: 'S17', rect: { x: 36370, y: 4140, w: 260, h: 280 }, axis: 'ns' },
  { id: 'br_gorska_dk58', name: 'Most DK-58 nad Dunajcem', roadBadge: 'DK58', rect: { x: 41732, y: 4140, w: 136, h: 280 }, axis: 'ns' },
  // Bridges over Wisła River (y: 20480..20940)
  { id: 'br_wisla_dk11', name: 'Most DK-11 na Wiśle', roadBadge: 'DK11', rect: { x: 2732, y: 20460, w: 136, h: 500 }, axis: 'ns' },
  { id: 'br_wisla_s11', name: 'Most S11 Toruń-Wisła', roadBadge: 'S11', rect: { x: 6710, y: 20460, w: 260, h: 500 }, axis: 'ns' },
  { id: 'br_wisla_dw305', name: 'Most DW-305 nad Wisłą', roadBadge: 'DW305', rect: { x: 14132, y: 20460, w: 136, h: 500 }, axis: 'ns' },
  { id: 'br_wisla_a1', name: 'Wielki Most Autostradowy A1', roadBadge: 'A1', rect: { x: 22330, y: 20460, w: 340, h: 500 }, axis: 'ns' },
  { id: 'br_wisla_s17', name: 'Most S17 Wschód', roadBadge: 'S17', rect: { x: 36370, y: 20460, w: 260, h: 500 }, axis: 'ns' },
  { id: 'br_wisla_dk58', name: 'Most DK-58 nad Wisłą', roadBadge: 'DK58', rect: { x: 41732, y: 20460, w: 136, h: 500 }, axis: 'ns' },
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
    rect: { x: A1_X_LEFT - 12, y: 25660, w: 344, h: 280 },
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
    name: 'Wiadukt S17 nad DK-15 (Katowice)',
    upperRoadBadge: 'S17',
    lowerRoadBadge: 'DK15',
    rect: { x: S17_X_LEFT - 12, y: 25660, w: 264, h: 280 },
    upperAxis: 'ns',
  },
];

export const WORLD_TOLL_BOOTHS: WorldTollBoothSpec[] = [
  {
    id: 'toll_a2_west',
    name: 'PPO A2 Zachód (Pobór Opłat)',
    highway: 'A2',
    feePln: 28,
    rect: { x: MC_DX + 7820, y: A2_FULL_Y_TOP - 8, w: 160, h: 336 },
    axis: 'ew',
  },
  {
    id: 'toll_a2_east',
    name: 'PPO A2 Wschód (Pobór Opłat)',
    highway: 'A2',
    feePln: 28,
    rect: { x: MC_DX + 18850, y: A2_FULL_Y_TOP - 8, w: 160, h: 336 },
    axis: 'ew',
  },
  {
    id: 'toll_a1_north',
    name: 'PPO A1 Północ (Bursztynowa)',
    highway: 'A1',
    feePln: 28,
    rect: { x: A1_X_LEFT - 8, y: 16180, w: 336, h: 160 },
    axis: 'ns',
  },
  {
    id: 'toll_a1_south',
    name: 'PPO A1 Południe (Wybrzeże)',
    highway: 'A1',
    feePln: 28,
    rect: { x: A1_X_LEFT - 8, y: 32540, w: 336, h: 160 },
    axis: 'ns',
  },
];

export const WORLD_DIRECTION_SIGNS: WorldDirectionSignSpec[] = [
  { id: 'dir_s11_a2', x: 6630, y: 12340, kind: 'express', routeCode: 'S11', title: '↑ S11 Gryfów-Zdrój', subtitle: '→ A2 Metropolia · ↓ Stary Toruń', lines: ['↑ S11 Gryfów-Zdrój', '→ A2 Metropolia (Płatna)', '↓ S11 Stary Toruń / Ustka'] },
  { id: 'dir_s7_main', x: 16300, y: 9290, kind: 'express', routeCode: 'S7', title: '↑ S7 Podgórzyn / Góry', subtitle: '← Metropolia · → S8 Lipowa', lines: ['↑ S7 Podgórzyn / Góry', '← Metropolia Centrum', '→ S8 Lipowa / A1'] },
  { id: 'dir_a1_a2', x: 22240, y: 12320, kind: 'motorway_blue', routeCode: 'A1', title: '↑ A1 Podgórzyn / Tatry', subtitle: '← A2 Metropolia · ↓ Gdańsk-Port', lines: ['↑ A1 Podgórzyn / Tatry', '← A2 Metropolia · → A2 Nowe Miasto', '↓ A1 Łódź / Gdańsk-Port'] },
  { id: 'dir_s8_a1', x: 22120, y: 9930, kind: 'express', routeCode: 'S8', title: '↑ A1 Tatry / Podgórzyn', subtitle: '→ S8 Brzozówka / Nowe Miasto', lines: ['↑ A1 Tatry / Podgórzyn', '→ S8 Brzozówka / Nowe Miasto', '↓ A1 Strefa Centralna'] },
  { id: 'dir_dk15_torun', x: 10940, y: 25660, kind: 'national', routeCode: 'DK15', title: '← Stary Toruń (Rynek)', subtitle: '→ DK-15 Złotopolice / A1', lines: ['← Stary Toruń (Rynek)', '→ DK-15 Złotopolice / A1', '↓ ul. Piernikowa'] },
  { id: 'dir_a1_dk15_ramp', x: 21700, y: 25650, kind: 'motorway_blue', routeCode: 'A1', title: '↑ Zjazd na A1 (Północ/Południe)', subtitle: '← Stary Toruń · → Katowice', lines: ['↑ Zjazd na A1 (Północ/Południe)', '← Stary Toruń · → Katowice', '↓ DW-400 Sosnowa'] },
  { id: 'dir_s17_katowice', x: 36280, y: 25660, kind: 'express', routeCode: 'S17', title: '↑ S17 A2 / Zakopane-Podhale', subtitle: '← Katowice Centrum · ↓ Hel', lines: ['↑ S17 A2 / Zakopane-Podhale', '← DK-15 Katowice Centrum', '↓ S17 Hel-Bursztyn (Bałtyk)'] },
  { id: 'dir_dw214_gdansk', x: 22200, y: 38360, kind: 'voivodeship_yellow', routeCode: 'DW214', title: '← DW-214 Ustka-Morska', subtitle: '↑ A1 Metropolia · → Gdańsk / Hel', lines: ['← DW-214 Ustka-Morska', '↑ A1 Metropolia / Góry', '→ Gdańsk-Port / Hel'] },
  { id: 'dir_gryfow_pass', x: 6620, y: 5130, kind: 'national', routeCode: 'DK28', title: '↑ Przełęcz pod Śnieżką (DK-28)', subtitle: '← DK-47 · → Gryfów-Zdrój', lines: ['↑ Przełęcz pod Śnieżką (DK-28)', '← DK-47 · → Gryfów-Zdrój', '↓ S11 Stary Toruń'] },
  { id: 'dir_zakopane_east', x: 36280, y: 5130, kind: 'national', routeCode: 'DK28', title: '↑ Tatry Wschodnie (DK-28)', subtitle: '→ Zakopane-Podhale · ↓ S17', lines: ['↑ Tatry Wschodnie (DK-28)', '→ Zakopane-Podhale', '↓ S17 Nowe Miasto / Katowice'] },
  { id: 'dir_prison_czarny_bor', x: 39480, y: 31670, kind: 'voivodeship_yellow', routeCode: 'SW', title: '↑ Zakład Karny „Czarny Bór” (Las)', subtitle: '← DW-400 Sosnowa · → DK-58', lines: ['↑ Zakład Karny i Areszt Śledczy', '⚠️ Teren Zamknięty Służby Więziennej', '← DW-400 Sosnowa · → DK-58'] },
  { id: 'dir_border_east_approach', x: 44920, y: 12320, kind: 'motorway_blue', routeCode: 'E30', title: '→ PRZEJŚCIE GRANICZNE WSCHÓD (7,5 km)', subtitle: 'Dokumenty · Kontrola celna · Wyrywkowe rewizje', lines: ['→ Długa prosta graniczna E30 / A2', '🛃 Kolejka do kontroli paszportowej', '⚠️ Wyrywkowe kontrole bagażu i pojazdów'] },
  { id: 'dir_border_plaza', x: 51120, y: 12320, kind: 'express', routeCode: 'PL/BY', title: '🛃 PRZEJŚCIE GRANICZNE — ZWOLNIJ!', subtitle: '↑ Zatoka kontroli szczegółowej · → Odprawa paszportowa', lines: ['↓ Przygotuj dokumenty (Dowód / Prawo jazdy)', '↑ Zatoka Kontroli Szczegółowej (wyrywkowa)', '→ Punkt odbioru za granicą (2,2 km za szlabanem)'] },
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
  // Foothill meadows & orchards
  mkField('fld_f1', { x: 16650, y: 5600, w: 2800, h: 1700 }, 'meadow'),
  mkField('fld_f2', { x: 23100, y: 5650, w: 3400, h: 1850 }, 'wheat'),
  mkField('fld_f3', { x: 29400, y: 5650, w: 3200, h: 1800 }, 'meadow'),
  // Midland large agricultural belts (between A2 and Wisła, and between Wisła and Coast)
  mkField('fld_m1', { x: 3400, y: 13600, w: 2900, h: 2400 }, 'wheat'),
  mkField('fld_m2', { x: 3400, y: 16400, w: 2900, h: 2600 }, 'rapeseed'),
  mkField('fld_m3', { x: 7600, y: 14200, w: 4800, h: 2600 }, 'wheat'),
  mkField('fld_m4', { x: 14800, y: 13800, w: 4600, h: 2400 }, 'plowed'),
  mkField('fld_m5', { x: 15200, y: 16600, w: 4800, h: 2600 }, 'rapeseed'),
  mkField('fld_m6', { x: 23400, y: 13800, w: 5200, h: 2600 }, 'wheat'),
  mkField('fld_m7', { x: 29400, y: 14000, w: 4800, h: 2800 }, 'orchard'),
  // Around Złotopolice & Sosnowa (y: 22000..31000)
  mkField('fld_z1', { x: 14800, y: 22000, w: 4200, h: 2600 }, 'wheat'),
  mkField('fld_z2', { x: 15200, y: 28200, w: 4400, h: 2600 }, 'rapeseed'),
  mkField('fld_z3', { x: 23400, y: 21800, w: 4600, h: 2800 }, 'plowed'),
  mkField('fld_z4', { x: 23400, y: 26600, w: 4200, h: 2800 }, 'wheat'),
  // Southern Plains toward Baltic Coast (y: 32600..37400)
  mkField('fld_s1', { x: 7800, y: 32600, w: 5200, h: 3200 }, 'meadow'),
  mkField('fld_s2', { x: 15200, y: 32600, w: 5600, h: 3200 }, 'wheat'),
  mkField('fld_s3', { x: 23400, y: 32800, w: 5800, h: 3000 }, 'rapeseed'),
  mkField('fld_s4', { x: 30200, y: 32600, w: 5200, h: 3000 }, 'meadow'),
];

export const EXTRA_FOREST_RECTS: Rect[] = [
  // NW Foothills & Mountain Forests
  { x: 3200, y: 2700, w: 3000, h: 1200 },
  { x: 7400, y: 2650, w: 4200, h: 1250 },
  { x: 9600, y: 5600, w: 4400, h: 2300 },
  // NE Tatry Forests
  { x: 29400, y: 2650, w: 5800, h: 1250 },
  { x: 33200, y: 5650, w: 2800, h: 2400 },
  // West & Central Woodland Belts
  { x: 3400, y: 6000, w: 2800, h: 3200 },
  { x: 7500, y: 17400, w: 5400, h: 2400 },
  { x: 23600, y: 17000, w: 6200, h: 2600 },
  { x: 31200, y: 17400, w: 4600, h: 2400 },
  // Wieś Sosnowa Deep Pine Forests
  { x: 24600, y: 29600, w: 3200, h: 1800 },
  { x: 28600, y: 26600, w: 3400, h: 2600 },
  { x: 37400, y: 29600, w: 3800, h: 4200 },
  { x: 37400, y: 13600, w: 3800, h: 4800 },
];

export const WORLD_MOCKUP_BUILDINGS: WorldMockupBuildingSpec[] = [
  // Stary Toruń historic tenements & town square mockups
  { id: 'mk_torun_1', city: 'torun', rect: { x: 7350, y: 26100, w: 420, h: 260 }, roofHex: '#991b1b', facadeHex: '#fef3c7', accentHex: '#fbbf24', label: 'Kamienica Gotycka #1', kind: 'tenement' },
  { id: 'mk_torun_2', city: 'torun', rect: { x: 7920, y: 26100, w: 480, h: 260 }, roofHex: '#7c2d12', facadeHex: '#fed7aa', accentHex: '#fb923c', label: 'Kamienica Kupiecka #2', kind: 'tenement' },
  { id: 'mk_torun_3', city: 'torun', rect: { x: 8560, y: 26100, w: 520, h: 280 }, roofHex: '#7f1d1d', facadeHex: '#fde68a', accentHex: '#f59e0b', label: 'Dom Piernikarski #3', kind: 'tenement' },
  { id: 'mk_torun_4', city: 'torun', rect: { x: 7400, y: 26850, w: 460, h: 280 }, roofHex: '#9a3412', facadeHex: '#ffedd5', accentHex: '#fb923c', label: 'Kamienica Staromiejska #4', kind: 'tenement' },
  { id: 'mk_torun_5', city: 'torun', rect: { x: 8040, y: 26850, w: 520, h: 280 }, roofHex: '#881337', facadeHex: '#fce7f3', accentHex: '#f472b6', label: 'Pasaż Kopernika #5', kind: 'tenement' },
  { id: 'mk_torun_6', city: 'torun', rect: { x: 9600, y: 26100, w: 460, h: 280 }, roofHex: '#7c2d12', facadeHex: '#fef3c7', accentHex: '#fbbf24', label: 'Kamienica Pod Gwiazdą', kind: 'tenement' },
  { id: 'mk_torun_7', city: 'torun', rect: { x: 10180, y: 26100, w: 480, h: 280 }, roofHex: '#991b1b', facadeHex: '#fde68a', accentHex: '#facc15', label: 'Sukiennice Toruńskie', kind: 'tenement' },
  { id: 'mk_torun_8', city: 'torun', rect: { x: 7200, y: 24860, w: 540, h: 260 }, roofHex: '#334155', facadeHex: '#e2e8f0', accentHex: '#94a3b8', label: 'Kwartał Północny #1', kind: 'tenement' },
  { id: 'mk_torun_9', city: 'torun', rect: { x: 8000, y: 24860, w: 540, h: 260 }, roofHex: '#7c2d12', facadeHex: '#fef3c7', accentHex: '#fbbf24', label: 'Kwartał Północny #2', kind: 'tenement' },
  // Katowice-Południe modern corporate towers & industrial blocks
  { id: 'mk_kat_1', city: 'katowice', rect: { x: 33300, y: 24820, w: 580, h: 320 }, roofHex: '#0f172a', facadeHex: '#334155', accentHex: '#38bdf8', label: 'Silesia Business Tower A', kind: 'tower' },
  { id: 'mk_kat_2', city: 'katowice', rect: { x: 34200, y: 24820, w: 620, h: 320 }, roofHex: '#1e293b', facadeHex: '#475569', accentHex: '#22d3ee', label: 'Silesia Business Tower B', kind: 'tower' },
  { id: 'mk_kat_3', city: 'katowice', rect: { x: 35100, y: 24820, w: 560, h: 320 }, roofHex: '#0f172a', facadeHex: '#1e293b', accentHex: '#f59e0b', label: 'Katowice Hub Financial', kind: 'tower' },
  { id: 'mk_kat_4', city: 'katowice', rect: { x: 33400, y: 26120, w: 680, h: 340 }, roofHex: '#334155', facadeHex: '#94a3b8', accentHex: '#fb923c', label: 'Zakłady Śląskie „Huta-Stal”', kind: 'factory' },
  { id: 'mk_kat_5', city: 'katowice', rect: { x: 34400, y: 26120, w: 680, h: 340 }, roofHex: '#1e293b', facadeHex: '#cbd5e1', accentHex: '#38bdf8', label: 'Centrum Kongresowe Południe', kind: 'tower' },
  { id: 'mk_kat_6', city: 'katowice', rect: { x: 36950, y: 26120, w: 640, h: 340 }, roofHex: '#0c4a6e', facadeHex: '#bae6fd', accentHex: '#38bdf8', label: 'Apartamentowce „Silesia Park”', kind: 'tower' },
  { id: 'mk_kat_7', city: 'katowice', rect: { x: 36950, y: 26820, w: 720, h: 340 }, roofHex: '#1e293b', facadeHex: '#e2e8f0', accentHex: '#94a3b8', label: 'Terminal Magazynowy Katowice', kind: 'warehouse' },
  // Zakopane-Podhale mountain chalets
  { id: 'mk_zak_1', city: 'zakopane', rect: { x: 35000, y: 5450, w: 380, h: 230 }, roofHex: '#451a03', facadeHex: '#fde68a', accentHex: '#f59e0b', label: 'Willa Góralska „Limba”', kind: 'chalet' },
  { id: 'mk_zak_2', city: 'zakopane', rect: { x: 35600, y: 5450, w: 400, h: 230 }, roofHex: '#7c2d12', facadeHex: '#fef3c7', accentHex: '#fbbf24', label: 'Pensjonat „Pod Giewontem”', kind: 'chalet' },
  { id: 'mk_zak_3', city: 'zakopane', rect: { x: 36950, y: 5450, w: 420, h: 230 }, roofHex: '#451a03', facadeHex: '#fed7aa', accentHex: '#fb923c', label: 'Chata Tatrzańska „Siklawa”', kind: 'chalet' },
  { id: 'mk_zak_4', city: 'zakopane', rect: { x: 37600, y: 5450, w: 440, h: 230 }, roofHex: '#78350f', facadeHex: '#fef3c7', accentHex: '#facc15', label: 'Rezydencja Podhalańska', kind: 'chalet' },
  // Gryfów-Zdrój mockups
  { id: 'mk_gryf_1', city: 'gryfow', rect: { x: 5500, y: 5440, w: 380, h: 220 }, roofHex: '#7c2d12', facadeHex: '#fef3c7', accentHex: '#fbbf24', label: 'Dom Zdrojowy „Karkonosze”', kind: 'tenement' },
  { id: 'mk_gryf_2', city: 'gryfow', rect: { x: 6050, y: 5440, w: 420, h: 220 }, roofHex: '#991b1b', facadeHex: '#f1f5f9', accentHex: '#f87171', label: 'Sanatorium „Zdrój”', kind: 'tenement' },
  { id: 'mk_gryf_3', city: 'gryfow', rect: { x: 7250, y: 5440, w: 420, h: 220 }, roofHex: '#334155', facadeHex: '#e2e8f0', accentHex: '#94a3b8', label: 'Pensjonat Górski „Sudety”', kind: 'chalet' },
  // Gdańsk-Port Shipyard Cranes & Warehouses
  { id: 'mk_gdansk_1', city: 'gdansk', rect: { x: 23500, y: 38820, w: 580, h: 250 }, roofHex: '#1e3a8a', facadeHex: '#cbd5e1', accentHex: '#38bdf8', label: 'Magazyn Portowy Gdańsk BCT', kind: 'warehouse' },
  { id: 'mk_gdansk_2', city: 'gdansk', rect: { x: 23300, y: 39600, w: 720, h: 340 }, roofHex: '#b91c1c', facadeHex: '#e2e8f0', accentHex: '#f97316', label: 'Stocznia & Żurawie Portowe', kind: 'port_crane' },
  // Ustka-Morska coastal villas mockup
  { id: 'mk_ustka_1', city: 'ustka', rect: { x: 6160, y: 38820, w: 380, h: 220 }, roofHex: '#0c4a6e', facadeHex: '#e0f2fe', accentHex: '#38bdf8', label: 'Pensjonat „Morska Bryza”', kind: 'chalet' },
  { id: 'mk_ustka_2', city: 'ustka', rect: { x: 6680, y: 38820, w: 360, h: 220 }, roofHex: '#0284c7', facadeHex: '#f8fafc', accentHex: '#7dd3fc', label: 'Apartamenty Wydmowe Ustka', kind: 'chalet' },
];

export const EXTRA_TREES: Array<{ x: number; y: number; r: number }> = (() => {
  const trees: Array<{ x: number; y: number; r: number }> = [];
  let seed = 4219;
  const nextRand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (const fr of EXTRA_FOREST_RECTS) {
    const count = Math.min(22, Math.max(8, Math.round((fr.w * fr.h) / 420000)));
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
// SPATIAL HASH GRID FOR O(1) COLLISION & ROAD LOOKUPS (600 PX CELLS)
// ============================================================================
export class SpatialRectGrid<T extends Rect> {
  private readonly cellSize: number;
  private readonly buckets = new Map<number, T[]>();

  constructor(items: readonly T[], cellSize = 600) {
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

  constructor(trees: ReadonlyArray<{ x: number; y: number; r: number }>, cellSize = 600) {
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
export const STARY_TORUN_TOWN_HALL_RECT: Rect = { x: 8680, y: 25440, w: 460, h: 250 };
export const TORUN_MARKET_RECT = STARY_TORUN_TOWN_HALL_RECT;
export const KATOWICE_SPODEK_ARENA_RECT: Rect = { x: 35740, y: 25420, w: 540, h: 265 };
export const KATOWICE_SKY_RECT = KATOWICE_SPODEK_ARENA_RECT;
export const ZLOTOPOLICE_CHURCH_RECT: Rect = { x: 16920, y: 25460, w: 320, h: 220 };
export const SOSNOWA_MILL_RECT: Rect = { x: 27680, y: 31460, w: 360, h: 220 };
export const GDANSK_PORT_TERMINAL_RECT: Rect = { x: 23500, y: 38820, w: 580, h: 250 };
export const GDANSK_PORT_CRANES_RECT = GDANSK_PORT_TERMINAL_RECT;
export const GDANSK_CRANE_1_RECT: Rect = { x: 22850, y: 39620, w: 220, h: 220 };
export const GDANSK_CRANE_2_RECT: Rect = { x: 23450, y: 39620, w: 220, h: 220 };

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
  { id: 'pharmacy_gryfow', title: 'APTEKA ZDROJOWA · GRYFÓW', rect: PHARMACY_GRYFOW_RECT },
  { id: 'pharmacy_zakopane', title: 'APTEKA TATRZAŃSKA · ZAKOPANE', rect: PHARMACY_ZAKOPANE_RECT },
  { id: 'pharmacy_torun', title: 'APTEKA KOPERNIKAŃSKA · STARY TORUŃ', rect: PHARMACY_TORUN_RECT },
  { id: 'pharmacy_katowice', title: 'APTEKA ŚLĄSKA 24H · KATOWICE-PŁD', rect: PHARMACY_KATOWICE_RECT },
  { id: 'pharmacy_ustka', title: 'APTEKA NADMORSKA · USTKA', rect: PHARMACY_USTKA_RECT },
  { id: 'pharmacy_gdansk', title: 'APTEKA PORTOWA · GDAŃSK-PORT', rect: PHARMACY_GDANSK_RECT },
];

export const EXTRA_WORKSHOP_BUILDINGS: Array<{ id: string; title: string; rect: Rect }> = [
  { id: 'workshop_gryfow', title: 'WARSZTAT AUTO-SERWIS · GRYFÓW', rect: WORKSHOP_GRYFOW_RECT },
  { id: 'workshop_zakopane', title: 'SERWIS 4x4 & OPONY · ZAKOPANE', rect: WORKSHOP_ZAKOPANE_RECT },
  { id: 'workshop_torun', title: 'AUTO-MECHANIKA · STARY TORUŃ', rect: WORKSHOP_TORUN_RECT },
  { id: 'workshop_sosnowa', title: 'WARSZTAT WIEJSKI · SOSNOWA', rect: WORKSHOP_SOSNOWA_RECT },
  { id: 'workshop_katowice', title: 'SILESIA AUTO-TECH · KATOWICE-PŁD', rect: WORKSHOP_KATOWICE_RECT },
  { id: 'workshop_ustka', title: 'BALTIC GARAGE · USTKA-MORSKA', rect: WORKSHOP_USTKA_RECT },
  { id: 'workshop_gdansk', title: 'PORT AUTO-SERWIS · GDAŃSK', rect: WORKSHOP_GDANSK_RECT },
];

