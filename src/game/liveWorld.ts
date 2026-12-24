import {
  getAudioChannelGain,
  getAudioVolumeSettings,
  subscribeAudioVolumeSettings,
  updateAudioVolumeSettings,
} from './audioSettings';
import { createPsyFilterInsert } from './psychoactiveAudio';
import { CarBodyType, SHOWROOM_MODELS, ShowroomBrandName } from './cars';
import { ALL_PORTAL_OFFERS } from './automotiveWebPortals';
import { ATM_CATALOG } from './catalog';
import { BIKE_SHOP_CATALOG, getPropertyById } from './realEstate';
import { AtmMachineId, BikeModelId, CarMeetPrestigeTier, PropertyId } from './types';
import { USED_CAR_MODELS, UsedCarModelDef } from './usedCars';
import { AUTO_LOTS, type AutoLotSpec } from './usedCarMarketSystem';
import type { VehicleDamageState } from './roadAccidentSystem';
import { generateCornerFilletArc, generateRoundaboutArcPoints } from './roadGeometryCurves';
export const KOMIS_AND_PARKING_LOTS: AutoLotSpec[] = AUTO_LOTS;
import {
  RACE_TRACK_ACCESS_ROAD_RECT,
  RACE_TRACK_GARAGE_RECT,
  RACE_TRACK_NAME,
  RACE_TRACK_OFFICE_RECT,
  RACE_TRACK_PADDOCK_INTERACT_POS,
  RACE_TRACK_PARK_SPOT,
  RACE_TRACK_SHORT_NAME,
  isPointInRaceTrackZone,
  isPointOnRaceTrackDrivableSurface,
} from './raceTrack';
import {
  WORLD_X_MIN,
  WORLD_Y_MIN,
  WORLD_W_45,
  WORLD_H_45,
  MC_DX,
  MC_DY,
  DE_DX,
  NORTH_DY,
  SK_DX,
  SK_DY,
  SK_D1_Y_TOP,
  SK_D1_Y_BOTTOM,
  SK_D1_CENTER_Y,
  MAIN_REGION_X_MIN,
  MAIN_REGION_X_MAX,
  MAIN_REGION_Y_MAX,
  SEA_BEACH_Y_TOP,
  SEA_BEACH_Y_BOTTOM,
  SEA_WATER_Y_TOP,
  SEA_WATER_Y_BOTTOM,
  A2_FULL_Y_TOP,
  A2_FULL_Y_BOTTOM,
  A2_WEST_EXT_RECT,
  A2_EAST_EXT_RECT,
  BORDER_HIGHWAY_RECT,
  BORDER_PLAZA_RECT,
  BORDER_INSPECTION_BAY_RECT,
  BORDER_SOUTH_PARKING_RECT,
  BORDER_DROPOFF_COMPOUND_RECT,
  BORDER_DROPOFF_PAD_RECT,
  BORDER_TURNAROUND_RECT,
  BORDER_CHECKPOINT_LINE_X,
  BORDER_FOREIGN_START_X,
  BORDER_ROAD_START_X,
  BORDER_ROAD_END_X,
  A1_X_LEFT,
  A1_X_RIGHT,
  A1_CENTER_X,
  A1_Y_TOP,
  A1_Y_BOTTOM,
  A1_SB_LANES,
  A1_NB_LANES,
  S11_X_LEFT,
  S11_X_RIGHT,
  S11_CENTER_X,
  S11_SB_LANES,
  S11_NB_LANES,
  S11_RECT,
  S17_X_LEFT,
  S17_X_RIGHT,
  S17_CENTER_X,
  S17_SB_LANES,
  S17_NB_LANES,
  S17_RECT,
  A4_Y_TOP,
  A4_Y_BOTTOM,
  S8_WEST_VERT_RECT,
  S8_WEST_HORIZ_RECT,
  S8_WEST_APPROACH_RECT,
  S8_EAST_TO_CITY_RECT,
  S8_EAST_NORTH_SPUR_RECT,
  NEW_NORTH_LINK_RECTS,
  GERMANY_ROAD_RECTS,
  SLOVAKIA_ROAD_RECTS,
  WIES_ZIELONA_ROAD_RECT,
  DK11_WEST_RECT,
  DK11_CENTER_X,
  DW305_MID_RECT,
  DW305_CENTER_X,
  DK58_EAST_RECT,
  DK58_CENTER_X,
  DK28_MOUNTAIN_PASS_RECT,
  DK28_CENTER_Y,
  MOUNTAIN_TUNNEL_WEST_RECT,
  MOUNTAIN_TUNNEL_EAST_RECT,
  DW721_FOOTHILLS_RECT,
  DW721_CENTER_Y,
  DK15_MIDLAND_RECT,
  DK15_CENTER_Y,
  DW400_SOUTH_MID_RECT,
  DW400_CENTER_Y,
  TORUN_SOUTH_BLVD_RECT,
  TORUN_EAST_RING_RECT,
  TORUN_MARKET_AVE_RECT,
  TORUN_NORTH_LOOP_RECT,
  KATOWICE_WEST_RING_RECT,
  KATOWICE_SOUTH_BLVD_RECT,
  KATOWICE_EAST_AVE_RECT,
  KATOWICE_NORTH_AVE_RECT,
  PODGORZYN_FARM_DIRT_RECT,
  ZLOTOPOLICE_DIRT_LANE_RECT,
  ZLOTOPOLICE_DIRT_BRANCH_RECT,
  SOSNOWA_FOREST_DIRT_RECT,
  SOSNOWA_FOREST_SPUR_RECT,
  COAST_DW214_RECT,
  COAST_DW214_CENTER_Y,
  COAST_PROMENADE_DW216_RECT,
  COAST_DW216_CENTER_Y,
  COAST_LOOP_USTKA_W_RECT,
  COAST_LOOP_USTKA_E_RECT,
  COAST_LOOP_GDANSK_W_RECT,
  COAST_LOOP_GDANSK_E_RECT,
  COAST_LOOP_HEL_E_RECT,
  GRYFOW_V2_GAS_RECT,
  GRYFOW_V2_TOWN_HALL_RECT,
  GRYFOW_V2_MARKET_RECT,
  GRYFOW_V2_ZABKA_RECT,
  PHARMACY_GRYFOW_RECT,
  WORKSHOP_GRYFOW_RECT,
  GRYFOW_V2_INN_RECT,
  GRYFOW_COTTAGE_PROP_RECT,
  MOUNTAIN_WEST_CHALET_RECT,
  PODGORZYN_V2_COTTAGE_1_RECT,
  PODGORZYN_V2_INN_RECT,
  PODGORZYN_V2_COTTAGE_2_RECT,
  PODGORZYN_FARMHOUSE_RECT,
  ZAKOPANE_GAS_RECT,
  ZAKOPANE_MARKET_RECT,
  ZAKOPANE_ZABKA_RECT,
  PHARMACY_ZAKOPANE_RECT,
  WORKSHOP_ZAKOPANE_RECT,
  ZAKOPANE_INN_RECT,
  ZAKOPANE_CHALET_PROP_RECT,
  MOUNTAIN_EAST_CHALET_RECT,
  TORUN_ZABKA_RECT,
  PHARMACY_TORUN_RECT,
  WORKSHOP_TORUN_RECT,
  GAS_STATION_TORUN_RECT,
  TORUN_FLAT_PROP_RECT,
  ZLOTOPOLICE_SHOP_RECT,
  ZLOTOPOLICE_FARM_PROP_RECT,
  ZLOTOPOLICE_ISOLATED_COTTAGE_RECT,
  ZLOTOPOLICE_BARN_RECT,
  ZLOTOPOLICE_SILO_RECT,
  SOSNOWA_SHOP_RECT,
  WORKSHOP_SOSNOWA_RECT,
  SOSNOWA_COTTAGE_PROP_RECT,
  SOSNOWA_ISOLATED_CABIN_RECT,
  KATOWICE_ZABKA_RECT,
  PHARMACY_KATOWICE_RECT,
  WORKSHOP_KATOWICE_RECT,
  GAS_STATION_KATOWICE_RECT,
  KATOWICE_APT_PROP_RECT,
  USTKA_VILLA_PROP_RECT,
  USTKA_FISH_TAVERN_RECT,
  USTKA_HOTEL_BALTIC_RECT,
  USTKA_ZABKA_RECT,
  PHARMACY_USTKA_RECT,
  WORKSHOP_USTKA_RECT,
  GAS_STATION_USTKA_RECT,
  USTKA_PIER_RECT,
  GDANSK_ZABKA_RECT,
  PHARMACY_GDANSK_RECT,
  WORKSHOP_GDANSK_RECT,
  GAS_STATION_GDANSK_RECT,
  HEL_ZABKA_RECT,
  HEL_HOUSE_PROP_RECT,
  HEL_LIGHTHOUSE_RECT,
  WORLD_MOUNTAIN_MASSIFS,
  WORLD_RIVERS,
  WORLD_BRIDGES,
  WORLD_VIADUCTS,
  WORLD_TOLL_BOOTHS,
  WORLD_DIRECTION_SIGNS,
  WORLD_FIELDS,
  EXTRA_FOREST_RECTS,
  WORLD_MOCKUP_BUILDINGS,
  EXTRA_TREES,
  SpatialRectGrid,
  SpatialTreeGrid,
  ZAKOPANE_WORKSHOP_RECT,
  ZAKOPANE_PHARMACY_RECT,
  GRYFOW_PHARMACY_RECT,
  GRYFOW_WORKSHOP_RECT,
  TORUN_PHARMACY_RECT,
  TORUN_WORKSHOP_RECT,
  TORUN_GAS_RECT,
  TORUN_MARKET_RECT,
  SOSNOWA_WORKSHOP_RECT,
  KATOWICE_PHARMACY_RECT,
  KATOWICE_WORKSHOP_RECT,
  KATOWICE_GAS_RECT,
  KATOWICE_SKY_RECT,
  USTKA_PHARMACY_RECT,
  USTKA_WORKSHOP_RECT,
  GDANSK_PHARMACY_RECT,
  GDANSK_WORKSHOP_RECT,
  GDANSK_GAS_RECT,
  GDANSK_PORT_CRANES_RECT,
  DW721_WB_Y,
  DW721_EB_Y,
  DK28_MOUNTAIN_WB_Y,
  DK28_MOUNTAIN_EB_Y,
  DK15_WB_Y,
  DK15_EB_Y,
  DW400_WB_Y,
  DW400_EB_Y,
  DW214_COASTAL_WB_Y,
  DW214_COASTAL_EB_Y,
  DW216_PROMENADE_WB_Y,
  DW216_PROMENADE_EB_Y,
  PRISON_COMPLEX_COMPOUND_RECT,
  PRISON_GATEHOUSE_RECT,
  PRISON_ACCESS_ROAD_RECT,
  PRISON_CELLBLOCK_A_RECT,
  PRISON_CELLBLOCK_B_RECT,
  PRISON_CELLBLOCK_C_RECT,
  PRISON_YARD_RECT,
  FOREIGN_BRAND_BUILDINGS,
  type ForeignBrandBuildingSpec,
} from './worldRegionData';

export * from './worldRegionData';
export * from './foreignLawSystem';
export * from './dynamicTrafficSystem';
import {
  TRAFFIC_SPAWN_RADIUS_PX,
  computeTrafficDensityForLocation,
  getActiveCorridorsWithinRadius,
  pickSpawnCoordOnCorridorWithinRadius,
  type ActiveTrafficCorridor,
  type ComputedTrafficDensity,
} from './dynamicTrafficSystem';
import { RAILWAY_STATIONS } from './railwaySystem';
export * from './railwaySystem';
import {
  INTERCITY_TERMINALS,
  INTERCITY_TERMINAL_BUILDING_RECTS,
} from './intercityBusSystem';
export * from './intercityBusSystem';
import { FOREST_REST_AREAS } from './countrysideWorld';
export { FOREST_REST_AREAS };

export const WORLD_W = WORLD_W_45;
export const WORLD_H = WORLD_H_45;
export const CITY_WEST_EDGE_X = MC_DX;
export const CITY_EAST_EDGE_X = MC_DX + 5620;
export const EAST_CITY_WEST_X = MC_DX + 19600;
export const EAST_CITY_EAST_X = MC_DX + 25600;
export const COAST_WEST_X = 11140;
export const COAST_EAST_X = 63260;

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Vec2 {
  x: number;
  y: number;
  // optional metadata
}

const sRect = (x: number, y: number, w: number, h: number): Rect => ({
  x: MC_DX + x,
  y: MC_DY + y,
  w,
  h,
});

const sPt = (x: number, y: number): Vec2 => ({
  x: MC_DX + x,
  y: MC_DY + y,
});

export type LiveCarClass = 'compact' | 'sedan' | 'suv' | 'sport';
export type LiveTrafficVehicleKind =
  | 'car'
  | 'suv'
  | 'sport'
  | 'van'
  | 'semi_truck'
  | 'bus'
  | 'motorcycle'
  | 'police'
  | 'municipal';
export type LiveCarDifficulty = 'Łatwy' | 'Średni' | 'Trudny';
export type BreakInMinigameType = 'lockpick' | 'pry_noise';

export type LiveLocationId =
  | 'home'
  | 'parents_home'
  | 'real_estate'
  | 'clothing_shop'
  | 'bike_shop'
  | 'zabka'
  | 'zabka_home'
  | 'zabka_osiedle'
  | 'zabka_bulwar'
  | 'zabka_wschod'
  | 'cygan_alley'
  | 'gsm_shop'
  | 'militaria'
  | 'gas_station'
  | 'gas_station_south'
  | 'gas_station_village'
  | 'gas_station_east_city'
  | 'gas_station_coast'
  | 'gas_station_mountain'
  | 'watch_shop'
  | 'luxury_clothing_shop'
  | 'atm_bank'
  | 'nbp_bank'
  | 'city_park'
  | 'skyline_tower'
  | 'nightclub'
  | 'luxury_hotel'
  | 'casino_royal'
  | 'chop_shop_dock'
  | 'marina_promenade'
  | 'cafe_bulwar'
  | 'friends_park'
  | 'hospital'
  | 'police_station'
  | 'pharmacy'
  | 'clinic'
  | 'mops'
  | 'shelter'
  | 'restaurant_bistro'
  | 'restaurant_pizzeria'
  | 'restaurant_vip'
  | 'mega_gym'
  | 'school_campus'
  | 'highway_mop'
  | 'highway_mop_east'
  | 'auto_centrum_a2'
  | 'inpost_depot'
  | 'village_shop'
  | 'village_inn'
  | 'village_pond'
  | 'village_brzozowka_shop'
  | 'village_brzozowka_inn'
  | 'village_sloneczna_shop'
  | 'village_sloneczna_inn'
  | 'village_sloneczna_lake'
  | 'east_city_zabka'
  | 'east_city_mall'
  | 'east_city_bank'
  | 'east_city_restaurant'
  | 'east_city_gym'
  | 'east_city_club'
  | 'mord_center'
  | 'industrial_logistics'
  | 'gryfow_market'
  | 'gryfow_zabka'
  | 'gryfow_inn'
  | 'pharmacy_gryfow'
  | 'workshop_gryfow'
  | 'podgorzyn_inn'
  | 'mountain_chalet'
  | 'zakopane_gas'
  | 'zakopane_market'
  | 'zakopane_zabka'
  | 'pharmacy_zakopane'
  | 'workshop_zakopane'
  | 'zakopane_inn'
  | 'mountain_east_chalet'
  | 'torun_zabka'
  | 'pharmacy_torun'
  | 'workshop_torun'
  | 'gas_station_torun'
  | 'zlotopolice_shop'
  | 'sosnowa_shop'
  | 'workshop_sosnowa'
  | 'katowice_zabka'
  | 'pharmacy_katowice'
  | 'workshop_katowice'
  | 'gas_station_katowice'
  | 'ustka_zabka'
  | 'pharmacy_ustka'
  | 'workshop_ustka'
  | 'gdansk_zabka'
  | 'pharmacy_gdansk'
  | 'workshop_gdansk'
  | 'gas_station_gdansk'
  | 'hel_zabka'
  | 'torun_market'
  | 'katowice_sky'
  | 'gdansk_port'
  | 'coastal_pier'
  | 'coastal_lighthouse'
  | 'coastal_fish_tavern'
  | 'prison_complex'
  | 'border_crossing'
  | 'border_dropoff'
  | 'station_gryfow'
  | 'station_zakopane'
  | 'station_nowe_miasto'
  | 'station_miasto_centrum'
  | 'station_torun'
  | 'station_katowice'
  | 'station_gdansk'
  | 'station_ustka'
  | 'dealer_audi'
  | 'dealer_mercedes'
  | 'dealer_bmw'
  | 'dealer_vw'
  | 'dealer_renault'
  | 'dealer_porsche'
  | 'dealer_ferrari'
  | 'dealer_lamborghini'
  | 'dealer_maserati'
  | 'dealer_toyota'
  | 'dealer_rolls_royce'
  | 'komis_centrum'
  | 'komis_przemyslowa'
  | 'komis_amber'
  | 'big_car_parking'
  | 'moto_center'
  | 'car_meet_lot'
  | 'race_track'
  | 'gas_station_de_aral'
  | 'gas_station_de_shell'
  | 'gas_station_de_total'
  | 'de_aldi_berlin'
  | 'de_rewe_berlin'
  | 'de_lidl_berlin'
  | 'de_edeka_lindendorf'
  | 'de_netto_grunwald'
  | 'pharmacy_de_berlin'
  | 'workshop_de_berlin'
  | 'de_currywurst_berlin'
  | 'gas_station_sk_slovnaft'
  | 'gas_station_sk_omv'
  | 'gas_station_sk_benzina'
  | 'sk_billa_bratyslawa'
  | 'sk_kaufland_bratyslawa'
  | 'sk_tesco_bratyslawa'
  | 'sk_jednota_horna'
  | 'sk_jednota_tatranska'
  | 'pharmacy_sk_bratyslawa'
  | 'workshop_sk_bratyslawa'
  | 'sk_koliba_bratyslawa'
  | 'bus_term_warszawa'
  | 'bus_term_nowe_miasto'
  | 'bus_term_zachodnie'
  | 'bus_term_wschodnie'
  | 'bus_term_gorskie'
  | 'bus_term_tatry'
  | 'bus_term_polnocne'
  | 'bus_term_berlin_de'
  | 'bus_term_bratyslawa_sk';

export interface CityResidentialBuilding {
  id: string;
  name: string;
  shortName: string;
  address: string;
  kind: 'dirty_block' | 'prl_block' | 'modern_block' | 'apartment_tower' | 'loft' | 'townhouse' | 'house' | 'villa' | 'palace';
  district: string;
  rect: Rect;
  doorSide: 'north' | 'south';
  doorX: number;
  doorY: number;
  doorWidth: number;
  insidePoint: Vec2;
  outsidePoint: Vec2;
  walkPoint: Vec2;
  curbPoint: Vec2;
  carParkSpot: Vec2 & { angle: number };
  propertyIds: PropertyId[];
  roofHex: string;
  facadeHex: string;
  accentHex: string;
  floorsLabel: string;
}

export interface HomeWorldLayout {
  key: string; // 'parents_home' or PropertyId
  isParentsHome: boolean;
  propertyId: PropertyId | null;
  buildingId: string;
  name: string;
  shortName: string;
  address: string;
  district: string;
  bounds: Rect;
  doorSide: 'north' | 'south';
  doorX: number;
  doorY: number;
  doorWidth: number;
  doorInsidePos: Vec2;
  doorOutsidePos: Vec2;
  hallwayPos: Vec2;
  couchSeatPos: Vec2;
  couchApproachPos: Vec2;
  sofaRect: Rect;
  coffeeTableRect: Rect;
  tableHotspotPos: Vec2;
  tvStandRect: Rect;
  lampRect: Rect;
  bedRect: Rect;
  bedHotspotPos: Vec2;
  nightstandRect: Rect;
  kitchenRightRect: Rect;
  kitchenBottomRect: Rect;
  fridgeRect: Rect;
  fridgeHotspotPos: Vec2;
  wcRect: Rect;
  wcHotspotPos: Vec2;
  partitionSegments: [Rect, Rect];
  wallSegments: Rect[];
  doorwaySealRect: Rect;
  furnitureColliders: Rect[]; // index 0 is always sofa!
  walkPoint: Vec2;
  curbPoint: Vec2;
  drivewaySpot: Vec2 & { angle: number };
  carParkSpots?: Array<Vec2 & { angle: number }>;
  roofHex: string;
  facadeHex: string;
  accentHex: string;
  floorsLabel: string;
  hasPool: boolean;
  hasGarden: boolean;
}

export interface HidingAlleySpec {
  id: string;
  name: string;
  subtitle: string;
  rect: Rect;
  entryPoint: Vec2;
  hasDumpster?: boolean;
  isSideStreet?: boolean;
}

export interface LiveLocationSpec {
  id: LiveLocationId;
  name: string;
  shortName: string;
  category: 'home' | 'service' | 'dealership';
  side: 'north' | 'south';
  buildingRect: Rect;
  walkPoint: Vec2; // sidewalk point in front of entrance
  curbPoint: Vec2; // street curb point where Uber picks up / drops off
  carParkSpot: Vec2 & { angle: number }; // where player's own car parks at this destination
  brand?: ShowroomBrandName;
  icon: string;
}

export interface LiveDealershipSpec {
  id: LiveLocationId;
  brand: ShowroomBrandName;
  title: string;
  rect: Rect;
  entrance: Vec2;
  curbPoint: Vec2;
  customerParkSpot: Vec2 & { angle: number };
  roofHex: string;
  facadeHex: string;
  accentHex: string;
  textHex: string;
  displayCarColors: [string, string, string];
}

export interface LiveParkedCar {
  id: string;
  spotIndex: number;
  x: number; // center X
  y: number; // center Y
  w: number; // width along X (car width when parked vertically)
  h: number; // height along Y (car length when parked vertically)
  facingAngle: number; // radians (pointing toward street)
  carClass: LiveCarClass;
  classLabel: string;
  difficulty: LiveCarDifficulty;
  minigameType: BreakInMinigameType;
  brand: string;
  modelId: string;
  modelName: string;
  carLabel: string;
  bodyType: CarBodyType;
  paintHex: string;
  photoUrl?: string;
  year: number;
  hp: number;
  marketValue: number;
  lootAmount: number;
  fencePayout: number;
  fineAmount: number;
  looted: boolean;
  alarmUntilMs: number;
  isCasinoVipCar?: boolean;
  isCarMeetCar?: boolean;
  isCarMeetShowCar?: boolean;
  cameraCount?: number;
  detectionRiskBonus?: number;
}

export type BuildingInteriorTheme =
  | 'zabka'
  | 'casino'
  | 'bank'
  | 'shop_clothes'
  | 'shop_luxury'
  | 'shop_tech'
  | 'shop_office'
  | 'restaurant'
  | 'hospital'
  | 'police'
  | 'pharmacy'
  | 'clinic'
  | 'mops'
  | 'shelter'
  | 'club'
  | 'hotel'
  | 'gym'
  | 'school'
  | 'inpost'
  | 'mord'
  | 'workshop'
  | 'prison'
  | 'railway_station'
  | 'moto_center'
  | 'dealership';

export interface EnterableBuildingSpec {
  id: LiveLocationId;
  name: string;
  theme: BuildingInteriorTheme;
  serviceKey: string;
  rect: Rect;
  doorSide: 'north' | 'south';
  doorX: number;
  doorY: number;
  doorWidth: number;
  insidePoint: Vec2;
  outsidePoint: Vec2;
  platformDoorSide?: 'north' | 'south';
  platformDoorX?: number;
  platformDoorY?: number;
  platformDoorWidth?: number;
  platformInsidePoint?: Vec2;
  platformPoint?: Vec2;
  clerkPos: Vec2;
  clerkLabel: string;
  actionLabel: string;
  hasWc: boolean;
  wcRect?: Rect;
  wcPos?: Vec2;
}

export interface CasinoCctvCameraSpec {
  id: string;
  x: number;
  y: number;
  baseAngle: number;
  sweepArc: number;
  range: number;
  phase: number;
}

export type TrafficRoadId =
  | 'main'
  | 'south_blvd'
  | 'far_south'
  | 'west_ring'
  | 'cross_1'
  | 'cross_2'
  | 'cross_3'
  | 'west_side'
  | 'east_side'
  | 's5'
  | 's7'
  | 's8'
  | 'a2'
  | 'a1'
  | 's11'
  | 's17'
  | 'dk11'
  | 'dw305'
  | 'dk58'
  | 'dk28'
  | 'dw721'
  | 'dk15'
  | 'dw400'
  | 'torun_blvd'
  | 'katowice_blvd'
  | 'dk92'
  | 'dk50'
  | 'village'
  | 'rural_north'
  | 'village2'
  | 'village3'
  | 'ec_main'
  | 'ec_blvd'
  | 'ec_south'
  | 'ec_west_ring'
  | 'ec_art1'
  | 'ec_art2'
  | 'ec_art3'
  | 'industrial_ave'
  | 'coast_dw214_n'
  | 'coast_dw214_s'
  | 'coast_conn1'
  | 'coast_ring_e'
  | 'dk47_mtn'
  | 'dw960_mtn'
  | 'gryfow_main'
  | 'mtn_pass'
  | 'mtn_mid'
  | 's7_north'
  | 'dk28_mtn'
  | 'dw721_foothill'
  | 'dk15_mid'
  | 'dw400_mid'
  | 'dw544'
  | 'de_karl_marx'
  | 'de_kudamm'
  | 'de_linden'
  | 'de_kreuzberg'
  | 'de_charlottenburg'
  | 'de_friedrich'
  | 'de_alex_ring'
  | 'de_warschauer'
  | 'de_north_ave'
  | 'de_south_ave'
  | 'de_lindendorf'
  | 'de_grunwald'
  | 'sk_racianska'
  | 'sk_obchodna'
  | 'sk_dunajske'
  | 'sk_petrzalka'
  | 'sk_devinska'
  | 'sk_stefanikova'
  | 'sk_mlynske'
  | 'sk_ruzinovska'
  | 'sk_north_ave'
  | 'sk_south_ave'
  | 'sk_horna'
  | 'sk_tatranska';

export type PoliceCruiserVariant = 'crafter' | 'man_tge' | 'passat' | 'classic';

export interface LiveTrafficCar {
  id: string;
  roadId?: TrafficRoadId;
  axis?: 'ew' | 'ns'; // 'ew': lane 0 = West (-x), lane 1 = East (+x); 'ns': lane 0 = North (-y), lane 1 = South (+y)
  lane: 0 | 1;
  x: number;
  y: number;
  length: number;
  width: number;
  speed: number;
  maxSpeed: number;
  paintHex: string;
  carClass: LiveCarClass;
  vehicleKind?: LiveTrafficVehicleKind;
  policeVariant?: PoliceCruiserVariant;
  pulloverOffsetPx?: number;
  trailerHex?: string;
  braking: boolean;
  stoppedByPlayerUntilMs?: number;
  abandonedForPlayer?: boolean;
  fleeingAfterRobbery?: boolean;
  modelId?: string;
  brand?: string;
  modelName?: string;
  plateNumber?: string;
  year?: number;
  marketValue?: number;
  customAngle?: number;
  isShopStanding?: boolean;
  standingKind?: 'idling_unattended' | 'occupied_waiting';
  standingSpotId?: string;
  standingBuildingName?: string;
  ownerInsideShopName?: string;
  engineRunning?: boolean;
  hasDriverInside?: boolean;
  driverGender?: 'male' | 'female';
  forcedRideActive?: boolean;
  /** 0..1 smooth spawn fade-in & boundary fade-out opacity */
  visualAlpha?: number;
  /** True while fading out before removal near 20-22km cull perimeter or corridor end */
  despawning?: boolean;
  /** Smoothed chassis heading angle (radians) for lane pull-overs and transitions */
  visualAngle?: number;
  /** Cumulative wheel rotation phase for animated rolling/motion */
  wheelPhase?: number;
  /** Longitudinal suspension dive/squat (-1 = braking dive, +1 = acceleration squat) */
  suspensionPitch?: number;
  /** Active turn signal indicator (e.g. 'right' when pulling over for emergency sirens) */
  blinkerDir?: 'left' | 'right' | null;
  /** 0..1 per-vehicle seed for staggered dusk/dawn headlight activation */
  headlightSeed?: number;
  /** Halogen warm vs Xenon/LED cool headlamp color signature */
  headlightStyle?: 'halogen' | 'xenon_led';
  /** Proportional vehicle crash deformation state after accident impact */
  damageState?: VehicleDamageState;
  /** Active smooth curved turn or roundabout maneuver plan at an upcoming junction */
  turnPlan?: {
    id: string;
    waypoints: Array<{ x: number; y: number }>;
    wpIndex: number;
    targetRoadId: TrafficRoadId;
    targetAxis: 'ew' | 'ns';
    targetLane: 0 | 1;
    turnKind: 'left' | 'right' | 'straight' | 'roundabout';
    junctionId: string;
    junctionX: number;
    junctionY: number;
    waitingYieldSec?: number;
  } | null;
  /** Remaining mandatory pause seconds at a B-20 STOP line */
  stopHoldTimerSec?: number;
  /** IDs of recently cleared STOP approaches so car pulls away smoothly */
  clearedStopIds?: string[];
}

export type WeirdoArchetypeId =
  | 'citizen'
  | 'child'
  | 'car_spotter'
  | 'shaman'
  | 'sketchy_borrower'
  | 'night_collector'
  | 'mad_gambler'
  | 'tinfoil_theorist';

export interface LivePedestrianNpc {
  id: string;
  kind: 'citizen' | 'weirdo' | 'spotter' | 'child';
  archetypeId: WeirdoArchetypeId;
  name: string;
  subtitle: string;
  x: number;
  y: number;
  baseY: number;
  direction: 1 | -1;
  speedPxPerSec: number;
  shirtHex: string;
  headHex: string;
  accentHex: string;
  isChild?: boolean;
  childScale?: number;
  backpackHex?: string;
  speechLines: string[];
  currentSpeech: string | null;
  speechTimerSec: number;
  erraticPhase: number;
  interacted: boolean;
  // Car Spotter photography state (shooting luxury cars standing or driving)
  photoFlashTimerSec?: number;
  photoPoseTimerSec?: number;
  photoCooldownSec?: number;
  photoTargetX?: number;
  photoTargetY?: number;
  photoTargetLabel?: string;
  photoTargetIsMoving?: boolean;
  // Suburban S8 Car Meet attendee & spotter metadata
  isCarMeetNpc?: boolean;
  meetAttendeeId?: string;
  meetRole?: 'spotter' | 'tuner' | 'vip_owner' | 'street_racer' | 'spectator';
  meetCarLabel?: string;
  meetCarHp?: number;
  meetMinPrestige?: CarMeetPrestigeTier;
  // Live car-meet crowd attention reaction state (turning, gathering, commenting)
  attentionTargetX?: number;
  attentionTargetY?: number;
  attentionTimerSec?: number;
  attentionMode?: 'admire' | 'envy' | 'respect' | 'shame';
  // Blisko.pl dating NPC map presence
  isDatingNpc?: boolean;
  datingProfileId?: string;
  isActiveCompanion?: boolean;
  companionMode?: 'standing' | 'walking' | 'holding_hands' | 'hugging' | 'in_car';
  // Live crosswalk crossing state for realistic AI driver yielding
  crosswalkState?: {
    crosswalkId: string;
    phase: 'approaching' | 'waiting' | 'crossing' | 'cooldown';
    targetX: number;
    targetY: number;
    resumeY: number;
    cooldownSec: number;
  };
  // Road accident pedestrian hit state (remains downed on asphalt until EMS arrives)
  injuredState?: {
    outcome: import('./roadAccidentSystem').PedestrianInjuryOutcome;
    downedAtMs: number;
    onCrosswalk: boolean;
    aidDispatched: boolean;
    lieAngleRad: number;
  };
}

export interface FriendHangoutSpotSpec {
  id: 'park_friends' | 'cafe_friends' | 'marina_friends' | 'club_friends';
  name: string;
  shortName: string;
  x: number;
  y: number;
  friends: Array<{
    name: string;
    role: string;
    shirtHex: string;
    offsetX: number;
    offsetY: number;
    quote: string;
  }>;
  activities: Array<{
    id: string;
    label: string;
    costPLN: number;
    durationMin: number;
    happinessGain: number;
    restGain: number;
    knowledgeGain: number;
    description: string;
  }>;
}

// ============================================================================
// WORLD LAYOUT CONSTANTS (SHIFTED HEARTLAND BY MC_DX = 9500, MC_DY = 9000)
// ============================================================================

export const HOUSE_BOUNDS: Rect = sRect(42, 36, 460, 274);
export const DOOR_X = MC_DX + 272;
export const DOOR_Y = MC_DY + 310;
export const DOOR_WIDTH = 56;

// Key indoor & home navigation waypoints
export const COUCH_SEAT_POS: Vec2 = { x: MC_DX + 154, y: MC_DY + 124 };
export const COUCH_APPROACH_POS: Vec2 = { x: MC_DX + 154, y: MC_DY + 162 };
export const HALLWAY_POS: Vec2 = { x: MC_DX + 272, y: MC_DY + 246 };
export const DOOR_INSIDE_POS: Vec2 = { x: MC_DX + 272, y: MC_DY + 282 };
export const DOOR_OUTSIDE_POS: Vec2 = { x: MC_DX + 272, y: MC_DY + 348 };

// Street 1: Central 2-lane avenue ("Aleja Salonów")
export const NORTH_SIDEWALK_Y = MC_DY + 350;
export const STREET_Y_TOP = MC_DY + 388;
export const STREET_Y_BOTTOM = MC_DY + 564;
export const LANE_0_Y = MC_DY + 432; // driving left (westbound)
export const LANE_1_Y = MC_DY + 520; // driving right (eastbound)
export const SOUTH_SIDEWALK_Y = MC_DY + 602;

// Street 2: Southern 2-lane Boulevard ("Bulwar Południowy / Nadmorski")
export const SOUTH_BLVD_NORTH_WALK_Y = MC_DY + 1004;
export const SOUTH_BLVD_Y_TOP = MC_DY + 1034;
export const SOUTH_BLVD_Y_BOTTOM = MC_DY + 1178;
export const SOUTH_LANE_0_Y = MC_DY + 1070; // driving left (westbound)
export const SOUTH_LANE_1_Y = MC_DY + 1142; // driving right (eastbound)
export const SOUTH_BLVD_SOUTH_WALK_Y = MC_DY + 1212;

// Street 3: Far-South Residential & Villa Avenue ("Aleja Parkowa & Willowa")
export const FAR_SOUTH_NORTH_WALK_Y = MC_DY + 1648;
export const FAR_SOUTH_Y_TOP = MC_DY + 1680;
export const FAR_SOUTH_Y_BOTTOM = MC_DY + 1824;
export const FAR_SOUTH_LANE_0_Y = MC_DY + 1716; // driving left (westbound)
export const FAR_SOUTH_LANE_1_Y = MC_DY + 1788; // driving right (eastbound)
export const FAR_SOUTH_SOUTH_WALK_Y = MC_DY + 1858;

// North-South Cross-Streets, Western Ring & Side Streets connecting all avenues & A2
export const WEST_RING_RECT: Rect = sRect(8, 564, 74, 2856);
export const CROSS_STREET_1_RECT: Rect = sRect(2292, 564, 96, 1116);
export const CROSS_STREET_2_RECT: Rect = sRect(3465, 564, 96, 1116);
export const CROSS_STREET_3_RECT: Rect = sRect(4440, 564, 96, 1116);
export const WEST_SIDE_STREET_RECT: Rect = sRect(518, 1178, 74, 502);
export const EAST_SIDE_STREET_RECT: Rect = sRect(5380, 564, 72, 1116);

// 5 realistically spaced mid-block Zebra crosswalk positions across Main City (~920-1340 px apart)
export const CROSSWALK_XS = [720, 1640, 2980, 4050, 4920].map(
  (x) => MC_DX + x
);

// Illuminated City Road Tunnel on Bulwar Południowy (between crosswalks 1770 and 2155)
export const CITY_TUNNEL_RECT: Rect = sRect(1815, 1024, 295, 164);

export function isPointInCityTunnel(x: number, y: number): boolean {
  return (
    x >= CITY_TUNNEL_RECT.x &&
    x <= CITY_TUNNEL_RECT.x + CITY_TUNNEL_RECT.w &&
    y >= CITY_TUNNEL_RECT.y &&
    y <= CITY_TUNNEL_RECT.y + CITY_TUNNEL_RECT.h
  );
}

// North side service buildings (cleanly aligned along the north boulevard)
export const REAL_ESTATE_RECT: Rect = sRect(1085, 84, 146, 224);
export const CLOTHING_SHOP_RECT: Rect = sRect(1242, 84, 146, 224);
export const BIKE_SHOP_RECT: Rect = sRect(1399, 84, 146, 224);
export const ZABKA_RECT: Rect = sRect(1554, 112, 120, 196);
export const CYGAN_ALLEY_RECT: Rect = sRect(1544, 20, 169, 92);
export const CYGAN_ALLEY_PASSAGE_X = MC_DX + 1694;
export const CYGAN_NPC_POS: Vec2 = { x: MC_DX + 1608, y: MC_DY + 54 };
export const CYGAN_INTERACT_POS: Vec2 = { x: MC_DX + 1624, y: MC_DY + 82 };
export const GSM_SHOP_RECT: Rect = sRect(1713, 84, 146, 224);

export function isPointInZabkaBackAlley(x: number, y: number): boolean {
  return x >= MC_DX + 1538 && x <= MC_DX + 1714 && y >= MC_DY + 16 && y <= MC_DY + 114;
}
export const MILITARIA_RECT: Rect = sRect(1870, 84, 146, 224);
export const GAS_STATION_RECT: Rect = sRect(2030, 74, 334, 234);
export const WATCH_SHOP_RECT: Rect = sRect(2380, 84, 158, 224);
export const LUXURY_CLOTHING_RECT: Rect = sRect(2554, 84, 158, 224);
export const ATM_BANK_RECT: Rect = sRect(2730, 84, 170, 224);
export const CITY_PARK_RECT: Rect = sRect(2925, 44, 425, 264);
export const VIP_PARKING_BAY_RECT: Rect = sRect(3380, 186, 516, 128);
export const SKYLINE_TOWER_RECT: Rect = sRect(3925, 64, 395, 244);
export const NBP_BANK_RECT: Rect = sRect(4334, 64, 222, 244);

// New East Civic District (North of Main Avenue)
export const HOSPITAL_RECT: Rect = sRect(4570, 64, 370, 244);
export const POLICE_STATION_RECT: Rect = sRect(5000, 64, 360, 244);
export const PHARMACY_RECT: Rect = sRect(5376, 64, 174, 244);
export const CLINIC_RECT: Rect = sRect(5938, 1255, 244, 220);
export const MOPS_RECT: Rect = sRect(6198, 1255, 232, 220);
export const SHELTER_RECT: Rect = sRect(5030, 1484, 332, 158);

export interface ClinicInteriorRoomSpec {
  id: 'reception' | 'waiting_room' | 'gp' | 'psychologist' | 'psychiatrist';
  label: string;
  shortLabel: string;
  rect: Rect;
}

export const CLINIC_INTERIOR_ROOMS: ClinicInteriorRoomSpec[] = [
  {
    id: 'reception',
    label: 'Recepcja Przychodni — Rejestracja Wizyt Prywatnych',
    shortLabel: 'Recepcja',
    rect: sRect(5948, 1265, 112, 80),
  },
  {
    id: 'waiting_room',
    label: 'Poczekalnia — Kolejka i Wywołanie do Gabinetu',
    shortLabel: 'Poczekalnia',
    rect: sRect(6060, 1265, 112, 80),
  },
  {
    id: 'gp',
    label: 'Gabinet 101 · Lekarz rodzinny (dr Kowalczyk)',
    shortLabel: 'Gab. 101 Rodzinny',
    rect: sRect(5948, 1350, 74, 115),
  },
  {
    id: 'psychologist',
    label: 'Gabinet 102 · Psycholog (mgr Zielińska)',
    shortLabel: 'Gab. 102 Psycholog',
    rect: sRect(6023, 1350, 74, 115),
  },
  {
    id: 'psychiatrist',
    label: 'Gabinet 103 · Psychiatra (lek. Kamiński)',
    shortLabel: 'Gab. 103 Psychiatra',
    rect: sRect(6098, 1350, 74, 115),
  },
];

export function getClinicInteriorRoomAtPoint(x: number, y: number): ClinicInteriorRoomSpec | null {
  for (const room of CLINIC_INTERIOR_ROOMS) {
    const r = room.rect;
    if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) {
      return room;
    }
  }
  return null;
}

export type PoliceInteriorRoomId =
  | 'reception'
  | 'waiting_room'
  | 'interrogation'
  | 'officers_office'
  | 'commander_office';

export interface PoliceInteriorRoomSpec {
  id: PoliceInteriorRoomId;
  label: string;
  shortLabel: string;
  rect: Rect;
}

export const POLICE_STATION_INTERIOR_ROOMS: PoliceInteriorRoomSpec[] = [
  {
    id: 'reception',
    label: 'Recepcja i Stanowisko Dyżurnego KMP',
    shortLabel: 'Recepcja / Dyżurny',
    rect: sRect(5012, 74, 198, 96),
  },
  {
    id: 'waiting_room',
    label: 'Poczekalnia i Punkt Informacyjny',
    shortLabel: 'Poczekalnia',
    rect: sRect(5212, 74, 136, 96),
  },
  {
    id: 'interrogation',
    label: 'Pokój Przesłuchań i Rozpytań (Sala 104)',
    shortLabel: 'Przesłuchania',
    rect: sRect(5012, 174, 114, 120),
  },
  {
    id: 'officers_office',
    label: 'Biura Funkcjonariuszy WRD i Prewencji',
    shortLabel: 'Biura funkcjonariuszy',
    rect: sRect(5128, 174, 112, 120),
  },
  {
    id: 'commander_office',
    label: 'Gabinet Przełożonego Komendy — Stanowisko Dowodzenia',
    shortLabel: 'Gabinet przełożonego',
    rect: sRect(5242, 174, 106, 120),
  },
];

export function getPoliceInteriorRoomAtPoint(x: number, y: number): PoliceInteriorRoomSpec | null {
  for (const room of POLICE_STATION_INTERIOR_ROOMS) {
    const r = room.rect;
    if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) {
      return room;
    }
  }
  return null;
}

// Middle-South block: VIP entertainment, luxury hospitality, casino, port dock, Marina & East Restaurants
export const NIGHTCLUB_BUILDING_RECT: Rect = sRect(2405, 710, 220, 250);
export const LUXURY_HOTEL_BUILDING_RECT: Rect = sRect(2645, 710, 240, 250);
export const CASINO_ROYAL_RECT: Rect = sRect(2905, 710, 250, 250);
export const CHOP_SHOP_DOCK_RECT: Rect = sRect(3175, 710, 265, 250);
export const MARINA_PROMENADE_RECT: Rect = sRect(3585, 690, 755, 280);
export const RESTAURANT_PIZZERIA_RECT: Rect = sRect(4580, 710, 268, 248);
export const RESTAURANT_VIP_RECT: Rect = sRect(4930, 710, 330, 248);

// Southern Boulevard District (between Bulwar Południowy & Aleja Parkowa)
export const SOUTH_PARKING_WEST_RECT: Rect = sRect(636, 1248, 432, 128);
export const CAFE_BULWAR_RECT: Rect = sRect(1120, 1255, 380, 210);
export const RESTAURANT_BISTRO_RECT: Rect = sRect(1550, 1255, 286, 210);
export const SOUTH_PARKING_VIP_RECT: Rect = sRect(2440, 1248, 432, 128);
export const CASINO_VALET_PARKING_RECT: Rect = sRect(2896, 966, 268, 70);
export const CIVIC_PARKING_RECT: Rect = sRect(4580, 1516, 432, 128);

// ============================================================================
// TITAN MEGA GYM 24/7, EXPRESSWAYS (S5/S7/S8), AUTOSTRADA A2 & WIEŚ LIPOWA
// ============================================================================

export const MEGA_GYM_RECT: Rect = sRect(5560, 44, 720, 264);

// Kampus Szkolny (wschodni kraniec Alei Parkowej, duży parking + wejście od północy)
export const SCHOOL_BUILDING_RECT: Rect = sRect(5520, 2140, 860, 320);

// Expressway S7 (North-South 4-lane divided carriageway east of City: connects DK-28 / DW-721 -> Aleja Główna -> S8 -> Aleja Parkowa -> A2)
export const S7_X_LEFT = MC_DX + 6460; // 15960
export const S7_X_RIGHT = MC_DX + 6740; // 16240
export const S7_Y_TOP = STREET_Y_TOP; // 9388 (S7_NORTH_EXT_RECT covers 2300..9388)
export const S7_Y_BOTTOM = MC_DY + 3740; // 12740
export const S7_SB_LANE_0 = MC_DX + 6494;
export const S7_SB_LANE_1 = MC_DX + 6550;
export const S7_NB_LANE_1 = MC_DX + 6650;
export const S7_NB_LANE_0 = MC_DX + 6706;

// Expressway S8 (East-West 4-lane divided carriageway connecting S7 -> Wieś Lipowa -> Wieś Brzozówka -> DK-50 -> Nowe Miasto)
export const S8_X_LEFT = MC_DX + 6740; // 16240
export const S8_X_RIGHT = EAST_CITY_WEST_X; // 29100
export const S8_Y_TOP = MC_DY + 1000; // 10000
export const S8_Y_BOTTOM = MC_DY + 1240; // 10240
export const S8_WB_LANE_0 = MC_DY + 1032;
export const S8_WB_LANE_1 = MC_DY + 1076;
export const S8_EB_LANE_1 = MC_DY + 1164;
export const S8_EB_LANE_0 = MC_DY + 1208;

// Expressway Connector S5 (Extension of CROSS_STREET_3 from Aleja Parkowa south to A2)
export const S5_RECT: Rect = sRect(4440, 1824, 96, 1596);
export const S5_SB_LANE_X = MC_DX + 4464;
export const S5_NB_LANE_X = MC_DX + 4512;

// Autostrada A2 (Coast-to-Coast East-West 6-lane paid motorway: NIEMCY x=0 .. SŁOWACJA x=68000)
export const A2_X_LEFT = 0;
export const A2_X_RIGHT = MAIN_REGION_X_MAX;
export const A2_Y_TOP = A2_FULL_Y_TOP; // 21920
export const A2_Y_BOTTOM = A2_FULL_Y_BOTTOM; // 12740
export const A2_WB_LANES = [MC_DY + 3450, MC_DY + 3492, MC_DY + 3534] as const;
export const A2_EB_LANES = [MC_DY + 3626, MC_DY + 3668, MC_DY + 3710] as const;
export const A2_TOLL_RECT: Rect = sRect(7820, 3412, 160, 336);
export const A2_TOLL_EAST_RECT: Rect = sRect(18850, 3412, 160, 336);
export const HIGHWAY_MOP_RECT: Rect = sRect(9180, 3160, 440, 210);
export const HIGHWAY_MOP_EAST_RECT: Rect = sRect(17400, 3160, 440, 210);
export const AUTO_CENTRUM_RECT: Rect = sRect(13960, 2920, 960, 350);
// InPost Centrum Logistyczne (outside city border along S8 East)
export const INPOST_DEPOT_RECT: Rect = sRect(7340, 680, 560, 255);
export const INPOST_YARD_RECT: Rect = sRect(7310, 935, 620, 65);
// Huge Suburban Parking Lot along S8 East (outside Main City: empty/few normal cars by day, Car Meets by night & peak weekends)
export const CAR_MEET_PARKING_RECT: Rect = sRect(8040, 200, 1140, 720);
export const CAR_MEET_ACCESS_ROAD_RECT: Rect = sRect(8500, 920, 200, 80);
export const CAR_MEET_LOT_CENTER: Vec2 = {
  x: CAR_MEET_PARKING_RECT.x + CAR_MEET_PARKING_RECT.w / 2,
  y: CAR_MEET_PARKING_RECT.y + CAR_MEET_PARKING_RECT.h / 2,
};

export function isPointInCarMeetLot(x: number, y: number, pad = 0): boolean {
  return (
    x >= CAR_MEET_PARKING_RECT.x - pad &&
    x <= CAR_MEET_PARKING_RECT.x + CAR_MEET_PARKING_RECT.w + pad &&
    y >= CAR_MEET_PARKING_RECT.y - pad &&
    y <= CAR_MEET_PARKING_RECT.y + CAR_MEET_PARKING_RECT.h + pad
  );
}

// Additional Gas Stations across Main City South, Countryside S8, and Nowe Miasto
export const GAS_STATION_SOUTH_RECT: Rect = sRect(5580, 1380, 334, 234);
export const GAS_STATION_VILLAGE_RECT: Rect = sRect(12420, 792, 334, 196);
export const GAS_STATION_EAST_CITY_RECT: Rect = sRect(20360, 74, 334, 234);

// Country Road DK-92 (North-South link connecting Wieś Lipowa, S8, Droga Polna & Autostrada A2)
export const DK92_RECT: Rect = sRect(11700, 660, 120, 2760);
export const DK92_SB_LANE_X = MC_DX + 11732;
export const DK92_NB_LANE_X = MC_DX + 11788;

// Country Road DK-50 (North-South link connecting Wieś Brzozówka <-> S8 <-> Wieś Słoneczna <-> Autostrada A2)
export const DK50_RECT: Rect = sRect(16100, 660, 120, 2760);
export const DK50_SB_LANE_X = MC_DX + 16132;
export const DK50_NB_LANE_X = MC_DX + 16188;

// Wieś #1: Wieś Lipowa (Countryside Village, ends cleanly at DK-92)
export const VILLAGE_STREET_RECT: Rect = sRect(9300, 660, 2520, 120);
export const VILLAGE_WB_LANE_Y = MC_DY + 692;
export const VILLAGE_EB_LANE_Y = MC_DY + 748;
export const VILLAGE_FEEDER_RECT: Rect = sRect(9300, 780, 108, 220);
export const RURAL_NORTH_LINK_RECT: Rect = sRect(11820, 660, 1380, 120);
export const VILLAGE_DIRT_ROAD_RECT: Rect = sRect(9304, 1920, 2396, 80);
export const VILLAGE_DIRT_CONNECTOR_RECT: Rect = sRect(9304, 1240, 72, 760);
export const VILLAGE_SHOP_RECT: Rect = sRect(9850, 440, 220, 185);
export const VILLAGE_INN_RECT: Rect = sRect(10450, 420, 310, 205);
export const VILLAGE_POND_RECT: Rect = sRect(10180, 1460, 380, 240);

export const VILLAGE_STRUCTURES = {
  cottage1: sRect(9480, 460, 230, 155),
  cottage2: sRect(10940, 465, 230, 155),
  cottage3: sRect(11340, 460, 240, 160),
  barn: sRect(9700, 1420, 340, 210),
  silo1: sRect(10070, 1445, 68, 68),
  silo2: sRect(10070, 1535, 68, 68),
  windmill: sRect(11100, 1380, 180, 180),
  tractor: sRect(9610, 1685, 96, 56),
  shrine: sRect(10220, 565, 56, 56),
};

// Wieś #2: Wieś Brzozówka (Orchard & Sawmill Village connecting Rural North Link <-> DK-50)
export const VILLAGE2_STREET_RECT: Rect = sRect(13200, 660, 3020, 120);
export const VILLAGE2_WB_LANE_Y = MC_DY + 692;
export const VILLAGE2_EB_LANE_Y = MC_DY + 748;
export const VILLAGE2_FEEDER_RECT: Rect = sRect(14450, 780, 108, 220);
export const VILLAGE2_SHOP_RECT: Rect = sRect(13720, 440, 220, 185);
export const VILLAGE2_INN_RECT: Rect = sRect(14680, 420, 310, 205);
export const VILLAGE2_ORCHARD_RECT: Rect = sRect(13650, 1360, 460, 250);

export const VILLAGE2_STRUCTURES = {
  cottage1: sRect(13340, 460, 230, 155),
  cottage2: sRect(14120, 460, 240, 155),
  cottage3: sRect(15120, 460, 240, 155),
  orchard: VILLAGE2_ORCHARD_RECT,
  sawmill: sRect(14250, 1380, 360, 210),
  church: sRect(15440, 430, 220, 190),
};

// Wieś #3: Wieś Słoneczna / Jeziorna (connects DK-50 cleanly east into Nowe Miasto Arterial 1)
export const VILLAGE3_STREET_RECT: Rect = sRect(16100, 2320, 4120, 120);
export const VILLAGE3_WB_LANE_Y = MC_DY + 2352;
export const VILLAGE3_EB_LANE_Y = MC_DY + 2408;
export const VILLAGE3_SHOP_RECT: Rect = sRect(16740, 2100, 230, 185);
export const VILLAGE3_INN_RECT: Rect = sRect(17560, 2080, 310, 205);
export const VILLAGE3_LAKE_RECT: Rect = sRect(16860, 2540, 820, 360);

export const VILLAGE3_STRUCTURES = {
  cottage1: sRect(16360, 2120, 230, 155),
  cottage2: sRect(18020, 2120, 240, 155),
  cottage3: sRect(18380, 2120, 240, 155),
  boathouse: sRect(17760, 2560, 260, 180),
};

// Druga Metropolia: NOWE MIASTO „BURSZTYNOWE” (x: 29100..35100, enclosed by West Ring + Arterials 1, 2, 3)
export const EAST_CITY_MAIN_AVE_RECT: Rect = {
  x: EAST_CITY_WEST_X,
  y: STREET_Y_TOP,
  w: EAST_CITY_EAST_X - EAST_CITY_WEST_X,
  h: STREET_Y_BOTTOM - STREET_Y_TOP,
};
export const EAST_CITY_BLVD_RECT: Rect = {
  x: EAST_CITY_WEST_X,
  y: SOUTH_BLVD_Y_TOP,
  w: EAST_CITY_EAST_X - EAST_CITY_WEST_X,
  h: SOUTH_BLVD_Y_BOTTOM - SOUTH_BLVD_Y_TOP,
};
export const EAST_CITY_SOUTH_AVE_RECT: Rect = {
  x: EAST_CITY_WEST_X,
  y: FAR_SOUTH_Y_TOP,
  w: EAST_CITY_EAST_X - EAST_CITY_WEST_X,
  h: FAR_SOUTH_Y_BOTTOM - FAR_SOUTH_Y_TOP,
};
export const EAST_CITY_WEST_RING_RECT: Rect = { x: EAST_CITY_WEST_X, y: MC_DY + 564, w: 96, h: 1116 };
export const EAST_CITY_ARTERIAL_1_RECT: Rect = sRect(20100, 564, 120, 2856);
export const EAST_CITY_ARTERIAL_2_RECT: Rect = sRect(23200, 564, 120, 2856);
export const EAST_CITY_ARTERIAL_3_RECT: Rect = sRect(25480, 564, 120, 2856);

export const EAST_CITY_ZABKA_RECT: Rect = sRect(20820, 84, 188, 224);
export const EAST_CITY_MALL_RECT: Rect = sRect(21580, 74, 380, 234);
export const EAST_CITY_BANK_RECT: Rect = sRect(22020, 84, 230, 224);
export const EAST_CITY_RESTAURANT_RECT: Rect = sRect(22310, 78, 310, 230);
export const EAST_CITY_GYM_RECT: Rect = sRect(23420, 54, 540, 254);
export const EAST_CITY_CLUB_RECT: Rect = sRect(20640, 710, 310, 250);
export const EAST_CITY_PARK_RECT: Rect = sRect(21620, 690, 580, 270);
export const EAST_CITY_TOWER_RECT: Rect = sRect(22340, 690, 460, 270);

// ============================================================================
// MORD — OFICJALNY OŚRODEK EGZAMINOWANIA KIEROWCÓW (CENTRUM NOWEGO MIASTA BURSZTYNOWEGO)
// ============================================================================
export const MORD_PARKING_RECT: Rect = sRect(23480, 1824, 980, 116);
export const MORD_BUILDING_RECT: Rect = sRect(23520, 1940, 900, 480);
export const MORD_YARD_ENTRY_RECT: Rect = sRect(24540, 1824, 200, 64);
export const MORD_YARD_RECT: Rect = sRect(24480, 1880, 880, 980);

export interface MordInteriorRoomSpec {
  id: 'reception' | 'waiting_room' | 'mini_restaurant' | 'admin_office';
  label: string;
  shortLabel: string;
  rect: Rect;
}

export const MORD_INTERIOR_ROOMS: MordInteriorRoomSpec[] = [
  {
    id: 'reception',
    label: 'Recepcja MORD — Meldunek i Numerki Kolejkowe',
    shortLabel: 'Recepcja',
    rect: sRect(23532, 1952, 290, 214),
  },
  {
    id: 'waiting_room',
    label: 'Poczekalnia — Ekran Kolejki i Wywołanie na Plac Manewrowy',
    shortLabel: 'Poczekalnia',
    rect: sRect(23822, 1952, 300, 214),
  },
  {
    id: 'mini_restaurant',
    label: 'Mini Restauracja MORD — Kawa, Napoje i Przekąski',
    shortLabel: 'Mini restauracja',
    rect: sRect(24122, 1952, 286, 214),
  },
  {
    id: 'admin_office',
    label: 'Biuro Administracyjne — Dokumenty i Wyjście na Plac Manewrowy',
    shortLabel: 'Biuro i plac',
    rect: sRect(23532, 2166, 876, 242),
  },
];

export function getMordInteriorRoomAtPoint(x: number, y: number): MordInteriorRoomSpec | null {
  for (const room of MORD_INTERIOR_ROOMS) {
    const r = room.rect;
    if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) {
      return room;
    }
  }
  return null;
}

export interface MordLukCone {
  id: string;
  x: number;
  y: number;
  kind: 'edge' | 'stop_limit';
}

/**
 * Exact mathematical geometry of the MORD maneuvering yard curved lane (Łuk)
 * and maneuvering-yard stations (Kat. B, C, C+E) shifted by (MC_DX, MC_DY)
 */
export const MORD_LUK_GEOMETRY = {
  laneHalfWidth: 38,
  straightStartX: MC_DX + 24690,
  straightStartYMin: MC_DY + 2010,
  straightStartYMax: MC_DY + 2310,
  arcCenterX: MC_DX + 24970,
  arcCenterY: MC_DY + 2310,
  arcRadius: 280,
  straightEndY: MC_DY + 2590,
  straightEndXMin: MC_DX + 24970,
  straightEndXMax: MC_DX + 25190,
  startSpawn: { x: MC_DX + 24690, y: MC_DY + 2075, angle: Math.PI / 2 },
  startBox: sRect(24652, 2015, 76, 122),
  endBox: sRect(25055, 2552, 126, 76),
  /** Additional maneuvering-yard stations for Category C and C+E practical exams */
  skewParkBox: sRect(24855, 1985, 118, 86),
  hillStartBox: sRect(25035, 1985, 132, 86),
  rampDockBox: sRect(24525, 2655, 146, 88),
  waitingAreaRect: sRect(24510, 1910, 130, 90),
  examCarParkingPoint: { x: MC_DX + 24690, y: MC_DY + 2075, angle: Math.PI / 2 },
};

export const MORD_LUK_CONES: MordLukCone[] = (() => {
  const g = MORD_LUK_GEOMETRY;
  const off = g.laneHalfWidth + 6;
  const cones: MordLukCone[] = [
    { id: 'c_start_back_l', x: g.straightStartX - 24, y: g.straightStartYMin - 4, kind: 'stop_limit' },
    { id: 'c_start_back_r', x: g.straightStartX + 24, y: g.straightStartYMin - 4, kind: 'stop_limit' },
    { id: 'c_st_l1', x: g.straightStartX - off, y: MC_DY + 2065, kind: 'edge' },
    { id: 'c_st_r1', x: g.straightStartX + off, y: MC_DY + 2065, kind: 'edge' },
    { id: 'c_st_l2', x: g.straightStartX - off, y: MC_DY + 2185, kind: 'edge' },
    { id: 'c_st_r2', x: g.straightStartX + off, y: MC_DY + 2185, kind: 'edge' },
    { id: 'c_st_l3', x: g.straightStartX - off, y: MC_DY + 2310, kind: 'edge' },
    { id: 'c_st_r3', x: g.straightStartX + off, y: MC_DY + 2310, kind: 'edge' },
  ];
  const angles = [Math.PI * 0.875, Math.PI * 0.75, Math.PI * 0.625, Math.PI * 0.5];
  angles.forEach((theta, idx) => {
    cones.push({
      id: `c_arc_out_${idx}`,
      x: Math.round(g.arcCenterX + Math.cos(theta) * (g.arcRadius + off)),
      y: Math.round(g.arcCenterY + Math.sin(theta) * (g.arcRadius + off)),
      kind: 'edge',
    });
    cones.push({
      id: `c_arc_in_${idx}`,
      x: Math.round(g.arcCenterX + Math.cos(theta) * (g.arcRadius - off)),
      y: Math.round(g.arcCenterY + Math.sin(theta) * (g.arcRadius - off)),
      kind: 'edge',
    });
  });
  cones.push(
    { id: 'c_end_t1', x: MC_DX + 25085, y: g.straightEndY - off, kind: 'edge' },
    { id: 'c_end_b1', x: MC_DX + 25085, y: g.straightEndY + off, kind: 'edge' },
    { id: 'c_end_back_t', x: g.straightEndXMax + 4, y: g.straightEndY - 24, kind: 'stop_limit' },
    { id: 'c_end_back_b', x: g.straightEndXMax + 4, y: g.straightEndY + 24, kind: 'stop_limit' }
  );
  return cones;
})();

function distanceToMordLukCenterline(px: number, py: number): number {
  const g = MORD_LUK_GEOMETRY;
  const sy = Math.max(g.straightStartYMin, Math.min(g.straightStartYMax, py));
  const d1 = Math.hypot(px - g.straightStartX, py - sy);

  const dx = px - g.arcCenterX;
  const dy = py - g.arcCenterY;
  let theta = Math.atan2(dy, dx);
  if (theta < 0) theta += Math.PI * 2;
  const clampedTheta = Math.max(Math.PI / 2, Math.min(Math.PI, theta));
  const ax = g.arcCenterX + Math.cos(clampedTheta) * g.arcRadius;
  const ay = g.arcCenterY + Math.sin(clampedTheta) * g.arcRadius;
  const d2 = Math.hypot(px - ax, py - ay);

  const ex = Math.max(g.straightEndXMin, Math.min(g.straightEndXMax, px));
  const d3 = Math.hypot(px - ex, py - g.straightEndY);

  return Math.min(d1, d2, d3);
}

export interface MordLukEvaluation {
  inCorridor: boolean;
  touchedLine: boolean;
  /** True when the vehicle drives completely outside the lane corridor (>16 px beyond line) */
  leftLaneCompletely: boolean;
  hitConeId: string | null;
  inStartBox: boolean;
  inEndBox: boolean;
  inSkewParkBox: boolean;
  inHillStartBox: boolean;
  inRampDockBox: boolean;
  maxCornerDist: number;
  /** Clearance (in px) from the rear-left corner to the nearest lane line */
  rearLeftClearancePx: number;
  /** Clearance (in px) from the rear-right corner to the nearest lane line */
  rearRightClearancePx: number;
}

export function evaluateMordLukCarPosition(
  carX: number,
  carY: number,
  carAngle: number
): MordLukEvaluation {
  const g = MORD_LUK_GEOMETRY;
  const cosA = Math.cos(carAngle);
  const sinA = Math.sin(carAngle);
  const halfL = 19;
  const halfW = 10.5;
  const localCorners = [
    { lx: halfL, ly: halfW },   // 0: front-right
    { lx: halfL, ly: -halfW },  // 1: front-left
    { lx: -halfL, ly: halfW },  // 2: rear-right
    { lx: -halfL, ly: -halfW }, // 3: rear-left
  ];

  let maxCornerDist = 0;
  let hitConeId: string | null = null;
  let rearRightDist = 0;
  let rearLeftDist = 0;

  localCorners.forEach((c, idx) => {
    const wx = carX + c.lx * cosA - c.ly * sinA;
    const wy = carY + c.lx * sinA + c.ly * cosA;
    const d = distanceToMordLukCenterline(wx, wy);
    if (d > maxCornerDist) maxCornerDist = d;
    if (idx === 2) rearRightDist = d;
    if (idx === 3) rearLeftDist = d;

    if (!hitConeId) {
      for (const cone of MORD_LUK_CONES) {
        if (Math.hypot(wx - cone.x, wy - cone.y) < 11.5) {
          hitConeId = cone.id;
          break;
        }
      }
    }
  });

  if (!hitConeId) {
    for (const cone of MORD_LUK_CONES) {
      if (Math.hypot(carX - cone.x, carY - cone.y) < 16) {
        hitConeId = cone.id;
        break;
      }
    }
  }

  const touchedLine = maxCornerDist > g.laneHalfWidth - 1;
  const leftLaneCompletely = maxCornerDist > g.laneHalfWidth + 16;

  const inStartBox =
    carX >= g.startBox.x + 8 &&
    carX <= g.startBox.x + g.startBox.w - 8 &&
    carY >= g.startBox.y + 16 &&
    carY <= g.startBox.y + g.startBox.h - 14;
  const inEndBox =
    carX >= g.endBox.x + 14 &&
    carX <= g.endBox.x + g.endBox.w - 14 &&
    carY >= g.endBox.y + 8 &&
    carY <= g.endBox.y + g.endBox.h - 8;

  const inSkewParkBox =
    carX >= g.skewParkBox.x + 10 &&
    carX <= g.skewParkBox.x + g.skewParkBox.w - 10 &&
    carY >= g.skewParkBox.y + 10 &&
    carY <= g.skewParkBox.y + g.skewParkBox.h - 10;

  const inHillStartBox =
    carX >= g.hillStartBox.x + 10 &&
    carX <= g.hillStartBox.x + g.hillStartBox.w - 10 &&
    carY >= g.hillStartBox.y + 10 &&
    carY <= g.hillStartBox.y + g.hillStartBox.h - 10;

  const inRampDockBox =
    carX >= g.rampDockBox.x + 10 &&
    carX <= g.rampDockBox.x + g.rampDockBox.w - 10 &&
    carY >= g.rampDockBox.y + 10 &&
    carY <= g.rampDockBox.y + g.rampDockBox.h - 10;

  return {
    inCorridor: !touchedLine && !hitConeId,
    touchedLine,
    leftLaneCompletely,
    hitConeId,
    inStartBox,
    inEndBox,
    inSkewParkBox,
    inHillStartBox,
    inRampDockBox,
    maxCornerDist,
    rearLeftClearancePx: Math.round(g.laneHalfWidth - rearLeftDist),
    rearRightClearancePx: Math.round(g.laneHalfWidth - rearRightDist),
  };
}

// ============================================================================
// OPEN-WORLD REGIONS: INDUSTRIAL ZONE, SOUTH BALTIC COAST & NORTHERN MOUNTAINS
// ============================================================================

// 1. Strefa Przemysłowa „Żerań-Logistyk” (connects Obwodnica Zachodnia <-> Łącznik S5)
export const INDUSTRIAL_AVE_RECT: Rect = sRect(8, 2620, 4528, 120);
export const INDUSTRIAL_WB_LANE_Y = MC_DY + 2652;
export const INDUSTRIAL_EB_LANE_Y = MC_DY + 2708;
export const INDUSTRIAL_LOGISTICS_RECT: Rect = sRect(2100, 2340, 680, 240);
export const INDUSTRIAL_FACTORY_1_RECT: Rect = sRect(1120, 2360, 520, 220);
export const INDUSTRIAL_FACTORY_2_RECT: Rect = sRect(3040, 2360, 560, 220);
export const MOTO_CENTER_RECT: Rect = sRect(3680, 2290, 560, 280);

// 2. Wybrzeże Bałtyckie (South Coast at y: 38440..45000) — Aliases for backward compatibility
export const COASTAL_DW214_NORTH_RECT: Rect = COAST_DW214_RECT;
export const COASTAL_DW214_SOUTH_RECT: Rect = COAST_PROMENADE_DW216_RECT;
export const COASTAL_PROMENADE_CONNECTOR_1_RECT: Rect = COAST_LOOP_USTKA_W_RECT;
export const COASTAL_PROMENADE_CONNECTOR_2_RECT: Rect = COAST_LOOP_HEL_E_RECT;
export const A2_COASTAL_EXTENSION_RECT: Rect = A2_EAST_EXT_RECT;

export const COASTAL_BEACH_RECT: Rect = {
  x: MAIN_REGION_X_MIN,
  y: SEA_BEACH_Y_TOP,
  w: MAIN_REGION_X_MAX - MAIN_REGION_X_MIN,
  h: SEA_BEACH_Y_BOTTOM - SEA_BEACH_Y_TOP,
};
export const COASTAL_PIER_RECT: Rect = USTKA_PIER_RECT;
export const COASTAL_LIGHTHOUSE_RECT: Rect = HEL_LIGHTHOUSE_RECT;
export const COASTAL_FISH_TAVERN_RECT: Rect = USTKA_FISH_TAVERN_RECT;
export const GAS_STATION_COAST_RECT: Rect = GAS_STATION_USTKA_RECT;
export const COASTAL_HOTEL_BALTIC_RECT: Rect = USTKA_HOTEL_BALTIC_RECT;

// 3. Południowe Pasmo Górskie (Sudety SW, Beskidy, Tatry SE, Miasto Górskie at y: 37500..46000)
export const DK47_MOUNTAIN_WEST_RECT: Rect = { x: 11140, y: 37900, w: 120, h: 2860 };
export const DK47_SB_LANE_X = 11172;
export const DK47_NB_LANE_X = 11228;

export const DW960_MOUNTAIN_EAST_RECT: Rect = { x: 63140, y: 37900, w: 120, h: 2860 };
export const DW960_SB_LANE_X = 63172;
export const DW960_NB_LANE_X = 63228;

export const GRYFOW_MAIN_STREET_RECT: Rect = DW721_FOOTHILLS_RECT;
export const GRYFOW_WB_LANE_Y = DW721_CENTER_Y - 28;
export const GRYFOW_EB_LANE_Y = DW721_CENTER_Y + 28;

export const MOUNTAIN_SWITCHBACK_MID_RECT: Rect = { x: S7_X_LEFT, y: 37900, w: 280, h: 2860 };
export const MOUNTAIN_MID_SB_LANE_X = S7_SB_LANE_1;
export const MOUNTAIN_MID_NB_LANE_X = S7_NB_LANE_1;

export const MOUNTAIN_PASS_ROAD_RECT: Rect = DK28_MOUNTAIN_PASS_RECT;
export const MOUNTAIN_PASS_WB_LANE_Y = DK28_CENTER_Y - 28;
export const MOUNTAIN_PASS_EB_LANE_Y = DK28_CENTER_Y + 28;

export const GRYFOW_MARKET_RECT: Rect = GRYFOW_V2_MARKET_RECT;
export const GRYFOW_ZABKA_RECT: Rect = GRYFOW_V2_ZABKA_RECT;
export const GRYFOW_INN_RECT: Rect = GRYFOW_V2_INN_RECT;
export const GRYFOW_TOWN_HALL_RECT: Rect = GRYFOW_V2_TOWN_HALL_RECT;
export const PODGORZYN_VILLAGE_INN_RECT: Rect = PODGORZYN_V2_INN_RECT;
export const PODGORZYN_INN_RECT: Rect = PODGORZYN_V2_INN_RECT;
export const PODGORZYN_COTTAGE_1_RECT: Rect = PODGORZYN_V2_COTTAGE_1_RECT;
export const PODGORZYN_COTTAGE_2_RECT: Rect = PODGORZYN_V2_COTTAGE_2_RECT;
export const GAS_STATION_MOUNTAIN_RECT: Rect = GRYFOW_V2_GAS_RECT;
export const MOUNTAIN_TUNNEL_RECT: Rect = MOUNTAIN_TUNNEL_WEST_RECT;
export const MOUNTAIN_CHALET_RECT: Rect = MOUNTAIN_WEST_CHALET_RECT;
export const MOUNTAIN_PEAK_1_RECT: Rect = WORLD_MOUNTAIN_MASSIFS[0].rect;
export const MOUNTAIN_PEAK_2_RECT: Rect = WORLD_MOUNTAIN_MASSIFS[5].rect;

export function isPointInMountainTunnel(x: number, y: number): boolean {
  const inWest =
    x >= MOUNTAIN_TUNNEL_WEST_RECT.x &&
    x <= MOUNTAIN_TUNNEL_WEST_RECT.x + MOUNTAIN_TUNNEL_WEST_RECT.w &&
    y >= MOUNTAIN_TUNNEL_WEST_RECT.y &&
    y <= MOUNTAIN_TUNNEL_WEST_RECT.y + MOUNTAIN_TUNNEL_WEST_RECT.h;
  if (inWest) return true;
  return (
    x >= MOUNTAIN_TUNNEL_EAST_RECT.x &&
    x <= MOUNTAIN_TUNNEL_EAST_RECT.x + MOUNTAIN_TUNNEL_EAST_RECT.w &&
    y >= MOUNTAIN_TUNNEL_EAST_RECT.y &&
    y <= MOUNTAIN_TUNNEL_EAST_RECT.y + MOUNTAIN_TUNNEL_EAST_RECT.h
  );
}

// Former roundabouts converted into flat signalized 4-way intersections (no circular islands!)
export interface WorldRoundaboutSpec {
  id: string;
  name: string;
  x: number;
  y: number;
  islandRadius: number;
  outerRadius: number;
}

export const FORMER_ROUNDABOUT_JUNCTIONS: WorldRoundaboutSpec[] = [
  { id: 'skrz_miasto_gorskie_w', name: 'Skrzyżowanie Górskie Zachód (DK-11 / DW-721)', x: 11200, y: 37960, islandRadius: 0, outerRadius: 112 },
  { id: 'skrz_miasto_gorskie_s11', name: 'Skrzyżowanie Miasto Górskie (S11 / A4)', x: 15800, y: 35660, islandRadius: 0, outerRadius: 132 },
  { id: 'skrz_miasto_gorskie_s8', name: 'Skrzyżowanie Miasto Górskie (S8 / A4)', x: 18580, y: 35660, islandRadius: 0, outerRadius: 132 },
  { id: 'skrz_podgorskie_s7', name: 'Skrzyżowanie Podgórskie (S7 / DW-721)', x: 34600, y: 37960, islandRadius: 0, outerRadius: 125 },
  { id: 'skrz_wschodnie_poludnie', name: 'Skrzyżowanie Południowo-Wschodnie (S17 / DW-721)', x: 56200, y: 37960, islandRadius: 0, outerRadius: 120 },
  { id: 'skrz_zachodnie_s11', name: 'Skrzyżowanie Miasto Zachodnie (S11 / DK-15)', x: 15800, y: 15200, islandRadius: 0, outerRadius: 128 },
  { id: 'skrz_wschodnie_s17', name: 'Skrzyżowanie Miasto Wschodnie (S17 / DK-15)', x: 56200, y: 15200, islandRadius: 0, outerRadius: 128 },
  { id: 'skrz_polnocne_s11', name: 'Skrzyżowanie Nadmorskie Zachód (S11 / DW-214)', x: 15800, y: 6120 + NORTH_DY, islandRadius: 0, outerRadius: 120 },
  { id: 'skrz_polnocne_port', name: 'Skrzyżowanie Miasto Północne (A1 / DW-214)', x: 41000, y: 6120 + NORTH_DY, islandRadius: 0, outerRadius: 132 },
  { id: 'skrz_polnocne_east', name: 'Skrzyżowanie Bursztynowe (S17 / DW-214)', x: 56200, y: 6120 + NORTH_DY, islandRadius: 0, outerRadius: 120 },
];

// Genuine operational Polish roundabouts (ronda z ruchem okrężnym C-12 + A-7, wyspa centralna, opaska z kostki)
export const WORLD_ROUNDABOUTS: WorldRoundaboutSpec[] = [
  { id: 'skrz_s8_dk92', name: 'Rondo Wschodnie S8 / DK-92', x: MC_DX + 11760, y: MC_DY + 1120, islandRadius: 50, outerRadius: 132 },
  { id: 'skrz_s8_dk50', name: 'Rondo S8 / DK-50', x: MC_DX + 16160, y: MC_DY + 1120, islandRadius: 50, outerRadius: 132 },
  { id: 'skrz_zielona', name: 'Rondo Wieś Zielona (DW-305)', x: 22200, y: 19400, islandRadius: 46, outerRadius: 124 },
  { id: 'skrz_lesna', name: 'Rondo Wieś Leśna (DK-15)', x: 47200, y: 15200, islandRadius: 46, outerRadius: 124 },
  { id: 'skrz_dolna_a1', name: 'Rondo Wieś Dolna (A1 / DW-400)', x: 41000, y: 31800, islandRadius: 52, outerRadius: 136 },
];

// Roadside Lay-bys (Zatoczki drogowe i pobocza kontrolne)
export const WORLD_ROADSIDE_LAYBYS: Rect[] = [
  sRect(3150, 564, 180, 42),
  sRect(7780, 1240, 220, 46),
  sRect(10680, 780, 190, 42),
  sRect(11820, 1620, 46, 210),
  sRect(15100, 780, 190, 42),
  sRect(16220, 1850, 46, 210),
  sRect(22650, 564, 190, 42),
  { x: 18200, y: 37900, w: 220, h: 46 },
  { x: 35000, y: 37900, w: 220, h: 46 },
  { x: 54000, y: 37900, w: 220, h: 46 },
  { x: 16800, y: 15220, w: 220, h: 46 },
  { x: 47200, y: 15220, w: 220, h: 46 },
  { x: 56800, y: 15220, w: 220, h: 46 },
  { x: 41600, y: 31820, w: 210, h: 44 },
  { x: 24000, y: 35780, w: 220, h: 46 },
  { x: 52000, y: 35780, w: 220, h: 46 },
  { x: 36800, y: 6160, w: 220, h: 46 },
  { x: 41200, y: 6160, w: 220, h: 46 },
];

// Dense Forest Blocks (Tereny leśne — blokują również linię wzroku do patrolu Policji!)
export const FOREST_OBSTACLE_RECTS: Rect[] = [
  sRect(7100, 1340, 1950, 680),
  sRect(12050, 1340, 1450, 720),
  sRect(16450, 1340, 2850, 680),
  ...EXTRA_FOREST_RECTS,
];

// Active Speed Cameras (Fotoradary z aktywną kontrolą prędkości, błyskiem i taryfikatorem mandatów)
export interface SpeedCameraSpec {
  id: string;
  name: string;
  roadName: string;
  x: number;
  y: number;
  limitKmh: 50 | 70 | 90 | 120 | 130;
  detectionRadiusPx: number;
  facingAngle: number;
}

export const WORLD_SPEED_CAMERAS: SpeedCameraSpec[] = [
  { id: 'cam_city_main_1', name: 'Fotoradar #1 · Aleja Salonów', roadName: 'Miasto · Aleja Główna', x: MC_DX + 1845, y: MC_DY + 366, limitKmh: 50, detectionRadiusPx: 105, facingAngle: 0 },
  { id: 'cam_city_main_2', name: 'Fotoradar #2 · Szpital & Komenda', roadName: 'Miasto · Aleja Główna Wschód', x: MC_DX + 4885, y: MC_DY + 582, limitKmh: 50, detectionRadiusPx: 105, facingAngle: Math.PI },
  { id: 'cam_city_blvd', name: 'Fotoradar #3 · Bulwar Południowy (Tunel)', roadName: 'Miasto · Bulwar Południowy', x: MC_DX + 2210, y: MC_DY + 1014, limitKmh: 50, detectionRadiusPx: 105, facingAngle: 0 },
  { id: 'cam_city_parkowa', name: 'Fotoradar #4 · Aleja Parkowa (Wille)', roadName: 'Miasto · Aleja Parkowa', x: MC_DX + 3340, y: MC_DY + 1660, limitKmh: 50, detectionRadiusPx: 105, facingAngle: 0 },
  { id: 'cam_s7_mid', name: 'Fotoradar #5 · Ekspresówka S7', roadName: 'Droga Ekspresowa S7', x: MC_DX + 6438, y: MC_DY + 2240, limitKmh: 120, detectionRadiusPx: 135, facingAngle: Math.PI / 2 },
  { id: 'cam_s8_west', name: 'Fotoradar #6 · Trasa S8 Zachód', roadName: 'Droga Ekspresowa S8', x: MC_DX + 8140, y: MC_DY + 980, limitKmh: 120, detectionRadiusPx: 135, facingAngle: 0 },
  { id: 'cam_vil_lipowa', name: 'Fotoradar #7 · Wieś Lipowa (Wjazd)', roadName: 'Wieś Lipowa · Obszar zabudowany', x: MC_DX + 9640, y: MC_DY + 640, limitKmh: 50, detectionRadiusPx: 95, facingAngle: 0 },
  { id: 'cam_dk92_mid', name: 'Fotoradar #8 · Droga Krajowa DK-92', roadName: 'Droga Krajowa DK-92', x: MC_DX + 11842, y: MC_DY + 2280, limitKmh: 90, detectionRadiusPx: 110, facingAngle: -Math.PI / 2 },
  { id: 'cam_vil_brzozowka', name: 'Fotoradar #9 · Wieś Brzozówka', roadName: 'Wieś Brzozówka · Szkoła & Kościół', x: MC_DX + 15280, y: MC_DY + 640, limitKmh: 50, detectionRadiusPx: 95, facingAngle: Math.PI },
  { id: 'cam_s8_east', name: 'Fotoradar #10 · Trasa S8 Wschód', roadName: 'Droga Ekspresowa S8', x: MC_DX + 17850, y: MC_DY + 1260, limitKmh: 120, detectionRadiusPx: 135, facingAngle: Math.PI },
  { id: 'cam_vil_sloneczna', name: 'Fotoradar #11 · Wieś Słoneczna (Jezioro)', roadName: 'Wieś Słoneczna', x: MC_DX + 17120, y: MC_DY + 2300, limitKmh: 50, detectionRadiusPx: 95, facingAngle: 0 },
  { id: 'cam_east_city_1', name: 'Fotoradar #12 · Nowe Miasto (Amber Mall)', roadName: 'Nowe Miasto · Aleja Bursztynowa', x: MC_DX + 21450, y: MC_DY + 366, limitKmh: 50, detectionRadiusPx: 105, facingAngle: 0 },
  { id: 'cam_coast_dw214', name: 'Fotoradar #13 · Miasto Północne (DW-214)', roadName: 'Miasto Północne · Wybrzeże Bałtyku', x: 37400, y: 6040 + NORTH_DY, limitKmh: 50, detectionRadiusPx: 105, facingAngle: 0 },
  { id: 'cam_gryfow_town', name: 'Fotoradar #14 · Miasto Górskie (DW-721)', roadName: 'Miasto Górskie · Aleja Podgórska', x: 18600, y: 37900, limitKmh: 50, detectionRadiusPx: 95, facingAngle: 0 },
  { id: 'cam_zakopane_town', name: 'Fotoradar #15 · Przełęcz Wschodnia (DW-721)', roadName: 'Podnóże Gór · DW-721 Wschód', x: 56200, y: 37900, limitKmh: 50, detectionRadiusPx: 95, facingAngle: 0 },
  { id: 'cam_mtn_pass', name: 'Fotoradar #16 · Przełęcz Górska DK-28', roadName: 'Trasa Górska DK-28', x: 38400, y: 40640, limitKmh: 70, detectionRadiusPx: 105, facingAngle: 0 },
  { id: 'cam_torun_dk15', name: 'Fotoradar #17 · Miasto Zachodnie (DK-15)', roadName: 'Miasto Zachodnie · DK-15 / S11', x: 15800, y: 15140, limitKmh: 50, detectionRadiusPx: 105, facingAngle: 0 },
  { id: 'cam_zlotopolice_dk15', name: 'Fotoradar #18 · Wieś Leśna (DK-15)', roadName: 'Wieś Leśna · Obszar zabudowany', x: 47200, y: 15140, limitKmh: 50, detectionRadiusPx: 95, facingAngle: 0 },
  { id: 'cam_katowice_dk15', name: 'Fotoradar #19 · Miasto Wschodnie (DK-15)', roadName: 'Miasto Wschodnie · Centrum', x: 56200, y: 15140, limitKmh: 50, detectionRadiusPx: 105, facingAngle: 0 },
  { id: 'cam_gdansk_dw214', name: 'Fotoradar #20 · Port Północny (DW-214)', roadName: 'Miasto Północne · Wybrzeże Wschodnie', x: 41000, y: 6040 + NORTH_DY, limitKmh: 50, detectionRadiusPx: 105, facingAngle: 0 },
  // German Blitzer (StVO Bußgeldkatalog)
  { id: 'cam_de_berlin_kudamm', name: 'Blitzer Berlin · Kurfürstendamm (StVO)', roadName: 'Berlin · Kurfürstendamm', x: -4550 + DE_DX, y: 20690, limitKmh: 50, detectionRadiusPx: 105, facingAngle: 0 },
  { id: 'cam_de_berlin_linden', name: 'Blitzer Berlin · Unter den Linden (StVO)', roadName: 'Berlin · Unter den Linden', x: -2900 + DE_DX, y: 23510, limitKmh: 50, detectionRadiusPx: 105, facingAngle: Math.PI },
  { id: 'cam_de_lindendorf', name: 'Blitzer Lindendorf · Brandenburg (StVO)', roadName: 'Lindendorf · Ortsmitte', x: -6150 + DE_DX, y: 16130, limitKmh: 50, detectionRadiusPx: 95, facingAngle: 0 },
  // Slovak Radary (ZDP Polícia SR — SOUTH of Poland)
  { id: 'cam_sk_brat_obchodna', name: 'Radar Bratislava · Obchodná (Polícia SR)', roadName: 'Bratislava · Obchodná ulica', x: 78700 + SK_DX, y: 20690 + SK_DY, limitKmh: 50, detectionRadiusPx: 105, facingAngle: 0 },
  { id: 'cam_sk_d1_e30', name: 'Radar D1 / E30 · eZnámka (Polícia SR)', roadName: 'Slovensko · Diaľnica D1', x: 76200 + SK_DX, y: SK_D1_Y_TOP - 10, limitKmh: 130, detectionRadiusPx: 135, facingAngle: 0 },
  { id: 'cam_sk_horna', name: 'Radar Horná Dolina · Obec SK (Polícia SR)', roadName: 'Horná Dolina · Centrum', x: 81600 + SK_DX, y: 15730 + SK_DY, limitKmh: 50, detectionRadiusPx: 95, facingAngle: 0 },
];

export function calculateSpeedCameraFinePLN(speedKmh: number, limitKmh: number): {
  excessKmh: number;
  finePLN: number;
  points: number;
} {
  const excess = Math.max(0, Math.round(speedKmh - limitKmh));
  if (excess <= 15) return { excessKmh: excess, finePLN: 100, points: 2 };
  if (excess <= 20) return { excessKmh: excess, finePLN: 200, points: 3 };
  if (excess <= 25) return { excessKmh: excess, finePLN: 300, points: 5 };
  if (excess <= 30) return { excessKmh: excess, finePLN: 400, points: 7 };
  if (excess <= 40) return { excessKmh: excess, finePLN: 800, points: 9 };
  if (excess <= 50) return { excessKmh: excess, finePLN: 1000, points: 11 };
  if (excess <= 60) return { excessKmh: excess, finePLN: 1500, points: 13 };
  if (excess <= 70) return { excessKmh: excess, finePLN: 2000, points: 14 };
  return { excessKmh: excess, finePLN: 2500, points: 15 };
}

// Stationary Police Radar Checkpoints (Patrole Policji stojące w zatoczkach z ręcznym miernikiem prędkości)
export interface PoliceRadarSpotSpec {
  id: string;
  name: string;
  roadName: string;
  carX: number;
  carY: number;
  carAngle: number;
  officerX: number;
  officerY: number;
  aimAngle: number;
  roadCheckX: number;
  roadCheckY: number;
  limitKmh: 50 | 70 | 90 | 120;
  maxSightRangePx: number;
}

export const WORLD_POLICE_RADAR_SPOTS: PoliceRadarSpotSpec[] = [
  {
    id: 'radar_city_east',
    name: 'Patrol WRD #1 · Aleja Główna (Zatoczka)',
    roadName: 'Miasto · Aleja Główna',
    carX: MC_DX + 3235,
    carY: MC_DY + 586,
    carAngle: 0,
    officerX: MC_DX + 3195,
    officerY: MC_DY + 572,
    aimAngle: -2.7,
    roadCheckX: MC_DX + 3120,
    roadCheckY: MC_DY + 490,
    limitKmh: 50,
    maxSightRangePx: 720,
  },
  {
    id: 'radar_s8_layby',
    name: 'Patrol WRD #2 · Trasa Ekspresowa S8',
    roadName: 'Droga Ekspresowa S8',
    carX: MC_DX + 7890,
    carY: MC_DY + 1264,
    carAngle: 0,
    officerX: MC_DX + 7845,
    officerY: MC_DY + 1246,
    aimAngle: -2.6,
    roadCheckX: MC_DX + 7740,
    roadCheckY: MC_DY + 1140,
    limitKmh: 120,
    maxSightRangePx: 840,
  },
  {
    id: 'radar_vil_lipowa',
    name: 'Patrol WRD #3 · Wieś Lipowa (Zatoczka)',
    roadName: 'Wieś Lipowa · Obszar zabudowany',
    carX: MC_DX + 10775,
    carY: MC_DY + 802,
    carAngle: Math.PI,
    officerX: MC_DX + 10735,
    officerY: MC_DY + 786,
    aimAngle: -2.4,
    roadCheckX: MC_DX + 10680,
    roadCheckY: MC_DY + 720,
    limitKmh: 50,
    maxSightRangePx: 680,
  },
  {
    id: 'radar_dk92_turnout',
    name: 'Patrol WRD #4 · Droga Krajowa DK-92',
    roadName: 'Droga Krajowa DK-92',
    carX: MC_DX + 11842,
    carY: MC_DY + 1720,
    carAngle: Math.PI / 2,
    officerX: MC_DX + 11826,
    officerY: MC_DY + 1685,
    aimAngle: -1.8,
    roadCheckX: MC_DX + 11760,
    roadCheckY: MC_DY + 1650,
    limitKmh: 90,
    maxSightRangePx: 760,
  },
  {
    id: 'radar_dk50_turnout',
    name: 'Patrol WRD #5 · Droga Krajowa DK-50',
    roadName: 'Droga Krajowa DK-50',
    carX: MC_DX + 16242,
    carY: MC_DY + 1950,
    carAngle: Math.PI / 2,
    officerX: MC_DX + 16226,
    officerY: MC_DY + 1915,
    aimAngle: -1.8,
    roadCheckX: MC_DX + 16160,
    roadCheckY: MC_DY + 1880,
    limitKmh: 90,
    maxSightRangePx: 760,
  },
  {
    id: 'radar_east_city',
    name: 'Patrol WRD #6 · Nowe Miasto Bursztynowe',
    roadName: 'Nowe Miasto · Aleja Bursztynowa',
    carX: MC_DX + 22745,
    carY: MC_DY + 586,
    carAngle: 0,
    officerX: MC_DX + 22705,
    officerY: MC_DY + 572,
    aimAngle: -2.7,
    roadCheckX: MC_DX + 22620,
    roadCheckY: MC_DY + 490,
    limitKmh: 50,
    maxSightRangePx: 720,
  },
  {
    id: 'radar_coast_dw214',
    name: 'Patrol WRD #7 · Wybrzeże DW-214 (Ustka-Gdańsk)',
    roadName: 'Trasa Nadmorska DW-214',
    carX: 14700,
    carY: 38624,
    carAngle: 0,
    officerX: 14655,
    officerY: 38608,
    aimAngle: -2.7,
    roadCheckX: 14560,
    roadCheckY: 38520,
    limitKmh: 70,
    maxSightRangePx: 760,
  },
  {
    id: 'radar_gryfow_mtn',
    name: 'Patrol WRD #8 · Gryfów-Zdrój / DW-721',
    roadName: 'Miasteczko Gryfów-Zdrój',
    carX: 4700,
    carY: 5342,
    carAngle: 0,
    officerX: 4660,
    officerY: 5326,
    aimAngle: -2.6,
    roadCheckX: 4580,
    roadCheckY: 5260,
    limitKmh: 50,
    maxSightRangePx: 680,
  },
  {
    id: 'radar_dk15_torun',
    name: 'Patrol WRD #9 · DK-15 Stary Toruń ↔ Złotopolice',
    roadName: 'Droga Krajowa DK-15',
    carX: 11900,
    carY: 25882,
    carAngle: 0,
    officerX: 11855,
    officerY: 25866,
    aimAngle: -2.6,
    roadCheckX: 11780,
    roadCheckY: 25800,
    limitKmh: 90,
    maxSightRangePx: 760,
  },
  {
    id: 'radar_dk15_katowice',
    name: 'Patrol WRD #10 · DK-15 Przedmieścia Katowic',
    roadName: 'Droga Krajowa DK-15 (Katowice)',
    carX: 28500,
    carY: 25882,
    carAngle: 0,
    officerX: 28455,
    officerY: 25866,
    aimAngle: -2.6,
    roadCheckX: 28380,
    roadCheckY: 25800,
    limitKmh: 90,
    maxSightRangePx: 760,
  },
];

// Random & Dynamic Road Events (Zdarzenia drogowe: roboty drogowe, awarie na poboczu, kontrola drogowa)
export interface RoadEventSpec {
  id: string;
  kind: 'roadworks' | 'breakdown' | 'checkpoint';
  title: string;
  subtitle: string;
  x: number;
  y: number;
  advisorySpeedKmh: number;
}

export const WORLD_ROAD_EVENTS: RoadEventSpec[] = [
  {
    id: 'ev_roadworks_s8',
    kind: 'roadworks',
    title: 'Roboty drogowe · Zwężenie pasa S8',
    subtitle: 'Remont nawierzchni i pachołki ostrzegawcze — zwolnij do 70 km/h',
    x: MC_DX + 10150,
    y: MC_DY + 1208,
    advisorySpeedKmh: 70,
  },
  {
    id: 'ev_breakdown_a2',
    kind: 'breakdown',
    title: 'Awaria pojazdu na poboczu A2',
    subtitle: 'Samochód ze światłami awaryjnymi i trójkątem ostrzegawczym',
    x: MC_DX + 12950,
    y: MC_DY + 3732,
    advisorySpeedKmh: 90,
  },
  {
    id: 'ev_roadworks_gryfow',
    kind: 'roadworks',
    title: 'Roboty drogowe · DW-721 Gryfów-Zdrój',
    subtitle: 'Wymiana przepustu drogowego — tymczasowe żółte linie',
    x: 11200,
    y: 5292,
    advisorySpeedKmh: 40,
  },
  {
    id: 'ev_breakdown_coast',
    kind: 'breakdown',
    title: 'Awaria na poboczu · Trasa Nadmorska DW-214',
    subtitle: 'Auto turystów na awaryjnych przy wydmach',
    x: 16800,
    y: 38570,
    advisorySpeedKmh: 50,
  },
  {
    id: 'ev_roadworks_dk15',
    kind: 'roadworks',
    title: 'Roboty drogowe · DK-15 Złotopolice',
    subtitle: 'Frezowanie asfaltu przy wjeździe do wsi — zwolnij do 50 km/h',
    x: 19400,
    y: 25832,
    advisorySpeedKmh: 50,
  },
];

export interface RoadZoneInfo {
  zoneId:
    | 'city'
    | 'east_city'
    | 'village'
    | 'dk92'
    | 'expressway_s5'
    | 'expressway_s7'
    | 'expressway_s8'
    | 'highway_a2'
    | 'countryside'
    | 'coastal'
    | 'mountains'
    | 'small_town'
    | 'industrial';
  roadName: string;
  badge: string;
  speedLimitKmh: number;
  inBuiltUpArea: boolean;
}

export function getRoadZoneInfoAtPoint(x: number, y: number): RoadZoneInfo {
  // Check relocated race track in Germany BEFORE generic Germany country roads
  if (isPointInRaceTrackZone(x, y, 25)) {
    return {
      zoneId: 'countryside',
      roadName: `${RACE_TRACK_NAME} · Brak AC`,
      badge: 'TOR',
      speedLimitKmh: 360,
      inBuiltUpArea: false,
    };
  }
  // 0A. Expanded GERMANY (NIEMCY: x < 8000) — Berlin (Umweltzone), Lindendorf, Grünwald, Autobahn A2 (StVO)
  if (x < MAIN_REGION_X_MIN) {
    if (x >= -7350 + DE_DX && x <= -450 + DE_DX && y >= 19250 && y <= 25000) {
      const streetHint =
        y < 20100
          ? 'Karl-Marx-Allee'
          : y < 21400
            ? 'Kurfürstendamm'
            : y < 22800
              ? 'Alexanderplatz / A2'
              : y < 24100
                ? 'Unter den Linden'
                : 'Kreuzberg Ring';
      return {
        zoneId: 'city',
        roadName: `🇩🇪 Berlin · ${streetHint} (StVO · Umweltzone)`,
        badge: 'D',
        speedLimitKmh: 50,
        inBuiltUpArea: true,
      };
    }
    if (Math.hypot(x - (-7200 + DE_DX), y - 16200) <= 1050) {
      return {
        zoneId: 'village',
        roadName: '🇩🇪 NIEMCY · Lindendorf (StVO · 0,5‰)',
        badge: 'D',
        speedLimitKmh: 50,
        inBuiltUpArea: true,
      };
    }
    if (Math.hypot(x - (-6800 + DE_DX), y - 28400) <= 1050) {
      return {
        zoneId: 'village',
        roadName: '🇩🇪 NIEMCY · Grünwald (StVO · 0,5‰)',
        badge: 'D',
        speedLimitKmh: 50,
        inBuiltUpArea: true,
      };
    }
    if (y >= A2_Y_TOP - 80 && y <= A2_Y_BOTTOM + 80) {
      return {
        zoneId: 'highway_a2',
        roadName: '🇩🇪 Autobahn A2 · Berlin / Hannover (Richtg. 130 / ∞)',
        badge: 'D/∞',
        speedLimitKmh: 130,
        inBuiltUpArea: false,
      };
    }
    return {
      zoneId: 'countryside',
      roadName: '🇩🇪 NIEMCY · Landstraße (StVO 100 km/h)',
      badge: 'D',
      speedLimitKmh: 100,
      inBuiltUpArea: false,
    };
  }
  // 0B. Expanded SLOVAKIA (SŁOWACJA: y >= 46000, SOUTH of Poland) — Border Plaza, Bratysława, Horná Dolina, Tatranská Ves (ZDP)
  if (y >= MAIN_REGION_Y_MAX) {
    const localSkX = x - SK_DX;
    const localSkY = y - SK_DY;
    if (
      x >= BORDER_PLAZA_RECT.x &&
      x <= BORDER_PLAZA_RECT.x + BORDER_PLAZA_RECT.w &&
      y >= BORDER_PLAZA_RECT.y - 20 &&
      y <= BORDER_PLAZA_RECT.y + BORDER_PLAZA_RECT.h + 20
    ) {
      return {
        zoneId: 'highway_a2',
        roadName:
          y < SK_D1_Y_TOP
            ? 'Przejście Graniczne Południe · Zatoka Kontroli Szczegółowej'
            : 'Przejście Graniczne SŁOWACJA / D1 (eZnámka · 0,0‰)',
        badge: 'PL/SK',
        speedLimitKmh: 30,
        inBuiltUpArea: true,
      };
    }
    if (localSkX >= 76450 && localSkX <= 83350 && localSkY >= 19250 && localSkY <= 25000) {
      const streetHint =
        localSkY < 20100
          ? 'Račianska ulica'
          : localSkY < 21400
            ? 'Obchodná ulica'
            : localSkY < 22800
              ? 'Staré Mesto / D1'
              : localSkY < 24100
                ? 'Dunajské nábrežie'
                : 'Petržalka Ring';
      return {
        zoneId: 'city',
        roadName: `🇸🇰 Bratislava · ${streetHint} (ZDP · 0,0‰)`,
        badge: 'SK',
        speedLimitKmh: 50,
        inBuiltUpArea: true,
      };
    }
    if (Math.hypot(localSkX - 83000, localSkY - 15800) <= 1050) {
      return {
        zoneId: 'village',
        roadName: '🇸🇰 SŁOWACJA · Horná Dolina (ZDP · 0,0‰)',
        badge: 'SK',
        speedLimitKmh: 50,
        inBuiltUpArea: true,
      };
    }
    if (Math.hypot(localSkX - 82800, localSkY - 28800) <= 1050) {
      return {
        zoneId: 'village',
        roadName: '🇸🇰 SŁOWACJA · Tatranská Ves (ZDP · 0,0‰)',
        badge: 'SK',
        speedLimitKmh: 50,
        inBuiltUpArea: true,
      };
    }
    if (y >= SK_D1_Y_TOP - 360 && y <= SK_D1_Y_BOTTOM + 360 && x >= BORDER_ROAD_START_X && x <= BORDER_ROAD_END_X) {
      return {
        zoneId: 'highway_a2',
        roadName:
          x >= BORDER_DROPOFF_COMPOUND_RECT.x && x <= BORDER_DROPOFF_COMPOUND_RECT.x + BORDER_DROPOFF_COMPOUND_RECT.w
            ? '🇸🇰 SŁOWACJA · Magazyn Odbioru Towaru'
            : '🇸🇰 Diaľnica D1 / E30 · Bratislava (eZnámka · 130 km/h)',
        badge: 'SK/D1',
        speedLimitKmh: 130,
        inBuiltUpArea: false,
      };
    }
    return {
      zoneId: 'countryside',
      roadName: '🇸🇰 SŁOWACJA · Cesta mimo obce (ZDP 90 km/h)',
      badge: 'SK',
      speedLimitKmh: 90,
      inBuiltUpArea: false,
    };
  }
  // 1. Paid Motorway A2
  if (x >= A2_X_LEFT - 40 && x <= A2_X_RIGHT + 40 && y >= A2_Y_TOP - 25 && y <= A2_Y_BOTTOM + 25) {
    return {
      zoneId: 'highway_a2',
      roadName:
        x < MC_DX
          ? 'Autostrada A2 (Odcinek Zachodni · kierunek Berlin / NIEMCY)'
          : x > EAST_CITY_EAST_X
            ? 'Autostrada A2 (Odcinek Wschodni · kierunek Bratysława / SŁOWACJA)'
            : 'Autostrada A2 (Warszawa · Płatna)',
      badge: 'A2',
      speedLimitKmh: 140,
      inBuiltUpArea: false,
    };
  }
  // 2. Free Expressways S11, S17, inner Warszawa street S7, S8, S5 + NEW yellow DW-544
  if (x >= S11_X_LEFT - 20 && x <= S11_X_RIGHT + 20 && y >= 5400 + NORTH_DY && y <= 40760) {
    return {
      zoneId: 'expressway_s7',
      roadName: 'Droga Ekspresowa S11 (Bałtyk ↔ Miasto Zachodnie ↔ Góry)',
      badge: 'S11',
      speedLimitKmh: 120,
      inBuiltUpArea: false,
    };
  }
  if (x >= S17_X_LEFT - 20 && x <= S17_X_RIGHT + 20 && y >= 5400 + NORTH_DY && y <= 40760) {
    return {
      zoneId: 'expressway_s7',
      roadName: 'Droga Ekspresowa S17 (Bałtyk ↔ Miasto Wschodnie ↔ Góry)',
      badge: 'S17',
      speedLimitKmh: 120,
      inBuiltUpArea: false,
    };
  }
  if (
    NEW_NORTH_LINK_RECTS.some(
      (r) => x >= r.x - 20 && x <= r.x + r.w + 20 && y >= r.y - 20 && y <= r.y + r.h + 20
    )
  ) {
    return {
      zoneId: 'dk92',
      roadName: 'Droga Regionalna DW-544 (Nowa trasa: Wybrzeże ↔ DK-15 Warszawa)',
      badge: 'DW544',
      speedLimitKmh: 90,
      inBuiltUpArea: false,
    };
  }
  if (x >= S7_X_LEFT - 20 && x <= S7_X_RIGHT + 20 && y >= S7_Y_TOP && y <= S7_Y_BOTTOM) {
    return {
      zoneId: 'city',
      roadName: 'Warszawa · Trasa Wschodnia',
      badge: 'MIASTO',
      speedLimitKmh: 70,
      inBuiltUpArea: true,
    };
  }
  if (isPointInCarMeetLot(x, y, 16) || (x >= CAR_MEET_ACCESS_ROAD_RECT.x - 10 && x <= CAR_MEET_ACCESS_ROAD_RECT.x + CAR_MEET_ACCESS_ROAD_RECT.w + 10 && y >= CAR_MEET_ACCESS_ROAD_RECT.y - 10 && y <= CAR_MEET_ACCESS_ROAD_RECT.y + CAR_MEET_ACCESS_ROAD_RECT.h + 10)) {
    return {
      zoneId: 'expressway_s8',
      roadName: 'Wielki Parking Podmiejski S8 · Strefa Zlotów',
      badge: 'ZLOT',
      speedLimitKmh: 30,
      inBuiltUpArea: false,
    };
  }
  if (
    (x >= S8_X_LEFT - 20 && x <= S8_X_RIGHT + 20 && y >= S8_Y_TOP - 20 && y <= S8_Y_BOTTOM + 20) ||
    (x >= S8_WEST_VERT_RECT.x - 20 && x <= S8_WEST_VERT_RECT.x + S8_WEST_VERT_RECT.w + 20 && y >= S8_WEST_VERT_RECT.y && y <= S8_WEST_VERT_RECT.y + S8_WEST_VERT_RECT.h) ||
    (x >= S8_EAST_TO_CITY_RECT.x && x <= S8_EAST_TO_CITY_RECT.x + S8_EAST_TO_CITY_RECT.w + 20 && y >= S8_EAST_TO_CITY_RECT.y - 20 && y <= S8_EAST_TO_CITY_RECT.y + S8_EAST_TO_CITY_RECT.h + 20)
  ) {
    return {
      zoneId: 'expressway_s8',
      roadName: 'Droga Ekspresowa S8 (Miasto Górskie ↔ Warszawa ↔ Miasto Wschodnie)',
      badge: 'S8',
      speedLimitKmh: 120,
      inBuiltUpArea: false,
    };
  }
  if (
    x >= S5_RECT.x - 18 &&
    x <= S5_RECT.x + S5_RECT.w + 18 &&
    y >= S5_RECT.y &&
    y <= S5_RECT.y + S5_RECT.h + 15
  ) {
    return {
      zoneId: 'expressway_s5',
      roadName: 'Łącznik Ekspresowy S5 (Dojazd do A2)',
      badge: 'S5',
      speedLimitKmh: 120,
      inBuiltUpArea: false,
    };
  }
  // 3. Northern Baltic Coast (y <= 6400)
  if (y <= 6400) {
    const inNorthCity = x >= 34400 && x <= 43000;
    return {
      zoneId: 'coastal',
      roadName: inNorthCity
        ? 'Miasto Północne · Port & Promenada Bałtycka'
        : 'Trasa Nadmorska DW-214 · Wybrzeże Bałtyckie',
      badge: inNorthCity ? 'PÓŁNOC' : 'DW214',
      speedLimitKmh: inNorthCity ? 50 : 70,
      inBuiltUpArea: inNorthCity,
    };
  }
  // 4. Southern Mountain Range & Foothills (y >= 37200)
  if (y >= 39800) {
    return {
      zoneId: 'mountains',
      roadName:
        x < 25000
          ? 'Sudety & Karkonosze · Przełęcz Górska (DK-28)'
          : x > 50000
            ? 'Tatry Wschodnie · Trasa Górska (DK-28)'
            : 'Beskidy & Podhale · Pasmo Południowe (DK-28)',
      badge: 'GÓRY',
      speedLimitKmh: 70,
      inBuiltUpArea: false,
    };
  }
  if (y >= 37200) {
    const inMountainCity = x >= 15600 && x <= 21200;
    return {
      zoneId: inMountainCity ? 'small_town' : 'mountains',
      roadName: inMountainCity
        ? 'Miasto Górskie · Aleja Podgórska (DW-721)'
        : 'Trasa Podgórska DW-721 (Podnóże Gór)',
      badge: inMountainCity ? 'GÓRSKIE' : 'DW721',
      speedLimitKmh: inMountainCity ? 50 : 90,
      inBuiltUpArea: inMountainCity,
    };
  }
  // 5. Small Cities & Villages across the 200 km region
  if (x >= 14000 && x <= 18300 && y >= 13900 && y <= 17400) {
    return {
      zoneId: 'small_town',
      roadName: 'Miasto Zachodnie · Centrum & Rynek',
      badge: 'ZACHÓD',
      speedLimitKmh: 50,
      inBuiltUpArea: true,
    };
  }
  if (x >= 53700 && x <= 59200 && y >= 13900 && y <= 17100) {
    return {
      zoneId: 'east_city',
      roadName: 'Miasto Wschodnie · Centrum & Strefa Biznesu',
      badge: 'WSCHÓD',
      speedLimitKmh: 50,
      inBuiltUpArea: true,
    };
  }
  if (x >= 21600 && x <= 23200 && y >= 18800 && y <= 20100) {
    return {
      zoneId: 'village',
      roadName: 'Wieś Zielona · Obszar zabudowany',
      badge: 'WIEŚ',
      speedLimitKmh: 50,
      inBuiltUpArea: true,
    };
  }
  if (x >= 46200 && x <= 48900 && y >= 14600 && y <= 17200) {
    return {
      zoneId: 'village',
      roadName: 'Wieś Leśna · Obszar zabudowany (DK-15)',
      badge: 'WIEŚ',
      speedLimitKmh: 50,
      inBuiltUpArea: true,
    };
  }
  if (x >= 40400 && x <= 43900 && y >= 29700 && y <= 32200) {
    return {
      zoneId: 'village',
      roadName: 'Wieś Dolna · Obszar zabudowany (DW-400)',
      badge: 'WIEŚ',
      speedLimitKmh: 50,
      inBuiltUpArea: true,
    };
  }
  if (Math.abs(y - DK15_CENTER_Y) <= 95 && x >= 11140 && x <= 63260) {
    return {
      zoneId: 'dk92',
      roadName: 'Droga Krajowa DK-15 (Miasto Zachodnie ↔ Wieś Leśna ↔ Miasto Wschodnie)',
      badge: 'DK15',
      speedLimitKmh: 90,
      inBuiltUpArea: false,
    };
  }
  if (Math.abs(y - DW400_CENTER_Y) <= 95 && x >= 11140 && x <= 63260) {
    return {
      zoneId: 'dk92',
      roadName: 'Droga Wojewódzka DW-400 (Południowa Trasa Leśna)',
      badge: 'DW400',
      speedLimitKmh: 90,
      inBuiltUpArea: false,
    };
  }
  // 6. Warszawa Industrial Zone & Heartland Districts
  if (x >= MC_DX && x <= MC_DX + 4560 && y >= MC_DY + 2280 && y < A2_Y_TOP - 25) {
    return {
      zoneId: 'industrial',
      roadName: 'Warszawa · Strefa Przemysłowa',
      badge: 'STREFA',
      speedLimitKmh: 70,
      inBuiltUpArea: true,
    };
  }
  if (x >= EAST_CITY_WEST_X - 40 && x <= EAST_CITY_EAST_X + 40 && y >= MC_DY && y <= MC_DY + 2860) {
    return {
      zoneId: 'east_city',
      roadName:
        y < MC_DY + 720
          ? 'Nowe Miasto · Aleja Bursztynowa'
          : y < MC_DY + 1380
            ? 'Nowe Miasto · Bulwar Centralny'
            : 'Nowe Miasto · Aleja Nadmorska & MORD',
      badge: 'MIASTO',
      speedLimitKmh: 50,
      inBuiltUpArea: true,
    };
  }
  if (
    (x >= DK92_RECT.x - 18 && x <= DK92_RECT.x + DK92_RECT.w + 18 && y >= DK92_RECT.y - 10 && y <= DK92_RECT.y + DK92_RECT.h + 15) ||
    (x >= DK50_RECT.x - 18 && x <= DK50_RECT.x + DK50_RECT.w + 18 && y >= DK50_RECT.y - 10 && y <= DK50_RECT.y + DK50_RECT.h + 15) ||
    Math.abs(x - DK11_CENTER_X) <= 85 ||
    Math.abs(x - DW305_CENTER_X) <= 85 ||
    Math.abs(x - DK58_CENTER_X) <= 85
  ) {
    const badge =
      Math.abs(x - DK11_CENTER_X) <= 85
        ? 'DK11'
        : Math.abs(x - DW305_CENTER_X) <= 85
          ? 'DW305'
          : Math.abs(x - DK58_CENTER_X) <= 85
            ? 'DK58'
            : x >= MC_DX + 15900
              ? 'DK50'
              : 'DK92';
    return {
      zoneId: 'dk92',
      roadName: `Droga Krajowa ${badge}`,
      badge,
      speedLimitKmh: 90,
      inBuiltUpArea: false,
    };
  }
  if (x >= MC_DX + 16150 && x <= MC_DX + 19000 && y >= MC_DY + 1980 && y <= MC_DY + 3050) {
    return {
      zoneId: 'village',
      roadName: 'Wieś Słoneczna (Jeziorna) · Obszar zabudowany',
      badge: 'WIEŚ',
      speedLimitKmh: 50,
      inBuiltUpArea: true,
    };
  }
  if (x >= MC_DX + 13100 && x <= MC_DX + 15950 && y >= MC_DY + 220 && y <= MC_DY + 1850) {
    return {
      zoneId: 'village',
      roadName: 'Wieś Brzozówka · Obszar zabudowany',
      badge: 'WIEŚ',
      speedLimitKmh: 50,
      inBuiltUpArea: true,
    };
  }
  if (x >= MC_DX + 9150 && x <= MC_DX + 12250 && y >= MC_DY + 220 && y <= MC_DY + 2350) {
    return {
      zoneId: 'village',
      roadName: 'Wieś Lipowa · Obszar zabudowany',
      badge: 'WIEŚ',
      speedLimitKmh: 50,
      inBuiltUpArea: true,
    };
  }
  if (x >= MC_DX && x <= S7_X_LEFT && y >= MC_DY && y <= MC_DY + 2280) {
    return {
      zoneId: 'city',
      roadName:
        x <= WEST_RING_RECT.x + WEST_RING_RECT.w + 16 && y >= WEST_RING_RECT.y && y < A2_Y_TOP
          ? 'Miasto Główne · Obwodnica Zachodnia'
          : y < MC_DY + 720
            ? 'Miasto Główne · Aleja Główna'
            : y < MC_DY + 1380
              ? 'Miasto Główne · Bulwar Południowy'
              : 'Miasto Główne · Aleja Parkowa & Willowa',
      badge: 'MIASTO',
      speedLimitKmh: 50,
      inBuiltUpArea: true,
    };
  }
  return {
    zoneId: 'countryside',
    roadName: 'Teren niezabudowany / Region 45×45 km',
    badge: 'TRASA',
    speedLimitKmh: 90,
    inBuiltUpArea: false,
  };
}

// Additional Żabka convenience stores spread across the city & 45×45 km region
export const ZABKA_HOME_RECT: Rect = sRect(644, 36, 180, 132);
export const ZABKA_OSIEDLE_RECT: Rect = sRect(642, 1444, 188, 176);
export const ZABKA_BULWAR_RECT: Rect = sRect(2442, 1444, 188, 176);
export const ZABKA_WSCHOD_RECT: Rect = sRect(3980, 1492, 188, 144);

export const EXTRA_ZABKA_STORES: Array<{
  id:
    | 'zabka_home'
    | 'zabka_osiedle'
    | 'zabka_bulwar'
    | 'zabka_wschod'
    | 'east_city_zabka'
    | 'gryfow_zabka'
    | 'zakopane_zabka'
    | 'torun_zabka'
    | 'katowice_zabka'
    | 'ustka_zabka'
    | 'gdansk_zabka'
    | 'hel_zabka';
  name: string;
  shortName: string;
  rect: Rect;
  doorSide: 'north' | 'south';
  walkPoint: Vec2;
  curbPoint: Vec2;
  carParkSpot: Vec2 & { angle: number };
}> = [
  {
    id: 'zabka_home',
    name: 'Żabka Osiedlowa (przy Domu)',
    shortName: '🛒 Żabka przy Domu',
    rect: ZABKA_HOME_RECT,
    doorSide: 'south',
    walkPoint: { x: MC_DX + 734, y: MC_DY + 186 },
    curbPoint: { x: MC_DX + 734, y: NORTH_SIDEWALK_Y },
    carParkSpot: { x: MC_DX + 682, y: MC_DY + 252, angle: Math.PI / 2 },
  },
  {
    id: 'zabka_osiedle',
    name: 'Żabka Osiedle Zachód (przy Starym Bloku)',
    shortName: '🛒 Żabka Osiedle',
    rect: ZABKA_OSIEDLE_RECT,
    doorSide: 'south',
    walkPoint: { x: MC_DX + 736, y: MC_DY + 1642 },
    curbPoint: { x: MC_DX + 736, y: MC_DY + 1646 },
    carParkSpot: { x: MC_DX + 736, y: MC_DY + 1666, angle: 0 },
  },
  {
    id: 'zabka_bulwar',
    name: 'Żabka Bulwar & Kasyno (06–23)',
    shortName: '🛒 Żabka Bulwar',
    rect: ZABKA_BULWAR_RECT,
    doorSide: 'south',
    walkPoint: { x: MC_DX + 2536, y: MC_DY + 1642 },
    curbPoint: { x: MC_DX + 2536, y: MC_DY + 1646 },
    carParkSpot: { x: MC_DX + 2536, y: MC_DY + 1666, angle: 0 },
  },
  {
    id: 'zabka_wschod',
    name: 'Żabka Marina & Wschód (06–23)',
    shortName: '🛒 Żabka Wschód',
    rect: ZABKA_WSCHOD_RECT,
    doorSide: 'south',
    walkPoint: { x: MC_DX + 4074, y: MC_DY + 1648 },
    curbPoint: { x: MC_DX + 4074, y: MC_DY + 1648 },
    carParkSpot: { x: MC_DX + 4074, y: MC_DY + 1668, angle: 0 },
  },
  {
    id: 'east_city_zabka',
    name: 'Żabka Nowe Miasto Centrum (06–23)',
    shortName: '🛒 Żabka Nowe Miasto',
    rect: EAST_CITY_ZABKA_RECT,
    doorSide: 'south',
    walkPoint: { x: MC_DX + 20914, y: NORTH_SIDEWALK_Y },
    curbPoint: { x: MC_DX + 20914, y: NORTH_SIDEWALK_Y },
    carParkSpot: { x: MC_DX + 20914, y: MC_DY + 344, angle: 0 },
  },
  {
    id: 'gryfow_zabka',
    name: 'Żabka Gryfów-Zdrój (Rynek Zdrojowy)',
    shortName: '🛒 Żabka Gryfów-Zdrój',
    rect: GRYFOW_ZABKA_RECT,
    doorSide: 'south',
    walkPoint: { x: 7255, y: 5165 },
    curbPoint: { x: 7255, y: 5185 },
    carParkSpot: { x: 7255, y: 5215, angle: 0 },
  },
  {
    id: 'zakopane_zabka',
    name: 'Żabka Zakopane-Podhale (Krupówki)',
    shortName: '🛒 Żabka Zakopane',
    rect: ZAKOPANE_ZABKA_RECT,
    doorSide: 'south',
    walkPoint: { x: 36945, y: 5165 },
    curbPoint: { x: 36945, y: 5185 },
    carParkSpot: { x: 36945, y: 5215, angle: 0 },
  },
  {
    id: 'torun_zabka',
    name: 'Żabka Stary Toruń (Starówka DK-15)',
    shortName: '🛒 Żabka Stary Toruń',
    rect: TORUN_ZABKA_RECT,
    doorSide: 'south',
    walkPoint: { x: 7445, y: 25715 },
    curbPoint: { x: 7445, y: 25728 },
    carParkSpot: { x: 7445, y: 25755, angle: 0 },
  },
  {
    id: 'katowice_zabka',
    name: 'Żabka Katowice-Południe (Centrum)',
    shortName: '🛒 Żabka Katowice',
    rect: KATOWICE_ZABKA_RECT,
    doorSide: 'south',
    walkPoint: { x: 34295, y: 25715 },
    curbPoint: { x: 34295, y: 25728 },
    carParkSpot: { x: 34295, y: 25755, angle: 0 },
  },
  {
    id: 'ustka_zabka',
    name: 'Żabka Ustka-Morska (Promenada Bałtycka)',
    shortName: '🛒 Żabka Ustka-Morska',
    rect: USTKA_ZABKA_RECT,
    doorSide: 'north',
    walkPoint: { x: 8295, y: 38625 },
    curbPoint: { x: 8295, y: 38610 },
    carParkSpot: { x: 8295, y: 38580, angle: 0 },
  },
  {
    id: 'gdansk_zabka',
    name: 'Żabka Gdańsk-Port (Nabrzeże)',
    shortName: '🛒 Żabka Gdańsk-Port',
    rect: GDANSK_ZABKA_RECT,
    doorSide: 'north',
    walkPoint: { x: 21055, y: 38625 },
    curbPoint: { x: 21055, y: 38610 },
    carParkSpot: { x: 21055, y: 38580, angle: 0 },
  },
  {
    id: 'hel_zabka',
    name: 'Żabka Hel-Bursztyn (Półwysep)',
    shortName: '🛒 Żabka Hel-Bursztyn',
    rect: HEL_ZABKA_RECT,
    doorSide: 'north',
    walkPoint: { x: 37295, y: 38625 },
    curbPoint: { x: 37295, y: 38610 },
    carParkSpot: { x: 37295, y: 38580, angle: 0 },
  },
];

// 12 High-Security 4K CCTV Cameras saturating Casino Royal & its VIP Night Parking
export const CASINO_CCTV_CAMERAS: CasinoCctvCameraSpec[] = [
  // Casino Royal Valet Bay (6 cameras)
  { id: 'cctv_c1', x: MC_DX + 2902, y: MC_DY + 964, baseAngle: 0.72, sweepArc: 0.45, range: 145, phase: 0.0 },
  { id: 'cctv_c2', x: MC_DX + 3030, y: MC_DY + 964, baseAngle: Math.PI / 2, sweepArc: 0.55, range: 155, phase: 1.1 },
  { id: 'cctv_c3', x: MC_DX + 3158, y: MC_DY + 964, baseAngle: Math.PI - 0.72, sweepArc: 0.45, range: 145, phase: 2.2 },
  { id: 'cctv_c4', x: MC_DX + 2894, y: MC_DY + 1036, baseAngle: -0.55, sweepArc: 0.42, range: 135, phase: 3.1 },
  { id: 'cctv_c5', x: MC_DX + 3166, y: MC_DY + 1036, baseAngle: -Math.PI + 0.55, sweepArc: 0.42, range: 135, phase: 4.3 },
  { id: 'cctv_c6', x: MC_DX + 3030, y: MC_DY + 712, baseAngle: -Math.PI / 2, sweepArc: 0.5, range: 120, phase: 5.0 },
  // Casino Royal VIP South Parking Lot #4 (6 cameras)
  { id: 'cctv_p1', x: MC_DX + 2442, y: MC_DY + 1250, baseAngle: 0.65, sweepArc: 0.48, range: 165, phase: 0.4 },
  { id: 'cctv_p2', x: MC_DX + 2656, y: MC_DY + 1248, baseAngle: Math.PI / 2, sweepArc: 0.6, range: 170, phase: 1.7 },
  { id: 'cctv_p3', x: MC_DX + 2870, y: MC_DY + 1250, baseAngle: Math.PI - 0.65, sweepArc: 0.48, range: 165, phase: 2.8 },
  { id: 'cctv_p4', x: MC_DX + 2442, y: MC_DY + 1376, baseAngle: -0.62, sweepArc: 0.46, range: 165, phase: 3.6 },
  { id: 'cctv_p5', x: MC_DX + 2656, y: MC_DY + 1378, baseAngle: -Math.PI / 2, sweepArc: 0.6, range: 170, phase: 4.7 },
  { id: 'cctv_p6', x: MC_DX + 2870, y: MC_DY + 1376, baseAngle: -Math.PI + 0.62, sweepArc: 0.46, range: 165, phase: 5.6 },
];

export function isCasinoNightVipWindow(currentTimeMinutes: number): boolean {
  const mins = ((Math.floor(currentTimeMinutes) % 1440) + 1440) % 1440;
  return mins >= 0 && mins < 180;
}

export function isPointInCasinoCctvZone(x: number, y: number): boolean {
  const inValet = x >= MC_DX + 2875 && x <= MC_DX + 3185 && y >= MC_DY + 950 && y <= MC_DY + 1058;
  const inVipBay = x >= MC_DX + 2425 && x <= MC_DX + 2890 && y >= MC_DY + 1230 && y <= MC_DY + 1396;
  return inValet || inVipBay;
}

// 8 Dark Back-Alleys & Side Alleys across the map where the player can hide from Police Patrols!
export const HIDING_ALLEYS: HidingAlleySpec[] = [
  {
    id: 'zabka_alley',
    name: 'Zaułek za Żabką (Cygan)',
    subtitle: 'Ciemny korytarz za sklepem — idealna kryjówka przed patrolem',
    rect: CYGAN_ALLEY_RECT,
    entryPoint: { x: CYGAN_ALLEY_PASSAGE_X, y: MC_DY + 80 },
    hasDumpster: true,
  },
  {
    id: 'park_back_alley',
    name: 'Zaułek za Parkiem Miejskim',
    subtitle: 'Gęste krzewy i mur na tyłach parku — z dala od radiowozów',
    rect: sRect(2930, 16, 410, 36),
    entryPoint: { x: MC_DX + 3138, y: MC_DY + 34 },
  },
  {
    id: 'hospital_alley',
    name: 'Boczna Uliczka za Szpitalem',
    subtitle: 'Cichy zaułek techniczny między Szpitalem a Komendą',
    rect: sRect(4942, 58, 56, 246),
    entryPoint: { x: MC_DX + 4970, y: MC_DY + 292 },
    hasDumpster: true,
    isSideStreet: true,
  },
  {
    id: 'port_dock_alley',
    name: 'Zaułek Kontenerowy (Port / Dziupla)',
    subtitle: 'Ciemne przejście za kontenerami portowymi',
    rect: sRect(3180, 962, 256, 42),
    entryPoint: { x: MC_DX + 3308, y: MC_DY + 984 },
    hasDumpster: true,
  },
  {
    id: 'pizzeria_alley',
    name: 'Ciemny Zaułek przy Pizzerii „Bella Napoli”',
    subtitle: 'Wąska boczna uliczka między pizzerią a restauracją VIP',
    rect: sRect(4852, 714, 74, 248),
    entryPoint: { x: MC_DX + 4888, y: MC_DY + 710 },
    hasDumpster: true,
    isSideStreet: true,
  },
  {
    id: 'old_block_alley',
    name: 'Zaułek za Starym Blokowiskiem',
    subtitle: 'Ciemne podwórko ze śmietnikami za brudnym blokiem z wielkiej płyty',
    rect: sRect(100, 1478, 372, 130),
    entryPoint: { x: MC_DX + 270, y: MC_DY + 1542 },
    hasDumpster: true,
  },
  {
    id: 'between_blocks_alley',
    name: 'Przejście między Bistro a Blokiem Słonecznym',
    subtitle: 'Wąski zaułek z graffiti — dobry skrót i schowek',
    rect: sRect(1842, 1258, 70, 230),
    entryPoint: { x: MC_DX + 1876, y: MC_DY + 1250 },
    hasDumpster: true,
    isSideStreet: true,
  },
  {
    id: 'villas_alley',
    name: 'Ślepy Zaułek między Willami',
    subtitle: 'Cienista alejka żywopłotów między rezydencjami',
    rect: sRect(2746, 1900, 102, 255),
    entryPoint: { x: MC_DX + 2796, y: MC_DY + 1882 },
    isSideStreet: true,
  },
];

export function getActiveHidingAlley(x: number, y: number): HidingAlleySpec | null {
  for (const alley of HIDING_ALLEYS) {
    const r = alley.rect;
    if (x >= r.x - 4 && x <= r.x + r.w + 4 && y >= r.y - 4 && y <= r.y + r.h + 4) {
      return alley;
    }
  }
  return null;
}

export function isPointInAnyHidingAlley(x: number, y: number): boolean {
  return getActiveHidingAlley(x, y) !== null;
}

export const CITY_ROAD_RECTS: Rect[] = [
  // Main City Heartland Avenues & Cross Streets
  { x: MC_DX + 8, y: STREET_Y_TOP, w: S7_X_LEFT - (MC_DX + 8) + 60, h: STREET_Y_BOTTOM - STREET_Y_TOP },
  { x: MC_DX + 8, y: SOUTH_BLVD_Y_TOP, w: S7_X_LEFT - (MC_DX + 8) + 60, h: SOUTH_BLVD_Y_BOTTOM - SOUTH_BLVD_Y_TOP },
  { x: MC_DX + 8, y: FAR_SOUTH_Y_TOP, w: S7_X_LEFT - (MC_DX + 8) + 60, h: FAR_SOUTH_Y_BOTTOM - FAR_SOUTH_Y_TOP },
  WEST_RING_RECT,
  CROSS_STREET_1_RECT,
  CROSS_STREET_2_RECT,
  CROSS_STREET_3_RECT,
  WEST_SIDE_STREET_RECT,
  EAST_SIDE_STREET_RECT,
  S5_RECT,
  { x: S7_X_LEFT, y: S7_Y_TOP, w: S7_X_RIGHT - S7_X_LEFT, h: S7_Y_BOTTOM - S7_Y_TOP },
  { x: S8_X_LEFT, y: S8_Y_TOP, w: S8_X_RIGHT - S8_X_LEFT, h: S8_Y_BOTTOM - S8_Y_TOP },
  S8_WEST_VERT_RECT,
  S8_WEST_HORIZ_RECT,
  S8_WEST_APPROACH_RECT,
  S8_EAST_TO_CITY_RECT,
  S8_EAST_NORTH_SPUR_RECT,
  // Full 200 km Autostrada A2 (NIEMCY x=-11600..68000), Border Straight (68000..87400)
  { x: A2_X_LEFT, y: A2_Y_TOP, w: A2_X_RIGHT - A2_X_LEFT, h: A2_Y_BOTTOM - A2_Y_TOP },
  BORDER_HIGHWAY_RECT,
  BORDER_PLAZA_RECT,
  BORDER_INSPECTION_BAY_RECT,
  BORDER_SOUTH_PARKING_RECT,
  BORDER_DROPOFF_PAD_RECT,
  BORDER_TURNAROUND_RECT,
  // NEW yellow northern link road DW-544 + Expanded Germany & Slovakia road networks
  ...NEW_NORTH_LINK_RECTS,
  ...GERMANY_ROAD_RECTS,
  ...SLOVAKIA_ROAD_RECTS,
  // Free Expressways S11 & S17
  S11_RECT,
  S17_RECT,
  // National & Regional North-South Corridors
  DK11_WEST_RECT,
  DW305_MID_RECT,
  DK58_EAST_RECT,
  WIES_ZIELONA_ROAD_RECT,
  DK92_RECT,
  DK50_RECT,
  // Southern Mountain & Foothill East-West Corridors
  DK28_MOUNTAIN_PASS_RECT,
  DW721_FOOTHILLS_RECT,
  // Midland East-West Corridors & City Grids (Stary Toruń, Katowice-Południe)
  DK15_MIDLAND_RECT,
  DW400_SOUTH_MID_RECT,
  TORUN_SOUTH_BLVD_RECT,
  TORUN_EAST_RING_RECT,
  TORUN_MARKET_AVE_RECT,
  TORUN_NORTH_LOOP_RECT,
  KATOWICE_WEST_RING_RECT,
  KATOWICE_SOUTH_BLVD_RECT,
  KATOWICE_EAST_AVE_RECT,
  KATOWICE_NORTH_AVE_RECT,
  // Heartland Villages & Industrial Zone
  VILLAGE_STREET_RECT,
  VILLAGE_FEEDER_RECT,
  RURAL_NORTH_LINK_RECT,
  VILLAGE_DIRT_ROAD_RECT,
  VILLAGE_DIRT_CONNECTOR_RECT,
  VILLAGE2_STREET_RECT,
  VILLAGE2_FEEDER_RECT,
  VILLAGE3_STREET_RECT,
  INDUSTRIAL_AVE_RECT,
  // Nowe Miasto „Bursztynowe”
  EAST_CITY_MAIN_AVE_RECT,
  EAST_CITY_BLVD_RECT,
  EAST_CITY_SOUTH_AVE_RECT,
  EAST_CITY_WEST_RING_RECT,
  EAST_CITY_ARTERIAL_1_RECT,
  EAST_CITY_ARTERIAL_2_RECT,
  EAST_CITY_ARTERIAL_3_RECT,
  // Rural Farm & Forest Dirt Tracks
  PODGORZYN_FARM_DIRT_RECT,
  ZLOTOPOLICE_DIRT_LANE_RECT,
  ZLOTOPOLICE_DIRT_BRANCH_RECT,
  SOSNOWA_FOREST_DIRT_RECT,
  SOSNOWA_FOREST_SPUR_RECT,
  // South Baltic Coast Highway DW-214, Seaside Promenade DW-216 & Coastal Connectors
  COAST_DW214_RECT,
  COAST_PROMENADE_DW216_RECT,
  COAST_LOOP_USTKA_W_RECT,
  COAST_LOOP_USTKA_E_RECT,
  COAST_LOOP_GDANSK_W_RECT,
  COAST_LOOP_GDANSK_E_RECT,
  COAST_LOOP_HEL_E_RECT,
  PRISON_ACCESS_ROAD_RECT,
  CAR_MEET_ACCESS_ROAD_RECT,
  CAR_MEET_PARKING_RECT,
  RACE_TRACK_ACCESS_ROAD_RECT,
  ...RAILWAY_STATIONS.map((s) => s.accessRoadRect),
];

export const CITY_ROAD_GRID = new SpatialRectGrid(CITY_ROAD_RECTS, 600);

function distancePointToRect(x: number, y: number, r: Rect): number {
  const dx = x < r.x ? r.x - x : x > r.x + r.w ? x - (r.x + r.w) : 0;
  const dy = y < r.y ? r.y - y : y > r.y + r.h ? y - (r.y + r.h) : 0;
  return Math.hypot(dx, dy);
}

export function isPointOnBridge(x: number, y: number, pad = 0): boolean {
  for (const br of WORLD_BRIDGES) {
    if (
      x >= br.rect.x - pad &&
      x <= br.rect.x + br.rect.w + pad &&
      y >= br.rect.y - pad &&
      y <= br.rect.y + br.rect.h + pad
    ) {
      return true;
    }
  }
  return false;
}

export function isPointInBlockedWater(x: number, y: number, margin = 0, allowPierForPedestrian = false): boolean {
  if (y <= SEA_WATER_Y_BOTTOM + margin) {
    if (
      allowPierForPedestrian &&
      x >= USTKA_PIER_RECT.x &&
      x <= USTKA_PIER_RECT.x + USTKA_PIER_RECT.w &&
      y >= USTKA_PIER_RECT.y &&
      y <= USTKA_PIER_RECT.y + USTKA_PIER_RECT.h
    ) {
      return false;
    }
    return true;
  }
  for (const rv of WORLD_RIVERS) {
    if (y >= rv.rect.y - margin && y <= rv.rect.y + rv.rect.h + margin) {
      if (isPointOnBridge(x, y, 4)) return false;
      return true;
    }
  }
  return false;
}

export function getDistanceToNearestRoad(x: number, y: number): number {
  let minDist = Infinity;
  const nearby = CITY_ROAD_GRID.query(x, y, 600);
  const pool = nearby.length > 0 ? nearby : CITY_ROAD_RECTS;
  for (const r of pool) {
    const d = distancePointToRect(x, y, r);
    if (d < minDist) minDist = d;
  }
  for (const jn of FORMER_ROUNDABOUT_JUNCTIONS) {
    const dCenter = Math.hypot(x - jn.x, y - jn.y);
    const dApron = dCenter <= jn.outerRadius ? 0 : dCenter - jn.outerRadius;
    if (dApron < minDist) minDist = dApron;
  }
  for (const rbt of WORLD_ROUNDABOUTS) {
    const dCenter = Math.hypot(x - rbt.x, y - rbt.y);
    const dApron = dCenter <= rbt.outerRadius ? 0 : dCenter - rbt.outerRadius;
    if (dApron < minDist) minDist = dApron;
  }
  return minDist;
}

export function isPointNearPoliceStation(x: number, y: number): boolean {
  return (
    x >= POLICE_STATION_RECT.x - 45 &&
    x <= POLICE_STATION_RECT.x + POLICE_STATION_RECT.w + 45 &&
    y >= POLICE_STATION_RECT.y - 35 &&
    y <= POLICE_STATION_RECT.y + POLICE_STATION_RECT.h + 40
  );
}

export function isPointFarFromRoad(x: number, y: number, minDistancePx = 125): boolean {
  if (isPointNearPoliceStation(x, y)) return false;
  return getDistanceToNearestRoad(x, y) >= minDistancePx;
}

export const DIRT_TRACK_RECTS: Rect[] = [
  VILLAGE_DIRT_ROAD_RECT,
  VILLAGE_DIRT_CONNECTOR_RECT,
  PODGORZYN_FARM_DIRT_RECT,
  ZLOTOPOLICE_DIRT_LANE_RECT,
  ZLOTOPOLICE_DIRT_BRANCH_RECT,
  SOSNOWA_FOREST_DIRT_RECT,
  SOSNOWA_FOREST_SPUR_RECT,
];

export function isPointOnDirtTrack(x: number, y: number): boolean {
  for (const dr of DIRT_TRACK_RECTS) {
    if (x >= dr.x - 16 && x <= dr.x + dr.w + 16 && y >= dr.y - 16 && y <= dr.y + dr.h + 16) {
      return true;
    }
  }
  return false;
}

export const ALL_GAS_STATION_RECTS: Rect[] = [
  GAS_STATION_RECT,
  GAS_STATION_SOUTH_RECT,
  GAS_STATION_VILLAGE_RECT,
  GAS_STATION_EAST_CITY_RECT,
  GAS_STATION_COAST_RECT,
  GAS_STATION_MOUNTAIN_RECT,
  ZAKOPANE_GAS_RECT,
  GAS_STATION_TORUN_RECT,
  GAS_STATION_KATOWICE_RECT,
  GAS_STATION_GDANSK_RECT,
  HIGHWAY_MOP_RECT,
  HIGHWAY_MOP_EAST_RECT,
];

const ALL_FORECOURT_RECTS: Rect[] = [
  ...ALL_GAS_STATION_RECTS,
  WORKSHOP_GRYFOW_RECT,
  WORKSHOP_ZAKOPANE_RECT,
  WORKSHOP_TORUN_RECT,
  WORKSHOP_SOSNOWA_RECT,
  WORKSHOP_KATOWICE_RECT,
  WORKSHOP_USTKA_RECT,
  WORKSHOP_GDANSK_RECT,
];

const ACOUSTIC_GARAGE_RECTS: Rect[] = [
  ...ALL_FORECOURT_RECTS,
  AUTO_CENTRUM_RECT,
  CHOP_SHOP_DOCK_RECT,
];

export function isPointInAnyTunnel(x: number, y: number): boolean {
  return isPointInCityTunnel(x, y) || isPointInMountainTunnel(x, y);
}

export function isPointInGarageOrServiceBay(x: number, y: number): boolean {
  // Parents' home garage bay
  if (x >= MC_DX + 490 && x <= MC_DX + 645 && y >= MC_DY + 175 && y <= MC_DY + 310) {
    return true;
  }
  for (const r of ACOUSTIC_GARAGE_RECTS) {
    if (distancePointToRect(x, y, r) <= 45) return true;
  }
  return false;
}

let DYNAMIC_CUSTOM_PROPERTY_LOTS: Rect[] = [];

export function syncCustomPropertyLotsToWorld(lots: Rect[]): void {
  DYNAMIC_CUSTOM_PROPERTY_LOTS = lots;
}

export function isPointOnDrivableRoadOrLot(x: number, y: number, shoulderAllowancePx = 24): boolean {
  if (isPointInBlockedWater(x, y, 2, false)) return false;

  for (const rbt of WORLD_ROUNDABOUTS) {
    const d = Math.hypot(x - rbt.x, y - rbt.y);
    if (d < Math.max(8, rbt.islandRadius - 4)) return false;
    if (d <= rbt.outerRadius + shoulderAllowancePx) return true;
  }

  const nearbyRoads = CITY_ROAD_GRID.query(x, y, shoulderAllowancePx + 24);
  for (const r of nearbyRoads) {
    if (distancePointToRect(x, y, r) <= shoulderAllowancePx) return true;
  }
  if (isPointOnBridge(x, y, 8)) return true;

  for (const jn of FORMER_ROUNDABOUT_JUNCTIONS) {
    const d = Math.hypot(x - jn.x, y - jn.y);
    if (d <= jn.outerRadius + shoulderAllowancePx) return true;
  }
  for (const layby of WORLD_ROADSIDE_LAYBYS) {
    if (distancePointToRect(x, y, layby) <= 14) return true;
  }
  for (let i = 0; i < FOREST_REST_AREAS.length; i++) {
    const fra = FOREST_REST_AREAS[i];
    if (distancePointToRect(x, y, fra.bayRect) <= 14 || distancePointToRect(x, y, fra.accessRect) <= 12) {
      return true;
    }
  }
  for (const bay of WORLD_PARKING_BAYS) {
    if (
      x >= bay.x - 34 &&
      x <= bay.x + bay.w + 34 &&
      y >= bay.y - 34 &&
      y <= bay.y + bay.h + 62
    ) {
      return true;
    }
  }
  // Parents' Home driveway, all 26 residential building driveways, & Casino valet bay
  if (x >= MC_DX + 490 && x <= MC_DX + 645 && y >= MC_DY + 175 && y <= MC_DY + 398) return true;
  for (const res of CITY_RESIDENTIAL_BUILDINGS) {
    const apronTop = res.doorSide === 'south' ? res.rect.y + res.rect.h - 8 : res.rect.y - 95;
    const apronBottom = res.doorSide === 'south' ? res.rect.y + res.rect.h + 95 : res.rect.y + 8;
    if (
      Math.hypot(x - res.carParkSpot.x, y - res.carParkSpot.y) <= 98 ||
      (x >= res.doorX - 95 && x <= res.doorX + 95 && y >= apronTop && y <= apronBottom)
    ) {
      return true;
    }
  }
  if (
    x >= CASINO_VALET_PARKING_RECT.x - 28 &&
    x <= CASINO_VALET_PARKING_RECT.x + CASINO_VALET_PARKING_RECT.w + 28 &&
    y >= CASINO_VALET_PARKING_RECT.y - 28 &&
    y <= CASINO_VALET_PARKING_RECT.y + CASINO_VALET_PARKING_RECT.h + 42
  ) {
    return true;
  }
  for (const forecourt of ALL_FORECOURT_RECTS) {
    if (
      x >= forecourt.x - 62 &&
      x <= forecourt.x + forecourt.w + 62 &&
      y >= forecourt.y - 90 &&
      y <= forecourt.y + forecourt.h + 125
    ) {
      return true;
    }
  }
  // School Campus large parking lot & entrance courtyard apron
  if (x >= MC_DX + 5460 && x <= MC_DX + 6440 && y >= MC_DY + 1824 && y <= MC_DY + 2148) return true;
  // Centrum Auto A2 parking & service bays
  if (x >= MC_DX + 13880 && x <= MC_DX + 15000 && y >= MC_DY + 3240 && y <= MC_DY + 3435) return true;
  // InPost Centrum Logistyczne loading yard & apron outside eastern city border (S8)
  if (
    x >= INPOST_YARD_RECT.x - 24 &&
    x <= INPOST_YARD_RECT.x + INPOST_YARD_RECT.w + 24 &&
    y >= INPOST_YARD_RECT.y - 8 &&
    y <= INPOST_YARD_RECT.y + INPOST_YARD_RECT.h + 24
  ) {
    return true;
  }
  if (isPointInCarMeetLot(x, y, 16)) {
    return true;
  }
  if (isPointOnRaceTrackDrivableSurface(x, y, shoulderAllowancePx)) {
    return true;
  }
  // MORD Centrum Nowego Miasta Bursztynowego: customer/exam parking + giant maneuvering yard
  if (
    (x >= MORD_PARKING_RECT.x - 16 &&
      x <= MORD_PARKING_RECT.x + MORD_PARKING_RECT.w + 16 &&
      y >= MORD_PARKING_RECT.y - 16 &&
      y <= MORD_PARKING_RECT.y + MORD_PARKING_RECT.h + 10) ||
    (x >= MORD_YARD_ENTRY_RECT.x - 16 &&
      x <= MORD_YARD_ENTRY_RECT.x + MORD_YARD_ENTRY_RECT.w + 16 &&
      y >= MORD_YARD_ENTRY_RECT.y - 16 &&
      y <= MORD_YARD_ENTRY_RECT.y + MORD_YARD_ENTRY_RECT.h + 16) ||
    (x >= MORD_YARD_RECT.x &&
      x <= MORD_YARD_RECT.x + MORD_YARD_RECT.w &&
      y >= MORD_YARD_RECT.y &&
      y <= MORD_YARD_RECT.y + MORD_YARD_RECT.h)
  ) {
    return true;
  }
  // Salon Stacjonarny MOTO CENTER customer parking apron along Strefa Przemysłowa
  if (x >= MC_DX + 3670 && x <= MC_DX + 4250 && y >= MC_DY + 2564 && y <= MC_DY + 2638) {
    return true;
  }
  // Dealership & commercial customer park aprons along main avenues
  if (
    x >= MC_DX + 350 &&
    x <= MC_DX + 6380 &&
    ((y >= MC_DY + 322 && y <= MC_DY + 392) || (y >= MC_DY + 562 && y <= MC_DY + 678))
  ) {
    return true;
  }
  if (
    x >= MC_DX + 500 &&
    x <= MC_DX + 6440 &&
    ((y >= MC_DY + 975 && y <= MC_DY + 1040) || (y >= MC_DY + 1175 && y <= MC_DY + 1265))
  ) {
    return true;
  }
  if (
    x >= MC_DX + 500 &&
    x <= MC_DX + 6440 &&
    ((y >= MC_DY + 1625 && y <= MC_DY + 1685) || (y >= MC_DY + 1820 && y <= MC_DY + 1895))
  ) {
    return true;
  }
  if (
    x >= EAST_CITY_WEST_X &&
    x <= EAST_CITY_EAST_X &&
    ((y >= MC_DY + 322 && y <= MC_DY + 392) || (y >= MC_DY + 562 && y <= MC_DY + 678))
  ) {
    return true;
  }
  // Regional town & village roadside service aprons (Gryfów, Podgórzyn, Zakopane, Toruń, Złotopolice, Katowice, Sosnowa, Coast)
  if (x >= 2950 && x <= 39000 && y >= 5100 && y <= 5210) return true;
  if (x >= 7200 && x <= 38000 && y >= 25660 && y <= 25750) return true;
  if (x >= 26800 && x <= 29200 && y >= 31660 && y <= 31750) return true;
  if (x >= 5400 && x <= 42600 && ((y >= 38590 && y <= 38850) || (y >= 39180 && y <= 39550))) return true;
  if (x >= 7300 && x <= 38200 && y >= 2220 && y <= 2310) return true;
  // Isolated farmyards connected to dirt tracks
  if (x >= 20360 && x <= 20880 && y >= 3660 && y <= 3980) return true;
  if (x >= 18820 && x <= 19240 && y >= 27420 && y <= 27740) return true;
  if (x >= 29620 && x <= 30040 && y >= 29780 && y <= 30060) return true;
  // Zakład Karny i Areszt Śledczy „Czarny Bór” gatehouse forecourt & access road apron
  if (x >= 39460 && x <= 39940 && y >= 30650 && y <= 31800) return true;
  // Railway station forecourts & drop-off zones
  for (const st of RAILWAY_STATIONS) {
    const ar = st.accessRoadRect;
    if (x >= ar.x - 100 && x <= ar.x + ar.w + 100 && y >= ar.y - 30 && y <= ar.y + ar.h + 30) {
      return true;
    }
  }
  for (const lot of AUTO_LOTS) {
    const r = lot.rect;
    if (
      x >= r.x - 16 &&
      x <= r.x + r.w + 16 &&
      y >= r.y - 68 &&
      y <= r.y + r.h + 68
    ) {
      return true;
    }
  }
  for (const lot of DYNAMIC_CUSTOM_PROPERTY_LOTS) {
    if (
      x >= lot.x - 18 &&
      x <= lot.x + lot.w + 18 &&
      y >= lot.y - 18 &&
      y <= lot.y + lot.h + 18
    ) {
      return true;
    }
  }
  return false;
}

export function isPointOnPavedSurface(x: number, y: number): boolean {
  if (isPointOnDirtTrack(x, y)) return false;
  return isPointOnDrivableRoadOrLot(x, y, 16);
}

export const ROAD_BARRIER_CROSSING_SPEED_MULT = 0.34;

const A2_BARRIER_SEGMENTS: ReadonlyArray<readonly [number, number]> = [
  [120, 11060],
  [11340, 15600],
  [16000, 22060],
  [22340, MC_DX - 40],
  [92 + MC_DX, 4432 + MC_DX],
  [4544 + MC_DX, 6456 + MC_DX],
  [6744 + MC_DX, 11696 + MC_DX],
  [11824 + MC_DX, 12820 + MC_DX],
  [13180 + MC_DX, 16096 + MC_DX],
  [16224 + MC_DX, 20096 + MC_DX],
  [20224 + MC_DX, 23196 + MC_DX],
  [23324 + MC_DX, 25476 + MC_DX],
  [25604 + MC_DX, 56000],
  [56400, 63060],
  [63340, MAIN_REGION_X_MAX - 80],
];

const S8_BARRIER_SEGMENTS: ReadonlyArray<readonly [number, number]> = [
  [S8_X_LEFT + 10, 9296 + MC_DX],
  [9412 + MC_DX, 11696 + MC_DX],
  [11824 + MC_DX, 12800 + MC_DX],
  [13200 + MC_DX, 14446 + MC_DX],
  [14562 + MC_DX, 16096 + MC_DX],
  [16224 + MC_DX, S8_X_RIGHT - 60],
];

const S7_MEDIAN_BARRIER_Y_SEGMENTS: ReadonlyArray<readonly [number, number]> = [
  [568 + MC_DY, 996 + MC_DY],
  [1244 + MC_DY, 1676 + MC_DY],
  [1828 + MC_DY, 3416 + MC_DY],
];

function isInAnyInterval(v: number, segs: ReadonlyArray<readonly [number, number]>, pad = 0): boolean {
  for (let i = 0; i < segs.length; i++) {
    if (v >= segs[i][0] - pad && v <= segs[i][1] + pad) return true;
  }
  return false;
}

/**
 * Returns true when a pedestrian at (x, y) is stepping over/climbing across
 * a physical road barrier (steel W-beam guardrail, divided median barrier, or
 * highway acoustic barrier). Openings at intersections, roundabouts, MOPs,
 * and toll plazas return false.
 */
export function isPointCrossingRoadBarrier(x: number, y: number, padPx = 10): boolean {
  // Never penalize inside operational roundabout circulatory/approach zones
  for (let i = 0; i < WORLD_ROUNDABOUTS.length; i++) {
    const rbt = WORLD_ROUNDABOUTS[i];
    if (Math.hypot(x - rbt.x, y - rbt.y) <= rbt.outerRadius + 24) return false;
  }

  // 1. Autostrada A2 central divided median + outer guardrails (+ western DE extension median)
  const inA2MedianX =
    isInAnyInterval(x, A2_BARRIER_SEGMENTS, 4) ||
    (x >= A2_WEST_EXT_RECT.x + 40 && x <= MAIN_REGION_X_MIN - 40);
  if (inA2MedianX && y >= A2_Y_TOP + 140 - padPx && y <= A2_Y_TOP + 180 + padPx) {
    return true;
  }
  const isInsideForestRestAccess = (px: number, py: number): boolean => {
    for (let i = 0; i < FOREST_REST_AREAS.length; i++) {
      const a = FOREST_REST_AREAS[i].accessRect;
      if (px >= a.x - 10 && px <= a.x + a.w + 10 && py >= a.y - 10 && py <= a.y + a.h + 10) {
        return true;
      }
    }
    return false;
  };
  const inRestAccess = isInsideForestRestAccess(x, y);

  if (isInAnyInterval(x, A2_BARRIER_SEGMENTS, 2)) {
    const inNorthServiceOpening =
      inRestAccess ||
      (x >= HIGHWAY_MOP_RECT.x - 95 && x <= HIGHWAY_MOP_RECT.x + HIGHWAY_MOP_RECT.w + 95) ||
      (x >= HIGHWAY_MOP_EAST_RECT.x - 95 && x <= HIGHWAY_MOP_EAST_RECT.x + HIGHWAY_MOP_EAST_RECT.w + 95) ||
      (x >= AUTO_CENTRUM_RECT.x - 90 && x <= AUTO_CENTRUM_RECT.x + AUTO_CENTRUM_RECT.w + 90) ||
      (x >= A2_TOLL_RECT.x - 40 && x <= A2_TOLL_RECT.x + A2_TOLL_RECT.w + 40) ||
      (x >= A2_TOLL_EAST_RECT.x - 40 && x <= A2_TOLL_EAST_RECT.x + A2_TOLL_EAST_RECT.w + 40);
    if (!inNorthServiceOpening && y >= A2_Y_TOP - 10 - padPx && y <= A2_Y_TOP + 2 + padPx) {
      return true;
    }
    const inTollCutout =
      inRestAccess ||
      (x >= A2_TOLL_RECT.x - 40 && x <= A2_TOLL_RECT.x + A2_TOLL_RECT.w + 40) ||
      (x >= A2_TOLL_EAST_RECT.x - 40 && x <= A2_TOLL_EAST_RECT.x + A2_TOLL_EAST_RECT.w + 40);
    if (!inTollCutout && y >= A2_Y_BOTTOM - 2 - padPx && y <= A2_Y_BOTTOM + 10 + padPx) {
      return true;
    }
  }

  // 2. Expressway S8 central median + outer steel guardrails / acoustic noise barriers
  if (isInAnyInterval(x, S8_BARRIER_SEGMENTS, 4)) {
    if (y >= S8_Y_TOP + 104 - padPx && y <= S8_Y_TOP + 136 + padPx) {
      return true;
    }
    const inS8NorthAccess =
      inRestAccess ||
      (x >= CAR_MEET_ACCESS_ROAD_RECT.x - 24 && x <= CAR_MEET_ACCESS_ROAD_RECT.x + CAR_MEET_ACCESS_ROAD_RECT.w + 24) ||
      (x >= INPOST_YARD_RECT.x - 24 && x <= INPOST_YARD_RECT.x + INPOST_YARD_RECT.w + 24);
    if (!inS8NorthAccess && y >= S8_Y_TOP - 18 - padPx && y <= S8_Y_TOP + 2 + padPx) {
      return true;
    }
    if (!inRestAccess && y >= S8_Y_BOTTOM - 2 - padPx && y <= S8_Y_BOTTOM + 18 + padPx) {
      return true;
    }
  }

  // 3. Expressway S7 central steel W-beam median inside city
  if (
    x >= S7_X_LEFT + 124 - padPx &&
    x <= S7_X_LEFT + 156 + padPx &&
    isInAnyInterval(y, S7_MEDIAN_BARRIER_Y_SEGMENTS, 4)
  ) {
    return true;
  }

  // Exclude horizontal corridor crossings when evaluating vertical N-S highway guardrails
  const nearEwCorridorOpening =
    (y >= A2_Y_TOP - 36 && y <= A2_Y_BOTTOM + 36) ||
    (y >= A4_Y_TOP - 36 && y <= A4_Y_BOTTOM + 36) ||
    (y >= S8_Y_TOP - 36 && y <= S8_Y_BOTTOM + 36) ||
    (y >= VILLAGE_STREET_RECT.y - 30 && y <= VILLAGE_STREET_RECT.y + VILLAGE_STREET_RECT.h + 30) ||
    (y >= DK15_MIDLAND_RECT.y - 36 && y <= DK15_MIDLAND_RECT.y + DK15_MIDLAND_RECT.h + 36) ||
    (y >= DW400_SOUTH_MID_RECT.y - 36 && y <= DW400_SOUTH_MID_RECT.y + DW400_SOUTH_MID_RECT.h + 36) ||
    (y >= DW721_FOOTHILLS_RECT.y - 36 && y <= DW721_FOOTHILLS_RECT.y + DW721_FOOTHILLS_RECT.h + 36) ||
    (y >= DK28_MOUNTAIN_PASS_RECT.y - 36 && y <= DK28_MOUNTAIN_PASS_RECT.y + DK28_MOUNTAIN_PASS_RECT.h + 36) ||
    (y >= COAST_DW214_RECT.y - 36 && y <= COAST_DW214_RECT.y + COAST_DW214_RECT.h + 36) ||
    (y >= COAST_PROMENADE_DW216_RECT.y - 36 && y <= COAST_PROMENADE_DW216_RECT.y + COAST_PROMENADE_DW216_RECT.h + 36) ||
    (y >= SK_D1_Y_TOP - 36 && y <= SK_D1_Y_BOTTOM + 36);

  if (!nearEwCorridorOpening) {
    // 4. Expressways S11 & S17 central double guardrails + outer guardrails
    for (const ns of [S11_RECT, S17_RECT]) {
      if (y >= ns.y + 40 && y <= ns.y + ns.h - 40) {
        const midX = ns.x + ns.w / 2;
        if (
          (x >= midX - 10 - padPx && x <= midX + 10 + padPx) ||
          (!inRestAccess && x >= ns.x - 8 - padPx && x <= ns.x + 2 + padPx) ||
          (!inRestAccess && x >= ns.x + ns.w - 2 - padPx && x <= ns.x + ns.w + 8 + padPx)
        ) {
          return true;
        }
      }
    }

    // 5. National & mountain highway outer steel guardrails (S5, DK92, DK50, DK47, DW960, mountain mid)
    for (const r of [
      S5_RECT,
      DK92_RECT,
      DK50_RECT,
      DK47_MOUNTAIN_WEST_RECT,
      DW960_MOUNTAIN_EAST_RECT,
      MOUNTAIN_SWITCHBACK_MID_RECT,
    ]) {
      if (y >= r.y + 40 && y <= r.y + r.h - 40) {
        if (
          !inRestAccess &&
          ((x >= r.x - 8 - padPx && x <= r.x + 2 + padPx) ||
            (x >= r.x + r.w - 2 - padPx && x <= r.x + r.w + 8 + padPx))
        ) {
          return true;
        }
      }
    }
  }

  // 6. Slovakia Border Highway D1/E30 central median barrier (open at plaza & turnaround)
  const bh = BORDER_HIGHWAY_RECT;
  if (
    y >= bh.y + 140 - padPx &&
    y <= bh.y + 180 + padPx &&
    ((x >= bh.x && x <= BORDER_PLAZA_RECT.x - 40) ||
      (x >= BORDER_PLAZA_RECT.x + BORDER_PLAZA_RECT.w + 40 && x <= BORDER_TURNAROUND_RECT.x - 40))
  ) {
    return true;
  }

  return false;
}

export function getPedestrianRoadBarrierSpeedMultiplier(x: number, y: number): number {
  return isPointCrossingRoadBarrier(x, y) ? ROAD_BARRIER_CROSSING_SPEED_MULT : 1;
}

export interface RoadSnapResult {
  label: string;
  walkPoint: Vec2;
  curbPoint: Vec2;
  carParkSpot: Vec2 & { angle: number };
}

export function snapPointToNearestRoad(worldX: number, worldY: number): RoadSnapResult {
  type Candidate = {
    dist: number;
    label: string;
    walkPoint: Vec2;
    curbPoint: Vec2;
    carParkSpot: Vec2 & { angle: number };
  };
  const candidates: Candidate[] = [];

  const addHorizontal = (
    label: string,
    xMin: number,
    xMax: number,
    yTop: number,
    yBottom: number,
    wbLaneY: number,
    ebLaneY: number
  ) => {
    const cx = clamp(worldX, xMin + 40, xMax - 40);
    const midY = (yTop + yBottom) / 2;
    const isNorth = worldY < midY;
    const roadY = isNorth ? wbLaneY : ebLaneY;
    const walkY = isNorth ? yTop - 26 : yBottom + 26;
    const dist = Math.hypot(worldX - cx, worldY - clamp(worldY, yTop, yBottom));
    candidates.push({
      dist,
      label,
      walkPoint: { x: cx, y: walkY },
      curbPoint: { x: cx, y: roadY },
      carParkSpot: { x: cx, y: roadY, angle: isNorth ? Math.PI : 0 },
    });
  };

  const addVertical = (
    label: string,
    xLeft: number,
    xRight: number,
    yMin: number,
    yMax: number,
    sbLaneX: number,
    nbLaneX: number
  ) => {
    const cy = clamp(worldY, yMin + 40, yMax - 40);
    const midX = (xLeft + xRight) / 2;
    const isWest = worldX < midX;
    const roadX = isWest ? sbLaneX : nbLaneX;
    const walkX = isWest ? xLeft - 24 : xRight + 24;
    const dist = Math.hypot(worldX - clamp(worldX, xLeft, xRight), worldY - cy);
    candidates.push({
      dist,
      label,
      walkPoint: { x: walkX, y: cy },
      curbPoint: { x: roadX, y: cy },
      carParkSpot: { x: roadX, y: cy, angle: isWest ? Math.PI / 2 : -Math.PI / 2 },
    });
  };

  // Main City Avenues & Cross Streets
  addHorizontal('Aleja Główna (Wybrany punkt)', MC_DX + 40, S7_X_LEFT, STREET_Y_TOP, STREET_Y_BOTTOM, LANE_0_Y, LANE_1_Y);
  addHorizontal('Bulwar Południowy (Wybrany punkt)', MC_DX + 40, S7_X_LEFT, SOUTH_BLVD_Y_TOP, SOUTH_BLVD_Y_BOTTOM, SOUTH_LANE_0_Y, SOUTH_LANE_1_Y);
  addHorizontal('Aleja Parkowa & Willowa (Wybrany punkt)', MC_DX + 40, S7_X_LEFT, FAR_SOUTH_Y_TOP, FAR_SOUTH_Y_BOTTOM, FAR_SOUTH_LANE_0_Y, FAR_SOUTH_LANE_1_Y);
  addVertical('Obwodnica Zachodnia (Wybrany punkt)', WEST_RING_RECT.x, WEST_RING_RECT.x + WEST_RING_RECT.w, WEST_RING_RECT.y, WEST_RING_RECT.y + WEST_RING_RECT.h, WEST_RING_RECT.x + 20, WEST_RING_RECT.x + 54);
  addVertical('Przecznica Centrum (Wybrany punkt)', CROSS_STREET_1_RECT.x, CROSS_STREET_1_RECT.x + CROSS_STREET_1_RECT.w, CROSS_STREET_1_RECT.y, CROSS_STREET_1_RECT.y + CROSS_STREET_1_RECT.h, CROSS_STREET_1_RECT.x + 24, CROSS_STREET_1_RECT.x + 72);
  addVertical('Przecznica Marina (Wybrany punkt)', CROSS_STREET_2_RECT.x, CROSS_STREET_2_RECT.x + CROSS_STREET_2_RECT.w, CROSS_STREET_2_RECT.y, CROSS_STREET_2_RECT.y + CROSS_STREET_2_RECT.h, CROSS_STREET_2_RECT.x + 24, CROSS_STREET_2_RECT.x + 72);
  addVertical('Przecznica Wschodnia (Wybrany punkt)', CROSS_STREET_3_RECT.x, CROSS_STREET_3_RECT.x + CROSS_STREET_3_RECT.w, CROSS_STREET_3_RECT.y, CROSS_STREET_3_RECT.y + CROSS_STREET_3_RECT.h, CROSS_STREET_3_RECT.x + 24, CROSS_STREET_3_RECT.x + 72);
  addVertical('Ulica Zachodnia (Wybrany punkt)', WEST_SIDE_STREET_RECT.x, WEST_SIDE_STREET_RECT.x + WEST_SIDE_STREET_RECT.w, WEST_SIDE_STREET_RECT.y, WEST_SIDE_STREET_RECT.y + WEST_SIDE_STREET_RECT.h, WEST_SIDE_STREET_RECT.x + 20, WEST_SIDE_STREET_RECT.x + 54);
  addVertical('Ulica Wschodnia (Wybrany punkt)', EAST_SIDE_STREET_RECT.x, EAST_SIDE_STREET_RECT.x + EAST_SIDE_STREET_RECT.w, EAST_SIDE_STREET_RECT.y, EAST_SIDE_STREET_RECT.y + EAST_SIDE_STREET_RECT.h, EAST_SIDE_STREET_RECT.x + 20, EAST_SIDE_STREET_RECT.x + 52);

  // Expressways & Paid Highways (A2, S11, S17, S8, S5, DW-544)
  addVertical('Łącznik Ekspresowy S5 (Wybrany punkt)', S5_RECT.x, S5_RECT.x + S5_RECT.w, S5_RECT.y, S5_RECT.y + S5_RECT.h, S5_SB_LANE_X, S5_NB_LANE_X);
  addVertical('Warszawa · Trasa Wschodnia (Wybrany punkt)', S7_X_LEFT, S7_X_RIGHT, S7_Y_TOP, S7_Y_BOTTOM, S7_SB_LANE_0, S7_NB_LANE_0);
  addHorizontal('Droga Ekspresowa S8 (Wybrany punkt)', S8_X_LEFT, S8_X_RIGHT, S8_Y_TOP, S8_Y_BOTTOM, S8_WB_LANE_0, S8_EB_LANE_0);
  addHorizontal('Autostrada A2 · Niemcy (Berlin) ↔ Polska', A2_WEST_EXT_RECT.x, MAIN_REGION_X_MAX, A2_Y_TOP, A2_Y_BOTTOM, A2_WB_LANES[0], A2_EB_LANES[2]);
  addHorizontal('Diaľnica D1 / E30 · Słowacja (Bratysława)', BORDER_ROAD_START_X, BORDER_ROAD_END_X, SK_D1_Y_TOP, SK_D1_Y_BOTTOM, SK_D1_Y_TOP + 36, SK_D1_Y_BOTTOM - 36);
  addVertical('Droga Ekspresowa S11 (Wybrany punkt)', S11_X_LEFT, S11_X_RIGHT, 5400 + NORTH_DY, 38600, S11_SB_LANES[0], S11_NB_LANES[1]);
  addVertical('Droga Ekspresowa S17 (Wybrany punkt)', S17_X_LEFT, S17_X_RIGHT, 5400 + NORTH_DY, 38600, S17_SB_LANES[0], S17_NB_LANES[1]);
  for (const r of NEW_NORTH_LINK_RECTS) {
    if (r.w >= r.h) {
      addHorizontal('Droga Wojewódzka DW-544 (Wybrany punkt)', r.x, r.x + r.w, r.y, r.y + r.h, r.y + 44, r.y + 116);
    } else {
      addVertical('Droga Wojewódzka DW-544 (Wybrany punkt)', r.x, r.x + r.w, r.y, r.y + r.h, r.x + 44, r.x + 116);
    }
  }

  // Regional Corridors & Cities
  addVertical('Droga Krajowa DK-11 / DK-47 (Wybrany punkt)', DK11_WEST_RECT.x, DK11_WEST_RECT.x + DK11_WEST_RECT.w, DK11_WEST_RECT.y, DK11_WEST_RECT.y + DK11_WEST_RECT.h, DK11_WEST_RECT.x + 32, DK11_WEST_RECT.x + 88);
  addVertical('Droga Wojewódzka DW-305 (Wybrany punkt)', DW305_MID_RECT.x, DW305_MID_RECT.x + DW305_MID_RECT.w, DW305_MID_RECT.y, DW305_MID_RECT.y + DW305_MID_RECT.h, DW305_MID_RECT.x + 32, DW305_MID_RECT.x + 88);
  addVertical('Droga Krajowa DK-58 (Wybrany punkt)', DK58_EAST_RECT.x, DK58_EAST_RECT.x + DK58_EAST_RECT.w, DK58_EAST_RECT.y, DK58_EAST_RECT.y + DK58_EAST_RECT.h, DK58_EAST_RECT.x + 32, DK58_EAST_RECT.x + 88);
  addHorizontal('Trasa Górska DK-28 (Wybrany punkt)', DK28_MOUNTAIN_PASS_RECT.x, DK28_MOUNTAIN_PASS_RECT.x + DK28_MOUNTAIN_PASS_RECT.w, DK28_MOUNTAIN_PASS_RECT.y, DK28_MOUNTAIN_PASS_RECT.y + DK28_MOUNTAIN_PASS_RECT.h, 2332, 2388);
  addHorizontal('Trasa Podgórska DW-721 (Wybrany punkt)', DW721_FOOTHILLS_RECT.x, DW721_FOOTHILLS_RECT.x + DW721_FOOTHILLS_RECT.w, DW721_FOOTHILLS_RECT.y, DW721_FOOTHILLS_RECT.y + DW721_FOOTHILLS_RECT.h, 5232, 5288);
  addHorizontal('Droga Krajowa DK-15 (Wybrany punkt)', DK15_MIDLAND_RECT.x, DK15_MIDLAND_RECT.x + DK15_MIDLAND_RECT.w, DK15_MIDLAND_RECT.y, DK15_MIDLAND_RECT.y + DK15_MIDLAND_RECT.h, 25772, 25828);
  addHorizontal('Droga Wojewódzka DW-400 (Wybrany punkt)', DW400_SOUTH_MID_RECT.x, DW400_SOUTH_MID_RECT.x + DW400_SOUTH_MID_RECT.w, DW400_SOUTH_MID_RECT.y, DW400_SOUTH_MID_RECT.y + DW400_SOUTH_MID_RECT.h, 31772, 31828);
  addVertical('Droga Dojazdowa do Zakładu Karnego „Czarny Bór”', PRISON_ACCESS_ROAD_RECT.x, PRISON_ACCESS_ROAD_RECT.x + PRISON_ACCESS_ROAD_RECT.w, PRISON_ACCESS_ROAD_RECT.y, PRISON_ACCESS_ROAD_RECT.y + PRISON_ACCESS_ROAD_RECT.h, PRISON_ACCESS_ROAD_RECT.x + 32, PRISON_ACCESS_ROAD_RECT.x + 88);
  addHorizontal('Stary Toruń · ul. Kopernika (Wybrany punkt)', TORUN_SOUTH_BLVD_RECT.x, TORUN_SOUTH_BLVD_RECT.x + TORUN_SOUTH_BLVD_RECT.w, TORUN_SOUTH_BLVD_RECT.y, TORUN_SOUTH_BLVD_RECT.y + TORUN_SOUTH_BLVD_RECT.h, 27388, 27444);
  addHorizontal('Katowice-Południe · al. Spodka (Wybrany punkt)', KATOWICE_SOUTH_BLVD_RECT.x, KATOWICE_SOUTH_BLVD_RECT.x + KATOWICE_SOUTH_BLVD_RECT.w, KATOWICE_SOUTH_BLVD_RECT.y, KATOWICE_SOUTH_BLVD_RECT.y + KATOWICE_SOUTH_BLVD_RECT.h, 27512, 27568);
  addHorizontal('Trasa Nadmorska DW-214 (Wybrany punkt)', COAST_DW214_RECT.x, COAST_DW214_RECT.x + COAST_DW214_RECT.w, COAST_DW214_RECT.y, COAST_DW214_RECT.y + COAST_DW214_RECT.h, 38484, 38556);
  addHorizontal('Promenada Nadmorska DW-216 (Wybrany punkt)', COAST_PROMENADE_DW216_RECT.x, COAST_PROMENADE_DW216_RECT.x + COAST_PROMENADE_DW216_RECT.w, COAST_PROMENADE_DW216_RECT.y, COAST_PROMENADE_DW216_RECT.y + COAST_PROMENADE_DW216_RECT.h, 39296, 39364);

  // Country Roads & Villages
  addVertical('Droga Krajowa DK-92 (Wybrany punkt)', DK92_RECT.x, DK92_RECT.x + DK92_RECT.w, DK92_RECT.y, DK92_RECT.y + DK92_RECT.h, DK92_SB_LANE_X, DK92_NB_LANE_X);
  addVertical('Droga Krajowa DK-50 (Wybrany punkt)', DK50_RECT.x, DK50_RECT.x + DK50_RECT.w, DK50_RECT.y, DK50_RECT.y + DK50_RECT.h, DK50_SB_LANE_X, DK50_NB_LANE_X);
  addHorizontal('Wieś Lipowa (Wybrany punkt)', VILLAGE_STREET_RECT.x, VILLAGE_STREET_RECT.x + VILLAGE_STREET_RECT.w, VILLAGE_STREET_RECT.y, VILLAGE_STREET_RECT.y + VILLAGE_STREET_RECT.h, VILLAGE_WB_LANE_Y, VILLAGE_EB_LANE_Y);
  addHorizontal('Trasa Północna Lipowa ↔ Brzozówka (Wybrany punkt)', RURAL_NORTH_LINK_RECT.x, RURAL_NORTH_LINK_RECT.x + RURAL_NORTH_LINK_RECT.w, RURAL_NORTH_LINK_RECT.y, RURAL_NORTH_LINK_RECT.y + RURAL_NORTH_LINK_RECT.h, VILLAGE_WB_LANE_Y, VILLAGE_EB_LANE_Y);
  addVertical('Dojazd do Wsi Lipowa (Wybrany punkt)', VILLAGE_FEEDER_RECT.x, VILLAGE_FEEDER_RECT.x + VILLAGE_FEEDER_RECT.w, VILLAGE_FEEDER_RECT.y, VILLAGE_FEEDER_RECT.y + VILLAGE_FEEDER_RECT.h, VILLAGE_FEEDER_RECT.x + 28, VILLAGE_FEEDER_RECT.x + 80);
  addHorizontal('Wieś Brzozówka (Wybrany punkt)', VILLAGE2_STREET_RECT.x, VILLAGE2_STREET_RECT.x + VILLAGE2_STREET_RECT.w, VILLAGE2_STREET_RECT.y, VILLAGE2_STREET_RECT.y + VILLAGE2_STREET_RECT.h, VILLAGE2_WB_LANE_Y, VILLAGE2_EB_LANE_Y);
  addVertical('Dojazd do Wsi Brzozówka (Wybrany punkt)', VILLAGE2_FEEDER_RECT.x, VILLAGE2_FEEDER_RECT.x + VILLAGE2_FEEDER_RECT.w, VILLAGE2_FEEDER_RECT.y, VILLAGE2_FEEDER_RECT.y + VILLAGE2_FEEDER_RECT.h, VILLAGE2_FEEDER_RECT.x + 28, VILLAGE2_FEEDER_RECT.x + 80);
  addHorizontal('Wieś Słoneczna (Wybrany punkt)', VILLAGE3_STREET_RECT.x, VILLAGE3_STREET_RECT.x + VILLAGE3_STREET_RECT.w, VILLAGE3_STREET_RECT.y, VILLAGE3_STREET_RECT.y + VILLAGE3_STREET_RECT.h, VILLAGE3_WB_LANE_Y, VILLAGE3_EB_LANE_Y);
  addHorizontal('Strefa Przemysłowa Żerań-Logistyk (Wybrany punkt)', INDUSTRIAL_AVE_RECT.x, INDUSTRIAL_AVE_RECT.x + INDUSTRIAL_AVE_RECT.w, INDUSTRIAL_AVE_RECT.y, INDUSTRIAL_AVE_RECT.y + INDUSTRIAL_AVE_RECT.h, INDUSTRIAL_WB_LANE_Y, INDUSTRIAL_EB_LANE_Y);

  // Nowe Miasto „Bursztynowe” Avenues & Arterials
  addHorizontal('Nowe Miasto · Aleja Bursztynowa (Wybrany punkt)', EAST_CITY_MAIN_AVE_RECT.x, EAST_CITY_MAIN_AVE_RECT.x + EAST_CITY_MAIN_AVE_RECT.w, EAST_CITY_MAIN_AVE_RECT.y, EAST_CITY_MAIN_AVE_RECT.y + EAST_CITY_MAIN_AVE_RECT.h, LANE_0_Y, LANE_1_Y);
  addHorizontal('Nowe Miasto · Bulwar Centralny (Wybrany punkt)', EAST_CITY_BLVD_RECT.x, EAST_CITY_BLVD_RECT.x + EAST_CITY_BLVD_RECT.w, EAST_CITY_BLVD_RECT.y, EAST_CITY_BLVD_RECT.y + EAST_CITY_BLVD_RECT.h, SOUTH_LANE_0_Y, SOUTH_LANE_1_Y);
  addHorizontal('Nowe Miasto · Aleja Nadmorska (Wybrany punkt)', EAST_CITY_SOUTH_AVE_RECT.x, EAST_CITY_SOUTH_AVE_RECT.x + EAST_CITY_SOUTH_AVE_RECT.w, EAST_CITY_SOUTH_AVE_RECT.y, EAST_CITY_SOUTH_AVE_RECT.y + EAST_CITY_SOUTH_AVE_RECT.h, FAR_SOUTH_LANE_0_Y, FAR_SOUTH_LANE_1_Y);
  addVertical('Nowe Miasto · Obwodnica Zachodnia (Wybrany punkt)', EAST_CITY_WEST_RING_RECT.x, EAST_CITY_WEST_RING_RECT.x + EAST_CITY_WEST_RING_RECT.w, EAST_CITY_WEST_RING_RECT.y, EAST_CITY_WEST_RING_RECT.y + EAST_CITY_WEST_RING_RECT.h, EAST_CITY_WEST_RING_RECT.x + 24, EAST_CITY_WEST_RING_RECT.x + 72);
  addVertical('Nowe Miasto · Aleja Zachodnia (Wybrany punkt)', EAST_CITY_ARTERIAL_1_RECT.x, EAST_CITY_ARTERIAL_1_RECT.x + EAST_CITY_ARTERIAL_1_RECT.w, EAST_CITY_ARTERIAL_1_RECT.y, EAST_CITY_ARTERIAL_1_RECT.y + EAST_CITY_ARTERIAL_1_RECT.h, EAST_CITY_ARTERIAL_1_RECT.x + 32, EAST_CITY_ARTERIAL_1_RECT.x + 88);
  addVertical('Nowe Miasto · Aleja Wschodnia (Wybrany punkt)', EAST_CITY_ARTERIAL_2_RECT.x, EAST_CITY_ARTERIAL_2_RECT.x + EAST_CITY_ARTERIAL_2_RECT.w, EAST_CITY_ARTERIAL_2_RECT.y, EAST_CITY_ARTERIAL_2_RECT.y + EAST_CITY_ARTERIAL_2_RECT.h, EAST_CITY_ARTERIAL_2_RECT.x + 32, EAST_CITY_ARTERIAL_2_RECT.x + 88);
  addVertical('Nowe Miasto · Obwodnica Wschodnia (Wybrany punkt)', EAST_CITY_ARTERIAL_3_RECT.x, EAST_CITY_ARTERIAL_3_RECT.x + EAST_CITY_ARTERIAL_3_RECT.w, EAST_CITY_ARTERIAL_3_RECT.y, EAST_CITY_ARTERIAL_3_RECT.y + EAST_CITY_ARTERIAL_3_RECT.h, EAST_CITY_ARTERIAL_3_RECT.x + 32, EAST_CITY_ARTERIAL_3_RECT.x + 88);

  candidates.sort((a, b) => a.dist - b.dist);
  const best = candidates[0];
  return {
    label: best.label,
    walkPoint: best.walkPoint,
    curbPoint: best.curbPoint,
    carParkSpot: best.carParkSpot,
  };
}

export function getLaneAssistTarget(
  x: number,
  y: number,
  angle: number
): { axis: 'ew' | 'ns'; laneCoord: number; headingSign: 1 | -1 } | null {
  const cosA = Math.cos(angle);
  const sinA = Math.sin(angle);
  const pickNearest = (val: number, candidates: readonly number[]): number => {
    let best = candidates[0];
    let bestD = Math.abs(val - best);
    for (const c of candidates) {
      const d = Math.abs(val - c);
      if (d < bestD) {
        bestD = d;
        best = c;
      }
    }
    return best;
  };

  // East-West roads
  if (Math.abs(cosA) > 0.86) {
    const headingRight = cosA >= 0;
    const headingSign: 1 | -1 = headingRight ? 1 : -1;
    let laneY: number | null = null;

    if (y >= A2_Y_TOP - 15 && y <= A2_Y_BOTTOM + 15 && x >= A2_X_LEFT && x <= BORDER_ROAD_END_X) {
      laneY = pickNearest(y, headingRight ? A2_EB_LANES : A2_WB_LANES);
    } else if (x >= S8_X_LEFT && x <= S8_X_RIGHT && y >= S8_Y_TOP - 15 && y <= S8_Y_BOTTOM + 15) {
      laneY = pickNearest(y, headingRight ? [S8_EB_LANE_0, S8_EB_LANE_1] : [S8_WB_LANE_0, S8_WB_LANE_1]);
    } else if (y >= DK28_MOUNTAIN_PASS_RECT.y - 14 && y <= DK28_MOUNTAIN_PASS_RECT.y + DK28_MOUNTAIN_PASS_RECT.h + 14) {
      laneY = headingRight ? 2388 : 2332;
    } else if (y >= DW721_FOOTHILLS_RECT.y - 14 && y <= DW721_FOOTHILLS_RECT.y + DW721_FOOTHILLS_RECT.h + 14) {
      laneY = headingRight ? 5288 : 5232;
    } else if (y >= DK15_MIDLAND_RECT.y - 14 && y <= DK15_MIDLAND_RECT.y + DK15_MIDLAND_RECT.h + 14) {
      laneY = headingRight ? 25828 : 25772;
    } else if (y >= DW400_SOUTH_MID_RECT.y - 14 && y <= DW400_SOUTH_MID_RECT.y + DW400_SOUTH_MID_RECT.h + 14) {
      laneY = headingRight ? 31828 : 31772;
    } else if (y >= COAST_DW214_RECT.y - 15 && y <= COAST_DW214_RECT.y + COAST_DW214_RECT.h + 15) {
      laneY = headingRight ? 38556 : 38484;
    } else if (y >= COAST_PROMENADE_DW216_RECT.y - 15 && y <= COAST_PROMENADE_DW216_RECT.y + COAST_PROMENADE_DW216_RECT.h + 15) {
      laneY = headingRight ? 39364 : 39296;
    } else if (x >= TORUN_SOUTH_BLVD_RECT.x && x <= TORUN_SOUTH_BLVD_RECT.x + TORUN_SOUTH_BLVD_RECT.w && y >= TORUN_SOUTH_BLVD_RECT.y - 12 && y <= TORUN_SOUTH_BLVD_RECT.y + TORUN_SOUTH_BLVD_RECT.h + 12) {
      laneY = headingRight ? 27444 : 27388;
    } else if (x >= KATOWICE_SOUTH_BLVD_RECT.x && x <= KATOWICE_SOUTH_BLVD_RECT.x + KATOWICE_SOUTH_BLVD_RECT.w && y >= KATOWICE_SOUTH_BLVD_RECT.y - 12 && y <= KATOWICE_SOUTH_BLVD_RECT.y + KATOWICE_SOUTH_BLVD_RECT.h + 12) {
      laneY = headingRight ? 27568 : 27512;
    } else if (x >= INDUSTRIAL_AVE_RECT.x - 10 && x <= INDUSTRIAL_AVE_RECT.x + INDUSTRIAL_AVE_RECT.w + 10 && y >= INDUSTRIAL_AVE_RECT.y - 12 && y <= INDUSTRIAL_AVE_RECT.y + INDUSTRIAL_AVE_RECT.h + 12) {
      laneY = headingRight ? INDUSTRIAL_EB_LANE_Y : INDUSTRIAL_WB_LANE_Y;
    } else if (x >= VILLAGE_STREET_RECT.x - 10 && x <= VILLAGE_STREET_RECT.x + VILLAGE_STREET_RECT.w + 10 && y >= VILLAGE_STREET_RECT.y - 12 && y <= VILLAGE_STREET_RECT.y + VILLAGE_STREET_RECT.h + 12) {
      laneY = headingRight ? VILLAGE_EB_LANE_Y : VILLAGE_WB_LANE_Y;
    } else if (x >= RURAL_NORTH_LINK_RECT.x - 10 && x <= RURAL_NORTH_LINK_RECT.x + RURAL_NORTH_LINK_RECT.w + 10 && y >= RURAL_NORTH_LINK_RECT.y - 12 && y <= RURAL_NORTH_LINK_RECT.y + RURAL_NORTH_LINK_RECT.h + 12) {
      laneY = headingRight ? VILLAGE_EB_LANE_Y : VILLAGE_WB_LANE_Y;
    } else if (x >= VILLAGE2_STREET_RECT.x - 10 && x <= VILLAGE2_STREET_RECT.x + VILLAGE2_STREET_RECT.w + 10 && y >= VILLAGE2_STREET_RECT.y - 12 && y <= VILLAGE2_STREET_RECT.y + VILLAGE2_STREET_RECT.h + 12) {
      laneY = headingRight ? VILLAGE2_EB_LANE_Y : VILLAGE2_WB_LANE_Y;
    } else if (x >= VILLAGE3_STREET_RECT.x - 10 && x <= VILLAGE3_STREET_RECT.x + VILLAGE3_STREET_RECT.w + 10 && y >= VILLAGE3_STREET_RECT.y - 12 && y <= VILLAGE3_STREET_RECT.y + VILLAGE3_STREET_RECT.h + 12) {
      laneY = headingRight ? VILLAGE3_EB_LANE_Y : VILLAGE3_WB_LANE_Y;
    } else if ((x >= MC_DX + 8 && x <= S7_X_LEFT + 60) || (x >= EAST_CITY_WEST_X - 20 && x <= EAST_CITY_EAST_X + 20)) {
      if (y >= FAR_SOUTH_Y_TOP - 15 && y <= FAR_SOUTH_Y_BOTTOM + 15) {
        laneY = headingRight ? FAR_SOUTH_LANE_1_Y : FAR_SOUTH_LANE_0_Y;
      } else if (y >= SOUTH_BLVD_Y_TOP - 15 && y <= SOUTH_BLVD_Y_BOTTOM + 15) {
        laneY = headingRight ? SOUTH_LANE_1_Y : SOUTH_LANE_0_Y;
      } else if (y >= STREET_Y_TOP - 15 && y <= STREET_Y_BOTTOM + 15) {
        laneY = headingRight ? LANE_1_Y : LANE_0_Y;
      }
    }

    if (laneY !== null && Math.abs(laneY - y) < 42) {
      return { axis: 'ew', laneCoord: laneY, headingSign };
    }
  }

  // North-South roads
  if (Math.abs(sinA) > 0.86) {
    const headingSouth = sinA >= 0;
    const headingSign: 1 | -1 = headingSouth ? 1 : -1;
    let laneX: number | null = null;

    if (x >= S11_X_LEFT - 15 && x <= S11_X_RIGHT + 15 && y >= 2300 && y <= 38600) {
      laneX = pickNearest(x, headingSouth ? S11_SB_LANES : S11_NB_LANES);
    } else if (x >= S17_X_LEFT - 15 && x <= S17_X_RIGHT + 15 && y >= 2300 && y <= 38600) {
      laneX = pickNearest(x, headingSouth ? S17_SB_LANES : S17_NB_LANES);
    } else if (x >= S7_X_LEFT - 15 && x <= S7_X_RIGHT + 15 && y >= S7_Y_TOP && y <= S7_Y_BOTTOM) {
      laneX = pickNearest(x, headingSouth ? [S7_SB_LANE_0, S7_SB_LANE_1] : [S7_NB_LANE_0, S7_NB_LANE_1]);
    } else if (x >= S5_RECT.x - 12 && x <= S5_RECT.x + S5_RECT.w + 12 && y >= S5_RECT.y && y <= S5_RECT.y + S5_RECT.h) {
      laneX = headingSouth ? S5_SB_LANE_X : S5_NB_LANE_X;
    } else if (x >= DK11_WEST_RECT.x - 12 && x <= DK11_WEST_RECT.x + DK11_WEST_RECT.w + 12) {
      laneX = headingSouth ? DK11_WEST_RECT.x + 32 : DK11_WEST_RECT.x + 88;
    } else if (x >= DW305_MID_RECT.x - 12 && x <= DW305_MID_RECT.x + DW305_MID_RECT.w + 12 && y >= DW305_MID_RECT.y) {
      laneX = headingSouth ? DW305_MID_RECT.x + 32 : DW305_MID_RECT.x + 88;
    } else if (x >= DK58_EAST_RECT.x - 12 && x <= DK58_EAST_RECT.x + DK58_EAST_RECT.w + 12) {
      laneX = headingSouth ? DK58_EAST_RECT.x + 32 : DK58_EAST_RECT.x + 88;
    } else if (x >= DK92_RECT.x - 12 && x <= DK92_RECT.x + DK92_RECT.w + 12 && y >= DK92_RECT.y && y <= DK92_RECT.y + DK92_RECT.h) {
      laneX = headingSouth ? DK92_SB_LANE_X : DK92_NB_LANE_X;
    } else if (x >= DK50_RECT.x - 12 && x <= DK50_RECT.x + DK50_RECT.w + 12 && y >= DK50_RECT.y && y <= DK50_RECT.y + DK50_RECT.h) {
      laneX = headingSouth ? DK50_SB_LANE_X : DK50_NB_LANE_X;
    } else if (x >= EAST_CITY_ARTERIAL_1_RECT.x - 12 && x <= EAST_CITY_ARTERIAL_1_RECT.x + EAST_CITY_ARTERIAL_1_RECT.w + 12 && y >= EAST_CITY_ARTERIAL_1_RECT.y && y <= EAST_CITY_ARTERIAL_1_RECT.y + EAST_CITY_ARTERIAL_1_RECT.h) {
      laneX = headingSouth ? EAST_CITY_ARTERIAL_1_RECT.x + 32 : EAST_CITY_ARTERIAL_1_RECT.x + 88;
    } else if (x >= EAST_CITY_ARTERIAL_2_RECT.x - 12 && x <= EAST_CITY_ARTERIAL_2_RECT.x + EAST_CITY_ARTERIAL_2_RECT.w + 12 && y >= EAST_CITY_ARTERIAL_2_RECT.y && y <= EAST_CITY_ARTERIAL_2_RECT.y + EAST_CITY_ARTERIAL_2_RECT.h) {
      laneX = headingSouth ? EAST_CITY_ARTERIAL_2_RECT.x + 32 : EAST_CITY_ARTERIAL_2_RECT.x + 88;
    } else if (x >= EAST_CITY_ARTERIAL_3_RECT.x - 12 && x <= EAST_CITY_ARTERIAL_3_RECT.x + EAST_CITY_ARTERIAL_3_RECT.w + 12 && y >= EAST_CITY_ARTERIAL_3_RECT.y && y <= EAST_CITY_ARTERIAL_3_RECT.y + EAST_CITY_ARTERIAL_3_RECT.h) {
      laneX = headingSouth ? EAST_CITY_ARTERIAL_3_RECT.x + 32 : EAST_CITY_ARTERIAL_3_RECT.x + 88;
    } else {
      for (const r of [
        WEST_RING_RECT,
        WEST_SIDE_STREET_RECT,
        EAST_SIDE_STREET_RECT,
        CROSS_STREET_1_RECT,
        CROSS_STREET_2_RECT,
        CROSS_STREET_3_RECT,
        EAST_CITY_WEST_RING_RECT,
        VILLAGE_FEEDER_RECT,
        VILLAGE2_FEEDER_RECT,
        TORUN_EAST_RING_RECT,
        TORUN_MARKET_AVE_RECT,
        KATOWICE_WEST_RING_RECT,
        KATOWICE_EAST_AVE_RECT,
      ]) {
        if (x >= r.x - 10 && x <= r.x + r.w + 10 && y >= r.y && y <= r.y + r.h) {
          laneX = headingSouth ? r.x + r.w * 0.25 : r.x + r.w * 0.75;
          break;
        }
      }
    }

    if (laneX !== null && Math.abs(laneX - x) < 40) {
      return { axis: 'ns', laneCoord: laneX, headingSign };
    }
  }

  return null;
}

function makeResidentialBuilding(params: {
  id: string;
  name: string;
  shortName: string;
  address: string;
  kind: CityResidentialBuilding['kind'];
  district: string;
  rect: Rect;
  doorSide?: 'north' | 'south';
  walkY: number;
  parkY: number;
  propertyId: PropertyId;
  roofHex: string;
  facadeHex: string;
  accentHex: string;
  floorsLabel: string;
}): CityResidentialBuilding {
  const doorSide = params.doorSide ?? 'north';
  const doorWidth = 56;
  const doorX = Math.round(params.rect.x + params.rect.w / 2);
  const doorY = doorSide === 'south' ? params.rect.y + params.rect.h : params.rect.y;
  return {
    id: params.id,
    name: params.name,
    shortName: params.shortName,
    address: params.address,
    kind: params.kind,
    district: params.district,
    rect: params.rect,
    doorSide,
    doorX,
    doorY,
    doorWidth,
    insidePoint: { x: doorX, y: doorSide === 'south' ? doorY - 30 : doorY + 30 },
    outsidePoint: { x: doorX, y: doorSide === 'south' ? doorY + 26 : doorY - 26 },
    walkPoint: { x: doorX, y: params.walkY },
    curbPoint: { x: doorX, y: params.walkY },
    carParkSpot: { x: Math.max(params.rect.x + 48, doorX - 64), y: params.parkY, angle: 0 },
    propertyIds: [params.propertyId],
    roofHex: params.roofHex,
    facadeHex: params.facadeHex,
    accentHex: params.accentHex,
    floorsLabel: params.floorsLabel,
  };
}

// 26 Unique 1:1 Enterable Residential Buildings — 18 heartland + 8 regional across mountains, cities, villages & Baltic coast!
export const CITY_RESIDENTIAL_BUILDINGS: CityResidentialBuilding[] = [
  // Row 2 (South of Bulwar Południowy: Blokowiska, Apartamenty & Lofty)
  makeResidentialBuilding({
    id: 'res_dirty_block_west',
    name: 'Brudny Stary Blok z Wielkiej Płyty',
    shortName: '🏚️ Stary Blok (ul. Szara 4)',
    address: 'ul. Szara 4 m. 11',
    kind: 'dirty_block',
    district: 'Stare Blokowisko (Północny Zachód)',
    rect: sRect(100, 1255, 360, 215),
    walkY: SOUTH_BLVD_SOUTH_WALK_Y,
    parkY: MC_DY + 1230,
    propertyId: 'dirty_old_block',
    roofHex: '#4b5563',
    facadeHex: '#6b7280',
    accentHex: '#a8a29e',
    floorsLabel: 'BLOK PRL · UL. SZARA 4',
  }),
  makeResidentialBuilding({
    id: 'res_sunny_block_mid',
    name: 'Odnowiona Kawalerka w Bloku',
    shortName: '🏢 Kawalerka (ul. Słoneczna 42)',
    address: 'ul. Słoneczna 42 m. 5',
    kind: 'prl_block',
    district: 'Osiedle Słoneczne (Bulwar)',
    rect: sRect(1922, 1255, 340, 215),
    walkY: SOUTH_BLVD_SOUTH_WALK_Y,
    parkY: MC_DY + 1230,
    propertyId: 'studio_block',
    roofHex: '#78716c',
    facadeHex: '#d6d3d1',
    accentHex: '#f59e0b',
    floorsLabel: 'BLOK PO REMONCIE · UL. SŁONECZNA 42',
  }),
  makeResidentialBuilding({
    id: 'res_modern_block_east',
    name: 'Nowoczesny Blok Deweloperski (3 pokoje)',
    shortName: '🏢 Blok 3-pok. (ul. Wschodnia 29)',
    address: 'ul. Wschodnia 29 m. 8',
    kind: 'modern_block',
    district: 'Dzielnica Wschodnia',
    rect: sRect(2925, 1255, 380, 215),
    walkY: SOUTH_BLVD_SOUTH_WALK_Y,
    parkY: MC_DY + 1230,
    propertyId: 'modern_block_3room',
    roofHex: '#1e293b',
    facadeHex: '#e2e8f0',
    accentHex: '#38bdf8',
    floorsLabel: 'NOWY BLOK · UL. WSCHODNIA 29',
  }),
  makeResidentialBuilding({
    id: 'res_industrial_loft',
    name: 'Loft Industrialny w Starej Fabryce',
    shortName: '🏭 Loft (ul. Fabryczna 3)',
    address: 'ul. Fabryczna 3 lok. 9',
    kind: 'loft',
    district: 'Stara Fabryka / Port',
    rect: sRect(3585, 1255, 355, 215),
    walkY: SOUTH_BLVD_SOUTH_WALK_Y,
    parkY: MC_DY + 1230,
    propertyId: 'loft_industrial',
    roofHex: '#431407',
    facadeHex: '#9a3412',
    accentHex: '#fb923c',
    floorsLabel: 'LOFTY · UL. FABRYCZNA 3',
  }),
  makeResidentialBuilding({
    id: 'res_marina_apartments',
    name: 'Apartament Widokowy „Marina Bay”',
    shortName: '🏙️ Marina Bay (Bulwar Nadmorski 8)',
    address: 'Bulwar Nadmorski 8 m. 24',
    kind: 'apartment_tower',
    district: 'Marina Jachtowa',
    rect: sRect(3985, 1255, 410, 215),
    walkY: SOUTH_BLVD_SOUTH_WALK_Y,
    parkY: MC_DY + 1230,
    propertyId: 'apt_marina',
    roofHex: '#0c4a6e',
    facadeHex: '#bae6fd',
    accentHex: '#0ea5e9',
    floorsLabel: 'APARTAMENTY MARINA · NR 8',
  }),
  makeResidentialBuilding({
    id: 'res_hospital_block',
    name: 'Mieszkanie 2-pok. w Bloku PRL',
    shortName: '🏢 Blok PRL (ul. Szpitalna 18)',
    address: 'ul. Szpitalna 18 m. 7',
    kind: 'prl_block',
    district: 'Osiedle Blokowisko / Szpitalna',
    rect: sRect(4580, 1255, 360, 215),
    walkY: SOUTH_BLVD_SOUTH_WALK_Y,
    parkY: MC_DY + 1230,
    propertyId: 'prl_block_2room',
    roofHex: '#52525b',
    facadeHex: '#d4d4d8',
    accentHex: '#10b981',
    floorsLabel: 'BLOK PRL · UL. SZPITALNA 18',
  }),
  makeResidentialBuilding({
    id: 'res_east_apartments',
    name: 'Nowoczesny Apartament w Centrum',
    shortName: '🏙️ Apartament (al. Wschodnia 102)',
    address: 'al. Wschodnia 102 m. 16',
    kind: 'apartment_tower',
    district: 'Centrum / Aleja Wschodnia',
    rect: sRect(4980, 1255, 375, 215),
    walkY: SOUTH_BLVD_SOUTH_WALK_Y,
    parkY: MC_DY + 1230,
    propertyId: 'apt_center',
    roofHex: '#1e1b4b',
    facadeHex: '#c7d2fe',
    accentHex: '#818cf8',
    floorsLabel: 'APARTAMENT CENTRUM · AL. WSCHODNIA 102',
  }),

  // Row 3 (South of Aleja Parkowa & Willowa: Domy, Szeregówki, Wille i Pałac!)
  makeResidentialBuilding({
    id: 'res_townhouses',
    name: 'Dom Szeregowy z Ogródkiem i Podjazdem',
    shortName: '🏘️ Szeregowiec (ul. Parkowa 6B)',
    address: 'ul. Parkowa 6B',
    kind: 'townhouse',
    district: 'Aleja Parkowa (Osiedle Szeregówek)',
    rect: sRect(100, 1900, 470, 245),
    walkY: FAR_SOUTH_SOUTH_WALK_Y,
    parkY: MC_DY + 1872,
    propertyId: 'townhouse_row',
    roofHex: '#7c2d12',
    facadeHex: '#fef3c7',
    accentHex: '#16a34a',
    floorsLabel: 'DOM SZEREGOWY · UL. PARKOWA 6B',
  }),
  makeResidentialBuilding({
    id: 'res_suburb_house',
    name: 'Klasyczny Dom Jednorodzinny na Przedmieściu',
    shortName: '🏡 Dom (ul. Lipowa 21)',
    address: 'ul. Lipowa 21',
    kind: 'house',
    district: 'Przedmieście Południowe',
    rect: sRect(640, 1900, 410, 245),
    walkY: FAR_SOUTH_SOUTH_WALK_Y,
    parkY: MC_DY + 1872,
    propertyId: 'house_suburb',
    roofHex: '#991b1b',
    facadeHex: '#f8fafc',
    accentHex: '#0d9488',
    floorsLabel: 'DOM JEDNORODZINNY · UL. LIPOWA 21',
  }),
  makeResidentialBuilding({
    id: 'res_garden_house',
    name: 'Dom Jednorodzinny z Dużym Ogrodem',
    shortName: '🏡 Dom z Ogrodem (al. Parkowa 38)',
    address: 'al. Parkowa 38',
    kind: 'house',
    district: 'Aleja Parkowa & Willowa',
    rect: sRect(1120, 1900, 450, 245),
    walkY: FAR_SOUTH_SOUTH_WALK_Y,
    parkY: MC_DY + 1872,
    propertyId: 'house_garden',
    roofHex: '#334155',
    facadeHex: '#f1f5f9',
    accentHex: '#059669',
    floorsLabel: 'DOM Z OGRODEM · AL. PARKOWA 38',
  }),
  makeResidentialBuilding({
    id: 'res_modern_barn',
    name: 'Nowoczesny Dom „Stodoła” z Przeszkleniami',
    shortName: '🏡 Dom Stodoła (ul. Brzozowa 11)',
    address: 'ul. Brzozowa 11',
    kind: 'house',
    district: 'Dzielnica Willowa Wschód',
    rect: sRect(1640, 1900, 470, 245),
    walkY: FAR_SOUTH_SOUTH_WALK_Y,
    parkY: MC_DY + 1872,
    propertyId: 'house_modern_barn',
    roofHex: '#0f172a',
    facadeHex: '#cbd5e1',
    accentHex: '#6366f1',
    floorsLabel: 'NOWOCZESNA STODOŁA · UL. BRZOZOWA 11',
  }),
  makeResidentialBuilding({
    id: 'res_villa_pool',
    name: 'Luksusowa Willa z Basenem',
    shortName: '🏊 Willa z Basenem (ul. Willowa 5)',
    address: 'ul. Willowa 5',
    kind: 'villa',
    district: 'Wzgórze Willowe',
    rect: sRect(2190, 1900, 545, 255),
    walkY: FAR_SOUTH_SOUTH_WALK_Y,
    parkY: MC_DY + 1872,
    propertyId: 'villa_pool',
    roofHex: '#1c1917',
    facadeHex: '#fefce8',
    accentHex: '#d97706',
    floorsLabel: 'WILLA Z BASENEM · UL. WILLOWA 5',
  }),
  makeResidentialBuilding({
    id: 'res_golden_cliff',
    name: 'Mega-Willa „Golden Cliff” (Basen Infinity)',
    shortName: '💎 Golden Cliff (ul. Klifowa 1)',
    address: 'ul. Klifowa 1',
    kind: 'villa',
    district: 'Klif Południowy',
    rect: sRect(2860, 1900, 560, 255),
    walkY: FAR_SOUTH_SOUTH_WALK_Y,
    parkY: MC_DY + 1872,
    propertyId: 'villa_hyper_cliff',
    roofHex: '#18181b',
    facadeHex: '#fafaf9',
    accentHex: '#f59e0b',
    floorsLabel: 'MEGA-WILLA · UL. KLIFOWA 1',
  }),
  makeResidentialBuilding({
    id: 'res_royal_palace',
    name: 'Królewski Pałac „Imperial Sovereign”',
    shortName: '👑 Pałac (al. Królewska 1)',
    address: 'al. Królewska 1',
    kind: 'palace',
    district: 'Aleja Królewska',
    rect: sRect(3560, 1900, 790, 270),
    walkY: FAR_SOUTH_SOUTH_WALK_Y,
    parkY: MC_DY + 1872,
    propertyId: 'palace_royal',
    roofHex: '#422006',
    facadeHex: '#fef3c7',
    accentHex: '#eab308',
    floorsLabel: 'PAŁAC KRÓLEWSKI · AL. KRÓLEWSKA 1',
  }),
  makeResidentialBuilding({
    id: 'res_osiedlowa_block',
    name: 'Mieszkanie 2-pok. w Ocieplonym Bloku',
    shortName: '🏢 Blok 2-pok. (ul. Osiedlowa 14)',
    address: 'ul. Osiedlowa 14 m. 12',
    kind: 'modern_block',
    district: 'Osiedle Słoneczne / Szpitalna',
    rect: sRect(4580, 1900, 380, 245),
    walkY: FAR_SOUTH_SOUTH_WALK_Y,
    parkY: MC_DY + 1872,
    propertyId: 'flat_2room',
    roofHex: '#334155',
    facadeHex: '#e2e8f0',
    accentHex: '#0284c7',
    floorsLabel: 'BLOK PO TERMOMODERNIZACJI · UL. OSIEDLOWA 14',
  }),
  makeResidentialBuilding({
    id: 'res_park_apartments_se',
    name: 'Dwupoziomowy Penthouse „Marina Royal”',
    shortName: '🏙️ Marina Royal (Nabrzeże Królewskie 2)',
    address: 'Nabrzeże Królewskie 2 apt. 12',
    kind: 'apartment_tower',
    district: 'Marina Bay (Nabrzeże VIP)',
    rect: sRect(5020, 1900, 410, 245),
    walkY: FAR_SOUTH_SOUTH_WALK_Y,
    parkY: MC_DY + 1872,
    propertyId: 'penthouse_marina',
    roofHex: '#0f172a',
    facadeHex: '#e0f2fe',
    accentHex: '#0284c7',
    floorsLabel: 'PENTHOUSE MARINA ROYAL · NR 2',
  }),
  // Nowe Miasto „Bursztynowe” (East Metropolis)
  makeResidentialBuilding({
    id: 'res_east_city_residence',
    name: 'Penthouse „Sky Tower 50. Piętro”',
    shortName: '🏙️ Sky Tower (ul. Bursztynowa 88)',
    address: 'ul. Bursztynowa 88 apt. 50',
    kind: 'apartment_tower',
    district: 'Nowe Miasto · Skyline Tower',
    rect: sRect(22660, 1255, 480, 250),
    walkY: SOUTH_BLVD_SOUTH_WALK_Y,
    parkY: MC_DY + 1228,
    propertyId: 'penthouse_sky',
    roofHex: '#0f172a',
    facadeHex: '#fef3c7',
    accentHex: '#0ea5e9',
    floorsLabel: 'SKY TOWER VIP · UL. BURSZTYNOWA 88',
  }),
  makeResidentialBuilding({
    id: 'res_east_city_villa',
    name: 'Rezydencja Parkowa w Konstancinie VIP',
    shortName: '🏊 Rezydencja (ul. Starodrzewna 19)',
    address: 'ul. Starodrzewna 19',
    kind: 'villa',
    district: 'Nowe Miasto · Strefa Willowa VIP',
    rect: sRect(21520, 1900, 560, 265),
    walkY: FAR_SOUTH_SOUTH_WALK_Y,
    parkY: MC_DY + 1872,
    propertyId: 'villa_konstancin',
    roofHex: '#0f172a',
    facadeHex: '#f8fafc',
    accentHex: '#10b981',
    floorsLabel: 'REZYDENCJA VIP · UL. STARODRZEWNA 19',
  }),

  // ============================================================================
  // 8 NEW REGIONAL RESIDENTIAL PROPERTIES ACROSS THE 45×45 KM OPEN WORLD
  // ============================================================================
  makeResidentialBuilding({
    id: 'res_gryfow_cottage',
    name: 'Domek Górski w Gryfowie-Zdroju',
    shortName: '🏔️ Domek Gryfów-Zdrój (ul. Zdrojowa 14)',
    address: 'ul. Zdrojowa 14, Gryfów-Zdrój',
    kind: 'house',
    district: 'Góry · Gryfów-Zdrój (DW-721)',
    rect: GRYFOW_COTTAGE_PROP_RECT,
    doorSide: 'south',
    walkY: 5172,
    parkY: 5212,
    propertyId: 'cottage_gryfow_mtn',
    roofHex: '#14532d',
    facadeHex: '#fef3c7',
    accentHex: '#15803d',
    floorsLabel: 'DOMEK GÓRSKI · GRYFÓW-ZDRÓJ',
  }),
  makeResidentialBuilding({
    id: 'res_zakopane_chalet',
    name: 'Luksusowy Chalet Górski „Tatry VIP”',
    shortName: '🏔️ Chalet Zakopane VIP (Krupówki 7)',
    address: 'ul. Krupówki Górne 7, Zakopane',
    kind: 'villa',
    district: 'Tatry · Zakopane-Podhale (DW-721)',
    rect: ZAKOPANE_CHALET_PROP_RECT,
    doorSide: 'south',
    walkY: 5172,
    parkY: 5212,
    propertyId: 'chalet_zakopane_vip',
    roofHex: '#451a03',
    facadeHex: '#fde68a',
    accentHex: '#b45309',
    floorsLabel: 'CHALET TATRY VIP · ZAKOPANE',
  }),
  makeResidentialBuilding({
    id: 'res_torun_flat',
    name: 'Kamienica przy Rynku w Starym Toruniu',
    shortName: '🏛️ Kamienica Stary Toruń (Kopernika 22)',
    address: 'ul. Kopernika 22 m. 4, Stary Toruń',
    kind: 'apartment_tower',
    district: 'Stary Toruń · Rynek (DK-15)',
    rect: TORUN_FLAT_PROP_RECT,
    doorSide: 'south',
    walkY: 25712,
    parkY: 25752,
    propertyId: 'flat_stary_torun',
    roofHex: '#7f1d1d',
    facadeHex: '#fef3c7',
    accentHex: '#dc2626',
    floorsLabel: 'KAMIENICA GOTYCKA · STARY TORUŃ',
  }),
  makeResidentialBuilding({
    id: 'res_katowice_apt',
    name: 'Apartament Biznesowy „Katowice Tower”',
    shortName: '🏙️ Katowice Tower (al. Spodka 44)',
    address: 'al. Spodka 44 apt. 19, Katowice',
    kind: 'apartment_tower',
    district: 'Katowice-Południe · Aleja Spodka (DK-15 / S17)',
    rect: KATOWICE_APT_PROP_RECT,
    doorSide: 'south',
    walkY: 25712,
    parkY: 25752,
    propertyId: 'apt_katowice_south',
    roofHex: '#0f172a',
    facadeHex: '#e0f2fe',
    accentHex: '#0284c7',
    floorsLabel: 'KATOWICE TOWER VIP · AL. SPODKA 44',
  }),
  makeResidentialBuilding({
    id: 'res_zlotopolice_farm',
    name: 'Gospodarstwo & Dworek Wiejski „Złotopolice”',
    shortName: '🌾 Dworek Złotopolice 18',
    address: 'Złotopolice 18 (przy DK-15)',
    kind: 'house',
    district: 'Wieś Złotopolice · Centralne Pola (DK-15)',
    rect: ZLOTOPOLICE_FARM_PROP_RECT,
    doorSide: 'south',
    walkY: 25712,
    parkY: 25752,
    propertyId: 'farm_zlotopolice',
    roofHex: '#854d0e',
    facadeHex: '#fef9c3',
    accentHex: '#ca8a04',
    floorsLabel: 'DWOREK WIEJSKI · ZŁOTOPOLICE 18',
  }),
  makeResidentialBuilding({
    id: 'res_sosnowa_cottage',
    name: 'Leśniczówka & Dom pod Lasem „Sosnowa”',
    shortName: '🌲 Dom Wieś Sosnowa (ul. Leśna 9)',
    address: 'ul. Leśna 9, Wieś Sosnowa',
    kind: 'house',
    district: 'Wieś Sosnowa · Lasy Sosnowe (DW-400)',
    rect: SOSNOWA_COTTAGE_PROP_RECT,
    doorSide: 'south',
    walkY: 31710,
    parkY: 31752,
    propertyId: 'cottage_sosnowa',
    roofHex: '#064e3b',
    facadeHex: '#ecfdf5',
    accentHex: '#059669',
    floorsLabel: 'LEŚNICZÓWKA · WIEŚ SOSNOWA',
  }),
  makeResidentialBuilding({
    id: 'res_ustka_villa',
    name: 'Willa Nadmorska „Bałtyk Breeze” przy Plaży',
    shortName: '🌊 Willa Ustka-Morska (al. Nadmorska 12)',
    address: 'al. Nadmorska 12, Ustka-Morska',
    kind: 'villa',
    district: 'Wybrzeże Bałtyku · Ustka-Morska (DW-214)',
    rect: USTKA_VILLA_PROP_RECT,
    doorSide: 'north',
    walkY: 38785,
    parkY: 38640,
    propertyId: 'villa_ustka_sea',
    roofHex: '#0c4a6e',
    facadeHex: '#f0f9ff',
    accentHex: '#0ea5e9',
    floorsLabel: 'WILLA NADMORSKA · USTKA-MORSKA',
  }),
  makeResidentialBuilding({
    id: 'res_hel_house',
    name: 'Dom Rybacki Premium „Hel-Bursztyn”',
    shortName: '⚓ Dom Hel-Bursztyn (ul. Latarników 3)',
    address: 'ul. Latarników 3, Hel-Bursztyn',
    kind: 'house',
    district: 'Wybrzeże · Półwysep Hel-Bursztyn (DW-214 / DK-58)',
    rect: HEL_HOUSE_PROP_RECT,
    doorSide: 'north',
    walkY: 38785,
    parkY: 38640,
    propertyId: 'house_hel_peninsula',
    roofHex: '#1e3a8a',
    facadeHex: '#f8fafc',
    accentHex: '#0284c7',
    floorsLabel: 'DOM RYBACKI · HEL-BURSZTYN',
  }),
];

export const PARENTS_HOME_ID = 'parents_home';

export const PARENTS_HOME_WORLD_LAYOUT: HomeWorldLayout = {
  key: PARENTS_HOME_ID,
  isParentsHome: true,
  propertyId: null,
  buildingId: PARENTS_HOME_ID,
  name: 'Dom Rodziców (Dom rodzinny)',
  shortName: '🏡 Dom Rodziców',
  address: 'ul. Słoneczna 12, Stare Miasto',
  district: 'Stare Miasto (Dzielnica Rodzinna)',
  bounds: HOUSE_BOUNDS,
  doorSide: 'south',
  doorX: DOOR_X,
  doorY: DOOR_Y,
  doorWidth: DOOR_WIDTH,
  doorInsidePos: DOOR_INSIDE_POS,
  doorOutsidePos: DOOR_OUTSIDE_POS,
  hallwayPos: HALLWAY_POS,
  couchSeatPos: COUCH_SEAT_POS,
  couchApproachPos: COUCH_APPROACH_POS,
  sofaRect: sRect(92, 94, 124, 42),
  coffeeTableRect: sRect(118, 174, 72, 28),
  tableHotspotPos: { x: MC_DX + 154, y: MC_DY + 188 },
  tvStandRect: sRect(106, 234, 96, 24),
  lampRect: sRect(54, 50, 24, 24),
  bedRect: sRect(364, 52, 124, 86),
  bedHotspotPos: { x: MC_DX + 420, y: MC_DY + 125 },
  nightstandRect: sRect(334, 54, 24, 28),
  kitchenRightRect: sRect(452, 214, 42, 86),
  kitchenBottomRect: sRect(348, 266, 104, 34),
  fridgeRect: sRect(454, 216, 38, 34),
  fridgeHotspotPos: { x: MC_DX + 434, y: MC_DY + 246 },
  wcRect: sRect(252, 44, 62, 52),
  wcHotspotPos: { x: MC_DX + 283, y: MC_DY + 112 },
  partitionSegments: [
    sRect(318, 42, 10, 112),
    sRect(318, 216, 10, 88),
  ],
  wallSegments: [
    sRect(36, 30, 472, 12),
    sRect(36, 30, 12, 286),
    sRect(496, 30, 12, 286),
    sRect(36, 304, 208, 12),
    sRect(300, 304, 208, 12),
  ],
  doorwaySealRect: { x: DOOR_X - 28, y: DOOR_Y - 6, w: 56, h: 12 },
  furnitureColliders: [
    sRect(92, 94, 124, 42), // 0: sofa
    sRect(118, 174, 72, 28), // coffee table
    sRect(106, 234, 96, 24), // TV stand
    sRect(54, 50, 24, 24), // lamp
    sRect(364, 52, 124, 86), // bed
    sRect(334, 54, 24, 28), // nightstand
    sRect(452, 214, 42, 86), // right kitchen
    sRect(348, 266, 104, 34), // bottom kitchen
    sRect(252, 44, 62, 52), // bathroom / WC
  ],
  walkPoint: { x: DOOR_X, y: NORTH_SIDEWALK_Y },
  curbPoint: { x: DOOR_X, y: NORTH_SIDEWALK_Y },
  drivewaySpot: { x: MC_DX + 562, y: MC_DY + 266, angle: Math.PI / 2 },
  roofHex: '#475569',
  facadeHex: '#f1f5f9',
  accentHex: '#3b82f6',
  floorsLabel: 'DOM RODZINNY · UL. SŁONECZNA 12',
  hasPool: false,
  hasGarden: true,
};

export const PARENTS_CAR_PARKING_SPOT = {
  x: MC_DX + 632,
  y: MC_DY + 262,
  angle: Math.PI / 2,
};

function buildResidentialHomeLayout(b: CityResidentialBuilding): HomeWorldLayout {
  const propId = b.propertyIds[0];
  const spec = getPropertyById(propId);
  const { rect, doorX, doorY, doorWidth, doorSide } = b;
  const isSouthDoor = doorSide === 'south';
  const t = 10;
  const halfDoor = doorWidth / 2;
  const leftGapEnd = Math.max(rect.x + t, doorX - halfDoor);
  const rightGapStart = Math.min(rect.x + rect.w - t, doorX + halfDoor);

  const partX = rect.x + Math.round(rect.w * 0.61);
  const leftZoneW = partX - rect.x;
  const rightZoneW = rect.x + rect.w - (partX + t);

  const wcW = 48;
  const wcH = 44;
  const wcX = partX - wcW - 2;
  const wcY = isSouthDoor ? rect.y + 12 : rect.y + rect.h - wcH - 12;
  const wcRect: Rect = { x: wcX, y: wcY, w: wcW, h: wcH };
  const wcHotspotPos: Vec2 = {
    x: Math.round(wcX + wcW / 2),
    y: isSouthDoor ? wcY + wcH + 14 : wcY - 14,
  };

  const sofaW = Math.min(120, Math.max(88, Math.round(leftZoneW * 0.48)));
  const sofaH = 38;
  const sofaX = Math.max(
    rect.x + 38,
    Math.min(rect.x + Math.round((leftZoneW - sofaW) * 0.25), wcX - sofaW - 8)
  );
  const sofaY = isSouthDoor ? rect.y + 22 : rect.y + rect.h - 58;

  const tableW = Math.min(72, Math.max(54, Math.round(sofaW * 0.62)));
  const tableH = 24;
  const tableX = sofaX + Math.round((sofaW - tableW) / 2);
  const tableY = isSouthDoor ? sofaY + sofaH + 18 : sofaY - 44;

  const tvW = Math.min(96, Math.max(74, Math.round(sofaW * 0.78)));
  const tvH = 22;
  const tvX = sofaX + Math.round((sofaW - tvW) / 2);
  const tvY = isSouthDoor ? rect.y + rect.h - 42 : rect.y + 20;

  const lampRect: Rect = {
    x: rect.x + 16,
    y: isSouthDoor ? rect.y + 18 : rect.y + rect.h - 40,
    w: 22,
    h: 22,
  };

  const kitchenRightRect: Rect = {
    x: rect.x + rect.w - 44,
    y: isSouthDoor ? rect.y + rect.h - 88 : rect.y + 16,
    w: 32,
    h: 72,
  };
  const kitchenBottomRect: Rect = {
    x: Math.max(partX + 26, rect.x + rect.w - 118),
    y: isSouthDoor ? rect.y + rect.h - 44 : rect.y + 16,
    w: 74,
    h: 28,
  };
  const fridgeRect: Rect = {
    x: kitchenRightRect.x,
    y: isSouthDoor ? kitchenRightRect.y + 4 : kitchenRightRect.y + 38,
    w: 32,
    h: 30,
  };
  const fridgeHotspotPos: Vec2 = { x: fridgeRect.x - 16, y: fridgeRect.y + 14 };

  const bedW = Math.min(118, Math.max(82, Math.round(rightZoneW * 0.62)));
  const bedH = Math.min(82, Math.max(66, Math.round(rect.h * 0.34)));
  const bedX = rect.x + rect.w - bedW - 18;
  const bedY = isSouthDoor ? rect.y + 18 : rect.y + rect.h - bedH - 18;
  const nightstandRect: Rect = { x: Math.max(partX + 18, bedX - 28), y: bedY + 6, w: 22, h: 24 };

  const partitionSegments: [Rect, Rect] = [
    { x: partX, y: rect.y + 10, w: 10, h: 52 },
    { x: partX, y: rect.y + rect.h - 68, w: 10, h: 58 },
  ];

  const wallSegments: Rect[] = isSouthDoor
    ? [
        { x: rect.x, y: rect.y, w: t, h: rect.h },
        { x: rect.x + rect.w - t, y: rect.y, w: t, h: rect.h },
        { x: rect.x, y: rect.y, w: rect.w, h: t },
        { x: rect.x, y: rect.y + rect.h - t, w: Math.max(10, leftGapEnd - rect.x), h: t },
        {
          x: rightGapStart,
          y: rect.y + rect.h - t,
          w: Math.max(10, rect.x + rect.w - rightGapStart),
          h: t,
        },
      ]
    : [
        { x: rect.x, y: rect.y, w: t, h: rect.h },
        { x: rect.x + rect.w - t, y: rect.y, w: t, h: rect.h },
        { x: rect.x, y: rect.y + rect.h - t, w: rect.w, h: t },
        { x: rect.x, y: rect.y, w: Math.max(10, leftGapEnd - rect.x), h: t },
        {
          x: rightGapStart,
          y: rect.y,
          w: Math.max(10, rect.x + rect.w - rightGapStart),
          h: t,
        },
      ];

  const sofaRect: Rect = { x: sofaX, y: sofaY, w: sofaW, h: sofaH };
  const coffeeTableRect: Rect = { x: tableX, y: tableY, w: tableW, h: tableH };
  const tvStandRect: Rect = { x: tvX, y: tvY, w: tvW, h: tvH };
  const bedRect: Rect = { x: bedX, y: bedY, w: bedW, h: bedH };

  return {
    key: propId,
    isParentsHome: false,
    propertyId: propId,
    buildingId: b.id,
    name: spec.name,
    shortName: spec.shortName,
    address: b.address,
    district: b.district,
    bounds: rect,
    doorSide,
    doorX,
    doorY,
    doorWidth,
    doorInsidePos: { x: doorX, y: isSouthDoor ? doorY - 30 : doorY + 30 },
    doorOutsidePos: { x: doorX, y: isSouthDoor ? doorY + 26 : doorY - 26 },
    hallwayPos: { x: doorX, y: isSouthDoor ? doorY - 64 : doorY + 64 },
    couchSeatPos: { x: Math.round(sofaX + sofaW / 2), y: Math.round(sofaY + sofaH / 2) },
    couchApproachPos: {
      x: Math.round(sofaX + sofaW / 2),
      y: isSouthDoor ? sofaY + sofaH + 14 : sofaY - 14,
    },
    sofaRect,
    coffeeTableRect,
    tableHotspotPos: { x: Math.round(tableX + tableW / 2), y: Math.round(tableY + tableH / 2) },
    tvStandRect,
    lampRect,
    bedRect,
    bedHotspotPos: {
      x: Math.round(bedX + bedW / 2),
      y: isSouthDoor ? bedY + bedH + 12 : bedY - 12,
    },
    nightstandRect,
    kitchenRightRect,
    kitchenBottomRect,
    fridgeRect,
    fridgeHotspotPos,
    wcRect,
    wcHotspotPos,
    partitionSegments,
    wallSegments,
    doorwaySealRect: {
      x: doorX - halfDoor,
      y: isSouthDoor ? doorY - 10 : doorY - 4,
      w: doorWidth,
      h: 14,
    },
    furnitureColliders: [
      sofaRect, // 0: sofa!
      coffeeTableRect,
      tvStandRect,
      lampRect,
      bedRect,
      nightstandRect,
      kitchenRightRect,
      kitchenBottomRect,
      wcRect,
    ],
    walkPoint: b.walkPoint,
    curbPoint: b.curbPoint,
    drivewaySpot: b.carParkSpot,
    roofHex: b.roofHex,
    facadeHex: b.facadeHex,
    accentHex: b.accentHex,
    floorsLabel: b.floorsLabel,
    hasPool: spec.hasPool,
    hasGarden: spec.hasGarden,
  };
}

export const RESIDENTIAL_HOME_LAYOUTS: HomeWorldLayout[] = CITY_RESIDENTIAL_BUILDINGS.map(
  buildResidentialHomeLayout
);

const RESIDENTIAL_LAYOUT_BY_PROPERTY_ID = new Map<PropertyId, HomeWorldLayout>(
  RESIDENTIAL_HOME_LAYOUTS.filter((l): l is HomeWorldLayout & { propertyId: PropertyId } => l.propertyId !== null).map(
    (l) => [l.propertyId, l]
  )
);

const RESIDENTIAL_LAYOUT_BY_BUILDING_ID = new Map<string, HomeWorldLayout>(
  RESIDENTIAL_HOME_LAYOUTS.map((l) => [l.buildingId, l])
);

export function getHomeLayoutForPropertyId(propertyId?: PropertyId | string | null): HomeWorldLayout {
  if (propertyId && RESIDENTIAL_LAYOUT_BY_PROPERTY_ID.has(propertyId as PropertyId)) {
    return RESIDENTIAL_LAYOUT_BY_PROPERTY_ID.get(propertyId as PropertyId)!;
  }
  return RESIDENTIAL_HOME_LAYOUTS[0];
}

export function getHomeLayoutForBuildingId(buildingId?: string | null): HomeWorldLayout | null {
  if (!buildingId) return null;
  if (buildingId === PARENTS_HOME_ID) return PARENTS_HOME_WORLD_LAYOUT;
  return RESIDENTIAL_LAYOUT_BY_BUILDING_ID.get(buildingId) ?? null;
}

export function getAllHomeLayouts(): HomeWorldLayout[] {
  return [PARENTS_HOME_WORLD_LAYOUT, ...RESIDENTIAL_HOME_LAYOUTS];
}

export function getParentsHomeWorldLayout(
  save?: {
    familyProfile?: {
      residence?: {
        buildingId?: string;
        address?: string;
      };
    };
  } | null
): HomeWorldLayout {
  const bId = save?.familyProfile?.residence?.buildingId;
  if (bId && bId !== PARENTS_HOME_ID) {
    const l = getHomeLayoutForBuildingId(bId);
    if (l) {
      return {
        ...l,
        isParentsHome: true,
        shortName: `🏡 Dom Rodziców`,
        name: `Dom Rodziców · ${save?.familyProfile?.residence?.address || l.address}`,
      };
    }
  }
  return PARENTS_HOME_WORLD_LAYOUT;
}

export function getActiveHomeWorldLayout(
  save?: {
    adulthoodHousing?: {
      livingStatus?: string;
      activeRentalPropertyId?: PropertyId | null;
      kickedOutByParents?: boolean;
    };
    realEstate?: {
      propertyId?: PropertyId;
      mode?: string;
      ownedPropertyIds?: PropertyId[];
    };
    familyProfile?: {
      residence?: {
        buildingId?: string;
        address?: string;
      };
    };
  } | null
): HomeWorldLayout {
  if (!save) return PARENTS_HOME_WORLD_LAYOUT;
  const resolveParentsLayout = (): HomeWorldLayout => getParentsHomeWorldLayout(save);
  const ah = save.adulthoodHousing;
  const re = save.realEstate;
  if (ah?.livingStatus === 'parents') {
    return resolveParentsLayout();
  }
  if (ah?.livingStatus === 'rented') {
    const pid = ah.activeRentalPropertyId || re?.propertyId;
    return getHomeLayoutForPropertyId(pid);
  }
  if (ah?.livingStatus === 'owned') {
    const pid = re?.propertyId || re?.ownedPropertyIds?.[0];
    return getHomeLayoutForPropertyId(pid);
  }
  if (ah?.livingStatus === 'homeless') {
    return resolveParentsLayout();
  }
  if (re && (re.mode === 'owned' || (re.propertyId && re.propertyId !== 'dirty_old_block'))) {
    return getHomeLayoutForPropertyId(re.propertyId);
  }
  return resolveParentsLayout();
}

export function isPointInsideHomeLayout(x: number, y: number, layout: HomeWorldLayout): boolean {
  return (
    x > layout.bounds.x + 6 &&
    x < layout.bounds.x + layout.bounds.w - 6 &&
    y > layout.bounds.y + 6 &&
    y < layout.bounds.y + layout.bounds.h - 6
  );
}

export function getHomeLayoutAtPoint(x: number, y: number): HomeWorldLayout | null {
  if (isPointInsideHomeLayout(x, y, PARENTS_HOME_WORLD_LAYOUT)) {
    return PARENTS_HOME_WORLD_LAYOUT;
  }
  for (const l of RESIDENTIAL_HOME_LAYOUTS) {
    if (isPointInsideHomeLayout(x, y, l)) {
      return l;
    }
  }
  return null;
}

export function getAccessibleHomeBuildingIds(
  save?: {
    adulthoodHousing?: {
      livingStatus?: string;
      activeRentalPropertyId?: PropertyId | null;
      kickedOutByParents?: boolean;
    };
    realEstate?: {
      propertyId?: PropertyId;
      mode?: string;
      ownedPropertyIds?: PropertyId[];
    };
    familyProfile?: {
      residence?: {
        buildingId?: string;
      };
    };
  } | null
): Set<string> {
  const ids = new Set<string>();
  const ah = save?.adulthoodHousing;
  const re = save?.realEstate;
  // Parents' home remains permanently visitable unless homeless or kicked out without reconciliation
  if (ah?.livingStatus !== 'homeless' && (!ah?.kickedOutByParents || ah?.livingStatus === 'parents')) {
    const parentsBuildingId = save?.familyProfile?.residence?.buildingId || PARENTS_HOME_ID;
    ids.add(parentsBuildingId);
  }
  if (ah?.livingStatus === 'rented') {
    const pid = ah.activeRentalPropertyId || re?.propertyId;
    if (pid) ids.add(getHomeLayoutForPropertyId(pid).buildingId);
  } else if (ah?.livingStatus === 'owned' && re?.propertyId) {
    ids.add(getHomeLayoutForPropertyId(re.propertyId).buildingId);
  } else if (!ah?.livingStatus && re?.propertyId) {
    ids.add(getHomeLayoutForPropertyId(re.propertyId).buildingId);
  }
  if (re?.ownedPropertyIds) {
    for (const pid of re.ownedPropertyIds) {
      ids.add(getHomeLayoutForPropertyId(pid).buildingId);
    }
  }
  if (ah?.activeRentalPropertyId) {
    ids.add(getHomeLayoutForPropertyId(ah.activeRentalPropertyId).buildingId);
  }
  return ids;
}

// South side: 11 Brand Dealerships ("Aleja Salonów")
export const LIVE_DEALERSHIPS: LiveDealershipSpec[] = [
  {
    id: 'dealer_audi',
    brand: 'Audi',
    title: 'Salon Audi',
    rect: sRect(108, 710, 254, 250),
    entrance: sPt(235, 690),
    curbPoint: sPt(235, 602),
    customerParkSpot: { x: MC_DX + 158, y: MC_DY + 666, angle: -Math.PI / 2 },
    roofHex: '#181c24',
    facadeHex: '#272c38',
    accentHex: '#e2e8f0',
    textHex: '#f8fafc',
    displayCarColors: ['#cbd5e1', '#1e293b', '#dc2626'],
  },
  {
    id: 'dealer_mercedes',
    brand: 'Mercedes-Benz',
    title: 'Salon Mercedes-Benz',
    rect: sRect(376, 710, 254, 250),
    entrance: sPt(503, 690),
    curbPoint: sPt(503, 602),
    customerParkSpot: { x: MC_DX + 426, y: MC_DY + 666, angle: -Math.PI / 2 },
    roofHex: '#0c111d',
    facadeHex: '#171f31',
    accentHex: '#cbd5e1',
    textHex: '#f8fafc',
    displayCarColors: ['#0f172a', '#e2e8f0', '#334155'],
  },
  {
    id: 'dealer_bmw',
    brand: 'BMW',
    title: 'Salon BMW',
    rect: sRect(644, 710, 254, 250),
    entrance: sPt(771, 690),
    curbPoint: sPt(771, 602),
    customerParkSpot: { x: MC_DX + 694, y: MC_DY + 666, angle: -Math.PI / 2 },
    roofHex: '#f1f5f9',
    facadeHex: '#e2e8f0',
    accentHex: '#2563eb',
    textHex: '#0f172a',
    displayCarColors: ['#1d4ed8', '#f8fafc', '#111827'],
  },
  {
    id: 'dealer_vw',
    brand: 'Volkswagen',
    title: 'Salon Volkswagen',
    rect: sRect(912, 710, 254, 250),
    entrance: sPt(1039, 690),
    curbPoint: sPt(1039, 602),
    customerParkSpot: { x: MC_DX + 962, y: MC_DY + 666, angle: -Math.PI / 2 },
    roofHex: '#1e3a8a',
    facadeHex: '#1d4ed8',
    accentHex: '#ffffff',
    textHex: '#ffffff',
    displayCarColors: ['#38bdf8', '#f8fafc', '#475569'],
  },
  {
    id: 'dealer_renault',
    brand: 'Renault',
    title: 'Salon Renault',
    rect: sRect(1180, 710, 254, 250),
    entrance: sPt(1307, 690),
    curbPoint: sPt(1307, 602),
    customerParkSpot: { x: MC_DX + 1230, y: MC_DY + 666, angle: -Math.PI / 2 },
    roofHex: '#18181b',
    facadeHex: '#27272a',
    accentHex: '#facc15',
    textHex: '#fef08a',
    displayCarColors: ['#eab308', '#dc2626', '#f8fafc'],
  },
  {
    id: 'dealer_porsche',
    brand: 'Porsche',
    title: 'Salon Porsche',
    rect: sRect(1448, 710, 254, 250),
    entrance: sPt(1575, 690),
    curbPoint: sPt(1575, 602),
    customerParkSpot: { x: MC_DX + 1498, y: MC_DY + 666, angle: -Math.PI / 2 },
    roofHex: '#12100d',
    facadeHex: '#1f1b14',
    accentHex: '#d4af37',
    textHex: '#f5d77f',
    displayCarColors: ['#f59e0b', '#ef4444', '#10b981'],
  },
  {
    id: 'dealer_toyota',
    brand: 'Toyota',
    title: 'Salon Toyota',
    rect: sRect(1716, 710, 254, 250),
    entrance: sPt(1843, 690),
    curbPoint: sPt(1843, 602),
    customerParkSpot: { x: MC_DX + 1766, y: MC_DY + 666, angle: -Math.PI / 2 },
    roofHex: '#18181b',
    facadeHex: '#27272a',
    accentHex: '#eb0a1e',
    textHex: '#f8fafc',
    displayCarColors: ['#eb0a1e', '#f8fafc', '#1e293b'],
  },
  {
    id: 'dealer_rolls_royce',
    brand: 'Rolls-Royce',
    title: 'Salon Rolls-Royce',
    rect: sRect(1984, 710, 254, 250),
    entrance: sPt(2111, 690),
    curbPoint: sPt(2111, 602),
    customerParkSpot: { x: MC_DX + 2034, y: MC_DY + 666, angle: -Math.PI / 2 },
    roofHex: '#09090b',
    facadeHex: '#1c1917',
    accentHex: '#e2e8f0',
    textHex: '#fafaf9',
    displayCarColors: ['#09090b', '#f8fafc', '#14532d'],
  },
  {
    id: 'dealer_ferrari',
    brand: 'Ferrari',
    title: 'Salon Ferrari',
    rect: sRect(5465, 710, 300, 250),
    entrance: sPt(5615, 690),
    curbPoint: sPt(5615, 602),
    customerParkSpot: { x: MC_DX + 5520, y: MC_DY + 666, angle: -Math.PI / 2 },
    roofHex: '#450a0a',
    facadeHex: '#7f1d1d',
    accentHex: '#facc15',
    textHex: '#fef08a',
    displayCarColors: ['#d40000', '#facc15', '#f8fafc'],
  },
  {
    id: 'dealer_lamborghini',
    brand: 'Lamborghini',
    title: 'Salon Lamborghini',
    rect: sRect(5790, 710, 300, 250),
    entrance: sPt(5940, 690),
    curbPoint: sPt(5940, 602),
    customerParkSpot: { x: MC_DX + 5845, y: MC_DY + 666, angle: -Math.PI / 2 },
    roofHex: '#09090b',
    facadeHex: '#18181b',
    accentHex: '#d4af37',
    textHex: '#fde047',
    displayCarColors: ['#f97316', '#65d61a', '#eab308'],
  },
  {
    id: 'dealer_maserati',
    brand: 'Maserati',
    title: 'Salon Maserati',
    rect: sRect(6115, 710, 300, 250),
    entrance: sPt(6265, 690),
    curbPoint: sPt(6265, 602),
    customerParkSpot: { x: MC_DX + 6170, y: MC_DY + 666, angle: -Math.PI / 2 },
    roofHex: '#0c192c',
    facadeHex: '#172554',
    accentHex: '#38bdf8',
    textHex: '#e0f2fe',
    displayCarColors: ['#1e40af', '#0ea5e9', '#f8fafc'],
  },
];

export const LIVE_LOCATIONS: LiveLocationSpec[] = [
  {
    id: 'home',
    name: 'Mój Dom (Aktualne miejsce zamieszkania)',
    shortName: 'Mój Dom',
    category: 'home',
    side: 'north',
    buildingRect: HOUSE_BOUNDS,
    walkPoint: { x: DOOR_X, y: NORTH_SIDEWALK_Y },
    curbPoint: { x: DOOR_X, y: NORTH_SIDEWALK_Y },
    carParkSpot: { x: MC_DX + 562, y: MC_DY + 266, angle: Math.PI / 2 },
    icon: '🏠',
  },
  {
    id: 'parents_home',
    name: 'Dom Rodziców · ul. Słoneczna 12',
    shortName: '🏡 Dom Rodziców',
    category: 'home',
    side: 'north',
    buildingRect: HOUSE_BOUNDS,
    walkPoint: { x: DOOR_X, y: NORTH_SIDEWALK_Y },
    curbPoint: { x: DOOR_X, y: NORTH_SIDEWALK_Y },
    carParkSpot: { x: MC_DX + 562, y: MC_DY + 266, angle: Math.PI / 2 },
    icon: '🏡',
  },
  {
    id: 'real_estate',
    name: 'Biuro Nieruchomości „Domy.pl”',
    shortName: 'Biuro Nieruchomości',
    category: 'service',
    side: 'north',
    buildingRect: REAL_ESTATE_RECT,
    walkPoint: { x: MC_DX + 1158, y: NORTH_SIDEWALK_Y },
    curbPoint: { x: MC_DX + 1158, y: NORTH_SIDEWALK_Y },
    carParkSpot: { x: MC_DX + 1126, y: MC_DY + 346, angle: 0 },
    icon: '🏢',
  },
  {
    id: 'clothing_shop',
    name: 'Sklep Odzieżowy „ModaLab”',
    shortName: '👕 Sklep Odzieżowy',
    category: 'service',
    side: 'north',
    buildingRect: CLOTHING_SHOP_RECT,
    walkPoint: { x: MC_DX + 1315, y: NORTH_SIDEWALK_Y },
    curbPoint: { x: MC_DX + 1315, y: NORTH_SIDEWALK_Y },
    carParkSpot: { x: MC_DX + 1283, y: MC_DY + 346, angle: 0 },
    icon: '👕',
  },
  {
    id: 'bike_shop',
    name: 'Sklep Rowerowy „VeloLab”',
    shortName: '🚲 Sklep Rowerowy',
    category: 'service',
    side: 'north',
    buildingRect: BIKE_SHOP_RECT,
    walkPoint: { x: MC_DX + 1472, y: NORTH_SIDEWALK_Y },
    curbPoint: { x: MC_DX + 1472, y: NORTH_SIDEWALK_Y },
    carParkSpot: { x: MC_DX + 1440, y: MC_DY + 346, angle: 0 },
    icon: '🚲',
  },
  {
    id: 'zabka',
    name: 'Sklep Żabka',
    shortName: 'Żabka',
    category: 'service',
    side: 'north',
    buildingRect: ZABKA_RECT,
    walkPoint: { x: MC_DX + 1614, y: NORTH_SIDEWALK_Y },
    curbPoint: { x: MC_DX + 1614, y: NORTH_SIDEWALK_Y },
    carParkSpot: { x: MC_DX + 1592, y: MC_DY + 346, angle: 0 },
    icon: '🛒',
  },
  ...EXTRA_ZABKA_STORES.map((z): LiveLocationSpec => ({
    id: z.id,
    name: z.name,
    shortName: z.shortName,
    category: 'service',
    side: z.doorSide === 'south' ? 'north' : 'south',
    buildingRect: z.rect,
    walkPoint: z.walkPoint,
    curbPoint: z.curbPoint,
    carParkSpot: z.carParkSpot,
    icon: '🛒',
  })),
  {
    id: 'cygan_alley',
    name: '🕶️ Cygan (Zaułek za Żabką)',
    shortName: '🕶️ Cygan (za Żabką)',
    category: 'service',
    side: 'north',
    buildingRect: CYGAN_ALLEY_RECT,
    walkPoint: { x: CYGAN_INTERACT_POS.x, y: CYGAN_INTERACT_POS.y },
    curbPoint: { x: CYGAN_ALLEY_PASSAGE_X, y: NORTH_SIDEWALK_Y },
    carParkSpot: { x: MC_DX + 1664, y: MC_DY + 346, angle: 0 },
    icon: '🕶️',
  },
  {
    id: 'gsm_shop',
    name: 'Sklep i Serwis GSM „ElektroLab”',
    shortName: '📱 Sklep GSM',
    category: 'service',
    side: 'north',
    buildingRect: GSM_SHOP_RECT,
    walkPoint: { x: MC_DX + 1786, y: NORTH_SIDEWALK_Y },
    curbPoint: { x: MC_DX + 1786, y: NORTH_SIDEWALK_Y },
    carParkSpot: { x: MC_DX + 1754, y: MC_DY + 346, angle: 0 },
    icon: '📱',
  },
  {
    id: 'militaria',
    name: 'Sklep Taktyczny „Militaria 18+”',
    shortName: '🪖 Sklep Militaria',
    category: 'service',
    side: 'north',
    buildingRect: MILITARIA_RECT,
    walkPoint: { x: MC_DX + 1943, y: NORTH_SIDEWALK_Y },
    curbPoint: { x: MC_DX + 1943, y: NORTH_SIDEWALK_Y },
    carParkSpot: { x: MC_DX + 1911, y: MC_DY + 346, angle: 0 },
    icon: '🪖',
  },
  {
    id: 'gas_station',
    name: 'Stacja Paliw ORLEN (24/7)',
    shortName: 'Stacja Paliw',
    category: 'service',
    side: 'north',
    buildingRect: GAS_STATION_RECT,
    walkPoint: { x: MC_DX + 2197, y: NORTH_SIDEWALK_Y },
    curbPoint: { x: MC_DX + 2197, y: NORTH_SIDEWALK_Y },
    carParkSpot: { x: MC_DX + 2197, y: MC_DY + 336, angle: 0 },
    icon: '⛽',
  },
  {
    id: 'watch_shop',
    name: 'Salon Zegarków „Chrono Lux”',
    shortName: '⌚ Salon Zegarków',
    category: 'service',
    side: 'north',
    buildingRect: WATCH_SHOP_RECT,
    walkPoint: { x: MC_DX + 2459, y: NORTH_SIDEWALK_Y },
    curbPoint: { x: MC_DX + 2459, y: NORTH_SIDEWALK_Y },
    carParkSpot: { x: MC_DX + 2428, y: MC_DY + 346, angle: 0 },
    icon: '⌚',
  },
  {
    id: 'luxury_clothing_shop',
    name: 'Prestiżowy Butik „Atelier Prestige”',
    shortName: '👑 Butik Prestiżowy',
    category: 'service',
    side: 'north',
    buildingRect: LUXURY_CLOTHING_RECT,
    walkPoint: { x: MC_DX + 2633, y: NORTH_SIDEWALK_Y },
    curbPoint: { x: MC_DX + 2633, y: NORTH_SIDEWALK_Y },
    carParkSpot: { x: MC_DX + 2602, y: MC_DY + 346, angle: 0 },
    icon: '👑',
  },
  {
    id: 'atm_bank',
    name: 'Oddział mBank & Bankomat Ekspresowy 24/7',
    shortName: '🏧 Bankomat i mBank',
    category: 'service',
    side: 'north',
    buildingRect: ATM_BANK_RECT,
    walkPoint: { x: MC_DX + 2815, y: NORTH_SIDEWALK_Y },
    curbPoint: { x: MC_DX + 2815, y: NORTH_SIDEWALK_Y },
    carParkSpot: { x: MC_DX + 2785, y: MC_DY + 346, angle: 0 },
    icon: '🏧',
  },
  {
    id: 'city_park',
    name: 'Park Miejski & Fontanna Centralna',
    shortName: '🌳 Park Miejski',
    category: 'service',
    side: 'north',
    buildingRect: CITY_PARK_RECT,
    walkPoint: { x: MC_DX + 3138, y: NORTH_SIDEWALK_Y },
    curbPoint: { x: MC_DX + 3138, y: NORTH_SIDEWALK_Y },
    carParkSpot: { x: MC_DX + 3100, y: MC_DY + 346, angle: 0 },
    icon: '🌳',
  },
  {
    id: 'skyline_tower',
    name: 'Apartamentowiec VIP „Skyline Tower” (Penthousy)',
    shortName: '🏙️ Skyline Tower VIP',
    category: 'service',
    side: 'north',
    buildingRect: SKYLINE_TOWER_RECT,
    walkPoint: { x: MC_DX + 4122, y: NORTH_SIDEWALK_Y },
    curbPoint: { x: MC_DX + 4122, y: NORTH_SIDEWALK_Y },
    carParkSpot: { x: MC_DX + 4080, y: MC_DY + 346, angle: 0 },
    icon: '🏙️',
  },
  {
    id: 'nbp_bank',
    name: 'Narodowy Bank Polski (NBP) — Wpłaty bez limitu 0%',
    shortName: '🏛️ Narodowy Bank Polski (NBP)',
    category: 'service',
    side: 'north',
    buildingRect: NBP_BANK_RECT,
    walkPoint: { x: MC_DX + 4445, y: NORTH_SIDEWALK_Y },
    curbPoint: { x: MC_DX + 4445, y: NORTH_SIDEWALK_Y },
    carParkSpot: { x: MC_DX + 4445, y: MC_DY + 342, angle: 0 },
    icon: '🏛️',
  },
  {
    id: 'nightclub',
    name: 'Klub Nocny „Mirage & Onyx VIP”',
    shortName: '💃 Kluby Nocne VIP',
    category: 'service',
    side: 'south',
    buildingRect: NIGHTCLUB_BUILDING_RECT,
    walkPoint: sPt(2480, 690),
    curbPoint: { x: MC_DX + 2480, y: SOUTH_SIDEWALK_Y },
    carParkSpot: { x: MC_DX + 2430, y: MC_DY + 666, angle: -Math.PI / 2 },
    icon: '💃',
  },
  {
    id: 'luxury_hotel',
    name: 'Hotel 7★ „Imperial Sovereign Palace” (do 250k/noc)',
    shortName: '🏨 Hotele VIP (100k+)',
    category: 'service',
    side: 'south',
    buildingRect: LUXURY_HOTEL_BUILDING_RECT,
    walkPoint: sPt(2750, 690),
    curbPoint: { x: MC_DX + 2750, y: SOUTH_SIDEWALK_Y },
    carParkSpot: { x: MC_DX + 2700, y: MC_DY + 666, angle: -Math.PI / 2 },
    icon: '🏨',
  },
  {
    id: 'casino_royal',
    name: 'Kasyno Royal 18+ & High-Roller Lounge',
    shortName: '🎰 Kasyno Royal 18+',
    category: 'service',
    side: 'south',
    buildingRect: CASINO_ROYAL_RECT,
    walkPoint: sPt(3035, 690),
    curbPoint: { x: MC_DX + 3035, y: SOUTH_SIDEWALK_Y },
    carParkSpot: { x: MC_DX + 2980, y: MC_DY + 666, angle: -Math.PI / 2 },
    icon: '🎰',
  },
  {
    id: 'chop_shop_dock',
    name: 'Port Przemysłowy & Punkt Przeładunkowy Dziupli',
    shortName: '🏚️ Port / Dziupla',
    category: 'service',
    side: 'south',
    buildingRect: CHOP_SHOP_DOCK_RECT,
    walkPoint: sPt(3335, 690),
    curbPoint: { x: MC_DX + 3335, y: SOUTH_SIDEWALK_Y },
    carParkSpot: { x: MC_DX + 3280, y: MC_DY + 666, angle: -Math.PI / 2 },
    icon: '🏚️',
  },
  {
    id: 'marina_promenade',
    name: 'Bulwar Nadmorski & Marina Jachtowa VIP',
    shortName: '🛥️ Marina Jachtowa',
    category: 'service',
    side: 'south',
    buildingRect: MARINA_PROMENADE_RECT,
    walkPoint: sPt(3920, 685),
    curbPoint: { x: MC_DX + 3920, y: SOUTH_SIDEWALK_Y },
    carParkSpot: { x: MC_DX + 3860, y: MC_DY + 666, angle: -Math.PI / 2 },
    icon: '🛥️',
  },
  {
    id: 'cafe_bulwar',
    name: 'Kawiarnia „Cafe Bulwar” — Spotkania ze Znajomymi',
    shortName: '☕ Cafe Bulwar (Znajomi)',
    category: 'service',
    side: 'south',
    buildingRect: CAFE_BULWAR_RECT,
    walkPoint: { x: MC_DX + 1310, y: SOUTH_BLVD_SOUTH_WALK_Y },
    curbPoint: { x: MC_DX + 1310, y: SOUTH_BLVD_SOUTH_WALK_Y },
    carParkSpot: { x: MC_DX + 1250, y: MC_DY + 1230, angle: Math.PI / 2 },
    icon: '☕',
  },
  {
    id: 'hospital',
    name: 'Szpital Miejski & SOR 24/7 — Leczenie i Detoks',
    shortName: '🏥 Szpital Miejski 24/7',
    category: 'service',
    side: 'north',
    buildingRect: HOSPITAL_RECT,
    walkPoint: { x: MC_DX + 4755, y: NORTH_SIDEWALK_Y },
    curbPoint: { x: MC_DX + 4755, y: NORTH_SIDEWALK_Y },
    carParkSpot: { x: MC_DX + 4720, y: MC_DY + 342, angle: 0 },
    icon: '🏥',
  },
  {
    id: 'police_station',
    name: 'Komenda Miejska Policji — Mandaty i Zgłoszenia',
    shortName: '🚔 Komenda Policji',
    category: 'service',
    side: 'north',
    buildingRect: POLICE_STATION_RECT,
    walkPoint: { x: MC_DX + 5180, y: NORTH_SIDEWALK_Y },
    curbPoint: { x: MC_DX + 5180, y: NORTH_SIDEWALK_Y },
    carParkSpot: { x: MC_DX + 5160, y: MC_DY + 342, angle: 0 },
    icon: '🚔',
  },
  {
    id: 'pharmacy',
    name: 'Apteka Miejska „Zdrowie 24h” — Leki OTC i e-Recepty',
    shortName: '💊 Apteka 24h',
    category: 'service',
    side: 'north',
    buildingRect: PHARMACY_RECT,
    walkPoint: { x: MC_DX + 5463, y: NORTH_SIDEWALK_Y },
    curbPoint: { x: MC_DX + 5463, y: NORTH_SIDEWALK_Y },
    carParkSpot: { x: MC_DX + 5463, y: MC_DY + 342, angle: 0 },
    icon: '💊',
  },
  {
    id: 'clinic',
    name: 'Przychodnia Miejska & Psychiatria — Wizyty i e-Recepty',
    shortName: '🩺 Przychodnia & Psychiatra',
    category: 'service',
    side: 'south',
    buildingRect: CLINIC_RECT,
    walkPoint: { x: MC_DX + 6060, y: SOUTH_BLVD_SOUTH_WALK_Y },
    curbPoint: { x: MC_DX + 6060, y: SOUTH_BLVD_SOUTH_WALK_Y },
    carParkSpot: { x: MC_DX + 6060, y: MC_DY + 1230, angle: Math.PI / 2 },
    icon: '🩺',
  },
  {
    id: 'mops',
    name: 'MOPS — Miejski Ośrodek Pomocy Społecznej',
    shortName: '🏛️ MOPS Pomoc Społeczna',
    category: 'service',
    side: 'south',
    buildingRect: MOPS_RECT,
    walkPoint: { x: MC_DX + 6314, y: SOUTH_BLVD_SOUTH_WALK_Y },
    curbPoint: { x: MC_DX + 6314, y: SOUTH_BLVD_SOUTH_WALK_Y },
    carParkSpot: { x: MC_DX + 6314, y: MC_DY + 1230, angle: Math.PI / 2 },
    icon: '🏛️',
  },
  {
    id: 'shelter',
    name: 'Schronisko dla Dorosłych „Przystań” — Nocleg i Pomoc',
    shortName: '🛏️ Schronisko Przystań',
    category: 'service',
    side: 'south',
    buildingRect: SHELTER_RECT,
    walkPoint: { x: MC_DX + 5196, y: FAR_SOUTH_NORTH_WALK_Y },
    curbPoint: { x: MC_DX + 5196, y: FAR_SOUTH_NORTH_WALK_Y },
    carParkSpot: { x: MC_DX + 5196, y: MC_DY + 1670, angle: 0 },
    icon: '🛏️',
  },
  {
    id: 'restaurant_bistro',
    name: 'Bistro „Smak Osiedla” — Obiady Domowe',
    shortName: '🍲 Bistro Smak Osiedla',
    category: 'service',
    side: 'south',
    buildingRect: RESTAURANT_BISTRO_RECT,
    walkPoint: { x: MC_DX + 1693, y: SOUTH_BLVD_SOUTH_WALK_Y },
    curbPoint: { x: MC_DX + 1693, y: SOUTH_BLVD_SOUTH_WALK_Y },
    carParkSpot: { x: MC_DX + 1680, y: MC_DY + 1230, angle: Math.PI / 2 },
    icon: '🍲',
  },
  {
    id: 'restaurant_pizzeria',
    name: 'Trattoria „Bella Napoli” — Pizza i Makarony',
    shortName: '🍕 Pizzeria Bella Napoli',
    category: 'service',
    side: 'south',
    buildingRect: RESTAURANT_PIZZERIA_RECT,
    walkPoint: { x: MC_DX + 4714, y: SOUTH_SIDEWALK_Y },
    curbPoint: { x: MC_DX + 4714, y: SOUTH_SIDEWALK_Y },
    carParkSpot: { x: MC_DX + 4700, y: MC_DY + 666, angle: -Math.PI / 2 },
    icon: '🍕',
  },
  {
    id: 'restaurant_vip',
    name: 'Restauracja Fine Dining „La Perla 5★”',
    shortName: '🍽️ Restauracja La Perla 5★',
    category: 'service',
    side: 'south',
    buildingRect: RESTAURANT_VIP_RECT,
    walkPoint: { x: MC_DX + 5095, y: SOUTH_SIDEWALK_Y },
    curbPoint: { x: MC_DX + 5095, y: SOUTH_SIDEWALK_Y },
    carParkSpot: { x: MC_DX + 5080, y: MC_DY + 666, angle: -Math.PI / 2 },
    icon: '🍽️',
  },
  {
    id: 'mega_gym',
    name: 'Titan Mega Gym 24/7 — Arena Fitness & SPA',
    shortName: '🏋️ Titan Mega Gym',
    category: 'service',
    side: 'north',
    buildingRect: MEGA_GYM_RECT,
    walkPoint: { x: MC_DX + 5920, y: NORTH_SIDEWALK_Y },
    curbPoint: { x: MC_DX + 5920, y: NORTH_SIDEWALK_Y },
    carParkSpot: { x: MC_DX + 5860, y: MC_DY + 344, angle: 0 },
    icon: '🏋️',
  },
  {
    id: 'school_campus',
    name: 'Liceum & Kampus Akademicki (Aleja Parkowa · Szkoła 18+)',
    shortName: '🏫 Szkoła · Kampus',
    category: 'service',
    side: 'south',
    buildingRect: SCHOOL_BUILDING_RECT,
    walkPoint: sPt(5950, 2108),
    curbPoint: { x: MC_DX + 5950, y: FAR_SOUTH_SOUTH_WALK_Y },
    carParkSpot: { x: MC_DX + 5790, y: MC_DY + 1930, angle: Math.PI / 2 },
    icon: '🏫',
  },
  {
    id: 'highway_mop',
    name: 'MOP A2 ORLEN & Zajazd Autostradowy',
    shortName: '🛣️ MOP A2 & Zajazd',
    category: 'service',
    side: 'north',
    buildingRect: HIGHWAY_MOP_RECT,
    walkPoint: sPt(9400, 3392),
    curbPoint: sPt(9400, 3440),
    carParkSpot: { x: MC_DX + 9400, y: MC_DY + 3402, angle: 0 },
    icon: '🛣️',
  },
  {
    id: 'auto_centrum_a2',
    name: 'Centrum Auto A2 — ASO, Mechanik, Tuning & Gwarancje (Autostrada / Wieś)',
    shortName: '🔧 Centrum Auto A2 (ASO & Tuning)',
    category: 'service',
    side: 'north',
    buildingRect: AUTO_CENTRUM_RECT,
    walkPoint: sPt(14440, 3328),
    curbPoint: sPt(14440, 3448),
    carParkSpot: { x: MC_DX + 14240, y: MC_DY + 3348, angle: 0 },
    icon: '🔧',
  },
  {
    id: 'inpost_depot',
    name: 'InPost · Centrum Logistyczne i Sortownia Paczek (Za miastem · S8)',
    shortName: '📦 InPost · Siedziba (Za miastem)',
    category: 'service',
    side: 'north',
    buildingRect: INPOST_DEPOT_RECT,
    walkPoint: sPt(7620, 966),
    curbPoint: sPt(7620, 1030),
    carParkSpot: { x: MC_DX + 7490, y: MC_DY + 970, angle: 0 },
    icon: '📦',
  },
  {
    id: 'car_meet_lot',
    name: 'Wielki Parking Podmiejski S8 · Nocne Zloty & Wyścigi Uliczne',
    shortName: '🏁 Zlot S8 · Wielki Parking',
    category: 'service',
    side: 'north',
    buildingRect: CAR_MEET_PARKING_RECT,
    walkPoint: { x: MC_DX + 8610, y: MC_DY + 560 },
    curbPoint: { x: MC_DX + 8600, y: MC_DY + 985 },
    carParkSpot: { x: MC_DX + 8610, y: MC_DY + 555, angle: -Math.PI / 2 },
    icon: '🏁',
  },
  {
    id: 'race_track',
    name: `${RACE_TRACK_NAME} · Wynajem, Wyścigi & Drift (Poza miastem · Brak AC)`,
    shortName: RACE_TRACK_SHORT_NAME,
    category: 'service',
    side: 'south',
    buildingRect: RACE_TRACK_OFFICE_RECT,
    walkPoint: RACE_TRACK_PADDOCK_INTERACT_POS,
    curbPoint: { x: 4610, y: 32510 },
    carParkSpot: RACE_TRACK_PARK_SPOT,
    icon: '🏎️',
  },
  {
    id: 'village_shop',
    name: 'Sklep Wiejski GS „u Sołtysa” (Wieś Lipowa)',
    shortName: '🏡 Sklep Wiejski GS',
    category: 'service',
    side: 'north',
    buildingRect: VILLAGE_SHOP_RECT,
    walkPoint: sPt(9960, 644),
    curbPoint: { x: MC_DX + 9960, y: VILLAGE_WB_LANE_Y },
    carParkSpot: { x: MC_DX + 9960, y: MC_DY + 692, angle: 0 },
    icon: '🌾',
  },
  {
    id: 'village_inn',
    name: 'Karczma Wiejska „Pod Dębem” (Wieś Lipowa)',
    shortName: '🍖 Karczma Pod Dębem',
    category: 'service',
    side: 'north',
    buildingRect: VILLAGE_INN_RECT,
    walkPoint: sPt(10605, 644),
    curbPoint: { x: MC_DX + 10605, y: VILLAGE_WB_LANE_Y },
    carParkSpot: { x: MC_DX + 10605, y: MC_DY + 692, angle: 0 },
    icon: '🍖',
  },
  {
    id: 'village_pond',
    name: 'Staw Lipowy & Pomost Widokowy (Wieś Lipowa)',
    shortName: '🦆 Staw Lipowy (Wieś)',
    category: 'service',
    side: 'south',
    buildingRect: VILLAGE_POND_RECT,
    walkPoint: sPt(10370, 1435),
    curbPoint: { x: MC_DX + 10370, y: VILLAGE_EB_LANE_Y },
    carParkSpot: { x: MC_DX + 10370, y: MC_DY + 1412, angle: 0 },
    icon: '🦆',
  },
  {
    id: 'gas_station_south',
    name: 'Stacja Paliw ORLEN Południe (Standard 95 & VERVA 98 Premium)',
    shortName: '⛽ ORLEN Południe (Aleja Parkowa)',
    category: 'service',
    side: 'north',
    buildingRect: GAS_STATION_SOUTH_RECT,
    walkPoint: { x: MC_DX + 5747, y: FAR_SOUTH_NORTH_WALK_Y },
    curbPoint: { x: MC_DX + 5747, y: FAR_SOUTH_NORTH_WALK_Y },
    carParkSpot: { x: MC_DX + 5747, y: MC_DY + 1640, angle: 0 },
    icon: '⛽',
  },
  {
    id: 'gas_station_village',
    name: 'Stacja Paliw ORLEN Trasa S8 / Wieś Brzozówka (Standard & Premium 98)',
    shortName: '⛽ ORLEN S8 / Brzozówka',
    category: 'service',
    side: 'north',
    buildingRect: GAS_STATION_VILLAGE_RECT,
    walkPoint: sPt(12587, 984),
    curbPoint: { x: MC_DX + 12587, y: S8_WB_LANE_0 },
    carParkSpot: { x: MC_DX + 12587, y: MC_DY + 982, angle: 0 },
    icon: '⛽',
  },
  {
    id: 'highway_mop_east',
    name: 'MOP A2 Wschód „Bursztynowy” — ORLEN 24/7 & Zajazd (Standard & VERVA 98)',
    shortName: '🛣️ MOP A2 Wschód (ORLEN)',
    category: 'service',
    side: 'north',
    buildingRect: HIGHWAY_MOP_EAST_RECT,
    walkPoint: sPt(17620, 3392),
    curbPoint: sPt(17620, 3440),
    carParkSpot: { x: MC_DX + 17620, y: MC_DY + 3398, angle: 0 },
    icon: '🛣️',
  },
  {
    id: 'gas_station_east_city',
    name: 'Stacja Paliw ORLEN Nowe Miasto 24/7 (Standard 95 & VERVA 98 Premium)',
    shortName: '⛽ ORLEN Nowe Miasto',
    category: 'service',
    side: 'north',
    buildingRect: GAS_STATION_EAST_CITY_RECT,
    walkPoint: { x: MC_DX + 20527, y: NORTH_SIDEWALK_Y },
    curbPoint: { x: MC_DX + 20527, y: NORTH_SIDEWALK_Y },
    carParkSpot: { x: MC_DX + 20527, y: MC_DY + 344, angle: 0 },
    icon: '⛽',
  },
  {
    id: 'village_brzozowka_shop',
    name: 'Sklep Wiejski „Brzozówka” — Swojskie Produkty & Napoje',
    shortName: '🌿 Sklep Wieś Brzozówka',
    category: 'service',
    side: 'north',
    buildingRect: VILLAGE2_SHOP_RECT,
    walkPoint: sPt(13830, 644),
    curbPoint: { x: MC_DX + 13830, y: VILLAGE2_WB_LANE_Y },
    carParkSpot: { x: MC_DX + 13830, y: MC_DY + 692, angle: 0 },
    icon: '🌿',
  },
  {
    id: 'village_brzozowka_inn',
    name: 'Gospoda „Pod Brzozą” — Kuchnia Staropolska (Wieś Brzozówka)',
    shortName: '🥟 Gospoda Pod Brzozą',
    category: 'service',
    side: 'north',
    buildingRect: VILLAGE2_INN_RECT,
    walkPoint: sPt(14835, 644),
    curbPoint: { x: MC_DX + 14835, y: VILLAGE2_WB_LANE_Y },
    carParkSpot: { x: MC_DX + 14835, y: MC_DY + 692, angle: 0 },
    icon: '🥟',
  },
  {
    id: 'village_sloneczna_shop',
    name: 'Targ & Sklep Wiejski „Słoneczny” (Wieś Słoneczna)',
    shortName: '🌻 Sklep Wieś Słoneczna',
    category: 'service',
    side: 'north',
    buildingRect: VILLAGE3_SHOP_RECT,
    walkPoint: sPt(16855, 2304),
    curbPoint: { x: MC_DX + 16855, y: VILLAGE3_WB_LANE_Y },
    carParkSpot: { x: MC_DX + 16855, y: VILLAGE3_WB_LANE_Y, angle: 0 },
    icon: '🌻',
  },
  {
    id: 'village_sloneczna_inn',
    name: 'Tawerna Rybacka „Nad Jeziorem” (Wieś Słoneczna)',
    shortName: '🐟 Tawerna Nad Jeziorem',
    category: 'service',
    side: 'north',
    buildingRect: VILLAGE3_INN_RECT,
    walkPoint: sPt(17715, 2304),
    curbPoint: { x: MC_DX + 17715, y: VILLAGE3_WB_LANE_Y },
    carParkSpot: { x: MC_DX + 17715, y: VILLAGE3_WB_LANE_Y, angle: 0 },
    icon: '🐟',
  },
  {
    id: 'village_sloneczna_lake',
    name: 'Jezioro Słoneczne & Przystań Żeglarska (Wieś Słoneczna)',
    shortName: '⛵ Jezioro Słoneczne',
    category: 'service',
    side: 'south',
    buildingRect: VILLAGE3_LAKE_RECT,
    walkPoint: sPt(17270, 2485),
    curbPoint: { x: MC_DX + 17270, y: VILLAGE3_EB_LANE_Y },
    carParkSpot: { x: MC_DX + 17270, y: VILLAGE3_EB_LANE_Y, angle: 0 },
    icon: '⛵',
  },
  {
    id: 'east_city_mall',
    name: 'Galeria Handlowa „Amber Mall” (Elektronika, Siłownia Domowa & Moda)',
    shortName: '🛍️ Galeria Amber Mall (Nowe Miasto)',
    category: 'service',
    side: 'north',
    buildingRect: EAST_CITY_MALL_RECT,
    walkPoint: { x: MC_DX + 21770, y: NORTH_SIDEWALK_Y },
    curbPoint: { x: MC_DX + 21770, y: NORTH_SIDEWALK_Y },
    carParkSpot: { x: MC_DX + 21770, y: MC_DY + 344, angle: 0 },
    icon: '🛍️',
  },
  {
    id: 'east_city_bank',
    name: 'Centrum Finansowe mBank & Bankomat VIP (Nowe Miasto)',
    shortName: '🏦 mBank Nowe Miasto',
    category: 'service',
    side: 'north',
    buildingRect: EAST_CITY_BANK_RECT,
    walkPoint: { x: MC_DX + 22135, y: NORTH_SIDEWALK_Y },
    curbPoint: { x: MC_DX + 22135, y: NORTH_SIDEWALK_Y },
    carParkSpot: { x: MC_DX + 22135, y: MC_DY + 344, angle: 0 },
    icon: '🏦',
  },
  {
    id: 'east_city_restaurant',
    name: 'Restauracja Panorama „Amber Gold 5★” (Nowe Miasto)',
    shortName: '🥂 Restauracja Amber 5★',
    category: 'service',
    side: 'north',
    buildingRect: EAST_CITY_RESTAURANT_RECT,
    walkPoint: { x: MC_DX + 22465, y: NORTH_SIDEWALK_Y },
    curbPoint: { x: MC_DX + 22465, y: NORTH_SIDEWALK_Y },
    carParkSpot: { x: MC_DX + 22465, y: MC_DY + 344, angle: 0 },
    icon: '🥂',
  },
  {
    id: 'east_city_gym',
    name: 'Titan Fitness Arena Nowe Miasto 24/7',
    shortName: '💪 Siłownia Nowe Miasto',
    category: 'service',
    side: 'north',
    buildingRect: EAST_CITY_GYM_RECT,
    walkPoint: { x: MC_DX + 23690, y: NORTH_SIDEWALK_Y },
    curbPoint: { x: MC_DX + 23690, y: NORTH_SIDEWALK_Y },
    carParkSpot: { x: MC_DX + 23690, y: MC_DY + 344, angle: 0 },
    icon: '💪',
  },
  {
    id: 'east_city_club',
    name: 'Klub Nocny & Lounge „Amber Night VIP” (Nowe Miasto)',
    shortName: '🍸 Klub Amber Night VIP',
    category: 'service',
    side: 'south',
    buildingRect: EAST_CITY_CLUB_RECT,
    walkPoint: { x: MC_DX + 20795, y: SOUTH_SIDEWALK_Y },
    curbPoint: { x: MC_DX + 20795, y: SOUTH_SIDEWALK_Y },
    carParkSpot: { x: MC_DX + 20795, y: MC_DY + 660, angle: -Math.PI / 2 },
    icon: '🍸',
  },
  {
    id: 'mord_center',
    name: 'MORD — Wojewódzki Ośrodek Ruchu Drogowego (Nowe Miasto Bursztynowe)',
    shortName: '🟦 MORD · Ośrodek Egzaminowania (Nowe Miasto)',
    category: 'service',
    side: 'south',
    buildingRect: MORD_BUILDING_RECT,
    walkPoint: sPt(23970, 1906),
    curbPoint: sPt(23970, 1796),
    carParkSpot: { x: MC_DX + 23740, y: MC_DY + 1882, angle: 0 },
    icon: '🟦',
  },
  {
    id: 'industrial_logistics',
    name: 'Centrum Logistyczne „Pol-Trans” & Strefa Przemysłowa',
    shortName: '🏭 Strefa Przemysłowa',
    category: 'service',
    side: 'north',
    buildingRect: INDUSTRIAL_LOGISTICS_RECT,
    walkPoint: sPt(2440, 2600),
    curbPoint: { x: MC_DX + 2440, y: INDUSTRIAL_WB_LANE_Y },
    carParkSpot: { x: MC_DX + 2440, y: INDUSTRIAL_WB_LANE_Y, angle: 0 },
    icon: '🏭',
  },
  {
    id: 'moto_center',
    name: 'Salon Stacjonarny MOTO CENTER (Motocykle · Quady · Cross · Serwis)',
    shortName: '🏍️ MOTO CENTER',
    category: 'service',
    side: 'north',
    buildingRect: MOTO_CENTER_RECT,
    walkPoint: sPt(3960, 2592),
    curbPoint: { x: MC_DX + 3960, y: INDUSTRIAL_WB_LANE_Y },
    carParkSpot: { x: MC_DX + 3960, y: MC_DY + 2598, angle: 0 },
    icon: '🏍️',
  },
  // POŁUDNIE — Pasmo Górskie, Miasto Górskie (SW), Podnóże Gór & Przełęcz DK-28 (y ≈ 35600..40760)
  {
    id: 'gas_station_mountain',
    name: 'Stacja Paliw ORLEN Miasto Górskie (DW-721 / A4)',
    shortName: '⛽ ORLEN Miasto Górskie',
    category: 'service',
    side: 'north',
    buildingRect: GAS_STATION_MOUNTAIN_RECT,
    walkPoint: { x: GAS_STATION_MOUNTAIN_RECT.x + 160, y: 37885 },
    curbPoint: { x: GAS_STATION_MOUNTAIN_RECT.x + 160, y: DW721_WB_Y },
    carParkSpot: { x: GAS_STATION_MOUNTAIN_RECT.x + 160, y: 37890, angle: 0 },
    icon: '⛽',
  },
  {
    id: 'gryfow_market',
    name: 'Rynek Zdrojowy & Ratusz (Miasto Górskie · Południe)',
    shortName: '🏛️ Rynek Miasto Górskie',
    category: 'service',
    side: 'north',
    buildingRect: GRYFOW_MARKET_RECT,
    walkPoint: { x: GRYFOW_MARKET_RECT.x + 220, y: 37885 },
    curbPoint: { x: GRYFOW_MARKET_RECT.x + 220, y: DW721_WB_Y },
    carParkSpot: { x: GRYFOW_MARKET_RECT.x + 220, y: 37895, angle: 0 },
    icon: '🏛️',
  },
  {
    id: 'gryfow_inn',
    name: 'Restauracja Górska „Gryf” (Miasto Górskie)',
    shortName: '🍲 Restauracja Miasto Górskie',
    category: 'service',
    side: 'north',
    buildingRect: GRYFOW_INN_RECT,
    walkPoint: { x: GRYFOW_INN_RECT.x + 160, y: 37885 },
    curbPoint: { x: GRYFOW_INN_RECT.x + 160, y: DW721_WB_Y },
    carParkSpot: { x: GRYFOW_INN_RECT.x + 160, y: 37895, angle: 0 },
    icon: '🍲',
  },
  {
    id: 'pharmacy_gryfow',
    name: 'Apteka Górska „Pod Śnieżką” (Miasto Górskie)',
    shortName: '💊 Apteka Miasto Górskie',
    category: 'service',
    side: 'north',
    buildingRect: GRYFOW_PHARMACY_RECT,
    walkPoint: { x: GRYFOW_PHARMACY_RECT.x + 88, y: 37885 },
    curbPoint: { x: GRYFOW_PHARMACY_RECT.x + 88, y: DW721_WB_Y },
    carParkSpot: { x: GRYFOW_PHARMACY_RECT.x + 88, y: 37895, angle: 0 },
    icon: '💊',
  },
  {
    id: 'workshop_gryfow',
    name: 'Warsztat Samochodowy „Auto-Góry” (Miasto Górskie)',
    shortName: '🔧 Warsztat Miasto Górskie',
    category: 'service',
    side: 'south',
    buildingRect: GRYFOW_WORKSHOP_RECT,
    walkPoint: { x: GRYFOW_WORKSHOP_RECT.x + 145, y: 37885 },
    curbPoint: { x: GRYFOW_WORKSHOP_RECT.x + 145, y: DW721_EB_Y },
    carParkSpot: { x: GRYFOW_WORKSHOP_RECT.x + 145, y: 37895, angle: 0 },
    icon: '🔧',
  },
  {
    id: 'podgorzyn_inn',
    name: 'Karczma Góralska „Bacówka” (Podnóże Gór · DW-721)',
    shortName: '🧀 Karczma Podnóże Gór',
    category: 'service',
    side: 'north',
    buildingRect: PODGORZYN_INN_RECT,
    walkPoint: { x: PODGORZYN_INN_RECT.x + 170, y: 37885 },
    curbPoint: { x: PODGORZYN_INN_RECT.x + 170, y: DW721_WB_Y },
    carParkSpot: { x: PODGORZYN_INN_RECT.x + 170, y: 37895, angle: 0 },
    icon: '🧀',
  },
  {
    id: 'zakopane_inn',
    name: 'Karczma Tatrzańska „Pod Giewontem” (Tatry · DW-721 Wschód)',
    shortName: '🏔️ Karczma Tatrzańska (Wschód)',
    category: 'service',
    side: 'north',
    buildingRect: ZAKOPANE_INN_RECT,
    walkPoint: { x: ZAKOPANE_INN_RECT.x + 160, y: 37885 },
    curbPoint: { x: ZAKOPANE_INN_RECT.x + 160, y: DW721_WB_Y },
    carParkSpot: { x: ZAKOPANE_INN_RECT.x + 160, y: 37895, angle: 0 },
    icon: '🏔️',
  },
  {
    id: 'pharmacy_zakopane',
    name: 'Apteka Górska „Tatry 24h” (DW-721 Wschód)',
    shortName: '💊 Apteka Tatry 24h',
    category: 'service',
    side: 'north',
    buildingRect: ZAKOPANE_PHARMACY_RECT,
    walkPoint: { x: ZAKOPANE_PHARMACY_RECT.x + 88, y: 37885 },
    curbPoint: { x: ZAKOPANE_PHARMACY_RECT.x + 88, y: DW721_WB_Y },
    carParkSpot: { x: ZAKOPANE_PHARMACY_RECT.x + 88, y: 37895, angle: 0 },
    icon: '💊',
  },
  {
    id: 'workshop_zakopane',
    name: 'Serwis & Warsztat 4x4 „Podhale Auto” (DW-721 Wschód)',
    shortName: '🔧 Warsztat 4x4 Podhale',
    category: 'service',
    side: 'south',
    buildingRect: ZAKOPANE_WORKSHOP_RECT,
    walkPoint: { x: ZAKOPANE_WORKSHOP_RECT.x + 145, y: 37885 },
    curbPoint: { x: ZAKOPANE_WORKSHOP_RECT.x + 145, y: DW721_EB_Y },
    carParkSpot: { x: ZAKOPANE_WORKSHOP_RECT.x + 145, y: 37895, angle: 0 },
    icon: '🔧',
  },
  {
    id: 'mountain_chalet',
    name: 'Schronisko Górskie „Pod Śnieżką” (Przełęcz DK-28 Zachód)',
    shortName: '🏔️ Schronisko Pod Śnieżką',
    category: 'service',
    side: 'north',
    buildingRect: MOUNTAIN_CHALET_RECT,
    walkPoint: { x: MOUNTAIN_CHALET_RECT.x + 220, y: 40620 },
    curbPoint: { x: MOUNTAIN_CHALET_RECT.x + 220, y: DK28_MOUNTAIN_WB_Y },
    carParkSpot: { x: MOUNTAIN_CHALET_RECT.x + 220, y: 40630, angle: 0 },
    icon: '🏔️',
  },
  {
    id: 'mountain_east_chalet',
    name: 'Schronisko Tatrzańskie „Morskie Oko” (Przełęcz DK-28 Wschód)',
    shortName: '⛰️ Schronisko Morskie Oko',
    category: 'service',
    side: 'north',
    buildingRect: MOUNTAIN_EAST_CHALET_RECT,
    walkPoint: { x: MOUNTAIN_EAST_CHALET_RECT.x + 230, y: 40620 },
    curbPoint: { x: MOUNTAIN_EAST_CHALET_RECT.x + 230, y: DK28_MOUNTAIN_WB_Y },
    carParkSpot: { x: MOUNTAIN_EAST_CHALET_RECT.x + 230, y: 40630, angle: 0 },
    icon: '⛰️',
  },
  // ŚRODKOWY PAS — Miasto Zachodnie, Wieś Zielona, Wieś Leśna, Autostrada A1, Wieś Dolna, Miasto Wschodnie
  {
    id: 'torun_market',
    name: 'Ratusz & Rynek (Miasto Zachodnie · DK-15 / S11)',
    shortName: '🏰 Rynek Miasto Zachodnie',
    category: 'service',
    side: 'north',
    buildingRect: TORUN_MARKET_RECT,
    walkPoint: { x: TORUN_MARKET_RECT.x + 180, y: 15120 },
    curbPoint: { x: TORUN_MARKET_RECT.x + 180, y: DK15_WB_Y },
    carParkSpot: { x: TORUN_MARKET_RECT.x + 180, y: 15130, angle: 0 },
    icon: '🏰',
  },
  {
    id: 'pharmacy_torun',
    name: 'Apteka Miejska 24h (Miasto Zachodnie)',
    shortName: '💊 Apteka Miasto Zachodnie',
    category: 'service',
    side: 'north',
    buildingRect: TORUN_PHARMACY_RECT,
    walkPoint: { x: TORUN_PHARMACY_RECT.x + 88, y: 15120 },
    curbPoint: { x: TORUN_PHARMACY_RECT.x + 88, y: DK15_WB_Y },
    carParkSpot: { x: TORUN_PHARMACY_RECT.x + 88, y: 15130, angle: 0 },
    icon: '💊',
  },
  {
    id: 'workshop_torun',
    name: 'Centrum Serwisowe „Auto-Zachód” (Miasto Zachodnie)',
    shortName: '🔧 Warsztat Miasto Zachodnie',
    category: 'service',
    side: 'south',
    buildingRect: TORUN_WORKSHOP_RECT,
    walkPoint: { x: TORUN_WORKSHOP_RECT.x + 145, y: 15120 },
    curbPoint: { x: TORUN_WORKSHOP_RECT.x + 145, y: DK15_EB_Y },
    carParkSpot: { x: TORUN_WORKSHOP_RECT.x + 145, y: 15130, angle: 0 },
    icon: '🔧',
  },
  {
    id: 'gas_station_torun',
    name: 'Stacja Paliw ORLEN Miasto Zachodnie (DK-15 / S11)',
    shortName: '⛽ ORLEN Miasto Zachodnie',
    category: 'service',
    side: 'north',
    buildingRect: TORUN_GAS_RECT,
    walkPoint: { x: TORUN_GAS_RECT.x + 165, y: 15120 },
    curbPoint: { x: TORUN_GAS_RECT.x + 165, y: DK15_WB_Y },
    carParkSpot: { x: TORUN_GAS_RECT.x + 165, y: 15130, angle: 0 },
    icon: '⛽',
  },
  {
    id: 'zlotopolice_shop',
    name: 'Sklep Wiejski & Młyn (Wieś Leśna · DK-15)',
    shortName: '🌾 Sklep Wieś Leśna',
    category: 'service',
    side: 'north',
    buildingRect: ZLOTOPOLICE_SHOP_RECT,
    walkPoint: { x: ZLOTOPOLICE_SHOP_RECT.x + 110, y: 15120 },
    curbPoint: { x: ZLOTOPOLICE_SHOP_RECT.x + 110, y: DK15_WB_Y },
    carParkSpot: { x: ZLOTOPOLICE_SHOP_RECT.x + 110, y: 15130, angle: 0 },
    icon: '🌾',
  },
  {
    id: 'sosnowa_shop',
    name: 'Sklep Wiejski „Dolna” (Wieś Dolna · DW-400)',
    shortName: '🌲 Sklep Wieś Dolna',
    category: 'service',
    side: 'north',
    buildingRect: SOSNOWA_SHOP_RECT,
    walkPoint: { x: SOSNOWA_SHOP_RECT.x + 105, y: 31720 },
    curbPoint: { x: SOSNOWA_SHOP_RECT.x + 105, y: DW400_WB_Y },
    carParkSpot: { x: SOSNOWA_SHOP_RECT.x + 105, y: 31730, angle: 0 },
    icon: '🌲',
  },
  {
    id: 'workshop_sosnowa',
    name: 'Warsztat Mechaniczny „Dolny Serwis” (Wieś Dolna · DW-400)',
    shortName: '🔧 Warsztat Wieś Dolna',
    category: 'service',
    side: 'south',
    buildingRect: SOSNOWA_WORKSHOP_RECT,
    walkPoint: { x: SOSNOWA_WORKSHOP_RECT.x + 140, y: 31720 },
    curbPoint: { x: SOSNOWA_WORKSHOP_RECT.x + 140, y: DW400_EB_Y },
    carParkSpot: { x: SOSNOWA_WORKSHOP_RECT.x + 140, y: 31730, angle: 0 },
    icon: '🔧',
  },
  {
    id: 'katowice_sky',
    name: 'Centrum Usługowe (Miasto Wschodnie · DK-15 / S17)',
    shortName: '🏙️ Miasto Wschodnie Centrum',
    category: 'service',
    side: 'north',
    buildingRect: KATOWICE_SKY_RECT,
    walkPoint: { x: KATOWICE_SKY_RECT.x + 195, y: 15120 },
    curbPoint: { x: KATOWICE_SKY_RECT.x + 195, y: DK15_WB_Y },
    carParkSpot: { x: KATOWICE_SKY_RECT.x + 195, y: 15130, angle: 0 },
    icon: '🏙️',
  },
  {
    id: 'pharmacy_katowice',
    name: 'Apteka Miejska 24h (Miasto Wschodnie)',
    shortName: '💊 Apteka Miasto Wschodnie',
    category: 'service',
    side: 'north',
    buildingRect: KATOWICE_PHARMACY_RECT,
    walkPoint: { x: KATOWICE_PHARMACY_RECT.x + 88, y: 15120 },
    curbPoint: { x: KATOWICE_PHARMACY_RECT.x + 88, y: DK15_WB_Y },
    carParkSpot: { x: KATOWICE_PHARMACY_RECT.x + 88, y: 15130, angle: 0 },
    icon: '💊',
  },
  {
    id: 'workshop_katowice',
    name: 'ASO & Tuning „Wschód Motors” (Miasto Wschodnie)',
    shortName: '🔧 Warsztat Miasto Wschodnie',
    category: 'service',
    side: 'south',
    buildingRect: KATOWICE_WORKSHOP_RECT,
    walkPoint: { x: KATOWICE_WORKSHOP_RECT.x + 145, y: 15120 },
    curbPoint: { x: KATOWICE_WORKSHOP_RECT.x + 145, y: DK15_EB_Y },
    carParkSpot: { x: KATOWICE_WORKSHOP_RECT.x + 145, y: 15130, angle: 0 },
    icon: '🔧',
  },
  {
    id: 'gas_station_katowice',
    name: 'Stacja Paliw ORLEN Miasto Wschodnie (DK-15 / S17)',
    shortName: '⛽ ORLEN Miasto Wschodnie',
    category: 'service',
    side: 'north',
    buildingRect: KATOWICE_GAS_RECT,
    walkPoint: { x: KATOWICE_GAS_RECT.x + 165, y: 15120 },
    curbPoint: { x: KATOWICE_GAS_RECT.x + 165, y: DK15_WB_Y },
    carParkSpot: { x: KATOWICE_GAS_RECT.x + 165, y: 15130, angle: 0 },
    icon: '⛽',
  },
  // PÓŁNOC — Wybrzeże Morza Bałtyckiego: Miasto Północne, Port A1 & Latarnia Morska (y ≈ 5340..6200)
  {
    id: 'coastal_fish_tavern',
    name: 'Smażalnia Ryb & Tawerna „Kuter Bałtycki” (Miasto Północne)',
    shortName: '🐟 Smażalnia Bałtyk (Miasto Północne)',
    category: 'service',
    side: 'north',
    buildingRect: COASTAL_FISH_TAVERN_RECT,
    walkPoint: { x: COASTAL_FISH_TAVERN_RECT.x + 170, y: 5495 },
    curbPoint: { x: COASTAL_FISH_TAVERN_RECT.x + 170, y: DW216_PROMENADE_EB_Y },
    carParkSpot: { x: COASTAL_FISH_TAVERN_RECT.x + 170, y: 5485, angle: 0 },
    icon: '🐟',
  },
  {
    id: 'coastal_pier',
    name: 'Molo Spacerowe & Plaża Bałtycka (Miasto Północne · Morze Bałtyckie)',
    shortName: '🏖️ Molo & Plaża (Morze Bałtyckie)',
    category: 'service',
    side: 'north',
    buildingRect: COASTAL_PIER_RECT,
    walkPoint: { x: COASTAL_PIER_RECT.x + 240, y: 5300 + NORTH_DY },
    curbPoint: { x: COASTAL_PIER_RECT.x + 240, y: DW216_PROMENADE_WB_Y },
    carParkSpot: { x: COASTAL_PIER_RECT.x + 240, y: 5360 + NORTH_DY, angle: 0 },
    icon: '🏖️',
  },
  {
    id: 'pharmacy_ustka',
    name: 'Apteka Nadmorska „Bałtycka” (Miasto Północne)',
    shortName: '💊 Apteka Miasto Północne',
    category: 'service',
    side: 'north',
    buildingRect: USTKA_PHARMACY_RECT,
    walkPoint: { x: USTKA_PHARMACY_RECT.x + 88, y: 5495 + NORTH_DY },
    curbPoint: { x: USTKA_PHARMACY_RECT.x + 88, y: DW216_PROMENADE_EB_Y },
    carParkSpot: { x: USTKA_PHARMACY_RECT.x + 88, y: 5485 + NORTH_DY, angle: 0 },
    icon: '💊',
  },
  {
    id: 'workshop_ustka',
    name: 'Warsztat Nadmorski „Auto-Bałtyk” (Miasto Północne · DW-214)',
    shortName: '🔧 Warsztat Miasto Północne',
    category: 'service',
    side: 'north',
    buildingRect: USTKA_WORKSHOP_RECT,
    walkPoint: { x: USTKA_WORKSHOP_RECT.x + 145, y: 6025 + NORTH_DY },
    curbPoint: { x: USTKA_WORKSHOP_RECT.x + 145, y: DW214_COASTAL_WB_Y },
    carParkSpot: { x: USTKA_WORKSHOP_RECT.x + 145, y: 6035 + NORTH_DY, angle: 0 },
    icon: '🔧',
  },
  {
    id: 'gas_station_coast',
    name: 'Stacja Paliw ORLEN Nadmorski 24/7 (Miasto Północne · DW-214)',
    shortName: '⛽ ORLEN Miasto Północne',
    category: 'service',
    side: 'north',
    buildingRect: GAS_STATION_COAST_RECT,
    walkPoint: { x: GAS_STATION_COAST_RECT.x + 165, y: 6025 + NORTH_DY },
    curbPoint: { x: GAS_STATION_COAST_RECT.x + 165, y: DW214_COASTAL_WB_Y },
    carParkSpot: { x: GAS_STATION_COAST_RECT.x + 165, y: 6035 + NORTH_DY, angle: 0 },
    icon: '⛽',
  },
  {
    id: 'gdansk_port',
    name: 'Terminal Portowy & Żurawie (Miasto Północne · Koniec A1)',
    shortName: '⚓ Port Morski (A1)',
    category: 'service',
    side: 'north',
    buildingRect: GDANSK_PORT_CRANES_RECT,
    walkPoint: { x: GDANSK_PORT_CRANES_RECT.x + 95, y: 6025 + NORTH_DY },
    curbPoint: { x: GDANSK_PORT_CRANES_RECT.x + 95, y: DW214_COASTAL_WB_Y },
    carParkSpot: { x: GDANSK_PORT_CRANES_RECT.x + 95, y: 6035 + NORTH_DY, angle: 0 },
    icon: '⚓',
  },
  {
    id: 'pharmacy_gdansk',
    name: 'Apteka Portowa „Neptun 24h” (Węzeł A1)',
    shortName: '💊 Apteka Portowa',
    category: 'service',
    side: 'north',
    buildingRect: GDANSK_PHARMACY_RECT,
    walkPoint: { x: GDANSK_PHARMACY_RECT.x + 88, y: 6025 + NORTH_DY },
    curbPoint: { x: GDANSK_PHARMACY_RECT.x + 88, y: DW214_COASTAL_WB_Y },
    carParkSpot: { x: GDANSK_PHARMACY_RECT.x + 88, y: 6035 + NORTH_DY, angle: 0 },
    icon: '💊',
  },
  {
    id: 'workshop_gdansk',
    name: 'Serwis Portowy & Tuning „Stocznia Auto” (Węzeł A1)',
    shortName: '🔧 Warsztat Portowy',
    category: 'service',
    side: 'north',
    buildingRect: GDANSK_WORKSHOP_RECT,
    walkPoint: { x: GDANSK_WORKSHOP_RECT.x + 145, y: 6025 + NORTH_DY },
    curbPoint: { x: GDANSK_WORKSHOP_RECT.x + 145, y: DW214_COASTAL_WB_Y },
    carParkSpot: { x: GDANSK_WORKSHOP_RECT.x + 145, y: 6035 + NORTH_DY, angle: 0 },
    icon: '🔧',
  },
  {
    id: 'gas_station_gdansk',
    name: 'Stacja Paliw ORLEN Port Morski (DW-214 / A1)',
    shortName: '⛽ ORLEN Port Morski',
    category: 'service',
    side: 'north',
    buildingRect: GDANSK_GAS_RECT,
    walkPoint: { x: GDANSK_GAS_RECT.x + 165, y: 6025 + NORTH_DY },
    curbPoint: { x: GDANSK_GAS_RECT.x + 165, y: DW214_COASTAL_WB_Y },
    carParkSpot: { x: GDANSK_GAS_RECT.x + 165, y: 6035 + NORTH_DY, angle: 0 },
    icon: '⛽',
  },
  {
    id: 'coastal_lighthouse',
    name: 'Latarnia Morska & Klif Widokowy nad Bałtykiem (Północny Wschód)',
    shortName: '🚨 Latarnia Morska nad Bałtykiem',
    category: 'service',
    side: 'north',
    buildingRect: COASTAL_LIGHTHOUSE_RECT,
    walkPoint: { x: COASTAL_LIGHTHOUSE_RECT.x + 115, y: 5340 + NORTH_DY },
    curbPoint: { x: COASTAL_LIGHTHOUSE_RECT.x + 115, y: DW216_PROMENADE_WB_Y },
    carParkSpot: { x: COASTAL_LIGHTHOUSE_RECT.x + 115, y: 5400 + NORTH_DY, angle: 0 },
    icon: '🚨',
  },
  {
    id: 'prison_complex',
    name: 'Zakład Karny i Areszt Śledczy „Czarny Bór” (Ukryty Kompleks Leśny · DW-400 Wschód)',
    shortName: '⛓️ Zakład Karny „Czarny Bór” (Więzienie / Areszt)',
    category: 'service',
    side: 'north',
    buildingRect: PRISON_GATEHOUSE_RECT,
    walkPoint: { x: PRISON_GATEHOUSE_RECT.x + 180, y: PRISON_GATEHOUSE_RECT.y + 236 },
    curbPoint: { x: PRISON_GATEHOUSE_RECT.x + 180, y: PRISON_GATEHOUSE_RECT.y + 255 },
    carParkSpot: { x: PRISON_GATEHOUSE_RECT.x + 70, y: PRISON_GATEHOUSE_RECT.y + 270, angle: -Math.PI / 2 },
    icon: '⛓️',
  },
  {
    id: 'border_crossing',
    name: 'Przejście Graniczne Południe (Kontrola Dokumentów & Rewizje Celne)',
    shortName: '🛃 Przejście Graniczne Południe (D1 / E30)',
    category: 'service',
    side: 'north',
    buildingRect: BORDER_PLAZA_RECT,
    walkPoint: { x: BORDER_CHECKPOINT_LINE_X - 180, y: SK_D1_Y_BOTTOM - 90 },
    curbPoint: { x: BORDER_CHECKPOINT_LINE_X - 180, y: SK_D1_Y_BOTTOM - 108 },
    carParkSpot: { x: BORDER_CHECKPOINT_LINE_X - 180, y: SK_D1_Y_BOTTOM - 108, angle: 0 },
    icon: '🛃',
  },
  {
    id: 'border_dropoff',
    name: 'Magazyn Odbioru Za Granicą (Zbyt hurtowy .onion)',
    shortName: '📦 Magazyn Odbioru Za Granicą (D1 / E30)',
    category: 'service',
    side: 'north',
    buildingRect: BORDER_DROPOFF_COMPOUND_RECT,
    walkPoint: { x: BORDER_DROPOFF_COMPOUND_RECT.x + 420, y: SK_D1_Y_TOP + 30 },
    curbPoint: { x: BORDER_DROPOFF_COMPOUND_RECT.x + 420, y: SK_D1_Y_TOP + 36 },
    carParkSpot: { x: BORDER_DROPOFF_COMPOUND_RECT.x + 420, y: SK_D1_Y_TOP + 55, angle: 0 },
    icon: '📦',
  },
  ...RAILWAY_STATIONS.map((st): LiveLocationSpec => ({
    id: st.id,
    name: st.name,
    shortName: st.shortName,
    category: 'service',
    side: st.doorSide === 'south' ? 'north' : 'south',
    buildingRect: st.buildingRect,
    walkPoint: st.walkPoint,
    curbPoint: st.curbPoint,
    carParkSpot: st.carParkSpot,
    icon: '🚆',
  })),
  ...INTERCITY_TERMINALS.map((term): LiveLocationSpec => ({
    id: term.id as LiveLocationId,
    name: term.name,
    shortName: term.shortName,
    category: 'service',
    side: 'north',
    buildingRect: term.buildingRect ?? term.bayRect,
    walkPoint: term.walkPoint,
    curbPoint: term.shelterPos,
    carParkSpot: {
      x: term.walkPoint.x - 110,
      y: term.busStopPoint.y,
      angle: 0,
    },
    icon: '🚌',
  })),
  ...LIVE_DEALERSHIPS.map((d): LiveLocationSpec => ({
    id: d.id,
    name: d.title,
    shortName: d.title,
    category: 'dealership',
    side: 'south',
    buildingRect: d.rect,
    walkPoint: d.entrance,
    curbPoint: d.curbPoint,
    carParkSpot: d.customerParkSpot,
    brand: d.brand,
    icon: '🚗',
  })),
  ...AUTO_LOTS.map((lot): LiveLocationSpec => ({
    id: lot.id,
    name: lot.name,
    shortName: lot.shortName,
    category: 'dealership',
    side: lot.id === 'komis_przemyslowa' ? 'north' : 'south',
    buildingRect: lot.rect,
    walkPoint: lot.walkPoint,
    curbPoint: lot.curbPoint,
    carParkSpot: lot.customerParkSpot,
    icon: lot.isPublicParkingLot ? '🅿️' : '🏬',
  })),
  ...FOREIGN_BRAND_BUILDINGS.map((b: ForeignBrandBuildingSpec): LiveLocationSpec => {
    const cx = b.rect.x + b.rect.w / 2;
    const baseY = b.country === 'SK' ? b.rect.y - SK_DY : b.rect.y;
    const yShift = b.country === 'SK' ? SK_DY : 0;
    const isAboveA2OrNorth =
      baseY < 19700 || (baseY >= 20300 && baseY < 20700) || (baseY >= 21400 && baseY < 21900) || (baseY >= 23500 && baseY < 24500) || baseY > 27500;
    const localRoadY =
      baseY < 17000
        ? b.country === 'DE'
          ? 16200
          : 15800
        : baseY > 27500
          ? b.country === 'DE'
            ? 28400
            : 28800
          : baseY < 20000
            ? 19460
            : baseY < 21400
              ? 20760
              : baseY < 22800
                ? A2_Y_TOP + 60
                : baseY < 24500
                  ? 23440
                  : 24760;
    const roadY = localRoadY + yShift;
    const walkY = b.rect.y > roadY ? b.rect.y - 26 : b.rect.y + b.rect.h + 26;
    const icon =
      b.kind === 'gas'
        ? '⛽'
        : b.kind === 'pharmacy'
          ? '💊'
          : b.kind === 'workshop'
            ? '🔧'
            : b.kind === 'restaurant'
              ? '🍽️'
              : '🛒';
    const flag = b.country === 'DE' ? '🇩🇪' : '🇸🇰';
    return {
      id: b.id as LiveLocationId,
      name: `${flag} ${b.brand} — ${b.subtitle}`,
      shortName: `${icon} ${b.brand} (${b.country})`,
      category: 'service',
      side: isAboveA2OrNorth ? 'north' : 'south',
      buildingRect: b.rect,
      walkPoint: { x: cx, y: walkY },
      curbPoint: { x: cx, y: roadY },
      carParkSpot: { x: cx, y: roadY, angle: 0 },
      icon,
    };
  }),
];

export function resolveHomeLocationSpec(
  save?: {
    adulthoodHousing?: {
      livingStatus?: string;
      activeRentalPropertyId?: PropertyId | null;
      kickedOutByParents?: boolean;
    };
    realEstate?: {
      propertyId?: PropertyId;
      mode?: string;
      ownedPropertyIds?: PropertyId[];
    };
    familyProfile?: {
      residence?: {
        buildingId?: string;
        address?: string;
      };
    };
  } | null
): LiveLocationSpec {
  const layout = getActiveHomeWorldLayout(save);
  const parentsAddr = save?.familyProfile?.residence?.address || layout.address;
  return {
    id: 'home',
    name: layout.isParentsHome
      ? `Mój Dom · Dom Rodziców (${parentsAddr})`
      : `Mój Dom · ${layout.shortName} (${layout.address})`,
    shortName: layout.isParentsHome ? 'Mój Dom (Rodzice)' : `Mój Dom (${layout.address})`,
    category: 'home',
    side: layout.doorSide === 'south' ? 'north' : 'south',
    buildingRect: layout.bounds,
    walkPoint: layout.walkPoint,
    curbPoint: layout.curbPoint,
    carParkSpot: layout.drivewaySpot,
    icon: '🏠',
  };
}

export function resolveParentsHomeLocationSpec(
  save?: {
    familyProfile?: {
      residence?: {
        buildingId?: string;
        address?: string;
      };
    };
  } | null
): LiveLocationSpec {
  const layout = getParentsHomeWorldLayout(save);
  const addr = save?.familyProfile?.residence?.address || layout.address;
  return {
    id: 'parents_home',
    name: `Dom Rodziców · ${addr}`,
    shortName: '🏡 Dom Rodziców',
    category: 'home',
    side: layout.doorSide === 'south' ? 'north' : 'south',
    buildingRect: layout.bounds,
    walkPoint: layout.walkPoint,
    curbPoint: layout.curbPoint,
    carParkSpot: layout.drivewaySpot,
    icon: '🏡',
  };
}

export function getResolvedLiveLocations(
  save?: {
    adulthoodHousing?: {
      livingStatus?: string;
      activeRentalPropertyId?: PropertyId | null;
      kickedOutByParents?: boolean;
    };
    realEstate?: {
      propertyId?: PropertyId;
      mode?: string;
      ownedPropertyIds?: PropertyId[];
    };
    familyProfile?: {
      residence?: {
        buildingId?: string;
        address?: string;
      };
    };
  } | null
): LiveLocationSpec[] {
  const dynamicHome = resolveHomeLocationSpec(save);
  const dynamicParents = resolveParentsHomeLocationSpec(save);
  return LIVE_LOCATIONS.map((loc) =>
    loc.id === 'home' ? dynamicHome : loc.id === 'parents_home' ? dynamicParents : loc
  );
}

export function getLiveLocationByIdResolved(
  id: LiveLocationId,
  save?: {
    adulthoodHousing?: {
      livingStatus?: string;
      activeRentalPropertyId?: PropertyId | null;
      kickedOutByParents?: boolean;
    };
    realEstate?: {
      propertyId?: PropertyId;
      mode?: string;
      ownedPropertyIds?: PropertyId[];
    };
    familyProfile?: {
      residence?: {
        buildingId?: string;
        address?: string;
      };
    };
  } | null
): LiveLocationSpec | undefined {
  if (id === 'home') return resolveHomeLocationSpec(save);
  if (id === 'parents_home') return resolveParentsHomeLocationSpec(save);
  return LIVE_LOCATIONS.find((l) => l.id === id);
}

export function getHomeDrivewaySpot(propertyId: PropertyId | 'parents_home'): Vec2 & { angle: number } {
  if (propertyId === 'parents_home') {
    return PARENTS_HOME_WORLD_LAYOUT.drivewaySpot;
  }
  const layout = getHomeLayoutForPropertyId(propertyId);
  return layout.drivewaySpot;
}

const BASE_HEARTLAND_LAMPS: Vec2[] = [
  // Avenue 1 (Aleja Główna) North & South curbs — dense city lighting
  { x: 120, y: 374 },
  { x: 270, y: 374 },
  { x: 420, y: 374 },
  { x: 590, y: 374 },
  { x: 760, y: 374 },
  { x: 940, y: 374 },
  { x: 1120, y: 374 },
  { x: 1295, y: 374 },
  { x: 1470, y: 374 },
  { x: 1655, y: 374 },
  { x: 1840, y: 374 },
  { x: 2030, y: 374 },
  { x: 2220, y: 374 },
  { x: 2400, y: 374 },
  { x: 2580, y: 374 },
  { x: 2760, y: 374 },
  { x: 2940, y: 374 },
  { x: 3130, y: 374 },
  { x: 3320, y: 374 },
  { x: 3510, y: 374 },
  { x: 3700, y: 374 },
  { x: 3900, y: 374 },
  { x: 4100, y: 374 },
  { x: 4350, y: 374 },
  { x: 4600, y: 374 },
  { x: 4790, y: 374 },
  { x: 4980, y: 374 },
  { x: 5160, y: 374 },
  { x: 5340, y: 374 },
  { x: 230, y: 576 },
  { x: 420, y: 576 },
  { x: 615, y: 576 },
  { x: 805, y: 576 },
  { x: 1000, y: 576 },
  { x: 1190, y: 576 },
  { x: 1385, y: 576 },
  { x: 1575, y: 576 },
  { x: 1770, y: 576 },
  { x: 1960, y: 576 },
  { x: 2155, y: 576 },
  { x: 2345, y: 576 },
  { x: 2540, y: 576 },
  { x: 2730, y: 576 },
  { x: 2920, y: 576 },
  { x: 3120, y: 576 },
  { x: 3320, y: 576 },
  { x: 3520, y: 576 },
  { x: 3720, y: 576 },
  { x: 3920, y: 576 },
  { x: 4120, y: 576 },
  { x: 4370, y: 576 },
  { x: 4620, y: 576 },
  { x: 4820, y: 576 },
  { x: 5020, y: 576 },
  { x: 5260, y: 576 },
  { x: 5490, y: 576 },
  // Avenue 2 (Bulwar Południowy) North & South curbs
  { x: 340, y: 1020 },
  { x: 600, y: 1020 },
  { x: 860, y: 1020 },
  { x: 1140, y: 1020 },
  { x: 1420, y: 1020 },
  { x: 1700, y: 1020 },
  { x: 1980, y: 1020 },
  { x: 2310, y: 1020 },
  { x: 2640, y: 1020 },
  { x: 2920, y: 1020 },
  { x: 3200, y: 1020 },
  { x: 3510, y: 1020 },
  { x: 3820, y: 1020 },
  { x: 4070, y: 1020 },
  { x: 4320, y: 1020 },
  { x: 4590, y: 1020 },
  { x: 4860, y: 1020 },
  { x: 5090, y: 1020 },
  { x: 5320, y: 1020 },
  { x: 470, y: 1208 },
  { x: 990, y: 1208 },
  { x: 1550, y: 1208 },
  { x: 2120, y: 1208 },
  { x: 2770, y: 1208 },
  { x: 3360, y: 1208 },
  { x: 3940, y: 1208 },
  { x: 4460, y: 1208 },
  { x: 5010, y: 1208 },
  { x: 5510, y: 1208 },
  // Avenue 3 (Aleja Parkowa & Willowa) North & South curbs
  { x: 320, y: 1666 },
  { x: 620, y: 1666 },
  { x: 920, y: 1666 },
  { x: 1220, y: 1666 },
  { x: 1520, y: 1666 },
  { x: 1830, y: 1666 },
  { x: 2140, y: 1666 },
  { x: 2460, y: 1666 },
  { x: 2780, y: 1666 },
  { x: 3070, y: 1666 },
  { x: 3360, y: 1666 },
  { x: 3700, y: 1666 },
  { x: 4040, y: 1666 },
  { x: 4380, y: 1666 },
  { x: 4720, y: 1666 },
  { x: 5000, y: 1666 },
  { x: 5280, y: 1666 },
  { x: 620, y: 1852 },
  { x: 1240, y: 1852 },
  { x: 1860, y: 1852 },
  { x: 2500, y: 1852 },
  { x: 3120, y: 1852 },
  { x: 3740, y: 1852 },
  { x: 4360, y: 1852 },
  { x: 4980, y: 1852 },
  // Titan Mega Gym & S7/S8/A2 Highway Lamps
  { x: 5660, y: 374 },
  { x: 5830, y: 374 },
  { x: 6000, y: 374 },
  { x: 6160, y: 374 },
  { x: 6320, y: 374 },
  { x: 5750, y: 576 },
  { x: 6080, y: 576 },
  { x: 5850, y: 1020 },
  { x: 6220, y: 1020 },
  { x: 5850, y: 1666 },
  { x: 6220, y: 1666 },
  { x: 6600, y: 480 },
  { x: 6600, y: 1120 },
  { x: 6600, y: 1750 },
  { x: 6600, y: 2580 },
  { x: 6600, y: 3580 },
  { x: 7500, y: 1120 },
  { x: 8600, y: 1120 },
  { x: 9600, y: 1120 },
  { x: 10800, y: 1120 },
  { x: 2600, y: 3580 },
  { x: 4488, y: 3580 },
  { x: 5600, y: 3580 },
  { x: 7895, y: 3580 },
  { x: 9400, y: 3580 },
  { x: 11760, y: 3580 },
  { x: 14200, y: 3580 },
  { x: 16160, y: 3580 },
  { x: 17620, y: 3580 },
  { x: 20160, y: 3580 },
  { x: 23260, y: 3580 },
  { x: 9850, y: 650 },
  { x: 10600, y: 650 },
  { x: 11300, y: 650 },
  { x: 13830, y: 650 },
  { x: 14835, y: 650 },
  { x: 16855, y: 2310 },
  { x: 17715, y: 2310 },
  // Nowe Miasto (East City) bright avenues
  { x: 20527, y: 374 },
  { x: 20880, y: 374 },
  { x: 21240, y: 374 },
  { x: 21520, y: 374 },
  { x: 21770, y: 374 },
  { x: 22120, y: 374 },
  { x: 22465, y: 374 },
  { x: 22840, y: 374 },
  { x: 23260, y: 374 },
  { x: 23690, y: 374 },
  { x: 20795, y: 576 },
  { x: 21160, y: 576 },
  { x: 21580, y: 576 },
  { x: 22010, y: 576 },
  { x: 22440, y: 576 },
  { x: 22900, y: 576 },
  { x: 23380, y: 576 },
  { x: 23760, y: 576 },
];

export const STREETLAMPS: Vec2[] = [
  ...BASE_HEARTLAND_LAMPS.map((p) => ({ x: MC_DX + p.x, y: MC_DY + p.y })),
  // Regional town & promenade lamps
  { x: 4860, y: 5235 },
  { x: 5400, y: 5235 },
  { x: 37460, y: 5235 + NORTH_DY },
  { x: 38200, y: 5235 + NORTH_DY },
  { x: 5800, y: 25775 },
  { x: 6400, y: 25775 },
  { x: 35100, y: 25775 },
  { x: 35800, y: 25775 },
  { x: 6600, y: 39235 },
  { x: 7420, y: 39235 },
  { x: 21520, y: 39235 },
  { x: 22990, y: 39235 },
  { x: 38910, y: 39235 },
];

export interface RoadSpeedSignSpec {
  id: string;
  x: number;
  y: number;
  limitKmh: 50 | 90 | 120 | 140;
  zoneBadge?: 'MIASTO' | 'WIEŚ' | 'DK92' | 'S5' | 'S7' | 'S8' | 'A2' | 'A1' | 'A4' | 'S11' | 'S17' | 'DK15' | 'DK28';
}

const BASE_HEARTLAND_SPEED_SIGNS: RoadSpeedSignSpec[] = [
  // Miasto — Aleja Główna / Salonów / Wschodnia / Szpitalna (50 km/h)
  { id: 'sign_city_m1', x: 520, y: 370, limitKmh: 50, zoneBadge: 'MIASTO' },
  { id: 'sign_city_m2', x: 920, y: 582, limitKmh: 50 },
  { id: 'sign_city_m3', x: 2435, y: 582, limitKmh: 50 },
  { id: 'sign_city_m4', x: 3240, y: 370, limitKmh: 50 },
  { id: 'sign_city_m5', x: 4580, y: 582, limitKmh: 50 },
  { id: 'sign_city_m6', x: 5475, y: 370, limitKmh: 50, zoneBadge: 'MIASTO' },
  { id: 'sign_city_m7', x: 6335, y: 582, limitKmh: 50, zoneBadge: 'MIASTO' },
  // Miasto — Bulwar Południowy (50 km/h)
  { id: 'sign_city_b1', x: 455, y: 1196, limitKmh: 50 },
  { id: 'sign_city_b2', x: 1735, y: 1016, limitKmh: 50 },
  { id: 'sign_city_b3', x: 2225, y: 1196, limitKmh: 50 },
  { id: 'sign_city_b4', x: 3600, y: 1016, limitKmh: 50 },
  { id: 'sign_city_b5', x: 5300, y: 1196, limitKmh: 50 },
  { id: 'sign_city_b6', x: 6335, y: 1016, limitKmh: 50, zoneBadge: 'MIASTO' },
  // Miasto — Aleja Parkowa & Willowa (50 km/h)
  { id: 'sign_city_p1', x: 700, y: 1842, limitKmh: 50 },
  { id: 'sign_city_p2', x: 2375, y: 1662, limitKmh: 50 },
  { id: 'sign_city_p3', x: 4385, y: 1842, limitKmh: 50 },
  { id: 'sign_city_p4', x: 6335, y: 1662, limitKmh: 50, zoneBadge: 'MIASTO' },
  // Droga Ekspresowa S7 (120 km/h)
  { id: 'sign_s7_1', x: 6442, y: 620, limitKmh: 120, zoneBadge: 'S7' },
  { id: 'sign_s7_2', x: 6758, y: 650, limitKmh: 120, zoneBadge: 'S7' },
  { id: 'sign_s7_3', x: 6442, y: 920, limitKmh: 120 },
  { id: 'sign_s7_4', x: 6758, y: 1340, limitKmh: 120 },
  { id: 'sign_s7_5', x: 6442, y: 2050, limitKmh: 120, zoneBadge: 'S7' },
  { id: 'sign_s7_6', x: 6758, y: 2780, limitKmh: 120 },
  { id: 'sign_s7_7', x: 6442, y: 3320, limitKmh: 120 },
  { id: 'sign_s7_8', x: 6758, y: 2520, limitKmh: 120, zoneBadge: 'S7' },
  { id: 'sign_s7_9', x: 6442, y: 3140, limitKmh: 120 },
  // Łącznik Ekspresowy S5 (120 km/h)
  { id: 'sign_s5_1', x: 4422, y: 1920, limitKmh: 120, zoneBadge: 'S5' },
  { id: 'sign_s5_2', x: 4554, y: 2380, limitKmh: 120 },
  { id: 'sign_s5_3', x: 4422, y: 2950, limitKmh: 120 },
  { id: 'sign_s5_4', x: 4554, y: 3330, limitKmh: 120, zoneBadge: 'S5' },
  // Droga Ekspresowa S8 (120 km/h)
  { id: 'sign_s8_1', x: 6940, y: 1260, limitKmh: 120, zoneBadge: 'S8' },
  { id: 'sign_s8_2', x: 7600, y: 980, limitKmh: 120 },
  { id: 'sign_s8_3', x: 8420, y: 1260, limitKmh: 120, zoneBadge: 'S8' },
  { id: 'sign_s8_4', x: 9120, y: 980, limitKmh: 120 },
  { id: 'sign_s8_5', x: 9620, y: 1260, limitKmh: 120, zoneBadge: 'S8' },
  { id: 'sign_s8_6', x: 10520, y: 980, limitKmh: 120 },
  { id: 'sign_s8_7', x: 11380, y: 1260, limitKmh: 120 },
  { id: 'sign_s8_8', x: 12650, y: 980, limitKmh: 120, zoneBadge: 'S8' },
  { id: 'sign_s8_9', x: 14100, y: 1260, limitKmh: 120, zoneBadge: 'S8' },
  { id: 'sign_s8_10', x: 15800, y: 980, limitKmh: 120 },
  { id: 'sign_s8_11', x: 17400, y: 1260, limitKmh: 120, zoneBadge: 'S8' },
  { id: 'sign_s8_12', x: 19100, y: 980, limitKmh: 120, zoneBadge: 'S8' },
  // Autostrada A2 (140 km/h)
  { id: 'sign_a2_1', x: 780, y: 3762, limitKmh: 140, zoneBadge: 'A2' },
  { id: 'sign_a2_2', x: 2150, y: 3398, limitKmh: 140 },
  { id: 'sign_a2_3', x: 3780, y: 3762, limitKmh: 140, zoneBadge: 'A2' },
  { id: 'sign_a2_4', x: 4720, y: 3398, limitKmh: 140, zoneBadge: 'A2' },
  { id: 'sign_a2_5', x: 5950, y: 3762, limitKmh: 140 },
  { id: 'sign_a2_6', x: 7020, y: 3398, limitKmh: 140, zoneBadge: 'A2' },
  { id: 'sign_a2_7', x: 8220, y: 3762, limitKmh: 140 },
  { id: 'sign_a2_8', x: 9850, y: 3398, limitKmh: 140, zoneBadge: 'A2' },
  { id: 'sign_a2_9', x: 11100, y: 3762, limitKmh: 140, zoneBadge: 'A2' },
  { id: 'sign_a2_10', x: 12080, y: 3398, limitKmh: 140 },
  { id: 'sign_a2_11', x: 13800, y: 3762, limitKmh: 140, zoneBadge: 'A2' },
  { id: 'sign_a2_12', x: 15600, y: 3398, limitKmh: 140, zoneBadge: 'A2' },
  { id: 'sign_a2_13', x: 17400, y: 3762, limitKmh: 140, zoneBadge: 'A2' },
  { id: 'sign_a2_14', x: 19550, y: 3398, limitKmh: 140, zoneBadge: 'A2' },
  { id: 'sign_a2_15', x: 21400, y: 3762, limitKmh: 140, zoneBadge: 'A2' },
  { id: 'sign_a2_16', x: 23400, y: 3398, limitKmh: 140, zoneBadge: 'A2' },
  { id: 'sign_a2_17', x: 25100, y: 3762, limitKmh: 140, zoneBadge: 'A2' },
  // Droga Krajowa DK-92 & DK-50 (90 km/h)
  { id: 'sign_dk92_f1', x: 9282, y: 890, limitKmh: 90, zoneBadge: 'DK92' },
  { id: 'sign_dk92_1', x: 11682, y: 900, limitKmh: 90, zoneBadge: 'DK92' },
  { id: 'sign_dk92_2', x: 11838, y: 1460, limitKmh: 90, zoneBadge: 'DK92' },
  { id: 'sign_dk92_3', x: 11682, y: 2150, limitKmh: 90 },
  { id: 'sign_dk92_4', x: 11838, y: 2780, limitKmh: 90, zoneBadge: 'DK92' },
  { id: 'sign_dk92_5', x: 11682, y: 3280, limitKmh: 90 },
  { id: 'sign_dk50_1', x: 16082, y: 1380, limitKmh: 90, zoneBadge: 'DK92' },
  { id: 'sign_dk50_2', x: 16238, y: 2050, limitKmh: 90 },
  { id: 'sign_dk50_3', x: 16082, y: 2980, limitKmh: 90, zoneBadge: 'DK92' },
  // Wieś Lipowa — Obszar zabudowany (50 km/h)
  { id: 'sign_vil_in', x: 9426, y: 840, limitKmh: 50, zoneBadge: 'WIEŚ' },
  { id: 'sign_vil_1', x: 9420, y: 642, limitKmh: 50, zoneBadge: 'WIEŚ' },
  { id: 'sign_vil_2', x: 10180, y: 798, limitKmh: 50 },
  { id: 'sign_vil_3', x: 10820, y: 642, limitKmh: 50 },
  { id: 'sign_vil_4', x: 11580, y: 798, limitKmh: 50, zoneBadge: 'WIEŚ' },
  // Wieś Brzozówka — Obszar zabudowany (50 km/h)
  { id: 'sign_vil2_1', x: 13520, y: 642, limitKmh: 50, zoneBadge: 'WIEŚ' },
  { id: 'sign_vil2_2', x: 14420, y: 798, limitKmh: 50, zoneBadge: 'WIEŚ' },
  { id: 'sign_vil2_3', x: 15450, y: 642, limitKmh: 50, zoneBadge: 'WIEŚ' },
  // Wieś Słoneczna — Obszar zabudowany (50 km/h)
  { id: 'sign_vil3_1', x: 16250, y: 2302, limitKmh: 50, zoneBadge: 'WIEŚ' },
  { id: 'sign_vil3_2', x: 17320, y: 2458, limitKmh: 50, zoneBadge: 'WIEŚ' },
  { id: 'sign_vil3_3', x: 18480, y: 2302, limitKmh: 50, zoneBadge: 'WIEŚ' },
  // Nowe Miasto „Bursztynowe” (50 km/h)
  { id: 'sign_ec_1', x: 19950, y: 370, limitKmh: 50, zoneBadge: 'MIASTO' },
  { id: 'sign_ec_2', x: 21800, y: 582, limitKmh: 50, zoneBadge: 'MIASTO' },
  { id: 'sign_ec_3', x: 23900, y: 370, limitKmh: 50 },
  { id: 'sign_ec_4', x: 20150, y: 1016, limitKmh: 50, zoneBadge: 'MIASTO' },
  { id: 'sign_ec_5', x: 22600, y: 1196, limitKmh: 50 },
  { id: 'sign_ec_6', x: 21200, y: 1662, limitKmh: 50, zoneBadge: 'MIASTO' },
];

export const ROAD_SPEED_SIGNS: RoadSpeedSignSpec[] = [
  ...BASE_HEARTLAND_SPEED_SIGNS.map((s) => ({ ...s, x: MC_DX + s.x, y: MC_DY + s.y })),
  // Regional Polish Road Speed Signs across the 200 km region
  { id: 'sign_dk28_w', x: 18400, y: 40610, limitKmh: 90, zoneBadge: 'DK28' },
  { id: 'sign_dk28_e', x: 58400, y: 40610, limitKmh: 90, zoneBadge: 'DK28' },
  { id: 'sign_gryfow_50', x: 18600, y: 37870, limitKmh: 50, zoneBadge: 'MIASTO' },
  { id: 'sign_zakopane_50', x: 56200, y: 37870, limitKmh: 50, zoneBadge: 'MIASTO' },
  { id: 'sign_a2_west', x: 12000, y: 22260, limitKmh: 140, zoneBadge: 'A2' },
  { id: 'sign_a2_east', x: 64000, y: 22260, limitKmh: 140, zoneBadge: 'A2' },
  { id: 'sign_s11_m', x: 15940, y: 24000, limitKmh: 120, zoneBadge: 'S11' },
  { id: 'sign_s17_m', x: 56340, y: 24000, limitKmh: 120, zoneBadge: 'S17' },
  { id: 'sign_torun_50', x: 15800, y: 15110, limitKmh: 50, zoneBadge: 'MIASTO' },
  { id: 'sign_dk15_90', x: 38000, y: 15110, limitKmh: 90, zoneBadge: 'DK15' },
  { id: 'sign_katowice_50', x: 56200, y: 15110, limitKmh: 50, zoneBadge: 'MIASTO' },
  { id: 'sign_lesna_50', x: 47200, y: 15110, limitKmh: 50, zoneBadge: 'WIEŚ' },
  { id: 'sign_zielona_50', x: 22200, y: 19310, limitKmh: 50, zoneBadge: 'WIEŚ' },
  { id: 'sign_dolna_50', x: 41000, y: 31710, limitKmh: 50, zoneBadge: 'WIEŚ' },
  { id: 'sign_ustka_50', x: 36800, y: 6010, limitKmh: 50, zoneBadge: 'MIASTO' },
  { id: 'sign_gdansk_50', x: 41000, y: 6010, limitKmh: 50, zoneBadge: 'MIASTO' },
  { id: 'sign_hel_50', x: 56800, y: 6010, limitKmh: 50, zoneBadge: 'MIASTO' },
];

const BASE_HEARTLAND_TREES: Array<{ x: number; y: number; r: number }> = [
  { x: 660, y: 74, r: 28 },
  { x: 840, y: 64, r: 24 },
  { x: 1030, y: 80, r: 28 },
  { x: 1267, y: 46, r: 18 },
  { x: 1472, y: 44, r: 18 },
  { x: 2726, y: 48, r: 16 },
  { x: 2965, y: 88, r: 26 },
  { x: 3310, y: 88, r: 26 },
  { x: 2970, y: 245, r: 22 },
  { x: 3305, y: 245, r: 22 },
  { x: 3500, y: 76, r: 24 },
  { x: 3740, y: 72, r: 26 },
  { x: 4968, y: 94, r: 20 },
  { x: 6320, y: 120, r: 26 },
  { x: 422, y: 830, r: 22 },
  { x: 808, y: 830, r: 22 },
  { x: 1192, y: 830, r: 22 },
  { x: 1578, y: 830, r: 22 },
  { x: 1962, y: 830, r: 22 },
  { x: 2262, y: 780, r: 18 },
  { x: 2890, y: 830, r: 20 },
  { x: 108, y: 1626, r: 22 },
  { x: 1060, y: 1560, r: 24 },
  { x: 1960, y: 1560, r: 24 },
  { x: 2920, y: 1560, r: 24 },
  { x: 3680, y: 1560, r: 24 },
  { x: 4380, y: 1560, r: 24 },
  { x: 5516, y: 1560, r: 24 },
  { x: 300, y: 1900, r: 22 },
  { x: 960, y: 1900, r: 22 },
  { x: 1700, y: 1900, r: 24 },
  { x: 2560, y: 1900, r: 24 },
  { x: 3440, y: 1900, r: 26 },
  { x: 4410, y: 1900, r: 26 },
  { x: 5470, y: 1940, r: 28 },
  { x: 6950, y: 840, r: 30 },
  { x: 7420, y: 1460, r: 32 },
  { x: 8120, y: 860, r: 30 },
  { x: 8820, y: 1540, r: 34 },
  { x: 9380, y: 510, r: 26 },
  { x: 9760, y: 520, r: 24 },
  { x: 10160, y: 495, r: 26 },
  { x: 10380, y: 505, r: 24 },
  { x: 10840, y: 520, r: 28 },
  { x: 11240, y: 515, r: 26 },
  { x: 11640, y: 510, r: 28 },
  { x: 9540, y: 1380, r: 30 },
  { x: 10640, y: 1500, r: 32 },
  { x: 10880, y: 1620, r: 28 },
  { x: 11420, y: 1520, r: 30 },
  { x: 9120, y: 3180, r: 28 },
  { x: 9720, y: 3180, r: 28 },
  { x: 7400, y: 3200, r: 34 },
  { x: 5800, y: 2950, r: 34 },
  { x: 13480, y: 500, r: 26 },
  { x: 14220, y: 500, r: 26 },
  { x: 14850, y: 510, r: 28 },
  { x: 15450, y: 510, r: 26 },
  { x: 16400, y: 2080, r: 28 },
  { x: 17200, y: 2080, r: 26 },
  { x: 18100, y: 2080, r: 28 },
  { x: 22660, y: 86, r: 26 },
  { x: 23010, y: 86, r: 26 },
  { x: 20400, y: 830, r: 22 },
  { x: 21800, y: 830, r: 22 },
  { x: 23800, y: 830, r: 22 },
];

function isTreeOverlappingAnyRoad(x: number, y: number, r: number): boolean {
  const pad = Math.max(18, r + 14);
  for (let i = 0; i < WORLD_ROUNDABOUTS.length; i++) {
    const rbt = WORLD_ROUNDABOUTS[i];
    const d = Math.hypot(x - rbt.x, y - rbt.y);
    if (d >= rbt.islandRadius - 2 && d <= rbt.outerRadius + pad) return true;
  }
  for (let i = 0; i < FORMER_ROUNDABOUT_JUNCTIONS.length; i++) {
    const jn = FORMER_ROUNDABOUT_JUNCTIONS[i];
    if (Math.hypot(x - jn.x, y - jn.y) <= jn.outerRadius + pad) return true;
  }
  const nearbyRoads = CITY_ROAD_GRID.query(x, y, pad + 20);
  for (let i = 0; i < nearbyRoads.length; i++) {
    if (distancePointToRect(x, y, nearbyRoads[i]) <= pad) return true;
  }
  if (isPointOnBridge(x, y, pad)) return true;
  for (let i = 0; i < WORLD_ROADSIDE_LAYBYS.length; i++) {
    if (distancePointToRect(x, y, WORLD_ROADSIDE_LAYBYS[i]) <= pad) return true;
  }
  for (let i = 0; i < ALL_FORECOURT_RECTS.length; i++) {
    if (distancePointToRect(x, y, ALL_FORECOURT_RECTS[i]) <= pad) return true;
  }
  return false;
}

export const TREES: Array<{ x: number; y: number; r: number }> = [
  ...BASE_HEARTLAND_TREES.map((t) => ({ x: MC_DX + t.x, y: MC_DY + t.y, r: t.r })),
  ...EXTRA_TREES,
].filter((t) => !isTreeOverlappingAnyRoad(t.x, t.y, t.r));

const TREE_GRID = new SpatialTreeGrid(TREES, 600);

export interface ParkingBaySpec {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  spots: number;
  label: string;
  isShopBay?: boolean;
}

const BASE_HEARTLAND_PARKING_BAYS: ParkingBaySpec[] = [
  { id: 'bay_res_nw', x: 646, y: 196, w: 422, h: 112, spots: 5, label: 'P · OSIEDLE' },
  { id: 'bay_skyline_vip', x: 3380, y: 196, w: 516, h: 112, spots: 6, label: 'P · VIP SKYLINE' },
  { id: 'bay_cafe_blvd', x: 646, y: 1258, w: 422, h: 112, spots: 5, label: 'P · BULWAR CAFE' },
  { id: 'bay_casino_vip', x: 2450, y: 1258, w: 422, h: 112, spots: 5, label: 'P · KASYNO ROYAL VIP (00:00-03:00 · 12 KAMER CCTV)' },
  { id: 'bay_parkowa_east', x: 4580, y: 1516, w: 432, h: 116, spots: 5, label: 'P · ALEJA PARKOWA' },
  { id: 'bay_shops_centrum', x: 1090, y: 256, w: 590, h: 74, spots: 7, label: 'P · SKLEPY CENTRUM (DOMY / MODA / ROWERY / ŻABKA)', isShopBay: true },
  { id: 'bay_shops_gsm_mil', x: 1710, y: 256, w: 280, h: 74, spots: 3, label: 'P · ELEKTRO GSM & MILITARIA 24', isShopBay: true },
  { id: 'bay_dealerships', x: 420, y: 618, w: 510, h: 76, spots: 6, label: 'P · ALEJA SALONÓW SAMOCHODOWYCH', isShopBay: true },
  { id: 'bay_hospital_police', x: 4560, y: 256, w: 660, h: 74, spots: 7, label: 'P · SZPITAL SOR & KOMENDA POLICJI', isShopBay: true },
  { id: 'bay_mega_gym', x: 5650, y: 256, w: 480, h: 74, spots: 5, label: 'P · TITAN MEGA GYM 24/7', isShopBay: true },
  { id: 'bay_zabka_osiedle', x: 1130, y: 904, w: 300, h: 74, spots: 3, label: 'P · ŻABKA OSIEDLE & BISTRO', isShopBay: true },
  { id: 'bay_zabka_bulwar', x: 2940, y: 1258, w: 340, h: 112, spots: 4, label: 'P · ŻABKA BULWAR & PASAŻ', isShopBay: true },
  { id: 'bay_village_lipowa', x: 9840, y: 582, w: 420, h: 74, spots: 5, label: 'P · WIEŚ LIPOWA (SKLEP GS & KARCZMA)', isShopBay: true },
  { id: 'bay_village_brzozowka', x: 13840, y: 582, w: 420, h: 74, spots: 5, label: 'P · WIEŚ BRZOZÓWKA (SKLEP & GOSPODA)', isShopBay: true },
  { id: 'bay_village_sloneczna', x: 17020, y: 2246, w: 480, h: 74, spots: 5, label: 'P · WIEŚ SŁONECZNA (SKLEP & JEZIORO)', isShopBay: true },
  { id: 'bay_east_city_mall', x: 21080, y: 256, w: 460, h: 74, spots: 5, label: 'P · NOWE MIASTO — GALERIA AMBER MALL & ŻABKA', isShopBay: true },
  { id: 'bay_east_city_blvd', x: 20700, y: 1258, w: 516, h: 112, spots: 6, label: 'P · NOWE MIASTO — BULWAR BURSZTYNOWY' },
  { id: 'bay_school_west', x: 5480, y: 1876, w: 390, h: 108, spots: 5, label: 'P · PARKING SZKOLNY (ZACHÓD)', isShopBay: true },
  { id: 'bay_school_east', x: 6030, y: 1876, w: 390, h: 108, spots: 5, label: 'P · PARKING SZKOLNY (WSCHÓD)', isShopBay: true },
  { id: 'bay_school_students', x: 5480, y: 2006, w: 390, h: 108, spots: 4, label: 'P · PARKING UCZNIÓW & NAUCZYCIELI', isShopBay: true },
];

export const WORLD_PARKING_BAYS: ParkingBaySpec[] = [
  ...BASE_HEARTLAND_PARKING_BAYS.map((b) => ({ ...b, x: MC_DX + b.x, y: MC_DY + b.y })),
  { id: 'bay_gryfow_rynek', x: 4720, y: 5172, w: 320, h: 68, spots: 4, label: 'P · GRYFÓW-ZDRÓJ RYNEK', isShopBay: true },
  { id: 'bay_zakopane_centrum', x: 37320, y: 5172, w: 320, h: 68, spots: 4, label: 'P · ZAKOPANE-PODHALE', isShopBay: true },
  { id: 'bay_torun_starowka', x: 6160, y: 25712, w: 340, h: 68, spots: 4, label: 'P · STARY TORUŃ RYNEK', isShopBay: true },
  { id: 'bay_katowice_silesia', x: 35420, y: 25712, w: 340, h: 68, spots: 4, label: 'P · KATOWICE-POŁUDNIE CENTRUM', isShopBay: true },
  { id: 'bay_ustka_molo', x: 7260, y: 39172, w: 340, h: 68, spots: 4, label: 'P · USTKA-MORSKA MOLO & PLAŻA', isShopBay: true },
  { id: 'bay_gdansk_port', x: 21360, y: 39172, w: 340, h: 68, spots: 4, label: 'P · GDAŃSK-PORT BULWAR', isShopBay: true },
  { id: 'bay_nowe_miasto_park', x: MC_DX + 21640, y: MC_DY + 962, w: 320, h: 64, spots: 5, label: 'P · PARK BURSZTYNOWY' },
  { id: 'bay_wies_sloneczna_jezioro', x: MC_DX + 16880, y: MC_DY + 2442, w: 300, h: 64, spots: 4, label: 'P · JEZIORO SŁONECZNE' },
  { id: 'bay_dk15_zielona', x: 21800, y: 15064, w: 280, h: 66, spots: 4, label: 'P · WĘZEŁ DK-15 / DW-305' },
  { id: 'bay_dk28_przelecz', x: 38260, y: 40564, w: 300, h: 66, spots: 4, label: 'P · PRZEŁĘCZ GÓRSKA DK-28' },
];

const BASE_HEARTLAND_PARKING_SPOTS: Array<{ x: number; y: number; w: number; h: number; horizontal?: boolean; isCasinoVip?: boolean }> = [
  // Lot #1 (0..4): Residential North-West
  { x: 682, y: 252, w: 46, h: 86 },
  { x: 766, y: 252, w: 46, h: 86 },
  { x: 850, y: 252, w: 46, h: 86 },
  { x: 934, y: 252, w: 46, h: 86 },
  { x: 1018, y: 252, w: 46, h: 86 },
  // Lot #2 (5..10): VIP Skyline Tower North-East
  { x: 3426, y: 252, w: 46, h: 86 },
  { x: 3510, y: 252, w: 46, h: 86 },
  { x: 3594, y: 252, w: 46, h: 86 },
  { x: 3678, y: 252, w: 46, h: 86 },
  { x: 3762, y: 252, w: 46, h: 86 },
  { x: 3846, y: 252, w: 46, h: 86 },
  // Lot #3 (11..15): South Boulevard Cafe District
  { x: 682, y: 1312, w: 46, h: 86 },
  { x: 766, y: 1312, w: 46, h: 86 },
  { x: 850, y: 1312, w: 46, h: 86 },
  { x: 934, y: 1312, w: 46, h: 86 },
  { x: 1018, y: 1312, w: 46, h: 86 },
  // Lot #4 (16..20): Casino Royal VIP Night Parking
  { x: 2486, y: 1312, w: 46, h: 86, isCasinoVip: true },
  { x: 2570, y: 1312, w: 46, h: 86, isCasinoVip: true },
  { x: 2654, y: 1312, w: 46, h: 86, isCasinoVip: true },
  { x: 2738, y: 1312, w: 46, h: 86, isCasinoVip: true },
  { x: 2822, y: 1312, w: 46, h: 86, isCasinoVip: true },
  // Lot #5 (21..25): Civic / Restaurants East Parking
  { x: 4624, y: 1580, w: 46, h: 86 },
  { x: 4708, y: 1580, w: 46, h: 86 },
  { x: 4792, y: 1580, w: 46, h: 86 },
  { x: 4876, y: 1580, w: 46, h: 86 },
  { x: 4960, y: 1580, w: 46, h: 86 },
  // Lot #6 (26..28): Casino Royal VIP Valet Apron
  { x: 2942, y: 1001, w: 78, h: 40, horizontal: true, isCasinoVip: true },
  { x: 3030, y: 1001, w: 78, h: 40, horizontal: true, isCasinoVip: true },
  { x: 3118, y: 1001, w: 78, h: 40, horizontal: true, isCasinoVip: true },
  // Lot #7 (29..35): Shopfront Parking — Domy.pl / ModaLab / VeloLab / Żabka Centrum
  { x: 1126, y: 293, w: 44, h: 72 },
  { x: 1210, y: 293, w: 44, h: 72 },
  { x: 1294, y: 293, w: 44, h: 72 },
  { x: 1378, y: 293, w: 44, h: 72 },
  { x: 1462, y: 293, w: 44, h: 72 },
  { x: 1546, y: 293, w: 44, h: 72 },
  { x: 1630, y: 293, w: 44, h: 72 },
  // Lot #8 (36..38): Shopfront Parking — Elektro GSM & Militaria 24
  { x: 1756, y: 293, w: 44, h: 72 },
  { x: 1840, y: 293, w: 44, h: 72 },
  { x: 1924, y: 293, w: 44, h: 72 },
  // Lot #9 (39..44): Aleja Salonów Samochodowych
  { x: 458, y: 656, w: 44, h: 72 },
  { x: 542, y: 656, w: 44, h: 72 },
  { x: 626, y: 656, w: 44, h: 72 },
  { x: 710, y: 656, w: 44, h: 72 },
  { x: 794, y: 656, w: 44, h: 72 },
  { x: 878, y: 656, w: 44, h: 72 },
  // Lot #10 (45..50): Szpital Miejski & Komenda Policji
  { x: 4610, y: 293, w: 44, h: 72 },
  { x: 4700, y: 293, w: 44, h: 72 },
  { x: 4790, y: 293, w: 44, h: 72 },
  { x: 4970, y: 293, w: 44, h: 72 },
  { x: 5060, y: 293, w: 44, h: 72 },
  { x: 5150, y: 293, w: 44, h: 72 },
  // Lot #11 (51..55): Titan Mega Gym 24/7
  { x: 5696, y: 293, w: 44, h: 72 },
  { x: 5786, y: 293, w: 44, h: 72 },
  { x: 5876, y: 293, w: 44, h: 72 },
  { x: 5966, y: 293, w: 44, h: 72 },
  { x: 6056, y: 293, w: 44, h: 72 },
  // Lot #12 (56..58): Żabka Osiedle & Bistro
  { x: 1180, y: 940, w: 44, h: 72 },
  { x: 1270, y: 940, w: 44, h: 72 },
  { x: 1360, y: 940, w: 44, h: 72 },
  // Lot #13 (59..62): Żabka Bulwar
  { x: 2982, y: 1312, w: 46, h: 86 },
  { x: 3066, y: 1312, w: 46, h: 86 },
  { x: 3150, y: 1312, w: 46, h: 86 },
  { x: 3234, y: 1312, w: 46, h: 86 },
  // Lot #14 (63..66): Wieś Lipowa — Sklep GS & Karczma
  { x: 9884, y: 618, w: 44, h: 72 },
  { x: 9974, y: 618, w: 44, h: 72 },
  { x: 10064, y: 618, w: 44, h: 72 },
  { x: 10154, y: 618, w: 44, h: 72 },
  // Lot #15 (67..70): Wieś Brzozówka — Sklep & Gospoda
  { x: 13884, y: 618, w: 44, h: 72 },
  { x: 13974, y: 618, w: 44, h: 72 },
  { x: 14064, y: 618, w: 44, h: 72 },
  { x: 14154, y: 618, w: 44, h: 72 },
  // Lot #16 (71..74): Wieś Słoneczna — Sklep & Tawerna
  { x: 17074, y: 2282, w: 44, h: 72 },
  { x: 17164, y: 2282, w: 44, h: 72 },
  { x: 17254, y: 2282, w: 44, h: 72 },
  { x: 17344, y: 2282, w: 44, h: 72 },
  // Lot #17 (75..82): Nowe Miasto „Bursztynowe” — Galeria Amber Mall & Bulwar
  { x: 21130, y: 293, w: 44, h: 72 },
  { x: 21220, y: 293, w: 44, h: 72 },
  { x: 21310, y: 293, w: 44, h: 72 },
  { x: 21400, y: 293, w: 44, h: 72 },
  { x: 20750, y: 1312, w: 46, h: 86 },
  { x: 20840, y: 1312, w: 46, h: 86 },
  { x: 20930, y: 1312, w: 46, h: 86 },
  { x: 21020, y: 1312, w: 46, h: 86 },
  // Lot #18 (83..96): Kampus Szkolny
  { x: 5518, y: 1930, w: 46, h: 86 },
  { x: 5592, y: 1930, w: 46, h: 86 },
  { x: 5666, y: 1930, w: 46, h: 86 },
  { x: 5740, y: 1930, w: 46, h: 86 },
  { x: 5814, y: 1930, w: 46, h: 86 },
  { x: 6068, y: 1930, w: 46, h: 86 },
  { x: 6142, y: 1930, w: 46, h: 86 },
  { x: 6216, y: 1930, w: 46, h: 86 },
  { x: 6290, y: 1930, w: 46, h: 86 },
  { x: 6364, y: 1930, w: 46, h: 86 },
  { x: 5534, y: 2060, w: 46, h: 86 },
  { x: 5624, y: 2060, w: 46, h: 86 },
  { x: 5714, y: 2060, w: 46, h: 86 },
  { x: 5804, y: 2060, w: 46, h: 86 },
  // Lot #19 (97..104): Centrum Auto A2
  { x: 14010, y: 3305, w: 46, h: 86 },
  { x: 14090, y: 3305, w: 46, h: 86 },
  { x: 14170, y: 3305, w: 46, h: 86 },
  { x: 14250, y: 3305, w: 46, h: 86 },
  { x: 14560, y: 3305, w: 46, h: 86 },
  { x: 14640, y: 3305, w: 46, h: 86 },
  { x: 14720, y: 3305, w: 46, h: 86 },
  { x: 14800, y: 3305, w: 46, h: 86 },
];

export const PARKING_SPOTS: Array<{ x: number; y: number; w: number; h: number; horizontal?: boolean; isCasinoVip?: boolean }> =
  BASE_HEARTLAND_PARKING_SPOTS.map((s) => ({ ...s, x: MC_DX + s.x, y: MC_DY + s.y }));

export const CASINO_VIP_SPOT_INDICES = new Set<number>([16, 17, 18, 19, 20, 26, 27, 28]);

export const FRIEND_HANGOUT_SPOTS: FriendHangoutSpotSpec[] = [
  {
    id: 'park_friends',
    name: 'Paczką w Parku Miejskim (przy Fontannie)',
    shortName: '👥 Znajomi w Parku',
    x: MC_DX + 3138,
    y: MC_DY + 238,
    friends: [
      {
        name: 'Kacper „Kapi”',
        role: 'Ziomek ze szkoły',
        shirtHex: '#2563eb',
        offsetX: -28,
        offsetY: -8,
        quote: '„Siema! Co tam słychać? Jakie plany na dzisiaj?”',
      },
      {
        name: 'Mati',
        role: 'Kumpel z osiedla',
        shirtHex: '#16a34a',
        offsetX: 28,
        offsetY: -6,
        quote: '„Siedzimy przy fontannie, wbijaj pogadać!”',
      },
    ],
    activities: [
      {
        id: 'park_chill',
        label: '🗣️ Pogadaj na ławce i pośmiej się z ekipą (Darmowe)',
        costPLN: 0,
        durationMin: 45,
        happinessGain: 14,
        restGain: 10,
        knowledgeGain: 1,
        description: 'Spędzasz 45 minut na luźnej rozmowie z Kacprem i Matim przy fontannie.',
      },
      {
        id: 'park_pizza',
        label: '🍕 Zamówcie wielką pizzę i napoje do parku (80 zł)',
        costPLN: 80,
        durationMin: 60,
        happinessGain: 22,
        restGain: 18,
        knowledgeGain: 1,
        description: 'Stawiasz ekipie gorącą pizzę z dostawą prosto na ławkę w parku!',
      },
    ],
  },
  {
    id: 'cafe_friends',
    name: 'Taras Kawiarni „Cafe Bulwar” (Bulwar Południowy)',
    shortName: '☕ Znajomi w Cafe Bulwar',
    x: MC_DX + 1310,
    y: MC_DY + 1235,
    friends: [
      {
        name: 'Zuza',
        role: 'Znajoma z miasta',
        shirtHex: '#ec4899',
        offsetX: -26,
        offsetY: 16,
        quote: '„Kawa na nowym Bulwarze smakuje najlepiej!”',
      },
      {
        name: 'Filip',
        role: 'Młody inwestor',
        shirtHex: '#0284c7',
        offsetX: 26,
        offsetY: 16,
        quote: '„Omawiamy nowe okazje w mieście, dosiądź się!”',
      },
    ],
    activities: [
      {
        id: 'cafe_coffee',
        label: '☕ Wypij kawę mrożoną i pogadaj o mieście (65 zł)',
        costPLN: 65,
        durationMin: 50,
        happinessGain: 18,
        restGain: 14,
        knowledgeGain: 2,
        description: 'Rozmawiacie przy stoliku na Bulwarze Południowym o trendach, autach i inwestycjach.',
      },
      {
        id: 'cafe_lunch',
        label: '🥐 Postaw brunch VIP dla znajomych (220 zł)',
        costPLN: 220,
        durationMin: 75,
        happinessGain: 28,
        restGain: 22,
        knowledgeGain: 3,
        description: 'Wspólny brunch na tarasie Cafe Bulwar z Zuzą i Filipem ładuje baterie na cały dzień!',
      },
    ],
  },
  {
    id: 'marina_friends',
    name: 'Ekipa na Molo w Marinie Jachtowej',
    shortName: '🛥️ Znajomi w Marinie',
    x: MC_DX + 3920,
    y: MC_DY + 718,
    friends: [
      {
        name: 'Wiktoria',
        role: 'Influencerka',
        shirtHex: '#f59e0b',
        offsetX: -30,
        offsetY: 10,
        quote: '„Ten widok na jachty o zachodzie słońca to czysty luksus!”',
      },
      {
        name: 'Maks',
        role: 'Kolekcjoner zegarków',
        shirtHex: '#8b5cf6',
        offsetX: 30,
        offsetY: 10,
        quote: '„Kiedy kupujesz swój własny jacht albo willę?”',
      },
    ],
    activities: [
      {
        id: 'marina_walk',
        label: '🌊 Spacer po molo i rozmowa przy jachtach (0 zł)',
        costPLN: 0,
        durationMin: 45,
        happinessGain: 16,
        restGain: 12,
        knowledgeGain: 2,
        description: 'Spacerujesz ze znajomymi wzdłuż oświetlonego nabrzeża i jachtów.',
      },
      {
        id: 'marina_drinks',
        label: '🍹 Postaw drinki i przekąski na pokładzie (350 zł)',
        costPLN: 350,
        durationMin: 70,
        happinessGain: 30,
        restGain: 20,
        knowledgeGain: 2,
        description: 'Wieczorny chillout z Wiktorią i Maksem przy luksusowych jachtach!',
      },
    ],
  },
  {
    id: 'club_friends',
    name: 'Ekipa przed Klubem Nocnym „Mirage & Onyx VIP”',
    shortName: '💃 Znajomi pod Klubem',
    x: MC_DX + 2515,
    y: MC_DY + 678,
    friends: [
      {
        name: 'Dawid „DJ”',
        role: 'Promotor klubowy',
        shirtHex: '#a855f7',
        offsetX: -24,
        offsetY: -6,
        quote: '„Dzisiaj w Onyxie i Mirage jest ogień! Wchodzimy?”',
      },
      {
        name: 'Ola',
        role: 'Królowa parkietu',
        shirtHex: '#f43f5e',
        offsetX: 24,
        offsetY: -6,
        quote: '„Zarezerwujmy stolik i bawmy się do rana!”',
      },
    ],
    activities: [
      {
        id: 'club_before',
        label: '🎶 Before ze znajomymi przed wejściem do klubu (120 zł)',
        costPLN: 120,
        durationMin: 45,
        happinessGain: 20,
        restGain: 8,
        knowledgeGain: 1,
        description: 'Rozkręcacie atmosferę ze znajomymi przed wejściem na imprezę!',
      },
    ],
  },
];

// Static solid obstacles (walls + furniture + commercial buildings).
export const STATIC_COLLIDERS: Rect[] = [
  // Dom Rodziców (HOUSE_BOUNDS) walls, partition, and furniture (indices 0..14; index 7 = sofa!)
  ...PARENTS_HOME_WORLD_LAYOUT.wallSegments,
  ...PARENTS_HOME_WORLD_LAYOUT.partitionSegments,
  ...PARENTS_HOME_WORLD_LAYOUT.furnitureColliders,

  // Parking bay back curbs / hedge fences
  sRect(830, 176, 238, 12),
  sRect(3380, 176, 516, 12),
  sRect(636, 1376, 432, 12),
  sRect(2440, 1376, 432, 12),
  sRect(4580, 1504, 432, 12),

  // City Park central fountain basin & non-enterable landmarks
  sRect(3102, 142, 72, 72),
  SKYLINE_TOWER_RECT,
  sRect(2044, 74, 306, 144),

  // South side: Port Dock, Marina water basin & Komis / Parking Kiosks (Dealerships are enterable!)
  ...AUTO_LOTS.map((lot) => lot.officeRect),
  CHOP_SHOP_DOCK_RECT,
  sRect(3585, 760, 755, 210),

  // Highway MOP & Village Rural Structures (solid obstacles for pedestrians)
  { x: HIGHWAY_MOP_RECT.x + 20, y: HIGHWAY_MOP_RECT.y + 16, w: 320, h: 120 },
  { x: HIGHWAY_MOP_EAST_RECT.x + 20, y: HIGHWAY_MOP_EAST_RECT.y + 16, w: 320, h: 120 },
  AUTO_CENTRUM_RECT,
  { x: GAS_STATION_SOUTH_RECT.x + 20, y: GAS_STATION_SOUTH_RECT.y + 12, w: 260, h: 110 },
  { x: GAS_STATION_VILLAGE_RECT.x + 20, y: GAS_STATION_VILLAGE_RECT.y + 14, w: 280, h: 115 },
  { x: GAS_STATION_EAST_CITY_RECT.x + 20, y: GAS_STATION_EAST_CITY_RECT.y + 14, w: 280, h: 125 },
  EAST_CITY_TOWER_RECT,
  VILLAGE_STRUCTURES.cottage1,
  VILLAGE_STRUCTURES.cottage2,
  VILLAGE_STRUCTURES.cottage3,
  VILLAGE_STRUCTURES.barn,
  VILLAGE_STRUCTURES.silo1,
  VILLAGE_STRUCTURES.silo2,
  VILLAGE_STRUCTURES.windmill,
  VILLAGE_STRUCTURES.tractor,
  VILLAGE_STRUCTURES.shrine,
  { x: VILLAGE_POND_RECT.x + 14, y: VILLAGE_POND_RECT.y + 16, w: VILLAGE_POND_RECT.w - 28, h: VILLAGE_POND_RECT.h - 28 },
  VILLAGE2_STRUCTURES.cottage1,
  VILLAGE2_STRUCTURES.cottage2,
  VILLAGE2_STRUCTURES.cottage3,
  VILLAGE2_STRUCTURES.sawmill,
  VILLAGE2_STRUCTURES.church,
  VILLAGE3_STRUCTURES.cottage1,
  VILLAGE3_STRUCTURES.cottage2,
  VILLAGE3_STRUCTURES.boathouse,
  { x: VILLAGE3_LAKE_RECT.x + 14, y: VILLAGE3_LAKE_RECT.y + 16, w: VILLAGE3_LAKE_RECT.w - 28, h: VILLAGE3_LAKE_RECT.h - 28 },

  // Regional non-enterable landmarks & gas station canopies/buildings + mockup town buildings
  GRYFOW_MARKET_RECT,
  TORUN_MARKET_RECT,
  KATOWICE_SKY_RECT,
  GDANSK_PORT_CRANES_RECT,
  COASTAL_LIGHTHOUSE_RECT,
  { x: GAS_STATION_MOUNTAIN_RECT.x + 20, y: GAS_STATION_MOUNTAIN_RECT.y + 14, w: 240, h: 100 },
  { x: TORUN_GAS_RECT.x + 20, y: TORUN_GAS_RECT.y + 14, w: 240, h: 100 },
  { x: KATOWICE_GAS_RECT.x + 20, y: KATOWICE_GAS_RECT.y + 14, w: 240, h: 100 },
  { x: GAS_STATION_COAST_RECT.x + 20, y: GAS_STATION_COAST_RECT.y + 14, w: 240, h: 100 },
  { x: GDANSK_GAS_RECT.x + 20, y: GDANSK_GAS_RECT.y + 14, w: 240, h: 100 },
  // Zakład Karny „Czarny Bór” — outer walls & internal cellblocks (leaving Gatehouse door open on South)
  PRISON_CELLBLOCK_A_RECT,
  PRISON_CELLBLOCK_B_RECT,
  PRISON_CELLBLOCK_C_RECT,
  { x: PRISON_COMPLEX_COMPOUND_RECT.x, y: PRISON_COMPLEX_COMPOUND_RECT.y, w: PRISON_COMPLEX_COMPOUND_RECT.w, h: 28 },
  { x: PRISON_COMPLEX_COMPOUND_RECT.x, y: PRISON_COMPLEX_COMPOUND_RECT.y, w: 28, h: PRISON_COMPLEX_COMPOUND_RECT.h },
  { x: PRISON_COMPLEX_COMPOUND_RECT.x + PRISON_COMPLEX_COMPOUND_RECT.w - 28, y: PRISON_COMPLEX_COMPOUND_RECT.y, w: 28, h: PRISON_COMPLEX_COMPOUND_RECT.h },
  { x: PRISON_COMPLEX_COMPOUND_RECT.x, y: PRISON_COMPLEX_COMPOUND_RECT.y + PRISON_COMPLEX_COMPOUND_RECT.h - 28, w: PRISON_GATEHOUSE_RECT.x - PRISON_COMPLEX_COMPOUND_RECT.x, h: 28 },
  { x: PRISON_GATEHOUSE_RECT.x + PRISON_GATEHOUSE_RECT.w, y: PRISON_COMPLEX_COMPOUND_RECT.y + PRISON_COMPLEX_COMPOUND_RECT.h - 28, w: (PRISON_COMPLEX_COMPOUND_RECT.x + PRISON_COMPLEX_COMPOUND_RECT.w) - (PRISON_GATEHOUSE_RECT.x + PRISON_GATEHOUSE_RECT.w), h: 28 },
  // Border Foreign Drop-off Warehouse building shell (leaving road & pad wide open)
  { x: BORDER_DROPOFF_COMPOUND_RECT.x + 120, y: BORDER_DROPOFF_COMPOUND_RECT.y + 20, w: 680, h: 210 },
  ...WORLD_MOCKUP_BUILDINGS.map((m) => m.rect),
  ...INTERCITY_TERMINAL_BUILDING_RECTS,
  ...FOREIGN_BRAND_BUILDINGS.map((b) =>
    b.kind === 'gas'
      ? { x: b.rect.x + 20, y: b.rect.y + 14, w: b.rect.w - 40, h: 100 }
      : b.rect
  ),
];

export function isShopOrZabkaBuilding(
  id: LiveLocationId,
  theme: BuildingInteriorTheme,
  serviceKey: string
): boolean {
  if (theme === 'zabka' || serviceKey === 'zabka') return true;
  if (
    id.includes('zabka') ||
    id.endsWith('_shop') ||
    id.startsWith('de_aldi') ||
    id.startsWith('de_rewe') ||
    id.startsWith('de_lidl') ||
    id.startsWith('de_edeka') ||
    id.startsWith('de_netto') ||
    id.startsWith('sk_billa') ||
    id.startsWith('sk_kaufland') ||
    id.startsWith('sk_tesco') ||
    id.startsWith('sk_jednota')
  ) {
    return true;
  }
  if (
    id === 'clothing_shop' ||
    id === 'bike_shop' ||
    id === 'gsm_shop' ||
    id === 'militaria' ||
    id === 'watch_shop' ||
    id === 'luxury_clothing_shop' ||
    id === 'east_city_mall'
  ) {
    return true;
  }
  return false;
}

function makeEnterableSpec(params: {
  id: LiveLocationId;
  name: string;
  theme: BuildingInteriorTheme;
  serviceKey: string;
  rect: Rect;
  doorSide: 'north' | 'south';
  clerkLabel: string;
  actionLabel: string;
}): EnterableBuildingSpec {
  const { rect, doorSide } = params;
  const doorWidth = Math.min(54, Math.max(42, Math.round(rect.w * 0.28)));
  const doorX = Math.round(rect.x + rect.w / 2);
  const doorY = doorSide === 'south' ? rect.y + rect.h : rect.y;
  const insidePoint =
    doorSide === 'south'
      ? { x: doorX, y: rect.y + rect.h - 38 }
      : { x: doorX, y: rect.y + 38 };
  const outsidePoint =
    doorSide === 'south'
      ? { x: doorX, y: rect.y + rect.h + 26 }
      : { x: doorX, y: rect.y - 26 };
  const clerkPos =
    params.theme === 'railway_station'
      ? {
          x: rect.x + Math.round(rect.w * 0.24),
          y: doorSide === 'south' ? rect.y + 42 : rect.y + rect.h - 42,
        }
      : doorSide === 'south'
        ? { x: doorX, y: rect.y + 38 }
        : { x: doorX, y: rect.y + rect.h - 38 };

  const isRailwayStation = params.theme === 'railway_station';
  const platformDoorSide: 'north' | 'south' | undefined = isRailwayStation
    ? doorSide === 'south'
      ? 'north'
      : 'south'
    : undefined;
  const platformDoorX = isRailwayStation ? doorX : undefined;
  const platformDoorY = isRailwayStation
    ? platformDoorSide === 'north'
      ? rect.y
      : rect.y + rect.h
    : undefined;
  const platformDoorWidth = isRailwayStation ? 68 : undefined;
  const platformInsidePoint = isRailwayStation
    ? {
        x: doorX,
        y: platformDoorSide === 'north' ? rect.y + 34 : rect.y + rect.h - 34,
      }
    : undefined;
  const platformPoint = isRailwayStation
    ? {
        x: doorX,
        y: platformDoorSide === 'north' ? rect.y - 22 : rect.y + rect.h + 22,
      }
    : undefined;

  const hasWc = !isShopOrZabkaBuilding(params.id, params.theme, params.serviceKey);
  let wcRect: Rect | undefined;
  let wcPos: Vec2 | undefined;

  if (hasWc) {
    if (params.id === 'mord_center') {
      wcRect = { x: rect.x + rect.w - 66, y: rect.y + 114, w: 52, h: 46 };
      wcPos = { x: rect.x + rect.w - 40, y: rect.y + 100 };
    } else if (params.id === 'school_campus') {
      wcRect = { x: rect.x + rect.w - 72, y: rect.y + 16, w: 56, h: 52 };
      wcPos = { x: rect.x + rect.w - 86, y: rect.y + 42 };
    } else if (params.id === 'clinic') {
      wcRect = { x: rect.x + rect.w - 52, y: rect.y + 16, w: 40, h: 38 };
      wcPos = { x: rect.x + rect.w - 32, y: rect.y + 64 };
    } else {
      const wcW = Math.min(46, Math.max(36, Math.round(rect.w * 0.22)));
      const wcH = 40;
      const wcX = rect.x + rect.w - wcW - 12;
      const wcY = doorSide === 'south' ? rect.y + 34 : rect.y + rect.h - wcH - 34;
      wcRect = { x: wcX, y: wcY, w: wcW, h: wcH };
      wcPos = {
        x: Math.round(wcX + wcW / 2),
        y: doorSide === 'south' ? wcY + wcH + 14 : wcY - 14,
      };
    }
  }

  return {
    ...params,
    doorX,
    doorY,
    doorWidth,
    insidePoint,
    outsidePoint,
    platformDoorSide,
    platformDoorX,
    platformDoorY,
    platformDoorWidth,
    platformInsidePoint,
    platformPoint,
    clerkPos,
    hasWc,
    wcRect,
    wcPos,
  };
}

export const ENTERABLE_BUILDINGS: EnterableBuildingSpec[] = [
  makeEnterableSpec({
    id: 'zabka',
    name: 'Sklep Żabka (Centrum)',
    theme: 'zabka',
    serviceKey: 'zabka',
    rect: ZABKA_RECT,
    doorSide: 'south',
    clerkLabel: 'Kasjerka Żabki',
    actionLabel: '🛒 Podejdź do kasy — Zakupy w Żabce',
  }),
  ...EXTRA_ZABKA_STORES.map((z) =>
    makeEnterableSpec({
      id: z.id,
      name: z.name,
      theme: 'zabka',
      serviceKey: 'zabka',
      rect: z.rect,
      doorSide: z.doorSide,
      clerkLabel: 'Kasjer Żabki',
      actionLabel: '🛒 Podejdź do kasy — Zakupy w Żabce',
    })
  ),
  makeEnterableSpec({
    id: 'real_estate',
    name: 'Biuro Nieruchomości „Domy.pl”',
    theme: 'shop_office',
    serviceKey: 'real_estate',
    rect: REAL_ESTATE_RECT,
    doorSide: 'south',
    clerkLabel: 'Agent Nieruchomości',
    actionLabel: '🏠 Rozmawiaj z Agentem — Domy.pl',
  }),
  makeEnterableSpec({
    id: 'clothing_shop',
    name: 'Sklep Odzieżowy „ModaLab”',
    theme: 'shop_clothes',
    serviceKey: 'clothing_shop',
    rect: CLOTHING_SHOP_RECT,
    doorSide: 'south',
    clerkLabel: 'Stylista',
    actionLabel: '👕 Przymierz i kup ubrania',
  }),
  makeEnterableSpec({
    id: 'bike_shop',
    name: 'Sklep Rowerowy „VeloLab”',
    theme: 'shop_tech',
    serviceKey: 'bike_shop',
    rect: BIKE_SHOP_RECT,
    doorSide: 'south',
    clerkLabel: 'Mechanik Rowerowy',
    actionLabel: '🚲 Oferta i skup rowerów',
  }),
  makeEnterableSpec({
    id: 'gsm_shop',
    name: 'Sklep i Serwis GSM „ElektroLab”',
    theme: 'shop_tech',
    serviceKey: 'gsm_shop',
    rect: GSM_SHOP_RECT,
    doorSide: 'south',
    clerkLabel: 'Serwisant GSM',
    actionLabel: '📱 Telefony i serwis GSM',
  }),
  makeEnterableSpec({
    id: 'militaria',
    name: 'Sklep Militaria 24',
    theme: 'shop_tech',
    serviceKey: 'militaria',
    rect: MILITARIA_RECT,
    doorSide: 'south',
    clerkLabel: 'Sprzedawca Militaria',
    actionLabel: '🪖 Sprzęt taktyczny i samoobrona',
  }),
  makeEnterableSpec({
    id: 'watch_shop',
    name: 'Salon Zegarków „Chrono Lux”',
    theme: 'shop_luxury',
    serviceKey: 'watch_shop',
    rect: WATCH_SHOP_RECT,
    doorSide: 'south',
    clerkLabel: 'Zegarmistrz VIP',
    actionLabel: '⌚ Obejrzyj kolekcję zegarków',
  }),
  makeEnterableSpec({
    id: 'luxury_clothing_shop',
    name: 'Butik „Atelier Prestige”',
    theme: 'shop_luxury',
    serviceKey: 'luxury_clothing_shop',
    rect: LUXURY_CLOTHING_RECT,
    doorSide: 'south',
    clerkLabel: 'Doradca VIP',
    actionLabel: '👑 Kolekcja luksusowa',
  }),
  makeEnterableSpec({
    id: 'atm_bank',
    name: 'Oddział mBank & Bankomat',
    theme: 'bank',
    serviceKey: 'atm_bank',
    rect: ATM_BANK_RECT,
    doorSide: 'south',
    clerkLabel: 'Doradca mBank',
    actionLabel: '🏧 Bankomat i obsługa konta',
  }),
  makeEnterableSpec({
    id: 'nbp_bank',
    name: 'Narodowy Bank Polski (NBP)',
    theme: 'bank',
    serviceKey: 'nbp_bank',
    rect: NBP_BANK_RECT,
    doorSide: 'south',
    clerkLabel: 'Kasjer Skarbca NBP',
    actionLabel: '🏛️ Okienko NBP — Wpłaty bez limitu',
  }),
  makeEnterableSpec({
    id: 'hospital',
    name: 'Szpital Miejski & SOR 24/7',
    theme: 'hospital',
    serviceKey: 'hospital',
    rect: HOSPITAL_RECT,
    doorSide: 'south',
    clerkLabel: 'Lekarz Dyżurny',
    actionLabel: '🏥 Recepcja SOR — Leczenie i Detoks',
  }),
  makeEnterableSpec({
    id: 'police_station',
    name: 'Komenda Miejska Policji',
    theme: 'police',
    serviceKey: 'police_station',
    rect: POLICE_STATION_RECT,
    doorSide: 'south',
    clerkLabel: 'Oficer Dyżurny',
    actionLabel: '🚔 Okienko Dyżurnego — Mandaty i Sprawy',
  }),
  makeEnterableSpec({
    id: 'pharmacy',
    name: 'Apteka Miejska „Zdrowie 24h”',
    theme: 'pharmacy',
    serviceKey: 'pharmacy',
    rect: PHARMACY_RECT,
    doorSide: 'south',
    clerkLabel: 'Mgr Farmacji',
    actionLabel: '💊 Okienko Apteki — Leki i e-Recepty',
  }),
  makeEnterableSpec({
    id: 'clinic',
    name: 'Przychodnia Miejska & Psychiatria',
    theme: 'clinic',
    serviceKey: 'clinic',
    rect: CLINIC_RECT,
    doorSide: 'north',
    clerkLabel: 'Rejestracja & Lekarze',
    actionLabel: '🩺 Recepcja i Gabinety Przychodni',
  }),
  makeEnterableSpec({
    id: 'mops',
    name: 'MOPS — Pomoc Społeczna',
    theme: 'mops',
    serviceKey: 'mops',
    rect: MOPS_RECT,
    doorSide: 'north',
    clerkLabel: 'Pracownik Socjalny',
    actionLabel: '🏛️ Stanowisko MOPS — Wnioski i Pomoc',
  }),
  makeEnterableSpec({
    id: 'shelter',
    name: 'Schronisko dla Dorosłych „Przystań”',
    theme: 'shelter',
    serviceKey: 'shelter',
    rect: SHELTER_RECT,
    doorSide: 'south',
    clerkLabel: 'Opiekun Dyżurny',
    actionLabel: '🛏️ Dyżurka Schroniska — Nocleg i Posiłek',
  }),
  makeEnterableSpec({
    id: 'nightclub',
    name: 'Klub Nocny „Mirage & Onyx VIP”',
    theme: 'club',
    serviceKey: 'nightclub',
    rect: NIGHTCLUB_BUILDING_RECT,
    doorSide: 'north',
    clerkLabel: 'Barman VIP',
    actionLabel: '💃 Bar & Loża VIP Klubu',
  }),
  makeEnterableSpec({
    id: 'luxury_hotel',
    name: 'Hotel 7★ „Imperial Sovereign”',
    theme: 'hotel',
    serviceKey: 'luxury_hotel',
    rect: LUXURY_HOTEL_BUILDING_RECT,
    doorSide: 'north',
    clerkLabel: 'Concierge 7★',
    actionLabel: '🏨 Recepcja Hotelu 7★',
  }),
  makeEnterableSpec({
    id: 'casino_royal',
    name: 'Kasyno Royal 18+',
    theme: 'casino',
    serviceKey: 'casino_royal',
    rect: CASINO_ROYAL_RECT,
    doorSide: 'north',
    clerkLabel: 'Krupier Royal',
    actionLabel: '🎰 Usiądź przy stole — Kasyno Royal 18+',
  }),
  makeEnterableSpec({
    id: 'restaurant_pizzeria',
    name: 'Trattoria „Bella Napoli”',
    theme: 'restaurant',
    serviceKey: 'restaurant_pizzeria',
    rect: RESTAURANT_PIZZERIA_RECT,
    doorSide: 'north',
    clerkLabel: 'Kelner',
    actionLabel: '🍕 Zamów jedzenie — Bella Napoli',
  }),
  makeEnterableSpec({
    id: 'restaurant_vip',
    name: 'Restauracja „La Perla 5★”',
    theme: 'restaurant',
    serviceKey: 'restaurant_vip',
    rect: RESTAURANT_VIP_RECT,
    doorSide: 'north',
    clerkLabel: 'Sommelier 5★',
    actionLabel: '🍽️ Stolik Fine Dining — La Perla 5★',
  }),
  makeEnterableSpec({
    id: 'cafe_bulwar',
    name: 'Kawiarnia „Cafe Bulwar”',
    theme: 'restaurant',
    serviceKey: 'cafe_bulwar',
    rect: CAFE_BULWAR_RECT,
    doorSide: 'north',
    clerkLabel: 'Barista',
    actionLabel: '☕ Zamów kawę — Cafe Bulwar',
  }),
  makeEnterableSpec({
    id: 'restaurant_bistro',
    name: 'Bistro „Smak Osiedla”',
    theme: 'restaurant',
    serviceKey: 'restaurant_bistro',
    rect: RESTAURANT_BISTRO_RECT,
    doorSide: 'north',
    clerkLabel: 'Kucharz',
    actionLabel: '🍲 Obiady domowe — Bistro Smak Osiedla',
  }),
  makeEnterableSpec({
    id: 'mega_gym',
    name: 'Titan Mega Gym 24/7 — Arena Fitness & SPA',
    theme: 'gym',
    serviceKey: 'mega_gym',
    rect: MEGA_GYM_RECT,
    doorSide: 'south',
    clerkLabel: 'Trener Personalny',
    actionLabel: '🏋️ Recepcja & Strefa Treningowa — Titan Mega Gym',
  }),
  makeEnterableSpec({
    id: 'school_campus',
    name: 'Liceum & Kampus Akademicki — Klasy i Plan Lekcji',
    theme: 'school',
    serviceKey: 'school_campus',
    rect: SCHOOL_BUILDING_RECT,
    doorSide: 'north',
    clerkLabel: 'Pani Barbara (Sekretariat)',
    actionLabel: '🏫 Wejdź do Szkoły — Klasy, Lekcje (45 min) i Znajomi',
  }),
  makeEnterableSpec({
    id: 'village_shop',
    name: 'Sklep Wiejski GS „u Sołtysa”',
    theme: 'zabka',
    serviceKey: 'zabka',
    rect: VILLAGE_SHOP_RECT,
    doorSide: 'south',
    clerkLabel: 'Pani Sołtysowa',
    actionLabel: '🌾 Podejdź do lady — Sklep Wiejski GS',
  }),
  makeEnterableSpec({
    id: 'village_inn',
    name: 'Karczma Wiejska „Pod Dębem”',
    theme: 'restaurant',
    serviceKey: 'village_inn',
    rect: VILLAGE_INN_RECT,
    doorSide: 'south',
    clerkLabel: 'Karczmarz',
    actionLabel: '🍖 Zamów swojskie jedzenie — Karczma Pod Dębem',
  }),
  makeEnterableSpec({
    id: 'village_brzozowka_shop',
    name: 'Sklep Wiejski „Brzozówka”',
    theme: 'zabka',
    serviceKey: 'zabka',
    rect: VILLAGE2_SHOP_RECT,
    doorSide: 'south',
    clerkLabel: 'Gospodyni z Brzozówki',
    actionLabel: '🌿 Zakupy w Sklepie Wiejskim „Brzozówka”',
  }),
  makeEnterableSpec({
    id: 'village_brzozowka_inn',
    name: 'Gospoda „Pod Brzozą”',
    theme: 'restaurant',
    serviceKey: 'village_inn',
    rect: VILLAGE2_INN_RECT,
    doorSide: 'south',
    clerkLabel: 'Gospodarz',
    actionLabel: '🥟 Zamów pierogi i pieczeń — Gospoda Pod Brzozą',
  }),
  makeEnterableSpec({
    id: 'village_sloneczna_shop',
    name: 'Targ & Sklep Wiejski „Słoneczny”',
    theme: 'zabka',
    serviceKey: 'zabka',
    rect: VILLAGE3_SHOP_RECT,
    doorSide: 'south',
    clerkLabel: 'Sprzedawca ze Słonecznej',
    actionLabel: '🌻 Zakupy w Sklepie „Słoneczny”',
  }),
  makeEnterableSpec({
    id: 'village_sloneczna_inn',
    name: 'Tawerna Rybacka „Nad Jeziorem”',
    theme: 'restaurant',
    serviceKey: 'village_inn',
    rect: VILLAGE3_INN_RECT,
    doorSide: 'south',
    clerkLabel: 'Szyper Tawerny',
    actionLabel: '🐟 Świeża ryba i odpoczynek — Tawerna Nad Jeziorem',
  }),
  makeEnterableSpec({
    id: 'east_city_mall',
    name: 'Galeria Handlowa „Amber Mall”',
    theme: 'shop_clothes',
    serviceKey: 'clothing_shop',
    rect: EAST_CITY_MALL_RECT,
    doorSide: 'south',
    clerkLabel: 'Doradca Amber Mall',
    actionLabel: '🛍️ Zakupy w Galerii Amber Mall',
  }),
  makeEnterableSpec({
    id: 'east_city_bank',
    name: 'Centrum Finansowe mBank (Nowe Miasto)',
    theme: 'bank',
    serviceKey: 'atm_bank',
    rect: EAST_CITY_BANK_RECT,
    doorSide: 'south',
    clerkLabel: 'Doradca Bankowy VIP',
    actionLabel: '🏦 Obsługa konta i bankomat — mBank Nowe Miasto',
  }),
  makeEnterableSpec({
    id: 'east_city_restaurant',
    name: 'Restauracja Panorama „Amber Gold 5★”',
    theme: 'restaurant',
    serviceKey: 'restaurant_vip',
    rect: EAST_CITY_RESTAURANT_RECT,
    doorSide: 'north',
    clerkLabel: 'Szef Kuchni 5★',
    actionLabel: '🥂 Kolacja degustacyjna — Amber Gold 5★',
  }),
  makeEnterableSpec({
    id: 'east_city_gym',
    name: 'Titan Fitness Arena Nowe Miasto 24/7',
    theme: 'gym',
    serviceKey: 'mega_gym',
    rect: EAST_CITY_GYM_RECT,
    doorSide: 'north',
    clerkLabel: 'Trener Titan Arena',
    actionLabel: '💪 Trening i regeneracja — Titan Fitness Nowe Miasto',
  }),
  makeEnterableSpec({
    id: 'east_city_club',
    name: 'Klub Nocny „Amber Night VIP”',
    theme: 'club',
    serviceKey: 'nightclub',
    rect: EAST_CITY_CLUB_RECT,
    doorSide: 'north',
    clerkLabel: 'Barman Amber VIP',
    actionLabel: '🍸 Drinki i zabawa — Amber Night VIP',
  }),
  makeEnterableSpec({
    id: 'inpost_depot',
    name: 'InPost · Centrum Logistyczne (Za miastem)',
    theme: 'inpost',
    serviceKey: 'inpost',
    rect: INPOST_DEPOT_RECT,
    doorSide: 'south',
    clerkLabel: 'Koordynator InPost',
    actionLabel: '📦 Taśma Paczek & Praca Kuriera InPost',
  }),
  makeEnterableSpec({
    id: 'mord_center',
    name: 'MORD · Wojewódzki Ośrodek Ruchu Drogowego',
    theme: 'mord',
    serviceKey: 'mord',
    rect: MORD_BUILDING_RECT,
    doorSide: 'north',
    clerkLabel: 'Recepcja & Egzaminatorzy MORD',
    actionLabel: '🟦 Recepcja MORD — Sprawy Egzaminacyjne',
  }),
  makeEnterableSpec({
    id: 'moto_center',
    name: 'MOTO CENTER — Salon Motocykli, Quadów, Crossów i Serwis',
    theme: 'moto_center',
    serviceKey: 'moto_center',
    rect: MOTO_CENTER_RECT,
    doorSide: 'south',
    clerkLabel: 'Doradca Marek (MOTO CENTER)',
    actionLabel: '🏍️ Salon MOTO CENTER — Oferta, Negocjacje i Serwis',
  }),
  ...LIVE_DEALERSHIPS.map((dealer) =>
    makeEnterableSpec({
      id: dealer.id,
      name: dealer.title,
      theme: 'dealership',
      serviceKey: 'dealership',
      rect: dealer.rect,
      doorSide: 'north',
      clerkLabel: `Doradca Salonu ${dealer.brand}`,
      actionLabel: `🚘 Doradca ${dealer.brand} — Zakup od ręki i Zamówienia`,
    })
  ),
  // Regional Inns, Shops, Pharmacies & Auto Workshops across the 200 km region
  makeEnterableSpec({
    id: 'gryfow_inn',
    name: 'Restauracja Górska „Gryf” (Miasto Górskie)',
    theme: 'restaurant',
    serviceKey: 'village_inn',
    rect: GRYFOW_INN_RECT,
    doorSide: 'south',
    clerkLabel: 'Szef Kuchni Górskiej',
    actionLabel: '🍲 Obiad górski i odpoczynek — Restauracja Gryf',
  }),
  makeEnterableSpec({
    id: 'pharmacy_gryfow',
    name: 'Apteka Górska „Pod Śnieżką” (Miasto Górskie)',
    theme: 'pharmacy',
    serviceKey: 'pharmacy',
    rect: GRYFOW_PHARMACY_RECT,
    doorSide: 'south',
    clerkLabel: 'Mgr Farmacji (Miasto Górskie)',
    actionLabel: '💊 Okienko Apteki — Leki i e-Recepty',
  }),
  makeEnterableSpec({
    id: 'workshop_gryfow',
    name: 'Warsztat Samochodowy „Auto-Góry” (Miasto Górskie)',
    theme: 'shop_tech',
    serviceKey: 'auto_centrum_a2',
    rect: GRYFOW_WORKSHOP_RECT,
    doorSide: 'north',
    clerkLabel: 'Mechanik Górski',
    actionLabel: '🔧 Naprawa, Serwis i Tuning — Warsztat Auto-Góry',
  }),
  makeEnterableSpec({
    id: 'podgorzyn_inn',
    name: 'Karczma Góralska „Bacówka” (Podnóże Gór)',
    theme: 'restaurant',
    serviceKey: 'village_inn',
    rect: PODGORZYN_INN_RECT,
    doorSide: 'south',
    clerkLabel: 'Baca z Podgórza',
    actionLabel: '🧀 Kwaśnica, oscypek i pieczeń — Bacówka',
  }),
  makeEnterableSpec({
    id: 'zakopane_inn',
    name: 'Karczma Tatrzańska „Pod Giewontem” (Tatry Wschód)',
    theme: 'restaurant',
    serviceKey: 'village_inn',
    rect: ZAKOPANE_INN_RECT,
    doorSide: 'south',
    clerkLabel: 'Gazda Tatrzański',
    actionLabel: '🏔️ Obiad góralski i odpoczynek — Karczma Pod Giewontem',
  }),
  makeEnterableSpec({
    id: 'pharmacy_zakopane',
    name: 'Apteka Górska „Tatry 24h” (DW-721 Wschód)',
    theme: 'pharmacy',
    serviceKey: 'pharmacy',
    rect: ZAKOPANE_PHARMACY_RECT,
    doorSide: 'south',
    clerkLabel: 'Mgr Farmacji (Tatry)',
    actionLabel: '💊 Okienko Apteki — Leki i e-Recepty',
  }),
  makeEnterableSpec({
    id: 'workshop_zakopane',
    name: 'Serwis & Warsztat 4x4 „Podhale Auto” (DW-721 Wschód)',
    theme: 'shop_tech',
    serviceKey: 'auto_centrum_a2',
    rect: ZAKOPANE_WORKSHOP_RECT,
    doorSide: 'north',
    clerkLabel: 'Mistrz Warsztatu 4x4',
    actionLabel: '🔧 Serwis, Naprawa i Tuning — Podhale Auto',
  }),
  makeEnterableSpec({
    id: 'mountain_chalet',
    name: 'Schronisko Górskie „Pod Śnieżką” (Przełęcz DK-28)',
    theme: 'restaurant',
    serviceKey: 'village_inn',
    rect: MOUNTAIN_CHALET_RECT,
    doorSide: 'south',
    clerkLabel: 'Gospodarz Schroniska',
    actionLabel: '🏔️ Gorąca herbata, szarlotka i nocleg w górach — Schronisko Pod Śnieżką',
  }),
  makeEnterableSpec({
    id: 'mountain_east_chalet',
    name: 'Schronisko Tatrzańskie „Morskie Oko VIP” (Przełęcz DK-28)',
    theme: 'restaurant',
    serviceKey: 'village_inn',
    rect: MOUNTAIN_EAST_CHALET_RECT,
    doorSide: 'south',
    clerkLabel: 'Ratownik & Gospodarz TOPR',
    actionLabel: '⛰️ Posiłek wysokogórski i odpoczynek — Schronisko Morskie Oko',
  }),
  makeEnterableSpec({
    id: 'pharmacy_torun',
    name: 'Apteka Miejska 24h (Miasto Zachodnie)',
    theme: 'pharmacy',
    serviceKey: 'pharmacy',
    rect: TORUN_PHARMACY_RECT,
    doorSide: 'south',
    clerkLabel: 'Mgr Farmacji (Miasto Zachodnie)',
    actionLabel: '💊 Okienko Apteki — Leki i e-Recepty',
  }),
  makeEnterableSpec({
    id: 'workshop_torun',
    name: 'Centrum Serwisowe „Auto-Zachód” (Miasto Zachodnie)',
    theme: 'shop_tech',
    serviceKey: 'auto_centrum_a2',
    rect: TORUN_WORKSHOP_RECT,
    doorSide: 'north',
    clerkLabel: 'Szef Serwisu Auto-Zachód',
    actionLabel: '🔧 Mechanik, Przeglądy i Tuning — Auto-Zachód',
  }),
  makeEnterableSpec({
    id: 'zlotopolice_shop',
    name: 'Sklep Wiejski & Młyn (Wieś Leśna)',
    theme: 'zabka',
    serviceKey: 'zabka',
    rect: ZLOTOPOLICE_SHOP_RECT,
    doorSide: 'south',
    clerkLabel: 'Sołtys Wsi Leśnej',
    actionLabel: '🌾 Zakupy spożywcze — Sklep Wieś Leśna',
  }),
  makeEnterableSpec({
    id: 'sosnowa_shop',
    name: 'Sklep Wiejski „Dolna” (Wieś Dolna)',
    theme: 'zabka',
    serviceKey: 'zabka',
    rect: SOSNOWA_SHOP_RECT,
    doorSide: 'south',
    clerkLabel: 'Sołtys Wsi Dolnej',
    actionLabel: '🌲 Zakupy w Sklepie „Wieś Dolna”',
  }),
  makeEnterableSpec({
    id: 'workshop_sosnowa',
    name: 'Warsztat Mechaniczny „Dolny Serwis” (Wieś Dolna)',
    theme: 'shop_tech',
    serviceKey: 'auto_centrum_a2',
    rect: SOSNOWA_WORKSHOP_RECT,
    doorSide: 'north',
    clerkLabel: 'Mechanik z Wsi Dolnej',
    actionLabel: '🔧 Naprawa i części — Dolny Serwis',
  }),
  makeEnterableSpec({
    id: 'pharmacy_katowice',
    name: 'Apteka Miejska 24h (Miasto Wschodnie)',
    theme: 'pharmacy',
    serviceKey: 'pharmacy',
    rect: KATOWICE_PHARMACY_RECT,
    doorSide: 'south',
    clerkLabel: 'Mgr Farmacji (Miasto Wschodnie)',
    actionLabel: '💊 Okienko Apteki — Leki i e-Recepty',
  }),
  makeEnterableSpec({
    id: 'workshop_katowice',
    name: 'ASO & Tuning „Wschód Motors” (Miasto Wschodnie)',
    theme: 'shop_tech',
    serviceKey: 'auto_centrum_a2',
    rect: KATOWICE_WORKSHOP_RECT,
    doorSide: 'north',
    clerkLabel: 'Inżynier Tuningowy Wschód',
    actionLabel: '🔧 ASO, Hamownia i Tuning — Wschód Motors',
  }),
  makeEnterableSpec({
    id: 'coastal_fish_tavern',
    name: 'Smażalnia Ryb & Tawerna „Kuter Bałtycki” (Miasto Północne)',
    theme: 'restaurant',
    serviceKey: 'village_inn',
    rect: COASTAL_FISH_TAVERN_RECT,
    doorSide: 'south',
    clerkLabel: 'Szyper Bałtycki',
    actionLabel: '🐟 Świeży dorsz, flądra i gofry nad morzem — Kuter Bałtycki',
  }),
  makeEnterableSpec({
    id: 'pharmacy_ustka',
    name: 'Apteka Nadmorska „Bałtycka” (Miasto Północne)',
    theme: 'pharmacy',
    serviceKey: 'pharmacy',
    rect: USTKA_PHARMACY_RECT,
    doorSide: 'south',
    clerkLabel: 'Mgr Farmacji (Miasto Północne)',
    actionLabel: '💊 Okienko Apteki — Leki i e-Recepty',
  }),
  makeEnterableSpec({
    id: 'workshop_ustka',
    name: 'Warsztat Nadmorski „Auto-Bałtyk” (Miasto Północne)',
    theme: 'shop_tech',
    serviceKey: 'auto_centrum_a2',
    rect: USTKA_WORKSHOP_RECT,
    doorSide: 'south',
    clerkLabel: 'Mechanik Nadmorski',
    actionLabel: '🔧 Serwis i Naprawa — Warsztat Auto-Bałtyk',
  }),
  makeEnterableSpec({
    id: 'pharmacy_gdansk',
    name: 'Apteka Portowa „Neptun 24h” (Węzeł A1)',
    theme: 'pharmacy',
    serviceKey: 'pharmacy',
    rect: GDANSK_PHARMACY_RECT,
    doorSide: 'south',
    clerkLabel: 'Mgr Farmacji (Port Północny)',
    actionLabel: '💊 Okienko Apteki — Leki i e-Recepty',
  }),
  makeEnterableSpec({
    id: 'workshop_gdansk',
    name: 'Serwis Portowy & Tuning „Stocznia Auto” (Węzeł A1)',
    theme: 'shop_tech',
    serviceKey: 'auto_centrum_a2',
    rect: GDANSK_WORKSHOP_RECT,
    doorSide: 'south',
    clerkLabel: 'Mistrz Stoczniowy Auto',
    actionLabel: '🔧 ASO, Naprawa i Tuning — Stocznia Auto',
  }),
  makeEnterableSpec({
    id: 'prison_complex',
    name: 'Zakład Karny i Areszt Śledczy „Czarny Bór” — Brama Główna SW',
    theme: 'prison',
    serviceKey: 'prison_complex',
    rect: PRISON_GATEHOUSE_RECT,
    doorSide: 'south',
    clerkLabel: 'Dowódca Zmiany Służby Więziennej',
    actionLabel: '⛓️ Brama Główna Zakładu Karnego — Przepustki, Dozór SDE i Zgłoszenie do Zakładu',
  }),
  ...RAILWAY_STATIONS.map((st) =>
    makeEnterableSpec({
      id: st.id,
      name: st.name,
      theme: 'railway_station',
      serviceKey: 'railway_station',
      rect: st.buildingRect,
      doorSide: st.doorSide,
      clerkLabel: `Kasa Biletowa PKP · ${st.city}`,
      actionLabel: `🚆 Rozkład Jazdy PKP, Godziny Przyjazdu i Bilety — ${st.city}`,
    })
  ),
];

function buildEnterableBuildingWallColliders(b: EnterableBuildingSpec): Rect[] {
  const { rect, doorSide, doorX, doorWidth } = b;
  const t = 10;
  const pushHorizontalWallWithGap = (
    y: number,
    gapX: number | undefined,
    gapW: number | undefined
  ) => {
    if (gapX === undefined || gapW === undefined) {
      walls.push({ x: rect.x, y, w: rect.w, h: t });
      return;
    }
    const half = gapW / 2;
    const leftEnd = Math.max(rect.x + t, gapX - half);
    const rightStart = Math.min(rect.x + rect.w - t, gapX + half);
    if (leftEnd > rect.x) {
      walls.push({ x: rect.x, y, w: leftEnd - rect.x, h: t });
    }
    if (rect.x + rect.w > rightStart) {
      walls.push({
        x: rightStart,
        y,
        w: rect.x + rect.w - rightStart,
        h: t,
      });
    }
  };

  const walls: Rect[] = [
    { x: rect.x, y: rect.y, w: t, h: rect.h },
    { x: rect.x + rect.w - t, y: rect.y, w: t, h: rect.h },
  ];

  // North wall (rect.y)
  pushHorizontalWallWithGap(
    rect.y,
    doorSide === 'north'
      ? doorX
      : b.platformDoorSide === 'north'
        ? b.platformDoorX
        : undefined,
    doorSide === 'north'
      ? doorWidth
      : b.platformDoorSide === 'north'
        ? b.platformDoorWidth ?? 68
        : undefined
  );

  // South wall (rect.y + rect.h - t)
  pushHorizontalWallWithGap(
    rect.y + rect.h - t,
    doorSide === 'south'
      ? doorX
      : b.platformDoorSide === 'south'
        ? b.platformDoorX
        : undefined,
    doorSide === 'south'
      ? doorWidth
      : b.platformDoorSide === 'south'
        ? b.platformDoorWidth ?? 68
        : undefined
  );

  return walls;
}

const ENTERABLE_WALL_COLLIDERS: Rect[] = ENTERABLE_BUILDINGS.flatMap(buildEnterableBuildingWallColliders);

const STATIC_COLLIDER_SOFA_RECT = STATIC_COLLIDERS[7];
const STATIC_COLLIDER_GRID = new SpatialRectGrid(STATIC_COLLIDERS, 600);
const ENTERABLE_WALL_GRID = new SpatialRectGrid(ENTERABLE_WALL_COLLIDERS, 600);

const VEHICLE_BUILDING_FOOTPRINTS: Rect[] = [
  HOUSE_BOUNDS,
  CITY_PARK_RECT,
  EAST_CITY_PARK_RECT,
  MARINA_PROMENADE_RECT,
  INDUSTRIAL_FACTORY_1_RECT,
  INDUSTRIAL_FACTORY_2_RECT,
  RACE_TRACK_OFFICE_RECT,
  RACE_TRACK_GARAGE_RECT,
  ...STATIC_COLLIDERS,
  ...ENTERABLE_BUILDINGS.map((b) => b.rect),
  ...CITY_RESIDENTIAL_BUILDINGS.map((b) => b.rect),
];
const VEHICLE_FOOTPRINT_GRID = new SpatialRectGrid(VEHICLE_BUILDING_FOOTPRINTS, 800);

export function getWorldStaticObstacleRects(): readonly Rect[] {
  return VEHICLE_BUILDING_FOOTPRINTS;
}

export function getEnterableBuildingAtPoint(x: number, y: number): EnterableBuildingSpec | null {
  for (const b of ENTERABLE_BUILDINGS) {
    const r = b.rect;
    if (x > r.x + 6 && x < r.x + r.w - 6 && y > r.y + 6 && y < r.y + r.h - 6) {
      return b;
    }
  }
  return null;
}

export function getNearbyEnterableDoorway(x: number, y: number, maxDist = 56): EnterableBuildingSpec | null {
  let best: EnterableBuildingSpec | null = null;
  let bestD = maxDist;
  for (const b of ENTERABLE_BUILDINGS) {
    const d = Math.hypot(x - b.doorX, y - b.doorY);
    if (d < bestD) {
      bestD = d;
      best = b;
    }
  }
  return best;
}

export function getNearbyPlatformDoorway(x: number, y: number, maxDist = 66): EnterableBuildingSpec | null {
  let best: EnterableBuildingSpec | null = null;
  let bestD = maxDist;
  for (const b of ENTERABLE_BUILDINGS) {
    if (b.platformDoorX === undefined || b.platformDoorY === undefined) continue;
    const d = Math.hypot(x - b.platformDoorX, y - b.platformDoorY);
    if (d < bestD) {
      bestD = d;
      best = b;
    }
  }
  return best;
}

export function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export function circleIntersectsRect(cx: number, cy: number, r: number, rect: Rect): boolean {
  const nearestX = clamp(cx, rect.x, rect.x + rect.w);
  const nearestY = clamp(cy, rect.y, rect.y + rect.h);
  const dx = cx - nearestX;
  const dy = cy - nearestY;
  return dx * dx + dy * dy < r * r;
}

export function isPositionBlocked(
  x: number,
  y: number,
  radius: number,
  parkedCars: LiveParkedCar[],
  ignoreSofa = false,
  accessibleHomeBuildingIds?: Set<string>
): boolean {
  if (x - radius < WORLD_X_MIN + 4 || x + radius > WORLD_W - 16 || y - radius < WORLD_Y_MIN + 16 || y + radius > WORLD_H - 16) {
    return true;
  }

  // Prevent walking into rivers or the southern Baltic Sea (unless on a bridge or Ustka Pier)
  if (isPointInBlockedWater(x, y, radius, true)) {
    return true;
  }

  const nearbyStatic = STATIC_COLLIDER_GRID.queryPoint(x, y, radius + 32);
  for (let i = 0; i < nearbyStatic.length; i++) {
    const col = nearbyStatic[i];
    if (ignoreSofa && col === STATIC_COLLIDER_SOFA_RECT) continue;
    if (circleIntersectsRect(x, y, radius, col)) {
      return true;
    }
  }

  // Parents' home closed door check if kicked out
  if (accessibleHomeBuildingIds && !accessibleHomeBuildingIds.has(PARENTS_HOME_ID)) {
    if (circleIntersectsRect(x, y, radius, PARENTS_HOME_WORLD_LAYOUT.doorwaySealRect)) {
      return true;
    }
  }

  // All 26 enterable residential buildings: walls + partitions + furniture (or sealed door if unowned)
  for (const layout of RESIDENTIAL_HOME_LAYOUTS) {
    if (
      x + radius < layout.bounds.x - 16 ||
      x - radius > layout.bounds.x + layout.bounds.w + 16 ||
      y + radius < layout.bounds.y - 16 ||
      y - radius > layout.bounds.y + layout.bounds.h + 16
    ) {
      continue;
    }
    for (const wall of layout.wallSegments) {
      if (circleIntersectsRect(x, y, radius, wall)) return true;
    }
    for (const part of layout.partitionSegments) {
      if (circleIntersectsRect(x, y, radius, part)) return true;
    }
    for (let fIdx = 0; fIdx < layout.furnitureColliders.length; fIdx++) {
      if (ignoreSofa && fIdx === 0) continue;
      if (circleIntersectsRect(x, y, radius, layout.furnitureColliders[fIdx])) return true;
    }
    if (accessibleHomeBuildingIds && !accessibleHomeBuildingIds.has(layout.buildingId)) {
      if (circleIntersectsRect(x, y, radius, layout.doorwaySealRect)) {
        return true;
      }
    }
  }

  const nearbyEnterableWalls = ENTERABLE_WALL_GRID.queryPoint(x, y, radius + 24);
  for (let i = 0; i < nearbyEnterableWalls.length; i++) {
    if (circleIntersectsRect(x, y, radius, nearbyEnterableWalls[i])) {
      return true;
    }
  }

  const nearbyTrees = TREE_GRID.queryPoint(x, y, radius + 48);
  for (let i = 0; i < nearbyTrees.length; i++) {
    const tree = nearbyTrees[i];
    const dx = x - tree.x;
    const dy = y - tree.y;
    const minDist = radius + tree.r * 0.42;
    if (dx * dx + dy * dy < minDist * minDist) return true;
  }

  for (const car of parkedCars) {
    if (Math.abs(x - car.x) > 120 || Math.abs(y - car.y) > 120) continue;
    const rect: Rect = {
      x: car.x - car.w / 2,
      y: car.y - car.h / 2,
      w: car.w,
      h: car.h,
    };
    if (circleIntersectsRect(x, y, radius, rect)) return true;
  }

  return false;
}

export function isVehiclePositionBlocked(x: number, y: number, radius = 24): boolean {
  if (x - radius < WORLD_X_MIN + 2 || x + radius > WORLD_W - 24 || y - radius < WORLD_Y_MIN + 36 || y + radius > WORLD_H - 24) {
    return true;
  }

  if (isPointInBlockedWater(x, y, radius, false)) {
    return true;
  }

  const nearbyFootprints = VEHICLE_FOOTPRINT_GRID.queryPoint(x, y, radius + 40);
  for (let i = 0; i < nearbyFootprints.length; i++) {
    if (circleIntersectsRect(x, y, radius, nearbyFootprints[i])) {
      return true;
    }
  }

  // Block central raised islands of genuine roundabouts (circulatory lane around them remains drivable)
  for (const rbt of WORLD_ROUNDABOUTS) {
    if (rbt.islandRadius > 0 && Math.hypot(x - rbt.x, y - rbt.y) < Math.max(18, rbt.islandRadius - 6) + radius * 0.45) {
      return true;
    }
  }

  // Strictly block driving onto open grass, fields, forests, or pedestrian sidewalks!
  if (!isPointOnDrivableRoadOrLot(x, y, 24)) {
    return true;
  }
  return false;
}

function segmentIntersectsRect(x1: number, y1: number, x2: number, y2: number, r: Rect): boolean {
  const minX = Math.min(x1, x2);
  const maxX = Math.max(x1, x2);
  const minY = Math.min(y1, y2);
  const maxY = Math.max(y1, y2);
  if (maxX < r.x || minX > r.x + r.w || maxY < r.y || minY > r.y + r.h) {
    return false;
  }
  const steps = 16;
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    const px = x1 + (x2 - x1) * t;
    const py = y1 + (y2 - y1) * t;
    if (px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h) {
      return true;
    }
  }
  return false;
}

/**
 * Raycasts from (x1, y1) to (x2, y2) to verify unobstructed Line-of-Sight (LoS)
 * for the Police Radar Warning System. Blocked by buildings, dense forests, or tunnel walls.
 */
export function hasLineOfSightBetweenPoints(x1: number, y1: number, x2: number, y2: number): boolean {
  if (isPointInCityTunnel(x1, y1) !== isPointInCityTunnel(x2, y2)) return false;
  if (isPointInMountainTunnel(x1, y1) !== isPointInMountainTunnel(x2, y2)) return false;

  const midX = (x1 + x2) * 0.5;
  const midY = (y1 + y2) * 0.5;
  const span = Math.hypot(x2 - x1, y2 - y1) * 0.5 + 100;
  const candidates = VEHICLE_FOOTPRINT_GRID.queryPoint(midX, midY, span);
  for (let i = 0; i < candidates.length; i++) {
    if (segmentIntersectsRect(x1, y1, x2, y2, candidates[i])) return false;
  }
  for (const forest of FOREST_OBSTACLE_RECTS) {
    if (segmentIntersectsRect(x1, y1, x2, y2, forest)) return false;
  }
  return true;
}

// ============================================================================
// PATHFINDING HELPERS (SIDEWALKS + CROSSWALKS & ROAD LANES)
// ============================================================================

export function findNearestCrosswalkX(x: number): number {
  let best = CROSSWALK_XS[0];
  let bestDist = Math.abs(x - best);
  for (const cw of CROSSWALK_XS) {
    const d = Math.abs(x - cw);
    if (d < bestDist) {
      bestDist = d;
      best = cw;
    }
  }
  return best;
}

const ALL_CROSS_STREET_XS = [2340 + MC_DX, 3513 + MC_DX, 4488 + MC_DX, 5416 + MC_DX];
const EAST_CITY_CROSS_STREET_XS = [19648 + MC_DX, 20160 + MC_DX, 23260 + MC_DX, 25540 + MC_DX];

function findNearestCrossStreetX(x: number): number {
  const pool = x >= EAST_CITY_WEST_X - 400 ? EAST_CITY_CROSS_STREET_XS : ALL_CROSS_STREET_XS;
  let best = pool[0];
  let bestDist = Math.abs(x - best);
  for (const cx of pool) {
    const d = Math.abs(x - cx);
    if (d < bestDist) {
      bestDist = d;
      best = cx;
    }
  }
  return best;
}

function getAvenueBandForY(y: number): 0 | 1 | 2 {
  if (y < MC_DY + 860) return 0; // Aleja Główna
  if (y < MC_DY + 1495) return 1; // Bulwar Południowy
  return 2; // Aleja Parkowa & Willowa
}

/**
 * Builds clean sidewalk & zebra-crosswalk waypoints for pedestrian walking
 * across all 3 East-West avenues and 4 North-South connecting streets, plus
 * regional town/village/coast sidewalks across the 45x45 km map.
 */
export function buildPedestrianPath(
  from: Vec2,
  to: Vec2,
  insideHomeLayoutOrFlag: boolean | HomeWorldLayout | null
): Vec2[] {
  const path: Vec2[] = [];
  let cur = { ...from };

  const activeLayout: HomeWorldLayout | null =
    insideHomeLayoutOrFlag === true
      ? PARENTS_HOME_WORLD_LAYOUT
      : insideHomeLayoutOrFlag && typeof insideHomeLayoutOrFlag === 'object'
        ? insideHomeLayoutOrFlag
        : null;

  if (activeLayout) {
    if (Math.hypot(cur.x - activeLayout.couchSeatPos.x, cur.y - activeLayout.couchSeatPos.y) < 55) {
      path.push({ ...activeLayout.couchApproachPos });
    }
    path.push(
      { ...activeLayout.hallwayPos },
      { ...activeLayout.doorInsidePos },
      { ...activeLayout.doorOutsidePos }
    );
    cur = { ...activeLayout.doorOutsidePos };
  }

  // Outside the Main City / Nowe Miasto avenue belt, route directly or via clean L-bend outside water/buildings
  const inHeartlandAvenueBelt = (p: Vec2) =>
    p.x >= MC_DX - 120 &&
    p.x <= EAST_CITY_EAST_X + 120 &&
    p.y >= MC_DY - 120 &&
    p.y <= MC_DY + 2200;

  if (!inHeartlandAvenueBelt(cur) || !inHeartlandAvenueBelt(to)) {
    const dist = Math.hypot(to.x - cur.x, to.y - cur.y);
    if (dist > 60 && !hasLineOfSightBetweenPoints(cur.x, cur.y, to.x, to.y)) {
      const midA = { x: to.x, y: cur.y };
      const midB = { x: cur.x, y: to.y };
      if (!isPositionBlocked(midA.x, midA.y, 14, [])) {
        path.push(midA);
      } else if (!isPositionBlocked(midB.x, midB.y, 14, [])) {
        path.push(midB);
      }
    }
    path.push({ ...to });
    return path;
  }

  const fromInAlley = isPointInZabkaBackAlley(cur.x, cur.y);
  const toInAlley = isPointInZabkaBackAlley(to.x, to.y);

  // Smooth exit from dark alley behind Żabka through the east side corridor
  if (fromInAlley && !toInAlley) {
    path.push({ x: CYGAN_ALLEY_PASSAGE_X, y: MC_DY + 80 });
    path.push({ x: CYGAN_ALLEY_PASSAGE_X, y: NORTH_SIDEWALK_Y });
    cur = { x: CYGAN_ALLEY_PASSAGE_X, y: NORTH_SIDEWALK_Y };
  }

  // Smooth entry into dark alley behind Żabka via the east side corridor
  const appendAlleyEntry = () => {
    path.push({ x: CYGAN_ALLEY_PASSAGE_X, y: NORTH_SIDEWALK_Y });
    path.push({ x: CYGAN_ALLEY_PASSAGE_X, y: MC_DY + 80 });
    path.push({ ...to });
  };

  const fromBand = getAvenueBandForY(cur.y);
  const toBand = getAvenueBandForY(to.y);

  // Same avenue band (fast sidewalk routing)
  if (fromBand === 0 && toBand === 0) {
    const fromNorth = cur.y < (STREET_Y_TOP + STREET_Y_BOTTOM) / 2;
    const toNorth = to.y < (STREET_Y_TOP + STREET_Y_BOTTOM) / 2;
    if (fromNorth && toNorth) {
      if (toInAlley && !fromInAlley) {
        if (Math.abs(cur.y - NORTH_SIDEWALK_Y) > 16) {
          path.push({ x: cur.x, y: NORTH_SIDEWALK_Y });
        }
        appendAlleyEntry();
        return path;
      }
      if (Math.abs(cur.y - NORTH_SIDEWALK_Y) > 16 && Math.abs(cur.x - to.x) > 45) {
        path.push({ x: cur.x, y: NORTH_SIDEWALK_Y });
      }
      if (Math.abs(to.y - NORTH_SIDEWALK_Y) > 16) {
        path.push({ x: to.x, y: NORTH_SIDEWALK_Y });
      }
      path.push({ ...to });
      return path;
    }
    if (!fromNorth && !toNorth) {
      if (Math.abs(cur.y - SOUTH_SIDEWALK_Y) > 16 && Math.abs(cur.x - to.x) > 45) {
        path.push({ x: cur.x, y: SOUTH_SIDEWALK_Y });
      }
      if (Math.abs(to.y - SOUTH_SIDEWALK_Y) > 16) {
        path.push({ x: to.x, y: SOUTH_SIDEWALK_Y });
      }
      path.push({ ...to });
      return path;
    }
    const midX = (cur.x + to.x) / 2;
    const cwX = findNearestCrosswalkX(Math.abs(cur.x - to.x) < 350 ? midX : cur.x);
    if (fromNorth) {
      path.push({ x: cur.x, y: NORTH_SIDEWALK_Y });
      path.push({ x: cwX, y: NORTH_SIDEWALK_Y });
      path.push({ x: cwX, y: SOUTH_SIDEWALK_Y });
      path.push({ x: to.x, y: SOUTH_SIDEWALK_Y });
      path.push({ ...to });
    } else {
      path.push({ x: cur.x, y: SOUTH_SIDEWALK_Y });
      path.push({ x: cwX, y: SOUTH_SIDEWALK_Y });
      path.push({ x: cwX, y: NORTH_SIDEWALK_Y });
      if (toInAlley) {
        appendAlleyEntry();
      } else {
        path.push({ x: to.x, y: NORTH_SIDEWALK_Y });
        path.push({ ...to });
      }
    }
    return path;
  }

  // Multi-avenue pedestrian routing via nearest North-South Cross-Street sidewalk
  const bandWalkY = (band: 0 | 1 | 2, y: number): number => {
    if (band === 0) return y < (STREET_Y_TOP + STREET_Y_BOTTOM) / 2 ? NORTH_SIDEWALK_Y : SOUTH_SIDEWALK_Y;
    if (band === 1) return y < (SOUTH_BLVD_Y_TOP + SOUTH_BLVD_Y_BOTTOM) / 2 ? SOUTH_BLVD_NORTH_WALK_Y : SOUTH_BLVD_SOUTH_WALK_Y;
    return y < (FAR_SOUTH_Y_TOP + FAR_SOUTH_Y_BOTTOM) / 2 ? FAR_SOUTH_NORTH_WALK_Y : FAR_SOUTH_SOUTH_WALK_Y;
  };

  const startWalkY = bandWalkY(fromBand, cur.y);
  const endWalkY = bandWalkY(toBand, to.y);

  if (fromBand === toBand) {
    if (Math.abs(cur.y - startWalkY) > 18) path.push({ x: cur.x, y: startWalkY });
    if (Math.abs(startWalkY - endWalkY) > 20) {
      const midX = (cur.x + to.x) / 2;
      path.push({ x: midX, y: startWalkY });
      path.push({ x: midX, y: endWalkY });
    }
    path.push({ x: to.x, y: endWalkY });
    path.push({ ...to });
    return path;
  }

  const crossX = findNearestCrossStreetX((cur.x + to.x) / 2);
  path.push({ x: cur.x, y: startWalkY });
  if (fromBand === 0 && startWalkY === NORTH_SIDEWALK_Y) {
    const cwX = findNearestCrosswalkX(crossX);
    path.push({ x: cwX, y: NORTH_SIDEWALK_Y });
    path.push({ x: cwX, y: SOUTH_SIDEWALK_Y });
  }
  path.push({ x: crossX, y: fromBand === 0 ? SOUTH_SIDEWALK_Y : startWalkY });
  path.push({ x: crossX, y: toBand === 0 && endWalkY === NORTH_SIDEWALK_Y ? SOUTH_SIDEWALK_Y : endWalkY });
  if (toBand === 0 && endWalkY === NORTH_SIDEWALK_Y) {
    const cwX = findNearestCrosswalkX(crossX);
    path.push({ x: cwX, y: SOUTH_SIDEWALK_Y });
    path.push({ x: cwX, y: NORTH_SIDEWALK_Y });
    if (toInAlley) {
      appendAlleyEntry();
      return path;
    }
  }
  path.push({ x: to.x, y: endWalkY });
  path.push({ ...to });
  return path;
}

/**
 * Road-network graph pathfinder (Dijkstra) supporting the entire 45x45 km Polish region:
 * Mountain Pass DK-28, Foothill DW-721 (Gryfów-Zdrój, Podgórzyn, Zakopane-Podhale),
 * Heartland City Avenues, Expressways S5/S7/S8/S11/S17, Autostrada A2 & A1,
 * Midlands DK-15 (Stary Toruń, Złotopolice, Katowice-Południe), DW-400 (Sosnowa),
 * and Baltic Coast DW-214 & DW-216 (Ustka-Morska, Gdańsk-Port, Hel-Bursztyn).
 */
interface RoadGraphNode {
  id: string;
  x: number;
  y: number;
  neighbors: string[];
}

const BASE_HEARTLAND_ROAD_GRAPH_NODES: RoadGraphNode[] = [
  // Aleja Główna (Western Ring -> City + Mega Gym -> S7)
  { id: 'main_w', x: 45, y: 476, neighbors: ['main_c1', 'blvd_ring_w'] },
  { id: 'main_c1', x: 2340, y: 476, neighbors: ['main_w', 'main_c2', 'blvd_c1'] },
  { id: 'main_c2', x: 3513, y: 476, neighbors: ['main_c1', 'main_c3', 'blvd_c2'] },
  { id: 'main_c3', x: 4488, y: 476, neighbors: ['main_c2', 'main_e', 'blvd_c3'] },
  { id: 'main_e', x: 5416, y: 476, neighbors: ['main_c3', 'main_gym', 'blvd_e'] },
  { id: 'main_gym', x: 5920, y: 476, neighbors: ['main_e', 's7_main'] },
  { id: 's7_main', x: 6600, y: 476, neighbors: ['main_gym', 's7_s8', 's7_foothill'] },

  // Bulwar Południowy
  { id: 'blvd_ring_w', x: 45, y: 1106, neighbors: ['main_w', 'park_ring_w', 'blvd_w'] },
  { id: 'blvd_w', x: 555, y: 1106, neighbors: ['blvd_ring_w', 'blvd_c1', 'park_w'] },
  { id: 'blvd_c1', x: 2340, y: 1106, neighbors: ['blvd_w', 'blvd_c2', 'main_c1', 'park_c1'] },
  { id: 'blvd_c2', x: 3513, y: 1106, neighbors: ['blvd_c1', 'blvd_c3', 'main_c2', 'park_c2'] },
  { id: 'blvd_c3', x: 4488, y: 1106, neighbors: ['blvd_c2', 'blvd_e', 'main_c3', 'park_c3'] },
  { id: 'blvd_e', x: 5416, y: 1106, neighbors: ['blvd_c3', 's7_s8', 'main_e', 'park_e'] },

  // S7 <-> S8 Interchange & Extended S8 Corridor
  { id: 's7_s8', x: 6600, y: 1120, neighbors: ['s7_main', 'blvd_e', 's7_park', 's8_car_meet'] },
  { id: 's8_car_meet', x: 8600, y: 1120, neighbors: ['s7_s8', 's8_mid'] },
  { id: 's8_mid', x: 9354, y: 1120, neighbors: ['s8_car_meet', 'vil_w', 'dirt_w', 's8_dk92'] },
  { id: 's8_dk92', x: 11760, y: 1120, neighbors: ['s8_mid', 'dk92_vil', 'dk92_dirt', 's8_brzozowka'] },
  { id: 's8_brzozowka', x: 14504, y: 1120, neighbors: ['s8_dk92', 'vil2_mid', 's8_dk50'] },
  { id: 's8_dk50', x: 16160, y: 1120, neighbors: ['s8_brzozowka', 'dk50_vil2', 'vil3_dk50', 'ec_blvd_entry'] },

  // Aleja Parkowa & Willowa
  { id: 'park_ring_w', x: 45, y: 1752, neighbors: ['blvd_ring_w', 'ind_w', 'park_w'] },
  { id: 'park_w', x: 555, y: 1752, neighbors: ['park_ring_w', 'blvd_w', 'park_c1'] },
  { id: 'park_c1', x: 2340, y: 1752, neighbors: ['park_w', 'park_c2', 'blvd_c1'] },
  { id: 'park_c2', x: 3513, y: 1752, neighbors: ['park_c1', 'park_c3', 'blvd_c2'] },
  { id: 'park_c3', x: 4488, y: 1752, neighbors: ['park_c2', 'park_e', 'blvd_c3', 'ind_e'] },
  { id: 'park_e', x: 5416, y: 1752, neighbors: ['park_c3', 'park_school', 'blvd_e'] },
  { id: 'park_school', x: 5950, y: 1752, neighbors: ['park_e', 's7_park'] },
  { id: 's7_park', x: 6600, y: 1752, neighbors: ['park_school', 's7_s8', 'a2_s7'] },

  // Strefa Przemysłowa „Żerań-Logistyk” (Aleja Przemysłowa — y = 2680 + MC_DY)
  { id: 'ind_w', x: 45, y: 2680, neighbors: ['park_ring_w', 'a2_w', 'ind_mid'] },
  { id: 'ind_mid', x: 2440, y: 2680, neighbors: ['ind_w', 'ind_e'] },
  { id: 'ind_e', x: 4488, y: 2680, neighbors: ['ind_mid', 'park_c3', 'a2_s5'] },

  // Wieś Lipowa (Ulica Lipowa — y = 720 + MC_DY) & Droga Polna (y = 1960 + MC_DY)
  { id: 'vil_w', x: 9354, y: 720, neighbors: ['s8_mid', 'vil_mid'] },
  { id: 'vil_mid', x: 10370, y: 720, neighbors: ['vil_w', 'dk92_vil'] },
  { id: 'dk92_vil', x: 11760, y: 720, neighbors: ['vil_mid', 's8_dk92', 'vil2_w'] },
  { id: 'dirt_w', x: 9340, y: 1960, neighbors: ['s8_mid', 'dk92_dirt'] },
  { id: 'dk92_dirt', x: 11760, y: 1960, neighbors: ['s8_dk92', 'dirt_w', 'a2_dk92'] },

  // Wieś Brzozówka (Ulica Brzozowa — y = 720 + MC_DY)
  { id: 'vil2_w', x: 13600, y: 720, neighbors: ['dk92_vil', 'vil2_mid'] },
  { id: 'vil2_mid', x: 14504, y: 720, neighbors: ['s8_brzozowka', 'vil2_w', 'vil2_e'] },
  { id: 'vil2_e', x: 15500, y: 720, neighbors: ['vil2_mid', 'dk50_vil2'] },
  { id: 'dk50_vil2', x: 16160, y: 720, neighbors: ['vil2_e', 's8_dk50'] },

  // Wieś Słoneczna (Ulica Słoneczna — y = 2380 + MC_DY)
  { id: 'vil3_dk50', x: 16160, y: 2380, neighbors: ['s8_dk50', 'a2_dk50', 'vil3_mid'] },
  { id: 'vil3_mid', x: 17560, y: 2380, neighbors: ['vil3_dk50', 'vil3_e'] },
  { id: 'vil3_e', x: 18600, y: 2380, neighbors: ['vil3_mid', 'ec_art1_vil3'] },
  { id: 'ec_art1_vil3', x: 20160, y: 2380, neighbors: ['vil3_e', 'ec_south_w', 'a2_ec_w'] },

  // Nowe Miasto „Bursztynowe” (x: 19600..25600 + MC_DX)
  { id: 'ec_west_main', x: 19648, y: 476, neighbors: ['ec_blvd_entry', 'ec_main_w'] },
  { id: 'ec_blvd_entry', x: 19648, y: 1106, neighbors: ['s8_dk50', 'ec_west_main', 'ec_west_south', 'ec_blvd_w'] },
  { id: 'ec_west_south', x: 19648, y: 1752, neighbors: ['ec_blvd_entry', 'ec_south_w'] },
  { id: 'ec_main_w', x: 20160, y: 476, neighbors: ['ec_west_main', 'ec_blvd_w', 'ec_main_mid'] },
  { id: 'ec_main_mid', x: 21770, y: 476, neighbors: ['ec_main_w', 'ec_main_e'] },
  { id: 'ec_main_e', x: 23260, y: 476, neighbors: ['ec_main_mid', 'ec_blvd_e', 'ec_main_far_e'] },
  { id: 'ec_main_far_e', x: 25540, y: 476, neighbors: ['ec_main_e', 'ec_blvd_far_e'] },
  { id: 'ec_blvd_w', x: 20160, y: 1106, neighbors: ['ec_blvd_entry', 'ec_main_w', 'ec_south_w', 'ec_blvd_e'] },
  { id: 'ec_blvd_e', x: 23260, y: 1106, neighbors: ['ec_blvd_w', 'ec_main_e', 'ec_south_e', 'ec_blvd_far_e'] },
  { id: 'ec_blvd_far_e', x: 25540, y: 1106, neighbors: ['ec_blvd_e', 'ec_main_far_e', 'ec_south_far_e'] },
  { id: 'ec_south_w', x: 20160, y: 1752, neighbors: ['ec_west_south', 'ec_blvd_w', 'ec_south_e', 'ec_art1_vil3'] },
  { id: 'ec_south_e', x: 23260, y: 1752, neighbors: ['ec_south_w', 'ec_blvd_e', 'a2_ec_e', 'ec_south_far_e'] },
  { id: 'ec_south_far_e', x: 25540, y: 1752, neighbors: ['ec_south_e', 'ec_blvd_far_e', 'a2_far_e'] },

  // Heartland Autostrada A2 nodes (y = 3580 + MC_DY = 12580)
  { id: 'a2_w', x: 45, y: 3580, neighbors: ['ind_w', 'a2_s5', 'a2_s11'] },
  { id: 'a2_s5', x: 4488, y: 3580, neighbors: ['a2_w', 'ind_e', 'dw305_a2'] },
  { id: 'dw305_a2', x: 4700, y: 3580, neighbors: ['a2_s5', 'a2_s7', 'dw305_dk15'] },
  { id: 'a2_s7', x: 6600, y: 3580, neighbors: ['dw305_a2', 's7_park', 'a2_mop'] },
  { id: 'a2_mop', x: 9400, y: 3580, neighbors: ['a2_s7', 'a2_dk92'] },
  { id: 'a2_dk92', x: 11760, y: 3580, neighbors: ['a2_mop', 'dk92_dirt', 'a2_auto_centrum'] },
  { id: 'a2_auto_centrum', x: 14440, y: 3580, neighbors: ['a2_dk92', 'a2_dk50'] },
  { id: 'a2_dk50', x: 16160, y: 3580, neighbors: ['a2_auto_centrum', 'vil3_dk50', 'a2_mop_east'] },
  { id: 'a2_mop_east', x: 17620, y: 3580, neighbors: ['a2_dk50', 'a2_ec_w'] },
  { id: 'a2_ec_w', x: 20160, y: 3580, neighbors: ['a2_mop_east', 'ec_art1_vil3', 'a2_ec_e'] },
  { id: 'a2_ec_e', x: 23260, y: 3580, neighbors: ['a2_ec_w', 'ec_south_e', 'a2_far_e'] },
  { id: 'a2_far_e', x: 25540, y: 3580, neighbors: ['a2_ec_e', 'ec_south_far_e', 'a2_s17'] },
];

const REGIONAL_45K_ROAD_GRAPH_NODES: RoadGraphNode[] = [
  // NORTH BALTIC COAST DW-214 (y = 6120 + NORTH_DY) & PROMENADE DW-216 (y = 5410 + NORTH_DY)
  { id: 'coast214_dk11', x: 11200, y: 6120 + NORTH_DY, neighbors: ['dk15_dk11', 'coast214_s11'] },
  { id: 'coast214_s11', x: 15800, y: 6120 + NORTH_DY, neighbors: ['coast214_dk11', 'coast214_dw305', 'dk15_s11', 'prom_s11'] },
  { id: 'coast214_dw305', x: 22200, y: 6120 + NORTH_DY, neighbors: ['coast214_s11', 'coast214_dw544', 'dk15_dw305'] },
  { id: 'coast214_dw544', x: 32360, y: 6120 + NORTH_DY, neighbors: ['coast214_dw305', 'coast214_ustka_w', 'dw544_bend1'] },
  { id: 'coast214_ustka_w', x: 35155, y: 6120 + NORTH_DY, neighbors: ['coast214_dw544', 'coast214_polnocne', 'prom_ustka_w'] },
  { id: 'coast214_polnocne', x: 36800, y: 6120 + NORTH_DY, neighbors: ['coast214_ustka_w', 'coast214_ustka_e'] },
  { id: 'coast214_ustka_e', x: 38655, y: 6120 + NORTH_DY, neighbors: ['coast214_polnocne', 'coast214_gdansk_w', 'prom_ustka_e'] },
  { id: 'coast214_gdansk_w', x: 40055, y: 6120 + NORTH_DY, neighbors: ['coast214_ustka_e', 'coast214_gdansk_e', 'prom_gdansk_w'] },
  { id: 'coast214_gdansk_e', x: 42555, y: 6120 + NORTH_DY, neighbors: ['coast214_gdansk_w', 'coast214_s17', 'prom_gdansk_e'] },
  { id: 'coast214_s17', x: 56200, y: 6120 + NORTH_DY, neighbors: ['coast214_gdansk_e', 'coast214_dk58', 'dk15_s17'] },
  { id: 'coast214_dk58', x: 63200, y: 6120 + NORTH_DY, neighbors: ['coast214_s17', 'dk15_dk58', 'prom_hel_e'] },

  { id: 'prom_s11', x: 15800, y: 5410 + NORTH_DY, neighbors: ['coast214_s11', 'prom_ustka_w'] },
  { id: 'prom_ustka_w', x: 35155, y: 5410 + NORTH_DY, neighbors: ['prom_s11', 'coast214_ustka_w', 'prom_ustka_e'] },
  { id: 'prom_ustka_e', x: 38655, y: 5410 + NORTH_DY, neighbors: ['prom_ustka_w', 'coast214_ustka_e', 'prom_gdansk_w'] },
  { id: 'prom_gdansk_w', x: 40055, y: 5410 + NORTH_DY, neighbors: ['prom_ustka_e', 'coast214_gdansk_w', 'prom_gdansk_e'] },
  { id: 'prom_gdansk_e', x: 42555, y: 5410 + NORTH_DY, neighbors: ['prom_gdansk_w', 'coast214_gdansk_e', 'prom_hel_e'] },
  { id: 'prom_hel_e', x: 63200, y: 5410 + NORTH_DY, neighbors: ['prom_gdansk_e', 'coast214_dk58'] },

  // NEW YELLOW NORTHERN LINK ROAD DW-544
  { id: 'dw544_bend1', x: 32360, y: 8360, neighbors: ['coast214_dw544', 'dw544_bend2'] },
  { id: 'dw544_bend2', x: 30560, y: 8360, neighbors: ['dw544_bend1', 'dw544_bend3'] },
  { id: 'dw544_bend3', x: 30560, y: 12020, neighbors: ['dw544_bend2', 'dw544_bend4'] },
  { id: 'dw544_bend4', x: 31600, y: 12020, neighbors: ['dw544_bend3', 'dk15_dw544'] },

  // MIDLANDS CORRIDOR DK-15 (y = 15200: Miasto Zachodnie, Wieś Leśna, Miasto Wschodnie)
  { id: 'dk15_dk11', x: 11200, y: 15200, neighbors: ['coast214_dk11', 'dk15_s11', 'a2_dk11'] },
  { id: 'dk15_s11', x: 15800, y: 15200, neighbors: ['coast214_s11', 'dk15_dk11', 'dk15_dw305', 'a2_s11'] },
  { id: 'dk15_dw305', x: 22200, y: 15200, neighbors: ['coast214_dw305', 'dk15_s11', 'dk15_dw544', 'zielona_dw305'] },
  { id: 'dk15_dw544', x: 31600, y: 15200, neighbors: ['dk15_dw305', 'dw544_bend4', 'dk15_lesna'] },
  { id: 'dk15_lesna', x: 47200, y: 15200, neighbors: ['dk15_dw544', 'dk15_s17'] },
  { id: 'dk15_s17', x: 56200, y: 15200, neighbors: ['coast214_s17', 'dk15_lesna', 'dk15_dk58', 's8_east_spur'] },
  { id: 'dk15_dk58', x: 63200, y: 15200, neighbors: ['coast214_dk58', 'dk15_s17', 'a2_dk58'] },
  { id: 's8_east_spur', x: 56200, y: 19630, neighbors: ['dk15_s17', 'ec_blvd_far_e'] },

  // WIEŚ ZIELONA LINK (y = 19400)
  { id: 'zielona_dw305', x: 22200, y: 19400, neighbors: ['dk15_dw305', 'zielona_warszawa', 'a2_dw305'] },
  { id: 'zielona_warszawa', x: 28045, y: 19400, neighbors: ['zielona_dw305', 'main_w', 'blvd_ring_w'] },

  // AUTOSTRADA A2 (y = 22080: EXPANDED NIEMCY -> Warszawa -> EXPANDED SŁOWACJA / D1 E30)
  { id: 'a2_de_far_w', x: -11200 + DE_DX, y: 22080, neighbors: ['a2_de_berlin', 'de_west_outer_a2'] },
  { id: 'de_west_outer_a2', x: -7140 + DE_DX, y: 22080, neighbors: ['a2_de_far_w', 'a2_de_berlin', 'de_west_outer_n', 'de_west_outer_s'] },
  { id: 'de_west_outer_n', x: -7140 + DE_DX, y: 19460, neighbors: ['de_west_outer_a2', 'de_north_outer_mid'] },
  { id: 'de_west_outer_s', x: -7140 + DE_DX, y: 24760, neighbors: ['de_west_outer_a2', 'de_south_outer_mid'] },
  { id: 'de_north_outer_mid', x: -3800 + DE_DX, y: 19460, neighbors: ['de_west_outer_n', 'de_east_outer_n', 'de_lindendorf_jct', 'a2_de_berlin'] },
  { id: 'de_south_outer_mid', x: -3800 + DE_DX, y: 24760, neighbors: ['de_west_outer_s', 'de_east_outer_s', 'de_grunwald_jct', 'a2_de_berlin'] },
  { id: 'de_east_outer_n', x: -660 + DE_DX, y: 19460, neighbors: ['de_north_outer_mid', 'de_east_outer_a2'] },
  { id: 'de_east_outer_s', x: -660 + DE_DX, y: 24760, neighbors: ['de_south_outer_mid', 'de_east_outer_a2'] },
  { id: 'de_east_outer_a2', x: -660 + DE_DX, y: 22080, neighbors: ['de_east_outer_n', 'de_east_outer_s', 'a2_de_berlin', 'a2_dk11'] },
  { id: 'a2_de_berlin', x: -3800 + DE_DX, y: 22080, neighbors: ['a2_de_far_w', 'de_west_outer_a2', 'de_east_outer_a2', 'de_north_outer_mid', 'de_south_outer_mid', 'a2_dk11', 'de_lindendorf_jct', 'de_grunwald_jct'] },
  { id: 'de_lindendorf_jct', x: -3800 + DE_DX, y: 16200, neighbors: ['a2_de_berlin', 'de_north_outer_mid', 'de_lindendorf'] },
  { id: 'de_lindendorf', x: -7200 + DE_DX, y: 16200, neighbors: ['de_lindendorf_jct'] },
  { id: 'de_grunwald_jct', x: -3800 + DE_DX, y: 28400, neighbors: ['a2_de_berlin', 'de_south_outer_mid', 'de_grunwald', 'de_track_jct'] },
  { id: 'de_grunwald', x: -6800 + DE_DX, y: 28400, neighbors: ['de_grunwald_jct'] },
  { id: 'de_track_jct', x: -3800 + DE_DX, y: 31860, neighbors: ['de_grunwald_jct', 'de_track_entry'] },
  { id: 'de_track_entry', x: -4590 + DE_DX, y: 31860, neighbors: ['de_track_jct'] },

  { id: 'a2_dk11', x: 11200, y: 22080, neighbors: ['a2_de_berlin', 'de_east_outer_a2', 'dk15_dk11', 'a2_s11', 'dw400_dk11'] },
  { id: 'a2_s11', x: 15800, y: 22080, neighbors: ['dk15_s11', 'a2_dk11', 'a2_dw305', 'dw400_s11'] },
  { id: 'a2_dw305', x: 22200, y: 22080, neighbors: ['zielona_dw305', 'a2_s11', 'a2_w', 'dw400_dw305'] },
  { id: 'a2_s17', x: 56200, y: 22080, neighbors: ['a2_far_e', 'a2_dk58', 'dw400_s17'] },
  { id: 'a2_dk58', x: 63200, y: 22080, neighbors: ['dk15_dk58', 'a2_s17', 'dw400_dk58'] },
  // SOUTHERN SLOVAKIA (D1/E30 y = 55000: S11 / Tatra Pass / S17 -> Border Plaza -> Bratysława)
  { id: 'sk_d1_s11', x: 15800, y: SK_D1_CENTER_Y, neighbors: ['dk28_s11', 'a2_border_approach'] },
  { id: 'a2_border_approach', x: 25600, y: SK_D1_CENTER_Y, neighbors: ['sk_d1_s11', 'a2_border_plaza'] },
  { id: 'a2_border_plaza', x: BORDER_CHECKPOINT_LINE_X, y: SK_D1_CENTER_Y, neighbors: ['a2_border_approach', 'a2_border_dropoff'] },
  { id: 'a2_border_dropoff', x: 32500, y: SK_D1_CENTER_Y, neighbors: ['a2_border_plaza', 'sk_west_outer_a2', 'a2_sk_bratyslawa'] },
  { id: 'sk_west_outer_a2', x: 76660 + SK_DX, y: 22080 + SK_DY, neighbors: ['a2_border_dropoff', 'a2_sk_bratyslawa', 'sk_west_outer_n', 'sk_west_outer_s'] },
  { id: 'sk_west_outer_n', x: 76660 + SK_DX, y: 19460 + SK_DY, neighbors: ['sk_west_outer_a2', 'sk_north_outer_mid'] },
  { id: 'sk_west_outer_s', x: 76660 + SK_DX, y: 24760 + SK_DY, neighbors: ['sk_west_outer_a2', 'sk_south_outer_mid'] },
  { id: 'sk_north_outer_mid', x: 79800 + SK_DX, y: 19460 + SK_DY, neighbors: ['sk_west_outer_n', 'sk_east_outer_n', 'sk_horna_jct', 'a2_sk_bratyslawa'] },
  { id: 'sk_south_outer_mid', x: 79800 + SK_DX, y: 24760 + SK_DY, neighbors: ['sk_west_outer_s', 'sk_east_outer_s', 'sk_tatranska_jct', 'a2_sk_bratyslawa'] },
  { id: 'sk_east_outer_n', x: 83140 + SK_DX, y: 19460 + SK_DY, neighbors: ['sk_north_outer_mid', 'sk_east_outer_a2'] },
  { id: 'sk_east_outer_s', x: 83140 + SK_DX, y: 24760 + SK_DY, neighbors: ['sk_south_outer_mid', 'sk_east_outer_a2'] },
  { id: 'sk_east_outer_a2', x: 83140 + SK_DX, y: 22080 + SK_DY, neighbors: ['sk_east_outer_n', 'sk_east_outer_s', 'a2_sk_bratyslawa', 'sk_d1_s17'] },
  { id: 'a2_sk_bratyslawa', x: 79800 + SK_DX, y: 22080 + SK_DY, neighbors: ['a2_border_dropoff', 'sk_west_outer_a2', 'sk_east_outer_a2', 'sk_north_outer_mid', 'sk_south_outer_mid', 'sk_d1_s17', 'sk_horna_jct', 'sk_tatranska_jct'] },
  { id: 'sk_d1_s17', x: 56200, y: SK_D1_CENTER_Y, neighbors: ['a2_sk_bratyslawa', 'sk_east_outer_a2', 'dk28_s17'] },
  { id: 'sk_horna_jct', x: 79800 + SK_DX, y: 15800 + SK_DY, neighbors: ['a2_sk_bratyslawa', 'sk_north_outer_mid', 'sk_horna_dolina'] },
  { id: 'sk_horna_dolina', x: 83000 + SK_DX, y: 15800 + SK_DY, neighbors: ['sk_horna_jct', 'dk28_tatra_pass'] },
  { id: 'dk28_tatra_pass', x: 40980, y: 40700, neighbors: ['dk28_dw305', 'dk28_s17', 'sk_horna_dolina'] },
  { id: 'sk_tatranska_jct', x: 79800 + SK_DX, y: 28800 + SK_DY, neighbors: ['a2_sk_bratyslawa', 'sk_south_outer_mid', 'sk_tatranska_ves'] },
  { id: 'sk_tatranska_ves', x: 82800 + SK_DX, y: 28800 + SK_DY, neighbors: ['sk_tatranska_jct'] },

  // S8 WEST CONNECTOR (Warszawa <-> Miasto Górskie / DW-721)
  { id: 's8_west_top', x: 28045, y: 25060, neighbors: ['a2_w', 's8_west_corner'] },
  { id: 's8_west_corner', x: 18580, y: 25060, neighbors: ['s8_west_top', 'foothill_gorskie'] },

  // LOWER MIDLAND DW-400 (y = 31800: Wieś Dolna & Prison access)
  { id: 'dw400_dk11', x: 11200, y: 31800, neighbors: ['a2_dk11', 'dw400_s11', 'foothill_dk11'] },
  { id: 'dw400_s11', x: 15800, y: 31800, neighbors: ['a2_s11', 'dw400_dk11', 'dw400_dw305', 'foothill_s11'] },
  { id: 'dw400_dw305', x: 22200, y: 31800, neighbors: ['a2_dw305', 'dw400_s11', 'dw400_s17', 'foothill_dw305'] },
  { id: 'dw400_s17', x: 56200, y: 31800, neighbors: ['a2_s17', 'dw400_dw305', 'dw400_dk58', 'foothill_s17'] },
  { id: 'dw400_dk58', x: 63200, y: 31800, neighbors: ['a2_dk58', 'dw400_s17', 'foothill_dk58'] },

  // SOUTHERN FOOTHILLS DW-721 (y = 37960) & MOUNTAIN PASS DK-28 (y = 40700, ends inside Poland at DK-58)
  { id: 'foothill_dk11', x: 11200, y: 37960, neighbors: ['dw400_dk11', 'foothill_s11', 'dk28_dk11'] },
  { id: 'foothill_s11', x: 15800, y: 37960, neighbors: ['dw400_s11', 'foothill_dk11', 'foothill_gorskie', 'dk28_s11'] },
  { id: 'foothill_gorskie', x: 18580, y: 37960, neighbors: ['s8_west_corner', 'foothill_s11', 'foothill_dw305'] },
  { id: 'foothill_dw305', x: 22200, y: 37960, neighbors: ['dw400_dw305', 'foothill_gorskie', 'foothill_s17', 'dk28_dw305'] },
  { id: 'foothill_s17', x: 56200, y: 37960, neighbors: ['dw400_s17', 'foothill_dw305', 'foothill_dk58', 'dk28_s17'] },
  { id: 'foothill_dk58', x: 63200, y: 37960, neighbors: ['dw400_dk58', 'foothill_s17', 'dk28_dk58'] },

  { id: 'dk28_dk11', x: 11200, y: 40700, neighbors: ['foothill_dk11', 'dk28_s11'] },
  { id: 'dk28_s11', x: 15800, y: 40700, neighbors: ['foothill_s11', 'dk28_dk11', 'dk28_dw305', 'sk_d1_s11'] },
  { id: 'dk28_dw305', x: 22200, y: 40700, neighbors: ['foothill_dw305', 'dk28_s11', 'dk28_tatra_pass', 'dk28_s17'] },
  { id: 'dk28_s17', x: 56200, y: 40700, neighbors: ['foothill_s17', 'dk28_tatra_pass', 'dk28_dw305', 'dk28_dk58', 'sk_d1_s17'] },
  { id: 'dk28_dk58', x: 63200, y: 40700, neighbors: ['foothill_dk58', 'dk28_s17'] },
];

const ROAD_GRAPH_NODES: RoadGraphNode[] = [
  ...BASE_HEARTLAND_ROAD_GRAPH_NODES.map((n) => ({
    ...n,
    x: n.x + MC_DX,
    y: n.y + MC_DY,
    neighbors: [...n.neighbors],
  })),
  ...REGIONAL_45K_ROAD_GRAPH_NODES.map((n) => ({
    ...n,
    neighbors: [...n.neighbors],
  })),
];

const ROAD_NODE_MAP = new Map<string, RoadGraphNode>(ROAD_GRAPH_NODES.map((n) => [n.id, n]));

// Guarantee 100% bi-directional symmetry across all road graph nodes so no route ever hits a one-way dead end
for (const node of ROAD_GRAPH_NODES) {
  for (const nbId of node.neighbors) {
    const nb = ROAD_NODE_MAP.get(nbId);
    if (nb && !nb.neighbors.includes(node.id)) {
      nb.neighbors.push(node.id);
    }
  }
}

interface RoadGraphEdge {
  a: RoadGraphNode;
  b: RoadGraphNode;
  len: number;
}

const ROAD_GRAPH_EDGES: RoadGraphEdge[] = [];
{
  const seenEdges = new Set<string>();
  for (const a of ROAD_GRAPH_NODES) {
    for (const nbId of a.neighbors) {
      const b = ROAD_NODE_MAP.get(nbId);
      if (!b) continue;
      const key = a.id < b.id ? `${a.id}|${b.id}` : `${b.id}|${a.id}`;
      if (seenEdges.has(key)) continue;
      seenEdges.add(key);
      ROAD_GRAPH_EDGES.push({ a, b, len: Math.hypot(b.x - a.x, b.y - a.y) });
    }
  }
}

interface RoadEdgeProjection {
  edge: RoadGraphEdge;
  point: Vec2;
  t: number; // 0..1 along a->b
  dist: number;
}

function projectPointOntoRoadEdge(p: Vec2): RoadEdgeProjection {
  let best: RoadEdgeProjection | null = null;
  for (const edge of ROAD_GRAPH_EDGES) {
    const vx = edge.b.x - edge.a.x;
    const vy = edge.b.y - edge.a.y;
    const lenSq = vx * vx + vy * vy;
    const t = lenSq < 1e-6 ? 0 : clamp(((p.x - edge.a.x) * vx + (p.y - edge.a.y) * vy) / lenSq, 0, 1);
    const px = edge.a.x + vx * t;
    const py = edge.a.y + vy * t;
    const dist = Math.hypot(p.x - px, p.y - py);
    if (!best || dist < best.dist) {
      best = { edge, point: { x: px, y: py }, t, dist };
    }
  }
  return best!;
}

/**
 * Checks whether a straight line segment stays strictly on drivable roads / lots (never crossing grass/meadows).
 */
export function isSegmentOnDrivableRoad(
  a: Vec2,
  b: Vec2,
  stepPx = 56,
  shoulderAllowancePx = 14
): boolean {
  const len = Math.hypot(b.x - a.x, b.y - a.y);
  if (len < 1) return isPointOnDrivableRoadOrLot(a.x, a.y, shoulderAllowancePx);
  const steps = Math.max(1, Math.ceil(len / stepPx));
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    if (!isPointOnDrivableRoadOrLot(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t, shoulderAllowancePx)) {
      return false;
    }
  }
  return true;
}

/**
 * Clamps a vehicle movement step so AI cars (police, Uber, autopilot) stay strictly on asphalt/roads
 * and never cut across grass or meadows. If already slightly off-road (e.g. exiting a driveway),
 * allows movement that brings the vehicle closer to the nearest road.
 */
export function clampVehicleStepToRoad(
  prevX: number,
  prevY: number,
  nextX: number,
  nextY: number,
  shoulderAllowancePx = 16
): Vec2 {
  const cx = clamp(nextX, WORLD_X_MIN + 24, WORLD_W - 44);
  const cy = clamp(nextY, WORLD_Y_MIN + 48, WORLD_H - 44);
  if (isPointOnDrivableRoadOrLot(cx, cy, shoulderAllowancePx)) {
    return { x: cx, y: cy };
  }
  const prevOnRoad = isPointOnDrivableRoadOrLot(prevX, prevY, shoulderAllowancePx);
  if (!prevOnRoad) {
    // Allow recovery ONLY if moving closer to the nearest road edge/centerline
    const prevDist = projectPointOntoRoadEdge({ x: prevX, y: prevY }).dist;
    const nextDist = projectPointOntoRoadEdge({ x: cx, y: cy }).dist;
    if (nextDist <= prevDist + 2) {
      return { x: cx, y: cy };
    }
    const snap = snapPointToNearestRoad(prevX, prevY).curbPoint;
    const sx = snap.x - prevX;
    const sy = snap.y - prevY;
    const sl = Math.hypot(sx, sy);
    if (sl < 1) return { x: prevX, y: prevY };
    const step = Math.min(sl, Math.hypot(cx - prevX, cy - prevY));
    return { x: prevX + (sx / sl) * step, y: prevY + (sy / sl) * step };
  }
  // Try axis-aligned slide along the road edge before stopping/clamping
  if (isPointOnDrivableRoadOrLot(cx, prevY, shoulderAllowancePx)) {
    return { x: cx, y: prevY };
  }
  if (isPointOnDrivableRoadOrLot(prevX, cy, shoulderAllowancePx)) {
    return { x: prevX, y: cy };
  }
  return { x: prevX, y: prevY };
}

function getDirectionalRoadLaneOffset(a: Vec2, b: Vec2): { dx: number; dy: number } {
  const vx = b.x - a.x;
  const vy = b.y - a.y;
  const len = Math.hypot(vx, vy);
  if (len < 1) return { dx: 0, dy: 0 };

  const midX = (a.x + b.x) / 2;
  const midY = (a.y + b.y) / 2;
  const isHorizontal = Math.abs(vx) >= Math.abs(vy);

  let laneOffset = 28;
  if (isHorizontal) {
    if (Math.abs(midY - (3580 + MC_DY)) < 160) laneOffset = 88; // A2 center lane
    else if (midX >= S8_X_LEFT - 20 && midX <= S8_X_RIGHT + 20 && Math.abs(midY - (1120 + MC_DY)) < 60) laneOffset = 44; // S8 inner lane
    else if (Math.abs(midY - (476 + MC_DY)) < 40) laneOffset = 44; // Aleja Główna / Bursztynowa
    else if (Math.abs(midY - (1106 + MC_DY)) < 40 || Math.abs(midY - (1752 + MC_DY)) < 40) laneOffset = 36; // Bulwar / Parkowa
    else if (Math.abs(midY - 38520) < 60 || Math.abs(midY - 39330) < 60 || Math.abs(midY - 25800) < 60 || Math.abs(midY - 5260) < 60 || Math.abs(midY - 2360) < 60) laneOffset = 30;
    else if (Math.abs(midY - (1960 + MC_DY)) < 45) laneOffset = 18; // Droga Polna w Lipowej
    else laneOffset = 28;
  } else {
    if (Math.abs(midX - 6840) < 90 || Math.abs(midX - 36500) < 90 || Math.abs(midX - (6600 + MC_DX)) < 80) laneOffset = 48; // S11 / S17 / Trasa Wschodnia
    else if (Math.abs(midX - (45 + MC_DX)) < 40 || Math.abs(midX - (555 + MC_DX)) < 40 || Math.abs(midX - (5416 + MC_DX)) < 40) laneOffset = 18;
    else if (Math.abs(midX - (2340 + MC_DX)) < 40 || Math.abs(midX - (3513 + MC_DX)) < 40 || Math.abs(midX - (4488 + MC_DX)) < 40 || Math.abs(midX - (19648 + MC_DX)) < 40) laneOffset = 24;
    else laneOffset = 28;
  }

  // Polish right-hand traffic offset to the right of heading vector
  const rightX = -vy / len;
  const rightY = vx / len;
  return { dx: rightX * laneOffset, dy: rightY * laneOffset };
}

function dedupeRouteWaypoints(pts: Vec2[]): Vec2[] {
  const out: Vec2[] = [];
  for (const p of pts) {
    const rx = Math.round(p.x);
    const ry = Math.round(p.y);
    const prev = out[out.length - 1];
    if (!prev || Math.hypot(rx - prev.x, ry - prev.y) > 8) {
      out.push({ x: rx, y: ry });
    }
  }
  return out;
}

export function buildRoadDrivePath(from: Vec2, to: Vec2): Vec2[] {
  const exitP = { x: clamp(from.x, WORLD_X_MIN + 30, WORLD_W - 70), y: clamp(from.y, WORLD_Y_MIN + 70, WORLD_H - 70) };
  const arriveP = { x: clamp(to.x, WORLD_X_MIN + 30, WORLD_W - 70), y: clamp(to.y, WORLD_Y_MIN + 70, WORLD_H - 70) };

  // Fast direct lane routing when on the same east-west corridor (Main City OR Nowe Miasto)
  const sameMainCityCorridor =
    exitP.x >= MC_DX - 40 &&
    exitP.x <= MC_DX + 6650 &&
    arriveP.x >= MC_DX - 40 &&
    arriveP.x <= MC_DX + 6650 &&
    getAvenueBandForY(exitP.y) === getAvenueBandForY(arriveP.y) &&
    exitP.y >= MC_DY &&
    exitP.y < MC_DY + 2100 &&
    arriveP.y >= MC_DY &&
    arriveP.y < MC_DY + 2100;

  const sameEastCityCorridor =
    exitP.x >= EAST_CITY_WEST_X - 40 &&
    arriveP.x >= EAST_CITY_WEST_X - 40 &&
    exitP.x <= EAST_CITY_EAST_X + 40 &&
    arriveP.x <= EAST_CITY_EAST_X + 40 &&
    getAvenueBandForY(exitP.y) === getAvenueBandForY(arriveP.y) &&
    exitP.y >= MC_DY &&
    exitP.y < MC_DY + 2100 &&
    arriveP.y >= MC_DY &&
    arriveP.y < MC_DY + 2100;

  if (sameMainCityCorridor || sameEastCityCorridor) {
    const band = getAvenueBandForY(exitP.y);
    const goingEast = arriveP.x >= exitP.x;
    const laneY =
      band === 0
        ? goingEast
          ? LANE_1_Y
          : LANE_0_Y
        : band === 1
          ? goingEast
            ? SOUTH_LANE_1_Y
            : SOUTH_LANE_0_Y
          : goingEast
            ? FAR_SOUTH_LANE_1_Y
            : FAR_SOUTH_LANE_0_Y;
    const direct: Vec2[] = [];
    if (Math.abs(exitP.y - laneY) > 16) direct.push({ x: exitP.x, y: laneY });
    if (Math.abs(arriveP.x - exitP.x) > 20) direct.push({ x: arriveP.x, y: laneY });
    direct.push({ x: to.x, y: to.y });
    return dedupeRouteWaypoints(direct);
  }

  // Project start and end onto nearest actual road graph EDGE (never cutting across grass to a far node!)
  const startProj = projectPointOntoRoadEdge(exitP);
  const endProj = projectPointOntoRoadEdge(arriveP);

  // If both points lie along the exact same road edge, route directly along that road's right-hand lane
  const sameEdge =
    (startProj.edge.a.id === endProj.edge.a.id && startProj.edge.b.id === endProj.edge.b.id) ||
    (startProj.edge.a.id === endProj.edge.b.id && startProj.edge.b.id === endProj.edge.a.id);
  if (sameEdge) {
    const off = getDirectionalRoadLaneOffset(startProj.point, endProj.point);
    const pts: Vec2[] = [
      { x: startProj.point.x + off.dx, y: startProj.point.y + off.dy },
      { x: endProj.point.x + off.dx, y: endProj.point.y + off.dy },
      { x: to.x, y: to.y },
    ];
    return dedupeRouteWaypoints(pts);
  }

  // Run multi-source Dijkstra from BOTH endpoints of the start edge to find the exact shortest road-only path
  const dist = new Map<string, number>();
  const prev = new Map<string, string | null>();
  const unvisited = new Set<string>(ROAD_GRAPH_NODES.map((n) => n.id));
  for (const n of ROAD_GRAPH_NODES) {
    dist.set(n.id, Infinity);
    prev.set(n.id, null);
  }
  const sA = startProj.edge.a;
  const sB = startProj.edge.b;
  const dSA = Math.hypot(startProj.point.x - sA.x, startProj.point.y - sA.y);
  const dSB = Math.hypot(startProj.point.x - sB.x, startProj.point.y - sB.y);
  dist.set(sA.id, dSA);
  dist.set(sB.id, dSB);

  while (unvisited.size > 0) {
    let curId: string | null = null;
    let bestD = Infinity;
    for (const id of unvisited) {
      const d = dist.get(id) ?? Infinity;
      if (d < bestD) {
        bestD = d;
        curId = id;
      }
    }
    if (!curId || bestD === Infinity) break;
    unvisited.delete(curId);
    const curNode = ROAD_NODE_MAP.get(curId)!;
    for (const nbId of curNode.neighbors) {
      if (!unvisited.has(nbId)) continue;
      const nb = ROAD_NODE_MAP.get(nbId)!;
      const alt = bestD + Math.hypot(nb.x - curNode.x, nb.y - curNode.y);
      if (alt < (dist.get(nbId) ?? Infinity)) {
        dist.set(nbId, alt);
        prev.set(nbId, curId);
      }
    }
  }

  const eA = endProj.edge.a;
  const eB = endProj.edge.b;
  const dEA = Math.hypot(endProj.point.x - eA.x, endProj.point.y - eA.y);
  const dEB = Math.hypot(endProj.point.x - eB.x, endProj.point.y - eB.y);
  const endNode = (dist.get(eA.id) ?? Infinity) + dEA <= (dist.get(eB.id) ?? Infinity) + dEB ? eA : eB;

  const nodeChain: RoadGraphNode[] = [];
  let trace: string | null = endNode.id;
  while (trace) {
    const node = ROAD_NODE_MAP.get(trace);
    if (node) nodeChain.unshift(node);
    trace = prev.get(trace) ?? null;
  }

  // Build exact road-axis polyline: startProj.point -> nodeChain -> endProj.point
  const centerline: Vec2[] = [{ x: startProj.point.x, y: startProj.point.y }];
  for (const n of nodeChain) {
    const last = centerline[centerline.length - 1];
    if (Math.hypot(n.x - last.x, n.y - last.y) > 8) {
      centerline.push({ x: n.x, y: n.y });
    }
  }
  const lastBeforeEnd = centerline[centerline.length - 1];
  if (Math.hypot(endProj.point.x - lastBeforeEnd.x, endProj.point.y - lastBeforeEnd.y) > 8) {
    centerline.push({ x: endProj.point.x, y: endProj.point.y });
  }

  // Offset segments cleanly into Polish right-hand lanes with curved fillets at turns & roundabouts
  const findRoundaboutAtNode = (nx: number, ny: number): WorldRoundaboutSpec | undefined =>
    WORLD_ROUNDABOUTS.find((r) => Math.hypot(r.x - nx, r.y - ny) <= 36);

  const path: Vec2[] = [];
  for (let i = 0; i < centerline.length; i++) {
    const cur = centerline[i];
    const next = centerline[i + 1];
    const prevPt = centerline[i - 1];

    // Check if an interior corner node is a roundabout or regular curve turn
    if (prevPt && next) {
      const prevOff = getDirectionalRoadLaneOffset(prevPt, cur);
      const nextOff = getDirectionalRoadLaneOffset(cur, next);
      const pPrevLane: Vec2 = { x: prevPt.x + prevOff.dx, y: prevPt.y + prevOff.dy };
      const pNextLane: Vec2 = { x: next.x + nextOff.dx, y: next.y + nextOff.dy };

      const rbt = findRoundaboutAtNode(cur.x, cur.y);
      if (rbt && rbt.islandRadius > 0) {
        const entryAngle = Math.atan2(prevPt.y - rbt.y, prevPt.x - rbt.x);
        const exitAngle = Math.atan2(next.y - rbt.y, next.x - rbt.x);
        const ringRadius = (rbt.islandRadius + rbt.outerRadius) * 0.5;
        const rbtArc = generateRoundaboutArcPoints(
          rbt.x,
          rbt.y,
          ringRadius,
          entryAngle,
          exitAngle,
          rbt.outerRadius - 10
        );
        path.push(...rbtArc);
        continue;
      }

      const vInX = cur.x - prevPt.x;
      const vInY = cur.y - prevPt.y;
      const vOutX = next.x - cur.x;
      const vOutY = next.y - cur.y;
      const lIn = Math.hypot(vInX, vInY);
      const lOut = Math.hypot(vOutX, vOutY);
      if (lIn > 12 && lOut > 12) {
        const dot = (vInX * vOutX + vInY * vOutY) / (lIn * lOut);
        if (dot < 0.94) {
          // Intersect incoming lane line and outgoing lane line (approx corner vertex cur + average/combined offset)
          const cornerLane: Vec2 = {
            x: cur.x + (prevOff.dx + nextOff.dx) * 0.58,
            y: cur.y + (prevOff.dy + nextOff.dy) * 0.58,
          };
          const arcPts = generateCornerFilletArc(pPrevLane, cornerLane, pNextLane, 72, 6);
          path.push(...arcPts);
          continue;
        }
      }
    }

    const refA = next ? cur : prevPt ?? cur;
    const refB = next ? next : cur;
    const off = getDirectionalRoadLaneOffset(refA, refB);
    path.push({ x: cur.x + off.dx, y: cur.y + off.dy });
  }
  path.push({ x: to.x, y: to.y });
  return dedupeRouteWaypoints(path);
}

// ============================================================================
// DAY / NIGHT LIGHTING (SYNCED WITH GLOBAL HH:MM CLOCK)
// ============================================================================

export interface DayNightLighting {
  phase: 'day' | 'dusk' | 'night' | 'dawn';
  phaseLabel: string;
  ambientR: number;
  ambientG: number;
  ambientB: number;
  ambientAlpha: number;
  lampIntensity: number; // 0..1
  headlightsOn: boolean;
  isNight: boolean;
  stealthBonus: number; // 0 (day) .. 0.45 (twilight) .. 1 (night)
  stealthLabel: string;
}

export function getDayNightLighting(currentTimeMinutes: number): DayNightLighting {
  const m = ((currentTimeMinutes % 1440) + 1440) % 1440;

  // Day: 06:00 (360) -> 19:30 (1170)
  if (m >= 360 && m < 1170) {
    return {
      phase: 'day',
      phaseLabel: 'Dzień',
      ambientR: 0,
      ambientG: 0,
      ambientB: 0,
      ambientAlpha: 0,
      lampIntensity: 0,
      headlightsOn: false,
      isNight: false,
      stealthBonus: 0,
      stealthLabel: 'Jasny dzień · Wysokie ryzyko wykrycia',
    };
  }

  // Dusk: 19:30 (1170) -> 21:00 (1260)
  if (m >= 1170 && m < 1260) {
    const t = (m - 1170) / 90;
    const r = Math.round(t < 0.5 ? 210 - t * 140 : 140 - (t - 0.5) * 240);
    const g = Math.round(t < 0.5 ? 102 - t * 90 : 57 - (t - 0.5) * 76);
    const b = Math.round(t < 0.5 ? 58 + t * 120 : 118 - (t - 0.5) * 126);
    // Brighter dusk ambient for crisp city visibility
    const alpha = 0.08 + t * 0.36;
    const lampIntensity = clamp((t - 0.05) / 0.85, 0, 1);
    return {
      phase: 'dusk',
      phaseLabel: 'Zmierzch',
      ambientR: clamp(r, 12, 220),
      ambientG: clamp(g, 18, 130),
      ambientB: clamp(b, 46, 148),
      ambientAlpha: alpha,
      lampIntensity,
      headlightsOn: t > 0.2,
      isNight: false,
      stealthBonus: 0.35 + t * 0.45,
      stealthLabel: 'Zmierzch · Umiarkowana osłona',
    };
  }

  // Dawn: 04:30 (270) -> 06:00 (360)
  if (m >= 270 && m < 360) {
    const t = (m - 270) / 90;
    const inv = 1 - t;
    const r = Math.round(t < 0.5 ? 14 + t * 236 : 132 + (t - 0.5) * 160);
    const g = Math.round(t < 0.5 ? 22 + t * 80 : 62 + (t - 0.5) * 100);
    const b = Math.round(t < 0.5 ? 54 + t * 134 : 120 - (t - 0.5) * 110);
    const alpha = inv * 0.44;
    const lampIntensity = clamp(inv * 1.15 - 0.08, 0, 1);
    return {
      phase: 'dawn',
      phaseLabel: 'Świt',
      ambientR: clamp(r, 12, 225),
      ambientG: clamp(g, 18, 130),
      ambientB: clamp(b, 46, 148),
      ambientAlpha: alpha,
      lampIntensity,
      headlightsOn: inv > 0.25,
      isNight: false,
      stealthBonus: 0.8 - t * 0.6,
      stealthLabel: 'Świt · Zmniejszająca się osłona',
    };
  }

  // Night: 21:00 (1260) -> 04:30 (270) — brightened city skyglow so streets/buildings stay readable
  return {
    phase: 'night',
    phaseLabel: 'Noc',
    ambientR: 12,
    ambientG: 22,
    ambientB: 54,
    ambientAlpha: 0.46,
    lampIntensity: 1,
    headlightsOn: true,
    isNight: true,
    stealthBonus: 1,
    stealthLabel: 'Noc · Ciemność ułatwia włamanie',
  };
}

// ============================================================================
// BUILDING OPENING & CLOSING HOURS (Żabka 06–23, Stacje 24h, Dzień & Restauracje)
// ============================================================================

export interface BuildingOpeningHoursSpec {
  is24h: boolean;
  openMin: number; // minutes from 00:00 (0..1439)
  closeMin: number; // minutes from 00:00 (0..1439); if openMin > closeMin => overnight interval
  label: string; // e.g. '06:00–23:00' or '24h'
  shortLabel: string; // compact e.g. '06–23' or '24h'
}

export const GAS_STATION_OPENING_HOURS: BuildingOpeningHoursSpec = {
  is24h: true,
  openMin: 0,
  closeMin: 1440,
  label: '24h (całodobowa)',
  shortLabel: '24h',
};

function makeHours(openH: number, openM: number, closeH: number, closeM: number): BuildingOpeningHoursSpec {
  const pad = (n: number) => String(n).padStart(2, '0');
  const openMin = openH * 60 + openM;
  const closeMin = closeH * 60 + closeM;
  const label = `${pad(openH)}:${pad(openM)}–${pad(closeH)}:${pad(closeM)}`;
  const shortLabel =
    openM === 0 && closeM === 0
      ? `${pad(openH)}–${pad(closeH)}`
      : `${pad(openH)}:${pad(openM)}–${pad(closeH)}`;
  return { is24h: false, openMin, closeMin, label, shortLabel };
}

const HOURS_24H: BuildingOpeningHoursSpec = {
  is24h: true,
  openMin: 0,
  closeMin: 1440,
  label: '24h',
  shortLabel: '24h',
};

const HOURS_ZABKA = makeHours(6, 0, 23, 0);
const HOURS_VILLAGE_SHOP = makeHours(7, 0, 21, 0);
const HOURS_RESTAURANT_LATE = makeHours(12, 0, 1, 0);
const HOURS_RESTAURANT_PIZZA = makeHours(11, 0, 23, 30);
const HOURS_RESTAURANT_TAVERN_LATE = makeHours(10, 0, 23, 0);
const HOURS_RESTAURANT_CAFE = makeHours(7, 30, 22, 0);
const HOURS_RESTAURANT_BISTRO = makeHours(8, 0, 21, 0);
const HOURS_RESTAURANT_STD = makeHours(10, 0, 22, 0);
const HOURS_CLUB = makeHours(20, 0, 5, 0);
const HOURS_BANK = makeHours(8, 0, 17, 0);
const HOURS_OFFICE = makeHours(8, 0, 16, 30);
const HOURS_CLINIC = makeHours(8, 0, 18, 0);
const HOURS_PHARMACY_DAY = makeHours(8, 0, 20, 0);
const HOURS_SCHOOL = makeHours(7, 30, 16, 30);
const HOURS_INPOST = makeHours(7, 0, 21, 0);
const HOURS_MALL = makeHours(9, 0, 21, 0);
const HOURS_SHOP = makeHours(9, 0, 20, 0);
const HOURS_WORKSHOP = makeHours(8, 0, 18, 0);
const HOURS_DEALER = makeHours(9, 0, 19, 0);

export function getBuildingOpeningHours(
  bld: Pick<EnterableBuildingSpec, 'id' | 'theme' | 'name'>
): BuildingOpeningHoursSpec {
  const id = bld.id;
  const lowerName = bld.name.toLowerCase();

  // Explicit Żabka convenience stores: strictly 06:00–23:00
  if (id === 'zabka' || id.startsWith('zabka_') || id === 'east_city_zabka' || lowerName.includes('żabka')) {
    return HOURS_ZABKA;
  }

  // Village grocery shops
  if (
    id === 'village_shop' ||
    id === 'village_brzozowka_shop' ||
    id === 'village_sloneczna_shop' ||
    id === 'zlotopolice_shop' ||
    id === 'sosnowa_shop'
  ) {
    return HOURS_VILLAGE_SHOP;
  }

  // Always-open 24h emergency, hospitality, transport, fitness & casino venues
  if (
    bld.theme === 'hospital' ||
    bld.theme === 'police' ||
    bld.theme === 'hotel' ||
    bld.theme === 'shelter' ||
    bld.theme === 'gym' ||
    bld.theme === 'casino' ||
    bld.theme === 'prison' ||
    bld.theme === 'railway_station'
  ) {
    return HOURS_24H;
  }

  // Pharmacies: 24h if labeled 24h, otherwise daytime 08:00–20:00
  if (bld.theme === 'pharmacy') {
    return lowerName.includes('24h') ? HOURS_24H : HOURS_PHARMACY_DAY;
  }

  // Nightclubs
  if (bld.theme === 'club') {
    return HOURS_CLUB;
  }

  // Restaurants, cafes & inns (some open later into the night!)
  if (bld.theme === 'restaurant') {
    if (id === 'restaurant_vip' || id === 'east_city_restaurant') return HOURS_RESTAURANT_LATE;
    if (id === 'restaurant_pizzeria') return HOURS_RESTAURANT_PIZZA;
    if (id === 'village_sloneczna_inn' || id === 'coastal_fish_tavern' || id === 'zakopane_inn') {
      return HOURS_RESTAURANT_TAVERN_LATE;
    }
    if (id === 'cafe_bulwar') return HOURS_RESTAURANT_CAFE;
    if (id === 'restaurant_bistro') return HOURS_RESTAURANT_BISTRO;
    return HOURS_RESTAURANT_STD;
  }

  // Standard daytime venues
  if (bld.theme === 'bank') return HOURS_BANK;
  if (bld.theme === 'shop_office' || bld.theme === 'mops' || bld.theme === 'mord') return HOURS_OFFICE;
  if (bld.theme === 'clinic') return HOURS_CLINIC;
  if (bld.theme === 'school') return HOURS_SCHOOL;
  if (bld.theme === 'inpost') return HOURS_INPOST;
  if (id === 'east_city_mall') return HOURS_MALL;
  if (id.startsWith('workshop_')) return HOURS_WORKSHOP;
  if (bld.theme === 'dealership' || bld.theme === 'moto_center') return HOURS_DEALER;
  if (
    bld.theme === 'shop_clothes' ||
    bld.theme === 'shop_tech' ||
    bld.theme === 'shop_luxury'
  ) {
    return HOURS_SHOP;
  }

  return HOURS_SHOP;
}

export function formatClockHHMM(totalMinutes: number): string {
  const m = ((Math.floor(totalMinutes) % 1440) + 1440) % 1440;
  const hh = String(Math.floor(m / 60)).padStart(2, '0');
  const mm = String(m % 60).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function isBuildingOpenAtMinute(
  bld: Pick<EnterableBuildingSpec, 'id' | 'theme' | 'name'>,
  currentTimeMinutes: number
): boolean {
  const spec = getBuildingOpeningHours(bld);
  if (spec.is24h) return true;
  const m = ((currentTimeMinutes % 1440) + 1440) % 1440;
  if (spec.openMin < spec.closeMin) {
    return m >= spec.openMin && m < spec.closeMin;
  }
  // Overnight interval (e.g. 20:00–05:00 or 12:00–01:00)
  return m >= spec.openMin || m < spec.closeMin;
}

export function getBuildingOpenStatus(
  bld: Pick<EnterableBuildingSpec, 'id' | 'theme' | 'name'>,
  currentTimeMinutes: number
): {
  isOpen: boolean;
  hours: BuildingOpeningHoursSpec;
  badgeText: string;
  closedHint: string;
} {
  const hours = getBuildingOpeningHours(bld);
  const isOpen = isBuildingOpenAtMinute(bld, currentTimeMinutes);
  const openAt = formatClockHHMM(hours.openMin);
  return {
    isOpen,
    hours,
    badgeText: hours.is24h
      ? '24h'
      : isOpen
        ? `OTW. ${hours.shortLabel}`
        : `ZAMK. · ${openAt}`,
    closedHint: `otw. ${openAt} (${hours.label})`,
  };
}

// ============================================================================
// RANDOM PARKED CARS & TRAFFIC GENERATORS
// ============================================================================

const CAR_PALETTE: Record<LiveCarClass, string[]> = {
  compact: ['#dc2626', '#2563eb', '#eab308', '#e2e8f0', '#16a34a', '#94a3b8'],
  sedan: ['#1e293b', '#475569', '#1d4ed8', '#cbd5e1', '#7f1d1d', '#0f766e'],
  suv: ['#0f172a', '#334155', '#f8fafc', '#1e3a5f', '#4b5563', '#14532d'],
  sport: ['#ef4444', '#f59e0b', '#0284c7', '#111827', '#e11d48', '#10b981'],
};

function pickRandom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function classifyUsedCar(spec: UsedCarModelDef): LiveCarClass {
  if (spec.bodyType === 'suv' || spec.bodyType === 'boxy_suv') return 'suv';
  if (spec.bodyType === 'coupe' || spec.bodyType === 'supercar' || spec.maxPrice >= 110000) return 'sport';
  if (spec.bodyType === 'sedan' || spec.maxPrice >= 26000) return 'sedan';
  return 'compact';
}

const CLASS_META: Record<
  LiveCarClass,
  {
    label: string;
    difficulty: LiveCarDifficulty;
    w: number;
    h: number;
    lootRange: [number, number];
    fineRange: [number, number];
    lockpickChance: number;
  }
> = {
  compact: {
    label: 'Miejski kompakt',
    difficulty: 'Łatwy',
    w: 36,
    h: 68,
    lootRange: [150, 620],
    fineRange: [350, 650],
    lockpickChance: 0.72,
  },
  sedan: {
    label: 'Sedan',
    difficulty: 'Średni',
    w: 38,
    h: 76,
    lootRange: [420, 1350],
    fineRange: [650, 1150],
    lockpickChance: 0.55,
  },
  suv: {
    label: 'SUV',
    difficulty: 'Średni',
    w: 42,
    h: 80,
    lootRange: [750, 2100],
    fineRange: [950, 1650],
    lockpickChance: 0.35,
  },
  sport: {
    label: 'Sportowe / Luksusowe',
    difficulty: 'Trudny',
    w: 40,
    h: 78,
    lootRange: [1400, 3500],
    fineRange: [1450, 2400],
    lockpickChance: 0.3,
  },
};

const CASINO_VIP_EXOTIC_FLEET: Array<{
  brand: string;
  modelId: string;
  modelName: string;
  bodyType: CarBodyType;
  hp: number;
  baseValue: number;
  paintHex: string;
}> = [
  {
    brand: 'Bugatti',
    modelId: 'vip_bugatti_chiron',
    modelName: 'Chiron Super Sport',
    bodyType: 'supercar',
    hp: 1600,
    baseValue: 4950000,
    paintHex: '#1d4ed8',
  },
  {
    brand: 'Lamborghini',
    modelId: 'vip_lambo_revuelto',
    modelName: 'Revuelto V12 Hybrid',
    bodyType: 'supercar',
    hp: 1015,
    baseValue: 2850000,
    paintHex: '#f59e0b',
  },
  {
    brand: 'Ferrari',
    modelId: 'vip_ferrari_sf90',
    modelName: 'SF90 Stradale Assetto',
    bodyType: 'supercar',
    hp: 1000,
    baseValue: 2520000,
    paintHex: '#dc2626',
  },
  {
    brand: 'Rolls-Royce',
    modelId: 'vip_rr_spectre',
    modelName: 'Spectre Black Badge',
    bodyType: 'sedan',
    hp: 585,
    baseValue: 2280000,
    paintHex: '#111827',
  },
  {
    brand: 'McLaren',
    modelId: 'vip_mclaren_765lt',
    modelName: '765LT Spider',
    bodyType: 'supercar',
    hp: 765,
    baseValue: 1980000,
    paintHex: '#ea580c',
  },
  {
    brand: 'Mercedes-AMG',
    modelId: 'vip_amg_gt_black',
    modelName: 'GT Black Series',
    bodyType: 'supercar',
    hp: 730,
    baseValue: 1840000,
    paintHex: '#0f172a',
  },
  {
    brand: 'Aston Martin',
    modelId: 'vip_aston_dbs770',
    modelName: 'DBS 770 Ultimate',
    bodyType: 'coupe',
    hp: 770,
    baseValue: 1740000,
    paintHex: '#065f46',
  },
  {
    brand: 'Porsche',
    modelId: 'vip_porsche_gt3rs',
    modelName: '911 GT3 RS Weissach',
    bodyType: 'supercar',
    hp: 525,
    baseValue: 1520000,
    paintHex: '#e2e8f0',
  },
  {
    brand: 'Bentley',
    modelId: 'vip_bentley_gt',
    modelName: 'Continental GT Mulliner',
    bodyType: 'coupe',
    hp: 659,
    baseValue: 1420000,
    paintHex: '#581c87',
  },
  {
    brand: 'Lamborghini',
    modelId: 'vip_lambo_urus',
    modelName: 'Urus Performante',
    bodyType: 'suv',
    hp: 666,
    baseValue: 1340000,
    paintHex: '#eab308',
  },
];

function createCasinoVipNightCar(spotIndex: number, currentDate: string): LiveParkedCar {
  const spot = PARKING_SPOTS[spotIndex] ?? PARKING_SPOTS[16];
  const currentYear = Number((currentDate || '2026-09-01').slice(0, 4)) || 2026;
  const exotic = pickRandom(CASINO_VIP_EXOTIC_FLEET);
  const marketValue = Math.round((exotic.baseValue * (0.94 + Math.random() * 0.12)) / 1000) * 1000;
  const carClass: LiveCarClass = exotic.bodyType === 'suv' ? 'suv' : 'sport';
  const isHoriz = Boolean(spot.horizontal);
  const w = isHoriz ? 78 : 40;
  const h = isHoriz ? 40 : 78;
  const fencePayout = Math.round((marketValue * (0.32 + Math.random() * 0.08)) / 500) * 500;
  const lootAmount = Math.round((6500 + Math.random() * 11500) / 100) * 100;
  const fineAmount = Math.round((22000 + Math.random() * 24000) / 500) * 500;

  return {
    id: `casino_vip_${spotIndex}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    spotIndex,
    x: spot.x,
    y: spot.y,
    w,
    h,
    facingAngle: isHoriz ? 0 : Math.PI / 2,
    carClass,
    classLabel: 'HIPERAUTO VIP · KASYNO ROYAL (12 KAMER CCTV)',
    difficulty: 'Trudny',
    minigameType: Math.random() < 0.5 ? 'lockpick' : 'pry_noise',
    brand: exotic.brand,
    modelId: exotic.modelId,
    modelName: exotic.modelName,
    carLabel: `${exotic.brand} ${exotic.modelName}`,
    bodyType: exotic.bodyType,
    paintHex: exotic.paintHex,
    year: Math.max(2023, currentYear - Math.floor(Math.random() * 2)),
    hp: exotic.hp,
    marketValue,
    lootAmount,
    fencePayout,
    fineAmount,
    looted: false,
    alarmUntilMs: 0,
    isCasinoVipCar: true,
    cameraCount: 12,
    detectionRiskBonus: 2.5,
  };
}

function createParkedCarForSpot(spotIndex: number, currentDate: string): LiveParkedCar {
  const spot = PARKING_SPOTS[spotIndex] ?? PARKING_SPOTS[0];
  const currentYear = Number((currentDate || '2026-09-01').slice(0, 4)) || 2026;

  // VIP Downtown parking bay (spots 5..10) has a much higher chance of luxury/sport showroom cars
  const isVipSpot = spotIndex >= 5 && spotIndex <= 10;
  const luxuryChance = isVipSpot ? 0.62 : 0.22;
  const useShowroomLuxury = Math.random() < luxuryChance && SHOWROOM_MODELS.length > 0;

  let carClass: LiveCarClass;
  let brand: string;
  let modelId: string;
  let modelName: string;
  let bodyType: CarBodyType;
  let photoUrl: string | undefined;
  let year: number;
  let hp: number;
  let marketValue: number;

  if (useShowroomLuxury) {
    const model = pickRandom(SHOWROOM_MODELS);
    brand = model.brand;
    modelId = model.id;
    modelName = model.model;
    bodyType = model.bodyType;
    year = Math.max(2020, currentYear - Math.floor(Math.random() * 4));
    hp = model.baseHp || 260;
    marketValue = Math.round(model.basePrice * (0.72 + Math.random() * 0.2));
    carClass =
      bodyType === 'suv' || bodyType === 'boxy_suv'
        ? 'suv'
        : bodyType === 'coupe' || bodyType === 'supercar' || model.basePrice >= 260000
          ? 'sport'
          : 'sedan';
  } else {
    const spec = pickRandom(USED_CAR_MODELS);
    brand = spec.brand;
    modelId = spec.id;
    modelName = spec.modelName;
    bodyType = spec.bodyType;
    photoUrl = spec.photoUrl;
    year =
      spec.yearFrom +
      Math.floor(Math.random() * Math.max(1, Math.min(spec.yearTo, currentYear) - spec.yearFrom + 1));
    hp = spec.engines[0]?.hp || 110;
    marketValue = Math.round(spec.minPrice + Math.random() * (spec.maxPrice - spec.minPrice));
    carClass = classifyUsedCar(spec);
  }

  const meta = CLASS_META[carClass];
  const difficulty: LiveCarDifficulty =
    carClass === 'suv' && marketValue >= 95000 ? 'Trudny' : meta.difficulty;

  const [lootMin, lootMax] = meta.lootRange;
  const lootAmount = Math.round((lootMin + Math.random() * (lootMax - lootMin)) / 10) * 10;
  const [fineMin, fineMax] = meta.fineRange;
  const fineAmount = Math.round((fineMin + Math.random() * (fineMax - fineMin)) / 50) * 50;
  const fenceShare = 0.27 + Math.random() * 0.08;
  const fencePayout = Math.max(450, Math.round((marketValue * fenceShare) / 50) * 50);

  const minigameType: BreakInMinigameType =
    Math.random() < meta.lockpickChance ? 'lockpick' : 'pry_noise';

  return {
    id: `parked_${spotIndex}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    spotIndex,
    x: spot.x,
    y: spot.y,
    w: meta.w,
    h: meta.h,
    facingAngle: Math.PI / 2,
    carClass,
    classLabel: meta.label,
    difficulty,
    minigameType,
    brand,
    modelId,
    modelName,
    carLabel: `${brand} ${modelName}`,
    bodyType,
    paintHex: pickRandom(CAR_PALETTE[carClass]),
    photoUrl,
    year,
    hp,
    marketValue,
    lootAmount,
    fencePayout,
    fineAmount,
    looted: false,
    alarmUntilMs: 0,
  };
}

export function syncCasinoNightVipCars(
  existing: LiveParkedCar[],
  currentDate: string,
  currentTimeMinutes: number,
  lockedCarId?: string | null
): LiveParkedCar[] {
  const isVipNight = isCasinoNightVipWindow(currentTimeMinutes);

  if (!isVipNight) {
    // Despawn Casino VIP cars outside 00:00–03:00 unless currently mid-break-in
    return existing.filter(
      (c) => !CASINO_VIP_SPOT_INDICES.has(c.spotIndex) || c.id === lockedCarId
    );
  }

  // Inside 00:00–03:00: ensure 6..7 ultra-expensive supercars are parked at Casino Royal VIP bays!
  const currentCasinoCars = existing.filter((c) => CASINO_VIP_SPOT_INDICES.has(c.spotIndex));
  if (currentCasinoCars.length >= 5) {
    return existing;
  }

  const usedVipSpots = new Set(currentCasinoCars.map((c) => c.spotIndex));
  const freeVipSpots = Array.from(CASINO_VIP_SPOT_INDICES)
    .filter((idx) => !usedVipSpots.has(idx))
    .sort(() => Math.random() - 0.5);

  const next = [...existing];
  const targetVipCount = 6 + (Math.random() < 0.5 ? 1 : 0); // 6–7 exotic supercars across Valet + Lot #4
  while (
    next.filter((c) => CASINO_VIP_SPOT_INDICES.has(c.spotIndex)).length < targetVipCount &&
    freeVipSpots.length > 0
  ) {
    const spotIdx = freeVipSpots.pop()!;
    next.push(createCasinoVipNightCar(spotIdx, currentDate));
  }
  return next;
}

export function generateLiveParkedCars(
  currentDate: string,
  currentTimeMinutes = 720
): LiveParkedCar[] {
  const regularIndices = Array.from({ length: PARKING_SPOTS.length }, (_, i) => i).filter(
    (i) => !CASINO_VIP_SPOT_INDICES.has(i)
  );
  const targetCount = 18 + Math.floor(Math.random() * 6); // 18..23 regular parked cars across city, shops, villages & Nowe Miasto
  const indices = regularIndices.sort(() => Math.random() - 0.5).slice(0, targetCount);
  const baseCars = indices.map((spotIdx) => createParkedCarForSpot(spotIdx, currentDate));
  return syncCasinoNightVipCars(baseCars, currentDate, currentTimeMinutes, null);
}

export function rotateLiveParkedCars(
  existing: LiveParkedCar[],
  currentDate: string,
  nowMs: number,
  lockedCarId?: string | null,
  currentTimeMinutes = 720
): LiveParkedCar[] {
  const kept: LiveParkedCar[] = [];
  const usedSpots = new Set<number>();
  const isVipNight = isCasinoNightVipWindow(currentTimeMinutes);

  for (const car of existing) {
    if (car.isCarMeetCar) {
      kept.push(car);
      continue;
    }
    const isCasinoSpot = CASINO_VIP_SPOT_INDICES.has(car.spotIndex);
    if (isCasinoSpot && !isVipNight && car.id !== lockedCarId) {
      continue;
    }
    const mustKeep = car.id === lockedCarId || car.alarmUntilMs > nowMs;
    if (mustKeep || (!car.looted && Math.random() < (isCasinoSpot ? 0.72 : 0.55))) {
      kept.push(car);
      usedSpots.add(car.spotIndex);
    }
  }

  const regularIndices = Array.from({ length: PARKING_SPOTS.length }, (_, i) => i).filter(
    (i) => !CASINO_VIP_SPOT_INDICES.has(i) && !usedSpots.has(i)
  );
  const freeRegular = regularIndices.sort(() => Math.random() - 0.5);
  const desiredRegular = 18 + Math.floor(Math.random() * 6);

  while (
    kept.filter((c) => !CASINO_VIP_SPOT_INDICES.has(c.spotIndex)).length < desiredRegular &&
    freeRegular.length > 0
  ) {
    const nextSpot = freeRegular.pop()!;
    kept.push(createParkedCarForSpot(nextSpot, currentDate));
    usedSpots.add(nextSpot);
  }

  return syncCasinoNightVipCars(kept, currentDate, currentTimeMinutes, lockedCarId);
}

export interface ShopStandingCarSpot {
  id: string;
  x: number;
  y: number;
  angle: number;
  buildingName: string;
  defaultKind: 'idling_unattended' | 'occupied_waiting';
}

export const SHOP_STANDING_CAR_SPOTS: ShopStandingCarSpot[] = [
  // Miasto Centrum — Aleja Główna (Sklepy, Żabka, Militaria, ORLEN, mBank, Szpital)
  { id: 'shop_stand_zabka_centrum', x: MC_DX + 1588, y: MC_DY + 332, angle: 0, buildingName: 'Żabka Centrum', defaultKind: 'idling_unattended' },
  { id: 'shop_stand_modalab', x: MC_DX + 1294, y: MC_DY + 332, angle: 0, buildingName: 'ModaLab / VeloLab', defaultKind: 'occupied_waiting' },
  { id: 'shop_stand_gsm_mil', x: MC_DX + 1840, y: MC_DY + 332, angle: 0, buildingName: 'Elektro GSM & Militaria 24', defaultKind: 'idling_unattended' },
  { id: 'shop_stand_orlen', x: MC_DX + 2195, y: MC_DY + 318, angle: 0, buildingName: 'Stacja Paliw ORLEN', defaultKind: 'idling_unattended' },
  { id: 'shop_stand_chronolux', x: MC_DX + 2475, y: MC_DY + 332, angle: 0, buildingName: 'Chrono Lux / Atelier', defaultKind: 'occupied_waiting' },
  { id: 'shop_stand_mbank', x: MC_DX + 2815, y: MC_DY + 332, angle: 0, buildingName: 'mBank & Bankomat', defaultKind: 'idling_unattended' },
  { id: 'shop_stand_nbp', x: MC_DX + 4445, y: MC_DY + 332, angle: 0, buildingName: 'NBP Bank', defaultKind: 'occupied_waiting' },
  { id: 'shop_stand_hospital', x: MC_DX + 4745, y: MC_DY + 328, angle: -Math.PI / 2, buildingName: 'Szpital SOR', defaultKind: 'occupied_waiting' },
  { id: 'shop_stand_pharmacy', x: MC_DX + 5462, y: MC_DY + 332, angle: 0, buildingName: 'Apteka 24h', defaultKind: 'idling_unattended' },
  { id: 'shop_stand_megagym', x: MC_DX + 5876, y: MC_DY + 328, angle: -Math.PI / 2, buildingName: 'Titan Mega Gym 24/7', defaultKind: 'idling_unattended' },
  // Bulwar Południowy & Osiedle
  { id: 'shop_stand_zabka_osiedle', x: MC_DX + 1270, y: MC_DY + 962, angle: -Math.PI / 2, buildingName: 'Żabka Osiedle & Bistro', defaultKind: 'idling_unattended' },
  { id: 'shop_stand_zabka_bulwar', x: MC_DX + 3150, y: MC_DY + 1335, angle: Math.PI / 2, buildingName: 'Żabka Bulwar', defaultKind: 'occupied_waiting' },
  { id: 'shop_stand_cafe_blvd', x: MC_DX + 850, y: MC_DY + 1335, angle: Math.PI / 2, buildingName: 'Cafe Bulwar', defaultKind: 'idling_unattended' },
  { id: 'shop_stand_shelter', x: MC_DX + 5180, y: MC_DY + 1650, angle: 0, buildingName: 'Schronisko / Aleja Parkowa', defaultKind: 'occupied_waiting' },
  // Wieś Lipowa, Brzozówka, Słoneczna
  { id: 'shop_stand_lipowa_gs', x: MC_DX + 9974, y: MC_DY + 644, angle: 0, buildingName: 'Sklep GS Wieś Lipowa', defaultKind: 'idling_unattended' },
  { id: 'shop_stand_lipowa_inn', x: MC_DX + 10580, y: MC_DY + 644, angle: 0, buildingName: 'Karczma Lipowa', defaultKind: 'occupied_waiting' },
  { id: 'shop_stand_brzozowka_gs', x: MC_DX + 13974, y: MC_DY + 644, angle: 0, buildingName: 'Sklep Wieś Brzozówka', defaultKind: 'idling_unattended' },
  { id: 'shop_stand_sloneczna_gs', x: MC_DX + 17164, y: MC_DY + 2306, angle: 0, buildingName: 'Sklep Wieś Słoneczna', defaultKind: 'occupied_waiting' },
  // Nowe Miasto „Bursztynowe”
  { id: 'shop_stand_ec_zabka', x: MC_DX + 20914, y: MC_DY + 332, angle: 0, buildingName: 'Żabka Nowe Miasto', defaultKind: 'idling_unattended' },
  { id: 'shop_stand_ec_mall', x: MC_DX + 21770, y: MC_DY + 332, angle: 0, buildingName: 'Galeria Amber Mall', defaultKind: 'occupied_waiting' },
  { id: 'shop_stand_ec_rest', x: MC_DX + 22460, y: MC_DY + 332, angle: 0, buildingName: 'Restauracja Bursztynowa', defaultKind: 'idling_unattended' },
  // Regionalne miasta (Miasto Górskie, Zachodnie, Wschodnie, Północne)
  { id: 'shop_stand_gryfow', x: 18915, y: 37890, angle: 0, buildingName: 'Żabka Miasto Górskie', defaultKind: 'idling_unattended' },
  { id: 'shop_stand_zakopane', x: 56615, y: 37890, angle: 0, buildingName: 'Żabka Tatry Wschód', defaultKind: 'occupied_waiting' },
  { id: 'shop_stand_torun', x: 14545, y: 15130, angle: 0, buildingName: 'Żabka Miasto Zachodnie', defaultKind: 'idling_unattended' },
  { id: 'shop_stand_katowice', x: 54415, y: 15130, angle: 0, buildingName: 'Żabka Miasto Wschodnie', defaultKind: 'occupied_waiting' },
  { id: 'shop_stand_ustka', x: 37355, y: 6035 + NORTH_DY, angle: 0, buildingName: 'Żabka Miasto Północne', defaultKind: 'idling_unattended' },
  { id: 'shop_stand_gdansk', x: 40295, y: 6035 + NORTH_DY, angle: 0, buildingName: 'Żabka Port Północny', defaultKind: 'occupied_waiting' },
];

export function getLiveTrafficCarAngle(car: Pick<LiveTrafficCar, 'customAngle' | 'axis' | 'lane'>): number {
  if (typeof car.customAngle === 'number') return car.customAngle;
  if (car.axis === 'ns') {
    return car.lane === 0 ? -Math.PI / 2 : Math.PI / 2;
  }
  return car.lane === 0 ? Math.PI : 0;
}

export function syncShopStandingCars(params: {
  existingTraffic: LiveTrafficCar[];
  parkedCars: LiveParkedCar[];
  ownCarPos: Vec2 | null;
  playerX: number;
  playerY: number;
  currentTimeMinutes: number;
  stolenSpotCooldowns?: Record<string, number>;
  nowMs: number;
}): LiveTrafficCar[] {
  const {
    existingTraffic,
    parkedCars,
    ownCarPos,
    playerX,
    playerY,
    currentTimeMinutes,
    stolenSpotCooldowns,
    nowMs,
  } = params;

  const existingBySpot = new Set<string>();
  for (const tc of existingTraffic) {
    if (tc.isShopStanding && tc.standingSpotId) {
      existingBySpot.add(tc.standingSpotId);
    }
  }

  const lighting = getDayNightLighting(currentTimeMinutes);
  const spawnRadius = 2600;
  const maxStandingNearPlayer = lighting.isNight ? 1 : 2;

  // Despawn stale distant standing cars so spots re-roll naturally as the player moves around
  const keptTraffic: LiveTrafficCar[] = [];
  for (const tc of existingTraffic) {
    if (
      tc.isShopStanding &&
      !tc.abandonedForPlayer &&
      !tc.forcedRideActive &&
      Math.hypot(tc.x - playerX, tc.y - playerY) > 3200
    ) {
      if (tc.standingSpotId) existingBySpot.delete(tc.standingSpotId);
      continue;
    }
    keptTraffic.push(tc);
  }

  let activeStandingCount = keptTraffic.filter(
    (tc) =>
      tc.isShopStanding &&
      !tc.abandonedForPlayer &&
      Math.hypot(tc.x - playerX, tc.y - playerY) <= spawnRadius
  ).length;

  const added: LiveTrafficCar[] = [];
  const shuffledSpotIndices = SHOP_STANDING_CAR_SPOTS.map((_, idx) => idx).sort(
    () => Math.random() - 0.5
  );

  for (const i of shuffledSpotIndices) {
    if (activeStandingCount >= maxStandingNearPlayer) break;

    const spot = SHOP_STANDING_CAR_SPOTS[i];
    if (existingBySpot.has(spot.id)) continue;
    const cooldownUntil = stolenSpotCooldowns?.[spot.id] ?? 0;
    if (cooldownUntil > nowMs) continue;
    if (Math.hypot(spot.x - playerX, spot.y - playerY) > spawnRadius) continue;

    // Prevent overlapping with LiveParkedCar break-in vehicles, player's own car, or nearby traffic
    let blocked = false;
    if (ownCarPos && Math.hypot(ownCarPos.x - spot.x, ownCarPos.y - spot.y) < 62) {
      blocked = true;
    }
    if (!blocked) {
      for (const pc of parkedCars) {
        if (Math.hypot(pc.x - spot.x, pc.y - spot.y) < 58) {
          blocked = true;
          break;
        }
      }
    }
    if (!blocked) {
      for (const tc of keptTraffic) {
        if (Math.hypot(tc.x - spot.x, tc.y - spot.y) < 58) {
          blocked = true;
          break;
        }
      }
    }
    if (!blocked) {
      for (const ac of added) {
        if (Math.hypot(ac.x - spot.x, ac.y - spot.y) < 58) {
          blocked = true;
          break;
        }
      }
    }
    if (blocked) continue;

    // Much rarer spawn roll; failed spots enter a cooldown so shops aren't always occupied
    const spawnChance = lighting.isNight ? 0.16 : 0.24;
    if (Math.random() > spawnChance) {
      if (stolenSpotCooldowns) {
        stolenSpotCooldowns[spot.id] = nowMs + 75000 + Math.random() * 80000;
      }
      continue;
    }

    const isEven = i % 2 === 0;
    const standingKind: 'idling_unattended' | 'occupied_waiting' =
      spot.defaultKind === 'idling_unattended'
        ? Math.random() < 0.45
          ? 'idling_unattended'
          : 'occupied_waiting'
        : Math.random() < 0.68
          ? 'occupied_waiting'
          : 'idling_unattended';

    const carClass: LiveCarClass = isEven
      ? pickRandom(['compact', 'sedan', 'suv'])
      : pickRandom(['sedan', 'suv', 'sport']);
    const meta = CLASS_META[carClass];
    const paintHex = pickRandom(CAR_PALETTE[carClass]);
    const hasDriver = standingKind === 'occupied_waiting';

    added.push({
      id: `shop_stand_${spot.id}_${Math.floor(nowMs).toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
      roadId: 'main',
      axis: 'ew',
      lane: 1,
      x: spot.x,
      y: spot.y,
      length: meta.h,
      width: meta.w,
      speed: 0,
      maxSpeed: carClass === 'sport' ? 230 : carClass === 'suv' ? 185 : 200,
      paintHex,
      carClass,
      vehicleKind: carClass === 'sport' ? 'sport' : carClass === 'suv' ? 'suv' : 'car',
      braking: false,
      customAngle: spot.angle,
      isShopStanding: true,
      standingKind,
      standingSpotId: spot.id,
      standingBuildingName: spot.buildingName,
      ownerInsideShopName: standingKind === 'idling_unattended' ? spot.buildingName : undefined,
      engineRunning: true,
      hasDriverInside: hasDriver,
      driverGender: hasDriver ? (Math.random() < 0.45 ? 'female' : 'male') : undefined,
    });
    activeStandingCount += 1;
  }

  return added.length > 0
    ? [...keptTraffic, ...added]
    : keptTraffic.length !== existingTraffic.length
      ? keptTraffic
      : existingTraffic;
}

export interface SecludedLocationInfo {
  terrainKind: 'forest' | 'far_village' | 'open_rural' | 'urban';
  terrainLabel: string;
  inForest: boolean;
  farOutsideVillageHouses: boolean;
  isSecluded: boolean;
  isNight: boolean;
  isDuskOrNight: boolean;
  isLowTraffic: boolean;
  nearestHouseDist: number;
  nearbyTrafficCount: number;
  nearbyPedCount: number;
}

const ALL_HOUSE_AND_BUILDING_RECTS: Rect[] = [
  ...Object.values(VILLAGE_STRUCTURES),
  ...Object.values(VILLAGE2_STRUCTURES),
  ...Object.values(VILLAGE3_STRUCTURES),
  GRYFOW_COTTAGE_PROP_RECT,
  MOUNTAIN_WEST_CHALET_RECT,
  PODGORZYN_V2_COTTAGE_1_RECT,
  PODGORZYN_V2_INN_RECT,
  PODGORZYN_V2_COTTAGE_2_RECT,
  PODGORZYN_FARMHOUSE_RECT,
  ZAKOPANE_CHALET_PROP_RECT,
  MOUNTAIN_EAST_CHALET_RECT,
  ZLOTOPOLICE_SHOP_RECT,
  ZLOTOPOLICE_FARM_PROP_RECT,
  ZLOTOPOLICE_ISOLATED_COTTAGE_RECT,
  SOSNOWA_SHOP_RECT,
  SOSNOWA_COTTAGE_PROP_RECT,
  SOSNOWA_ISOLATED_CABIN_RECT,
  USTKA_VILLA_PROP_RECT,
  HEL_HOUSE_PROP_RECT,
];

function distToRect(x: number, y: number, r: Rect): number {
  const dx = x < r.x ? r.x - x : x > r.x + r.w ? x - (r.x + r.w) : 0;
  const dy = y < r.y ? r.y - y : y > r.y + r.h ? y - (r.y + r.h) : 0;
  return Math.hypot(dx, dy);
}

export function evaluateSecludedLocation(params: {
  x: number;
  y: number;
  currentTimeMinutes: number;
  trafficCars: ReadonlyArray<Pick<LiveTrafficCar, 'id' | 'x' | 'y' | 'isShopStanding'>>;
  pedestrians: ReadonlyArray<Pick<LivePedestrianNpc, 'x' | 'y'>>;
  excludeCarId?: string | null;
}): SecludedLocationInfo {
  const { x, y, currentTimeMinutes, trafficCars, pedestrians, excludeCarId } = params;
  const lighting = getDayNightLighting(currentTimeMinutes);
  const density = getTrafficDensityForTime(currentTimeMinutes, x, y);

  let nearestHouseDist = Infinity;
  for (const r of ALL_HOUSE_AND_BUILDING_RECTS) {
    const d = distToRect(x, y, r);
    if (d < nearestHouseDist) nearestHouseDist = d;
  }
  for (const b of ENTERABLE_BUILDINGS) {
    const d = distToRect(x, y, b.rect);
    if (d < nearestHouseDist) nearestHouseDist = d;
  }
  for (const rb of CITY_RESIDENTIAL_BUILDINGS) {
    const d = distToRect(x, y, rb.rect);
    if (d < nearestHouseDist) nearestHouseDist = d;
  }
  for (const mb of WORLD_MOCKUP_BUILDINGS) {
    const d = distToRect(x, y, mb.rect);
    if (d < nearestHouseDist) nearestHouseDist = d;
  }

  let inForestRect = false;
  for (const fr of EXTRA_FOREST_RECTS) {
    if (distToRect(x, y, fr) <= 180) {
      inForestRect = true;
      break;
    }
  }
  const nearTrees = TREE_GRID.query(x, y, 240);
  const inForest = inForestRect || (nearTrees.length >= 3 && nearestHouseDist >= 280);

  // Also check if near explicit rural dirt roads far from houses
  const onRuralDirtRoad =
    distToRect(x, y, VILLAGE_DIRT_ROAD_RECT) <= 130 ||
    distToRect(x, y, ZLOTOPOLICE_DIRT_LANE_RECT) <= 130 ||
    distToRect(x, y, ZLOTOPOLICE_DIRT_BRANCH_RECT) <= 130 ||
    distToRect(x, y, SOSNOWA_FOREST_DIRT_RECT) <= 140 ||
    distToRect(x, y, SOSNOWA_FOREST_SPUR_RECT) <= 140 ||
    distToRect(x, y, PODGORZYN_FARM_DIRT_RECT) <= 140;

  const farOutsideVillageHouses = !inForest && (nearestHouseDist >= 430 || (onRuralDirtRoad && nearestHouseDist >= 300));
  const inDenseUrban = nearestHouseDist < 260;

  let nearbyTrafficCount = 0;
  for (const tc of trafficCars) {
    if (tc.id === excludeCarId || tc.isShopStanding) continue;
    if (Math.hypot(tc.x - x, tc.y - y) < 1100) nearbyTrafficCount += 1;
  }
  let nearbyPedCount = 0;
  for (const p of pedestrians) {
    if (Math.hypot(p.x - x, p.y - y) < 480) nearbyPedCount += 1;
  }

  const isNight = lighting.isNight;
  const isDuskOrNight = lighting.isNight || lighting.phase === 'dusk' || lighting.phase === 'dawn';
  const isLowTraffic = density.isNightQuiet || (nearbyTrafficCount <= 2 && nearbyPedCount <= 1);
  const isSecluded = inForest || farOutsideVillageHouses || (!inDenseUrban && isLowTraffic && nearestHouseDist >= 330);

  const terrainKind: SecludedLocationInfo['terrainKind'] = inForest
    ? 'forest'
    : farOutsideVillageHouses
      ? 'far_village'
      : inDenseUrban
        ? 'urban'
        : 'open_rural';

  const terrainLabel =
    terrainKind === 'forest'
      ? '🌲 Głęboki las (z dala od ludzi)'
      : terrainKind === 'far_village'
        ? '🌾 Wieś daleko poza domami'
        : terrainKind === 'open_rural'
          ? '🛤️ Droga poza zabudową'
          : '🏙️ Teren zabudowany (domy i sklepy)';

  return {
    terrainKind,
    terrainLabel,
    inForest,
    farOutsideVillageHouses,
    isSecluded,
    isNight,
    isDuskOrNight,
    isLowTraffic,
    nearestHouseDist: Math.round(nearestHouseDist),
    nearbyTrafficCount,
    nearbyPedCount,
  };
}

export const ACTIVE_TRAFFIC_CORRIDORS: ActiveTrafficCorridor[] = [
  // === TRANS-EUROPEAN MOTORWAY A2 (DE Berlin <-> PL Warszawa) ===
  { roadId: 'a2', axis: 'ew', category: 'motorway', min: WORLD_X_MIN + 200, max: MAIN_REGION_X_MAX - 120, lane0Coords: A2_WB_LANES, lane1Coords: A2_EB_LANES, weight: 3.4, country: 'PL' },

  // === POLAND EXPRESSWAYS (S8, S11, S17, S7 Warszawa, S5) ===
  { roadId: 's8', axis: 'ew', category: 'expressway', min: S8_X_LEFT - 40, max: S8_X_RIGHT + 40, lane0Coords: [S8_WB_LANE_0, S8_WB_LANE_1], lane1Coords: [S8_EB_LANE_0, S8_EB_LANE_1], weight: 2.2, country: 'PL' },
  { roadId: 's11', axis: 'ns', category: 'expressway', min: 5440 + NORTH_DY, max: 40720, lane0Coords: S11_NB_LANES, lane1Coords: S11_SB_LANES, weight: 2.0, country: 'PL' },
  { roadId: 's17', axis: 'ns', category: 'expressway', min: 5440 + NORTH_DY, max: 40720, lane0Coords: S17_NB_LANES, lane1Coords: S17_SB_LANES, weight: 2.0, country: 'PL' },
  { roadId: 's7', axis: 'ns', category: 'expressway', min: S7_Y_TOP - 20, max: S7_Y_BOTTOM + 20, lane0Coords: [S7_NB_LANE_0, S7_NB_LANE_1], lane1Coords: [S7_SB_LANE_0, S7_SB_LANE_1], weight: 1.8, country: 'PL' },
  { roadId: 's5', axis: 'ns', category: 'expressway', min: S5_RECT.y, max: S5_RECT.y + S5_RECT.h, lane0Coords: [S5_NB_LANE_X], lane1Coords: [S5_SB_LANE_X], weight: 1.4, country: 'PL' },

  // === POLAND NATIONAL & PROVINCIAL CORRIDORS (exact live world coords) ===
  { roadId: 'dk11', axis: 'ns', category: 'national_road', min: 5440 + NORTH_DY, max: 40720, lane0Coords: [DK11_CENTER_X + 26], lane1Coords: [DK11_CENTER_X - 26], weight: 1.3, country: 'PL' },
  { roadId: 'dw305', axis: 'ns', category: 'national_road', min: 5440 + NORTH_DY, max: 40720, lane0Coords: [DW305_CENTER_X + 26], lane1Coords: [DW305_CENTER_X - 26], weight: 1.3, country: 'PL' },
  { roadId: 'dk58', axis: 'ns', category: 'national_road', min: 5440 + NORTH_DY, max: 40720, lane0Coords: [DK58_CENTER_X + 26], lane1Coords: [DK58_CENTER_X - 26], weight: 1.3, country: 'PL' },
  { roadId: 'dk92', axis: 'ns', category: 'national_road', min: DK92_RECT.y, max: DK92_RECT.y + DK92_RECT.h, lane0Coords: [DK92_NB_LANE_X], lane1Coords: [DK92_SB_LANE_X], weight: 1.3, country: 'PL' },
  { roadId: 'dk50', axis: 'ns', category: 'national_road', min: DK50_RECT.y, max: DK50_RECT.y + DK50_RECT.h, lane0Coords: [DK50_NB_LANE_X], lane1Coords: [DK50_SB_LANE_X], weight: 1.2, country: 'PL' },
  { roadId: 'dk15_mid', axis: 'ew', category: 'national_road', min: DK15_MIDLAND_RECT.x + 60, max: DK15_MIDLAND_RECT.x + DK15_MIDLAND_RECT.w - 60, lane0Coords: [DK15_WB_Y], lane1Coords: [DK15_EB_Y], weight: 1.5, country: 'PL' },
  { roadId: 'dw400_mid', axis: 'ew', category: 'national_road', min: DW400_SOUTH_MID_RECT.x + 60, max: DW400_SOUTH_MID_RECT.x + DW400_SOUTH_MID_RECT.w - 60, lane0Coords: [DW400_WB_Y], lane1Coords: [DW400_EB_Y], weight: 1.3, country: 'PL' },
  { roadId: 'dw721_foothill', axis: 'ew', category: 'national_road', min: DW721_FOOTHILLS_RECT.x + 60, max: DW721_FOOTHILLS_RECT.x + DW721_FOOTHILLS_RECT.w - 60, lane0Coords: [DW721_WB_Y], lane1Coords: [DW721_EB_Y], weight: 1.4, country: 'PL' },
  { roadId: 'dk28_mtn', axis: 'ew', category: 'national_road', min: DK28_MOUNTAIN_PASS_RECT.x + 60, max: DK28_MOUNTAIN_PASS_RECT.x + DK28_MOUNTAIN_PASS_RECT.w - 60, lane0Coords: [DK28_MOUNTAIN_WB_Y], lane1Coords: [DK28_MOUNTAIN_EB_Y], weight: 1.2, country: 'PL' },
  { roadId: 'coast_dw214_s', axis: 'ew', category: 'regional_city', min: COAST_DW214_RECT.x + 60, max: COAST_DW214_RECT.x + COAST_DW214_RECT.w - 60, lane0Coords: [DW214_COASTAL_WB_Y], lane1Coords: [DW214_COASTAL_EB_Y], weight: 1.5, country: 'PL' },
  { roadId: 'coast_dw214_n', axis: 'ew', category: 'regional_city', min: COAST_PROMENADE_DW216_RECT.x + 60, max: COAST_PROMENADE_DW216_RECT.x + COAST_PROMENADE_DW216_RECT.w - 60, lane0Coords: [DW216_PROMENADE_WB_Y], lane1Coords: [DW216_PROMENADE_EB_Y], weight: 1.3, country: 'PL' },
  { roadId: 'dw544', axis: 'ns', category: 'village_local', min: 8280, max: 12100, lane0Coords: [30588], lane1Coords: [30532], weight: 0.9, country: 'PL' },

  // === WARSZAWA & NOWE MIASTO CORE GRID ===
  { roadId: 'main', axis: 'ew', category: 'metro_city', min: MC_DX + 20, max: S7_X_LEFT - 20, lane0Coords: [LANE_0_Y], lane1Coords: [LANE_1_Y], weight: 2.2, country: 'PL' },
  { roadId: 'south_blvd', axis: 'ew', category: 'metro_city', min: MC_DX + 20, max: S7_X_LEFT - 20, lane0Coords: [SOUTH_LANE_0_Y], lane1Coords: [SOUTH_LANE_1_Y], weight: 1.8, country: 'PL' },
  { roadId: 'far_south', axis: 'ew', category: 'metro_city', min: MC_DX + 20, max: S7_X_LEFT - 20, lane0Coords: [FAR_SOUTH_LANE_0_Y], lane1Coords: [FAR_SOUTH_LANE_1_Y], weight: 1.5, country: 'PL' },
  { roadId: 'industrial_ave', axis: 'ew', category: 'metro_city', min: INDUSTRIAL_AVE_RECT.x + 40, max: INDUSTRIAL_AVE_RECT.x + INDUSTRIAL_AVE_RECT.w - 40, lane0Coords: [2680 + MC_DY - 28], lane1Coords: [2680 + MC_DY + 28], weight: 1.3, country: 'PL' },
  { roadId: 'west_ring', axis: 'ns', category: 'metro_city', min: WEST_RING_RECT.y, max: WEST_RING_RECT.y + WEST_RING_RECT.h, lane0Coords: [WEST_RING_RECT.x + 54], lane1Coords: [WEST_RING_RECT.x + 20], weight: 1.4, country: 'PL' },
  { roadId: 'cross_1', axis: 'ns', category: 'metro_city', min: CROSS_STREET_1_RECT.y, max: CROSS_STREET_1_RECT.y + CROSS_STREET_1_RECT.h, lane0Coords: [CROSS_STREET_1_RECT.x + 72], lane1Coords: [CROSS_STREET_1_RECT.x + 24], weight: 0.55, country: 'PL' },
  { roadId: 'cross_2', axis: 'ns', category: 'metro_city', min: CROSS_STREET_2_RECT.y, max: CROSS_STREET_2_RECT.y + CROSS_STREET_2_RECT.h, lane0Coords: [CROSS_STREET_2_RECT.x + 72], lane1Coords: [CROSS_STREET_2_RECT.x + 24], weight: 0.55, country: 'PL' },
  { roadId: 'cross_3', axis: 'ns', category: 'metro_city', min: CROSS_STREET_3_RECT.y, max: CROSS_STREET_3_RECT.y + CROSS_STREET_3_RECT.h, lane0Coords: [CROSS_STREET_3_RECT.x + 72], lane1Coords: [CROSS_STREET_3_RECT.x + 24], weight: 0.55, country: 'PL' },
  { roadId: 'west_side', axis: 'ns', category: 'metro_city', min: WEST_SIDE_STREET_RECT.y, max: WEST_SIDE_STREET_RECT.y + WEST_SIDE_STREET_RECT.h, lane0Coords: [WEST_SIDE_STREET_RECT.x + 54], lane1Coords: [WEST_SIDE_STREET_RECT.x + 20], weight: 0.35, country: 'PL' },
  { roadId: 'east_side', axis: 'ns', category: 'metro_city', min: EAST_SIDE_STREET_RECT.y, max: EAST_SIDE_STREET_RECT.y + EAST_SIDE_STREET_RECT.h, lane0Coords: [EAST_SIDE_STREET_RECT.x + 52], lane1Coords: [EAST_SIDE_STREET_RECT.x + 20], weight: 0.4, country: 'PL' },
  { roadId: 'ec_main', axis: 'ew', category: 'metro_city', min: EAST_CITY_WEST_X, max: EAST_CITY_EAST_X, lane0Coords: [LANE_0_Y], lane1Coords: [LANE_1_Y], weight: 1.8, country: 'PL' },
  { roadId: 'ec_blvd', axis: 'ew', category: 'metro_city', min: EAST_CITY_WEST_X, max: EAST_CITY_EAST_X, lane0Coords: [SOUTH_LANE_0_Y], lane1Coords: [SOUTH_LANE_1_Y], weight: 1.5, country: 'PL' },
  { roadId: 'ec_south', axis: 'ew', category: 'metro_city', min: EAST_CITY_WEST_X, max: EAST_CITY_EAST_X, lane0Coords: [FAR_SOUTH_LANE_0_Y], lane1Coords: [FAR_SOUTH_LANE_1_Y], weight: 1.3, country: 'PL' },
  { roadId: 'ec_west_ring', axis: 'ns', category: 'metro_city', min: EAST_CITY_WEST_RING_RECT.y, max: EAST_CITY_WEST_RING_RECT.y + EAST_CITY_WEST_RING_RECT.h, lane0Coords: [EAST_CITY_WEST_RING_RECT.x + 72], lane1Coords: [EAST_CITY_WEST_RING_RECT.x + 24], weight: 1.2, country: 'PL' },
  { roadId: 'ec_art1', axis: 'ns', category: 'metro_city', min: EAST_CITY_ARTERIAL_1_RECT.y, max: EAST_CITY_ARTERIAL_1_RECT.y + EAST_CITY_ARTERIAL_1_RECT.h, lane0Coords: [EAST_CITY_ARTERIAL_1_RECT.x + 88], lane1Coords: [EAST_CITY_ARTERIAL_1_RECT.x + 32], weight: 1.1, country: 'PL' },
  { roadId: 'ec_art2', axis: 'ns', category: 'metro_city', min: EAST_CITY_ARTERIAL_2_RECT.y, max: EAST_CITY_ARTERIAL_2_RECT.y + EAST_CITY_ARTERIAL_2_RECT.h, lane0Coords: [EAST_CITY_ARTERIAL_2_RECT.x + 88], lane1Coords: [EAST_CITY_ARTERIAL_2_RECT.x + 32], weight: 1.1, country: 'PL' },
  { roadId: 'ec_art3', axis: 'ns', category: 'metro_city', min: EAST_CITY_ARTERIAL_3_RECT.y, max: EAST_CITY_ARTERIAL_3_RECT.y + EAST_CITY_ARTERIAL_3_RECT.h, lane0Coords: [EAST_CITY_ARTERIAL_3_RECT.x + 88], lane1Coords: [EAST_CITY_ARTERIAL_3_RECT.x + 32], weight: 1.1, country: 'PL' },

  // === POLISH VILLAGES ===
  { roadId: 'village', axis: 'ew', category: 'village_local', min: VILLAGE_STREET_RECT.x, max: VILLAGE_STREET_RECT.x + VILLAGE_STREET_RECT.w, lane0Coords: [VILLAGE_WB_LANE_Y], lane1Coords: [VILLAGE_EB_LANE_Y], weight: 0.9, country: 'PL' },
  { roadId: 'rural_north', axis: 'ew', category: 'village_local', min: RURAL_NORTH_LINK_RECT.x, max: RURAL_NORTH_LINK_RECT.x + RURAL_NORTH_LINK_RECT.w, lane0Coords: [VILLAGE_WB_LANE_Y], lane1Coords: [VILLAGE_EB_LANE_Y], weight: 0.85, country: 'PL' },
  { roadId: 'village2', axis: 'ew', category: 'village_local', min: VILLAGE2_STREET_RECT.x, max: VILLAGE2_STREET_RECT.x + VILLAGE2_STREET_RECT.w, lane0Coords: [VILLAGE2_WB_LANE_Y], lane1Coords: [VILLAGE2_EB_LANE_Y], weight: 0.85, country: 'PL' },
  { roadId: 'village3', axis: 'ew', category: 'village_local', min: VILLAGE3_STREET_RECT.x, max: VILLAGE3_STREET_RECT.x + VILLAGE3_STREET_RECT.w, lane0Coords: [VILLAGE3_WB_LANE_Y], lane1Coords: [VILLAGE3_EB_LANE_Y], weight: 0.85, country: 'PL' },

  // === GERMANY (BERLIN METROPOLIS + LINDENDORF + GRÜNWALD) ===
  { roadId: 'de_karl_marx', axis: 'ew', category: 'metro_city', min: -7200 + DE_DX, max: -600 + DE_DX, lane0Coords: [19432], lane1Coords: [19488], weight: 1.5, country: 'DE' },
  { roadId: 'de_kudamm', axis: 'ew', category: 'metro_city', min: -7200 + DE_DX, max: -600 + DE_DX, lane0Coords: [20732], lane1Coords: [20788], weight: 1.9, country: 'DE' },
  { roadId: 'de_linden', axis: 'ew', category: 'metro_city', min: -7200 + DE_DX, max: -600 + DE_DX, lane0Coords: [23412], lane1Coords: [23468], weight: 1.9, country: 'DE' },
  { roadId: 'de_kreuzberg', axis: 'ew', category: 'metro_city', min: -7200 + DE_DX, max: -600 + DE_DX, lane0Coords: [24732], lane1Coords: [24788], weight: 1.5, country: 'DE' },
  { roadId: 'de_charlottenburg', axis: 'ns', category: 'metro_city', min: 19400, max: 24820, lane0Coords: [-7112 + DE_DX], lane1Coords: [-7168 + DE_DX], weight: 1.2, country: 'DE' },
  { roadId: 'de_friedrich', axis: 'ns', category: 'metro_city', min: 19400, max: 24820, lane0Coords: [-5312 + DE_DX], lane1Coords: [-5368 + DE_DX], weight: 1.3, country: 'DE' },
  { roadId: 'de_alex_ring', axis: 'ns', category: 'metro_city', min: 19400, max: 24820, lane0Coords: [-2232 + DE_DX], lane1Coords: [-2288 + DE_DX], weight: 1.3, country: 'DE' },
  { roadId: 'de_warschauer', axis: 'ns', category: 'metro_city', min: 19400, max: 24820, lane0Coords: [-632 + DE_DX], lane1Coords: [-688 + DE_DX], weight: 1.2, country: 'DE' },
  { roadId: 'de_north_ave', axis: 'ns', category: 'regional_city', min: 16140, max: A2_FULL_Y_TOP - 20, lane0Coords: [-3760 + DE_DX], lane1Coords: [-3840 + DE_DX], weight: 1.3, country: 'DE' },
  { roadId: 'de_south_ave', axis: 'ns', category: 'regional_city', min: A2_FULL_Y_BOTTOM + 20, max: 31940, lane0Coords: [-3760 + DE_DX], lane1Coords: [-3840 + DE_DX], weight: 1.3, country: 'DE' },
  { roadId: 'de_lindendorf', axis: 'ew', category: 'village_local', min: -7700 + DE_DX, max: -3700 + DE_DX, lane0Coords: [16172], lane1Coords: [16228], weight: 0.8, country: 'DE' },
  { roadId: 'de_grunwald', axis: 'ew', category: 'village_local', min: -7300 + DE_DX, max: -3700 + DE_DX, lane0Coords: [28372], lane1Coords: [28428], weight: 0.8, country: 'DE' },

  // === SLOVAKIA (SOUTH OF POLAND: D1/E30 + BRATYSŁAWA METROPOLIS + HORNÁ DOLINA + TATRANSKÁ VES) ===
  { roadId: 'sk_d1', axis: 'ew', category: 'motorway', min: BORDER_ROAD_START_X + 120, max: BORDER_ROAD_END_X - 120, lane0Coords: [SK_D1_Y_TOP + 36, SK_D1_Y_TOP + 84], lane1Coords: [SK_D1_Y_BOTTOM - 84, SK_D1_Y_BOTTOM - 36], weight: 2.6, country: 'SK' },
  { roadId: 'sk_s11_border', axis: 'ns', category: 'expressway', min: 40760, max: SK_D1_Y_TOP - 40, lane0Coords: S11_NB_LANES, lane1Coords: S11_SB_LANES, weight: 1.5, country: 'SK' },
  { roadId: 'sk_s17_border', axis: 'ns', category: 'expressway', min: 40760, max: SK_D1_Y_TOP - 40, lane0Coords: S17_NB_LANES, lane1Coords: S17_SB_LANES, weight: 1.5, country: 'SK' },
  { roadId: 'sk_racianska', axis: 'ew', category: 'metro_city', min: 76600 + SK_DX, max: 83200 + SK_DX, lane0Coords: [19432 + SK_DY], lane1Coords: [19488 + SK_DY], weight: 1.5, country: 'SK' },
  { roadId: 'sk_obchodna', axis: 'ew', category: 'metro_city', min: 76600 + SK_DX, max: 83200 + SK_DX, lane0Coords: [20732 + SK_DY], lane1Coords: [20788 + SK_DY], weight: 1.9, country: 'SK' },
  { roadId: 'sk_dunajske', axis: 'ew', category: 'metro_city', min: 76600 + SK_DX, max: 83200 + SK_DX, lane0Coords: [23412 + SK_DY], lane1Coords: [23468 + SK_DY], weight: 1.9, country: 'SK' },
  { roadId: 'sk_petrzalka', axis: 'ew', category: 'metro_city', min: 76600 + SK_DX, max: 83200 + SK_DX, lane0Coords: [24732 + SK_DY], lane1Coords: [24788 + SK_DY], weight: 1.5, country: 'SK' },
  { roadId: 'sk_devinska', axis: 'ns', category: 'metro_city', min: 19400 + SK_DY, max: 24820 + SK_DY, lane0Coords: [76688 + SK_DX], lane1Coords: [76632 + SK_DX], weight: 1.2, country: 'SK' },
  { roadId: 'sk_stefanikova', axis: 'ns', category: 'metro_city', min: 19400 + SK_DY, max: 24820 + SK_DY, lane0Coords: [78288 + SK_DX], lane1Coords: [78232 + SK_DX], weight: 1.3, country: 'SK' },
  { roadId: 'sk_mlynske', axis: 'ns', category: 'metro_city', min: 19400 + SK_DY, max: 24820 + SK_DY, lane0Coords: [81368 + SK_DX], lane1Coords: [81312 + SK_DX], weight: 1.3, country: 'SK' },
  { roadId: 'sk_ruzinovska', axis: 'ns', category: 'metro_city', min: 19400 + SK_DY, max: 24820 + SK_DY, lane0Coords: [83168 + SK_DX], lane1Coords: [83112 + SK_DX], weight: 1.2, country: 'SK' },
  { roadId: 'sk_north_ave', axis: 'ns', category: 'regional_city', min: 15740 + SK_DY, max: SK_D1_Y_TOP - 20, lane0Coords: [79840 + SK_DX], lane1Coords: [79760 + SK_DX], weight: 1.3, country: 'SK' },
  { roadId: 'sk_south_ave', axis: 'ns', category: 'regional_city', min: SK_D1_Y_BOTTOM + 20, max: 28900 + SK_DY, lane0Coords: [79840 + SK_DX], lane1Coords: [79760 + SK_DX], weight: 1.3, country: 'SK' },
  { roadId: 'sk_horna', axis: 'ew', category: 'village_local', min: 79700 + SK_DX, max: 83500 + SK_DX, lane0Coords: [15772 + SK_DY], lane1Coords: [15828 + SK_DY], weight: 0.8, country: 'SK' },
  { roadId: 'sk_tatranska', axis: 'ew', category: 'village_local', min: 79700 + SK_DX, max: 83300 + SK_DX, lane0Coords: [28772 + SK_DY], lane1Coords: [28828 + SK_DY], weight: 0.8, country: 'SK' },
];

const CORRIDOR_BY_ID = new Map<string, ActiveTrafficCorridor>(
  ACTIVE_TRAFFIC_CORRIDORS.map((c) => [c.roadId, c])
);

export function getTrafficDensityForTime(
  currentTimeMinutes: number,
  playerX?: number,
  playerY?: number
): ComputedTrafficDensity {
  return computeTrafficDensityForLocation(
    ACTIVE_TRAFFIC_CORRIDORS,
    currentTimeMinutes,
    playerX,
    playerY
  );
}

export function getTrafficRoadBounds(roadId: NonNullable<LiveTrafficCar['roadId']>): {
  axis: 'ew' | 'ns';
  min: number;
  max: number;
} {
  const found = CORRIDOR_BY_ID.get(roadId);
  if (found) {
    return { axis: found.axis, min: found.min - 40, max: found.max + 40 };
  }
  switch (roadId) {
    case 's7_north':
      return { axis: 'ns', min: S7_Y_TOP - 20, max: S7_Y_BOTTOM + 20 };
    case 'a1':
    case 'dk47_mtn':
    case 'dw960_mtn':
    case 'mtn_mid':
    case 'coast_conn1':
    case 'coast_ring_e':
      return { axis: 'ns', min: 5420 + NORTH_DY, max: 40740 };
    case 'mtn_pass':
      return { axis: 'ew', min: DK28_MOUNTAIN_PASS_RECT.x, max: DK28_MOUNTAIN_PASS_RECT.x + DK28_MOUNTAIN_PASS_RECT.w };
    case 'gryfow_main':
      return { axis: 'ew', min: DW721_FOOTHILLS_RECT.x, max: DW721_FOOTHILLS_RECT.x + DW721_FOOTHILLS_RECT.w };
    default:
      return { axis: 'ew', min: MC_DX - 12, max: S7_X_LEFT + 40 };
  }
}

export function spawnTrafficCar(
  lane: 0 | 1,
  existing: LiveTrafficCar[],
  requestedRoadId?: LiveTrafficCar['roadId'],
  focusX?: number,
  focusY?: number
): LiveTrafficCar | null {
  let chosenCorridor: ActiveTrafficCorridor | undefined;
  let spawnX = 0;
  let spawnY = 0;

  if (requestedRoadId) {
    chosenCorridor = CORRIDOR_BY_ID.get(requestedRoadId);
  }

  if (!chosenCorridor && typeof focusX === 'number' && typeof focusY === 'number') {
    const nearby = getActiveCorridorsWithinRadius(
      ACTIVE_TRAFFIC_CORRIDORS,
      focusX,
      focusY,
      TRAFFIC_SPAWN_RADIUS_PX
    );
    if (nearby.length === 0) return null;

    // Weight corridors by closeness and road capacity so busy roads right around the player get realistic share
    const weighted: Array<{ c: ActiveTrafficCorridor; w: number }> = nearby.map(({ corridor, distPx }) => {
      const proximityBoost = 1 / (0.35 + distPx / 1800);
      return { c: corridor, w: corridor.weight * proximityBoost };
    });
    const totalW = weighted.reduce((acc, item) => acc + item.w, 0);
    let r = Math.random() * totalW;
    chosenCorridor = weighted[0].c;
    for (const item of weighted) {
      r -= item.w;
      if (r <= 0) {
        chosenCorridor = item.c;
        break;
      }
    }
  }

  if (!chosenCorridor) {
    chosenCorridor = pickRandom(ACTIVE_TRAFFIC_CORRIDORS);
  }

  const roadId = chosenCorridor.roadId as TrafficRoadId;
  const axis = chosenCorridor.axis;

  if (typeof focusX === 'number' && typeof focusY === 'number') {
    const picked = pickSpawnCoordOnCorridorWithinRadius(
      chosenCorridor,
      lane,
      focusX,
      focusY,
      TRAFFIC_SPAWN_RADIUS_PX,
      460
    );
    if (!picked) return null;
    spawnX = picked.x;
    spawnY = picked.y;
  } else {
    const fixedList = lane === 0 ? chosenCorridor.lane0Coords : chosenCorridor.lane1Coords;
    const fixedCoord = fixedList[Math.floor(Math.random() * fixedList.length)];
    const along = chosenCorridor.min + 80 + Math.random() * Math.max(10, chosenCorridor.max - chosenCorridor.min - 160);
    spawnX = axis === 'ew' ? along : fixedCoord;
    spawnY = axis === 'ew' ? fixedCoord : along;
  }

  for (const c of existing) {
    if (
      (c.roadId ?? 'main') === roadId &&
      c.lane === lane &&
      Math.hypot(c.x - spawnX, c.y - spawnY) < 220
    ) {
      return null;
    }
  }
  if (
    typeof focusX === 'number' &&
    typeof focusY === 'number' &&
    Math.hypot(spawnX - focusX, spawnY - focusY) < 420
  ) {
    return null;
  }

  const isHighway = roadId === 'a2' || roadId === 'a1';
  const isExpressway =
    roadId === 's7' ||
    roadId === 's7_north' ||
    roadId === 's8' ||
    roadId === 's5' ||
    roadId === 's11' ||
    roadId === 's17';
  const isIndustrial = roadId === 'industrial_ave';
  const isCountry =
    roadId === 'dk92' ||
    roadId === 'dk50' ||
    roadId === 'dk11' ||
    roadId === 'dk58' ||
    roadId === 'dw305' ||
    roadId === 'dk15_mid' ||
    roadId === 'dw400_mid' ||
    roadId === 'dk28_mtn' ||
    roadId === 'dw721_foothill' ||
    roadId === 'dk47_mtn' ||
    roadId === 'dw960_mtn' ||
    roadId === 'coast_dw214_n' ||
    roadId === 'coast_dw214_s' ||
    roadId === 'gryfow_main' ||
    roadId === 'mtn_pass';

  // Choose realistic vehicle variety (passenger cars, SUVs, sports cars, delivery vans, semi-trucks with trailers, buses, motorcycles, police & municipal vehicles)
  const roll = Math.random();
  let vehicleKind: LiveTrafficVehicleKind = 'car';
  if (isHighway || isExpressway || isIndustrial) {
    if (roll < 0.22) vehicleKind = 'semi_truck';
    else if (roll < 0.36) vehicleKind = 'van';
    else if (roll < 0.43) vehicleKind = 'bus';
    else if (roll < 0.49) vehicleKind = 'motorcycle';
    else if (roll < 0.54) vehicleKind = 'police';
    else if (roll < 0.72) vehicleKind = 'suv';
    else if (roll < 0.84) vehicleKind = 'sport';
    else vehicleKind = 'car';
  } else if (isCountry) {
    if (roll < 0.14) vehicleKind = 'semi_truck';
    else if (roll < 0.28) vehicleKind = 'van';
    else if (roll < 0.35) vehicleKind = 'bus';
    else if (roll < 0.43) vehicleKind = 'motorcycle';
    else if (roll < 0.48) vehicleKind = 'police';
    else if (roll < 0.68) vehicleKind = 'suv';
    else vehicleKind = 'car';
  } else {
    if (roll < 0.06) vehicleKind = 'semi_truck';
    else if (roll < 0.20) vehicleKind = 'van';
    else if (roll < 0.28) vehicleKind = 'bus';
    else if (roll < 0.36) vehicleKind = 'motorcycle';
    else if (roll < 0.42) vehicleKind = 'police';
    else if (roll < 0.47) vehicleKind = 'municipal';
    else if (roll < 0.68) vehicleKind = 'suv';
    else if (roll < 0.80) vehicleKind = 'sport';
    else vehicleKind = 'car';
  }

  const carClass: LiveCarClass =
    vehicleKind === 'sport' || vehicleKind === 'motorcycle'
      ? 'sport'
      : vehicleKind === 'suv' || vehicleKind === 'van' || vehicleKind === 'semi_truck' || vehicleKind === 'bus' || vehicleKind === 'municipal'
        ? 'suv'
        : vehicleKind === 'police'
          ? 'sedan'
          : pickRandom(['compact', 'sedan'] as LiveCarClass[]);

  const policeVariant: PoliceCruiserVariant | undefined =
    vehicleKind === 'police'
      ? pickRandom([
          'crafter',
          'man_tge',
          'passat',
          'crafter',
          'man_tge',
          'passat',
          'classic',
        ] as PoliceCruiserVariant[])
      : undefined;

  const meta = CLASS_META[carClass];
  const length =
    vehicleKind === 'semi_truck'
      ? 148
      : vehicleKind === 'bus'
        ? 126
        : vehicleKind === 'police'
          ? policeVariant === 'man_tge'
            ? 102
            : policeVariant === 'crafter'
              ? 94
              : 84
          : vehicleKind === 'van' || vehicleKind === 'municipal'
            ? 86
            : vehicleKind === 'motorcycle'
              ? 42
              : meta.h;
  const width =
    vehicleKind === 'semi_truck' || vehicleKind === 'bus'
      ? 46
      : vehicleKind === 'police'
        ? policeVariant === 'man_tge' || policeVariant === 'crafter'
          ? 40
          : 36
        : vehicleKind === 'van' || vehicleKind === 'municipal'
          ? 42
          : vehicleKind === 'motorcycle'
            ? 18
            : meta.w;

  const paintHex =
    vehicleKind === 'police'
      ? '#1e3a8a'
      : vehicleKind === 'municipal'
        ? '#ea580c'
        : vehicleKind === 'bus'
          ? pickRandom(['#0284c7', '#16a34a', '#dc2626', '#eab308'])
          : vehicleKind === 'van'
            ? pickRandom(['#f8fafc', '#e2e8f0', '#fbbf24', '#38bdf8', '#ef4444'])
            : vehicleKind === 'semi_truck'
              ? pickRandom(['#1d4ed8', '#b91c1c', '#0f172a', '#047857', '#d97706'])
              : pickRandom(CAR_PALETTE[carClass]);

  const trailerHex =
    vehicleKind === 'semi_truck'
      ? pickRandom(['#f1f5f9', '#cbd5e1', '#1e40af', '#991b1b', '#065f46', '#f59e0b'])
      : undefined;

  let baseSpeed = isHighway
    ? carClass === 'sport'
      ? 435
      : carClass === 'suv'
        ? 365
        : 390
    : isExpressway
      ? carClass === 'sport'
        ? 360
        : 315
      : isCountry
        ? 255
        : carClass === 'sport'
          ? 210
          : carClass === 'suv'
            ? 165
            : 185;

  if (vehicleKind === 'semi_truck') baseSpeed = Math.min(baseSpeed, isHighway ? 275 : 215);
  else if (vehicleKind === 'bus' || vehicleKind === 'municipal') baseSpeed = Math.min(baseSpeed, isHighway ? 290 : 195);
  else if (vehicleKind === 'van') baseSpeed = Math.min(baseSpeed, isHighway ? 340 : 230);
  else if (vehicleKind === 'motorcycle') baseSpeed = Math.round(baseSpeed * 1.12);

  const initialAngle =
    axis === 'ns' ? (lane === 0 ? -Math.PI / 2 : Math.PI / 2) : lane === 0 ? Math.PI : 0;
  const headlightStyle: 'halogen' | 'xenon_led' =
    vehicleKind === 'police' || carClass === 'sport' || carClass === 'suv'
      ? 'xenon_led'
      : vehicleKind === 'car' && Math.random() < 0.38
        ? 'xenon_led'
        : 'halogen';

  return {
    id: `traffic_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    roadId,
    axis,
    lane,
    x: spawnX,
    y: spawnY,
    length,
    width,
    speed: baseSpeed + (Math.random() * 24 - 12),
    maxSpeed: baseSpeed + (Math.random() * 24 - 12),
    paintHex,
    carClass,
    vehicleKind,
    policeVariant,
    trailerHex,
    braking: false,
    hasDriverInside: true,
    driverGender: Math.random() < 0.45 ? 'female' : 'male',
    visualAlpha: 0.04,
    despawning: false,
    visualAngle: initialAngle,
    wheelPhase: Math.random() * Math.PI * 2,
    suspensionPitch: 0,
    blinkerDir: null,
    headlightSeed: Math.random(),
    headlightStyle,
  };
}

/** Seeds an immediate day/night-appropriate batch of traffic cars within 20 km of the player. */
export function seedInitialTrafficNearPlayer(
  playerX: number,
  playerY: number,
  currentTimeMinutes: number,
  existing: LiveTrafficCar[] = [],
  ratioOfTarget = 0.42
): LiveTrafficCar[] {
  const density = getTrafficDensityForTime(currentTimeMinutes, playerX, playerY);
  const desiredCount = Math.min(
    density.maxCars,
    Math.max(density.isNightQuiet ? 2 : 5, Math.round(density.maxCars * ratioOfTarget))
  );
  const result = [...existing];
  let attempts = 0;
  while (result.length < desiredCount && attempts < desiredCount * 4) {
    attempts++;
    const lane: 0 | 1 = attempts % 2 === 0 ? 0 : 1;
    const spawned = spawnTrafficCar(lane, result, undefined, playerX, playerY);
    if (spawned) result.push(spawned);
  }
  return result;
}

// ============================================================================
// RANDOMLY DISTRIBUTED STREET ATMS ACROSS THE MAP
// ============================================================================

export interface LiveAtmKiosk {
  id: string;
  machineId: AtmMachineId;
  name: string;
  feeLabel: string;
  feeRate: number;
  dailyLimit: number;
  locationLabel: string;
  x: number;
  y: number;
  accentHex: string;
}

const BASE_ATM_CANDIDATE_SPOTS: Array<{ x: number; y: number; locationLabel: string }> = [
  { x: 548, y: 318, locationLabel: 'Przy Starym Bloku Mieszkalnym' },
  { x: 1072, y: 318, locationLabel: 'Przy Biurze Nieruchomości' },
  { x: 1538, y: 318, locationLabel: 'Ściana boczna Żabki' },
  { x: 2018, y: 318, locationLabel: 'Przy Stacji ORLEN' },
  { x: 2722, y: 318, locationLabel: 'Oddział mBank 24/7' },
  { x: 3364, y: 318, locationLabel: 'Przy Parku Miejskim i Parkingach VIP' },
  { x: 3912, y: 318, locationLabel: 'Pasaż Skyline Tower' },
  { x: 4555, y: 318, locationLabel: 'Wejście do Szpitala Miejskiego' },
  { x: 4978, y: 318, locationLabel: 'Przy Komendzie Policji' },
  { x: 425, y: 632, locationLabel: 'Aleja Salonów (Audi / Mercedes)' },
  { x: 1582, y: 632, locationLabel: 'Aleja Salonów (VW / Renault)' },
  { x: 2392, y: 696, locationLabel: 'Wejście do Klubu Nocnego VIP' },
  { x: 2892, y: 696, locationLabel: 'Pasaż Kasyna Royal 18+' },
  { x: 4556, y: 696, locationLabel: 'Przy Pizzerii Bella Napoli' },
  { x: 5274, y: 696, locationLabel: 'Przy Restauracji La Perla 5★' },
  { x: 1102, y: 1236, locationLabel: 'Bulwar Południowy (Cafe Bulwar)' },
  { x: 2425, y: 1236, locationLabel: 'Bulwar Południowy (Parking VIP)' },
  { x: 3610, y: 688, locationLabel: 'Promenada w Marinie Jachtowej' },
  { x: 1940, y: 1656, locationLabel: 'Aleja Parkowa (Dzielnica Mieszkalna)' },
  { x: 4558, y: 1656, locationLabel: 'Aleja Willowa (Parking Wschodni)' },
];

const ATM_CANDIDATE_SPOTS: Array<{ x: number; y: number; locationLabel: string }> = [
  ...BASE_ATM_CANDIDATE_SPOTS.map((s) => ({ ...s, x: s.x + MC_DX, y: s.y + MC_DY })),
  { x: 17650, y: 37870, locationLabel: 'Miasto Górskie · Rynek Zdrojowy' },
  { x: 55420, y: 37870, locationLabel: 'Tatry Wschód · Przełęcz DW-721' },
  { x: 15800, y: 15110, locationLabel: 'Miasto Zachodnie · Rynek' },
  { x: 56200, y: 15110, locationLabel: 'Miasto Wschodnie · Centrum' },
  { x: 36800, y: 5460 + NORTH_DY, locationLabel: 'Miasto Północne · Promenada Nadmorska' },
  { x: 40300, y: 6025 + NORTH_DY, locationLabel: 'Miasto Północne · Bulwar Portowy A1' },
];

export function generateRandomMapAtms(count = 14): LiveAtmKiosk[] {
  const shuffled = [...ATM_CANDIDATE_SPOTS].sort(() => Math.random() - 0.5);
  // Always keep the main mBank ATM spot + random others across the map
  const mbankSpot = ATM_CANDIDATE_SPOTS.find((s) => s.locationLabel.includes('mBank'));
  const others = shuffled.filter((s) => s !== mbankSpot);
  const picked = mbankSpot
    ? [mbankSpot, ...others.slice(0, Math.min(count - 1, others.length))]
    : shuffled.slice(0, Math.min(count, shuffled.length));
  const machinePool: AtmMachineId[] = ['bank', 'network', 'express'];

  return picked.map((spot, idx) => {
    const machineId: AtmMachineId =
      spot.locationLabel.includes('mBank')
        ? 'bank'
        : spot.locationLabel.includes('Kasyna') || spot.locationLabel.includes('Klubu')
          ? 'express'
          : machinePool[idx % machinePool.length];
    const spec = ATM_CATALOG.find((a) => a.id === machineId) ?? ATM_CATALOG[0];
    const accentHex =
      machineId === 'bank' ? '#10b981' : machineId === 'network' ? '#38bdf8' : '#f59e0b';
    return {
      id: `map_atm_${idx}_${Math.random().toString(36).slice(2, 6)}`,
      machineId,
      name: spec.name,
      feeLabel: spec.feeLabel,
      feeRate: spec.feeRate,
      dailyLimit: spec.dailyLimit,
      locationLabel: spot.locationLabel,
      x: spot.x,
      y: spot.y,
      accentHex,
    };
  });
}

// ============================================================================
// PUBLIC TRANSIT: CITY BUS STOPS & CIRCULATING MZK LINE 105 BUSES
// ============================================================================

export interface CityBusStop {
  id: string;
  name: string;
  shortName: string;
  district: string;
  lineLabel: string;
  shelterPos: Vec2;
  shelterSide: 'north' | 'south';
  walkPoint: Vec2;
  roadStopPoint: Vec2;
  routeIndex: number;
}

export interface BusRouteWaypoint {
  x: number;
  y: number;
  stopId?: string;
}

export interface LiveCityBus {
  id: string;
  lineNumber: string;
  routeLabel: string;
  x: number;
  y: number;
  angle: number;
  waypointIdx: number;
  speedPxPerSec: number;
  dwellTimerSec: number;
  atStopId: string | null;
  doorsOpen: boolean;
  nextStopId: string;
  nextStopName: string;
  paintHex: string;
  stripeHex: string;
}

export const BUS_CRUISE_SPEED_PX = 215;
export const BUS_STOP_DWELL_SEC = 6.5;

export const BUS_ROUTE_WAYPOINTS: BusRouteWaypoint[] = [
  { x: 180 + MC_DX, y: LANE_1_Y },
  { x: 390 + MC_DX, y: LANE_1_Y + 10, stopId: 'stop_home' },
  { x: 1580 + MC_DX, y: LANE_1_Y + 10, stopId: 'stop_zabka' },
  { x: 2820 + MC_DX, y: LANE_1_Y + 10, stopId: 'stop_park_vip' },
  { x: 4050 + MC_DX, y: LANE_1_Y + 10, stopId: 'stop_marina' },
  { x: 4920 + MC_DX, y: LANE_1_Y + 10, stopId: 'stop_hospital' },
  { x: 5416 + MC_DX, y: LANE_1_Y },
  { x: 5416 + MC_DX, y: FAR_SOUTH_LANE_0_Y },
  { x: 4860 + MC_DX, y: FAR_SOUTH_LANE_0_Y - 10, stopId: 'stop_parkowa_east' },
  { x: 3250 + MC_DX, y: FAR_SOUTH_LANE_0_Y - 10, stopId: 'stop_villas' },
  { x: 1220 + MC_DX, y: FAR_SOUTH_LANE_0_Y - 10, stopId: 'stop_suburbs' },
  { x: 555 + MC_DX, y: FAR_SOUTH_LANE_0_Y },
  { x: 555 + MC_DX, y: SOUTH_LANE_1_Y },
  { x: 1120 + MC_DX, y: SOUTH_LANE_1_Y + 10, stopId: 'stop_old_block' },
  { x: 2340 + MC_DX, y: SOUTH_LANE_1_Y },
  { x: 2340 + MC_DX, y: LANE_0_Y },
  { x: 1120 + MC_DX, y: LANE_0_Y - 10, stopId: 'stop_real_estate' },
  { x: 180 + MC_DX, y: LANE_0_Y },
];

export const CITY_BUS_STOPS: CityBusStop[] = [
  {
    id: 'stop_home',
    name: 'Osiedle Zachód / Mój Dom',
    shortName: 'Osiedle / Dom',
    district: 'Aleja Główna Zachód',
    lineLabel: '105',
    shelterPos: { x: 390 + MC_DX, y: 584 + MC_DY },
    shelterSide: 'south',
    walkPoint: { x: 390 + MC_DX, y: SOUTH_SIDEWALK_Y },
    roadStopPoint: { x: 390 + MC_DX, y: LANE_1_Y + 10 },
    routeIndex: 1,
  },
  {
    id: 'stop_zabka',
    name: 'Centrum Handlowe / Żabka',
    shortName: 'Centrum / Żabka',
    district: 'Aleja Główna',
    lineLabel: '105',
    shelterPos: { x: 1580 + MC_DX, y: 584 + MC_DY },
    shelterSide: 'south',
    walkPoint: { x: 1580 + MC_DX, y: SOUTH_SIDEWALK_Y },
    roadStopPoint: { x: 1580 + MC_DX, y: LANE_1_Y + 10 },
    routeIndex: 2,
  },
  {
    id: 'stop_park_vip',
    name: 'Park Miejski / Kluby & Hotel VIP',
    shortName: 'Park & Kluby VIP',
    district: 'Śródmieście VIP',
    lineLabel: '105',
    shelterPos: { x: 2820 + MC_DX, y: 584 + MC_DY },
    shelterSide: 'south',
    walkPoint: { x: 2820 + MC_DX, y: SOUTH_SIDEWALK_Y },
    roadStopPoint: { x: 2820 + MC_DX, y: LANE_1_Y + 10 },
    routeIndex: 3,
  },
  {
    id: 'stop_marina',
    name: 'Marina Jachtowa & Skyline Tower',
    shortName: 'Marina & Skyline',
    district: 'Dzielnica Nadmorska',
    lineLabel: '105',
    shelterPos: { x: 4050 + MC_DX, y: 584 + MC_DY },
    shelterSide: 'south',
    walkPoint: { x: 4050 + MC_DX, y: SOUTH_SIDEWALK_Y },
    roadStopPoint: { x: 4050 + MC_DX, y: LANE_1_Y + 10 },
    routeIndex: 4,
  },
  {
    id: 'stop_hospital',
    name: 'Szpital Miejski & Komenda Policji',
    shortName: 'Szpital & Policja',
    district: 'Dzielnica Wschodnia',
    lineLabel: '105',
    shelterPos: { x: 4920 + MC_DX, y: 584 + MC_DY },
    shelterSide: 'south',
    walkPoint: { x: 4920 + MC_DX, y: SOUTH_SIDEWALK_Y },
    roadStopPoint: { x: 4920 + MC_DX, y: LANE_1_Y + 10 },
    routeIndex: 5,
  },
  {
    id: 'stop_parkowa_east',
    name: 'Aleja Parkowa Wschód / Bloki',
    shortName: 'Parkowa Wschód',
    district: 'Aleja Parkowa',
    lineLabel: '105',
    shelterPos: { x: 4860 + MC_DX, y: 1658 + MC_DY },
    shelterSide: 'north',
    walkPoint: { x: 4860 + MC_DX, y: FAR_SOUTH_NORTH_WALK_Y },
    roadStopPoint: { x: 4860 + MC_DX, y: FAR_SOUTH_LANE_0_Y - 10 },
    routeIndex: 8,
  },
  {
    id: 'stop_villas',
    name: 'Dzielnica Willowa & Pałac Królewski',
    shortName: 'Wille & Pałac',
    district: 'Wzgórze Willowe',
    lineLabel: '105',
    shelterPos: { x: 3250 + MC_DX, y: 1658 + MC_DY },
    shelterSide: 'north',
    walkPoint: { x: 3250 + MC_DX, y: FAR_SOUTH_NORTH_WALK_Y },
    roadStopPoint: { x: 3250 + MC_DX, y: FAR_SOUTH_LANE_0_Y - 10 },
    routeIndex: 9,
  },
  {
    id: 'stop_suburbs',
    name: 'Osiedle Domów & Szeregówki',
    shortName: 'Osiedle Domów',
    district: 'Przedmieście Południowe',
    lineLabel: '105',
    shelterPos: { x: 1220 + MC_DX, y: 1658 + MC_DY },
    shelterSide: 'north',
    walkPoint: { x: 1220 + MC_DX, y: FAR_SOUTH_NORTH_WALK_Y },
    roadStopPoint: { x: 1220 + MC_DX, y: FAR_SOUTH_LANE_0_Y - 10 },
    routeIndex: 10,
  },
  {
    id: 'stop_old_block',
    name: 'Stare Blokowisko & Cafe Bulwar',
    shortName: 'Stary Blok & Cafe',
    district: 'Bulwar Południowy',
    lineLabel: '105',
    shelterPos: { x: 1120 + MC_DX, y: 1196 + MC_DY },
    shelterSide: 'south',
    walkPoint: { x: 1120 + MC_DX, y: SOUTH_BLVD_SOUTH_WALK_Y },
    roadStopPoint: { x: 1120 + MC_DX, y: SOUTH_LANE_1_Y + 10 },
    routeIndex: 13,
  },
  {
    id: 'stop_real_estate',
    name: 'Biuro Nieruchomości „Domy.pl”',
    shortName: 'Domy.pl / Centrum',
    district: 'Aleja Główna Północ',
    lineLabel: '105',
    shelterPos: { x: 1120 + MC_DX, y: 368 + MC_DY },
    shelterSide: 'north',
    walkPoint: { x: 1120 + MC_DX, y: NORTH_SIDEWALK_Y },
    roadStopPoint: { x: 1120 + MC_DX, y: LANE_0_Y - 10 },
    routeIndex: 16,
  },
];

export function getBusStopById(stopId: string | null | undefined): CityBusStop | null {
  if (!stopId) return null;
  return CITY_BUS_STOPS.find((s) => s.id === stopId) ?? null;
}

export function findNextStopFromWaypoint(waypointIdx: number): CityBusStop {
  const len = BUS_ROUTE_WAYPOINTS.length;
  for (let offset = 0; offset < len; offset++) {
    const idx = (waypointIdx + offset) % len;
    const sid = BUS_ROUTE_WAYPOINTS[idx].stopId;
    if (sid) {
      const found = getBusStopById(sid);
      if (found) return found;
    }
  }
  return CITY_BUS_STOPS[0];
}

export function createInitialCityBuses(): LiveCityBus[] {
  const stopA = findNextStopFromWaypoint(1);
  const stopB = findNextStopFromWaypoint(8);
  return [
    {
      id: 'bus_105_a',
      lineNumber: '105',
      routeLabel: 'MZK 105 · Pętla Miejska',
      x: 240 + MC_DX,
      y: LANE_1_Y + 6,
      angle: 0,
      waypointIdx: 1,
      speedPxPerSec: BUS_CRUISE_SPEED_PX,
      dwellTimerSec: 0,
      atStopId: null,
      doorsOpen: false,
      nextStopId: stopA.id,
      nextStopName: stopA.shortName,
      paintHex: '#facc15',
      stripeHex: '#dc2626',
    },
    {
      id: 'bus_105_b',
      lineNumber: '105',
      routeLabel: 'MZK 105 · Pętla Miejska',
      x: 5250 + MC_DX,
      y: FAR_SOUTH_LANE_0_Y - 6,
      angle: Math.PI,
      waypointIdx: 8,
      speedPxPerSec: BUS_CRUISE_SPEED_PX,
      dwellTimerSec: 0,
      atStopId: null,
      doorsOpen: false,
      nextStopId: stopB.id,
      nextStopName: stopB.shortName,
      paintHex: '#facc15',
      stripeHex: '#2563eb',
    },
  ];
}

export function advanceCityBus(
  bus: LiveCityBus,
  dt: number
): { arrivedStopId: string | null; departedStopId: string | null } {
  if (bus.dwellTimerSec > 0) {
    bus.dwellTimerSec = Math.max(0, bus.dwellTimerSec - dt);
    if (bus.dwellTimerSec <= 0) {
      const departed = bus.atStopId;
      bus.atStopId = null;
      bus.doorsOpen = false;
      bus.waypointIdx = (bus.waypointIdx + 1) % BUS_ROUTE_WAYPOINTS.length;
      const nextStop = findNextStopFromWaypoint(bus.waypointIdx);
      bus.nextStopId = nextStop.id;
      bus.nextStopName = nextStop.shortName;
      return { arrivedStopId: null, departedStopId: departed };
    }
    return { arrivedStopId: null, departedStopId: null };
  }

  const target = BUS_ROUTE_WAYPOINTS[bus.waypointIdx];
  const dx = target.x - bus.x;
  const dy = target.y - bus.y;
  const dist = Math.hypot(dx, dy);
  const step = bus.speedPxPerSec * dt;

  if (dist <= step + 2) {
    bus.x = target.x;
    bus.y = target.y;
    if (target.stopId) {
      bus.atStopId = target.stopId;
      bus.doorsOpen = true;
      bus.dwellTimerSec = BUS_STOP_DWELL_SEC;
      const st = getBusStopById(target.stopId);
      if (st) {
        bus.nextStopId = st.id;
        bus.nextStopName = st.shortName;
      }
      return { arrivedStopId: target.stopId, departedStopId: null };
    }
    bus.waypointIdx = (bus.waypointIdx + 1) % BUS_ROUTE_WAYPOINTS.length;
    const nextStop = findNextStopFromWaypoint(bus.waypointIdx);
    bus.nextStopId = nextStop.id;
    bus.nextStopName = nextStop.shortName;
    return { arrivedStopId: null, departedStopId: null };
  }

  bus.x += (dx / dist) * step;
  bus.y += (dy / dist) * step;
  bus.angle = Math.atan2(dy, dx);
  return { arrivedStopId: null, departedStopId: null };
}

export function estimateBusEtaToStopSec(bus: LiveCityBus, targetStopId: string): number {
  if (bus.atStopId === targetStopId) return 0;
  const len = BUS_ROUTE_WAYPOINTS.length;
  let totalSec = bus.dwellTimerSec;
  let curX = bus.x;
  let curY = bus.y;
  let idx = bus.atStopId ? (bus.waypointIdx + 1) % len : bus.waypointIdx;

  for (let steps = 0; steps < len; steps++) {
    const wp = BUS_ROUTE_WAYPOINTS[idx];
    const dist = Math.hypot(wp.x - curX, wp.y - curY);
    totalSec += dist / bus.speedPxPerSec;
    if (wp.stopId === targetStopId) {
      return Math.max(1, Math.round(totalSec));
    }
    if (wp.stopId) {
      totalSec += BUS_STOP_DWELL_SEC;
    }
    curX = wp.x;
    curY = wp.y;
    idx = (idx + 1) % len;
  }
  return 60;
}

export function warpBusToStop(bus: LiveCityBus, stopId: string): void {
  const stop = getBusStopById(stopId);
  if (!stop) return;
  const prevIdx = (stop.routeIndex - 1 + BUS_ROUTE_WAYPOINTS.length) % BUS_ROUTE_WAYPOINTS.length;
  const prevWp = BUS_ROUTE_WAYPOINTS[prevIdx];
  bus.x = stop.roadStopPoint.x;
  bus.y = stop.roadStopPoint.y;
  bus.angle = Math.atan2(stop.roadStopPoint.y - prevWp.y, stop.roadStopPoint.x - prevWp.x);
  bus.waypointIdx = stop.routeIndex;
  bus.atStopId = stop.id;
  bus.doorsOpen = true;
  bus.dwellTimerSec = 10; // extra boarding time after player waited
  bus.nextStopId = stop.id;
  bus.nextStopName = stop.shortName;
}

// ============================================================================
// LIVING PEDESTRIANS & NIGHTTIME "DZIWNI LUDZIE" (18:30 -> 05:30)
// ============================================================================

const WEIRDO_ARCHETYPES: Array<{
  archetypeId: WeirdoArchetypeId;
  name: string;
  subtitle: string;
  shirtHex: string;
  headHex: string;
  accentHex: string;
  speechLines: string[];
}> = [
  {
    archetypeId: 'shaman',
    name: 'Nocny Szaman w Pelerynie',
    subtitle: 'Dziwny człowiek · Mistyk z zaułka',
    shirtHex: '#581c87',
    headHex: '#d6a87c',
    accentHex: '#c084fc',
    speechLines: [
      '„Słyszysz jak beton oddycha po zmroku?!”',
      '„Szałwia i gwiazdy mówią, że czeka Cię fortuna...”',
      '„Czas to tylko pętla na zegarze, bracie!”',
    ],
  },
  {
    archetypeId: 'sketchy_borrower',
    name: 'Typ spod Ciemnej Gwiazdy',
    subtitle: 'Dziwny człowiek · Nocny kombinator',
    shirtHex: '#1e293b',
    headHex: '#e2b897',
    accentHex: '#f43f5e',
    speechLines: [
      '„Kierowniku złoty, poratuj pięćdziesiątką do jutra!”',
      '„Mam cynk gdzie stoją fury bez alarmu...”',
      '„Nie patrz w kamery, one widzą nasze myśli!”',
    ],
  },
  {
    archetypeId: 'night_collector',
    name: 'Nocny Kolekcjoner z Noktowizorem',
    subtitle: 'Dziwny człowiek · Poszukiwacz skarbów',
    shirtHex: '#064e3b',
    headHex: '#cbb094',
    accentHex: '#34d399',
    speechLines: [
      '„Psst! Znalazłem coś błyszczącego przy Marinie...”',
      '„W nocy na bulwarze gubią portfele i zegarki!”',
      '„Wymienię tajny fant za parę groszy!”',
    ],
  },
  {
    archetypeId: 'mad_gambler',
    name: 'Szalony Hazardzista w Garniturze',
    subtitle: 'Dziwny człowiek · Bywalec Kasyna Royal',
    shirtHex: '#7f1d1d',
    headHex: '#f1c27d',
    accentHex: '#facc15',
    speechLines: [
      '„Rzucamy monetą na chodniku! Podwajasz czy pękasz?!”',
      '„Ruletka w Royalu kręci się w mojej głowie!”',
      '„Orzeł czy reszka o dwie stówy od ręki?!”',
    ],
  },
  {
    archetypeId: 'tinfoil_theorist',
    name: 'Teoretyk w Foliowej Czapce',
    subtitle: 'Dziwny człowiek · Strażnik prawdy',
    shirtHex: '#334155',
    headHex: '#e5c19f',
    accentHex: '#38bdf8',
    speechLines: [
      '„Gołębie po 22:00 lecą na wymianę baterii!”',
      '„Bankomaty patrzą, ale ja znam ich tajny kod!”',
      '„Tylko w nocy widać prawdziwe miasto!”',
    ],
  },
];

const CITIZEN_ARCHETYPES: Array<{
  name: string;
  subtitle: string;
  shirtHex: string;
  speechLines: string[];
}> = [
  {
    name: 'Mieszkaniec Osiedla',
    subtitle: 'Przechodzień',
    shirtHex: '#2563eb',
    speechLines: ['„Piękny dzień na spacer po alei.”', '„Trzeba skoczyć do Żabki po kawę.”'],
  },
  {
    name: 'Turystka z Mariny',
    subtitle: 'Przechodzień',
    shirtHex: '#ec4899',
    speechLines: ['„Te jachty w Marinie robią wrażenie!”', '„Idę do Cafe Bulwar na lody.”'],
  },
  {
    name: 'Biznesmen ze Skyline Tower',
    subtitle: 'Przechodzień',
    shirtHex: '#0f172a',
    speechLines: ['„Giełda dzisiaj mocno rośnie.”', '„Zastanawiam się nad nowym Porsche z salonu.”'],
  },
  {
    name: 'Studentka na Spacerze',
    subtitle: 'Przechodzień',
    shirtHex: '#10b981',
    speechLines: ['„W Parku Miejskim przy fontannie jest super klimat.”', '„Zaraz spotykam się ze znajomymi!”'],
  },
];

const CHILD_ARCHETYPES: Array<{
  name: string;
  subtitle: string;
  shirtHex: string;
  backpackHex: string;
  headHex: string;
  speechLines: string[];
}> = [
  {
    name: 'Kubuś (Uczeń)',
    subtitle: 'Dziecko z plecakiem · W drodze ze szkoły',
    shirtHex: '#f97316',
    backpackHex: '#1d4ed8',
    headHex: '#451a03',
    speechLines: [
      '„Rozglądam się w lewo i w prawo przed przejściem!”',
      '„Dostałem piątkę z matematyki!”',
      '„Idę na lody po lekcjach!”',
    ],
  },
  {
    name: 'Zuzia (Uczennica)',
    subtitle: 'Dziecko · Spacer po chodniku',
    shirtHex: '#f43f5e',
    backpackHex: '#a855f7',
    headHex: '#78350f',
    speechLines: [
      '„Zielone światło dla pieszych! Można bezpiecznie przejść.”',
      '„Zaraz wracam do domu odrobić lekcje!”',
      '„Ale fajne auta jeżdżą po alei!”',
    ],
  },
  {
    name: 'Antoś (Młody Odkrywca)',
    subtitle: 'Dziecko · Spacer po osiedlu',
    shirtHex: '#0ea5e9',
    backpackHex: '#facc15',
    headHex: '#92400e',
    speechLines: [
      '„Nacisnąłem przycisk na przejściu dla pieszych!”',
      '„Idę z tatą do parku na plac zabaw!”',
    ],
  },
  {
    name: 'Maja (Uczennica SP)',
    subtitle: 'Dziecko z tornistrem',
    shirtHex: '#a855f7',
    backpackHex: '#ec4899',
    headHex: '#451a03',
    speechLines: [
      '„Na pasach przy szkole samochody zawsze zwalniają!”',
      '„Dzień dobry! Ładna dzisiaj pogoda!”',
    ],
  },
  {
    name: 'Filip (Uczeń)',
    subtitle: 'Dziecko · Spacer w mieście',
    shirtHex: '#10b981',
    backpackHex: '#ef4444',
    headHex: '#1e293b',
    speechLines: [
      '„Fajna fura! Chcę kiedyś takim jeździć!”',
      '„Spieszę się na trening piłki nożnej!”',
    ],
  },
];

export function isChildPedestrian(ped: Pick<LivePedestrianNpc, 'kind' | 'isChild'> | null | undefined): boolean {
  return Boolean(ped && (ped.kind === 'child' || ped.isChild));
}

const SPOTTER_ARCHETYPES: Array<{
  name: string;
  subtitle: string;
  shirtHex: string;
  headHex: string;
  accentHex: string;
  speechLines: string[];
}> = [
  {
    name: 'Kacper · Car Spotter (Canon Tele)',
    subtitle: 'Spotter samochodowy · Łowca egzotyków',
    shirtHex: '#ea580c',
    headHex: '#1e293b',
    accentHex: '#fb923c',
    speechLines: [
      '„Poluję dzisiaj na grube egzotyki pod salonami i kasynem!”',
      '„Jak zobaczę dobrą furę na postoju albo w przelocie, od razu leci seria z lustrzanki!”',
      '„Mam już 400 zdjęć supercarów z tego tygodnia!”',
    ],
  },
  {
    name: 'Mati · ExoticSpotPL (TikTok & Reels)',
    subtitle: 'Spotter samochodowy · Twórca Moto Reels 4K',
    shirtHex: '#0284c7',
    headHex: '#0f172a',
    accentHex: '#38bdf8',
    speechLines: [
      '„Nagrywam rolki z najlepszymi furami w mieście!”',
      '„Stoi czy jedzie — dobra specyfikacja zawsze zbiera 100 tysięcy wyświetleń!”',
      '„Czekam aż ktoś przegazuje V8 na bulwarze!”',
    ],
  },
  {
    name: 'Dawid · Supercar Hunter (Sony Alpha)',
    subtitle: 'Spotter samochodowy · Fotograf VIP & Hypercars',
    shirtHex: '#4f46e5',
    headHex: '#334155',
    accentHex: '#a5b4fc',
    speechLines: [
      '„Pod Hotelem Royal i na Alei Salonów zawsze trafiają się perełki!”',
      '„Filtr polaryzacyjny założony — czekam na luksusowe fury!”',
      '„Robię ujęcia zaparkowanych egzotyków i panning w ruchu!”',
    ],
  },
  {
    name: 'Oliwia · CarSpotting Daily',
    subtitle: 'Spotterka samochodowa · Kolekcjonerka supercarów',
    shirtHex: '#db2777',
    headHex: '#701a75',
    accentHex: '#f472b6',
    speechLines: [
      '„Uwielbiam fotografować sportowe i luksusowe auta na mieście!”',
      '„Ten lakier w słońcu wychodzi na zdjęciach obłędnie!”',
      '„Każdy ciekawy projekt od razu wrzucam na profil!”',
    ],
  },
];

export const SPOTTER_STANDING_COMMENTS: string[] = [
  '„📸 Stoi! Szybko fotka felg, zacisków i wnętrza!”',
  '„📸 Ale specyfikacja na postoju! Idealny kadr!”',
  '„📸 Zaparkowany potwór! Robię zbliżenie na detale!”',
  '„📸 Co za lakier! Stoi idealnie do zdjęcia na główną!”',
  '„📸 Łapię kadr z przodu i z profilu póki stoi!”',
];

export const SPOTTER_DRIVING_COMMENTS: string[] = [
  '„📸 Ale przelot! Szybka seria zdjęć w ruchu!”',
  '„📸 Patrz jak jedzie! Nagrywam wydech i przelot!”',
  '„📸 Luksusowa fura w ruchu! Panning wyszedł idealnie!”',
  '„📸 Co za brzmienie na ulicy! Mam go w kadrze!”',
  '„📸 Jedzie gruby projekt! Seria z migawki poszła!”',
];

export function formatSpotterPhotoComment(carLabel: string, isMoving: boolean): string {
  const pool = isMoving ? SPOTTER_DRIVING_COMMENTS : SPOTTER_STANDING_COMMENTS;
  const base = pickRandom(pool);
  return `${base.replace('📸 ', `📸 [${carLabel}] `)}`;
}

export function isSportyCarSpec(params: {
  brand: string;
  modelName: string;
  trimName?: string;
  bodyType: CarBodyType;
  series?: string;
  pkg?: string;
  carClass?: string;
}): boolean {
  if (params.series === 'sport' || params.series === 'performance') return true;
  if (params.pkg === 'sport' || params.pkg === 'performance') return true;
  if (params.carClass === 'sport') return true;
  if (params.bodyType === 'coupe' || params.bodyType === 'supercar') return true;
  if (
    params.brand === 'Porsche' ||
    params.brand === 'Ferrari' ||
    params.brand === 'Lamborghini' ||
    params.brand === 'Maserati' ||
    params.brand === 'McLaren' ||
    params.brand === 'Aston Martin' ||
    params.brand === 'Bugatti' ||
    params.brand === 'Mercedes-AMG'
  ) {
    return true;
  }
  const fullLabel = `${params.modelName} ${params.trimName || ''}`;
  return /\b(RS[3-8]?|AMG|GT[234RS\s-]*|GR\s|M[2-8]|XM|S[3-8]|SQ[5-8]|Trofeo|Folgore|Turbo|Black Badge|Spectre|Nightingale|Performance|Competition|Speciale|Stradale|Performante|V8|V10|V12|Hurac[aá]n|Revuelto|911|750S|R8|SF90|296|GT-R|GTR|GTI|Clubsport|Nismo|Supra|Type\s*R|Mustang|STO|CSL|Weissach|VZ5|Cupra)\b/i.test(
    fullLabel
  );
}

export function isLuxuryPlayerCarForSpotters(car: {
  pricePaid?: number;
  purchasePrice?: number;
  currentValue?: number;
  year?: number;
  source?: 'showroom' | 'olx' | 'komis' | 'stolen';
  isRental?: boolean;
  rentalPortalName?: string;
  config: {
    brand: string;
    modelId?: string;
    modelName?: string;
    trimName?: string;
    hp: number;
    bodyType: CarBodyType;
    package?: string;
  };
}): boolean {
  const modelId = car.config.modelId ?? '';
  const modelSpec = modelId ? SHOWROOM_MODELS.find((m) => m.id === modelId) : undefined;
  const portalOffer = modelId ? ALL_PORTAL_OFFERS.find((o) => o.id === modelId) : undefined;
  const isRental = Boolean(car.isRental);
  const cleanModelName = (car.config.modelName ?? modelSpec?.model ?? '').replace(/\s*\(Wynajem\)\s*/gi, '').trim();

  // 1. Must be NEW (or a modern rented sports/supercar from a rental portal)
  const effectiveYear = car.year ?? portalOffer?.year ?? 2026;
  const isNewCar =
    (car.source !== 'olx' || isRental) &&
    !modelId.startsWith('used_') &&
    (car.source === 'showroom' || Boolean(modelSpec) || Boolean(portalOffer) || isRental) &&
    effectiveYear >= 2023;
  if (!isNewCar) return false;

  // 2. Must have at least 300 HP (or 260 HP for rented sports cars from SportRent18/sport portals)
  const effectiveHp = Math.max(car.config.hp ?? 0, modelSpec?.baseHp ?? 0, portalOffer?.powerHp ?? 0);
  if (effectiveHp < (isRental ? 260 : 300)) return false;

  // 3. Price must start from at least 300 000 PLN (for rentals, use portal offer value instead of 0)
  const portalEstimatedValue = portalOffer
    ? portalOffer.purchasePricePln || (portalOffer.rentalTerms ? portalOffer.rentalTerms.dailyRatePln * 380 : 0)
    : 0;
  const rentalFallbackValue =
    isRental && (car.config.bodyType === 'supercar' || effectiveHp >= 450)
      ? Math.max(650_000, effectiveHp * 1600)
      : isRental && effectiveHp >= 260
        ? Math.max(280_000, effectiveHp * 950)
        : 0;
  const effectivePrice = Math.max(
    car.pricePaid ?? 0,
    car.purchasePrice ?? 0,
    car.currentValue ?? 0,
    modelSpec?.basePrice ?? 0,
    portalEstimatedValue,
    rentalFallbackValue
  );
  if (effectivePrice < (isRental ? 260_000 : 300_000)) return false;

  // 4. Must be a sporty car (samochód sportowy)
  return isSportyCarSpec({
    brand: car.config.brand,
    modelName: cleanModelName,
    trimName: car.config.trimName,
    bodyType: car.config.bodyType,
    series: modelSpec?.series,
    pkg: car.config.package,
  });
}

export function isParkedCarEligibleForSpotters(pc: LiveParkedCar): boolean {
  const modelSpec = SHOWROOM_MODELS.find((m) => m.id === pc.modelId);

  // 1. Must be a new showroom model (not used_ and recent year)
  const isNewCar = !pc.modelId.startsWith('used_') && Boolean(modelSpec) && pc.year >= 2024;
  if (!isNewCar) return false;

  // 2. At least 300 HP
  const effectiveHp = Math.max(pc.hp ?? 0, modelSpec?.baseHp ?? 0);
  if (effectiveHp < 300) return false;

  // 3. Price from 300 000 PLN
  const effectivePrice = Math.max(pc.marketValue ?? 0, modelSpec?.basePrice ?? 0);
  if (effectivePrice < 300_000) return false;

  // 4. Sporty car
  return isSportyCarSpec({
    brand: pc.brand,
    modelName: pc.modelName,
    bodyType: pc.bodyType,
    series: modelSpec?.series,
    carClass: pc.carClass,
  });
}

export function isEveningOrNightForWeirdos(currentTimeMinutes: number): boolean {
  const m = ((Math.floor(currentTimeMinutes) % 1440) + 1440) % 1440;
  // From 18:30 (1110) until 05:30 (330)
  return m >= 1110 || m < 330;
}

export function isDeepNightForPedestrians(currentTimeMinutes: number): boolean {
  const m = ((Math.floor(currentTimeMinutes) % 1440) + 1440) % 1440;
  // Deep night: 21:30 (1290) -> 05:30 (330) — very few pedestrians in Polish cities!
  return m >= 1290 || m < 330;
}

export function isChildrenOutHours(currentTimeMinutes: number): boolean {
  const m = ((Math.floor(currentTimeMinutes) % 1440) + 1440) % 1440;
  // Children walk outside between 07:00 (420) and 20:00 (1200)
  return m >= 420 && m <= 1200;
}

export function getTargetPedestrianCap(currentTimeMinutes: number): number {
  if (isDeepNightForPedestrians(currentTimeMinutes)) return 4;
  if (isEveningOrNightForWeirdos(currentTimeMinutes)) return 22;
  return 46;
}

export function createInitialCityPedestriansAndSpotters(): LivePedestrianNpc[] {
  const hotspotPositions: Array<{
    x: number;
    baseY: number;
    direction: 1 | -1;
    role: 'citizen' | 'spotter' | 'child';
  }> = [
    // Miasto Centrum — Aleja Salonów (Audi, BMW, Mercedes, Porsche, Żabka, Park)
    { x: 340 + MC_DX, baseY: NORTH_SIDEWALK_Y - 12, direction: 1, role: 'citizen' },
    { x: 560 + MC_DX, baseY: SOUTH_SIDEWALK_Y + 14, direction: 1, role: 'citizen' },
    { x: 980 + MC_DX, baseY: NORTH_SIDEWALK_Y - 12, direction: -1, role: 'citizen' },
    { x: 1480 + MC_DX, baseY: NORTH_SIDEWALK_Y - 12, direction: -1, role: 'spotter' },
    { x: 1760 + MC_DX, baseY: SOUTH_SIDEWALK_Y + 14, direction: -1, role: 'citizen' },
    { x: 2420 + MC_DX, baseY: SOUTH_SIDEWALK_Y + 14, direction: 1, role: 'citizen' },
    { x: 3060 + MC_DX, baseY: NORTH_SIDEWALK_Y - 12, direction: -1, role: 'child' }, // near City Park
    { x: 3680 + MC_DX, baseY: SOUTH_SIDEWALK_Y + 14, direction: 1, role: 'spotter' },
    { x: 4080 + MC_DX, baseY: SOUTH_SIDEWALK_Y + 14, direction: -1, role: 'citizen' },
    { x: 4720 + MC_DX, baseY: NORTH_SIDEWALK_Y - 12, direction: 1, role: 'citizen' },
    { x: 5340 + MC_DX, baseY: SOUTH_SIDEWALK_Y + 14, direction: -1, role: 'child' },
    // Miasto Centrum — Kasyno Royal, Hotel Royal 5★ & Bulwar Południowy
    { x: 1020 + MC_DX, baseY: SOUTH_BLVD_NORTH_WALK_Y, direction: -1, role: 'citizen' },
    { x: 1620 + MC_DX, baseY: SOUTH_BLVD_NORTH_WALK_Y, direction: 1, role: 'citizen' },
    { x: 2740 + MC_DX, baseY: SOUTH_BLVD_SOUTH_WALK_Y, direction: -1, role: 'spotter' },
    { x: 3560 + MC_DX, baseY: SOUTH_BLVD_NORTH_WALK_Y, direction: 1, role: 'citizen' },
    { x: 4460 + MC_DX, baseY: SOUTH_BLVD_SOUTH_WALK_Y, direction: -1, role: 'citizen' },
    // Miasto Centrum — Aleja Parkowa & Szkoła Podstawowa
    { x: 1480 + MC_DX, baseY: FAR_SOUTH_NORTH_WALK_Y, direction: 1, role: 'citizen' },
    { x: 2380 + MC_DX, baseY: FAR_SOUTH_SOUTH_WALK_Y, direction: 1, role: 'citizen' },
    { x: 4180 + MC_DX, baseY: FAR_SOUTH_NORTH_WALK_Y, direction: -1, role: 'citizen' },
    { x: 5680 + MC_DX, baseY: FAR_SOUTH_SOUTH_WALK_Y, direction: 1, role: 'child' },
    { x: 6040 + MC_DX, baseY: FAR_SOUTH_NORTH_WALK_Y, direction: -1, role: 'child' },
    // Nowe Miasto „Bursztynowe” (Galeria Amber Mall, Park Bursztynowy, Klub, Bank, Restauracja)
    { x: 20760 + MC_DX, baseY: SOUTH_SIDEWALK_Y + 14, direction: 1, role: 'citizen' },
    { x: 21320 + MC_DX, baseY: NORTH_SIDEWALK_Y - 12, direction: -1, role: 'citizen' },
    { x: 21720 + MC_DX, baseY: NORTH_SIDEWALK_Y - 12, direction: 1, role: 'spotter' },
    { x: 22460 + MC_DX, baseY: SOUTH_SIDEWALK_Y + 14, direction: -1, role: 'citizen' },
    { x: 23540 + MC_DX, baseY: NORTH_SIDEWALK_Y - 12, direction: -1, role: 'citizen' },
    { x: 21080 + MC_DX, baseY: SOUTH_BLVD_SOUTH_WALK_Y, direction: 1, role: 'citizen' },
    { x: 21940 + MC_DX, baseY: SOUTH_BLVD_NORTH_WALK_Y, direction: 1, role: 'child' },
    { x: 22780 + MC_DX, baseY: SOUTH_BLVD_SOUTH_WALK_Y, direction: -1, role: 'spotter' },
    { x: 21860 + MC_DX, baseY: FAR_SOUTH_NORTH_WALK_Y, direction: 1, role: 'citizen' },
  ];

  return hotspotPositions.map((pos, idx) => {
    if (pos.role === 'spotter') {
      const arch = SPOTTER_ARCHETYPES[idx % SPOTTER_ARCHETYPES.length];
      return {
        id: `ped_spotter_init_${idx}_${Math.random().toString(36).slice(2, 6)}`,
        kind: 'spotter',
        archetypeId: 'car_spotter',
        name: arch.name,
        subtitle: arch.subtitle,
        x: pos.x,
        y: pos.baseY,
        baseY: pos.baseY,
        direction: pos.direction,
        speedPxPerSec: 34 + (idx % 3) * 6,
        shirtHex: arch.shirtHex,
        headHex: arch.headHex,
        accentHex: arch.accentHex,
        speechLines: arch.speechLines,
        currentSpeech: pickRandom(arch.speechLines),
        speechTimerSec: 5.5,
        erraticPhase: idx * 1.1,
        interacted: false,
        photoFlashTimerSec: 0,
        photoPoseTimerSec: 0,
        photoCooldownSec: 6.0 + idx * 3.5,
      };
    }

    if (pos.role === 'child') {
      const kid = CHILD_ARCHETYPES[idx % CHILD_ARCHETYPES.length];
      return {
        id: `ped_child_init_${idx}_${Math.random().toString(36).slice(2, 6)}`,
        kind: 'child',
        archetypeId: 'child',
        name: kid.name,
        subtitle: kid.subtitle,
        x: pos.x,
        y: pos.baseY,
        baseY: pos.baseY,
        direction: pos.direction,
        speedPxPerSec: 46 + (idx % 3) * 5,
        shirtHex: kid.shirtHex,
        headHex: kid.headHex,
        accentHex: kid.backpackHex,
        isChild: true,
        childScale: 0.72,
        backpackHex: kid.backpackHex,
        speechLines: kid.speechLines,
        currentSpeech: Math.random() < 0.45 ? pickRandom(kid.speechLines) : null,
        speechTimerSec: 4.0,
        erraticPhase: idx * 0.8,
        interacted: false,
      };
    }

    const cit = CITIZEN_ARCHETYPES[idx % CITIZEN_ARCHETYPES.length];
    return {
      id: `ped_cit_init_${idx}_${Math.random().toString(36).slice(2, 6)}`,
      kind: 'citizen',
      archetypeId: 'citizen',
      name: cit.name,
      subtitle: cit.subtitle,
      x: pos.x,
      y: pos.baseY,
      baseY: pos.baseY,
      direction: pos.direction,
      speedPxPerSec: 44 + (idx % 3) * 6,
      shirtHex: cit.shirtHex,
      headHex: '#eac096',
      accentHex: '#94a3b8',
      speechLines: cit.speechLines,
      currentSpeech: Math.random() < 0.35 ? pickRandom(cit.speechLines) : null,
      speechTimerSec: 3.5,
      erraticPhase: idx * 0.9,
      interacted: false,
    };
  });
}

export function spawnLivePedestrianNpc(
  existing: LivePedestrianNpc[],
  currentTimeMinutes: number,
  playerX?: number,
  options?: { pedestriansEnabled?: boolean }
): LivePedestrianNpc | null {
  if (options?.pedestriansEnabled === false) return null;

  const isDeepNight = isDeepNightForPedestrians(currentTimeMinutes);
  const isWeirdoHours = isEveningOrNightForWeirdos(currentTimeMinutes);
  const kidsAllowed = isChildrenOutHours(currentTimeMinutes);
  const maxPeds = getTargetPedestrianCap(currentTimeMinutes);
  if (existing.length >= maxPeds) return null;

  // At night, spawn sporadically so streets feel authentically quiet
  if (isDeepNight && Math.random() < 0.55) return null;

  const currentSpottersCount = existing.filter((p) => p.kind === 'spotter').length;
  const shouldSpawnSpotter = !isDeepNight && currentSpottersCount < 5 && Math.random() < 0.12;

  const currentChildrenCount = existing.filter((p) => isChildPedestrian(p)).length;
  const shouldSpawnChild =
    !shouldSpawnSpotter &&
    kidsAllowed &&
    currentChildrenCount < 11 &&
    Math.random() < 0.28;

  // Weirdos mainly come out in evening/night (while overall count at deep night remains sparse)
  const spawnWeirdo =
    !shouldSpawnSpotter &&
    !shouldSpawnChild &&
    Math.random() < (isDeepNight ? 0.65 : isWeirdoHours ? 0.45 : 0.08);

  const sidewalkYs = shouldSpawnChild
    ? [
        NORTH_SIDEWALK_Y - 12,
        SOUTH_SIDEWALK_Y + 14,
        FAR_SOUTH_NORTH_WALK_Y,
        FAR_SOUTH_SOUTH_WALK_Y,
        FAR_SOUTH_SOUTH_WALK_Y,
        SOUTH_BLVD_NORTH_WALK_Y,
      ]
    : [
        NORTH_SIDEWALK_Y - 12,
        SOUTH_SIDEWALK_Y + 14,
        SOUTH_BLVD_NORTH_WALK_Y,
        SOUTH_BLVD_SOUTH_WALK_Y,
        FAR_SOUTH_NORTH_WALK_Y,
        FAR_SOUTH_SOUTH_WALK_Y,
      ];
  const baseY = pickRandom(sidewalkYs);
  const direction: 1 | -1 = Math.random() < 0.5 ? 1 : -1;

  // Spawn either in Miasto Centrum (MC_DX+140..MC_DX+6100) or Nowe Miasto „Bursztynowe” (EAST_CITY_WEST_X..EAST_CITY_EAST_X),
  // biasing toward whichever city the player is currently in (and school/park zones for children)
  const playerInEastCity = typeof playerX === 'number' && playerX >= EAST_CITY_WEST_X - 600;
  const spawnInEastCity = playerInEastCity ? Math.random() < 0.75 : Math.random() < 0.22;
  const x = spawnInEastCity
    ? EAST_CITY_WEST_X + 120 + Math.random() * (EAST_CITY_EAST_X - EAST_CITY_WEST_X - 240)
    : shouldSpawnChild && Math.random() < 0.42
      ? MC_DX + 4650 + Math.random() * 1550
      : MC_DX + 140 + Math.random() * 5650;

  for (const p of existing) {
    if (Math.abs(p.y - baseY) < 36 && Math.abs(p.x - x) < 115) {
      return null;
    }
  }

  if (shouldSpawnSpotter) {
    const arch = pickRandom(SPOTTER_ARCHETYPES);
    return {
      id: `ped_spotter_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      kind: 'spotter',
      archetypeId: 'car_spotter',
      name: arch.name,
      subtitle: arch.subtitle,
      x,
      y: baseY,
      baseY,
      direction,
      speedPxPerSec: 34 + Math.random() * 14,
      shirtHex: arch.shirtHex,
      headHex: arch.headHex,
      accentHex: arch.accentHex,
      speechLines: arch.speechLines,
      currentSpeech: pickRandom(arch.speechLines),
      speechTimerSec: 4.8,
      erraticPhase: Math.random() * Math.PI * 2,
      interacted: false,
      photoFlashTimerSec: 0,
      photoPoseTimerSec: 0,
      photoCooldownSec: 8.0 + Math.random() * 10.0,
    };
  }

  if (shouldSpawnChild) {
    const kid = pickRandom(CHILD_ARCHETYPES);
    return {
      id: `ped_child_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      kind: 'child',
      archetypeId: 'child',
      name: kid.name,
      subtitle: kid.subtitle,
      x,
      y: baseY,
      baseY,
      direction,
      speedPxPerSec: 44 + Math.random() * 16,
      shirtHex: kid.shirtHex,
      headHex: kid.headHex,
      accentHex: kid.backpackHex,
      isChild: true,
      childScale: 0.72,
      backpackHex: kid.backpackHex,
      speechLines: kid.speechLines,
      currentSpeech: Math.random() < 0.45 ? pickRandom(kid.speechLines) : null,
      speechTimerSec: 4.0,
      erraticPhase: Math.random() * Math.PI * 2,
      interacted: false,
    };
  }

  if (spawnWeirdo) {
    const arch = pickRandom(WEIRDO_ARCHETYPES);
    return {
      id: `ped_weirdo_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      kind: 'weirdo',
      archetypeId: arch.archetypeId,
      name: arch.name,
      subtitle: arch.subtitle,
      x,
      y: baseY,
      baseY,
      direction,
      speedPxPerSec: 36 + Math.random() * 24,
      shirtHex: arch.shirtHex,
      headHex: arch.headHex,
      accentHex: arch.accentHex,
      speechLines: arch.speechLines,
      currentSpeech: pickRandom(arch.speechLines),
      speechTimerSec: 4.5,
      erraticPhase: Math.random() * Math.PI * 2,
      interacted: false,
    };
  }

  const cit = pickRandom(CITIZEN_ARCHETYPES);
  return {
    id: `ped_cit_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    kind: 'citizen',
    archetypeId: 'citizen',
    name: cit.name,
    subtitle: cit.subtitle,
    x,
    y: baseY,
    baseY,
    direction,
    speedPxPerSec: 44 + Math.random() * 18,
    shirtHex: cit.shirtHex,
    headHex: '#eac096',
    accentHex: '#94a3b8',
    speechLines: cit.speechLines,
    currentSpeech: Math.random() < 0.35 ? pickRandom(cit.speechLines) : null,
    speechTimerSec: 3.5,
    erraticPhase: Math.random() * Math.PI * 2,
    interacted: false,
  };
}

// ============================================================================
// PARKED BIKES AT RACKS (FOR SILENT LOCK-CUTTING THEFT) & PASSING NPC CYCLISTS
// ============================================================================

export interface LiveParkedBike {
  id: string;
  rackIndex: number;
  rackLabel: string;
  x: number;
  y: number;
  modelId: BikeModelId;
  name: string;
  categoryLabel: string;
  price: number;
  fencePayout: number;
  speedKmh: number;
  isElectric: boolean;
  frameColor: string;
  accentColor: string;
  lockDifficulty: 'Łatwe zapięcie linkowe' | 'Średni łańcuch' | 'Twardy U-Lock';
  stolen: boolean;
}

export interface LiveCyclistNpc {
  id: string;
  direction: 1 | -1; // For axis 'x': 1 = East, -1 = West; for axis 'y': 1 = South, -1 = North
  axis?: 'x' | 'y';
  routeKind?: 'sidewalk' | 'road_shoulder';
  routeLabel?: string;
  minCoord?: number;
  maxCoord?: number;
  pedalPhase?: number;
  x: number;
  y: number;
  speedPxPerSec: number;
  modelId: BikeModelId;
  bikeName: string;
  bikePrice: number;
  fencePayout: number;
  speedKmh: number;
  isElectric: boolean;
  frameColor: string;
  accentColor: string;
  riderOutfitHex: string;
  helmetHex: string;
  robbed: boolean;
  fleeingOnFoot: boolean;
}

export const PARKED_BIKE_RACKS: Array<{ x: number; y: number; label: string }> = [
  { x: 525 + MC_DX, y: 320 + MC_DY, label: 'Stojak pod blokiem' },
  { x: 1326 + MC_DX, y: 322 + MC_DY, label: 'Stojak przed Sklepem Rowerowym' },
  { x: 1502 + MC_DX, y: 322 + MC_DY, label: 'Stojak przed Sklepem Rowerowym' },
  { x: 1554 + MC_DX, y: 322 + MC_DY, label: 'Stojak pod Żabką' },
  { x: 1714 + MC_DX, y: 322 + MC_DY, label: 'Stojak przy Militariach' },
  { x: 2945 + MC_DX, y: 322 + MC_DY, label: 'Stojak przy Parku Miejskim' },
  { x: 3330 + MC_DX, y: 322 + MC_DY, label: 'Stojak przy Fontannie w Parku' },
  { x: 3915 + MC_DX, y: 322 + MC_DY, label: 'Stojak pod Skyline Tower VIP' },
];

export function generateLiveParkedBikes(): LiveParkedBike[] {
  return PARKED_BIKE_RACKS.map((rack, idx) => {
    // Weighted toward mid/lower bikes with occasional expensive E-Bike at the bike shop
    const pool =
      idx === 1 || idx === 2
        ? BIKE_SHOP_CATALOG
        : BIKE_SHOP_CATALOG.slice(0, 5);
    const spec = pickRandom(pool);
    const fenceShare = 0.36 + Math.random() * 0.13; // 36%–49%
    const fencePayout = Math.max(160, Math.round((spec.price * fenceShare) / 10) * 10);
    const lockDifficulty: LiveParkedBike['lockDifficulty'] =
      spec.price >= 7500
        ? 'Twardy U-Lock'
        : spec.price >= 2000
          ? 'Średni łańcuch'
          : 'Łatwe zapięcie linkowe';
    return {
      id: `parked_bike_${idx}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
      rackIndex: idx,
      rackLabel: rack.label,
      x: rack.x,
      y: rack.y,
      modelId: spec.id,
      name: spec.name,
      categoryLabel: spec.categoryLabel,
      price: spec.price,
      fencePayout,
      speedKmh: spec.speedKmh,
      isElectric: spec.isElectric,
      frameColor: spec.frameColor,
      accentColor: spec.accentColor,
      lockDifficulty,
      stolen: false,
    };
  });
}

export interface CyclistWeatherLike {
  season: string;
  temperatureC: number;
  rainIntensity?: number;
  snowIntensity?: number;
}

export function isWarmSummerForCyclists(weather?: CyclistWeatherLike | null): boolean {
  if (!weather) return false;
  return (
    weather.season === 'summer' &&
    weather.temperatureC >= 18 &&
    (weather.rainIntensity ?? 0) < 0.7 &&
    (weather.snowIntensity ?? 0) <= 0
  );
}

export function getTargetCyclistCap(
  weather: CyclistWeatherLike | null | undefined,
  currentTimeMinutes: number
): number {
  if (!isWarmSummerForCyclists(weather)) return 0;
  if (isDeepNightForPedestrians(currentTimeMinutes)) return 2;
  if (isEveningOrNightForWeirdos(currentTimeMinutes)) return 8;
  return 16;
}

interface CyclistCorridor {
  axis: 'x' | 'y';
  routeKind: 'sidewalk' | 'road_shoulder';
  label: string;
  // Fixed perpendicular coordinate for direction === 1 (East / South) and -1 (West / North)
  lanePosDir1: number;
  lanePosDirNeg1: number;
  minCoord: number;
  maxCoord: number;
}

// Strictly excludes motorways & expressways (A2, S7, S8).
// Right-hand rule on road shoulders ("ruch prawostronny"):
// - horizontal: East (+1) rides on bottom edge; West (-1) rides on top edge
// - vertical: South (+1) rides on west/left edge; North (-1) rides on east/right edge
const CYCLIST_CORRIDORS: CyclistCorridor[] = [
  // === City Sidewalks — Miasto Centrum ===
  {
    axis: 'x',
    routeKind: 'sidewalk',
    label: 'Chodnik — Aleja Salonów',
    lanePosDir1: SOUTH_SIDEWALK_Y - 14,
    lanePosDirNeg1: NORTH_SIDEWALK_Y + 12,
    minCoord: MC_DX + 100,
    maxCoord: MC_DX + 6320,
  },
  {
    axis: 'x',
    routeKind: 'sidewalk',
    label: 'Chodnik — Bulwar Południowy',
    lanePosDir1: SOUTH_BLVD_SOUTH_WALK_Y - 16,
    lanePosDirNeg1: SOUTH_BLVD_NORTH_WALK_Y + 12,
    minCoord: MC_DX + 120,
    maxCoord: MC_DX + 6320,
  },
  {
    axis: 'x',
    routeKind: 'sidewalk',
    label: 'Chodnik — Aleja Parkowa',
    lanePosDir1: FAR_SOUTH_SOUTH_WALK_Y - 16,
    lanePosDirNeg1: FAR_SOUTH_NORTH_WALK_Y + 12,
    minCoord: MC_DX + 120,
    maxCoord: MC_DX + 6320,
  },
  // === City Sidewalks — Nowe Miasto „Bursztynowe” ===
  {
    axis: 'x',
    routeKind: 'sidewalk',
    label: 'Chodnik — Nowe Miasto (Al. Główna)',
    lanePosDir1: SOUTH_SIDEWALK_Y - 14,
    lanePosDirNeg1: NORTH_SIDEWALK_Y + 12,
    minCoord: EAST_CITY_WEST_X + 120,
    maxCoord: EAST_CITY_EAST_X - 120,
  },
  {
    axis: 'x',
    routeKind: 'sidewalk',
    label: 'Chodnik — Nowe Miasto (Bulwar)',
    lanePosDir1: SOUTH_BLVD_SOUTH_WALK_Y - 16,
    lanePosDirNeg1: SOUTH_BLVD_NORTH_WALK_Y + 12,
    minCoord: EAST_CITY_WEST_X + 120,
    maxCoord: EAST_CITY_EAST_X - 120,
  },
  {
    axis: 'x',
    routeKind: 'sidewalk',
    label: 'Chodnik — Nowe Miasto (Al. Południowa)',
    lanePosDir1: FAR_SOUTH_SOUTH_WALK_Y - 16,
    lanePosDirNeg1: FAR_SOUTH_NORTH_WALK_Y + 12,
    minCoord: EAST_CITY_WEST_X + 120,
    maxCoord: EAST_CITY_EAST_X - 120,
  },

  // === Road Shoulders (pobocze) — City Streets (no A2/S7/S8) ===
  {
    axis: 'x',
    routeKind: 'road_shoulder',
    label: 'Pobocze — Aleja Salonów',
    lanePosDir1: STREET_Y_BOTTOM - 12,
    lanePosDirNeg1: STREET_Y_TOP + 12,
    minCoord: MC_DX + 100,
    maxCoord: MC_DX + 6320,
  },
  {
    axis: 'x',
    routeKind: 'road_shoulder',
    label: 'Pobocze — Bulwar Południowy',
    lanePosDir1: SOUTH_BLVD_Y_BOTTOM - 11,
    lanePosDirNeg1: SOUTH_BLVD_Y_TOP + 11,
    minCoord: MC_DX + 120,
    maxCoord: MC_DX + 6320,
  },
  {
    axis: 'x',
    routeKind: 'road_shoulder',
    label: 'Pobocze — Aleja Parkowa',
    lanePosDir1: FAR_SOUTH_Y_BOTTOM - 11,
    lanePosDirNeg1: FAR_SOUTH_Y_TOP + 11,
    minCoord: MC_DX + 120,
    maxCoord: MC_DX + 6320,
  },
  {
    axis: 'y',
    routeKind: 'road_shoulder',
    label: 'Pobocze — Ulica Poprzeczna 1',
    lanePosDir1: CROSS_STREET_1_RECT.x + 11,
    lanePosDirNeg1: CROSS_STREET_1_RECT.x + CROSS_STREET_1_RECT.w - 11,
    minCoord: CROSS_STREET_1_RECT.y + 30,
    maxCoord: CROSS_STREET_1_RECT.y + CROSS_STREET_1_RECT.h - 30,
  },
  {
    axis: 'y',
    routeKind: 'road_shoulder',
    label: 'Pobocze — Ulica Poprzeczna 2',
    lanePosDir1: CROSS_STREET_2_RECT.x + 11,
    lanePosDirNeg1: CROSS_STREET_2_RECT.x + CROSS_STREET_2_RECT.w - 11,
    minCoord: CROSS_STREET_2_RECT.y + 30,
    maxCoord: CROSS_STREET_2_RECT.y + CROSS_STREET_2_RECT.h - 30,
  },
  {
    axis: 'y',
    routeKind: 'road_shoulder',
    label: 'Pobocze — Ulica Poprzeczna 3',
    lanePosDir1: CROSS_STREET_3_RECT.x + 11,
    lanePosDirNeg1: CROSS_STREET_3_RECT.x + CROSS_STREET_3_RECT.w - 11,
    minCoord: CROSS_STREET_3_RECT.y + 30,
    maxCoord: CROSS_STREET_3_RECT.y + CROSS_STREET_3_RECT.h - 30,
  },
  {
    axis: 'x',
    routeKind: 'road_shoulder',
    label: 'Pobocze — Nowe Miasto (Al. Główna)',
    lanePosDir1: STREET_Y_BOTTOM - 12,
    lanePosDirNeg1: STREET_Y_TOP + 12,
    minCoord: EAST_CITY_WEST_X + 120,
    maxCoord: EAST_CITY_EAST_X - 120,
  },
  {
    axis: 'x',
    routeKind: 'road_shoulder',
    label: 'Pobocze — Nowe Miasto (Bulwar)',
    lanePosDir1: SOUTH_BLVD_Y_BOTTOM - 11,
    lanePosDirNeg1: SOUTH_BLVD_Y_TOP + 11,
    minCoord: EAST_CITY_WEST_X + 120,
    maxCoord: EAST_CITY_EAST_X - 120,
  },

  // === Road Shoulders (pobocze) — Rural & Country Roads (no A2/S7/S8) ===
  {
    axis: 'x',
    routeKind: 'road_shoulder',
    label: 'Pobocze — Droga wiejska (Lipowa–Brzozówka)',
    lanePosDir1: VILLAGE_STREET_RECT.y + VILLAGE_STREET_RECT.h - 11,
    lanePosDirNeg1: VILLAGE_STREET_RECT.y + 11,
    minCoord: VILLAGE_STREET_RECT.x + 60,
    maxCoord: VILLAGE2_STREET_RECT.x + VILLAGE2_STREET_RECT.w - 60,
  },
  {
    axis: 'x',
    routeKind: 'road_shoulder',
    label: 'Pobocze — Wieś Słoneczna',
    lanePosDir1: VILLAGE3_STREET_RECT.y + VILLAGE3_STREET_RECT.h - 11,
    lanePosDirNeg1: VILLAGE3_STREET_RECT.y + 11,
    minCoord: VILLAGE3_STREET_RECT.x + 60,
    maxCoord: VILLAGE3_STREET_RECT.x + VILLAGE3_STREET_RECT.w - 60,
  },
  {
    axis: 'y',
    routeKind: 'road_shoulder',
    label: 'Pobocze — DK-92',
    lanePosDir1: DK92_RECT.x + 11,
    lanePosDirNeg1: DK92_RECT.x + DK92_RECT.w - 11,
    minCoord: MC_DY + 1290, // south of S8 expressway
    maxCoord: DK92_RECT.y + DK92_RECT.h - 220, // north of A2 motorway
  },
  {
    axis: 'y',
    routeKind: 'road_shoulder',
    label: 'Pobocze — DK-50',
    lanePosDir1: DK50_RECT.x + 11,
    lanePosDirNeg1: DK50_RECT.x + DK50_RECT.w - 11,
    minCoord: MC_DY + 1290, // south of S8 expressway
    maxCoord: DK50_RECT.y + DK50_RECT.h - 220, // north of A2 motorway
  },
];

function createCyclistOnCorridor(
  corridor: CyclistCorridor,
  spawnCoord: number,
  direction: 1 | -1
): LiveCyclistNpc {
  const spec = pickRandom(BIKE_SHOP_CATALOG);
  const fenceShare = 0.38 + Math.random() * 0.12;
  const fencePayout = Math.max(170, Math.round((spec.price * fenceShare) / 10) * 10);
  const summerOutfits = [
    '#2563eb',
    '#16a34a',
    '#dc2626',
    '#0ea5e9',
    '#0891b2',
    '#ea580c',
    '#f59e0b',
    '#ec4899',
  ];
  const helmets = ['#facc15', '#f8fafc', '#1e293b', '#38bdf8', '#fb7185', '#a3e635'];
  const lanePos = direction === 1 ? corridor.lanePosDir1 : corridor.lanePosDirNeg1;
  const isRoad = corridor.routeKind === 'road_shoulder';
  const baseSpeed = (isRoad ? 104 : 82) + (spec.speedKmh - 18) * 2.1;

  return {
    id: `cyclist_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    direction,
    axis: corridor.axis,
    routeKind: corridor.routeKind,
    routeLabel: corridor.label,
    minCoord: corridor.minCoord,
    maxCoord: corridor.maxCoord,
    pedalPhase: Math.random() * Math.PI * 2,
    x: corridor.axis === 'x' ? spawnCoord : lanePos,
    y: corridor.axis === 'x' ? lanePos : spawnCoord,
    speedPxPerSec: baseSpeed,
    modelId: spec.id,
    bikeName: spec.name,
    bikePrice: spec.price,
    fencePayout,
    speedKmh: spec.speedKmh,
    isElectric: spec.isElectric,
    frameColor: spec.frameColor,
    accentColor: spec.accentColor,
    riderOutfitHex: pickRandom(summerOutfits),
    helmetHex: pickRandom(helmets),
    robbed: false,
    fleeingOnFoot: false,
  };
}

export function stepLiveCyclistNpc(cyc: LiveCyclistNpc, dt: number): boolean {
  if (cyc.robbed) return false;
  const axis = cyc.axis ?? 'x';
  const step = cyc.direction * cyc.speedPxPerSec * dt;
  if (axis === 'y') {
    cyc.y += step;
    const minY = cyc.minCoord ?? WORLD_Y_MIN - 150;
    const maxY = cyc.maxCoord ?? WORLD_H + 150;
    if (cyc.y < minY - 40 || cyc.y > maxY + 40) return false;
  } else {
    cyc.x += step;
    const minX = cyc.minCoord ?? WORLD_X_MIN - 150;
    const maxX = cyc.maxCoord ?? WORLD_W + 150;
    if (cyc.x < minX - 40 || cyc.x > maxX + 40) return false;
  }
  cyc.pedalPhase = (cyc.pedalPhase ?? 0) + dt * (5.5 + cyc.speedPxPerSec * 0.045);
  return true;
}

export function createInitialWarmSummerCyclists(
  weather: CyclistWeatherLike | null | undefined,
  currentTimeMinutes: number
): LiveCyclistNpc[] {
  if (!isWarmSummerForCyclists(weather)) return [];
  const cap = Math.min(8, getTargetCyclistCap(weather, currentTimeMinutes));
  const out: LiveCyclistNpc[] = [];
  const seedCorridors = CYCLIST_CORRIDORS.filter((c) => c.maxCoord - c.minCoord > 600);
  for (let i = 0; i < cap; i++) {
    const corridor = seedCorridors[i % seedCorridors.length];
    const dir: 1 | -1 = i % 2 === 0 ? 1 : -1;
    const frac = 0.14 + ((i * 0.27) % 0.72);
    const coord = corridor.minCoord + (corridor.maxCoord - corridor.minCoord) * frac;
    out.push(createCyclistOnCorridor(corridor, coord, dir));
  }
  return out;
}

export function spawnLiveCyclistNpc(
  existing: LiveCyclistNpc[],
  options?: {
    weather?: CyclistWeatherLike | null;
    playerX?: number;
    playerY?: number;
    currentTimeMinutes?: number;
    maxCyclists?: number;
  }
): LiveCyclistNpc | null {
  if (options?.weather && !isWarmSummerForCyclists(options.weather)) return null;
  const maxAllowed =
    options?.maxCyclists ??
    (options?.weather
      ? getTargetCyclistCap(options.weather, options.currentTimeMinutes ?? 12 * 60)
      : 4);
  if (existing.length >= maxAllowed) return null;

  // Prefer corridors near the player so cyclists visibly populate both cities and rural road shoulders
  let chosen: CyclistCorridor;
  if (typeof options?.playerX === 'number' && typeof options?.playerY === 'number') {
    const px = options.playerX;
    const py = options.playerY;
    const nearby = CYCLIST_CORRIDORS.filter((c) => {
      if (c.axis === 'x') {
        const nearX = px >= c.minCoord - 900 && px <= c.maxCoord + 900;
        const nearY = Math.abs(py - (c.lanePosDir1 + c.lanePosDirNeg1) / 2) <= 1800;
        return nearX && nearY;
      }
      const nearY = py >= c.minCoord - 900 && py <= c.maxCoord + 900;
      const nearX = Math.abs(px - (c.lanePosDir1 + c.lanePosDirNeg1) / 2) <= 2000;
      return nearX && nearY;
    });
    if (nearby.length > 0 && Math.random() < 0.85) {
      chosen = pickRandom(nearby);
    } else {
      chosen = pickRandom(CYCLIST_CORRIDORS);
    }
  } else {
    chosen = pickRandom(CYCLIST_CORRIDORS);
  }

  const direction: 1 | -1 = Math.random() < 0.5 ? 1 : -1;
  const lanePos = direction === 1 ? chosen.lanePosDir1 : chosen.lanePosDirNeg1;

  // Spawn just outside the player's viewport when close, or at corridor entry/random point
  let spawnCoord = direction === 1 ? chosen.minCoord : chosen.maxCoord;
  if (typeof options?.playerX === 'number' && typeof options?.playerY === 'number') {
    const pCoord = chosen.axis === 'x' ? options.playerX : options.playerY;
    const leadOffset = 680 + Math.random() * 420;
    const candidate = direction === 1 ? pCoord - leadOffset : pCoord + leadOffset;
    if (candidate >= chosen.minCoord && candidate <= chosen.maxCoord) {
      spawnCoord = candidate;
    } else if (pCoord >= chosen.minCoord && pCoord <= chosen.maxCoord) {
      spawnCoord =
        chosen.minCoord + Math.random() * (chosen.maxCoord - chosen.minCoord);
    }
  }

  for (const c of existing) {
    const cx = chosen.axis === 'x' ? c.x : c.y;
    const cy = chosen.axis === 'x' ? c.y : c.x;
    if (Math.abs(cy - lanePos) < 24 && Math.abs(cx - spawnCoord) < 210) {
      return null;
    }
  }

  return createCyclistOnCorridor(chosen, spawnCoord, direction);
}

// ============================================================================
// PLEASANT SYNTHESIZED WEB AUDIO SOUNDSCAPE (FOOTSTEPS, DOORS, TRAFFIC, NATURE)
// ============================================================================

export type LiveSfxKind =
  | 'door'
  | 'door_open'
  | 'door_close'
  | 'shop_bell'
  | 'car_door'
  | 'lock_hit'
  | 'lock_miss'
  | 'alarm'
  | 'success'
  | 'cash'
  | 'engine'
  | 'horn'
  | 'turn_tick'
  | 'blinker_switch'
  | 'blinker_tick'
  | 'blinker_tock'
  | 'brake_soft'
  | 'gunshot'
  | 'knife_slash'
  | 'punch';

export type FootstepSurfaceKind = 'indoor' | 'pavement' | 'gravel' | 'sand' | 'grass';

let sharedAudioCtx: AudioContext | null = null;
let sharedNoiseBuffer: AudioBuffer | null = null;
let footstepLeftRightToggle = false;
let lastBirdsongAtSec = 0;
let lastCuckooAtSec = 0;
let lastWoodpeckerAtSec = 0;
let lastNightCritterAtSec = 0;
let lastOwlHootAtSec = 0;

interface AmbientLoopNodes {
  trafficSource: AudioBufferSourceNode;
  trafficFilter: BiquadFilterNode;
  trafficGain: GainNode;
  engineOsc1: OscillatorNode;
  engineOsc2: OscillatorNode;
  engineFilter: BiquadFilterNode;
  engineGain: GainNode;
  tireSource: AudioBufferSourceNode;
  tireFilter: BiquadFilterNode;
  tireGain: GainNode;
  natureSource: AudioBufferSourceNode;
  natureFilter: BiquadFilterNode;
  natureGain: GainNode;
  forestLeavesSource: AudioBufferSourceNode;
  forestLeavesFilter: BiquadFilterNode;
  forestLeavesGain: GainNode;
  sirenCarrier1: OscillatorNode;
  sirenCarrier2: OscillatorNode;
  sirenLfo: OscillatorNode;
  sirenLfoDepth: GainNode;
  sirenHornFilter: BiquadFilterNode;
  sirenPanner: StereoPannerNode | null;
  sirenGain: GainNode;
  sirenStartedAtSec: number;
  wasSirenActive: boolean;
}

let ambientNodes: AmbientLoopNodes | null = null;

subscribeAudioVolumeSettings(() => {
  if (!ambientNodes || !sharedAudioCtx) return;
  const now = sharedAudioCtx.currentTime;
  const ambientGain = getAudioChannelGain('ambient');
  const engineGain = getAudioChannelGain('engine');
  if (ambientGain <= 0) {
    ambientNodes.trafficGain.gain.setTargetAtTime(0, now, 0.04);
    ambientNodes.tireGain.gain.setTargetAtTime(0, now, 0.04);
    ambientNodes.natureGain.gain.setTargetAtTime(0, now, 0.04);
    ambientNodes.forestLeavesGain.gain.setTargetAtTime(0, now, 0.04);
    ambientNodes.sirenGain.gain.setTargetAtTime(0, now, 0.04);
  }
  if (engineGain <= 0) {
    ambientNodes.engineGain.gain.setTargetAtTime(0, now, 0.04);
  }
});

function getAudioCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const settings = getAudioVolumeSettings();
  if (settings.masterMuted || settings.masterPct <= 0) return null;
  try {
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return null;
    if (!sharedAudioCtx) sharedAudioCtx = new Ctx();
    if (sharedAudioCtx.state === 'suspended') {
      sharedAudioCtx.resume().catch(() => {});
    }
    return sharedAudioCtx;
  } catch {
    return null;
  }
}

function getPinkNoiseBuffer(ctx: AudioContext): AudioBuffer {
  if (sharedNoiseBuffer && sharedNoiseBuffer.sampleRate === ctx.sampleRate) {
    return sharedNoiseBuffer;
  }
  const durationSec = 3.0;
  const length = Math.floor(ctx.sampleRate * durationSec);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  // Paul Kellet's pink noise filter for warm, non-harsh natural sound
  let b0 = 0;
  let b1 = 0;
  let b2 = 0;
  let b3 = 0;
  let b4 = 0;
  let b5 = 0;
  let b6 = 0;
  for (let i = 0; i < length; i++) {
    const white = Math.random() * 2 - 1;
    b0 = 0.99886 * b0 + white * 0.0555179;
    b1 = 0.99332 * b1 + white * 0.0750759;
    b2 = 0.96900 * b2 + white * 0.1538520;
    b3 = 0.86650 * b3 + white * 0.3104856;
    b4 = 0.55000 * b4 + white * 0.5329522;
    b5 = -0.7616 * b5 - white * 0.0168980;
    data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.045;
    b6 = white * 0.115926;
  }
  sharedNoiseBuffer = buffer;
  return buffer;
}

export function getLiveAudioMuted(): boolean {
  const s = getAudioVolumeSettings();
  return s.masterMuted || s.ambientMuted;
}

export function setLiveAudioMuted(muted: boolean): void {
  updateAudioVolumeSettings({ ambientMuted: muted });
  if (muted && ambientNodes && sharedAudioCtx) {
    const now = sharedAudioCtx.currentTime;
    ambientNodes.trafficGain.gain.setTargetAtTime(0, now, 0.05);
    ambientNodes.tireGain.gain.setTargetAtTime(0, now, 0.05);
    ambientNodes.natureGain.gain.setTargetAtTime(0, now, 0.05);
    ambientNodes.sirenGain.gain.setTargetAtTime(0, now, 0.05);
  }
}

export function toggleLiveAudioMuted(): boolean {
  const next = !getLiveAudioMuted();
  if (!next && getAudioVolumeSettings().masterMuted) {
    updateAudioVolumeSettings({ masterMuted: false, ambientMuted: false });
  } else {
    setLiveAudioMuted(next);
  }
  return getLiveAudioMuted();
}

export function detectFootstepSurfaceAtPoint(
  x: number,
  y: number,
  isInsideBuilding: boolean
): FootstepSurfaceKind {
  if (isInsideBuilding) return 'indoor';
  if (y >= SEA_BEACH_Y_TOP - 30 && y <= SEA_BEACH_Y_BOTTOM + 20) {
    if (
      x >= COASTAL_PIER_RECT.x &&
      x <= COASTAL_PIER_RECT.x + COASTAL_PIER_RECT.w &&
      y >= COASTAL_PIER_RECT.y &&
      y <= COASTAL_PIER_RECT.y + COASTAL_PIER_RECT.h
    ) {
      return 'indoor'; // wooden pier planks
    }
    return 'sand';
  }
  if (isPointOnDirtTrack(x, y)) return 'gravel';
  if (isPointOnDrivableRoadOrLot(x, y, 42)) return 'pavement';
  return 'grass';
}

/**
 * Plays a soft, organic, surface-aware footstep sound with subtle left/right foot alternation.
 */
export function playFootstepSfx(x: number, y: number, isInsideBuilding: boolean): void {
  const sfxVol = getAudioChannelGain('sfx');
  if (sfxVol <= 0) return;
  const ctx = getAudioCtx();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const surface = detectFootstepSurfaceAtPoint(x, y, isInsideBuilding);
    footstepLeftRightToggle = !footstepLeftRightToggle;
    const stepPitchJitter = (footstepLeftRightToggle ? 1.04 : 0.96) * (0.97 + Math.random() * 0.06);

    // 1. Soft heel/sole low-mid thud
    const thudOsc = ctx.createOscillator();
    const thudFilter = ctx.createBiquadFilter();
    const thudGain = ctx.createGain();
    thudOsc.type = 'sine';
    thudFilter.type = 'lowpass';
    thudFilter.frequency.setValueAtTime(surface === 'indoor' ? 340 : 280, now);

    const baseFreq =
      surface === 'indoor'
        ? 155
        : surface === 'pavement'
          ? 185
          : surface === 'gravel'
            ? 145
            : surface === 'sand'
              ? 115
              : 130;

    thudOsc.frequency.setValueAtTime(baseFreq * stepPitchJitter, now);
    thudOsc.frequency.exponentialRampToValueAtTime(baseFreq * 0.48, now + 0.065);

    const thudPeak =
      (surface === 'indoor'
        ? 0.038
        : surface === 'pavement'
          ? 0.032
          : surface === 'gravel'
            ? 0.024
            : 0.018) * sfxVol;
    thudGain.gain.setValueAtTime(0.0001, now);
    thudGain.gain.linearRampToValueAtTime(Math.max(0.0002, thudPeak), now + 0.008);
    thudGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.072);

    thudOsc.connect(thudFilter);
    thudFilter.connect(thudGain);
    thudGain.connect(ctx.destination);
    thudOsc.start(now);
    thudOsc.stop(now + 0.078);

    // 2. Soft surface texture brush (filtered pink noise)
    const noiseSrc = ctx.createBufferSource();
    noiseSrc.buffer = getPinkNoiseBuffer(ctx);
    const bandFilter = ctx.createBiquadFilter();
    const noiseGain = ctx.createGain();

    bandFilter.type = 'bandpass';
    if (surface === 'indoor') {
      bandFilter.frequency.setValueAtTime(520 * stepPitchJitter, now);
      bandFilter.Q.setValueAtTime(2.6, now);
    } else if (surface === 'pavement') {
      bandFilter.frequency.setValueAtTime(920 * stepPitchJitter, now);
      bandFilter.Q.setValueAtTime(1.9, now);
    } else if (surface === 'gravel') {
      bandFilter.frequency.setValueAtTime(1280 * stepPitchJitter, now);
      bandFilter.Q.setValueAtTime(1.3, now);
    } else if (surface === 'sand') {
      bandFilter.frequency.setValueAtTime(640 * stepPitchJitter, now);
      bandFilter.Q.setValueAtTime(1.1, now);
    } else {
      // grass
      bandFilter.frequency.setValueAtTime(740 * stepPitchJitter, now);
      bandFilter.Q.setValueAtTime(1.5, now);
    }

    const noiseDur = surface === 'sand' || surface === 'gravel' ? 0.095 : 0.058;
    const noisePeak =
      (surface === 'gravel'
        ? 0.036
        : surface === 'sand'
          ? 0.028
          : surface === 'pavement'
            ? 0.024
            : 0.019) * sfxVol;

    noiseGain.gain.setValueAtTime(0.0001, now);
    noiseGain.gain.linearRampToValueAtTime(Math.max(0.0002, noisePeak), now + 0.01);
    noiseGain.gain.exponentialRampToValueAtTime(0.0001, now + noiseDur);

    noiseSrc.connect(bandFilter);
    bandFilter.connect(noiseGain);
    noiseGain.connect(ctx.destination);
    const randomOffset = Math.random() * 1.8;
    noiseSrc.start(now, randomOffset, noiseDur + 0.02);
  } catch {
    // Ignore audio errors silently
  }
}

let sharedPassByNoiseBuffer: AudioBuffer | null = null;
let sharedPassByCompressor: DynamicsCompressorNode | null = null;
let sharedPassByCompressorCtx: AudioContext | null = null;
let sharedSportDriveCurve: Float32Array | null = null;

function getPassByNoiseBuffer(ctx: AudioContext): AudioBuffer {
  if (sharedPassByNoiseBuffer && sharedPassByNoiseBuffer.sampleRate === ctx.sampleRate && sharedPassByNoiseBuffer.duration >= 4.0) {
    return sharedPassByNoiseBuffer;
  }
  const durationSec = 4.2;
  const length = Math.floor(ctx.sampleRate * durationSec);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let b0 = 0;
  let b1 = 0;
  let b2 = 0;
  let b3 = 0;
  let b4 = 0;
  let b5 = 0;
  let b6 = 0;
  for (let i = 0; i < length; i++) {
    const white = Math.random() * 2 - 1;
    b0 = 0.99886 * b0 + white * 0.0555179;
    b1 = 0.99332 * b1 + white * 0.0750759;
    b2 = 0.96900 * b2 + white * 0.1538520;
    b3 = 0.86650 * b3 + white * 0.3104856;
    b4 = 0.55000 * b4 + white * 0.5329522;
    b5 = -0.7616 * b5 - white * 0.0168980;
    data[i] = clamp((b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.34, -0.9, 0.9);
    b6 = white * 0.115926;
  }
  sharedPassByNoiseBuffer = buffer;
  return buffer;
}

function getPassByOutputNode(ctx: AudioContext): AudioNode {
  if (sharedPassByCompressor && sharedPassByCompressorCtx === ctx) {
    return sharedPassByCompressor;
  }
  try {
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.setValueAtTime(-14, ctx.currentTime);
    comp.knee.setValueAtTime(22, ctx.currentTime);
    comp.ratio.setValueAtTime(4.5, ctx.currentTime);
    comp.attack.setValueAtTime(0.015, ctx.currentTime);
    comp.release.setValueAtTime(0.24, ctx.currentTime);
    comp.connect(ctx.destination);
    sharedPassByCompressor = comp;
    sharedPassByCompressorCtx = ctx;
    return comp;
  } catch {
    return ctx.destination;
  }
}

function getSportDriveCurve(): Float32Array<ArrayBuffer> {
  if (sharedSportDriveCurve) return sharedSportDriveCurve as Float32Array<ArrayBuffer>;
  const samples = 256;
  const curve = new Float32Array(new ArrayBuffer(samples * 4));
  // Warm, smooth saturation instead of harsh clipping
  const k = 2.6;
  for (let i = 0; i < samples; i++) {
    const x = (i * 2) / samples - 1;
    curve[i] = Math.tanh(x * k) / Math.tanh(k);
  }
  sharedSportDriveCurve = curve;
  return curve;
}

export type PassingTrafficVehicleKind = 'standard' | 'heavy' | 'sport' | 'motorcycle';

export interface PassingTrafficWhooshOptions {
  kind?: PassingTrafficVehicleKind;
  /** Travel direction along stereo field: +1 (left -> right), -1 (right -> left) */
  panDir?: number;
  /** Distance proximity scalar: 0.25 (far) .. 1 (very close) */
  proximity?: number;
  /** Number of staggered loud sports cars to layer when kind === 'sport' */
  sportLayerCount?: number;
  /** Deterministic seed for picking exhaust profiles */
  seed?: number;
}

type SportExhaustProfile = 'v8' | 'v10' | 'flat6' | 'turbo';
const SPORT_PROFILES: SportExhaustProfile[] = ['v8', 'v10', 'flat6', 'turbo'];

function scheduleExhaustPop(
  ctx: AudioContext,
  destination: AudioNode,
  startTime: number,
  noiseBuffer: AudioBuffer,
  gainAmount: number
): void {
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer;
  const hp = ctx.createBiquadFilter();
  hp.type = 'bandpass';
  hp.frequency.setValueAtTime(380 + Math.random() * 280, startTime);
  hp.Q.setValueAtTime(1.1, startTime);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, startTime);
  g.gain.linearRampToValueAtTime(Math.max(0.0002, gainAmount), startTime + 0.016);
  g.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.14);
  src.connect(hp);
  hp.connect(g);
  g.connect(destination);
  src.start(startTime, Math.random() * 1.4, 0.18);
}

function scheduleSingleTrafficPassVoice(params: {
  ctx: AudioContext;
  output: AudioNode;
  noiseBuffer: AudioBuffer;
  startTime: number;
  duration: number;
  startPan: number;
  endPan: number;
  volumeScale: number;
  speedNorm: number;
  voiceType: 'standard' | 'heavy' | 'motorcycle' | SportExhaustProfile;
}): void {
  const {
    ctx,
    output,
    noiseBuffer,
    startTime,
    duration,
    startPan,
    endPan,
    volumeScale,
    speedNorm,
    voiceType,
  } = params;
  const isSport =
    voiceType === 'v8' ||
    voiceType === 'v10' ||
    voiceType === 'flat6' ||
    voiceType === 'turbo';
  const peakTime = startTime + duration * 0.45;
  const endTime = startTime + duration;

  // Smooth bell-shaped envelope (gentle fade-in and long natural fade-out)
  const voiceGain = ctx.createGain();
  voiceGain.gain.setValueAtTime(0.0001, startTime);
  voiceGain.gain.linearRampToValueAtTime(Math.max(0.0004, volumeScale * 0.55), startTime + duration * 0.25);
  voiceGain.gain.linearRampToValueAtTime(Math.max(0.0004, volumeScale), peakTime);
  voiceGain.gain.linearRampToValueAtTime(Math.max(0.0003, volumeScale * 0.48), startTime + duration * 0.68);
  voiceGain.gain.exponentialRampToValueAtTime(0.0001, endTime);

  // Warmth filter to eliminate harsh high-frequency hiss
  const warmthLp = ctx.createBiquadFilter();
  warmthLp.type = 'lowpass';
  warmthLp.frequency.setValueAtTime(isSport ? 2800 : voiceType === 'heavy' ? 900 : 1450, startTime);
  warmthLp.Q.setValueAtTime(0.5, startTime);
  voiceGain.connect(warmthLp);

  if (typeof ctx.createStereoPanner === 'function') {
    const panner = ctx.createStereoPanner();
    panner.pan.setValueAtTime(clamp(startPan, -0.88, 0.88), startTime);
    panner.pan.linearRampToValueAtTime(clamp(endPan, -0.88, 0.88), endTime);
    warmthLp.connect(panner);
    panner.connect(output);
  } else {
    warmthLp.connect(output);
  }

  // 1. Silky, wide tire/air Doppler whoosh
  const noiseSrc = ctx.createBufferSource();
  noiseSrc.buffer = noiseBuffer;
  const noiseFilter = ctx.createBiquadFilter();
  noiseFilter.type = 'bandpass';
  const baseNoiseFreq =
    voiceType === 'heavy'
      ? 185 + speedNorm * 95
      : isSport
        ? 410 + speedNorm * 280
        : voiceType === 'motorcycle'
          ? 440 + speedNorm * 230
          : 300 + speedNorm * 160;
  noiseFilter.frequency.setValueAtTime(baseNoiseFreq * 1.28, startTime);
  noiseFilter.frequency.exponentialRampToValueAtTime(baseNoiseFreq * 0.94, peakTime);
  noiseFilter.frequency.exponentialRampToValueAtTime(baseNoiseFreq * 0.52, endTime);
  // Wider Q sounds like natural soft rushing air instead of a sharp whistle
  noiseFilter.Q.setValueAtTime(
    voiceType === 'heavy' ? 0.58 : isSport ? 0.82 : voiceType === 'motorcycle' ? 0.72 : 0.65,
    startTime
  );

  const noiseGain = ctx.createGain();
  noiseGain.gain.setValueAtTime(
    voiceType === 'heavy' ? 0.78 : isSport ? 0.56 : 0.72,
    startTime
  );
  noiseSrc.connect(noiseFilter);
  noiseFilter.connect(noiseGain);
  noiseGain.connect(voiceGain);
  noiseSrc.start(startTime, Math.random() * 0.6, Math.min(4.1, duration + 0.08));

  // 2. Mellow, warm engine & exhaust tone with gentle Doppler glide
  const pitchCfg: Record<
    typeof voiceType,
    { f1: number; drop: number; ratio2: number; lp: number; engineMix: number; wave1: OscillatorType; wave2: OscillatorType; q: number }
  > = {
    standard: { f1: 74 + speedNorm * 24, drop: 0.78, ratio2: 2.0, lp: 280, engineMix: 0.14, wave1: 'sine', wave2: 'triangle', q: 0.7 },
    heavy: { f1: 46 + speedNorm * 14, drop: 0.8, ratio2: 1.5, lp: 190, engineMix: 0.22, wave1: 'triangle', wave2: 'sine', q: 0.75 },
    motorcycle: { f1: 145 + speedNorm * 62, drop: 0.71, ratio2: 1.5, lp: 620, engineMix: 0.17, wave1: 'triangle', wave2: 'sine', q: 0.85 },
    v8: { f1: 88 + speedNorm * 36, drop: 0.7, ratio2: 1.5, lp: 720, engineMix: 0.44, wave1: 'sawtooth', wave2: 'triangle', q: 1.6 },
    v10: { f1: 158 + speedNorm * 72, drop: 0.66, ratio2: 1.5, lp: 1550, engineMix: 0.36, wave1: 'sawtooth', wave2: 'triangle', q: 1.7 },
    flat6: { f1: 132 + speedNorm * 58, drop: 0.68, ratio2: 2.0, lp: 1300, engineMix: 0.38, wave1: 'sawtooth', wave2: 'sine', q: 1.5 },
    turbo: { f1: 112 + speedNorm * 48, drop: 0.7, ratio2: 1.98, lp: 1050, engineMix: 0.36, wave1: 'sawtooth', wave2: 'triangle', q: 1.5 },
  };
  const cfg = pitchCfg[voiceType];

  const osc1 = ctx.createOscillator();
  osc1.type = cfg.wave1;
  osc1.frequency.setValueAtTime(cfg.f1 * 1.09, startTime);
  osc1.frequency.exponentialRampToValueAtTime(cfg.f1, peakTime);
  osc1.frequency.exponentialRampToValueAtTime(Math.max(24, cfg.f1 * cfg.drop), endTime);

  const osc2 = ctx.createOscillator();
  osc2.type = cfg.wave2;
  osc2.frequency.setValueAtTime(cfg.f1 * cfg.ratio2 * 1.09, startTime);
  osc2.frequency.exponentialRampToValueAtTime(cfg.f1 * cfg.ratio2, peakTime);
  osc2.frequency.exponentialRampToValueAtTime(
    Math.max(36, cfg.f1 * cfg.ratio2 * cfg.drop),
    endTime
  );

  const engineLp = ctx.createBiquadFilter();
  engineLp.type = 'lowpass';
  engineLp.frequency.setValueAtTime(cfg.lp * 1.25, startTime);
  engineLp.frequency.exponentialRampToValueAtTime(cfg.lp * 0.56, endTime);
  engineLp.Q.setValueAtTime(cfg.q, startTime);

  const engineGain = ctx.createGain();
  engineGain.gain.setValueAtTime(cfg.engineMix, startTime);

  osc1.connect(engineLp);
  osc2.connect(engineLp);

  if (isSport) {
    const shaper = ctx.createWaveShaper();
    shaper.curve = getSportDriveCurve();
    shaper.oversample = '2x';
    engineLp.connect(shaper);
    shaper.connect(engineGain);

    // Softer, warmer exhaust burbles/pops on lift-off
    scheduleExhaustPop(ctx, voiceGain, peakTime + 0.18, noiseBuffer, 0.24);
    if (voiceType === 'turbo' || voiceType === 'v8' || Math.random() < 0.65) {
      scheduleExhaustPop(ctx, voiceGain, peakTime + 0.36, noiseBuffer, 0.18);
    }
    if (voiceType === 'turbo' && Math.random() < 0.55) {
      const turboOsc = ctx.createOscillator();
      turboOsc.type = 'sine';
      turboOsc.frequency.setValueAtTime(1250 + speedNorm * 420, startTime);
      turboOsc.frequency.exponentialRampToValueAtTime(720, endTime);
      const turboGain = ctx.createGain();
      turboGain.gain.setValueAtTime(0.0001, startTime);
      turboGain.gain.linearRampToValueAtTime(0.045, peakTime);
      turboGain.gain.exponentialRampToValueAtTime(0.0001, endTime);
      turboOsc.connect(turboGain);
      turboGain.connect(voiceGain);
      turboOsc.start(startTime);
      turboOsc.stop(endTime + 0.04);
    }
  } else {
    engineLp.connect(engineGain);
  }

  engineGain.connect(voiceGain);
  osc1.start(startTime);
  osc2.start(startTime);
  osc1.stop(endTime + 0.05);
  osc2.stop(endTime + 0.05);
}

/**
 * Plays a smooth, warm, longer stereo-panned Doppler pass-by sound when street traffic passes by.
 * Regular cars, trucks, and motorcycles have mellow non-aggressive tones;
 * sports cars trigger a richer, louder multi-car staggered convoy pass-by.
 */
export function playPassingTrafficWhooshSfx(
  stereoPan: number,
  speedNorm = 0.6,
  isHeavyVehicle = false,
  options?: PassingTrafficWhooshOptions
): void {
  const ambientVol = getAudioChannelGain('ambient');
  if (ambientVol <= 0) return;
  const ctx = getAudioCtx();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const noiseBuffer = getPassByNoiseBuffer(ctx);
    const output = getPassByOutputNode(ctx);
    const kind: PassingTrafficVehicleKind =
      options?.kind ?? (isHeavyVehicle ? 'heavy' : 'standard');
    const proximity = clamp(options?.proximity ?? 0.78, 0.25, 1);
    const panDir = options?.panDir && options.panDir !== 0 ? Math.sign(options.panDir) : stereoPan >= 0 ? -1 : 1;
    const spd = clamp(speedNorm, 0.2, 1);

    if (kind === 'sport') {
      const layerCount = clamp(options?.sportLayerCount ?? 3, 2, 3);
      const baseSeed = Math.abs(Math.round(options?.seed ?? Math.random() * 100));
      for (let i = 0; i < layerCount; i++) {
        const delay = i === 0 ? 0 : i * (0.28 + Math.random() * 0.14);
        const profile = SPORT_PROFILES[(baseSeed + i) % SPORT_PROFILES.length];
        const dir = i === 2 && Math.random() < 0.3 ? -panDir : panDir;
        const startPan = clamp(stereoPan - dir * 0.56, -0.86, 0.86);
        const endPan = clamp(stereoPan + dir * 0.64, -0.86, 0.86);
        const duration = 2.05 - spd * 0.3 + Math.random() * 0.28;
        const layerAtten = i === 0 ? 1 : i === 1 ? 0.84 : 0.72;
        const vol = clamp((0.28 + spd * 0.16) * proximity * layerAtten, 0.05, 0.52) * ambientVol;
        scheduleSingleTrafficPassVoice({
          ctx,
          output,
          noiseBuffer,
          startTime: now + delay,
          duration,
          startPan,
          endPan,
          volumeScale: vol,
          speedNorm: clamp(spd + (i === 0 ? 0.1 : 0.02), 0.3, 1),
          voiceType: profile,
        });
      }
      return;
    }

    const startPan = clamp(stereoPan - panDir * 0.48, -0.84, 0.84);
    const endPan = clamp(stereoPan + panDir * 0.54, -0.84, 0.84);
    // Longer, smoother, relaxing pass-by durations
    const duration =
      kind === 'heavy'
        ? 3.15 - spd * 0.42
        : kind === 'motorcycle'
          ? 1.92 - spd * 0.28
          : 2.25 - spd * 0.34;
    const baseVol = kind === 'heavy' ? 0.2 : kind === 'motorcycle' ? 0.16 : 0.15;
    const vol = clamp((baseVol + spd * 0.08) * proximity, 0.035, 0.3) * ambientVol;

    scheduleSingleTrafficPassVoice({
      ctx,
      output,
      noiseBuffer,
      startTime: now,
      duration,
      startPan,
      endPan,
      volumeScale: vol,
      speedNorm: spd,
      voiceType: kind,
    });
  } catch {
    // Ignore audio errors silently
  }
}

export function playLiveSfx(kind: LiveSfxKind): void {
  const channelVol = kind === 'engine' ? getAudioChannelGain('engine') : getAudioChannelGain('sfx');
  if (channelVol <= 0) return;
  const ctx = getAudioCtx();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const outBus = ctx.createGain();
    outBus.gain.setValueAtTime(channelVol, now);
    outBus.connect(ctx.destination);
    const dest = outBus;

    if (kind === 'door' || kind === 'door_open' || kind === 'door_close') {
      const isClosing = kind === 'door_close';
      // 1. Soft metallic handle latch click
      const latchOsc = ctx.createOscillator();
      const latchGain = ctx.createGain();
      latchOsc.type = 'triangle';
      latchOsc.frequency.setValueAtTime(isClosing ? 540 : 680, now);
      latchOsc.frequency.exponentialRampToValueAtTime(isClosing ? 260 : 420, now + 0.035);
      latchGain.gain.setValueAtTime(0.032, now);
      latchGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.04);
      latchOsc.connect(latchGain);
      latchGain.connect(dest);
      latchOsc.start(now);
      latchOsc.stop(now + 0.045);

      // 2. Warm wooden door frame resonance
      const woodOsc = ctx.createOscillator();
      const woodFilter = ctx.createBiquadFilter();
      const woodGain = ctx.createGain();
      woodOsc.type = 'sine';
      woodFilter.type = 'lowpass';
      woodFilter.frequency.setValueAtTime(360, now);
      woodOsc.frequency.setValueAtTime(isClosing ? 165 : 142, now + 0.018);
      woodOsc.frequency.exponentialRampToValueAtTime(isClosing ? 92 : 188, now + 0.14);
      woodGain.gain.setValueAtTime(0.0001, now);
      woodGain.gain.linearRampToValueAtTime(0.052, now + 0.025);
      woodGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.15);
      woodOsc.connect(woodFilter);
      woodFilter.connect(woodGain);
      woodGain.connect(dest);
      woodOsc.start(now + 0.015);
      woodOsc.stop(now + 0.16);
    } else if (kind === 'shop_bell') {
      // Pleasant warm shop entrance chime (E5 -> G#5 bell + soft door latch)
      playLiveSfx('door_open');
      const bellNotes = [659.25, 830.61];
      bellNotes.forEach((freq, i) => {
        const t0 = now + 0.03 + i * 0.085;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, t0);
        gain.gain.setValueAtTime(0.0001, t0);
        gain.gain.linearRampToValueAtTime(0.045, t0 + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.38);
        osc.connect(gain);
        gain.connect(dest);
        osc.start(t0);
        osc.stop(t0 + 0.4);
      });
    } else if (kind === 'car_door') {
      // Solid, cushioned luxury car door thump
      const thumpOsc = ctx.createOscillator();
      const thumpGain = ctx.createGain();
      thumpOsc.type = 'sine';
      thumpOsc.frequency.setValueAtTime(135, now);
      thumpOsc.frequency.exponentialRampToValueAtTime(52, now + 0.11);
      thumpGain.gain.setValueAtTime(0.075, now);
      thumpGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.125);
      thumpOsc.connect(thumpGain);
      thumpGain.connect(dest);
      thumpOsc.start(now);
      thumpOsc.stop(now + 0.13);
    } else if (kind === 'engine') {
      // Warm, low-pass filtered engine starter & idle purr
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc1.type = 'sawtooth';
      osc2.type = 'triangle';
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(280, now);
      filter.frequency.linearRampToValueAtTime(420, now + 0.18);
      filter.frequency.exponentialRampToValueAtTime(210, now + 0.42);

      osc1.frequency.setValueAtTime(64, now);
      osc1.frequency.exponentialRampToValueAtTime(128, now + 0.19);
      osc1.frequency.exponentialRampToValueAtTime(82, now + 0.42);

      osc2.frequency.setValueAtTime(96, now);
      osc2.frequency.exponentialRampToValueAtTime(192, now + 0.19);
      osc2.frequency.exponentialRampToValueAtTime(123, now + 0.42);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.055, now + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.44);

      osc1.connect(filter);
      osc2.connect(filter);
      filter.connect(gain);
      gain.connect(dest);
      osc1.start(now);
      osc2.start(now);
      osc1.stop(now + 0.45);
      osc2.stop(now + 0.45);
    } else if (kind === 'horn') {
      // Realistic European dual-tone car horn (F4 + A4 warm chord through lowpass filter)
      const freqs = [349.23, 440.0];
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1350, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.042, now + 0.015);
      gain.gain.setValueAtTime(0.042, now + 0.14);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.21);
      filter.connect(gain);
      gain.connect(dest);

      freqs.forEach((f) => {
        const osc = ctx.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(f, now);
        osc.connect(filter);
        osc.start(now);
        osc.stop(now + 0.22);
      });
    } else if (kind === 'turn_tick') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(980, now);
      osc.frequency.exponentialRampToValueAtTime(520, now + 0.018);
      gain.gain.setValueAtTime(0.025, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.02);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(now);
      osc.stop(now + 0.022);
    } else if (kind === 'blinker_switch') {
      // Crisp automotive stalk/hazard button mechanical snap
      const snapOsc = ctx.createOscillator();
      const snapGain = ctx.createGain();
      snapOsc.type = 'triangle';
      snapOsc.frequency.setValueAtTime(1450, now);
      snapOsc.frequency.exponentialRampToValueAtTime(480, now + 0.022);
      snapGain.gain.setValueAtTime(0.048, now);
      snapGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.026);
      snapOsc.connect(snapGain);
      snapGain.connect(dest);
      snapOsc.start(now);
      snapOsc.stop(now + 0.028);

      const noiseSrc = ctx.createBufferSource();
      noiseSrc.buffer = getPinkNoiseBuffer(ctx);
      const filter = ctx.createBiquadFilter();
      const nGain = ctx.createGain();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(2200, now);
      filter.Q.setValueAtTime(2.6, now);
      nGain.gain.setValueAtTime(0.036, now);
      nGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.018);
      noiseSrc.connect(filter);
      filter.connect(nGain);
      nGain.connect(dest);
      noiseSrc.start(now, Math.random(), 0.024);
    } else if (kind === 'blinker_tick' || kind === 'blinker_tock') {
      // Authentic cabin turn-signal relay click (warm tick on engage, slightly lower tock on release)
      const isTick = kind === 'blinker_tick';

      const clickOsc = ctx.createOscillator();
      const clickGain = ctx.createGain();
      clickOsc.type = 'triangle';
      clickOsc.frequency.setValueAtTime(isTick ? 1140 : 840, now);
      clickOsc.frequency.exponentialRampToValueAtTime(isTick ? 420 : 305, now + 0.025);
      clickGain.gain.setValueAtTime(isTick ? 0.115 : 0.09, now);
      clickGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.03);
      clickOsc.connect(clickGain);
      clickGain.connect(dest);
      clickOsc.start(now);
      clickOsc.stop(now + 0.032);

      const bodyOsc = ctx.createOscillator();
      const bodyFilter = ctx.createBiquadFilter();
      const bodyGain = ctx.createGain();
      bodyOsc.type = 'sine';
      bodyFilter.type = 'lowpass';
      bodyFilter.frequency.setValueAtTime(isTick ? 480 : 380, now);
      bodyOsc.frequency.setValueAtTime(isTick ? 275 : 205, now);
      bodyOsc.frequency.exponentialRampToValueAtTime(isTick ? 118 : 90, now + 0.034);
      bodyGain.gain.setValueAtTime(isTick ? 0.095 : 0.075, now);
      bodyGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.038);
      bodyOsc.connect(bodyFilter);
      bodyFilter.connect(bodyGain);
      bodyGain.connect(dest);
      bodyOsc.start(now);
      bodyOsc.stop(now + 0.042);

      const noiseSrc = ctx.createBufferSource();
      noiseSrc.buffer = getPinkNoiseBuffer(ctx);
      const nFilter = ctx.createBiquadFilter();
      const nGain = ctx.createGain();
      nFilter.type = 'bandpass';
      nFilter.frequency.setValueAtTime(isTick ? 1950 : 1450, now);
      nFilter.Q.setValueAtTime(3.2, now);
      nGain.gain.setValueAtTime(isTick ? 0.062 : 0.046, now);
      nGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.016);
      noiseSrc.connect(nFilter);
      nFilter.connect(nGain);
      nGain.connect(dest);
      noiseSrc.start(now, Math.random(), 0.022);
    } else if (kind === 'brake_soft') {
      const noiseSrc = ctx.createBufferSource();
      noiseSrc.buffer = getPinkNoiseBuffer(ctx);
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(680, now);
      filter.Q.setValueAtTime(1.8, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.02, now + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
      noiseSrc.connect(filter);
      filter.connect(gain);
      gain.connect(dest);
      noiseSrc.start(now, Math.random(), 0.18);
    } else if (kind === 'lock_hit') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(640, now);
      osc.frequency.exponentialRampToValueAtTime(960, now + 0.085);
      gain.gain.setValueAtTime(0.055, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.095);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(now);
      osc.stop(now + 0.1);
    } else if (kind === 'lock_miss') {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(420, now);
      osc.frequency.setValueAtTime(210, now);
      osc.frequency.exponentialRampToValueAtTime(125, now + 0.15);
      gain.gain.setValueAtTime(0.055, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(dest);
      osc.start(now);
      osc.stop(now + 0.17);
    } else if (kind === 'success') {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((f, idx) => {
        const t0 = now + idx * 0.065;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, t0);
        gain.gain.setValueAtTime(0.0001, t0);
        gain.gain.linearRampToValueAtTime(0.05, t0 + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.24);
        osc.connect(gain);
        gain.connect(dest);
        osc.start(t0);
        osc.stop(t0 + 0.26);
      });
    } else if (kind === 'cash') {
      const notes = [880, 1174.66, 1318.51];
      notes.forEach((f, idx) => {
        const t0 = now + idx * 0.055;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, t0);
        gain.gain.setValueAtTime(0.0001, t0);
        gain.gain.linearRampToValueAtTime(0.052, t0 + 0.008);
        gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.22);
        osc.connect(gain);
        gain.connect(dest);
        osc.start(t0);
        osc.stop(t0 + 0.24);
      });
    } else if (kind === 'alarm') {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1100, now);
      osc.frequency.setValueAtTime(680, now);
      osc.frequency.setValueAtTime(490, now + 0.14);
      osc.frequency.setValueAtTime(680, now + 0.28);
      osc.frequency.setValueAtTime(490, now + 0.42);
      gain.gain.setValueAtTime(0.048, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.56);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(dest);
      osc.start(now);
      osc.stop(now + 0.58);
    } else if (kind === 'gunshot') {
      // Sharp muzzle crack + low-end punch + short echo tail
      const crackNoise = ctx.createBufferSource();
      crackNoise.buffer = getPinkNoiseBuffer(ctx);
      const crackFilter = ctx.createBiquadFilter();
      crackFilter.type = 'bandpass';
      crackFilter.frequency.setValueAtTime(1450, now);
      crackFilter.frequency.exponentialRampToValueAtTime(260, now + 0.28);
      crackFilter.Q.setValueAtTime(0.9, now);
      const crackGain = ctx.createGain();
      crackGain.gain.setValueAtTime(0.14, now);
      crackGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.34);
      crackNoise.connect(crackFilter);
      crackFilter.connect(crackGain);
      crackGain.connect(dest);
      crackNoise.start(now, 0.1, 0.36);

      const punchOsc = ctx.createOscillator();
      const punchGain = ctx.createGain();
      punchOsc.type = 'triangle';
      punchOsc.frequency.setValueAtTime(170, now);
      punchOsc.frequency.exponentialRampToValueAtTime(38, now + 0.14);
      punchGain.gain.setValueAtTime(0.11, now);
      punchGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
      punchOsc.connect(punchGain);
      punchGain.connect(dest);
      punchOsc.start(now);
      punchOsc.stop(now + 0.17);
    } else if (kind === 'knife_slash') {
      // Quick metallic blade swish + sharp impact
      const swishNoise = ctx.createBufferSource();
      swishNoise.buffer = getPinkNoiseBuffer(ctx);
      const swishFilter = ctx.createBiquadFilter();
      swishFilter.type = 'highpass';
      swishFilter.frequency.setValueAtTime(2100, now);
      swishFilter.frequency.exponentialRampToValueAtTime(720, now + 0.12);
      const swishGain = ctx.createGain();
      swishGain.gain.setValueAtTime(0.001, now);
      swishGain.gain.linearRampToValueAtTime(0.075, now + 0.025);
      swishGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
      swishNoise.connect(swishFilter);
      swishFilter.connect(swishGain);
      swishGain.connect(dest);
      swishNoise.start(now, 0.4, 0.16);

      const hitOsc = ctx.createOscillator();
      const hitGain = ctx.createGain();
      hitOsc.type = 'sine';
      hitOsc.frequency.setValueAtTime(210, now + 0.03);
      hitOsc.frequency.exponentialRampToValueAtTime(68, now + 0.11);
      hitGain.gain.setValueAtTime(0.055, now + 0.03);
      hitGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);
      hitOsc.connect(hitGain);
      hitGain.connect(dest);
      hitOsc.start(now + 0.03);
      hitOsc.stop(now + 0.13);
    } else if (kind === 'punch') {
      // Heavy blunt strike thud
      const thudOsc = ctx.createOscillator();
      const thudGain = ctx.createGain();
      thudOsc.type = 'sine';
      thudOsc.frequency.setValueAtTime(145, now);
      thudOsc.frequency.exponentialRampToValueAtTime(42, now + 0.13);
      thudGain.gain.setValueAtTime(0.095, now);
      thudGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.15);
      thudOsc.connect(thudGain);
      thudGain.connect(dest);
      thudOsc.start(now);
      thudOsc.stop(now + 0.16);

      const slapNoise = ctx.createBufferSource();
      slapNoise.buffer = getPinkNoiseBuffer(ctx);
      const slapFilter = ctx.createBiquadFilter();
      slapFilter.type = 'lowpass';
      slapFilter.frequency.setValueAtTime(580, now);
      const slapGain = ctx.createGain();
      slapGain.gain.setValueAtTime(0.06, now);
      slapGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);
      slapNoise.connect(slapFilter);
      slapFilter.connect(slapGain);
      slapGain.connect(dest);
      slapNoise.start(now, 0.7, 0.1);
    }
  } catch {
    // Ignore audio failures silently
  }
}

function ensureAmbientNodes(ctx: AudioContext): AmbientLoopNodes {
  if (ambientNodes) return ambientNodes;
  const noiseBuf = getPinkNoiseBuffer(ctx);
  const psyAmbientDest = createPsyFilterInsert(ctx, ctx.destination);

  // 1. Distant street traffic & road hum
  const trafficSource = ctx.createBufferSource();
  trafficSource.buffer = noiseBuf;
  trafficSource.loop = true;
  const trafficFilter = ctx.createBiquadFilter();
  trafficFilter.type = 'bandpass';
  trafficFilter.frequency.value = 285;
  trafficFilter.Q.value = 0.58;
  const trafficGain = ctx.createGain();
  trafficGain.gain.value = 0;
  trafficSource.connect(trafficFilter);
  trafficFilter.connect(trafficGain);
  trafficGain.connect(psyAmbientDest);
  trafficSource.start(0, Math.random() * 1.2);

  // 2. Smooth player vehicle engine purr (dual warm oscillators + lowpass)
  const engineOsc1 = ctx.createOscillator();
  const engineOsc2 = ctx.createOscillator();
  engineOsc1.type = 'triangle';
  engineOsc2.type = 'sine';
  engineOsc1.frequency.value = 58;
  engineOsc2.frequency.value = 116;
  const engineFilter = ctx.createBiquadFilter();
  engineFilter.type = 'lowpass';
  engineFilter.frequency.value = 190;
  const engineGain = ctx.createGain();
  engineGain.gain.value = 0;
  engineOsc1.connect(engineFilter);
  engineOsc2.connect(engineFilter);
  engineFilter.connect(engineGain);
  engineGain.connect(psyAmbientDest);
  engineOsc1.start();
  engineOsc2.start();

  // 3. Smooth tire rolling hum while driving
  const tireSource = ctx.createBufferSource();
  tireSource.buffer = noiseBuf;
  tireSource.loop = true;
  const tireFilter = ctx.createBiquadFilter();
  tireFilter.type = 'bandpass';
  tireFilter.frequency.value = 380;
  tireFilter.Q.value = 1.1;
  const tireGain = ctx.createGain();
  tireGain.gain.value = 0;
  tireSource.connect(tireFilter);
  tireFilter.connect(tireGain);
  tireGain.connect(psyAmbientDest);
  tireSource.start(0, Math.random() * 1.5);

  // 4. Nature soundscape (Baltic sea waves, park/mountain breeze)
  const natureSource = ctx.createBufferSource();
  natureSource.buffer = noiseBuf;
  natureSource.loop = true;
  const natureFilter = ctx.createBiquadFilter();
  natureFilter.type = 'lowpass';
  natureFilter.frequency.value = 420;
  const natureGain = ctx.createGain();
  natureGain.gain.value = 0;
  natureSource.connect(natureFilter);
  natureFilter.connect(natureGain);
  natureGain.connect(psyAmbientDest);
  natureSource.start(0, Math.random() * 2.0);

  // 4b. Forest canopy foliage rustle ("szum liści i koron drzew w lesie")
  const forestLeavesSource = ctx.createBufferSource();
  forestLeavesSource.buffer = noiseBuf;
  forestLeavesSource.loop = true;
  const forestLeavesFilter = ctx.createBiquadFilter();
  forestLeavesFilter.type = 'bandpass';
  forestLeavesFilter.frequency.value = 1480;
  forestLeavesFilter.Q.value = 0.72;
  const forestLeavesGain = ctx.createGain();
  forestLeavesGain.gain.value = 0;
  forestLeavesSource.connect(forestLeavesFilter);
  forestLeavesFilter.connect(forestLeavesGain);
  forestLeavesGain.connect(psyAmbientDest);
  forestLeavesSource.start(0, Math.random() * 2.3);

  // 5. Police Wail / Yelp emergency siren synthesizer (warmed horn-filtered dual oscillators + LFO)
  const sirenCarrier1 = ctx.createOscillator();
  sirenCarrier1.type = 'sawtooth';
  sirenCarrier1.frequency.value = 960;

  const sirenCarrier2 = ctx.createOscillator();
  sirenCarrier2.type = 'triangle';
  sirenCarrier2.frequency.value = 960;

  const sirenMix1 = ctx.createGain();
  sirenMix1.gain.value = 0.55;
  const sirenMix2 = ctx.createGain();
  sirenMix2.gain.value = 0.45;

  const sirenLfo = ctx.createOscillator();
  sirenLfo.type = 'sine';
  sirenLfo.frequency.value = 0.36;

  const sirenLfoDepth = ctx.createGain();
  sirenLfoDepth.gain.value = 340;
  sirenLfo.connect(sirenLfoDepth);
  sirenLfoDepth.connect(sirenCarrier1.frequency);
  sirenLfoDepth.connect(sirenCarrier2.frequency);

  const sirenHornFilter = ctx.createBiquadFilter();
  sirenHornFilter.type = 'lowpass';
  sirenHornFilter.frequency.value = 1850;
  sirenHornFilter.Q.value = 1.65;

  const sirenPanner = typeof ctx.createStereoPanner === 'function' ? ctx.createStereoPanner() : null;
  const sirenGain = ctx.createGain();
  sirenGain.gain.value = 0;

  sirenCarrier1.connect(sirenMix1);
  sirenCarrier2.connect(sirenMix2);
  sirenMix1.connect(sirenHornFilter);
  sirenMix2.connect(sirenHornFilter);
  if (sirenPanner) {
    sirenHornFilter.connect(sirenPanner);
    sirenPanner.connect(sirenGain);
  } else {
    sirenHornFilter.connect(sirenGain);
  }
  sirenGain.connect(psyAmbientDest);

  sirenCarrier1.start();
  sirenCarrier2.start();
  sirenLfo.start();

  ambientNodes = {
    trafficSource,
    trafficFilter,
    trafficGain,
    engineOsc1,
    engineOsc2,
    engineFilter,
    engineGain,
    tireSource,
    tireFilter,
    tireGain,
    natureSource,
    natureFilter,
    natureGain,
    forestLeavesSource,
    forestLeavesFilter,
    forestLeavesGain,
    sirenCarrier1,
    sirenCarrier2,
    sirenLfo,
    sirenLfoDepth,
    sirenHornFilter,
    sirenPanner,
    sirenGain,
    sirenStartedAtSec: ctx.currentTime,
    wasSirenActive: false,
  };
  return ambientNodes;
}

function connectWithOptionalPan(
  ctx: AudioContext,
  node: AudioNode,
  panValue: number
): void {
  if (typeof ctx.createStereoPanner === 'function') {
    const panner = ctx.createStereoPanner();
    panner.pan.value = clamp(panValue, -0.82, 0.82);
    node.connect(panner);
    panner.connect(ctx.destination);
  } else {
    node.connect(ctx.destination);
  }
}

function playPleasantBirdChirp(
  ctx: AudioContext,
  ambientVol: number,
  forestBoost = 1
): void {
  if (ambientVol <= 0) return;
  try {
    const now = ctx.currentTime;
    const pan = (Math.random() - 0.5) * 1.4;
    const speciesRoll = Math.random();
    const volScale = clamp(forestBoost, 0.7, 1.85);

    if (speciesRoll < 0.48) {
      // Sikorka / wróbel: brisk 2-3 bright chirps
      const base = 2150 + Math.random() * 850;
      const count = Math.random() < 0.45 ? 3 : 2;
      for (let idx = 0; idx < count; idx++) {
        const t0 = now + idx * (0.08 + Math.random() * 0.03);
        const f = base * (idx === 1 ? 1.15 : 1 + idx * 0.05);
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, t0);
        osc.frequency.exponentialRampToValueAtTime(f * 1.16, t0 + 0.055);
        gain.gain.setValueAtTime(0.0001, t0);
        gain.gain.linearRampToValueAtTime(Math.max(0.0002, 0.011 * ambientVol * volScale), t0 + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.075);
        osc.connect(gain);
        connectWithOptionalPan(ctx, gain, pan);
        osc.start(t0);
        osc.stop(t0 + 0.085);
      }
    } else {
      // Kos / drozd śpiewak: warm fluted 4-note woodland phrase
      const motifBase = 1280 + Math.random() * 440;
      const ratios = [1, 1.18, 1.34, 1.12];
      let cursor = now;
      for (let i = 0; i < ratios.length; i++) {
        const dur = i === 3 ? 0.19 : 0.105;
        const fStart = motifBase * ratios[i];
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(fStart, cursor);
        osc.frequency.exponentialRampToValueAtTime(
          fStart * (i === 2 ? 1.09 : 0.94),
          cursor + dur
        );
        const lpf = ctx.createBiquadFilter();
        lpf.type = 'lowpass';
        lpf.frequency.value = 3200;
        gain.gain.setValueAtTime(0.0001, cursor);
        gain.gain.linearRampToValueAtTime(Math.max(0.0002, 0.0095 * ambientVol * volScale), cursor + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, cursor + dur);
        osc.connect(lpf);
        lpf.connect(gain);
        connectWithOptionalPan(ctx, gain, pan);
        osc.start(cursor);
        osc.stop(cursor + dur + 0.015);
        cursor += dur + 0.035;
      }
    }
  } catch {
    // Ignore
  }
}

function playForestCuckooCall(ctx: AudioContext, ambientVol: number): void {
  if (ambientVol <= 0) return;
  try {
    const now = ctx.currentTime;
    const pan = (Math.random() - 0.5) * 1.5;
    const notes = [
      { f: 760, delay: 0, dur: 0.13 },
      { f: 605, delay: 0.21, dur: 0.19 },
    ];
    for (const n of notes) {
      const t0 = now + n.delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(n.f, t0);
      osc.frequency.exponentialRampToValueAtTime(n.f * 0.97, t0 + n.dur);
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(Math.max(0.0002, 0.012 * ambientVol), t0 + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + n.dur);
      osc.connect(gain);
      connectWithOptionalPan(ctx, gain, pan);
      osc.start(t0);
      osc.stop(t0 + n.dur + 0.02);
    }
  } catch {
    // Ignore
  }
}

function playForestWoodpeckerDrum(ctx: AudioContext, ambientVol: number): void {
  if (ambientVol <= 0) return;
  try {
    const now = ctx.currentTime;
    const pan = (Math.random() - 0.5) * 1.4;
    const taps = 6 + Math.floor(Math.random() * 4);
    for (let i = 0; i < taps; i++) {
      const t0 = now + i * 0.068;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(640 + Math.random() * 140, t0);
      osc.frequency.exponentialRampToValueAtTime(240, t0 + 0.024);
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(Math.max(0.0002, 0.009 * ambientVol), t0 + 0.004);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.028);
      osc.connect(gain);
      connectWithOptionalPan(ctx, gain, pan);
      osc.start(t0);
      osc.stop(t0 + 0.032);
    }
  } catch {
    // Ignore
  }
}

function playNightCricketChirp(ctx: AudioContext, ambientVol: number, forestBoost = 1): void {
  if (ambientVol <= 0) return;
  try {
    const now = ctx.currentTime;
    const pan = (Math.random() - 0.5) * 1.45;
    const pulses = 3 + Math.floor(Math.random() * 2);
    const freq = 4050 + Math.random() * 350;
    for (let i = 0; i < pulses; i++) {
      const t0 = now + i * 0.058;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t0);
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(
        Math.max(0.0002, 0.0055 * ambientVol * clamp(forestBoost, 0.7, 1.5)),
        t0 + 0.01
      );
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.042);
      osc.connect(gain);
      connectWithOptionalPan(ctx, gain, pan);
      osc.start(t0);
      osc.stop(t0 + 0.048);
    }
  } catch {
    // Ignore
  }
}

function playNightOwlHoot(ctx: AudioContext, ambientVol: number): void {
  if (ambientVol <= 0) return;
  try {
    const now = ctx.currentTime;
    const pan = (Math.random() - 0.5) * 1.3;
    const notes = [
      { f: 410, delay: 0, dur: 0.24 },
      { f: 355, delay: 0.36, dur: 0.44 },
    ];
    for (const n of notes) {
      const t0 = now + n.delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(n.f, t0);
      osc.frequency.exponentialRampToValueAtTime(n.f * 0.92, t0 + n.dur);
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(Math.max(0.0002, 0.01 * ambientVol), t0 + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + n.dur);
      osc.connect(gain);
      connectWithOptionalPan(ctx, gain, pan);
      osc.start(t0);
      osc.stop(t0 + n.dur + 0.03);
    }
  } catch {
    // Ignore
  }
}

/**
 * Updates continuous, ear-pleasing ambient street traffic, driving engine/tire roll,
 * and coastal/forest/mountain nature soundscapes (~8–10 times per second).
 */
export interface PoliceSirenAudioState {
  active: boolean;
  closestDistancePx: number;
  closestPan: number;
  urgentChase?: boolean;
}

export function updateLiveAmbientAudio(params: {
  playerX: number;
  playerY: number;
  isInsideBuilding: boolean;
  isDriving: boolean;
  driveSpeedKmh: number;
  nearbyTrafficCount: number;
  trafficWithin100mCount?: number;
  closestTrafficDist: number;
  isDaytime: boolean;
  inForestDepth01?: number;
  nearForestRestArea?: boolean;
  policeSiren?: PoliceSirenAudioState;
}): void {
  const ambientVol = getAudioChannelGain('ambient');
  const engineVol = getAudioChannelGain('engine');
  const sfxVol = getAudioChannelGain('sfx');
  const settings = getAudioVolumeSettings();
  if (settings.masterMuted || settings.masterPct <= 0 || (ambientVol <= 0 && engineVol <= 0 && sfxVol <= 0)) {
    stopLiveAmbientAudio();
    return;
  }

  const ctx = getAudioCtx();
  if (!ctx || ctx.state !== 'running') {
    return;
  }

  try {
    const nodes = ensureAmbientNodes(ctx);
    const now = ctx.currentTime;
    const indoorMuffle = params.isInsideBuilding ? 0.25 : 1.0;

    // 1. Ambient traffic roar ("szum aut") — plays only when > 3 road vehicles are within 100 m
    const roadCarsIn100m = params.trafficWithin100mCount ?? 0;
    if (roadCarsIn100m > 3 && ambientVol > 0) {
      const density = clamp((roadCarsIn100m - 3) / 9, 0.22, 1.0);
      const trafficProximity = clamp(1 - params.closestTrafficDist / 1550, 0.3, 1.0);
      const swell = 0.9 + 0.1 * Math.sin(now * 0.9);
      const cabinMuffle = params.isDriving ? 0.55 : 1.0;
      const targetTrafficGain =
        (0.045 + density * 0.068) * trafficProximity * swell * indoorMuffle * cabinMuffle * ambientVol;
      const targetTrafficFreq = params.isInsideBuilding
        ? 175
        : params.isDriving
          ? 240 + density * 120
          : 285 + density * 235;
      nodes.trafficFilter.frequency.setTargetAtTime(targetTrafficFreq, now, 0.28);
      nodes.trafficGain.gain.setTargetAtTime(targetTrafficGain, now, 0.32);
    } else {
      nodes.trafficGain.gain.setTargetAtTime(0, now, 0.45);
    }

    // 2. Smooth player vehicle engine purr & tire roll when driving
    if (params.isDriving) {
      const speedNorm = clamp(params.driveSpeedKmh / 140, 0, 1.35);
      const basePitch = 52 + speedNorm * 68;
      nodes.engineOsc1.frequency.setTargetAtTime(basePitch, now, 0.1);
      nodes.engineOsc2.frequency.setTargetAtTime(basePitch * 1.5, now, 0.1);
      nodes.engineFilter.frequency.setTargetAtTime(175 + speedNorm * 230, now, 0.12);
      nodes.engineGain.gain.setTargetAtTime(
        (0.018 + Math.min(0.02, speedNorm * 0.016)) * engineVol,
        now,
        0.12
      );

      const tireLevel = clamp(params.driveSpeedKmh / 95, 0, 1) * 0.024 * ambientVol;
      nodes.tireFilter.frequency.setTargetAtTime(320 + speedNorm * 360, now, 0.12);
      nodes.tireGain.gain.setTargetAtTime(tireLevel, now, 0.12);
    } else {
      nodes.engineGain.gain.setTargetAtTime(0, now, 0.12);
      nodes.tireGain.gain.setTargetAtTime(0, now, 0.12);
    }

    // 3. Nature atmosphere: Forest wind/foliage, Baltic sea waves, birdsong & night crickets/owl
    const forestDepth = clamp(params.inForestDepth01 ?? 0, 0, 1);
    const inForest = forestDepth > 0.02;
    const nearForestOrRest = inForest || Boolean(params.nearForestRestArea);
    const nearBalticSea = params.playerY <= SEA_BEACH_Y_BOTTOM + 950;
    const inMountainsOrRural =
      nearForestOrRest ||
      params.playerY >= 36500 ||
      (!params.isInsideBuilding && params.nearbyTrafficCount <= 2);
    const cabinNatureMuffle = params.isDriving ? 0.34 : 1.0;

    if (inForest || params.nearForestRestArea) {
      const gustLfo = 0.62 + 0.38 * Math.sin(now * 0.55) * Math.cos(now * 0.23);
      const forestPresence = Math.max(params.nearForestRestArea ? 0.55 : 0.45, 0.55 + forestDepth * 0.45);
      nodes.natureFilter.frequency.setTargetAtTime(310 + gustLfo * 210, now, 0.28);
      nodes.natureGain.gain.setTargetAtTime(
        0.016 * forestPresence * gustLfo * indoorMuffle * cabinNatureMuffle * ambientVol,
        now,
        0.28
      );

      // Gentle canopy foliage shimmer ("szum liści i koron drzew")
      const leafLfo = 0.58 + 0.42 * Math.sin(now * 0.85 + 1.1);
      nodes.forestLeavesFilter.frequency.setTargetAtTime(1280 + leafLfo * 480, now, 0.28);
      nodes.forestLeavesGain.gain.setTargetAtTime(
        (inForest ? 0.018 * (0.55 + forestDepth * 0.45) : 0.008) *
          leafLfo *
          indoorMuffle *
          cabinNatureMuffle *
          ambientVol,
        now,
        0.28
      );
    } else if (nearBalticSea) {
      const seaProximity = clamp((SEA_BEACH_Y_BOTTOM + 950 - params.playerY) / 1200, 0.1, 1);
      // Gentle rhythmic wave swell (every ~5.5 seconds)
      const waveLfo = 0.55 + 0.45 * Math.sin(now * 1.15);
      nodes.natureFilter.frequency.setTargetAtTime(240 + waveLfo * 290, now, 0.2);
      nodes.natureGain.gain.setTargetAtTime(
        seaProximity * (0.012 + waveLfo * 0.022) * indoorMuffle * ambientVol,
        now,
        0.2
      );
      nodes.forestLeavesGain.gain.setTargetAtTime(0, now, 0.35);
    } else if (inMountainsOrRural) {
      const breezeLfo = 0.6 + 0.4 * Math.sin(now * 0.7);
      nodes.natureFilter.frequency.setTargetAtTime(310 + breezeLfo * 140, now, 0.25);
      nodes.natureGain.gain.setTargetAtTime(0.008 * breezeLfo * indoorMuffle * ambientVol, now, 0.25);
      nodes.forestLeavesGain.gain.setTargetAtTime(0, now, 0.35);
    } else {
      nodes.natureGain.gain.setTargetAtTime(0.003 * indoorMuffle * ambientVol, now, 0.25);
      nodes.forestLeavesGain.gain.setTargetAtTime(0, now, 0.35);
    }

    // Layered woodland wildlife & bird chorus
    if (ambientVol > 0 && !params.isInsideBuilding && !params.isDriving && inMountainsOrRural) {
      if (params.isDaytime) {
        const birdIntervalSec = inForest
          ? 1.7 + Math.random() * 2.1
          : params.nearForestRestArea
            ? 2.4 + Math.random() * 2.6
            : 5.5 + Math.random() * 4.5;
        if (now - lastBirdsongAtSec > birdIntervalSec) {
          lastBirdsongAtSec = now;
          playPleasantBirdChirp(
            ctx,
            ambientVol,
            inForest ? 1.2 + forestDepth * 0.45 : params.nearForestRestArea ? 1.1 : 0.85
          );
        }
        if ((inForest || params.nearForestRestArea) && now - lastCuckooAtSec > 16 + Math.random() * 14) {
          lastCuckooAtSec = now;
          playForestCuckooCall(ctx, ambientVol * (0.85 + forestDepth * 0.3));
        }
        if (forestDepth >= 0.35 && now - lastWoodpeckerAtSec > 14 + Math.random() * 14) {
          lastWoodpeckerAtSec = now;
          playForestWoodpeckerDrum(ctx, ambientVol);
        }
      } else {
        // Dusk & night: crickets & distant owl in forests/rural rest stops
        const cricketIntervalSec = nearForestOrRest
          ? 2.4 + Math.random() * 2.4
          : 5.2 + Math.random() * 4.0;
        if (now - lastNightCritterAtSec > cricketIntervalSec) {
          lastNightCritterAtSec = now;
          playNightCricketChirp(ctx, ambientVol, inForest ? 1.25 : 0.95);
        }
        if (inForest && now - lastOwlHootAtSec > 14 + Math.random() * 13) {
          lastOwlHootAtSec = now;
          playNightOwlHoot(ctx, ambientVol);
        }
      }
    }

    // 4. Police Wail / Yelp siren (spatialized, warm horn filter, indoor & cabin muffled)
    const sirenState = params.policeSiren;
    const sirenChannelVol =
      ambientVol <= 0
        ? 0
        : sfxVol > 0
          ? Math.min(1, ambientVol * 0.45 + sfxVol * 0.55)
          : ambientVol * 0.5;
    if (
      sirenState?.active &&
      sirenChannelVol > 0 &&
      sirenState.closestDistancePx < 1750
    ) {
      if (!nodes.wasSirenActive) {
        nodes.wasSirenActive = true;
        nodes.sirenStartedAtSec = now;
      }
      const elapsedSiren = Math.max(0, now - nodes.sirenStartedAtSec);
      const distRatio = clamp(1 - sirenState.closestDistancePx / 1750, 0, 1);
      // Smooth non-linear falloff so close sirens carry presence while distant ones fade organically
      const proximityCurve = distRatio * distRatio * 0.65 + distRatio * 0.35;
      const cabinOrIndoorAtten = params.isInsideBuilding ? 0.22 : params.isDriving ? 0.68 : 1.0;

      // Alternate seamlessly between Wail (~0.36 Hz sweep) and Yelp (~2.65 Hz urgent sweep)
      const cyclePos = sirenState.urgentChase ? elapsedSiren % 6.2 : elapsedSiren % 8.4;
      const useYelp = sirenState.urgentChase
        ? cyclePos >= 2.2 || sirenState.closestDistancePx < 220
        : cyclePos >= 4.8;

      const targetBaseHz = useYelp ? 1040 : 970;
      const targetSweepHz = useYelp ? 355 : 345;
      const targetLfoHz = useYelp ? 2.65 : 0.36;

      nodes.sirenCarrier1.frequency.setTargetAtTime(targetBaseHz, now, 0.08);
      nodes.sirenCarrier2.frequency.setTargetAtTime(targetBaseHz * 1.004, now, 0.08);
      nodes.sirenLfoDepth.gain.setTargetAtTime(targetSweepHz, now, 0.08);
      nodes.sirenLfo.frequency.setTargetAtTime(targetLfoHz, now, 0.09);

      const targetCutoff = params.isInsideBuilding ? 480 : params.isDriving ? 1280 : 1980;
      nodes.sirenHornFilter.frequency.setTargetAtTime(targetCutoff, now, 0.1);

      if (nodes.sirenPanner) {
        nodes.sirenPanner.pan.setTargetAtTime(clamp(sirenState.closestPan, -0.85, 0.85), now, 0.08);
      }

      const targetSirenGain =
        clamp(0.052 * proximityCurve * cabinOrIndoorAtten * sirenChannelVol, 0.002, 0.068);
      nodes.sirenGain.gain.setTargetAtTime(targetSirenGain, now, 0.11);
    } else {
      nodes.wasSirenActive = false;
      nodes.sirenGain.gain.setTargetAtTime(0, now, 0.09);
    }
  } catch {
    // Ignore audio errors silently
  }
}

export function stopLiveAmbientAudio(): void {
  if (!ambientNodes || !sharedAudioCtx) return;
  try {
    const now = sharedAudioCtx.currentTime;
    ambientNodes.trafficGain.gain.setTargetAtTime(0, now, 0.05);
    ambientNodes.engineGain.gain.setTargetAtTime(0, now, 0.05);
    ambientNodes.tireGain.gain.setTargetAtTime(0, now, 0.05);
    ambientNodes.natureGain.gain.setTargetAtTime(0, now, 0.05);
    ambientNodes.forestLeavesGain.gain.setTargetAtTime(0, now, 0.05);
    ambientNodes.sirenGain.gain.setTargetAtTime(0, now, 0.05);
    ambientNodes.wasSirenActive = false;
  } catch {
    // Ignore
  }
}

