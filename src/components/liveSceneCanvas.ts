import { ShowroomBrandName } from '../game/cars';
import {
  COUNTRYSIDE_TILE_SIZE,
  FOREST_REST_AREAS,
  GIANT_CORPORATE_CAMPUSES,
  WALKABLE_HIGHWAY_FORESTS,
  type ForestRestAreaSpec,
  type WalkableHighwayForest,
  getCountrysideTileContent,
} from '../game/countrysideWorld';
import { ActiveCarjackingScene, ensureTrafficCarVehicleIdentity } from '../game/carjackingSystem';
import { COMPANY_TRUCK_YARD_BAYS } from '../game/companyLiveTrucks';
import type { VehicleSeatId } from '../game/hitchhikeAndSeatSystem';
import { InPostParcelItem } from '../game/interactiveJobs';
import type { TrailerTypeId, TruckBodyTypeId, TruckBrand, TruckLiveStatus } from '../game/truckingTypes';
import { ParentsVehicleSpec, PoliceOfficerUnit } from '../game/types';
import type { VehicleDamageState } from '../game/roadAccidentSystem';
import { ActiveUberDriverRide } from '../game/uberDriverSystem';
import {
  AUTO_LOTS,
  type AutoLotId,
  type UsedCarMarketState,
} from '../game/usedCarMarketSystem';
import {
  INTERCITY_BUS_STOPS,
  type IntercityBusStopSpec,
  type LiveIntercityCoach,
} from '../game/intercityBusSystem';
import { LiveWeatherState } from '../game/weatherSeasons';
import {
  drawPolishDirtRoad,
  drawPolishGuardrail,
  drawPolishRoadWearOverlay,
  drawPolishSidewalkHorizontal,
  drawPolishSidewalkVertical,
  drawPolishUrbanDrainage,
  ensurePolishRoadTexturesLoaded,
  fillPolishSurface,
} from './polishRoadTextures';
import {
  CITY_TRAFFIC_INTERSECTIONS,
  getApproachSignalState,
  getCrosswalkSignalState,
  getIntersectionPedestrianSignalState,
  getIntersectionSignalState,
  POLISH_CROSSWALKS,
  type IntersectionApproach,
  type PedestrianSignalState,
  type SignalColor,
} from '../game/trafficSignals';
import { computeTrafficVehicleLightingState } from '../game/dynamicTrafficSystem';
import {
  HECTOMETER_CORRIDORS,
  HECTOMETER_SPACING_PX,
  POLISH_CONFIRMATION_BOARDS,
  POLISH_EXTRA_VERTICAL_SIGNS,
  POLISH_PAVEMENT_MARKINGS,
} from '../game/polishRoadDetails';
import {
  ROAD_CONTROLLED_APPROACHES,
  ROAD_JUNCTION_TOPOLOGIES,
} from '../game/roadTopology';
import type { AheadRoadHazardsSnapshot } from '../game/roadHazardDetection';
import { getBorderQueueVisualVehicles } from '../game/borderAndWholesale';
import {
  RACE_TRACK_ACCESS_ROAD_RECT,
  RACE_TRACK_ASPHALT_HALF_W,
  RACE_TRACK_GARAGE_RECT,
  RACE_TRACK_GRAVEL_HALF_W,
  RACE_TRACK_KERB_HALF_W,
  RACE_TRACK_OFFICE_RECT,
  RACE_TRACK_PADDOCK_RECT,
  RACE_TRACK_PIT_APRON_RECT,
  RACE_TRACK_SAMPLES,
  RACE_TRACK_ZONE_BOUNDS,
  type RaceTrackAiRacer,
} from '../game/raceTrack';
import {
  A2_COASTAL_EXTENSION_RECT,
  A2_EB_LANES,
  A2_TOLL_EAST_RECT,
  A2_TOLL_RECT,
  A2_WB_LANES,
  A2_X_LEFT,
  A2_X_RIGHT,
  A2_Y_BOTTOM,
  A2_Y_TOP,
  ALL_GAS_STATION_RECTS,
  ATM_BANK_RECT,
  AUTO_CENTRUM_RECT,
  getBuildingOpenStatus,
  isBuildingOpenAtMinute,
  INPOST_DEPOT_RECT,
  INPOST_YARD_RECT,
  MORD_BUILDING_RECT,
  MORD_INTERIOR_ROOMS,
  MORD_LUK_CONES,
  MORD_LUK_GEOMETRY,
  MORD_PARKING_RECT,
  MORD_YARD_ENTRY_RECT,
  MORD_YARD_RECT,
  BIKE_SHOP_RECT,
  CAFE_BULWAR_RECT,
  CASINO_CCTV_CAMERAS,
  CASINO_ROYAL_RECT,
  CASINO_VALET_PARKING_RECT,
  CHOP_SHOP_DOCK_RECT,
  CLINIC_INTERIOR_ROOMS,
  CLINIC_RECT,
  CITY_BUS_STOPS,
  CITY_EAST_EDGE_X,
  CITY_PARK_RECT,
  CITY_RESIDENTIAL_BUILDINGS,
  CITY_TUNNEL_RECT,
  CityBusStop,
  CIVIC_PARKING_RECT,
  CLOTHING_SHOP_RECT,
  COASTAL_BEACH_RECT,
  COASTAL_DW214_NORTH_RECT,
  COASTAL_DW214_SOUTH_RECT,
  COASTAL_FISH_TAVERN_RECT,
  COASTAL_HOTEL_BALTIC_RECT,
  COASTAL_LIGHTHOUSE_RECT,
  COASTAL_PIER_RECT,
  COASTAL_PROMENADE_CONNECTOR_1_RECT,
  COASTAL_PROMENADE_CONNECTOR_2_RECT,
  CROSS_STREET_1_RECT,
  CROSS_STREET_2_RECT,
  CROSS_STREET_3_RECT,
  CYGAN_ALLEY_PASSAGE_X,
  CYGAN_ALLEY_RECT,
  CYGAN_NPC_POS,
  DayNightLighting,
  DK47_MOUNTAIN_WEST_RECT,
  DK50_RECT,
  DK92_RECT,
  DOOR_WIDTH,
  DOOR_X,
  DOOR_Y,
  DW960_MOUNTAIN_EAST_RECT,
  EAST_CITY_ARTERIAL_1_RECT,
  EAST_CITY_ARTERIAL_2_RECT,
  EAST_CITY_ARTERIAL_3_RECT,
  EAST_CITY_BANK_RECT,
  EAST_CITY_BLVD_RECT,
  EAST_CITY_CLUB_RECT,
  EAST_CITY_EAST_X,
  EAST_CITY_GYM_RECT,
  EAST_CITY_MAIN_AVE_RECT,
  EAST_CITY_MALL_RECT,
  EAST_CITY_PARK_RECT,
  EAST_CITY_RESTAURANT_RECT,
  EAST_CITY_SOUTH_AVE_RECT,
  EAST_CITY_TOWER_RECT,
  EAST_CITY_WEST_RING_RECT,
  EAST_CITY_WEST_X,
  EAST_SIDE_STREET_RECT,
  ENTERABLE_BUILDINGS,
  EnterableBuildingSpec,
  EXTRA_ZABKA_STORES,
  FAR_SOUTH_Y_BOTTOM,
  FAR_SOUTH_Y_TOP,
  FOREST_OBSTACLE_RECTS,
  FRIEND_HANGOUT_SPOTS,
  GAS_STATION_COAST_RECT,
  GAS_STATION_EAST_CITY_RECT,
  GAS_STATION_MOUNTAIN_RECT,
  GAS_STATION_RECT,
  GAS_STATION_SOUTH_RECT,
  GAS_STATION_VILLAGE_RECT,
  GRYFOW_INN_RECT,
  GRYFOW_MAIN_STREET_RECT,
  GRYFOW_MARKET_RECT,
  GRYFOW_TOWN_HALL_RECT,
  GRYFOW_ZABKA_RECT,
  GSM_SHOP_RECT,
  HIDING_ALLEYS,
  HIGHWAY_MOP_EAST_RECT,
  HIGHWAY_MOP_RECT,
  HomeWorldLayout,
  HOSPITAL_RECT,
  HOUSE_BOUNDS,
  INDUSTRIAL_AVE_RECT,
  INDUSTRIAL_FACTORY_1_RECT,
  INDUSTRIAL_FACTORY_2_RECT,
  MOTO_CENTER_RECT,
  INDUSTRIAL_LOGISTICS_RECT,
  LIVE_DEALERSHIPS,
  LIVE_LOCATIONS,
  PARENTS_CAR_PARKING_SPOT,
  PARENTS_HOME_ID,
  PARENTS_HOME_WORLD_LAYOUT,
  getHomeLayoutForBuildingId,
  getHomeLayoutForPropertyId,
  isChildPedestrian,
  LiveAtmKiosk,
  LiveCityBus,
  LiveCyclistNpc,
  LiveDealershipSpec,
  LiveParkedBike,
  LiveParkedCar,
  LivePedestrianNpc,
  LiveTrafficCar,
  PoliceCruiserVariant,
  LUXURY_CLOTHING_RECT,
  LUXURY_HOTEL_BUILDING_RECT,
  MARINA_PROMENADE_RECT,
  MEGA_GYM_RECT,
  MILITARIA_RECT,
  MOPS_RECT,
  MOUNTAIN_CHALET_RECT,
  MOUNTAIN_PASS_ROAD_RECT,
  MOUNTAIN_PEAK_1_RECT,
  MOUNTAIN_PEAK_2_RECT,
  MOUNTAIN_SWITCHBACK_MID_RECT,
  MOUNTAIN_TUNNEL_RECT,
  NBP_BANK_RECT,
  NIGHTCLUB_BUILDING_RECT,
  PARKED_BIKE_RACKS,
  PARKING_SPOTS,
  PHARMACY_RECT,
  PODGORZYN_COTTAGE_1_RECT,
  PODGORZYN_COTTAGE_2_RECT,
  PODGORZYN_INN_RECT,
  POLICE_STATION_INTERIOR_ROOMS,
  POLICE_STATION_RECT,
  REAL_ESTATE_RECT,
  Rect,
  RESTAURANT_BISTRO_RECT,
  RESTAURANT_PIZZERIA_RECT,
  RESTAURANT_VIP_RECT,
  ROAD_SPEED_SIGNS,
  RURAL_NORTH_LINK_RECT,
  SCHOOL_BUILDING_RECT,
  SHELTER_RECT,
  S5_RECT,
  S7_X_LEFT,
  S7_X_RIGHT,
  S7_Y_BOTTOM,
  S7_Y_TOP,
  S8_X_LEFT,
  S8_X_RIGHT,
  S8_Y_BOTTOM,
  S8_Y_TOP,
  SKYLINE_TOWER_RECT,
  SOUTH_BLVD_Y_BOTTOM,
  SOUTH_BLVD_Y_TOP,
  SOUTH_PARKING_VIP_RECT,
  SOUTH_PARKING_WEST_RECT,
  STREET_Y_BOTTOM,
  STREET_Y_TOP,
  STREETLAMPS,
  TREES,
  VILLAGE2_FEEDER_RECT,
  VILLAGE2_INN_RECT,
  VILLAGE2_SHOP_RECT,
  VILLAGE2_STREET_RECT,
  VILLAGE2_STRUCTURES,
  VILLAGE3_INN_RECT,
  VILLAGE3_LAKE_RECT,
  VILLAGE3_SHOP_RECT,
  VILLAGE3_STREET_RECT,
  VILLAGE3_STRUCTURES,
  VILLAGE_DIRT_CONNECTOR_RECT,
  VILLAGE_DIRT_ROAD_RECT,
  VILLAGE_FEEDER_RECT,
  VILLAGE_INN_RECT,
  VILLAGE_POND_RECT,
  VILLAGE_SHOP_RECT,
  VILLAGE_STREET_RECT,
  VILLAGE_STRUCTURES,
  VIP_PARKING_BAY_RECT,
  WATCH_SHOP_RECT,
  WEST_RING_RECT,
  WEST_SIDE_STREET_RECT,
  WORLD_H,
  isPointInBlockedWater,
  isPointOnDrivableRoadOrLot,
  WORLD_PARKING_BAYS,
  WORLD_POLICE_RADAR_SPOTS,
  WORLD_ROAD_EVENTS,
  WORLD_ROADSIDE_LAYBYS,
  FORMER_ROUNDABOUT_JUNCTIONS,
  WORLD_ROUNDABOUTS,
  WORLD_SPEED_CAMERAS,
  WORLD_X_MIN,
  WORLD_Y_MIN,
  WORLD_W,
  ZABKA_RECT,
  GERMANY_REGION_BOUNDS,
  SLOVAKIA_REGION_BOUNDS,
  A2_WEST_EXT_RECT,
  NEW_NORTH_LINK_RECTS,
  GERMANY_ROAD_RECTS,
  SLOVAKIA_ROAD_RECTS,
  MAIN_REGION_X_MAX,
  MAIN_REGION_X_MIN,
  MAIN_REGION_Y_MIN,
  MAIN_REGION_Y_MAX,
  MC_DX,
  MC_DY,
  DE_DX,
  SK_DX,
  SK_DY,
  SK_D1_Y_TOP,
  SEA_BEACH_Y_BOTTOM,
  SEA_BEACH_Y_TOP,
  SEA_WATER_Y_BOTTOM,
  SEA_WATER_Y_TOP,
  WORLD_MOUNTAIN_MASSIFS,
  MTN_TUNNEL_WEST_RECT,
  MTN_TUNNEL_EAST_RECT,
  WORLD_RIVERS,
  WORLD_BRIDGES,
  WORLD_VIADUCTS,
  WORLD_TOLL_BOOTHS,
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
  WORLD_DIRECTION_SIGNS,
  WORLD_FIELDS,
  WORLD_MOCKUP_BUILDINGS,
  DK28_NORTH_PASS_RECT,
  DW721_FOOTHILL_RECT,
  DK11_WEST_CORRIDOR_RECT,
  S11_WEST_EXPRESS_RECT,
  DW305_MID_WEST_RECT,
  CAR_MEET_PARKING_RECT,
  CAR_MEET_ACCESS_ROAD_RECT,
  S17_EAST_EXPRESS_RECT,
  DK58_FAR_EAST_RECT,
  DK15_CENTRAL_EW_RECT,
  DW400_SOUTH_RURAL_RECT,
  DW214_COASTAL_BYPASS_RECT,
  DW216_SEASIDE_PROMENADE_RECT,
  USTKA_PIER_RECT,
  HEL_LIGHTHOUSE_RECT,
  GDANSK_CRANE_1_RECT,
  GDANSK_CRANE_2_RECT,
  ZAKOPANE_CHALET_RECT,
  STARY_TORUN_TOWN_HALL_RECT,
  KATOWICE_SPODEK_ARENA_RECT,
  ZLOTOPOLICE_CHURCH_RECT,
  SOSNOWA_MILL_RECT,
  GDANSK_PORT_TERMINAL_RECT,
  EXTRA_PHARMACY_BUILDINGS,
  EXTRA_WORKSHOP_BUILDINGS,
  FOREIGN_BRAND_BUILDINGS,
  DIRT_ZLOTOPOLICE_NORTH_RECT,
  DIRT_ZLOTOPOLICE_FARM_RECT,
  DIRT_SOSNOWA_SOUTH_RECT,
  DIRT_SOSNOWA_WOODS_RECT,
  PRISON_COMPLEX_COMPOUND_RECT,
  PRISON_GATEHOUSE_RECT,
  PRISON_ACCESS_ROAD_RECT,
  PRISON_CELLBLOCK_A_RECT,
  PRISON_CELLBLOCK_B_RECT,
  PRISON_CELLBLOCK_C_RECT,
  PRISON_YARD_RECT,
  RAILWAY_LOOP_WAYPOINTS,
  RAILWAY_STATIONS,
  RAILWAY_LEVEL_CROSSINGS,
  LiveTrainSnapshot,
  getStationTimetable,
  isTrainApproachingCrossing,
} from '../game/liveWorld';
import {
  getPrisonCellAssignment,
  getRelationTierInfo,
  PRISON_CELLS_CATALOG,
  PRISON_EXTRA_INMATES,
  PRISON_GUARDS_CATALOG,
  PRISON_INMATES_CATALOG,
  PRISON_WORLD_H,
  PRISON_WORLD_W,
  samplePrisonGuardPose,
} from '../game/prison';
import {
  CAR_MEET_BAY_SPECS,
  CAR_MEET_PLAYER_VIP_SPOT,
  CarMeetPhaseId,
} from '../game/carMeetSystem';
import { BUSINESS_PLOTS_CATALOG, getBusinessIndustryById } from '../game/business';
import {
  BUILDING_BLUEPRINTS,
  CustomPropertySystemState,
  getAutokomisDisplayCarSlots,
  getParkingBayVehicleSlots,
  getWarehouseRampTruckVisual,
} from '../game/customPropertiesEngine';
import { darkenHex } from '../game/characterAppearance';
import { getPropertyById } from '../game/realEstate';
import {
  BusinessPlotId,
  CharacterHairStyle,
  MBiznesState,
  MotoVehicleCategory,
  PlayerGender,
  PrisonInmateId,
  PrisonState,
  PropertyId,
} from '../game/types';

export interface DrawableCharacter {
  x: number;
  y: number;
  angle: number;
  walkPhase: number;
  isMoving: boolean;
  seated: boolean;
  doorAngle: number;
  hiddenInVehicle: boolean;
  ridingBike?: boolean;
  bikeColorHex?: string;
  wearingBalaclava?: boolean;
  wearingGloves?: boolean;
  gender?: PlayerGender;
  skinHex?: string;
  hairHex?: string;
  hairStyle?: CharacterHairStyle;
  outfitShirtHex?: string;
  outfitShirtAccentHex?: string;
  outfitShortSleeves?: boolean;
  outfitPantsHex?: string;
  outfitShoesHex?: string;
  watchCaseHex?: string | null;
  energyPct?: number;
  happinessPct?: number;
  smokingActive?: boolean;
  smokingIsVape?: boolean;
  smokingIsCannabis?: boolean;
  smokingDoseGrams?: number;
  overheadBubbleText?: string | null;
  /** Live smoothed cannabis intensity [0..1] for reddened eyes, heavy eyelids & relaxed posture */
  cannabisIntensity?: number;
  /** Periodic organic expression while high */
  cannabisExpr?: 'relaxed' | 'yawn' | 'chuckle';
  /** Normalized progress [0..1] of current yawn/chuckle animation */
  cannabisExprProgress?: number;
  /** Non-weapon consumable/accessory held in player's hand */
  heldItemKind?: 'cigarette' | 'vape' | 'beer' | 'bottle' | 'coffee' | 'can' | 'food' | 'medicine' | null;
}

export interface CannabisCanvasVisualParams {
  /** Live smoothed intensity [0..1] */
  intensity: number;
  /** Periodic focus-loss pulse [0..1] */
  focusDrift: number;
  /** Subtle camera roll sway in radians */
  cameraTiltRad: number;
  /** Smoothed camera velocity in world px/sec for subtle motion trailing */
  camVelX: number;
  camVelY: number;
  /** Continuous phase for subtle wave undulation in stronger phases */
  wavePhase: number;
}

// Reusable half-resolution offscreen canvas for ultra-lightweight motion trailing & gentle wave
let cannabisTrailCanvas: HTMLCanvasElement | null = null;
let cannabisTrailCtx: CanvasRenderingContext2D | null = null;
let cannabisTrailHasFrame = false;

const NO_NORTH_ARM_JUNCTION_IDS = new Set([
  'int_main_c1',
  'int_main_c2',
  'int_main_c3',
  'int_east_a1',
  'int_east_a2',
]);
const NO_SOUTH_ARM_JUNCTION_IDS = new Set([
  'int_farsouth_c1',
  'int_farsouth_c2',
]);

function subtractAxisIntervals(
  minVal: number,
  maxVal: number,
  excludedBands: ReadonlyArray<readonly [number, number]>
): Array<[number, number]> {
  let intervals: Array<[number, number]> = [[minVal, maxVal]];
  for (const [exMin, exMax] of excludedBands) {
    const next: Array<[number, number]> = [];
    for (const [s, e] of intervals) {
      if (exMax <= s || exMin >= e) {
        next.push([s, e]);
      } else {
        if (exMin > s) next.push([s, exMin]);
        if (exMax < e) next.push([exMax, e]);
      }
    }
    intervals = next;
  }
  return intervals.filter(([s, e]) => e - s > 2);
}

function applyCannabisScreenPass(
  ctx: CanvasRenderingContext2D,
  cw: number,
  chH: number,
  dpr: number,
  vis: CannabisCanvasVisualParams | undefined
) {
  if (!vis || vis.intensity <= 0.04 || cw < 64 || chH < 64) {
    cannabisTrailHasFrame = false;
    return;
  }

  const ci = Math.max(0, Math.min(1, vis.intensity));
  const halfW = Math.max(64, Math.round(cw * 0.5));
  const halfH = Math.max(64, Math.round(chH * 0.5));

  if (!cannabisTrailCanvas && typeof document !== 'undefined') {
    cannabisTrailCanvas = document.createElement('canvas');
    cannabisTrailCtx = cannabisTrailCanvas.getContext('2d');
  }

  if (cannabisTrailCanvas && cannabisTrailCtx) {
    if (cannabisTrailCanvas.width !== halfW || cannabisTrailCanvas.height !== halfH) {
      cannabisTrailCanvas.width = halfW;
      cannabisTrailCanvas.height = halfH;
      cannabisTrailHasFrame = false;
    }

    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // 1. Subtle motion trail / ghost smear during camera movement (lightweight half-res persistence)
    const camSpeed = Math.hypot(vis.camVelX, vis.camVelY);
    if (cannabisTrailHasFrame && camSpeed > 14 && ci > 0.1) {
      const speedNorm = Math.min(1, camSpeed / 260);
      const trailAlpha = Math.min(0.17, (0.045 + ci * 0.125) * speedNorm);
      const nx = vis.camVelX / camSpeed;
      const ny = vis.camVelY / camSpeed;
      const shiftPx = (2.2 + ci * 5.2) * speedNorm;
      ctx.globalAlpha = trailAlpha;
      ctx.drawImage(
        cannabisTrailCanvas,
        0,
        0,
        halfW,
        halfH,
        -nx * shiftPx,
        -ny * shiftPx,
        cw,
        chH
      );
      ctx.globalAlpha = 1;
    }

    // 2. Gentle organic horizontal wave shimmer in stronger phase (no heavy shaders, no neon)
    if (cannabisTrailHasFrame && ci > 0.42) {
      const waveStrength = Math.min(1, (ci - 0.42) / 0.58);
      const bands = 7;
      const srcBandH = halfH / bands;
      const dstBandH = chH / bands;
      const bandAlpha = 0.04 + waveStrength * 0.075;
      ctx.globalAlpha = bandAlpha;
      for (let b = 0; b < bands; b++) {
        const waveDx =
          Math.sin(vis.wavePhase * 1.15 + b * 0.85) * (1.4 + waveStrength * 3.1);
        const waveDy =
          Math.cos(vis.wavePhase * 0.72 + b * 1.1) * (0.5 + waveStrength * 1.1);
        ctx.drawImage(
          cannabisTrailCanvas,
          0,
          b * srcBandH,
          halfW,
          srcBandH + 1,
          waveDx,
          b * dstBandH + waveDy,
          cw,
          dstBandH + 1
        );
      }
      ctx.globalAlpha = 1;
    }

    // 3. Soft warm atmospheric halation & subtle peripheral focus softness during focus drift
    const focusSoft = Math.max(0, Math.min(1, vis.focusDrift));
    const maxDim = Math.max(cw, chH);
    const softGrad = ctx.createRadialGradient(
      cw / 2,
      chH / 2,
      maxDim * (0.28 - focusSoft * 0.06),
      cw / 2,
      chH / 2,
      maxDim * 0.68
    );
    softGrad.addColorStop(0, `rgba(255, 248, 228, ${ci * 0.025 + focusSoft * 0.022})`);
    softGrad.addColorStop(0.65, `rgba(254, 243, 199, ${ci * 0.035 + focusSoft * 0.03})`);
    softGrad.addColorStop(1, `rgba(30, 27, 22, ${ci * 0.07 + focusSoft * 0.055})`);
    ctx.fillStyle = softGrad;
    ctx.fillRect(0, 0, cw, chH);

    ctx.restore();

    // Capture current rendered frame at 0.5x scale for next frame's lightweight motion smear
    cannabisTrailCtx.clearRect(0, 0, halfW, halfH);
    cannabisTrailCtx.drawImage(ctx.canvas, 0, 0, ctx.canvas.width, ctx.canvas.height, 0, 0, halfW, halfH);
    cannabisTrailHasFrame = true;
  }
}

export interface DrawablePolicePatrol {
  active: boolean;
  x: number;
  y: number;
  lane: 0 | 1;
  angle?: number;
  sirenActive?: boolean;
  interceptStatusText?: string;
  vehicleVariant?: PoliceCruiserVariant;
}

export interface DrawableUberVehicle {
  active: boolean;
  x: number;
  y: number;
  angle: number;
  phase: 'pickup' | 'boarding' | 'driving' | 'dropoff' | 'leaving';
  isPartnerRide?: boolean;
  isPartnerOwnCarRide?: boolean;
  partnerName?: string;
  isChauffeurRide?: boolean;
  chauffeurName?: string;
  isFamilyRide?: boolean;
  familyDriverLabel?: string;
  carLabel?: string;
  paintHex?: string;
  carClass?: 'compact' | 'sedan' | 'suv' | 'sport';
  length?: number;
  width?: number;
  windowTintPct?: number;
  customTopDownImg?: HTMLImageElement | null;
  customTopDownRotationDeg?: 0 | 90 | 180 | 270;
}

export interface CompanyLiveTruckDrawable {
  truckUid: string;
  brand: TruckBrand;
  model: string;
  plateNumber: string;
  paintHex: string;
  isSoloRigid: boolean;
  hasTrailer: boolean;
  trailerType?: TrailerTypeId;
  trailerHex: string;
  truckBodyType?: TruckBodyTypeId;
  bodyTypeLabel?: string;
  companyLiveryLabel?: string;
  driverName?: string | null;
  liveStatus: TruckLiveStatus;
  statusLabel: string;
  routeSummary: string;
  x: number;
  y: number;
  angle: number;
  trailerAngle: number;
  speedKmh: number;
  braking: boolean;
  hazardBlink: boolean;
  blinkerDir?: 'left' | 'right' | null;
}

export interface DrawablePlayerVehicle {
  x: number;
  y: number;
  angle: number;
  paintHex: string;
  carClass: 'compact' | 'sedan' | 'suv' | 'sport';
  label: string;
  plateNumber?: string;
  occupied: boolean;
  highlight: boolean;
  braking?: boolean;
  reversing?: boolean;
  steerInput?: number;
  headlightsMode?: 'off' | 'drl' | 'low';
  hazardBlink?: boolean;
  hazardBlinkSolid?: boolean;
  blinkerDir?: 'left' | 'right' | null;
  trunkOpen?: boolean;
  windowTintPct?: number;
  spoilerStyle?: 'none' | 'lip' | 'sport' | 'gt_wing';
  motoCategory?: MotoVehicleCategory;
  customTopDownImg?: HTMLImageElement | null;
  customTopDownRotationDeg?: 0 | 90 | 180 | 270;
  driftSlipAngle?: number;
  wheelieActive?: boolean;
  isTruckCatC?: boolean;
  isSoloRigidTruck?: boolean;
  hasTrailer?: boolean;
  trailerAngle?: number;
  trailerHex?: string;
  trailerType?: TrailerTypeId;
  truckBodyType?: TruckBodyTypeId;
  bodyTypeLabel?: string;
  companyLiveryLabel?: string;
  truckBrand?: TruckBrand;
  engineRunning?: boolean;
  isElectric?: boolean;
  speedKmh?: number;
  throttlePct?: number;
  exhaustPipeCount?: 1 | 2 | 4;
  isSportsExhaust?: boolean;
  passengerCompanion?: {
    name: string;
    roleLabel?: string;
    shirtHex: string;
    headHex: string;
    hairHex: string;
    excited?: boolean;
  } | null;
  damageState?: VehicleDamageState | null;
}

export interface AccidentSceneVisual {
  id: string;
  x: number;
  y: number;
  angle: number;
  severity: string;
  obstacleType: string;
  startedAtMs: number;
  policeCalled: boolean;
  ambulanceCalled: boolean;
  fireCalled: boolean;
  resolved: boolean;
  otherVehicleId?: string | null;
  otherDriverKilled?: boolean;
  responders: Array<{
    kind: 'police' | 'ambulance' | 'fire';
    x: number;
    y: number;
    angle: number;
    arrived: boolean;
    progress: number;
  }>;
  witnesses: Array<{
    id: string;
    name: string;
    x: number;
    y: number;
    shirtHex: string;
    headHex: string;
    calling112: boolean;
    shockedByMurder?: boolean;
  }>;
}

export function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

export function drawTopDownTruckRig(
  ctx: CanvasRenderingContext2D,
  params: {
    x: number;
    y: number;
    angle: number;
    scale?: number;
    paintHex: string;
    isSoloRigid: boolean;
    hasTrailer: boolean;
    trailerAngle: number;
    trailerHex: string;
    trailerType?: TrailerTypeId;
    truckBodyType?: TruckBodyTypeId;
    headlightsOn: boolean;
    drlOn?: boolean;
    braking: boolean;
    steerInput?: number;
    highlight?: boolean;
    highlightColor?: string;
    plateNumber?: string;
    blinkerDir?: 'left' | 'right' | null;
    blinkerOn?: boolean;
    hazardBlink?: boolean;
    bodyTypeLabel?: string;
    companyLiveryLabel?: string;
    truckBrand?: TruckBrand;
  }
) {
  const {
    x,
    y,
    angle,
    scale = 1.24,
    paintHex,
    isSoloRigid,
    hasTrailer,
    trailerAngle,
    trailerHex,
    trailerType = 'curtainsider',
    truckBodyType = 'kontener',
    headlightsOn,
    drlOn = false,
    braking,
    steerInput = 0,
    highlight = false,
    highlightColor = 'rgba(56, 189, 248, 0.75)',
    plateNumber,
    blinkerDir = null,
    blinkerOn = false,
    hazardBlink = false,
    companyLiveryLabel,
    truckBrand,
  } = params;

  const cabLen = isSoloRigid ? 76 : 48;
  const cabWid = 32;
  const trailerLen = 112;
  const trailerWid = 33;

  // Draw articulated semi-trailer behind tractor fifth wheel when attached
  if (!isSoloRigid && hasTrailer) {
    const fifthWheelOffset = -11 * scale;
    const pivotX = x + Math.cos(angle) * fifthWheelOffset;
    const pivotY = y + Math.sin(angle) * fifthWheelOffset;
    const trailerCenterOffset = -(trailerLen * 0.44) * scale;
    const tx = pivotX + Math.cos(trailerAngle) * trailerCenterOffset;
    const ty = pivotY + Math.sin(trailerAngle) * trailerCenterOffset;

    ctx.save();
    ctx.translate(tx, ty);
    ctx.rotate(trailerAngle);
    ctx.scale(scale, scale);

    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.38)';
    drawRoundedRect(ctx, -trailerLen / 2 + 2.5, -trailerWid / 2 + 3.5, trailerLen, trailerWid, 4.5);
    ctx.fill();

    if (highlight) {
      ctx.strokeStyle = highlightColor;
      ctx.lineWidth = 2.2;
      drawRoundedRect(ctx, -trailerLen / 2 - 3, -trailerWid / 2 - 3, trailerLen + 6, trailerWid + 6, 6);
      ctx.stroke();
    }

    // Dual / triple trailer tires peeking slightly
    ctx.fillStyle = '#0f172a';
    for (const ax of [-trailerLen / 2 + 12, -trailerLen / 2 + 21, -trailerLen / 2 + 30]) {
      ctx.fillRect(ax - 3.5, -trailerWid / 2 - 1, 7, 2);
      ctx.fillRect(ax - 3.5, trailerWid / 2 - 1, 7, 2);
    }

    if (trailerType === 'tanker') {
      // Cylindrical aluminum tanker barrel
      const grad = ctx.createLinearGradient(0, -trailerWid / 2, 0, trailerWid / 2);
      grad.addColorStop(0, '#94a3b8');
      grad.addColorStop(0.35, '#f1f5f9');
      grad.addColorStop(0.65, '#cbd5e1');
      grad.addColorStop(1, '#64748b');
      ctx.fillStyle = grad;
      drawRoundedRect(ctx, -trailerLen / 2, -trailerWid / 2 + 1.5, trailerLen, trailerWid - 3, 10);
      ctx.fill();
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.55)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      // Manway hatches & ADR orange placard
      ctx.fillStyle = '#334155';
      for (const hx of [-26, 0, 26]) {
        ctx.beginPath();
        ctx.arc(hx, 0, 4.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#f97316';
      ctx.fillRect(-trailerLen / 2 + 3, -5, 5, 10);
    } else if (trailerType === 'car_carrier') {
      // Open double-deck car carrier (Laweta) with 3 colorful cars on top
      ctx.fillStyle = '#1e3a8a';
      drawRoundedRect(ctx, -trailerLen / 2, -trailerWid / 2 + 1, trailerLen, trailerWid - 2, 3);
      ctx.fill();
      ctx.strokeStyle = '#60a5fa';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      // Steel ramp rails
      ctx.fillStyle = '#334155';
      ctx.fillRect(-trailerLen / 2 + 3, -trailerWid / 2 + 4, trailerLen - 6, 4);
      ctx.fillRect(-trailerLen / 2 + 3, trailerWid / 2 - 8, trailerLen - 6, 4);
      const miniColors = ['#ef4444', '#f8fafc', '#38bdf8'];
      [-34, 0, 34].forEach((cx, ci) => {
        ctx.fillStyle = miniColors[ci % miniColors.length];
        drawRoundedRect(ctx, cx - 13, -8.5, 26, 17, 4);
        ctx.fill();
        ctx.fillStyle = '#0f172a';
        drawRoundedRect(ctx, cx - 4, -6.5, 10, 13, 2);
        ctx.fill();
      });
    } else if (trailerType === 'tipper') {
      // Ribbed dump bed (Wywrotka)
      ctx.fillStyle = trailerHex || '#94a3b8';
      drawRoundedRect(ctx, -trailerLen / 2, -trailerWid / 2, trailerLen, trailerWid, 3.5);
      ctx.fill();
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 1.3;
      ctx.stroke();
      // Recessed cargo bed (gravel/aggregates)
      ctx.fillStyle = '#57534e';
      drawRoundedRect(ctx, -trailerLen / 2 + 5, -trailerWid / 2 + 4, trailerLen - 12, trailerWid - 8, 2);
      ctx.fill();
      // Side reinforcement ribs
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 1.4;
      for (let rx = -trailerLen / 2 + 16; rx < trailerLen / 2 - 12; rx += 16) {
        ctx.beginPath();
        ctx.moveTo(rx, -trailerWid / 2 + 1);
        ctx.lineTo(rx, trailerWid / 2 - 1);
        ctx.stroke();
      }
    } else if (trailerType === 'lowboy') {
      // Lowboy heavy machinery platform + yellow excavator load
      ctx.fillStyle = '#1e293b';
      drawRoundedRect(ctx, -trailerLen / 2, -trailerWid / 2, trailerLen, trailerWid, 2.5);
      ctx.fill();
      ctx.strokeStyle = '#eab308';
      ctx.lineWidth = 1.1;
      ctx.stroke();
      // Heavy yellow machine on deck
      ctx.fillStyle = '#eab308';
      drawRoundedRect(ctx, -20, -10, 38, 20, 3);
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(18, -3, 24, 6); // boom arm
    } else if (trailerType === 'container') {
      // Corrugated sea container on chassis
      ctx.fillStyle = trailerHex || '#0f766e';
      drawRoundedRect(ctx, -trailerLen / 2, -trailerWid / 2, trailerLen, trailerWid, 2.5);
      ctx.fill();
      ctx.strokeStyle = '#042f2e';
      ctx.lineWidth = 1.3;
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.22)';
      ctx.lineWidth = 1.2;
      for (let rx = -trailerLen / 2 + 8; rx < trailerLen / 2 - 5; rx += 6) {
        ctx.beginPath();
        ctx.moveTo(rx, -trailerWid / 2 + 2);
        ctx.lineTo(rx, trailerWid / 2 - 2);
        ctx.stroke();
      }
    } else {
      // Curtainsider (Firanka) or Reefer (Chłodnia)
      ctx.fillStyle = trailerType === 'reefer' ? '#f8fafc' : trailerHex || '#e2e8f0';
      drawRoundedRect(ctx, -trailerLen / 2, -trailerWid / 2, trailerLen, trailerWid, 3.5);
      ctx.fill();
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.58)';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      if (trailerType === 'reefer') {
        // Thermo King front evaporator pod + blue stripe
        ctx.fillStyle = '#cbd5e1';
        drawRoundedRect(ctx, trailerLen / 2 - 11, -trailerWid / 2 + 4, 8, trailerWid - 8, 2);
        ctx.fill();
        ctx.fillStyle = '#0284c7';
        ctx.fillRect(-trailerLen / 2 + 6, -trailerWid / 2 + 2, trailerLen - 20, 2.2);
        ctx.fillRect(-trailerLen / 2 + 6, trailerWid / 2 - 4.2, trailerLen - 20, 2.2);
      } else {
        // Curtainsider roof ribs + company livery stripe
        ctx.strokeStyle = 'rgba(100, 116, 139, 0.36)';
        ctx.lineWidth = 1;
        for (let rx = -trailerLen / 2 + 12; rx < trailerLen / 2 - 6; rx += 12) {
          ctx.beginPath();
          ctx.moveTo(rx, -trailerWid / 2 + 2);
          ctx.lineTo(rx, trailerWid / 2 - 2);
          ctx.stroke();
        }
        if (companyLiveryLabel) {
          ctx.fillStyle = paintHex || '#2563eb';
          ctx.fillRect(-trailerLen / 2 + 10, -2.5, trailerLen - 20, 5);
        }
      }
    }

    // Trailer brake / tail lights
    ctx.fillStyle = braking ? '#ff2b2b' : '#991b1b';
    ctx.fillRect(-trailerLen / 2 - 0.5, -trailerWid / 2 + 2, 3, 6);
    ctx.fillRect(-trailerLen / 2 - 0.5, trailerWid / 2 - 8, 3, 6);

    // Trailer blinkers
    if (blinkerOn && (hazardBlink || blinkerDir === 'left')) {
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(-trailerLen / 2 - 0.5, -trailerWid / 2 + 0.5, 3.2, 3.5);
    }
    if (blinkerOn && (hazardBlink || blinkerDir === 'right')) {
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(-trailerLen / 2 - 0.5, trailerWid / 2 - 4, 3.2, 3.5);
    }

    if (plateNumber) {
      ctx.save();
      ctx.rotate(Math.PI / 2);
      ctx.fillStyle = 'rgba(15,23,42,0.75)';
      ctx.font = 'bold 5.5px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(plateNumber, 0, trailerLen / 2 - 4.5);
      ctx.restore();
    }

    ctx.restore();
  }

  // Draw Tractor / Solo Rigid Truck Cab
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(scale, scale);

  // Drop shadow
  ctx.fillStyle = 'rgba(0,0,0,0.38)';
  drawRoundedRect(ctx, -cabLen / 2 + 2.5, -cabWid / 2 + 3.5, cabLen, cabWid, 5.5);
  ctx.fill();

  if (highlight) {
    ctx.strokeStyle = highlightColor;
    ctx.lineWidth = 2.4;
    drawRoundedRect(ctx, -cabLen / 2 - 3.5, -cabWid / 2 - 3.5, cabLen + 7, cabWid + 7, 7);
    ctx.stroke();
  }

  // Steered front wheels & rear drive wheels
  const wheelTurn = Math.max(-0.45, Math.min(0.45, steerInput * 0.42));
  for (const wy of [-cabWid / 2 - 1.2, cabWid / 2 - 2]) {
    ctx.save();
    ctx.translate(cabLen / 2 - 11, wy + 1.6);
    ctx.rotate(wheelTurn);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-4.5, -1.6, 9, 3.2);
    ctx.restore();
    // Rear drive axle tires
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-cabLen / 2 + 8, wy + 0.2, 9, 2.8);
  }

  if (isSoloRigid) {
    // Cargo body behind rigid cab
    const boxLen = cabLen * 0.64;
    const rigidFill =
      truckBodyType === 'chlodnia'
        ? '#f8fafc'
        : truckBodyType === 'wywrotka'
          ? '#94a3b8'
          : truckBodyType === 'plandeka'
            ? '#cbd5e1'
            : trailerHex || '#e2e8f0';
    ctx.fillStyle = rigidFill;
    drawRoundedRect(ctx, -cabLen / 2, -cabWid / 2, boxLen, cabWid, 3.5);
    ctx.fill();
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.55)';
    ctx.lineWidth = 1.1;
    ctx.stroke();

    if (truckBodyType === 'wywrotka') {
      ctx.fillStyle = '#57534e';
      drawRoundedRect(ctx, -cabLen / 2 + 3, -cabWid / 2 + 3.5, boxLen - 7, cabWid - 7, 2);
      ctx.fill();
    } else if (truckBodyType === 'chlodnia') {
      ctx.fillStyle = '#0284c7';
      ctx.fillRect(-cabLen / 2 + 3, -cabWid / 2 + 2.5, boxLen - 6, 2);
      ctx.fillRect(-cabLen / 2 + 3, cabWid / 2 - 4.5, boxLen - 6, 2);
    }

    // Cab at front
    ctx.fillStyle = paintHex || '#2563eb';
    drawRoundedRect(ctx, -cabLen / 2 + boxLen - 1, -cabWid / 2 + 0.8, cabLen * 0.37, cabWid - 1.6, 5);
    ctx.fill();
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.5)';
    ctx.stroke();
  } else {
    // Chassis frame tail (fifth wheel plate)
    ctx.fillStyle = '#1e293b';
    drawRoundedRect(ctx, -cabLen / 2, -cabWid / 2 + 4, cabLen * 0.44, cabWid - 8, 2.5);
    ctx.fill();
    ctx.fillStyle = '#475569';
    ctx.beginPath();
    ctx.arc(-cabLen / 2 + 9, 0, 5, 0, Math.PI * 2);
    ctx.fill();

    // Tractor cab
    ctx.fillStyle = paintHex || '#2563eb';
    drawRoundedRect(ctx, -cabLen * 0.14, -cabWid / 2, cabLen * 0.64, cabWid, 5.5);
    ctx.fill();
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.55)';
    ctx.lineWidth = 1.1;
    ctx.stroke();

    // Cab roof air deflector / sleeper rib & brand badge stripe
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    drawRoundedRect(ctx, -cabLen * 0.08, -cabWid / 2 + 4, 8, cabWid - 8, 2);
    ctx.fill();
    if (truckBrand === 'Scania' || truckBrand === 'Volvo' || truckBrand === 'DAF') {
      ctx.fillStyle = truckBrand === 'Scania' ? '#f8fafc' : truckBrand === 'DAF' ? '#facc15' : '#38bdf8';
      ctx.fillRect(cabLen * 0.33, -cabWid / 2 + 5, 2.2, cabWid - 10);
    }
  }

  // Side mirrors (realistic TIR wing mirrors)
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(cabLen / 2 - 7, -cabWid / 2 - 3.5, 4, 3.5);
  ctx.fillRect(cabLen / 2 - 7, cabWid / 2, 4, 3.5);

  // Windshield
  ctx.fillStyle = '#0f172a';
  drawRoundedRect(ctx, cabLen / 2 - 12, -cabWid / 2 + 3.5, 8, cabWid - 7, 2.5);
  ctx.fill();

  // Headlights / DRL
  if (headlightsOn || drlOn) {
    ctx.fillStyle = headlightsOn ? '#fef9c3' : '#e0f2fe';
    ctx.fillRect(cabLen / 2 - 1.5, -cabWid / 2 + 3, 2.5, 5.5);
    ctx.fillRect(cabLen / 2 - 1.5, cabWid / 2 - 8.5, 2.5, 5.5);
  }

  // Cab rear tail/brake lights (visible on solo rigid or bobtail tractor)
  if (isSoloRigid || !hasTrailer) {
    ctx.fillStyle = braking ? '#ff2b2b' : '#991b1b';
    ctx.fillRect(-cabLen / 2 - 0.5, -cabWid / 2 + 2.5, 2.8, 5);
    ctx.fillRect(-cabLen / 2 - 0.5, cabWid / 2 - 7.5, 2.8, 5);
  }

  // Front/cab blinkers
  if (blinkerOn && (hazardBlink || blinkerDir === 'left')) {
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(cabLen / 2 - 2, -cabWid / 2 - 0.5, 3.2, 3.2);
  }
  if (blinkerOn && (hazardBlink || blinkerDir === 'right')) {
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(cabLen / 2 - 2, cabWid / 2 - 2.7, 3.2, 3.2);
  }

  ctx.restore();
}

export function drawTopDownCar(
  ctx: CanvasRenderingContext2D,
  params: {
    x: number;
    y: number;
    length: number;
    width: number;
    angle: number;
    paintHex: string;
    carClass: 'compact' | 'sedan' | 'suv' | 'sport';
    headlightsOn: boolean;
    drlOn?: boolean;
    braking: boolean;
    reversing?: boolean;
    steerInput?: number;
    alarmPhase?: number;
    highlight?: boolean;
    highlightColor?: string;
    looted?: boolean;
    uberRoofSign?: boolean;
    plateNumber?: string;
    blinkerDir?: 'left' | 'right' | null;
    blinkerOn?: boolean;
    hazardBlink?: boolean;
    trunkOpen?: boolean;
    windowTintPct?: number;
    spoilerStyle?: 'none' | 'lip' | 'sport' | 'gt_wing';
    customTopDownImg?: HTMLImageElement | null;
    customTopDownRotationDeg?: 0 | 90 | 180 | 270;
    passengerCompanion?: {
      shirtHex: string;
      headHex: string;
      hairHex: string;
    } | null;
    crush?: VehicleDamageState | null;
  }
) {
  const {
    x,
    y,
    length,
    width,
    angle,
    paintHex,
    carClass,
    headlightsOn,
    drlOn,
    braking,
    reversing,
    steerInput = 0,
    alarmPhase,
    highlight,
    highlightColor = 'rgba(52, 211, 153, 0.9)',
    looted,
    uberRoofSign,
    plateNumber,
    blinkerDir,
    blinkerOn,
    hazardBlink,
    trunkOpen = false,
    windowTintPct = 0,
    spoilerStyle = 'none',
    customTopDownImg = null,
    customTopDownRotationDeg = 0,
    passengerCompanion = null,
    crush = null,
  } = params;
  const hl = length / 2;
  const hw = width / 2;

  const frontPct = Math.max(0, Math.min(100, crush?.frontCrushPct ?? 0));
  const rearPct = Math.max(0, Math.min(100, crush?.rearCrushPct ?? 0));
  const sidePct = Math.max(0, Math.min(100, crush?.sideCrushPct ?? 0));
  const hasVisibleCrush = frontPct >= 4 || rearPct >= 4 || sidePct >= 4 || Boolean(crush?.rolledOver);
  const seedPhase = ((crush?.impactSeed ?? 0.42) * 17.3) % 1;

  const buildCrushPolygonPts = (pHl: number, pHw: number): Array<[number, number]> => {
    const fDepth = frontPct >= 4 ? (frontPct / 100) * (pHl * 0.62) : 0;
    const rDepth = rearPct >= 4 ? (rearPct / 100) * (pHl * 0.56) : 0;
    const sDepth = sidePct >= 4 ? (sidePct / 100) * (pHw * 0.72) : 0;
    const hitLeft = crush?.sideHitSide !== 'right';
    const leftDepth = hitLeft ? sDepth : crush?.rolledOver ? sDepth * 0.35 : 0;
    const rightDepth = !hitLeft ? sDepth : crush?.rolledOver ? sDepth * 0.35 : 0;

    const frontX = pHl + 4 - fDepth;
    const rearX = -pHl - 4 + rDepth;
    const topY = -pHw - 4;
    const botY = pHw + 4;

    const pts: Array<[number, number]> = [];
    // Front edge (top-right to bottom-right in car coords: +x is front)
    if (fDepth > 1.5) {
      const notch1 = fDepth * (0.28 + seedPhase * 0.2);
      const notch2 = fDepth * (0.18 + (1 - seedPhase) * 0.16);
      pts.push([frontX + notch2 * 0.45, topY + leftDepth * 0.4]);
      pts.push([frontX - notch1 * 0.55, -pHw * 0.42]);
      pts.push([frontX + notch2 * 0.25, -pHw * 0.08]);
      pts.push([frontX - notch1 * 0.7, pHw * 0.32]);
      pts.push([frontX + notch2 * 0.35, botY - rightDepth * 0.4]);
    } else {
      pts.push([pHl + 5, topY]);
      pts.push([pHl + 5, botY]);
    }
    // Right side (+y)
    if (rightDepth > 1.5) {
      pts.push([pHl * 0.36, botY - rightDepth * 0.55]);
      pts.push([pHl * 0.04, botY - rightDepth * 1.05]);
      pts.push([-pHl * 0.24, botY - rightDepth * 0.85]);
      pts.push([-pHl * 0.52, botY - rightDepth * 0.3]);
    }
    // Rear edge (-x)
    if (rDepth > 1.5) {
      const rn = rDepth * (0.24 + seedPhase * 0.18);
      pts.push([rearX - rn * 0.3, botY - rightDepth * 0.4]);
      pts.push([rearX + rn * 0.65, pHw * 0.32]);
      pts.push([rearX - rn * 0.15, 0]);
      pts.push([rearX + rn * 0.5, -pHw * 0.38]);
      pts.push([rearX - rn * 0.25, topY + leftDepth * 0.4]);
    } else {
      pts.push([-pHl - 5, botY]);
      pts.push([-pHl - 5, topY]);
    }
    // Left side (-y)
    if (leftDepth > 1.5) {
      pts.push([-pHl * 0.48, topY + leftDepth * 0.32]);
      pts.push([-pHl * 0.18, topY + leftDepth * 0.92]);
      pts.push([pHl * 0.12, topY + leftDepth * 1.04]);
      pts.push([pHl * 0.42, topY + leftDepth * 0.52]);
    }
    return pts;
  };

  const traceCrushOverlay = (pHl: number, pHw: number) => {
    if (!hasVisibleCrush) return;
    const pts = buildCrushPolygonPts(pHl, pHw);
    // Jagged exposed frame edge along the crushed/missing zones
    ctx.save();
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    pts.forEach(([px, py], i) => {
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.closePath();
    ctx.stroke();

    // Inner crumpled metallic edge highlight where body chunk was sheared off
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.72)';
    ctx.lineWidth = 1.1;
    ctx.setLineDash([4, 3]);
    ctx.stroke();
    ctx.setLineDash([]);

    // Cracked glass marks on windshield/rear window
    if (crush?.windowsBroken) {
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.78)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(pHl * 0.14, -pHw * 0.45);
      ctx.lineTo(pHl * 0.28, -pHw * 0.08);
      ctx.lineTo(pHl * 0.16, pHw * 0.32);
      ctx.moveTo(pHl * 0.25, -pHw * 0.22);
      ctx.lineTo(pHl * 0.34, -pHw * 0.35);
      ctx.stroke();
    }

    // Engine bay smoke/scorch hint if engine disabled or heavily crushed front
    if (crush?.engineDisabled || frontPct >= 45) {
      const darkGrad = ctx.createRadialGradient(pHl * 0.55, 0, 2, pHl * 0.55, 0, pHw * 0.85);
      darkGrad.addColorStop(0, 'rgba(15, 23, 42, 0.78)');
      darkGrad.addColorStop(1, 'rgba(15, 23, 42, 0)');
      ctx.fillStyle = darkGrad;
      ctx.beginPath();
      ctx.arc(pHl * 0.55, 0, pHw * 0.85, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  };

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);

  const hasReadyCustomTopDown = Boolean(
    customTopDownImg && customTopDownImg.complete && customTopDownImg.naturalWidth > 0
  );

  if (hasReadyCustomTopDown && customTopDownImg) {
    const rotDeg = customTopDownRotationDeg ?? 0;
    const isQuarterTurn = rotDeg % 180 !== 0;
    const natW = Math.max(1, customTopDownImg.naturalWidth);
    const natH = Math.max(1, customTopDownImg.naturalHeight);
    const effLenPx = isQuarterTurn ? natH : natW;
    const effWidPx = isQuarterTurn ? natW : natH;
    const aspectRatio = effWidPx / effLenPx;

    const targetLen = Math.max(length, 88);
    const targetWid = Math.max(28, Math.min(76, Math.round(targetLen * aspectRatio)));
    const drawW = isQuarterTurn ? targetWid : targetLen;
    const drawH = isQuarterTurn ? targetLen : targetWid;
    const thl = targetLen / 2;
    const thw = targetWid / 2;

    // Soft radial drop shadow beneath the photo vehicle (no default car box or tires)
    ctx.save();
    ctx.scale(1, Math.max(0.42, targetWid / targetLen));
    const shadowGrad = ctx.createRadialGradient(2, 4, thl * 0.15, 2, 4, thl * 1.04);
    shadowGrad.addColorStop(0, 'rgba(0, 0, 0, 0.34)');
    shadowGrad.addColorStop(0.65, 'rgba(0, 0, 0, 0.16)');
    shadowGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = shadowGrad;
    ctx.beginPath();
    ctx.arc(2, 4, thl * 1.04, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    if (highlight) {
      ctx.strokeStyle = highlightColor;
      ctx.lineWidth = 2.4;
      drawRoundedRect(ctx, -thl - 4, -thw - 4, targetLen + 8, targetWid + 8, 12);
      ctx.stroke();
    }

    ctx.save();
    if (hasVisibleCrush) {
      const clipPts = buildCrushPolygonPts(thl, thw);
      ctx.beginPath();
      clipPts.forEach(([px, py], i) => {
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.closePath();
      ctx.clip();
    }
    if (rotDeg !== 0) {
      ctx.rotate((rotDeg * Math.PI) / 180);
    }
    ctx.drawImage(customTopDownImg, -drawW / 2, -drawH / 2, drawW, drawH);
    ctx.restore();
    if (hasVisibleCrush) {
      traceCrushOverlay(thl, thw);
    }

    if (headlightsOn) {
      ctx.fillStyle = 'rgba(254, 249, 195, 0.25)';
      ctx.beginPath();
      ctx.arc(thl + 3, -thw * 0.55, 7, 0, Math.PI * 2);
      ctx.arc(thl + 3, thw * 0.55, 7, 0, Math.PI * 2);
      ctx.fill();
    }
    if (braking) {
      ctx.fillStyle = 'rgba(239, 68, 68, 0.55)';
      ctx.beginPath();
      ctx.arc(-thl - 2, -thw * 0.55, 7, 0, Math.PI * 2);
      ctx.arc(-thl - 2, thw * 0.55, 7, 0, Math.PI * 2);
      ctx.fill();
    }
    if (reversing) {
      ctx.fillStyle = 'rgba(241, 245, 249, 0.42)';
      ctx.beginPath();
      ctx.arc(-thl - 2, -thw * 0.3, 5.5, 0, Math.PI * 2);
      ctx.arc(-thl - 2, thw * 0.3, 5.5, 0, Math.PI * 2);
      ctx.fill();
    }
    if (hazardBlink && blinkerOn) {
      for (const sideY of [-thw * 0.65, thw * 0.65]) {
        ctx.fillStyle = 'rgba(245, 158, 11, 0.55)';
        ctx.beginPath();
        ctx.arc(thl, sideY, 7, 0, Math.PI * 2);
        ctx.arc(-thl, sideY, 7, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (blinkerOn && blinkerDir) {
      const sideY = blinkerDir === 'left' ? -thw * 0.65 : thw * 0.65;
      ctx.fillStyle = 'rgba(245, 158, 11, 0.52)';
      ctx.beginPath();
      ctx.arc(thl, sideY, 7, 0, Math.PI * 2);
      ctx.arc(-thl, sideY, 7, 0, Math.PI * 2);
      ctx.fill();
    }

    if (uberRoofSign) {
      ctx.save();
      ctx.fillStyle = '#ffffff';
      ctx.shadowColor = '#38bdf8';
      ctx.shadowBlur = 10;
      drawRoundedRect(ctx, -9, -11, 18, 22, 3);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.rotate(-Math.PI / 2);
      ctx.fillStyle = '#09090b';
      ctx.font = '800 7px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('UBER', 0, 0);
      ctx.restore();
    }

    ctx.restore();
    return;
  }

  // Soft ground shadow (transparent background, no box)
  ctx.fillStyle = 'rgba(0,0,0,0.34)';
  drawRoundedRect(ctx, -hl + 3, -hw + 4, length, width, carClass === 'sport' ? 10 : 8);
  ctx.fill();

  // Interactive outline
  if (highlight) {
    ctx.strokeStyle = highlightColor;
    ctx.lineWidth = 2.6;
    drawRoundedRect(ctx, -hl - 4, -hw - 4, length + 8, width + 8, 11);
    ctx.stroke();
  }

  // Tires (front wheels turn subtly with steering input)
  ctx.fillStyle = '#0f172a';
  const wheelTurn = Math.max(-0.42, Math.min(0.42, steerInput * 0.36));
  const drawFrontWheel = (wx: number, wy: number) => {
    ctx.save();
    ctx.translate(wx, wy);
    if (wheelTurn !== 0) ctx.rotate(wheelTurn);
    ctx.fillRect(-6, -2, 12, 4);
    ctx.restore();
  };
  drawFrontWheel(hl - 12, -hw + 0.5);
  drawFrontWheel(hl - 12, hw - 0.5);
  ctx.fillRect(-hl + 7, -hw - 1.5, 12, 4);
  ctx.fillRect(-hl + 7, hw - 2.5, 12, 4);

  const cornerRadius =
    carClass === 'sport' ? 11 : carClass === 'suv' ? 6 : carClass === 'compact' ? 8 : 7;

  {
    ctx.save();
    if (hasVisibleCrush) {
      const clipPts = buildCrushPolygonPts(hl, hw);
      ctx.beginPath();
      clipPts.forEach(([px, py], i) => {
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.closePath();
      ctx.clip();
    }
    // Main body shell tailored by carClass
    ctx.fillStyle = paintHex;
    drawRoundedRect(ctx, -hl, -hw, length, width, cornerRadius);
    ctx.fill();
    ctx.strokeStyle = 'rgba(15,23,42,0.5)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Side mirrors
    ctx.fillStyle = paintHex;
    ctx.fillRect(hl * 0.16, -hw - 3, 5, 3);
    ctx.fillRect(hl * 0.16, hw, 5, 3);

    // Hood contour lines
    ctx.strokeStyle = 'rgba(15,23,42,0.22)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(hl * 0.38, -hw + 5);
    ctx.lineTo(hl * 0.84, -hw + 7);
    ctx.moveTo(hl * 0.38, hw - 5);
    ctx.lineTo(hl * 0.84, hw - 7);
    ctx.stroke();

    // Sport hood stripes + rear spoiler + twin exhausts
    if (carClass === 'sport') {
      ctx.fillStyle = 'rgba(255,255,255,0.24)';
      ctx.fillRect(hl * 0.28, -4.5, hl * 0.62, 3);
      ctx.fillRect(hl * 0.28, 1.5, hl * 0.62, 3);
      // Rear wing
      ctx.fillStyle = '#0f172a';
      drawRoundedRect(ctx, -hl - 1, -hw + 2, 5, width - 4, 2);
      ctx.fill();
      // Dual exhaust tips
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(-hl - 2, -hw + 6, 3, 4);
      ctx.fillRect(-hl - 2, hw - 10, 3, 4);
    }

    // Custom Tuning Spoiler (if not already drawn by sport class)
    if (carClass !== 'sport' && spoilerStyle && spoilerStyle !== 'none') {
      ctx.fillStyle = '#0f172a';
      const wingThickness = spoilerStyle === 'gt_wing' ? 6 : spoilerStyle === 'sport' ? 4.5 : 3;
      drawRoundedRect(ctx, -hl - 1, -hw + 2, wingThickness, width - 4, 2);
      ctx.fill();
    }

    // Cabin glass (respects windowTintPct)
    const cabinFront =
      carClass === 'sport' ? hl * 0.22 : carClass === 'compact' ? hl * 0.28 : hl * 0.34;
    const cabinBack =
      carClass === 'suv' ? -hl * 0.82 : carClass === 'compact' ? -hl * 0.78 : -hl * 0.58;
    ctx.fillStyle = windowTintPct >= 90 ? '#030712' : windowTintPct >= 65 ? '#090d16' : windowTintPct >= 35 ? '#0f172a' : '#1e293b';
    drawRoundedRect(ctx, cabinBack, -hw + 4.5, cabinFront - cabinBack, width - 9, 4);
    ctx.fill();

    // Front passenger companion silhouette visible inside front windshield right seat
    if (passengerCompanion) {
      const seatX = cabinFront - 5.5;
      const seatY = hw * 0.34;
      ctx.save();
      ctx.globalAlpha = windowTintPct >= 85 ? 0.55 : 0.9;
      ctx.fillStyle = passengerCompanion.shirtHex || '#fb7185';
      drawRoundedRect(ctx, seatX - 4, seatY - 5, 7, 10, 3);
      ctx.fill();
      ctx.fillStyle = passengerCompanion.headHex || '#f1c27d';
      ctx.beginPath();
      ctx.arc(seatX, seatY, 3.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = passengerCompanion.hairHex || '#3b2416';
      ctx.beginPath();
      ctx.arc(seatX - 1.1, seatY, 3.7, Math.PI * 0.45, Math.PI * 1.65);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // Roof panel
    const roofFront = carClass === 'sport' ? hl * 0.02 : hl * 0.1;
    const roofBack =
      carClass === 'suv' ? -hl * 0.68 : carClass === 'compact' ? -hl * 0.64 : -hl * 0.36;
    ctx.fillStyle = paintHex;
    drawRoundedRect(ctx, roofBack, -hw + 6.5, roofFront - roofBack, width - 13, 3);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    drawRoundedRect(
      ctx,
      roofBack + 2,
      -hw + 7.5,
      Math.max(4, roofFront - roofBack - 4),
      (width - 15) * 0.45,
      2
    );
    ctx.fill();

    // SUV roof rails
    if (carClass === 'suv') {
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(roofBack + 3, -hw + 5.5, roofFront - roofBack - 6, 1.8);
      ctx.fillRect(roofBack + 3, hw - 7.3, roofFront - roofBack - 6, 1.8);
    }
    ctx.restore();
    if (hasVisibleCrush) {
      traceCrushOverlay(hl, hw);
    }
  }

  // Glowing UBER roof sign
  if (uberRoofSign) {
    ctx.save();
    ctx.fillStyle = '#ffffff';
    ctx.shadowColor = '#38bdf8';
    ctx.shadowBlur = 10;
    drawRoundedRect(ctx, -9, -11, 18, 22, 3);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.rotate(-Math.PI / 2);
    ctx.fillStyle = '#09090b';
    ctx.font = '800 7px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('UBER', 0, 0);
    ctx.restore();
  }

  // Headlights (Low beam vs LED DRL vs Off)
  ctx.fillStyle = headlightsOn ? '#fef9c3' : drlOn ? '#e0f2fe' : '#64748b';
  ctx.fillRect(hl - 3, -hw + 4, 3, 6);
  ctx.fillRect(hl - 3, hw - 10, 3, 6);
  if (drlOn && !headlightsOn) {
    ctx.fillStyle = 'rgba(186, 230, 253, 0.7)';
    ctx.fillRect(hl - 1, -hw + 3.5, 2, 7);
    ctx.fillRect(hl - 1, hw - 10.5, 2, 7);
  }

  // Taillights
  ctx.fillStyle = braking || headlightsOn ? '#ef4444' : '#7f1d1d';
  ctx.fillRect(-hl, -hw + 4, 2.5, 6);
  ctx.fillRect(-hl, hw - 10, 2.5, 6);

  if (braking) {
    ctx.fillStyle = 'rgba(239, 68, 68, 0.65)';
    ctx.beginPath();
    ctx.arc(-hl - 2, -hw + 7, 8, 0, Math.PI * 2);
    ctx.arc(-hl - 2, hw - 7, 8, 0, Math.PI * 2);
    ctx.fill();
  }

  // White Reverse Lights (Światła cofania)
  if (reversing) {
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(-hl - 0.5, -hw + 11, 2.5, 4);
    ctx.fillRect(-hl - 0.5, hw - 15, 2.5, 4);
    ctx.fillStyle = 'rgba(241, 245, 249, 0.45)';
    ctx.beginPath();
    ctx.arc(-hl - 3, -hw + 13, 6.5, 0, Math.PI * 2);
    ctx.arc(-hl - 3, hw - 13, 6.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Open trunk / tailgate indicator (when unlocked/popped via key fob)
  if (trunkOpen) {
    ctx.save();
    ctx.fillStyle = '#090d16';
    drawRoundedRect(ctx, -hl - 3, -hw + 5, 11, width - 10, 2.5);
    ctx.fill();
    ctx.fillStyle = paintHex;
    ctx.strokeStyle = 'rgba(15,23,42,0.75)';
    ctx.lineWidth = 1;
    drawRoundedRect(ctx, -hl - 7, -hw + 4.5, 9, width - 9, 2.5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(253, 224, 71, 0.72)';
    ctx.fillRect(-hl + 1, -4, 3, 8);
    ctx.restore();
  }

  // Turn signals / Hazard blinkers (Kierunkowskazy / Światła awaryjne)
  if (hazardBlink && blinkerOn) {
    for (const sideYFront of [-hw + 1.5, hw - 5.5]) {
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(hl - 3.5, sideYFront, 4.5, 4.5);
      ctx.fillRect(-hl - 0.5, sideYFront, 4.5, 4.5);
      ctx.fillStyle = 'rgba(245, 158, 11, 0.58)';
      ctx.beginPath();
      ctx.arc(hl, sideYFront + 2.2, 8.5, 0, Math.PI * 2);
      ctx.arc(-hl, sideYFront + 2.2, 8.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (blinkerOn && blinkerDir) {
    const sideYFront = blinkerDir === 'left' ? -hw + 1.5 : hw - 5.5;
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(hl - 3.5, sideYFront, 4.5, 4.5);
    ctx.fillRect(-hl - 0.5, sideYFront, 4.5, 4.5);
    ctx.fillStyle = 'rgba(245, 158, 11, 0.52)';
    ctx.beginPath();
    ctx.arc(hl, sideYFront + 2.2, 8, 0, Math.PI * 2);
    ctx.arc(-hl, sideYFront + 2.2, 8, 0, Math.PI * 2);
    ctx.fill();
  }

  // Polish Rear License Plate (compact crisp micro-plate on rear bumper)
  if (plateNumber) {
    ctx.save();
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(-hl - 1, -7, 3.2, 14);
    ctx.fillStyle = '#1d4ed8';
    ctx.fillRect(-hl - 1, -7, 3.2, 3.2);
    ctx.restore();
  }

  if (looted) {
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, -hw);
    ctx.lineTo(8, -hw - 7);
    ctx.stroke();
  }

  if (alarmPhase && alarmPhase > 0) {
    const isRed = Math.floor(alarmPhase * 8) % 2 === 0;
    const glowColor = isRed ? 'rgba(239, 68, 68, 0.55)' : 'rgba(59, 130, 246, 0.55)';
    const coreColor = isRed ? '#ef4444' : '#3b82f6';
    const grad = ctx.createRadialGradient(0, 0, 4, 0, 0, 56);
    grad.addColorStop(0, glowColor);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, 56, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = coreColor;
    ctx.beginPath();
    ctx.arc(0, 0, 5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

export function drawTopDownMotoVehicle(
  ctx: CanvasRenderingContext2D,
  params: {
    x: number;
    y: number;
    angle: number;
    paintHex: string;
    motoCategory: MotoVehicleCategory;
    occupied?: boolean;
    highlight?: boolean;
    headlightsOn?: boolean;
    drlOn?: boolean;
    braking?: boolean;
    steerInput?: number;
    plateNumber?: string;
    hazardBlink?: boolean;
    blinkerOn?: boolean;
    wheelieActive?: boolean;
  }
) {
  const {
    x,
    y,
    angle,
    paintHex,
    motoCategory,
    occupied = false,
    highlight = false,
    headlightsOn = false,
    drlOn = false,
    braking = false,
    steerInput = 0,
    plateNumber,
    hazardBlink = false,
    blinkerOn = false,
    wheelieActive = false,
  } = params;
  const wheelTurn = Math.max(-0.48, Math.min(0.48, steerInput * 0.42));

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  if (wheelieActive) {
    ctx.scale(0.84, 1.06);
  }

  if (motoCategory === 'escooter') {
    if (highlight) {
      ctx.strokeStyle = occupied ? 'rgba(56, 189, 248, 0.9)' : 'rgba(250, 204, 21, 0.85)';
      ctx.lineWidth = 2.2;
      drawRoundedRect(ctx, -20, -10, 40, 20, 7);
      ctx.stroke();
    }
    // Ground shadow
    ctx.fillStyle = 'rgba(0,0,0,0.34)';
    drawRoundedRect(ctx, -14, -4, 30, 9, 4);
    ctx.fill();
    // Rear & front wheels
    ctx.fillStyle = '#090d16';
    drawRoundedRect(ctx, -16, -2.2, 8, 4.4, 2);
    ctx.fill();
    ctx.save();
    ctx.translate(12, 0);
    ctx.rotate(wheelTurn);
    ctx.fillStyle = '#090d16';
    drawRoundedRect(ctx, -4, -2.2, 8, 4.4, 2);
    ctx.fill();
    // Handlebar T-stem
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(0, -8);
    ctx.lineTo(0, 8);
    ctx.stroke();
    ctx.restore();
    // Deck
    ctx.fillStyle = '#1e293b';
    drawRoundedRect(ctx, -12, -3.8, 22, 7.6, 2.5);
    ctx.fill();
    ctx.fillStyle = paintHex;
    ctx.fillRect(-10, -2.2, 18, 4.4);
    // Rider standing on deck
    if (occupied) {
      ctx.fillStyle = '#0f172a';
      drawRoundedRect(ctx, -7, -8, 12, 16, 5);
      ctx.fill();
      ctx.fillStyle = paintHex;
      ctx.beginPath();
      ctx.arc(1, 0, 5.5, 0, Math.PI * 2);
      ctx.fill();
    }
    if (headlightsOn || drlOn) {
      ctx.fillStyle = '#fef9c3';
      ctx.beginPath();
      ctx.arc(16, 0, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
    if (braking) {
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(-17, -2, 2.5, 4);
    }
    ctx.restore();
    return;
  }

  if (motoCategory === 'quad') {
    const len = 46;
    const wid = 32;
    const hl = len / 2;
    const hw = wid / 2;
    if (highlight) {
      ctx.strokeStyle = occupied ? 'rgba(56, 189, 248, 0.9)' : 'rgba(250, 204, 21, 0.85)';
      ctx.lineWidth = 2.4;
      drawRoundedRect(ctx, -hl - 4, -hw - 4, len + 8, wid + 8, 8);
      ctx.stroke();
    }
    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.34)';
    drawRoundedRect(ctx, -hl + 2, -hw + 3, len, wid, 6);
    ctx.fill();
    // 4 Wide Off-road ATV Wheels
    ctx.fillStyle = '#090d16';
    for (const wx of [hl - 9, -hl + 9]) {
      for (const wy of [-hw + 3, hw - 3]) {
        ctx.save();
        ctx.translate(wx, wy);
        if (wx > 0 && wheelTurn !== 0) ctx.rotate(wheelTurn * 0.85);
        drawRoundedRect(ctx, -7, -3.5, 14, 7, 2);
        ctx.fill();
        ctx.restore();
      }
    }
    // ATV Fairings & Steel Front/Rear Racks
    ctx.fillStyle = paintHex;
    drawRoundedRect(ctx, -hl + 3, -hw + 6, len - 6, wid - 12, 6);
    ctx.fill();
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.6;
    ctx.strokeRect(hl - 11, -hw + 7, 8, wid - 14); // front bumper rack
    ctx.strokeRect(-hl + 3, -hw + 7, 8, wid - 14); // rear cargo rack
    // Long straddle seat
    ctx.fillStyle = '#18181b';
    drawRoundedRect(ctx, -10, -5, 20, 10, 3);
    ctx.fill();
    // Handlebars
    ctx.save();
    ctx.translate(9, 0);
    ctx.rotate(wheelTurn * 0.85);
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.lineTo(0, 10);
    ctx.stroke();
    ctx.restore();
    // Rider
    if (occupied) {
      ctx.fillStyle = '#1e293b';
      drawRoundedRect(ctx, -7, -8.5, 14, 17, 5);
      ctx.fill();
      ctx.fillStyle = paintHex;
      ctx.beginPath();
      ctx.arc(2, 0, 6.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(4, -3, 4, 6); // visor
    }
    if (headlightsOn || drlOn) {
      ctx.fillStyle = '#fef9c3';
      ctx.fillRect(hl - 3, -hw + 7, 3, 4.5);
      ctx.fillRect(hl - 3, hw - 11.5, 3, 4.5);
    }
    if (braking) {
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(-hl, -5, 3, 10);
    }
    if (plateNumber) {
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(-hl - 1, -4, 2.5, 8);
    }
    if (hazardBlink && blinkerOn) {
      for (const sideY of [-hw + 4, hw - 7]) {
        ctx.fillStyle = '#f59e0b';
        ctx.fillRect(hl - 3, sideY, 3, 3);
        ctx.fillRect(-hl, sideY, 3, 3);
        ctx.fillStyle = 'rgba(245, 158, 11, 0.55)';
        ctx.beginPath();
        ctx.arc(hl - 1, sideY + 1.5, 6, 0, Math.PI * 2);
        ctx.arc(-hl + 1, sideY + 1.5, 6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
    return;
  }

  // Motorcycle / Cross / Enduro / E-Cross
  const len = 44;
  const wid = 17;
  const hl = len / 2;
  if (highlight) {
    ctx.strokeStyle = occupied ? 'rgba(56, 189, 248, 0.9)' : 'rgba(250, 204, 21, 0.85)';
    ctx.lineWidth = 2.2;
    drawRoundedRect(ctx, -hl - 4, -wid / 2 - 4, len + 8, wid + 8, 7);
    ctx.stroke();
  }
  // Shadow
  ctx.fillStyle = 'rgba(0,0,0,0.34)';
  drawRoundedRect(ctx, -hl + 2, -4, len, 10, 4);
  ctx.fill();
  // Rear tire + exhaust
  ctx.fillStyle = '#090d16';
  drawRoundedRect(ctx, -hl, -3, 14, 6, 2);
  ctx.fill();
  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(-hl + 2, 3.2, 11, 2.2);
  // Front tire + fork + wide handlebar
  ctx.save();
  ctx.translate(hl - 6, 0);
  ctx.rotate(wheelTurn * 0.85);
  ctx.fillStyle = '#090d16';
  drawRoundedRect(ctx, -6, -2.5, 13, 5, 2);
  ctx.fill();
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(-2, -9.5);
  ctx.lineTo(-2, 9.5);
  ctx.stroke();
  ctx.restore();
  // Tank & fairings
  ctx.fillStyle = paintHex;
  drawRoundedRect(ctx, -8, -5.2, 22, 10.4, 4);
  ctx.fill();
  // Saddle
  ctx.fillStyle = '#18181b';
  drawRoundedRect(ctx, -14, -3.8, 14, 7.6, 3);
  ctx.fill();
  // Rider with helmet
  if (occupied) {
    ctx.fillStyle = '#0f172a';
    drawRoundedRect(ctx, -7, -8.5, 13, 17, 5);
    ctx.fill();
    ctx.fillStyle = paintHex;
    ctx.beginPath();
    ctx.arc(2.5, 0, 5.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#020617';
    ctx.fillRect(5, -2.8, 3.2, 5.6);
  }
  if (headlightsOn || drlOn) {
    ctx.fillStyle = '#fef9c3';
    ctx.beginPath();
    ctx.arc(hl - 1, 0, 2.6, 0, Math.PI * 2);
    ctx.fill();
  }
  if (braking) {
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(-hl - 0.5, -2.5, 2.8, 5);
  }
  if (plateNumber) {
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(-hl - 1, -3.5, 2, 7);
  }
  if (hazardBlink && blinkerOn) {
    for (const sideY of [-8.5, 5.5]) {
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(hl - 7, sideY, 3, 3);
      ctx.fillRect(-hl + 1, sideY, 3, 3);
      ctx.fillStyle = 'rgba(245, 158, 11, 0.55)';
      ctx.beginPath();
      ctx.arc(hl - 5.5, sideY + 1.5, 6, 0, Math.PI * 2);
      ctx.arc(-hl + 2.5, sideY + 1.5, 6, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

const POLICE_CRUISER_2D_SRC =
  '/assets/aistudio/file_0000000072a0820a8760216e70ac6ada_40bf06c6.png';
const POLICE_NEW_SHEET_OFF_SRC =
  '/assets/aistudio/file_00000000dfe4822f8065f0be6731fb87_f506c814.png';
const POLICE_NEW_SHEET_ON_SRC =
  '/assets/aistudio/file_000000002794822f84413ace079a1112_bc561a52.png';

type NewPoliceSheetVariant = 'crafter' | 'man_tge' | 'passat';

let policeCruiserSpriteCanvas: HTMLCanvasElement | null = null;
let policeCruiserImgLoading = false;
const policeNewSpritesOff: Partial<Record<NewPoliceSheetVariant, HTMLCanvasElement>> = {};
const policeNewSpritesOn: Partial<Record<NewPoliceSheetVariant, HTMLCanvasElement>> = {};
let policeNewSheetOffLoading = false;
let policeNewSheetOnLoading = false;

function buildPoliceCruiserCutoutSprite(img: HTMLImageElement): HTMLCanvasElement | null {
  if (typeof document === 'undefined' || !img.naturalWidth || !img.naturalHeight) return null;

  const scaleDiv = img.naturalWidth > 1200 ? 4 : img.naturalWidth > 600 ? 2 : 1;
  const sw = Math.max(64, Math.round(img.naturalWidth / scaleDiv));
  const sh = Math.max(48, Math.round(img.naturalHeight / scaleDiv));

  const work = document.createElement('canvas');
  work.width = sw;
  work.height = sh;
  const wCtx = work.getContext('2d', { willReadFrequently: true });
  if (!wCtx) return null;

  wCtx.drawImage(img, 0, 0, sw, sh);
  const imgData = wCtx.getImageData(0, 0, sw, sh);
  const data = imgData.data;

  // 1. Border flood-fill to strip dark asphalt and far-right parking lane dashes
  const bgMask = new Uint8Array(sw * sh);
  const queue = new Int32Array(sw * sh);
  let head = 0;
  let tail = 0;

  const isBgPixel = (x: number, y: number): boolean => {
    const idx4 = (y * sw + x) * 4;
    const r = data[idx4];
    const g = data[idx4 + 1];
    const b = data[idx4 + 2];
    const mx = Math.max(r, g, b);
    const mn = Math.min(r, g, b);
    const avg = (r + g + b) / 3;
    if (x >= sw * 0.94 && mx - mn <= 32) return true;
    return mx - mn <= 24 && avg >= 18 && avg <= 125;
  };

  const pushBg = (x: number, y: number) => {
    const idx = y * sw + x;
    if (!bgMask[idx] && isBgPixel(x, y)) {
      bgMask[idx] = 1;
      queue[tail++] = idx;
    }
  };

  for (let x = 0; x < sw; x++) {
    pushBg(x, 0);
    pushBg(x, sh - 1);
  }
  for (let y = 0; y < sh; y++) {
    pushBg(0, y);
    pushBg(sw - 1, y);
  }

  while (head < tail) {
    const idx = queue[head++];
    const x = idx % sw;
    const y = (idx / sw) | 0;
    if (x > 0) pushBg(x - 1, y);
    if (x < sw - 1) pushBg(x + 1, y);
    if (y > 0) pushBg(x, y - 1);
    if (y < sh - 1) pushBg(x, y + 1);
  }

  // 2. Keep only the main connected car component around center (discards stray pebbles)
  const carMask = new Uint8Array(sw * sh);
  const cQueue = new Int32Array(sw * sh);
  let cHead = 0;
  let cTail = 0;
  const centerIdx = Math.floor(sh / 2) * sw + Math.floor(sw / 2);
  if (!bgMask[centerIdx]) {
    carMask[centerIdx] = 1;
    cQueue[cTail++] = centerIdx;
  }
  while (cHead < cTail) {
    const idx = cQueue[cHead++];
    const x = idx % sw;
    const y = (idx / sw) | 0;
    if (x > 0) {
      const n = idx - 1;
      if (!bgMask[n] && !carMask[n]) { carMask[n] = 1; cQueue[cTail++] = n; }
    }
    if (x < sw - 1) {
      const n = idx + 1;
      if (!bgMask[n] && !carMask[n]) { carMask[n] = 1; cQueue[cTail++] = n; }
    }
    if (y > 0) {
      const n = idx - sw;
      if (!bgMask[n] && !carMask[n]) { carMask[n] = 1; cQueue[cTail++] = n; }
    }
    if (y < sh - 1) {
      const n = idx + sw;
      if (!bgMask[n] && !carMask[n]) { carMask[n] = 1; cQueue[cTail++] = n; }
    }
  }

  // Fallback if center flood somehow failed
  if (cTail < 500) {
    const fallback = document.createElement('canvas');
    fallback.width = sw;
    fallback.height = sh;
    const fCtx = fallback.getContext('2d');
    if (!fCtx) return null;
    fCtx.translate(sw / 2, sh / 2);
    fCtx.rotate(Math.PI);
    fCtx.drawImage(img, -sw / 2, -sh / 2, sw, sh);
    return fallback;
  }

  // 3. Apply alpha transparency + gentle 1px edge feathering and compute tight bounding box
  let minX = sw;
  let maxX = 0;
  let minY = sh;
  let maxY = 0;

  for (let y = 0; y < sh; y++) {
    for (let x = 0; x < sw; x++) {
      const idx = y * sw + x;
      const idx4 = idx * 4;
      if (!carMask[idx]) {
        data[idx4 + 3] = 0;
      } else {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
        const touchesBg =
          (x > 0 && !carMask[idx - 1]) ||
          (x < sw - 1 && !carMask[idx + 1]) ||
          (y > 0 && !carMask[idx - sw]) ||
          (y < sh - 1 && !carMask[idx + sw]);
        if (touchesBg) {
          data[idx4 + 3] = 205;
        }
      }
    }
  }

  wCtx.putImageData(imgData, 0, 0);

  const bw = Math.max(16, maxX - minX + 1);
  const bh = Math.max(16, maxY - minY + 1);

  // Rotate 180° so front of the cruiser faces +X (angle = 0)
  const out = document.createElement('canvas');
  out.width = bw;
  out.height = bh;
  const oCtx = out.getContext('2d');
  if (!oCtx) return null;

  oCtx.save();
  oCtx.translate(bw / 2, bh / 2);
  oCtx.rotate(Math.PI);
  oCtx.drawImage(work, minX, minY, bw, bh, -bw / 2, -bh / 2, bw, bh);
  oCtx.restore();

  return out;
}

function buildPoliceCruiserSheetVariants(
  img: HTMLImageElement
): Partial<Record<NewPoliceSheetVariant, HTMLCanvasElement>> {
  const result: Partial<Record<NewPoliceSheetVariant, HTMLCanvasElement>> = {};
  if (typeof document === 'undefined' || !img.naturalWidth || !img.naturalHeight) return result;

  const targetScale = img.naturalWidth > 1200 ? 0.5 : 1;
  const sw = Math.max(180, Math.round(img.naturalWidth * targetScale));
  const sh = Math.max(120, Math.round(img.naturalHeight * targetScale));

  const work = document.createElement('canvas');
  work.width = sw;
  work.height = sh;
  const wCtx = work.getContext('2d', { willReadFrequently: true });
  if (!wCtx) return result;

  wCtx.drawImage(img, 0, 0, sw, sh);
  const imgData = wCtx.getImageData(0, 0, sw, sh);
  const data = imgData.data;

  // Scan columns for non-white vehicle pixels to isolate the 3 side-by-side vehicles
  const colHasContent = new Uint8Array(sw);
  for (let x = 0; x < sw; x++) {
    let hits = 0;
    for (let y = 0; y < sh; y += 2) {
      const idx4 = (y * sw + x) * 4;
      if (data[idx4 + 3] > 20 && (data[idx4] < 242 || data[idx4 + 1] < 242 || data[idx4 + 2] < 242)) {
        hits++;
        if (hits >= 3) {
          colHasContent[x] = 1;
          break;
        }
      }
    }
  }

  const rawSegments: Array<{ x0: number; x1: number }> = [];
  let inSeg = false;
  let segStart = 0;
  let gapCount = 0;
  for (let x = 0; x < sw; x++) {
    if (colHasContent[x]) {
      if (!inSeg) {
        inSeg = true;
        segStart = x;
      }
      gapCount = 0;
    } else if (inSeg) {
      gapCount++;
      if (gapCount >= 10) {
        const segEnd = x - gapCount;
        if (segEnd - segStart >= 36) {
          rawSegments.push({ x0: Math.max(0, segStart - 3), x1: Math.min(sw - 1, segEnd + 3) });
        }
        inSeg = false;
      }
    }
  }
  if (inSeg && sw - 1 - segStart >= 36) {
    rawSegments.push({ x0: Math.max(0, segStart - 3), x1: sw - 1 });
  }

  // Fallback equal thirds if column scan didn't detect exact 3 slices
  const segments =
    rawSegments.length >= 3
      ? rawSegments.slice(0, 3)
      : [
          { x0: 0, x1: Math.floor(sw * 0.34) },
          { x0: Math.floor(sw * 0.34), x1: Math.floor(sw * 0.67) },
          { x0: Math.floor(sw * 0.67), x1: sw - 1 },
        ];

  const variantOrder: NewPoliceSheetVariant[] = ['crafter', 'man_tge', 'passat'];

  segments.forEach((seg, sIdx) => {
    const variant = variantOrder[sIdx];
    if (!variant) return;
    const rw = seg.x1 - seg.x0 + 1;
    const rh = sh;
    if (rw < 24 || rh < 24) return;

    const sliceCanvas = document.createElement('canvas');
    sliceCanvas.width = rw;
    sliceCanvas.height = rh;
    const sCtx = sliceCanvas.getContext('2d', { willReadFrequently: true });
    if (!sCtx) return;
    sCtx.drawImage(work, seg.x0, 0, rw, rh, 0, 0, rw, rh);

    const sData = sCtx.getImageData(0, 0, rw, rh);
    const px = sData.data;

    // Border flood-fill on bright white exterior background (preserves white vehicle roof interior!)
    const bgMask = new Uint8Array(rw * rh);
    const queue = new Int32Array(rw * rh);
    let head = 0;
    let tail = 0;

    const isWhiteBg = (i4: number): boolean => {
      const r = px[i4];
      const g = px[i4 + 1];
      const b = px[i4 + 2];
      const mn = Math.min(r, g, b);
      const mx = Math.max(r, g, b);
      return mn >= 238 && mx - mn <= 16;
    };

    const pushIfBg = (x: number, y: number) => {
      const idx = y * rw + x;
      if (!bgMask[idx] && isWhiteBg(idx * 4)) {
        bgMask[idx] = 1;
        queue[tail++] = idx;
      }
    };

    for (let x = 0; x < rw; x++) {
      pushIfBg(x, 0);
      pushIfBg(x, rh - 1);
    }
    for (let y = 0; y < rh; y++) {
      pushIfBg(0, y);
      pushIfBg(rw - 1, y);
    }

    while (head < tail) {
      const idx = queue[head++];
      const x = idx % rw;
      const y = (idx / rw) | 0;
      if (x > 0) pushIfBg(x - 1, y);
      if (x < rw - 1) pushIfBg(x + 1, y);
      if (y > 0) pushIfBg(x, y - 1);
      if (y < rh - 1) pushIfBg(x, y + 1);
    }

    let minX = rw;
    let maxX = 0;
    let minY = rh;
    let maxY = 0;

    for (let y = 0; y < rh; y++) {
      for (let x = 0; x < rw; x++) {
        const idx = y * rw + x;
        const i4 = idx * 4;
        if (bgMask[idx]) {
          px[i4 + 3] = 0;
        } else {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
          const touchesBg =
            (x > 0 && bgMask[idx - 1]) ||
            (x < rw - 1 && bgMask[idx + 1]) ||
            (y > 0 && bgMask[idx - rw]) ||
            (y < rh - 1 && bgMask[idx + rw]);
          if (touchesBg) {
            const mn = Math.min(px[i4], px[i4 + 1], px[i4 + 2]);
            if (mn >= 210) {
              px[i4 + 3] = Math.max(95, Math.min(220, Math.round((250 - mn) * 5.2)));
            }
          }
        }
      }
    }

    if (maxX <= minX || maxY <= minY) return;
    sCtx.putImageData(sData, 0, 0);

    const bw = Math.max(16, maxX - minX + 1);
    const bh = Math.max(16, maxY - minY + 1);

    // Original sheet faces downward (+Y); rotate -90° so vehicle front faces +X (angle = 0)
    const out = document.createElement('canvas');
    out.width = bh;
    out.height = bw;
    const oCtx = out.getContext('2d');
    if (!oCtx) return;

    oCtx.save();
    oCtx.translate(bh / 2, bw / 2);
    oCtx.rotate(-Math.PI / 2);
    oCtx.drawImage(sliceCanvas, minX, minY, bw, bh, -bw / 2, -bh / 2, bw, bh);
    oCtx.restore();

    result[variant] = out;
  });

  return result;
}

function getPoliceCruiserSpriteCanvas(
  variant: PoliceCruiserVariant = 'passat',
  sirenActive = false
): HTMLCanvasElement | null {
  if (!policeCruiserImgLoading && typeof Image !== 'undefined') {
    policeCruiserImgLoading = true;
    const img = new Image();
    img.onload = () => {
      policeCruiserSpriteCanvas = buildPoliceCruiserCutoutSprite(img);
    };
    img.src = POLICE_CRUISER_2D_SRC;
  }
  if (!policeNewSheetOffLoading && typeof Image !== 'undefined') {
    policeNewSheetOffLoading = true;
    const imgOff = new Image();
    imgOff.onload = () => {
      const sliced = buildPoliceCruiserSheetVariants(imgOff);
      Object.assign(policeNewSpritesOff, sliced);
    };
    imgOff.src = POLICE_NEW_SHEET_OFF_SRC;
  }
  if (!policeNewSheetOnLoading && typeof Image !== 'undefined') {
    policeNewSheetOnLoading = true;
    const imgOn = new Image();
    imgOn.onload = () => {
      const sliced = buildPoliceCruiserSheetVariants(imgOn);
      Object.assign(policeNewSpritesOn, sliced);
    };
    imgOn.src = POLICE_NEW_SHEET_ON_SRC;
  }

  if (variant !== 'classic') {
    const picked = sirenActive
      ? policeNewSpritesOn[variant] ?? policeNewSpritesOff[variant]
      : policeNewSpritesOff[variant] ?? policeNewSpritesOn[variant];
    if (picked) return picked;
  }
  return policeCruiserSpriteCanvas;
}

// Kick off preload immediately in browser environments
if (typeof Image !== 'undefined') {
  getPoliceCruiserSpriteCanvas('passat', false);
}

function getPoliceTargetLengthForVariant(
  requestedLength: number,
  variant: PoliceCruiserVariant
): number {
  if (variant === 'man_tge') return Math.max(requestedLength, 102);
  if (variant === 'crafter') return Math.max(requestedLength, 94);
  return Math.max(requestedLength, 84);
}

function drawPoliceCruiserBody(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  angle: number,
  targetLength: number,
  nowSec: number,
  headlightsOn: boolean,
  sirenActive: boolean,
  braking: boolean,
  variant: PoliceCruiserVariant = 'passat'
) {
  const sprite = getPoliceCruiserSpriteCanvas(variant, sirenActive);
  const aspect = sprite ? sprite.height / Math.max(1, sprite.width) : variant === 'man_tge' ? 0.39 : 0.435;
  const length = getPoliceTargetLengthForVariant(targetLength, variant);
  const width = Math.max(30, Math.round(length * aspect));
  const hl = length / 2;
  const hw = width / 2;

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);

  // Soft radial drop shadow beneath the vehicle
  ctx.save();
  ctx.scale(1, Math.max(0.42, width / length));
  const shadowGrad = ctx.createRadialGradient(2, 4, hl * 0.14, 2, 4, hl * 1.04);
  shadowGrad.addColorStop(0, 'rgba(0, 0, 0, 0.36)');
  shadowGrad.addColorStop(0.65, 'rgba(0, 0, 0, 0.16)');
  shadowGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = shadowGrad;
  ctx.beginPath();
  ctx.arc(2, 4, hl * 1.04, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  if (sprite) {
    ctx.drawImage(sprite, -hl, -hw, length, width);
  }

  // Headlights & brake/tail lights (standard traffic lighting)
  if (headlightsOn || sirenActive) {
    ctx.fillStyle = sirenActive ? 'rgba(254, 249, 195, 0.48)' : 'rgba(254, 249, 195, 0.36)';
    ctx.beginPath();
    ctx.arc(hl - 1.5, -hw * 0.56, 6.2, 0, Math.PI * 2);
    ctx.arc(hl - 1.5, hw * 0.56, 6.2, 0, Math.PI * 2);
    ctx.fill();
  }
  if (braking || headlightsOn || sirenActive) {
    ctx.fillStyle = braking ? 'rgba(239, 68, 68, 0.68)' : 'rgba(239, 68, 68, 0.34)';
    ctx.beginPath();
    ctx.arc(-hl + 1.5, -hw * 0.56, braking ? 5.8 : 3.8, 0, Math.PI * 2);
    ctx.arc(-hl + 1.5, hw * 0.56, braking ? 5.8 : 3.8, 0, Math.PI * 2);
    ctx.fill();
  }

  // Emergency roof beacons & road aura ONLY when siren/lights are actually switched ON
  if (sirenActive) {
    const flashPhase = Math.floor(nowSec * 16) % 2 === 0;
    const beaconX = variant === 'man_tge' || variant === 'crafter' ? hl * 0.14 : hl * 0.06;
    const beaconLeftColor = flashPhase ? 'rgba(37, 99, 235, 0.85)' : 'rgba(56, 189, 248, 0.45)';
    const beaconRightColor = flashPhase ? 'rgba(56, 189, 248, 0.45)' : 'rgba(37, 99, 235, 0.85)';

    const bGradL = ctx.createRadialGradient(beaconX, -hw * 0.32, 1, beaconX, -hw * 0.32, 20);
    bGradL.addColorStop(0, beaconLeftColor);
    bGradL.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = bGradL;
    ctx.beginPath();
    ctx.arc(beaconX, -hw * 0.32, 20, 0, Math.PI * 2);
    ctx.fill();

    const bGradR = ctx.createRadialGradient(beaconX, hw * 0.32, 1, beaconX, hw * 0.32, 20);
    bGradR.addColorStop(0, beaconRightColor);
    bGradR.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = bGradR;
    ctx.beginPath();
    ctx.arc(beaconX, hw * 0.32, 20, 0, Math.PI * 2);
    ctx.fill();

    const glowRadius = 96;
    const glowColor = flashPhase ? 'rgba(37, 99, 235, 0.58)' : 'rgba(14, 165, 233, 0.46)';
    const grad = ctx.createRadialGradient(beaconX, 0, 4, beaconX, 0, glowRadius);
    grad.addColorStop(0, glowColor);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(beaconX, 0, glowRadius, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawPoliceCruiser(
  ctx: CanvasRenderingContext2D,
  patrol: DrawablePolicePatrol,
  nowSec: number,
  headlightsOn: boolean
) {
  const angle = patrol.angle ?? (patrol.lane === 0 ? Math.PI : 0);
  const sirenOn = Boolean(patrol.sirenActive);
  const variant: PoliceCruiserVariant = patrol.vehicleVariant ?? 'passat';
  drawPoliceCruiserBody(
    ctx,
    patrol.x,
    patrol.y,
    angle,
    84,
    nowSec,
    headlightsOn,
    sirenOn,
    false,
    variant
  );

  const flashPhase = Math.floor(nowSec * 16) % 2 === 0;
  const badgeLabel = patrol.interceptStatusText || (sirenOn ? '🚨 POLICJA · STOP!' : 'POLICJA');
  const badgeW = sirenOn ? Math.max(88, badgeLabel.length * 6.4 + 14) : 64;
  ctx.save();
  ctx.font = '800 10px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = sirenOn ? 'rgba(15,23,42,0.95)' : 'rgba(15,23,42,0.78)';
  drawRoundedRect(ctx, patrol.x - badgeW / 2, patrol.y - 36, badgeW, 17, 5);
  ctx.fill();
  if (sirenOn) {
    ctx.strokeStyle = flashPhase ? '#3b82f6' : '#ef4444';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.fillStyle = Math.floor(nowSec * 12) % 2 === 0 ? '#60a5fa' : '#f87171';
  } else {
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.38)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = '#e2e8f0';
  }
  ctx.fillText(badgeLabel, patrol.x, patrol.y - 24);
  ctx.restore();
}

function drawTopDownAmbulance(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  angle: number,
  nowSec: number,
  headlightsOn: boolean
) {
  const len = 92;
  const wid = 42;
  const hl = len / 2;
  const hw = wid / 2;
  const flash = Math.floor(nowSec * 12) % 2 === 0;

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);

  // Drop shadow
  ctx.fillStyle = 'rgba(0,0,0,0.36)';
  drawRoundedRect(ctx, -hl + 3, -hw + 4, len, wid, 7);
  ctx.fill();

  // White/yellow Polish ZRM ambulance body
  ctx.fillStyle = '#f8fafc';
  drawRoundedRect(ctx, -hl, -hw, len, wid, 7);
  ctx.fill();
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // Reflective red-orange side chevrons & hood accent
  ctx.fillStyle = '#ef4444';
  ctx.fillRect(-hl + 4, -hw + 1.5, len * 0.68, 4);
  ctx.fillRect(-hl + 4, hw - 5.5, len * 0.68, 4);
  ctx.fillStyle = '#facc15';
  ctx.fillRect(-hl + 10, -hw + 1.5, 16, 4);
  ctx.fillRect(-hl + 10, hw - 5.5, 16, 4);

  // Windshield
  ctx.fillStyle = '#1e293b';
  drawRoundedRect(ctx, hl * 0.25, -hw + 5, 14, wid - 10, 3);
  ctx.fill();

  // Red Star/Cross on roof
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(-14, -3, 14, 6);
  ctx.fillRect(-10, -7, 6, 14);

  // Blue emergency strobes (front roof + rear roof)
  for (const bx of [hl * 0.12, -hl * 0.82]) {
    ctx.fillStyle = flash ? 'rgba(59, 130, 246, 0.55)' : 'rgba(147, 197, 253, 0.32)';
    ctx.beginPath();
    ctx.arc(bx, 0, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = flash ? '#3b82f6' : '#93c5fd';
    drawRoundedRect(ctx, bx - 3, -hw + 6, 6, wid - 12, 2);
    ctx.fill();
  }

  if (headlightsOn) {
    ctx.fillStyle = 'rgba(254, 249, 195, 0.85)';
    ctx.fillRect(hl - 2, -hw + 5, 3, 6);
    ctx.fillRect(hl - 2, hw - 11, 3, 6);
  }
  ctx.restore();

  // Tag
  ctx.save();
  ctx.font = '800 9.5px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(15,23,42,0.92)';
  drawRoundedRect(ctx, x - 44, y - 38, 88, 16, 5);
  ctx.fill();
  ctx.strokeStyle = flash ? '#38bdf8' : '#ef4444';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.fillStyle = '#f8fafc';
  ctx.fillText('🚑 KARETKA ZRM', x, y - 26.5);
  ctx.restore();
}

function drawTopDownFireTruck(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  angle: number,
  nowSec: number,
  headlightsOn: boolean
) {
  const len = 114;
  const wid = 48;
  const hl = len / 2;
  const hw = wid / 2;
  const flash = Math.floor(nowSec * 11) % 2 === 0;

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);

  // Drop shadow
  ctx.fillStyle = 'rgba(0,0,0,0.42)';
  drawRoundedRect(ctx, -hl + 4, -hw + 5, len, wid, 6);
  ctx.fill();

  // Red Polish fire truck body
  ctx.fillStyle = '#dc2626';
  drawRoundedRect(ctx, -hl, -hw, len, wid, 6);
  ctx.fill();
  ctx.strokeStyle = '#7f1d1d';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // White reflective stripe + silver equipment shutters
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(-hl + 4, -hw + 2, len - 12, 3.5);
  ctx.fillRect(-hl + 4, hw - 5.5, len - 12, 3.5);
  ctx.fillStyle = '#cbd5e1';
  drawRoundedRect(ctx, -hl + 6, -hw + 7, len * 0.56, wid - 14, 3);
  ctx.fill();

  // Roof extension ladder
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 1.6;
  ctx.strokeRect(-hl + 10, -7, len * 0.5, 14);
  for (let rx = -hl + 14; rx < -hl + 10 + len * 0.5; rx += 7) {
    ctx.beginPath();
    ctx.moveTo(rx, -7);
    ctx.lineTo(rx, 7);
    ctx.stroke();
  }

  // Cab windshield
  ctx.fillStyle = '#0f172a';
  drawRoundedRect(ctx, hl * 0.56, -hw + 5, 12, wid - 10, 3);
  ctx.fill();

  // Blue roof strobe bar
  ctx.fillStyle = flash ? 'rgba(59, 130, 246, 0.58)' : 'rgba(96, 165, 250, 0.3)';
  ctx.beginPath();
  ctx.arc(hl * 0.38, 0, 32, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = flash ? '#2563eb' : '#93c5fd';
  drawRoundedRect(ctx, hl * 0.35, -hw + 6, 6, wid - 12, 2);
  ctx.fill();

  if (headlightsOn) {
    ctx.fillStyle = 'rgba(254, 249, 195, 0.9)';
    ctx.fillRect(hl - 2, -hw + 6, 3, 7);
    ctx.fillRect(hl - 2, hw - 13, 3, 7);
  }
  ctx.restore();

  ctx.save();
  ctx.font = '800 9.5px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(15,23,42,0.94)';
  drawRoundedRect(ctx, x - 48, y - 42, 96, 16, 5);
  ctx.fill();
  ctx.strokeStyle = flash ? '#60a5fa' : '#f97316';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.fillStyle = '#fed7aa';
  ctx.fillText('🚒 STRAŻ POŻARNA', x, y - 30.5);
  ctx.restore();
}

function drawAccidentSceneEntities(
  ctx: CanvasRenderingContext2D,
  sceneVis: AccidentSceneVisual,
  nowSec: number,
  headlightsOn: boolean
) {
  // Warning perimeter cones / flares around the crash spot
  ctx.save();
  const coneAngles = [0.4, 1.8, 3.5, 4.9];
  for (const ca of coneAngles) {
    const cx = sceneVis.x + Math.cos(ca + sceneVis.angle) * 52;
    const cy = sceneVis.y + Math.sin(ca + sceneVis.angle) * 52;
    ctx.fillStyle = '#f97316';
    ctx.beginPath();
    ctx.arc(cx, cy, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.arc(cx, cy, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Emergency responder vehicles (Policja, Karetka ZRM, Straż Pożarna) + stepped-out crew
  for (const resp of sceneVis.responders) {
    if (resp.kind === 'police' && sceneVis.policeCalled) {
      drawPoliceCruiser(
        ctx,
        {
          active: true,
          x: resp.x,
          y: resp.y,
          lane: 0,
          angle: resp.angle,
          sirenActive: true,
          vehicleVariant: 'passat',
          interceptStatusText: resp.arrived ? '🚨 POLICJA NA MIEJSCU' : '🚨 POLICJA W DRODZE',
        },
        nowSec,
        true
      );
      if (resp.arrived) {
        const ox = resp.x + Math.cos(resp.angle + 0.7) * 32;
        const oy = resp.y + Math.sin(resp.angle + 0.7) * 32;
        ctx.save();
        ctx.fillStyle = '#1e3a8a';
        ctx.beginPath();
        ctx.arc(ox, oy, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = '#e2e8f0';
        ctx.beginPath();
        ctx.arc(ox, oy, 3.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    } else if (resp.kind === 'ambulance' && sceneVis.ambulanceCalled) {
      drawTopDownAmbulance(ctx, resp.x, resp.y, resp.angle, nowSec, headlightsOn || true);
      if (resp.arrived) {
        const px = resp.x + (sceneVis.x - resp.x) * 0.38;
        const py = resp.y + (sceneVis.y - resp.y) * 0.38;
        ctx.save();
        ctx.fillStyle = '#ef4444';
        ctx.beginPath();
        ctx.arc(px, py, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 1.8;
        ctx.stroke();
        ctx.fillStyle = '#f8fafc';
        ctx.beginPath();
        ctx.arc(px, py, 3.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    } else if (resp.kind === 'fire' && sceneVis.fireCalled) {
      drawTopDownFireTruck(ctx, resp.x, resp.y, resp.angle, nowSec, headlightsOn || true);
      if (resp.arrived) {
        const fx = resp.x + (sceneVis.x - resp.x) * 0.34;
        const fy = resp.y + (sceneVis.y - resp.y) * 0.34;
        ctx.save();
        ctx.fillStyle = '#1e293b';
        ctx.beginPath();
        ctx.arc(fx, fy, 7.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.arc(fx, fy, 3.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
  }

  // Live Eyewitnesses standing around crash perimeter
  for (const wit of sceneVis.witnesses) {
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath();
    ctx.ellipse(wit.x + 1.5, wit.y + 3, 7, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = wit.shirtHex;
    ctx.beginPath();
    ctx.arc(wit.x, wit.y, 6.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = wit.shockedByMurder ? '#ef4444' : '#f8fafc';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    ctx.fillStyle = wit.headHex;
    ctx.beginPath();
    ctx.arc(wit.x, wit.y, 3.6, 0, Math.PI * 2);
    ctx.fill();

    const bubble = wit.shockedByMurder
      ? '😱 ZABIŁ GO! 🚨'
      : wit.calling112
        ? '📞 112 · Świadek'
        : `👁️ ${wit.name}`;
    ctx.font = '800 9px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    const bw = Math.max(66, ctx.measureText(bubble).width + 12);
    ctx.fillStyle = wit.shockedByMurder ? 'rgba(127, 29, 29, 0.94)' : 'rgba(15, 23, 42, 0.88)';
    drawRoundedRect(ctx, wit.x - bw / 2, wit.y - 25, bw, 15, 5);
    ctx.fill();
    ctx.strokeStyle = wit.shockedByMurder ? '#f87171' : 'rgba(251, 191, 36, 0.65)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = wit.shockedByMurder ? '#fecaca' : '#fef3c7';
    ctx.fillText(bubble, wit.x, wit.y - 14.5);
    ctx.restore();
  }
}

function drawTopDownBikeGeometry(
  ctx: CanvasRenderingContext2D,
  frameHex: string,
  highlight?: boolean,
  highlightColor = '#34d399'
) {
  if (highlight) {
    ctx.strokeStyle = highlightColor;
    ctx.lineWidth = 2.4;
    drawRoundedRect(ctx, -20, -10, 40, 20, 8);
    ctx.stroke();
  }
  // Shadow
  ctx.fillStyle = 'rgba(0,0,0,0.32)';
  drawRoundedRect(ctx, -17, -4, 34, 9, 4);
  ctx.fill();
  // Rear & front wheels
  ctx.fillStyle = '#0f172a';
  drawRoundedRect(ctx, -17, -2.2, 11, 4.4, 2);
  ctx.fill();
  drawRoundedRect(ctx, 6, -2.2, 11, 4.4, 2);
  ctx.fill();
  // Bike frame tube
  ctx.strokeStyle = frameHex;
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(-11, 0);
  ctx.lineTo(10, 0);
  ctx.stroke();
  // Handlebars
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(9, -8.5);
  ctx.lineTo(9, 8.5);
  ctx.stroke();
  // Grips
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(7.5, -9.5, 3, 3);
  ctx.fillRect(7.5, 6.5, 3, 3);
  // Saddle
  ctx.fillStyle = '#1e293b';
  drawRoundedRect(ctx, -8, -3.5, 7, 7, 3);
  ctx.fill();
}

function drawTopDownCharacter(
  ctx: CanvasRenderingContext2D,
  char: DrawableCharacter,
  nowSec: number
) {
  if (char.hiddenInVehicle) return;

  ctx.save();
  ctx.translate(char.x, char.y);
  ctx.rotate(char.angle);

  const isSeated = char.seated;
  const isRidingBike = Boolean(char.ridingBike && !isSeated);
  const ci = Math.max(0, Math.min(1, char.cannabisIntensity ?? 0));
  const expr = char.cannabisExpr ?? 'relaxed';
  const exprProg = Math.max(0, Math.min(1, char.cannabisExprProgress ?? 0));
  const yawnAmt = ci > 0.12 && expr === 'yawn' ? Math.sin(exprProg * Math.PI) : 0;
  const chuckleAmt = ci > 0.12 && expr === 'chuckle' ? Math.sin(exprProg * Math.PI) : 0;
  const chuckleBounce =
    chuckleAmt > 0.05 ? Math.sin(exprProg * Math.PI * 7) * 0.75 * chuckleAmt : 0;

  const skinHex = char.skinHex || '#f1c27d';
  const skinLidHex = darkenHex(skinHex, 0.16);
  const hairHex = char.hairHex || '#291d14';
  const hairDarkHex = darkenHex(hairHex, 0.25);
  const hairStyle = char.hairStyle || 'short_fade';
  const isFemale = char.gender === 'female';

  const shirtHex = char.outfitShirtHex || '#2563eb';
  const shirtAccentHex = char.outfitShirtAccentHex || darkenHex(shirtHex, 0.25);
  const pantsHex = char.outfitPantsHex || '#1e3a8a';
  const shoesHex = char.outfitShoesHex || '#0f172a';
  const isShortSleeves = Boolean(char.outfitShortSleeves);

  const energy = char.energyPct ?? 80;
  const happiness = char.happinessPct ?? 65;
  const isExhausted = energy <= 22;
  const isLowEnergy = energy > 22 && energy <= 40;
  const isHighEnergy = energy >= 72;
  const isDepressed = happiness <= 22;
  const isSad = happiness > 22 && happiness <= 38;
  const isHappy = happiness >= 66;
  const isEuphoric = happiness >= 85;

  // More relaxed, slightly looser breathing & gentle sway when high or exhausted
  const relaxSwayAngle =
    ci > 0.06 && !isRidingBike
      ? Math.sin(nowSec * 1.45) * 0.075 * ci
      : isExhausted && char.isMoving && !isRidingBike
        ? Math.sin(nowSec * 2.1) * 0.035
        : 0;
  if (relaxSwayAngle !== 0) {
    ctx.rotate(relaxSwayAngle);
  }
  const breath =
    (isSeated ? Math.sin(nowSec * 2.4) * 0.045 : 0) +
    (ci > 0.06 ? (0.018 + Math.sin(nowSec * 1.65) * 0.026) * ci : 0) +
    (isExhausted ? Math.sin(nowSec * 3.1) * 0.03 : 0) +
    yawnAmt * 0.055;
  const energyStrideScale = isExhausted ? 0.84 : isHighEnergy ? 1.06 : 1;
  const strideFreq = isRidingBike ? 16 : (11 - ci * 2.2) * energyStrideScale;
  const stride = char.isMoving ? Math.sin(char.walkPhase * strideFreq) : 0;

  if (isRidingBike) {
    drawTopDownBikeGeometry(ctx, char.bikeColorHex || '#10b981');
  } else {
    // Subtle mood/energy floor aura
    if (isEuphoric || (isHighEnergy && isHappy)) {
      ctx.fillStyle = isEuphoric ? 'rgba(251, 191, 36, 0.20)' : 'rgba(52, 211, 153, 0.16)';
      ctx.beginPath();
      ctx.ellipse(0, 0, 14.5, 15.5, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (isDepressed || isExhausted) {
      ctx.fillStyle = 'rgba(71, 85, 105, 0.22)';
      ctx.beginPath();
      ctx.ellipse(0, 0, 13.5, 14.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath();
    ctx.ellipse(1, 3, isSeated ? 12 : 11, isSeated ? 13 : 12, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  if (isSeated) {
    ctx.fillStyle = pantsHex;
    drawRoundedRect(ctx, 4, -8, 12, 6, 3);
    ctx.fill();
    drawRoundedRect(ctx, 4, 2, 12, 6, 3);
    ctx.fill();
    ctx.fillStyle = shoesHex;
    ctx.fillRect(14, -7.5, 4, 5);
    ctx.fillRect(14, 2.5, 4, 5);
  } else if (isRidingBike) {
    // Pedaling feet on bike pedals
    ctx.fillStyle = shoesHex;
    ctx.beginPath();
    ctx.ellipse(1 + stride * 3.5, -5.5, 4.5, 2.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(1 - stride * 3.5, 5.5, 4.5, 2.5, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Subtle trouser cuffs peeking with stride
    ctx.fillStyle = pantsHex;
    ctx.beginPath();
    ctx.ellipse(stride * 5.2, -5.5, 4.4, 2.9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(-stride * 5.2, 5.5, 4.4, 2.9, 0, 0, Math.PI * 2);
    ctx.fill();

    // Shoes matching equipped footwear
    ctx.fillStyle = shoesHex;
    ctx.beginPath();
    ctx.ellipse(stride * 7, -5.5, 5.2, 3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(-stride * 7, 5.5, 5.2, 3, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Arm posture & swing reflecting outfit sleeves + energy/cannabis
  const armSwingAmt = (isExhausted ? 4.8 : isHighEnergy ? 7.2 : 6.5) - ci * 1.8;
  const armSwing = isSeated || isRidingBike ? 0 : -stride * armSwingAmt;
  const relaxShoulderSpread = ci * 1.15 - (isExhausted ? 0.55 : 0);
  const rightHandYawnX = !isRidingBike ? yawnAmt * 4.2 : 0;
  const rightHandYawnY = !isRidingBike ? -yawnAmt * 5.2 : 0;
  const armYSpread = isFemale ? 12.6 : 13.5;

  const leftArmX = (isRidingBike ? -1 : -4) + armSwing + chuckleBounce * 0.4;
  const leftArmY = -armYSpread - relaxShoulderSpread;
  const rightArmX = (isRidingBike ? -1 : -4) - armSwing + rightHandYawnX * 0.45 + chuckleBounce * 0.4;
  const rightArmY = (isFemale ? 8.1 : 9) + relaxShoulderSpread + rightHandYawnY * 0.45;

  // Draw sleeves or bare skin forearms (short-sleeve t-shirts show skin arms + short sleeve cap)
  ctx.fillStyle = isShortSleeves ? skinHex : shirtHex;
  drawRoundedRect(ctx, leftArmX, leftArmY, 11, 4.5, 2.2);
  ctx.fill();
  drawRoundedRect(ctx, rightArmX, rightArmY, 11, 4.5, 2.2);
  ctx.fill();

  if (isShortSleeves) {
    ctx.fillStyle = shirtHex;
    drawRoundedRect(ctx, leftArmX, leftArmY, 4.8, 4.7, 2);
    ctx.fill();
    drawRoundedRect(ctx, rightArmX, rightArmY, 4.8, 4.7, 2);
    ctx.fill();
  }

  // Hands (gloves or skin tone)
  ctx.fillStyle = char.wearingGloves ? '#111827' : skinHex;
  ctx.beginPath();
  ctx.arc(
    (isRidingBike ? 9 : 6.5) + armSwing,
    (isRidingBike ? -8 : isFemale ? -10.4 : -11.2) - relaxShoulderSpread,
    2.4,
    0,
    Math.PI * 2
  );
  ctx.arc(
    (isRidingBike ? 9 : 6.5) - armSwing + rightHandYawnX,
    (isRidingBike ? 8 : isFemale ? 10.4 : 11.2) + relaxShoulderSpread + rightHandYawnY,
    2.4,
    0,
    Math.PI * 2
  );
  ctx.fill();

  // Wristwatch on left arm
  if (char.watchCaseHex) {
    ctx.fillStyle = char.watchCaseHex;
    ctx.beginPath();
    ctx.arc(
      (isRidingBike ? 6.5 : 4.2) + armSwing,
      (isRidingBike ? -8 : isFemale ? -10.4 : -11.2) - relaxShoulderSpread,
      1.65,
      0,
      Math.PI * 2
    );
    ctx.fill();
  }

  // Torso silhouette (gender width + energy/cannabis posture)
  ctx.save();
  const torsoLenScale = 1 + breath - ci * 0.03 - (isExhausted ? 0.04 : isHighEnergy ? -0.02 : 0);
  const torsoWidthScale =
    (isFemale ? 0.91 : 1) * (1 + breath + ci * 0.045);
  ctx.scale(torsoLenScale, torsoWidthScale);
  ctx.translate(chuckleBounce * 0.45 - ci * 0.35 - (isExhausted ? 0.3 : 0), 0);
  ctx.fillStyle = shirtHex;
  drawRoundedRect(ctx, -7, -11, 14, 22, 6);
  ctx.fill();
  // Subtle collar / hood stripe in top accent color
  ctx.fillStyle = shirtAccentHex;
  drawRoundedRect(ctx, -5.8, -5.5, 4.2, 11, 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.55)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.restore();

  // Head position shifts subtly during yawn / chuckle / exhausted slump
  const headShiftX =
    ci * 0.45 - yawnAmt * 0.7 + chuckleBounce * 0.35 - (isExhausted ? 0.55 : isHighEnergy ? -0.25 : 0);
  const headShiftY = ci > 0.12 ? Math.sin(nowSec * 1.15) * 0.45 * ci : 0;

  if (char.wearingBalaclava) {
    // Tactical black balaclava with narrow eye opening
    ctx.fillStyle = '#09090b';
    ctx.beginPath();
    ctx.arc(1.5 + headShiftX, headShiftY, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = skinHex;
    drawRoundedRect(ctx, 4.2 + headShiftX, -3.6 + headShiftY, 2.6, 7.2, 1);
    ctx.fill();

    // Reddened, half-closed eyes visible even through the balaclava eye slit
    if (ci > 0.14) {
      for (const eyeY of [-1.7, 1.7]) {
        ctx.fillStyle = `rgba(248, 113, 113, ${0.42 + ci * 0.42})`;
        ctx.beginPath();
        ctx.ellipse(5.5 + headShiftX, eyeY + headShiftY, 0.95, 1.2, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#1e293b';
        ctx.beginPath();
        ctx.arc(5.7 + headShiftX, eyeY + headShiftY, 0.45, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = skinLidHex;
        ctx.fillRect(
          4.55 + headShiftX,
          eyeY - 1.2 + headShiftY,
          1.15 * (0.45 + ci * 0.45),
          2.4
        );
      }
    }
  } else {
    // Long back hair layers underneath head circle for long styles
    if (hairStyle === 'long_straight' || hairStyle === 'layered_waves') {
      ctx.fillStyle = hairDarkHex;
      ctx.beginPath();
      ctx.ellipse(-2.8 + headShiftX, headShiftY, 7.2, 8.6, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (hairStyle === 'high_ponytail') {
      ctx.fillStyle = hairDarkHex;
      ctx.beginPath();
      ctx.ellipse(-8.4 + headShiftX, headShiftY, 4.8, 3.1, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = hairHex;
      ctx.beginPath();
      ctx.arc(-5.2 + headShiftX, headShiftY, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }

    // Head base in character skin color
    ctx.fillStyle = skinHex;
    ctx.beginPath();
    ctx.arc(1.5 + headShiftX, headShiftY, 7.2, 0, Math.PI * 2);
    ctx.fill();

    // Top-down hair cap matching selected hair color & style
    ctx.fillStyle = hairHex;
    if (hairStyle === 'curly_top') {
      ctx.beginPath();
      ctx.arc(-0.8 + headShiftX, headShiftY, 7.3, Math.PI * 0.36, Math.PI * 1.64);
      ctx.closePath();
      ctx.fill();
      for (const [cxOff, cyOff] of [
        [-2.5, -4.4],
        [-4.2, 0],
        [-2.5, 4.4],
      ]) {
        ctx.beginPath();
        ctx.arc(cxOff + headShiftX, cyOff + headShiftY, 2.7, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      const startAng =
        hairStyle === 'long_straight' || hairStyle === 'layered_waves' || hairStyle === 'wavy_bob'
          ? Math.PI * 0.34
          : Math.PI * 0.42;
      const endAng =
        hairStyle === 'long_straight' || hairStyle === 'layered_waves' || hairStyle === 'wavy_bob'
          ? Math.PI * 1.66
          : Math.PI * 1.58;
      ctx.beginPath();
      ctx.arc(-0.8 + headShiftX, headShiftY, 7.25, startAng, endAng);
      ctx.closePath();
      ctx.fill();
    }

    // Character face details (cannabis expressions OR normal energy & mood visuals)
    if (ci > 0.1) {
      const eyeX = 5.1 + headShiftX;
      const eyelidDrop = Math.min(0.86, 0.28 + ci * 0.44 + yawnAmt * 0.34 + chuckleAmt * 0.22);

      for (const eyeY of [-2.35, 2.35]) {
        const cy = eyeY + headShiftY;
        ctx.fillStyle = `rgba(220, 38, 38, ${0.24 + ci * 0.36})`;
        ctx.beginPath();
        ctx.ellipse(eyeX, cy, 1.45, 1.65, 0, 0, Math.PI * 2);
        ctx.fill();

        const rMix = Math.round(255 - ci * 12);
        const gMix = Math.round(232 - ci * 88);
        const bMix = Math.round(232 - ci * 92);
        ctx.fillStyle = `rgb(${rMix}, ${gMix}, ${bMix})`;
        ctx.beginPath();
        ctx.ellipse(eyeX + 0.15, cy, 1.05, 1.25, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#1e293b';
        ctx.beginPath();
        ctx.arc(eyeX + 0.35, cy, 0.52, 0, Math.PI * 2);
        ctx.fill();

        const lidWidth = 2.2 * eyelidDrop;
        ctx.fillStyle = skinLidHex;
        ctx.beginPath();
        ctx.rect(eyeX - 1.05, cy - 1.4, lidWidth, 2.8);
        ctx.fill();

        ctx.strokeStyle = 'rgba(51, 28, 16, 0.72)';
        ctx.lineWidth = 0.65;
        ctx.beginPath();
        ctx.moveTo(eyeX - 1.05 + lidWidth, cy - 1.25);
        ctx.lineTo(eyeX - 1.05 + lidWidth, cy + 1.25);
        ctx.stroke();
      }

      const mouthX = 7.1 + headShiftX;
      const mouthY = headShiftY;
      if (yawnAmt > 0.12) {
        ctx.fillStyle = '#5c1d24';
        ctx.beginPath();
        ctx.ellipse(
          mouthX,
          mouthY,
          0.7 + yawnAmt * 1.15,
          0.85 + yawnAmt * 1.45,
          0,
          0,
          Math.PI * 2
        );
        ctx.fill();
        ctx.strokeStyle = 'rgba(120, 53, 15, 0.55)';
        ctx.lineWidth = 0.5;
        ctx.stroke();
      } else if (chuckleAmt > 0.12) {
        ctx.strokeStyle = '#7c2d12';
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.arc(mouthX - 1.1, mouthY, 2.05, -0.58, 0.58);
        ctx.stroke();
      } else {
        ctx.strokeStyle = `rgba(124, 45, 18, ${0.4 + ci * 0.42})`;
        ctx.lineWidth = 0.75;
        ctx.beginPath();
        ctx.arc(mouthX - 0.9, mouthY, 1.55, -0.42, 0.42);
        ctx.stroke();
      }
    } else {
      // Crisp non-cannabis top-down face showing energy (eyelid heaviness) & mood (smile/frown)
      const eyeX = 5.2 + headShiftX;
      const eyelidDrop = isExhausted ? 0.58 : isLowEnergy ? 0.34 : isDepressed ? 0.24 : 0;

      for (const eyeY of [-2.15, 2.15]) {
        const cy = eyeY + headShiftY;
        ctx.fillStyle = '#f8fafc';
        ctx.beginPath();
        ctx.ellipse(eyeX, cy, 0.95, 1.12, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.arc(eyeX + 0.25, cy, 0.52, 0, Math.PI * 2);
        ctx.fill();

        if (eyelidDrop > 0.05) {
          const lidWidth = 2.0 * eyelidDrop;
          ctx.fillStyle = skinLidHex;
          ctx.fillRect(eyeX - 0.95, cy - 1.2, lidWidth, 2.4);
          ctx.strokeStyle = 'rgba(30, 41, 59, 0.75)';
          ctx.lineWidth = 0.6;
          ctx.beginPath();
          ctx.moveTo(eyeX - 0.95 + lidWidth, cy - 1.1);
          ctx.lineTo(eyeX - 0.95 + lidWidth, cy + 1.1);
          ctx.stroke();
        }
      }

      // Mood mouth expression
      const mouthX = 7.1 + headShiftX;
      const mouthY = headShiftY;
      if (isDepressed || isSad) {
        ctx.strokeStyle = '#7c2d12';
        ctx.lineWidth = 0.85;
        ctx.beginPath();
        ctx.arc(mouthX + 0.9, mouthY, 1.75, Math.PI - 0.52, Math.PI + 0.52);
        ctx.stroke();
      } else if (isHappy || isEuphoric) {
        ctx.strokeStyle = isEuphoric ? '#be123c' : '#884a39';
        ctx.lineWidth = isEuphoric ? 1.05 : 0.85;
        ctx.beginPath();
        ctx.arc(mouthX - 1.05, mouthY, isEuphoric ? 2.1 : 1.75, -0.55, 0.55);
        ctx.stroke();
      }

      // Sweat drop when exhausted
      if (isExhausted) {
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath();
        ctx.arc(4.2 + headShiftX, -4.8 + headShiftY, 1.05, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // Lit cigarette / e-cig / cannabis joint held near mouth/hand
  if (char.smokingActive) {
    const emberPulse = 0.72 + Math.sin(nowSec * 9) * 0.28;
    if (char.smokingIsCannabis) {
      // Tapered conical joint with hemp paper & warm glowing cherry ember
      ctx.fillStyle = '#d6c3a5';
      drawRoundedRect(ctx, 7.5, -1.2, 2.6, 2.2, 0.8);
      ctx.fill();
      ctx.fillStyle = '#f5ead3';
      ctx.beginPath();
      ctx.moveTo(10, -1.1);
      ctx.lineTo(18.5, -1.8);
      ctx.lineTo(18.5, 1.5);
      ctx.lineTo(10, 1.0);
      ctx.closePath();
      ctx.fill();

      // Soft warm glow around cherry tip
      ctx.fillStyle = `rgba(251, 146, 60, ${emberPulse * 0.45})`;
      ctx.beginPath();
      ctx.arc(18.7, -0.15, 3.6, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = `rgba(234, 88, 12, ${emberPulse})`;
      ctx.beginPath();
      ctx.arc(18.7, -0.15, 2.1, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = char.smokingIsVape ? '#334155' : '#f8fafc';
      drawRoundedRect(ctx, 8, -2, 8.5, 2.4, 1);
      ctx.fill();
      // Glowing ember or vape LED tip
      ctx.fillStyle = char.smokingIsVape
        ? `rgba(56, 189, 248, ${emberPulse})`
        : `rgba(249, 115, 22, ${emberPulse})`;
      ctx.beginPath();
      ctx.arc(16.6, -0.8, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (char.heldItemKind && !char.hiddenInVehicle) {
    // Held accessory / drink / food / cigarette in right hand
    ctx.save();
    ctx.translate(6.5, 6.2);
    switch (char.heldItemKind) {
      case 'cigarette':
        ctx.fillStyle = '#f8fafc';
        drawRoundedRect(ctx, -1, -1.1, 7.2, 2.2, 0.8);
        ctx.fill();
        ctx.fillStyle = '#d97706';
        drawRoundedRect(ctx, -1, -1.1, 2.4, 2.2, 0.6);
        ctx.fill();
        break;
      case 'vape':
        ctx.fillStyle = '#1e293b';
        drawRoundedRect(ctx, -1.2, -2.2, 6.2, 3.6, 1.1);
        ctx.fill();
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(3.2, -1.1, 1.1, 1.1);
        break;
      case 'beer':
        ctx.fillStyle = '#92400e';
        drawRoundedRect(ctx, -1.6, -2.6, 4.4, 7.2, 1.3);
        ctx.fill();
        ctx.fillStyle = '#f59e0b';
        ctx.fillRect(-0.7, -3.9, 2.6, 1.8);
        ctx.fillStyle = '#fde68a';
        ctx.fillRect(-1.1, -0.4, 3.4, 2.2);
        break;
      case 'bottle':
        ctx.fillStyle = '#0284c7';
        drawRoundedRect(ctx, -1.6, -2.5, 4.2, 6.8, 1.3);
        ctx.fill();
        ctx.fillStyle = '#e0f2fe';
        ctx.fillRect(-0.8, -3.8, 2.6, 1.6);
        break;
      case 'coffee':
        ctx.fillStyle = '#f8fafc';
        drawRoundedRect(ctx, -2, -2.5, 4.8, 5.4, 1);
        ctx.fill();
        ctx.fillStyle = '#92400e';
        ctx.fillRect(-2, -0.6, 4.8, 1.9);
        ctx.fillStyle = '#334155';
        ctx.fillRect(-2.3, -3.2, 5.4, 1.2);
        break;
      case 'can':
        ctx.fillStyle = '#22c55e';
        drawRoundedRect(ctx, -1.8, -2.4, 4.2, 5.6, 1);
        ctx.fill();
        ctx.fillStyle = '#cbd5e1';
        ctx.fillRect(-1.6, -2.8, 3.8, 0.9);
        break;
      case 'medicine':
        ctx.fillStyle = '#f8fafc';
        drawRoundedRect(ctx, -1.8, -2.2, 4.4, 4.8, 1);
        ctx.fill();
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(-0.4, -1.1, 1.6, 2.6);
        ctx.fillRect(-0.9, -0.5, 2.6, 1.4);
        break;
      case 'food':
      default:
        ctx.fillStyle = '#d97706';
        drawRoundedRect(ctx, -2.4, -2.1, 6.2, 4.2, 1.8);
        ctx.fill();
        ctx.fillStyle = '#dc2626';
        drawRoundedRect(ctx, -1.4, -1, 4.4, 2, 0.9);
        ctx.fill();
        break;
    }
    ctx.restore();
  }

  ctx.restore();

  // Rising smoke / vapor puffs in upright world space
  if (char.smokingActive) {
    ctx.save();
    if (char.smokingIsCannabis) {
      const doseBoost = Math.min(2.2, 1 + Math.max(0, (char.smokingDoseGrams ?? 0.5) - 0.5) * 0.25);
      const puffCount = 7;
      for (let i = 0; i < puffCount; i++) {
        const cycle = (nowSec * 0.62 + i / puffCount) % 1;
        const puffX =
          char.x +
          Math.cos(char.angle) * 16 +
          Math.sin(nowSec * 2.4 + i * 1.7) * (4 + cycle * 11 * doseBoost);
        const puffY = char.y + Math.sin(char.angle) * 16 - cycle * (34 + 6 * doseBoost) - 4;
        const puffR = (3.4 + cycle * 7.8) * (0.85 + doseBoost * 0.22);
        const alpha = (1 - cycle) * 0.56;
        ctx.fillStyle = i % 2 === 0 ? `rgba(226, 232, 240, ${alpha})` : `rgba(209, 250, 229, ${alpha * 0.88})`;
        ctx.beginPath();
        ctx.arc(puffX, puffY, puffR, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      for (let i = 0; i < 4; i++) {
        const cycle = (nowSec * 0.9 + i * 0.25) % 1;
        const puffX = char.x + Math.cos(char.angle) * 14 + Math.sin(nowSec * 3.5 + i * 1.9) * (3 + cycle * 6);
        const puffY = char.y + Math.sin(char.angle) * 14 - cycle * 26 - 4;
        const puffR = 2.6 + cycle * 5.2;
        const alpha = (1 - cycle) * 0.48;
        ctx.fillStyle = char.smokingIsVape
          ? `rgba(224, 242, 254, ${alpha})`
          : `rgba(203, 213, 225, ${alpha})`;
        ctx.beginPath();
        ctx.arc(puffX, puffY, puffR, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  // Crisp floating action / speech bubble above character
  if (char.overheadBubbleText) {
    ctx.save();
    ctx.font = '700 11px "Plus Jakarta Sans", sans-serif';
    const textW = ctx.measureText(char.overheadBubbleText).width;
    const boxW = Math.min(240, Math.max(84, textW + 18));
    const boxH = 22;
    const bx = char.x - boxW / 2;
    const by = char.y - 38;

    ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
    drawRoundedRect(ctx, bx, by, boxW, boxH, 8);
    ctx.fill();
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.75)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.fillStyle = '#fef3c7';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(char.overheadBubbleText, char.x, by + boxH / 2 + 0.5, boxW - 10);
    ctx.restore();
  } else if (ci > 0.16 && (yawnAmt > 0.15 || chuckleAmt > 0.15)) {
    // Subtle, non-intrusive organic expression cue floating softly above the character
    const cueAlpha = Math.max(yawnAmt, chuckleAmt) * 0.82;
    const cueText = yawnAmt > chuckleAmt ? 'ziewa...' : 'hehe...';
    const driftY = -28 - exprProg * 7;
    ctx.save();
    ctx.globalAlpha = cueAlpha;
    ctx.font = 'italic 600 10px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(15, 23, 42, 0.58)';
    const tw = ctx.measureText(cueText).width;
    drawRoundedRect(ctx, char.x - tw / 2 - 7, char.y + driftY - 8.5, tw + 14, 17, 7);
    ctx.fill();
    ctx.fillStyle = yawnAmt > chuckleAmt ? '#e2e8f0' : '#fef3c7';
    ctx.fillText(cueText, char.x, char.y + driftY + 0.5);
    ctx.restore();
  }
}

function drawBrandEmblem(
  ctx: CanvasRenderingContext2D,
  brand: ShowroomBrandName,
  cx: number,
  cy: number
) {
  ctx.save();
  ctx.translate(cx, cy);

  if (brand === 'Audi') {
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 2.1;
    for (const ox of [-18, -6, 6, 18]) {
      ctx.beginPath();
      ctx.arc(ox, 0, 7.5, 0, Math.PI * 2);
      ctx.stroke();
    }
  } else if (brand === 'Mercedes-Benz') {
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(0, 0, 12, 0, Math.PI * 2);
    ctx.stroke();
    for (const a of [-Math.PI / 2, Math.PI / 6, (5 * Math.PI) / 6]) {
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * 11, Math.sin(a) * 11);
      ctx.stroke();
    }
  } else if (brand === 'BMW') {
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(0, 0, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, 0, 9.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2563eb';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, 9.5, -Math.PI, -Math.PI / 2);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, 9.5, 0, Math.PI / 2);
    ctx.closePath();
    ctx.fill();
  } else if (brand === 'Volkswagen') {
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(0, 0, 12, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 11px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('VW', 0, 1);
  } else if (brand === 'Renault') {
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(0, -13);
    ctx.lineTo(10, 0);
    ctx.lineTo(0, 13);
    ctx.lineTo(-10, 0);
    ctx.closePath();
    ctx.stroke();
  } else if (brand === 'Porsche') {
    ctx.fillStyle = '#d4af37';
    drawRoundedRect(ctx, -10, -12, 20, 24, 5);
    ctx.fill();
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(-8, -9, 8, 9);
    ctx.fillStyle = '#111827';
    ctx.fillRect(0, 0, 8, 9);
  } else if (brand === 'Ferrari') {
    ctx.fillStyle = '#facc15';
    drawRoundedRect(ctx, -10, -12, 20, 24, 5);
    ctx.fill();
    ctx.fillStyle = '#16a34a';
    ctx.fillRect(-10, -12, 20, 2.5);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-10, -9.5, 20, 2);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(-10, -7.5, 20, 2.5);
    ctx.fillStyle = '#09090b';
    ctx.font = '900 10px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('SF', 0, 4);
  } else if (brand === 'Lamborghini') {
    ctx.fillStyle = '#09090b';
    drawRoundedRect(ctx, -11, -12, 22, 24, 5);
    ctx.fill();
    ctx.strokeStyle = '#d4af37';
    ctx.lineWidth = 1.8;
    drawRoundedRect(ctx, -11, -12, 22, 24, 5);
    ctx.stroke();
    ctx.fillStyle = '#f5d061';
    ctx.font = '900 11px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('L', 0, 1);
  } else if (brand === 'Maserati') {
    ctx.fillStyle = '#0c192c';
    drawRoundedRect(ctx, -11, -12, 22, 24, 10);
    ctx.fill();
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 1.6;
    drawRoundedRect(ctx, -11, -12, 22, 24, 10);
    ctx.stroke();
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -8);
    ctx.lineTo(0, 8);
    ctx.moveTo(-5, -4);
    ctx.lineTo(-5, 2);
    ctx.lineTo(5, 2);
    ctx.lineTo(5, -4);
    ctx.stroke();
  } else if (brand === 'Toyota') {
    ctx.strokeStyle = '#eb0a1e';
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.ellipse(0, 0, 14, 9.5, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(0, -2, 10, 4.5, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(0, 0, 4.2, 9.2, 0, 0, Math.PI * 2);
    ctx.stroke();
  } else if (brand === 'Rolls-Royce') {
    ctx.fillStyle = '#09090b';
    drawRoundedRect(ctx, -10, -13, 20, 26, 3);
    ctx.fill();
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 1.6;
    drawRoundedRect(ctx, -10, -13, 20, 26, 3);
    ctx.stroke();
    ctx.fillStyle = '#f8fafc';
    ctx.font = '900 11px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('RR', 0, 1);
  } else if (brand === 'MAN') {
    ctx.fillStyle = '#1e293b';
    drawRoundedRect(ctx, -14, -10, 28, 20, 4);
    ctx.fill();
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1.5;
    drawRoundedRect(ctx, -14, -10, 28, 20, 4);
    ctx.stroke();
    ctx.fillStyle = '#f8fafc';
    ctx.font = '900 10px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('MAN', 0, 1);
  } else if (brand === 'Kia') {
    ctx.fillStyle = '#05141f';
    drawRoundedRect(ctx, -14, -9, 28, 18, 4);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 10px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('KIA', 0, 1);
  } else if (brand === 'Maxus') {
    ctx.fillStyle = '#0f172a';
    drawRoundedRect(ctx, -15, -10, 30, 20, 5);
    ctx.fill();
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1.6;
    drawRoundedRect(ctx, -15, -10, 30, 20, 5);
    ctx.stroke();
    ctx.fillStyle = '#f8fafc';
    ctx.font = '900 8px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('MAXUS', 0, 1);
  }

  ctx.restore();
}

function drawTopDownWcRoom(
  ctx: CanvasRenderingContext2D,
  wcRect: Rect,
  doorSide: 'north' | 'south',
  isHighlighted: boolean,
  nowSec: number
): void {
  const { x, y, w, h } = wcRect;
  const openAtBottom = doorSide === 'south';

  ctx.save();

  // Ceramic bathroom tile floor
  ctx.fillStyle = '#e0f2fe';
  drawRoundedRect(ctx, x, y, w, h, 4);
  ctx.fill();

  // Crisp tile grid
  ctx.strokeStyle = 'rgba(2, 132, 199, 0.24)';
  ctx.lineWidth = 0.9;
  for (let tx = x + 10; tx < x + w; tx += 10) {
    ctx.beginPath();
    ctx.moveTo(tx, y + 2);
    ctx.lineTo(tx, y + h - 2);
    ctx.stroke();
  }
  for (let ty = y + 10; ty < y + h; ty += 10) {
    ctx.beginPath();
    ctx.moveTo(x + 2, ty);
    ctx.lineTo(x + w - 2, ty);
    ctx.stroke();
  }

  // Porcelain toilet (cistern + oval bowl + water + seat rim) on left side
  const toiletX = x + 6;
  const toiletY = openAtBottom ? y + 5 : y + h - 25;
  // Water cistern (spłuczka)
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 1.2;
  drawRoundedRect(ctx, toiletX, openAtBottom ? toiletY : toiletY + 13, 14, 7, 2);
  ctx.fill();
  ctx.stroke();
  // Chrome flush button
  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(toiletX + 5, (openAtBottom ? toiletY : toiletY + 13) + 2, 4, 3);

  // Toilet bowl (muszla klozetowa)
  const bowlCx = toiletX + 7;
  const bowlCy = openAtBottom ? toiletY + 14 : toiletY + 6;
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.ellipse(bowlCx, bowlCy, 6.5, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Inner water
  ctx.fillStyle = '#7dd3fc';
  ctx.beginPath();
  ctx.ellipse(bowlCx, bowlCy, 3.6, 4.6, 0, 0, Math.PI * 2);
  ctx.fill();

  // Ceramic washbasin / sink (umywalka) on right side
  const sinkW = 14;
  const sinkH = 12;
  const sinkX = x + w - sinkW - 5;
  const sinkY = openAtBottom ? y + 6 : y + h - sinkH - 6;
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 1.1;
  drawRoundedRect(ctx, sinkX, sinkY, sinkW, sinkH, 3);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#bae6fd';
  ctx.beginPath();
  ctx.ellipse(sinkX + sinkW / 2, sinkY + sinkH / 2, 4.2, 3.2, 0, 0, Math.PI * 2);
  ctx.fill();
  // Faucet tap
  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(sinkX + sinkW / 2 - 1.5, openAtBottom ? sinkY + 1 : sinkY + sinkH - 3, 3, 3);

  // Cabin partition walls with doorway gap
  ctx.strokeStyle = isHighlighted ? '#06b6d4' : '#334155';
  ctx.lineWidth = isHighlighted ? 2.6 : 2;
  drawRoundedRect(ctx, x, y, w, h, 4);
  ctx.stroke();

  // Open doorway gap on room-facing wall
  const doorGapW = Math.min(18, Math.round(w * 0.4));
  const doorGapX = x + Math.round((w - doorGapW) / 2);
  ctx.fillStyle = '#bae6fd';
  ctx.fillRect(doorGapX, openAtBottom ? y + h - 2 : y - 1, doorGapW, 4);

  // Crisp "🚻 WC" sign badge
  const badgeW = Math.min(w - 4, 34);
  const badgeH = 11;
  const badgeX = x + (w - badgeW) / 2;
  const badgeY = openAtBottom ? y + h - 13 : y + 2;
  ctx.fillStyle = isHighlighted ? '#0891b2' : '#0284c7';
  drawRoundedRect(ctx, badgeX, badgeY, badgeW, badgeH, 3);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 7.5px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('🚻 WC', x + w / 2, badgeY + 8.3);

  if (isHighlighted) {
    const pulse = 0.55 + Math.sin(nowSec * 6) * 0.3;
    ctx.strokeStyle = `rgba(6, 182, 212, ${pulse})`;
    ctx.lineWidth = 2.2;
    drawRoundedRect(ctx, x - 2, y - 2, w + 4, h + 4, 6);
    ctx.stroke();
  }

  ctx.restore();
}

function drawHomeInterior(
  ctx: CanvasRenderingContext2D,
  layout: HomeWorldLayout,
  doorAngle: number,
  lighting: DayNightLighting,
  nowSec: number,
  nearHomeFridge: boolean,
  nearHomeBed: boolean,
  tableCash = 0,
  nearHomeTable = false,
  options?: {
    isActiveHome?: boolean;
    isAccessible?: boolean;
    isEntered?: boolean;
    nearHomeWc?: boolean;
  }
) {
  const propSpec = layout.propertyId ? getPropertyById(layout.propertyId) : null;
  const rawTier = propSpec ? propSpec.tier : 2;
  const isDirtyOldBlock = layout.propertyId === 'dirty_old_block' || rawTier === 0;
  const tier =
    rawTier >= 6
      ? 5
      : rawTier === 5
        ? 4
        : rawTier >= 3
          ? 3
          : rawTier === 2
            ? 2
            : 1;
  const b = layout.bounds;
  const isNorthDoor = layout.doorSide === 'north';

  // Parents' home side-yard: Two-bay Driveway + Garden Patio (x: 514..672 beside HOUSE_BOUNDS)
  if (layout.isParentsHome) {
    // Private cobblestone driveway (2 stalls: left = player, right = parents' car)
    ctx.fillStyle = '#475569';
    drawRoundedRect(ctx, 514 + MC_DX, 178 + MC_DY, 158, 138, 6);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(524 + MC_DX, 194 + MC_DY, 70, 106);
    ctx.strokeRect(598 + MC_DX, 194 + MC_DY, 68, 106);

    ctx.fillStyle = 'rgba(241,245,249,0.72)';
    ctx.font = '700 8.5px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('PODJAZD RODZINNY', 593 + MC_DX, 190 + MC_DY);

    // Garden & Patio
    ctx.fillStyle = '#3f7a38';
    drawRoundedRect(ctx, 514 + MC_DX, 34 + MC_DY, 110, 132, 8);
    ctx.fill();
    ctx.fillStyle = '#f43f5e';
    for (const [fx, fy] of [
      [532 + MC_DX, 56 + MC_DY],
      [548 + MC_DX, 66 + MC_DY],
      [592 + MC_DX, 54 + MC_DY],
      [604 + MC_DX, 72 + MC_DY],
      [542 + MC_DX, 132 + MC_DY],
      [594 + MC_DX, 138 + MC_DY],
    ]) {
      ctx.beginPath();
      ctx.arc(fx, fy, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#92400e';
    drawRoundedRect(ctx, 536 + MC_DX, 78 + MC_DY, 66, 44, 5);
    ctx.fill();
  } else if (isDirtyOldBlock) {
    // Gritty trash dumpster outside Dirty Old Block
    ctx.fillStyle = '#365314';
    drawRoundedRect(ctx, b.x - 48, b.y + b.h - 46, 38, 22, 3);
    ctx.fill();
    ctx.strokeStyle = '#1a2e05';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  // Foundation shadow
  ctx.fillStyle = 'rgba(0,0,0,0.24)';
  ctx.fillRect(b.x + 6, b.y + 6, b.w, b.h);

  // Flooring upgraded by tier (gritty cracked linoleum for Dirty Old Block!)
  const floorHex = isDirtyOldBlock
    ? '#8c897c'
    : tier === 5
      ? '#f1ece1'
      : tier === 4
        ? '#b88958'
        : tier === 3
          ? '#d6cbb8'
          : tier === 2
            ? '#ccaa80'
            : '#c49a6c';
  ctx.fillStyle = floorHex;
  ctx.fillRect(b.x, b.y, b.w, b.h);

  // Plank / Marble / Worn linoleum lines
  ctx.strokeStyle = isDirtyOldBlock
    ? 'rgba(68, 64, 60, 0.28)'
    : tier === 5
      ? 'rgba(148,163,184,0.25)'
      : 'rgba(120, 79, 41, 0.2)';
  ctx.lineWidth = 1;
  const step = tier === 5 ? 28 : isDirtyOldBlock ? 22 : 14;
  for (let py = b.y + step; py < b.y + b.h; py += step) {
    ctx.beginPath();
    ctx.moveTo(b.x, py);
    ctx.lineTo(b.x + b.w, py);
    ctx.stroke();
  }

  // Grime, damp corner stains & floor cracks inside Dirty Old Block
  if (isDirtyOldBlock) {
    ctx.fillStyle = 'rgba(56, 52, 42, 0.28)';
    ctx.beginPath();
    ctx.ellipse(b.x + 28, b.y + b.h - 24, 22, 14, 0.2, 0, Math.PI * 2);
    ctx.ellipse(b.x + b.w * 0.55, b.y + 28, 18, 12, -0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(41, 37, 36, 0.45)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(b.x + b.w * 0.42, b.y + b.h * 0.65);
    ctx.lineTo(b.x + b.w * 0.46, b.y + b.h * 0.72);
    ctx.lineTo(b.x + b.w * 0.5, b.y + b.h * 0.7);
    ctx.stroke();
  }

  // Kitchenette tiles anchored around layout.kitchenBottomRect & layout.kitchenRightRect
  const kMinX = Math.min(layout.kitchenBottomRect.x, layout.kitchenRightRect.x) - 18;
  const kMaxX = b.x + b.w - 10;
  const kMinY = Math.min(layout.kitchenBottomRect.y, layout.kitchenRightRect.y) - 6;
  const kMaxY = Math.max(
    layout.kitchenBottomRect.y + layout.kitchenBottomRect.h,
    layout.kitchenRightRect.y + layout.kitchenRightRect.h
  ) + 6;
  ctx.fillStyle = isDirtyOldBlock ? '#a8a29e' : tier >= 4 ? '#e2e8f0' : '#d6d3d1';
  ctx.fillRect(kMinX, kMinY, kMaxX - kMinX, kMaxY - kMinY);
  ctx.strokeStyle = isDirtyOldBlock ? 'rgba(68,64,60,0.35)' : 'rgba(100,116,139,0.25)';
  for (let tx = kMinX; tx <= kMaxX; tx += 22) {
    ctx.beginPath();
    ctx.moveTo(tx, kMinY);
    ctx.lineTo(tx, kMaxY);
    ctx.stroke();
  }
  for (let ty = kMinY; ty <= kMaxY; ty += 22) {
    ctx.beginPath();
    ctx.moveTo(kMinX, ty);
    ctx.lineTo(kMaxX, ty);
    ctx.stroke();
  }

  // Living room rug centered between sofa and TV
  const sf = layout.sofaRect;
  const ct = layout.coffeeTableRect;
  const tv = layout.tvStandRect;
  const rugX = Math.min(sf.x, ct.x) - 10;
  const rugW = Math.max(sf.w, ct.w) + 20;
  const rugTop = Math.min(sf.y, tv.y) + 18;
  const rugBot = Math.max(sf.y + sf.h, tv.y + tv.h) - 12;
  const rugH = Math.max(66, rugBot - rugTop);

  const rugMain = isDirtyOldBlock
    ? '#6b5c4c'
    : tier === 5
      ? '#0f172a'
      : tier === 4
        ? '#1e3a5f'
        : tier === 3
          ? '#334155'
          : tier === 2
            ? '#52525b'
            : '#475569';
  const rugTrim = isDirtyOldBlock ? '#8b7355' : tier === 5 ? '#d4af37' : tier >= 3 ? '#38bdf8' : '#94a3b8';
  ctx.fillStyle = rugMain;
  drawRoundedRect(ctx, rugX, rugTop, rugW, rugH, 6);
  ctx.fill();
  ctx.strokeStyle = rugTrim;
  ctx.lineWidth = 2;
  drawRoundedRect(ctx, rugX + 6, rugTop + 6, rugW - 12, rugH - 12, 4);
  ctx.stroke();

  // Sofa upgraded by tier (backrest on top if south-door living room, on bottom if north-door)
  const sofaBase = isDirtyOldBlock
    ? '#57534e'
    : tier === 5
      ? '#f8fafc'
      : tier === 4
        ? '#7c2d12'
        : tier === 3
          ? '#0f172a'
          : '#334155';
  const sofaCushion = isDirtyOldBlock
    ? '#78716c'
    : tier === 5
      ? '#e2e8f0'
      : tier === 4
        ? '#9a3412'
        : tier === 3
          ? '#1e293b'
          : '#475569';
  ctx.fillStyle = sofaBase;
  drawRoundedRect(ctx, sf.x, sf.y, sf.w, sf.h, 8);
  ctx.fill();
  ctx.fillStyle = '#1e293b';
  if (isNorthDoor) {
    drawRoundedRect(ctx, sf.x, sf.y + sf.h - 12, sf.w, 12, 6);
  } else {
    drawRoundedRect(ctx, sf.x, sf.y - 2, sf.w, 14, 6);
  }
  ctx.fill();
  drawRoundedRect(ctx, sf.x - 2, sf.y + 2, 13, sf.h - 4, 5);
  ctx.fill();
  drawRoundedRect(ctx, sf.x + sf.w - 11, sf.y + 2, 13, sf.h - 4, 5);
  ctx.fill();

  const cushW = Math.floor((sf.w - 30) / 2);
  const cushY = isNorthDoor ? sf.y + 4 : sf.y + 14;
  ctx.fillStyle = sofaCushion;
  drawRoundedRect(ctx, sf.x + 13, cushY, cushW, sf.h - 18, 4);
  ctx.fill();
  drawRoundedRect(ctx, sf.x + 17 + cushW, cushY, cushW, sf.h - 18, 4);
  ctx.fill();
  ctx.fillStyle = isDirtyOldBlock ? '#a16207' : tier === 5 ? '#d4af37' : '#f59e0b';
  drawRoundedRect(ctx, sf.x + 16, cushY + 2, 14, 11, 4);
  ctx.fill();

  // Coffee table
  ctx.fillStyle = isDirtyOldBlock ? '#5c4033' : tier >= 4 ? '#0f172a' : '#78350f';
  drawRoundedRect(ctx, ct.x, ct.y, ct.w, ct.h, 5);
  ctx.fill();
  if (nearHomeTable) {
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.92)';
    ctx.lineWidth = 2.2;
    drawRoundedRect(ctx, ct.x - 1.5, ct.y - 1.5, ct.w + 3, ct.h + 3, 6);
    ctx.stroke();
  }
  ctx.fillStyle = '#fef3c7';
  ctx.beginPath();
  ctx.arc(ct.x + ct.w - 12, ct.y + 6, 3.6, 0, Math.PI * 2);
  ctx.fill();

  // Progressive visual cash stacks on coffee table (shown only in active home!)
  const tableCx = ct.x + ct.w / 2;
  const tableCy = ct.y + ct.h / 2;
  if (tableCash > 0 && options?.isActiveHome !== false) {
    const drawBill = (bx: number, by: number, rot: number, fill: string, accent: string) => {
      ctx.save();
      ctx.translate(bx, by);
      ctx.rotate(rot);
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.fillRect(-5.5, -2.5, 12, 6);
      ctx.fillStyle = fill;
      ctx.fillRect(-6, -3, 12, 6);
      ctx.strokeStyle = accent;
      ctx.lineWidth = 0.8;
      ctx.strokeRect(-5, -2, 10, 4);
      ctx.fillStyle = accent;
      ctx.fillRect(-1.5, -1, 3, 2);
      ctx.restore();
    };

    const drawBundle = (
      bx: number,
      by: number,
      w: number,
      h: number,
      rot: number,
      fill: string,
      band: string,
      layers = 1
    ) => {
      ctx.save();
      ctx.translate(bx, by);
      ctx.rotate(rot);
      for (let i = 0; i < layers; i++) {
        const oy = -i * 1.6;
        ctx.fillStyle = 'rgba(0,0,0,0.32)';
        ctx.fillRect(-w / 2 + 1, -h / 2 + oy + 1.5, w, h);
        ctx.fillStyle = '#e2e8f0';
        ctx.fillRect(-w / 2, -h / 2 + oy + 0.9, w, h);
        ctx.fillStyle = fill;
        ctx.fillRect(-w / 2, -h / 2 + oy, w, h);
        ctx.fillStyle = band;
        ctx.fillRect(-2, -h / 2 + oy, 4, h);
      }
      ctx.restore();
    };

    if (tableCash >= 500000) {
      const offsets: Array<[number, number, number, string, string, number]> = [
        [-24, 5, -0.15, '#15803d', '#fef08a', 2],
        [-10, 7, 0.08, '#b45309', '#fef08a', 2],
        [4, 7, -0.05, '#6d28d9', '#fde047', 3],
        [18, 6, 0.14, '#b45309', '#fef08a', 2],
        [-20, -4, 0.12, '#6d28d9', '#fde047', 3],
        [-6, -3, -0.06, '#b45309', '#fde047', 4],
        [8, -3, 0.05, '#6d28d9', '#fde047', 4],
        [20, -2, -0.11, '#b45309', '#fef08a', 3],
        [0, -9, 0.04, '#6d28d9', '#fde047', 5],
      ];
      for (const [dx, dy, rot, fill, band, layers] of offsets) {
        drawBundle(tableCx + dx, tableCy + dy, 13, 7, rot, fill, band, layers);
      }
    } else if (tableCash >= 25000) {
      drawBundle(tableCx - 16, tableCy + 2, 13, 7, -0.14, '#15803d', '#bbf7d0', 2);
      drawBundle(tableCx, tableCy + 3, 13, 7, 0.08, '#b45309', '#fde047', 2);
      drawBundle(tableCx + 15, tableCy + 2, 13, 7, -0.06, '#6d28d9', '#e9d5ff', 2);
      drawBundle(tableCx - 7, tableCy - 5, 13, 7, 0.14, '#b45309', '#fef08a', 2);
      drawBundle(tableCx + 8, tableCy - 5, 13, 7, -0.1, '#15803d', '#fef08a', 2);
    } else if (tableCash >= 1000) {
      drawBundle(tableCx - 8, tableCy + 1, 13, 7, -0.08, '#15803d', '#bbf7d0', 1);
      drawBill(tableCx + 8, tableCy + 2, 0.28, '#b45309', '#fef08a');
    } else {
      drawBill(tableCx - 4, tableCy + 1, -0.16, '#15803d', '#bbf7d0');
      if (tableCash >= 200) drawBill(tableCx + 6, tableCy - 1, 0.24, '#1d4ed8', '#bfdbfe');
    }

    if (nearHomeTable || tableCash >= 1000) {
      const cashTag =
        tableCash >= 1_000_000
          ? `💵 ${(tableCash / 1_000_000).toFixed(1)}M`
          : tableCash >= 10_000
            ? `💵 ${Math.round(tableCash / 1000)}k zł`
            : `💵 ${Math.round(tableCash)} zł`;
      ctx.save();
      ctx.font = '800 8px "JetBrains Mono", monospace';
      const tw = ctx.measureText(cashTag).width + 8;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
      drawRoundedRect(ctx, tableCx - tw / 2, ct.y - 15, tw, 12, 3);
      ctx.fill();
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.85)';
      ctx.lineWidth = 0.9;
      ctx.stroke();
      ctx.fillStyle = '#fde68a';
      ctx.textAlign = 'center';
      ctx.fillText(cashTag, tableCx, ct.y - 6.5);
      ctx.restore();
    }
  }

  // TV Console & Flickering TV
  ctx.fillStyle = isDirtyOldBlock ? '#44403c' : '#1e293b';
  drawRoundedRect(ctx, tv.x, tv.y, tv.w, tv.h, 4);
  ctx.fill();
  const tvFlicker = 0.72 + Math.sin(nowSec * 9.5) * 0.14 + Math.sin(nowSec * 23) * 0.08;
  ctx.fillStyle = isDirtyOldBlock
    ? `rgba(134, 239, 172, ${tvFlicker})`
    : `rgba(56, 189, 248, ${tvFlicker})`;
  const tvW = Math.min(tv.w - 10, isDirtyOldBlock ? 48 : tier >= 3 ? 84 : 72);
  const tvScreenX = tv.x + tv.w / 2 - tvW / 2;
  const tvScreenY = isNorthDoor ? tv.y + tv.h - 8 : tv.y + 2;
  ctx.fillRect(tvScreenX, tvScreenY, tvW, isDirtyOldBlock ? 9 : 6);

  const tvBeamOriginY = isNorthDoor ? tv.y + tv.h : tv.y + 2;
  const tvBeamTargetY = isNorthDoor ? sf.y + 8 : sf.y + sf.h - 4;
  const tvGrad = ctx.createRadialGradient(tv.x + tv.w / 2, tvBeamOriginY, 6, tv.x + tv.w / 2, (tvBeamOriginY + tvBeamTargetY) / 2, 90);
  tvGrad.addColorStop(0, `rgba(56, 189, 248, ${0.22 * tvFlicker})`);
  tvGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
  ctx.fillStyle = tvGrad;
  ctx.beginPath();
  ctx.moveTo(tv.x + 12, tvBeamOriginY);
  ctx.lineTo(tv.x + tv.w - 12, tvBeamOriginY);
  ctx.lineTo(sf.x + sf.w + 10, tvBeamTargetY);
  ctx.lineTo(sf.x - 10, tvBeamTargetY);
  ctx.closePath();
  ctx.fill();

  // Floor lamp
  const lmpCx = layout.lampRect.x + layout.lampRect.w / 2;
  const lmpCy = layout.lampRect.y + layout.lampRect.h / 2;
  ctx.fillStyle = tier === 5 ? '#d4af37' : '#475569';
  ctx.beginPath();
  ctx.arc(lmpCx, lmpCy, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = lighting.lampIntensity > 0.1 ? '#fde68a' : '#e2e8f0';
  ctx.beginPath();
  ctx.arc(lmpCx, lmpCy, 6.5, 0, Math.PI * 2);
  ctx.fill();

  // Bedroom Bed
  const bd = layout.bedRect;
  ctx.fillStyle = '#475569';
  drawRoundedRect(ctx, bd.x, bd.y, bd.w, bd.h, 6);
  ctx.fill();
  ctx.fillStyle = '#f1f5f9';
  drawRoundedRect(ctx, bd.x + 4, bd.y + 4, bd.w - 8, bd.h - 8, 4);
  ctx.fill();
  ctx.fillStyle = tier === 5 ? '#0f172a' : tier >= 3 ? '#059669' : '#2563eb';
  drawRoundedRect(ctx, bd.x + 4, bd.y + Math.round(bd.h * 0.36), bd.w - 8, bd.h - Math.round(bd.h * 0.36) - 4, 4);
  ctx.fill();
  const pillowW = Math.max(28, Math.round((bd.w - 30) / 2));
  ctx.fillStyle = '#ffffff';
  drawRoundedRect(ctx, bd.x + 10, bd.y + 8, pillowW, 18, 5);
  ctx.fill();
  drawRoundedRect(ctx, bd.x + bd.w - 10 - pillowW, bd.y + 8, pillowW, 18, 5);
  ctx.fill();
  if (nearHomeBed) {
    ctx.strokeStyle = 'rgba(52, 211, 153, 0.9)';
    ctx.lineWidth = 2.5;
    drawRoundedRect(ctx, bd.x - 2, bd.y - 2, bd.w + 4, bd.h + 4, 7);
    ctx.stroke();
  }
  const ns = layout.nightstandRect;
  ctx.fillStyle = '#78350f';
  drawRoundedRect(ctx, ns.x, ns.y, ns.w, ns.h, 3);
  ctx.fill();
  ctx.fillStyle = lighting.lampIntensity > 0.1 ? '#fef08a' : '#cbd5e1';
  ctx.beginPath();
  ctx.arc(ns.x + ns.w / 2, ns.y + ns.h / 2, 5.5, 0, Math.PI * 2);
  ctx.fill();

  // Kitchenette counters
  const kr = layout.kitchenRightRect;
  const kb = layout.kitchenBottomRect;
  ctx.fillStyle = '#475569';
  ctx.fillRect(kr.x, kr.y, kr.w, kr.h);
  ctx.fillRect(kb.x, kb.y, kb.w, kb.h);
  ctx.fillStyle = tier >= 4 ? '#f8fafc' : '#e2e8f0';
  ctx.fillRect(kr.x + 3, kr.y + 3, kr.w - 6, kr.h - 6);
  ctx.fillRect(kb.x + 3, kb.y + 3, kb.w - 6, kb.h - 6);
  // Sink
  ctx.fillStyle = '#94a3b8';
  drawRoundedRect(ctx, kr.x + 7, kr.y + 8, Math.max(16, kr.w - 14), 22, 4);
  ctx.fill();
  // Induction stove
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(kb.x + 10, kb.y + 5, 32, Math.max(14, kb.h - 10));
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 1.3;
  for (const [bx, by] of [
    [kb.x + 18, kb.y + 10],
    [kb.x + 34, kb.y + 10],
    [kb.x + 18, kb.y + kb.h - 9],
    [kb.x + 34, kb.y + kb.h - 9],
  ]) {
    ctx.beginPath();
    ctx.arc(bx, by, 3, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Kitchen Fridge (exact layout.fridgeRect!)
  const fr = layout.fridgeRect;
  ctx.fillStyle = '#94a3b8';
  drawRoundedRect(ctx, fr.x, fr.y, fr.w, fr.h, 4);
  ctx.fill();
  ctx.fillStyle = '#e2e8f0';
  drawRoundedRect(ctx, fr.x + 2, fr.y + 2, fr.w - 4, fr.h - 4, 3);
  ctx.fill();
  ctx.fillStyle = '#64748b';
  ctx.fillRect(fr.x + 2, fr.y + Math.round(fr.h * 0.44), fr.w - 4, 2);
  ctx.fillStyle = '#475569';
  ctx.fillRect(fr.x + 4, fr.y + 6, 2.5, 7);
  ctx.fillRect(fr.x + 4, fr.y + Math.round(fr.h * 0.56), 2.5, 9);
  ctx.fillStyle = '#38bdf8';
  ctx.beginPath();
  ctx.arc(fr.x + fr.w - 6, fr.y + 7, 2.1, 0, Math.PI * 2);
  ctx.fill();
  if (nearHomeFridge) {
    ctx.strokeStyle = 'rgba(34, 211, 238, 0.95)';
    ctx.lineWidth = 2.5;
    drawRoundedRect(ctx, fr.x - 2, fr.y - 2, fr.w + 4, fr.h + 4, 5);
    ctx.stroke();
  }

  // Bathroom / Toilet WC Room inside every home
  drawTopDownWcRoom(ctx, layout.wcRect, layout.doorSide, Boolean(options?.nearHomeWc), nowSec);

  // Welcome doormat
  ctx.fillStyle = tier === 5 ? '#d4af37' : '#92400e';
  const matY = isNorthDoor ? layout.doorY - 22 : layout.doorY + 10;
  drawRoundedRect(ctx, layout.doorX - 24, matY, 48, 14, 3);
  ctx.fill();

  // Exterior Walls & Interior Partitions (exact colliders!)
  ctx.fillStyle = tier === 5 ? '#18181b' : '#1e293b';
  for (const w of layout.wallSegments) {
    ctx.fillRect(w.x, w.y, w.w, w.h);
  }
  for (const p of layout.partitionSegments) {
    ctx.fillRect(p.x, p.y, p.w, p.h);
  }

  if (tier === 5) {
    ctx.strokeStyle = '#d4af37';
    ctx.lineWidth = 2;
    ctx.strokeRect(b.x + 1, b.y + 1, b.w - 2, b.h - 2);
  }

  // Front Windows along street-facing wall
  const winColor = lighting.lampIntensity > 0.15 ? '#fde68a' : '#7dd3fc';
  ctx.fillStyle = winColor;
  if (isNorthDoor) {
    ctx.fillRect(b.x + 28, b.y + 2, Math.max(40, layout.doorX - layout.doorWidth / 2 - (b.x + 44)), 5);
    ctx.fillRect(layout.doorX + layout.doorWidth / 2 + 16, b.y + 2, Math.max(40, b.x + b.w - 28 - (layout.doorX + layout.doorWidth / 2 + 16)), 5);
  } else {
    ctx.fillRect(b.x + 32, b.y + b.h - 5, 92, 6);
    ctx.fillRect(b.x + b.w - 140, b.y + b.h - 5, 94, 6);
  }

  // Swinging Front Door
  ctx.save();
  ctx.translate(layout.doorX - layout.doorWidth / 2, layout.doorY);
  const effectiveAngle = options?.isEntered ? Math.max(doorAngle, 0.85) : doorAngle;
  ctx.rotate(isNorthDoor ? effectiveAngle * (Math.PI * 0.44) : -effectiveAngle * (Math.PI * 0.44));
  ctx.fillStyle = tier >= 4 ? '#78350f' : '#92400e';
  drawRoundedRect(ctx, 0, -4, layout.doorWidth, 8, 2);
  ctx.fill();
  ctx.fillStyle = '#fbbf24';
  ctx.beginPath();
  ctx.arc(layout.doorWidth - 9, 0, 2.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Crisp indoor/outdoor header plate for each residence
  ctx.save();
  const badgeW = Math.min(b.w - 28, 300);
  const badgeX = b.x + (b.w - badgeW) / 2;
  const badgeY = isNorthDoor ? b.y + b.h + 6 : b.y - 24;
  ctx.fillStyle = options?.isActiveHome
    ? 'rgba(6, 78, 59, 0.94)'
    : options?.isAccessible
      ? 'rgba(15, 23, 42, 0.92)'
      : 'rgba(127, 29, 29, 0.92)';
  drawRoundedRect(ctx, badgeX, badgeY, badgeW, 18, 5);
  ctx.fill();
  ctx.strokeStyle = options?.isActiveHome ? '#34d399' : options?.isAccessible ? '#38bdf8' : '#f87171';
  ctx.lineWidth = 1.3;
  ctx.stroke();
  ctx.fillStyle = '#f8fafc';
  ctx.font = '800 9px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  const badgeText = layout.isParentsHome
    ? options?.isActiveHome
      ? '🏡 DOM RODZICÓW · TWÓJ DOM (ul. Słoneczna 12)'
      : options?.isAccessible
        ? '🏡 DOM RODZICÓW · ODWIEDŹ (ul. Słoneczna 12)'
        : '🔒 DOM RODZICÓW · BRAK WSTĘPU'
    : options?.isActiveHome
      ? `★ AKTUALNY DOM · ${layout.address}`
      : `🔑 ${layout.address}`;
  ctx.fillText(badgeText, b.x + b.w / 2, badgeY + 12, badgeW - 14);
  ctx.restore();
}

function drawServiceBuildings(ctx: CanvasRenderingContext2D, lighting: DayNightLighting) {
  // 1. BIURO NIERUCHOMOŚCI "DOMY.PL"
  {
    const r = REAL_ESTATE_RECT;
    ctx.fillStyle = 'rgba(0,0,0,0.26)';
    drawRoundedRect(ctx, r.x + 6, r.y + 6, r.w, r.h, 10);
    ctx.fill();

    ctx.fillStyle = '#0f172a';
    drawRoundedRect(ctx, r.x, r.y, r.w, r.h, 10);
    ctx.fill();
    ctx.strokeStyle = '#10b981';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Glass front fascia
    ctx.fillStyle = lighting.lampIntensity > 0.2 ? '#fef08a' : '#bae6fd';
    ctx.fillRect(r.x + 22, r.y + r.h - 14, r.w - 44, 10);

    // Roof branding
    ctx.fillStyle = '#10b981';
    drawRoundedRect(ctx, r.x + 24, r.y + 38, r.w - 48, 52, 8);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 18px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('DOMY.PL', r.x + r.w / 2, r.y + 66);
    ctx.font = '600 11px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = '#d1fae5';
    ctx.fillText('BIURO NIERUCHOMOŚCI', r.x + r.w / 2, r.y + 82);

    ctx.fillStyle = '#cbd5e1';
    ctx.font = '600 10px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('WYNAJEM · WILLE', r.x + r.w / 2, r.y + 136);
  }

  // 1B. SKLEP ODZIEŻOWY "MODALAB"
  {
    const r = CLOTHING_SHOP_RECT;
    ctx.fillStyle = 'rgba(0,0,0,0.26)';
    drawRoundedRect(ctx, r.x + 6, r.y + 6, r.w, r.h, 10);
    ctx.fill();

    ctx.fillStyle = '#18181b';
    drawRoundedRect(ctx, r.x, r.y, r.w, r.h, 10);
    ctx.fill();
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Boutique glass window display
    ctx.fillStyle = lighting.lampIntensity > 0.2 ? '#fef08a' : '#fde68a';
    ctx.fillRect(r.x + 18, r.y + r.h - 14, r.w - 36, 10);

    // Roof Sign
    ctx.fillStyle = '#d97706';
    drawRoundedRect(ctx, r.x + 14, r.y + 28, r.w - 28, 56, 8);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 14px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('👕 ODZIEŻOWY', r.x + r.w / 2, r.y + 52);
    ctx.font = '700 9px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = '#fef3c7';
    ctx.fillText('MODALAB · BUTIK', r.x + r.w / 2, r.y + 70);

    // Stylized top-down clothing racks
    ctx.fillStyle = '#27272a';
    drawRoundedRect(ctx, r.x + 22, r.y + 108, r.w - 44, 54, 6);
    ctx.fill();
    const rackColors = ['#f8fafc', '#18181b', '#3f6212', '#1e3a8a', '#b45309'];
    rackColors.forEach((hex, idx) => {
      ctx.fillStyle = hex;
      drawRoundedRect(ctx, r.x + 30 + idx * 24, r.y + 118, 16, 34, 4);
      ctx.fill();
    });

    ctx.fillStyle = '#fcd34d';
    ctx.font = '600 9px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('DRES · GARNITUR · LUX', r.x + r.w / 2, r.y + 190);
  }

  // 2. SKLEP ŻABKA + CIEMNY ZAUŁEK NA ZAPLECZU (CYGAN / DILER)
  {
    const r = ZABKA_RECT;
    // Dark asphalt back alley behind Żabka + side passage (x: 1674..1713)
    ctx.fillStyle = '#1e2430';
    drawRoundedRect(ctx, CYGAN_ALLEY_RECT.x, CYGAN_ALLEY_RECT.y, CYGAN_ALLEY_RECT.w, CYGAN_ALLEY_RECT.h, 8);
    ctx.fill();
    ctx.fillStyle = '#252c3a';
    ctx.fillRect(r.x + r.w, r.y - 6, 39, r.h + 16);
    // Subtle dark shadow vignette inside the alley
    ctx.fillStyle = 'rgba(2, 6, 23, 0.45)';
    drawRoundedRect(ctx, CYGAN_ALLEY_RECT.x + 2, CYGAN_ALLEY_RECT.y + 2, CYGAN_ALLEY_RECT.w - 4, CYGAN_ALLEY_RECT.h - 4, 6);
    ctx.fill();
    // Alley dumpster & crates behind Żabka
    ctx.fillStyle = '#14532d';
    drawRoundedRect(ctx, CYGAN_ALLEY_RECT.x + 8, CYGAN_ALLEY_RECT.y + 10, 34, 22, 4);
    ctx.fill();
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    // Subtle alley arrow sign on side passage pavement
    ctx.fillStyle = 'rgba(148, 163, 184, 0.35)';
    ctx.font = '700 8px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('ZAUŁEK', CYGAN_ALLEY_PASSAGE_X, r.y + r.h - 14);

    ctx.fillStyle = 'rgba(0,0,0,0.26)';
    drawRoundedRect(ctx, r.x + 6, r.y + 6, r.w, r.h, 10);
    ctx.fill();

    ctx.fillStyle = '#065f46';
    drawRoundedRect(ctx, r.x, r.y, r.w, r.h, 10);
    ctx.fill();
    ctx.strokeStyle = '#34d399';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Rear wall CCTV camera facing the alley (warns players to wear balaclava)
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(r.x + r.w - 18, r.y - 4, 12, 7);
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(r.x + r.w - 12, r.y - 4, 2.2, 0, Math.PI * 2);
    ctx.fill();

    // Green-lime storefront stripe
    ctx.fillStyle = '#10b981';
    ctx.fillRect(r.x + 10, r.y + r.h - 32, r.w - 20, 22);
    ctx.fillStyle = lighting.lampIntensity > 0.2 ? '#fde047' : '#e0f2fe';
    ctx.fillRect(r.x + 28, r.y + r.h - 12, r.w - 56, 8);

    // Żabka Roof Sign
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 22px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('żabka', r.x + r.w / 2, r.y + 76);
    // Iconic smile arc under żabka
    ctx.strokeStyle = '#4ade80';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(r.x + r.w / 2, r.y + 86, 30, 0.2, Math.PI - 0.2);
    ctx.stroke();
    ctx.fillStyle = '#d1fae5';
    ctx.font = '600 9px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('HOT-DOG · KAWA · 06–23', r.x + r.w / 2, r.y + 138);
  }

  // 3. STACJA PALIW ORLEN
  {
    const r = GAS_STATION_RECT;
    // Forecourt concrete pad
    ctx.fillStyle = '#475569';
    drawRoundedRect(ctx, r.x, r.y, r.w, r.h, 8);
    ctx.fill();

    // Main shop building (back half)
    ctx.fillStyle = '#f8fafc';
    drawRoundedRect(ctx, r.x + 18, r.y + 6, r.w - 36, 104, 8);
    ctx.fill();
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(r.x + 18, r.y + 6, r.w - 36, 18);

    ctx.fillStyle = '#0f172a';
    ctx.font = '900 20px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('ORLEN · STACJA PALIW', r.x + r.w / 2, r.y + 62);
    ctx.fillStyle = '#64748b';
    ctx.font = '700 11px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('EFECTA 95 · VERVA 98 PREMIUM · MYJNIA', r.x + r.w / 2, r.y + 84);

    // ORLEN Price Pylon (Cennik PB95 / ON / LPG)
    ctx.fillStyle = '#0f172a';
    drawRoundedRect(ctx, r.x + r.w - 58, r.y + r.h - 46, 52, 40, 4);
    ctx.fill();
    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.fillStyle = '#22c55e';
    ctx.font = '800 7px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('95  6.49', r.x + r.w - 32, r.y + r.h - 33);
    ctx.fillStyle = '#f8fafc';
    ctx.fillText('ON  6.59', r.x + r.w - 32, r.y + r.h - 22);
    ctx.fillStyle = '#38bdf8';
    ctx.fillText('LPG 2.89', r.x + r.w - 32, r.y + r.h - 11);

    // Fuel pump islands (front half)
    for (const px of [r.x + 74, r.x + 167, r.x + 260]) {
      ctx.fillStyle = '#cbd5e1';
      drawRoundedRect(ctx, px - 30, r.y + 148, 60, 26, 6);
      ctx.fill();
      ctx.fillStyle = '#dc2626';
      drawRoundedRect(ctx, px - 12, r.y + 152, 24, 18, 3);
      ctx.fill();
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(px - 7, r.y + 156, 14, 6);
    }

    // Translucent canopy outline
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 4;
    ctx.strokeRect(r.x + 28, r.y + 126, r.w - 56, 78);
  }

  // 4. SKLEP ROWEROWY & PASER (x: 1705..2005)
  {
    const r = BIKE_SHOP_RECT;
    ctx.fillStyle = 'rgba(0,0,0,0.26)';
    drawRoundedRect(ctx, r.x + 6, r.y + 6, r.w, r.h, 10);
    ctx.fill();

    ctx.fillStyle = '#0f172a';
    drawRoundedRect(ctx, r.x, r.y, r.w, r.h, 10);
    ctx.fill();
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Front glass display window
    ctx.fillStyle = lighting.lampIntensity > 0.2 ? '#fef08a' : '#e0f2fe';
    ctx.fillRect(r.x + 24, r.y + r.h - 14, r.w - 48, 10);

    // Roof banner
    ctx.fillStyle = '#0284c7';
    drawRoundedRect(ctx, r.x + 20, r.y + 28, r.w - 40, 56, 8);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 16px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('🚲 SKLEP ROWEROWY', r.x + r.w / 2, r.y + 52);
    ctx.font = '700 10px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = '#bae6fd';
    ctx.fillText('SALON · SERWIS · SKUP ROWERÓW', r.x + r.w / 2, r.y + 70);

    // 3 display bikes inside showroom roof view
    for (const [bx, col] of [
      [r.x + 70, '#22c55e'],
      [r.x + r.w / 2, '#ef4444'],
      [r.x + r.w - 70, '#a855f7'],
    ] as const) {
      ctx.save();
      ctx.translate(bx, r.y + 132);
      ctx.rotate(-Math.PI / 4);
      drawTopDownBikeGeometry(ctx, col);
      ctx.restore();
    }

    ctx.fillStyle = '#94a3b8';
    ctx.font = '600 10px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('MIEJSKI · MTB · SZOSA · E-BIKE', r.x + r.w / 2, r.y + 194);
  }

  // 5. SKLEP I SERWIS GSM "ELEKTROLAB"
  {
    const r = GSM_SHOP_RECT;
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    drawRoundedRect(ctx, r.x + 6, r.y + 6, r.w, r.h, 10);
    ctx.fill();

    ctx.fillStyle = '#0f172a';
    drawRoundedRect(ctx, r.x, r.y, r.w, r.h, 10);
    ctx.fill();
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Illuminated showcase window
    ctx.fillStyle = '#d97706';
    ctx.fillRect(r.x + 12, r.y + r.h - 32, r.w - 24, 20);
    ctx.fillStyle = lighting.lampIntensity > 0.2 ? '#fef08a' : '#e0f2fe';
    ctx.fillRect(r.x + 28, r.y + r.h - 12, r.w - 56, 8);

    // Roof Sign
    ctx.fillStyle = '#b45309';
    drawRoundedRect(ctx, r.x + 10, r.y + 26, r.w - 20, 56, 8);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 13px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('📱 SKLEP GSM', r.x + r.w / 2, r.y + 50);
    ctx.font = '700 8.5px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = '#fef3c7';
    ctx.fillText('TELEFONY · SERWIS', r.x + r.w / 2, r.y + 68);

    // Mini colorful phone display table
    ctx.fillStyle = '#1e293b';
    drawRoundedRect(ctx, r.x + 16, r.y + 104, r.w - 32, 48, 6);
    ctx.fill();
    const demoPhones = ['#111827', '#f8fafc', '#0284c7', '#eab308', '#a855f7'];
    demoPhones.forEach((hex, idx) => {
      ctx.fillStyle = hex;
      drawRoundedRect(ctx, r.x + 24 + idx * 20, r.y + 114, 13, 26, 3);
      ctx.fill();
    });

    ctx.fillStyle = '#fbbf24';
    ctx.font = '700 8.5px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('KOLORY · POLISY', r.x + r.w / 2, r.y + 178);
  }

  // 6. SKLEP MILITARIA
  {
    const r = MILITARIA_RECT;
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    drawRoundedRect(ctx, r.x + 6, r.y + 6, r.w, r.h, 10);
    ctx.fill();

    ctx.fillStyle = '#1c2419';
    drawRoundedRect(ctx, r.x, r.y, r.w, r.h, 10);
    ctx.fill();
    ctx.strokeStyle = '#65a30d';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Camo tactical stripe
    ctx.fillStyle = '#365314';
    ctx.fillRect(r.x + 12, r.y + r.h - 32, r.w - 24, 20);
    ctx.fillStyle = lighting.lampIntensity > 0.2 ? '#fde047' : '#d9f99d';
    ctx.fillRect(r.x + 28, r.y + r.h - 12, r.w - 56, 8);

    // Roof Sign
    ctx.fillStyle = '#3f6212';
    drawRoundedRect(ctx, r.x + 10, r.y + 30, r.w - 20, 56, 8);
    ctx.fill();
    ctx.fillStyle = '#ecfccb';
    ctx.font = '900 13px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('🪖 MILITARIA 24', r.x + r.w / 2, r.y + 54);
    ctx.font = '700 8.5px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = '#bef264';
    ctx.fillText('SAMOOBRONA · SPRZĘT', r.x + r.w / 2, r.y + 72);

    ctx.fillStyle = '#a3e635';
    ctx.font = '600 8.5px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('GAZ · KOMINIARKI · NOŻYCE', r.x + r.w / 2, r.y + 150);
  }

  // 7. SALON ZEGARKÓW „CHRONO LUX”
  {
    const r = WATCH_SHOP_RECT;
    ctx.fillStyle = 'rgba(0,0,0,0.32)';
    drawRoundedRect(ctx, r.x + 6, r.y + 6, r.w, r.h, 10);
    ctx.fill();

    ctx.fillStyle = '#09090b';
    drawRoundedRect(ctx, r.x, r.y, r.w, r.h, 10);
    ctx.fill();
    ctx.strokeStyle = '#eab308';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Luxury glass vitrine & gold entrance
    ctx.fillStyle = '#18181b';
    ctx.fillRect(r.x + 12, r.y + r.h - 32, r.w - 24, 20);
    ctx.fillStyle = lighting.lampIntensity > 0.2 ? '#fef08a' : '#fde68a';
    ctx.fillRect(r.x + 28, r.y + r.h - 12, r.w - 56, 8);

    // Roof Sign
    ctx.fillStyle = '#ca8a04';
    drawRoundedRect(ctx, r.x + 10, r.y + 24, r.w - 20, 56, 8);
    ctx.fill();
    ctx.fillStyle = '#09090b';
    ctx.font = '900 13px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('⌚ ZEGARKI', r.x + r.w / 2, r.y + 47);
    ctx.font = '800 9px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = '#fefce8';
    ctx.fillText('CHRONO LUX', r.x + r.w / 2, r.y + 66);

    // Illuminated Velvet Watch Display Pillow Tray (steel -> gold -> diamond)
    ctx.fillStyle = '#1e293b';
    drawRoundedRect(ctx, r.x + 14, r.y + 98, r.w - 28, 52, 6);
    ctx.fill();
    const watchDials = [
      { rim: '#94a3b8', dial: '#0f172a', diamonds: false },
      { rim: '#eab308', dial: '#065f46', diamonds: false },
      { rim: '#f59e0b', dial: '#18181b', diamonds: false },
      { rim: '#fde047', dial: '#1e1b4b', diamonds: true },
    ];
    watchDials.forEach((wd, idx) => {
      const cx = r.x + 31 + idx * 32;
      const cy = r.y + 124;
      ctx.fillStyle = wd.rim;
      ctx.beginPath();
      ctx.arc(cx, cy, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = wd.dial;
      ctx.beginPath();
      ctx.arc(cx, cy, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx, cy - 4.5);
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + 3.5, cy + 1.5);
      ctx.stroke();
      if (wd.diamonds) {
        ctx.fillStyle = '#e0f2fe';
        for (let a = 0; a < 6; a++) {
          const rad = (a * Math.PI) / 3;
          ctx.beginPath();
          ctx.arc(cx + Math.cos(rad) * 8.6, cy + Math.sin(rad) * 8.6, 1.3, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    });

    ctx.fillStyle = '#fde047';
    ctx.font = '700 8px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('TANIE · ZŁOTO · DIAMENTY', r.x + r.w / 2, r.y + 176);
  }

  // 8. PRESTIŻOWY BUTIK „ATELIER PRESTIGE” (DROGIE UBRANIA HAUTE COUTURE)
  {
    const r = LUXURY_CLOTHING_RECT;
    ctx.fillStyle = 'rgba(0,0,0,0.34)';
    drawRoundedRect(ctx, r.x + 6, r.y + 6, r.w, r.h, 10);
    ctx.fill();

    ctx.fillStyle = '#1a0b12';
    drawRoundedRect(ctx, r.x, r.y, r.w, r.h, 10);
    ctx.fill();
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 3;
    ctx.stroke();

    // VIP Red/Gold carpet & glass doors
    ctx.fillStyle = '#4c0519';
    ctx.fillRect(r.x + 12, r.y + r.h - 32, r.w - 24, 20);
    ctx.fillStyle = lighting.lampIntensity > 0.2 ? '#fde68a' : '#fef3c7';
    ctx.fillRect(r.x + 28, r.y + r.h - 12, r.w - 56, 8);

    // Roof Sign
    ctx.fillStyle = '#7f1d1d';
    drawRoundedRect(ctx, r.x + 10, r.y + 24, r.w - 20, 56, 8);
    ctx.fill();
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = '#fef3c7';
    ctx.font = '900 12px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('👑 PRESTIŻ LUX', r.x + r.w / 2, r.y + 47);
    ctx.font = '800 8.5px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = '#fde047';
    ctx.fillText('ATELIER PRESTIGE', r.x + r.w / 2, r.y + 66);

    // Haute Couture Garment Rack Display
    ctx.fillStyle = '#2e1020';
    drawRoundedRect(ctx, r.x + 14, r.y + 98, r.w - 28, 52, 6);
    ctx.fill();
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(r.x + 22, r.y + 124);
    ctx.lineTo(r.x + r.w - 22, r.y + 124);
    ctx.stroke();

    const coutureColors = ['#f5f5dc', '#7f1d1d', '#312e81', '#09090b', '#b45309'];
    coutureColors.forEach((hex, idx) => {
      ctx.fillStyle = hex;
      drawRoundedRect(ctx, r.x + 24 + idx * 23, r.y + 111, 16, 26, 4);
      ctx.fill();
      ctx.strokeStyle = '#fde68a';
      ctx.lineWidth = 0.9;
      ctx.stroke();
    });

    ctx.fillStyle = '#fde68a';
    ctx.font = '700 8px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('HAUTE COUTURE · VIP', r.x + r.w / 2, r.y + 176);
  }

  // 9. KLUB NOCNY „MIRAGE & ONYX VIP” (SOUTH BOULEVARD)
  {
    const r = NIGHTCLUB_BUILDING_RECT;
    // VIP parking apron in front of nightclub
    ctx.fillStyle = '#1e1b4b';
    ctx.fillRect(r.x + 4, 636 + MC_DY, r.w - 8, 74);

    // Velvet red carpet to front door
    ctx.fillStyle = '#9f1239';
    ctx.fillRect(r.x + r.w / 2 - 22, 636 + MC_DY, 44, 74);
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(r.x + r.w / 2 - 22, 636 + MC_DY, 44, 74);

    ctx.fillStyle = 'rgba(0,0,0,0.36)';
    drawRoundedRect(ctx, r.x + 6, r.y + 6, r.w, r.h, 12);
    ctx.fill();

    ctx.fillStyle = '#0f0720';
    drawRoundedRect(ctx, r.x, r.y, r.w, r.h, 12);
    ctx.fill();
    ctx.strokeStyle = '#ec4899';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Neon club entrance at top of south building (y = 710)
    ctx.fillStyle = '#831843';
    ctx.fillRect(r.x + 26, r.y + 4, r.w - 52, 16);
    ctx.fillStyle = '#f472b6';
    ctx.fillRect(r.x + 40, r.y, r.w - 80, 6);

    // Dancefloor & laser grid inside
    ctx.fillStyle = '#1e1035';
    drawRoundedRect(ctx, r.x + 14, r.y + 28, r.w - 28, 104, 8);
    ctx.fill();
    const clubColors = ['#ec4899', '#a855f7', '#38bdf8', '#eab308'];
    for (let gx = 0; gx < 4; gx++) {
      for (let gy = 0; gy < 2; gy++) {
        ctx.fillStyle = clubColors[(gx + gy) % clubColors.length];
        ctx.globalAlpha = 0.38;
        drawRoundedRect(ctx, r.x + 22 + gx * 33, r.y + 36 + gy * 44, 28, 38, 4);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;

    // Sign banner
    ctx.fillStyle = '#500724';
    drawRoundedRect(ctx, r.x + 10, r.y + 144, r.w - 20, 64, 8);
    ctx.fill();
    ctx.strokeStyle = '#f472b6';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = '#fdf2f8';
    ctx.font = '900 13px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('💃 KLUB NOCNY', r.x + r.w / 2, r.y + 168);
    ctx.fillStyle = '#f472b6';
    ctx.font = '800 9px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('PULS · ONYX · MIRAGE 100K', r.x + r.w / 2, r.y + 186);
    ctx.fillStyle = '#fde047';
    ctx.font = '700 8px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('LOŻE VIP & SZAMPANY', r.x + r.w / 2, r.y + 201);
  }

  // 10. NAJDROŻSZY HOTEL 7★ „IMPERIAL SOVEREIGN PALACE” (DO 250K / NOC)
  {
    const r = LUXURY_HOTEL_BUILDING_RECT;
    // VIP parking & golden driveway apron
    ctx.fillStyle = '#1c1917';
    ctx.fillRect(r.x + 4, 636 + MC_DY, r.w - 8, 74);

    // Royal carpet runner
    ctx.fillStyle = '#78350f';
    ctx.fillRect(r.x + r.w / 2 - 24, 636 + MC_DY, 48, 74);
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 1.8;
    ctx.strokeRect(r.x + r.w / 2 - 24, 636 + MC_DY, 48, 74);

    ctx.fillStyle = 'rgba(0,0,0,0.38)';
    drawRoundedRect(ctx, r.x + 6, r.y + 6, r.w, r.h, 12);
    ctx.fill();

    ctx.fillStyle = '#0c0a09';
    drawRoundedRect(ctx, r.x, r.y, r.w, r.h, 12);
    ctx.fill();
    ctx.strokeStyle = '#eab308';
    ctx.lineWidth = 3.2;
    ctx.stroke();

    // Golden revolving doors at top entrance (y = 710)
    ctx.fillStyle = '#b45309';
    ctx.fillRect(r.x + 26, r.y + 4, r.w - 52, 16);
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(r.x + 38, r.y, r.w - 76, 6);

    // Rooftop infinity pool & Helipad on the 7-star Hotel roof
    ctx.fillStyle = '#0284c7';
    drawRoundedRect(ctx, r.x + 16, r.y + 28, r.w - 32, 52, 8);
    ctx.fill();
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Hotel Helipad circle
    ctx.fillStyle = '#18181b';
    ctx.beginPath();
    ctx.arc(r.x + r.w / 2, r.y + 110, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#fde047';
    ctx.font = '900 13px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('H', r.x + r.w / 2, r.y + 115);

    // Sign banner
    ctx.fillStyle = '#422006';
    drawRoundedRect(ctx, r.x + 10, r.y + 144, r.w - 20, 68, 8);
    ctx.fill();
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = '#fef08a';
    ctx.font = '900 12.5px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('🏨 HOTEL 7★ VIP', r.x + r.w / 2, r.y + 167);
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 9px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('IMPERIAL SOVEREIGN', r.x + r.w / 2, r.y + 185);
    ctx.fillStyle = '#fbbf24';
    ctx.font = '800 8.5px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('100 000 – 250 000 ZŁ / NOC', r.x + r.w / 2, r.y + 201);
  }

  // 11. ODDZIAŁ mBANK & BANKOMAT 24/7
  {
    const r = ATM_BANK_RECT;
    ctx.fillStyle = 'rgba(0,0,0,0.32)';
    drawRoundedRect(ctx, r.x + 6, r.y + 6, r.w, r.h, 10);
    ctx.fill();
    ctx.fillStyle = '#0c192c';
    drawRoundedRect(ctx, r.x, r.y, r.w, r.h, 10);
    ctx.fill();
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.fillStyle = '#0284c7';
    drawRoundedRect(ctx, r.x + 12, r.y + 22, r.w - 24, 54, 8);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 13px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('🏧 mBANK 24/7', r.x + r.w / 2, r.y + 46);
    ctx.fillStyle = '#bae6fd';
    ctx.font = '700 8.5px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('ODDZIAŁ & WPŁATOMAT', r.x + r.w / 2, r.y + 64);

    // Glowing terminal screen on front wall
    ctx.fillStyle = '#0ea5e9';
    drawRoundedRect(ctx, r.x + 34, r.y + 108, r.w - 68, 52, 6);
    ctx.fill();
    ctx.fillStyle = '#e0f2fe';
    ctx.font = '800 10px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('CASH / KARTA 0%', r.x + r.w / 2, r.y + 138);
  }

  // 12. PARK MIEJSKI & FONTANNA CENTRALNA
  {
    const r = CITY_PARK_RECT;
    ctx.fillStyle = '#245328';
    drawRoundedRect(ctx, r.x, r.y, r.w, r.h, 16);
    ctx.fill();
    ctx.strokeStyle = '#4ade80';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Stone park paths (cross layout)
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(r.x + r.w / 2 - 22, r.y + 10, 44, r.h - 20);
    ctx.fillRect(r.x + 16, r.y + r.h / 2 - 18, r.w - 32, 36);

    // Central marble fountain
    const fx = r.x + r.w / 2;
    const fy = r.y + r.h / 2;
    ctx.fillStyle = '#cbd5e1';
    ctx.beginPath();
    ctx.arc(fx, fy, 52, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0ea5e9';
    ctx.beginPath();
    ctx.arc(fx, fy, 42, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#bae6fd';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(fx, fy, 24, 0, Math.PI * 2);
    ctx.stroke();

    // Park benches
    ctx.fillStyle = '#78350f';
    for (const [bx, by] of [
      [fx - 95, fy - 56],
      [fx + 55, fy - 56],
      [fx - 95, fy + 44],
      [fx + 55, fy + 44],
    ]) {
      drawRoundedRect(ctx, bx, by, 40, 12, 3);
      ctx.fill();
    }

    ctx.fillStyle = '#ecfccb';
    ctx.font = '900 13px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('🌳 PARK MIEJSKI & FONTANNA', fx, r.y + 28);
  }

  // 13. APARTAMENTOWIEC VIP „SKYLINE TOWER”
  {
    const r = SKYLINE_TOWER_RECT;
    ctx.fillStyle = 'rgba(0,0,0,0.38)';
    drawRoundedRect(ctx, r.x + 8, r.y + 8, r.w, r.h, 14);
    ctx.fill();
    ctx.fillStyle = '#090d16';
    drawRoundedRect(ctx, r.x, r.y, r.w, r.h, 14);
    ctx.fill();
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Rooftop infinity pool & helipad
    ctx.fillStyle = '#0284c7';
    drawRoundedRect(ctx, r.x + 24, r.y + 22, 145, 76, 8);
    ctx.fill();
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.arc(r.x + r.w - 95, r.y + 62, 32, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#fde047';
    ctx.font = '900 15px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('H', r.x + r.w - 95, r.y + 67);

    ctx.fillStyle = '#0f172a';
    drawRoundedRect(ctx, r.x + 20, r.y + 124, r.w - 40, 88, 10);
    ctx.fill();
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = '#f8fafc';
    ctx.font = '900 16px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('🏙️ SKYLINE TOWER VIP', r.x + r.w / 2, r.y + 158);
    ctx.fillStyle = '#7dd3fc';
    ctx.font = '700 10px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('PENTHOUSE · APARTAMENTY · TARAS 360°', r.x + r.w / 2, r.y + 182);
  }

  // 13b. NARODOWY BANK POLSKI (NBP) — WPŁATY BEZ LIMITU
  {
    const r = NBP_BANK_RECT;
    // Drop shadow
    ctx.fillStyle = 'rgba(0,0,0,0.34)';
    drawRoundedRect(ctx, r.x + 8, r.y + 8, r.w, r.h, 10);
    ctx.fill();

    // Neoclassical limestone & granite base
    ctx.fillStyle = '#e7e5e4';
    drawRoundedRect(ctx, r.x, r.y, r.w, r.h, 10);
    ctx.fill();
    ctx.strokeStyle = '#ca8a04';
    ctx.lineWidth = 3.2;
    ctx.stroke();

    // Deep navy institutional roof slab
    ctx.fillStyle = '#172554';
    drawRoundedRect(ctx, r.x + 12, r.y + 12, r.w - 24, r.h - 56, 7);
    ctx.fill();
    ctx.strokeStyle = '#eab308';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Polish flag accent bar at top of roof
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(r.x + 22, r.y + 20, r.w - 44, 5);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(r.x + 22, r.y + 25, r.w - 44, 5);

    // Golden NBP central vault dome / crest
    const cx = r.x + r.w / 2;
    const cy = r.y + 72;
    ctx.fillStyle = '#1e3a8a';
    ctx.beginPath();
    ctx.arc(cx, cy, 32, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 2.8;
    ctx.stroke();

    ctx.fillStyle = '#fef08a';
    ctx.font = '900 18px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('NBP', cx, cy + 6);

    // Main title plaque on roof
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 11.5px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('🏛️ NARODOWY BANK POLSKI', cx, r.y + 126);
    ctx.fillStyle = '#fde047';
    ctx.font = '800 9.5px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('WPŁATY BEZ LIMITU · 0% PROWIZJI', cx, r.y + 144);
    ctx.fillStyle = '#93c5fd';
    ctx.font = '700 8.5px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('KASA CENTRALNA 24/7', cx, r.y + 160);

    // 6 Neoclassical marble portico columns along the front (south) entrance
    const colCount = 6;
    const colStartX = r.x + 24;
    const colStep = (r.w - 48) / (colCount - 1);
    for (let i = 0; i < colCount; i++) {
      const colX = colStartX + i * colStep;
      ctx.fillStyle = '#fafaf9';
      ctx.beginPath();
      ctx.arc(colX, r.y + r.h - 22, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#a8a29e';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    // Golden entrance carpet & banner
    ctx.fillStyle = '#b45309';
    drawRoundedRect(ctx, cx - 54, r.y + r.h - 14, 108, 12, 3);
    ctx.fill();
    ctx.fillStyle = '#fef9c3';
    ctx.font = '900 8.5px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('WEJŚCIE · NBP', cx, r.y + r.h - 5);
  }

  // 14. KASYNO ROYAL 18+
  {
    const r = CASINO_ROYAL_RECT;
    ctx.fillStyle = '#2e0814';
    ctx.fillRect(r.x + 4, 636 + MC_DY, r.w - 8, 74);
    ctx.fillStyle = 'rgba(0,0,0,0.38)';
    drawRoundedRect(ctx, r.x + 6, r.y + 6, r.w, r.h, 12);
    ctx.fill();
    ctx.fillStyle = '#1f060d';
    drawRoundedRect(ctx, r.x, r.y, r.w, r.h, 12);
    ctx.fill();
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 3.2;
    ctx.stroke();

    // Roulette wheel emblem on roof
    const cx = r.x + r.w / 2;
    const cy = r.y + 82;
    ctx.fillStyle = '#7f1d1d';
    ctx.beginPath();
    ctx.arc(cx, cy, 42, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = '#fde047';
    ctx.font = '900 22px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('🎰', cx, cy + 8);

    ctx.fillStyle = '#450a0a';
    drawRoundedRect(ctx, r.x + 14, r.y + 144, r.w - 28, 76, 8);
    ctx.fill();
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = '#fef08a';
    ctx.font = '900 14px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('🎰 KASYNO ROYAL 18+', cx, r.y + 172);
    ctx.fillStyle = '#fca5a5';
    ctx.font = '700 9px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('RULETKA · BLACKJACK · SLOTS VIP', cx, r.y + 194);
  }

  // 15. PORT PRZEMYSŁOWY & PUNKT DZIUPLI
  {
    const r = CHOP_SHOP_DOCK_RECT;
    ctx.fillStyle = 'rgba(0,0,0,0.36)';
    drawRoundedRect(ctx, r.x + 6, r.y + 6, r.w, r.h, 10);
    ctx.fill();
    ctx.fillStyle = '#1e293b';
    drawRoundedRect(ctx, r.x, r.y, r.w, r.h, 10);
    ctx.fill();
    ctx.strokeStyle = '#f97316';
    ctx.lineWidth = 2.8;
    ctx.stroke();

    // Shipping containers on dock
    const contColors = ['#dc2626', '#0284c7', '#d97706'];
    contColors.forEach((col, idx) => {
      ctx.fillStyle = col;
      drawRoundedRect(ctx, r.x + 20 + idx * 78, r.y + 26, 68, 92, 4);
      ctx.fill();
    });

    ctx.fillStyle = '#0f172a';
    drawRoundedRect(ctx, r.x + 14, r.y + 142, r.w - 28, 78, 8);
    ctx.fill();
    ctx.fillStyle = '#fdba74';
    ctx.font = '900 13px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('⚓ PORT & PUNKT DZIUPLI', r.x + r.w / 2, r.y + 172);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '700 9px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('KONTENERY · SKUP · PRZEŁADUNEK', r.x + r.w / 2, r.y + 194);
  }

  // 16. BULWAR NADMORSKI & MARINA JACHTOWA
  {
    const r = MARINA_PROMENADE_RECT;
    // Deep blue water basin
    ctx.fillStyle = '#0369a1';
    drawRoundedRect(ctx, r.x, r.y, r.w, r.h, 14);
    ctx.fill();
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Wooden yacht piers
    ctx.fillStyle = '#78350f';
    ctx.fillRect(r.x + 18, r.y + 12, r.w - 36, 36);
    for (const px of [r.x + 140, r.x + 370, r.x + 600]) {
      ctx.fillRect(px - 16, r.y + 48, 32, 185);
      // Moored luxury yachts
      ctx.fillStyle = '#f8fafc';
      drawRoundedRect(ctx, px + 26, r.y + 76, 46, 118, 18);
      ctx.fill();
      ctx.fillStyle = '#0ea5e9';
      drawRoundedRect(ctx, px + 34, r.y + 104, 30, 52, 8);
      ctx.fill();
      ctx.fillStyle = '#78350f';
    }

    ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
    drawRoundedRect(ctx, r.x + r.w / 2 - 170, r.y + r.h - 46, 340, 34, 8);
    ctx.fill();
    ctx.fillStyle = '#e0f2fe';
    ctx.font = '900 13px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('🛥️ BULWAR NADMORSKI & MARINA JACHTOWA', r.x + r.w / 2, r.y + r.h - 24);
  }

  // 17. KAWIARNIA „CAFE BULWAR” (SOUTH BOULEVARD)
  {
    const r = CAFE_BULWAR_RECT;
    ctx.fillStyle = 'rgba(0,0,0,0.32)';
    drawRoundedRect(ctx, r.x + 6, r.y + 6, r.w, r.h, 12);
    ctx.fill();
    ctx.fillStyle = '#27170e';
    drawRoundedRect(ctx, r.x, r.y, r.w, r.h, 12);
    ctx.fill();
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Outdoor patio tables with parasols
    for (const tx of [r.x + 70, r.x + 190, r.x + 310]) {
      ctx.fillStyle = '#fef3c7';
      ctx.beginPath();
      ctx.arc(tx, r.y + 46, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#d97706';
      ctx.beginPath();
      ctx.arc(tx, r.y + 46, 10, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = '#451a03';
    drawRoundedRect(ctx, r.x + 24, r.y + 96, r.w - 48, 86, 8);
    ctx.fill();
    ctx.fillStyle = '#fef3c7';
    ctx.font = '900 16px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('☕ KAWIARNIA „CAFE BULWAR”', r.x + r.w / 2, r.y + 132);
    ctx.fillStyle = '#fcd34d';
    ctx.font = '700 10px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('SPOTKANIA ZE ZNAJOMYMI · TARAS WIDOKOWY', r.x + r.w / 2, r.y + 156);
  }

  // Steel Bike Racks along North Sidewalk
  for (const rack of PARKED_BIKE_RACKS) {
    ctx.fillStyle = '#475569';
    drawRoundedRect(ctx, rack.x - 16, rack.y - 10, 32, 6, 2);
    ctx.fill();
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1.6;
    for (const rx of [-10, 0, 10]) {
      ctx.beginPath();
      ctx.moveTo(rack.x + rx, rack.y - 10);
      ctx.lineTo(rack.x + rx, rack.y + 8);
      ctx.stroke();
    }
  }
}

function drawDealershipBuilding(
  ctx: CanvasRenderingContext2D,
  dealer: LiveDealershipSpec,
  lighting: DayNightLighting,
  isNearby: boolean
) {
  const { rect } = dealer;

  // Customer parking apron between south sidewalk (y=636) and dealership front (y=710)
  ctx.fillStyle = '#334155';
  ctx.fillRect(rect.x + 6, 636 + MC_DY, rect.w - 12, 74);
  ctx.strokeStyle = 'rgba(248,250,252,0.55)';
  ctx.lineWidth = 1.5;
  for (let i = 0; i <= 3; i++) {
    const sx = rect.x + 24 + i * 74;
    ctx.beginPath();
    ctx.moveTo(sx, 642 + MC_DY);
    ctx.lineTo(sx, 702 + MC_DY);
    ctx.stroke();
  }

  // Building shadow
  ctx.fillStyle = 'rgba(0,0,0,0.34)';
  drawRoundedRect(ctx, rect.x + 7, rect.y + 7, rect.w, rect.h, 12);
  ctx.fill();

  // Main modern showroom shell
  ctx.fillStyle = dealer.roofHex;
  drawRoundedRect(ctx, rect.x, rect.y, rect.w, rect.h, 12);
  ctx.fill();

  // Highlight ring when player is near entrance
  ctx.strokeStyle = isNearby ? '#34d399' : dealer.accentHex;
  ctx.lineWidth = isNearby ? 4 : 2.5;
  ctx.stroke();

  // Interior glass showroom floor (front half so display cars are visible through glass roof/facade!)
  ctx.fillStyle = lighting.lampIntensity > 0.2 ? '#334155' : '#475569';
  drawRoundedRect(ctx, rect.x + 14, rect.y + 14, rect.w - 28, 118, 6);
  ctx.fill();

  // Showroom spotlight floor discs + 3 display cars inside
  const carXs = [rect.x + 74, rect.x + rect.w / 2, rect.x + rect.w - 74];
  carXs.forEach((cx, idx) => {
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.beginPath();
    ctx.arc(cx, rect.y + 72, 34, 0, Math.PI * 2);
    ctx.fill();

    drawTopDownCar(ctx, {
      x: cx,
      y: rect.y + 72,
      length: 66,
      width: 32,
      angle: -Math.PI / 2 + (idx === 0 ? 0.2 : idx === 2 ? -0.2 : 0),
      paintHex: dealer.displayCarColors[idx],
      carClass: dealer.brand === 'Porsche' ? 'sport' : 'sedan',
      headlightsOn: true,
      braking: false,
    });
  });

  // Glass storefront sheen across top edge
  ctx.fillStyle = 'rgba(186, 230, 253, 0.22)';
  ctx.fillRect(rect.x + 14, rect.y + 8, rect.w - 28, 12);

  // Rear brand roof fascia + emblem + signage
  ctx.fillStyle = dealer.facadeHex;
  drawRoundedRect(ctx, rect.x + 14, rect.y + 144, rect.w - 28, 92, 8);
  ctx.fill();

  drawBrandEmblem(ctx, dealer.brand, rect.x + rect.w / 2, rect.y + 174);

  ctx.fillStyle = dealer.textHex;
  ctx.font = '800 15px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(dealer.title.toUpperCase(), rect.x + rect.w / 2, rect.y + 218);

  // Automatic glass entrance mat
  ctx.fillStyle = dealer.accentHex;
  drawRoundedRect(ctx, dealer.entrance.x - 28, rect.y - 4, 56, 10, 3);
  ctx.fill();

  // Customer & Staff WC Toilet inside every car dealership showroom
  drawTopDownWcRoom(
    ctx,
    { x: rect.x + rect.w - 58, y: rect.y + 18, w: 40, h: 36 },
    'north',
    false,
    0
  );
}

function drawCivicAndRestaurantBuildings(
  ctx: CanvasRenderingContext2D,
  lighting: DayNightLighting,
  nowSec: number
) {
  // 1. SZPITAL MIEJSKI & SOR 24/7
  {
    const r = HOSPITAL_RECT;
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.fillRect(r.x + 8, r.y + 8, r.w, r.h);

    ctx.fillStyle = '#f8fafc';
    drawRoundedRect(ctx, r.x, r.y, r.w, r.h, 10);
    ctx.fill();
    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Inner clinic roof & glass skylight
    ctx.fillStyle = '#e2e8f0';
    drawRoundedRect(ctx, r.x + 14, r.y + 14, r.w - 28, r.h - 54, 6);
    ctx.fill();

    // Large Medical Red Cross on Roof
    const cx = r.x + r.w * 0.34;
    const cy = r.y + r.h * 0.44;
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(cx - 12, cy - 34, 24, 68);
    ctx.fillRect(cx - 34, cy - 12, 68, 24);

    // Rooftop Helipad for Medical Helicopter (LPR)
    const hx = r.x + r.w * 0.74;
    const hy = r.y + r.h * 0.44;
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.arc(hx, hy, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.fillStyle = '#fef08a';
    ctx.font = '900 22px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('H', hx, hy + 1);
    ctx.textBaseline = 'alphabetic';

    // Pulsing emergency SOR beacon
    const pulse = 0.55 + Math.sin(nowSec * 6) * 0.45;
    ctx.fillStyle = `rgba(239, 68, 68, ${pulse})`;
    ctx.beginPath();
    ctx.arc(r.x + 28, r.y + r.h - 18, 7, 0, Math.PI * 2);
    ctx.fill();

    // Front SOR canopy & sign
    ctx.fillStyle = '#b91c1c';
    drawRoundedRect(ctx, r.x + 48, r.y + r.h - 32, r.w - 96, 26, 5);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 12.5px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('🏥 SZPITAL MIEJSKI · SOR 24/7', r.x + r.w / 2, r.y + r.h - 15);
  }

  // 2. KOMENDA MIEJSKA POLICJI
  {
    const r = POLICE_STATION_RECT;
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.fillRect(r.x + 8, r.y + 8, r.w, r.h);

    ctx.fillStyle = '#1e293b';
    drawRoundedRect(ctx, r.x, r.y, r.w, r.h, 8);
    ctx.fill();
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Blue-silver police roof stripe
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(r.x + 14, r.y + 14, r.w - 28, r.h - 56);
    ctx.fillStyle = '#0284c7';
    ctx.fillRect(r.x + 14, r.y + 86, r.w - 28, 16);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(r.x + 14, r.y + 102, r.w - 28, 4);

    // Police star emblem on roof
    ctx.fillStyle = '#e0f2fe';
    ctx.font = '900 22px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('★ POLICJA ★', r.x + r.w / 2, r.y + 68);

    // Flashing blue/red roof beacons
    const isBlue = Math.floor(nowSec * 5) % 2 === 0;
    ctx.fillStyle = isBlue ? '#38bdf8' : '#ef4444';
    ctx.beginPath();
    ctx.arc(r.x + 36, r.y + r.h - 22, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = isBlue ? '#ef4444' : '#38bdf8';
    ctx.beginPath();
    ctx.arc(r.x + r.w - 36, r.y + r.h - 22, 7, 0, Math.PI * 2);
    ctx.fill();

    // Sign
    ctx.fillStyle = '#0369a1';
    drawRoundedRect(ctx, r.x + 56, r.y + r.h - 32, r.w - 112, 26, 5);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 12px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('🚔 KOMENDA MIEJSKA POLICJI', r.x + r.w / 2, r.y + r.h - 15);
  }

  // 3. PIZZERIA "BELLA NAPOLI"
  {
    const r = RESTAURANT_PIZZERIA_RECT;
    ctx.fillStyle = 'rgba(0,0,0,0.26)';
    ctx.fillRect(r.x + 6, r.y + 6, r.w, r.h);

    ctx.fillStyle = '#9a3412';
    drawRoundedRect(ctx, r.x, r.y, r.w, r.h, 8);
    ctx.fill();
    // Terracotta roof panels
    ctx.fillStyle = '#c2410c';
    ctx.fillRect(r.x + 12, r.y + 38, r.w - 24, r.h - 52);
    // Italian flag striped awning along north front
    const stripeW = r.w / 6;
    const colors = ['#16a34a', '#ffffff', '#dc2626', '#16a34a', '#ffffff', '#dc2626'];
    colors.forEach((c, i) => {
      ctx.fillStyle = c;
      ctx.fillRect(r.x + i * stripeW, r.y, stripeW, 18);
    });
    // Outdoor patio tables
    for (const tx of [r.x + 48, r.x + 134, r.x + 220]) {
      ctx.fillStyle = '#fef3c7';
      ctx.beginPath();
      ctx.arc(tx, r.y + 26, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#dc2626';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    ctx.fillStyle = '#fef08a';
    ctx.font = '900 13px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('🍕 PIZZERIA', r.x + r.w / 2, r.y + 116);
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 14px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('BELLA NAPOLI', r.x + r.w / 2, r.y + 138);
  }

  // 4. RESTAURACJA FINE DINING "LA PERLA 5★"
  {
    const r = RESTAURANT_VIP_RECT;
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.fillRect(r.x + 6, r.y + 6, r.w, r.h);

    ctx.fillStyle = '#0f172a';
    drawRoundedRect(ctx, r.x, r.y, r.w, r.h, 10);
    ctx.fill();
    ctx.strokeStyle = '#eab308';
    ctx.lineWidth = 2.6;
    ctx.stroke();

    // Red VIP entrance carpet
    ctx.fillStyle = '#991b1b';
    ctx.fillRect(r.x + r.w / 2 - 22, r.y - 6, 44, 34);

    // Warm candlelight terrace lights
    const glow = lighting.lampIntensity > 0.15 ? 0.95 : 0.6;
    for (const cx of [r.x + 44, r.x + 102, r.x + r.w - 102, r.x + r.w - 44]) {
      ctx.fillStyle = `rgba(253, 224, 71, ${glow})`;
      ctx.beginPath();
      ctx.arc(cx, r.y + 34, 8, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = '#fde047';
    ctx.font = '900 15px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('🍽️ LA PERLA 5★', r.x + r.w / 2, r.y + 122);
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '700 11px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('FINE DINING & WINE', r.x + r.w / 2, r.y + 144);
  }

  // 5. BISTRO "SMAK OSIEDLA" (Bulwar Południowy)
  {
    const r = RESTAURANT_BISTRO_RECT;
    ctx.fillStyle = 'rgba(0,0,0,0.24)';
    ctx.fillRect(r.x + 6, r.y + 6, r.w, r.h);

    ctx.fillStyle = '#78350f';
    drawRoundedRect(ctx, r.x, r.y, r.w, r.h, 8);
    ctx.fill();
    ctx.fillStyle = '#b45309';
    ctx.fillRect(r.x + 10, r.y + 24, r.w - 20, r.h - 36);
    ctx.fillStyle = '#fef3c7';
    ctx.fillRect(r.x, r.y, r.w, 16);

    ctx.fillStyle = '#fef3c7';
    ctx.font = '900 13px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('🍲 BISTRO SMAK OSIEDLA', r.x + r.w / 2, r.y + 108);
    ctx.fillStyle = '#fde68a';
    ctx.font = '700 10.5px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('OBIADY DOMOWE · PIEROGI', r.x + r.w / 2, r.y + 128);
  }

  // 6. APTEKA MIEJSKA "ZDROWIE 24H"
  {
    const r = PHARMACY_RECT;
    ctx.fillStyle = 'rgba(0,0,0,0.26)';
    ctx.fillRect(r.x + 7, r.y + 7, r.w, r.h);

    ctx.fillStyle = '#f8fafc';
    drawRoundedRect(ctx, r.x, r.y, r.w, r.h, 8);
    ctx.fill();
    ctx.strokeStyle = '#10b981';
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.fillStyle = '#ecfdf5';
    drawRoundedRect(ctx, r.x + 12, r.y + 14, r.w - 24, r.h - 56, 6);
    ctx.fill();

    // Glowing emerald pharmacy cross on roof
    const glow = 0.72 + Math.sin(nowSec * 3.5) * 0.25;
    const cx = r.x + r.w / 2;
    const cy = r.y + r.h * 0.43;
    ctx.fillStyle = `rgba(16, 185, 129, ${glow})`;
    ctx.fillRect(cx - 10, cy - 30, 20, 60);
    ctx.fillRect(cx - 30, cy - 10, 60, 20);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(cx - 4, cy - 18, 8, 36);
    ctx.fillRect(cx - 18, cy - 4, 36, 8);

    // Front signage canopy
    ctx.fillStyle = '#047857';
    drawRoundedRect(ctx, r.x + 14, r.y + r.h - 32, r.w - 28, 26, 5);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 11px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('💊 APTEKA 24H', r.x + r.w / 2, r.y + r.h - 15);
  }

  // 7. PRZYCHODNIA MIEJSKA & PSYCHIATRIA
  {
    const r = CLINIC_RECT;
    ctx.fillStyle = 'rgba(0,0,0,0.26)';
    ctx.fillRect(r.x + 7, r.y + 7, r.w, r.h);

    ctx.fillStyle = '#f8fafc';
    drawRoundedRect(ctx, r.x, r.y, r.w, r.h, 9);
    ctx.fill();
    ctx.strokeStyle = '#0d9488';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Skylight panels
    ctx.fillStyle = '#e0f2fe';
    drawRoundedRect(ctx, r.x + 16, r.y + 42, r.w - 32, r.h - 60, 6);
    ctx.fill();

    // Medical emblem + 3 office roof skylights
    ctx.fillStyle = '#0f766e';
    ctx.fillRect(r.x + r.w / 2 - 7, r.y + 78, 14, 38);
    ctx.fillRect(r.x + r.w / 2 - 19, r.y + 90, 38, 14);
    ctx.fillStyle = '#14b8a6';
    for (let i = 0; i < 3; i++) {
      ctx.fillRect(r.x + 28 + i * 68, r.y + r.h - 46, 48, 14);
    }

    // North facade canopy facing Bulwar Południowy
    ctx.fillStyle = '#0f766e';
    drawRoundedRect(ctx, r.x + 16, r.y + 6, r.w - 32, 26, 5);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 10.5px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('🩺 PRZYCHODNIA & PSYCHIATRIA', r.x + r.w / 2, r.y + 23);
  }

  // 8. MOPS — MIEJSKI OŚRODEK POMOCY SPOŁECZNEJ
  {
    const r = MOPS_RECT;
    ctx.fillStyle = 'rgba(0,0,0,0.26)';
    ctx.fillRect(r.x + 7, r.y + 7, r.w, r.h);

    ctx.fillStyle = '#334155';
    drawRoundedRect(ctx, r.x, r.y, r.w, r.h, 9);
    ctx.fill();
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.fillStyle = '#475569';
    drawRoundedRect(ctx, r.x + 14, r.y + 42, r.w - 28, r.h - 58, 6);
    ctx.fill();

    // Municipal emblem & amber header
    ctx.fillStyle = '#fef3c7';
    ctx.font = '900 16px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('🏛️ MOPS', r.x + r.w / 2, r.y + 112);
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '700 10px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('POMOC SPOŁECZNA & ŚWIADCZENIA', r.x + r.w / 2, r.y + 132);

    ctx.fillStyle = '#b45309';
    drawRoundedRect(ctx, r.x + 16, r.y + 6, r.w - 32, 26, 5);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 10.5px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('🏛️ MOPS · POMOC SPOŁECZNA', r.x + r.w / 2, r.y + 23);
  }

  // 9. SCHRONISKO DLA DOROSŁYCH "PRZYSTAŃ"
  {
    const r = SHELTER_RECT;
    ctx.fillStyle = 'rgba(0,0,0,0.26)';
    ctx.fillRect(r.x + 7, r.y + 7, r.w, r.h);

    ctx.fillStyle = '#422006';
    drawRoundedRect(ctx, r.x, r.y, r.w, r.h, 9);
    ctx.fill();
    ctx.strokeStyle = '#fb923c';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Pitched warm slate/timber roof panels
    ctx.fillStyle = '#78350f';
    drawRoundedRect(ctx, r.x + 12, r.y + 12, r.w - 24, r.h - 48, 6);
    ctx.fill();
    ctx.fillStyle = '#9a3412';
    ctx.fillRect(r.x + 20, r.y + r.h / 2 - 22, r.w - 40, 4);

    ctx.fillStyle = '#ffedd5';
    ctx.font = '900 13px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('🛏️ SCHRONISKO DLA DOROSŁYCH „PRZYSTAŃ”', r.x + r.w / 2, r.y + 56);
    ctx.fillStyle = '#fdba74';
    ctx.font = '700 10px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('NOCLEG · CIEPŁY POSIŁEK · PRYSZNIC · PRALNIA', r.x + r.w / 2, r.y + 76);

    ctx.fillStyle = '#c2410c';
    drawRoundedRect(ctx, r.x + 42, r.y + r.h - 32, r.w - 84, 24, 5);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 10.5px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('🛏️ SCHRONISKO PRZYSTAŃ · WEJŚCIE', r.x + r.w / 2, r.y + r.h - 16);
  }
}

function drawExpresswaysAndHighway(
  ctx: CanvasRenderingContext2D,
  lighting: DayNightLighting,
  nowSec: number,
  visMinX = -100000,
  visMaxX = 100000,
  visMinY = -100000,
  visMaxY = 100000,
  rainIntensity = 0
): void {
  ensurePolishRoadTexturesLoaded();
  // 1. AUTOSTRADA A2 (6-lane divided motorway: POLAND stretch only)
  {
    const a2RightX = A2_X_RIGHT;
    const w = a2RightX - A2_X_LEFT;
    const h = A2_Y_BOTTOM - A2_Y_TOP;

    // Gravel motorway embankment
    fillPolishSurface(ctx, A2_X_LEFT - 18, A2_Y_TOP - 14, w + 36, h + 28, 'gravel', visMinX, visMaxX, visMinY, visMaxY);

    // Realistic dark Polish motorway asphalt (no cobblestone)
    fillPolishSurface(ctx, A2_X_LEFT, A2_Y_TOP, w, h, 'highway_asphalt', visMinX, visMaxX, visMinY, visMaxY);
    drawPolishRoadWearOverlay(ctx, A2_X_LEFT, A2_Y_TOP, w, h, true, 'light', visMinX, visMaxX, visMinY, visMaxY);

    // Emergency shoulders (outer white solid lines + wide asphalt emergency lane)
    ctx.fillStyle = 'rgba(248, 250, 252, 0.80)';
    ctx.fillRect(A2_X_LEFT, A2_Y_TOP + 10, w, 3.2);
    ctx.fillRect(A2_X_LEFT, A2_Y_BOTTOM - 13.2, w, 3.2);
    // Outer steel W-beam guardrails along Poland A2 embankment
    const visA2X1 = Math.max(A2_X_LEFT + 20, visMinX - 40);
    const visA2X2 = Math.min(a2RightX - 20, visMaxX + 40);
    if (visA2X2 > visA2X1 && A2_Y_TOP <= visMaxY + 30 && A2_Y_BOTTOM >= visMinY - 30) {
      drawPolishGuardrail(ctx, visA2X1, A2_Y_TOP - 5, visA2X2, A2_Y_TOP - 5, true);
      drawPolishGuardrail(ctx, visA2X1, A2_Y_BOTTOM + 5, visA2X2, A2_Y_BOTTOM + 5, true);
    }

    // 6-lane dashed lane separators (3 WB + 3 EB)
    ctx.strokeStyle = 'rgba(248, 250, 252, 0.68)';
    ctx.lineWidth = 2.6;
    ctx.setLineDash([28, 22]);
    for (const ly of [
      (A2_WB_LANES[0] + A2_WB_LANES[1]) / 2,
      (A2_WB_LANES[1] + A2_WB_LANES[2]) / 2,
      (A2_EB_LANES[0] + A2_EB_LANES[1]) / 2,
      (A2_EB_LANES[1] + A2_EB_LANES[2]) / 2,
    ]) {
      ctx.beginPath();
      ctx.moveTo(A2_X_LEFT + 30, ly);
      ctx.lineTo(a2RightX - 30, ly);
      ctx.stroke();
    }
    ctx.setLineDash([]);

    // Central grassy/steel median barrier (with exact openings at all interchanges across 200 km)
    const medianSegments: Array<[number, number]> = [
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
    for (const [x1, x2] of medianSegments) {
      if (x2 <= x1 || x2 < visMinX - 80 || x1 > visMaxX + 80) continue;
      ctx.fillStyle = '#3f5c23';
      ctx.fillRect(x1, A2_Y_TOP + 140, x2 - x1, 40);
      drawPolishGuardrail(ctx, x1, A2_Y_TOP + 147, x2, A2_Y_TOP + 147, true);
      drawPolishGuardrail(ctx, x1, A2_Y_TOP + 173, x2, A2_Y_TOP + 173, true);
    }

    // 1b. WESTERN AUTOSTRADA A2 EXTENSION INTO GERMANY (Berlin & west border)
    {
      const ext = A2_WEST_EXT_RECT;
      const extRight = Math.min(ext.x + ext.w, MAIN_REGION_X_MIN + 10);
      const extW = extRight - ext.x;
      if (extW > 0) {
        ctx.fillStyle = '#57534e';
        ctx.fillRect(ext.x - 18, A2_Y_TOP - 14, extW + 24, ext.h + 28);
        ctx.fillStyle = '#1f2937';
        ctx.fillRect(ext.x, A2_Y_TOP, extW, ext.h);
        ctx.fillStyle = 'rgba(248, 250, 252, 0.72)';
        ctx.fillRect(ext.x, A2_Y_TOP + 10, extW, 3);
        ctx.fillRect(ext.x, A2_Y_BOTTOM - 13, extW, 3);
        ctx.strokeStyle = 'rgba(248, 250, 252, 0.58)';
        ctx.lineWidth = 2.5;
        ctx.setLineDash([28, 22]);
        for (const ly of [
          (A2_WB_LANES[0] + A2_WB_LANES[1]) / 2,
          (A2_WB_LANES[1] + A2_WB_LANES[2]) / 2,
          (A2_EB_LANES[0] + A2_EB_LANES[1]) / 2,
          (A2_EB_LANES[1] + A2_EB_LANES[2]) / 2,
        ]) {
          ctx.beginPath();
          ctx.moveTo(ext.x + 20, ly);
          ctx.lineTo(extRight, ly);
          ctx.stroke();
        }
        ctx.setLineDash([]);
        ctx.fillStyle = '#365314';
        ctx.fillRect(ext.x + 40, A2_Y_TOP + 140, Math.max(0, extW - 80), 40);
        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(ext.x + 40, A2_Y_TOP + 146, Math.max(0, extW - 80), 4);
        ctx.fillRect(ext.x + 40, A2_Y_TOP + 170, Math.max(0, extW - 80), 4);
      }
    }

    // Acoustic Noise Barriers (Ekrany Akustyczne z sylwetkami ptaków) along A2
    const drawAcousticStretch = (
      x1: number,
      yPos: number,
      x2: number,
      vertical = false
    ) => {
      const len = x2 - x1;
      if (len < 60) return;
      if (!vertical) {
        ctx.fillStyle = '#4d7c0f';
        ctx.fillRect(x1, yPos - 4, len, 8);
        ctx.fillStyle = '#94a3b8';
        for (let px = x1 + 24; px < x2 - 12; px += 48) {
          ctx.fillRect(px - 2, yPos - 5, 4, 10);
          // Dark bird silhouette decal on acoustic glass/panel
          if ((Math.floor(px / 48) % 2) === 0) {
            ctx.strokeStyle = '#0f172a';
            ctx.lineWidth = 1.3;
            ctx.beginPath();
            ctx.moveTo(px + 14, yPos - 1);
            ctx.quadraticCurveTo(px + 17, yPos - 4, px + 20, yPos - 1);
            ctx.quadraticCurveTo(px + 23, yPos - 4, px + 26, yPos - 1);
            ctx.stroke();
          }
        }
      } else {
        ctx.fillStyle = '#4d7c0f';
        ctx.fillRect(x1 - 4, yPos, 8, len);
        ctx.fillStyle = '#94a3b8';
        for (let py = yPos + 24; py < yPos + len - 12; py += 48) {
          ctx.fillRect(x1 - 5, py - 2, 10, 4);
          if ((Math.floor(py / 48) % 2) === 0) {
            ctx.strokeStyle = '#0f172a';
            ctx.lineWidth = 1.3;
            ctx.beginPath();
            ctx.moveTo(x1 - 1, py + 14);
            ctx.quadraticCurveTo(x1 - 4, py + 17, x1 - 1, py + 20);
            ctx.quadraticCurveTo(x1 - 4, py + 23, x1 - 1, py + 26);
            ctx.stroke();
          }
        }
      }
    };

    for (const [ax1, ax2] of [
      [140 + MC_DX, 4380 + MC_DX],
      [4600 + MC_DX, 6410 + MC_DX],
      [6790 + MC_DX, 7790 + MC_DX],
      [8010 + MC_DX, 9100 + MC_DX],
      [9680 + MC_DX, 11650 + MC_DX],
      [11860 + MC_DX, 12800 + MC_DX],
      [13200 + MC_DX, 13880 + MC_DX],
      [15020 + MC_DX, 16050 + MC_DX],
      [16270 + MC_DX, 17320 + MC_DX],
      [17900 + MC_DX, 18810 + MC_DX],
      [19060 + MC_DX, 20050 + MC_DX],
      [20270 + MC_DX, 23150 + MC_DX],
      [23370 + MC_DX, 25430 + MC_DX],
    ]) {
      drawAcousticStretch(ax1, A2_Y_TOP - 20, ax2);
      drawAcousticStretch(ax1, A2_Y_BOTTOM + 20, ax2);
    }

    // Blue A2/A1/A4 Motorway Signs with red-framed route badges
    for (const [mx, code, dirText] of [
      [4200, 'A2', 'WĘZEŁ ZACHÓD S11 · DK11'],
      [1400 + MC_DX, 'A2', 'POZNAŃ · ŁÓDŹ · WARSZAWA'],
      [3200 + MC_DX, 'A2', 'WĘZEŁ S5 · CENTRUM'],
      [5600 + MC_DX, 'A1', 'ZJAZD S7 / GÓRY DK47 · ŁÓDŹ'],
      [8600 + MC_DX, 'A2', 'MOP ZACHÓD 500 m →'],
      [11200 + MC_DX, 'A2', 'DK92 · WIEŚ LIPOWA / GRYFÓW'],
      [13000 + MC_DX, 'A1', 'WĘZEŁ CENTRALNY A1 · PÓŁNOC/POŁUDNIE'],
      [16900 + MC_DX, 'A2', 'MOP WSCHÓD 500 m →'],
      [19600 + MC_DX, 'A2', 'NOWE MIASTO · BURSZTYN'],
      [22600 + MC_DX, 'A1', 'PORT · ARTERIA WSCHÓD'],
      [38200, 'A2', 'WĘZEŁ WSCHÓD S17 · DK58'],
      [43200, 'A2', 'GRANICA WSCHODNIA · HEL'],
    ] as const) {
      ctx.save();
      ctx.fillStyle = '#1d4ed8';
      drawRoundedRect(ctx, mx - 138, A2_Y_TOP + 144, 276, 32, 5);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.stroke();
      // Red-framed motorway badge inside blue plate
      ctx.fillStyle = '#dc2626';
      drawRoundedRect(ctx, mx - 130, A2_Y_TOP + 149, 36, 22, 3);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 11px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(code, mx - 112, A2_Y_TOP + 164);
      ctx.font = '800 9.5px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(dirText, mx + 20, A2_Y_TOP + 164);
      ctx.restore();
    }

    // BRAMKI AUTOSTRADOWE A2 (Zachód & Wschód — Toll Plaza Canopies + e-TOLL Pass-Through Lanes)
    for (const [tr, tollLabel] of [
      [A2_TOLL_RECT, '🛣️ BRAMKI A2 ZACHÓD · e-TOLL (OTWARTE)'],
      [A2_TOLL_EAST_RECT, '🛣️ BRAMKI A2 WSCHÓD · e-TOLL (OTWARTE)'],
    ] as const) {
      for (const islandY of [A2_Y_TOP + 4, A2_Y_TOP + 68, A2_Y_TOP + 148, A2_Y_TOP + 240, A2_Y_BOTTOM - 18]) {
        ctx.fillStyle = '#cbd5e1';
        drawRoundedRect(ctx, tr.x + 36, islandY, tr.w - 72, 14, 4);
        ctx.fill();
        ctx.fillStyle = '#f59e0b';
        ctx.fillRect(tr.x + 42, islandY + 4, 16, 6);
      }
      ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
      drawRoundedRect(ctx, tr.x, tr.y, tr.w, tr.h, 8);
      ctx.fill();
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.fillStyle = '#facc15';
      ctx.font = '900 13px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(tollLabel, tr.x + tr.w / 2, tr.y - 10);
    }

    // MOP A2 ZACHÓD & MOP A2 WSCHÓD „BURSZTYNOWY” (ORLEN 24H & ZAJAZD + ZJAZD NA MOP)
    for (const [mop, mopTitle] of [
      [HIGHWAY_MOP_RECT, 'MOP A2 ZACHÓD · ORLEN'],
      [HIGHWAY_MOP_EAST_RECT, 'MOP A2 WSCHÓD · ORLEN'],
    ] as const) {
      // MOP exit deceleration taper & blue MOP signboard
      ctx.fillStyle = '#334155';
      drawRoundedRect(ctx, mop.x - 95, mop.y + 210, mop.w + 190, 50, 8);
      ctx.fill();
      ctx.strokeStyle = 'rgba(248,250,252,0.85)';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([14, 10]);
      ctx.beginPath();
      ctx.moveTo(mop.x - 85, A2_Y_TOP + 10);
      ctx.lineTo(mop.x - 15, mop.y + 215);
      ctx.moveTo(mop.x + mop.w + 15, mop.y + 215);
      ctx.lineTo(mop.x + mop.w + 85, A2_Y_TOP + 10);
      ctx.stroke();
      ctx.setLineDash([]);

      // Blue MOP Exit Signboard ahead of ramp
      ctx.fillStyle = '#1d4ed8';
      drawRoundedRect(ctx, mop.x - 165, A2_Y_TOP - 46, 132, 26, 4);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 9.5px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('MOP ↗  🅿️ ⛽ ☕', mop.x - 99, A2_Y_TOP - 29);

      ctx.fillStyle = '#334155';
      drawRoundedRect(ctx, mop.x - 45, mop.y + 135, mop.w + 90, 115, 16);
      ctx.fill();
      ctx.fillStyle = '#991b1b';
      drawRoundedRect(ctx, mop.x + 20, mop.y + 16, 175, 118, 8);
      ctx.fill();
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(mop.x + 28, mop.y + 24, 159, 16);
      ctx.fillStyle = '#dc2626';
      ctx.font = '900 11.5px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(mopTitle, mop.x + 107, mop.y + 76);
      ctx.fillStyle = '#fde047';
      ctx.font = '800 9.5px "Plus Jakarta Sans", sans-serif';
      ctx.fillText('⚡ VERVA 98 PREMIUM', mop.x + 107, mop.y + 98);

      // Fuel pumps canopy next to diner
      ctx.fillStyle = '#1e293b';
      drawRoundedRect(ctx, mop.x + 215, mop.y + 24, 140, 108, 8);
      ctx.fill();
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.fillStyle = '#fef08a';
      ctx.font = '800 11px "Plus Jakarta Sans", sans-serif';
      ctx.fillText('⛽ 95 / 98 PREMIUM', mop.x + 285, mop.y + 72);
      ctx.fillText('☕ ZAJAZD 24H', mop.x + 285, mop.y + 92);
    }

    // WIELKIE CENTRUM AUTO A2 — ASO, MECHANIK, STUDIO TUNINGU & GWARANCJE (przy A2 / Okolice Wsi)
    {
      const ac = AUTO_CENTRUM_RECT;
      // Large asphalt customer parking lot & service apron connecting directly to Autostrada A2
      ctx.fillStyle = '#2b3444';
      drawRoundedRect(ctx, ac.x - 75, ac.y + ac.h - 24, ac.w + 150, 178, 14);
      ctx.fill();
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.35)';
      ctx.lineWidth = 2;
      ctx.strokeRect(ac.x - 62, ac.y + ac.h - 12, ac.w + 124, 154);

      // Painted parking bay markings
      ctx.strokeStyle = 'rgba(248, 250, 252, 0.45)';
      ctx.lineWidth = 1.6;
      for (const bx of [14010, 14090, 14170, 14250, 14560, 14640, 14720, 14800]) {
        ctx.strokeRect(bx + MC_DX, 3305 + MC_DY, 46, 86);
      }

      // Main Complex Architectural Footprint
      ctx.fillStyle = '#0f172a';
      drawRoundedRect(ctx, ac.x, ac.y, ac.w, ac.h, 16);
      ctx.fill();
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 3.5;
      ctx.stroke();

      // Metallic Roof Ribbing & Skylights
      ctx.fillStyle = '#1e293b';
      drawRoundedRect(ctx, ac.x + 14, ac.y + 14, ac.w - 28, ac.h - 28, 12);
      ctx.fill();
      ctx.fillStyle = 'rgba(56, 189, 248, 0.14)';
      for (let i = 0; i < 6; i++) {
        drawRoundedRect(ctx, ac.x + 42 + i * 150, ac.y + 34, 112, 56, 6);
        ctx.fill();
      }

      // Left Wing: Studio Tuningu & Hamownia 4x4 + Szyby/Felgi
      ctx.fillStyle = '#312e81';
      drawRoundedRect(ctx, ac.x + 26, ac.y + ac.h - 118, 280, 102, 8);
      ctx.fill();
      ctx.strokeStyle = '#818cf8';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#e0e7ff';
      ctx.font = '900 12px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('⚡ STUDIO TUNINGU & CHIP', ac.x + 166, ac.y + ac.h - 74);
      ctx.font = '700 10px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = '#c7d2fe';
      ctx.fillText('SZYBY · FELGI · SPOILERY · HAMOWNIA', ac.x + 166, ac.y + ac.h - 52);

      // Center Wing: Recepcja ASO & Gwarancje Fabryczne (Main Glass Entrance)
      ctx.fillStyle = '#0284c7';
      drawRoundedRect(ctx, ac.x + 332, ac.y + ac.h - 126, 296, 112, 10);
      ctx.fill();
      ctx.fillStyle = '#f8fafc';
      ctx.font = '900 15px "Plus Jakarta Sans", sans-serif';
      ctx.fillText('CENTRUM AUTO A2 · ASO', ac.x + 480, ac.y + ac.h - 80);
      ctx.fillStyle = '#fef08a';
      ctx.font = '800 10.5px "Plus Jakarta Sans", sans-serif';
      ctx.fillText('🛡️ GWARANCJE 10 MAREK · LEASING · AC+', ac.x + 480, ac.y + ac.h - 56);

      // Right Wing: 4 Service Mechanic Lift Bays
      ctx.fillStyle = '#18181b';
      drawRoundedRect(ctx, ac.x + 654, ac.y + ac.h - 118, 280, 102, 8);
      ctx.fill();
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 2;
      ctx.stroke();
      for (let b = 0; b < 4; b++) {
        ctx.fillStyle = '#3f3f46';
        ctx.fillRect(ac.x + 670 + b * 66, ac.y + ac.h - 32, 48, 26);
        ctx.fillStyle = '#fbbf24';
        ctx.fillRect(ac.x + 678 + b * 66, ac.y + ac.h - 26, 32, 4);
      }
      ctx.fillStyle = '#fde68a';
      ctx.font = '900 11.5px "Plus Jakarta Sans", sans-serif';
      ctx.fillText('🔧 HALA MECHANIKA (4 STANOWISKA)', ac.x + 794, ac.y + ac.h - 76);
      ctx.fillStyle = '#cbd5e1';
      ctx.font = '700 10px "Plus Jakarta Sans", sans-serif';
      ctx.fillText('NAPRAWY CZĘŚCI · TUNING · KOLEJKA', ac.x + 794, ac.y + ac.h - 54);

      // Roof Main Landmark Banner
      ctx.fillStyle = '#020617';
      drawRoundedRect(ctx, ac.x + 210, ac.y + 108, 540, 42, 8);
      ctx.fill();
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#facc15';
      ctx.font = '900 15px "Plus Jakarta Sans", sans-serif';
      ctx.fillText('🏗️ CENTRUM AUTO A2 · MECHANIK · ASO GWARANCJE · TUNING', ac.x + ac.w / 2, ac.y + 134);
    }

    // SIEDZIBA INPOST · CENTRUM LOGISTYCZNE I SORTOWNIA PACZEK (Poza miastem · przy S8 Wschód)
    {
      const ip = INPOST_DEPOT_RECT;
      const yard = INPOST_YARD_RECT;

      // Asphalt loading & courier apron connecting straight to S8
      ctx.fillStyle = '#273142';
      drawRoundedRect(ctx, yard.x, yard.y - 10, yard.w, yard.h + 14, 10);
      ctx.fill();
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.55)';
      ctx.lineWidth = 2;
      ctx.strokeRect(yard.x + 8, yard.y + 2, yard.w - 16, yard.h - 6);

      // Painted yellow courier loading bays
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.7)';
      ctx.lineWidth = 1.6;
      for (const bx of [yard.x + 26, yard.x + 102, yard.x + 440, yard.x + 516]) {
        ctx.strokeRect(bx, yard.y + 10, 56, 42);
      }

      // Parked miniature yellow InPost courier vans on left dock
      for (const vx of [yard.x + 54, yard.x + 130]) {
        ctx.fillStyle = '#facc15';
        drawRoundedRect(ctx, vx - 20, yard.y + 18, 40, 22, 5);
        ctx.fill();
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(vx + 6, yard.y + 21, 10, 16);
        ctx.fillStyle = '#111827';
        ctx.font = '900 7px "Plus Jakarta Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('InPost', vx - 4, yard.y + 32);
      }

      // Main InPost Warehouse Building Footprint
      ctx.fillStyle = '#111827';
      drawRoundedRect(ctx, ip.x, ip.y, ip.w, ip.h, 14);
      ctx.fill();
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 3.5;
      ctx.stroke();

      // Industrial corrugated roof panels + skylights
      ctx.fillStyle = '#1f2937';
      drawRoundedRect(ctx, ip.x + 12, ip.y + 12, ip.w - 24, ip.h - 24, 10);
      ctx.fill();
      ctx.fillStyle = 'rgba(250, 204, 21, 0.14)';
      for (let i = 0; i < 4; i++) {
        drawRoundedRect(ctx, ip.x + 34 + i * 128, ip.y + 26, 98, 44, 6);
        ctx.fill();
      }

      // Left & Right yellow loading gate docks
      ctx.fillStyle = '#facc15';
      drawRoundedRect(ctx, ip.x + 28, ip.y + ip.h - 38, 130, 28, 6);
      ctx.fill();
      drawRoundedRect(ctx, ip.x + ip.w - 158, ip.y + ip.h - 38, 130, 28, 6);
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.font = '900 9.5px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('RAMPA A · ZAŁADUNEK', ip.x + 93, ip.y + ip.h - 21);
      ctx.fillText('PACZKOMATY · ODBIÓR', ip.x + ip.w - 93, ip.y + ip.h - 21);

      // Center open pedestrian entrance awning
      ctx.fillStyle = '#eab308';
      drawRoundedRect(ctx, ip.x + ip.w / 2 - 44, ip.y + ip.h - 22, 88, 22, 5);
      ctx.fill();
      ctx.fillStyle = '#090d16';
      ctx.font = '900 9px "Plus Jakarta Sans", sans-serif';
      ctx.fillText('WEJŚCIE · BIURO', ip.x + ip.w / 2, ip.y + ip.h - 8);

      // Iconic Yellow/Black InPost Roof Emblem
      ctx.fillStyle = '#facc15';
      drawRoundedRect(ctx, ip.x + 110, ip.y + 94, 340, 62, 10);
      ctx.fill();
      ctx.strokeStyle = '#090d16';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.fillStyle = '#090d16';
      ctx.font = '900 22px "Plus Jakarta Sans", sans-serif';
      ctx.fillText('📦 InPost', ip.x + ip.w / 2, ip.y + 125);
      ctx.font = '800 10.5px "Plus Jakarta Sans", sans-serif';
      ctx.fillText('CENTRUM LOGISTYCZNE · PRACA KURIERA (5–8 ZŁ/PACZKA)', ip.x + ip.w / 2, ip.y + 145);
    }

    // UKRYTY KOMPLEKS WIĘZIENNY: ZAKŁAD KARNY I ARESZT ŚLEDCZY „CZARNY BÓR” (WSCHODNI BÓR SOSNOWY · DW-400)
    {
      const pc = PRISON_COMPLEX_COMPOUND_RECT;
      const pg = PRISON_GATEHOUSE_RECT;
      const pa = PRISON_CELLBLOCK_A_RECT;
      const pb = PRISON_CELLBLOCK_B_RECT;
      const pcc = PRISON_CELLBLOCK_C_RECT;
      const py = PRISON_YARD_RECT;
      const pr = PRISON_ACCESS_ROAD_RECT;

      // 1. Access Road & Gatehouse Forecourt Apron off DW-400
      ctx.fillStyle = '#27303f';
      ctx.fillRect(pr.x, pr.y, pr.w, pr.h);
      ctx.strokeStyle = 'rgba(248, 250, 252, 0.45)';
      ctx.lineWidth = 2;
      ctx.setLineDash([18, 16]);
      ctx.beginPath();
      ctx.moveTo(pr.x + pr.w / 2, pr.y + 30);
      ctx.lineTo(pr.x + pr.w / 2, pr.y + pr.h - 20);
      ctx.stroke();
      ctx.setLineDash([]);

      // Gatehouse forecourt parking & security checkpoint barrier
      ctx.fillStyle = '#1e293b';
      drawRoundedRect(ctx, pg.x - 40, pg.y + pg.h - 6, pg.w + 80, 96, 8);
      ctx.fill();
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(pg.x - 32, pg.y + pg.h + 4, pg.w + 64, 78);
      ctx.fillStyle = '#fca5a5';
      ctx.font = '900 10px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('⛔ STREFA ZAMKNIĘTA SŁUŻBY WIĘZIENNEJ · KONTROLA PRZEPUSTEK I SDE', pg.x + pg.w / 2, pg.y + pg.h + 52);

      // 2. Massive Fortified Concrete Compound Floor
      ctx.fillStyle = '#334155';
      drawRoundedRect(ctx, pc.x, pc.y, pc.w, pc.h, 12);
      ctx.fill();

      // Inner security gravel perimeter strip
      ctx.fillStyle = '#475569';
      ctx.fillRect(pc.x + 24, pc.y + 24, pc.w - 48, pc.h - 48);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(pc.x + 48, pc.y + 48, pc.w - 96, pc.h - 96);

      // 3. Central Exercise Yard (Spacerniak Więzienny) with high mesh & basketball court markings
      ctx.fillStyle = '#374151';
      drawRoundedRect(ctx, py.x, py.y, py.w, py.h, 8);
      ctx.fill();
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([8, 6]);
      ctx.strokeRect(py.x + 8, py.y + 8, py.w - 16, py.h - 16);
      ctx.setLineDash([]);
      // Walking track oval inside spacerniak
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.5)';
      ctx.lineWidth = 3;
      drawRoundedRect(ctx, py.x + 36, py.y + 36, py.w - 72, py.h - 72, 48);
      ctx.stroke();
      ctx.fillStyle = '#cbd5e1';
      ctx.font = '900 13px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('⛓️ SPACERNIAK ZAKŁADU KARNEGO', py.x + py.w / 2, py.y + py.h / 2 - 6);
      ctx.font = '800 10px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = '#94a3b8';
      ctx.fillText('STREFA SPACEROWA OSADZONYCH · MONITORING 24/7', py.x + py.w / 2, py.y + py.h / 2 + 14);

      // 4. Three Penitentiary Cellblocks (Pawilon A Zamknięty, Pawilon B Półotwarty, Pawilon C Areszt Śledczy)
      const blocks = [
        { rect: pa, title: 'PAWILON A · ZAKŁAD ZAMKNIĘTY', sub: 'ZASTRZEŻONY RYGOR · CELE IZOLACYJNE', accent: '#dc2626' },
        { rect: pb, title: 'PAWILON B · ZAKŁAD PÓŁOTWARTY', sub: 'SYSTEM PRZEPUSTEK · RESOCJALIZACJA', accent: '#f59e0b' },
        { rect: pcc, title: 'PAWILON C · ARESZT ŚLEDCZY', sub: 'TYMCZASOWE ARESZTOWANIE · DYSPOZYCJA SĄDU', accent: '#3b82f6' },
      ];
      for (const blk of blocks) {
        const br = blk.rect;
        ctx.fillStyle = '#0f172a';
        drawRoundedRect(ctx, br.x, br.y, br.w, br.h, 10);
        ctx.fill();
        ctx.strokeStyle = blk.accent;
        ctx.lineWidth = 3.5;
        ctx.stroke();

        // Barred cell window skylights along roof
        ctx.fillStyle = '#1e293b';
        const cols = Math.floor((br.w - 40) / 56);
        for (let c = 0; c < cols; c++) {
          const wx = br.x + 24 + c * 56;
          const wy = br.y + 18;
          ctx.fillStyle = '#334155';
          ctx.fillRect(wx, wy, 40, 24);
          ctx.strokeStyle = '#64748b';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(wx, wy, 40, 24);
          // Steel bars
          for (let bar = 8; bar < 40; bar += 8) {
            ctx.beginPath();
            ctx.moveTo(wx + bar, wy);
            ctx.lineTo(wx + bar, wy + 24);
            ctx.stroke();
          }
        }

        // Roof nameplate
        ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
        drawRoundedRect(ctx, br.x + br.w / 2 - 150, br.y + br.h / 2 - 14, 300, 44, 6);
        ctx.fill();
        ctx.strokeStyle = blk.accent;
        ctx.lineWidth = 1.8;
        ctx.stroke();
        ctx.fillStyle = '#f8fafc';
        ctx.font = '900 11.5px "Plus Jakarta Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(blk.title, br.x + br.w / 2, br.y + br.h / 2 + 4);
        ctx.fillStyle = '#94a3b8';
        ctx.font = '800 8.5px "Plus Jakarta Sans", sans-serif';
        ctx.fillText(blk.sub, br.x + br.w / 2, br.y + br.h / 2 + 20);
      }

      // 5. Heavy Reinforced Concrete Perimeter Walls & Concertina Barbed Wire
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 22;
      ctx.strokeRect(pc.x + 11, pc.y + 11, pc.w - 22, pc.h - 22);
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 6]);
      ctx.strokeRect(pc.x + 11, pc.y + 11, pc.w - 22, pc.h - 22);
      ctx.setLineDash([]);

      // 6. Four Corner Watchtowers (Wieżyczki Strażnicze SW) with Rotating Searchlights
      const towers = [
        { x: pc.x + 26, y: pc.y + 26, phase: 0 },
        { x: pc.x + pc.w - 26, y: pc.y + 26, phase: 1.6 },
        { x: pc.x + 26, y: pc.y + pc.h - 26, phase: 3.1 },
        { x: pc.x + pc.w - 26, y: pc.y + pc.h - 26, phase: 4.7 },
      ];
      for (const tw of towers) {
        // Searchlight cone
        const beamAngle = Math.sin(nowSec * 0.9 + tw.phase) * 0.75 + (tw.y < pc.y + pc.h / 2 ? Math.PI / 2 : -Math.PI / 2);
        ctx.save();
        ctx.translate(tw.x, tw.y);
        ctx.rotate(beamAngle);
        const grad = ctx.createLinearGradient(0, 0, 210, 0);
        grad.addColorStop(0, 'rgba(254, 240, 138, 0.34)');
        grad.addColorStop(1, 'rgba(254, 240, 138, 0.0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(210, -48);
        ctx.lineTo(210, 48);
        ctx.closePath();
        ctx.fill();
        ctx.restore();

        // Watchtower octagonal turret
        ctx.fillStyle = '#0f172a';
        drawRoundedRect(ctx, tw.x - 24, tw.y - 24, 48, 48, 8);
        ctx.fill();
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.arc(tw.x, tw.y, 7, 0, Math.PI * 2);
        ctx.fill();
      }

      // 7. Main Gatehouse (Brama Główna SW — Enterable Building)
      if (true) {
        ctx.fillStyle = '#1e293b';
        drawRoundedRect(ctx, pg.x, pg.y, pg.w, pg.h, 10);
        ctx.fill();
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 4;
        ctx.stroke();

        ctx.fillStyle = '#0f172a';
        drawRoundedRect(ctx, pg.x + 22, pg.y + 32, pg.w - 44, 96, 8);
        ctx.fill();
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.fillStyle = '#f8fafc';
        ctx.font = '900 15px "Plus Jakarta Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('⛓️ ZAKŁAD KARNY „CZARNY BÓR”', pg.x + pg.w / 2, pg.y + 66);
        ctx.fillStyle = '#fca5a5';
        ctx.font = '800 10px "Plus Jakarta Sans", sans-serif';
        ctx.fillText('ARESZT ŚLEDCZY · PAWILONY ZAMKNIĘTY I PÓŁOTWARTY', pg.x + pg.w / 2, pg.y + 88);
        ctx.fillStyle = '#fde047';
        ctx.font = '800 9.5px "Plus Jakarta Sans", sans-serif';
        ctx.fillText('BRAMA GŁÓWNA SW · EWIDENCJA PRZEPUSTEK I DOZORU SDE', pg.x + pg.w / 2, pg.y + 108);

        // South entrance awning
        ctx.fillStyle = '#dc2626';
        drawRoundedRect(ctx, pg.x + pg.w / 2 - 54, pg.y + pg.h - 20, 108, 20, 5);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.font = '900 9px "Plus Jakarta Sans", sans-serif';
        ctx.fillText('WEJŚCIE · DYŻURKA SW', pg.x + pg.w / 2, pg.y + pg.h - 7);
      }
    }

    // OFICJALNY KOMPLEKS MORD — WOJEWÓDZKI OŚRODEK RUCHU DROGOWEGO (CENTRUM NOWEGO MIASTA BURSZTYNOWEGO)
    {
      const mp = MORD_PARKING_RECT;
      const mb = MORD_BUILDING_RECT;
      const ye = MORD_YARD_ENTRY_RECT;
      const my = MORD_YARD_RECT;
      const g = MORD_LUK_GEOMETRY;

      // 1. Customer & Exam-Car Parking Apron directly off Aleja Nadmorska
      ctx.fillStyle = '#243042';
      drawRoundedRect(ctx, mp.x, mp.y, mp.w, mp.h + 8, 8);
      ctx.fill();
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
      ctx.lineWidth = 2;
      ctx.strokeRect(mp.x + 6, mp.y + 4, mp.w - 12, mp.h - 8);

      // Customer parking bays (left)
      ctx.strokeStyle = 'rgba(248, 250, 252, 0.55)';
      ctx.lineWidth = 1.6;
      for (let i = 0; i < 6; i++) {
        ctx.strokeRect(mp.x + 24 + i * 58, mp.y + 14, 48, 68);
      }
      ctx.fillStyle = '#cbd5e1';
      ctx.font = '800 9px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('🅿️ PARKING DLA KLIENTÓW MORD', mp.x + 194, mp.y + 98);

      // Reserved Exam Car bays (right) with 3 blue-white "L" cars
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.85)';
      for (let i = 0; i < 4; i++) {
        const bx = mp.x + 630 + i * 74;
        ctx.strokeRect(bx, mp.y + 14, 62, 68);
        if (i < 3) {
          // Parked blue-and-white MORD "L" exam car
          ctx.fillStyle = '#1d4ed8';
          drawRoundedRect(ctx, bx + 15, mp.y + 24, 32, 48, 7);
          ctx.fill();
          ctx.fillStyle = '#eff6ff';
          drawRoundedRect(ctx, bx + 18, mp.y + 34, 26, 22, 4);
          ctx.fill();
          // Roof blue "L" sign
          ctx.fillStyle = '#2563eb';
          ctx.fillRect(bx + 24, mp.y + 41, 14, 10);
          ctx.fillStyle = '#ffffff';
          ctx.font = '900 8px "Plus Jakarta Sans", sans-serif';
          ctx.fillText('L', bx + 31, mp.y + 49);
        }
      }
      ctx.fillStyle = '#7dd3fc';
      ctx.font = '800 9px "Plus Jakarta Sans", sans-serif';
      ctx.fillText('🚘 SAMOCHODY EGZAMINACYJNE „L”', mp.x + 775, mp.y + 98);

      // 2. Large Modern Blue Glass MORD Main Building Exterior
      ctx.fillStyle = '#0f2957';
      drawRoundedRect(ctx, mb.x, mb.y, mb.w, mb.h, 16);
      ctx.fill();
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 4;
      ctx.stroke();

      // Modern blue architectural panels & panoramic glass skylight bands
      ctx.fillStyle = '#1e3a8a';
      drawRoundedRect(ctx, mb.x + 14, mb.y + 14, mb.w - 28, mb.h - 28, 12);
      ctx.fill();

      // Large panoramic glass facade strips along north elevation & roof skylights
      ctx.fillStyle = 'rgba(56, 189, 248, 0.24)';
      for (let i = 0; i < 6; i++) {
        drawRoundedRect(ctx, mb.x + 32 + i * 142, mb.y + 28, 120, 62, 8);
        ctx.fill();
        ctx.strokeStyle = 'rgba(186, 230, 253, 0.45)';
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }
      for (let i = 0; i < 4; i++) {
        drawRoundedRect(ctx, mb.x + 54 + i * 204, mb.y + 346, 168, 92, 8);
        ctx.fill();
        ctx.strokeStyle = 'rgba(186, 230, 253, 0.35)';
        ctx.stroke();
      }

      // Automatic Glass Sliding Entrance Awning on North Facade (x=23970, y=1940)
      ctx.fillStyle = '#0ea5e9';
      drawRoundedRect(ctx, mb.x + mb.w / 2 - 64, mb.y - 6, 128, 28, 6);
      ctx.fill();
      ctx.fillStyle = '#e0f2fe';
      ctx.fillRect(mb.x + mb.w / 2 - 36, mb.y + 2, 34, 14);
      ctx.fillRect(mb.x + mb.w / 2 + 2, mb.y + 2, 34, 14);
      ctx.fillStyle = '#082f49';
      ctx.font = '900 9px "Plus Jakarta Sans", sans-serif';
      ctx.fillText('DRZWI AUTOMATYCZNE · WEJŚCIE', mb.x + mb.w / 2, mb.y - 10);

      // Official Center Roof Signage & Emblem ("MORD")
      ctx.fillStyle = '#0b1e44';
      drawRoundedRect(ctx, mb.x + 170, mb.y + 162, 560, 122, 14);
      ctx.fill();
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 3;
      ctx.stroke();

      // Official Yellow/Blue MORD Logo Badge on Left of Roof Sign
      ctx.fillStyle = '#facc15';
      drawRoundedRect(ctx, mb.x + 190, mb.y + 182, 84, 82, 12);
      ctx.fill();
      ctx.fillStyle = '#0f2957';
      ctx.font = '900 28px "Plus Jakarta Sans", sans-serif';
      ctx.fillText('L', mb.x + 232, mb.y + 232);
      ctx.font = '800 9px "Plus Jakarta Sans", sans-serif';
      ctx.fillText('MORD', mb.x + 232, mb.y + 252);

      ctx.fillStyle = '#ffffff';
      ctx.font = '900 32px "Plus Jakarta Sans", sans-serif';
      ctx.fillText('MORD', mb.x + 485, mb.y + 216);
      ctx.fillStyle = '#bae6fd';
      ctx.font = '800 12px "Plus Jakarta Sans", sans-serif';
      ctx.fillText('WOJEWÓDZKI OŚRODEK RUCHU DROGOWEGO', mb.x + 485, mb.y + 240);
      ctx.fillStyle = '#fde047';
      ctx.font = '700 10.5px "Plus Jakarta Sans", sans-serif';
      ctx.fillText('EGZAMINY PAŃSTWOWE KAT. B · C · C+E · RECEPCJA · SALA KOMPUTEROWA · PLAC', mb.x + 485, mb.y + 262);

      // 3. GIANT MANEUVERING YARD (OGROMNY PLAC MANEWROWY MORD)
      // Asphalt entry driveway
      ctx.fillStyle = '#252f3f';
      ctx.fillRect(ye.x, ye.y, ye.w, ye.h + 12);
      // Main fenced yard surface
      drawRoundedRect(ctx, my.x, my.y, my.w, my.h, 14);
      ctx.fill();
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 3;
      ctx.stroke();

      // Road signage at yard entrance ("PLAC MANEWROWY · STREFA EGZAMINACYJNA")
      ctx.fillStyle = '#1d4ed8';
      drawRoundedRect(ctx, my.x + 250, my.y + 16, 440, 32, 8);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 12px "Plus Jakarta Sans", sans-serif';
      ctx.fillText('🟦 PLAC MANEWROWY MORD · ZADANIE: JAZDA PO ŁUKU (PRZÓD I TYŁ)', my.x + 470, my.y + 36);

      // Waiting shelter area on yard (Miejsce oczekiwania na egzamin)
      const wr = g.waitingAreaRect;
      ctx.fillStyle = 'rgba(30, 58, 138, 0.72)';
      drawRoundedRect(ctx, wr.x, wr.y, wr.w, wr.h, 8);
      ctx.fill();
      ctx.strokeStyle = '#93c5fd';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.fillStyle = '#e0f2fe';
      ctx.font = '800 9px "Plus Jakarta Sans", sans-serif';
      ctx.fillText('WIATA OCZEKIWANIA', wr.x + wr.w / 2, wr.y + 24);
      ctx.fillStyle = '#93c5fd';
      ctx.font = '700 8.5px "Plus Jakarta Sans", sans-serif';
      ctx.fillText('EGZAMIN PRAKTYCZNY', wr.x + wr.w / 2, wr.y + 40);
      // Bench lines
      ctx.fillStyle = '#facc15';
      ctx.fillRect(wr.x + 22, wr.y + 56, 86, 10);

      // Draw the exact Curved Łuk Corridor (asphalt slightly darker + crisp continuous white lines)
      const hw = g.laneHalfWidth;
      // Helper to stroke outer & inner continuous white boundaries of Łuk
      const strokeLukBoundary = (offset: number) => {
        ctx.beginPath();
        // Straight section left/right line
        ctx.moveTo(g.straightStartX - offset, g.straightStartYMin);
        ctx.lineTo(g.straightStartX - offset, g.straightStartYMax);
        // 90-degree arc (counter-clockwise from PI to PI/2)
        ctx.arc(g.arcCenterX, g.arcCenterY, g.arcRadius + offset, Math.PI, Math.PI / 2, true);
        // End straight horizontal line
        ctx.lineTo(g.straightEndXMax, g.straightEndY + offset);
        ctx.stroke();
      };

      // Subtle shaded track surface along centerline
      ctx.save();
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.45)';
      ctx.lineWidth = hw * 2;
      ctx.lineCap = 'butt';
      ctx.beginPath();
      ctx.moveTo(g.straightStartX, g.straightStartYMin);
      ctx.lineTo(g.straightStartX, g.straightStartYMax);
      ctx.arc(g.arcCenterX, g.arcCenterY, g.arcRadius, Math.PI, Math.PI / 2, true);
      ctx.lineTo(g.straightEndXMax, g.straightEndY);
      ctx.stroke();

      // Center dashed yellow guide line
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.25)';
      ctx.lineWidth = 2;
      ctx.setLineDash([12, 12]);
      ctx.stroke();
      ctx.setLineDash([]);

      // Continuous white outer & inner boundary lines (exact collision lines!)
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = 3.5;
      strokeLukBoundary(hw);
      strokeLukBoundary(-hw);

      // Koperta Startowa A (Start Box)
      ctx.fillStyle = 'rgba(16, 185, 129, 0.16)';
      ctx.fillRect(g.startBox.x, g.startBox.y, g.startBox.w, g.startBox.h);
      ctx.strokeStyle = '#34d399';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(g.startBox.x, g.startBox.y, g.startBox.w, g.startBox.h);
      ctx.fillStyle = '#a7f3d0';
      ctx.font = '900 10px "Plus Jakarta Sans", sans-serif';
      ctx.fillText('START / META A', g.startBox.x + g.startBox.w / 2, g.startBox.y - 8);

      // Koperta Końcowa B (Stop Box)
      ctx.fillStyle = 'rgba(250, 204, 21, 0.16)';
      ctx.fillRect(g.endBox.x, g.endBox.y, g.endBox.w, g.endBox.h);
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(g.endBox.x, g.endBox.y, g.endBox.w, g.endBox.h);
      ctx.fillStyle = '#fef08a';
      ctx.font = '900 10px "Plus Jakarta Sans", sans-serif';
      ctx.fillText('KOPERTA STOP B', g.endBox.x + g.endBox.w / 2, g.endBox.y - 8);

      // Stanowisko Parkowania Skośnego (Kat. C — Plac Manewrowy)
      ctx.fillStyle = 'rgba(56, 189, 248, 0.14)';
      ctx.fillRect(g.skewParkBox.x, g.skewParkBox.y, g.skewParkBox.w, g.skewParkBox.h);
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2;
      ctx.strokeRect(g.skewParkBox.x, g.skewParkBox.y, g.skewParkBox.w, g.skewParkBox.h);
      ctx.fillStyle = '#bae6fd';
      ctx.font = '900 9px "Plus Jakarta Sans", sans-serif';
      ctx.fillText('PARKOWANIE SKOŚNE (C)', g.skewParkBox.x + g.skewParkBox.w / 2, g.skewParkBox.y - 7);

      // Wzniesienie Egzaminacyjne / Górka WORD (Kat. C — Plac Manewrowy)
      ctx.fillStyle = 'rgba(245, 158, 11, 0.16)';
      ctx.fillRect(g.hillStartBox.x, g.hillStartBox.y, g.hillStartBox.w, g.hillStartBox.h);
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 2;
      ctx.strokeRect(g.hillStartBox.x, g.hillStartBox.y, g.hillStartBox.w, g.hillStartBox.h);
      ctx.fillStyle = '#fde68a';
      ctx.font = '900 9px "Plus Jakarta Sans", sans-serif';
      ctx.fillText('WZNIESIENIE / GÓRKA (C)', g.hillStartBox.x + g.hillStartBox.w / 2, g.hillStartBox.y - 7);

      // Stanowisko Rampy & Sprzęgania Naczepy (Kat. C / C+E — Plac Manewrowy)
      ctx.fillStyle = 'rgba(168, 85, 247, 0.16)';
      ctx.fillRect(g.rampDockBox.x, g.rampDockBox.y, g.rampDockBox.w, g.rampDockBox.h);
      ctx.strokeStyle = '#c084fc';
      ctx.lineWidth = 2;
      ctx.strokeRect(g.rampDockBox.x, g.rampDockBox.y, g.rampDockBox.w, g.rampDockBox.h);
      ctx.fillStyle = '#e9d5ff';
      ctx.font = '900 9px "Plus Jakarta Sans", sans-serif';
      ctx.fillText('RAMPA / SPRZĘGANIE (C/CE)', g.rampDockBox.x + g.rampDockBox.w / 2, g.rampDockBox.y - 7);

      // Additional horizontal markings: arrows & auxiliary maneuver bay
      ctx.fillStyle = 'rgba(248, 250, 252, 0.65)';
      ctx.font = '900 16px "Plus Jakarta Sans", sans-serif';
      ctx.fillText('↓', g.straightStartX, 2230 + MC_DY);
      ctx.fillText('↘', 24785 + MC_DX, 2500 + MC_DY);
      ctx.fillText('→', 25015 + MC_DX, g.straightEndY + 5);

      // Draw all physical orange/white traffic cones along the Łuk
      for (const cone of MORD_LUK_CONES) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
        ctx.beginPath();
        ctx.ellipse(cone.x + 1.5, cone.y + 2, 7, 5, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = cone.kind === 'stop_limit' ? '#ef4444' : '#f97316';
        ctx.beginPath();
        ctx.arc(cone.x, cone.y, 6.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(cone.x, cone.y, 3.2, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  // 2. WARSZAWA · TRASA WSCHODNIA (inner city arterial with realistic Polish asphalt & median)
  {
    const w = S7_X_RIGHT - S7_X_LEFT;
    const h = S7_Y_BOTTOM - S7_Y_TOP;
    fillPolishSurface(ctx, S7_X_LEFT - 10, S7_Y_TOP, w + 20, h, 'gravel', visMinX, visMaxX, visMinY, visMaxY);
    fillPolishSurface(ctx, S7_X_LEFT, S7_Y_TOP, w, h, 'expressway_asphalt', visMinX, visMaxX, visMinY, visMaxY);
    drawPolishRoadWearOverlay(ctx, S7_X_LEFT, S7_Y_TOP, w, h, false, 'light', visMinX, visMaxX, visMinY, visMaxY);
    drawPolishUrbanDrainage(ctx, S7_X_LEFT, S7_Y_TOP, w, h, false, visMinX, visMaxX, visMinY, visMaxY);

    ctx.fillStyle = 'rgba(248, 250, 252, 0.70)';
    ctx.fillRect(S7_X_LEFT + 7, S7_Y_TOP, 2.5, h);
    ctx.fillRect(S7_X_RIGHT - 9.5, S7_Y_TOP, 2.5, h);

    ctx.strokeStyle = 'rgba(248, 250, 252, 0.64)';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([24, 18]);
    for (const lx of [6522 + MC_DX, 6678 + MC_DX]) {
      ctx.beginPath();
      ctx.moveTo(lx, S7_Y_TOP + 20);
      ctx.lineTo(lx, S7_Y_BOTTOM - 20);
      ctx.stroke();
    }
    ctx.setLineDash([]);

    // Central median barrier strictly inside Warszawa (between avenues)
    for (const [y1, y2] of [
      [568 + MC_DY, 996 + MC_DY],
      [1244 + MC_DY, 1676 + MC_DY],
      [1828 + MC_DY, 3416 + MC_DY],
    ]) {
      ctx.fillStyle = '#3f5c23';
      ctx.fillRect(S7_X_LEFT + 124, y1, 32, y2 - y1);
      drawPolishGuardrail(ctx, S7_X_LEFT + 132, y1, S7_X_LEFT + 132, y2, false);
      drawPolishGuardrail(ctx, S7_X_LEFT + 148, y1, S7_X_LEFT + 148, y2, false);
    }

    // Inner city street badges
    for (const sy of [780 + MC_DY, 1460 + MC_DY, 2400 + MC_DY]) {
      ctx.save();
      ctx.fillStyle = '#334155';
      drawRoundedRect(ctx, S7_X_LEFT + 100, sy - 16, 80, 32, 5);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#0ea5e9';
      drawRoundedRect(ctx, S7_X_LEFT + 106, sy - 11, 32, 22, 3);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 10px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('TW', S7_X_LEFT + 122, sy + 4);
      ctx.font = '800 10px "Plus Jakarta Sans", sans-serif';
      ctx.fillText('70', S7_X_LEFT + 158, sy + 4);
      ctx.restore();
    }
  }

  // 3. DROGA EKSPRESOWA S8 (East-West 4-lane divided expressway)
  {
    const w = S8_X_RIGHT - S8_X_LEFT;
    const h = S8_Y_BOTTOM - S8_Y_TOP;
    fillPolishSurface(ctx, S8_X_LEFT, S8_Y_TOP - 12, w, h + 24, 'gravel', visMinX, visMaxX, visMinY, visMaxY);
    fillPolishSurface(ctx, S8_X_LEFT, S8_Y_TOP, w, h, 'expressway_asphalt', visMinX, visMaxX, visMinY, visMaxY);
    drawPolishRoadWearOverlay(ctx, S8_X_LEFT, S8_Y_TOP, w, h, true, 'light', visMinX, visMaxX, visMinY, visMaxY);

    ctx.fillStyle = 'rgba(248, 250, 252, 0.74)';
    ctx.fillRect(S8_X_LEFT, S8_Y_TOP + 7, w, 2.8);
    ctx.fillRect(S8_X_LEFT, S8_Y_BOTTOM - 9.8, w, 2.8);

    ctx.strokeStyle = 'rgba(248, 250, 252, 0.66)';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([24, 18]);
    for (const ly of [S8_Y_TOP + 54, S8_Y_TOP + 186]) {
      ctx.beginPath();
      ctx.moveTo(S8_X_LEFT + 20, ly);
      ctx.lineTo(S8_X_RIGHT - 20, ly);
      ctx.stroke();
    }
    ctx.setLineDash([]);

    // Outer steel guardrails along S8
    const visS8X1 = Math.max(S8_X_LEFT + 10, visMinX - 40);
    const visS8X2 = Math.min(S8_X_RIGHT - 10, visMaxX + 40);
    if (visS8X2 > visS8X1 && S8_Y_TOP <= visMaxY + 30 && S8_Y_BOTTOM >= visMinY - 30) {
      drawPolishGuardrail(ctx, visS8X1, S8_Y_TOP - 4, visS8X2, S8_Y_TOP - 4, true);
      drawPolishGuardrail(ctx, visS8X1, S8_Y_BOTTOM + 4, visS8X2, S8_Y_BOTTOM + 4, true);
    }

    // Acoustic Noise Barriers along S8 (with bird silhouettes)
    for (const [sx1, sx2] of [
      [6820 + MC_DX, 9240 + MC_DX],
      [9460 + MC_DX, 11640 + MC_DX],
      [13180 + MC_DX, 14400 + MC_DX],
      [14620 + MC_DX, 16040 + MC_DX],
      [16270 + MC_DX, 19520 + MC_DX],
    ]) {
      ctx.fillStyle = '#4d7c0f';
      ctx.fillRect(sx1, S8_Y_TOP - 18, sx2 - sx1, 6);
      ctx.fillRect(sx1, S8_Y_BOTTOM + 12, sx2 - sx1, 6);
      ctx.fillStyle = '#94a3b8';
      for (let px = sx1 + 30; px < sx2 - 14; px += 64) {
        ctx.fillRect(px, S8_Y_TOP - 19, 4, 8);
        ctx.fillRect(px, S8_Y_BOTTOM + 11, 4, 8);
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(px + 18, S8_Y_TOP - 15);
        ctx.quadraticCurveTo(px + 22, S8_Y_TOP - 18, px + 26, S8_Y_TOP - 15);
        ctx.stroke();
      }
    }

    // Central grassy median with double steel W-beam guardrails
    for (const [x1, x2] of [
      [S8_X_LEFT + 10, 9296 + MC_DX],
      [9412 + MC_DX, 11696 + MC_DX],
      [11824 + MC_DX, 12800 + MC_DX],
      [13200 + MC_DX, 14446 + MC_DX],
      [14562 + MC_DX, 16096 + MC_DX],
      [16224 + MC_DX, S8_X_RIGHT - 60],
    ]) {
      if (x2 < visMinX - 80 || x1 > visMaxX + 80) continue;
      ctx.fillStyle = '#3f5c23';
      ctx.fillRect(x1, S8_Y_TOP + 104, x2 - x1, 32);
      drawPolishGuardrail(ctx, x1, S8_Y_TOP + 111, x2, S8_Y_TOP + 111, true);
      drawPolishGuardrail(ctx, x1, S8_Y_TOP + 129, x2, S8_Y_TOP + 129, true);
    }

    for (const sx of [
      7600 + MC_DX,
      8800 + MC_DX,
      10500 + MC_DX,
      12400 + MC_DX,
      13800 + MC_DX,
      17400 + MC_DX,
      18900 + MC_DX,
    ]) {
      ctx.save();
      ctx.fillStyle = '#15803d';
      drawRoundedRect(ctx, sx - 40, S8_Y_TOP + 104, 80, 32, 5);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#dc2626';
      drawRoundedRect(ctx, sx - 34, S8_Y_TOP + 109, 32, 22, 3);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 11px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('S8', sx - 18, S8_Y_TOP + 124);
      ctx.font = '800 10px "Plus Jakarta Sans", sans-serif';
      ctx.fillText('120', sx + 18, S8_Y_TOP + 124);
      ctx.restore();
    }
  }

  // 4. ŁĄCZNIK S5, DK-92, DK-50, DK-47, DW-960, FEEDERS, NOWE MIASTO ARTERIALS & COASTAL CONNECTOR ROADS
  const REGIONAL_HORIZ_ROADS: Array<{ rect: { x: number; y: number; w: number; h: number }; swH: number; hasSidewalks: boolean }> = [
    { rect: VILLAGE_STREET_RECT, swH: 30, hasSidewalks: true },
    { rect: VILLAGE2_STREET_RECT, swH: 30, hasSidewalks: true },
    { rect: VILLAGE3_STREET_RECT, swH: 30, hasSidewalks: true },
    { rect: EAST_CITY_MAIN_AVE_RECT, swH: 38, hasSidewalks: true },
    { rect: EAST_CITY_BLVD_RECT, swH: 38, hasSidewalks: true },
    { rect: EAST_CITY_SOUTH_AVE_RECT, swH: 38, hasSidewalks: true },
    { rect: INDUSTRIAL_AVE_RECT, swH: 38, hasSidewalks: true },
    { rect: COASTAL_DW214_NORTH_RECT, swH: 38, hasSidewalks: true },
    { rect: COASTAL_DW214_SOUTH_RECT, swH: 38, hasSidewalks: true },
    { rect: GRYFOW_MAIN_STREET_RECT, swH: 30, hasSidewalks: true },
    { rect: MOUNTAIN_PASS_ROAD_RECT, swH: 30, hasSidewalks: true },
    { rect: { x: S8_X_LEFT, y: S8_Y_TOP, w: S8_X_RIGHT - S8_X_LEFT, h: S8_Y_BOTTOM - S8_Y_TOP }, swH: 14, hasSidewalks: false },
    { rect: { x: A2_X_LEFT, y: A2_Y_TOP, w: A2_X_RIGHT - A2_X_LEFT, h: A2_Y_BOTTOM - A2_Y_TOP }, swH: 14, hasSidewalks: false },
  ];

  // Roadside drainage ditches (Przydrożne rowy) along rural DK-92, DK-50, DK-47, DW-960, feeders & Rural North Link
  for (const dr of [
    DK92_RECT,
    DK50_RECT,
    DK47_MOUNTAIN_WEST_RECT,
    DW960_MOUNTAIN_EAST_RECT,
    MOUNTAIN_SWITCHBACK_MID_RECT,
    VILLAGE_FEEDER_RECT,
    VILLAGE2_FEEDER_RECT,
  ]) {
    const ditchExcludeBands: Array<[number, number]> = REGIONAL_HORIZ_ROADS.filter(
      (h) => h.rect.x < dr.x + dr.w + 28 && h.rect.x + h.rect.w > dr.x - 28
    ).map((h) => [h.rect.y - h.swH - 6, h.rect.y + h.rect.h + h.swH + 6]);
    for (const rbt of WORLD_ROUNDABOUTS) {
      if (Math.abs(rbt.x - (dr.x + dr.w / 2)) < rbt.outerRadius + 40) {
        ditchExcludeBands.push([rbt.y - rbt.outerRadius - 12, rbt.y + rbt.outerRadius + 12]);
      }
    }
    for (const [sy, ey] of subtractAxisIntervals(dr.y + 30, dr.y + dr.h - 30, ditchExcludeBands)) {
      ctx.fillStyle = '#3f6212';
      ctx.fillRect(dr.x - 24, sy, 12, ey - sy);
      ctx.fillRect(dr.x + dr.w + 12, sy, 12, ey - sy);
      ctx.fillStyle = '#451a03';
      ctx.fillRect(dr.x - 20, sy, 4, ey - sy);
      ctx.fillRect(dr.x + dr.w + 16, sy, 4, ey - sy);
    }
  }

  const REGIONAL_VERT_ROADS = [
    S5_RECT,
    DK92_RECT,
    DK50_RECT,
    VILLAGE_FEEDER_RECT,
    VILLAGE2_FEEDER_RECT,
    EAST_CITY_WEST_RING_RECT,
    EAST_CITY_ARTERIAL_1_RECT,
    EAST_CITY_ARTERIAL_2_RECT,
    EAST_CITY_ARTERIAL_3_RECT,
    COASTAL_PROMENADE_CONNECTOR_1_RECT,
    COASTAL_PROMENADE_CONNECTOR_2_RECT,
    DK47_MOUNTAIN_WEST_RECT,
    DW960_MOUNTAIN_EAST_RECT,
    MOUNTAIN_SWITCHBACK_MID_RECT,
  ];

  for (const r of REGIONAL_VERT_ROADS) {
    const hasUrbanSidewalks =
      r === EAST_CITY_WEST_RING_RECT ||
      r === EAST_CITY_ARTERIAL_1_RECT ||
      r === EAST_CITY_ARTERIAL_2_RECT ||
      r === EAST_CITY_ARTERIAL_3_RECT ||
      r === COASTAL_PROMENADE_CONNECTOR_1_RECT ||
      r === COASTAL_PROMENADE_CONNECTOR_2_RECT;
    const isVillageFeeder = r === VILLAGE_FEEDER_RECT || r === VILLAGE2_FEEDER_RECT;
    const isExpressS5 = r === S5_RECT;
    const crossingHoriz = REGIONAL_HORIZ_ROADS.filter(
      (h) =>
        h.rect.x < r.x + r.w + 34 &&
        h.rect.x + h.rect.w > r.x - 34 &&
        h.rect.y < r.y + r.h + 44 &&
        h.rect.y + h.rect.h > r.y - 44
    );
    const sidewalkExcludes: Array<[number, number]> = crossingHoriz.map((h) => [
      h.rect.y - h.swH,
      h.rect.y + h.rect.h + h.swH,
    ]);
    const roadMarkingExcludes: Array<[number, number]> = crossingHoriz.map((h) => [
      h.rect.y - (hasUrbanSidewalks ? 44 : 18),
      h.rect.y + h.rect.h + (hasUrbanSidewalks ? 44 : 18),
    ]);
    for (const rbt of WORLD_ROUNDABOUTS) {
      if (Math.abs(rbt.x - (r.x + r.w / 2)) < rbt.outerRadius + 40) {
        sidewalkExcludes.push([rbt.y - rbt.outerRadius - 8, rbt.y + rbt.outerRadius + 8]);
        roadMarkingExcludes.push([rbt.y - rbt.outerRadius - 18, rbt.y + rbt.outerRadius + 18]);
      }
    }
    const vertSidewalkSegments = subtractAxisIntervals(r.y, r.y + r.h, sidewalkExcludes);
    const vertRoadSegments = subtractAxisIntervals(r.y, r.y + r.h, roadMarkingExcludes);

    if (hasUrbanSidewalks) {
      const swW = 28;
      for (const [sy, ey] of vertSidewalkSegments) {
        drawPolishSidewalkVertical(ctx, r.x - swW, sy, swW, ey - sy, 'right', visMinX, visMaxX, visMinY, visMaxY);
        drawPolishSidewalkVertical(ctx, r.x + r.w, sy, swW, ey - sy, 'left', visMinX, visMaxX, visMinY, visMaxY);
      }
    } else {
      for (const [sy, ey] of vertSidewalkSegments) {
        fillPolishSurface(ctx, r.x - 12, sy, r.w + 24, ey - sy, 'gravel', visMinX, visMaxX, visMinY, visMaxY);
      }
    }
    const surfKind = isExpressS5
      ? 'expressway_asphalt'
      : hasUrbanSidewalks
        ? 'urban_asphalt'
        : isVillageFeeder
          ? 'gravel'
          : 'national_asphalt';
    fillPolishSurface(ctx, r.x, r.y - 6, r.w, r.h + 12, surfKind, visMinX, visMaxX, visMinY, visMaxY);
    if (!isVillageFeeder) {
      for (const [sy, ey] of vertRoadSegments) {
        drawPolishRoadWearOverlay(
          ctx,
          r.x,
          sy,
          r.w,
          ey - sy,
          false,
          hasUrbanSidewalks ? 'medium' : 'light',
          visMinX,
          visMaxX,
          visMinY,
          visMaxY
        );
      }
    }
    if (hasUrbanSidewalks) {
      for (const [sy, ey] of vertRoadSegments) {
        drawPolishUrbanDrainage(ctx, r.x, sy, r.w, ey - sy, false, visMinX, visMaxX, visMinY, visMaxY);
      }
    } else if (!isVillageFeeder) {
      for (const [sy, ey] of vertRoadSegments) {
        const gy1 = Math.max(sy + 14, visMinY - 40);
        const gy2 = Math.min(ey - 14, visMaxY + 40);
        if (gy2 > gy1 && r.x <= visMaxX + 30 && r.x + r.w >= visMinX - 30) {
          drawPolishGuardrail(ctx, r.x - 4, gy1, r.x - 4, gy2, false);
          drawPolishGuardrail(ctx, r.x + r.w + 4, gy1, r.x + r.w + 4, gy2, false);
        }
      }
    }
    if (!isVillageFeeder) {
      for (const [sy, ey] of vertRoadSegments) {
        ctx.fillStyle = 'rgba(248, 250, 252, 0.62)';
        ctx.fillRect(r.x + 5, sy, 2.2, ey - sy);
        ctx.fillRect(r.x + r.w - 7.2, sy, 2.2, ey - sy);
        if (ey - sy > 24) {
          ctx.strokeStyle = 'rgba(248, 250, 252, 0.72)';
          ctx.lineWidth = 2.5;
          ctx.setLineDash([20, 16]);
          ctx.beginPath();
          ctx.moveTo(r.x + r.w / 2, sy + 10);
          ctx.lineTo(r.x + r.w / 2, ey - 10);
          ctx.stroke();
          ctx.setLineDash([]);
        }
      }
    }
  }
  ctx.save();
  // Green route shields with red-framed route number (S5, DK92, DK50, DK7, DK47, DW960, DW214)
  for (const [rx, ry, code, lim] of [
    [S5_RECT.x + 48, 2612 + MC_DY, 'S5', '120'],
    [DK92_RECT.x + 60, 2252 + MC_DY, 'DK92', '90'],
    [DK50_RECT.x + 60, 1852 + MC_DY, 'DK50', '90'],
    [DK50_RECT.x + 60, 3040 + MC_DY, 'DK7', '90'],
    [DK11_WEST_CORRIDOR_RECT.x + 60, 3800, 'DK47', '80'],
    [DK11_WEST_CORRIDOR_RECT.x + 60, 16800, 'DK11', '90'],
    [DK58_FAR_EAST_RECT.x + 60, 3800, 'DW960', '70'],
    [DK58_FAR_EAST_RECT.x + 60, 16800, 'DK58', '90'],
    [COASTAL_PROMENADE_CONNECTOR_1_RECT.x + 60, 820 + MC_DY, 'DW214', '80'],
    [COASTAL_PROMENADE_CONNECTOR_2_RECT.x + 60, 2240 + MC_DY, 'DW214', '80'],
  ] as const) {
    ctx.fillStyle = '#15803d';
    drawRoundedRect(ctx, rx - 46, ry - 15, 92, 30, 5);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.fillStyle = '#dc2626';
    drawRoundedRect(ctx, rx - 40, ry - 10, 44, 20, 3);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 10.5px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(code, rx - 18, ry + 4);
    ctx.font = '800 10px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(lim, rx + 24, ry + 4);
  }
  ctx.restore();

  // 4b. REGIONAL CORRIDORS + NEW YELLOW DW-544 + GERMANY & SLOVAKIA ROADS (A1 removed)
  {
    // Regional E-W corridors (DK-28, DW-721, DK-15, DW-400, DW-214, DW-216)
    for (const ew of [
      DK28_NORTH_PASS_RECT,
      DW721_FOOTHILL_RECT,
      DK15_CENTRAL_EW_RECT,
      DW400_SOUTH_RURAL_RECT,
      DW214_COASTAL_BYPASS_RECT,
      DW216_SEASIDE_PROMENADE_RECT,
    ]) {
      fillPolishSurface(ctx, ew.x, ew.y - 10, ew.w, ew.h + 20, 'gravel', visMinX, visMaxX, visMinY, visMaxY);
      fillPolishSurface(ctx, ew.x - 6, ew.y, ew.w + 12, ew.h, 'national_asphalt', visMinX, visMaxX, visMinY, visMaxY);
      drawPolishRoadWearOverlay(ctx, ew.x, ew.y, ew.w, ew.h, true, 'light', visMinX, visMaxX, visMinY, visMaxY);
      ctx.fillStyle = 'rgba(248, 250, 252, 0.66)';
      ctx.fillRect(ew.x, ew.y + 5, ew.w, 2.5);
      ctx.fillRect(ew.x, ew.y + ew.h - 7.5, ew.w, 2.5);
      ctx.strokeStyle = 'rgba(248, 250, 252, 0.74)';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([22, 18]);
      ctx.beginPath();
      ctx.moveTo(ew.x + 14, ew.y + ew.h / 2);
      ctx.lineTo(ew.x + ew.w - 14, ew.y + ew.h / 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Regional N-S corridors (DK-11, S11, DW-305, S17, DK-58)
    for (const ns of [
      DK11_WEST_CORRIDOR_RECT,
      S11_WEST_EXPRESS_RECT,
      DW305_MID_WEST_RECT,
      S17_EAST_EXPRESS_RECT,
      DK58_FAR_EAST_RECT,
    ]) {
      const isExpress = ns === S11_WEST_EXPRESS_RECT || ns === S17_EAST_EXPRESS_RECT;
      fillPolishSurface(ctx, ns.x - 12, ns.y, ns.w + 24, ns.h, 'gravel', visMinX, visMaxX, visMinY, visMaxY);
      fillPolishSurface(ctx, ns.x, ns.y - 6, ns.w, ns.h + 12, isExpress ? 'expressway_asphalt' : 'national_asphalt', visMinX, visMaxX, visMinY, visMaxY);
      drawPolishRoadWearOverlay(ctx, ns.x, ns.y, ns.w, ns.h, false, 'light', visMinX, visMaxX, visMinY, visMaxY);
      ctx.fillStyle = 'rgba(248, 250, 252, 0.66)';
      ctx.fillRect(ns.x + 6, ns.y, 2.5, ns.h);
      ctx.fillRect(ns.x + ns.w - 8.5, ns.y, 2.5, ns.h);
      ctx.strokeStyle = 'rgba(248, 250, 252, 0.72)';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([22, 18]);
      if (isExpress) {
        for (const lx of [ns.x + 54, ns.x + ns.w - 54]) {
          ctx.beginPath();
          ctx.moveTo(lx, ns.y + 20);
          ctx.lineTo(lx, ns.y + ns.h - 20);
          ctx.stroke();
        }
        ctx.setLineDash([]);
        // Physical grassy central median & double steel guardrails on S11/S17
        const cy1 = Math.max(ns.y + 40, visMinY - 40);
        const cy2 = Math.min(ns.y + ns.h - 40, visMaxY + 40);
        if (cy2 > cy1 && ns.x <= visMaxX + 40 && ns.x + ns.w >= visMinX - 40) {
          const midX = ns.x + ns.w / 2;
          ctx.fillStyle = '#3f5c23';
          ctx.fillRect(midX - 10, cy1, 20, cy2 - cy1);
          drawPolishGuardrail(ctx, midX - 5, cy1, midX - 5, cy2, false);
          drawPolishGuardrail(ctx, midX + 5, cy1, midX + 5, cy2, false);
          drawPolishGuardrail(ctx, ns.x - 4, cy1, ns.x - 4, cy2, false);
          drawPolishGuardrail(ctx, ns.x + ns.w + 4, cy1, ns.x + ns.w + 4, cy2, false);
        }
      } else {
        ctx.beginPath();
        ctx.moveTo(ns.x + ns.w / 2, ns.y + 14);
        ctx.lineTo(ns.x + ns.w / 2, ns.y + ns.h - 14);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }

    // NEW Yellow North Link Road DW-544 (DW-214 <-> DK-15)
    for (const seg of NEW_NORTH_LINK_RECTS) {
      const isHoriz = seg.w >= seg.h;
      fillPolishSurface(
        ctx,
        isHoriz ? seg.x - 6 : seg.x - 12,
        isHoriz ? seg.y - 12 : seg.y - 6,
        isHoriz ? seg.w + 12 : seg.w + 24,
        isHoriz ? seg.h + 24 : seg.h + 12,
        'gravel',
        visMinX,
        visMaxX,
        visMinY,
        visMaxY
      );
      fillPolishSurface(ctx, seg.x, seg.y, seg.w, seg.h, 'national_asphalt', visMinX, visMaxX, visMinY, visMaxY);
      ctx.fillStyle = 'rgba(250, 204, 21, 0.85)';
      if (isHoriz) {
        ctx.fillRect(seg.x, seg.y + 6, seg.w, 3);
        ctx.fillRect(seg.x, seg.y + seg.h - 9, seg.w, 3);
      } else {
        ctx.fillRect(seg.x + 6, seg.y, 3, seg.h);
        ctx.fillRect(seg.x + seg.w - 9, seg.y, 3, seg.h);
      }
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.9)';
      ctx.lineWidth = 3;
      ctx.setLineDash([24, 18]);
      ctx.beginPath();
      if (isHoriz) {
        ctx.moveTo(seg.x + 14, seg.y + seg.h / 2);
        ctx.lineTo(seg.x + seg.w - 14, seg.y + seg.h / 2);
      } else {
        ctx.moveTo(seg.x + seg.w / 2, seg.y + 14);
        ctx.lineTo(seg.x + seg.w / 2, seg.y + seg.h - 14);
      }
      ctx.stroke();
      ctx.setLineDash([]);
    }
    // Yellow DW-544 route badge
    ctx.save();
    ctx.fillStyle = '#facc15';
    drawRoundedRect(ctx, 30560 - 44, 10200 - 16, 88, 32, 5);
    ctx.fill();
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#0f172a';
    ctx.font = '900 11px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('DW-544', 30560, 10200 + 4);
    ctx.restore();

    // Urban baseplates for expanded Berlin (DE) & Bratysława (SK)
    ctx.save();
    ctx.fillStyle = 'rgba(51, 65, 85, 0.34)';
    drawRoundedRect(ctx, -7350 + DE_DX, 19250, 6900, 5750, 48);
    ctx.fill();
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.35)';
    ctx.lineWidth = 6;
    ctx.stroke();

    ctx.fillStyle = 'rgba(30, 58, 138, 0.24)';
    drawRoundedRect(ctx, 76450 + SK_DX, 19250 + SK_DY, 6900, 5750, 48);
    ctx.fill();
    ctx.strokeStyle = 'rgba(96, 165, 250, 0.42)';
    ctx.lineWidth = 6;
    ctx.stroke();

    // City district watermarks on the baseplate
    ctx.font = '900 180px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(254, 240, 138, 0.08)';
    ctx.fillText('BERLIN · DE', -3900 + DE_DX, 22240);
    ctx.fillStyle = 'rgba(191, 219, 254, 0.09)';
    ctx.fillText('BRATISLAVA · SK', 79900 + SK_DX, 22240 + SK_DY);
    ctx.restore();

    // Expanded GERMANY & SLOVAKIA road networks
    for (const r of [...GERMANY_ROAD_RECTS, ...SLOVAKIA_ROAD_RECTS]) {
      const isHoriz = r.w >= r.h;
      ctx.fillStyle = '#57534e';
      ctx.fillRect(
        isHoriz ? r.x - 4 : r.x - 10,
        isHoriz ? r.y - 10 : r.y - 4,
        isHoriz ? r.w + 8 : r.w + 20,
        isHoriz ? r.h + 20 : r.h + 8
      );
      ctx.fillStyle = '#263140';
      ctx.fillRect(r.x, r.y, r.w, r.h);
      ctx.fillStyle = 'rgba(248, 250, 252, 0.56)';
      if (isHoriz) {
        ctx.fillRect(r.x, r.y + 5, r.w, 2.5);
        ctx.fillRect(r.x, r.y + r.h - 7.5, r.w, 2.5);
      } else {
        ctx.fillRect(r.x + 5, r.y, 2.5, r.h);
        ctx.fillRect(r.x + r.w - 7.5, r.y, 2.5, r.h);
      }
      ctx.strokeStyle = 'rgba(248, 250, 252, 0.62)';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([22, 18]);
      ctx.beginPath();
      if (isHoriz) {
        ctx.moveTo(r.x + 12, r.y + r.h / 2);
        ctx.lineTo(r.x + r.w - 12, r.y + r.h / 2);
      } else {
        ctx.moveTo(r.x + r.w / 2, r.y + 12);
        ctx.lineTo(r.x + r.w / 2, r.y + r.h - 12);
      }
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Regional Dirt Farm Tracks (Złotopolice & Sosnowa)
    for (const dt of [
      DIRT_ZLOTOPOLICE_NORTH_RECT,
      DIRT_ZLOTOPOLICE_FARM_RECT,
      DIRT_SOSNOWA_SOUTH_RECT,
      DIRT_SOSNOWA_WOODS_RECT,
    ]) {
      ctx.fillStyle = '#926c44';
      drawRoundedRect(ctx, dt.x, dt.y, dt.w, dt.h, 12);
      ctx.fill();
      ctx.strokeStyle = 'rgba(120, 75, 34, 0.52)';
      ctx.lineWidth = 3.5;
      ctx.strokeRect(dt.x + 8, dt.y + 8, dt.w - 16, dt.h - 16);
    }

    // All Regional Toll Booths (A2 & A1)
    for (const tb of WORLD_TOLL_BOOTHS) {
      if (tb.id === 'toll_a2_west' || tb.id === 'toll_a2_east') continue; // Already drawn on A2 above
      ctx.save();
      ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
      drawRoundedRect(ctx, tb.rect.x, tb.rect.y, tb.rect.w, tb.rect.h, 8);
      ctx.fill();
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      for (const ix of [tb.rect.x + 12, tb.rect.x + 82, tb.rect.x + 152, tb.rect.x + 234, tb.rect.x + tb.rect.w - 26]) {
        ctx.fillStyle = '#cbd5e1';
        drawRoundedRect(ctx, ix, tb.rect.y + 24, 14, tb.rect.h - 48, 4);
        ctx.fill();
      }
      ctx.fillStyle = '#facc15';
      ctx.font = '900 12px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`🛣️ ${tb.name} · e-TOLL (${tb.feePln} ZŁ)`, tb.rect.x + tb.rect.w / 2, tb.rect.y - 10);
      ctx.restore();
    }

    // ------------------------------------------------------------------------
    // FAR-EAST STRAIGHT BORDER HIGHWAY, INTERNATIONAL BORDER CROSSING PLAZA,
    // QUEUED VEHICLES, RANDOM FULL INSPECTION BAY & FOREIGN DROP-OFF HUB
    // ------------------------------------------------------------------------
    {
      ctx.save();
      const bh = BORDER_HIGHWAY_RECT;
      // 1. Long dead-straight border approach & foreign road (44960..56400)
      ctx.fillStyle = '#57534e';
      ctx.fillRect(bh.x - 10, bh.y - 18, bh.w + 30, bh.h + 36);
      ctx.fillStyle = '#1f2937';
      ctx.fillRect(bh.x, bh.y, bh.w, bh.h);

      // Edge lines
      ctx.fillStyle = 'rgba(248, 250, 252, 0.78)';
      ctx.fillRect(bh.x, bh.y + 10, bh.w, 3);
      ctx.fillRect(bh.x, bh.y + bh.h - 13, bh.w, 3);

      // Lane separators aligned to southern Slovakia D1 highway
      ctx.strokeStyle = 'rgba(248, 250, 252, 0.56)';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([28, 22]);
      for (const ly of [bh.y + 52, bh.y + 96, bh.y + 224, bh.y + 268]) {
        ctx.beginPath();
        ctx.moveTo(bh.x + 20, ly);
        ctx.lineTo(bh.x + bh.w - 20, ly);
        ctx.stroke();
      }
      ctx.setLineDash([]);

      // Median strip (broken open inside plaza & turnaround)
      const plStart = BORDER_PLAZA_RECT.x;
      const plEnd = BORDER_PLAZA_RECT.x + BORDER_PLAZA_RECT.w;
      const trStart = BORDER_TURNAROUND_RECT.x;
      for (const [m1, m2] of [
        [bh.x, plStart - 40],
        [plEnd + 40, trStart - 40],
      ]) {
        if (m2 <= m1) continue;
        ctx.fillStyle = '#365314';
        ctx.fillRect(m1, bh.y + 140, m2 - m1, 40);
        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(m1, bh.y + 146, m2 - m1, 4);
        ctx.fillRect(m1, bh.y + 170, m2 - m1, 4);
      }

      // Red/white approach rumble strips before border queue
      for (let rx = plStart - 1660; rx < plStart - 60; rx += 90) {
        ctx.fillStyle = Math.floor(rx) % 180 === 0 ? 'rgba(239,68,68,0.5)' : 'rgba(248,250,252,0.45)';
        ctx.fillRect(rx, bh.y + 150, 48, 20);
      }

      // Road stencils / distance paint along straight border corridor (SŁOWACJA / E30)
      ctx.fillStyle = 'rgba(255,255,255,0.42)';
      ctx.font = '900 18px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      for (const [sx, txt] of [
        [bh.x + 560, '→ SŁOWACJA · GRANICA'],
        [plStart - 1100, '→ ODPRAWA CELNA · ZWOLNIJ'],
        [plStart - 420, 'KOLEJKA GRANICZNA · 30'],
        [plEnd + 580, 'SŁOWACJA · STREFA E30'],
      ] as Array<[number, string]>) {
        ctx.fillText(txt, sx, bh.y + 245);
      }

      // Turnaround loop at far eastern end of the road
      const tr = BORDER_TURNAROUND_RECT;
      ctx.fillStyle = '#1f2937';
      drawRoundedRect(ctx, tr.x, tr.y, tr.w, tr.h, 80);
      ctx.fill();
      ctx.strokeStyle = 'rgba(250,204,21,0.72)';
      ctx.lineWidth = 4;
      drawRoundedRect(ctx, tr.x + 12, tr.y + 12, tr.w - 24, tr.h - 24, 70);
      ctx.stroke();
      ctx.fillStyle = '#334155';
      drawRoundedRect(ctx, tr.x + 140, tr.y + 150, tr.w - 280, tr.h - 300, 40);
      ctx.fill();
      ctx.fillStyle = '#facc15';
      ctx.font = '900 16px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('↺ NAWRÓT', tr.x + tr.w / 2, tr.y + tr.h / 2 + 6);

      // 2. Massive Border Crossing Terminal Plaza (51300..53600)
      const pl = BORDER_PLAZA_RECT;
      ctx.fillStyle = '#475569';
      drawRoundedRect(ctx, pl.x, pl.y, pl.w, pl.h, 18);
      ctx.fill();
      ctx.fillStyle = '#273142';
      ctx.fillRect(pl.x, SK_D1_Y_TOP - 8, pl.w, 336);
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 4;
      drawRoundedRect(ctx, pl.x, pl.y, pl.w, pl.h, 18);
      ctx.stroke();

      // Painted international border line (dashed red/white/green divider)
      for (let by = pl.y + 10; by < pl.y + pl.h - 10; by += 28) {
        ctx.fillStyle = (Math.floor(by / 28) % 2 === 0) ? '#ef4444' : '#ffffff';
        ctx.fillRect(BORDER_FOREIGN_START_X - 4, by, 8, 18);
      }

      // North Random Full Inspection Bay (Kontrola Szczegółowa / Wyrywkowa)
      const bay = BORDER_INSPECTION_BAY_RECT;
      ctx.fillStyle = '#1e293b';
      drawRoundedRect(ctx, bay.x, bay.y, bay.w, bay.h, 10);
      ctx.fill();
      // Diagonal amber hazard hatching on bay border
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 3;
      drawRoundedRect(ctx, bay.x + 2, bay.y + 2, bay.w - 4, bay.h - 4, 10);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.25)';
      ctx.lineWidth = 6;
      for (let hx = bay.x + 20; hx < bay.x + bay.w - 20; hx += 64) {
        ctx.beginPath();
        ctx.moveTo(hx, bay.y + 4);
        ctx.lineTo(hx + 28, bay.y + 34);
        ctx.stroke();
      }
      // X-Ray Scanner Arch in inspection bay
      const scanX = bay.x + 680;
      ctx.fillStyle = '#0284c7';
      drawRoundedRect(ctx, scanX - 24, bay.y + 14, 48, bay.h - 28, 6);
      ctx.fill();
      ctx.fillStyle = 'rgba(56, 189, 248, 0.35)';
      ctx.fillRect(scanX - 10, bay.y + 26, 20, bay.h - 52);
      ctx.fillStyle = '#e0f2fe';
      ctx.font = '900 10px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('SKANER RTG', scanX, bay.y + 12);

      // Inspection desks & traffic cones
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(bay.x + 360, bay.y + 16, 110, 24);
      ctx.fillStyle = '#f97316';
      for (const cx of [bay.x + 120, bay.x + 220, bay.x + 920, bay.x + 1040, bay.x + 1180]) {
        ctx.beginPath();
        ctx.arc(cx, bay.y + bay.h - 14, 6, 0, Math.PI * 2);
        ctx.fill();
      }

      // Sign banner above inspection bay
      ctx.fillStyle = 'rgba(15,23,42,0.92)';
      drawRoundedRect(ctx, bay.x + 180, bay.y - 34, 960, 26, 6);
      ctx.fill();
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 2;
      drawRoundedRect(ctx, bay.x + 180, bay.y - 34, 960, 26, 6);
      ctx.stroke();
      ctx.fillStyle = '#fde047';
      ctx.font = '900 12px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('⚠️ ZATOKA KONTROLI SZCZEGÓŁOWEJ / WYRYWKOWEJ (REWIZJA BAGAŻU I POJAZDU)', bay.x + bay.w / 2, bay.y - 16);

      // South Customs / Seized Vehicles Bay
      const sp = BORDER_SOUTH_PARKING_RECT;
      ctx.fillStyle = '#1e293b';
      drawRoundedRect(ctx, sp.x, sp.y, sp.w, sp.h, 10);
      ctx.fill();
      ctx.strokeStyle = 'rgba(148,163,184,0.6)';
      ctx.lineWidth = 2;
      for (let lx = sp.x + 160; lx < sp.x + sp.w - 40; lx += 180) {
        ctx.beginPath();
        ctx.moveTo(lx, sp.y + 18);
        ctx.lineTo(lx, sp.y + sp.h - 18);
        ctx.stroke();
      }
      ctx.fillStyle = '#cbd5e1';
      ctx.font = '800 11px "Plus Jakarta Sans", sans-serif';
      ctx.fillText('PARKING CELNY / TIR / POJAZDY ZATRZYMANE', sp.x + sp.w / 2, sp.y + sp.h - 10);

      // 3. Border Check Booths & Red/White Boom Barriers across main lanes
      const boothLineX = BORDER_CHECKPOINT_LINE_X;
      const boothYs = [bh.y - 8, bh.y + 52, bh.y + 138, bh.y + 186, bh.y + 228, bh.y + 270, bh.y + 312];
      for (let bi = 0; bi < boothYs.length; bi++) {
        const by = boothYs[bi];
        if (bi === 2 || bi === 3) {
          // Larger guard island booth in median
          ctx.fillStyle = '#0f172a';
          drawRoundedRect(ctx, boothLineX - 24, by - 14, 48, 28, 5);
          ctx.fill();
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 1.5;
          drawRoundedRect(ctx, boothLineX - 24, by - 14, 48, 28, 5);
          ctx.stroke();
        } else {
          ctx.fillStyle = '#1e293b';
          drawRoundedRect(ctx, boothLineX - 18, by - 7, 36, 14, 3);
          ctx.fill();
          // Boom barrier across lane
          const armOpen = bi === 4 ? ((Math.sin(nowSec * 0.55) > 0.2) ? 0.85 : 0) : 0.15;
          ctx.save();
          ctx.translate(boothLineX + 18, by + 10);
          ctx.rotate(-armOpen * 0.85);
          ctx.fillStyle = '#ef4444';
          ctx.fillRect(0, -2, 34, 4);
          ctx.fillStyle = '#f8fafc';
          ctx.fillRect(8, -2, 9, 4);
          ctx.fillRect(24, -2, 8, 4);
          ctx.restore();
        }
      }

      // Flashing amber border beacons
      const strobeOn = Math.floor(nowSec * 4) % 2 === 0;
      for (const beaconY of [12400, 12580, 12758, 12260]) {
        ctx.fillStyle = strobeOn ? '#facc15' : '#38bdf8';
        ctx.beginPath();
        ctx.arc(boothLineX, beaconY, strobeOn ? 7 : 5, 0, Math.PI * 2);
        ctx.fill();
        if (strobeOn) {
          ctx.fillStyle = 'rgba(250, 204, 21, 0.28)';
          ctx.beginPath();
          ctx.arc(boothLineX, beaconY, 22, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Translucent Overhead Customs Canopy
      ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
      drawRoundedRect(ctx, boothLineX - 125, A2_Y_TOP - 20, 250, 360, 12);
      ctx.fill();
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 3;
      drawRoundedRect(ctx, boothLineX - 125, A2_Y_TOP - 20, 250, 360, 12);
      ctx.stroke();

      ctx.fillStyle = '#f8fafc';
      ctx.font = '900 13px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('🛃 PRZEJŚCIE GRANICZNE WSCHÓD', boothLineX, A2_Y_TOP + 150);
      ctx.fillStyle = '#38bdf8';
      ctx.font = '800 10.5px "Plus Jakarta Sans", sans-serif';
      ctx.fillText('KONTROLA DOKUMENTÓW · SG / KAS', boothLineX, A2_Y_TOP + 168);

      // Lane arrows (green / amber) painted in front of canopy
      ctx.font = '900 12px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = '#22c55e';
      ctx.fillText('ODPRAWA →', boothLineX - 190, A2_EB_LANES[0] + 4);
      ctx.fillStyle = '#facc15';
      ctx.fillText('KOLEJKA →', boothLineX - 190, A2_EB_LANES[1] + 4);
      ctx.fillStyle = '#f97316';
      ctx.fillText('TIR / CELNA →', boothLineX - 190, A2_EB_LANES[2] + 4);

      // 4. Queued Cars & Animated Cars Pulling Into Random Inspection Bay
      const queueVehicles = getBorderQueueVisualVehicles(nowSec);
      for (const qv of queueVehicles) {
        ctx.save();
        ctx.translate(qv.x, qv.y);
        ctx.rotate(qv.angle);
        // Drop shadow
        ctx.fillStyle = 'rgba(0,0,0,0.42)';
        drawRoundedRect(ctx, -qv.len / 2 + 2, -qv.w / 2 + 3, qv.len, qv.w, qv.kind === 'tir' ? 4 : 6);
        ctx.fill();
        // Body
        ctx.fillStyle = qv.color;
        drawRoundedRect(ctx, -qv.len / 2, -qv.w / 2, qv.len, qv.w, qv.kind === 'tir' ? 4 : 6);
        ctx.fill();
        // Windshield / cab
        if (qv.kind === 'tir') {
          ctx.fillStyle = '#1e293b';
          ctx.fillRect(qv.len / 2 - 20, -qv.w / 2 + 2, 18, qv.w - 4);
          ctx.fillStyle = '#e2e8f0';
          ctx.fillRect(-qv.len / 2 + 2, -qv.w / 2 + 2, qv.len - 26, qv.w - 4);
        } else {
          ctx.fillStyle = 'rgba(15,23,42,0.78)';
          drawRoundedRect(ctx, -qv.len * 0.12, -qv.w * 0.36, qv.len * 0.42, qv.w * 0.72, 3);
          ctx.fill();
        }
        // Police / customs roof lightbar
        if (qv.kind === 'police') {
          const pOn = Math.floor(nowSec * 8 + qv.x) % 2 === 0;
          ctx.fillStyle = pOn ? '#3b82f6' : '#ef4444';
          ctx.fillRect(-4, -qv.w * 0.36, 8, qv.w * 0.36);
          ctx.fillStyle = pOn ? '#ef4444' : '#3b82f6';
          ctx.fillRect(-4, 0, 8, qv.w * 0.36);
        }
        // Headlights
        ctx.fillStyle = 'rgba(254, 249, 195, 0.9)';
        ctx.fillRect(qv.len / 2 - 2, -qv.w / 2 + 2, 2.5, 4);
        ctx.fillRect(qv.len / 2 - 2, qv.w / 2 - 6, 2.5, 4);
        // Brake lights
        if (qv.brakeLight) {
          ctx.fillStyle = '#ef4444';
          ctx.fillRect(-qv.len / 2 - 1, -qv.w / 2 + 2, 3, 5);
          ctx.fillRect(-qv.len / 2 - 1, qv.w / 2 - 7, 3, 5);
        }
        ctx.restore();
      }

      // 5. Foreign Drop-off Warehouse Compound & Delivery Trigger Pad (54450..55370)
      const dc = BORDER_DROPOFF_COMPOUND_RECT;
      const dp = BORDER_DROPOFF_PAD_RECT;
      ctx.fillStyle = '#334155';
      drawRoundedRect(ctx, dc.x, dc.y, dc.w, dc.h, 12);
      ctx.fill();
      // Warehouse building
      ctx.fillStyle = '#0f172a';
      drawRoundedRect(ctx, dc.x + 120, dc.y + 20, 680, 210, 8);
      ctx.fill();
      ctx.strokeStyle = '#10b981';
      ctx.lineWidth = 3;
      drawRoundedRect(ctx, dc.x + 120, dc.y + 20, 680, 210, 8);
      ctx.stroke();
      ctx.fillStyle = '#6ee7b7';
      ctx.font = '900 18px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('📦 MAGAZYN ODBIORU · ZA GRANICĄ', dc.x + dc.w / 2, dc.y + 116);
      ctx.fillStyle = '#cbd5e1';
      ctx.font = '700 12px "Plus Jakarta Sans", sans-serif';
      ctx.fillText('Skup hurtowych partii (.onion) — duża wypłata gotówką', dc.x + dc.w / 2, dc.y + 142);

      // Pulsing drop-off pad
      const padPulse = 0.28 + Math.sin(nowSec * 3.5) * 0.14;
      ctx.fillStyle = `rgba(16, 185, 129, ${padPulse})`;
      drawRoundedRect(ctx, dp.x, dp.y, dp.w, dp.h, 12);
      ctx.fill();
      ctx.strokeStyle = '#34d399';
      ctx.lineWidth = 3;
      ctx.setLineDash([14, 10]);
      drawRoundedRect(ctx, dp.x, dp.y, dp.w, dp.h, 12);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#ecfdf5';
      ctx.font = '900 14px "Plus Jakarta Sans", sans-serif';
      ctx.fillText('💰 STREFA ODBIORU TOWARU (ZATRZYMAJ SIĘ)', dp.x + dp.w / 2, dp.y + 44);

      ctx.restore();
    }

    // Highway Viaducts / Overpasses (WORLD_VIADUCTS)
    for (const vd of WORLD_VIADUCTS) {
      ctx.save();
      ctx.fillStyle = 'rgba(0, 0, 0, 0.34)';
      drawRoundedRect(ctx, vd.rect.x + 8, vd.rect.y + 10, vd.rect.w, vd.rect.h, 8);
      ctx.fill();
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 6;
      ctx.strokeRect(vd.rect.x, vd.rect.y, vd.rect.w, vd.rect.h);
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2;
      ctx.strokeRect(vd.rect.x + 4, vd.rect.y + 4, vd.rect.w - 8, vd.rect.h - 8);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
      drawRoundedRect(ctx, vd.rect.x + vd.rect.w / 2 - 140, vd.rect.y - 26, 280, 20, 4);
      ctx.fill();
      ctx.fillStyle = '#e0f2fe';
      ctx.font = '800 9.5px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`🌉 ${vd.name}`, vd.rect.x + vd.rect.w / 2, vd.rect.y - 12);
      ctx.restore();
    }
  }

  // Rural North Link connecting Wieś Lipowa (DK-92) <-> Wieś Brzozówka (narrower rural asphalt + pedestrian path + roadside ditches!)
  {
    const rl = RURAL_NORTH_LINK_RECT;
    ctx.fillStyle = '#3f6212';
    ctx.fillRect(rl.x + 20, rl.y - 40, rl.w - 40, 12);
    ctx.fillRect(rl.x + 20, rl.y + rl.h + 12, rl.w - 40, 12);
    ctx.fillStyle = '#451a03';
    ctx.fillRect(rl.x + 20, rl.y - 36, rl.w - 40, 4);
    ctx.fillRect(rl.x + 20, rl.y + rl.h + 16, rl.w - 40, 4);

    // Pedestrian sidewalk / ciąg pieszy along north edge of rural connector (Image 1 texture)
    drawPolishSidewalkHorizontal(ctx, rl.x + 12, rl.y - 24, rl.w - 24, 20, 'bottom', visMinX, visMaxX, visMinY, visMaxY, true);

    fillPolishSurface(ctx, rl.x, rl.y - 4, rl.w, rl.h + 12, 'gravel', visMinX, visMaxX, visMinY, visMaxY);
    fillPolishSurface(ctx, rl.x, rl.y + 12, rl.w, rl.h - 24, 'worn_asphalt', visMinX, visMaxX, visMinY, visMaxY);
    drawPolishRoadWearOverlay(ctx, rl.x, rl.y + 12, rl.w, rl.h - 24, true, 'heavy', visMinX, visMaxX, visMinY, visMaxY);
    ctx.fillStyle = 'rgba(248,250,252,0.58)';
    ctx.fillRect(rl.x, rl.y + 16, rl.w, 2.2);
    ctx.fillRect(rl.x, rl.y + rl.h - 18.2, rl.w, 2.2);
    ctx.strokeStyle = 'rgba(248, 250, 252, 0.62)';
    ctx.lineWidth = 2.4;
    ctx.setLineDash([20, 16]);
    ctx.beginPath();
    ctx.moveTo(rl.x + 12, rl.y + rl.h / 2);
    ctx.lineTo(rl.x + rl.w - 12, rl.y + rl.h / 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // 5. VILLAGE ROADWAYS, NOWE MIASTO AVENUES, INDUSTRIAL AVE, COASTAL DW-214, GRYFÓW-ZDRÓJ & MOUNTAIN PASS
  for (const vs of [VILLAGE_STREET_RECT, VILLAGE2_STREET_RECT, VILLAGE3_STREET_RECT]) {
    ctx.fillStyle = '#3f6212';
    ctx.fillRect(vs.x + 40, vs.y - 52, vs.w - 80, 10);
    ctx.fillRect(vs.x + 40, vs.y + vs.h + 42, vs.w - 80, 10);
    ctx.fillStyle = '#451a03';
    ctx.fillRect(vs.x + 40, vs.y - 49, vs.w - 80, 4);
    ctx.fillRect(vs.x + 40, vs.y + vs.h + 45, vs.w - 80, 4);
  }
  for (const vs of [
    VILLAGE_STREET_RECT,
    VILLAGE2_STREET_RECT,
    VILLAGE3_STREET_RECT,
    EAST_CITY_MAIN_AVE_RECT,
    EAST_CITY_BLVD_RECT,
    EAST_CITY_SOUTH_AVE_RECT,
    INDUSTRIAL_AVE_RECT,
    COASTAL_DW214_NORTH_RECT,
    COASTAL_DW214_SOUTH_RECT,
    GRYFOW_MAIN_STREET_RECT,
    MOUNTAIN_PASS_ROAD_RECT,
  ]) {
    const isVillageRoad =
      vs === VILLAGE_STREET_RECT ||
      vs === VILLAGE2_STREET_RECT ||
      vs === VILLAGE3_STREET_RECT ||
      vs === GRYFOW_MAIN_STREET_RECT ||
      vs === MOUNTAIN_PASS_ROAD_RECT;
    const isIndustrial = vs === INDUSTRIAL_AVE_RECT;
    const isHistoricMarketRoad = vs === GRYFOW_MAIN_STREET_RECT;
    const swH = isVillageRoad ? 30 : 38;
    const crossingVerts = [WEST_RING_RECT, ...REGIONAL_VERT_ROADS].filter(
      (vr) => vr.x < vs.x + vs.w + 36 && vr.x + vr.w > vs.x - 36 && vr.y < vs.y + vs.h + 44 && vr.y + vr.h > vs.y - 44
    );
    const northCutBands: Array<[number, number]> = crossingVerts
      .filter((vr) => vr.y < vs.y - 4)
      .map((vr) => [vr.x, vr.x + vr.w]);
    const southCutBands: Array<[number, number]> = crossingVerts
      .filter((vr) => vr.y + vr.h > vs.y + vs.h + 4)
      .map((vr) => [vr.x, vr.x + vr.w]);
    const roadCutBands: Array<[number, number]> = crossingVerts.map((vr) => [vr.x - 42, vr.x + vr.w + 42]);
    for (const rbt of WORLD_ROUNDABOUTS) {
      if (Math.abs(rbt.y - (vs.y + vs.h / 2)) < rbt.outerRadius + 40) {
        northCutBands.push([rbt.x - rbt.outerRadius - 8, rbt.x + rbt.outerRadius + 8]);
        southCutBands.push([rbt.x - rbt.outerRadius - 8, rbt.x + rbt.outerRadius + 8]);
        roadCutBands.push([rbt.x - rbt.outerRadius - 18, rbt.x + rbt.outerRadius + 18]);
      }
    }
    if (vs === INDUSTRIAL_AVE_RECT) {
      roadCutBands.push([WEST_RING_RECT.x - 16, WEST_RING_RECT.x + WEST_RING_RECT.w + 16]);
    }
    const northSidewalkSpans = subtractAxisIntervals(vs.x, vs.x + vs.w, northCutBands);
    const southSidewalkSpans = subtractAxisIntervals(vs.x, vs.x + vs.w, southCutBands);
    const horizRoadSpans = subtractAxisIntervals(vs.x, vs.x + vs.w, roadCutBands);

    for (const [sx, ex] of northSidewalkSpans) {
      drawPolishSidewalkHorizontal(ctx, sx, vs.y - swH, ex - sx, swH, 'bottom', visMinX, visMaxX, visMinY, visMaxY, true);
    }
    for (const [sx, ex] of southSidewalkSpans) {
      drawPolishSidewalkHorizontal(ctx, sx, vs.y + vs.h, ex - sx, swH, 'top', visMinX, visMaxX, visMinY, visMaxY, true);
    }

    const ry = vs.y + (isVillageRoad ? 8 : 0);
    const rh = vs.h - (isVillageRoad ? 16 : 0);
    const surface = isHistoricMarketRoad
      ? 'cobble_granite'
      : isIndustrial
        ? 'concrete_slabs'
        : isVillageRoad
          ? 'worn_asphalt'
          : 'urban_asphalt';
    fillPolishSurface(ctx, vs.x, ry, vs.w, rh, surface, visMinX, visMaxX, visMinY, visMaxY);
    if (!isHistoricMarketRoad && !isIndustrial) {
      for (const [sx, ex] of horizRoadSpans) {
        drawPolishRoadWearOverlay(
          ctx,
          sx,
          ry,
          ex - sx,
          rh,
          true,
          isVillageRoad ? 'heavy' : 'medium',
          visMinX,
          visMaxX,
          visMinY,
          visMaxY
        );
      }
    }
    if (!isVillageRoad && !isIndustrial) {
      for (const [sx, ex] of horizRoadSpans) {
        drawPolishUrbanDrainage(ctx, sx, ry, ex - sx, rh, true, visMinX, visMaxX, visMinY, visMaxY);
      }
    }
    if (!isHistoricMarketRoad) {
      ctx.fillStyle = isIndustrial ? 'rgba(248,250,252,0.52)' : 'rgba(248,250,252,0.62)';
      for (const [sx, ex] of northSidewalkSpans) {
        ctx.fillRect(sx, vs.y + (isVillageRoad ? 12 : 5), ex - sx, 2.5);
      }
      for (const [sx, ex] of southSidewalkSpans) {
        ctx.fillRect(sx, vs.y + vs.h - (isVillageRoad ? 14.5 : 7.5), ex - sx, 2.5);
      }
      ctx.strokeStyle = 'rgba(248, 250, 252, 0.72)';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([20, 16]);
      for (const [sx, ex] of horizRoadSpans) {
        if (ex - sx > 28) {
          ctx.beginPath();
          ctx.moveTo(sx + 12, vs.y + vs.h / 2);
          ctx.lineTo(ex - 12, vs.y + vs.h / 2);
          ctx.stroke();
        }
      }
      ctx.setLineDash([]);
    }
  }

  // ZATOCZKI PRZYDROŻNE (Roadside Lay-bys / Zatoczki kontroli i postoju)
  for (const lb of WORLD_ROADSIDE_LAYBYS) {
    ctx.save();
    ctx.fillStyle = '#2b3444';
    drawRoundedRect(ctx, lb.x, lb.y, lb.w, lb.h, 8);
    ctx.fill();
    ctx.strokeStyle = 'rgba(248, 250, 252, 0.65)';
    ctx.lineWidth = 2;
    ctx.setLineDash([10, 8]);
    ctx.strokeRect(lb.x + 2, lb.y + 2, lb.w - 4, lb.h - 4);
    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(226, 232, 240, 0.78)';
    ctx.font = '800 8px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('🅿️ ZATOCZKA', lb.x + lb.w / 2, lb.y + lb.h / 2 + 3);
    ctx.restore();
  }

  // Clean textured asphalt intersection boxes so sidewalks NEVER cut across north-south arterials or expressway merges
  fillPolishSurface(ctx, S8_X_RIGHT - 18, S8_Y_TOP, 36, S8_Y_BOTTOM - S8_Y_TOP, 'expressway_asphalt', visMinX, visMaxX, visMinY, visMaxY);
  fillPolishSurface(ctx, EAST_CITY_WEST_RING_RECT.x, S8_Y_TOP, EAST_CITY_WEST_RING_RECT.w, S8_Y_BOTTOM - S8_Y_TOP, 'expressway_asphalt', visMinX, visMaxX, visMinY, visMaxY);
  for (const art of [
    EAST_CITY_WEST_RING_RECT,
    EAST_CITY_ARTERIAL_1_RECT,
    EAST_CITY_ARTERIAL_2_RECT,
    EAST_CITY_ARTERIAL_3_RECT,
  ]) {
    // T-junction at Main Ave (south arm only — keep north sidewalk unbroken!)
    fillPolishSurface(ctx, art.x, EAST_CITY_MAIN_AVE_RECT.y, art.w, EAST_CITY_MAIN_AVE_RECT.h + 38, 'urban_asphalt', visMinX, visMaxX, visMinY, visMaxY);
    fillPolishSurface(ctx, art.x, EAST_CITY_BLVD_RECT.y - 38, art.w, EAST_CITY_BLVD_RECT.h + 76, 'urban_asphalt', visMinX, visMaxX, visMinY, visMaxY);
  }
  for (const art of [
    COASTAL_PROMENADE_CONNECTOR_1_RECT,
    COASTAL_PROMENADE_CONNECTOR_2_RECT,
  ]) {
    fillPolishSurface(ctx, art.x, COASTAL_DW214_NORTH_RECT.y - 38, art.w, COASTAL_DW214_NORTH_RECT.h + 76, 'urban_asphalt', visMinX, visMaxX, visMinY, visMaxY);
    fillPolishSurface(ctx, art.x, COASTAL_DW214_SOUTH_RECT.y - 38, art.w, COASTAL_DW214_SOUTH_RECT.h + 76, 'urban_asphalt', visMinX, visMaxX, visMinY, visMaxY);
  }
  fillPolishSurface(
    ctx,
    EAST_CITY_WEST_RING_RECT.x,
    EAST_CITY_SOUTH_AVE_RECT.y - 38,
    EAST_CITY_WEST_RING_RECT.w,
    EAST_CITY_SOUTH_AVE_RECT.h + 38,
    'urban_asphalt',
    visMinX,
    visMaxX,
    visMinY,
    visMaxY
  );
  for (const art of [EAST_CITY_ARTERIAL_1_RECT, EAST_CITY_ARTERIAL_2_RECT, EAST_CITY_ARTERIAL_3_RECT]) {
    fillPolishSurface(ctx, art.x, EAST_CITY_SOUTH_AVE_RECT.y - 38, art.w, EAST_CITY_SOUTH_AVE_RECT.h + 76, 'urban_asphalt', visMinX, visMaxX, visMinY, visMaxY);
  }
  fillPolishSurface(ctx, VILLAGE_FEEDER_RECT.x, VILLAGE_STREET_RECT.y, VILLAGE_FEEDER_RECT.w, VILLAGE_STREET_RECT.h + 36, 'gravel', visMinX, visMaxX, visMinY, visMaxY);
  fillPolishSurface(ctx, VILLAGE2_FEEDER_RECT.x, VILLAGE2_STREET_RECT.y, VILLAGE2_FEEDER_RECT.w, VILLAGE2_STREET_RECT.h + 36, 'gravel', visMinX, visMaxX, visMinY, visMaxY);
  fillPolishSurface(ctx, DK92_RECT.x, VILLAGE_STREET_RECT.y - 4, DK92_RECT.w, VILLAGE_STREET_RECT.h + 40, 'national_asphalt', visMinX, visMaxX, visMinY, visMaxY);
  fillPolishSurface(ctx, DK50_RECT.x, VILLAGE2_STREET_RECT.y, DK50_RECT.w, VILLAGE2_STREET_RECT.h + 36, 'national_asphalt', visMinX, visMaxX, visMinY, visMaxY);
  fillPolishSurface(ctx, DK50_RECT.x, VILLAGE3_STREET_RECT.y - 34, DK50_RECT.w, VILLAGE3_STREET_RECT.h + 68, 'national_asphalt', visMinX, visMaxX, visMinY, visMaxY);
  fillPolishSurface(
    ctx,
    EAST_CITY_ARTERIAL_1_RECT.x,
    VILLAGE3_STREET_RECT.y - 34,
    EAST_CITY_ARTERIAL_1_RECT.w,
    VILLAGE3_STREET_RECT.h + 68,
    'urban_asphalt',
    visMinX,
    visMaxX,
    visMinY,
    visMaxY
  );
  // Clear intersections for Industrial Ave, Gryfów-Zdrój & Mountain Pass
  fillPolishSurface(ctx, WEST_RING_RECT.x, INDUSTRIAL_AVE_RECT.y - 38, WEST_RING_RECT.w, INDUSTRIAL_AVE_RECT.h + 76, 'national_asphalt', visMinX, visMaxX, visMinY, visMaxY);
  fillPolishSurface(ctx, S5_RECT.x, INDUSTRIAL_AVE_RECT.y - 38, S5_RECT.w, INDUSTRIAL_AVE_RECT.h + 76, 'expressway_asphalt', visMinX, visMaxX, visMinY, visMaxY);
  for (const mtnNs of [DK47_MOUNTAIN_WEST_RECT, MOUNTAIN_SWITCHBACK_MID_RECT, DW960_MOUNTAIN_EAST_RECT]) {
    fillPolishSurface(ctx, mtnNs.x, GRYFOW_MAIN_STREET_RECT.y - 34, mtnNs.w, GRYFOW_MAIN_STREET_RECT.h + 68, 'cobble_granite', visMinX, visMaxX, visMinY, visMaxY);
    fillPolishSurface(ctx, mtnNs.x, MOUNTAIN_PASS_ROAD_RECT.y - 34, mtnNs.w, MOUNTAIN_PASS_ROAD_RECT.h + 68, 'national_asphalt', visMinX, visMaxX, visMinY, visMaxY);
  }

  // Varied Junction Topologies: rounded curb aprons, channelized islands (P-21), T/Y/skewed accents, grade-separated ramps
  for (const top of ROAD_JUNCTION_TOPOLOGIES) {
    if (
      top.x + top.halfW + 180 < visMinX ||
      top.x - top.halfW - 180 > visMaxX ||
      top.y + top.halfH + 180 < visMinY ||
      top.y - top.halfH - 180 > visMaxY
    ) {
      continue;
    }
    if (top.kind === 'roundabout') continue;
    ctx.save();
    ctx.translate(top.x, top.y);
    // Corner curb fillets smoothing rectangular intersection transitions (only on existing intersection corners!)
    const hasNorthCorner = top.arms.includes('N') && !NO_NORTH_ARM_JUNCTION_IDS.has(top.id);
    const hasSouthCorner = top.arms.includes('S') && !NO_SOUTH_ARM_JUNCTION_IDS.has(top.id);
    const hasWestCorner = top.arms.includes('W');
    const hasEastCorner = top.arms.includes('E');
    const rFill = Math.min(28, top.cornerRadiusPx);
    if (rFill >= 12) {
      ctx.strokeStyle = 'rgba(203, 213, 225, 0.34)';
      ctx.lineWidth = 2.0;
      const hw = top.halfW;
      const hh = top.halfH;
      const corners: Array<[number, number]> = [];
      if (hasWestCorner && hasNorthCorner) corners.push([-1, -1]);
      if (hasEastCorner && hasNorthCorner) corners.push([1, -1]);
      if (hasWestCorner && hasSouthCorner) corners.push([-1, 1]);
      if (hasEastCorner && hasSouthCorner) corners.push([1, 1]);
      for (const [cxS, cyS] of corners) {
        ctx.beginPath();
        ctx.moveTo(cxS * (hw + rFill), cyS * hh);
        ctx.quadraticCurveTo(cxS * hw, cyS * hh, cxS * hw, cyS * (hh + rFill));
        ctx.stroke();
      }
    }
    // Channelized islands (P-21 chevron separators) on major expressway / arterial nodes
    if (top.hasChannelizingIsland) {
      ctx.fillStyle = 'rgba(148, 163, 184, 0.24)';
      ctx.strokeStyle = 'rgba(248, 250, 252, 0.72)';
      ctx.lineWidth = 1.6;
      for (const side of [-1, 1]) {
        const ix = side * (top.halfW + 46);
        drawRoundedRect(ctx, ix - 18, -6, 36, 12, 5);
        ctx.fill();
        ctx.stroke();
      }
    }
    if (top.kind === 'skewed_junction' || top.kind === 'y_junction') {
      const skewRad = ((top.skewAngleDeg ?? 18) * Math.PI) / 180;
      ctx.rotate(skewRad * 0.5);
      ctx.strokeStyle = 'rgba(248, 250, 252, 0.28)';
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 8]);
      ctx.beginPath();
      ctx.moveTo(-top.halfW * 0.85, 0);
      ctx.lineTo(top.halfW * 0.85, 0);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    if (top.kind === 'grade_separated_ramp') {
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.35)';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(-top.halfW, -top.halfH * 0.65);
      ctx.bezierCurveTo(-20, -top.halfH * 0.65, 20, top.halfH * 0.65, top.halfW, top.halfH * 0.65);
      ctx.stroke();
    }
    ctx.restore();
  }

  // FORMER ROUNDABOUTS CONVERTED TO FLAT SIGNALIZED INTERSECTION APRONS (zero circular islands!)
  for (const jn of FORMER_ROUNDABOUT_JUNCTIONS) {
    if (
      jn.x + jn.outerRadius + 40 < visMinX ||
      jn.x - jn.outerRadius - 40 > visMaxX ||
      jn.y + jn.outerRadius + 40 < visMinY ||
      jn.y - jn.outerRadius - 40 > visMaxY
    ) {
      continue;
    }
    ctx.save();
    ctx.translate(jn.x, jn.y);
    const half = Math.round(jn.outerRadius * 0.92);
    // Flat rectangular textured asphalt junction pad
    drawRoundedRect(ctx, -half, -half, half * 2, half * 2, 18);
    ctx.save();
    ctx.clip();
    fillPolishSurface(ctx, -half, -half, half * 2, half * 2, 'urban_asphalt');
    ctx.restore();
    // Subtle corner curb arcs
    ctx.strokeStyle = 'rgba(203, 213, 225, 0.55)';
    ctx.lineWidth = 2.2;
    drawRoundedRect(ctx, -half + 3, -half + 3, half * 2 - 6, half * 2 - 6, 16);
    ctx.stroke();
    // Faint dashed interior intersection guide cross lines
    ctx.strokeStyle = 'rgba(248, 250, 252, 0.36)';
    ctx.lineWidth = 1.8;
    ctx.setLineDash([10, 10]);
    ctx.beginPath();
    ctx.moveTo(-half + 12, 0);
    ctx.lineTo(half - 12, 0);
    ctx.moveTo(0, -half + 12);
    ctx.lineTo(0, half - 12);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  // OPERATIONAL POLISH ROUNDABOUTS (Ronda z wyspą środkową, pierścieniem granitowym, P-13 i znakami C-12 + A-7)
  for (const rbt of WORLD_ROUNDABOUTS) {
    if (
      rbt.x + rbt.outerRadius + 110 < visMinX ||
      rbt.x - rbt.outerRadius - 110 > visMaxX ||
      rbt.y + rbt.outerRadius + 110 < visMinY ||
      rbt.y - rbt.outerRadius - 110 > visMaxY
    ) {
      continue;
    }
    ctx.save();
    ctx.translate(rbt.x, rbt.y);

    // Outer flared asphalt carriageway ring
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, rbt.outerRadius + 6, 0, Math.PI * 2);
    ctx.clip();
    fillPolishSurface(
      ctx,
      -(rbt.outerRadius + 8),
      -(rbt.outerRadius + 8),
      (rbt.outerRadius + 8) * 2,
      (rbt.outerRadius + 8) * 2,
      'urban_asphalt'
    );
    ctx.restore();

    // Outer circular curb ring (openings blend cleanly at 4 cardinal arms)
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.72)';
    ctx.lineWidth = 2.6;
    for (let q = 0; q < 4; q++) {
      const a0 = q * (Math.PI / 2) + 0.38;
      const a1 = (q + 1) * (Math.PI / 2) - 0.38;
      ctx.beginPath();
      ctx.arc(0, 0, rbt.outerRadius, a0, a1);
      ctx.stroke();
    }

    // Circulatory dashed lane divider + subtle counterclockwise direction arrows
    const midR = (rbt.islandRadius + 14 + rbt.outerRadius) * 0.5;
    ctx.strokeStyle = 'rgba(248, 250, 252, 0.52)';
    ctx.lineWidth = 1.6;
    ctx.setLineDash([12, 12]);
    ctx.beginPath();
    ctx.arc(0, 0, midR, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = 'rgba(248, 250, 252, 0.62)';
    ctx.font = '900 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let k = 0; k < 4; k++) {
      const a = k * (Math.PI / 2) + Math.PI / 4;
      ctx.save();
      ctx.rotate(a);
      ctx.translate(0, -midR);
      ctx.fillText('↺', 0, 0);
      ctx.restore();
    }

    // Raised granite / cobblestone mountable truck apron around central island
    ctx.fillStyle = '#475569';
    ctx.beginPath();
    ctx.arc(0, 0, rbt.islandRadius + 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 2.2;
    ctx.stroke();

    // Central landscaped green island with decorative ornamental tree/flower ring
    const grassGrad = ctx.createRadialGradient(-8, -8, 6, 0, 0, rbt.islandRadius);
    grassGrad.addColorStop(0, '#22c55e');
    grassGrad.addColorStop(0.75, '#15803d');
    grassGrad.addColorStop(1, '#166534');
    ctx.fillStyle = grassGrad;
    ctx.beginPath();
    ctx.arc(0, 0, rbt.islandRadius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 2.6;
    ctx.stroke();

    // Center ornamental shrub + C-12 blue circle badge
    ctx.fillStyle = '#1e3a8a';
    ctx.beginPath();
    ctx.arc(0, 0, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 12px sans-serif';
    ctx.fillText('↺', 0, 0.5);

    // P-13 Yield shark-tooth lines + A-7/C-12 signage at all 4 entries
    const barR = rbt.outerRadius - 4;
    for (const [bx, by, rot] of [
      [-barR, 24, 0],
      [barR, -24, Math.PI],
      [-24, -barR, Math.PI / 2],
      [24, barR, -Math.PI / 2],
    ] as const) {
      ctx.save();
      ctx.translate(bx, by);
      ctx.rotate(rot);
      ctx.fillStyle = 'rgba(248, 250, 252, 0.9)';
      for (let ty = -14; ty <= 14; ty += 9) {
        ctx.beginPath();
        ctx.moveTo(0, ty - 3.5);
        ctx.lineTo(0, ty + 3.5);
        ctx.lineTo(7, ty);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    ctx.restore();
  }

  // P-12 white STOP bars & pavement "STOP" stencils on controlled minor approaches (`stop_b20`)
  for (const app of ROAD_CONTROLLED_APPROACHES) {
    if (app.signKind !== 'stop_b20') continue;
    if (
      app.stopX + 120 < visMinX ||
      app.stopX - 120 > visMaxX ||
      app.stopY + 120 < visMinY ||
      app.stopY - 120 > visMaxY
    ) {
      continue;
    }
    ctx.save();
    ctx.translate(app.stopX, app.stopY);
    ctx.fillStyle = 'rgba(248, 250, 252, 0.95)';
    if (app.axis === 'ew') {
      ctx.fillRect(-3, -24, 6, 48);
      ctx.font = '900 10px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(248, 250, 252, 0.78)';
      ctx.fillText('STOP', -app.dir * 26, 0);
    } else {
      ctx.fillRect(-24, -3, 48, 6);
      ctx.font = '900 10px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(248, 250, 252, 0.78)';
      ctx.fillText('STOP', 0, -app.dir * 22);
    }
    ctx.restore();
  }

  // Dirt Farm Track (Droga Polna / Gruntowa w Lipowej — authentic wheel ruts, center grass & mud when raining)
  {
    const dr = VILLAGE_DIRT_ROAD_RECT;
    const dc = VILLAGE_DIRT_CONNECTOR_RECT;
    drawPolishDirtRoad(ctx, dc.x, dc.y, dc.w, dc.h, false);
    drawPolishDirtRoad(ctx, dr.x, dr.y, dr.w, dr.h, true);
    if (rainIntensity > 0.15) {
      const mudAlpha = Math.min(0.42, rainIntensity * 0.4);
      ctx.fillStyle = `rgba(62, 42, 22, ${mudAlpha})`;
      ctx.fillRect(dc.x, dc.y, dc.w, dc.h);
      ctx.fillRect(dr.x, dr.y, dr.w, dr.h);
    }
  }

  // PRZEJAZDY KOLEJOWE (Railway Level Crossings z krzyżem św. Andrzeja i biało-czerwonymi rogatkami)
  const railCrossings: Array<{
    cx: number;
    cy: number;
    verticalTrack: boolean;
    span: number;
    roadHalfW: number;
  }> = [
    { cx: 12720 + MC_DX, cy: RURAL_NORTH_LINK_RECT.y + RURAL_NORTH_LINK_RECT.h / 2, verticalTrack: true, span: 440, roadHalfW: 66 },
    { cx: DK92_RECT.x + DK92_RECT.w / 2, cy: 2660 + MC_DY, verticalTrack: false, span: 520, roadHalfW: 66 },
    { cx: 19060 + MC_DX, cy: VILLAGE3_STREET_RECT.y + VILLAGE3_STREET_RECT.h / 2, verticalTrack: true, span: 460, roadHalfW: 66 },
  ];
  for (const rc of railCrossings) {
    ctx.save();
    ctx.fillStyle = '#57534e';
    if (rc.verticalTrack) {
      ctx.fillRect(rc.cx - 26, rc.cy - rc.span / 2, 52, rc.span);
    } else {
      ctx.fillRect(rc.cx - rc.span / 2, rc.cy - 26, rc.span, 52);
    }
    ctx.fillStyle = '#451a03';
    for (let d = -rc.span / 2 + 10; d < rc.span / 2; d += 18) {
      if (rc.verticalTrack) {
        ctx.fillRect(rc.cx - 20, rc.cy + d - 3, 40, 6);
      } else {
        ctx.fillRect(rc.cx + d - 3, rc.cy - 20, 6, 40);
      }
    }
    ctx.fillStyle = '#cbd5e1';
    if (rc.verticalTrack) {
      ctx.fillRect(rc.cx - 12, rc.cy - rc.span / 2, 3, rc.span);
      ctx.fillRect(rc.cx + 9, rc.cy - rc.span / 2, 3, rc.span);
      ctx.fillStyle = 'rgba(248,250,252,0.85)';
      ctx.fillRect(rc.cx - 96, rc.cy - 4, 62, 2.5);
      ctx.fillRect(rc.cx - 96, rc.cy + 1.5, 62, 2.5);
      ctx.fillRect(rc.cx + 34, rc.cy - 4, 62, 2.5);
      ctx.fillRect(rc.cx + 34, rc.cy + 1.5, 62, 2.5);
    } else {
      ctx.fillRect(rc.cx - rc.span / 2, rc.cy - 12, rc.span, 3);
      ctx.fillRect(rc.cx - rc.span / 2, rc.cy + 9, rc.span, 3);
      ctx.fillStyle = 'rgba(248,250,252,0.85)';
      ctx.fillRect(rc.cx - 4, rc.cy - 96, 2.5, 62);
      ctx.fillRect(rc.cx + 1.5, rc.cy - 96, 2.5, 62);
      ctx.fillRect(rc.cx - 4, rc.cy + 34, 2.5, 62);
      ctx.fillRect(rc.cx + 1.5, rc.cy + 34, 2.5, 62);
    }

    const gatePositions = rc.verticalTrack
      ? [
          { gx: rc.cx - 32, gy: rc.cy - rc.roadHalfW - 8, dir: 1 },
          { gx: rc.cx + 32, gy: rc.cy + rc.roadHalfW + 8, dir: -1 },
        ]
      : [
          { gx: rc.cx - rc.roadHalfW - 8, gy: rc.cy - 32, dir: 1 },
          { gx: rc.cx + rc.roadHalfW + 8, gy: rc.cy + 32, dir: -1 },
        ];
    const flashOn = Math.floor(nowSec * 2.5) % 2 === 0;
    for (const gp of gatePositions) {
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(gp.gx - 5, gp.gy - 5, 10, 10);
      for (let s = 0; s < 5; s++) {
        ctx.fillStyle = s % 2 === 0 ? '#f8fafc' : '#dc2626';
        if (rc.verticalTrack) {
          ctx.fillRect(gp.gx + gp.dir * (6 + s * 7), gp.gy - 2.5, 7, 5);
        } else {
          ctx.fillRect(gp.gx - 2.5, gp.gy + gp.dir * (6 + s * 7), 5, 7);
        }
      }
      const kx = gp.gx + (rc.verticalTrack ? -14 * gp.dir : 0);
      const ky = gp.gy + (rc.verticalTrack ? -16 : -18);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.moveTo(kx - 10, ky - 8);
      ctx.lineTo(kx + 10, ky + 8);
      ctx.moveTo(kx - 10, ky + 8);
      ctx.lineTo(kx + 10, ky - 8);
      ctx.stroke();
      ctx.strokeStyle = '#dc2626';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(kx - 10, ky - 8);
      ctx.lineTo(kx - 6, ky - 5);
      ctx.moveTo(kx + 6, ky + 5);
      ctx.lineTo(kx + 10, ky + 8);
      ctx.moveTo(kx - 10, ky + 8);
      ctx.lineTo(kx - 6, ky + 5);
      ctx.moveTo(kx + 6, ky - 5);
      ctx.lineTo(kx + 10, ky - 8);
      ctx.stroke();
      ctx.fillStyle = flashOn ? '#ef4444' : '#7f1d1d';
      ctx.beginPath();
      ctx.arc(kx, ky - 14, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // ZDARZENIA DROGOWE: STREFY ROBÓT DROGOWYCH + ZEPSUTE POJAZDY NA POBOCZU (WORLD_ROAD_EVENTS)
  {
    const blink = Math.floor(nowSec * 3.2) % 2 === 0;
    const roadworksZones: Array<{
      x: number;
      y: number;
      w: number;
      h: number;
      horizontal: boolean;
    }> = [
      { x: 12080 + MC_DX, y: S8_Y_TOP + 6, w: 300, h: 102, horizontal: true },
      { x: DK50_RECT.x + 6, y: 1520 + MC_DY, w: 54, h: 260, horizontal: false },
      { x: 3650 + MC_DX, y: SOUTH_BLVD_Y_TOP + 6, w: 280, h: 62, horizontal: true },
      { x: 15200, y: 25736, w: 260, h: 58, horizontal: true },
    ];
    for (const rw of roadworksZones) {
      ctx.save();
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 3;
      ctx.setLineDash([18, 12]);
      ctx.beginPath();
      if (rw.horizontal) {
        ctx.moveTo(rw.x - 40, rw.y + rw.h + 4);
        ctx.lineTo(rw.x + rw.w + 40, rw.y + rw.h + 4);
      } else {
        ctx.moveTo(rw.x + rw.w + 4, rw.y - 40);
        ctx.lineTo(rw.x + rw.w + 4, rw.y + rw.h + 40);
      }
      ctx.stroke();
      ctx.setLineDash([]);

      const steps = rw.horizontal ? Math.floor(rw.w / 24) : Math.floor(rw.h / 24);
      for (let i = 0; i < steps; i++) {
        ctx.fillStyle = i % 2 === 0 ? '#f97316' : '#f8fafc';
        if (rw.horizontal) {
          ctx.fillRect(rw.x + i * 24, rw.y + rw.h - 4, 24, 6);
        } else {
          ctx.fillRect(rw.x + rw.w - 4, rw.y + i * 24, 6, 24);
        }
      }
      const bx = rw.horizontal ? rw.x - 16 : rw.x + rw.w / 2;
      const by = rw.horizontal ? rw.y + rw.h / 2 : rw.y - 16;
      ctx.fillStyle = blink ? '#f59e0b' : '#78350f';
      ctx.beginPath();
      ctx.arc(bx, by, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fde047';
      ctx.strokeStyle = '#dc2626';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(bx - 22, by - 22);
      ctx.lineTo(bx - 10, by - 4);
      ctx.lineTo(bx - 34, by - 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Broken-down vehicles on shoulders with hazard lights & red warning triangles
    for (const ev of WORLD_ROAD_EVENTS) {
      if (ev.kind !== 'breakdown') continue;
      ctx.save();
      drawTopDownCar(ctx, {
        x: ev.x,
        y: ev.y,
        length: 76,
        width: 38,
        angle: 0,
        paintHex: '#475569',
        carClass: 'sedan',
        headlightsOn: false,
        braking: blink,
        hazardBlink: true,
        blinkerOn: blink,
      });
      // Red warning triangle 45px behind car + open hood smoke wisp
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.moveTo(ev.x - 62, ev.y - 6);
      ctx.lineTo(ev.x - 54, ev.y + 6);
      ctx.lineTo(ev.x - 70, ev.y + 6);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
      drawRoundedRect(ctx, ev.x - 68, ev.y - 36, 136, 16, 4);
      ctx.fill();
      ctx.fillStyle = blink ? '#fbbf24' : '#f8fafc';
      ctx.font = '800 8px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`⚠️ ${ev.title}`, ev.x, ev.y - 25);
      ctx.restore();
    }
  }

  // Overhead highway directional signboards (Polish Blue for A1/A2/A4, Green for S7/S8/DK in red frames)
  const gantrySigns: Array<{
    x: number;
    y: number;
    isMotorway: boolean;
    badge: string;
    text: string;
  }> = [
    { x: 6410 + MC_DX, y: 400 + MC_DY, isMotorway: false, badge: 'S7', text: '↑ GÓRY DK28 · S8 → LIPOWA / NOWE MIASTO · ↓ A2' },
    { x: 9354 + MC_DX, y: 970 + MC_DY, isMotorway: false, badge: 'S8', text: '← MIASTO | ↑ WIEŚ LIPOWA (1 km) | → BRZOZÓWKA' },
    { x: 13554 + MC_DX, y: 970 + MC_DY, isMotorway: false, badge: 'S8', text: '← LIPOWA | ↑ WIEŚ BRZOZÓWKA & ORLEN | → DK50' },
    { x: 16560 + MC_DX, y: 970 + MC_DY, isMotorway: false, badge: 'DK7', text: '← S8 ZACHÓD | ↓ DK50 SŁONECZNA & A2 | → NOWE MIASTO' },
    { x: 4488 + MC_DX, y: 3390 + MC_DY, isMotorway: true, badge: 'A2', text: '← ZACHÓD | S5 ↑ MIASTO | → MOP / NOWE MIASTO / A1' },
    { x: 6600 + MC_DX, y: 3390 + MC_DY, isMotorway: true, badge: 'S7', text: '↑ S7 MIASTO & GÓRY | ← A2 ZACHÓD | → A1 & WSCHÓD' },
    { x: 16560 + MC_DX, y: 3390 + MC_DY, isMotorway: true, badge: 'A2', text: '← A2 ZACHÓD | ↑ DK50 SŁONECZNA | → NOWE MIASTO' },
    { x: 20900 + MC_DX, y: 3390 + MC_DY, isMotorway: true, badge: 'A2', text: '← A2 ZACHÓD | ↑ NOWE MIASTO | → S17 / DK58' },
    { x: 22500, y: 12370, isMotorway: true, badge: 'A1', text: '↑ GÓRY & ZAKOPANE | ← A2 ZACHÓD · WSCHÓD → | ↓ WYBRZEŻE BAŁTYKU' },
  ];
  for (const gs of gantrySigns) {
    ctx.save();
    ctx.fillStyle = gs.isMotorway ? '#1d4ed8' : '#15803d';
    drawRoundedRect(ctx, gs.x - 230, gs.y - 15, 460, 28, 6);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#dc2626';
    drawRoundedRect(ctx, gs.x - 222, gs.y - 10, 42, 18, 3);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 9.5px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(gs.badge, gs.x - 201, gs.y + 3);
    ctx.font = '800 9.5px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(gs.text, gs.x + 22, gs.y + 3);
    ctx.restore();
  }
  void lighting;
}

function drawRoadSpeedSigns(
  ctx: CanvasRenderingContext2D,
  lighting: DayNightLighting,
  playerVehicle: DrawablePlayerVehicle | null,
  nowSec = 0
): void {
  const headlightsActive =
    Boolean(playerVehicle) &&
    (playerVehicle?.headlightsMode ?? (lighting.headlightsOn ? 'low' : 'off')) !== 'off';

  for (const sign of ROAD_SPEED_SIGNS) {
    ctx.save();
    ctx.translate(sign.x, sign.y);

    ctx.fillStyle = 'rgba(0,0,0,0.34)';
    ctx.beginPath();
    ctx.ellipse(2, 2, 7.5, 4, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#475569';
    ctx.beginPath();
    ctx.arc(0, 0, 3.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -16);
    ctx.stroke();

    if (
      headlightsActive &&
      playerVehicle &&
      lighting.lampIntensity > 0.05 &&
      Math.hypot(sign.x - playerVehicle.x, sign.y - playerVehicle.y) < 260
    ) {
      const glow = ctx.createRadialGradient(0, -28, 3, 0, -28, 28);
      glow.addColorStop(0, `rgba(254, 249, 195, ${0.42 * lighting.lampIntensity})`);
      glow.addColorStop(1, 'rgba(254, 249, 195, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, -28, 28, 0, Math.PI * 2);
      ctx.fill();
    }

    if (sign.zoneBadge) {
      const isHighway = sign.zoneBadge === 'A2';
      const isExpressway =
        sign.zoneBadge === 'S5' || sign.zoneBadge === 'S7' || sign.zoneBadge === 'S8';
      const isNational = sign.zoneBadge === 'DK92';
      const bgHex = isHighway
        ? '#1d4ed8'
        : isExpressway || isNational
          ? '#15803d'
          : '#f8fafc';
      const txtHex = isHighway || isExpressway || isNational ? '#ffffff' : '#0f172a';
      const borderHex =
        isHighway || isExpressway || isNational ? '#dc2626' : '#0f172a';

      ctx.fillStyle = bgHex;
      drawRoundedRect(ctx, -18, -14, 36, 11, 2.5);
      ctx.fill();
      ctx.strokeStyle = borderHex;
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = txtHex;
      ctx.font = '900 7px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(sign.zoneBadge, 0, -8.3);
    }

    const discY = sign.zoneBadge ? -29 : -24;
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.arc(0, discY, 13.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.arc(0, discY, 11.4, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(15, 23, 42, 0.35)';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.arc(0, discY, 13.5, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#0f172a';
    ctx.font =
      sign.limitKmh >= 100
        ? '900 8.5px "Plus Jakarta Sans", sans-serif'
        : '900 10px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(sign.limitKmh), 0, discY + 0.5);

    ctx.restore();
  }

  // =========================================================================
  // POLSKIE ZNAKI D-42 / D-43 (Obszar zabudowany / Koniec) + TABLICE E-17a/E-18a
  // =========================================================================
  const builtUpZones: Array<{
    x: number;
    y: number;
    placeName: string;
    isExit: boolean;
  }> = [
    { x: 6428 + MC_DX, y: 374 + MC_DY, placeName: 'MIASTO GŁÓWNE', isExit: true },
    { x: 6428 + MC_DX, y: 1020 + MC_DY, placeName: 'MIASTO GŁÓWNE', isExit: false },
    { x: 4430 + MC_DX, y: 1850 + MC_DY, placeName: 'MIASTO GŁÓWNE', isExit: true },
    { x: 9295 + MC_DX, y: 650 + MC_DY, placeName: 'WIEŚ LIPOWA', isExit: false },
    { x: 11685 + MC_DX, y: 650 + MC_DY, placeName: 'WIEŚ LIPOWA', isExit: true },
    { x: 13215 + MC_DX, y: 650 + MC_DY, placeName: 'WIEŚ BRZOZÓWKA', isExit: false },
    { x: 16075 + MC_DX, y: 650 + MC_DY, placeName: 'WIEŚ BRZOZÓWKA', isExit: true },
    { x: 16230 + MC_DX, y: 2304 + MC_DY, placeName: 'WIEŚ SŁONECZNA', isExit: false },
    { x: 19570 + MC_DX, y: 2304 + MC_DY, placeName: 'WIEŚ SŁONECZNA', isExit: true },
    { x: 19625 + MC_DX, y: 985 + MC_DY, placeName: 'NOWE MIASTO', isExit: false },
    { x: 20090 + MC_DX, y: 3380 + MC_DY, placeName: 'NOWE MIASTO', isExit: false },
    { x: 2680, y: 5180, placeName: 'GRYFÓW-ZDRÓJ', isExit: false },
    { x: 14120, y: 5180, placeName: 'WIEŚ PODGÓRZYN', isExit: false },
    { x: 36420, y: 5180, placeName: 'ZAKOPANE', isExit: false },
    { x: 6720, y: 25720, placeName: 'STARY TORUŃ', isExit: false },
    { x: 14120, y: 25720, placeName: 'ZŁOTOPOLICE', isExit: false },
    { x: 36420, y: 25720, placeName: 'KATOWICE-PŁD', isExit: false },
    { x: 22280, y: 31720, placeName: 'WIEŚ SOSNOWA', isExit: false },
    { x: 6720, y: 38440, placeName: 'USTKA-MORSKA', isExit: false },
    { x: 22280, y: 38440, placeName: 'GDAŃSK-PORT', isExit: false },
    { x: 41680, y: 38440, placeName: 'HEL-BURSZTYN', isExit: false },
  ];

  for (const bz of builtUpZones) {
    ctx.save();
    ctx.translate(bz.x, bz.y);
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -44);
    ctx.stroke();

    ctx.fillStyle = '#15803d';
    drawRoundedRect(ctx, -38, -56, 76, 15, 2.5);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 6.5px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(bz.placeName, 0, -46);
    if (bz.isExit) {
      ctx.strokeStyle = '#dc2626';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-34, -43);
      ctx.lineTo(34, -54);
      ctx.stroke();
    }

    ctx.fillStyle = '#f8fafc';
    drawRoundedRect(ctx, -22, -39, 44, 24, 2.5);
    ctx.fill();
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-16, -24, 9, 7);
    ctx.fillRect(-5, -28, 7, 11);
    ctx.beginPath();
    ctx.moveTo(-16, -24);
    ctx.lineTo(-11.5, -29);
    ctx.lineTo(-7, -24);
    ctx.fill();
    ctx.fillRect(4, -26, 11, 9);
    ctx.fillRect(10, -33, 3, 7);
    if (bz.isExit) {
      ctx.strokeStyle = '#dc2626';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(-20, -17);
      ctx.lineTo(20, -37);
      ctx.stroke();
    }
    ctx.restore();
  }

  // =========================================================================
  // ŻÓŁTE KWADRATY DRÓG WOJEWÓDZKICH + TABLICE KIERUNKOWE (WORLD_DIRECTION_SIGNS)
  // =========================================================================
  const dwSigns: Array<{ x: number; y: number; code: string }> = [
    { x: 90 + MC_DX, y: 1200 + MC_DY, code: 'DW 631' },
    { x: 2394 + MC_DX, y: 980 + MC_DY, code: 'DW 721' },
    { x: 1850 + MC_DX, y: 2595 + MC_DY, code: 'DW 721' },
    { x: 3566 + MC_DX, y: 1360 + MC_DY, code: 'DW 801' },
    { x: 12540 + MC_DX, y: 646 + MC_DY, code: 'DW 634' },
    { x: 14568 + MC_DX, y: 880 + MC_DY, code: 'DW 719' },
    { x: 20230 + MC_DX, y: 1950 + MC_DY, code: 'DW 801' },
    { x: 14200, y: 19500, code: 'DW 305' },
    { x: 22500, y: 31720, code: 'DW 400' },
    { x: 22500, y: 38440, code: 'DW 214' },
  ];
  for (const dw of dwSigns) {
    ctx.save();
    ctx.translate(dw.x, dw.y);
    ctx.fillStyle = '#facc15';
    drawRoundedRect(ctx, -17, -26, 34, 22, 3);
    ctx.fill();
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.fillStyle = '#0f172a';
    ctx.font = '900 8px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(dw.code, 0, -12.5);
    ctx.restore();
  }

  // Regional Direction Signs (WORLD_DIRECTION_SIGNS)
  for (const ds of WORLD_DIRECTION_SIGNS) {
    ctx.save();
    ctx.translate(ds.x, ds.y);
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -36);
    ctx.stroke();
    const bgHex =
      ds.kind === 'motorway_blue'
        ? '#1d4ed8'
        : ds.kind === 'voivodeship_yellow'
          ? '#facc15'
          : '#15803d';
    const txtHex = ds.kind === 'voivodeship_yellow' ? '#0f172a' : '#ffffff';
    ctx.fillStyle = bgHex;
    drawRoundedRect(ctx, -104, -58, 208, 28, 4);
    ctx.fill();
    ctx.strokeStyle = ds.kind === 'voivodeship_yellow' ? '#0f172a' : '#ffffff';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.fillStyle = '#dc2626';
    drawRoundedRect(ctx, -98, -53, 44, 18, 3);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 8px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(ds.routeCode, -76, -41);
    ctx.fillStyle = txtHex;
    ctx.font = '800 7.5px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(ds.title, 22, -46);
    ctx.font = '700 6.8px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(ds.subtitle, 22, -35);
    ctx.restore();
  }

  // =========================================================================
  // POLSKIE TABLICE PRZEDDROGOWSKAZOWE I POTWIERDZENIA (A2 / A4 / A1 / S8 / DK62)
  // =========================================================================
  for (const cb of POLISH_CONFIRMATION_BOARDS) {
    ctx.save();
    ctx.translate(cb.x, cb.y);
    // Support posts
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(-52, -16, 4, 20);
    ctx.fillRect(48, -16, 4, 20);

    const bw = cb.exitRoad ? 196 : 164;
    const bh = cb.exitRoad ? 58 : Math.max(42, 22 + cb.rows.length * 11.5);
    const bx = -bw / 2;
    const by = -bh - 12;

    // Blue (motorway A1/A2/A4) vs Green (expressway S / national DK)
    ctx.fillStyle = cb.isMotorway ? '#1d4ed8' : '#15803d';
    drawRoundedRect(ctx, bx, by, bw, bh, 5);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Exit number tab on top right (just like Polish E-1 / exit plaques 39, 12, 23)
    if (cb.exitNumber) {
      ctx.fillStyle = cb.isMotorway ? '#1d4ed8' : '#15803d';
      drawRoundedRect(ctx, bx + bw - 54, by - 14, 52, 15, 2.5);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 8px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`↱ ${cb.exitNumber}`, bx + bw - 28, by - 4);
    }

    // Road number red badge + green E-road badge
    ctx.fillStyle = '#dc2626';
    drawRoundedRect(ctx, bx + 7, by + 6, 30, 13, 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 8px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(cb.roadCode, bx + 22, by + 15.5);

    if (cb.eCode) {
      ctx.fillStyle = '#15803d';
      drawRoundedRect(ctx, bx + 41, by + 6, 32, 13, 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.font = '800 7.5px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(cb.eCode, bx + 57, by + 15.5);
    }

    if (cb.exitRoad && cb.exitName) {
      // Main straight-ahead arrow & destination
      ctx.fillStyle = '#ffffff';
      ctx.font = '800 8.5px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(cb.rows[0]?.name || '', bx + (cb.eCode ? 79 : 44), by + 15.5);

      // Diverging arrow diagram on left
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(bx + 18, by + bh - 8);
      ctx.lineTo(bx + 18, by + 24);
      ctx.moveTo(bx + 18, by + 40);
      ctx.quadraticCurveTo(bx + 20, by + 32, bx + 34, by + 31);
      ctx.stroke();

      // Secondary green exit inset band (like Siedlce / 92 or Łeba / 214)
      ctx.fillStyle = '#15803d';
      drawRoundedRect(ctx, bx + 42, by + 24, bw - 49, 17, 2.5);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1;
      ctx.stroke();
      const isYellowDw = cb.exitRoad === '214' || cb.exitRoad === '426';
      ctx.fillStyle = isYellowDw ? '#facc15' : '#dc2626';
      drawRoundedRect(ctx, bx + 46, by + 27, 26, 11, 2);
      ctx.fill();
      ctx.fillStyle = isYellowDw ? '#0f172a' : '#ffffff';
      ctx.font = '900 7px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(cb.exitRoad, bx + 59, by + 35);
      ctx.fillStyle = '#ffffff';
      ctx.font = '800 7.8px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(cb.exitName, bx + 77, by + 35.5);

      if (cb.distLabel) {
        ctx.fillStyle = 'rgba(255,255,255,0.92)';
        ctx.font = '800 7.5px monospace';
        ctx.textAlign = 'right';
        ctx.fillText(cb.distLabel, bx + bw - 8, by + bh - 5);
      }
    } else {
      // Distance confirmation rows (e.g. Konin 17 / Poznań 111 / Świecko PL|D 293)
      ctx.font = '800 8px "Plus Jakarta Sans", sans-serif';
      cb.rows.forEach((row, ri) => {
        const ry = by + 29 + ri * 11;
        ctx.fillStyle = '#ffffff';
        ctx.textAlign = 'left';
        ctx.fillText(row.name, bx + 9, ry);
        if (row.intlBadge) {
          ctx.fillStyle = '#ffffff';
          drawRoundedRect(ctx, bx + bw - 62, ry - 7.5, 32, 9.5, 4);
          ctx.fill();
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = 0.8;
          ctx.stroke();
          ctx.fillStyle = '#0f172a';
          ctx.font = '900 5.5px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(row.intlBadge, bx + bw - 46, ry - 0.5);
          ctx.font = '800 8px "Plus Jakarta Sans", sans-serif';
        }
        ctx.fillStyle = '#ffffff';
        ctx.textAlign = 'right';
        ctx.fillText(row.km, bx + bw - 8, ry);
      });
    }
    ctx.restore();
  }

  // =========================================================================
  // BOGATE POLSKIE ZNAKI PIONOWE (D-6 fluo, B-20 STOP, A-7, D-1, A-11, F-24, B-33, Granica PL/D/SK)
  // =========================================================================
  const drawSmallVerticalSign = (
    sx: number,
    sy: number,
    kind: (typeof POLISH_EXTRA_VERTICAL_SIGNS)[number]['kind'],
    value?: string,
    plate?: string
  ) => {
    ctx.save();
    ctx.translate(sx, sy);
    // Pole shadow + metallic pole
    ctx.fillStyle = 'rgba(0,0,0,0.32)';
    ctx.beginPath();
    ctx.ellipse(2, 2, 6, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -24);
    ctx.stroke();

    // Optional T-1 distance / road badge sub-plate
    if (plate) {
      const isRoad = /^[AS]\d+$|^\d+$/.test(plate);
      ctx.fillStyle = isRoad && (plate.startsWith('A') || plate.startsWith('S') || plate === '92' || plate === '50' || plate === '15')
        ? '#dc2626'
        : isRoad
          ? '#facc15'
          : '#f8fafc';
      drawRoundedRect(ctx, -16, -15, 32, 10, 2);
      ctx.fill();
      ctx.strokeStyle = isRoad ? '#ffffff' : '#0f172a';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle =
        isRoad && (plate.startsWith('A') || plate.startsWith('S') || plate === '92' || plate === '50' || plate === '15')
          ? '#ffffff'
          : '#0f172a';
      ctx.font = '900 6.5px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(plate, 0, -7.8);
    }

    const headY = plate ? -27 : -23;

    if (kind === 'd6_pedestrian') {
      // Fluorescent yellow-green backing frame matching IMG_b058b60d
      ctx.fillStyle = '#eaff00';
      drawRoundedRect(ctx, -12, headY - 12, 24, 24, 3);
      ctx.fill();
      ctx.strokeStyle = '#4d7c0f';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = '#1d4ed8';
      drawRoundedRect(ctx, -9, headY - 9, 18, 18, 1.5);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(0, headY - 7);
      ctx.lineTo(7, headY + 6.5);
      ctx.lineTo(-7, headY + 6.5);
      ctx.closePath();
      ctx.fill();
      // Pedestrian silhouette
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(0, headY - 2, 1.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(-1, headY, 2, 4);
      ctx.fillRect(-4, headY + 4.5, 8, 1);
    } else if (kind === 'stop_b20') {
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4 + Math.PI / 8;
        const px = Math.cos(a) * 11;
        const py = headY + Math.sin(a) * 11;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 5.8px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('STOP', 0, headY + 0.5);
    } else if (kind === 'yield_a7') {
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.moveTo(-11, headY - 8);
      ctx.lineTo(11, headY - 8);
      ctx.lineTo(0, headY + 11);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#dc2626';
      ctx.lineWidth = 3;
      ctx.stroke();
    } else if (kind === 'priority_d1') {
      ctx.save();
      ctx.translate(0, headY);
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(-9, -9, 18, 18);
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1;
      ctx.strokeRect(-9, -9, 18, 18);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(-6, -6, 12, 12);
      ctx.restore();
    } else if (kind === 'uneven_a11' || kind === 'curve_a1') {
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.moveTo(0, headY - 11);
      ctx.lineTo(12, headY + 9);
      ctx.lineTo(-12, headY + 9);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#dc2626';
      ctx.lineWidth = 2.6;
      ctx.stroke();
      ctx.fillStyle = '#0f172a';
      if (kind === 'uneven_a11') {
        // Two bumps silhouette (A-11)
        ctx.beginPath();
        ctx.arc(-3.5, headY + 6, 3.2, Math.PI, 0);
        ctx.arc(3.5, headY + 6, 3.2, Math.PI, 0);
        ctx.fill();
      } else {
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(-3, headY + 6.5);
        ctx.quadraticCurveTo(-3, headY - 2, 4, headY - 3);
        ctx.stroke();
      }
    } else if (kind === 'wrong_way_f24') {
      ctx.fillStyle = '#eaff00';
      drawRoundedRect(ctx, -13, headY - 16, 26, 30, 3);
      ctx.fill();
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.fillStyle = '#0f172a';
      ctx.font = '900 5.5px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('STOP', 0, headY - 9);
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.arc(0, headY + 1, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-4.5, headY - 0.5, 9, 3);
      ctx.fillStyle = '#0f172a';
      ctx.font = '800 4px sans-serif';
      ctx.fillText('ZŁY KIER.', 0, headY + 11);
    } else if (kind === 'speed_limit_b33') {
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.arc(0, headY, 11.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#dc2626';
      ctx.lineWidth = 2.8;
      ctx.stroke();
      ctx.fillStyle = '#0f172a';
      ctx.font = (value?.length ?? 0) >= 3 ? '900 7.5px sans-serif' : '900 9px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(value || '50', 0, headY + 0.5);
    } else if (kind === 'border_pl_d' || kind === 'border_pl_sk') {
      ctx.fillStyle = '#1d4ed8';
      drawRoundedRect(ctx, -38, headY - 18, 76, 30, 3);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.arc(0, headY - 6, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 6px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('GRANICA PAŃSTWA', 0, headY + 4);
      ctx.font = '800 5.5px sans-serif';
      ctx.fillText(kind === 'border_pl_d' ? 'PL  →  NIEMCY (D)' : 'PL  →  SŁOWACJA (SK)', 0, headY + 10);
    } else if (kind === 'de_ortstafel' || kind === 'de_ortsende') {
      // German yellow town entry/exit plaque (Zeichen 310 / 311)
      ctx.fillStyle = '#facc15';
      drawRoundedRect(ctx, -30, headY - 13, 60, 22, 2.5);
      ctx.fill();
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      if (kind === 'de_ortsende') {
        ctx.strokeStyle = '#dc2626';
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.moveTo(-26, headY + 7);
        ctx.lineTo(26, headY - 11);
        ctx.stroke();
      }
      ctx.fillStyle = '#0f172a';
      ctx.font = '900 7.5px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(value || 'Berlin', 0, headY - 2);
    } else if (kind === 'de_umweltzone') {
      ctx.fillStyle = '#f8fafc';
      drawRoundedRect(ctx, -18, headY - 15, 36, 28, 3);
      ctx.fill();
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.fillStyle = '#16a34a';
      ctx.beginPath();
      ctx.arc(0, headY - 3, 7.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 5.5px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('4', 0, headY - 3);
      ctx.fillStyle = '#0f172a';
      ctx.font = '800 4px sans-serif';
      ctx.fillText('UMWELT', 0, headY + 8);
    } else if (kind === 'de_autobahn_blue' || kind === 'sk_dialnica_d1') {
      ctx.fillStyle = kind === 'de_autobahn_blue' ? '#1d4ed8' : '#0369a1';
      drawRoundedRect(ctx, -28, headY - 13, 56, 22, 3);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 7px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(value || (kind === 'de_autobahn_blue' ? 'A2 ∞' : 'D1 130'), 0, headY - 2);
    } else if (kind === 'de_apotheke_a') {
      ctx.fillStyle = '#dc2626';
      drawRoundedRect(ctx, -11, headY - 12, 22, 22, 3);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 10px serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(value || 'A', 0, headY - 1);
    } else if (kind === 'de_polizei' || kind === 'sk_pozor_sr') {
      ctx.fillStyle = kind === 'de_polizei' ? '#1e3a8a' : '#0f172a';
      drawRoundedRect(ctx, -24, headY - 11, 48, 18, 2.5);
      ctx.fill();
      ctx.strokeStyle = kind === 'de_polizei' ? '#facc15' : '#ef4444';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 6.5px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(value || (kind === 'de_polizei' ? 'POLIZEI' : 'POLÍCIA'), 0, headY - 2);
    } else if (kind === 'sk_obec') {
      // Slovak white town entry plaque (IS 36a)
      ctx.fillStyle = '#f8fafc';
      drawRoundedRect(ctx, -32, headY - 12, 64, 20, 2.5);
      ctx.fill();
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.fillStyle = '#0f172a';
      ctx.font = '900 6.5px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(value || 'Bratislava', 0, headY - 2);
    }
    ctx.restore();
  };

  for (const es of POLISH_EXTRA_VERTICAL_SIGNS) {
    drawSmallVerticalSign(es.x, es.y, es.kind, es.value, es.plate);
  }

  // =========================================================================
  // 16 AKTYWNYCH FOTORADARÓW (WORLD_SPEED_CAMERAS) + ZNAKI „KONTROLA PRĘDKOŚCI”
  // =========================================================================
  for (const sc of WORLD_SPEED_CAMERAS) {
    // 1. Yellow warning sign "KONTROLA PRĘDKOŚCI"
    ctx.save();
    ctx.translate(
      sc.x - Math.cos(sc.facingAngle) * 140,
      sc.y - Math.sin(sc.facingAngle) * 140
    );
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -18);
    ctx.stroke();
    ctx.fillStyle = '#facc15';
    drawRoundedRect(ctx, -26, -46, 52, 29, 3);
    ctx.fill();
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.fillStyle = '#0f172a';
    ctx.font = '900 6.5px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('KONTROLA', 0, -35);
    ctx.fillText('PRĘDKOŚCI', 0, -26);
    ctx.font = '800 6.5px monospace';
    ctx.fillText(`📷 ${sc.limitKmh} km/h`, 0, -18.5);
    ctx.restore();

    // 2. Active Yellow Fotoradar Pole Box + Detection Zone Ring
    ctx.save();
    ctx.translate(sc.x, sc.y);
    // Subtle radar measurement zone arc on road
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.22)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.arc(0, 0, sc.detectionRadiusPx * 0.72, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = 'rgba(0,0,0,0.34)';
    ctx.beginPath();
    ctx.ellipse(2, 2, 8, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -26);
    ctx.stroke();
    ctx.fillStyle = '#facc15';
    drawRoundedRect(ctx, -10, -50, 20, 26, 3);
    ctx.fill();
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    // Radar lens & red flash window
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(0, -40, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(-5, -32, 10, 4.5);
    ctx.restore();
  }

  // =========================================================================
  // STACJONARNE PATROLE POLICJI Z RĘCZNYM RADAREM (WORLD_POLICE_RADAR_SPOTS)
  // =========================================================================
  for (let spotIdx = 0; spotIdx < WORLD_POLICE_RADAR_SPOTS.length; spotIdx++) {
    const spot = WORLD_POLICE_RADAR_SPOTS[spotIdx];
    const radarVariants: PoliceCruiserVariant[] = ['passat', 'crafter', 'man_tge'];
    // 1. Parked Polish Police Cruiser in lay-by / shoulder (signals OFF during stationary radar)
    drawPoliceCruiser(
      ctx,
      {
        active: true,
        x: spot.carX,
        y: spot.carY,
        lane: 0,
        angle: spot.carAngle,
        sirenActive: false,
        vehicleVariant: radarVariants[spotIdx % radarVariants.length],
      },
      nowSec,
      lighting.headlightsOn
    );

    // 2. Uniformed Traffic Police Officer (Wydział Ruchu Drogowego) aiming handheld laser radar gun
    ctx.save();
    ctx.translate(spot.officerX, spot.officerY);

    // Subtle laser measurement beam cone in direction of road
    ctx.save();
    ctx.rotate(spot.carAngle);
    const beamGrad = ctx.createLinearGradient(8, 0, 210, 0);
    beamGrad.addColorStop(0, 'rgba(239, 68, 68, 0.34)');
    beamGrad.addColorStop(1, 'rgba(239, 68, 68, 0)');
    ctx.fillStyle = beamGrad;
    ctx.beginPath();
    ctx.moveTo(8, -2);
    ctx.lineTo(210, -24);
    ctx.lineTo(210, 24);
    ctx.lineTo(8, 2);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Officer shadow
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.ellipse(1, 3, 9, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    // High-visibility fluorescent yellow police vest over navy uniform
    ctx.fillStyle = '#1e3a8a';
    drawRoundedRect(ctx, -9, -6, 18, 12, 4);
    ctx.fill();
    ctx.fillStyle = '#d9f99d';
    drawRoundedRect(ctx, -7, -5, 14, 10, 3);
    ctx.fill();

    // White traffic police cap (białe czako drogówki)
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.arc(0, 0, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#1e3a8a';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Handheld laser radar gun ("suszarka" Iskra / TruCAM) with red laser dot
    ctx.save();
    ctx.rotate(spot.carAngle);
    ctx.fillStyle = '#0f172a';
    drawRoundedRect(ctx, 4, -2.5, 9, 5, 1.5);
    ctx.fill();
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(13, 0, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Compact overhead label
    ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
    drawRoundedRect(ctx, -56, -28, 112, 16, 4);
    ctx.fill();
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.fillStyle = '#e0f2fe';
    ctx.font = '800 8px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`👮 RADAR · ${spot.limitKmh} km/h`, 0, -17.5);
    ctx.restore();
  }
}

function drawMegaGymBuilding(
  ctx: CanvasRenderingContext2D,
  lighting: DayNightLighting,
  nowSec: number
): void {
  const r = MEGA_GYM_RECT;

  // Parking apron in front of Titan Mega Gym
  ctx.fillStyle = '#334155';
  drawRoundedRect(ctx, r.x + 12, r.y + r.h + 4, r.w - 24, 68, 8);
  ctx.fill();
  ctx.strokeStyle = 'rgba(245, 158, 11, 0.5)';
  ctx.lineWidth = 2;
  for (let px = r.x + 48; px < r.x + r.w - 40; px += 86) {
    ctx.beginPath();
    ctx.moveTo(px, r.y + r.h + 10);
    ctx.lineTo(px, r.y + r.h + 52);
    ctx.stroke();
  }

  // Drop shadow
  ctx.fillStyle = 'rgba(0,0,0,0.34)';
  ctx.fillRect(r.x + 10, r.y + 10, r.w, r.h);

  // Arena steel structure
  ctx.fillStyle = '#0f172a';
  drawRoundedRect(ctx, r.x, r.y, r.w, r.h, 14);
  ctx.fill();
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 3.5;
  ctx.stroke();

  // Giant glass atrium skylights (glowing cyan/amber)
  const glow = lighting.lampIntensity > 0.15 ? 0.85 : 0.42;
  for (let sx = r.x + 36; sx < r.x + r.w - 130; sx += 155) {
    ctx.fillStyle = `rgba(56, 189, 248, ${0.22 + glow * 0.2})`;
    drawRoundedRect(ctx, sx, r.y + 24, 125, r.h - 78, 8);
    ctx.fill();
    ctx.strokeStyle = 'rgba(245, 158, 11, 0.5)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  // Rooftop Dumbbell Emblem in center
  const cx = r.x + r.w / 2;
  const cy = r.y + r.h * 0.44;
  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(cx - 56, cy - 5, 112, 10);
  drawRoundedRect(ctx, cx - 72, cy - 24, 22, 48, 5);
  ctx.fill();
  drawRoundedRect(ctx, cx + 50, cy - 24, 22, 48, 5);
  ctx.fill();

  // Illuminated Arena Banner
  const pulse = 0.78 + Math.sin(nowSec * 3.5) * 0.18;
  ctx.fillStyle = `rgba(245, 158, 11, ${pulse})`;
  drawRoundedRect(ctx, cx - 230, r.y + r.h - 40, 460, 30, 8);
  ctx.fill();
  ctx.fillStyle = '#090d16';
  ctx.font = '900 15px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('🏋️ TITAN MEGA GYM 24/7 · ARENA FITNESS & SPA', cx, r.y + r.h - 20);
}

function drawSchoolCampusBuilding(
  ctx: CanvasRenderingContext2D,
  lighting: DayNightLighting,
  nowSec: number
): void {
  const r = SCHOOL_BUILDING_RECT;
  const cx = r.x + r.w / 2; // 5950

  // 1. Massive Paved School Parking Plaza & Entrance Courtyard (y: 1852..2146 + MC_DY)
  ctx.fillStyle = '#334155';
  drawRoundedRect(ctx, 5466 + MC_DX, 1856 + MC_DY, 968, 286, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(226, 232, 240, 0.25)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Central stone-paved promenade connecting Aleja Parkowa sidewalk -> School entrance doors
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(cx - 64, 1852 + MC_DY, 128, 290);
  ctx.strokeStyle = 'rgba(100, 116, 139, 0.35)';
  ctx.lineWidth = 1;
  for (let py = 1868 + MC_DY; py < 2138 + MC_DY; py += 20) {
    ctx.beginPath();
    ctx.moveTo(cx - 64, py);
    ctx.lineTo(cx + 64, py);
    ctx.stroke();
  }

  // Zebra crosswalk across the parking lot driveway
  ctx.fillStyle = 'rgba(248, 250, 252, 0.82)';
  for (let zx = cx - 50; zx <= cx + 38; zx += 18) {
    ctx.fillRect(zx, 1986 + MC_DY, 10, 18);
  }

  // East Campus Courtyard Lawn with Benches & Flagpole (x: 6035..6408 + MC_DX, y: 2006..2128 + MC_DY)
  ctx.fillStyle = '#2d6a4f';
  drawRoundedRect(ctx, 6034 + MC_DX, 2008 + MC_DY, 376, 120, 10);
  ctx.fill();
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Courtyard stone terrace & benches
  ctx.fillStyle = '#94a3b8';
  drawRoundedRect(ctx, 6062 + MC_DX, 2036 + MC_DY, 248, 68, 8);
  ctx.fill();
  for (const bx of [6086 + MC_DX, 6192 + MC_DX]) {
    ctx.fillStyle = '#78350f';
    drawRoundedRect(ctx, bx, 2046 + MC_DY, 72, 12, 3);
    ctx.fill();
    drawRoundedRect(ctx, bx, 2082 + MC_DY, 72, 12, 3);
    ctx.fill();
  }

  // Campus Flagpole with gently waving Polish flag
  const poleX = 6352 + MC_DX;
  const poleY = 2068 + MC_DY;
  ctx.fillStyle = '#e2e8f0';
  ctx.beginPath();
  ctx.arc(poleX, poleY, 5, 0, Math.PI * 2);
  ctx.fill();
  const wave = Math.sin(nowSec * 3.8) * 3;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(poleX + 3, poleY - 12, 24, 7 + wave * 0.15);
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(poleX + 3, poleY - 5, 24, 7 - wave * 0.15);

  // Ornamental campus trees flanking the promenade
  for (const [tx, ty] of [
    [5880 + MC_DX, 2092 + MC_DY],
    [6020 + MC_DX, 2092 + MC_DY],
    [5490 + MC_DX, 2170 + MC_DY],
    [6408 + MC_DX, 2170 + MC_DY],
  ]) {
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.beginPath();
    ctx.arc(tx + 3, ty + 4, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#15803d';
    ctx.beginPath();
    ctx.arc(tx, ty, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#22c55e';
    ctx.beginPath();
    ctx.arc(tx - 3, ty - 3, 9, 0, Math.PI * 2);
    ctx.fill();
  }

  // 2. Outdoor School Basketball / Sports Court behind the school (south lawn)
  const courtX = r.x + 190;
  const courtY = r.y + r.h + 18;
  ctx.fillStyle = '#1d4ed8';
  drawRoundedRect(ctx, courtX, courtY, 480, 118, 8);
  ctx.fill();
  ctx.strokeStyle = '#f8fafc';
  ctx.lineWidth = 2;
  ctx.strokeRect(courtX + 10, courtY + 10, 460, 98);
  ctx.beginPath();
  ctx.moveTo(courtX + 240, courtY + 10);
  ctx.lineTo(courtX + 240, courtY + 108);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(courtX + 240, courtY + 59, 24, 0, Math.PI * 2);
  ctx.stroke();

  // 3. School Building Drop Shadow & Main Academic Structure
  ctx.fillStyle = 'rgba(0,0,0,0.34)';
  drawRoundedRect(ctx, r.x + 10, r.y + 10, r.w, r.h, 12);
  ctx.fill();

  // Warm academic brick/sandstone walls & slate roof
  ctx.fillStyle = '#7c2d12';
  drawRoundedRect(ctx, r.x, r.y, r.w, r.h, 12);
  ctx.fill();
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 3;
  ctx.stroke();

  // Sloped slate roof panels (West Wing, Central Hall, East Wing)
  ctx.fillStyle = '#1e293b';
  drawRoundedRect(ctx, r.x + 14, r.y + 14, 286, r.h - 28, 8);
  ctx.fill();
  drawRoundedRect(ctx, r.x + r.w - 300, r.y + 14, 286, r.h - 28, 8);
  ctx.fill();
  // Central main pavilion roof (classic academic burgundy/terracotta)
  ctx.fillStyle = '#991b1b';
  drawRoundedRect(ctx, cx - 140, r.y + 10, 280, r.h - 20, 10);
  ctx.fill();
  ctx.strokeStyle = '#fde68a';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Classroom skylights glowing warmly
  const winAlpha = lighting.lampIntensity > 0.15 ? 0.85 : 0.45;
  for (let i = 0; i < 3; i += 1) {
    const lx = r.x + 34 + i * 86;
    const rx = r.x + r.w - 280 + i * 86;
    ctx.fillStyle = `rgba(253, 224, 71, ${winAlpha * 0.55})`;
    drawRoundedRect(ctx, lx, r.y + 42, 64, 96, 5);
    ctx.fill();
    drawRoundedRect(ctx, lx, r.y + 168, 64, 96, 5);
    ctx.fill();
    drawRoundedRect(ctx, rx, r.y + 42, 64, 96, 5);
    ctx.fill();
    drawRoundedRect(ctx, rx, r.y + 168, 64, 96, 5);
    ctx.fill();
  }

  // Central Clock Tower Emblem
  const clockY = r.y + 148;
  ctx.fillStyle = '#fef3c7';
  ctx.beginPath();
  ctx.arc(cx, clockY, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#78350f';
  ctx.lineWidth = 4;
  ctx.stroke();
  // Clock hands
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cx, clockY);
  ctx.lineTo(cx + Math.cos(nowSec * 0.25) * 18, clockY + Math.sin(nowSec * 0.25) * 18);
  ctx.stroke();
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx, clockY);
  ctx.lineTo(cx + Math.cos(nowSec * 1.4) * 24, clockY + Math.sin(nowSec * 1.4) * 24);
  ctx.stroke();

  // Grand North Entrance Canopy & Steps (right at doorX = 5950 + MC_DX, doorY = 2140 + MC_DY)
  ctx.fillStyle = '#e2e8f0';
  drawRoundedRect(ctx, cx - 54, r.y - 16, 108, 22, 5);
  ctx.fill();
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Roof Banner
  ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
  drawRoundedRect(ctx, cx - 235, r.y + 24, 470, 30, 8);
  ctx.fill();
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#fef3c7';
  ctx.font = '800 13px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('🏫 LICEUM & KAMPUS AKADEMICKI · SZKOŁA 18+ · 5 LEKCJI', cx, r.y + 44);

  // 4. Four Named School Friends Hanging Out in the East Courtyard
  const courtyardFriends = [
    { name: 'Kuba', x: 6112 + MC_DX, y: 2064 + MC_DY, shirt: '#2563eb', hair: '#292524', phase: 0.4 },
    { name: 'Zuzia', x: 6146 + MC_DX, y: 2068 + MC_DY, shirt: '#db2777', hair: '#713f12', phase: 1.7 },
    { name: 'Mikołaj', x: 6214 + MC_DX, y: 2064 + MC_DY, shirt: '#16a34a', hair: '#1e293b', phase: 3.1 },
    { name: 'Karolina', x: 6252 + MC_DX, y: 2068 + MC_DY, shirt: '#9333ea', hair: '#451a03', phase: 4.5 },
  ];
  for (const f of courtyardFriends) {
    const bob = Math.sin(nowSec * 2.4 + f.phase) * 1.2;
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath();
    ctx.ellipse(f.x + 1, f.y + 4, 8, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = f.shirt;
    ctx.beginPath();
    ctx.arc(f.x, f.y + bob, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fde0c2';
    ctx.beginPath();
    ctx.arc(f.x, f.y - 2 + bob, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = f.hair;
    ctx.beginPath();
    ctx.arc(f.x, f.y - 3.5 + bob, 4.2, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.82)';
    drawRoundedRect(ctx, f.x - 24, f.y - 22, 48, 13, 4);
    ctx.fill();
    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 8.5px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(f.name, f.x, f.y - 13);
  }

  // 5. Animated People / Students with Backpacks Walking INTO the School Building!
  const enteringStudents: Array<{
    startX: number;
    startY: number;
    midX: number;
    midY: number;
    speed: number;
    offset: number;
    jacket: string;
    pack: string;
    hair: string;
  }> = [
    { startX: 5620 + MC_DX, startY: 1848 + MC_DY, midX: 5935 + MC_DX, midY: 1872 + MC_DY, speed: 0.11, offset: 0.02, jacket: '#0ea5e9', pack: '#1e293b', hair: '#292524' },
    { startX: 5760 + MC_DX, startY: 1848 + MC_DY, midX: 5944 + MC_DX, midY: 1882 + MC_DY, speed: 0.10, offset: 0.24, jacket: '#ec4899', pack: '#f59e0b', hair: '#713f12' },
    { startX: 6260 + MC_DX, startY: 1848 + MC_DY, midX: 5962 + MC_DX, midY: 1874 + MC_DY, speed: 0.12, offset: 0.48, jacket: '#22c55e', pack: '#0f172a', hair: '#1e293b' },
    { startX: 6120 + MC_DX, startY: 1848 + MC_DY, midX: 5954 + MC_DX, midY: 1886 + MC_DY, speed: 0.095, offset: 0.71, jacket: '#f97316', pack: '#334155', hair: '#451a03' },
    { startX: 5640 + MC_DX, startY: 1965 + MC_DY, midX: 5930 + MC_DX, midY: 1995 + MC_DY, speed: 0.13, offset: 0.12, jacket: '#6366f1', pack: '#0f172a', hair: '#27272a' },
    { startX: 5790 + MC_DX, startY: 1972 + MC_DY, midX: 5940 + MC_DX, midY: 2015 + MC_DY, speed: 0.12, offset: 0.38, jacket: '#eab308', pack: '#1e3a8a', hair: '#78350f' },
    { startX: 6140 + MC_DX, startY: 1968 + MC_DY, midX: 5966 + MC_DX, midY: 1998 + MC_DY, speed: 0.125, offset: 0.62, jacket: '#14b8a6', pack: '#1e293b', hair: '#0f172a' },
    { startX: 6280 + MC_DX, startY: 1968 + MC_DY, midX: 5970 + MC_DX, midY: 2005 + MC_DY, speed: 0.11, offset: 0.84, jacket: '#ef4444', pack: '#312e81', hair: '#451a03' },
    { startX: 5680 + MC_DX, startY: 2088 + MC_DY, midX: 5936 + MC_DX, midY: 2096 + MC_DY, speed: 0.14, offset: 0.19, jacket: '#8b5cf6', pack: '#0f172a', hair: '#1e293b' },
    { startX: 5810 + MC_DX, startY: 2092 + MC_DY, midX: 5946 + MC_DX, midY: 2104 + MC_DY, speed: 0.13, offset: 0.55, jacket: '#06b6d4', pack: '#334155', hair: '#713f12' },
    { startX: 5932 + MC_DX, startY: 1850 + MC_DY, midX: 5942 + MC_DX, midY: 2010 + MC_DY, speed: 0.115, offset: 0.31, jacket: '#3b82f6', pack: '#facc15', hair: '#18181b' },
    { startX: 5968 + MC_DX, startY: 1850 + MC_DY, midX: 5958 + MC_DX, midY: 2010 + MC_DY, speed: 0.105, offset: 0.79, jacket: '#f43f5e', pack: '#0f172a', hair: '#78350f' },
  ];

  const doorTargetY = r.y + 8; // steps right inside the open doorway
  for (const st of enteringStudents) {
    const t = (nowSec * st.speed + st.offset) % 1;
    let sx: number;
    let sy: number;
    if (t < 0.42) {
      const k = t / 0.42;
      sx = st.startX + (st.midX - st.startX) * k;
      sy = st.startY + (st.midY - st.startY) * k;
    } else {
      const k = (t - 0.42) / 0.58;
      sx = st.midX + (cx - st.midX) * k;
      sy = st.midY + (doorTargetY - st.midY) * k;
    }

    // Fade in smoothly at start and fade out cleanly as they pass inside the school doors
    const alpha = t < 0.08 ? t / 0.08 : t > 0.90 ? (1 - t) / 0.10 : 1;
    if (alpha <= 0.04) continue;

    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
    const stride = Math.sin(nowSec * 9.5 + st.offset * 18) * 2.4;

    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.24)';
    ctx.beginPath();
    ctx.ellipse(sx + 1, sy + 4, 6.5, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Backpack (behind shoulders when walking south toward entrance)
    ctx.fillStyle = st.pack;
    drawRoundedRect(ctx, sx - 4.5, sy - 7.5, 9, 5, 2);
    ctx.fill();

    // Legs stride
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.arc(sx - 2.5, sy + 2.5 + stride, 2.2, 0, Math.PI * 2);
    ctx.arc(sx + 2.5, sy + 2.5 - stride, 2.2, 0, Math.PI * 2);
    ctx.fill();

    // Shoulders / Jacket
    ctx.fillStyle = st.jacket;
    ctx.beginPath();
    ctx.ellipse(sx, sy, 6.5, 5.2, 0, 0, Math.PI * 2);
    ctx.fill();

    // Head & Hair
    ctx.fillStyle = '#fde0c2';
    ctx.beginPath();
    ctx.arc(sx, sy - 0.5, 3.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = st.hair;
    ctx.beginPath();
    ctx.arc(sx, sy - 2, 3.6, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function rectHits(a: Rect, b: Rect, pad = 0): boolean {
  return (
    a.x < b.x + b.w + pad &&
    a.x + a.w > b.x - pad &&
    a.y < b.y + b.h + pad &&
    a.y + a.h > b.y - pad
  );
}

function isCountrysideRectBlocked(r: Rect): boolean {
  // Check existing fields, forests, and mockup buildings
  for (let i = 0; i < WORLD_FIELDS.length; i++) {
    if (rectHits(r, WORLD_FIELDS[i], 24)) return true;
  }
  for (let i = 0; i < FOREST_OBSTACLE_RECTS.length; i++) {
    if (rectHits(r, FOREST_OBSTACLE_RECTS[i], 24)) return true;
  }
  for (let i = 0; i < FOREST_REST_AREAS.length; i++) {
    const fra = FOREST_REST_AREAS[i];
    if (rectHits(r, fra.bayRect, 44)) return true;
    if (rectHits(r, fra.accessRect, 24)) return true;
    if (fra.trailRect && rectHits(r, fra.trailRect, 16)) return true;
  }
  for (let i = 0; i < WORLD_MOCKUP_BUILDINGS.length; i++) {
    if (rectHits(r, WORLD_MOCKUP_BUILDINGS[i].rect, 32)) return true;
  }
  // Sample 9 points for water or road/highway overlap (shoulder buffer = 36px)
  const xs = [r.x, r.x + r.w * 0.5, r.x + r.w];
  const ys = [r.y, r.y + r.h * 0.5, r.y + r.h];
  for (let xi = 0; xi < 3; xi++) {
    for (let yi = 0; yi < 3; yi++) {
      const px = xs[xi];
      const py = ys[yi];
      if (isPointInBlockedWater(px, py, 24, false)) return true;
      if (isPointOnDrivableRoadOrLot(px, py, 52)) return true;
    }
  }
  return false;
}

function drawProceduralCountrysideAndCampuses(
  ctx: CanvasRenderingContext2D,
  _lighting: DayNightLighting,
  visMinX: number,
  visMaxX: number,
  visMinY: number,
  visMaxY: number
): void {
  // 1. Giant Corporate Campuses (Ogromne korporacje / firmy)
  for (let i = 0; i < GIANT_CORPORATE_CAMPUSES.length; i++) {
    const c = GIANT_CORPORATE_CAMPUSES[i];
    const r = c.rect;
    if (r.x + r.w < visMinX - 80 || r.x > visMaxX + 80 || r.y + r.h < visMinY - 80 || r.y > visMaxY + 80) {
      continue;
    }
    ctx.save();
    // Fenced asphalt campus lot
    ctx.fillStyle = '#1f2937';
    drawRoundedRect(ctx, r.x, r.y, r.w, r.h, 18);
    ctx.fill();
    ctx.strokeStyle = c.accentHex;
    ctx.lineWidth = 4;
    ctx.stroke();

    // Landscaping grass strip around fence
    ctx.strokeStyle = '#166534';
    ctx.lineWidth = 10;
    ctx.strokeRect(r.x - 10, r.y - 10, r.w + 20, r.h + 20);

    // Employee parking rows along bottom edge
    const parkY = r.y + r.h - 150;
    ctx.fillStyle = '#111827';
    ctx.fillRect(r.x + 56, parkY, r.w - 112, 118);
    ctx.strokeStyle = 'rgba(248,250,252,0.4)';
    ctx.lineWidth = 2;
    for (let px = r.x + 86; px < r.x + r.w - 86; px += 46) {
      ctx.beginPath();
      ctx.moveTo(px, parkY + 8);
      ctx.lineTo(px, parkY + 52);
      ctx.moveTo(px, parkY + 66);
      ctx.lineTo(px, parkY + 110);
      ctx.stroke();
    }

    // Main giant industrial halls & glass HQ block
    const halls = c.hallCount;
    const usableW = r.w - 140;
    const gap = 42;
    const hallW = (usableW - gap * (halls - 1)) / halls;
    const hallH = Math.min(540, r.h * 0.44);
    const hallY = r.y + 84;
    for (let hIdx = 0; hIdx < halls; hIdx++) {
      const hx = r.x + 70 + hIdx * (hallW + gap);
      ctx.fillStyle = 'rgba(0,0,0,0.34)';
      drawRoundedRect(ctx, hx + 12, hallY + 12, hallW, hallH, 10);
      ctx.fill();
      ctx.fillStyle = hIdx === 0 ? c.roofHex : '#334155';
      drawRoundedRect(ctx, hx, hallY, hallW, hallH, 10);
      ctx.fill();
      ctx.strokeStyle = hIdx === 0 ? c.brandHex : '#64748b';
      ctx.lineWidth = 3;
      ctx.stroke();

      // Solar roof panels or skylights
      if (c.hasSolarRoof && hIdx > 0) {
        ctx.fillStyle = '#0c4a6e';
        for (let sx = hx + 22; sx < hx + hallW - 44; sx += 52) {
          for (let sy = hallY + 26; sy < hallY + hallH - 36; sy += 38) {
            ctx.fillRect(sx, sy, 42, 26);
            ctx.strokeStyle = 'rgba(125,211,252,0.45)';
            ctx.lineWidth = 1;
            ctx.strokeRect(sx, sy, 42, 26);
          }
        }
      } else {
        ctx.fillStyle = 'rgba(255,255,255,0.08)';
        for (let sy = hallY + 34; sy < hallY + hallH - 30; sy += 62) {
          ctx.fillRect(hx + 22, sy, hallW - 44, 18);
        }
      }

      // Truck loading dock doors
      ctx.fillStyle = c.accentHex;
      for (let dx = hx + 26; dx < hx + hallW - 36; dx += 58) {
        ctx.fillRect(dx, hallY + hallH - 12, 34, 12);
      }
    }

    // Corporate helipad
    if (c.hasHelipad) {
      const hpx = r.x + r.w - 150;
      const hpy = r.y + r.h - 280;
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(hpx, hpy, 58, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.fillStyle = '#f8fafc';
      ctx.font = '900 42px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('H', hpx, hpy + 2);
    }

    // Corporate signage banner on campus center
    const badgeW = Math.min(r.w - 160, 560);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
    drawRoundedRect(ctx, r.x + 70, hallY + hallH + 44, badgeW, 56, 10);
    ctx.fill();
    ctx.strokeStyle = c.brandHex;
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.fillStyle = '#f8fafc';
    ctx.font = '900 22px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(`🏢 ${c.name}`, r.x + 92, hallY + hallH + 72);
    ctx.fillStyle = c.accentHex;
    ctx.font = '700 13px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(c.sector, r.x + 92, hallY + hallH + 90);
    ctx.restore();
  }

  // 2. Viewport-culled Procedural Countryside Tiles (Houses, Farmlands, Satellite Corps, Grass/Bushes/Trees)
  const minTx = Math.floor((visMinX - 80) / COUNTRYSIDE_TILE_SIZE);
  const maxTx = Math.floor((visMaxX + 80) / COUNTRYSIDE_TILE_SIZE);
  const minTy = Math.floor((visMinY - 80) / COUNTRYSIDE_TILE_SIZE);
  const maxTy = Math.floor((visMaxY + 80) / COUNTRYSIDE_TILE_SIZE);
  if ((maxTx - minTx + 1) * (maxTy - minTy + 1) > 150) {
    return;
  }

  for (let tx = minTx; tx <= maxTx; tx++) {
    for (let ty = minTy; ty <= maxTy; ty++) {
      const tile = getCountrysideTileContent(tx, ty, isCountrysideRectBlocked);

      // Farmland plots (Pola uprawne)
      for (let i = 0; i < tile.fields.length; i++) {
        const f = tile.fields[i];
        ctx.fillStyle =
          f.crop === 'wheat'
            ? '#b8963e'
            : f.crop === 'rapeseed'
              ? '#ca8a04'
              : f.crop === 'plowed'
                ? '#6b4f35'
                : f.crop === 'corn'
                  ? '#3f6212'
                  : '#4d7c3f';
        drawRoundedRect(ctx, f.x, f.y, f.w, f.h, 12);
        ctx.fill();
        ctx.strokeStyle =
          f.crop === 'wheat' || f.crop === 'rapeseed'
            ? 'rgba(250, 204, 21, 0.35)'
            : 'rgba(255, 255, 255, 0.08)';
        ctx.lineWidth = 2;
        if (f.horizontalRows) {
          for (let ry = f.y + 16; ry < f.y + f.h - 10; ry += 20) {
            ctx.beginPath();
            ctx.moveTo(f.x + 10, ry);
            ctx.lineTo(f.x + f.w - 10, ry);
            ctx.stroke();
          }
        } else {
          for (let rx = f.x + 16; rx < f.x + f.w - 10; rx += 20) {
            ctx.beginPath();
            ctx.moveTo(rx, f.y + 10);
            ctx.lineTo(rx, f.y + f.h - 10);
            ctx.stroke();
          }
        }
        if (f.hasBales) {
          ctx.fillStyle = '#d97706';
          for (let bx = f.x + 64; bx < f.x + f.w - 40; bx += 120) {
            for (let by = f.y + 64; by < f.y + f.h - 40; by += 110) {
              ctx.beginPath();
              ctx.arc(bx, by, 10, 0, Math.PI * 2);
              ctx.fill();
            }
          }
        }
        if (f.hasBarn && f.w > 180 && f.h > 180) {
          const bx = f.x + 22;
          const by = f.y + 20;
          ctx.fillStyle = 'rgba(0,0,0,0.22)';
          ctx.fillRect(bx + 4, by + 4, 56, 36);
          ctx.fillStyle = '#991b1b';
          drawRoundedRect(ctx, bx, by, 56, 36, 4);
          ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,0.28)';
          ctx.fillRect(bx + 4, by + 16, 48, 3);
        }
      }

      // Satellite Corporate Halls / Solar Farms
      for (let i = 0; i < tile.corpHalls.length; i++) {
        const ch = tile.corpHalls[i];
        ctx.fillStyle = '#1e293b';
        drawRoundedRect(ctx, ch.x - 16, ch.y - 16, ch.w + 32, ch.h + 32, 10);
        ctx.fill();
        if (ch.kind === 'solar_farm') {
          ctx.fillStyle = '#0c4a6e';
          for (let sx = ch.x; sx < ch.x + ch.w - 30; sx += 38) {
            for (let sy = ch.y; sy < ch.y + ch.h - 20; sy += 26) {
              ctx.fillRect(sx, sy, 32, 18);
              ctx.strokeStyle = 'rgba(125,211,252,0.45)';
              ctx.lineWidth = 1;
              ctx.strokeRect(sx, sy, 32, 18);
            }
          }
        } else {
          ctx.fillStyle = 'rgba(0,0,0,0.28)';
          ctx.fillRect(ch.x + 7, ch.y + 7, ch.w, ch.h);
          ctx.fillStyle = ch.kind === 'office_park' ? '#0f172a' : '#334155';
          drawRoundedRect(ctx, ch.x, ch.y, ch.w, ch.h, 8);
          ctx.fill();
          ctx.strokeStyle = ch.accentHex;
          ctx.lineWidth = 2.5;
          ctx.stroke();
          ctx.fillStyle = ch.accentHex;
          ctx.font = '800 13px "Plus Jakarta Sans", sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(ch.label, ch.x + ch.w * 0.5, ch.y + ch.h * 0.5 + 4);
        }
      }

      // Decorative Mockup Houses (Mnóstwo domów — same makiety)
      for (let i = 0; i < tile.houses.length; i++) {
        const h = tile.houses[i];
        // Yard
        ctx.fillStyle = h.yardHex;
        drawRoundedRect(ctx, h.x - 16, h.y - 16, h.w + 32, h.h + 32, 8);
        ctx.fill();
        if (h.hasFence) {
          ctx.strokeStyle = 'rgba(120, 53, 15, 0.55)';
          ctx.lineWidth = 2;
          ctx.strokeRect(h.x - 16, h.y - 16, h.w + 32, h.h + 32);
        }
        // Driveway
        ctx.fillStyle = '#64748b';
        if (h.driveSide === 's') ctx.fillRect(h.x + h.w * 0.25, h.y + h.h, 22, 16);
        else if (h.driveSide === 'n') ctx.fillRect(h.x + h.w * 0.25, h.y - 16, 22, 16);
        else if (h.driveSide === 'e') ctx.fillRect(h.x + h.w, h.y + h.h * 0.28, 16, 20);
        else ctx.fillRect(h.x - 16, h.y + h.h * 0.28, 16, 20);

        // House shadow & walls
        ctx.fillStyle = 'rgba(0,0,0,0.26)';
        drawRoundedRect(ctx, h.x + 6, h.y + 6, h.w, h.h, 5);
        ctx.fill();
        ctx.fillStyle = h.facadeHex;
        drawRoundedRect(ctx, h.x, h.y, h.w, h.h, 5);
        ctx.fill();

        // Roof
        ctx.fillStyle = h.roofHex;
        drawRoundedRect(ctx, h.x + 3, h.y + 3, h.w - 6, h.h - 6, 4);
        ctx.fill();
        if (h.roofStyle === 'gable') {
          ctx.fillStyle = 'rgba(255,255,255,0.2)';
          ctx.fillRect(h.x + 6, h.y + h.h * 0.5 - 1.5, h.w - 12, 3);
          ctx.fillStyle = 'rgba(0,0,0,0.16)';
          ctx.fillRect(h.x + 3, h.y + h.h * 0.5 + 1.5, h.w - 6, h.h * 0.5 - 4.5);
        } else if (h.roofStyle === 'hip') {
          ctx.strokeStyle = 'rgba(255,255,255,0.22)';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(h.x + 4, h.y + 4);
          ctx.lineTo(h.x + h.w * 0.28, h.y + h.h * 0.5);
          ctx.lineTo(h.x + h.w * 0.72, h.y + h.h * 0.5);
          ctx.lineTo(h.x + h.w - 4, h.y + 4);
          ctx.moveTo(h.x + 4, h.y + h.h - 4);
          ctx.lineTo(h.x + h.w * 0.28, h.y + h.h * 0.5);
          ctx.moveTo(h.x + h.w - 4, h.y + h.h - 4);
          ctx.lineTo(h.x + h.w * 0.72, h.y + h.h * 0.5);
          ctx.stroke();
        }
        // Chimney
        ctx.fillStyle = '#cbd5e1';
        ctx.fillRect(h.x + h.w - 18, h.y + 12, 8, 8);
        // Optional attached garage
        if (h.hasGarage) {
          ctx.fillStyle = '#475569';
          ctx.fillRect(h.x + h.w - 28, h.y + h.h - 14, 22, 16);
        }
      }

      // Grass tufts, bushes (krzewy), flower patches & trees (drzewa)
      for (let i = 0; i < tile.props.length; i++) {
        const p = tile.props[i];
        if (p.kind === 'grass_tuft') {
          ctx.fillStyle = p.hueVariant === 0 ? '#3f7b37' : p.hueVariant === 1 ? '#4d8b3f' : '#366f31';
          ctx.beginPath();
          ctx.ellipse(p.x, p.y, p.r * 1.15, p.r * 0.65, 0, 0, Math.PI * 2);
          ctx.fill();
        } else if (p.kind === 'flower_patch') {
          ctx.fillStyle = '#4d7c3f';
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r * 0.9, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = p.hueVariant === 0 ? '#facc15' : p.hueVariant === 1 ? '#f472b6' : '#f8fafc';
          ctx.beginPath();
          ctx.arc(p.x - 4, p.y - 3, 2.5, 0, Math.PI * 2);
          ctx.arc(p.x + 4, p.y + 2, 2.5, 0, Math.PI * 2);
          ctx.arc(p.x + 1, p.y - 5, 2, 0, Math.PI * 2);
          ctx.fill();
        } else if (p.kind === 'bush') {
          ctx.fillStyle = 'rgba(0,0,0,0.18)';
          ctx.beginPath();
          ctx.arc(p.x + 2, p.y + 3, p.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = p.hueVariant === 0 ? '#166534' : p.hueVariant === 1 ? '#15803d' : '#14532d';
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#22c55e';
          ctx.beginPath();
          ctx.arc(p.x - p.r * 0.28, p.y - p.r * 0.28, p.r * 0.52, 0, Math.PI * 2);
          ctx.fill();
        } else if (p.kind === 'tree_pine') {
          ctx.fillStyle = 'rgba(0,0,0,0.22)';
          ctx.beginPath();
          ctx.arc(p.x + 5, p.y + 6, p.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#14532d';
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#166534';
          ctx.beginPath();
          ctx.arc(p.x - 2, p.y - 2, p.r * 0.72, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#22c55e';
          ctx.beginPath();
          ctx.arc(p.x - 4, p.y - 4, p.r * 0.36, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = 'rgba(0,0,0,0.22)';
          ctx.beginPath();
          ctx.arc(p.x + 5, p.y + 6, p.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#15803d';
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#4ade80';
          ctx.beginPath();
          ctx.arc(p.x - p.r * 0.26, p.y - p.r * 0.26, p.r * 0.45, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }
}

function drawWalkableHighwayForestsGround(
  ctx: CanvasRenderingContext2D,
  visMinX: number,
  visMaxX: number,
  visMinY: number,
  visMaxY: number
): void {
  for (let i = 0; i < WALKABLE_HIGHWAY_FORESTS.length; i++) {
    const f = WALKABLE_HIGHWAY_FORESTS[i];
    const r = f.rect;
    if (r.x + r.w < visMinX - 100 || r.x > visMaxX + 100 || r.y + r.h < visMinY - 100 || r.y > visMaxY + 100) {
      continue;
    }
    ctx.save();
    // Soft mossy forest floor
    ctx.fillStyle = '#1f4226';
    drawRoundedRect(ctx, r.x, r.y, r.w, r.h, 36);
    ctx.fill();
    ctx.strokeStyle = '#14532d';
    ctx.lineWidth = 5;
    ctx.stroke();

    // Central clearing
    const cx = r.x + r.w * 0.5;
    const cy = r.y + r.h * 0.5;
    ctx.fillStyle = '#2d5a30';
    ctx.beginPath();
    ctx.arc(cx, cy, 108, 0, Math.PI * 2);
    ctx.fill();

    // Walkable dirt footpath straight from highway edge into central clearing
    ctx.strokeStyle = '#8b6f4e';
    ctx.lineWidth = 44;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(f.entranceX, f.entranceY);
    ctx.lineTo(cx, cy);
    ctx.stroke();
    ctx.strokeStyle = '#a38763';
    ctx.lineWidth = 26;
    ctx.stroke();

    // Fallen logs
    for (let lIdx = 0; lIdx < f.logs.length; lIdx++) {
      const log = f.logs[lIdx];
      ctx.save();
      ctx.translate(log.x, log.y);
      ctx.rotate(log.angle);
      ctx.fillStyle = '#5c3a21';
      drawRoundedRect(ctx, -log.len * 0.5, -5, log.len, 10, 4);
      ctx.fill();
      ctx.fillStyle = '#3f6212';
      ctx.fillRect(-log.len * 0.25, -4, log.len * 0.35, 3);
      ctx.restore();
    }

    // Forest bushes, ferns & berry patches (under player)
    for (let sIdx = 0; sIdx < f.shrubs.length; sIdx++) {
      const sh = f.shrubs[sIdx];
      ctx.fillStyle = sh.kind === 'fern' ? '#3f6212' : sh.kind === 'berry' ? '#166534' : '#14532d';
      ctx.beginPath();
      ctx.arc(sh.x, sh.y, sh.r, 0, Math.PI * 2);
      ctx.fill();
      if (sh.kind === 'berry') {
        ctx.fillStyle = '#be123c';
        ctx.beginPath();
        ctx.arc(sh.x - 3, sh.y - 2, 2.2, 0, Math.PI * 2);
        ctx.arc(sh.x + 3, sh.y + 2, 2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Wild mushrooms
    for (let mIdx = 0; mIdx < f.mushrooms.length; mIdx++) {
      const m = f.mushrooms[mIdx];
      ctx.fillStyle = mIdx % 3 === 0 ? '#dc2626' : '#a16207';
      ctx.beginPath();
      ctx.arc(m.x, m.y, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    // Wooden entrance signpost facing the highway
    ctx.fillStyle = 'rgba(20, 83, 45, 0.94)';
    const signX = f.entranceX - 110;
    const signY =
      f.entranceSide === 'south'
        ? f.entranceY - 40
        : f.entranceSide === 'north'
          ? f.entranceY + 10
          : f.entranceY - 16;
    drawRoundedRect(ctx, signX, signY, 220, 30, 8);
    ctx.fill();
    ctx.strokeStyle = '#86efac';
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.fillStyle = '#ecfdf5';
    ctx.font = '800 11px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`🌲 ${f.name} · Wejście`, signX + 110, signY + 19);
    ctx.restore();
  }
}

function drawWalkableHighwayForestsCanopy(
  ctx: CanvasRenderingContext2D,
  visMinX: number,
  visMaxX: number,
  visMinY: number,
  visMaxY: number,
  playerX: number,
  playerY: number
): void {
  let insideForest: WalkableHighwayForest | null = null;
  for (let i = 0; i < WALKABLE_HIGHWAY_FORESTS.length; i++) {
    const f = WALKABLE_HIGHWAY_FORESTS[i];
    const r = f.rect;
    if (playerX >= r.x && playerX <= r.x + r.w && playerY >= r.y && playerY <= r.y + r.h) {
      insideForest = f;
    }
    if (r.x + r.w < visMinX - 80 || r.x > visMaxX + 80 || r.y + r.h < visMinY - 80 || r.y > visMaxY + 80) {
      continue;
    }
    for (let tIdx = 0; tIdx < f.trees.length; tIdx++) {
      const t = f.trees[tIdx];
      if (t.x < visMinX - 60 || t.x > visMaxX + 60 || t.y < visMinY - 60 || t.y > visMaxY + 60) {
        continue;
      }
      const distSq = (playerX - t.x) * (playerX - t.x) + (playerY - t.y) * (playerY - t.y);
      ctx.save();
      ctx.globalAlpha = distSq < 92 * 92 ? 0.36 : 0.92;
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.beginPath();
      ctx.arc(t.x + 6, t.y + 7, t.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = t.kind === 'pine' ? '#14532d' : t.kind === 'birch' ? '#4d7c0f' : '#15803d';
      ctx.beginPath();
      ctx.arc(t.x, t.y, t.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = t.kind === 'pine' ? '#166534' : t.kind === 'birch' ? '#84cc16' : '#22c55e';
      ctx.beginPath();
      ctx.arc(t.x - 4, t.y - 4, t.r * 0.65, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = t.kind === 'birch' ? '#f8fafc' : '#4ade80';
      ctx.globalAlpha *= 0.55;
      ctx.beginPath();
      ctx.arc(t.x - t.r * 0.25, t.y - t.r * 0.25, t.r * 0.26, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // Also render fadeable overhead tree canopies for all regional FOREST_OBSTACLE_RECTS so pedestrians can walk right inside
  let insideRegionalForest = false;
  for (let i = 0; i < FOREST_OBSTACLE_RECTS.length; i++) {
    const fr = FOREST_OBSTACLE_RECTS[i];
    if (playerX >= fr.x && playerX <= fr.x + fr.w && playerY >= fr.y && playerY <= fr.y + fr.h) {
      insideRegionalForest = true;
    }
    if (fr.x + fr.w < visMinX - 80 || fr.x > visMaxX + 80 || fr.y + fr.h < visMinY - 80 || fr.y > visMaxY + 80) {
      continue;
    }
    const cx = fr.x + fr.w * 0.5;
    const cy = fr.y + fr.h * 0.5;
    const startX = Math.max(fr.x + 65, Math.floor((visMinX - 70 - (fr.x + 65)) / 110) * 110 + fr.x + 65);
    const endX = Math.min(fr.x + fr.w - 50, visMaxX + 70);
    const startY = Math.max(fr.y + 65, Math.floor((visMinY - 70 - (fr.y + 65)) / 110) * 110 + fr.y + 65);
    const endY = Math.min(fr.y + fr.h - 50, visMaxY + 70);

    for (let tx = startX; tx < endX; tx += 110) {
      for (let ty = startY; ty < endY; ty += 110) {
        const hash = Math.abs(Math.imul(tx | 0, 73856093) ^ Math.imul(ty | 0, 19349663));
        const jitterX = (hash % 32) - 16;
        const jitterY = ((hash >> 5) % 32) - 16;
        const px = tx + jitterX;
        const py = ty + jitterY;
        // Keep central mossy glade & narrow cross-trails slightly open so walking inside looks natural
        if (Math.hypot(px - cx, py - cy) < 58) continue;
        if (Math.abs(px - cx) < 26 || Math.abs(py - cy) < 26) continue;

        const distSq = (playerX - px) * (playerX - px) + (playerY - py) * (playerY - py);
        const rCrown = 32 + (hash % 10);
        const isDarkPine = (hash & 3) !== 0;

        ctx.save();
        ctx.globalAlpha = distSq < 96 * 96 ? 0.34 : 0.9;
        ctx.fillStyle = 'rgba(0, 0, 0, 0.24)';
        ctx.beginPath();
        ctx.arc(px + 6, py + 7, rCrown, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = isDarkPine ? '#14532d' : '#15803d';
        ctx.beginPath();
        ctx.arc(px, py, rCrown, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = isDarkPine ? '#166534' : '#22c55e';
        ctx.beginPath();
        ctx.arc(px - 6, py - 6, rCrown * 0.62, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = isDarkPine ? '#22c55e' : '#4ade80';
        ctx.globalAlpha *= 0.45;
        ctx.beginPath();
        ctx.arc(px - rCrown * 0.26, py - rCrown * 0.26, rCrown * 0.25, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
  }

  // Subtle floating location badge when the player walks inside any forest
  if (insideForest || insideRegionalForest) {
    const label = insideForest ? `🌲 ${insideForest.name}` : '🌲 Las Państwowy · Teren Leśny';
    ctx.save();
    ctx.fillStyle = 'rgba(6, 78, 59, 0.92)';
    drawRoundedRect(ctx, playerX - 118, playerY - 78, 236, 26, 8);
    ctx.fill();
    ctx.strokeStyle = '#4ade80';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = '#dcfce7';
    ctx.font = '800 11px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(label, playerX, playerY - 61);
    ctx.restore();
  }
}

function drawForestRestAreas(
  ctx: CanvasRenderingContext2D,
  lighting: DayNightLighting,
  visMinX: number,
  visMaxX: number,
  visMinY: number,
  visMaxY: number
): void {
  const pad = 160;
  for (let i = 0; i < FOREST_REST_AREAS.length; i++) {
    const fra: ForestRestAreaSpec = FOREST_REST_AREAS[i];
    const b = fra.bayRect;
    const a = fra.accessRect;
    const tr = fra.trailRect;
    const minX = tr ? Math.min(b.x, a.x, tr.x) : Math.min(b.x, a.x);
    const maxX = tr ? Math.max(b.x + b.w, a.x + a.w, tr.x + tr.w) : Math.max(b.x + b.w, a.x + a.w);
    const minY = tr ? Math.min(b.y, a.y, tr.y) : Math.min(b.y, a.y);
    const maxY = tr ? Math.max(b.y + b.h, a.y + a.h, tr.y + tr.h) : Math.max(b.y + b.h, a.y + a.h);
    if (maxX < visMinX - pad || minX > visMaxX + pad || maxY < visMinY - pad || minY > visMaxY + pad) {
      continue;
    }

    ctx.save();

    // 1. Dirt/gravel pedestrian trail from parking apron into the forest edge
    if (tr) {
      ctx.fillStyle = '#785f42';
      drawRoundedRect(ctx, tr.x, tr.y, tr.w, tr.h, 6);
      ctx.fill();
      ctx.fillStyle = '#9c8260';
      drawRoundedRect(ctx, tr.x + 4, tr.y + 4, Math.max(6, tr.w - 8), Math.max(6, tr.h - 8), 4);
      ctx.fill();
    }

    // 2. Hard-packed gravel shoulder halo around parking bay
    ctx.fillStyle = '#475569';
    drawRoundedRect(ctx, b.x - 10, b.y - 10, b.w + 20, b.h + 20, 12);
    ctx.fill();
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // 3. Asphalt access lane connecting road shoulder to parking apron
    ctx.fillStyle = '#263040';
    ctx.fillRect(a.x, a.y, a.w, a.h);
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.48)';
    ctx.lineWidth = 1.6;
    ctx.setLineDash([8, 8]);
    ctx.beginPath();
    if (a.h >= a.w) {
      ctx.moveTo(a.x + a.w * 0.5, a.y + 4);
      ctx.lineTo(a.x + a.w * 0.5, a.y + a.h - 4);
    } else {
      ctx.moveTo(a.x + 4, a.y + a.h * 0.5);
      ctx.lineTo(a.x + a.w - 4, a.y + a.h * 0.5);
    }
    ctx.stroke();
    ctx.setLineDash([]);

    // 4. Main parking apron tarmac
    ctx.fillStyle = '#283242';
    drawRoundedRect(ctx, b.x, b.y, b.w, b.h, 8);
    ctx.fill();
    ctx.strokeStyle = fra.kind === 'zajazd_lesny' ? 'rgba(251, 191, 36, 0.72)' : 'rgba(74, 222, 128, 0.65)';
    ctx.lineWidth = 2;
    ctx.stroke();

    // 5. Painted parking stalls & 'P' markings
    ctx.strokeStyle = 'rgba(248, 250, 252, 0.62)';
    ctx.lineWidth = 1.6;
    for (let sIdx = 0; sIdx < fra.stalls.length; sIdx++) {
      const st = fra.stalls[sIdx];
      ctx.strokeRect(st.x, st.y, st.w, st.h);
      ctx.fillStyle = 'rgba(226, 232, 240, 0.34)';
      ctx.font = '800 10px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('P', st.x + st.w * 0.5, st.y + st.h * 0.5 + 3.5);
    }

    // 6. Picnic shelter (zajazd_lesny) or wooden info kiosk (parking_lesny)
    const sx = fra.shelterPos.x;
    const sy = fra.shelterPos.y;
    if (fra.kind === 'zajazd_lesny') {
      // Wooden deck base
      ctx.fillStyle = '#5c3a21';
      drawRoundedRect(ctx, sx - 32, sy - 20, 64, 40, 5);
      ctx.fill();
      // Drop shadow
      ctx.fillStyle = 'rgba(0, 0, 0, 0.34)';
      drawRoundedRect(ctx, sx - 30, sy - 16, 68, 42, 6);
      ctx.fill();
      // Gable timber roof
      ctx.fillStyle = '#7c2d12';
      drawRoundedRect(ctx, sx - 34, sy - 22, 68, 44, 6);
      ctx.fill();
      ctx.fillStyle = '#9a3412';
      drawRoundedRect(ctx, sx - 32, sy - 20, 64, 20, 4);
      ctx.fill();
      ctx.strokeStyle = '#fdba74';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(sx - 32, sy);
      ctx.lineTo(sx + 32, sy);
      ctx.stroke();
    } else {
      // Compact wooden forest map kiosk
      ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
      drawRoundedRect(ctx, sx - 16, sy - 8, 36, 20, 4);
      ctx.fill();
      ctx.fillStyle = '#78350f';
      drawRoundedRect(ctx, sx - 18, sy - 10, 36, 20, 4);
      ctx.fill();
      ctx.strokeStyle = '#86efac';
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }

    // 7. Timber picnic benches & trash bin
    for (let bi = 0; bi < fra.benchPositions.length; bi++) {
      const bp = fra.benchPositions[bi];
      ctx.fillStyle = '#713f12';
      drawRoundedRect(ctx, bp.x - 10, bp.y - 4, 20, 8, 2);
      ctx.fill();
      ctx.fillStyle = '#a16207';
      ctx.fillRect(bp.x - 9, bp.y - 1.5, 18, 3);
    }
    ctx.fillStyle = '#15803d';
    ctx.beginPath();
    ctx.arc(fra.signPos.x + 28, fra.signPos.y + 4, 4.5, 0, Math.PI * 2);
    ctx.fill();

    // 8. Rest-area wooden lamp post & warm glow at dusk/night
    const lampX = fra.side === 'south' ? b.x + 18 : b.x + b.w - 18;
    const lampY = fra.side === 'south' ? b.y + b.h - 14 : b.y + 14;
    if (lighting.lampIntensity > 0.1) {
      const g = ctx.createRadialGradient(lampX, lampY, 3, lampX, lampY, 82);
      g.addColorStop(0, `rgba(254, 240, 138, ${0.42 * lighting.lampIntensity})`);
      g.addColorStop(1, 'rgba(251, 191, 36, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(lampX, lampY, 82, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.arc(lampX, lampY, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = lighting.lampIntensity > 0.1 ? '#fef08a' : '#cbd5e1';
    ctx.beginPath();
    ctx.arc(lampX, lampY, 2.2, 0, Math.PI * 2);
    ctx.fill();

    // 9. Crisp woodland roadside sign board
    const signLabel =
      fra.kind === 'zajazd_lesny'
        ? `🪵 Zajazd Leśny · ${fra.roadBadge}`
        : `🅿️ Parking Leśny · ${fra.roadBadge}`;
    ctx.fillStyle = 'rgba(6, 78, 59, 0.94)';
    drawRoundedRect(ctx, fra.signPos.x - 86, fra.signPos.y - 11, 172, 22, 6);
    ctx.fill();
    ctx.strokeStyle = fra.kind === 'zajazd_lesny' ? '#fbbf24' : '#4ade80';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = '#ecfdf5';
    ctx.font = '800 9.5px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(signLabel, fra.signPos.x, fra.signPos.y + 3.5);

    ctx.restore();
  }
}

function drawVillageAndCountryside(
  ctx: CanvasRenderingContext2D,
  lighting: DayNightLighting,
  nowSec: number
): void {
  // 1. Rural Fields, Pastures & Hay Bales across 45x45 km region (WORLD_FIELDS)
  for (const f of WORLD_FIELDS) {
    ctx.fillStyle =
      f.kind === 'wheat'
        ? '#b8963e'
        : f.kind === 'rapeseed'
          ? '#ca8a04'
          : f.kind === 'plowed'
            ? '#6b4f35'
            : '#4a7f40';
    drawRoundedRect(ctx, f.x, f.y, f.w, f.h, 18);
    ctx.fill();
    ctx.strokeStyle =
      f.kind === 'wheat' || f.kind === 'rapeseed'
        ? 'rgba(250, 204, 21, 0.42)'
        : 'rgba(255, 255, 255, 0.08)';
    ctx.lineWidth = 3;
    for (let row = f.y + 22; row < f.y + f.h - 14; row += 28) {
      ctx.beginPath();
      ctx.moveTo(f.x + 18, row);
      ctx.lineTo(f.x + f.w - 18, row);
      ctx.stroke();
    }
    if (f.kind === 'wheat') {
      // Rolled golden straw hay bales
      ctx.fillStyle = '#d97706';
      for (let bx = f.x + 120; bx < f.x + f.w - 80; bx += 360) {
        for (let by = f.y + 110; by < f.y + f.h - 80; by += 280) {
          ctx.beginPath();
          ctx.arc(bx, by, 18, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#fef08a';
          ctx.lineWidth = 2;
          ctx.stroke();
        }
      }
    }
  }

  // Grazing Dairy Cows on southern pastures
  const cowSpots = [
    { x: 7320 + MC_DX, y: 2740 + MC_DY },
    { x: 7640 + MC_DX, y: 2860 + MC_DY },
    { x: 8040 + MC_DX, y: 2680 + MC_DY },
    { x: 8420 + MC_DX, y: 2890 + MC_DY },
    { x: 9580 + MC_DX, y: 1825 + MC_DY },
    { x: 9840 + MC_DX, y: 1835 + MC_DY },
  ];
  for (let i = 0; i < cowSpots.length; i++) {
    const c = cowSpots[i];
    const wag = Math.sin(nowSec * 1.4 + i) * 3;
    ctx.save();
    ctx.translate(c.x + wag, c.y);
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.beginPath();
    ctx.ellipse(2, 4, 15, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f8fafc';
    drawRoundedRect(ctx, -14, -8, 28, 16, 6);
    ctx.fill();
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.arc(-4, -2, 4.5, 0, Math.PI * 2);
    ctx.arc(5, 3, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(14, 0, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Helper for Polish rural fences (drewniane & betonowe ogrodzenia), PKS stops, and roadside shrines
  const drawPlotFence = (r: { x: number; y: number; w: number; h: number }, style: 'wood' | 'concrete') => {
    ctx.save();
    const fx = r.x - 16;
    const fy = r.y - 14;
    const fw = r.w + 32;
    const fh = r.h + 28;
    ctx.strokeStyle = style === 'wood' ? '#92400e' : '#94a3b8';
    ctx.lineWidth = style === 'wood' ? 3 : 4;
    // Left, top, right, and partial front yard fence with wide driveway gate opening
    ctx.beginPath();
    ctx.moveTo(fx + fw * 0.35, fy + fh);
    ctx.lineTo(fx, fy + fh);
    ctx.lineTo(fx, fy);
    ctx.lineTo(fx + fw, fy);
    ctx.lineTo(fx + fw, fy + fh);
    ctx.lineTo(fx + fw * 0.65, fy + fh);
    ctx.stroke();
    // Fence posts
    ctx.fillStyle = style === 'wood' ? '#78350f' : '#cbd5e1';
    for (let px = fx; px <= fx + fw; px += 26) {
      ctx.fillRect(px - 2, fy - 3, 4, 6);
    }
    ctx.restore();
  };

  const drawPksBusStop = (px: number, py: number, villageLabel: string) => {
    ctx.save();
    ctx.translate(px, py);
    // Rustic green/metal shelter
    ctx.fillStyle = '#14532d';
    drawRoundedRect(ctx, -28, -10, 56, 18, 3);
    ctx.fill();
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = '#b45309';
    ctx.fillRect(-18, -3, 36, 5);
    // Classic Blue-White PKS Post Sign
    ctx.fillStyle = '#1d4ed8';
    drawRoundedRect(ctx, 32, -14, 24, 16, 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 8px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('PKS', 44, -3);
    ctx.fillStyle = '#fef08a';
    ctx.font = '700 8px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(villageLabel, 0, -16);
    ctx.restore();
  };

  const drawShrine = (sx: number, sy: number) => {
    ctx.save();
    ctx.fillStyle = '#991b1b';
    drawRoundedRect(ctx, sx + 8, sy + 8, 38, 38, 6);
    ctx.fill();
    ctx.fillStyle = '#f8fafc';
    drawRoundedRect(ctx, sx + 13, sy + 13, 28, 28, 4);
    ctx.fill();
    ctx.fillStyle = '#facc15';
    ctx.fillRect(sx + 25, sy + 16, 4, 22);
    ctx.fillRect(sx + 19, sy + 22, 16, 4);
    // Colorful flower bed around shrine
    ctx.fillStyle = '#ec4899';
    ctx.beginPath();
    ctx.arc(sx + 10, sy + 42, 3, 0, Math.PI * 2);
    ctx.arc(sx + 44, sy + 42, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  // Village Welcome Banner
  ctx.save();
  ctx.fillStyle = 'rgba(20, 83, 45, 0.92)';
  drawRoundedRect(ctx, 9220 + MC_DX, 560 + MC_DY, 220, 32, 8);
  ctx.fill();
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#fef9c3';
  ctx.font = '900 12px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('🌾 WITAMY WE WSI LIPOWA', 9330 + MC_DX, 580 + MC_DY);
  ctx.restore();

  // 2. Village Cottages & Wooden/Concrete Fences & Shrine & PKS Stop
  drawPlotFence(VILLAGE_STRUCTURES.cottage1, 'wood');
  drawPlotFence(VILLAGE_STRUCTURES.cottage2, 'concrete');
  drawPlotFence(VILLAGE_STRUCTURES.cottage3, 'wood');
  drawPlotFence(VILLAGE_STRUCTURES.barn, 'concrete');

  for (const [label, r, roof] of [
    ['🏡 Chata Sołtysa', VILLAGE_STRUCTURES.cottage1, '#9a3412'],
    ['🏡 Zagroda Kowalów', VILLAGE_STRUCTURES.cottage2, '#7c2d12'],
    ['🏡 Agroturystyka „Lipówka”', VILLAGE_STRUCTURES.cottage3, '#854d0e'],
  ] as const) {
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.fillRect(r.x + 8, r.y + 8, r.w, r.h);
    ctx.fillStyle = roof;
    drawRoundedRect(ctx, r.x, r.y, r.w, r.h, 8);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.fillRect(r.x + 8, r.y + r.h / 2 - 2, r.w - 16, 4);
    ctx.fillStyle = '#fef3c7';
    ctx.font = '800 11px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(label, r.x + r.w / 2, r.y + r.h - 14);
  }

  // Roadside shrines (Kapliczki) + PKS stops in Lipowa
  drawShrine(VILLAGE_STRUCTURES.shrine.x, VILLAGE_STRUCTURES.shrine.y);
  drawPksBusStop(10180 + MC_DX, 640 + MC_DY, 'PKS · WIEŚ LIPOWA');

  // 3. Staw Lipowy & Wooden Pier
  {
    const p = VILLAGE_POND_RECT;
    ctx.fillStyle = '#365314';
    drawRoundedRect(ctx, p.x - 12, p.y - 12, p.w + 24, p.h + 24, 48);
    ctx.fill();
    ctx.fillStyle = '#0369a1';
    drawRoundedRect(ctx, p.x, p.y, p.w, p.h, 42);
    ctx.fill();
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.35)';
    ctx.lineWidth = 2;
    const ripple = Math.sin(nowSec * 2.2) * 8;
    ctx.beginPath();
    ctx.ellipse(p.x + p.w * 0.45, p.y + p.h * 0.55, 62 + ripple, 24, 0, 0, Math.PI * 2);
    ctx.stroke();
    // Wooden pier
    ctx.fillStyle = '#78350f';
    ctx.fillRect(p.x + p.w / 2 - 22, p.y - 16, 44, 68);
    ctx.fillStyle = '#fef3c7';
    ctx.font = '800 12px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('🦆 STAW LIPOWY', p.x + p.w / 2, p.y + p.h / 2 + 6);
  }

  // 4. Red Barn, Silos, Tractor & Animated Windmill
  {
    const b = VILLAGE_STRUCTURES.barn;
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.fillRect(b.x + 8, b.y + 8, b.w, b.h);
    ctx.fillStyle = '#b91c1c';
    drawRoundedRect(ctx, b.x, b.y, b.w, b.h, 8);
    ctx.fill();
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 3;
    ctx.strokeRect(b.x + 12, b.y + 12, b.w - 24, b.h - 24);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 14px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('🚜 STODOŁA PGR LIPOWA', b.x + b.w / 2, b.y + b.h / 2 + 5);

    for (const silo of [VILLAGE_STRUCTURES.silo1, VILLAGE_STRUCTURES.silo2]) {
      ctx.fillStyle = '#cbd5e1';
      ctx.beginPath();
      ctx.arc(silo.x + silo.w / 2, silo.y + silo.h / 2, silo.w / 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 3;
      ctx.stroke();
    }

    // Parked Green Tractor
    const tr = VILLAGE_STRUCTURES.tractor;
    ctx.fillStyle = '#15803d';
    drawRoundedRect(ctx, tr.x, tr.y, tr.w, tr.h, 8);
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(tr.x + 6, tr.y - 6, 28, 10);
    ctx.fillRect(tr.x + 6, tr.y + tr.h - 4, 28, 10);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(tr.x + tr.w - 10, tr.y + 8, 8, 40);

    // Animated Windmill
    const wm = VILLAGE_STRUCTURES.windmill;
    const wcx = wm.x + wm.w / 2;
    const wcy = wm.y + wm.h / 2;
    ctx.fillStyle = '#78350f';
    ctx.beginPath();
    ctx.arc(wcx, wcy, 44, 0, Math.PI * 2);
    ctx.fill();
    ctx.save();
    ctx.translate(wcx, wcy);
    ctx.rotate(nowSec * 0.7);
    ctx.fillStyle = '#fef3c7';
    for (let k = 0; k < 4; k++) {
      ctx.rotate(Math.PI / 2);
      drawRoundedRect(ctx, -8, 12, 16, 76, 4);
      ctx.fill();
    }
    ctx.restore();
    ctx.fillStyle = '#facc15';
    ctx.font = '800 11px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('🌬️ WIATRAK', wcx, wm.y + wm.h + 18);
  }

  // 5. Sklep Wiejski GS & Karczma Pod Dębem exteriors
  {
    const vs = VILLAGE_SHOP_RECT;
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.fillRect(vs.x + 6, vs.y + 6, vs.w, vs.h);
    ctx.fillStyle = '#166534';
    drawRoundedRect(ctx, vs.x, vs.y, vs.w, vs.h, 8);
    ctx.fill();
    ctx.fillStyle = '#facc15';
    drawRoundedRect(ctx, vs.x + 14, vs.y + vs.h - 32, vs.w - 28, 24, 5);
    ctx.fill();
    ctx.fillStyle = '#052e16';
    ctx.font = '900 12px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('🌾 SKLEP WIEJSKI GS', vs.x + vs.w / 2, vs.y + vs.h - 15);
  }
  {
    const vi = VILLAGE_INN_RECT;
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.fillRect(vi.x + 6, vi.y + 6, vi.w, vi.h);
    ctx.fillStyle = '#78350f';
    drawRoundedRect(ctx, vi.x, vi.y, vi.w, vi.h, 10);
    ctx.fill();
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.fillStyle = '#92400e';
    drawRoundedRect(ctx, vi.x + 14, vi.y + 14, vi.w - 28, vi.h - 46, 6);
    ctx.fill();
    ctx.fillStyle = '#fef3c7';
    ctx.font = '900 14px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('🍖 KARCZMA „POD DĘBEM”', vi.x + vi.w / 2, vi.y + vi.h / 2);
    ctx.font = '700 10.5px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = '#fde68a';
    ctx.fillText('SWOJSKIE JADŁO · WIEŚ LIPOWA', vi.x + vi.w / 2, vi.y + vi.h / 2 + 20);
  }

  // =========================================================================
  // 6. ADDITIONAL GAS STATIONS ACROSS THE MAP (ORLEN Południe, S8/Brzozówka, Nowe Miasto)
  // =========================================================================
  for (const [r, stationTitle, subLabel] of [
    [GAS_STATION_SOUTH_RECT, 'ORLEN POŁUDNIE · 24H', 'EFECTA 95 · ⚡ VERVA 98 PREMIUM'],
    [GAS_STATION_VILLAGE_RECT, 'ORLEN S8 · BRZOZÓWKA', 'EFECTA 95 · ⚡ VERVA 98 PREMIUM'],
    [GAS_STATION_EAST_CITY_RECT, 'ORLEN NOWE MIASTO 24H', 'EFECTA 95 · ⚡ VERVA 98 PREMIUM'],
  ] as const) {
    ctx.fillStyle = '#475569';
    drawRoundedRect(ctx, r.x, r.y, r.w, r.h, 8);
    ctx.fill();

    ctx.fillStyle = '#f8fafc';
    drawRoundedRect(ctx, r.x + 16, r.y + 8, r.w - 32, 86, 8);
    ctx.fill();
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(r.x + 16, r.y + 8, r.w - 32, 16);

    ctx.fillStyle = '#0f172a';
    ctx.font = '900 15px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(stationTitle, r.x + r.w / 2, r.y + 52);
    ctx.fillStyle = '#b91c1c';
    ctx.font = '800 9.5px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(subLabel, r.x + r.w / 2, r.y + 74);

    // Fuel pump islands
    const pumpY = r.y + r.h - 46;
    for (const px of [r.x + 68, r.x + r.w / 2, r.x + r.w - 68]) {
      ctx.fillStyle = '#cbd5e1';
      drawRoundedRect(ctx, px - 26, pumpY, 52, 22, 5);
      ctx.fill();
      ctx.fillStyle = '#dc2626';
      drawRoundedRect(ctx, px - 10, pumpY + 3, 20, 16, 3);
      ctx.fill();
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(px - 6, pumpY + 6, 12, 5);
    }
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 3.5;
    ctx.strokeRect(r.x + 22, r.y + r.h - 62, r.w - 44, 52);
  }

  // =========================================================================
  // 7. SECOND VILLAGE: WIEŚ BRZOZÓWKA (x: 13200..15800)
  // =========================================================================
  {
    // Welcome Banner
    ctx.save();
    ctx.fillStyle = 'rgba(20, 83, 45, 0.92)';
    drawRoundedRect(ctx, 13450 + MC_DX, 560 + MC_DY, 250, 32, 8);
    ctx.fill();
    ctx.strokeStyle = '#4ade80';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#ecfdf5';
    ctx.font = '900 12px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('🌿 WITAMY WE WSI BRZOZÓWKA', 13575 + MC_DX, 580 + MC_DY);
    ctx.restore();

    // Apple Orchard (Sad Jabłoniowy)
    const orch = VILLAGE2_STRUCTURES.orchard;
    ctx.fillStyle = '#3f6212';
    drawRoundedRect(ctx, orch.x, orch.y, orch.w, orch.h, 16);
    ctx.fill();
    for (let ox = orch.x + 45; ox < orch.x + orch.w - 35; ox += 75) {
      for (let oy = orch.y + 45; oy < orch.y + orch.h - 35; oy += 75) {
        ctx.fillStyle = '#15803d';
        ctx.beginPath();
        ctx.arc(ox, oy, 22, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ef4444';
        ctx.beginPath();
        ctx.arc(ox - 6, oy - 4, 3.2, 0, Math.PI * 2);
        ctx.arc(ox + 7, oy + 5, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.fillStyle = '#fef08a';
    ctx.font = '800 12px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('🍎 SAD JABŁONIOWY BRZOZÓWKA', orch.x + orch.w / 2, orch.y + 24);

    // Fences around Brzozówka plots + PKS stop + Roadside shrine
    drawPlotFence(VILLAGE2_STRUCTURES.cottage1, 'wood');
    drawPlotFence(VILLAGE2_STRUCTURES.cottage2, 'concrete');
    drawPlotFence(VILLAGE2_STRUCTURES.cottage3, 'wood');
    drawPlotFence(VILLAGE2_STRUCTURES.sawmill, 'concrete');
    drawPksBusStop(14040 + MC_DX, 640 + MC_DY, 'PKS · BRZOZÓWKA');
    drawShrine(15010 + MC_DX, 565 + MC_DY);

    // Cottages, Sawmill & Wooden Church
    for (const [label, r, roof] of [
      ['🏡 Chata pod Brzozą', VILLAGE2_STRUCTURES.cottage1, '#78350f'],
      ['🏡 Siedlisko Leśne', VILLAGE2_STRUCTURES.cottage2, '#9a3412'],
      ['🏡 Pasieka u Bartnika', VILLAGE2_STRUCTURES.cottage3, '#854d0e'],
      ['🪵 Tartak Drzewny „Brzoza”', VILLAGE2_STRUCTURES.sawmill, '#57534e'],
      ['⛪ Drewniany Kościółek', VILLAGE2_STRUCTURES.church, '#7c2d12'],
    ] as const) {
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.fillRect(r.x + 7, r.y + 7, r.w, r.h);
      ctx.fillStyle = roof;
      drawRoundedRect(ctx, r.x, r.y, r.w, r.h, 8);
      ctx.fill();
      ctx.strokeStyle = '#fde68a';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = '#fef3c7';
      ctx.font = '800 11px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(label, r.x + r.w / 2, r.y + r.h / 2 + 4);
    }

    // Sklep Wiejski „Brzozówka” & Gospoda „Pod Brzozą”
    const v2s = VILLAGE2_SHOP_RECT;
    ctx.fillStyle = '#065f46';
    drawRoundedRect(ctx, v2s.x, v2s.y, v2s.w, v2s.h, 8);
    ctx.fill();
    ctx.strokeStyle = '#34d399';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.fillStyle = '#ecfdf5';
    ctx.font = '900 12px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('🌿 SKLEP „BRZOZÓWKA”', v2s.x + v2s.w / 2, v2s.y + v2s.h / 2 + 4);

    const v2i = VILLAGE2_INN_RECT;
    ctx.fillStyle = '#78350f';
    drawRoundedRect(ctx, v2i.x, v2i.y, v2i.w, v2i.h, 10);
    ctx.fill();
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.fillStyle = '#fef3c7';
    ctx.font = '900 13px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('🥟 GOSPODA „POD BRZOZĄ”', v2i.x + v2i.w / 2, v2i.y + v2i.h / 2 + 4);
  }

  // =========================================================================
  // 8. THIRD VILLAGE: WIEŚ SŁONECZNA NAD JEZIOREM
  // =========================================================================
  {
    ctx.save();
    ctx.fillStyle = 'rgba(14, 116, 144, 0.92)';
    drawRoundedRect(ctx, 16180 + MC_DX, 2130 + MC_DY, 260, 32, 8);
    ctx.fill();
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#fef9c3';
    ctx.font = '900 12px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('🌻 WITAMY WE WSI SŁONECZNA', 16310 + MC_DX, 2150 + MC_DY);
    ctx.restore();

    // Jezioro Słoneczne & Wooden Pier + Sailboats
    const lk = VILLAGE3_LAKE_RECT;
    ctx.fillStyle = '#fde68a'; // sandy beach shore
    drawRoundedRect(ctx, lk.x - 18, lk.y - 18, lk.w + 36, lk.h + 36, 64);
    ctx.fill();
    ctx.fillStyle = '#0284c7';
    drawRoundedRect(ctx, lk.x, lk.y, lk.w, lk.h, 54);
    ctx.fill();
    // Wooden pier
    ctx.fillStyle = '#78350f';
    ctx.fillRect(lk.x + lk.w / 2 - 26, lk.y - 18, 52, 110);
    // Moored sailboats
    for (const bx of [lk.x + 260, lk.x + lk.w - 260]) {
      const bob = Math.sin(nowSec * 2 + bx) * 4;
      ctx.fillStyle = '#f8fafc';
      drawRoundedRect(ctx, bx - 18, lk.y + 150 + bob, 36, 78, 14);
      ctx.fill();
      ctx.fillStyle = '#38bdf8';
      drawRoundedRect(ctx, bx - 10, lk.y + 168 + bob, 20, 34, 6);
      ctx.fill();
    }
    ctx.fillStyle = '#e0f2fe';
    ctx.font = '900 16px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('⛵ JEZIORO SŁONECZNE & PRZYSTAŃ', lk.x + lk.w / 2, lk.y + lk.h / 2 + 20);

    drawPlotFence(VILLAGE3_STRUCTURES.cottage1, 'wood');
    drawPlotFence(VILLAGE3_STRUCTURES.cottage2, 'wood');
    drawPksBusStop(17160 + MC_DX, 2300 + MC_DY, 'PKS · SŁONECZNA');
    drawShrine(16640 + MC_DX, 2225 + MC_DY);

    for (const [label, r, roof] of [
      ['🏡 Domek Letniskowy #1', VILLAGE3_STRUCTURES.cottage1, '#0369a1'],
      ['🏡 Domek Letniskowy #2', VILLAGE3_STRUCTURES.cottage2, '#0f766e'],
      ['🛶 Przystań Kajakowa', VILLAGE3_STRUCTURES.boathouse, '#b45309'],
    ] as const) {
      ctx.fillStyle = roof;
      drawRoundedRect(ctx, r.x, r.y, r.w, r.h, 8);
      ctx.fill();
      ctx.strokeStyle = '#e0f2fe';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.font = '800 11px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(label, r.x + r.w / 2, r.y + r.h / 2 + 4);
    }

    const v3s = VILLAGE3_SHOP_RECT;
    ctx.fillStyle = '#ca8a04';
    drawRoundedRect(ctx, v3s.x, v3s.y, v3s.w, v3s.h, 8);
    ctx.fill();
    ctx.fillStyle = '#fef9c3';
    ctx.font = '900 12px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('🌻 SKLEP „SŁONECZNY”', v3s.x + v3s.w / 2, v3s.y + v3s.h / 2 + 4);

    const v3i = VILLAGE3_INN_RECT;
    ctx.fillStyle = '#0c4a6e';
    drawRoundedRect(ctx, v3i.x, v3i.y, v3i.w, v3i.h, 10);
    ctx.fill();
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.fillStyle = '#e0f2fe';
    ctx.font = '900 13px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('🐟 TAWERNA „NAD JEZIOREM”', v3i.x + v3i.w / 2, v3i.y + v3i.h / 2 + 4);
  }

  // =========================================================================
  // 9. SECOND CITY: NOWE MIASTO „BURSZTYNOWE”
  // =========================================================================
  {
    // Urban lawn & plaza backdrop for Nowe Miasto
    ctx.fillStyle = '#4c7c44';
    ctx.fillRect(EAST_CITY_WEST_X, MC_DY, EAST_CITY_EAST_X - EAST_CITY_WEST_X, 2240);
    ctx.fillStyle = '#334155';
    ctx.fillRect(EAST_CITY_WEST_X + 180, 610 + MC_DY, 5200, 360);

    // City Welcome Portal Sign
    ctx.save();
    ctx.fillStyle = '#0f172a';
    drawRoundedRect(ctx, 19660 + MC_DX, 322 + MC_DY, 340, 36, 8);
    ctx.fill();
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.fillStyle = '#fde047';
    ctx.font = '900 13px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('🏙️ NOWE MIASTO „BURSZTYNOWE”', 19830 + MC_DX, 345 + MC_DY);
    ctx.restore();

    // Commercial & Landmark Buildings in Nowe Miasto
    for (const [r, bgHex, borderHex, title, subtitle] of [
      [EAST_CITY_MALL_RECT, '#1e1b4b', '#f59e0b', '🛍️ GALERIA AMBER MALL', 'MODA · ZEGARKI · PRESTIŻ'],
      [EAST_CITY_BANK_RECT, '#0c192c', '#38bdf8', '🏦 CENTRUM mBANK VIP', 'ODDZIAŁ & BANKOMAT 24/7'],
      [EAST_CITY_RESTAURANT_RECT, '#1c1917', '#eab308', '🥂 AMBER GOLD 5★', 'RESTAURACJA PANORAMA'],
      [EAST_CITY_GYM_RECT, '#0f172a', '#f97316', '💪 TITAN FITNESS ARENA', 'SIŁOWNIA & SPA NOWE MIASTO'],
      [EAST_CITY_CLUB_RECT, '#2e1065', '#ec4899', '🍸 KLUB AMBER NIGHT VIP', 'MUZYKA · LOŻE · DRINKS'],
      [EAST_CITY_TOWER_RECT, '#090d16', '#38bdf8', '🏙️ AMBER SKYSCRAPER', 'WIEŻOWIEC BIZNESOWY 45 PIĘTER'],
    ] as const) {
      ctx.fillStyle = 'rgba(0,0,0,0.34)';
      drawRoundedRect(ctx, r.x + 8, r.y + 8, r.w, r.h, 12);
      ctx.fill();
      ctx.fillStyle = bgHex;
      drawRoundedRect(ctx, r.x, r.y, r.w, r.h, 12);
      ctx.fill();
      ctx.strokeStyle = borderHex;
      ctx.lineWidth = 3;
      ctx.stroke();

      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      drawRoundedRect(ctx, r.x + 16, r.y + 18, r.w - 32, r.h - 36, 8);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.font = '900 15px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(title, r.x + r.w / 2, r.y + r.h / 2 - 4);
      ctx.fillStyle = borderHex;
      ctx.font = '800 10px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(subtitle, r.x + r.w / 2, r.y + r.h / 2 + 16);
    }

    // Park Bursztynowy in Nowe Miasto
    const ep = EAST_CITY_PARK_RECT;
    ctx.fillStyle = '#14532d';
    drawRoundedRect(ctx, ep.x, ep.y, ep.w, ep.h, 16);
    ctx.fill();
    ctx.strokeStyle = '#4ade80';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.fillStyle = '#0ea5e9';
    ctx.beginPath();
    ctx.arc(ep.x + ep.w / 2, ep.y + ep.h / 2, 42, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ecfdf5';
    ctx.font = '900 13px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('🌳 PARK BURSZTYNOWY', ep.x + ep.w / 2, ep.y + 28);
  }

  // =========================================================================
  // 10. ROZLEGŁE LASY PAŃSTWOWE (FOREST_OBSTACLE_RECTS) — dostępne pieszo (runo + ścieżki + polana; korony drzew rysowane nad postacią)
  // =========================================================================
  for (const fr of FOREST_OBSTACLE_RECTS) {
    const cx = fr.x + fr.w * 0.5;
    const cy = fr.y + fr.h * 0.5;
    ctx.save();
    // Deep mossy woodland floor
    ctx.fillStyle = '#1c3f23';
    drawRoundedRect(ctx, fr.x, fr.y, fr.w, fr.h, 24);
    ctx.fill();
    ctx.strokeStyle = '#166534';
    ctx.lineWidth = 3.5;
    ctx.stroke();

    // Central grassy/mossy glade
    ctx.fillStyle = '#254d2b';
    ctx.beginPath();
    ctx.ellipse(cx, cy, Math.min(115, fr.w * 0.22), Math.min(82, fr.h * 0.22), 0, 0, Math.PI * 2);
    ctx.fill();

    // Dirt pedestrian footpaths crossing N-S and E-W into the glade
    ctx.fillStyle = '#7f6444';
    ctx.fillRect(cx - 18, fr.y + 8, 36, fr.h - 16);
    ctx.fillRect(fr.x + 8, cy - 18, fr.w - 16, 36);
    ctx.fillStyle = '#9c8260';
    ctx.fillRect(cx - 10, fr.y + 8, 20, fr.h - 16);
    ctx.fillRect(fr.x + 8, cy - 10, fr.w - 16, 20);

    // Subtle fallen logs & fern patches inside the mossy clearing
    ctx.fillStyle = '#5c3a21';
    drawRoundedRect(ctx, cx - 54, cy + 36, 42, 9, 4);
    ctx.fill();
    drawRoundedRect(ctx, cx + 22, cy - 42, 36, 8, 4);
    ctx.fill();
    for (const [fx, fy] of [
      [cx - 72, cy - 28],
      [cx + 68, cy + 26],
      [cx - 38, cy - 48],
      [cx + 46, cy - 18],
    ]) {
      ctx.fillStyle = '#3f6212';
      ctx.beginPath();
      ctx.arc(fx, fy, 9, 0, Math.PI * 2);
      ctx.fill();
    }

    // Wooden ground marker in clearing
    ctx.fillStyle = 'rgba(6, 78, 59, 0.88)';
    drawRoundedRect(ctx, cx - 135, cy - 16, 270, 32, 9);
    ctx.fill();
    ctx.strokeStyle = '#4ade80';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.fillStyle = '#dcfce7';
    ctx.font = '800 12px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('🌲 LASY PAŃSTWOWE · WEJŚCIE PIESZO', cx, cy + 4.5);
    ctx.restore();
  }

  // =========================================================================
  // 11. STREFA PRZEMYSŁOWA „ŻERAŃ-LOGISTYK” (południe pod A2)
  // =========================================================================
  {
    for (const [r, bg, border, title, sub] of [
      [INDUSTRIAL_LOGISTICS_RECT, '#1e293b', '#f59e0b', '🏭 CENTRUM LOGISTYCZNE „ŻERAŃ-CARGO”', 'TERMINAL TIR · MAGAZYNY WYSOKIEGO SKŁADOWANIA'],
      [INDUSTRIAL_FACTORY_1_RECT, '#0f172a', '#38bdf8', '⚙️ FABRYKA PODZESPOŁÓW „STAL-POL”', 'STREFA PRZEMYSŁOWA · RAMPA ZAŁADUNKOWA'],
      [INDUSTRIAL_FACTORY_2_RECT, '#18181b', '#a855f7', '📦 MAGAZYN CENTRALNY „EURO-FREIGHT”', 'DOKOWANIE CIĘŻARÓWEK 24/7'],
    ] as const) {
      ctx.fillStyle = 'rgba(0,0,0,0.34)';
      drawRoundedRect(ctx, r.x + 8, r.y + 8, r.w, r.h, 10);
      ctx.fill();
      ctx.fillStyle = bg;
      drawRoundedRect(ctx, r.x, r.y, r.w, r.h, 10);
      ctx.fill();
      ctx.strokeStyle = border;
      ctx.lineWidth = 3;
      ctx.stroke();

      // Loading dock bays along front edge
      for (let dx = r.x + 40; dx < r.x + r.w - 40; dx += 68) {
        ctx.fillStyle = '#334155';
        ctx.fillRect(dx, r.y + 8, 44, 18);
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(dx, r.y + 8, 44, 18);
      }

      ctx.fillStyle = '#f8fafc';
      ctx.font = '900 14px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(title, r.x + r.w / 2, r.y + r.h / 2 - 4);
      ctx.fillStyle = border;
      ctx.font = '800 10px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(sub, r.x + r.w / 2, r.y + r.h / 2 + 16);
    }

    // Company TIR Fleet Asphalt Bays flanking Centrum Logistyczne „ŻERAŃ-CARGO”
    {
      const leftYard = { x: MC_DX + 1660, y: MC_DY + 2365, w: 420, h: 255 };
      const rightYard = { x: MC_DX + 2795, y: MC_DY + 2365, w: 235, h: 255 };
      for (const yard of [leftYard, rightYard]) {
        ctx.fillStyle = '#252f3f';
        drawRoundedRect(ctx, yard.x, yard.y, yard.w, yard.h, 8);
        ctx.fill();
        ctx.strokeStyle = 'rgba(245, 158, 11, 0.55)';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(248, 250, 252, 0.45)';
      ctx.lineWidth = 1.6;
      for (const bay of COMPANY_TRUCK_YARD_BAYS) {
        ctx.strokeRect(bay.x - 24, bay.y - 82, 48, 156);
      }
      ctx.fillStyle = '#fbbf24';
      ctx.font = '800 9px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('🚛 BAZA FLOTY TIR · STANOWISKA 1–6', leftYard.x + leftYard.w / 2, leftYard.y + 18);
      ctx.fillText('🚛 FLOTA TIR · 7–10', rightYard.x + rightYard.w / 2, rightYard.y + 18);
    }

    // =========================================================================
    // 11B. SALON STACJONARNY MOTO CENTER (Przeszklona elewacja + parking + ekspozycja)
    // =========================================================================
    {
      const r = MOTO_CENTER_RECT;
      // Front customer parking apron with marked bays & demo bikes outside
      ctx.fillStyle = '#334155';
      ctx.fillRect(r.x - 10, r.y + r.h, r.w + 20, 56);
      ctx.strokeStyle = 'rgba(248, 250, 252, 0.55)';
      ctx.lineWidth = 1.5;
      for (let bx = r.x + 28; bx <= r.x + r.w - 28; bx += 72) {
        ctx.beginPath();
        ctx.moveTo(bx, r.y + r.h + 6);
        ctx.lineTo(bx, r.y + r.h + 48);
        ctx.stroke();
      }
      // Demo vehicles parked outside front glass
      drawTopDownMotoVehicle(ctx, {
        x: r.x + 76,
        y: r.y + r.h + 26,
        angle: -Math.PI / 2,
        paintHex: '#ef4444',
        motoCategory: 'motorcycle_brand',
        headlightsOn: lighting.lampIntensity > 0.2,
      });
      drawTopDownMotoVehicle(ctx, {
        x: r.x + r.w - 86,
        y: r.y + r.h + 26,
        angle: -Math.PI / 2,
        paintHex: '#f97316',
        motoCategory: 'quad',
        headlightsOn: lighting.lampIntensity > 0.2,
      });

      // Building shadow & modern dark anthracite shell
      ctx.fillStyle = 'rgba(0,0,0,0.34)';
      drawRoundedRect(ctx, r.x + 8, r.y + 8, r.w, r.h, 12);
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      drawRoundedRect(ctx, r.x, r.y, r.w, r.h, 12);
      ctx.fill();
      ctx.strokeStyle = '#f97316';
      ctx.lineWidth = 3;
      ctx.stroke();

      // Glazed glass showroom hall on south side (display bikes visible from outside)
      ctx.fillStyle = lighting.lampIntensity > 0.2 ? '#1e293b' : '#334155';
      drawRoundedRect(ctx, r.x + 14, r.y + r.h - 116, r.w - 28, 98, 6);
      ctx.fill();
      // Glass facade reflection strip along south entrance
      ctx.fillStyle = 'rgba(186, 230, 253, 0.28)';
      ctx.fillRect(r.x + 14, r.y + r.h - 16, r.w - 28, 12);

      // Display spotlights & demo vehicles visible under glass roof
      const demoSpecs: Array<{ dx: number; cat: MotoVehicleCategory; col: string }> = [
        { dx: 80, cat: 'motorcycle_brand', col: '#ef4444' },
        { dx: 185, cat: 'motocross', col: '#f97316' },
        { dx: 375, cat: 'quad', col: '#10b981' },
        { dx: 480, cat: 'escooter', col: '#38bdf8' },
      ];
      for (const ds of demoSpecs) {
        ctx.fillStyle = 'rgba(255,255,255,0.1)';
        ctx.beginPath();
        ctx.arc(r.x + ds.dx, r.y + r.h - 66, 28, 0, Math.PI * 2);
        ctx.fill();
        drawTopDownMotoVehicle(ctx, {
          x: r.x + ds.dx,
          y: r.y + r.h - 66,
          angle: -Math.PI / 2,
          paintHex: ds.col,
          motoCategory: ds.cat,
          headlightsOn: true,
        });
      }

      // Giant illuminated MOTO CENTER roof sign
      ctx.fillStyle = '#ea580c';
      drawRoundedRect(ctx, r.x + 42, r.y + 24, r.w - 84, 72, 10);
      ctx.fill();
      ctx.strokeStyle = '#fed7aa';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 24px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('MOTO CENTER', r.x + r.w / 2, r.y + 58);
      ctx.fillStyle = '#ffedd5';
      ctx.font = '800 10.5px "Plus Jakarta Sans", sans-serif';
      ctx.fillText('SALON MOTOCYKLI · QUADY · CROSS · ENDURO · SERWIS', r.x + r.w / 2, r.y + 80);
    }
  }

  // =========================================================================
  // 12. PASMA GÓRSKIE NA PÓŁNOCY MAPY (Karkonosze NW & Tatry Wschodnie NE, y: 0..4200) + TUNELE
  // =========================================================================
  {
    for (const m of WORLD_MOUNTAIN_MASSIFS) {
      ctx.fillStyle = '#334155';
      drawRoundedRect(ctx, m.rect.x, m.rect.y, m.rect.w, m.rect.h, 36);
      ctx.fill();
      ctx.fillStyle = '#475569';
      drawRoundedRect(ctx, m.rect.x + 80, m.rect.y + 60, m.rect.w - 160, m.rect.h - 120, 28);
      ctx.fill();
      if (m.hasSnowCap) {
        ctx.fillStyle = '#f1f5f9';
        drawRoundedRect(ctx, m.rect.x + 220, m.rect.y + 120, m.rect.w - 440, m.rect.h - 240, 22);
        ctx.fill();
      }
      ctx.fillStyle = m.hasSnowCap ? '#0f172a' : '#f8fafc';
      ctx.font = '900 16px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`🏔️ ${m.name} (${m.elevationM} m n.p.m.)`, m.rect.x + m.rect.w / 2, m.rect.y + m.rect.h / 2 + 6);
    }

    // Mountain Road Tunnels on DK-28 (Tunel pod Śnieżką & Tunel Tatrzański)
    for (const [tun, tunTitle] of [
      [MTN_TUNNEL_WEST_RECT, '🚇 TUNEL GÓRSKI DK-28 „POD ŚNIEŻKĄ”'],
      [MTN_TUNNEL_EAST_RECT, '🚇 TUNEL GÓRSKI DK-28 „TATRZAŃSKI”'],
    ] as const) {
      ctx.save();
      ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
      drawRoundedRect(ctx, tun.x, tun.y, tun.w, tun.h, 12);
      ctx.fill();
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 4;
      ctx.stroke();
      // Concrete tunnel portals at left & right ends
      ctx.fillStyle = '#64748b';
      ctx.fillRect(tun.x - 12, tun.y - 14, 28, tun.h + 28);
      ctx.fillRect(tun.x + tun.w - 16, tun.y - 14, 28, tun.h + 28);
      ctx.fillStyle = '#fde047';
      ctx.font = '900 13px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(tunTitle, tun.x + tun.w / 2, tun.y - 12);
      ctx.restore();
    }

    // Schronisko Górskie „Pod Śnieżką” & Stacja Orlen Górski
    const mc = MOUNTAIN_CHALET_RECT;
    ctx.fillStyle = '#451a03';
    drawRoundedRect(ctx, mc.x, mc.y, mc.w, mc.h, 12);
    ctx.fill();
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = '#fef3c7';
    ctx.font = '900 15px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('🏔️ SCHRONISKO GÓRSKIE „POD ŚNIEŻKĄ”', mc.x + mc.w / 2, mc.y + mc.h / 2 - 4);
    ctx.fillStyle = '#fde047';
    ctx.font = '800 10.5px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('PUNKT WIDOKOWY · GORĄCA HERBATA · PARKING DK-28', mc.x + mc.w / 2, mc.y + mc.h / 2 + 16);

    const mg = GAS_STATION_MOUNTAIN_RECT;
    ctx.fillStyle = '#991b1b';
    drawRoundedRect(ctx, mg.x, mg.y, mg.w, mg.h, 10);
    ctx.fill();
    ctx.strokeStyle = '#f87171';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 13px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('⛽ STACJA ORLEN GÓRSKI 24/7', mg.x + mg.w / 2, mg.y + mg.h / 2 + 5);
  }

  // =========================================================================
  // 13. RZEKI REGIONALNE (WORLD_RIVERS) & MOSTY DROGOWE (WORLD_BRIDGES)
  // =========================================================================
  {
    for (const rv of WORLD_RIVERS) {
      ctx.save();
      ctx.fillStyle = '#fde68a';
      ctx.fillRect(rv.rect.x, rv.rect.y - 12, rv.rect.w, rv.rect.h + 24);
      ctx.fillStyle = '#0284c7';
      ctx.fillRect(rv.rect.x, rv.rect.y, rv.rect.w, rv.rect.h);
      ctx.strokeStyle = 'rgba(186, 230, 253, 0.35)';
      ctx.lineWidth = 3;
      for (let rx = 400; rx < rv.rect.w - 400; rx += 900) {
        ctx.beginPath();
        ctx.moveTo(rx, rv.rect.y + rv.rect.h * 0.35);
        ctx.lineTo(rx + 280, rv.rect.y + rv.rect.h * 0.35);
        ctx.moveTo(rx + 180, rv.rect.y + rv.rect.h * 0.68);
        ctx.lineTo(rx + 460, rv.rect.y + rv.rect.h * 0.68);
        ctx.stroke();
      }
      ctx.fillStyle = '#e0f2fe';
      ctx.font = '900 15px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      for (const lx of [5000, 15200, 29000, 39200]) {
        ctx.fillText(`🌊 ${rv.name.toUpperCase()}`, lx, rv.rect.y + rv.rect.h / 2 + 5);
      }
      ctx.restore();
    }

    for (const br of WORLD_BRIDGES) {
      ctx.save();
      ctx.fillStyle = '#334155';
      drawRoundedRect(ctx, br.rect.x - 14, br.rect.y, br.rect.w + 28, br.rect.h, 6);
      ctx.fill();
      ctx.fillStyle = '#242f40';
      ctx.fillRect(br.rect.x, br.rect.y, br.rect.w, br.rect.h);
      // Steel bridge railings on left & right sides
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(br.rect.x - 10, br.rect.y, 6, br.rect.h);
      ctx.fillRect(br.rect.x + br.rect.w + 4, br.rect.y, 6, br.rect.h);
      ctx.strokeStyle = 'rgba(248, 250, 252, 0.68)';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([20, 16]);
      ctx.beginPath();
      ctx.moveTo(br.rect.x + br.rect.w / 2, br.rect.y + 12);
      ctx.lineTo(br.rect.x + br.rect.w / 2, br.rect.y + br.rect.h - 12);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }
  }

  // =========================================================================
  // 14. MIASTA, MIASTECZKA I WSIE REGIONU + MAKIETY BUDYNKÓW, APTEKI I WARSZTATY
  // =========================================================================
  {
    const gm = GRYFOW_MARKET_RECT;
    // Outer stone border & historic granite cobblestone market square (Rynek Zdrojowy — NO flat asphalt!)
    fillPolishSurface(ctx, gm.x - 40, gm.y - 30, gm.w + 80, gm.h + 60, 'sidewalk_paving');
    ctx.save();
    drawRoundedRect(ctx, gm.x, gm.y, gm.w, gm.h, 12);
    ctx.clip();
    fillPolishSurface(ctx, gm.x, gm.y, gm.w, gm.h, 'cobble_granite');
    ctx.fillStyle = 'rgba(40, 32, 24, 0.25)';
    ctx.fillRect(gm.x, gm.y, gm.w, gm.h);
    ctx.restore();
    ctx.strokeStyle = '#d97706';
    ctx.lineWidth = 3;
    drawRoundedRect(ctx, gm.x, gm.y, gm.w, gm.h, 12);
    ctx.stroke();
    ctx.fillStyle = '#fef3c7';
    ctx.font = '900 15px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('🏛️ RYNEK ZDROJOWY W GRYFOWIE-ZDROJU', gm.x + gm.w / 2, gm.y + gm.h / 2 - 4);
    ctx.fillStyle = '#fde047';
    ctx.font = '800 10.5px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('UZDROWISKO · FONTANNA · KAWIARNIE · DEPTAK', gm.x + gm.w / 2, gm.y + gm.h / 2 + 16);

    for (const [r, bg, border, title] of [
      [GRYFOW_TOWN_HALL_RECT, '#1e293b', '#38bdf8', '🏛️ RATUSZ MIEJSKI GRYFÓW'],
      [GRYFOW_INN_RECT, '#451a03', '#fb923c', '🍲 KARCZMA ZDROJOWA „U GRYFA”'],
      [PODGORZYN_INN_RECT, '#3f2e21', '#facc15', '🪵 KARCZMA GÓRALSKA „PODGÓRZYN”'],
      [PODGORZYN_COTTAGE_1_RECT, '#5c3a21', '#fde047', '🏡 CHATA GÓRALSKA #1'],
      [PODGORZYN_COTTAGE_2_RECT, '#5c3a21', '#fde047', '🏡 CHATA GÓRALSKA #2'],
      [ZAKOPANE_CHALET_RECT, '#451a03', '#f59e0b', '🏔️ KARCZMA & DEPTAK „KRUPÓWKI” ZAKOPANE'],
      [STARY_TORUN_TOWN_HALL_RECT, '#7c2d12', '#fbbf24', '🏰 RATUSZ GOTYCKI · STARY TORUŃ'],
      [KATOWICE_SPODEK_ARENA_RECT, '#0f172a', '#38bdf8', '🛸 HALA WIDOWISKOWA „SPODEK” KATOWICE-PŁD'],
      [ZLOTOPOLICE_CHURCH_RECT, '#78350f', '#fde047', '⛪ KOŚCIÓŁ & PLEBANIA · WIEŚ ZŁOTOPOLICE'],
      [SOSNOWA_MILL_RECT, '#3f6212', '#a3e635', '🌲 TARTAK & LEŚNICZÓWKA · WIEŚ SOSNOWA'],
      [GDANSK_PORT_TERMINAL_RECT, '#1e293b', '#f97316', '🚢 TERMINAL KONTENEROWY BCT · GDAŃSK-PORT'],
    ] as const) {
      ctx.fillStyle = bg;
      drawRoundedRect(ctx, r.x, r.y, r.w, r.h, 10);
      ctx.fill();
      ctx.strokeStyle = border;
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 12px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(title, r.x + r.w / 2, r.y + r.h / 2 + 4);
    }

    // Non-interactive Urban & Rural Mockup Buildings (WORLD_MOCKUP_BUILDINGS)
    for (const mb of WORLD_MOCKUP_BUILDINGS) {
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      drawRoundedRect(ctx, mb.rect.x + 6, mb.rect.y + 6, mb.rect.w, mb.rect.h, 10);
      ctx.fill();
      ctx.fillStyle = mb.roofHex;
      drawRoundedRect(ctx, mb.rect.x, mb.rect.y, mb.rect.w, mb.rect.h, 10);
      ctx.fill();
      ctx.strokeStyle = mb.accentHex;
      ctx.lineWidth = 2.2;
      ctx.stroke();
      ctx.fillStyle = '#f8fafc';
      ctx.font = '800 11px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(mb.label, mb.rect.x + mb.rect.w / 2, mb.rect.y + mb.rect.h / 2 + 4);
    }

    // Regional Pharmacies (EXTRA_PHARMACY_BUILDINGS)
    for (const ph of EXTRA_PHARMACY_BUILDINGS) {
      ctx.fillStyle = '#064e3b';
      drawRoundedRect(ctx, ph.rect.x, ph.rect.y, ph.rect.w, ph.rect.h, 10);
      ctx.fill();
      ctx.strokeStyle = '#10b981';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.fillStyle = '#ecfdf5';
      ctx.font = '900 11.5px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`➕ ${ph.title}`, ph.rect.x + ph.rect.w / 2, ph.rect.y + ph.rect.h / 2 + 4);
    }

    // Regional Auto Workshops (EXTRA_WORKSHOP_BUILDINGS)
    for (const ws of EXTRA_WORKSHOP_BUILDINGS) {
      ctx.fillStyle = '#1e293b';
      drawRoundedRect(ctx, ws.rect.x, ws.rect.y, ws.rect.w, ws.rect.h, 10);
      ctx.fill();
      ctx.strokeStyle = '#f97316';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.fillStyle = '#ffedd5';
      ctx.font = '900 11.5px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`🔧 ${ws.title}`, ws.rect.x + ws.rect.w / 2, ws.rect.y + ws.rect.h / 2 + 4);
    }

    // Authentic German (DE) & Slovak (SK) shops, gas stations, pharmacies, workshops & restaurants
    for (const fb of FOREIGN_BRAND_BUILDINGS) {
      const r = fb.rect;
      ctx.save();
      ctx.fillStyle = 'rgba(0,0,0,0.32)';
      drawRoundedRect(ctx, r.x + 7, r.y + 7, r.w, r.h, 12);
      ctx.fill();

      ctx.fillStyle = fb.bgHex;
      drawRoundedRect(ctx, r.x, r.y, r.w, r.h, 12);
      ctx.fill();
      ctx.strokeStyle = fb.accentHex;
      ctx.lineWidth = 3;
      ctx.stroke();

      // Top brand accent stripe
      ctx.fillStyle = fb.accentHex;
      ctx.fillRect(r.x + 12, r.y + 12, r.w - 24, 10);

      // Small country flag badge in top-right corner
      const fx = r.x + r.w - 36;
      const fy = r.y + 28;
      if (fb.country === 'DE') {
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(fx, fy, 24, 5);
        ctx.fillStyle = '#dc2626';
        ctx.fillRect(fx, fy + 5, 24, 5);
        ctx.fillStyle = '#facc15';
        ctx.fillRect(fx, fy + 10, 24, 5);
      } else {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(fx, fy, 24, 5);
        ctx.fillStyle = '#2563eb';
        ctx.fillRect(fx, fy + 5, 24, 5);
        ctx.fillStyle = '#dc2626';
        ctx.fillRect(fx, fy + 10, 24, 5);
      }

      // Gas station pump islands under south edge of canopy
      if (fb.kind === 'gas') {
        ctx.fillStyle = '#cbd5e1';
        ctx.fillRect(r.x + 28, r.y + r.h - 46, r.w - 56, 22);
        ctx.fillStyle = '#0f172a';
        for (let px = r.x + 56; px < r.x + r.w - 56; px += 72) {
          ctx.fillRect(px, r.y + r.h - 42, 30, 14);
        }
      }

      const icon =
        fb.kind === 'gas'
          ? '⛽ '
          : fb.kind === 'pharmacy'
            ? '➕ '
            : fb.kind === 'workshop'
              ? '🔧 '
              : fb.kind === 'restaurant'
                ? '🍽️ '
                : '🛒 ';
      ctx.fillStyle = fb.textHex;
      ctx.textAlign = 'center';
      ctx.font = '900 18px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(`${icon}${fb.brand}`, r.x + r.w / 2, r.y + r.h * 0.48);
      ctx.font = '700 11px "Plus Jakarta Sans", sans-serif';
      ctx.globalAlpha = 0.92;
      ctx.fillText(fb.subtitle, r.x + r.w / 2, r.y + r.h * 0.68);
      ctx.restore();
    }
  }

  // =========================================================================
  // 15. WYBRZEŻE BAŁTYCKIE NA PÓŁNOCY MAPY (y: 0..5180) — MIASTO PÓŁNOCNE
  // =========================================================================
  {
    const seaX = MAIN_REGION_X_MIN;
    const seaW = MAIN_REGION_X_MAX - MAIN_REGION_X_MIN;

    // Golden Baltic sandy beach & dunes (y: 4200..5180)
    ctx.fillStyle = '#fde68a';
    ctx.fillRect(seaX, SEA_BEACH_Y_TOP, seaW, SEA_BEACH_Y_BOTTOM - SEA_BEACH_Y_TOP);

    // Baltic Sea water across top of Poland baseplate (y: 0..4200)
    const seaGrad = ctx.createLinearGradient(0, SEA_WATER_Y_BOTTOM, 0, SEA_WATER_Y_TOP);
    seaGrad.addColorStop(0, '#0284c7');
    seaGrad.addColorStop(0.35, '#0369a1');
    seaGrad.addColorStop(1, '#0c4a6e');
    ctx.fillStyle = seaGrad;
    ctx.fillRect(seaX, SEA_WATER_Y_TOP, seaW, SEA_WATER_Y_BOTTOM - SEA_WATER_Y_TOP);

    // Animated white foam waves along the northern Baltic shoreline
    ctx.strokeStyle = 'rgba(224, 242, 254, 0.78)';
    ctx.lineWidth = 3;
    for (let wx = seaX + 120; wx < MAIN_REGION_X_MAX - 120; wx += 220) {
      const waveShift = Math.sin(nowSec * 2.4 + wx * 0.02) * 14;
      ctx.beginPath();
      ctx.moveTo(wx, SEA_WATER_Y_BOTTOM - 16 + waveShift);
      ctx.lineTo(wx + 110, SEA_WATER_Y_BOTTOM - 22 + waveShift);
      ctx.stroke();
    }

    // Wooden Molo Spacero-Widokowe in Miasto Północne extending north into Baltic Sea
    const cp = USTKA_PIER_RECT;
    ctx.fillStyle = '#78350f';
    drawRoundedRect(ctx, cp.x, cp.y, cp.w, cp.h, 8);
    ctx.fill();
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.fillStyle = '#fef3c7';
    ctx.font = '900 13px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('🌊 MOLO „USTKA-MORSKA”', cp.x + cp.w / 2, cp.y + cp.h / 2);

    // Gdańsk-Port Industrial Harbour Cranes
    for (const cr of [GDANSK_CRANE_1_RECT, GDANSK_CRANE_2_RECT]) {
      ctx.fillStyle = '#ea580c';
      drawRoundedRect(ctx, cr.x, cr.y, cr.w, cr.h, 6);
      ctx.fill();
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 10px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('🏗️ DŹWIG PORTOWY', cr.x + cr.w / 2, cr.y + cr.h / 2 + 3);
    }

    // Latarnia Morska Hel-Bursztyn with rotating beacon beam
    const cl = HEL_LIGHTHOUSE_RECT;
    ctx.fillStyle = '#7f1d1d';
    drawRoundedRect(ctx, cl.x, cl.y, cl.w, cl.h, 14);
    ctx.fill();
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 3;
    ctx.stroke();

    const lhx = cl.x + cl.w / 2;
    const lhy = cl.y + cl.h / 2;
    ctx.save();
    ctx.translate(lhx, lhy);
    ctx.rotate(nowSec * 1.4);
    const beamGrad = ctx.createLinearGradient(0, 0, 360, 0);
    beamGrad.addColorStop(0, 'rgba(254, 240, 138, 0.65)');
    beamGrad.addColorStop(1, 'rgba(254, 240, 138, 0)');
    ctx.fillStyle = beamGrad;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(360, -75);
    ctx.lineTo(360, 75);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = '#ffffff';
    ctx.font = '900 13px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('🚨 LATARNIA MORSKA', lhx, lhy - 4);
    ctx.fillStyle = '#fde047';
    ctx.font = '800 10px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('HEL-BURSZTYN', lhx, lhy + 12);

    // Tawerna Rybna, Hotel Baltic Grand & Stacja Nadmorska
    for (const [r, bg, border, title, sub] of [
      [COASTAL_FISH_TAVERN_RECT, '#0c4a6e', '#38bdf8', '🐟 SMAŻALNIA & TAWERNA „ZŁOTA FLĄDRA”', 'ŚWIEŻA RYBA Z KUTRA · PORT RYBACKI'],
      [COASTAL_HOTEL_BALTIC_RECT, '#1e1b4b', '#f59e0b', '🏨 GRAND HOTEL BALTIC SPA 5★', 'KURORT NADMORSKI · APARTAMENTY Z WIDOKIEM NA MORZE'],
      [GAS_STATION_COAST_RECT, '#065f46', '#34d399', '⛽ STACJA PALIW „BALTIC FUEL 24/7”', 'PALIWO PREMIUM · MYJNIA · KAWIARNIA'],
    ] as const) {
      ctx.fillStyle = bg;
      drawRoundedRect(ctx, r.x, r.y, r.w, r.h, 12);
      ctx.fill();
      ctx.strokeStyle = border;
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 13.5px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(title, r.x + r.w / 2, r.y + r.h / 2 - 3);
      ctx.fillStyle = border;
      ctx.font = '800 9.5px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(sub, r.x + r.w / 2, r.y + r.h / 2 + 14);
    }
  }
  void lighting;
}

function drawCityResidentialBuildings(
  ctx: CanvasRenderingContext2D,
  lighting: DayNightLighting,
  nowSec: number,
  nearbyBuildingId: string | null,
  activePropertyId: PropertyId,
  activeHomeKey: string | null,
  accessibleHomeBuildingIds: Set<string>,
  enteredHomeLayout: HomeWorldLayout | null,
  nearbyHomeDoorwayId: string | null,
  nearHomeFridge: boolean,
  nearHomeBed: boolean,
  tableCash: number,
  nearHomeTable: boolean,
  playerDoorAngle: number,
  nearHomeWc = false
) {
  for (const b of CITY_RESIDENTIAL_BUILDINGS) {
    const r = b.rect;
    const layout = getHomeLayoutForBuildingId(b.id);
    const isNear = nearbyBuildingId === b.id || nearbyHomeDoorwayId === b.id;
    const isAccessible = accessibleHomeBuildingIds.has(b.id);
    const isEnteredHere = enteredHomeLayout?.buildingId === b.id;
    const isPlayerHomeHere = layout
      ? activeHomeKey === layout.key
      : b.propertyIds.includes(activePropertyId) && activeHomeKey !== PARENTS_HOME_ID;

    // Render walkable top-down interior when player enters or approaches an accessible residence!
    if (layout && (isEnteredHere || (isAccessible && isNear))) {
      drawHomeInterior(
        ctx,
        layout,
        isEnteredHere ? Math.max(0.85, playerDoorAngle) : 0.72,
        lighting,
        nowSec,
        isEnteredHere && nearHomeFridge,
        isEnteredHere && nearHomeBed,
        isPlayerHomeHere ? tableCash : 0,
        isEnteredHere && nearHomeTable,
        {
          isActiveHome: isPlayerHomeHere,
          isAccessible,
          isEntered: isEnteredHere,
          nearHomeWc: isEnteredHere && nearHomeWc,
        }
      );
      continue;
    }

    ctx.save();
    // Curb / private parking bay marker outside each residential address
    if (b.carParkSpot) {
      ctx.fillStyle = isPlayerHomeHere ? 'rgba(16, 185, 129, 0.22)' : 'rgba(15, 23, 42, 0.42)';
      drawRoundedRect(ctx, b.carParkSpot.x - 32, b.carParkSpot.y - 16, 64, 32, 5);
      ctx.fill();
      ctx.strokeStyle = isPlayerHomeHere ? 'rgba(52, 211, 153, 0.7)' : 'rgba(148, 163, 184, 0.35)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }

    // Building drop shadow
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.fillRect(r.x + 7, r.y + 7, r.w, r.h);

    // Base roof / exterior fill
    ctx.fillStyle = b.roofHex;
    drawRoundedRect(ctx, r.x, r.y, r.w, r.h, b.kind === 'villa' || b.kind === 'palace' ? 12 : 6);
    ctx.fill();

    // Kind-specific architectural roof details
    if (b.kind === 'dirty_block') {
      ctx.strokeStyle = 'rgba(28,25,23,0.45)';
      ctx.lineWidth = 1.5;
      for (let sx = r.x + 36; sx < r.x + r.w; sx += 36) {
        ctx.beginPath();
        ctx.moveTo(sx, r.y + 6);
        ctx.lineTo(sx, r.y + r.h - 6);
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(41, 37, 36, 0.35)';
      ctx.fillRect(r.x + 22, r.y + 24, 54, 34);
      ctx.fillRect(r.x + r.w - 82, r.y + r.h - 56, 60, 32);
      ctx.fillStyle = '#44403c';
      ctx.fillRect(r.x + 40, r.y + 30, 22, 16);
      ctx.fillRect(r.x + r.w - 64, r.y + 30, 22, 16);
    } else if (b.kind === 'prl_block' || b.kind === 'modern_block') {
      ctx.strokeStyle = 'rgba(15,23,42,0.28)';
      ctx.lineWidth = 1.2;
      for (let sx = r.x + 42; sx < r.x + r.w; sx += 42) {
        ctx.beginPath();
        ctx.moveTo(sx, r.y + 8);
        ctx.lineTo(sx, r.y + r.h - 8);
        ctx.stroke();
      }
      ctx.fillStyle = b.kind === 'modern_block' ? '#38bdf8' : '#cbd5e1';
      for (let bx = r.x + 18; bx < r.x + r.w - 28; bx += 42) {
        ctx.fillRect(bx, r.y + 4, 28, 7);
        ctx.fillRect(bx, r.y + r.h - 11, 28, 7);
      }
      ctx.fillStyle = 'rgba(15,23,42,0.45)';
      drawRoundedRect(ctx, r.x + r.w / 2 - 28, r.y + 24, 56, 36, 4);
      ctx.fill();
    } else if (b.kind === 'apartment_tower') {
      ctx.fillStyle = 'rgba(14, 165, 233, 0.25)';
      ctx.fillRect(r.x + 14, r.y + 14, r.w - 28, r.h - 28);
      ctx.strokeStyle = b.accentHex;
      ctx.lineWidth = 2;
      ctx.strokeRect(r.x + 14, r.y + 14, r.w - 28, r.h - 28);
    } else if (b.kind === 'loft') {
      ctx.fillStyle = lighting.lampIntensity > 0.2 ? 'rgba(253,224,71,0.5)' : 'rgba(125,211,252,0.55)';
      for (let lx = r.x + 22; lx < r.x + r.w - 40; lx += 56) {
        ctx.fillRect(lx, r.y + 28, 40, r.h - 56);
      }
    } else if (b.kind === 'townhouse') {
      const unitW = r.w / 4;
      for (let i = 0; i < 4; i++) {
        ctx.fillStyle = i % 2 === 0 ? '#b45309' : '#9a3412';
        ctx.fillRect(r.x + i * unitW + 3, r.y + 6, unitW - 6, r.h - 12);
        ctx.strokeStyle = '#fde68a';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(r.x + i * unitW + 4, r.y + r.h / 2);
        ctx.lineTo(r.x + (i + 1) * unitW - 4, r.y + r.h / 2);
        ctx.stroke();
      }
    } else if (b.kind === 'house') {
      ctx.strokeStyle = 'rgba(255,255,255,0.4)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(r.x + 12, r.y + r.h / 2);
      ctx.lineTo(r.x + r.w - 12, r.y + r.h / 2);
      ctx.stroke();
      ctx.fillStyle = '#475569';
      ctx.fillRect(r.x + r.w - 42, r.y + 24, 16, 16);
    } else if (b.kind === 'villa' || b.kind === 'palace') {
      const shimmer = 0.82 + Math.sin(nowSec * 3.1 + r.x) * 0.14;
      ctx.fillStyle = `rgba(14, 165, 233, ${shimmer})`;
      drawRoundedRect(ctx, r.x + r.w - 92, r.y + 18, 72, r.h - 36, 8);
      ctx.fill();
      ctx.strokeStyle = '#e0f2fe';
      ctx.lineWidth = 2;
      ctx.stroke();
      if (b.kind === 'palace') {
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.arc(r.x + 70, r.y + r.h / 2, 32, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.fillStyle = '#fde047';
        ctx.font = '900 20px "Plus Jakarta Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('H', r.x + 70, r.y + r.h / 2 + 7);
      }
    }

    // Highlight border when player is nearby, owns, or lives here
    ctx.strokeStyle = isNear
      ? '#38bdf8'
      : isPlayerHomeHere
        ? '#facc15'
        : isAccessible
          ? '#34d399'
          : b.accentHex;
    ctx.lineWidth = isNear ? 3.5 : isPlayerHomeHere || isAccessible ? 3 : 2;
    drawRoundedRect(ctx, r.x, r.y, r.w, r.h, b.kind === 'villa' || b.kind === 'palace' ? 12 : 6);
    ctx.stroke();

    // North-facing entrance mat + doorway indicator
    const dw = b.doorWidth;
    const dx0 = b.doorX - dw / 2;
    ctx.fillStyle = isAccessible ? 'rgba(52, 211, 153, 0.45)' : 'rgba(15, 23, 42, 0.65)';
    drawRoundedRect(ctx, dx0 + 4, b.doorY - 12, dw - 8, 11, 3);
    ctx.fill();
    ctx.strokeStyle = isAccessible ? '#34d399' : isNear ? '#f87171' : 'rgba(250, 204, 21, 0.65)';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Building Title Banner
    ctx.fillStyle = 'rgba(9, 13, 22, 0.88)';
    drawRoundedRect(ctx, r.x + 10, r.y + r.h / 2 - 22, r.w - 20, 44, 7);
    ctx.fill();
    ctx.fillStyle = '#f8fafc';
    ctx.font = '800 11.5px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(b.shortName, r.x + r.w / 2, r.y + r.h / 2 - 4, r.w - 28);
    ctx.fillStyle = isPlayerHomeHere ? '#fde047' : isAccessible ? '#6ee7b7' : '#94a3b8';
    ctx.font = '700 9.5px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(
      isPlayerHomeHere
        ? `★ TWÓJ AKTUALNY DOM · ${b.address}`
        : isAccessible
          ? `🔑 WŁASNOŚĆ · ${b.address}`
          : `${b.address} · Kup / Wynajmij`,
      r.x + r.w / 2,
      r.y + r.h / 2 + 13,
      r.w - 28
    );

    ctx.restore();
  }
}

function drawHidingAlleys(
  ctx: CanvasRenderingContext2D,
  nowSec: number,
  activeHidingAlleyId: string | null
) {
  for (const alley of HIDING_ALLEYS) {
    const r = alley.rect;
    const isHiddenHere = activeHidingAlleyId === alley.id;
    ctx.save();

    // Dark recessed asphalt / shadow zone
    ctx.fillStyle = isHiddenHere ? 'rgba(15, 23, 42, 0.88)' : 'rgba(9, 13, 22, 0.72)';
    drawRoundedRect(ctx, r.x, r.y, r.w, r.h, 6);
    ctx.fill();

    // Dashed stealth border
    ctx.strokeStyle = isHiddenHere
      ? `rgba(52, 211, 153, ${0.7 + Math.sin(nowSec * 6) * 0.25})`
      : 'rgba(148, 163, 184, 0.45)';
    ctx.lineWidth = isHiddenHere ? 2.6 : 1.5;
    ctx.setLineDash([7, 5]);
    ctx.stroke();
    ctx.setLineDash([]);

    // Cover props (dumpster / wooden crates tucked against corner)
    ctx.fillStyle = '#334155';
    drawRoundedRect(ctx, r.x + 6, r.y + 6, Math.min(26, r.w * 0.32), 14, 2);
    ctx.fill();
    ctx.fillStyle = '#475569';
    ctx.fillRect(r.x + 8, r.y + 8, Math.min(22, r.w * 0.26), 10);

    // Label
    ctx.fillStyle = isHiddenHere ? '#6ee7b7' : 'rgba(203, 213, 225, 0.78)';
    ctx.font = '800 9px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(
      isHiddenHere ? '🛡️ UKRYTY!' : '🕶️ ZAUŁEK',
      r.x + r.w / 2,
      r.y + r.h / 2 + 3
    );

    ctx.restore();
  }
}

export interface RenderLiveWorldArgs {
  ctx: CanvasRenderingContext2D;
  cw: number;
  chH: number;
  dpr: number;
  scale: number;
  camX: number;
  camY: number;
  nowSec: number;
  nowMs: number;
  lighting: DayNightLighting;
  propertyId: PropertyId;
  player: DrawableCharacter;
  parkedCars: LiveParkedCar[];
  nearbyBreakInCarId: string | null;
  nearbyDealershipId: string | null;
  trafficCars: LiveTrafficCar[];
  policePatrol: DrawablePolicePatrol;
  uber: DrawableUberVehicle;
  playerVehicle: DrawablePlayerVehicle | null;
  parentsVehicle?: ParentsVehicleSpec | null;
  parentsVehicleTopDownImg?: HTMLImageElement | null;
  parentsVehicleTopDownRotationDeg?: 0 | 90 | 180 | 270;
  activeDestination: { x: number; y: number; label: string } | null;
  nearHomeFridge?: boolean;
  nearHomeBed?: boolean;
  nearHomeWc?: boolean;
  nearBuildingWc?: boolean;
  tableCash?: number;
  nearHomeTable?: boolean;
  parkedBikes?: LiveParkedBike[];
  nearbyParkedBikeId?: string | null;
  cyclists?: LiveCyclistNpc[];
  nearbyCyclistId?: string | null;
  homeSearchWarrantActive?: boolean;
  cyganPresent?: boolean;
  nearCyganAlley?: boolean;
  mapAtms?: LiveAtmKiosk[];
  nearbyAtmKioskId?: string | null;
  pedestrians?: LivePedestrianNpc[];
  nearbyPedestrianId?: string | null;
  crosswalkPushButtons?: Record<string, number>;
  nearbyFriendSpotId?: string | null;
  activeDriveWaypoints?: Array<{ x: number; y: number }>;
  showMapDestinationBadges?: boolean;
  activeHidingAlleyId?: string | null;
  nearbyResidentialBuildingId?: string | null;
  cityBuses?: LiveCityBus[];
  nearbyBusStopId?: string | null;
  playerBusId?: string | null;
  nearbyIntercityStopId?: string | null;
  orderedFlixBusStopId?: string | null;
  liveIntercityCoach?: LiveIntercityCoach | null;
  activeInteriorBuilding?: EnterableBuildingSpec | null;
  nearbyDoorwayBuildingId?: string | null;
  isInsideHome?: boolean;
  enteredHomeLayout?: HomeWorldLayout | null;
  activeHomeKey?: string | null;
  accessibleHomeBuildingIds?: Set<string> | string[];
  nearbyHomeDoorwayId?: string | null;
  isCasinoVipNight?: boolean;
  businessState?: MBiznesState;
  nearbyBusinessPlotId?: BusinessPlotId | null;
  customPropertiesState?: CustomPropertySystemState;
  nearbyCustomPlotId?: string | null;
  nearbyTrafficCarId?: string | null;
  carjackingScene?: ActiveCarjackingScene | null;
  forcedRideCarId?: string | null;
  forcedRideSeatId?: VehicleSeatId | null;
  forcedRideStyleLabel?: string | null;
  passengerTrafficCar?: { carId: string; seatId: VehicleSeatId; hasDriver: boolean } | null;
  playerArmedForCarjack?: boolean;
  weather?: LiveWeatherState;
  dziuplaStoredCount?: number;
  nearDziuplaZone?: boolean;
  showDziuplaBeacon?: boolean;
  cannabisVisual?: CannabisCanvasVisualParams;
  /** Single signed amphetamine intensity [-1..1] (>0 stimulation glow, <0 comedown dimming) */
  amphetamineIntensity?: number;
  /** Active InPost courier parcels to render delivery pins & nearest-pin beacon */
  inpostParcels?: InPostParcelItem[];
  /** Active Uber Driver passenger ride (renders waiting passenger at pickup & dropoff flag) */
  uberDriverRide?: ActiveUberDriverRide | null;
  /** Live MORD interior & practical yard visual state */
  mordVisual?: {
    queueLabel: string | null;
    activeRoomId: string | null;
    examCar: {
      x: number;
      y: number;
      angle: number;
      braking: boolean;
      reversing: boolean;
      touchedLine: boolean;
      hitConeId: string | null;
      stage:
        | 'setup_start'
        | 'drive_forward'
        | 'stop_end'
        | 'reverse_curve'
        | 'luk_passed_ready'
        | 'yard_extra_task'
        | 'done';
      activeYardTaskTarget?: 'start' | 'end' | 'skew_park' | 'hill_start' | 'ramp_dock';
    } | null;
  };
  /** Synchronized live trains circulating the 45x45 km PKP railway loop */
  liveTrains?: LiveTrainSnapshot[];
  /** Current in-game clock in minutes from midnight (for live platform arrival boards) */
  currentTimeMinutes?: number;
  /** Smooth fractional clock minutes for continuous dusk/dawn headlight & ambient fades */
  smoothTimeMinutes?: number;
  /** Autonomous Komenda Policji officer patrol units operating in the live city */
  policeUnits?: PoliceOfficerUnit[];
  /** Live world-space visual particle effects (robbery gunfire, knife slashes, stealth takedown sparks, cash) */
  worldParticles?: WorldParticle[];
  /** Current suburban S8 Car Meet schedule phase */
  carMeetPhase?: CarMeetPhaseId;
  /** Active street race rival & next checkpoint visualization */
  streetRaceVisual?: {
    rivalX: number;
    rivalY: number;
    rivalAngle: number;
    rivalPaintHex: string;
    rivalLabel: string;
    checkpointX: number;
    checkpointY: number;
    checkpointLabel: string;
    isFinish: boolean;
    countdownSec: number;
  } | null;
  /** Off-city Race Track live AI opponents & active session visual info */
  raceTrackVisual?: {
    aiRacers: RaceTrackAiRacer[];
    activeSessionMode: 'solo' | 'race' | null;
    countdownSec: number;
  } | null;
  /** Persistent fading drift & burnout tire skid marks */
  skidMarks?: Array<{ x1: number; y1: number; x2: number; y2: number; alpha: number }>;
  /** Visiting or resident Blisko.pl dating partner rendered inside player's apartment/home */
  datingHomeGuest?: {
    profileId: string;
    name: string;
    roleLabel?: string;
    isResident?: boolean;
    isMarried?: boolean;
    pregnancyWeek?: number | null;
    shirtHex: string;
    headHex: string;
    hairHex: string;
    x: number;
    y: number;
    activityLabel: string;
  } | null;
  /** Player's children rendered inside the shared home */
  datingHomeChildren?: Array<{
    id: string;
    name: string;
    gender: 'boy' | 'girl';
    ageYears: number;
    ageMonths: number;
    ageLabel: string;
    moodEmoji: string;
    shirtHex: string;
    headHex: string;
    hairHex: string;
    accentHex: string;
    mode: 'crib' | 'stroller' | 'home_play' | 'walk';
    x: number;
    y: number;
    phase: number;
  }>;
  /** Player's children rendered on outdoor family walks */
  datingWalkChildren?: Array<{
    id: string;
    name: string;
    gender: 'boy' | 'girl';
    ageYears: number;
    ageMonths: number;
    ageLabel: string;
    moodEmoji: string;
    shirtHex: string;
    headHex: string;
    hairHex: string;
    accentHex: string;
    mode: 'crib' | 'stroller' | 'home_play' | 'walk';
    x: number;
    y: number;
    phase: number;
  }>;
  /** Active outdoor Blisko.pl companion link (holding hands / hugging aura) */
  datingCompanionLink?: {
    x: number;
    y: number;
    mode: 'standing' | 'walking' | 'holding_hands' | 'hugging' | 'in_car';
    playerAngle?: number;
    isMoving?: boolean;
    walkPhase?: number;
    partnerSkinHex?: string;
    partnerShirtHex?: string;
  } | null;
  /** Player's & company's trucks operating in the live world (parked at base or executing AI dispatches) */
  companyLiveTrucks?: CompanyLiveTruckDrawable[];
  /** Live Komisy & Big Car Parking vehicle market */
  usedCarMarket?: UsedCarMarketState;
  nearbyLotVehicleId?: string | null;
  nearbyAutoLotId?: AutoLotId | null;
  /** Active accident scenery responders (Police, Ambulance, Fire Brigade) and witnesses */
  accidentSceneVisual?: AccidentSceneVisual | null;
  /** Unified 150m advance roadside hazards for the driving player */
  aheadRoadHazards?: AheadRoadHazardsSnapshot | null;
  /** Smooth 0..1 canopy darkening when walking on foot inside a forest */
  forestDarken01?: number;
  /** Active forest name when walking on foot inside a forest */
  activeForestName?: string | null;
}

export interface WorldParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  color: string;
  life: number;
  maxLife: number;
  kind: 'gunshot' | 'knife' | 'punch' | 'stealth' | 'cash' | 'spark' | 'smoke';
  ring?: boolean;
}

function drawBusinessPlotsLayer(
  ctx: CanvasRenderingContext2D,
  lighting: DayNightLighting,
  nowSec: number,
  businessState?: MBiznesState,
  nearbyBusinessPlotId?: BusinessPlotId | null
): void {
  const ownedMap = new Map((businessState?.ownedPlots || []).map((p) => [p.plotId, p]));

  for (const plot of BUSINESS_PLOTS_CATALOG) {
    const r = plot.rect;
    const owned = ownedMap.get(plot.id);
    const activeInd = owned?.industryId ? getBusinessIndustryById(owned.industryId) : null;
    const isNear = nearbyBusinessPlotId === plot.id;

    ctx.save();

    // 1. Parcel Ground & Perimeter Fence/Curb
    const isRural = plot.buildingStyle === 'farm_barn' || plot.buildingStyle === 'lake_lodge';
    ctx.fillStyle = isRural ? '#365314' : '#334155';
    drawRoundedRect(ctx, r.x, r.y, r.w, r.h, 12);
    ctx.fill();

    // Parcel boundary highlight
    ctx.strokeStyle = isNear
      ? '#38bdf8'
      : owned
        ? activeInd?.accentHex || '#22c55e'
        : '#f59e0b';
    ctx.lineWidth = isNear ? 4.5 : owned ? 3 : 2.5;
    if (!owned) ctx.setLineDash([12, 7]);
    drawRoundedRect(ctx, r.x + 2, r.y + 2, r.w - 4, r.h - 4, 10);
    ctx.stroke();
    ctx.setLineDash([]);

    // Paved driveway / courtyard pad
    ctx.fillStyle = isRural ? '#78716c' : '#475569';
    drawRoundedRect(ctx, r.x + 14, r.y + 14, r.w - 28, r.h - 28, 8);
    ctx.fill();

    // 2. Ready-made Building Footprint inside the parcel
    const bx = r.x + 28;
    const by = r.y + 32;
    const bw = Math.round(r.w * 0.58);
    const bh = r.h - 64;

    // Building Drop Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.34)';
    drawRoundedRect(ctx, bx + 7, by + 7, bw, bh, 9);
    ctx.fill();

    // Roof Color (adapts to chosen industry if owned & active!)
    const roofColor = activeInd ? activeInd.accentHex : plot.roofHex;
    ctx.fillStyle = roofColor;
    drawRoundedRect(ctx, bx, by, bw, bh, 9);
    ctx.fill();

    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Architectural roof details by building style
    if (plot.buildingStyle === 'farm_barn') {
      // Barn central roof ridge & skylight vents
      ctx.strokeStyle = 'rgba(255,255,255,0.45)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(bx + 12, by + bh / 2);
      ctx.lineTo(bx + bw - 12, by + bh / 2);
      ctx.stroke();

      // Green cattle paddock on right side of parcel
      const padX = bx + bw + 18;
      const padW = r.x + r.w - padX - 22;
      ctx.fillStyle = '#3f6212';
      drawRoundedRect(ctx, padX, by, padW, bh, 8);
      ctx.fill();
      ctx.strokeStyle = '#a16207';
      ctx.lineWidth = 3;
      ctx.stroke();

      // Grain Silo
      ctx.fillStyle = '#cbd5e1';
      ctx.beginPath();
      ctx.arc(padX + 26, by + 26, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Grazing cows inside paddock if cattle farm is active!
      if (owned?.industryId === 'cattle_farm' && owned.isOpen) {
        const cowPositions = [
          [padX + padW * 0.45, by + bh * 0.48],
          [padX + padW * 0.7, by + bh * 0.35],
          [padX + padW * 0.62, by + bh * 0.72],
          [padX + padW * 0.32, by + bh * 0.76],
        ];
        cowPositions.forEach(([cx, cy], idx) => {
          const drift = Math.sin(nowSec * 0.9 + idx * 1.7) * 5;
          ctx.fillStyle = '#f8fafc';
          ctx.beginPath();
          ctx.ellipse(cx + drift, cy, 9, 5.5, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#1e293b';
          ctx.beginPath();
          ctx.arc(cx + drift - 2, cy - 1, 2.8, 0, Math.PI * 2);
          ctx.arc(cx + drift + 4, cy + 1, 2.2, 0, Math.PI * 2);
          ctx.fill();
        });
      }
    } else if (plot.buildingStyle === 'auto_hall' || plot.buildingStyle === 'logistics_hub') {
      // Industrial roof ribs
      ctx.strokeStyle = 'rgba(255,255,255,0.16)';
      ctx.lineWidth = 2;
      for (let rx = bx + 20; rx < bx + bw - 14; rx += 22) {
        ctx.beginPath();
        ctx.moveTo(rx, by + 8);
        ctx.lineTo(rx, by + bh - 8);
        ctx.stroke();
      }
      // Service / Loading bays on right yard
      const yardX = bx + bw + 14;
      const yardW = r.x + r.w - yardX - 20;
      ctx.fillStyle = '#334155';
      drawRoundedRect(ctx, yardX, by + 6, yardW, bh - 12, 6);
      ctx.fill();
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.55)';
      ctx.lineWidth = 1.6;
      for (let py = by + 26; py < by + bh - 24; py += 36) {
        ctx.beginPath();
        ctx.moveTo(yardX + 8, py);
        ctx.lineTo(yardX + yardW - 8, py);
        ctx.stroke();
      }
    } else {
      // Modern Retail / Office / Lakeside Pavilion skylights & customer parking
      ctx.fillStyle = lighting.lampIntensity > 0.25 ? 'rgba(253, 224, 71, 0.55)' : 'rgba(186, 230, 253, 0.45)';
      drawRoundedRect(ctx, bx + 20, by + 20, bw - 40, bh - 40, 6);
      ctx.fill();

      // Side Parking Slots
      const parkX = bx + bw + 14;
      const parkW = r.x + r.w - parkX - 20;
      ctx.fillStyle = '#1e293b';
      drawRoundedRect(ctx, parkX, by + 8, parkW, bh - 16, 6);
      ctx.fill();
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.4)';
      ctx.lineWidth = 1.5;
      for (let py = by + 28; py < by + bh - 20; py += 34) {
        ctx.beginPath();
        ctx.moveTo(parkX + 6, py);
        ctx.lineTo(parkX + parkW - 6, py);
        ctx.stroke();
      }
    }

    // 3. Crisp Signboard Banner across building center
    const labelX = r.x + r.w / 2;
    const labelY = r.y + r.h / 2;
    const bannerW = Math.min(r.w - 28, 310);
    ctx.fillStyle = owned ? 'rgba(6, 78, 59, 0.94)' : 'rgba(15, 23, 42, 0.92)';
    drawRoundedRect(ctx, labelX - bannerW / 2, labelY - 24, bannerW, 48, 8);
    ctx.fill();
    ctx.strokeStyle = owned ? '#34d399' : '#f59e0b';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 12px "Plus Jakarta Sans", sans-serif';
    const topTitle = owned
      ? activeInd
        ? `${activeInd.emoji} ${owned.customUnitName || plot.shortName}`
        : `🏢 TWÓJ TEREN · ${plot.shortName}`
      : `🏗️ NA SPRZEDAŻ · ${plot.shortName}`;
    ctx.fillText(topTitle.slice(0, 34), labelX, labelY - 5);

    ctx.font = '700 10.5px "JetBrains Mono", monospace';
    ctx.fillStyle = owned ? '#6ee7b7' : '#fcd34d';
    const subText = owned
      ? activeInd
        ? `${owned.isOpen ? 'OTWARTE' : 'WSTRZYMANE'} · POZ. ${owned.level}/5 · ${owned.employees} PRAC.`
        : 'WEJDŹ I WYBIERZ BRANŻĘ FIRMY'
      : `${plot.price.toLocaleString('pl-PL')} PLN · ${plot.areaSqm.toLocaleString('pl-PL')} m²`;
    ctx.fillText(subText, labelX, labelY + 13);

    ctx.restore();
  }
}

function drawCustomPropertiesLayer(
  ctx: CanvasRenderingContext2D,
  lighting: DayNightLighting,
  nowSec: number,
  customPropertiesState?: CustomPropertySystemState,
  nearbyCustomPlotId?: string | null
): void {
  const plots = customPropertiesState?.plots;
  if (!plots || plots.length === 0) return;

  for (const plot of plots) {
    const r = plot.rect;
    const b = plot.building;
    const isNear = nearbyCustomPlotId === plot.id;
    const surface = b?.config.surface ?? (plot.hasDemolitionRuin ? 'beton' : 'zwir');

    ctx.save();

    // 1. Parcel base surface
    const surfaceColor =
      surface === 'asfalt'
        ? '#2d3748'
        : surface === 'beton'
          ? '#64748b'
          : surface === 'kostka'
            ? '#57534e'
            : b
              ? '#78716c'
              : '#4d6b3c';
    drawRoundedRect(ctx, r.x, r.y, r.w, r.h, 10);
    ctx.fillStyle = surfaceColor;
    ctx.fill();

    // Paved cobble / grid pattern accent for kostka
    if (surface === 'kostka') {
      ctx.strokeStyle = 'rgba(255,255,255,0.08)';
      ctx.lineWidth = 1;
      for (let gx = r.x + 16; gx < r.x + r.w - 10; gx += 22) {
        ctx.beginPath();
        ctx.moveTo(gx, r.y + 6);
        ctx.lineTo(gx, r.y + r.h - 6);
        ctx.stroke();
      }
    }

    // Perimeter fence & gate
    const hasFence = b ? b.config.hasFence : true;
    if (hasFence) {
      ctx.strokeStyle = isNear ? '#38bdf8' : b ? '#cbd5e1' : '#a3e635';
      ctx.lineWidth = isNear ? 4 : b ? 2.8 : 2.2;
      if (!b) ctx.setLineDash([10, 6]);
      drawRoundedRect(ctx, r.x + 2, r.y + 2, r.w - 4, r.h - 4, 8);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // South entry gate (animated open/closed gap)
    const gateW = 54;
    const gateX = r.x + r.w / 2 - gateW / 2;
    const gateY = r.y + r.h - 3;
    const isGateOpen = b?.gateOpen ?? true;
    ctx.fillStyle = surfaceColor;
    ctx.fillRect(gateX, gateY - 4, gateW, 9);
    if (!isGateOpen) {
      ctx.strokeStyle = b?.config.hasAutoGate ? '#fbbf24' : '#f87171';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(gateX, gateY);
      ctx.lineTo(gateX + gateW, gateY);
      ctx.stroke();
    } else {
      ctx.strokeStyle = '#34d399';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(gateX, gateY);
      ctx.lineTo(gateX + 10, gateY - 18);
      ctx.moveTo(gateX + gateW, gateY);
      ctx.lineTo(gateX + gateW - 10, gateY - 18);
      ctx.stroke();
    }

    // Optional demolition ruin pile on unbuilt plot
    if (!b && plot.hasDemolitionRuin) {
      ctx.fillStyle = '#44403c';
      drawRoundedRect(ctx, r.x + 32, r.y + 28, r.w * 0.52, r.h * 0.48, 6);
      ctx.fill();
      ctx.strokeStyle = '#f97316';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 4]);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // 2. Building footprint (under construction or finished)
    if (b) {
      const bp = BUILDING_BLUEPRINTS.find((x) => x.id === b.blueprintId);
      const isParkingLot = Boolean(bp?.supportsParking && !bp?.supportsAutokomis && !bp?.supportsWarehouse);
      const bw = isParkingLot ? Math.min(96, Math.round(r.w * 0.28)) : Math.round(r.w * 0.58);
      const bh = isParkingLot ? Math.min(64, Math.round(r.h * 0.34)) : Math.round(r.h * 0.54);
      const bx = r.x + 18;
      const by = r.y + 18;

      if (b.status === 'under_construction' || b.status === 'paused_funds') {
        // Construction foundation + rebar/scaffolding
        ctx.fillStyle = '#475569';
        drawRoundedRect(ctx, bx, by, bw, bh, 6);
        ctx.fill();
        ctx.strokeStyle = b.status === 'paused_funds' ? '#ef4444' : '#facc15';
        ctx.lineWidth = 3;
        ctx.setLineDash([12, 8]);
        ctx.stroke();
        ctx.setLineDash([]);

        // Scaffolding cross-beams
        ctx.strokeStyle = 'rgba(250, 204, 21, 0.55)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(bx + 8, by + 8);
        ctx.lineTo(bx + bw - 8, by + bh - 8);
        ctx.moveTo(bx + bw - 8, by + 8);
        ctx.lineTo(bx + 8, by + bh - 8);
        ctx.stroke();

        // Crane dot
        ctx.fillStyle = '#f59e0b';
        ctx.beginPath();
        ctx.arc(bx + bw - 14, by + 14, 7, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Drop shadow proportional to floor count
        const shOff = 5 + (b.config.floors - 1) * 3;
        ctx.fillStyle = 'rgba(0,0,0,0.36)';
        drawRoundedRect(ctx, bx + shOff, by + shOff, bw, bh, 8);
        ctx.fill();

        // Facade trim & Roof
        ctx.fillStyle = b.config.roofHex || '#334155';
        drawRoundedRect(ctx, bx, by, bw, bh, 8);
        ctx.fill();
        ctx.strokeStyle = b.config.facadeHex || '#e2e8f0';
        ctx.lineWidth = 3.2;
        ctx.stroke();

        // Roof vents / skylight details
        ctx.fillStyle = lighting.lampIntensity > 0.25 ? 'rgba(253,224,71,0.52)' : 'rgba(186,230,253,0.42)';
        drawRoundedRect(ctx, bx + 14, by + 14, Math.max(18, bw - 28), Math.max(12, bh - 28), 4);
        ctx.fill();

        // Optional customer office booth
        if (b.config.hasCustomerOffice && !isParkingLot) {
          ctx.fillStyle = b.config.facadeHex || '#f8fafc';
          drawRoundedRect(ctx, bx + bw + 8, by + 4, 42, 34, 5);
          ctx.fill();
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }

        // Covered parking canopy overlay if configured
        if (b.config.coveredParking) {
          ctx.fillStyle = 'rgba(56, 189, 248, 0.16)';
          ctx.strokeStyle = 'rgba(125, 211, 252, 0.55)';
          ctx.lineWidth = 1.5;
          drawRoundedRect(ctx, r.x + 16, r.y + r.h - 68, r.w - 32, 50, 6);
          ctx.fill();
          ctx.stroke();
        }
      }

      // Lighting poles glow at night
      if (b.config.hasLighting && lighting.lampIntensity > 0.15) {
        const corners = [
          [r.x + 16, r.y + 16],
          [r.x + r.w - 16, r.y + 16],
          [r.x + 16, r.y + r.h - 16],
          [r.x + r.w - 16, r.y + r.h - 16],
        ];
        for (const [lx, ly] of corners) {
          const grad = ctx.createRadialGradient(lx, ly, 3, lx, ly, 70);
          grad.addColorStop(0, `rgba(253, 224, 71, ${0.32 * lighting.lampIntensity})`);
          grad.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(lx, ly, 70, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // CCTV dots on corners
      if (b.config.hasCctv) {
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath();
        ctx.arc(r.x + 12, r.y + 12, 3.5, 0, Math.PI * 2);
        ctx.arc(r.x + r.w - 12, r.y + 12, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }

      // 3. Real cars parked on Autokomis lots + visiting buyers
      if (b.autokomis && b.status === 'active') {
        const slots = getAutokomisDisplayCarSlots(plot);
        slots.forEach((slot, idx) => {
          drawTopDownCar(ctx, {
            x: slot.x,
            y: slot.y,
            length: 42,
            width: 21,
            angle: slot.angle,
            paintHex: slot.listing.colorHex,
            carClass: slot.listing.mileageKm < 45000 ? 'sport' : 'sedan',
            headlightsOn: lighting.isNight && idx < 2,
            braking: false,
            plateNumber: slot.listing.source === 'consignment' ? 'KOMIS' : 'SPRZEDAŻ',
          });
          if (idx < b.autokomis!.pendingClientOffers.length) {
            const px = slot.x + 14;
            const py = slot.y + Math.sin(nowSec * 1.4 + idx) * 3;
            ctx.fillStyle = '#fbbf24';
            ctx.beginPath();
            ctx.arc(px, py, 4.5, 0, Math.PI * 2);
            ctx.fill();
          }
        });
      }

      // 4. Parked vehicles in Commercial Parking bays
      if (b.parking && b.status === 'active') {
        const bays = getParkingBayVehicleSlots(plot);
        for (const bay of bays) {
          if (bay.isTruck) {
            drawTopDownTruckRig(ctx, {
              x: bay.x,
              y: bay.y,
              angle: bay.angle,
              scale: 0.72,
              paintHex: bay.colorHex,
              isSoloRigid: true,
              hasTrailer: false,
              trailerAngle: bay.angle,
              trailerHex: '#e2e8f0',
              headlightsOn: false,
              braking: false,
            });
          } else {
            drawTopDownCar(ctx, {
              x: bay.x,
              y: bay.y,
              length: 40,
              width: 20,
              angle: bay.angle,
              paintHex: bay.colorHex,
              carClass: 'sedan',
              headlightsOn: false,
              braking: false,
            });
          }
        }
        // Entry barrier arm
        if (b.config.hasBarrier) {
          ctx.fillStyle = '#f97316';
          ctx.fillRect(gateX - 10, gateY - 12, 8, 8);
          ctx.strokeStyle = '#fef08a';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(gateX - 6, gateY - 8);
          ctx.lineTo(isGateOpen ? gateX + 6 : gateX + 36, isGateOpen ? gateY - 30 : gateY - 8);
          ctx.stroke();
        }
      }

      // 5. Arriving delivery truck at Warehouse / Logistics Ramp
      const truck = getWarehouseRampTruckVisual(plot, nowSec);
      if (truck) {
        drawTopDownTruckRig(ctx, {
          x: truck.x,
          y: truck.y,
          angle: truck.angle,
          scale: 0.85,
          paintHex: '#0284c7',
          isSoloRigid: true,
          hasTrailer: false,
          trailerAngle: truck.angle,
          trailerHex: '#f8fafc',
          headlightsOn: lighting.isNight,
          braking: true,
          hazardBlink: Math.floor(nowSec * 2) % 2 === 0,
          blinkerOn: true,
        });
      }
    }

    // 6. Clean Property Banner Label
    const cx = r.x + r.w / 2;
    const cy = r.y + (b ? 14 : r.h / 2);
    const labelW = Math.min(r.w - 16, 260);
    ctx.fillStyle = isNear ? 'rgba(14, 116, 144, 0.94)' : 'rgba(15, 23, 42, 0.88)';
    drawRoundedRect(ctx, cx - labelW / 2, cy - 16, labelW, 32, 7);
    ctx.fill();
    ctx.strokeStyle = isNear ? '#38bdf8' : b?.status === 'active' ? '#34d399' : '#f59e0b';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 10.5px "Plus Jakarta Sans", sans-serif';
    const bp = b ? BUILDING_BLUEPRINTS.find((x) => x.id === b.blueprintId) : null;
    const title = b
      ? `${bp?.emoji ?? '🏢'} ${b.name}`
      : plot.hasDemolitionRuin
        ? `🏚️ ${plot.name}`
        : `📐 ${plot.name}`;
    ctx.fillText(title.slice(0, 30), cx, cy - 2);

    ctx.font = '700 9px "JetBrains Mono", monospace';
    ctx.fillStyle = b?.status === 'active' ? '#6ee7b7' : '#fcd34d';
    const sub = b
      ? b.status === 'active'
        ? `POZ.${b.level} · +${b.lastRevenueDayPln} PLN/D`
        : b.status === 'paused_funds'
          ? 'BUDOWA WSTRZYMANA (BRAK ŚRODKÓW)'
          : `BUDOWA ${Math.round((b.buildProgressDays / Math.max(1, b.buildTotalDays)) * 100)}%`
      : `${plot.areaM2} m² · GOTOWA POD BUDOWĘ`;
    ctx.fillText(sub, cx, cy + 10);

    ctx.restore();
  }
}

function drawExtraZabkaStores(
  ctx: CanvasRenderingContext2D,
  lighting: DayNightLighting,
  currentTimeMinutes: number
): void {
  for (const z of EXTRA_ZABKA_STORES) {
    const r = z.rect;
    const isOpen = isBuildingOpenAtMinute({ id: z.id, theme: 'zabka', name: z.name }, currentTimeMinutes);
    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    drawRoundedRect(ctx, r.x + 6, r.y + 6, r.w, r.h, 10);
    ctx.fill();

    // Signature deep Żabka green roof (dimmed slightly when closed 23:00–06:00)
    ctx.fillStyle = isOpen ? '#065f46' : '#063327';
    drawRoundedRect(ctx, r.x, r.y, r.w, r.h, 10);
    ctx.fill();
    ctx.strokeStyle = isOpen ? '#34d399' : '#1f5a46';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Lime storefront fascia on south edge
    ctx.fillStyle = isOpen ? '#10b981' : '#064e3b';
    ctx.fillRect(r.x + 12, r.y + r.h - 28, r.w - 24, 18);
    ctx.fillStyle = isOpen ? (lighting.lampIntensity > 0.2 ? '#fde047' : '#e0f2fe') : '#334155';
    ctx.fillRect(r.x + 30, r.y + r.h - 11, r.w - 60, 7);

    // Roof Sign + iconic smile arc
    ctx.fillStyle = isOpen ? '#ffffff' : '#94a3b8';
    ctx.font = '900 22px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('żabka', r.x + r.w / 2, r.y + r.h * 0.44);

    ctx.strokeStyle = isOpen ? '#4ade80' : '#334155';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(r.x + r.w / 2, r.y + r.h * 0.5, 28, 0.22, Math.PI - 0.22);
    ctx.stroke();

    ctx.fillStyle = isOpen ? '#d1fae5' : '#94a3b8';
    ctx.font = '700 8.5px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(isOpen ? 'HOT-DOG · KAWA · 06–23' : 'ZAMKNIĘTE · 06–23', r.x + r.w / 2, r.y + r.h - 36);
  }

  // POLSKIE PACZKOMATY 24/7 (Yellow & Dark Slate parcel lockers beside Żabkas, Osiedle & Amber Mall)
  const paczkomaty: Array<{ x: number; y: number; horizontal: boolean }> = [
    { x: ZABKA_RECT.x - 42, y: 294 + MC_DY, horizontal: true },
    { x: 650 + MC_DX, y: 1418 + MC_DY, horizontal: true },
    { x: 2450 + MC_DX, y: 1418 + MC_DY, horizontal: true },
    { x: 3985 + MC_DX, y: 1468 + MC_DY, horizontal: true },
    { x: 1090 + MC_DX, y: 318 + MC_DY, horizontal: true },
    { x: 21020 + MC_DX, y: 294 + MC_DY, horizontal: true },
  ];
  for (const pm of paczkomaty) {
    ctx.save();
    ctx.translate(pm.x, pm.y);
    ctx.fillStyle = '#1e293b';
    drawRoundedRect(ctx, -28, -10, 56, 18, 3);
    ctx.fill();
    ctx.fillStyle = '#facc15';
    ctx.fillRect(-25, -8, 50, 11);
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1;
    for (let sx = -18; sx <= 18; sx += 9) {
      ctx.beginPath();
      ctx.moveTo(sx, -8);
      ctx.lineTo(sx, 3);
      ctx.stroke();
    }
    // Screen column
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-4, -7, 8, 9);
    ctx.fillStyle = '#fef08a';
    ctx.font = '900 6.5px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('PACZKOMAT', 0, 14);
    ctx.restore();
  }
}

function drawEnterableDoorways(
  ctx: CanvasRenderingContext2D,
  nearbyDoorwayBuildingId: string | null,
  activeInteriorBuildingId: string | null,
  nowSec: number,
  currentTimeMinutes: number
): void {
  for (const b of ENTERABLE_BUILDINGS) {
    const isNear = nearbyDoorwayBuildingId === b.id;
    const isInside = activeInteriorBuildingId === b.id;
    const status = getBuildingOpenStatus(b, currentTimeMinutes);
    const dw = b.doorWidth;
    const x0 = b.doorX - dw / 2;
    const y0 = b.doorSide === 'south' ? b.doorY - 7 : b.doorY - 3;

    // Welcome mat right outside doorway
    ctx.save();
    ctx.fillStyle = !status.isOpen
      ? 'rgba(127, 29, 29, 0.52)'
      : isNear || isInside
        ? 'rgba(52, 211, 153, 0.42)'
        : 'rgba(15, 23, 42, 0.58)';
    const matY = b.doorSide === 'south' ? b.doorY + 1 : b.doorY - 13;
    drawRoundedRect(ctx, x0 + 4, matY, dw - 8, 12, 3);
    ctx.fill();
    ctx.strokeStyle = !status.isOpen
      ? 'rgba(248, 113, 113, 0.78)'
      : isNear || isInside
        ? '#34d399'
        : 'rgba(250, 204, 21, 0.65)';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Door frame gap highlight (warm when open, cool slate when closed)
    ctx.fillStyle = status.isOpen ? '#fde68a' : '#475569';
    ctx.fillRect(x0 - 3, y0, 4, 10);
    ctx.fillRect(x0 + dw - 1, y0, 4, 10);

    // Animated swinging glass/wood door leaf (only opens when open or already inside)
    const openAngle = status.isOpen && (isNear || isInside) ? 0.95 : 0;
    ctx.translate(x0, b.doorY);
    ctx.rotate(b.doorSide === 'south' ? -openAngle : openAngle);
    ctx.fillStyle = !status.isOpen ? '#334155' : b.theme === 'zabka' ? '#34d399' : '#e2e8f0';
    ctx.fillRect(0, -2.5, dw * 0.48, 5);
    ctx.restore();

    if (!isInside && isNear) {
      ctx.save();
      ctx.strokeStyle = status.isOpen
        ? `rgba(52, 211, 153, ${0.5 + Math.sin(nowSec * 6) * 0.3})`
        : 'rgba(248, 113, 113, 0.75)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(b.doorX, b.doorY, 22, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Crisp static opening-hours / status sign near doorway
    if (!isInside) {
      ctx.save();
      const label = status.badgeText;
      ctx.font = '800 7.5px "Plus Jakarta Sans", sans-serif';
      const tw = ctx.measureText(label).width;
      const bw = Math.max(26, tw + 10);
      const bh = 12;
      const bx = b.doorX - bw / 2;
      const by = b.doorSide === 'south' ? b.doorY + 15 : b.doorY - 27;
      ctx.fillStyle = !status.isOpen
        ? 'rgba(69, 10, 10, 0.92)'
        : status.hours.is24h
          ? 'rgba(6, 78, 59, 0.92)'
          : 'rgba(15, 23, 42, 0.9)';
      drawRoundedRect(ctx, bx, by, bw, bh, 3.5);
      ctx.fill();
      ctx.strokeStyle = !status.isOpen
        ? '#f87171'
        : status.hours.is24h
          ? '#34d399'
          : 'rgba(250, 204, 21, 0.75)';
      ctx.lineWidth = 0.9;
      ctx.stroke();
      ctx.fillStyle = !status.isOpen ? '#fecaca' : status.hours.is24h ? '#a7f3d0' : '#fef08a';
      ctx.textAlign = 'center';
      ctx.fillText(label, b.doorX, by + 8.6);
      ctx.restore();
    }

    // Visible WC indicator on every non-shop, non-Żabka building exterior/roof when outside
    if (!isInside && b.hasWc && b.wcRect) {
      ctx.save();
      const bx = b.wcRect.x + b.wcRect.w / 2 - 17;
      const by = b.wcRect.y + b.wcRect.h / 2 - 7;
      ctx.fillStyle = 'rgba(2, 132, 199, 0.92)';
      drawRoundedRect(ctx, bx, by, 34, 14, 4);
      ctx.fill();
      ctx.strokeStyle = '#bae6fd';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.font = '800 8px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('🚻 WC', b.wcRect.x + b.wcRect.w / 2, by + 10);
      ctx.restore();
    }
  }
}

function drawEnterableBuildingInterior(
  ctx: CanvasRenderingContext2D,
  b: EnterableBuildingSpec,
  nowSec: number,
  mordVisual?: RenderLiveWorldArgs['mordVisual'],
  nearBuildingWc = false
): void {
  const r = b.rect;
  ctx.save();

  // Floor palette by theme
  const floorColor =
    b.theme === 'zabka'
      ? '#ecfdf5'
      : b.theme === 'casino'
        ? '#0f3d2e'
        : b.theme === 'bank'
          ? '#f1f5f9'
          : b.theme === 'restaurant'
            ? '#fef3c7'
            : b.theme === 'hospital'
              ? '#f0f9ff'
              : b.theme === 'police'
                ? '#dbeafe'
                : b.theme === 'pharmacy'
                  ? '#ecfdf5'
                  : b.theme === 'clinic'
                    ? '#f0fdfa'
                    : b.theme === 'mops'
                      ? '#fef3c7'
                      : b.theme === 'shelter'
                        ? '#fff7ed'
                        : b.theme === 'club'
                          ? '#1e1b4b'
                          : b.theme === 'hotel'
                            ? '#f5f0e6'
                            : b.theme === 'gym'
                              ? '#1e293b'
                              : b.theme === 'school'
                                ? '#f8f4e8'
                                : b.theme === 'inpost'
                                  ? '#334155'
                                  : b.theme === 'mord'
                                    ? '#eff6ff'
                                    : b.theme === 'prison'
                                      ? '#cbd5e1'
                                      : b.theme === 'railway_station'
                                        ? '#e0f2fe'
                                        : b.theme === 'moto_center'
                                          ? '#1e293b'
                                          : b.theme === 'shop_luxury'
                                            ? '#1f1b16'
                                            : '#e2e8f0';

  ctx.fillStyle = floorColor;
  drawRoundedRect(ctx, r.x, r.y, r.w, r.h, 8);
  ctx.fill();

  // Crisp tile grid
  ctx.strokeStyle =
    b.theme === 'casino' || b.theme === 'club' || b.theme === 'shop_luxury'
      ? 'rgba(251, 191, 36, 0.14)'
      : 'rgba(15, 23, 42, 0.09)';
  ctx.lineWidth = 1;
  const tile = 22;
  for (let tx = r.x + tile; tx < r.x + r.w; tx += tile) {
    ctx.beginPath();
    ctx.moveTo(tx, r.y + 8);
    ctx.lineTo(tx, r.y + r.h - 8);
    ctx.stroke();
  }
  for (let ty = r.y + tile; ty < r.y + r.h; ty += tile) {
    ctx.beginPath();
    ctx.moveTo(r.x + 8, ty);
    ctx.lineTo(r.x + r.w - 8, ty);
    ctx.stroke();
  }

  // Theme-specific interior furniture & props
  const counterY = b.doorSide === 'south' ? r.y + 54 : r.y + r.h - 68;
  const counterW = Math.min(r.w - 44, 130);
  const counterX = r.x + (r.w - counterW) / 2;

  if (b.theme === 'zabka') {
    // Glowing green drink refrigerators along back wall
    const fridgeY = b.doorSide === 'south' ? r.y + 12 : r.y + r.h - 24;
    ctx.fillStyle = '#10b981';
    drawRoundedRect(ctx, r.x + 14, fridgeY, r.w - 28, 12, 3);
    ctx.fill();
    // Product aisles on left & right walls
    ctx.fillStyle = '#065f46';
    drawRoundedRect(ctx, r.x + 14, r.y + 42, 16, r.h - 84, 3);
    ctx.fill();
    drawRoundedRect(ctx, r.x + r.w - 30, r.y + 42, 16, r.h - 84, 3);
    ctx.fill();
    // Colorful snack boxes on shelves
    const snacks = ['#f59e0b', '#ef4444', '#38bdf8', '#a3e635'];
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = snacks[i % snacks.length];
      ctx.fillRect(r.x + 17, r.y + 50 + i * 20, 10, 12);
      ctx.fillRect(r.x + r.w - 27, r.y + 50 + i * 20, 10, 12);
    }
    // Checkout & Hot-Dog counter
    ctx.fillStyle = '#047857';
    drawRoundedRect(ctx, counterX, counterY, counterW, 18, 4);
    ctx.fill();
    ctx.fillStyle = '#facc15';
    ctx.fillRect(counterX + 8, counterY + 4, 22, 10); // Hot-dog grill
  } else if (b.theme === 'casino') {
    // Luxury emerald roulette & dice tables inside Kasyno Royal
    ctx.fillStyle = '#15803d';
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 2.5;
    drawRoundedRect(ctx, r.x + 26, r.y + 62, 74, 46, 18);
    ctx.fill();
    ctx.stroke();
    drawRoundedRect(ctx, r.x + r.w - 100, r.y + 62, 74, 46, 18);
    ctx.fill();
    ctx.stroke();
    // Main roulette oval table
    ctx.beginPath();
    ctx.ellipse(r.x + r.w / 2, r.y + 150, 56, 26, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Golden counter
    ctx.fillStyle = '#78350f';
    drawRoundedRect(ctx, counterX, counterY, counterW, 18, 4);
    ctx.fill();
  } else if (b.theme === 'bank') {
    // Vault door at back + gold teller desk
    ctx.fillStyle = '#475569';
    drawRoundedRect(ctx, r.x + r.w / 2 - 26, r.y + 12, 52, 12, 3);
    ctx.fill();
    ctx.fillStyle = '#1e293b';
    drawRoundedRect(ctx, counterX - 10, counterY, counterW + 20, 18, 4);
    ctx.fill();
    ctx.strokeStyle = '#eab308';
    ctx.lineWidth = 2;
    ctx.stroke();
  } else if (b.theme === 'restaurant') {
    // Cozy dining tables with chairs
    const tableXs = [r.x + 48, r.x + r.w - 48];
    const tableYs = [r.y + 72, r.y + 132];
    for (const tx of tableXs) {
      for (const ty of tableYs) {
        if (ty < r.y + r.h - 46) {
          ctx.fillStyle = '#92400e';
          ctx.beginPath();
          ctx.arc(tx, ty, 15, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#fffbeb';
          ctx.beginPath();
          ctx.arc(tx, ty, 6, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    ctx.fillStyle = '#78350f';
    drawRoundedRect(ctx, counterX, counterY, counterW, 18, 4);
    ctx.fill();
  } else if (b.theme === 'hospital') {
    // Clinical beds & red cross floor emblem
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(r.x + r.w / 2 - 14, r.y + r.h / 2 - 4, 28, 8);
    ctx.fillRect(r.x + r.w / 2 - 4, r.y + r.h / 2 - 14, 8, 28);
    for (const bx of [r.x + 28, r.x + r.w - 64]) {
      ctx.fillStyle = '#e0f2fe';
      ctx.strokeStyle = '#0284c7';
      ctx.lineWidth = 1.5;
      drawRoundedRect(ctx, bx, r.y + 42, 36, 62, 5);
      ctx.fill();
      ctx.stroke();
    }
    ctx.fillStyle = '#0369a1';
    drawRoundedRect(ctx, counterX, counterY, counterW, 18, 4);
    ctx.fill();
  } else if (b.theme === 'police') {
    // 5 realistycznych pomieszczeń Komendy Policji:
    // Recepcja i dyżurny, Poczekalnia, Pokój przesłuchań, Biura funkcjonariuszy, Gabinet przełożonego
    for (const rm of POLICE_STATION_INTERIOR_ROOMS) {
      ctx.strokeStyle =
        rm.id === 'commander_office'
          ? 'rgba(234, 179, 8, 0.55)'
          : rm.id === 'interrogation'
            ? 'rgba(239, 68, 68, 0.45)'
            : 'rgba(29, 78, 216, 0.45)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(rm.rect.x, rm.rect.y, rm.rect.w, rm.rect.h);
      ctx.fillStyle =
        rm.id === 'commander_office'
          ? '#a16207'
          : rm.id === 'interrogation'
            ? '#b91c1c'
            : '#1e3a8a';
      ctx.font = '800 7.2px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(rm.shortLabel.toUpperCase(), rm.rect.x + rm.rect.w / 2, rm.rect.y + 11);
    }

    // 1. Recepcja i Stanowisko Dyżurnego (holding bars + duty counter + monitors)
    const rec = POLICE_STATION_INTERIOR_ROOMS[0].rect;
    ctx.fillStyle = '#1e293b';
    drawRoundedRect(ctx, rec.x + 8, rec.y + 18, 64, 56, 4);
    ctx.fill();
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1.6;
    for (let bx = rec.x + 15; bx <= rec.x + 65; bx += 12) {
      ctx.beginPath();
      ctx.moveTo(bx, rec.y + 74);
      ctx.lineTo(bx, rec.y + 18);
      ctx.stroke();
    }
    ctx.fillStyle = '#1d4ed8';
    drawRoundedRect(ctx, counterX, counterY, counterW, 18, 4);
    ctx.fill();
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(counterX + 14, counterY + 4, 18, 9);
    ctx.fillRect(counterX + counterW - 32, counterY + 4, 18, 9);

    // 2. Poczekalnia (benches & waiting citizen NPC)
    const wait = POLICE_STATION_INTERIOR_ROOMS[1].rect;
    for (let s = 0; s < 2; s++) {
      ctx.fillStyle = '#1e40af';
      drawRoundedRect(ctx, wait.x + 12 + s * 36, wait.y + 34, 28, 16, 4);
      ctx.fill();
    }
    ctx.fillStyle = '#475569';
    drawRoundedRect(ctx, wait.x + 18, wait.y + 35, 16, 12, 5);
    ctx.fill();
    ctx.fillStyle = '#f1c27d';
    ctx.beginPath();
    ctx.arc(wait.x + 26, wait.y + 40, 4.5, 0, Math.PI * 2);
    ctx.fill();

    // 3. Pokój Przesłuchań (table + recorder lamp + suspect chair + interrogator)
    const inter = POLICE_STATION_INTERIOR_ROOMS[2].rect;
    ctx.fillStyle = '#334155';
    drawRoundedRect(ctx, inter.x + 24, inter.y + 36, 66, 38, 4);
    ctx.fill();
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(inter.x + 57, inter.y + 54, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1e3a8a';
    drawRoundedRect(ctx, inter.x + 48, inter.y + 18, 18, 12, 5);
    ctx.fill();
    ctx.fillStyle = '#f1c27d';
    ctx.beginPath();
    ctx.arc(inter.x + 57, inter.y + 24, 4.5, 0, Math.PI * 2);
    ctx.fill();

    // 4. Biura Funkcjonariuszy (2 officer desks + monitors + NPC)
    const off = POLICE_STATION_INTERIOR_ROOMS[3].rect;
    ctx.fillStyle = '#1e293b';
    drawRoundedRect(ctx, off.x + 10, off.y + 26, 40, 20, 3);
    ctx.fill();
    drawRoundedRect(ctx, off.x + 62, off.y + 26, 40, 20, 3);
    ctx.fill();
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(off.x + 18, off.y + 30, 14, 9);
    ctx.fillRect(off.x + 70, off.y + 30, 14, 9);
    ctx.fillStyle = '#1d4ed8';
    drawRoundedRect(ctx, off.x + 21, off.y + 50, 18, 11, 4);
    ctx.fill();
    ctx.fillStyle = '#f1c27d';
    ctx.beginPath();
    ctx.arc(off.x + 30, off.y + 55, 4.3, 0, Math.PI * 2);
    ctx.fill();

    // 5. Gabinet Przełożonego (executive desk + command computer + Polish flag emblem)
    const cmd = POLICE_STATION_INTERIOR_ROOMS[4].rect;
    ctx.fillStyle = '#78350f';
    drawRoundedRect(ctx, cmd.x + 14, cmd.y + 32, cmd.w - 28, 26, 4);
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(cmd.x + 30, cmd.y + 36, 26, 14);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(cmd.x + 32, cmd.y + 38, 22, 10);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(cmd.x + cmd.w - 24, cmd.y + 18, 12, 4);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(cmd.x + cmd.w - 24, cmd.y + 22, 12, 4);
  } else if (b.theme === 'gym') {
    // 6 Cardio Treadmills on left zone
    for (let i = 0; i < 6; i++) {
      const tx = r.x + 28 + (i % 3) * 58;
      const ty = r.y + 62 + Math.floor(i / 3) * 66;
      ctx.fillStyle = '#0f172a';
      drawRoundedRect(ctx, tx, ty, 38, 48, 5);
      ctx.fill();
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(tx + 6, ty + 4, 26, 7);
    }
    // Central MMA Boxing Octagon Ring
    ctx.fillStyle = '#0f172a';
    drawRoundedRect(ctx, r.x + r.w / 2 - 72, r.y + 72, 144, 108, 22);
    ctx.fill();
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 3.5;
    ctx.stroke();
    ctx.fillStyle = '#ef4444';
    ctx.font = '900 11px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('🥊 OKTAGON MMA', r.x + r.w / 2, r.y + 130);

    // Weight Racks & Squat Racks on right zone
    for (let i = 0; i < 4; i++) {
      const wx = r.x + r.w - 190 + (i % 2) * 80;
      const wy = r.y + 64 + Math.floor(i / 2) * 68;
      ctx.fillStyle = '#334155';
      drawRoundedRect(ctx, wx, wy, 56, 36, 4);
      ctx.fill();
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(wx + 4, wy + 16, 48, 4);
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(wx + 2, wy + 10, 8, 16);
      ctx.fillRect(wx + 46, wy + 10, 8, 16);
    }
    // FitBar & Reception Desk
    ctx.fillStyle = '#b45309';
    drawRoundedRect(ctx, counterX, counterY, counterW, 18, 4);
    ctx.fill();
  } else if (b.theme === 'school') {
    // Wide school hallway along north entrance with blue student lockers
    ctx.fillStyle = '#e7e0cf';
    ctx.fillRect(r.x + 12, r.y + 12, r.w - 24, 78);
    // Rows of blue school lockers along north hallway wall (flanking main door)
    ctx.fillStyle = '#1d4ed8';
    for (let lx = r.x + 28; lx < b.doorX - 60; lx += 22) {
      drawRoundedRect(ctx, lx, r.y + 16, 18, 14, 2);
      ctx.fill();
    }
    for (let lx = b.doorX + 46; lx < r.x + r.w - 40; lx += 22) {
      drawRoundedRect(ctx, lx, r.y + 16, 18, 14, 2);
      ctx.fill();
    }
    // Interior hallway separator wall with 4 classroom doorways
    const hallWallY = r.y + 92;
    ctx.fillStyle = '#64748b';
    ctx.fillRect(r.x + 12, hallWallY, r.w - 24, 6);

    // 4 Interactive Classrooms across the lower floor (101, 102, 103, 104/105)
    const rooms = [
      { label: 'SALA 101 · MATMA', boardHex: '#14532d' },
      { label: 'SALA 102 · POLSKI', boardHex: '#14532d' },
      { label: 'SALA 103 · IT & PC', boardHex: '#0f172a' },
      { label: 'SALA 104/105 · BIZNES', boardHex: '#14532d' },
    ];
    const roomW = (r.w - 24) / rooms.length;
    for (let ri = 0; ri < rooms.length; ri += 1) {
      const rx = r.x + 12 + ri * roomW;
      const ry = hallWallY + 6;
      const rh = r.h - 110;
      // Classroom wooden parquet floor
      ctx.fillStyle = ri % 2 === 0 ? '#f3e5c8' : '#efe1c1';
      ctx.fillRect(rx + 2, ry, roomW - 4, rh);
      // Partition wall between classrooms
      if (ri > 0) {
        ctx.fillStyle = '#64748b';
        ctx.fillRect(rx - 2, ry, 5, rh);
      }
      // Open doorway gap in hallway wall
      ctx.fillStyle = '#f3e5c8';
      ctx.fillRect(rx + roomW / 2 - 16, hallWallY - 1, 32, 8);
      // Green chalkboard / Smartboard on south wall
      ctx.fillStyle = rooms[ri].boardHex;
      drawRoundedRect(ctx, rx + 26, ry + rh - 14, roomW - 52, 9, 2);
      ctx.fill();
      // Teacher's desk
      ctx.fillStyle = '#92400e';
      drawRoundedRect(ctx, rx + roomW / 2 - 24, ry + rh - 38, 48, 14, 3);
      ctx.fill();
      // 3 rows x 2 columns of student desks with seated classmates
      for (let row = 0; row < 3; row += 1) {
        for (let col = 0; col < 2; col += 1) {
          const dx = rx + 24 + col * (roomW * 0.44);
          const dy = ry + 26 + row * 40;
          ctx.fillStyle = '#b45309';
          drawRoundedRect(ctx, dx, dy, 48, 16, 3);
          ctx.fill();
          // Seated students
          ctx.fillStyle = (row + col + ri) % 2 === 0 ? '#2563eb' : '#db2777';
          ctx.beginPath();
          ctx.arc(dx + 14, dy - 6, 4.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = (row + ri) % 2 === 0 ? '#16a34a' : '#7c3aed';
          ctx.beginPath();
          ctx.arc(dx + 34, dy - 6, 4.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      // Room nameplate
      ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
      drawRoundedRect(ctx, rx + 14, ry + 4, roomW - 28, 16, 4);
      ctx.fill();
      ctx.fillStyle = '#fef3c7';
      ctx.font = '800 9px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(rooms[ri].label, rx + roomW / 2, ry + 15);
    }

    // Secretariat Reception Desk in Hallway
    ctx.fillStyle = '#475569';
    drawRoundedRect(ctx, counterX, counterY, counterW, 18, 4);
    ctx.fill();
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  } else if (b.theme === 'inpost') {
    // InPost Logistics Sorting Hall: animated conveyor belt + yellow parcel cages + dispatch desk
    const beltY = r.y + 108;
    const beltH = 26;
    ctx.fillStyle = '#0f172a';
    drawRoundedRect(ctx, r.x + 26, beltY, r.w - 52, beltH, 5);
    ctx.fill();
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Animated moving cardboard & yellow InPost parcels along the conveyor belt
    const beltLen = r.w - 84;
    const offset = (nowSec * 36) % 72;
    for (let px = r.x + 36 + offset; px < r.x + 36 + beltLen; px += 72) {
      ctx.fillStyle = '#d97706';
      drawRoundedRect(ctx, px, beltY + 4, 24, 18, 3);
      ctx.fill();
      ctx.fillStyle = '#facc15';
      ctx.fillRect(px + 4, beltY + 10, 16, 4);
    }

    // Left & right parcel staging cages (yellow steel frames)
    ctx.fillStyle = 'rgba(250, 204, 21, 0.16)';
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 1.6;
    drawRoundedRect(ctx, r.x + 22, r.y + 150, 130, 68, 6);
    ctx.fill();
    ctx.stroke();
    drawRoundedRect(ctx, r.x + r.w - 152, r.y + 150, 130, 68, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fef08a';
    ctx.font = '800 9.5px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('📦 KOSZ: MIASTO', r.x + 87, r.y + 188);
    ctx.fillText('📦 KOSZ: OKOLICA', r.x + r.w - 87, r.y + 188);

    // Yellow/black Coordinator Dispatch Desk
    ctx.fillStyle = '#facc15';
    drawRoundedRect(ctx, counterX, counterY, counterW, 20, 5);
    ctx.fill();
    ctx.strokeStyle = '#090d16';
    ctx.lineWidth = 2;
    ctx.stroke();
  } else if (b.theme === 'mord') {
    // 4-ROOM WALKABLE MORD INTERIOR (Recepcja, Poczekalnia, Mini Restauracja, Biuro Admin i Wyjście na Plac)
    const activeRoomId = mordVisual?.activeRoomId ?? null;
    const queueText = mordVisual?.queueLabel ?? 'P-082 · PLAC';

    // Room floor zones & subtle dividers
    for (const rm of MORD_INTERIOR_ROOMS) {
      const rr = rm.rect;
      const isHere = activeRoomId === rm.id;
      ctx.fillStyle =
        rm.id === 'reception'
          ? 'rgba(219, 234, 254, 0.72)'
          : rm.id === 'waiting_room'
            ? 'rgba(241, 245, 249, 0.85)'
            : rm.id === 'mini_restaurant'
              ? 'rgba(254, 243, 199, 0.65)'
              : 'rgba(226, 232, 240, 0.82)';
      drawRoundedRect(ctx, rr.x + 2, rr.y + 2, rr.w - 4, rr.h - 4, 8);
      ctx.fill();
      ctx.strokeStyle = isHere ? '#1d4ed8' : 'rgba(30, 58, 138, 0.25)';
      ctx.lineWidth = isHere ? 2.8 : 1.4;
      ctx.stroke();

      // Room header label plate
      ctx.fillStyle = isHere ? '#1d4ed8' : '#1e3a8a';
      drawRoundedRect(ctx, rr.x + 10, rr.y + 8, Math.min(rr.w - 20, 178), 18, 4);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = '800 9px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(rm.shortLabel.toUpperCase(), rr.x + 16, rr.y + 20);
    }

    // 1. RECEPCJA (top-left): curved blue desk, monitor, phone, docs, queue ticket dispenser, receptionist
    const rec = MORD_INTERIOR_ROOMS[0].rect;
    ctx.fillStyle = '#1e40af';
    drawRoundedRect(ctx, rec.x + 28, rec.y + 62, 190, 28, 6);
    ctx.fill();
    // Computer monitor + keyboard + telephone + documents
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(rec.x + 62, rec.y + 66, 30, 14);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(rec.x + 65, rec.y + 68, 24, 10);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(rec.x + 112, rec.y + 68, 22, 14); // documents stack
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(rec.x + 150, rec.y + 68, 14, 12); // phone
    // Queue ticket machine (biletomat)
    ctx.fillStyle = '#2563eb';
    drawRoundedRect(ctx, rec.x + 234, rec.y + 52, 34, 46, 5);
    ctx.fill();
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(rec.x + 240, rec.y + 60, 22, 16);
    ctx.fillStyle = '#0f172a';
    ctx.font = '900 7px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('NR', rec.x + 251, rec.y + 71);
    // Receptionist NPC
    ctx.fillStyle = '#1d4ed8';
    drawRoundedRect(ctx, rec.x + 114, rec.y + 42, 20, 14, 6);
    ctx.fill();
    ctx.fillStyle = '#f1c27d';
    ctx.beginPath();
    ctx.arc(rec.x + 124, rec.y + 49, 5.5, 0, Math.PI * 2);
    ctx.fill();

    // 2. POCZEKALNIA (top-center): chairs, live digital queue screen, wall clock, doors to exam hall
    const wait = MORD_INTERIOR_ROOMS[1].rect;
    // Live digital queue screen
    ctx.fillStyle = '#090d16';
    drawRoundedRect(ctx, wait.x + 48, wait.y + 34, 204, 34, 6);
    ctx.fill();
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.fillStyle = '#38bdf8';
    ctx.font = '800 8px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('KOLEJKA EGZAMINÓW MORD', wait.x + 150, wait.y + 46);
    ctx.fillStyle = '#fde047';
    ctx.font = '900 10.5px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(`WYWOŁANIE: ${queueText}`, wait.x + 150, wait.y + 61);
    // Wall clock
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#1e3a8a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(wait.x + 272, wait.y + 46, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(wait.x + 272, wait.y + 46);
    ctx.lineTo(wait.x + 272, wait.y + 39);
    ctx.moveTo(wait.x + 272, wait.y + 46);
    ctx.lineTo(wait.x + 278, wait.y + 48);
    ctx.stroke();
    // Waiting chairs (2 neat rows)
    ctx.fillStyle = '#2563eb';
    for (let row = 0; row < 2; row++) {
      for (let seat = 0; seat < 5; seat++) {
        drawRoundedRect(ctx, wait.x + 36 + seat * 46, wait.y + 92 + row * 44, 34, 22, 5);
        ctx.fill();
      }
    }

    // 3. MINI RESTAURACJA (top-right): counter, cash register, espresso machine, drinks fridge, tables & chairs
    const cafe = MORD_INTERIOR_ROOMS[2].rect;
    ctx.fillStyle = '#92400e';
    drawRoundedRect(ctx, cafe.x + 20, cafe.y + 36, 170, 24, 5);
    ctx.fill();
    // Espresso machine & cash register
    ctx.fillStyle = '#334155';
    ctx.fillRect(cafe.x + 34, cafe.y + 40, 24, 15); // espresso
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(cafe.x + 76, cafe.y + 40, 20, 15); // register
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(cafe.x + 112, cafe.y + 40, 60, 14); // snacks vitrine
    // Drinks refrigerator
    ctx.fillStyle = '#0284c7';
    drawRoundedRect(ctx, cafe.x + 210, cafe.y + 32, 56, 30, 5);
    ctx.fill();
    ctx.fillStyle = '#e0f2fe';
    ctx.font = '800 7.5px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('NAPOJE', cafe.x + 238, cafe.y + 50);
    // 4 café tables with chairs
    for (let ti = 0; ti < 4; ti++) {
      const tx = cafe.x + 56 + (ti % 2) * 130;
      const ty = cafe.y + 106 + Math.floor(ti / 2) * 64;
      ctx.fillStyle = '#d97706';
      ctx.beginPath();
      ctx.arc(tx, ty, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#78350f';
      ctx.fillRect(tx - 26, ty - 6, 7, 12);
      ctx.fillRect(tx + 19, ty - 6, 7, 12);
    }

    // 4. BIURO ADMINISTRACYJNE I WYJŚCIE NA PLAC MANEWROWY (full bottom floor)
    const adm = MORD_INTERIOR_ROOMS[3].rect;
    // Filing cabinets along left wall
    ctx.fillStyle = '#475569';
    for (let f = 0; f < 3; f++) {
      drawRoundedRect(ctx, adm.x + 14, adm.y + 44 + f * 58, 30, 48, 4);
      ctx.fill();
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    // 2 Admin Desks with monitors & clerks
    for (let d = 0; d < 2; d++) {
      const dx = adm.x + 86 + d * 124;
      const dy = adm.y + 84;
      ctx.fillStyle = '#1e3a8a';
      drawRoundedRect(ctx, dx, dy, 96, 38, 6);
      ctx.fill();
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(dx + 14, dy + 10, 26, 14);
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(dx + 54, dy + 10, 24, 16);
      // Admin officer NPC
      ctx.fillStyle = '#334155';
      drawRoundedRect(ctx, dx + 38, dy + 44, 20, 14, 6);
      ctx.fill();
      ctx.fillStyle = '#f1c27d';
      ctx.beginPath();
      ctx.arc(dx + 48, dy + 51, 5.5, 0, Math.PI * 2);
      ctx.fill();
    }
    // Maneuvering yard gate banner & examiner dispatch board on right side of bottom hall
    ctx.fillStyle = '#0f172a';
    drawRoundedRect(ctx, adm.x + 380, adm.y + 42, 464, 52, 8);
    ctx.fill();
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.fillStyle = '#fde047';
    ctx.font = '900 10px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('WYJŚCIE NA PLAC MANEWROWY WORD →', adm.x + 612, adm.y + 64);
    ctx.fillStyle = '#93c5fd';
    ctx.font = '700 8.5px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('STANOWISKO ODBIORU DOKUMENTÓW I ODPRAWA EGZAMINATORA', adm.x + 612, adm.y + 81);
    // Floor guide stripes toward maneuvering yard
    ctx.fillStyle = 'rgba(250, 204, 21, 0.32)';
    for (let gi = 0; gi < 4; gi++) {
      drawRoundedRect(ctx, adm.x + 410 + gi * 105, adm.y + 128, 68, 12, 4);
      ctx.fill();
    }
  } else if (b.theme === 'pharmacy') {
    // Glowing Rx shelves along left & right walls (7 medication categories)
    const shelfPalette = ['#ef4444', '#f97316', '#eab308', '#22c55e', '#06b6d4', '#6366f1', '#a855f7'];
    ctx.fillStyle = '#065f46';
    drawRoundedRect(ctx, r.x + 14, r.y + 44, 18, r.h - 88, 3);
    ctx.fill();
    drawRoundedRect(ctx, r.x + r.w - 32, r.y + 44, 18, r.h - 88, 3);
    ctx.fill();
    for (let i = 0; i < 7; i++) {
      ctx.fillStyle = shelfPalette[i];
      ctx.fillRect(r.x + 17, r.y + 52 + i * 19, 12, 11);
      ctx.fillRect(r.x + r.w - 29, r.y + 52 + i * 19, 12, 11);
    }
    // Glowing green cross floor tile
    ctx.fillStyle = '#10b981';
    ctx.fillRect(r.x + r.w / 2 - 11, r.y + 132, 22, 6);
    ctx.fillRect(r.x + r.w / 2 - 3, r.y + 124, 6, 22);
    // Glass pharmacist counter + Rx computer
    ctx.fillStyle = '#047857';
    drawRoundedRect(ctx, counterX, counterY, counterW, 18, 4);
    ctx.fill();
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(counterX + 12, counterY + 4, 20, 10);
  } else if (b.theme === 'clinic') {
    // 5 rooms: Reception, Waiting room benches, and 3 doctor offices (GP, Psychologist, Psychiatrist)
    for (const rm of CLINIC_INTERIOR_ROOMS) {
      ctx.strokeStyle = 'rgba(13, 148, 136, 0.45)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(rm.rect.x, rm.rect.y, rm.rect.w, rm.rect.h);
      ctx.fillStyle = '#0f766e';
      ctx.font = '800 7.5px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(rm.shortLabel.toUpperCase(), rm.rect.x + rm.rect.w / 2, rm.rect.y + 12);
    }
    // Reception desk & screen
    const rec = CLINIC_INTERIOR_ROOMS[0].rect;
    ctx.fillStyle = '#0f766e';
    drawRoundedRect(ctx, rec.x + 12, rec.y + 42, 84, 18, 4);
    ctx.fill();
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(rec.x + 24, rec.y + 45, 16, 10);
    // Receptionist NPC
    ctx.fillStyle = '#14b8a6';
    drawRoundedRect(ctx, rec.x + 44, rec.y + 22, 18, 13, 5);
    ctx.fill();
    ctx.fillStyle = '#f1c27d';
    ctx.beginPath();
    ctx.arc(rec.x + 53, rec.y + 28, 5, 0, Math.PI * 2);
    ctx.fill();

    // Waiting room chairs & seated patient NPC
    const wait = CLINIC_INTERIOR_ROOMS[1].rect;
    for (let s = 0; s < 3; s++) {
      ctx.fillStyle = '#0284c7';
      drawRoundedRect(ctx, wait.x + 14 + s * 30, wait.y + 38, 22, 16, 4);
      ctx.fill();
    }
    ctx.fillStyle = '#64748b';
    drawRoundedRect(ctx, wait.x + 44, wait.y + 39, 16, 12, 5);
    ctx.fill();
    ctx.fillStyle = '#f1c27d';
    ctx.beginPath();
    ctx.arc(wait.x + 52, wait.y + 44, 4.5, 0, Math.PI * 2);
    ctx.fill();

    // 3 Doctor Offices (101 Rodzinny, 102 Psycholog, 103 Psychiatra)
    const coatColors = ['#ffffff', '#c084fc', '#38bdf8'];
    for (let i = 0; i < 3; i++) {
      const rm = CLINIC_INTERIOR_ROOMS[2 + i].rect;
      // Desk
      ctx.fillStyle = '#1e293b';
      drawRoundedRect(ctx, rm.x + 12, rm.y + 52, rm.w - 24, 18, 4);
      ctx.fill();
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(rm.x + 20, rm.y + 55, 14, 10);
      // Doctor NPC seated at desk
      ctx.fillStyle = coatColors[i];
      drawRoundedRect(ctx, rm.x + rm.w / 2 - 9, rm.y + 76, 18, 13, 5);
      ctx.fill();
      ctx.fillStyle = '#f1c27d';
      ctx.beginPath();
      ctx.arc(rm.x + rm.w / 2, rm.y + 82, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (b.theme === 'mops') {
    // Waiting benches at north side + 2 social worker desks with binders & 2 NPCs
    ctx.fillStyle = '#d97706';
    for (let s = 0; s < 4; s++) {
      drawRoundedRect(ctx, r.x + 24 + s * 46, r.y + 48, 34, 18, 4);
      ctx.fill();
    }
    for (let d = 0; d < 2; d++) {
      const dx = r.x + 28 + d * 102;
      const dy = r.y + 122;
      ctx.fillStyle = '#78350f';
      drawRoundedRect(ctx, dx, dy, 76, 22, 4);
      ctx.fill();
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(dx + 10, dy + 5, 18, 11);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(dx + 40, dy + 4, 20, 12);
      // Social worker NPC
      ctx.fillStyle = d === 0 ? '#b45309' : '#0f766e';
      drawRoundedRect(ctx, dx + 28, dy + 28, 20, 13, 5);
      ctx.fill();
      ctx.fillStyle = '#f1c27d';
      ctx.beginPath();
      ctx.arc(dx + 38, dy + 34, 5.2, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (b.theme === 'shelter') {
    // Bunk beds on left, canteen dining tables center, shower stalls & washing machines on right
    for (let bi = 0; bi < 3; bi++) {
      const bx = r.x + 20 + bi * 38;
      ctx.fillStyle = '#7c2d12';
      drawRoundedRect(ctx, bx, r.y + 24, 30, 52, 4);
      ctx.fill();
      ctx.fillStyle = '#fed7aa';
      ctx.fillRect(bx + 4, r.y + 28, 22, 12);
      ctx.fillStyle = '#fb923c';
      ctx.fillRect(bx + 4, r.y + 42, 22, 28);
    }
    // Canteen table center-right
    ctx.fillStyle = '#92400e';
    drawRoundedRect(ctx, r.x + 150, r.y + 26, 70, 26, 4);
    ctx.fill();
    ctx.fillStyle = '#fde68a';
    ctx.beginPath();
    ctx.arc(r.x + 168, r.y + 39, 5, 0, Math.PI * 2);
    ctx.arc(r.x + 202, r.y + 39, 5, 0, Math.PI * 2);
    ctx.fill();
    // Showers (shimmering blue) & washing machines on right
    const waterPulse = 0.45 + Math.sin(nowSec * 4) * 0.25;
    ctx.fillStyle = `rgba(56, 189, 248, ${waterPulse})`;
    drawRoundedRect(ctx, r.x + r.w - 94, r.y + 24, 36, 36, 4);
    ctx.fill();
    ctx.fillStyle = '#e2e8f0';
    drawRoundedRect(ctx, r.x + r.w - 50, r.y + 24, 32, 36, 4);
    ctx.fill();
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(r.x + r.w - 34, r.y + 42, 9, 0, Math.PI * 2);
    ctx.stroke();
    // Duty counter near south door
    ctx.fillStyle = '#9a3412';
    drawRoundedRect(ctx, counterX, r.y + 88, counterW, 18, 4);
    ctx.fill();
  } else if (b.theme === 'prison') {
    // Prison Gatehouse Interior: holding cell with steel bars on left, SDE ankle-bracelet & pass control desk center, security monitors on right
    ctx.fillStyle = '#1e293b';
    drawRoundedRect(ctx, r.x + 18, r.y + 20, 108, 76, 5);
    ctx.fill();
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 2.2;
    for (let bx = r.x + 28; bx <= r.x + 116; bx += 14) {
      ctx.beginPath();
      ctx.moveTo(bx, r.y + 20);
      ctx.lineTo(bx, r.y + 96);
      ctx.stroke();
    }
    ctx.fillStyle = '#fca5a5';
    ctx.font = '800 8px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('ŚLUZA & CELA PRZEJŚCIOWA', r.x + 72, r.y + 16);

    // CCTV & SDE Monitoring Console on right
    ctx.fillStyle = '#0f172a';
    drawRoundedRect(ctx, r.x + r.w - 134, r.y + 24, 114, 62, 5);
    ctx.fill();
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(r.x + r.w - 122, r.y + 34, 40, 22);
    ctx.fillStyle = '#22c55e';
    ctx.fillRect(r.x + r.w - 72, r.y + 34, 40, 22);
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '800 7.5px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('SYSTEM DOZORU SDE 24/7', r.x + r.w - 77, r.y + 74);

    // Main Służba Więzienna Commander Desk
    ctx.fillStyle = '#0f172a';
    drawRoundedRect(ctx, counterX - 16, counterY, counterW + 32, 22, 5);
    ctx.fill();
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 2;
    ctx.stroke();
  } else if (b.theme === 'railway_station') {
    // Central walkable passage corridor connecting street entrance <-> PKP hall <-> platform
    const corridorW = b.platformDoorWidth ?? 68;
    const corridorX = (b.platformDoorX ?? b.doorX) - corridorW / 2;
    ctx.fillStyle = 'rgba(56, 189, 248, 0.16)';
    ctx.fillRect(corridorX, r.y + 8, corridorW, r.h - 16);
    ctx.strokeStyle = 'rgba(14, 165, 233, 0.45)';
    ctx.lineWidth = 1.4;
    ctx.setLineDash([6, 5]);
    ctx.strokeRect(corridorX, r.y + 10, corridorW, r.h - 20);
    ctx.setLineDash([]);

    // Floor directional guide to the platform
    const pSignY = b.platformDoorSide === 'north' ? r.y + 24 : r.y + r.h - 18;
    ctx.fillStyle = '#0369a1';
    ctx.font = '900 8.5px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(
      b.platformDoorSide === 'north' ? '▲ PRZEJŚCIE NA PERON ▲' : '▼ PRZEJŚCIE NA PERON ▼',
      b.platformDoorX ?? b.doorX,
      pSignY
    );

    // Waiting benches on the right wing
    ctx.fillStyle = '#1e3a8a';
    drawRoundedRect(ctx, r.x + r.w - 42, r.y + r.h / 2 - 26, 22, 52, 4);
    ctx.fill();
    drawRoundedRect(ctx, r.x + r.w - 86, r.y + r.h / 2 + 18, 36, 16, 4);
    ctx.fill();

    // Glowing blue electronic timetable board on left side wall (away from platform passage)
    const leftBoardW = Math.max(118, Math.round(r.w * 0.36));
    const boardY = b.doorSide === 'south' ? r.y + 14 : r.y + r.h - 42;
    ctx.fillStyle = '#0c1f3f';
    drawRoundedRect(ctx, r.x + 14, boardY, leftBoardW, 26, 5);
    ctx.fill();
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = '#facc15';
    ctx.font = '800 7.5px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('KASY PKP · ROZKŁAD', r.x + 14 + leftBoardW / 2, boardY + 11);
    ctx.fillStyle = '#93c5fd';
    ctx.font = '700 7px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('EIP · IC · POLREGIO', r.x + 14 + leftBoardW / 2, boardY + 21);

    // PKP Ticket Counter aligned to left clerkPos (leaving central corridor clear)
    const pkCounterW = 92;
    const pkCounterX = b.clerkPos.x - pkCounterW / 2;
    const pkCounterY = b.doorSide === 'south' ? b.clerkPos.y + 12 : b.clerkPos.y - 32;
    ctx.fillStyle = '#1e40af';
    drawRoundedRect(ctx, pkCounterX, pkCounterY, pkCounterW, 20, 5);
    ctx.fill();
    ctx.strokeStyle = '#60a5fa';
    ctx.lineWidth = 1.8;
    ctx.stroke();
  } else if (b.theme === 'moto_center') {
    // MOTO CENTER Showroom Interior: illuminated display podiums, reception desk, sales office, inspection/service bay
    const podiums: Array<{ px: number; py: number; col: string; cat: MotoVehicleCategory; label: string }> = [
      { px: r.x + 86, py: r.y + r.h - 86, col: '#ef4444', cat: 'motorcycle_brand', label: 'DROGOWE' },
      { px: r.x + 190, py: r.y + r.h - 86, col: '#f97316', cat: 'motocross', label: 'CROSS' },
      { px: r.x + r.w - 190, py: r.y + r.h - 86, col: '#10b981', cat: 'quad', label: 'QUADY ATV' },
      { px: r.x + r.w - 86, py: r.y + r.h - 86, col: '#38bdf8', cat: 'escooter', label: 'E-MOBILITY' },
    ];
    for (const p of podiums) {
      ctx.fillStyle = 'rgba(249, 115, 22, 0.14)';
      ctx.strokeStyle = '#f97316';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(p.px, p.py, 32, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      drawTopDownMotoVehicle(ctx, {
        x: p.px,
        y: p.py,
        angle: -Math.PI / 2,
        paintHex: p.col,
        motoCategory: p.cat,
        headlightsOn: true,
      });
      ctx.fillStyle = '#fed7aa';
      ctx.font = '800 7.5px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(p.label, p.px, p.py + 42);
    }

    // Service & inspection lift bay (top-left)
    ctx.fillStyle = '#0f172a';
    drawRoundedRect(ctx, r.x + 22, r.y + 22, 134, 88, 6);
    ctx.fill();
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.fillStyle = '#facc15';
    ctx.font = '800 8px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('STANOWISKO OGLĘDZIN & SERWIS', r.x + 89, r.y + 38);
    drawTopDownMotoVehicle(ctx, {
      x: r.x + 89,
      y: r.y + 72,
      angle: 0,
      paintHex: '#3b82f6',
      motoCategory: 'enduro',
      headlightsOn: false,
    });

    // Sales Office desk & reception counter (center-north)
    ctx.fillStyle = '#ea580c';
    drawRoundedRect(ctx, counterX - 24, counterY, counterW + 48, 22, 5);
    ctx.fill();
    ctx.strokeStyle = '#ffedd5';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 8.5px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('RECEPCJA & BIURO SPRZEDAŻY MOTO CENTER', counterX + counterW / 2, counterY - 6);
  } else if (b.theme === 'dealership') {
    const dealer = LIVE_DEALERSHIPS.find((d) => d.id === b.id);
    const accent = dealer?.accentHex || '#38bdf8';
    const colors = dealer?.displayCarColors || ['#cbd5e1', '#1e293b', '#dc2626'];
    // Polished showroom display floor & illuminated pedestals
    ctx.fillStyle = '#334155';
    drawRoundedRect(ctx, r.x + 12, r.y + 12, r.w - 24, r.h - 24, 8);
    ctx.fill();
    ctx.strokeStyle = accent;
    ctx.lineWidth = 1.6;
    ctx.stroke();

    const podXs = [r.x + 62, r.x + r.w / 2, r.x + r.w - 62];
    const podY = r.y + 92;
    podXs.forEach((px, idx) => {
      ctx.fillStyle = 'rgba(255,255,255,0.10)';
      ctx.strokeStyle = accent;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(px, podY, 34, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      drawTopDownCar(ctx, {
        x: px,
        y: podY,
        length: 64,
        width: 30,
        angle: -Math.PI / 2 + (idx === 0 ? 0.18 : idx === 2 ? -0.18 : 0),
        paintHex: colors[idx % colors.length],
        carClass: dealer?.brand === 'Porsche' || dealer?.brand === 'Ferrari' ? 'sport' : 'sedan',
        headlightsOn: true,
        braking: false,
      });
    });

    if (dealer) {
      drawBrandEmblem(ctx, dealer.brand, r.x + r.w / 2, r.y + r.h - 26);
      ctx.fillStyle = '#f8fafc';
      ctx.font = '800 9.5px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`SALON ${dealer.brand.toUpperCase()} · AUTA OD RĘKI & KONFIGURACJA`, r.x + r.w / 2, r.y + 28);
    }

    // Reception / advisor desk near south zone
    ctx.fillStyle = dealer?.facadeHex || '#1e293b';
    drawRoundedRect(ctx, counterX - 18, counterY, counterW + 36, 20, 5);
    ctx.fill();
    ctx.strokeStyle = accent;
    ctx.lineWidth = 1.8;
    ctx.stroke();
  } else {
    // General boutique / tech / club / hotel interior counter & display tables
    ctx.fillStyle = b.theme === 'club' ? '#db2777' : b.theme === 'shop_luxury' ? '#b45309' : '#334155';
    drawRoundedRect(ctx, counterX, counterY, counterW, 18, 4);
    ctx.fill();
    ctx.fillStyle = b.theme === 'club' ? 'rgba(168,85,247,0.35)' : 'rgba(148,163,184,0.35)';
    drawRoundedRect(ctx, r.x + 18, r.y + 74, 24, Math.max(30, r.h - 120), 4);
    ctx.fill();
    drawRoundedRect(ctx, r.x + r.w - 42, r.y + 74, 24, Math.max(30, r.h - 120), 4);
    ctx.fill();
  }

  // Clerk / Staff NPC behind the counter
  const cx = b.clerkPos.x;
  const cy = b.clerkPos.y;
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.ellipse(cx + 1, cy + 3, 10, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle =
    b.theme === 'zabka'
      ? '#16a34a'
      : b.theme === 'inpost'
        ? '#facc15'
        : b.theme === 'police' || b.theme === 'railway_station'
          ? '#1d4ed8'
          : b.theme === 'hospital' || b.theme === 'pharmacy'
            ? '#ffffff'
            : b.theme === 'clinic'
              ? '#0d9488'
              : b.theme === 'mops'
                ? '#d97706'
                : b.theme === 'shelter'
                  ? '#ea580c'
                  : '#1e293b';
  drawRoundedRect(ctx, cx - 10, cy - 7, 20, 14, 6);
  ctx.fill();
  ctx.fillStyle = '#f1c27d';
  ctx.beginPath();
  ctx.arc(cx, cy, 5.8, 0, Math.PI * 2);
  ctx.fill();

  // Pulsing interaction ring in front of counter
  const interactY =
    b.theme === 'railway_station'
      ? b.doorSide === 'south'
        ? b.clerkPos.y + 42
        : b.clerkPos.y - 42
      : b.doorSide === 'south'
        ? counterY + 30
        : counterY - 12;
  ctx.strokeStyle = `rgba(250, 204, 21, ${0.5 + Math.sin(nowSec * 5) * 0.25})`;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, interactY, 13, 0, Math.PI * 2);
  ctx.stroke();

  // Toilet WC inside every building (except Żabkas and retail shops)
  if (b.hasWc && b.wcRect) {
    drawTopDownWcRoom(ctx, b.wcRect, b.doorSide, nearBuildingWc, nowSec);
  }

  // Perimeter interior walls (leaving open doorway, plus platform doorway if railway station!)
  const wallColor = b.theme === 'zabka' ? '#064e3b' : '#1e293b';
  const t = 10;
  const drawWallWithOptionalGap = (
    y: number,
    gapX: number | undefined,
    gapW: number | undefined
  ) => {
    if (gapX === undefined || gapW === undefined) {
      ctx.fillRect(r.x, y, r.w, t);
      return;
    }
    const half = gapW / 2;
    const leftEnd = Math.max(r.x + t, gapX - half);
    const rightStart = Math.min(r.x + r.w - t, gapX + half);
    ctx.fillRect(r.x, y, leftEnd - r.x, t);
    ctx.fillRect(rightStart, y, r.x + r.w - rightStart, t);
    // Crisp blue doorway threshold inside gap
    ctx.fillStyle = b.theme === 'railway_station' ? '#38bdf8' : 'rgba(148, 163, 184, 0.55)';
    ctx.fillRect(leftEnd, y + 2, rightStart - leftEnd, t - 4);
    ctx.fillStyle = wallColor;
  };

  ctx.fillStyle = wallColor;
  ctx.fillRect(r.x, r.y, t, r.h);
  ctx.fillRect(r.x + r.w - t, r.y, t, r.h);
  drawWallWithOptionalGap(
    r.y,
    b.doorSide === 'north'
      ? b.doorX
      : b.platformDoorSide === 'north'
        ? b.platformDoorX
        : undefined,
    b.doorSide === 'north'
      ? b.doorWidth
      : b.platformDoorSide === 'north'
        ? b.platformDoorWidth ?? 68
        : undefined
  );
  drawWallWithOptionalGap(
    r.y + r.h - t,
    b.doorSide === 'south'
      ? b.doorX
      : b.platformDoorSide === 'south'
        ? b.platformDoorX
        : undefined,
    b.doorSide === 'south'
      ? b.doorWidth
      : b.platformDoorSide === 'south'
        ? b.platformDoorWidth ?? 68
        : undefined
  );

  // Interior header label & clerk tag (skip overlapping central platform passage on railway stations)
  if (b.theme !== 'railway_station') {
    ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
    drawRoundedRect(ctx, r.x + 12, r.y + (b.doorSide === 'south' ? 12 : r.h - 32), r.w - 24, 20, 5);
    ctx.fill();
    ctx.fillStyle = '#fde68a';
    ctx.font = '800 9.5px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(
      `${b.name} · ${b.clerkLabel}`,
      r.x + r.w / 2,
      r.y + (b.doorSide === 'south' ? 25.5 : r.h - 18.5),
      r.w - 32
    );
  }

  ctx.restore();
}

function drawCasinoCctvCameras(
  ctx: CanvasRenderingContext2D,
  nowSec: number,
  isCasinoVipNight: boolean
): void {
  const blinkOn = Math.floor(nowSec * 3.5) % 2 === 0;

  for (const cam of CASINO_CCTV_CAMERAS) {
    const sweep = Math.sin(nowSec * 1.35 + cam.phase) * cam.sweepArc;
    const angle = cam.baseAngle + sweep;
    const halfCone = 0.28;

    ctx.save();
    ctx.translate(cam.x, cam.y);

    // Sweeping red/amber CCTV vision cone
    const grad = ctx.createRadialGradient(0, 0, 6, 0, 0, cam.range);
    const baseAlpha = isCasinoVipNight ? 0.2 : 0.11;
    grad.addColorStop(0, `rgba(239, 68, 68, ${baseAlpha * 1.4})`);
    grad.addColorStop(0.65, `rgba(245, 158, 11, ${baseAlpha * 0.7})`);
    grad.addColorStop(1, 'rgba(239, 68, 68, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, cam.range, angle - halfCone, angle + halfCone);
    ctx.closePath();
    ctx.fill();

    // Subtle laser scan edge lines
    ctx.strokeStyle = isCasinoVipNight ? 'rgba(248, 113, 113, 0.36)' : 'rgba(248, 113, 113, 0.2)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(angle - halfCone) * cam.range * 0.85, Math.sin(angle - halfCone) * cam.range * 0.85);
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(angle + halfCone) * cam.range * 0.85, Math.sin(angle + halfCone) * cam.range * 0.85);
    ctx.stroke();

    // Camera pole & rotating CCTV body
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(0, 0, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#f87171';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    ctx.rotate(angle);
    ctx.fillStyle = '#e2e8f0';
    drawRoundedRect(ctx, -3, -3.5, 11, 7, 2);
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(6, -2.5, 3, 5);

    // Blinking crimson REC LED
    ctx.fillStyle = blinkOn ? '#ef4444' : '#7f1d1d';
    ctx.beginPath();
    ctx.arc(1, 0, 2.1, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }
}

function drawBusStopShelter(
  ctx: CanvasRenderingContext2D,
  stop: CityBusStop,
  isNear: boolean,
  hasBusHere: boolean,
  nowSec: number
): void {
  // 1. Exclusively WHITE Polish BUS bay marking on the asphalt road edge (yellow only in roadworks!)
  ctx.save();
  ctx.translate(stop.roadStopPoint.x, stop.roadStopPoint.y);
  ctx.strokeStyle = hasBusHere ? 'rgba(52, 211, 153, 0.9)' : 'rgba(248, 250, 252, 0.78)';
  ctx.lineWidth = 2.5;
  ctx.setLineDash([10, 7]);
  ctx.strokeRect(-72, -18, 144, 36);
  ctx.setLineDash([]);
  ctx.fillStyle = hasBusHere ? 'rgba(52, 211, 153, 0.5)' : 'rgba(248, 250, 252, 0.42)';
  ctx.font = '900 13px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('BUS 105', 0, 5);
  ctx.restore();

  // 2. Sidewalk bus shelter + ticket machine + Polish D-15 blue bus stop sign
  ctx.save();
  ctx.translate(stop.shelterPos.x, stop.shelterPos.y);

  if (isNear || hasBusHere) {
    ctx.strokeStyle = hasBusHere ? '#34d399' : '#38bdf8';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 38 + Math.sin(nowSec * 5.5) * 3, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Drop shadow
  ctx.fillStyle = 'rgba(15, 23, 42, 0.32)';
  drawRoundedRect(ctx, -38, -12, 76, 26, 5);
  ctx.fill();

  // Bench inside shelter
  ctx.fillStyle = '#b45309';
  drawRoundedRect(ctx, -26, -4, 42, 7, 2);
  ctx.fill();

  // Translucent blue glass shelter roof
  ctx.fillStyle = 'rgba(14, 165, 233, 0.42)';
  drawRoundedRect(ctx, -36, -13, 64, 22, 5);
  ctx.fill();
  ctx.strokeStyle = isNear ? '#38bdf8' : '#0284c7';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Roof support bars
  ctx.strokeStyle = 'rgba(226, 232, 240, 0.7)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(-16, -13);
  ctx.lineTo(-16, 9);
  ctx.moveTo(8, -13);
  ctx.lineTo(8, 9);
  ctx.stroke();

  // Polish D-15 blue Bus Stop sign pole on the left side of the shelter
  ctx.fillStyle = '#1d4ed8';
  drawRoundedRect(ctx, -50, -14, 12, 12, 2);
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 6px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('MZK', -44, -6);

  // Compact yellow/blue Ticket Machine (Biletomat) right beside shelter
  ctx.fillStyle = '#0f172a';
  drawRoundedRect(ctx, 32, -10, 14, 18, 3);
  ctx.fill();
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(35, -7, 8, 7);

  // Overhead Bus Stop Badge
  const badgeY = stop.shelterSide === 'south' ? 16 : -36;
  ctx.fillStyle = hasBusHere ? 'rgba(6, 78, 59, 0.95)' : 'rgba(12, 30, 62, 0.94)';
  drawRoundedRect(ctx, -68, badgeY, 136, 20, 6);
  ctx.fill();
  ctx.strokeStyle = hasBusHere ? '#34d399' : isNear ? '#38bdf8' : '#facc15';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = '#facc15';
  ctx.font = '900 9.5px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(
    hasBusHere ? `🚌 105 STOI · ${stop.shortName}` : `🚌 105 · ${stop.shortName}`,
    0,
    badgeY + 13
  );
  ctx.restore();
}

function drawIntercityBusStopOrTerminal(
  ctx: CanvasRenderingContext2D,
  stop: IntercityBusStopSpec,
  isNear: boolean,
  isOrderedFlixStop: boolean,
  nowSec: number
): void {
  const isTerminal = stop.kind === 'terminal';
  const isForeign = stop.country !== 'PL';

  // 1. Paved pull-in bus bay (zatoczka / stanowisko autobusowe) beside road
  ctx.save();
  ctx.fillStyle = '#334155';
  drawRoundedRect(ctx, stop.bayRect.x, stop.bayRect.y, stop.bayRect.w, stop.bayRect.h, 6);
  ctx.fill();
  ctx.strokeStyle = isOrderedFlixStop
    ? '#73d700'
    : isNear
      ? '#38bdf8'
      : 'rgba(248, 250, 252, 0.78)';
  ctx.lineWidth = isOrderedFlixStop ? 2.8 : 2;
  ctx.setLineDash([12, 8]);
  ctx.strokeRect(
    stop.bayRect.x + 3,
    stop.bayRect.y + 3,
    stop.bayRect.w - 6,
    stop.bayRect.h - 6
  );
  ctx.setLineDash([]);

  ctx.fillStyle = isOrderedFlixStop
    ? 'rgba(115, 215, 0, 0.65)'
    : 'rgba(248, 250, 252, 0.45)';
  ctx.font = '900 12px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const bayTextX = stop.bayRect.x + stop.bayRect.w / 2;
  const bayTextY = stop.bayRect.y + stop.bayRect.h / 2;
  if (stop.baySide === 'east') {
    ctx.translate(bayTextX, bayTextY);
    ctx.rotate(Math.PI / 2);
    ctx.fillText(isForeign ? 'FLIXBUS' : 'BUS PKS', 0, 0);
  } else {
    ctx.fillText(
      isTerminal ? (isForeign ? 'FLIXBUS ZOB' : 'DWORZEC PKS / FLIXBUS') : 'ZATOCZKA BUS',
      bayTextX,
      bayTextY
    );
  }
  ctx.restore();

  // 2. City Terminal Hall Building (for dworce autobusowe in cities)
  if (isTerminal && stop.buildingRect) {
    const b = stop.buildingRect;
    ctx.save();
    // Building drop shadow
    ctx.fillStyle = 'rgba(15, 23, 42, 0.36)';
    drawRoundedRect(ctx, b.x + 6, b.y + 8, b.w, b.h, 10);
    ctx.fill();

    // Terminal waiting hall + ticket office roof
    ctx.fillStyle = isForeign ? '#14532d' : '#1e3a5f';
    drawRoundedRect(ctx, b.x, b.y, b.w, b.h, 10);
    ctx.fill();
    ctx.strokeStyle = isOrderedFlixStop ? '#73d700' : isNear ? '#38bdf8' : '#94a3b8';
    ctx.lineWidth = 2.4;
    ctx.stroke();

    // Inner glass atrium skylights
    ctx.fillStyle = 'rgba(14, 165, 233, 0.25)';
    drawRoundedRect(ctx, b.x + 22, b.y + 24, b.w - 44, b.h - 68, 6);
    ctx.fill();

    // Station canopy overhang over sidewalk
    ctx.fillStyle = isForeign ? '#73d700' : '#0284c7';
    ctx.fillRect(b.x + 12, b.y + 6, b.w - 24, 10);

    // Ticket booth highlight strip
    ctx.fillStyle = '#facc15';
    drawRoundedRect(ctx, b.x + b.w / 2 - 58, b.y + b.h - 32, 116, 20, 4);
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.font = '900 10px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('KASA BILETOWA · ROZKŁAD', b.x + b.w / 2, b.y + b.h - 18.5);

    // Terminal roof title
    ctx.fillStyle = '#f8fafc';
    ctx.font = '900 14px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(
      isForeign
        ? `${stop.code} · #${stop.stopNumber}`
        : `DWORZEC AUTOBUSOWY #${stop.stopNumber}`,
      b.x + b.w / 2,
      b.y + b.h * 0.44
    );
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '700 11px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(stop.cityOrRoute, b.x + b.w / 2, b.y + b.h * 0.58);
    ctx.restore();
  }

  // 3. Roadside Shelter / Boarding Platform + Timetable Board + Stop Number Plate
  ctx.save();
  ctx.translate(stop.shelterPos.x, stop.shelterPos.y);

  if (isNear || isOrderedFlixStop) {
    ctx.strokeStyle = isOrderedFlixStop ? '#73d700' : '#38bdf8';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 38 + Math.sin(nowSec * 5.2) * 3.5, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Shelter shadow
  ctx.fillStyle = 'rgba(15, 23, 42, 0.34)';
  drawRoundedRect(ctx, -36, -12, 72, 24, 5);
  ctx.fill();

  // Bench
  ctx.fillStyle = '#b45309';
  drawRoundedRect(ctx, -24, -4, 40, 7, 2);
  ctx.fill();

  // Shelter glass roof
  ctx.fillStyle = isOrderedFlixStop
    ? 'rgba(115, 215, 0, 0.46)'
    : isTerminal
      ? 'rgba(2, 132, 199, 0.46)'
      : 'rgba(16, 185, 129, 0.42)';
  drawRoundedRect(ctx, -34, -12, 62, 20, 5);
  ctx.fill();
  ctx.strokeStyle = isOrderedFlixStop ? '#73d700' : isTerminal ? '#38bdf8' : '#34d399';
  ctx.lineWidth = 1.8;
  ctx.stroke();

  // Polish D-15 Bus Sign + Yellow Timetable Case
  ctx.fillStyle = isForeign ? '#65a30d' : '#1d4ed8';
  drawRoundedRect(ctx, -48, -12, 13, 13, 2);
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 6.5px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`#${stop.stopNumber}`, -41.5, -3.5);

  ctx.fillStyle = '#facc15';
  drawRoundedRect(ctx, 31, -9, 10, 14, 2);
  ctx.fill();
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 1;
  ctx.stroke();

  // Overhead Badge
  const badgeLabel = isOrderedFlixStop
    ? `🟢 FLIXBUS #${stop.stopNumber} · ${stop.shortName}`
    : isTerminal
      ? `🚌 #${stop.stopNumber} ${stop.shortName}`
      : `🛣️ #${stop.stopNumber} ${stop.shortName}`;
  ctx.font = '900 9.5px "Plus Jakarta Sans", sans-serif';
  const badgeW = Math.max(134, ctx.measureText(badgeLabel).width + 18);
  const badgeY = stop.baySide === 'east' ? -38 : 16;

  ctx.fillStyle = isOrderedFlixStop ? 'rgba(20, 46, 10, 0.96)' : 'rgba(10, 25, 47, 0.94)';
  drawRoundedRect(ctx, -badgeW / 2, badgeY, badgeW, 20, 6);
  ctx.fill();
  ctx.strokeStyle = isOrderedFlixStop ? '#73d700' : isNear ? '#38bdf8' : '#facc15';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = isOrderedFlixStop ? '#bef264' : '#facc15';
  ctx.textAlign = 'center';
  ctx.fillText(badgeLabel, 0, badgeY + 13);
  ctx.restore();
}

function drawTopDownIntercityCoach(
  ctx: CanvasRenderingContext2D,
  coach: LiveIntercityCoach,
  lighting: DayNightLighting,
  nowSec: number
): void {
  const isFlix = coach.operator === 'FLIXBUS';
  const length = 178;
  const width = 48;

  ctx.save();
  ctx.translate(coach.x, coach.y);
  ctx.rotate(coach.angle);

  // Headlight beams
  if (lighting.headlightsOn || coach.phase !== 'boarding') {
    const beamGrad = ctx.createLinearGradient(length / 2, 0, length / 2 + 145, 0);
    beamGrad.addColorStop(0, 'rgba(254, 249, 195, 0.45)');
    beamGrad.addColorStop(1, 'rgba(254, 249, 195, 0)');
    ctx.fillStyle = beamGrad;
    ctx.beginPath();
    ctx.moveTo(length / 2 - 2, -width / 2 + 6);
    ctx.lineTo(length / 2 + 145, -width - 16);
    ctx.lineTo(length / 2 + 145, width + 16);
    ctx.lineTo(length / 2 - 2, width / 2 - 6);
    ctx.closePath();
    ctx.fill();
  }

  // Ground shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
  drawRoundedRect(ctx, -length / 2 + 4, -width / 2 + 5, length, width, 10);
  ctx.fill();

  // Coach Body (FlixBus iconic lime green or PKS classic blue/white)
  ctx.fillStyle = isFlix ? '#73d700' : '#f8fafc';
  drawRoundedRect(ctx, -length / 2, -width / 2, length, width, 10);
  ctx.fill();
  ctx.strokeStyle = isFlix ? '#365314' : '#1e3a8a';
  ctx.lineWidth = 2.2;
  ctx.stroke();

  // Side accent stripes
  ctx.fillStyle = isFlix ? '#f97316' : '#1d4ed8';
  ctx.fillRect(-length / 2 + 8, -width / 2 + 1, length - 20, 6);
  ctx.fillRect(-length / 2 + 8, width / 2 - 7, length - 20, 6);

  // Panoramic windshield
  ctx.fillStyle = '#0f172a';
  drawRoundedRect(ctx, length / 2 - 19, -width / 2 + 5, 16, width - 10, 4);
  ctx.fill();
  ctx.fillStyle = 'rgba(148, 163, 184, 0.35)';
  ctx.fillRect(length / 2 - 16, -width / 2 + 7, 5, width - 14);

  // Rear window
  ctx.fillStyle = '#1e293b';
  drawRoundedRect(ctx, -length / 2 + 2, -width / 2 + 6, 8, width - 12, 3);
  ctx.fill();

  // Roof deck & AC pods
  ctx.fillStyle = isFlix ? '#84cc16' : '#e0f2fe';
  drawRoundedRect(ctx, -length / 2 + 16, -width / 2 + 8, length - 38, width - 16, 6);
  ctx.fill();

  ctx.fillStyle = '#cbd5e1';
  drawRoundedRect(ctx, -50, -11, 24, 22, 4);
  ctx.fill();
  drawRoundedRect(ctx, 24, -11, 22, 22, 4);
  ctx.fill();

  // Roof branding text
  ctx.fillStyle = isFlix ? '#0f172a' : '#1e3a8a';
  ctx.font = '900 12px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(isFlix ? 'FLIXBUS' : 'PKS PL', -4, 0);

  // Blinkers (hazard while boarding, right when pulling into bay)
  const blinkOn = Math.floor(nowSec * 3.8) % 2 === 0;
  if (blinkOn && coach.blinkerSide) {
    ctx.fillStyle = '#f59e0b';
    if (coach.blinkerSide === 'right' || coach.blinkerSide === 'hazard') {
      ctx.fillRect(length / 2 - 4, width / 2 - 5, 5, 5);
      ctx.fillRect(-length / 2, width / 2 - 5, 5, 5);
    }
    if (coach.blinkerSide === 'left' || coach.blinkerSide === 'hazard') {
      ctx.fillRect(length / 2 - 4, -width / 2, 5, 5);
      ctx.fillRect(-length / 2, -width / 2, 5, 5);
    }
  }

  // Headlights & brake lights
  ctx.fillStyle = '#fef9c3';
  ctx.fillRect(length / 2 - 2, -width / 2 + 6, 3, 7);
  ctx.fillRect(length / 2 - 2, width / 2 - 13, 3, 7);
  ctx.fillStyle = coach.phase === 'boarding' ? '#ef4444' : '#991b1b';
  ctx.fillRect(-length / 2 - 1, -width / 2 + 6, 3, 8);
  ctx.fillRect(-length / 2 - 1, width / 2 - 14, 3, 8);

  // Floating coach badge
  ctx.rotate(-coach.angle);
  const tag = `${isFlix ? '🟢' : '🚌'} ${coach.lineCode} → ${coach.destinationLabel}`;
  ctx.font = '800 10px "Plus Jakarta Sans", sans-serif';
  const tw = ctx.measureText(tag).width + 14;
  ctx.fillStyle = isFlix ? 'rgba(20, 46, 10, 0.94)' : 'rgba(15, 23, 42, 0.92)';
  drawRoundedRect(ctx, -tw / 2, -46, tw, 18, 5);
  ctx.fill();
  ctx.strokeStyle = isFlix ? '#73d700' : '#38bdf8';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.fillStyle = isFlix ? '#d9f99d' : '#f8fafc';
  ctx.fillText(tag, 0, -37);
  ctx.restore();
}

function drawTopDownCityBus(
  ctx: CanvasRenderingContext2D,
  bus: LiveCityBus,
  isPlayerInside: boolean,
  lighting: DayNightLighting,
  nowSec: number
): void {
  const length = 142;
  const width = 44;

  ctx.save();
  ctx.translate(bus.x, bus.y);
  ctx.rotate(bus.angle);

  // Night headlight cones
  if (lighting.headlightsOn || isPlayerInside) {
    const beamGrad = ctx.createLinearGradient(length / 2, 0, length / 2 + 125, 0);
    beamGrad.addColorStop(0, 'rgba(254, 249, 195, 0.42)');
    beamGrad.addColorStop(1, 'rgba(254, 249, 195, 0)');
    ctx.fillStyle = beamGrad;
    ctx.beginPath();
    ctx.moveTo(length / 2 - 2, -width / 2 + 6);
    ctx.lineTo(length / 2 + 125, -width - 14);
    ctx.lineTo(length / 2 + 125, width + 14);
    ctx.lineTo(length / 2 - 2, width / 2 - 6);
    ctx.closePath();
    ctx.fill();
  }

  // Player-inside glow highlight
  if (isPlayerInside) {
    ctx.strokeStyle = `rgba(56, 189, 248, ${0.65 + Math.sin(nowSec * 5) * 0.25})`;
    ctx.lineWidth = 3.5;
    drawRoundedRect(ctx, -length / 2 - 5, -width / 2 - 5, length + 10, width + 10, 12);
    ctx.stroke();
  }

  // Ground shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
  drawRoundedRect(ctx, -length / 2 + 3, -width / 2 + 4, length, width, 9);
  ctx.fill();

  // Main bus chassis (classic Polish yellow MZK bus)
  ctx.fillStyle = bus.paintHex;
  drawRoundedRect(ctx, -length / 2, -width / 2, length, width, 9);
  ctx.fill();
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Side accent stripes (red/blue MZK livery)
  ctx.fillStyle = bus.stripeHex;
  ctx.fillRect(-length / 2 + 6, -width / 2 + 1, length - 14, 5);
  ctx.fillRect(-length / 2 + 6, width / 2 - 6, length - 14, 5);

  // Front panoramic windshield
  ctx.fillStyle = '#0f172a';
  drawRoundedRect(ctx, length / 2 - 16, -width / 2 + 5, 13, width - 10, 4);
  ctx.fill();
  ctx.fillStyle = 'rgba(148, 163, 184, 0.35)';
  ctx.fillRect(length / 2 - 14, -width / 2 + 7, 4, width - 14);

  // Rear window
  ctx.fillStyle = '#1e293b';
  drawRoundedRect(ctx, -length / 2 + 2, -width / 2 + 6, 7, width - 12, 3);
  ctx.fill();

  // Roof center panel + 2 AC units
  ctx.fillStyle = '#fef08a';
  drawRoundedRect(ctx, -length / 2 + 14, -width / 2 + 7, length - 34, width - 14, 5);
  ctx.fill();

  ctx.fillStyle = '#cbd5e1';
  drawRoundedRect(ctx, -38, -11, 24, 22, 4);
  ctx.fill();
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.fillStyle = '#cbd5e1';
  drawRoundedRect(ctx, 14, -10, 20, 20, 4);
  ctx.fill();
  ctx.stroke();

  // Roof line number "105"
  ctx.save();
  ctx.fillStyle = '#0f172a';
  ctx.font = '900 13px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(bus.lineNumber, -1, 0);
  ctx.restore();

  // Headlights & brake lights
  ctx.fillStyle = '#fef9c3';
  ctx.fillRect(length / 2 - 2, -width / 2 + 5, 3, 7);
  ctx.fillRect(length / 2 - 2, width / 2 - 12, 3, 7);

  ctx.fillStyle = bus.doorsOpen ? '#ef4444' : '#991b1b';
  ctx.fillRect(-length / 2 - 1, -width / 2 + 5, 3, 8);
  ctx.fillRect(-length / 2 - 1, width / 2 - 13, 3, 8);

  // Open doors emerald strip when stopped at a bus stop
  if (bus.doorsOpen) {
    ctx.fillStyle = '#34d399';
    ctx.fillRect(18, width / 2 - 2, 16, 4);
    ctx.fillRect(-26, width / 2 - 2, 16, 4);
  }

  ctx.restore();

  // Floating bus route label above the bus
  ctx.save();
  ctx.translate(bus.x, bus.y - 36);
  ctx.fillStyle = isPlayerInside ? 'rgba(2, 132, 199, 0.95)' : 'rgba(15, 23, 42, 0.9)';
  drawRoundedRect(ctx, -64, -10, 128, 19, 6);
  ctx.fill();
  ctx.strokeStyle = bus.doorsOpen ? '#34d399' : '#facc15';
  ctx.lineWidth = 1.3;
  ctx.stroke();
  ctx.fillStyle = '#f8fafc';
  ctx.font = '800 9.5px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(
    bus.doorsOpen ? `🚌 105 · DRZWI OTWARTE` : `🚌 105 → ${bus.nextStopName}`,
    0,
    2.5
  );
  ctx.restore();
}

function drawRailwayNetworkLayer(
  ctx: CanvasRenderingContext2D,
  lighting: DayNightLighting,
  nowSec: number,
  visMinX: number,
  visMaxX: number,
  visMinY: number,
  visMaxY: number,
  liveTrains: LiveTrainSnapshot[],
  currentTimeMinutes: number,
  activeInteriorBuildingId: string | null
): void {
  const pts = RAILWAY_LOOP_WAYPOINTS;
  const n = pts.length;
  const pad = 160;

  ctx.save();

  // 1. Track segments (viewport-culled per segment for 60 FPS across 45x45 km)
  for (let i = 0; i < n; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % n];
    const segMinX = Math.min(a.x, b.x) - pad;
    const segMaxX = Math.max(a.x, b.x) + pad;
    const segMinY = Math.min(a.y, b.y) - pad;
    const segMaxY = Math.max(a.y, b.y) + pad;
    if (segMaxX < visMinX || segMinX > visMaxX || segMaxY < visMinY || segMinY > visMaxY) {
      continue;
    }

    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.hypot(dx, dy);
    if (len < 1) continue;
    const ux = dx / len;
    const uy = dy / len;
    // Perpendicular unit vector
    const px = -uy;
    const py = ux;

    // Clip parameter t in [0, 1] to visible bounding box
    let tMin = 0;
    let tMax = 1;
    if (Math.abs(dx) > 0.001) {
      const tx1 = (visMinX - pad - a.x) / dx;
      const tx2 = (visMaxX + pad - a.x) / dx;
      tMin = Math.max(tMin, Math.min(tx1, tx2));
      tMax = Math.min(tMax, Math.max(tx1, tx2));
    }
    if (Math.abs(dy) > 0.001) {
      const ty1 = (visMinY - pad - a.y) / dy;
      const ty2 = (visMaxY + pad - a.y) / dy;
      tMin = Math.max(tMin, Math.min(ty1, ty2));
      tMax = Math.min(tMax, Math.max(ty1, ty2));
    }
    if (tMin >= tMax) continue;

    const sx1 = a.x + dx * tMin;
    const sy1 = a.y + dy * tMin;
    const sx2 = a.x + dx * tMax;
    const sy2 = a.y + dy * tMax;

    // Gravel ballast embankment
    ctx.strokeStyle = '#57534e';
    ctx.lineWidth = 48;
    ctx.lineCap = 'butt';
    ctx.beginPath();
    ctx.moveTo(sx1, sy1);
    ctx.lineTo(sx2, sy2);
    ctx.stroke();

    ctx.strokeStyle = '#78716c';
    ctx.lineWidth = 38;
    ctx.beginPath();
    ctx.moveTo(sx1, sy1);
    ctx.lineTo(sx2, sy2);
    ctx.stroke();

    // Wooden / concrete sleepers spaced every 22px within visible range only
    const startDist = Math.floor((tMin * len) / 22) * 22;
    const endDist = Math.min(len, tMax * len + 22);
    ctx.strokeStyle = '#44403c';
    ctx.lineWidth = 5;
    ctx.beginPath();
    for (let d = Math.max(0, startDist); d <= endDist; d += 22) {
      const cx = a.x + ux * d;
      const cy = a.y + uy * d;
      ctx.moveTo(cx - px * 15, cy - py * 15);
      ctx.lineTo(cx + px * 15, cy + py * 15);
    }
    ctx.stroke();

    // Twin steel rails (outer dark edge + inner metallic sheen)
    const railOffset = 10.5;
    for (const side of [-1, 1]) {
      const ox = px * railOffset * side;
      const oy = py * railOffset * side;
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 4.2;
      ctx.beginPath();
      ctx.moveTo(sx1 + ox, sy1 + oy);
      ctx.lineTo(sx2 + ox, sy2 + oy);
      ctx.stroke();

      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(sx1 + ox, sy1 + oy);
      ctx.lineTo(sx2 + ox, sy2 + oy);
      ctx.stroke();
    }

    // Overhead electric catenary masts every 280px
    const mastStart = Math.floor((tMin * len) / 280) * 280;
    for (let d = Math.max(80, mastStart); d <= endDist; d += 280) {
      const mx = a.x + ux * d + px * 25;
      const my = a.y + uy * d + py * 25;
      ctx.fillStyle = '#334155';
      ctx.fillRect(mx - 3, my - 3, 6, 6);
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.55)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(mx, my);
      ctx.lineTo(mx - px * 28, my - py * 28);
      ctx.stroke();
    }
  }

  // 2. Steel Railway Bridges across Górska River (y=4160..4400) & Wisła River (y=20480..20940)
  const railBridgeSpots = [
    { x: 6360, y: 20440, w: 66, h: 540 },
    { x: 40900, y: 20440, w: 66, h: 540 },
  ];
  for (const br of railBridgeSpots) {
    if (br.x + 80 < visMinX || br.x - 80 > visMaxX || br.y + br.h < visMinY || br.y > visMaxY) continue;
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 6;
    ctx.strokeRect(br.x - br.w / 2, br.y, br.w, br.h);
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 2;
    for (let gy = br.y; gy < br.y + br.h; gy += 45) {
      ctx.beginPath();
      ctx.moveTo(br.x - br.w / 2, gy);
      ctx.lineTo(br.x + br.w / 2, gy);
      ctx.stroke();
    }
  }

  // 3. Level Crossings (Przejazdy kolejowe z rogatkami i sygnalizacją)
  const flashPhase = Math.floor(nowSec * 3.2) % 2 === 0;
  for (const cr of RAILWAY_LEVEL_CROSSINGS) {
    if (cr.x + 140 < visMinX || cr.x - 140 > visMaxX || cr.y + 140 < visMinY || cr.y - 140 > visMaxY) {
      continue;
    }
    const approaching = isTrainApproachingCrossing(cr, liveTrains, 1250);

    ctx.save();
    ctx.translate(cr.x, cr.y);

    // Concrete level crossing deck
    ctx.fillStyle = '#475569';
    if (cr.trackAxis === 'ew') {
      ctx.fillRect(-52, -26, 104, 52);
    } else {
      ctx.fillRect(-26, -52, 52, 104);
    }

    // Two gate posts + animated red/white barrier arms
    const postOffsets =
      cr.trackAxis === 'ew'
        ? [
            { px: -48, py: -34, armDx: 44, armDy: 0 },
            { px: 48, py: 34, armDx: -44, armDy: 0 },
          ]
        : [
            { px: -34, py: -48, armDx: 0, armDy: 44 },
            { px: 34, py: 48, armDx: 0, armDy: -44 },
          ];

    for (const po of postOffsets) {
      // Warning post base
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.arc(po.px, po.py, 7, 0, Math.PI * 2);
      ctx.fill();

      // Barrier arm: closed across lane when train approaches, swung back when clear
      const armLenX = approaching ? po.armDx * 1.15 : po.armDx * 0.25;
      const armLenY = approaching ? po.armDy * 1.15 : po.armDy * 0.25;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.moveTo(po.px, po.py);
      ctx.lineTo(po.px + armLenX, po.py + armLenY);
      ctx.stroke();

      ctx.strokeStyle = '#dc2626';
      ctx.lineWidth = 4.5;
      ctx.setLineDash([7, 7]);
      ctx.beginPath();
      ctx.moveTo(po.px, po.py);
      ctx.lineTo(po.px + armLenX, po.py + armLenY);
      ctx.stroke();
      ctx.setLineDash([]);

      // Flashing red warning light when train approaching
      if (approaching) {
        ctx.fillStyle = flashPhase ? '#ef4444' : '#7f1d1d';
        ctx.beginPath();
        ctx.arc(po.px - 4, po.py - 8, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = !flashPhase ? '#ef4444' : '#7f1d1d';
        ctx.beginPath();
        ctx.arc(po.px + 4, po.py - 8, 4.5, 0, Math.PI * 2);
        ctx.fill();

        if (lighting.headlightsOn || flashPhase) {
          ctx.fillStyle = 'rgba(239, 68, 68, 0.28)';
          ctx.beginPath();
          ctx.arc(po.px, po.py - 8, 16, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    ctx.restore();
  }

  // 4. All 8 PKP Railway Stations (Access roads, concrete platforms, live arrival boards & station buildings)
  for (const st of RAILWAY_STATIONS) {
    const ar = st.accessRoadRect;
    const pr = st.platformRect;
    const br = st.buildingRect;
    const minX = Math.min(ar.x, pr.x, br.x) - 100;
    const maxX = Math.max(ar.x + ar.w, pr.x + pr.w, br.x + br.w) + 100;
    const minY = Math.min(ar.y, pr.y, br.y) - 100;
    const maxY = Math.max(ar.y + ar.h, pr.y + pr.h, br.y + br.h) + 100;
    if (maxX < visMinX || minX > visMaxX || maxY < visMinY || minY > visMaxY) continue;

    // 4a. Paved access road & station drop-off plaza
    ctx.fillStyle = '#475569';
    ctx.fillRect(ar.x, ar.y, ar.w, ar.h);
    ctx.strokeStyle = 'rgba(241, 245, 249, 0.5)';
    ctx.lineWidth = 2;
    ctx.strokeRect(ar.x + 3, ar.y + 3, ar.w - 6, ar.h - 6);

    // Parking bay "P" near station forecourt
    ctx.fillStyle = 'rgba(30, 58, 138, 0.85)';
    drawRoundedRect(ctx, st.carParkSpot.x - 14, st.carParkSpot.y - 14, 28, 28, 4);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 13px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('P', st.carParkSpot.x, st.carParkSpot.y + 1);
    ctx.textBaseline = 'alphabetic';

    // 4b. Passenger Concrete Platform (Peron 1)
    ctx.fillStyle = '#cbd5e1';
    drawRoundedRect(ctx, pr.x, pr.y, pr.w, pr.h, 5);
    ctx.fill();
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Paving joint lines on platform
    ctx.strokeStyle = 'rgba(100, 116, 139, 0.35)';
    ctx.lineWidth = 1;
    if (pr.w >= pr.h) {
      for (let px = pr.x + 28; px < pr.x + pr.w; px += 28) {
        ctx.beginPath();
        ctx.moveTo(px, pr.y + 4);
        ctx.lineTo(px, pr.y + pr.h - 4);
        ctx.stroke();
      }
      // Yellow tactile safety strip on the edge closest to the railway track
      const trackBelow = st.trackStopPoint.y > pr.y + pr.h / 2;
      ctx.fillStyle = '#facc15';
      ctx.fillRect(pr.x + 6, trackBelow ? pr.y + pr.h - 8 : pr.y + 4, pr.w - 12, 4);
    } else {
      for (let py = pr.y + 28; py < pr.y + pr.h; py += 28) {
        ctx.beginPath();
        ctx.moveTo(pr.x + 4, py);
        ctx.lineTo(pr.x + pr.w - 4, py);
        ctx.stroke();
      }
      const trackRight = st.trackStopPoint.x > pr.x + pr.w / 2;
      ctx.fillStyle = '#facc15';
      ctx.fillRect(trackRight ? pr.x + pr.w - 8 : pr.x + 4, pr.y + 6, 4, pr.h - 12);
    }

    // Platform waiting shelter canopy
    const shelterW = pr.w >= pr.h ? Math.min(180, pr.w * 0.35) : pr.w - 16;
    const shelterH = pr.w >= pr.h ? pr.h - 16 : Math.min(180, pr.h * 0.35);
    const shelterX = pr.x + (pr.w - shelterW) / 2;
    const shelterY = pr.y + (pr.h - shelterH) / 2;
    ctx.fillStyle = 'rgba(14, 116, 144, 0.24)';
    drawRoundedRect(ctx, shelterX, shelterY, shelterW, shelterH, 4);
    ctx.fill();
    ctx.strokeStyle = '#0284c7';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // 4c. Station Building Exterior (skipped when player is inside so drawEnterableBuildingInterior shows open hall)
    if (activeInteriorBuildingId !== st.id) {
      // Drop shadow
      ctx.fillStyle = 'rgba(15, 23, 42, 0.35)';
      drawRoundedRect(ctx, br.x + 6, br.y + 8, br.w, br.h, 8);
      ctx.fill();

      // Main classic PKP station masonry & blue/slate pitched roof
      ctx.fillStyle = '#1e3a8a';
      drawRoundedRect(ctx, br.x, br.y, br.w, br.h, 8);
      ctx.fill();
      ctx.strokeStyle = '#93c5fd';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      // Inner lighter roof ridge panel
      ctx.fillStyle = '#1d4ed8';
      drawRoundedRect(ctx, br.x + 12, br.y + 12, br.w - 24, br.h - 24, 5);
      ctx.fill();

      // Roof skylight glass strip
      ctx.fillStyle = lighting.headlightsOn ? 'rgba(253, 224, 71, 0.45)' : 'rgba(186, 230, 253, 0.42)';
      drawRoundedRect(ctx, br.x + 28, br.y + 24, br.w - 56, 22, 4);
      ctx.fill();

      // Station clock emblem in center of roof
      const clockCx = br.x + br.w / 2;
      const clockCy = br.y + br.h / 2 + 6;
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.arc(clockCx, clockCy, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2;
      ctx.stroke();
      const hourAngle = ((currentTimeMinutes % 720) / 720) * Math.PI * 2 - Math.PI / 2;
      const minAngle = ((currentTimeMinutes % 60) / 60) * Math.PI * 2 - Math.PI / 2;
      ctx.beginPath();
      ctx.moveTo(clockCx, clockCy);
      ctx.lineTo(clockCx + Math.cos(hourAngle) * 7, clockCy + Math.sin(hourAngle) * 7);
      ctx.moveTo(clockCx, clockCy);
      ctx.lineTo(clockCx + Math.cos(minAngle) * 10, clockCy + Math.sin(minAngle) * 10);
      ctx.stroke();

      // Glowing blue PKP Station Signboard
      ctx.fillStyle = '#0c1f3f';
      drawRoundedRect(ctx, br.x + 10, br.y + br.h - 36, br.w - 20, 26, 5);
      ctx.fill();
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = '#f8fafc';
      ctx.font = '900 10.5px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`🚆 PKP · ${st.city.toUpperCase()}`, br.x + br.w / 2, br.y + br.h - 19);

      // Doorway threshold markers on BOTH street side and platform side
      const doorX = br.x + br.w / 2;
      const streetDoorY = st.doorSide === 'south' ? br.y + br.h : br.y;
      const platDoorY = st.doorSide === 'south' ? br.y : br.y + br.h;
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(doorX - 24, streetDoorY - 4, 48, 8);
      ctx.fillStyle = '#34d399';
      ctx.fillRect(doorX - 30, platDoorY - 4, 60, 8);
    }

    // 4d. Live Electronic Arrival Display on the Platform (shifted to right wing so platform doorway stays clear)
    const upcoming = getStationTimetable(st.id, currentTimeMinutes, 4).find(
      (row) => row.isPassenger
    );
    const boardCx = pr.x + pr.w * 0.77;
    const boardCy = pr.y + pr.h / 2;
    ctx.fillStyle = 'rgba(12, 31, 63, 0.94)';
    drawRoundedRect(ctx, boardCx - 110, boardCy - 18, 220, 36, 6);
    ctx.fill();
    ctx.strokeStyle = upcoming?.status === 'NA PERONIE' ? '#34d399' : '#38bdf8';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#93c5fd';
    ctx.font = '800 8px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(`PERON ${st.platformNumber} · PKP ${st.city.toUpperCase()}`, boardCx, boardCy - 5);

    if (upcoming) {
      ctx.fillStyle = upcoming.status === 'NA PERONIE' ? '#4ade80' : '#facc15';
      ctx.font = '900 9.5px "Plus Jakarta Sans", sans-serif';
      const statusText =
        upcoming.status === 'NA PERONIE'
          ? `NA PERONIE · ${upcoming.trainNumber} (ODJ. ${upcoming.departureTimeStr})`
          : `${upcoming.trainNumber} · ${upcoming.arrivalTimeStr} (ZA ${upcoming.etaMinutes} MIN)`;
      ctx.fillText(statusText, boardCx, boardCy + 10);
    }
  }

  ctx.restore();
}

function drawLiveTrainsLayer(
  ctx: CanvasRenderingContext2D,
  liveTrains: LiveTrainSnapshot[],
  lighting: DayNightLighting,
  nowSec: number,
  visMinX: number,
  visMaxX: number,
  visMinY: number,
  visMaxY: number
): void {
  const trainPad = 760;

  for (const train of liveTrains) {
    if (
      train.x + trainPad < visMinX ||
      train.x - trainPad > visMaxX ||
      train.y + trainPad < visMinY ||
      train.y - trainPad > visMaxY
    ) {
      continue;
    }

    // Draw connecting gangway couplers between cars
    ctx.save();
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 14;
    for (let i = 0; i < train.cars.length - 1; i++) {
      const c1 = train.cars[i];
      const c2 = train.cars[i + 1];
      ctx.beginPath();
      ctx.moveTo(c1.x, c1.y);
      ctx.lineTo(c2.x, c2.y);
      ctx.stroke();
    }
    ctx.restore();

    // Draw each coupled car from rear to front so the locomotive/nose renders crisply on top
    for (let i = train.cars.length - 1; i >= 0; i--) {
      const car = train.cars[i];
      const halfL = car.length / 2;
      const halfW = car.width / 2;

      ctx.save();
      ctx.translate(car.x, car.y);
      ctx.rotate(car.angle);

      // Soft ground shadow
      ctx.fillStyle = 'rgba(0, 0, 0, 0.36)';
      drawRoundedRect(ctx, -halfL + 4, -halfW + 5, car.length, car.width, 7);
      ctx.fill();

      // Car body color by train livery & car role
      let bodyColor = train.spec.primaryHex;
      let stripeColor = train.spec.accentHex;
      if (car.wagonKind === 'dining') {
        bodyColor = '#991b1b';
        stripeColor = '#fbbf24';
      } else if (car.wagonKind === 'coal') {
        bodyColor = '#3f3f46';
        stripeColor = '#18181b';
      } else if (car.wagonKind === 'container') {
        bodyColor = i % 2 === 0 ? '#0369a1' : '#b91c1c';
        stripeColor = '#e2e8f0';
      } else if (car.wagonKind === 'tank') {
        bodyColor = '#cbd5e1';
        stripeColor = '#0284c7';
      } else if (train.spec.style === 'intercity_tlk' && !car.isLead) {
        bodyColor = train.spec.secondaryHex;
        stripeColor = train.spec.primaryHex;
      }

      // Main chassis (sleek tapered nose for Pendolino lead/tail)
      if (train.spec.style === 'pendolino' && (car.isLead || car.isTail)) {
        ctx.fillStyle = bodyColor;
        ctx.beginPath();
        if (car.isLead) {
          ctx.moveTo(-halfL, -halfW);
          ctx.lineTo(halfL - 16, -halfW);
          ctx.quadraticCurveTo(halfL + 4, -halfW + 4, halfL + 6, 0);
          ctx.quadraticCurveTo(halfL + 4, halfW - 4, halfL - 16, halfW);
          ctx.lineTo(-halfL, halfW);
        } else {
          ctx.moveTo(halfL, -halfW);
          ctx.lineTo(-halfL + 16, -halfW);
          ctx.quadraticCurveTo(-halfL - 4, -halfW + 4, -halfL - 6, 0);
          ctx.quadraticCurveTo(-halfL - 4, halfW - 4, -halfL + 16, halfW);
          ctx.lineTo(halfL, halfW);
        }
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#1e293b';
        ctx.lineWidth = 1.8;
        ctx.stroke();
      } else {
        ctx.fillStyle = bodyColor;
        drawRoundedRect(ctx, -halfL, -halfW, car.length, car.width, car.wagonKind === 'tank' ? 12 : 5);
        ctx.fill();
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 1.8;
        ctx.stroke();
      }

      // Roof livery & details
      if (car.wagonKind === 'coal') {
        // Dark coal mound inside open gondola hopper
        ctx.fillStyle = '#18181b';
        drawRoundedRect(ctx, -halfL + 6, -halfW + 5, car.length - 12, car.width - 10, 3);
        ctx.fill();
        ctx.fillStyle = '#27272a';
        for (let cx = -halfL + 16; cx < halfL - 12; cx += 20) {
          ctx.beginPath();
          ctx.ellipse(cx, 0, 8, halfW - 7, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (car.wagonKind === 'container') {
        // Corrugated intermodal shipping container ribs
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
        ctx.lineWidth = 2;
        for (let rx = -halfL + 10; rx < halfL - 8; rx += 10) {
          ctx.beginPath();
          ctx.moveTo(rx, -halfW + 4);
          ctx.lineTo(rx, halfW - 4);
          ctx.stroke();
        }
      } else if (car.wagonKind === 'tank') {
        // Cylindrical tank highlight + hatches
        ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
        ctx.fillRect(-halfL + 10, -4, car.length - 20, 4);
        ctx.fillStyle = '#475569';
        ctx.beginPath();
        ctx.arc(0, 0, 5.5, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Passenger / Locomotive roof stripes
        ctx.fillStyle = stripeColor;
        ctx.fillRect(-halfL + 6, -halfW + 2.5, car.length - 12, 3.2);
        ctx.fillRect(-halfL + 6, halfW - 5.7, car.length - 12, 3.2);

        // Roof AC units
        ctx.fillStyle = 'rgba(15, 23, 42, 0.25)';
        drawRoundedRect(ctx, -20, -7, 18, 14, 3);
        ctx.fill();
        drawRoundedRect(ctx, 8, -7, 18, 14, 3);
        ctx.fill();

        // Dark tinted side window strip hints
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(-halfL + 12, -halfW + 0.5, car.length - 24, 2);
        ctx.fillRect(-halfL + 12, halfW - 2.5, car.length - 24, 2);
      }

      // Pantograph on lead locomotive / power car
      if (car.isLead) {
        ctx.strokeStyle = '#e2e8f0';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(-14, -7);
        ctx.lineTo(-4, 0);
        ctx.lineTo(-14, 7);
        ctx.moveTo(-4, -9);
        ctx.lineTo(-4, 9);
        ctx.stroke();

        // Front cab windshield
        ctx.fillStyle = '#0f172a';
        drawRoundedRect(ctx, halfL - 17, -halfW + 5, 9, car.width - 10, 3);
        ctx.fill();

        // Bright triple PKP locomotive headlights
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.arc(halfL - 2, -halfW + 6, 3.2, 0, Math.PI * 2);
        ctx.arc(halfL - 2, halfW - 6, 3.2, 0, Math.PI * 2);
        ctx.arc(halfL - 1, 0, 2.5, 0, Math.PI * 2);
        ctx.fill();

        if (lighting.headlightsOn) {
          const beam = ctx.createLinearGradient(halfL, 0, halfL + 180, 0);
          beam.addColorStop(0, 'rgba(254, 249, 195, 0.48)');
          beam.addColorStop(1, 'rgba(254, 249, 195, 0)');
          ctx.fillStyle = beam;
          ctx.beginPath();
          ctx.moveTo(halfL, -halfW + 4);
          ctx.lineTo(halfL + 180, -48);
          ctx.lineTo(halfL + 180, 48);
          ctx.lineTo(halfL, halfW - 4);
          ctx.closePath();
          ctx.fill();
        }
      }

      // Red tail lights on the rear car
      if (car.isTail) {
        ctx.fillStyle = '#ef4444';
        ctx.beginPath();
        ctx.arc(-halfL + 2, -halfW + 6, 3, 0, Math.PI * 2);
        ctx.arc(-halfL + 2, halfW - 6, 3, 0, Math.PI * 2);
        ctx.fill();
      }

      // Glowing emerald door open strips when stopped at a railway station platform
      if (train.doorsOpen && train.spec.isPassenger && !car.isLead) {
        const pulse = 0.65 + Math.sin(nowSec * 6) * 0.3;
        ctx.fillStyle = `rgba(52, 211, 153, ${pulse})`;
        ctx.fillRect(-halfL + 10, -halfW - 2, 14, 3.5);
        ctx.fillRect(halfL - 24, -halfW - 2, 14, 3.5);
        ctx.fillRect(-halfL + 10, halfW - 1.5, 14, 3.5);
        ctx.fillRect(halfL - 24, halfW - 1.5, 14, 3.5);
      }

      ctx.restore();
    }

    // Floating crisp train header badge above lead car
    ctx.save();
    ctx.translate(train.x, train.y - 40);
    const label =
      train.status === 'at_station'
        ? `🚆 ${train.spec.number} · NA PERONIE (${train.currentStation?.city ?? ''})`
        : `🚆 ${train.spec.number} · ${train.speedKmh} km/h → ${train.nextStation.city}`;
    ctx.font = '800 10px "Plus Jakarta Sans", sans-serif';
    const badgeW = Math.min(280, Math.max(160, ctx.measureText(label).width + 20));
    ctx.fillStyle =
      train.status === 'at_station'
        ? 'rgba(6, 78, 59, 0.94)'
        : !train.spec.isPassenger
          ? 'rgba(30, 41, 59, 0.92)'
          : 'rgba(12, 31, 63, 0.94)';
    drawRoundedRect(ctx, -badgeW / 2, -11, badgeW, 21, 6);
    ctx.fill();
    ctx.strokeStyle = train.status === 'at_station' ? '#34d399' : train.spec.accentHex;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = '#f8fafc';
    ctx.textAlign = 'center';
    ctx.fillText(label, 0, 3);
    ctx.restore();
  }
}

export function renderLiveWorldCanvas(args: RenderLiveWorldArgs): void {
  const {
    ctx,
    cw,
    chH,
    dpr,
    scale,
    camX,
    camY,
    nowSec,
    nowMs,
    lighting,
    propertyId,
    player,
    parkedCars,
    nearbyBreakInCarId,
    nearbyDealershipId,
    trafficCars,
    policePatrol,
    uber,
    playerVehicle,
    parentsVehicle = null,
    parentsVehicleTopDownImg = null,
    parentsVehicleTopDownRotationDeg = 0,
    activeDestination,
    nearHomeFridge = false,
    nearHomeBed = false,
    nearHomeWc = false,
    nearBuildingWc = false,
    tableCash = 0,
    nearHomeTable = false,
    parkedBikes = [],
    nearbyParkedBikeId = null,
    cyclists = [],
    nearbyCyclistId = null,
    homeSearchWarrantActive = false,
    cyganPresent = false,
    nearCyganAlley = false,
    mapAtms = [],
    nearbyAtmKioskId = null,
    pedestrians = [],
    nearbyPedestrianId = null,
    crosswalkPushButtons = {},
    nearbyFriendSpotId = null,
    activeDriveWaypoints = [],
    showMapDestinationBadges = true,
    activeHidingAlleyId = null,
    nearbyResidentialBuildingId = null,
    cityBuses = [],
    nearbyBusStopId = null,
    playerBusId = null,
    nearbyIntercityStopId = null,
    orderedFlixBusStopId = null,
    liveIntercityCoach = null,
    activeInteriorBuilding = null,
    nearbyDoorwayBuildingId = null,
    isInsideHome = false,
    enteredHomeLayout = null,
    activeHomeKey = PARENTS_HOME_ID,
    accessibleHomeBuildingIds,
    nearbyHomeDoorwayId = null,
    isCasinoVipNight = false,
    businessState,
    nearbyBusinessPlotId = null,
    customPropertiesState,
    nearbyCustomPlotId = null,
    nearbyTrafficCarId = null,
    carjackingScene = null,
    forcedRideCarId = null,
    forcedRideSeatId = 'front_right',
    forcedRideStyleLabel = null,
    passengerTrafficCar = null,
    playerArmedForCarjack = false,
    weather,
    dziuplaStoredCount = 0,
    nearDziuplaZone = false,
    showDziuplaBeacon = false,
    cannabisVisual,
    amphetamineIntensity = 0,
    inpostParcels = [],
    uberDriverRide = null,
    mordVisual,
    liveTrains = [],
    currentTimeMinutes = 480,
    smoothTimeMinutes,
    policeUnits = [],
    worldParticles = [],
    carMeetPhase = 'daytime',
    streetRaceVisual = null,
    raceTrackVisual = null,
    datingHomeGuest = null,
    datingHomeChildren = [],
    datingWalkChildren = [],
    datingCompanionLink = null,
    companyLiveTrucks = [],
    usedCarMarket,
    nearbyLotVehicleId = null,
    nearbyAutoLotId = null,
    accidentSceneVisual = null,
    aheadRoadHazards = null,
    forestDarken01 = 0,
  } = args;

  const railVisHalfW = (cw / Math.max(0.12, scale)) * 0.65 + 420;
  const railVisHalfH = (chH / Math.max(0.12, scale)) * 0.65 + 420;
  const railVisMinX = camX - railVisHalfW;
  const railVisMaxX = camX + railVisHalfW;
  const railVisMinY = camY - railVisHalfH;
  const railVisMaxY = camY + railVisHalfH;

  const accessibleHomeSet: Set<string> =
    accessibleHomeBuildingIds instanceof Set
      ? accessibleHomeBuildingIds
      : Array.isArray(accessibleHomeBuildingIds)
        ? new Set(accessibleHomeBuildingIds)
        : new Set([PARENTS_HOME_ID, getHomeLayoutForPropertyId(propertyId).buildingId]);

  const seasonPalette = weather?.palette;
  const cannabisCi = Math.max(0, Math.min(1, cannabisVisual?.intensity ?? 0));
  const amphStim = Math.max(0, Math.min(1, amphetamineIntensity));
  const amphCrash = Math.max(0, Math.min(1, -amphetamineIntensity));

  ctx.save();
  ctx.scale(dpr, dpr);

  // Letterbox / outer terrain backdrop (seamless when camera centers on map edges)
  ctx.fillStyle = seasonPalette?.outerBackdropHex ?? '#1e3221';
  ctx.fillRect(0, 0, cw, chH);

  // Apply camera transform (with gentle cannabis sway tilt + slight overscan to avoid corner gaps)
  ctx.translate(cw / 2, chH / 2);
  if (cannabisVisual && cannabisCi > 0.02) {
    if (Math.abs(cannabisVisual.cameraTiltRad) > 0.0002) {
      ctx.rotate(cannabisVisual.cameraTiltRad);
    }
    const overscan = 1 + cannabisCi * 0.022;
    ctx.scale(scale * overscan, scale * overscan);
  } else {
    ctx.scale(scale, scale);
  }
  ctx.translate(-camX, -camY);

  // ========================
  // 1. EXTERIOR GROUND & LAWN
  // ========================
  // Full-world backdrop across Baltic Sea (North), Germany (West), Poland (Center) & Slovakia (South)
  ctx.fillStyle = '#0c131d';
  ctx.fillRect(WORLD_X_MIN, WORLD_Y_MIN, WORLD_W - WORLD_X_MIN, WORLD_H - WORLD_Y_MIN);
  // Expanded Germany countryside baseplate (x: -12000..8000, y: 0..46000)
  ctx.fillStyle = seasonPalette?.countryGrassHex ? '#355f38' : '#355f38';
  ctx.fillRect(GERMANY_REGION_BOUNDS.x, GERMANY_REGION_BOUNDS.y, GERMANY_REGION_BOUNDS.w, GERMANY_REGION_BOUNDS.h);
  // Expanded Slovakia countryside baseplate (SOUTH of Poland: x: 8000..68000, y: 46000..66000)
  ctx.fillStyle = seasonPalette?.countryGrassHex ? '#396339' : '#396339';
  ctx.fillRect(SLOVAKIA_REGION_BOUNDS.x, SLOVAKIA_REGION_BOUNDS.y, SLOVAKIA_REGION_BOUNDS.w, SLOVAKIA_REGION_BOUNDS.h);
  // Lush open Polish countryside baseplate across Poland (North Baltic to South border)
  ctx.fillStyle = seasonPalette?.countryGrassHex ?? '#42713b';
  ctx.fillRect(
    MAIN_REGION_X_MIN,
    MAIN_REGION_Y_MIN,
    MAIN_REGION_X_MAX - MAIN_REGION_X_MIN,
    MAIN_REGION_Y_MAX - MAIN_REGION_Y_MIN
  );
  // Dashed country border lines on West (NIEMCY) and South (SŁOWACJA)
  ctx.save();
  ctx.strokeStyle = 'rgba(250, 204, 21, 0.65)';
  ctx.lineWidth = 6;
  ctx.setLineDash([40, 28]);
  ctx.beginPath();
  ctx.moveTo(MAIN_REGION_X_MIN, MAIN_REGION_Y_MIN);
  ctx.lineTo(MAIN_REGION_X_MIN, MAIN_REGION_Y_MAX);
  ctx.moveTo(MAIN_REGION_X_MIN, MAIN_REGION_Y_MAX);
  ctx.lineTo(MAIN_REGION_X_MAX, MAIN_REGION_Y_MAX);
  ctx.stroke();
  ctx.restore();

  // Main City urban lawn backdrop
  ctx.fillStyle = seasonPalette?.cityGrassHex ?? '#4c7c44';
  ctx.fillRect(MC_DX, MC_DY, CITY_EAST_EDGE_X - MC_DX, 2240);

  ctx.fillStyle = seasonPalette?.lawnStripeRgba ?? 'rgba(255,255,255,0.035)';
  for (let gx = MC_DX; gx < CITY_EAST_EDGE_X; gx += 48) {
    ctx.fillRect(gx, MC_DY, 24, 316);
    ctx.fillRect(gx, 636 + MC_DY, 24, 332);
    ctx.fillRect(gx, 1244 + MC_DY, 24, 996);
  }

  // Central historic commercial plaza behind dealerships (granite cobblestone)
  fillPolishSurface(
    ctx,
    WEST_RING_RECT.x + WEST_RING_RECT.w + 16,
    636 + MC_DY,
    CITY_EAST_EDGE_X - MC_DX - 126,
    336,
    'cobble_granite',
    railVisMinX,
    railVisMaxX,
    railVisMinY,
    railVisMaxY
  );

  // ========================
  // 2. MULTI-STREET NETWORK + EXPRESSWAYS (S5/S7/S8) + AUTOSTRADA A2/A1 + 45x45 KM REGION
  // ========================
  drawVillageAndCountryside(ctx, lighting, nowSec);
  drawProceduralCountrysideAndCampuses(
    ctx,
    lighting,
    railVisMinX,
    railVisMaxX,
    railVisMinY,
    railVisMaxY
  );
  drawWalkableHighwayForestsGround(
    ctx,
    railVisMinX,
    railVisMaxX,
    railVisMinY,
    railVisMaxY
  );
  drawExpresswaysAndHighway(
    ctx,
    lighting,
    nowSec,
    railVisMinX,
    railVisMaxX,
    railVisMinY,
    railVisMaxY,
    weather?.rainIntensity ?? 0
  );
  drawRailwayNetworkLayer(
    ctx,
    lighting,
    nowSec,
    railVisMinX,
    railVisMaxX,
    railVisMinY,
    railVisMaxY,
    liveTrains,
    currentTimeMinutes,
    activeInteriorBuilding?.id ?? null
  );

  const cityLeftX = WEST_RING_RECT.x;

  // Main City horizontal cut-bands where vertical streets meet avenues
  const mainSouthCutBands: Array<[number, number]> = [
    WEST_RING_RECT,
    CROSS_STREET_1_RECT,
    CROSS_STREET_2_RECT,
    CROSS_STREET_3_RECT,
    EAST_SIDE_STREET_RECT,
  ].map((r) => [r.x, r.x + r.w]);
  const mainMarkingCutBands: Array<[number, number]> = [
    [WEST_RING_RECT.x - 16, WEST_RING_RECT.x + WEST_RING_RECT.w + 16],
    [CROSS_STREET_1_RECT.x - 46, CROSS_STREET_1_RECT.x + CROSS_STREET_1_RECT.w + 46],
    [CROSS_STREET_2_RECT.x - 46, CROSS_STREET_2_RECT.x + CROSS_STREET_2_RECT.w + 46],
    [CROSS_STREET_3_RECT.x - 46, CROSS_STREET_3_RECT.x + CROSS_STREET_3_RECT.w + 46],
    [EAST_SIDE_STREET_RECT.x - 16, EAST_SIDE_STREET_RECT.x + EAST_SIDE_STREET_RECT.w + 16],
  ];

  // North sidewalk — realistic Polish paving sidewalk with curb & grass edge (Image 1)
  drawPolishSidewalkHorizontal(ctx, cityLeftX, 312 + MC_DY, S7_X_LEFT - cityLeftX, 74, 'bottom', railVisMinX, railVisMaxX, railVisMinY, railVisMaxY, true);

  // Street 1: ALEJA SALONÓW — realistic Polish urban asphalt + drainage + wear
  fillPolishSurface(ctx, cityLeftX, STREET_Y_TOP, S7_X_LEFT - cityLeftX, STREET_Y_BOTTOM - STREET_Y_TOP, 'urban_asphalt', railVisMinX, railVisMaxX, railVisMinY, railVisMaxY);
  for (const [sx, ex] of subtractAxisIntervals(cityLeftX, S7_X_LEFT, mainMarkingCutBands)) {
    drawPolishRoadWearOverlay(ctx, sx, STREET_Y_TOP, ex - sx, STREET_Y_BOTTOM - STREET_Y_TOP, true, 'medium', railVisMinX, railVisMaxX, railVisMinY, railVisMaxY);
    drawPolishUrbanDrainage(ctx, sx, STREET_Y_TOP, ex - sx, STREET_Y_BOTTOM - STREET_Y_TOP, true, railVisMinX, railVisMaxX, railVisMinY, railVisMaxY);
  }

  // Shoulder lines (continuous north curb, broken at T-junction south arms)
  ctx.fillStyle = 'rgba(241,245,249,0.72)';
  ctx.fillRect(cityLeftX, STREET_Y_TOP + 5, S7_X_LEFT - cityLeftX, 2.5);
  for (const [sx, ex] of subtractAxisIntervals(cityLeftX, S7_X_LEFT, mainSouthCutBands)) {
    ctx.fillRect(sx, STREET_Y_BOTTOM - 7.5, ex - sx, 2.5);
  }

  // Dashed lane divider (breaks cleanly outside intersections & crosswalks)
  ctx.strokeStyle = 'rgba(248,250,252,0.86)';
  ctx.lineWidth = 3;
  ctx.setLineDash([24, 18]);
  for (const [sx, ex] of subtractAxisIntervals(cityLeftX + 16, S7_X_LEFT, mainMarkingCutBands)) {
    if (ex - sx > 28) {
      ctx.beginPath();
      ctx.moveTo(sx, (STREET_Y_TOP + STREET_Y_BOTTOM) / 2);
      ctx.lineTo(ex, (STREET_Y_TOP + STREET_Y_BOTTOM) / 2);
      ctx.stroke();
    }
  }
  ctx.setLineDash([]);

  // South wide Aleja Salonów sidewalk (broken cleanly at cross streets)
  for (const [sx, ex] of subtractAxisIntervals(cityLeftX, CITY_EAST_EDGE_X, mainSouthCutBands)) {
    drawPolishSidewalkHorizontal(ctx, sx, STREET_Y_BOTTOM, ex - sx, 72, 'top', railVisMinX, railVisMaxX, railVisMinY, railVisMaxY, true);
  }

  // Street 2: BULWAR POŁUDNIOWY / NADMORSKI (y: 1034..1178) + Polish Sidewalks
  const blvdNorthCutBands = mainSouthCutBands;
  const blvdSouthCutBands: Array<[number, number]> = [
    ...mainSouthCutBands,
    [WEST_SIDE_STREET_RECT.x, WEST_SIDE_STREET_RECT.x + WEST_SIDE_STREET_RECT.w],
  ];
  const blvdMarkingCutBands: Array<[number, number]> = [
    ...mainMarkingCutBands,
    [WEST_SIDE_STREET_RECT.x - 16, WEST_SIDE_STREET_RECT.x + WEST_SIDE_STREET_RECT.w + 16],
  ];
  for (const [sx, ex] of subtractAxisIntervals(cityLeftX, CITY_EAST_EDGE_X, blvdNorthCutBands)) {
    drawPolishSidewalkHorizontal(ctx, sx, SOUTH_BLVD_Y_TOP - 64, ex - sx, 64, 'bottom', railVisMinX, railVisMaxX, railVisMinY, railVisMaxY, true);
  }
  for (const [sx, ex] of subtractAxisIntervals(cityLeftX, CITY_EAST_EDGE_X, blvdSouthCutBands)) {
    drawPolishSidewalkHorizontal(ctx, sx, SOUTH_BLVD_Y_BOTTOM, ex - sx, 68, 'top', railVisMinX, railVisMaxX, railVisMinY, railVisMaxY, true);
  }

  fillPolishSurface(ctx, cityLeftX, SOUTH_BLVD_Y_TOP, S7_X_LEFT - cityLeftX, SOUTH_BLVD_Y_BOTTOM - SOUTH_BLVD_Y_TOP, 'urban_asphalt', railVisMinX, railVisMaxX, railVisMinY, railVisMaxY);
  for (const [sx, ex] of subtractAxisIntervals(cityLeftX, S7_X_LEFT, blvdMarkingCutBands)) {
    drawPolishRoadWearOverlay(ctx, sx, SOUTH_BLVD_Y_TOP, ex - sx, SOUTH_BLVD_Y_BOTTOM - SOUTH_BLVD_Y_TOP, true, 'medium', railVisMinX, railVisMaxX, railVisMinY, railVisMaxY);
    drawPolishUrbanDrainage(ctx, sx, SOUTH_BLVD_Y_TOP, ex - sx, SOUTH_BLVD_Y_BOTTOM - SOUTH_BLVD_Y_TOP, true, railVisMinX, railVisMaxX, railVisMinY, railVisMaxY);
  }

  ctx.fillStyle = 'rgba(241,245,249,0.68)';
  for (const [sx, ex] of subtractAxisIntervals(cityLeftX, S7_X_LEFT, blvdNorthCutBands)) {
    ctx.fillRect(sx, SOUTH_BLVD_Y_TOP + 5, ex - sx, 2.5);
  }
  for (const [sx, ex] of subtractAxisIntervals(cityLeftX, S7_X_LEFT, blvdSouthCutBands)) {
    ctx.fillRect(sx, SOUTH_BLVD_Y_BOTTOM - 7.5, ex - sx, 2.5);
  }

  ctx.strokeStyle = 'rgba(248,250,252,0.82)';
  ctx.lineWidth = 3;
  ctx.setLineDash([24, 18]);
  for (const [sx, ex] of subtractAxisIntervals(cityLeftX + 16, S7_X_LEFT, blvdMarkingCutBands)) {
    if (ex - sx > 28) {
      ctx.beginPath();
      ctx.moveTo(sx, (SOUTH_BLVD_Y_TOP + SOUTH_BLVD_Y_BOTTOM) / 2);
      ctx.lineTo(ex, (SOUTH_BLVD_Y_TOP + SOUTH_BLVD_Y_BOTTOM) / 2);
      ctx.stroke();
    }
  }
  ctx.setLineDash([]);

  // Street 3: ALEJA PARKOWA & WILLOWA (y: 1680..1824) + Polish Sidewalks
  const parkNorthCutBands = blvdSouthCutBands;
  const parkSouthCutBands: Array<[number, number]> = [
    [WEST_RING_RECT.x, WEST_RING_RECT.x + WEST_RING_RECT.w],
    [S5_RECT.x, S5_RECT.x + S5_RECT.w],
  ];
  const parkMarkingCutBands = blvdMarkingCutBands;
  for (const [sx, ex] of subtractAxisIntervals(cityLeftX, CITY_EAST_EDGE_X, parkNorthCutBands)) {
    drawPolishSidewalkHorizontal(ctx, sx, FAR_SOUTH_Y_TOP - 54, ex - sx, 54, 'bottom', railVisMinX, railVisMaxX, railVisMinY, railVisMaxY, true);
  }
  for (const [sx, ex] of subtractAxisIntervals(cityLeftX, CITY_EAST_EDGE_X, parkSouthCutBands)) {
    drawPolishSidewalkHorizontal(ctx, sx, FAR_SOUTH_Y_BOTTOM, ex - sx, 62, 'top', railVisMinX, railVisMaxX, railVisMinY, railVisMaxY, true);
  }

  fillPolishSurface(ctx, cityLeftX, FAR_SOUTH_Y_TOP, S7_X_LEFT - cityLeftX, FAR_SOUTH_Y_BOTTOM - FAR_SOUTH_Y_TOP, 'urban_asphalt', railVisMinX, railVisMaxX, railVisMinY, railVisMaxY);
  for (const [sx, ex] of subtractAxisIntervals(cityLeftX, S7_X_LEFT, parkMarkingCutBands)) {
    drawPolishRoadWearOverlay(ctx, sx, FAR_SOUTH_Y_TOP, ex - sx, FAR_SOUTH_Y_BOTTOM - FAR_SOUTH_Y_TOP, true, 'medium', railVisMinX, railVisMaxX, railVisMinY, railVisMaxY);
    drawPolishUrbanDrainage(ctx, sx, FAR_SOUTH_Y_TOP, ex - sx, FAR_SOUTH_Y_BOTTOM - FAR_SOUTH_Y_TOP, true, railVisMinX, railVisMaxX, railVisMinY, railVisMaxY);
  }

  ctx.fillStyle = 'rgba(241,245,249,0.68)';
  for (const [sx, ex] of subtractAxisIntervals(cityLeftX, S7_X_LEFT, parkNorthCutBands)) {
    ctx.fillRect(sx, FAR_SOUTH_Y_TOP + 5, ex - sx, 2.5);
  }
  for (const [sx, ex] of subtractAxisIntervals(cityLeftX, S7_X_LEFT, parkSouthCutBands)) {
    ctx.fillRect(sx, FAR_SOUTH_Y_BOTTOM - 7.5, ex - sx, 2.5);
  }

  ctx.strokeStyle = 'rgba(248,250,252,0.82)';
  ctx.lineWidth = 3;
  ctx.setLineDash([24, 18]);
  for (const [sx, ex] of subtractAxisIntervals(cityLeftX + 16, S7_X_LEFT, parkMarkingCutBands)) {
    if (ex - sx > 28) {
      ctx.beginPath();
      ctx.moveTo(sx, (FAR_SOUTH_Y_TOP + FAR_SOUTH_Y_BOTTOM) / 2);
      ctx.lineTo(ex, (FAR_SOUTH_Y_TOP + FAR_SOUTH_Y_BOTTOM) / 2);
      ctx.stroke();
    }
  }
  ctx.setLineDash([]);

  // Western Ring Road (Obwodnica Zachodnia)
  {
    const wr = WEST_RING_RECT;
    // East sidewalk along urban blocks (Image 1 texture)
    drawPolishSidewalkVertical(ctx, wr.x + wr.w, 636 + MC_DY, 26, 970 - 636, 'left', railVisMinX, railVisMaxX, railVisMinY, railVisMaxY);
    drawPolishSidewalkVertical(ctx, wr.x + wr.w, 1246 + MC_DY, 26, 1626 - 1246, 'left', railVisMinX, railVisMaxX, railVisMinY, railVisMaxY);
    // Gravel embankment south of Aleja Parkowa down to A2 (broken at Industrial Ave)
    for (const [sy, ey] of subtractAxisIntervals(1886 + MC_DY, wr.y + wr.h, [
      [INDUSTRIAL_AVE_RECT.y - 38, INDUSTRIAL_AVE_RECT.y + INDUSTRIAL_AVE_RECT.h + 38],
      [A2_Y_TOP - 16, A2_Y_BOTTOM + 16],
    ])) {
      fillPolishSurface(ctx, Math.max(0, wr.x - 6), sy, wr.w + 16, ey - sy, 'gravel', railVisMinX, railVisMaxX, railVisMinY, railVisMaxY);
    }
    // Road asphalt clearing sidewalks at intersections
    fillPolishSurface(ctx, wr.x, wr.y, wr.w, wr.h, 'national_asphalt', railVisMinX, railVisMaxX, railVisMinY, railVisMaxY);
    const wrRoadSegments = subtractAxisIntervals(wr.y, wr.y + wr.h, [
      [STREET_Y_TOP - 16, STREET_Y_BOTTOM + 16],
      [SOUTH_BLVD_Y_TOP - 16, SOUTH_BLVD_Y_BOTTOM + 16],
      [FAR_SOUTH_Y_TOP - 16, FAR_SOUTH_Y_BOTTOM + 16],
      [INDUSTRIAL_AVE_RECT.y - 16, INDUSTRIAL_AVE_RECT.y + INDUSTRIAL_AVE_RECT.h + 16],
      [A2_Y_TOP - 16, A2_Y_BOTTOM + 16],
    ]);
    for (const [sy, ey] of wrRoadSegments) {
      drawPolishRoadWearOverlay(ctx, wr.x, sy, wr.w, ey - sy, false, 'light', railVisMinX, railVisMaxX, railVisMinY, railVisMaxY);
      ctx.fillStyle = 'rgba(248,250,252,0.62)';
      ctx.fillRect(wr.x + 5, sy, 2, ey - sy);
      ctx.fillRect(wr.x + wr.w - 7, sy, 2, ey - sy);
      if (ey - sy > 24) {
        ctx.strokeStyle = 'rgba(248,250,252,0.72)';
        ctx.lineWidth = 2.5;
        ctx.setLineDash([18, 14]);
        ctx.beginPath();
        ctx.moveTo(wr.x + wr.w / 2, sy + 12);
        ctx.lineTo(wr.x + wr.w / 2, ey - 12);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }
  }

  // Cross-Streets & Residential/Side Streets (urban asphalt for main cross streets, concrete slabs & worn asphalt for side streets!)
  const mainCitySidewalkExcludeBands: Array<readonly [number, number]> = [
    [STREET_Y_TOP - 76, STREET_Y_BOTTOM + 72],
    [SOUTH_BLVD_Y_TOP - 64, SOUTH_BLVD_Y_BOTTOM + 68],
    [FAR_SOUTH_Y_TOP - 54, FAR_SOUTH_Y_BOTTOM + 62],
  ];
  const mainCityMarkingExcludeBands: Array<readonly [number, number]> = [
    [STREET_Y_TOP - 46, STREET_Y_BOTTOM + 46],
    [SOUTH_BLVD_Y_TOP - 46, SOUTH_BLVD_Y_BOTTOM + 46],
    [FAR_SOUTH_Y_TOP - 46, FAR_SOUTH_Y_BOTTOM + 46],
  ];

  for (const crossRect of [
    CROSS_STREET_1_RECT,
    CROSS_STREET_2_RECT,
    CROSS_STREET_3_RECT,
    WEST_SIDE_STREET_RECT,
    EAST_SIDE_STREET_RECT,
  ]) {
    const isSideStreet = crossRect === WEST_SIDE_STREET_RECT || crossRect === EAST_SIDE_STREET_RECT;
    const isEastSlabs = crossRect === EAST_SIDE_STREET_RECT;
    const blockSidewalkIntervals = subtractAxisIntervals(
      crossRect.y,
      crossRect.y + crossRect.h,
      mainCitySidewalkExcludeBands
    );
    const roadMarkingIntervals = subtractAxisIntervals(
      crossRect.y,
      crossRect.y + crossRect.h,
      mainCityMarkingExcludeBands
    );

    // Draw vertical sidewalks strictly inside the urban blocks between horizontal avenue sidewalks (NEVER across Bulwar!)
    for (const [sy, ey] of blockSidewalkIntervals) {
      drawPolishSidewalkVertical(ctx, crossRect.x - 26, sy, 26, ey - sy, 'right', railVisMinX, railVisMaxX, railVisMinY, railVisMaxY);
      drawPolishSidewalkVertical(ctx, crossRect.x + crossRect.w, sy, 26, ey - sy, 'left', railVisMinX, railVisMaxX, railVisMinY, railVisMaxY);
    }

    // Clear horizontal sidewalk throats seamlessly without overwriting Bulwar / Aleja Salonów asphalt with concrete slabs
    if (isEastSlabs) {
      for (const [sy, ey] of subtractAxisIntervals(crossRect.y, crossRect.y + crossRect.h, [
        [STREET_Y_TOP, STREET_Y_BOTTOM],
        [SOUTH_BLVD_Y_TOP, SOUTH_BLVD_Y_BOTTOM],
        [FAR_SOUTH_Y_TOP, FAR_SOUTH_Y_BOTTOM],
      ])) {
        fillPolishSurface(ctx, crossRect.x, sy, crossRect.w, ey - sy, 'concrete_slabs', railVisMinX, railVisMaxX, railVisMinY, railVisMaxY);
      }
    } else {
      fillPolishSurface(
        ctx,
        crossRect.x,
        crossRect.y,
        crossRect.w,
        crossRect.h,
        isSideStreet ? 'worn_asphalt' : 'urban_asphalt',
        railVisMinX,
        railVisMaxX,
        railVisMinY,
        railVisMaxY
      );
    }
    if (!isEastSlabs) {
      for (const [sy, ey] of blockSidewalkIntervals) {
        drawPolishRoadWearOverlay(
          ctx,
          crossRect.x,
          sy,
          crossRect.w,
          ey - sy,
          false,
          isSideStreet ? 'heavy' : 'medium',
          railVisMinX,
          railVisMaxX,
          railVisMinY,
          railVisMaxY
        );
        drawPolishUrbanDrainage(ctx, crossRect.x, sy, crossRect.w, ey - sy, false, railVisMinX, railVisMaxX, railVisMinY, railVisMaxY);
      }
    }

    ctx.strokeStyle = 'rgba(248,250,252,0.72)';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([18, 14]);
    for (const [sy, ey] of roadMarkingIntervals) {
      if (ey - sy > 24) {
        ctx.beginPath();
        ctx.moveTo(crossRect.x + crossRect.w / 2, sy + 6);
        ctx.lineTo(crossRect.x + crossRect.w / 2, ey - 6);
        ctx.stroke();
      }
    }
    ctx.setLineDash([]);
  }
  // Clear Aleja Parkowa south sidewalk where S5 meets Cross-Street 3
  fillPolishSurface(ctx, S5_RECT.x, FAR_SOUTH_Y_BOTTOM, S5_RECT.w, 66, 'expressway_asphalt', railVisMinX, railVisMaxX, railVisMinY, railVisMaxY);

  // NOWE POLSKIE MALOWANIA POZIOME DRÓG (P-5, P-13, P-17, P-20 koperty, P-21 wysepki/strefy, P-22 BUS, P-25 progi, linie żółte)
  for (const pm of POLISH_PAVEMENT_MARKINGS) {
    if (
      pm.x + pm.w < railVisMinX ||
      pm.x > railVisMaxX ||
      pm.y + pm.h < railVisMinY ||
      pm.y > railVisMaxY
    ) {
      continue;
    }
    ctx.save();
    if (pm.kind === 'hatch_diagonal' || pm.kind === 'hatch_vertical') {
      ctx.strokeStyle = 'rgba(248, 250, 252, 0.86)';
      ctx.lineWidth = 2.4;
      ctx.strokeRect(pm.x, pm.y, pm.w, pm.h);
      ctx.beginPath();
      ctx.rect(pm.x + 2, pm.y + 2, pm.w - 4, pm.h - 4);
      ctx.clip();
      ctx.lineWidth = pm.kind === 'hatch_diagonal' ? 4.5 : 4;
      const step = pm.kind === 'hatch_diagonal' ? 14 : 13;
      const skew = pm.kind === 'hatch_diagonal' ? pm.h : 10;
      for (let hx = pm.x - pm.h; hx < pm.x + pm.w + pm.h; hx += step) {
        ctx.beginPath();
        ctx.moveTo(hx, pm.y + pm.h);
        ctx.lineTo(hx + skew, pm.y);
        ctx.stroke();
      }
    } else if (pm.kind === 'island_wedge') {
      const tipX = pm.dir === -1 ? pm.x + pm.w : pm.x;
      const baseX = pm.dir === -1 ? pm.x : pm.x + pm.w;
      const midY = pm.y + pm.h / 2;
      ctx.beginPath();
      ctx.moveTo(tipX, midY);
      ctx.lineTo(baseX, pm.y);
      ctx.lineTo(baseX, pm.y + pm.h);
      ctx.closePath();
      ctx.fillStyle = 'rgba(30, 41, 59, 0.45)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(248, 250, 252, 0.9)';
      ctx.lineWidth = 2.6;
      ctx.stroke();
      ctx.clip();
      ctx.lineWidth = 4;
      for (let hx = pm.x - pm.h; hx < pm.x + pm.w + pm.h; hx += 13) {
        ctx.beginPath();
        ctx.moveTo(hx, pm.y + pm.h);
        ctx.lineTo(hx + pm.h * 0.85, pm.y);
        ctx.stroke();
      }
    } else if (pm.kind === 'island_rounded') {
      drawRoundedRect(ctx, pm.x, pm.y, pm.w, pm.h, pm.h / 2);
      ctx.fillStyle = 'rgba(30, 41, 59, 0.45)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(248, 250, 252, 0.9)';
      ctx.lineWidth = 2.6;
      ctx.stroke();
      ctx.clip();
      ctx.lineWidth = 4;
      for (let hx = pm.x - pm.h; hx < pm.x + pm.w + pm.h; hx += 13) {
        ctx.beginPath();
        ctx.moveTo(hx, pm.y + pm.h);
        ctx.lineTo(hx + pm.h * 0.9, pm.y);
        ctx.stroke();
      }
    } else if (pm.kind === 'bus_lane') {
      ctx.fillStyle = 'rgba(180, 83, 9, 0.14)';
      ctx.fillRect(pm.x, pm.y, pm.w, pm.h);
      // Podwójna żółta linia oddzielająca pas autobusowy (wg wzoru PL)
      ctx.fillStyle = 'rgba(250, 204, 21, 0.92)';
      ctx.fillRect(pm.x, pm.y - 1.5, pm.w, 2.2);
      ctx.fillRect(pm.x, pm.y + 3, pm.w, 2.2);
      // Przerywana krawędź przelotowa przy zatokach
      ctx.strokeStyle = 'rgba(248, 250, 252, 0.72)';
      ctx.lineWidth = 2;
      ctx.setLineDash([16, 12]);
      ctx.beginPath();
      ctx.moveTo(pm.x, pm.y + pm.h - 2);
      ctx.lineTo(pm.x + pm.w, pm.y + pm.h - 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = 'rgba(248, 250, 252, 0.9)';
      ctx.font = '900 15px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (let bx = pm.x + 90; bx < pm.x + pm.w - 40; bx += 200) {
        ctx.fillText(pm.label || 'BUS', bx, pm.y + pm.h * 0.56);
        ctx.fillText('→', bx + 44, pm.y + pm.h * 0.56);
      }
    } else if (pm.kind === 'no_stopping_yellow') {
      ctx.fillStyle = 'rgba(250, 204, 21, 0.08)';
      ctx.fillRect(pm.x, pm.y, pm.w, pm.h);
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.92)';
      ctx.lineWidth = 2.6;
      ctx.strokeRect(pm.x, pm.y, pm.w, pm.h);
      ctx.beginPath();
      ctx.moveTo(pm.x, pm.y);
      ctx.lineTo(pm.x + pm.w, pm.y + pm.h);
      ctx.moveTo(pm.x + pm.w, pm.y);
      ctx.lineTo(pm.x, pm.y + pm.h);
      ctx.stroke();
    } else if (pm.kind === 'disabled_koperta') {
      ctx.fillStyle = 'rgba(37, 99, 235, 0.16)';
      ctx.fillRect(pm.x, pm.y, pm.w, pm.h);
      ctx.strokeStyle = 'rgba(248, 250, 252, 0.88)';
      ctx.lineWidth = 2.2;
      ctx.strokeRect(pm.x, pm.y, pm.w, pm.h);
      ctx.beginPath();
      ctx.moveTo(pm.x, pm.y);
      ctx.lineTo(pm.x + pm.w, pm.y + pm.h);
      ctx.moveTo(pm.x + pm.w, pm.y);
      ctx.lineTo(pm.x, pm.y + pm.h);
      ctx.stroke();
      ctx.fillStyle = '#1d4ed8';
      drawRoundedRect(ctx, pm.x + pm.w / 2 - 9, pm.y + pm.h / 2 - 9, 18, 18, 3);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 11px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('♿', pm.x + pm.w / 2, pm.y + pm.h / 2 + 0.5);
    } else if (pm.kind === 'speed_bump') {
      ctx.fillStyle = 'rgba(185, 28, 28, 0.35)';
      drawRoundedRect(ctx, pm.x, pm.y, pm.w, pm.h, 3);
      ctx.fill();
      ctx.fillStyle = 'rgba(248, 250, 252, 0.92)';
      for (let ty = pm.y + 6; ty < pm.y + pm.h - 10; ty += 16) {
        ctx.beginPath();
        ctx.moveTo(pm.x + 3, ty + 6);
        ctx.lineTo(pm.x + pm.w * 0.48, ty + 1);
        ctx.lineTo(pm.x + pm.w * 0.48, ty + 11);
        ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(pm.x + pm.w - 3, ty + 6);
        ctx.lineTo(pm.x + pm.w * 0.52, ty + 1);
        ctx.lineTo(pm.x + pm.w * 0.52, ty + 11);
        ctx.closePath();
        ctx.fill();
      }
    } else if (pm.kind === 'yield_triangles') {
      ctx.fillStyle = 'rgba(248, 250, 252, 0.9)';
      const pointDir = pm.dir ?? 1;
      for (let tx = pm.x + 4; tx < pm.x + pm.w - 10; tx += 15) {
        ctx.beginPath();
        if (pointDir > 0) {
          ctx.moveTo(tx, pm.y);
          ctx.lineTo(tx + 10, pm.y);
          ctx.lineTo(tx + 5, pm.y + 11);
        } else {
          ctx.moveTo(tx, pm.y + 11);
          ctx.lineTo(tx + 10, pm.y + 11);
          ctx.lineTo(tx + 5, pm.y);
        }
        ctx.closePath();
        ctx.fill();
      }
    } else if (pm.kind === 'double_dashed') {
      ctx.strokeStyle = 'rgba(248, 250, 252, 0.88)';
      ctx.lineWidth = 2.2;
      ctx.setLineDash([16, 12]);
      ctx.beginPath();
      ctx.moveTo(pm.x, pm.y - 2.5);
      ctx.lineTo(pm.x + pm.w, pm.y - 2.5);
      ctx.moveTo(pm.x, pm.y + 2.5);
      ctx.lineTo(pm.x + pm.w, pm.y + 2.5);
      ctx.stroke();
      ctx.setLineDash([]);
    } else if (pm.kind === 'temp_yellow') {
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.95)';
      ctx.lineWidth = 3.2;
      ctx.setLineDash([20, 14]);
      ctx.beginPath();
      ctx.moveTo(pm.x, pm.y);
      ctx.lineTo(pm.x + pm.w, pm.y);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.restore();
  }

  // POLSKIE PRZEJŚCIA DLA PIESZYCH (SYGNALIZOWANE S-5 Z PRZYCISKIEM + KLASYCZNE D-6 + INTELIGENTNE AKTYWNE LED/RADAR + SZKOLNE BIAŁO-ŻÓŁTE)
  {
    const drawPedestrianS5Head = (
      px: number,
      py: number,
      pedSig: PedestrianSignalState,
      hasPushButton: boolean
    ) => {
      const isBlinkOff = pedSig.color === 'green_blink' && Math.floor(nowSec * 5) % 2 === 0;
      const isGreenOn = pedSig.color === 'green' || (pedSig.color === 'green_blink' && !isBlinkOff);
      const isRedOn = pedSig.color === 'red';
      ctx.save();
      ctx.translate(px, py);
      // Pole & yellow push-button box
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(0, 6);
      ctx.lineTo(0, -14);
      ctx.stroke();
      if (hasPushButton) {
        ctx.fillStyle = '#facc15';
        drawRoundedRect(ctx, -4, -3, 8, 9, 1.5);
        ctx.fill();
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 0.8;
        ctx.stroke();
        ctx.fillStyle = pedSig.pushButtonQueued ? '#ef4444' : '#0f172a';
        ctx.beginPath();
        ctx.arc(0, 1.5, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
      // S-5 double-housing with digital countdown window ("88")
      ctx.fillStyle = '#0f172a';
      drawRoundedRect(ctx, -9, -34, 18, 22, 2.5);
      ctx.fill();
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 1;
      ctx.stroke();

      // Red figure top
      ctx.fillStyle = isRedOn ? '#ef4444' : '#3b0707';
      ctx.beginPath();
      ctx.arc(-3.2, -29.5, 1.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(-4.3, -27.5, 2.2, 4.2);

      // Green walking figure bottom
      ctx.fillStyle = isGreenOn ? '#22c55e' : '#052e16';
      ctx.beginPath();
      ctx.arc(-3.2, -20.2, 1.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(-4.3, -18.2, 2.2, 4.2);

      // Digital countdown readout
      if (pedSig.countdownSec > 0) {
        const txt = String(Math.min(99, pedSig.countdownSec)).padStart(2, '0');
        ctx.font = '900 7px monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = isRedOn ? '#f87171' : '#4ade80';
        ctx.fillText(txt, 4, isRedOn ? -24.5 : -15.5);
      }
      ctx.restore();
    };

    const drawSmartD6Sign = (
      sx: number,
      sy: number,
      isSmart: boolean,
      isSchool: boolean,
      activePulse: boolean,
      beaconPhase: number
    ) => {
      ctx.save();
      ctx.translate(sx, sy);
      ctx.fillStyle = 'rgba(0,0,0,0.3)';
      ctx.beginPath();
      ctx.ellipse(2, 2, 5.5, 3, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -24);
      ctx.stroke();

      if (isSchool) {
        ctx.fillStyle = '#facc15';
        drawRoundedRect(ctx, -15, -14, 30, 9, 1.5);
        ctx.fill();
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 0.8;
        ctx.stroke();
        ctx.fillStyle = '#0f172a';
        ctx.font = '900 5.5px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('SZKOŁA', 0, -7.8);
      }

      const headY = isSchool ? -27 : -23;
      if (isSmart) {
        // Solar panel on top
        ctx.fillStyle = '#1e3a8a';
        ctx.fillRect(-7, headY - 22, 14, 6);
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 0.7;
        ctx.strokeRect(-7, headY - 22, 14, 6);
        // Twin alternating amber beacons bar
        ctx.fillStyle = '#0f172a';
        drawRoundedRect(ctx, -11, headY - 16, 22, 6.5, 1.5);
        ctx.fill();
        const leftLit = beaconPhase >= 0;
        const rightLit = beaconPhase < 0;
        ctx.fillStyle = leftLit ? '#facc15' : '#422006';
        ctx.beginPath();
        ctx.arc(-5.5, headY - 12.8, 2.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = rightLit ? '#facc15' : '#422006';
        ctx.beginPath();
        ctx.arc(5.5, headY - 12.8, 2.2, 0, Math.PI * 2);
        ctx.fill();
        if (activePulse) {
          ctx.fillStyle = 'rgba(250, 204, 21, 0.34)';
          ctx.beginPath();
          ctx.arc(leftLit ? -5.5 : 5.5, headY - 12.8, 6.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Fluorescent yellow-green D-6 plaque
      ctx.fillStyle = '#eaff00';
      drawRoundedRect(ctx, -11, headY - 10, 22, 20, 2.5);
      ctx.fill();
      ctx.strokeStyle = '#4d7c0f';
      ctx.lineWidth = 0.9;
      ctx.stroke();
      ctx.fillStyle = '#1d4ed8';
      drawRoundedRect(ctx, -8.2, headY - 7.5, 16.4, 15, 1.5);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(0, headY - 5.8);
      ctx.lineTo(6.2, headY + 5.6);
      ctx.lineTo(-6.2, headY + 5.6);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(0, headY - 1.5, 1.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(-0.9, headY + 0.2, 1.8, 3.6);
      ctx.fillRect(-3.4, headY + 4, 6.8, 0.9);
      ctx.restore();
    };

    for (const cw of POLISH_CROSSWALKS) {
      if (
        cw.x + cw.width + 120 < railVisMinX ||
        cw.x - cw.width - 120 > railVisMaxX ||
        cw.yBot + 80 < railVisMinY ||
        cw.yTop - 80 > railVisMaxY
      ) {
        continue;
      }

      const pedNearCw = pedestrians.some(
        (p) => !p.injuredState && Math.abs(p.x - cw.x) < 110 && p.y >= cw.yTop - 55 && p.y <= cw.yBot + 55
      );
      const rt = getCrosswalkSignalState(cw, nowSec, crosswalkPushButtons[cw.id], pedNearCw);
      const roadH = cw.yBot - cw.yTop;
      const midY = (cw.yTop + cw.yBot) / 2;
      const halfW = cw.width / 2;

      const drawMidS1 = (sx: number, sy: number, sigColor: SignalColor) => {
        const isR = sigColor === 'red' || sigColor === 'red_yellow';
        const isY = sigColor === 'yellow' || sigColor === 'red_yellow';
        const isG = sigColor === 'green';
        ctx.fillStyle = '#0f172a';
        drawRoundedRect(ctx, sx - 5.5, sy - 12, 11, 24, 2.5);
        ctx.fill();
        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = 0.9;
        ctx.stroke();
        ctx.fillStyle = isR ? '#ef4444' : '#3b0707';
        ctx.beginPath();
        ctx.arc(sx, sy - 7.5, 2.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = isY ? '#facc15' : '#3f2e05';
        ctx.beginPath();
        ctx.arc(sx, sy, 2.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = isG ? '#22c55e' : '#052e16';
        ctx.beginPath();
        ctx.arc(sx, sy + 7.5, 2.3, 0, Math.PI * 2);
        ctx.fill();
      };

      if (cw.orientation === 'ew') {
        // Horizontal pedestrian crossing across a vertical North-South road (vertical P-10 zebra stripes)
        // Clear clean urban asphalt under zebra stripes & P-4 centerlines so dashed dividers never bleed through
        fillPolishSurface(ctx, cw.x - halfW + 8, cw.yTop - 6, Math.max(24, cw.width - 16), roadH + 12, 'urban_asphalt', railVisMinX, railVisMaxX, railVisMinY, railVisMaxY);
        fillPolishSurface(ctx, cw.x - 6, cw.yTop - 60, 12, 54, 'urban_asphalt', railVisMinX, railVisMaxX, railVisMinY, railVisMaxY);
        fillPolishSurface(ctx, cw.x - 6, cw.yBot + 6, 12, 54, 'urban_asphalt', railVisMinX, railVisMaxX, railVisMinY, railVisMaxY);
        if (cw.kind === 'unsignalized_smart') {
          ctx.fillStyle = 'rgba(220, 38, 38, 0.82)';
          drawRoundedRect(ctx, cw.x - halfW + 2, cw.yTop - 4, cw.width - 4, roadH + 8, 4);
          ctx.fill();
        }
        // P-4 vertical double solid centerlines before crossing
        ctx.fillStyle = 'rgba(248, 250, 252, 0.86)';
        ctx.fillRect(cw.x - 3.5, cw.yTop - 58, 2, 44);
        ctx.fillRect(cw.x + 1.5, cw.yTop - 58, 2, 44);
        ctx.fillRect(cw.x - 3.5, cw.yBot + 14, 2, 44);
        ctx.fillRect(cw.x + 1.5, cw.yBot + 14, 2, 44);

        let stripeIdx = 0;
        for (let cx = cw.x - halfW + 8; cx < cw.x + halfW - 8; cx += 20) {
          ctx.fillStyle =
            cw.kind === 'school' && stripeIdx % 2 === 0
              ? 'rgba(250, 204, 21, 0.96)'
              : 'rgba(248, 250, 252, 0.9)';
          ctx.fillRect(cx, cw.yTop + 2, 10, roadH - 4);
          stripeIdx++;
        }

        if (cw.hasLedStuds) {
          const pulse = rt.activeDetection ? 0.65 + 0.35 * Math.sin(nowSec * 9) : 0.48;
          for (let cx = cw.x - halfW + 10; cx <= cw.x + halfW - 10; cx += 22) {
            for (const sy of [cw.yTop - 2, cw.yBot + 2]) {
              ctx.fillStyle = `rgba(255, 255, 255, ${0.42 * pulse})`;
              ctx.beginPath();
              ctx.arc(cx, sy, 4.2, 0, Math.PI * 2);
              ctx.fill();
              ctx.fillStyle = '#ffffff';
              ctx.beginPath();
              ctx.arc(cx, sy, 1.7, 0, Math.PI * 2);
              ctx.fill();
            }
          }
        }

        if (cw.kind === 'signalized') {
          ctx.fillStyle = 'rgba(248, 250, 252, 0.94)';
          ctx.fillRect(cw.x - halfW + 4, cw.yTop - 14, halfW - 8, 4.5);
          ctx.fillRect(cw.x + 4, cw.yBot + 10, halfW - 8, 4.5);
          drawMidS1(cw.x - halfW - 14, cw.yTop - 12, rt.vehicleSignal);
          drawMidS1(cw.x + halfW + 14, cw.yBot + 12, rt.vehicleSignal);
          drawPedestrianS5Head(cw.x + halfW + 14, midY - 12, rt.ped, cw.hasPushButton);
          drawPedestrianS5Head(cw.x - halfW - 14, midY + 12, rt.ped, cw.hasPushButton);
        } else {
          const beaconPhase = Math.sin(nowSec * 6.5 + cw.phaseOffsetSec);
          drawSmartD6Sign(
            cw.x - halfW - 10,
            midY,
            cw.hasRadarBeacons,
            Boolean(cw.isSchoolZone),
            rt.activeDetection,
            beaconPhase
          );
          drawSmartD6Sign(
            cw.x + halfW + 10,
            midY,
            cw.hasRadarBeacons,
            Boolean(cw.isSchoolZone),
            rt.activeDetection,
            -beaconPhase
          );
        }
        continue;
      }

      // Clear clean urban asphalt under N-S mid-block crosswalks & P-4 approaches (preserving edge shoulder lines!)
      fillPolishSurface(ctx, cw.x - halfW - 6, cw.yTop + 8, cw.width + 12, Math.max(24, roadH - 16), 'urban_asphalt', railVisMinX, railVisMaxX, railVisMinY, railVisMaxY);
      fillPolishSurface(ctx, cw.x - halfW - 60, midY - 6, 54, 12, 'urban_asphalt', railVisMinX, railVisMaxX, railVisMinY, railVisMaxY);
      fillPolishSurface(ctx, cw.x + halfW + 6, midY - 6, 54, 12, 'urban_asphalt', railVisMinX, railVisMaxX, railVisMinY, railVisMaxY);

      // Red anti-slip high-friction pavement under smart crosswalks
      if (cw.kind === 'unsignalized_smart') {
        ctx.fillStyle = 'rgba(220, 38, 38, 0.82)';
        drawRoundedRect(ctx, cw.x - halfW - 6, cw.yTop + 4, cw.width + 12, roadH - 8, 4);
        ctx.fill();
      }

      // P-4 double solid centerlines on approaches before crossing
      ctx.fillStyle = 'rgba(248, 250, 252, 0.86)';
      ctx.fillRect(cw.x - halfW - 58, midY - 3.5, 44, 2);
      ctx.fillRect(cw.x - halfW - 58, midY + 1.5, 44, 2);
      ctx.fillRect(cw.x + halfW + 14, midY - 3.5, 44, 2);
      ctx.fillRect(cw.x + halfW + 14, midY + 1.5, 44, 2);

      // Zebra stripes: alternating yellow/white for school crossings, crisp white otherwise
      let stripeIdx = 0;
      for (let cy = cw.yTop + 12; cy < cw.yBot - 12; cy += 21) {
        ctx.fillStyle =
          cw.kind === 'school' && stripeIdx % 2 === 0
            ? 'rgba(250, 204, 21, 0.96)'
            : 'rgba(248, 250, 252, 0.9)';
        ctx.fillRect(cw.x - halfW, cy, cw.width, 10.5);
        stripeIdx++;
      }

      // Radar beam overlay & glowing white LED studs along smart crossing edges
      if (cw.hasLedStuds) {
        const pulse = rt.activeDetection ? 0.65 + 0.35 * Math.sin(nowSec * 9) : 0.48;
        if (cw.hasRadarBeacons && (rt.activeDetection || lighting.phase === 'night')) {
          ctx.save();
          const coneGrad = ctx.createLinearGradient(cw.x, cw.yTop, cw.x, cw.yBot);
          coneGrad.addColorStop(0, `rgba(248, 250, 252, ${0.14 * pulse})`);
          coneGrad.addColorStop(0.5, `rgba(224, 242, 254, ${0.06 * pulse})`);
          coneGrad.addColorStop(1, `rgba(248, 250, 252, ${0.14 * pulse})`);
          ctx.fillStyle = coneGrad;
          ctx.fillRect(cw.x - halfW - 2, cw.yTop + 4, cw.width + 4, roadH - 8);
          ctx.restore();
        }
        for (let cy = cw.yTop + 10; cy <= cw.yBot - 10; cy += 22) {
          for (const sx of [cw.x - halfW - 3, cw.x + halfW + 3]) {
            ctx.fillStyle = `rgba(255, 255, 255, ${0.42 * pulse})`;
            ctx.beginPath();
            ctx.arc(sx, cy, 4.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(sx, cy, 1.8, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      // Red speed cushions with white warning triangles before crossing (like IMG_09605d89)
      if (cw.hasSpeedCushions) {
        for (const [cxOff, dir] of [
          [-halfW - 44, 1],
          [halfW + 18, -1],
        ] as const) {
          const laneY = dir > 0 ? cw.yTop + roadH * 0.24 : cw.yTop + roadH * 0.62;
          ctx.fillStyle = '#b91c1c';
          drawRoundedRect(ctx, cw.x + cxOff, laneY - 12, 26, 24, 3);
          ctx.fill();
          ctx.strokeStyle = 'rgba(255,255,255,0.45)';
          ctx.lineWidth = 1;
          ctx.stroke();
          ctx.fillStyle = '#ffffff';
          for (let ti = -7; ti <= 7; ti += 7) {
            ctx.beginPath();
            ctx.moveTo(cw.x + cxOff + (dir > 0 ? 4 : 22), laneY + ti);
            ctx.lineTo(cw.x + cxOff + (dir > 0 ? 11 : 15), laneY + ti - 2.6);
            ctx.lineTo(cw.x + cxOff + (dir > 0 ? 11 : 15), laneY + ti + 2.6);
            ctx.closePath();
            ctx.fill();
          }
        }
      }

      // Central refuge island with yellow bollard & blue C-9 keep-right arrow
      if (cw.hasRefugeIsland) {
        ctx.fillStyle = '#f8fafc';
        drawRoundedRect(ctx, cw.x - 10, midY - 12, 20, 24, 8);
        ctx.fill();
        ctx.fillStyle = '#f59e0b';
        drawRoundedRect(ctx, cw.x - 4, midY - 15, 8, 18, 4);
        ctx.fill();
        ctx.fillStyle = '#1d4ed8';
        ctx.beginPath();
        ctx.arc(cw.x, midY - 4, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.1;
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.font = '900 7px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('↘', cw.x, midY - 3.8);
      }

      // Signalized mid-block S-1 + S-5 + P-12 STOP lines + push-buttons
      if (cw.kind === 'signalized') {
        const halfRoad = roadH / 2;
        ctx.fillStyle = 'rgba(248, 250, 252, 0.94)';
        ctx.fillRect(cw.x - halfW - 14, cw.yTop + 8, 4.5, halfRoad - 12);
        ctx.fillRect(cw.x + halfW + 10, midY + 4, 4.5, halfRoad - 12);

        drawMidS1(cw.x - halfW - 14, cw.yTop - 16, rt.vehicleSignal);
        drawMidS1(cw.x + halfW + 14, cw.yBot + 16, rt.vehicleSignal);
        drawPedestrianS5Head(cw.x + halfW + 14, cw.yTop - 10, rt.ped, cw.hasPushButton);
        drawPedestrianS5Head(cw.x - halfW - 14, cw.yBot + 10, rt.ped, cw.hasPushButton);
      } else {
        // Unsignalized classic / smart / school D-6 signs on both sides
        const beaconPhase = Math.sin(nowSec * 6.5 + cw.phaseOffsetSec);
        drawSmartD6Sign(
          cw.x - halfW - 8,
          cw.yTop - 7,
          cw.hasRadarBeacons,
          Boolean(cw.isSchoolZone),
          rt.activeDetection,
          beaconPhase
        );
        drawSmartD6Sign(
          cw.x + halfW + 8,
          cw.yBot + 7,
          cw.hasRadarBeacons,
          Boolean(cw.isSchoolZone),
          rt.activeDetection,
          -beaconPhase
        );
      }
    }

    // POLSKIE SYGNALIZATORY ŚWIETLNE NA SKRZYŻOWANIACH (S-1 / S-3 kierunkowe dla każdego wlotu i pasa, S-2 warunkowe, bramownice oraz S-5 z odliczaniem!)
    const drawDirectionalApproachSignal = (
      px: number,
      py: number,
      app: IntersectionApproach,
      straightSig: SignalColor,
      leftSig: SignalColor,
      s2ArrowActive: boolean
    ) => {
      const zoomComp = Math.max(0.95, Math.min(1.55, 1.08 / Math.max(0.5, scale)));
      ctx.save();
      ctx.translate(px, py);
      ctx.scale(zoomComp, zoomComp);

      const drawTube = (ox: number, sig: SignalColor, arrowGlyph: string) => {
        const isR = sig === 'red' || sig === 'red_yellow';
        const isY = sig === 'yellow' || sig === 'red_yellow';
        const isG = sig === 'green';
        ctx.fillStyle = '#0f172a';
        drawRoundedRect(ctx, ox - 5.5, -13, 11, 25, 2.5);
        ctx.fill();
        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = 0.9;
        ctx.stroke();
        ctx.fillStyle = isR ? '#ef4444' : '#3b0707';
        ctx.beginPath();
        ctx.arc(ox, -8, 2.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = isY ? '#facc15' : '#3f2e05';
        ctx.beginPath();
        ctx.arc(ox, -0.5, 2.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = isG ? '#22c55e' : '#052e16';
        ctx.beginPath();
        ctx.arc(ox, 7, 2.3, 0, Math.PI * 2);
        ctx.fill();
        if (isG) {
          ctx.fillStyle = '#ecfdf5';
          ctx.font = '900 5.5px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(arrowGlyph, ox, 7.2);
        }
      };

      const straightGlyph = app === 'W' ? '→' : app === 'E' ? '←' : app === 'N' ? '↓' : '↑';
      const leftGlyph = app === 'W' ? '↑' : app === 'E' ? '↓' : app === 'N' ? '→' : '←';
      const rightGlyph = app === 'W' ? '↓' : app === 'E' ? '↑' : app === 'N' ? '←' : '→';

      // Left S-3 directional head + Straight/Right S-1/S-3 head
      drawTube(-6.5, leftSig, leftGlyph);
      drawTube(6.5, straightSig, straightGlyph);

      // S-2 conditional green right-turn arrow module
      ctx.fillStyle = '#0f172a';
      drawRoundedRect(ctx, 13, 1, 10.5, 10.5, 2);
      ctx.fill();
      ctx.strokeStyle = s2ArrowActive ? '#22c55e' : '#334155';
      ctx.lineWidth = 0.8;
      ctx.stroke();
      ctx.fillStyle = s2ArrowActive ? '#4ade80' : '#052e16';
      ctx.font = '900 7.5px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(rightGlyph, 18.2, 6.4);
      ctx.restore();
    };

    const drawHorizontalGantryHead = (gx: number, gy: number, armToX: number, signal: SignalColor) => {
      const isRed = signal === 'red' || signal === 'red_yellow';
      const isYellow = signal === 'yellow' || signal === 'red_yellow';
      const isGreen = signal === 'green';
      ctx.save();
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(armToX, gy);
      ctx.lineTo(gx, gy);
      ctx.stroke();
      ctx.fillStyle = '#0f172a';
      drawRoundedRect(ctx, gx - 15, gy - 6.5, 30, 13, 3);
      ctx.fill();
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = isRed ? '#ef4444' : '#3b0707';
      ctx.beginPath();
      ctx.arc(gx - 9, gy, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = isYellow ? '#facc15' : '#3f2e05';
      ctx.beginPath();
      ctx.arc(gx, gy, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = isGreen ? '#22c55e' : '#052e16';
      ctx.beginPath();
      ctx.arc(gx + 9, gy, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };

    for (const jn of CITY_TRAFFIC_INTERSECTIONS) {
      if (
        jn.xRight + 140 < railVisMinX ||
        jn.xLeft - 140 > railVisMaxX ||
        jn.yBot + 140 < railVisMinY ||
        jn.yTop - 140 > railVisMaxY
      ) {
        continue;
      }
      const hasNorthArm = !NO_NORTH_ARM_JUNCTION_IDS.has(jn.id);
      const hasSouthArm = !NO_SOUTH_ARM_JUNCTION_IDS.has(jn.id);
      const sigW = getApproachSignalState(jn, nowSec, 'W');
      const sigE = getApproachSignalState(jn, nowSec, 'E');
      const sigN = getApproachSignalState(jn, nowSec, 'N');
      const sigS = getApproachSignalState(jn, nowSec, 'S');
      const pedEw = getIntersectionPedestrianSignalState(
        jn,
        nowSec,
        'ew',
        crosswalkPushButtons[`${jn.id}_ew`]
      );
      const pedNs = getIntersectionPedestrianSignalState(
        jn,
        nowSec,
        'ns',
        crosswalkPushButtons[`${jn.id}_ns`]
      );
      const halfW = (jn.xRight - jn.xLeft) / 2;
      const halfH = (jn.yBot - jn.yTop) / 2;

      // Clear clean asphalt across the intersection box + existing crosswalk/stop-bar aprons
      // so NO dashed centerline, shoulder line, or drain bleeds underneath zebra stripes or stop bars
      if (jn.id.startsWith('skrz_')) {
        fillPolishSurface(ctx, jn.xLeft - 46, jn.yTop + 8, 48, jn.yBot - jn.yTop - 16, 'urban_asphalt', railVisMinX, railVisMaxX, railVisMinY, railVisMaxY);
        fillPolishSurface(ctx, jn.xRight - 2, jn.yTop + 8, 48, jn.yBot - jn.yTop - 16, 'urban_asphalt', railVisMinX, railVisMaxX, railVisMinY, railVisMaxY);
        fillPolishSurface(ctx, jn.xLeft + 8, jn.yTop - 46, jn.xRight - jn.xLeft - 16, 48, 'urban_asphalt', railVisMinX, railVisMaxX, railVisMinY, railVisMaxY);
        fillPolishSurface(ctx, jn.xLeft + 8, jn.yBot - 2, jn.xRight - jn.xLeft - 16, 48, 'urban_asphalt', railVisMinX, railVisMaxX, railVisMinY, railVisMaxY);
      } else {
        fillPolishSurface(
          ctx,
          jn.xLeft - 46,
          jn.yTop + 8,
          jn.xRight - jn.xLeft + 92,
          jn.yBot - jn.yTop - 16,
          'urban_asphalt',
          railVisMinX,
          railVisMaxX,
          railVisMinY,
          railVisMaxY
        );
        const vertClearTop = hasNorthArm ? jn.yTop - 46 : jn.yTop + 2;
        const vertClearBot = hasSouthArm ? jn.yBot + 46 : jn.yBot - 2;
        fillPolishSurface(
          ctx,
          jn.xLeft + 2,
          vertClearTop,
          jn.xRight - jn.xLeft - 4,
          vertClearBot - vertClearTop,
          'urban_asphalt',
          railVisMinX,
          railVisMaxX,
          railVisMinY,
          railVisMaxY
        );
        // Also clear P-4 approach centerline bands on existing arms
        fillPolishSurface(ctx, jn.xLeft - 116, jn.yCenter - 6, 70, 12, 'urban_asphalt', railVisMinX, railVisMaxX, railVisMinY, railVisMaxY);
        fillPolishSurface(ctx, jn.xRight + 46, jn.yCenter - 6, 70, 12, 'urban_asphalt', railVisMinX, railVisMaxX, railVisMinY, railVisMaxY);
        if (hasNorthArm) {
          fillPolishSurface(ctx, jn.xCenter - 6, jn.yTop - 116, 12, 70, 'urban_asphalt', railVisMinX, railVisMaxX, railVisMinY, railVisMaxY);
        }
        if (hasSouthArm) {
          fillPolishSurface(ctx, jn.xCenter - 6, jn.yBot + 46, 12, 70, 'urban_asphalt', railVisMinX, railVisMaxX, railVisMinY, railVisMaxY);
        }
      }

      // P-10 Zebra Crosswalks strictly on EXISTING arms, flush along sidewalk curb & completely clear of paving
      ctx.fillStyle = 'rgba(248, 250, 252, 0.84)';
      for (let py = jn.yTop + 12; py < jn.yBot - 12; py += 20) {
        ctx.fillRect(jn.xLeft - 28, py, 20, 9);
        ctx.fillRect(jn.xRight + 8, py, 20, 9);
      }
      for (let px = jn.xLeft + 12; px < jn.xRight - 12; px += 20) {
        if (hasNorthArm) {
          ctx.fillRect(px, jn.yTop - 28, 9, 20);
        }
        if (hasSouthArm) {
          ctx.fillRect(px, jn.yBot + 8, 9, 20);
        }
      }

      // P-4 Double solid white centerlines on existing approaches cleanly BEFORE P-12 stop bars
      ctx.fillStyle = 'rgba(248, 250, 252, 0.88)';
      ctx.fillRect(jn.xLeft - 114, jn.yCenter - 3.5, 68, 2);
      ctx.fillRect(jn.xLeft - 114, jn.yCenter + 1.5, 68, 2);
      ctx.fillRect(jn.xRight + 46, jn.yCenter - 3.5, 68, 2);
      ctx.fillRect(jn.xRight + 46, jn.yCenter + 1.5, 68, 2);
      if (hasNorthArm) {
        ctx.fillRect(jn.xCenter - 3.5, jn.yTop - 114, 2, 68);
        ctx.fillRect(jn.xCenter + 1.5, jn.yTop - 114, 2, 68);
      }
      if (hasSouthArm) {
        ctx.fillRect(jn.xCenter - 3.5, jn.yBot + 46, 2, 68);
        ctx.fillRect(jn.xCenter + 1.5, jn.yBot + 46, 2, 68);
      }

      // P-8 multi-directional lane arrows aligned with right-hand Polish traffic lanes
      ctx.save();
      ctx.fillStyle = 'rgba(248, 250, 252, 0.76)';
      ctx.font = '900 17px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('→↳', jn.xLeft - 80, jn.yBot - halfH * 0.5);
      ctx.fillText('←↰', jn.xRight + 80, jn.yTop + halfH * 0.5);
      if (hasNorthArm) {
        ctx.fillText('↓', jn.xLeft + halfW * 0.5, jn.yTop - 80);
      }
      if (hasSouthArm) {
        ctx.fillText('↑↱', jn.xRight - halfW * 0.5, jn.yBot + 80);
      }
      ctx.restore();

      // White stop lines (P-12) positioned cleanly BEFORE each P-10 crosswalk (never inside sidewalks!)
      ctx.fillStyle = 'rgba(248,250,252,0.92)';
      ctx.fillRect(jn.xLeft - 38, jn.yCenter + 4, 4.5, halfH - 12);
      ctx.fillRect(jn.xRight + 33.5, jn.yTop + 8, 4.5, halfH - 12);
      if (hasNorthArm) {
        ctx.fillRect(jn.xLeft + 8, jn.yTop - 38, halfW - 12, 4.5);
      }
      if (hasSouthArm) {
        ctx.fillRect(jn.xCenter + 4, jn.yBot + 33.5, halfW - 12, 4.5);
      }

      const sigGlowColor = (c: SignalColor) =>
        c === 'green'
          ? 'rgba(34,197,94,0.2)'
          : c === 'yellow' || c === 'red_yellow'
            ? 'rgba(250,204,21,0.2)'
            : 'rgba(239,68,68,0.2)';

      // Subtle glowing light pool on asphalt matching exact P-12 stop bar
      ctx.save();
      ctx.fillStyle = sigGlowColor(sigW.straight);
      ctx.fillRect(jn.xLeft - 42, jn.yCenter + 2, 8, halfH - 8);
      ctx.fillStyle = sigGlowColor(sigE.straight);
      ctx.fillRect(jn.xRight + 34, jn.yTop + 6, 8, halfH - 8);
      if (hasNorthArm) {
        ctx.fillStyle = sigGlowColor(sigN.straight);
        ctx.fillRect(jn.xLeft + 6, jn.yTop - 42, halfW - 8, 8);
      }
      if (hasSouthArm) {
        ctx.fillStyle = sigGlowColor(sigS.straight);
        ctx.fillRect(jn.xCenter + 2, jn.yBot + 34, halfW - 8, 8);
      }
      ctx.restore();

      // Overhead cantilevered horizontal S-1 gantry
      if (jn.hasOverheadGantry) {
        drawHorizontalGantryHead(jn.xLeft - 24, jn.yCenter + halfH * 0.45, jn.xLeft - 2, sigW.straight);
        drawHorizontalGantryHead(jn.xRight + 24, jn.yCenter - halfH * 0.45, jn.xRight + 2, sigE.straight);
      }

      // Directional multi-lens S-3 + S-1 + S-2 heads mounted on sidewalk corners outside crosswalks
      drawDirectionalApproachSignal(jn.xLeft - 18, jn.yBot + 18, 'W', sigW.straight, sigW.left, sigW.s2RightArrow);
      drawDirectionalApproachSignal(jn.xRight + 18, jn.yTop - 18, 'E', sigE.straight, sigE.left, sigE.s2RightArrow);
      if (hasNorthArm) {
        drawDirectionalApproachSignal(jn.xLeft - 18, jn.yTop - 18, 'N', sigN.straight, sigN.left, sigN.s2RightArrow);
      }
      if (hasSouthArm) {
        drawDirectionalApproachSignal(jn.xRight + 18, jn.yBot + 18, 'S', sigS.straight, sigS.left, sigS.s2RightArrow);
      }

      // S-5 pedestrian signals + digital countdown + push-button boxes at crosswalk corners
      if (jn.hasPedestrianCountdown) {
        drawPedestrianS5Head(jn.xLeft - 36, jn.yTop - 14, pedEw, true);
        drawPedestrianS5Head(jn.xRight + 36, jn.yBot + 14, pedEw, true);
        if (hasNorthArm) {
          drawPedestrianS5Head(jn.xRight + 36, jn.yTop - 14, pedNs, true);
        }
        if (hasSouthArm) {
          drawPedestrianS5Head(jn.xLeft - 36, jn.yBot + 14, pedNs, true);
        }
      }
    }
  }

  // Street banner labels
  ctx.save();
  ctx.fillStyle = 'rgba(255,255,255,0.13)';
  ctx.font = '800 18px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('ALEJA SALONÓW', 1190 + MC_DX, 482 + MC_DY);
  ctx.fillText('ALEJA WSCHODNIA · PARK & SKYLINE', 3120 + MC_DX, 482 + MC_DY);
  ctx.fillText('ALEJA SZPITALNA · KOMENDA & RESTAURACJE', 4940 + MC_DX, 482 + MC_DY);
  ctx.fillText('BULWAR POŁUDNIOWY · KLUBY & MARINA', 1420 + MC_DX, 1112 + MC_DY);
  ctx.fillText('BULWAR WSCHODNI · APARTAMENTY & LOFTS', 4020 + MC_DX, 1112 + MC_DY);
  ctx.fillText('ALEJA PARKOWA · BLOKI & DOMY', 1420 + MC_DX, 1758 + MC_DY);
  ctx.fillText('ALEJA WILLOWA · REZYDENCJE & PAŁAC', 4020 + MC_DX, 1758 + MC_DY);
  ctx.restore();

  // ========================
  // 3. ALL CITY, SHOPFRONT, VILLAGE & NOWE MIASTO PARKING LOTS (83 SPOTS TOTAL)
  // ========================
  for (const bay of WORLD_PARKING_BAYS) {
    const isCasinoBay = bay.id === 'bay_casino_vip';
    const isShopBay = Boolean(bay.isShopBay);
    ctx.fillStyle = isCasinoBay ? '#1f1627' : isShopBay ? '#2b3648' : '#334155';
    drawRoundedRect(ctx, bay.x, bay.y, bay.w, bay.h, 6);
    ctx.fill();
    ctx.strokeStyle = isCasinoBay
      ? isCasinoVipNight
        ? 'rgba(251, 191, 36, 0.85)'
        : 'rgba(248, 113, 113, 0.55)'
      : isShopBay
        ? 'rgba(52, 211, 153, 0.5)'
        : 'rgba(56, 189, 248, 0.4)';
    ctx.lineWidth = isCasinoBay ? 2.2 : 1.5;
    ctx.stroke();

    ctx.strokeStyle = isCasinoBay ? 'rgba(253, 224, 71, 0.72)' : 'rgba(248,250,252,0.68)';
    ctx.lineWidth = 2;
    const stepX = bay.w / Math.max(1, bay.spots);
    for (let i = 0; i <= bay.spots; i++) {
      const lx = bay.x + i * stepX;
      ctx.beginPath();
      ctx.moveTo(lx, bay.y + 6);
      ctx.lineTo(lx, bay.y + bay.h - 14);
      ctx.stroke();
    }

    ctx.fillStyle = isCasinoBay ? '#fde047' : isShopBay ? '#a7f3d0' : 'rgba(224, 242, 254, 0.82)';
    ctx.font = '800 9px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(isCasinoBay ? `📹 ${bay.label}` : `🅿️ ${bay.label}`, bay.x + bay.w / 2, bay.y + bay.h - 4);
  }

  // Roadside forest rest areas & parking lots (Zajazdy leśne i parkingi leśne)
  drawForestRestAreas(ctx, lighting, railVisMinX, railVisMaxX, railVisMinY, railVisMaxY);

  // Casino Royal VIP Valet Apron (directly behind Kasyno Royal, 3 exotic spots 00:00-03:00!)
  {
    const vr = CASINO_VALET_PARKING_RECT;
    ctx.fillStyle = '#1f1022';
    drawRoundedRect(ctx, vr.x, vr.y, vr.w, vr.h, 6);
    ctx.fill();
    ctx.strokeStyle = isCasinoVipNight ? '#fbbf24' : 'rgba(248, 113, 113, 0.6)';
    ctx.lineWidth = 2.2;
    ctx.stroke();
    // 3 VIP Valet horizontal stall markings
    ctx.strokeStyle = 'rgba(253, 224, 71, 0.55)';
    ctx.lineWidth = 1.6;
    for (const dx of [89, 178]) {
      ctx.beginPath();
      ctx.moveTo(vr.x + dx, vr.y + 8);
      ctx.lineTo(vr.x + dx, vr.y + vr.h - 14);
      ctx.stroke();
    }
    ctx.fillStyle = isCasinoVipNight ? '#fde047' : '#fca5a5';
    ctx.font = '800 8.5px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(
      isCasinoVipNight
        ? '📹 VIP VALET KASYNO · AKTYWNE 00:00–03:00 · 12 CCTV'
        : '📹 VIP VALET KASYNO · TYLKO 00:00–03:00 · 12 CCTV',
      vr.x + vr.w / 2,
      vr.y + vr.h - 4
    );
  }

  for (const spot of PARKING_SPOTS) {
    if (spot.horizontal) continue;
    ctx.fillStyle = spot.isCasinoVip ? '#f59e0b' : '#94a3b8';
    drawRoundedRect(ctx, spot.x - 20, spot.y - 52, 40, 6, 2);
    ctx.fill();
  }

  // Huge Suburban Car Meet Parking Lot (S8 East)
  {
    const cml = CAR_MEET_PARKING_RECT;
    const cmAccess = CAR_MEET_ACCESS_ROAD_RECT;
    if (
      cml.x + cml.w >= railVisMinX &&
      cml.x <= railVisMaxX &&
      cml.y + cml.h + 120 >= railVisMinY &&
      cml.y <= railVisMaxY
    ) {
      const isMeetActive = carMeetPhase !== 'daytime';
      const isPeak = carMeetPhase === 'weekend_peak';

      // Access road connecting S8 to parking plaza
      ctx.fillStyle = '#2a3342';
      ctx.fillRect(cmAccess.x, cmAccess.y, cmAccess.w, cmAccess.h + 8);
      ctx.strokeStyle = 'rgba(248, 250, 252, 0.55)';
      ctx.lineWidth = 2;
      ctx.setLineDash([12, 10]);
      ctx.beginPath();
      ctx.moveTo(cmAccess.x + cmAccess.w / 2, cmAccess.y + 6);
      ctx.lineTo(cmAccess.x + cmAccess.w / 2, cmAccess.y + cmAccess.h);
      ctx.stroke();
      ctx.setLineDash([]);

      // Main giant tarmac lot
      ctx.fillStyle = isMeetActive ? '#1c2432' : '#2c3545';
      drawRoundedRect(ctx, cml.x, cml.y, cml.w, cml.h, 14);
      ctx.fill();
      ctx.strokeStyle = isPeak
        ? 'rgba(245, 158, 11, 0.9)'
        : isMeetActive
          ? 'rgba(56, 189, 248, 0.78)'
          : 'rgba(148, 163, 184, 0.45)';
      ctx.lineWidth = isMeetActive ? 3.2 : 2;
      ctx.stroke();

      // Painted parking stalls
      for (const bay of CAR_MEET_BAY_SPECS) {
        ctx.strokeStyle = bay.isVipCenterRow && isMeetActive
          ? 'rgba(251, 191, 36, 0.72)'
          : 'rgba(226, 232, 240, 0.48)';
        ctx.lineWidth = bay.isVipCenterRow ? 2 : 1.5;
        ctx.strokeRect(bay.x - bay.w / 2 - 4, bay.y - bay.h / 2 - 3, bay.w + 8, bay.h + 6);
      }

      // Central Player Showcase VIP Pad
      const vip = CAR_MEET_PLAYER_VIP_SPOT;
      ctx.save();
      ctx.fillStyle = isPeak
        ? 'rgba(245, 158, 11, 0.14)'
        : isMeetActive
          ? 'rgba(56, 189, 248, 0.12)'
          : 'rgba(148, 163, 184, 0.08)';
      drawRoundedRect(ctx, vip.x - 95, vip.y - 54, 190, 108, 10);
      ctx.fill();
      ctx.strokeStyle = isPeak
        ? 'rgba(251, 191, 36, 0.85)'
        : isMeetActive
          ? 'rgba(56, 189, 248, 0.75)'
          : 'rgba(148, 163, 184, 0.4)';
      ctx.setLineDash([8, 6]);
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = isPeak ? '#fde047' : isMeetActive ? '#7dd3fc' : '#cbd5e1';
      ctx.font = '800 10px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(
        isPeak
          ? '👑 STREFA POKAZOWA VIP · MEGA ZLOT'
          : isMeetActive
            ? '🏁 STREFA POKAZOWA ZLOTU'
            : '🅿️ MIEJSCE POSTOJOWE',
        vip.x,
        vip.y + 44
      );
      ctx.restore();

      // Header sign / asphalt lettering
      ctx.save();
      ctx.fillStyle = isPeak ? '#fbbf24' : isMeetActive ? '#38bdf8' : 'rgba(226,232,240,0.75)';
      ctx.font = '900 14px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(
        isPeak
          ? '🏁 WIELKI PARKING S8 · WEEKENDOWY MEGA ZLOT (19:00–03:00)'
          : isMeetActive
            ? '🏁 WIELKI PARKING S8 · NOCNY ZLOT SAMOCHODÓW (18:00–01:00)'
            : '🅿️ WIELKI PARKING PODMIEJSKI S8 · ZLOTY WIECZORAMI OD 18:00',
        cml.x + cml.w / 2,
        cml.y + 26
      );
      ctx.restore();

      // Night floodlight poles & glowing cones during active meets
      const floodPoles = [
        { x: cml.x + 120, y: cml.y + 90 },
        { x: cml.x + cml.w - 120, y: cml.y + 90 },
        { x: cml.x + 120, y: cml.y + cml.h - 90 },
        { x: cml.x + cml.w - 120, y: cml.y + cml.h - 90 },
        { x: cml.x + cml.w / 2, y: cml.y + 115 },
      ];
      for (const fp of floodPoles) {
        if (isMeetActive || lighting.isNight) {
          const glowR = isPeak ? 235 : 175;
          const grad = ctx.createRadialGradient(fp.x, fp.y, 6, fp.x, fp.y, glowR);
          grad.addColorStop(
            0,
            isPeak ? 'rgba(251, 191, 36, 0.34)' : 'rgba(56, 189, 248, 0.25)'
          );
          grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(fp.x, fp.y, glowR, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.arc(fp.x, fp.y, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = isMeetActive ? '#fef08a' : '#64748b';
        ctx.beginPath();
        ctx.arc(fp.x, fp.y, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // Off-City Race Track („Bursztyn Ring”) — South-West Rural Plains
  {
    const rtz = RACE_TRACK_ZONE_BOUNDS;
    if (
      rtz.x + rtz.w + 250 >= railVisMinX &&
      rtz.x - 250 <= railVisMaxX &&
      rtz.y + rtz.h + 250 >= railVisMinY &&
      rtz.y - 250 <= railVisMaxY
    ) {
      // Access road from DW-400 to Paddock
      const acc = RACE_TRACK_ACCESS_ROAD_RECT;
      ctx.fillStyle = '#334155';
      ctx.fillRect(acc.x, acc.y, acc.w, acc.h + 12);
      ctx.strokeStyle = 'rgba(248, 250, 252, 0.55)';
      ctx.lineWidth = 2;
      ctx.setLineDash([16, 14]);
      ctx.beginPath();
      ctx.moveTo(acc.x + acc.w / 2, acc.y + 8);
      ctx.lineTo(acc.x + acc.w / 2, acc.y + acc.h);
      ctx.stroke();
      ctx.setLineDash([]);

      // Paddock & Pit Apron
      const pad = RACE_TRACK_PADDOCK_RECT;
      const apron = RACE_TRACK_PIT_APRON_RECT;
      ctx.fillStyle = '#2d3748';
      drawRoundedRect(ctx, pad.x, pad.y, pad.w, pad.h, 14);
      ctx.fill();
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.fillStyle = '#313b4b';
      ctx.fillRect(apron.x, apron.y, apron.w, apron.h);

      // Paddock parking bays & pit markings
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.42)';
      ctx.lineWidth = 1.6;
      for (let bx = pad.x + 110; bx <= pad.x + pad.w - 140; bx += 130) {
        ctx.strokeRect(bx, pad.y + 115, 76, 48);
      }
      ctx.fillStyle = '#fde047';
      ctx.font = '900 13px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(
        '🏁 PADDOCK · TOR WYŚCIGOWY „BURSZTYN RING” · JAZDA NA WŁASNE RYZYKO (BRAK AC)',
        pad.x + pad.w / 2,
        pad.y + 34
      );

      // Closed-loop racing circuit spline (tire wall, gravel trap, kerbs, racing asphalt)
      const traceLoop = () => {
        ctx.beginPath();
        for (let i = 0; i < RACE_TRACK_SAMPLES.length; i++) {
          const p = RACE_TRACK_SAMPLES[i];
          if (i === 0) ctx.moveTo(p.x, p.y);
          else ctx.lineTo(p.x, p.y);
        }
        ctx.closePath();
      };

      ctx.save();
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';

      // Outer & inner red/white tire barrier lip
      traceLoop();
      ctx.strokeStyle = '#b91c1c';
      ctx.lineWidth = RACE_TRACK_GRAVEL_HALF_W * 2 + 18;
      ctx.stroke();
      traceLoop();
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = RACE_TRACK_GRAVEL_HALF_W * 2 + 12;
      ctx.setLineDash([28, 28]);
      ctx.stroke();
      ctx.setLineDash([]);

      // Gravel runoff beds
      traceLoop();
      ctx.strokeStyle = '#a89f91';
      ctx.lineWidth = RACE_TRACK_GRAVEL_HALF_W * 2;
      ctx.stroke();

      // Kerbs (red & white alternating)
      traceLoop();
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = RACE_TRACK_KERB_HALF_W * 2;
      ctx.stroke();
      traceLoop();
      ctx.strokeStyle = '#dc2626';
      ctx.lineWidth = RACE_TRACK_KERB_HALF_W * 2;
      ctx.setLineDash([26, 26]);
      ctx.stroke();
      ctx.setLineDash([]);

      // Racing tarmac
      traceLoop();
      ctx.strokeStyle = '#242c38';
      ctx.lineWidth = RACE_TRACK_ASPHALT_HALF_W * 2;
      ctx.stroke();

      // Clean white track edges
      traceLoop();
      ctx.strokeStyle = 'rgba(248, 250, 252, 0.72)';
      ctx.lineWidth = RACE_TRACK_ASPHALT_HALF_W * 2 - 8;
      ctx.stroke();
      traceLoop();
      ctx.strokeStyle = '#242c38';
      ctx.lineWidth = RACE_TRACK_ASPHALT_HALF_W * 2 - 14;
      ctx.stroke();

      // Start / Finish checkered gantry & grid boxes
      const sf = RACE_TRACK_SAMPLES[0];
      if (sf) {
        ctx.save();
        ctx.translate(sf.x, sf.y);
        ctx.rotate(sf.angle);
        const sq = 12;
        const rows = Math.floor((RACE_TRACK_ASPHALT_HALF_W * 2 - 12) / sq);
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < 2; c++) {
            ctx.fillStyle = (r + c) % 2 === 0 ? '#ffffff' : '#090d16';
            ctx.fillRect(
              -sq + c * sq,
              -RACE_TRACK_ASPHALT_HALF_W + 6 + r * sq,
              sq,
              sq
            );
          }
        }
        // Grid boxes behind start/finish line
        ctx.strokeStyle = 'rgba(250, 204, 21, 0.78)';
        ctx.lineWidth = 2;
        for (let g = 0; g < 5; g++) {
          const gx = -46 - g * 58;
          const gy = g % 2 === 0 ? -28 : 18;
          ctx.strokeRect(gx - 22, gy - 12, 44, 24);
        }
        // Overhead bridge gantry
        ctx.fillStyle = '#0f172a';
        drawRoundedRect(ctx, -14, -RACE_TRACK_ASPHALT_HALF_W - 14, 28, RACE_TRACK_ASPHALT_HALF_W * 2 + 28, 6);
        ctx.fill();
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.restore();
      }
      ctx.restore();

      // Track Office & Rental Garages Buildings
      const off = RACE_TRACK_OFFICE_RECT;
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      drawRoundedRect(ctx, off.x + 6, off.y + 6, off.w, off.h, 10);
      ctx.fill();
      ctx.fillStyle = '#1e293b';
      drawRoundedRect(ctx, off.x, off.y, off.w, off.h, 10);
      ctx.fill();
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 2.6;
      ctx.stroke();
      ctx.fillStyle = '#f8fafc';
      ctx.font = '900 13px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('🎟️ BIURO TORU & KASA OKRĄŻEŃ', off.x + off.w / 2, off.y + off.h / 2 - 4);
      ctx.fillStyle = '#fde047';
      ctx.font = '800 10px "Plus Jakarta Sans", sans-serif';
      ctx.fillText('BILETY · WYŚCIGI · PIT-STOP BEZ AC', off.x + off.w / 2, off.y + off.h / 2 + 15);

      const gar = RACE_TRACK_GARAGE_RECT;
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      drawRoundedRect(ctx, gar.x + 6, gar.y + 6, gar.w, gar.h, 10);
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      drawRoundedRect(ctx, gar.x, gar.y, gar.w, gar.h, 10);
      ctx.fill();
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2.6;
      ctx.stroke();
      ctx.fillStyle = '#e0f2fe';
      ctx.font = '900 13px "Plus Jakarta Sans", sans-serif';
      ctx.fillText('🏎️ BOKSY WYNAJMU AUT TOROWYCH', gar.x + gar.w / 2, gar.y + gar.h / 2 - 4);
      ctx.fillStyle = '#7dd3fc';
      ctx.font = '800 10px "Plus Jakarta Sans", sans-serif';
      ctx.fillText('BMW M3 DRIFT · RS 3 · A45 S · GT3 · PISTA', gar.x + gar.w / 2, gar.y + gar.h / 2 + 15);
    }
  }

  // Dark side alleys & hiding spots across the city
  drawHidingAlleys(ctx, nowSec, activeHidingAlleyId);

  // ========================
  // 4. DOM RODZICÓW (ALWAYS VISITABLE), 18 RESIDENTIAL PROPERTIES, SERVICES & DEALERSHIPS
  // ========================
  const isInsideParentsHome = enteredHomeLayout?.buildingId === PARENTS_HOME_ID;
  const isParentsActiveHome = activeHomeKey === PARENTS_HOME_ID;
  drawHomeInterior(
    ctx,
    PARENTS_HOME_WORLD_LAYOUT,
    homeSearchWarrantActive && isParentsActiveHome
      ? 1.15
      : isInsideParentsHome
        ? Math.max(0.85, player.doorAngle)
        : nearbyHomeDoorwayId === PARENTS_HOME_ID
          ? 0.72
          : player.doorAngle,
    lighting,
    nowSec,
    isInsideParentsHome && nearHomeFridge,
    isInsideParentsHome && nearHomeBed,
    isParentsActiveHome ? tableCash : 0,
    isInsideParentsHome && nearHomeTable,
    {
      isActiveHome: isParentsActiveHome,
      isAccessible: accessibleHomeSet.has(PARENTS_HOME_ID),
      isEntered: isInsideParentsHome,
      nearHomeWc: isInsideParentsHome && nearHomeWc,
    }
  );

  // Visual 2D Police Raid inside player's active home when Court Search Warrant is active
  if (homeSearchWarrantActive) {
    const raidLayout =
      activeHomeKey && activeHomeKey !== PARENTS_HOME_ID
        ? getHomeLayoutForPropertyId(activeHomeKey as PropertyId)
        : PARENTS_HOME_WORLD_LAYOUT;
    const rb = raidLayout.bounds;
    const officers = [
      { x: raidLayout.hallwayPos.x - 24, y: raidLayout.hallwayPos.y, phase: 0 },
      { x: raidLayout.tableHotspotPos.x + 65, y: raidLayout.tableHotspotPos.y - 12, phase: 1.8 },
    ];
    for (const off of officers) {
      const ox = off.x + Math.sin(nowSec * 2 + off.phase) * 6;
      const oy = off.y + Math.cos(nowSec * 1.6 + off.phase) * 4;
      ctx.save();
      ctx.translate(ox, oy);
      ctx.fillStyle = '#0f274a';
      drawRoundedRect(ctx, -11, -7, 22, 14, 5);
      ctx.fill();
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.fillStyle = '#1e3a8a';
      ctx.beginPath();
      ctx.arc(0, 0, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#facc15';
      ctx.fillRect(-2, -6, 4, 2);
      ctx.restore();
    }

    // Flashing red/blue warrant banner above active home
    ctx.save();
    const isRed = Math.floor(nowSec * 6) % 2 === 0;
    const bw = 195;
    const bx = rb.x + rb.w / 2 - bw / 2;
    const by = rb.y - 14;
    ctx.fillStyle = isRed ? 'rgba(220, 38, 38, 0.92)' : 'rgba(37, 99, 235, 0.92)';
    drawRoundedRect(ctx, bx, by, bw, 24, 7);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 11px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('🚨 PRZESZUKANIE · NAKAZ SĄDU', rb.x + rb.w / 2, by + 16);
    ctx.restore();

    // Parked police cruiser right outside active home curb
    drawPoliceCruiser(
      ctx,
      {
        active: true,
        x: raidLayout.curbPoint.x,
        y: raidLayout.doorSide === 'north' ? raidLayout.curbPoint.y - 26 : raidLayout.curbPoint.y + 30,
        lane: 0,
      },
      nowSec,
      true
    );
  }
  drawServiceBuildings(ctx, lighting);
  drawCivicAndRestaurantBuildings(ctx, lighting, nowSec);
  drawMegaGymBuilding(ctx, lighting, nowSec);
  drawSchoolCampusBuilding(ctx, lighting, nowSec);
  drawBusinessPlotsLayer(ctx, lighting, nowSec, businessState, nearbyBusinessPlotId);
  drawCustomPropertiesLayer(ctx, lighting, nowSec, customPropertiesState, nearbyCustomPlotId);
  drawExtraZabkaStores(ctx, lighting, currentTimeMinutes);
  drawCityResidentialBuildings(
    ctx,
    lighting,
    nowSec,
    nearbyResidentialBuildingId,
    propertyId,
    activeHomeKey,
    accessibleHomeSet,
    enteredHomeLayout,
    nearbyHomeDoorwayId,
    nearHomeFridge,
    nearHomeBed,
    tableCash,
    nearHomeTable,
    player.doorAngle,
    nearHomeWc
  );
  drawEnterableDoorways(ctx, nearbyDoorwayBuildingId, activeInteriorBuilding?.id ?? null, nowSec, currentTimeMinutes);
  if (activeInteriorBuilding) {
    drawEnterableBuildingInterior(ctx, activeInteriorBuilding, nowSec, mordVisual, nearBuildingWc);
  }

  // Draw Cygan NPC in the dark back-alley behind Żabka
  {
    ctx.save();
    ctx.translate(CYGAN_NPC_POS.x, CYGAN_NPC_POS.y);
    if (cyganPresent) {
      // Subtle interaction ring when player approaches
      if (nearCyganAlley) {
        ctx.strokeStyle = `rgba(168, 85, 247, ${0.55 + Math.sin(nowSec * 5) * 0.28})`;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(0, 0, 22, 0, Math.PI * 2);
        ctx.stroke();
      }
      // Shadow
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.beginPath();
      ctx.ellipse(1, 3, 11, 13, 0, 0, Math.PI * 2);
      ctx.fill();
      // Subtle idle sway + dark bomber/hoodie shoulders
      const sway = Math.sin(nowSec * 2.1) * 0.6;
      ctx.fillStyle = '#18181b';
      drawRoundedRect(ctx, -11, -7 + sway, 22, 14, 6);
      ctx.fill();
      ctx.strokeStyle = '#a855f7';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      // Gold chain detail
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(0, 2 + sway, 4, 0.2, Math.PI - 0.2);
      ctx.stroke();
      // Head + dark hair + sunglasses
      ctx.fillStyle = '#c68642';
      ctx.beginPath();
      ctx.arc(0, sway, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#09090b';
      ctx.beginPath();
      ctx.arc(0, -2 + sway, 6.5, Math.PI, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(-5, 1 + sway, 10, 2.5); // sunglasses

      // Overhead NPC nameplate
      ctx.fillStyle = 'rgba(9, 13, 22, 0.9)';
      drawRoundedRect(ctx, -56, -32, 112, 18, 6);
      ctx.fill();
      ctx.strokeStyle = nearCyganAlley ? 'rgba(192, 132, 252, 0.9)' : 'rgba(100, 116, 139, 0.7)';
      ctx.lineWidth = 1.1;
      ctx.stroke();
      ctx.fillStyle = '#f8fafc';
      ctx.font = '800 9.5px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('🕶️ Cygan (Zaułek)', 0, -20);
    } else {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
      drawRoundedRect(ctx, -58, -10, 116, 18, 6);
      ctx.fill();
      ctx.fillStyle = '#94a3b8';
      ctx.font = '700 8.5px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Zaułek (18:00–04:00)', 0, 2);
    }
    ctx.restore();
  }

  for (const dealer of LIVE_DEALERSHIPS) {
    if (activeInteriorBuilding?.id === dealer.id) {
      // Player is physically inside this dealership — draw only its exterior customer apron so roof doesn't cover interior
      ctx.fillStyle = '#334155';
      ctx.fillRect(dealer.rect.x + 6, 636 + MC_DY, dealer.rect.w - 12, 74);
      continue;
    }
    drawDealershipBuilding(ctx, dealer, lighting, nearbyDealershipId === dealer.id);
  }

  // Draw the 3 Auto Komisy & 1 Large Car Parking Lot with display vehicles
  for (const lot of AUTO_LOTS) {
    const r = lot.rect;
    if (
      r.x + r.w < camX - cw / Math.max(0.15, scale) - 240 ||
      r.x > camX + cw / Math.max(0.15, scale) + 240 ||
      r.y + r.h < camY - chH / Math.max(0.15, scale) - 240 ||
      r.y > camY + chH / Math.max(0.15, scale) + 240
    ) {
      continue;
    }
    const isNearLot = nearbyAutoLotId === lot.id;

    // Paved lot surface & border
    ctx.save();
    ctx.fillStyle = '#1e293b';
    drawRoundedRect(ctx, r.x, r.y, r.w, r.h, 12);
    ctx.fill();
    ctx.strokeStyle = isNearLot ? '#34d399' : lot.accentHex;
    ctx.lineWidth = isNearLot ? 3.5 : 2.2;
    ctx.stroke();

    // Parking bay markings
    ctx.strokeStyle = 'rgba(248, 250, 252, 0.25)';
    ctx.lineWidth = 1.4;
    for (const slot of lot.carSlots) {
      ctx.strokeRect(slot.x - 24, slot.y - 36, 48, 72);
    }

    // Center aisle / driveway guide strip
    ctx.fillStyle = 'rgba(148, 163, 184, 0.14)';
    ctx.fillRect(r.x + 18, r.y + r.h / 2 - 28, r.w - 36, 56);

    // Header banner on the lot
    ctx.fillStyle = 'rgba(9, 13, 22, 0.88)';
    drawRoundedRect(ctx, r.x + r.w / 2 - 190, r.y + r.h / 2 - 16, 380, 32, 8);
    ctx.fill();
    ctx.strokeStyle = lot.accentHex;
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.fillStyle = '#f8fafc';
    ctx.font = '800 11px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(
      lot.isPublicParkingLot
        ? `🅿️ ${lot.shortName.toUpperCase()} · OGLĄDANIE I WSIADANIE`
        : `🏬 ${lot.name.toUpperCase()} · GOTÓWKA / RATY ONLINE`,
      r.x + r.w / 2,
      r.y + r.h / 2 + 4
    );

    // Sales Booth / Caretaker Cabin
    const off = lot.officeRect;
    ctx.fillStyle = '#0f172a';
    drawRoundedRect(ctx, off.x, off.y, off.w, off.h, 8);
    ctx.fill();
    ctx.strokeStyle = lot.accentHex;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '800 8.5px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(lot.isPublicParkingLot ? 'OCHRONA PLACU' : 'BIURO KOMISU', off.x + off.w / 2, off.y + off.h / 2 + 3);

    // Owner / Caretaker NPC standing near office
    const ox = lot.walkPoint.x;
    const oy = lot.walkPoint.y;
    ctx.fillStyle = '#0f172a';
    drawRoundedRect(ctx, ox - 9, oy - 6, 18, 12, 5);
    ctx.fill();
    ctx.fillStyle = '#f1c27d';
    ctx.beginPath();
    ctx.arc(ox, oy, 5.2, 0, Math.PI * 2);
    ctx.fill();

    // Render all unsold vehicles parked on this lot
    const lotVehicles = usedCarMarket?.lots?.[lot.id] || [];
    for (const lv of lotVehicles) {
      if (lv.sold) continue;
      const isTarget = nearbyLotVehicleId === lv.id;
      if (isTarget) {
        ctx.strokeStyle = '#34d399';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(lv.x, lv.y, 40, 0, Math.PI * 2);
        ctx.stroke();
      }
      drawTopDownCar(ctx, {
        x: lv.x,
        y: lv.y,
        length: 64,
        width: 30,
        angle: lv.angle,
        paintHex: lv.config.paintHex,
        carClass: lv.config.bodyType === 'suv' || lv.config.bodyType === 'boxy_suv' || Boolean(lv.config.isDeliveryVan) ? 'suv' : 'sedan',
        headlightsOn: isTarget,
        braking: false,
      });
      if (isTarget) {
        ctx.fillStyle = 'rgba(9, 13, 22, 0.92)';
        drawRoundedRect(ctx, lv.x - 76, lv.y - 54, 152, 22, 6);
        ctx.fill();
        ctx.strokeStyle = '#34d399';
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.fillStyle = '#f8fafc';
        ctx.font = '800 9px "Plus Jakarta Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(
          `${lv.brand} ${lv.modelName} (${lv.year}) · ${Math.round(lv.cashPricePln / 1000)} tys.`,
          lv.x,
          lv.y - 40
        );
      }
    }
    ctx.restore();
  }

  // ========================
  // 4A. DZIUPLA PASERÓW — DRIVE-IN DROP-OFF BAY & UNLIMITED GARAGE ENTRANCE
  // ========================
  {
    const bayX = 3206 + MC_DX;
    const bayY = 648 + MC_DY;
    const bayW = 204;
    const bayH = 58;
    const bayCenterX = bayX + bayW / 2;
    const bayCenterY = bayY + bayH / 2;

    ctx.save();
    // Asphalt drop-off pad right in front of CHOP_SHOP_DOCK_RECT
    ctx.fillStyle = nearDziuplaZone ? 'rgba(245, 158, 11, 0.24)' : 'rgba(15, 23, 42, 0.65)';
    drawRoundedRect(ctx, bayX, bayY, bayW, bayH, 10);
    ctx.fill();

    // Dashed amber hazard border
    ctx.strokeStyle = nearDziuplaZone
      ? '#fbbf24'
      : showDziuplaBeacon
        ? `rgba(249, 115, 22, ${0.65 + Math.sin(nowSec * 5) * 0.3})`
        : 'rgba(245, 158, 11, 0.72)';
    ctx.lineWidth = nearDziuplaZone || showDziuplaBeacon ? 3 : 2;
    ctx.setLineDash([8, 5]);
    drawRoundedRect(ctx, bayX, bayY, bayW, bayH, 10);
    ctx.stroke();
    ctx.setLineDash([]);

    // Open dark garage roll-up gate on the north wall of CHOP_SHOP_DOCK_RECT
    ctx.fillStyle = '#090d16';
    drawRoundedRect(ctx, bayCenterX - 42, CHOP_SHOP_DOCK_RECT.y - 4, 84, 16, 4);
    ctx.fill();
    ctx.strokeStyle = '#f97316';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Warm interior workshop glow spilling out of Dziupla garage gate
    const gateGlow = ctx.createRadialGradient(
      bayCenterX,
      CHOP_SHOP_DOCK_RECT.y + 4,
      6,
      bayCenterX,
      CHOP_SHOP_DOCK_RECT.y - 10,
      74
    );
    gateGlow.addColorStop(0, 'rgba(245, 158, 11, 0.36)');
    gateGlow.addColorStop(1, 'rgba(245, 158, 11, 0)');
    ctx.fillStyle = gateGlow;
    ctx.beginPath();
    ctx.arc(bayCenterX, CHOP_SHOP_DOCK_RECT.y - 4, 74, 0, Math.PI * 2);
    ctx.fill();

    // Pulsing guide ring when player is driving a stolen car
    if (showDziuplaBeacon) {
      const pulseR = 32 + ((nowSec * 36) % 44);
      const pulseAlpha = Math.max(0, 0.85 - ((nowSec * 36) % 44) / 50);
      ctx.strokeStyle = `rgba(251, 191, 36, ${pulseAlpha})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(bayCenterX, bayCenterY, pulseR, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Crisp bay signage
    ctx.fillStyle = 'rgba(9, 13, 22, 0.9)';
    drawRoundedRect(ctx, bayX + 8, bayY + 8, bayW - 16, 22, 6);
    ctx.fill();
    ctx.fillStyle = '#fbbf24';
    ctx.font = '900 10px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('🏚️ WJAZD DO DZIUPLI · SKUP 40%+', bayCenterX, bayY + 22);

    ctx.fillStyle = '#e2e8f0';
    ctx.font = '800 9px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(
      `MAGAZYN: ${dziuplaStoredCount} AUT (BEZ LIMITU ∞)`,
      bayCenterX,
      bayY + 46
    );
    ctx.restore();
  }

  // ========================
  // 4A1b. UBER DRIVER PASSENGER PICKUP & DROPOFF MARKER ON 2D MAP
  // ========================
  if (!activeInteriorBuilding && !isInsideHome && uberDriverRide) {
    const isPickupStage = uberDriverRide.stage === 'to_pickup';
    const tx = isPickupStage ? uberDriverRide.pickupX : uberDriverRide.dropoffX;
    const ty = isPickupStage ? uberDriverRide.pickupY : uberDriverRide.dropoffY;

    if (Math.abs(tx - camX) <= cw / scale + 260 && Math.abs(ty - camY) <= chH / scale + 260) {
      ctx.save();
      const pulse = (nowSec * 1.5) % 1;
      const ringR = 20 + pulse * 36;
      const ringAlpha = Math.max(0, 0.9 - pulse * 0.9);
      const accentRGB = isPickupStage ? '56, 189, 248' : '16, 185, 129';
      const accentHex = isPickupStage ? '#38bdf8' : '#10b981';

      // Pulsing Uber zone ring on ground
      ctx.fillStyle = `rgba(${accentRGB}, 0.22)`;
      ctx.beginPath();
      ctx.arc(tx, ty, 24, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = `rgba(${accentRGB}, ${ringAlpha})`;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.arc(tx, ty, ringR, 0, Math.PI * 2);
      ctx.stroke();

      if (isPickupStage) {
        // Draw waiting passenger NPC waving at the pickup location
        const waveAngle = Math.sin(nowSec * 6.5) * 0.45;
        ctx.save();
        ctx.translate(tx, ty);

        // Passenger shadow
        ctx.fillStyle = 'rgba(0,0,0,0.4)';
        ctx.beginPath();
        ctx.ellipse(0, 4, 11, 5, 0, 0, Math.PI * 2);
        ctx.fill();

        // Shoulders / torso
        ctx.fillStyle = uberDriverRide.shirtHex || '#0284c7';
        drawRoundedRect(ctx, -10, -7, 20, 14, 6);
        ctx.fill();
        ctx.strokeStyle = '#09090b';
        ctx.lineWidth = 1.8;
        ctx.stroke();

        // Waving right arm
        ctx.save();
        ctx.translate(10, -2);
        ctx.rotate(waveAngle);
        ctx.fillStyle = uberDriverRide.avatarColorHex || '#38bdf8';
        drawRoundedRect(ctx, 0, -3, 10, 5, 2.5);
        ctx.fill();
        ctx.restore();

        // Head
        ctx.fillStyle = '#fde68a';
        ctx.beginPath();
        ctx.arc(0, -3, 6.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#09090b';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        ctx.restore();
      } else {
        // Dropoff destination pin
        const bob = Math.sin(nowSec * 5) * 5;
        const pinTipY = ty - 4 + bob;
        const pinHeadY = pinTipY - 26;
        ctx.fillStyle = '#10b981';
        ctx.strokeStyle = '#09090b';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(tx, pinTipY);
        ctx.bezierCurveTo(tx - 16, pinTipY - 12, tx - 17, pinHeadY - 14, tx, pinHeadY - 14);
        ctx.bezierCurveTo(tx + 17, pinHeadY - 14, tx + 16, pinTipY - 12, tx, pinTipY);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }

      // Floating Uber label above pickup passenger or dropoff pin
      const tagText = isPickupStage
        ? `🙋 Pasażer Uber: ${uberDriverRide.passengerName} (${uberDriverRide.pickupName})`
        : `🏁 Cel Uber: ${uberDriverRide.dropoffName} · +${uberDriverRide.estimatedFarePln + uberDriverRide.expectedTipPln} zł`;
      ctx.font = '800 10px "Plus Jakarta Sans", sans-serif';
      const tw = Math.max(120, ctx.measureText(tagText).width + 18);
      const labelY = ty - 52;
      ctx.fillStyle = 'rgba(9, 9, 11, 0.94)';
      drawRoundedRect(ctx, tx - tw / 2, labelY, tw, 22, 7);
      ctx.fill();
      ctx.strokeStyle = accentHex;
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.fillText(tagText, tx, labelY + 14.5);
      ctx.restore();
    }
  }

  // ========================
  // 4A2. INPOST PARCEL DELIVERY PINS (PINEZKI DOSTAWY NA MAPIE)
  // ========================
  if (!activeInteriorBuilding && !isInsideHome && inpostParcels.length > 0) {
    const undelivered = inpostParcels.filter((p) => !p.delivered);
    for (let idx = 0; idx < undelivered.length; idx++) {
      const p = undelivered[idx];
      // Frustum cull pins far off-screen
      if (Math.abs(p.x - camX) > cw / scale + 220 || Math.abs(p.y - camY) > chH / scale + 220) {
        continue;
      }
      ctx.save();
      const pulse = (nowSec * 1.4 + idx * 0.25) % 1;
      const ringR = 16 + pulse * 32;
      const ringAlpha = Math.max(0, 0.85 - pulse * 0.85);

      // Pulsing yellow drop-off target ring on the ground
      ctx.fillStyle = 'rgba(250, 204, 21, 0.22)';
      ctx.beginPath();
      ctx.arc(p.x, p.y, 18, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = `rgba(250, 204, 21, ${ringAlpha})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(p.x, p.y, ringR, 0, Math.PI * 2);
      ctx.stroke();

      // Ground shadow under bouncing teardrop pin
      const bob = Math.sin(nowSec * 5 + idx) * 5;
      ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
      ctx.beginPath();
      ctx.ellipse(p.x, p.y + 2, 10, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();

      // Vibrant yellow/black teardrop delivery pin
      const pinTipY = p.y - 4 + bob;
      const pinHeadY = pinTipY - 26;
      ctx.fillStyle = '#facc15';
      ctx.strokeStyle = '#090d16';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(p.x, pinTipY);
      ctx.bezierCurveTo(p.x - 16, pinTipY - 12, p.x - 17, pinHeadY - 14, p.x, pinHeadY - 14);
      ctx.bezierCurveTo(p.x + 17, pinHeadY - 14, p.x + 16, pinTipY - 12, p.x, pinTipY);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Inner dark emblem circle
      ctx.fillStyle = '#090d16';
      ctx.beginPath();
      ctx.arc(p.x, pinHeadY - 1, 8.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#facc15';
      ctx.font = '900 9px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`${idx + 1}`, p.x, pinHeadY + 2.5);

      // Crisp floating label pill above the pin
      const tagText = `📦 ${p.locationLabel} · +${p.payoutPln} zł`;
      ctx.font = '800 9.5px "Plus Jakarta Sans", sans-serif';
      const tw = Math.max(96, ctx.measureText(tagText).width + 16);
      ctx.fillStyle = 'rgba(9, 13, 22, 0.92)';
      drawRoundedRect(ctx, p.x - tw / 2, pinHeadY - 38, tw, 20, 6);
      ctx.fill();
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = '#fef08a';
      ctx.fillText(tagText, p.x, pinHeadY - 24.5);

      ctx.restore();
    }
  }

  // ========================
  // 4A3. MORD MANEUVERING YARD EXAM CAR ("L") & LIVE CORRIDOR FEEDBACK
  // ========================
  if (!activeInteriorBuilding && !isInsideHome) {
    const examCar = mordVisual?.examCar ?? null;
    const carX = examCar ? examCar.x : MORD_LUK_GEOMETRY.examCarParkingPoint.x;
    const carY = examCar ? examCar.y : MORD_LUK_GEOMETRY.examCarParkingPoint.y;
    const carA = examCar ? examCar.angle : MORD_LUK_GEOMETRY.examCarParkingPoint.angle;

    if (Math.abs(carX - camX) < cw / scale + 280 && Math.abs(carY - camY) < chH / scale + 280) {
      ctx.save();
      // Active target box pulse during practical yard exam
      if (examCar) {
        const targetBox =
          examCar.activeYardTaskTarget === 'skew_park'
            ? MORD_LUK_GEOMETRY.skewParkBox
            : examCar.activeYardTaskTarget === 'hill_start'
            ? MORD_LUK_GEOMETRY.hillStartBox
            : examCar.activeYardTaskTarget === 'ramp_dock'
            ? MORD_LUK_GEOMETRY.rampDockBox
            : examCar.stage === 'drive_forward' || examCar.stage === 'stop_end'
            ? MORD_LUK_GEOMETRY.endBox
            : MORD_LUK_GEOMETRY.startBox;
        const pulse = 0.45 + Math.sin(nowSec * 6) * 0.35;
        ctx.strokeStyle = examCar.touchedLine
          ? '#ef4444'
          : `rgba(52, 211, 153, ${pulse})`;
        ctx.lineWidth = 4;
        ctx.strokeRect(targetBox.x - 3, targetBox.y - 3, targetBox.w + 6, targetBox.h + 6);

        if (examCar.hitConeId) {
          const hitCone = MORD_LUK_CONES.find((c) => c.id === examCar.hitConeId);
          if (hitCone) {
            ctx.strokeStyle = '#ef4444';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(hitCone.x, hitCone.y, 16, 0, Math.PI * 2);
            ctx.stroke();
          }
        }
      }

      // Draw MORD Blue & White "L" Exam Vehicle (44 x 24)
      ctx.translate(carX, carY);
      ctx.rotate(carA);

      // Soft shadow
      ctx.fillStyle = 'rgba(0, 0, 0, 0.38)';
      drawRoundedRect(ctx, -21, -10, 44, 24, 6);
      ctx.fill();

      // Car body (official MORD royal blue with white stripe)
      ctx.fillStyle = examCar?.touchedLine ? '#dc2626' : '#1d4ed8';
      drawRoundedRect(ctx, -22, -11, 44, 22, 6);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Windshield & rear glass
      ctx.fillStyle = '#0f172a';
      drawRoundedRect(ctx, 4, -8.5, 9, 17, 2);
      ctx.fill();
      drawRoundedRect(ctx, -14, -8.5, 7, 17, 2);
      ctx.fill();

      // White roof with official blue "L" sign
      ctx.fillStyle = '#f8fafc';
      drawRoundedRect(ctx, -7, -8, 12, 16, 3);
      ctx.fill();
      ctx.fillStyle = '#1d4ed8';
      ctx.fillRect(-4, -5, 7, 10);
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 8px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('L', -0.5, 3);

      // Headlights & brake/reverse lights
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(20, -8, 2.5, 4);
      ctx.fillRect(20, 4, 2.5, 4);
      if (examCar?.braking) {
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(-23, -8.5, 3, 5);
        ctx.fillRect(-23, 3.5, 3, 5);
      }
      if (examCar?.reversing) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(-23, -3, 3, 6);
      }

      ctx.restore();
    }
  }

  // ========================
  // 4B. RANDOMLY DISTRIBUTED ATM KIOSKS ACROSS THE MAP
  // ========================
  for (const atm of mapAtms) {
    const isNearAtm = nearbyAtmKioskId === atm.id;
    ctx.save();
    ctx.translate(atm.x, atm.y);

    if (isNearAtm) {
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, 26 + Math.sin(nowSec * 6) * 3, 0, Math.PI * 2);
      ctx.stroke();
    }

    // ATM Kiosk booth housing
    ctx.fillStyle = '#0f172a';
    drawRoundedRect(ctx, -16, -14, 32, 28, 6);
    ctx.fill();
    ctx.strokeStyle = atm.accentHex;
    ctx.lineWidth = 2.2;
    ctx.stroke();

    // Glowing LCD screen on kiosk
    ctx.fillStyle = '#38bdf8';
    drawRoundedRect(ctx, -10, -8, 20, 12, 3);
    ctx.fill();

    // Floating ATM badge
    ctx.fillStyle = 'rgba(9, 13, 22, 0.92)';
    drawRoundedRect(ctx, -44, -36, 88, 18, 6);
    ctx.fill();
    ctx.strokeStyle = isNearAtm ? '#38bdf8' : atm.accentHex;
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.fillStyle = '#f8fafc';
    ctx.font = '800 9.5px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`🏧 ${atm.name}`, 0, -24);
    ctx.restore();
  }

  // ========================
  // 4C. FRIEND HANGOUT SPOTS (SPOTKANIA ZE ZNAJOMYMI)
  // ========================
  for (const spot of FRIEND_HANGOUT_SPOTS) {
    const isNearSpot = nearbyFriendSpotId === spot.id;
    ctx.save();
    ctx.translate(spot.x, spot.y);

    // Interactive ground zone ring
    ctx.strokeStyle = isNearSpot
      ? '#34d399'
      : `rgba(52, 211, 153, ${0.45 + Math.sin(nowSec * 3) * 0.2})`;
    ctx.lineWidth = isNearSpot ? 3 : 2;
    ctx.beginPath();
    ctx.arc(0, 0, 32, 0, Math.PI * 2);
    ctx.stroke();

    // Draw the 2 friend avatars standing together
    spot.friends.forEach((fr, idx) => {
      const fx = idx === 0 ? -13 : 13;
      const fy = idx === 0 ? -4 : 6;
      const bob = Math.sin(nowSec * 2.6 + idx * 1.7) * 1.2;
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.beginPath();
      ctx.ellipse(fx + 1, fy + 3, 9, 10, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = fr.shirtHex;
      drawRoundedRect(ctx, fx - 8, fy - 6 + bob, 16, 12, 5);
      ctx.fill();
      ctx.fillStyle = '#f1c27d';
      ctx.beginPath();
      ctx.arc(fx, fy + bob, 5.5, 0, Math.PI * 2);
      ctx.fill();
    });

    // Overhead friend group nameplate
    ctx.fillStyle = 'rgba(6, 78, 59, 0.92)';
    drawRoundedRect(ctx, -68, -42, 136, 20, 7);
    ctx.fill();
    ctx.strokeStyle = '#34d399';
    ctx.lineWidth = 1.3;
    ctx.stroke();
    ctx.fillStyle = '#ecfdf5';
    ctx.font = '800 9.5px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`👥 ${spot.name}`, 0, -29);
    ctx.restore();
  }

  // Live GPS route polyline when driving or walking in 2D bird's-eye view
  if (activeDriveWaypoints.length > 0) {
    const routeOrigin =
      playerVehicle && playerVehicle.occupied
        ? { x: playerVehicle.x, y: playerVehicle.y }
        : { x: player.x, y: player.y };
    ctx.save();
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.78)';
    ctx.lineWidth = playerVehicle && playerVehicle.occupied ? 6 : 4;
    ctx.setLineDash([16, 12]);
    ctx.beginPath();
    ctx.moveTo(routeOrigin.x, routeOrigin.y);
    for (const wp of activeDriveWaypoints) {
      ctx.lineTo(wp.x, wp.y);
    }
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  // Active navigation destination pin
  if (activeDestination) {
    const pulse = 1 + Math.sin(nowSec * 6) * 0.18;
    ctx.save();
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(activeDestination.x, activeDestination.y, 16 * pulse, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(56, 189, 248, 0.25)';
    ctx.fill();
    ctx.restore();
  }

  // Tire skid marks (drift & burnout)
  if (args.skidMarks && args.skidMarks.length > 0) {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineWidth = 4.2;
    for (const sk of args.skidMarks) {
      if (sk.alpha <= 0.02) continue;
      ctx.strokeStyle = `rgba(15, 23, 42, ${Math.min(0.72, sk.alpha)})`;
      ctx.beginPath();
      ctx.moveTo(sk.x1, sk.y1);
      ctx.lineTo(sk.x2, sk.y2);
      ctx.stroke();
    }
    ctx.restore();
  }

  // ========================
  // 5. VEHICLES: BREAK-IN PARKED CARS, PLAYER OWN CAR, UBER, TRAFFIC, POLICE
  // ========================
  const VEHICLE_NAME_FULL_DIST = 220; // ~13 m full opacity
  const VEHICLE_NAME_MAX_DIST = 360; // ~21 m fade-out threshold
  const drawVehicleBrandModelTag = (
    vx: number,
    vyTop: number,
    labelText: string,
    distToPlayer: number,
    accentHex: string,
    isHighlightedTag = false
  ) => {
    const clean = labelText.trim();
    if (!clean) return;
    if (distToPlayer >= VEHICLE_NAME_MAX_DIST) return;
    const alpha =
      distToPlayer <= VEHICLE_NAME_FULL_DIST
        ? 1
        : Math.max(
            0,
            1 - (distToPlayer - VEHICLE_NAME_FULL_DIST) / (VEHICLE_NAME_MAX_DIST - VEHICLE_NAME_FULL_DIST)
          );
    if (alpha <= 0.04) return;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = isHighlightedTag
      ? '800 10.5px "Plus Jakarta Sans", sans-serif'
      : '700 10px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const textW = ctx.measureText(clean).width;
    const pw = Math.min(220, Math.max(58, textW + 14));
    const ph = 16;
    const px = vx - pw / 2;
    const py = vyTop - ph;
    ctx.fillStyle = 'rgba(9, 13, 22, 0.84)';
    drawRoundedRect(ctx, px, py, pw, ph, 5);
    ctx.fill();
    ctx.strokeStyle = accentHex;
    ctx.lineWidth = isHighlightedTag ? 1.4 : 1.05;
    ctx.stroke();
    ctx.fillStyle = '#f8fafc';
    ctx.fillText(clean, vx, py + ph / 2 + 0.5, pw - 10);
    ctx.restore();
  };

  for (const pCar of parkedCars) {
    const isHighlighted =
      !pCar.looted && pCar.alarmUntilMs <= nowMs && nearbyBreakInCarId === pCar.id;
    const alarmRemaining = pCar.alarmUntilMs > nowMs ? (pCar.alarmUntilMs - nowMs) / 1000 : 0;
    const carLen = Math.max(pCar.w, pCar.h);
    const carWid = Math.min(pCar.w, pCar.h);

    if (pCar.isCasinoVipCar && !pCar.looted) {
      ctx.save();
      ctx.strokeStyle = `rgba(250, 204, 21, ${0.42 + Math.sin(nowSec * 4.5 + pCar.spotIndex) * 0.2})`;
      ctx.lineWidth = 2.2;
      drawRoundedRect(
        ctx,
        pCar.x - pCar.w / 2 - 4,
        pCar.y - pCar.h / 2 - 4,
        pCar.w + 8,
        pCar.h + 8,
        8
      );
      ctx.stroke();
      ctx.restore();
    }

    drawTopDownCar(ctx, {
      x: pCar.x,
      y: pCar.y,
      length: carLen,
      width: carWid,
      angle: pCar.facingAngle,
      paintHex: pCar.paintHex,
      carClass: pCar.carClass,
      headlightsOn: Boolean(pCar.isCasinoVipCar && !pCar.looted),
      braking: false,
      alarmPhase: alarmRemaining,
      highlight: isHighlighted,
      highlightColor: pCar.isCasinoVipCar ? 'rgba(251, 191, 36, 0.95)' : undefined,
      looted: pCar.looted,
    });

    if (alarmRemaining > 0) {
      ctx.save();
      ctx.font = 'bold 12px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(15,23,42,0.88)';
      drawRoundedRect(ctx, pCar.x - 42, pCar.y - pCar.h / 2 - 26, 84, 20, 6);
      ctx.fill();
      ctx.fillStyle = Math.floor(nowSec * 6) % 2 === 0 ? '#f87171' : '#60a5fa';
      ctx.fillText('ALARM!', pCar.x, pCar.y - pCar.h / 2 - 12);
      ctx.restore();
    } else {
      const distParked = Math.hypot(pCar.x - player.x, pCar.y - player.y);
      const parkedTitle =
        pCar.brand && pCar.modelName
          ? `${pCar.brand} ${pCar.modelName}`
          : pCar.carLabel || '';
      const parkedHalfY =
        Math.abs(Math.sin(pCar.facingAngle)) * (carLen / 2) +
        Math.abs(Math.cos(pCar.facingAngle)) * (carWid / 2);
      const parkedAccent = pCar.isCasinoVipCar
        ? 'rgba(250, 204, 21, 0.88)'
        : isHighlighted
          ? 'rgba(251, 191, 36, 0.92)'
          : pCar.carClass === 'sport'
            ? 'rgba(244, 63, 94, 0.72)'
            : 'rgba(148, 163, 184, 0.58)';
      drawVehicleBrandModelTag(
        pCar.x,
        pCar.y - parkedHalfY - 6,
        parkedTitle,
        distParked,
        parkedAccent,
        Boolean(pCar.isCasinoVipCar || isHighlighted)
      );
    }
  }

  // 12 High-Security 4K CCTV Cameras sweeping Casino Royal & VIP Night Parking
  drawCasinoCctvCameras(ctx, nowSec, isCasinoVipNight);

  // Parents' Family Car parked on the right stall outside Dom Rodziców (hidden when loaned out)
  if (parentsVehicle?.hasCar && !parentsVehicle.isLoanedToPlayer) {
    drawTopDownCar(ctx, {
      x: PARENTS_CAR_PARKING_SPOT.x,
      y: PARENTS_CAR_PARKING_SPOT.y,
      length: 78,
      width: 38,
      angle: PARENTS_CAR_PARKING_SPOT.angle,
      paintHex: parentsVehicle.paintHex || '#64748b',
      carClass:
        parentsVehicle.carClass === 'hatchback'
          ? 'compact'
          : parentsVehicle.carClass === 'coupe' || parentsVehicle.carClass === 'supercar'
            ? 'sport'
            : parentsVehicle.carClass === 'boxy_suv' || parentsVehicle.carClass === 'suv'
              ? 'suv'
              : 'sedan',
      headlightsOn: false,
      drlOn: false,
      braking: false,
      reversing: false,
      customTopDownImg: parentsVehicleTopDownImg,
      customTopDownRotationDeg: parentsVehicleTopDownRotationDeg,
    });
    const distParentsCar = Math.hypot(
      PARENTS_CAR_PARKING_SPOT.x - player.x,
      PARENTS_CAR_PARKING_SPOT.y - player.y
    );
    const parentsHalfY =
      Math.abs(Math.sin(PARENTS_CAR_PARKING_SPOT.angle)) * 39 +
      Math.abs(Math.cos(PARENTS_CAR_PARKING_SPOT.angle)) * 19;
    drawVehicleBrandModelTag(
      PARENTS_CAR_PARKING_SPOT.x,
      PARENTS_CAR_PARKING_SPOT.y - parentsHalfY - 6,
      `${parentsVehicle.brand} ${parentsVehicle.modelName}`,
      distParentsCar,
      'rgba(148, 163, 184, 0.72)'
    );
  }

  // Player's Own Vehicle (car OR motorcycle / quad / e-scooter / cross / enduro)
  if (playerVehicle) {
    const pvHeadlightsMode =
      playerVehicle.headlightsMode ?? (lighting.headlightsOn ? 'low' : 'off');
    const pvBlinkerOn = playerVehicle.hazardBlinkSolid
      ? true
      : Math.floor(nowSec * 3.8) % 2 === 0;
    const customTopImg = playerVehicle.customTopDownImg;
    const hasCustomMotoImg = Boolean(
      playerVehicle.motoCategory &&
        customTopImg &&
        customTopImg.complete &&
        customTopImg.naturalWidth > 0
    );

    if (playerVehicle.isTruckCatC) {
      // NEVER render a passenger car for a player/company truck — always draw dedicated heavy truck/TIR rig!
      drawTopDownTruckRig(ctx, {
        x: playerVehicle.x,
        y: playerVehicle.y,
        angle: playerVehicle.angle + (playerVehicle.driftSlipAngle ?? 0),
        scale: 1.24,
        paintHex: playerVehicle.paintHex || '#2563eb',
        isSoloRigid: Boolean(playerVehicle.isSoloRigidTruck),
        hasTrailer: Boolean(playerVehicle.hasTrailer),
        trailerAngle: playerVehicle.trailerAngle ?? playerVehicle.angle,
        trailerHex: playerVehicle.trailerHex || '#e2e8f0',
        trailerType: playerVehicle.trailerType,
        truckBodyType: playerVehicle.truckBodyType,
        headlightsOn: pvHeadlightsMode === 'low',
        drlOn: pvHeadlightsMode === 'drl',
        braking: Boolean(playerVehicle.braking),
        steerInput: playerVehicle.steerInput ?? 0,
        highlight: playerVehicle.highlight || playerVehicle.occupied,
        highlightColor: playerVehicle.occupied ? 'rgba(56, 189, 248, 0.9)' : 'rgba(250, 204, 21, 0.85)',
        plateNumber: playerVehicle.plateNumber,
        blinkerDir: playerVehicle.blinkerDir ?? null,
        hazardBlink: Boolean(playerVehicle.hazardBlink),
        blinkerOn: pvBlinkerOn,
        bodyTypeLabel: playerVehicle.bodyTypeLabel,
        companyLiveryLabel: playerVehicle.companyLiveryLabel,
        truckBrand: playerVehicle.truckBrand,
      });
    } else if (hasCustomMotoImg && customTopImg) {
      const rotDeg = playerVehicle.customTopDownRotationDeg ?? 0;
      const isQuarterTurn = rotDeg % 180 !== 0;
      const natW = Math.max(1, customTopImg.naturalWidth);
      const natH = Math.max(1, customTopImg.naturalHeight);
      const effLenPx = isQuarterTurn ? natH : natW;
      const effWidPx = isQuarterTurn ? natW : natH;
      const baseLen = playerVehicle.motoCategory === 'quad' ? 54 : 50;
      const mLen = baseLen;
      const mWid = Math.max(20, Math.min(44, Math.round(mLen * (effWidPx / effLenPx))));
      const drawW = isQuarterTurn ? mWid : mLen;
      const drawH = isQuarterTurn ? mLen : mWid;

      ctx.save();
      ctx.translate(playerVehicle.x, playerVehicle.y);
      ctx.rotate(playerVehicle.angle + (playerVehicle.driftSlipAngle ?? 0));
      if (playerVehicle.wheelieActive) {
        ctx.scale(0.84, 1.06);
      }

      ctx.save();
      ctx.scale(1, Math.max(0.45, mWid / mLen));
      const mShadow = ctx.createRadialGradient(2, 3, mLen * 0.1, 2, 3, mLen * 0.56);
      mShadow.addColorStop(0, 'rgba(0, 0, 0, 0.34)');
      mShadow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = mShadow;
      ctx.beginPath();
      ctx.arc(2, 3, mLen * 0.56, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      if (playerVehicle.highlight || playerVehicle.occupied) {
        ctx.strokeStyle = playerVehicle.occupied
          ? 'rgba(56, 189, 248, 0.9)'
          : 'rgba(250, 204, 21, 0.85)';
        ctx.lineWidth = 2.4;
        drawRoundedRect(ctx, -mLen / 2 - 4, -mWid / 2 - 4, mLen + 8, mWid + 8, 9);
        ctx.stroke();
      }
      ctx.save();
      if (rotDeg !== 0) {
        ctx.rotate((rotDeg * Math.PI) / 180);
      }
      ctx.drawImage(customTopImg, -drawW / 2, -drawH / 2, drawW, drawH);
      ctx.restore();
      if (pvHeadlightsMode === 'low' || pvHeadlightsMode === 'drl') {
        ctx.fillStyle =
          pvHeadlightsMode === 'low' ? 'rgba(254, 249, 195, 0.35)' : 'rgba(224, 242, 254, 0.28)';
        ctx.beginPath();
        ctx.arc(mLen / 2 + 2, 0, 6, 0, Math.PI * 2);
        ctx.fill();
      }
      if (playerVehicle.braking) {
        ctx.fillStyle = 'rgba(239, 68, 68, 0.55)';
        ctx.beginPath();
        ctx.arc(-mLen / 2 - 2, 0, 6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    } else if (playerVehicle.motoCategory) {
      drawTopDownMotoVehicle(ctx, {
        x: playerVehicle.x,
        y: playerVehicle.y,
        angle: playerVehicle.angle + (playerVehicle.driftSlipAngle ?? 0),
        paintHex: playerVehicle.paintHex,
        motoCategory: playerVehicle.motoCategory,
        occupied: playerVehicle.occupied,
        highlight: playerVehicle.highlight || playerVehicle.occupied,
        headlightsOn: pvHeadlightsMode === 'low',
        drlOn: pvHeadlightsMode === 'drl',
        braking: Boolean(playerVehicle.braking),
        steerInput: playerVehicle.steerInput ?? 0,
        plateNumber: playerVehicle.plateNumber,
        hazardBlink: Boolean(playerVehicle.hazardBlink),
        blinkerOn: pvBlinkerOn,
        wheelieActive: Boolean(playerVehicle.wheelieActive),
      });
    } else {
      drawTopDownCar(ctx, {
        x: playerVehicle.x,
        y: playerVehicle.y,
        length: 78,
        width: 38,
        angle: playerVehicle.angle + (playerVehicle.driftSlipAngle ?? 0),
        paintHex: playerVehicle.paintHex,
        carClass: playerVehicle.carClass,
        headlightsOn: pvHeadlightsMode === 'low',
        drlOn: pvHeadlightsMode === 'drl',
        braking: Boolean(playerVehicle.braking),
        reversing: Boolean(playerVehicle.reversing),
        steerInput: playerVehicle.steerInput ?? 0,
        highlight: playerVehicle.highlight || playerVehicle.occupied,
        highlightColor: playerVehicle.occupied ? 'rgba(56, 189, 248, 0.9)' : 'rgba(250, 204, 21, 0.85)',
        plateNumber: playerVehicle.plateNumber,
        blinkerDir: playerVehicle.blinkerDir ?? null,
        hazardBlink: Boolean(playerVehicle.hazardBlink),
        blinkerOn: pvBlinkerOn,
        trunkOpen: Boolean(playerVehicle.trunkOpen),
        windowTintPct: playerVehicle.windowTintPct,
        spoilerStyle: playerVehicle.spoilerStyle,
        customTopDownImg: playerVehicle.customTopDownImg,
        customTopDownRotationDeg: playerVehicle.customTopDownRotationDeg,
        passengerCompanion: playerVehicle.passengerCompanion ?? null,
        crush: playerVehicle.damageState ?? null,
      });
    }

    // Realistic exhaust pipes & dynamic smoke simulation (1 / 2 / 4 pipes — quad tips for sports cars)
    if (playerVehicle.engineRunning && !playerVehicle.isElectric) {
      const exhaustAngle = playerVehicle.angle + (playerVehicle.driftSlipAngle ?? 0);
      const cosA = Math.cos(exhaustAngle);
      const sinA = Math.sin(exhaustAngle);
      const sideCos = -sinA;
      const sideSin = cosA;
      const isMoto = Boolean(playerVehicle.motoCategory);
      const isTruck = Boolean(playerVehicle.isTruckCatC);
      const pipeCount: 1 | 2 | 4 =
        playerVehicle.exhaustPipeCount ??
        (playerVehicle.carClass === 'sport' ? 4 : isTruck ? 2 : 1);
      const lateralOffsets = isMoto
        ? pipeCount >= 2
          ? [-6, 6]
          : [5]
        : isTruck
          ? [-14, 14]
          : pipeCount === 4
            ? [-12.5, -8.5, 8.5, 12.5]
            : pipeCount === 2
              ? [-10.5, 10.5]
              : [-9.5];
      const exhaustDist = isTruck ? 46 : isMoto ? 25 : 40;
      const rearX = playerVehicle.x - cosA * exhaustDist;
      const rearY = playerVehicle.y - sinA * exhaustDist;
      const absSpeedKmh = Math.abs(playerVehicle.speedKmh ?? 0);
      const throttleAmt = Math.max(0, Math.min(1, playerVehicle.throttlePct ?? 0));
      const isSports = Boolean(playerVehicle.isSportsExhaust || pipeCount === 4);

      // Draw crisp metallic exhaust tips on the rear bumper for non-custom top-down passenger cars
      if (!playerVehicle.customTopDownImg && !isMoto && !isTruck) {
        ctx.save();
        for (const offset of lateralOffsets) {
          const tx = rearX + sideCos * offset;
          const ty = rearY + sideSin * offset;
          ctx.save();
          ctx.translate(tx, ty);
          ctx.rotate(exhaustAngle);
          ctx.fillStyle = isSports ? '#cbd5e1' : '#94a3b8';
          ctx.fillRect(-2.6, -1.6, 3.6, 3.2);
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(-2.8, -1.0, 2.2, 2.0);
          ctx.restore();
        }
        ctx.restore();
      }

      const puffsPerPipe = playerVehicle.occupied ? (throttleAmt > 0.35 ? 4 : 3) : 3;
      const speedTrailBoost = Math.min(34, absSpeedKmh * 0.24);
      const trailDist = 17 + throttleAmt * 22 + speedTrailBoost;
      const rateHz = 1.35 + throttleAmt * 1.9 + Math.min(2.4, absSpeedKmh / 65);
      const baseAlpha = playerVehicle.occupied
        ? 0.2 + throttleAmt * 0.26 + Math.min(0.12, absSpeedKmh / 240)
        : 0.32;
      const smokeTint = throttleAmt > 0.55 ? '#cbd5e1' : isSports ? '#e2e8f0' : '#f1f5f9';

      ctx.save();
      for (let pIdx = 0; pIdx < lateralOffsets.length; pIdx += 1) {
        const offset = lateralOffsets[pIdx];
        const tipX = rearX + sideCos * offset;
        const tipY = rearY + sideSin * offset;
        const phaseOffset = pIdx * 0.19;
        for (let i = 0; i < puffsPerPipe; i += 1) {
          const phase = (nowSec * rateHz + i / puffsPerPipe + phaseOffset) % 1;
          const driftSide =
            Math.sin(nowSec * 3.1 + pIdx * 1.7 + i * 2.3) * (1.8 + phase * (isSports ? 5.2 : 3.6));
          const px =
            tipX - cosA * (phase * trailDist + 2) + sideCos * driftSide;
          const py =
            tipY - sinA * (phase * trailDist + 2) + sideSin * driftSide - (playerVehicle.occupied ? 0 : phase * 5);
          const puffR =
            (isSports ? 2.8 : 2.3) +
            phase * (isSports ? 5.8 : 4.6) +
            throttleAmt * phase * 2.8;
          ctx.globalAlpha = Math.max(0, (1 - phase) * (1 - phase * 0.45) * baseAlpha);
          ctx.fillStyle = smokeTint;
          ctx.beginPath();
          ctx.arc(px, py, puffR, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }

    const distOwnVeh = Math.hypot(playerVehicle.x - player.x, playerVehicle.y - player.y);
    const pvHalfY = playerVehicle.isTruckCatC
      ? 44
      : playerVehicle.motoCategory
        ? 24
        : Math.abs(Math.sin(playerVehicle.angle)) * 39 +
          Math.abs(Math.cos(playerVehicle.angle)) * 19;
    const hasNameTagVisible = Boolean(playerVehicle.label && distOwnVeh < VEHICLE_NAME_MAX_DIST);

    if (playerVehicle.label) {
      drawVehicleBrandModelTag(
        playerVehicle.x,
        playerVehicle.y - pvHalfY - 8,
        playerVehicle.label,
        distOwnVeh,
        playerVehicle.occupied ? 'rgba(56, 189, 248, 0.92)' : 'rgba(250, 204, 21, 0.85)',
        playerVehicle.highlight || playerVehicle.occupied
      );
    }

    // Small floating tag directly above parked vehicle when player left the engine running
    if (!playerVehicle.occupied && playerVehicle.engineRunning && distOwnVeh < 920) {
      const idleAlpha =
        distOwnVeh <= 680 ? 1 : Math.max(0, 1 - (distOwnVeh - 680) / (920 - 680));
      if (idleAlpha > 0.04) {
        const badgeText = 'Auto odpalone';
        const badgeYTop = playerVehicle.y - pvHalfY - (hasNameTagVisible ? 28 : 8);
        ctx.save();
        ctx.globalAlpha = idleAlpha;
        ctx.font = '800 9.5px "Plus Jakarta Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const tw = ctx.measureText(badgeText).width;
        const bw = tw + 22;
        const bh = 16;
        const bx = playerVehicle.x - bw / 2;
        const by = badgeYTop - bh;
        ctx.fillStyle = 'rgba(6, 28, 22, 0.9)';
        drawRoundedRect(ctx, bx, by, bw, bh, 6);
        ctx.fill();
        ctx.strokeStyle = 'rgba(52, 211, 153, 0.9)';
        ctx.lineWidth = 1.25;
        ctx.stroke();

        const dotPulse = 0.55 + 0.45 * Math.sin(nowSec * 5.2);
        ctx.fillStyle = `rgba(52, 211, 153, ${dotPulse.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(bx + 8, by + bh / 2, 2.7, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#a7f3d0';
        ctx.fillText(badgeText, playerVehicle.x + 5, by + bh / 2 + 0.5);
        ctx.restore();
      }
    }

    // Companion passenger badge ("W pojeździe: ...")
    if (playerVehicle.passengerCompanion && distOwnVeh < 1100) {
      const pc = playerVehicle.passengerCompanion;
      const compText = `${pc.excited ? '🔥 ' : '❤️ '}W pojeździe: ${pc.name}`;
      const stackedOffset =
        (!playerVehicle.occupied && playerVehicle.engineRunning ? 20 : 0) +
        (hasNameTagVisible ? 20 : 0);
      const badgeYTop = playerVehicle.y - pvHalfY - 8 - stackedOffset;
      ctx.save();
      ctx.font = '800 9.5px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const tw = ctx.measureText(compText).width;
      const bw = tw + 18;
      const bh = 16;
      const bx = playerVehicle.x - bw / 2;
      const by = badgeYTop - bh;
      ctx.fillStyle = pc.excited ? 'rgba(76, 5, 25, 0.94)' : 'rgba(15, 23, 42, 0.92)';
      drawRoundedRect(ctx, bx, by, bw, bh, 6);
      ctx.fill();
      ctx.strokeStyle = pc.excited ? 'rgba(251, 113, 133, 0.95)' : 'rgba(244, 114, 182, 0.85)';
      ctx.lineWidth = 1.25;
      ctx.stroke();
      ctx.fillStyle = pc.excited ? '#ffe4e6' : '#fbcfe8';
      ctx.fillText(compText, playerVehicle.x, by + bh / 2 + 0.5);
      ctx.restore();
    }
  }

  // Uber Sedan, Partner Ride Car, Family Car, or Private Chauffeur VIP Limousine/Vehicle
  if (uber.active) {
    const isChauffeur = Boolean(uber.isChauffeurRide);
    const isPartner = Boolean(uber.isPartnerRide);
    const isFamily = Boolean(uber.isFamilyRide);
    const useCustomSpecs = Boolean(isChauffeur || uber.isPartnerOwnCarRide || isFamily);
    const vehLen = useCustomSpecs ? uber.length ?? 80 : 76;
    const vehWid = useCustomSpecs ? uber.width ?? 37 : 36;
    drawTopDownCar(ctx, {
      x: uber.x,
      y: uber.y,
      length: vehLen,
      width: vehWid,
      angle: uber.angle,
      paintHex: isChauffeur
        ? uber.paintHex || '#0f172a'
        : isPartner
          ? uber.paintHex || '#9f1239'
          : isFamily
            ? uber.paintHex || '#334155'
            : '#09090b',
      carClass: useCustomSpecs ? uber.carClass ?? 'sedan' : 'sedan',
      headlightsOn: uber.phase !== 'pickup' || !isChauffeur ? true : false,
      drlOn: useCustomSpecs,
      braking: uber.phase === 'boarding' || uber.phase === 'dropoff',
      highlight: true,
      highlightColor: isChauffeur
        ? 'rgba(251, 191, 36, 0.92)'
        : isPartner
          ? 'rgba(251, 113, 133, 0.92)'
          : isFamily
            ? 'rgba(56, 189, 248, 0.92)'
            : 'rgba(255, 255, 255, 0.85)',
      uberRoofSign: !isPartner && !isChauffeur && !isFamily,
      windowTintPct: useCustomSpecs ? uber.windowTintPct ?? 0 : 0,
      customTopDownImg: useCustomSpecs ? uber.customTopDownImg ?? null : null,
      customTopDownRotationDeg: useCustomSpecs ? uber.customTopDownRotationDeg ?? 0 : 0,
    });
  }

  // ========================
  // 4D. CITY BUS STOPS (PRZYSTANKI MZK LINIA 105)
  // ========================
  for (const stop of CITY_BUS_STOPS) {
    const hasBusHere = cityBuses.some((b) => b.atStopId === stop.id);
    drawBusStopShelter(ctx, stop, nearbyBusStopId === stop.id, hasBusHere, nowSec);
  }

  // ========================
  // 4E. INTERCITY BUS TERMINALS (DWORCE) & POLISH ROADSIDE LAYBYS (ZATOCZKI CO 2-15 KM)
  // ========================
  for (const stop of INTERCITY_BUS_STOPS) {
    if (
      stop.shelterPos.x < railVisMinX - 480 ||
      stop.shelterPos.x > railVisMaxX + 480 ||
      stop.shelterPos.y < railVisMinY - 480 ||
      stop.shelterPos.y > railVisMaxY + 480
    ) {
      continue;
    }
    drawIntercityBusStopOrTerminal(
      ctx,
      stop,
      nearbyIntercityStopId === stop.id,
      orderedFlixBusStopId === stop.id,
      nowSec
    );
  }

  // Street traffic (diverse vehicles: passenger cars, SUVs, sports cars, delivery vans, semi-trucks with trailers, buses, motorcycles, police & municipal vehicles)
  const effectiveTimeMinutes = smoothTimeMinutes ?? currentTimeMinutes;
  const trafficBlinkOn = Math.floor(nowSec * 3.8) % 2 === 0;

  for (const tCar of trafficCars) {
    if (
      tCar.x < railVisMinX - 240 ||
      tCar.x > railVisMaxX + 240 ||
      tCar.y < railVisMinY - 240 ||
      tCar.y > railVisMaxY + 240
    ) {
      continue;
    }

    const visualAlpha = Math.max(0, Math.min(1, tCar.visualAlpha ?? 1));
    if (visualAlpha <= 0.015) continue;

    const baseRoadAngle =
      typeof tCar.customAngle === 'number'
        ? tCar.customAngle
        : tCar.axis === 'ns'
          ? tCar.lane === 0
            ? -Math.PI / 2
            : Math.PI / 2
          : tCar.lane === 0
            ? Math.PI
            : 0;
    const carAngle = tCar.visualAngle ?? baseRoadAngle;
    const steerTilt = Math.max(-0.5, Math.min(0.5, (carAngle - baseRoadAngle) * 2.4));

    const isIdlingShopCar = Boolean(
      tCar.isShopStanding && tCar.standingKind === 'idling_unattended' && !tCar.abandonedForPlayer
    );
    const isOccupiedShopCar = Boolean(
      tCar.isShopStanding && tCar.standingKind === 'occupied_waiting' && !tCar.abandonedForPlayer
    );
    const isForcedRideCar = Boolean(forcedRideCarId && forcedRideCarId === tCar.id);
    const inTunnelNow =
      (tCar.x >= CITY_TUNNEL_RECT.x &&
        tCar.x <= CITY_TUNNEL_RECT.x + CITY_TUNNEL_RECT.w &&
        tCar.y >= CITY_TUNNEL_RECT.y &&
        tCar.y <= CITY_TUNNEL_RECT.y + CITY_TUNNEL_RECT.h) ||
      (tCar.x >= MOUNTAIN_TUNNEL_RECT.x &&
        tCar.x <= MOUNTAIN_TUNNEL_RECT.x + MOUNTAIN_TUNNEL_RECT.w &&
        tCar.y >= MOUNTAIN_TUNNEL_RECT.y &&
        tCar.y <= MOUNTAIN_TUNNEL_RECT.y + MOUNTAIN_TUNNEL_RECT.h);

    const tLight = computeTrafficVehicleLightingState({
      currentTimeMinutes: effectiveTimeMinutes,
      vehicleKind: tCar.vehicleKind,
      carClass: tCar.carClass,
      headlightStyle: tCar.headlightStyle,
      vehicleSeed: tCar.headlightSeed,
      isInTunnel: inTunnelNow,
      fogDensity: weather?.fogDensity,
      rainIntensity: weather?.rainIntensity,
      snowIntensity: weather?.snowIntensity,
      requiresHeadlights: weather?.requiresHeadlights,
      speed: tCar.speed,
      abandonedForPlayer: tCar.abandonedForPlayer,
      engineRunning: tCar.engineRunning,
      isIdlingShopCar,
    });
    const carHeadlightsOn = tLight.headlightIntensity >= 0.24;
    const carDrlOn = tLight.drlIntensity > 0.18;

    const pitch = tCar.suspensionPitch ?? 0;
    const spawnScale = 0.94 + 0.06 * visualAlpha;
    const pitchScaleX = spawnScale * (1 - Math.abs(pitch) * 0.018);
    const pitchScaleY = spawnScale * (1 + Math.abs(pitch) * 0.014);
    const vibPhase = (tCar.wheelPhase ?? 0) + nowSec * 11;
    const engineMicroBob =
      !tCar.abandonedForPlayer && tCar.engineRunning !== false && tCar.speed > 12
        ? Math.sin(vibPhase) * 0.32
        : 0;

    ctx.save();
    ctx.globalAlpha *= visualAlpha;
    ctx.translate(tCar.x, tCar.y + engineMicroBob);
    ctx.rotate(carAngle);
    ctx.scale(pitchScaleX, pitchScaleY);
    ctx.rotate(-carAngle);
    ctx.translate(-tCar.x, -tCar.y);

    if (tCar.vehicleKind === 'semi_truck') {
      drawTopDownTruckRig(ctx, {
        x: tCar.x,
        y: tCar.y,
        angle: carAngle,
        scale: 1.2,
        paintHex: tCar.paintHex || '#2563eb',
        isSoloRigid: false,
        hasTrailer: true,
        trailerAngle: baseRoadAngle,
        trailerHex: tCar.trailerHex ?? '#e2e8f0',
        trailerType: 'curtainsider',
        headlightsOn: carHeadlightsOn,
        drlOn: carDrlOn,
        braking: Boolean(tCar.braking),
        steerInput: steerTilt,
        blinkerDir: tCar.blinkerDir ?? null,
        blinkerOn: trafficBlinkOn,
      });
    } else if (tCar.vehicleKind === 'police') {
      const policeVariants: PoliceCruiserVariant[] = ['crafter', 'man_tge', 'passat', 'classic'];
      const fallbackVariant =
        policeVariants[
          Math.abs(tCar.id.split('').reduce((acc, ch) => acc * 31 + ch.charCodeAt(0), 7)) %
            policeVariants.length
        ];
      drawPoliceCruiserBody(
        ctx,
        tCar.x,
        tCar.y,
        carAngle,
        Math.max(tCar.length, 84),
        nowSec,
        carHeadlightsOn,
        false,
        Boolean(tCar.braking),
        tCar.policeVariant ?? fallbackVariant
      );
    } else if (tCar.vehicleKind === 'municipal') {
      drawTopDownCar(ctx, {
        x: tCar.x,
        y: tCar.y,
        length: tCar.length,
        width: tCar.width,
        angle: carAngle,
        paintHex: tCar.paintHex,
        carClass: 'suv',
        headlightsOn: carHeadlightsOn,
        drlOn: carDrlOn,
        braking: tCar.braking,
        steerInput: steerTilt,
        blinkerDir: tCar.blinkerDir ?? null,
        blinkerOn: trafficBlinkOn,
      });
      // Amber municipal beacon
      ctx.save();
      ctx.translate(tCar.x, tCar.y);
      ctx.rotate(carAngle);
      ctx.fillStyle = Math.floor(nowSec * 5) % 2 === 0 ? '#f59e0b' : '#fef08a';
      ctx.beginPath();
      ctx.arc(8, 0, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (tCar.vehicleKind === 'motorcycle') {
      drawTopDownMotoVehicle(ctx, {
        x: tCar.x,
        y: tCar.y,
        angle: carAngle,
        paintHex: tCar.paintHex || '#ef4444',
        motoCategory: 'motorcycle_brand',
        occupied: !tCar.abandonedForPlayer,
        headlightsOn: carHeadlightsOn,
        drlOn: carDrlOn,
        braking: tCar.braking,
        steerInput: steerTilt,
        plateNumber: tCar.plateNumber,
      });
    } else {
      drawTopDownCar(ctx, {
        x: tCar.x,
        y: tCar.y,
        length: tCar.length,
        width: tCar.width,
        angle: carAngle,
        paintHex: tCar.paintHex,
        carClass: tCar.carClass,
        headlightsOn: carHeadlightsOn,
        drlOn: carDrlOn,
        braking: tCar.braking,
        steerInput: steerTilt,
        blinkerDir: tCar.blinkerDir ?? null,
        blinkerOn: trafficBlinkOn,
        highlight: isIdlingShopCar || isForcedRideCar,
        highlightColor: isIdlingShopCar
          ? 'rgba(52, 211, 153, 0.85)'
          : isForcedRideCar
            ? 'rgba(244, 63, 94, 0.9)'
            : undefined,
        crush: tCar.damageState ?? null,
      });

      // Subtle animated exhaust puff behind idling unattended shop cars ("auto odpalone") or accelerating vehicles
      if (isIdlingShopCar || (!tCar.abandonedForPlayer && tCar.engineRunning !== false && tCar.speed > 90)) {
        const speedNorm = Math.min(1, tCar.speed / 320);
        const puffAlphaBase = isIdlingShopCar ? 0.36 : 0.14 + speedNorm * 0.12;
        ctx.save();
        ctx.translate(tCar.x, tCar.y);
        ctx.rotate(carAngle);
        for (let p = 0; p < 2; p++) {
          const phase = (nowSec * (isIdlingShopCar ? 1.6 : 2.8) + p * 0.5) % 1;
          const px = -tCar.length / 2 - 5 - phase * (isIdlingShopCar ? 16 : 22);
          const py = tCar.width * 0.25 + Math.sin(phase * 4 + p) * 2.5;
          ctx.fillStyle = `rgba(226, 232, 240, ${(1 - phase) * puffAlphaBase})`;
          ctx.beginPath();
          ctx.arc(px, py, 2.4 + phase * 3.8, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // Draw driver + player inside active forced-ride OR calm passenger traffic vehicle cabin
      const isCalmPassengerCar = Boolean(
        !isForcedRideCar && passengerTrafficCar && passengerTrafficCar.carId === tCar.id
      );
      if (isForcedRideCar || isCalmPassengerCar) {
        const activeSeat: VehicleSeatId = isForcedRideCar
          ? forcedRideSeatId || 'front_right'
          : passengerTrafficCar?.seatId || 'rear_left';
        const seatLocalX =
          activeSeat === 'driver' || activeSeat === 'front_right'
            ? tCar.length * 0.08
            : -tCar.length * 0.22;
        const seatLocalY =
          activeSeat === 'driver' || activeSeat === 'rear_left'
            ? -tCar.width * 0.22
            : activeSeat === 'rear_center'
              ? 0
              : tCar.width * 0.22;
        const hasDriverInCabin = isForcedRideCar || Boolean(passengerTrafficCar?.hasDriver);

        ctx.save();
        ctx.translate(tCar.x, tCar.y);
        ctx.rotate(carAngle);
        if (hasDriverInCabin && !tCar.abandonedForPlayer) {
          // Driver (front-left: +x * 0.08, -y * 0.22)
          ctx.fillStyle = '#fef08a';
          ctx.beginPath();
          ctx.arc(tCar.length * 0.08, -tCar.width * 0.22, 4.4, 0, Math.PI * 2);
          ctx.fill();
        }
        // Player on chosen front or rear seat
        ctx.fillStyle = isForcedRideCar ? '#f43f5e' : '#38bdf8';
        ctx.beginPath();
        ctx.arc(seatLocalX, seatLocalY, 4.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      const isActiveRobberyCar = carjackingScene && carjackingScene.carId === tCar.id;
      const isAbandonedCar = Boolean(tCar.abandonedForPlayer);
      const isNearTrafficTarget = nearbyTrafficCarId === tCar.id;
      const distToPlayer = Math.hypot(tCar.x - player.x, tCar.y - player.y);

      // Open driver-side door + hazard blinkers when driver exits or abandons vehicle
      if (
        isAbandonedCar ||
        (isActiveRobberyCar &&
          (carjackingScene.phase === 'driver_exiting' ||
            carjackingScene.phase === 'driver_fleeing_foot' ||
            carjackingScene.phase === 'car_ready_to_enter'))
      ) {
        const doorOpenFrac = isAbandonedCar
          ? 1
          : carjackingScene?.phase === 'driver_exiting'
            ? Math.min(1, carjackingScene.driverExitProgress * 1.8)
            : 1;
        ctx.save();
        ctx.translate(tCar.x, tCar.y);
        ctx.rotate(carAngle);
        // Driver door swinging outward on left (-y) side
        ctx.save();
        ctx.translate(4, -tCar.width / 2);
        ctx.rotate(-0.95 * doorOpenFrac);
        ctx.fillStyle = tCar.paintHex;
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 1.4;
        drawRoundedRect(ctx, -16, -2.5, 16, 4.5, 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();

        // Blinking amber hazard lights
        if (Math.floor(nowSec * 3.5) % 2 === 0) {
          ctx.fillStyle = '#fbbf24';
          ctx.beginPath();
          ctx.arc(tCar.length / 2 - 2, -tCar.width / 2 + 4, 3.2, 0, Math.PI * 2);
          ctx.arc(tCar.length / 2 - 2, tCar.width / 2 - 4, 3.2, 0, Math.PI * 2);
          ctx.arc(-tCar.length / 2 + 2, -tCar.width / 2 + 4, 3.2, 0, Math.PI * 2);
          ctx.arc(-tCar.length / 2 + 2, tCar.width / 2 - 4, 3.2, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // Highlight ring for nearby / idling / occupied / abandoned / forced-ride car
      if (
        isNearTrafficTarget ||
        isAbandonedCar ||
        isActiveRobberyCar ||
        isForcedRideCar ||
        (isIdlingShopCar && distToPlayer < 420)
      ) {
        ctx.save();
        ctx.strokeStyle = isAbandonedCar || isIdlingShopCar
          ? '#10b981'
          : isActiveRobberyCar || isForcedRideCar
            ? '#ef4444'
            : '#f59e0b';
        ctx.lineWidth = isActiveRobberyCar || isAbandonedCar || isForcedRideCar ? 2.6 : 1.8;
        ctx.setLineDash([6, 4]);
        ctx.translate(tCar.x, tCar.y);
        ctx.rotate(carAngle);
        drawRoundedRect(
          ctx,
          -tCar.length / 2 - 5,
          -tCar.width / 2 - 5,
          tCar.length + 10,
          tCar.width + 10,
          8
        );
        ctx.stroke();
        ctx.restore();
      }

      // Small driver gender icon (👨 man / 👩 woman) right over the driver seat when player approaches closely
      const hasDriverPresent =
        !isAbandonedCar && !isIdlingShopCar && tCar.hasDriverInside !== false;
      const isCloseToDrivenCar = isNearTrafficTarget || distToPlayer < 190;
      const driverIcon = tCar.driverGender === 'female' ? '👩' : '👨';
      const driverRoleWord = tCar.driverGender === 'female' ? 'Pani' : 'Pan';

      if (hasDriverPresent && isCloseToDrivenCar) {
        const localDriverX = tCar.length * 0.08;
        const localDriverY = -tCar.width * 0.22;
        const cosA = Math.cos(carAngle);
        const sinA = Math.sin(carAngle);
        const driverWorldX = tCar.x + localDriverX * cosA - localDriverY * sinA;
        const driverWorldY = tCar.y + localDriverX * sinA + localDriverY * cosA;
        const isFemale = tCar.driverGender === 'female';

        ctx.save();
        ctx.translate(driverWorldX, driverWorldY);
        ctx.fillStyle = isFemale ? 'rgba(131, 24, 67, 0.94)' : 'rgba(15, 23, 42, 0.94)';
        ctx.beginPath();
        ctx.arc(0, 0, 9.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = isFemale ? '#f472b6' : '#60a5fa';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.font = '700 11px "Plus Jakarta Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(driverIcon, 0, 0.8);
        ctx.restore();
      }

      // Keep only active in-car ride status tags (forced ride / passenger); proximity prompts are rendered cleanly on-object via React chips
      if (isForcedRideCar || isCalmPassengerCar) {
        let badgeText = '';
        let bgFill = 'rgba(15, 23, 42, 0.88)';
        let borderHex = 'rgba(148, 163, 184, 0.5)';
        let textHex = '#fde68a';

        if (isForcedRideCar) {
          badgeText = `🔫 ${forcedRideStyleLabel || 'Przymusowy kurs'}`;
          bgFill = 'rgba(127, 29, 29, 0.94)';
          borderHex = 'rgba(248, 113, 113, 0.85)';
          textHex = '#fecaca';
        } else {
          const seatTag =
            passengerTrafficCar?.seatId === 'front_right'
              ? 'Przód'
              : passengerTrafficCar?.seatId === 'rear_right'
                ? 'Tył P'
                : passengerTrafficCar?.seatId === 'rear_center'
                  ? 'Tył Śr.'
                  : 'Tył L';
          badgeText = `💺 ${seatTag}`;
          bgFill = 'rgba(7, 89, 133, 0.94)';
          borderHex = 'rgba(56, 189, 248, 0.88)';
          textHex = '#e0f2fe';
        }

        ctx.save();
        ctx.font = '700 10px "Plus Jakarta Sans", sans-serif';
        ctx.textAlign = 'center';
        const tw = Math.min(240, Math.max(84, ctx.measureText(badgeText).width + 16));
        const bx = tCar.x - tw / 2;
        const by = tCar.y - Math.max(tCar.width, tCar.length * 0.55) / 2 - 26;
        ctx.fillStyle = bgFill;
        drawRoundedRect(ctx, bx, by, tw, 18, 6);
        ctx.fill();
        ctx.strokeStyle = borderHex;
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.fillStyle = textHex;
        ctx.fillText(badgeText, tCar.x, by + 12.5);
        ctx.restore();
      }
    }

    // Left/Right turn signal blinkers when turning, changing lanes, or pulling aside for police sirens
    const activeBlinkerSide =
      tCar.blinkerDir ?? ((tCar.pulloverOffsetPx ?? 0) > 4 ? 'right' : null);
    if (activeBlinkerSide && !tCar.abandonedForPlayer && Math.floor(nowSec * 3.8) % 2 === 0) {
      const sideSign = activeBlinkerSide === 'left' ? -1 : 1;
      const latY = sideSign * tCar.width * 0.42;
      ctx.save();
      ctx.translate(tCar.x, tCar.y);
      ctx.rotate(carAngle);
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.arc(tCar.length * 0.44, latY, 3.2, 0, Math.PI * 2);
      ctx.arc(-tCar.length * 0.44, latY, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(245, 158, 11, 0.42)';
      ctx.beginPath();
      ctx.arc(tCar.length * 0.44, latY, 6.4, 0, Math.PI * 2);
      ctx.arc(-tCar.length * 0.44, latY, 6.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Show vehicle brand & model from several meters away (~360 px ≈ 21 m)
    const distTrafficLabel = Math.hypot(tCar.x - player.x, tCar.y - player.y);
    if (distTrafficLabel < VEHICLE_NAME_MAX_DIST) {
      const isPassengerClass =
        !tCar.vehicleKind ||
        tCar.vehicleKind === 'car' ||
        tCar.vehicleKind === 'suv' ||
        tCar.vehicleKind === 'sport';
      if (isPassengerClass && (!tCar.brand || !tCar.modelName)) {
        ensureTrafficCarVehicleIdentity(tCar);
      }
      const trafficLabel =
        tCar.brand && tCar.modelName
          ? `${tCar.brand} ${tCar.modelName}`
          : tCar.vehicleKind === 'police'
            ? 'Radiowóz Policji'
            : tCar.vehicleKind === 'semi_truck'
              ? 'Ciągnik siodłowy TIR'
              : tCar.vehicleKind === 'bus'
                ? 'Autobus'
                : tCar.vehicleKind === 'motorcycle'
                  ? 'Motocykl'
                  : tCar.vehicleKind === 'municipal'
                    ? 'Służby miejskie'
                    : tCar.vehicleKind === 'van'
                      ? 'Furgon dostawczy'
                      : '';
      if (trafficLabel) {
        const trafficHalfY =
          tCar.vehicleKind === 'semi_truck'
            ? 42
            : Math.abs(Math.sin(carAngle)) * (tCar.length / 2) +
              Math.abs(Math.cos(carAngle)) * (tCar.width / 2);
        const hasStatusPillAbove =
          Boolean(forcedRideCarId && forcedRideCarId === tCar.id) ||
          Boolean(passengerTrafficCar && passengerTrafficCar.carId === tCar.id);
        const trafficAccent =
          tCar.vehicleKind === 'police'
            ? 'rgba(96, 165, 250, 0.85)'
            : tCar.carClass === 'sport' || tCar.vehicleKind === 'sport'
              ? 'rgba(244, 63, 94, 0.78)'
              : nearbyTrafficCarId === tCar.id
                ? 'rgba(251, 191, 36, 0.9)'
                : 'rgba(148, 163, 184, 0.62)';
        drawVehicleBrandModelTag(
          tCar.x,
          tCar.y - trafficHalfY - (hasStatusPillAbove ? 26 : 6),
          trafficLabel,
          distTrafficLabel,
          trafficAccent,
          nearbyTrafficCarId === tCar.id
        );
      }
    }
    ctx.restore();
  }

  // ========================
  // 4E. COMPANY & PLAYER OWNED TRUCKS IN LIVE WORLD (PARKED AT BASE OR DRIVING DISPATCHES)
  // ========================
  if (companyLiveTrucks.length > 0) {
    const truckBlinkOn = Math.floor(nowSec * 3.8) % 2 === 0;
    for (const cTruck of companyLiveTrucks) {
      const isMoving = cTruck.speedKmh > 1;
      const isBreakdown = cTruck.liveStatus === 'awaria';
      drawTopDownTruckRig(ctx, {
        x: cTruck.x,
        y: cTruck.y,
        angle: cTruck.angle,
        scale: 1.24,
        paintHex: cTruck.paintHex,
        isSoloRigid: cTruck.isSoloRigid,
        hasTrailer: cTruck.hasTrailer,
        trailerAngle: cTruck.trailerAngle,
        trailerHex: cTruck.trailerHex,
        trailerType: cTruck.trailerType,
        truckBodyType: cTruck.truckBodyType,
        headlightsOn: isMoving && lighting.headlightsOn,
        drlOn: isMoving,
        braking: cTruck.braking,
        highlight: isBreakdown,
        highlightColor: isBreakdown ? 'rgba(239, 68, 68, 0.92)' : 'rgba(56, 189, 248, 0.72)',
        plateNumber: cTruck.plateNumber,
        blinkerDir: cTruck.blinkerDir ?? null,
        hazardBlink: cTruck.hazardBlink,
        blinkerOn: truckBlinkOn,
        bodyTypeLabel: cTruck.bodyTypeLabel,
        companyLiveryLabel: cTruck.companyLiveryLabel,
        truckBrand: cTruck.brand,
      });

      // Live floating status pill over every company truck in view
      const distPlayerTruck = Math.hypot(cTruck.x - player.x, cTruck.y - player.y);
      if (distPlayerTruck < 2600) {
        const badgeColor =
          cTruck.liveStatus === 'awaria'
            ? '#ef4444'
            : cTruck.liveStatus === 'w_trasie'
              ? '#38bdf8'
              : cTruck.liveStatus === 'zaladunek' || cTruck.liveStatus === 'rozladunek'
                ? '#f59e0b'
                : cTruck.liveStatus === 'powrot_do_bazy'
                  ? '#a855f7'
                  : '#22c55e';
        const truckBrandModel = [cTruck.brand, cTruck.model].filter(Boolean).join(' ');
        const pillTitle = cTruck.driverName
          ? `🚛 ${truckBrandModel} · ${cTruck.plateNumber} · ${cTruck.statusLabel} (${cTruck.driverName.split(' ')[0]})`
          : `🚛 ${truckBrandModel} · ${cTruck.plateNumber} · ${cTruck.statusLabel}`;
        ctx.save();
        ctx.font = '800 9.5px "Plus Jakarta Sans", sans-serif';
        ctx.textAlign = 'center';
        const pw = Math.min(310, Math.max(125, ctx.measureText(pillTitle).width + 16));
        const px = cTruck.x - pw / 2;
        const py = cTruck.y - 44;
        ctx.fillStyle = 'rgba(9, 13, 22, 0.9)';
        drawRoundedRect(ctx, px, py, pw, 18, 6);
        ctx.fill();
        ctx.strokeStyle = badgeColor;
        ctx.lineWidth = 1.3;
        ctx.stroke();
        ctx.fillStyle = '#f8fafc';
        ctx.fillText(pillTitle, cTruck.x, py + 12.5);
        ctx.restore();
      }
    }
  }

  // Active Carjacking Live Animations (Exiting Driver, Hands Up, Money Handover, 112 Witness Call)
  if (carjackingScene) {
    const cj = carjackingScene;

    // 1. Weapon Threat Indicator beside Player
    if (cj.phase === 'confronting' || cj.phase === 'approaching' || cj.phase === 'handing_money') {
      ctx.save();
      if (cj.weaponPressed) {
        const pulseR = 13.5 + Math.sin(nowSec * 12) * 2.5;
        ctx.strokeStyle = 'rgba(244, 63, 94, 0.9)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(player.x + 14, player.y - 16, pulseR, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.font = '700 13px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = cj.weaponPressed ? 'rgba(190, 18, 60, 0.95)' : 'rgba(127, 29, 29, 0.85)';
      ctx.beginPath();
      ctx.arc(player.x + 14, player.y - 16, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillText(cj.weapon.icon, player.x + 14, player.y - 11.5);
      ctx.restore();
    }

    // 2. Animated Money Handover (flying banknotes from car window to player)
    if (cj.phase === 'handing_money' && cj.cashFlyingAmount > 0) {
      const t = Math.max(0, Math.min(1, cj.moneyHandoverProgress));
      for (let i = 0; i < 4; i++) {
        const localT = Math.max(0, Math.min(1, t * 1.35 - i * 0.14));
        const bx = cj.carX + (player.x - cj.carX) * localT + Math.sin(localT * Math.PI) * (i - 1.5) * 6;
        const by = cj.carY + (player.y - cj.carY) * localT - Math.sin(localT * Math.PI) * 14;
        ctx.save();
        ctx.translate(bx, by);
        ctx.rotate(localT * 1.4 + i * 0.5);
        ctx.fillStyle = '#22c55e';
        ctx.strokeStyle = '#064e3b';
        ctx.lineWidth = 1;
        ctx.fillRect(-6, -3.5, 12, 7);
        ctx.strokeRect(-6, -3.5, 12, 7);
        ctx.restore();
      }
      ctx.save();
      ctx.font = '800 12px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#4ade80';
      ctx.fillText(
        `+${cj.cashFlyingAmount.toLocaleString('pl-PL')} zł`,
        (cj.carX + player.x) / 2,
        Math.min(cj.carY, player.y) - 24 - t * 18
      );
      ctx.restore();
    }

    // 3. Animated Exiting / Fleeing NPC Driver on Foot (with hands raised & facial expression icon)
    if (
      cj.phase === 'driver_exiting' ||
      cj.phase === 'driver_fleeing_foot' ||
      (cj.driverExited && cj.phase === 'car_ready_to_enter')
    ) {
      ctx.save();
      ctx.translate(cj.driverFootX, cj.driverFootY);
      ctx.rotate(cj.driverFootAngle);
      // Shadow
      ctx.fillStyle = 'rgba(0,0,0,0.32)';
      ctx.beginPath();
      ctx.ellipse(2, 3, 10, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      // Torso
      ctx.fillStyle = cj.driver.shirtHex;
      drawRoundedRect(ctx, -6, -9, 12, 18, 5);
      ctx.fill();
      // Arms raised forward/up in surrender when hands up
      ctx.strokeStyle = cj.driver.skinHex;
      ctx.lineWidth = 3.2;
      ctx.lineCap = 'round';
      if (cj.driverHandsUp) {
        ctx.beginPath();
        ctx.moveTo(2, -8);
        ctx.lineTo(10, -11);
        ctx.moveTo(2, 8);
        ctx.lineTo(10, 11);
        ctx.stroke();
      }
      // Head
      ctx.fillStyle = cj.driver.skinHex;
      ctx.beginPath();
      ctx.arc(1, 0, 5.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = cj.driver.hairHex;
      ctx.beginPath();
      ctx.arc(-1, 0, 5.2, Math.PI * 0.55, Math.PI * 1.45);
      ctx.fill();
      ctx.restore();

      // Overhead reaction/112 icon above driver
      ctx.save();
      ctx.font = '700 11px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      const iconLabel = cj.driverCallingPolice
        ? '📞 112!'
        : cj.driverPulledOut && cj.phase === 'driver_exiting'
          ? '💥 Wyrzucony!'
          : cj.driverHandsUp
            ? '🙌 Poddaję się!'
            : '🏃 Ucieka!';
      const lw = ctx.measureText(iconLabel).width + 12;
      ctx.fillStyle = cj.driverCallingPolice ? 'rgba(185, 28, 28, 0.92)' : 'rgba(15, 23, 42, 0.88)';
      drawRoundedRect(ctx, cj.driverFootX - lw / 2, cj.driverFootY - 30, lw, 17, 5);
      ctx.fill();
      ctx.fillStyle = cj.driverCallingPolice ? '#fecaca' : '#fef08a';
      ctx.fillText(iconLabel, cj.driverFootX, cj.driverFootY - 18);
      ctx.restore();
    }

    // 4. Witness calling 112 indicator on street
    if (cj.witnessCallingPolice && cj.witnessCount > 0) {
      ctx.save();
      ctx.font = '700 10px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      const wLabel = '👁️ Świadek dzwoni na 112!';
      const ww = ctx.measureText(wLabel).width + 12;
      ctx.fillStyle = 'rgba(185, 28, 28, 0.92)';
      drawRoundedRect(ctx, cj.witnessAlertX - ww / 2, cj.witnessAlertY - 34, ww, 18, 5);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.fillText(wLabel, cj.witnessAlertX, cj.witnessAlertY - 21.5);
      ctx.restore();
    }
  }

  // Circulating MZK Line 105 City Buses
  for (const bus of cityBuses) {
    drawTopDownCityBus(ctx, bus, playerBusId === bus.id, lighting, nowSec);
  }

  // Live Intercity Coach (PKS or FlixBus picking up / departing)
  if (liveIntercityCoach) {
    drawTopDownIntercityCoach(ctx, liveIntercityCoach, lighting, nowSec);
  }

  if (policePatrol.active) {
    drawPoliceCruiser(ctx, policePatrol, nowSec, lighting.headlightsOn);
  }

  // Autonomous Komenda Policji patrol units operating across the city
  for (let uIdx = 0; uIdx < policeUnits.length; uIdx++) {
    const unit = policeUnits[uIdx];
    if (unit.dutyStatus === 'na_komendzie' || unit.dutyStatus === 'przerwa') continue;
    if (!Number.isFinite(unit.x) || !Number.isFinite(unit.y)) continue;
    const angle = Math.abs(unit.vx) + Math.abs(unit.vy) > 0.01 ? Math.atan2(unit.vy, unit.vx) : 0;
    const flashEmergency = unit.dutyStatus === 'interwencja' || unit.dutyStatus === 'kontrola_drogowa';
    const unitVariants: PoliceCruiserVariant[] = ['passat', 'crafter', 'man_tge'];
    drawPoliceCruiser(
      ctx,
      {
        active: true,
        x: unit.x,
        y: unit.y,
        lane: 0,
        angle,
        sirenActive: flashEmergency,
        vehicleVariant: unitVariants[uIdx % unitVariants.length],
        interceptStatusText: flashEmergency ? `🚨 ${unit.callsign}` : unit.callsign,
      },
      nowSec,
      lighting.headlightsOn || flashEmergency
    );
  }

  // Live Road Accident Emergency Services (Policja, Karetka ZRM, Straż Pożarna) & Witnesses
  if (accidentSceneVisual) {
    drawAccidentSceneEntities(ctx, accidentSceneVisual, nowSec, lighting.headlightsOn);
  }

  // ========================
  // 4E. LIVE PKP TRAINS (PENDOLINO, INTERCITY, POLREGIO & PKP CARGO)
  // ========================
  if (liveTrains.length > 0) {
    drawLiveTrainsLayer(
      ctx,
      liveTrains,
      lighting,
      nowSec,
      railVisMinX,
      railVisMaxX,
      railVisMinY,
      railVisMaxY
    );
  }

  // Parked bikes locked at sidewalk racks (for stealth lock-cutting theft)
  for (const pBike of parkedBikes) {
    if (pBike.stolen) continue;
    const isNearBike = nearbyParkedBikeId === pBike.id;
    ctx.save();
    ctx.translate(pBike.x, pBike.y);
    ctx.rotate(-Math.PI / 2);
    drawTopDownBikeGeometry(ctx, pBike.frameColor, isNearBike, '#f59e0b');
    ctx.restore();
  }

  // Passing NPC Cyclists on sidewalks & non-motorway road shoulders (warm summer weather)
  for (const cyc of cyclists) {
    if (cyc.robbed) continue;
    const isNearCyc = nearbyCyclistId === cyc.id;
    const isVertical = cyc.axis === 'y';
    const rotRad = isVertical
      ? cyc.direction === 1
        ? Math.PI / 2
        : -Math.PI / 2
      : cyc.direction === 1
        ? 0
        : Math.PI;
    const pedal = Math.sin((cyc.pedalPhase ?? 0) + nowSec * 6.5);
    ctx.save();
    ctx.translate(cyc.x, cyc.y);
    ctx.rotate(rotRad);
    drawTopDownBikeGeometry(ctx, cyc.frameColor, isNearCyc, '#ef4444');
    // Subtle front white LED & rear red reflector at dusk/night
    if (lighting.phase !== 'day') {
      ctx.fillStyle = 'rgba(254, 249, 195, 0.28)';
      ctx.beginPath();
      ctx.moveTo(15, 0);
      ctx.lineTo(48, -11);
      ctx.lineTo(48, 11);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(14.5, 0, 2.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(-14.5, 0, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
    // Slight pedaling leg/knee accents
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.arc(2 + pedal * 2.4, -5.8, 2.2, 0, Math.PI * 2);
    ctx.arc(2 - pedal * 2.4, 5.8, 2.2, 0, Math.PI * 2);
    ctx.fill();
    // Cyclist rider torso & helmet using individual summer colors
    ctx.fillStyle = cyc.riderOutfitHex || '#0ea5e9';
    drawRoundedRect(ctx, -6, -9, 12, 18, 5);
    ctx.fill();
    ctx.fillStyle = cyc.helmetHex || '#facc15';
    ctx.beginPath();
    ctx.arc(1.5, 0, 6.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // ========================
  // 5B. LIVING PEDESTRIANS, CAR SPOTTERS & NIGHT "DZIWNI LUDZIE"
  // ========================
  for (const ped of pedestrians) {
    if (ped.isDatingNpc && ped.isActiveCompanion && ped.companionMode === 'in_car') {
      continue;
    }
    const isNearPed = nearbyPedestrianId === ped.id;
    const isWeirdo = ped.kind === 'weirdo';
    const isSpotter = ped.kind === 'spotter';
    const isTakingPhoto = isSpotter && (ped.photoPoseTimerSec ?? 0) > 0;
    const flashTimer = ped.photoFlashTimerSec ?? 0;

    // If a spotter is firing a camera flash at a luxury car, draw the flash cone & target reflection in world space
    if (
      isSpotter &&
      flashTimer > 0 &&
      typeof ped.photoTargetX === 'number' &&
      typeof ped.photoTargetY === 'number'
    ) {
      const flashAlpha = Math.min(1, flashTimer / 0.48);
      const aimAngle = Math.atan2(ped.photoTargetY - ped.y, ped.photoTargetX - ped.x);
      const distToTarget = Math.min(
        310,
        Math.hypot(ped.photoTargetX - ped.x, ped.photoTargetY - ped.y)
      );

      ctx.save();
      ctx.translate(ped.x, ped.y);
      ctx.rotate(aimAngle);
      const coneGrad = ctx.createLinearGradient(10, 0, distToTarget, 0);
      coneGrad.addColorStop(0, `rgba(255, 255, 255, ${0.88 * flashAlpha})`);
      coneGrad.addColorStop(0.35, `rgba(254, 240, 138, ${0.55 * flashAlpha})`);
      coneGrad.addColorStop(1, 'rgba(254, 240, 138, 0)');
      ctx.fillStyle = coneGrad;
      ctx.beginPath();
      ctx.moveTo(10, 0);
      ctx.lineTo(distToTarget, -distToTarget * 0.28);
      ctx.lineTo(distToTarget, distToTarget * 0.28);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // Flash sparkle on the photographed luxury car itself
      ctx.save();
      ctx.translate(ped.photoTargetX, ped.photoTargetY);
      ctx.strokeStyle = `rgba(255, 255, 255, ${0.85 * flashAlpha})`;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(0, 0, 26 + (1 - flashAlpha) * 14, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    ctx.save();
    ctx.translate(ped.x, ped.y);

    // Downed pedestrian injured in a road accident — stays stationary on asphalt until EMS arrives
    if (ped.injuredState) {
      const inj = ped.injuredState;
      const isFatalOrCrit = inj.outcome === 'fatal' || inj.outcome === 'critical';
      const isSerious = inj.outcome === 'serious' || inj.outcome === 'unconscious';
      const ringColor = isFatalOrCrit
        ? `rgba(239, 68, 68, ${0.55 + Math.sin(nowSec * 7) * 0.3})`
        : isSerious
          ? `rgba(245, 158, 11, ${0.5 + Math.sin(nowSec * 5) * 0.25})`
          : 'rgba(250, 204, 21, 0.55)';
      ctx.strokeStyle = ringColor;
      ctx.lineWidth = isFatalOrCrit ? 2.8 : 2.1;
      ctx.beginPath();
      ctx.arc(0, 0, inj.aidDispatched ? 22 + Math.sin(nowSec * 8) * 3 : 20, 0, Math.PI * 2);
      ctx.stroke();

      if (inj.outcome === 'fatal' || inj.outcome === 'critical') {
        ctx.fillStyle = 'rgba(127, 29, 29, 0.42)';
        ctx.beginPath();
        ctx.ellipse(-2, 3, 14, 9, inj.lieAngleRad, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.save();
      ctx.rotate(inj.lieAngleRad);
      // Lying silhouette on ground (no walking stride)
      ctx.fillStyle = 'rgba(0,0,0,0.38)';
      ctx.beginPath();
      ctx.ellipse(0, 2, 16, 7.5, 0, 0, Math.PI * 2);
      ctx.fill();

      // Legs
      ctx.fillStyle = '#1e293b';
      drawRoundedRect(ctx, -16, -4.5, 10, 9, 3);
      ctx.fill();
      // Torso
      ctx.fillStyle = ped.shirtHex;
      drawRoundedRect(ctx, -6, -6, 13, 12, 4);
      ctx.fill();
      // Head
      ctx.fillStyle = '#f1c27d';
      ctx.beginPath();
      ctx.arc(10.5, 0, 4.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.font = 'bold 9px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = isFatalOrCrit ? '#fecaca' : '#fde68a';
      ctx.fillText(
        inj.aidDispatched ? '🚑 POMOC W DRODZE' : isFatalOrCrit ? '⚠ POSZKODOWANY' : '⚠ LEŻY',
        0,
        -24
      );
      ctx.restore();
      continue;
    }

    const isLookingAtCar =
      !isSpotter &&
      Boolean(ped.isCarMeetNpc) &&
      (ped.attentionTimerSec ?? 0) > 0 &&
      typeof ped.attentionTargetX === 'number' &&
      typeof ped.attentionTargetY === 'number';
    const attMode = ped.attentionMode;

    if (isWeirdo || isSpotter || isNearPed || ped.isCarMeetNpc || ped.isDatingNpc) {
      ctx.strokeStyle = isNearPed
        ? '#f43f5e'
        : ped.isDatingNpc
          ? `rgba(244, 63, 94, ${0.58 + Math.sin(nowSec * 3.5) * 0.2})`
          : isSpotter
            ? isTakingPhoto
              ? `rgba(250, 204, 21, ${0.75 + Math.sin(nowSec * 10) * 0.22})`
              : 'rgba(56, 189, 248, 0.55)'
            : isLookingAtCar
              ? attMode === 'admire'
                ? `rgba(250, 204, 21, ${0.72 + Math.sin(nowSec * 7 + ped.erraticPhase) * 0.24})`
                : attMode === 'envy'
                  ? `rgba(192, 132, 252, ${0.7 + Math.sin(nowSec * 6 + ped.erraticPhase) * 0.24})`
                  : attMode === 'respect'
                    ? `rgba(52, 211, 153, ${0.66 + Math.sin(nowSec * 5 + ped.erraticPhase) * 0.2})`
                    : `rgba(244, 63, 94, ${0.65 + Math.sin(nowSec * 6) * 0.2})`
              : ped.isCarMeetNpc
                ? ped.meetRole === 'vip_owner'
                  ? 'rgba(167, 139, 250, 0.72)'
                  : ped.meetRole === 'street_racer'
                    ? 'rgba(248, 113, 113, 0.75)'
                    : 'rgba(251, 191, 36, 0.65)'
                : `rgba(192, 132, 252, ${0.45 + Math.sin(nowSec * 5) * 0.25})`;
      ctx.lineWidth = isNearPed || isTakingPhoto || isLookingAtCar || ped.isDatingNpc ? 2.6 : 1.8;
      ctx.beginPath();
      ctx.arc(0, 0, isLookingAtCar ? 19 + Math.sin(nowSec * 5 + ped.erraticPhase) * 1.6 : 18, 0, Math.PI * 2);
      ctx.stroke();
    }

    const isChild = isChildPedestrian(ped);
    const bodyScale = isChild ? (ped.childScale ?? 0.72) : 1;

    ctx.save();
    if (bodyScale !== 1) {
      ctx.scale(bodyScale, bodyScale);
    }
    const walkSway = isWeirdo
      ? Math.sin(nowSec * 6 + ped.erraticPhase) * 0.28
      : 0;
    const isCompanionLinked = Boolean(ped.isDatingNpc && ped.isActiveCompanion && datingCompanionLink);
    const isPartnerWalkingOrHolding = Boolean(
      isCompanionLinked &&
        (datingCompanionLink?.mode === 'holding_hands' || datingCompanionLink?.mode === 'walking')
    );
    const facingAngle =
      isTakingPhoto &&
      typeof ped.photoTargetX === 'number' &&
      typeof ped.photoTargetY === 'number'
        ? Math.atan2(ped.photoTargetY - ped.y, ped.photoTargetX - ped.x)
        : isLookingAtCar &&
            typeof ped.attentionTargetX === 'number' &&
            typeof ped.attentionTargetY === 'number'
          ? Math.atan2(ped.attentionTargetY - ped.y, ped.attentionTargetX - ped.x)
          : isCompanionLinked && datingCompanionLink?.mode === 'hugging'
            ? Math.atan2(player.y - ped.y, player.x - ped.x)
            : isPartnerWalkingOrHolding && typeof datingCompanionLink?.playerAngle === 'number'
              ? datingCompanionLink.playerAngle
              : (ped.direction === 1 ? 0 : Math.PI) + walkSway;
    ctx.rotate(facingAngle);

    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath();
    ctx.ellipse(1, 2, 9, 10, 0, 0, Math.PI * 2);
    ctx.fill();

    // Stride feet (synced smoothly when walking with player)
    const stride = isTakingPhoto
      ? 1.5
      : isCompanionLinked
        ? (datingCompanionLink?.isMoving
            ? Math.sin(datingCompanionLink?.walkPhase ?? nowSec * 6) * 5.2
            : Math.sin(nowSec * 1.8) * 0.4)
        : Math.sin(ped.erraticPhase * 9) * 5;
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.ellipse(stride, -4.5, 4, 2.2, 0, 0, Math.PI * 2);
    ctx.ellipse(-stride, 4.5, 4, 2.2, 0, 0, Math.PI * 2);
    ctx.fill();

    // School backpack on walking children
    if (isChild) {
      ctx.fillStyle = ped.backpackHex || '#f97316';
      drawRoundedRect(ctx, -10.5, -6.5, 5.5, 13, 2);
      ctx.fill();
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 0.9;
      ctx.stroke();
    }

    // Animated outer & walking arms for Blisko.pl companion
    if (ped.isDatingNpc) {
      const compArmSwing = isCompanionLinked && !datingCompanionLink?.isMoving ? 0 : -stride * 0.9;
      const partnerSkin = (isCompanionLinked && datingCompanionLink?.partnerSkinHex) || '#f1c27d';
      if (!(isCompanionLinked && datingCompanionLink?.mode === 'holding_hands')) {
        // Left arm (-y side)
        ctx.fillStyle = ped.shirtHex;
        drawRoundedRect(ctx, -3 + compArmSwing, -12, 8.5, 3.6, 1.8);
        ctx.fill();
        ctx.fillStyle = partnerSkin;
        ctx.beginPath();
        ctx.arc(5.5 + compArmSwing, -10.2, 2.1, 0, Math.PI * 2);
        ctx.fill();
      }
      // Outer / right arm (+y side) swings naturally with stride
      ctx.fillStyle = ped.shirtHex;
      drawRoundedRect(ctx, -3 - compArmSwing, 8.4, 8.5, 3.6, 1.8);
      ctx.fill();
      ctx.fillStyle = partnerSkin;
      ctx.beginPath();
      ctx.arc(5.5 - compArmSwing, 10.2, 2.1, 0, Math.PI * 2);
      ctx.fill();
    }

    // Shoulders
    ctx.fillStyle = ped.shirtHex;
    drawRoundedRect(ctx, -6, -9.5, 12, 19, 5);
    ctx.fill();

    // Spotter DSLR Camera & Telephoto Lens held in front
    if (isSpotter) {
      // Arms raised holding camera
      ctx.fillStyle = ped.shirtHex;
      drawRoundedRect(ctx, 2, -7.5, 7, 3.5, 1.5);
      ctx.fill();
      drawRoundedRect(ctx, 2, 4, 7, 3.5, 1.5);
      ctx.fill();

      // DSLR body + white/black telephoto lens barrel
      ctx.fillStyle = '#0f172a';
      drawRoundedRect(ctx, 6.5, -4.5, 5.5, 9, 1.5);
      ctx.fill();
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(11.5, -2.3, 6.5, 4.6);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(15.2, -2.3, 1.2, 4.6); // Canon L-series red ring
      ctx.fillStyle = '#020617';
      ctx.fillRect(17.5, -2.5, 1.8, 5);

      // Camera flash starburst at lens tip
      if (flashTimer > 0) {
        const fa = Math.min(1, flashTimer / 0.48);
        ctx.save();
        ctx.translate(19.5, 0);
        ctx.fillStyle = `rgba(255, 255, 255, ${fa})`;
        ctx.beginPath();
        ctx.arc(0, 0, 8 * fa + 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = `rgba(254, 240, 138, ${fa})`;
        ctx.lineWidth = 2;
        for (let r = 0; r < 4; r++) {
          const a = (r * Math.PI) / 4;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * -13, Math.sin(a) * -13);
          ctx.lineTo(Math.cos(a) * 13, Math.sin(a) * 13);
          ctx.stroke();
        }
        ctx.restore();
      }
    }

    // Head / Hat
    ctx.fillStyle = '#f1c27d';
    ctx.beginPath();
    ctx.arc(1, 0, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = ped.headHex;
    ctx.beginPath();
    ctx.arc(-0.5, 0, 6, Math.PI * 0.4, Math.PI * 1.6);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    if (isChild && (isNearPed || (ped.speechTimerSec ?? 0) > 0)) {
      const kLabel = `🎒 ${ped.name}`;
      const kw = Math.max(82, Math.min(148, kLabel.length * 5.8 + 14));
      ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
      drawRoundedRect(ctx, -kw / 2, -29, kw, 15, 5);
      ctx.fill();
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = '#e0f2fe';
      ctx.font = '800 8.5px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(kLabel, 0, -19, kw - 8);
      if (ped.currentSpeech) {
        const bw = Math.max(120, Math.min(220, ped.currentSpeech.length * 5 + 16));
        ctx.fillStyle = 'rgba(15, 23, 42, 0.94)';
        drawRoundedRect(ctx, -bw / 2, -47, bw, 15, 5);
        ctx.fill();
        ctx.fillStyle = '#fde68a';
        ctx.font = '700 8px "Plus Jakarta Sans", sans-serif';
        ctx.fillText(ped.currentSpeech, 0, -37, bw - 10);
      }
    }

    // Spotter badge, camera flash pop-up & enthusiastic car-spotting speech bubble
    if (isSpotter) {
      const badgeLabel =
        isTakingPhoto && ped.photoTargetLabel
          ? `📸 Spotter → ${ped.photoTargetLabel} (${ped.photoTargetIsMoving ? 'w ruchu' : 'stoi'})`
          : `📸 ${ped.name}`;
      const badgeW = Math.max(134, Math.min(220, badgeLabel.length * 5.6 + 18));
      ctx.fillStyle = isTakingPhoto ? 'rgba(124, 45, 18, 0.94)' : 'rgba(15, 23, 42, 0.9)';
      drawRoundedRect(ctx, -badgeW / 2, -36, badgeW, 17, 6);
      ctx.fill();
      ctx.strokeStyle = isTakingPhoto ? '#facc15' : '#38bdf8';
      ctx.lineWidth = 1.3;
      ctx.stroke();
      ctx.fillStyle = isTakingPhoto ? '#fef08a' : '#e0f2fe';
      ctx.font = '800 9px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(badgeLabel, 0, -24.5, badgeW - 10);

      if (flashTimer > 0) {
        ctx.fillStyle = 'rgba(250, 204, 21, 0.96)';
        drawRoundedRect(ctx, -44, -76, 88, 16, 6);
        ctx.fill();
        ctx.fillStyle = '#0f172a';
        ctx.font = '900 9px "Plus Jakarta Sans", sans-serif';
        ctx.fillText('📸 *FLESZ!*', 0, -65);
      }

      if ((isTakingPhoto || isNearPed) && ped.currentSpeech) {
        ctx.fillStyle = 'rgba(15, 23, 42, 0.95)';
        drawRoundedRect(ctx, -118, -56, 236, 17, 6);
        ctx.fill();
        ctx.strokeStyle = 'rgba(250, 204, 21, 0.65)';
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.fillStyle = '#fde047';
        ctx.font = '700 8.5px "Plus Jakarta Sans", sans-serif';
        ctx.fillText(ped.currentSpeech, 0, -44.5, 224);
      }
    }

    // Car Meet attendee (VIP / Tuner / Racer / Spectator) badge & live reaction bubble
    if (ped.isCarMeetNpc && !isSpotter) {
      const roleEmoji =
        ped.meetRole === 'vip_owner'
          ? '👑'
          : ped.meetRole === 'street_racer'
            ? '🏁'
            : ped.meetRole === 'tuner'
              ? '🔧'
              : '👀';
      const shortName = ped.name.split('·')[0].trim();
      const badgeLabel = isLookingAtCar
        ? attMode === 'admire'
          ? `🔥 ${shortName}`
          : attMode === 'envy'
            ? `👀 ${shortName}`
            : attMode === 'shame'
              ? `😂 ${shortName}`
              : `${roleEmoji} ${shortName}`
        : `${roleEmoji} ${shortName}`;
      const badgeW = Math.max(92, Math.min(180, badgeLabel.length * 5.8 + 16));
      ctx.fillStyle =
        isLookingAtCar && attMode === 'admire'
          ? 'rgba(120, 53, 15, 0.94)'
          : isLookingAtCar && attMode === 'envy'
            ? 'rgba(59, 7, 100, 0.94)'
            : isLookingAtCar && attMode === 'shame'
              ? 'rgba(136, 19, 55, 0.94)'
              : 'rgba(15, 23, 42, 0.88)';
      drawRoundedRect(ctx, -badgeW / 2, -36, badgeW, 17, 6);
      ctx.fill();
      ctx.strokeStyle =
        isLookingAtCar && attMode === 'admire'
          ? '#facc15'
          : isLookingAtCar && attMode === 'envy'
            ? '#c084fc'
            : isLookingAtCar && attMode === 'shame'
              ? '#fb7185'
              : '#38bdf8';
      ctx.lineWidth = isLookingAtCar ? 1.5 : 1.1;
      ctx.stroke();
      ctx.fillStyle =
        isLookingAtCar && attMode === 'admire'
          ? '#fef08a'
          : isLookingAtCar && attMode === 'envy'
            ? '#f3e8ff'
            : '#f8fafc';
      ctx.font = '800 8.8px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(badgeLabel, 0, -24.5, badgeW - 10);

      const showBubble =
        Boolean(ped.currentSpeech) &&
        (isNearPed || (ped.speechTimerSec ?? 0) > 0 || isLookingAtCar);
      if (showBubble && ped.currentSpeech) {
        const bw = Math.max(150, Math.min(248, ped.currentSpeech.length * 5.1 + 18));
        ctx.fillStyle = 'rgba(15, 23, 42, 0.95)';
        drawRoundedRect(ctx, -bw / 2, -56, bw, 17, 6);
        ctx.fill();
        ctx.strokeStyle =
          attMode === 'admire'
            ? 'rgba(250, 204, 21, 0.72)'
            : attMode === 'envy'
              ? 'rgba(192, 132, 252, 0.72)'
              : attMode === 'shame'
                ? 'rgba(251, 113, 133, 0.75)'
                : 'rgba(56, 189, 248, 0.65)';
        ctx.lineWidth = 1.1;
        ctx.stroke();
        ctx.fillStyle =
          attMode === 'admire'
            ? '#fef08a'
            : attMode === 'envy'
              ? '#e9d5ff'
              : attMode === 'shame'
                ? '#fecdd3'
                : '#bae6fd';
        ctx.font = '700 8.4px "Plus Jakarta Sans", sans-serif';
        ctx.fillText(ped.currentSpeech, 0, -44.5, bw - 12);
      }
    }

    // Weirdo badge & speech bubble
    if (isWeirdo) {
      ctx.fillStyle = 'rgba(46, 16, 101, 0.92)';
      drawRoundedRect(ctx, -64, -36, 128, 17, 6);
      ctx.fill();
      ctx.strokeStyle = '#c084fc';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.fillStyle = '#f3e8ff';
      ctx.font = '800 9px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`🌙 ${ped.name}`, 0, -24.5);

      if (isNearPed && ped.currentSpeech) {
        ctx.fillStyle = 'rgba(15, 23, 42, 0.94)';
        drawRoundedRect(ctx, -95, -56, 190, 17, 6);
        ctx.fill();
        ctx.fillStyle = '#fde047';
        ctx.font = '700 8.5px "Plus Jakarta Sans", sans-serif';
        ctx.fillText(ped.currentSpeech, 0, -44.5, 180);
      }
    }

    // Blisko.pl dating NPC badge & speech bubble
    if (ped.isDatingNpc) {
      const badgeLabel = ped.name;
      const badgeW = Math.max(106, Math.min(180, badgeLabel.length * 6 + 18));
      ctx.fillStyle = 'rgba(76, 5, 25, 0.92)';
      drawRoundedRect(ctx, -badgeW / 2, -36, badgeW, 17, 6);
      ctx.fill();
      ctx.strokeStyle = '#fb7185';
      ctx.lineWidth = 1.25;
      ctx.stroke();
      ctx.fillStyle = '#ffe4e6';
      ctx.font = '800 9px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(badgeLabel, 0, -24.5, badgeW - 10);

      if (isNearPed) {
        const line = ped.currentSpeech || ped.speechLines[0] || '';
        if (line) {
          ctx.fillStyle = 'rgba(15, 23, 42, 0.94)';
          drawRoundedRect(ctx, -108, -56, 216, 17, 6);
          ctx.fill();
          ctx.strokeStyle = 'rgba(251, 113, 133, 0.6)';
          ctx.lineWidth = 1;
          ctx.stroke();
          ctx.fillStyle = '#fecdd3';
          ctx.font = '700 8.5px "Plus Jakarta Sans", sans-serif';
          ctx.fillText(line, 0, -44.5, 206);
        }
      }
    }
    ctx.restore();
  }

  // Blisko.pl visiting dating partner inside player's home
  if (isInsideHome && datingHomeGuest) {
    ctx.save();
    ctx.translate(datingHomeGuest.x, datingHomeGuest.y);
    const sway = Math.sin(nowSec * 2.4) * 1.1;

    ctx.strokeStyle = `rgba(244, 63, 94, ${0.55 + Math.sin(nowSec * 4) * 0.2})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 17, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.ellipse(1, 3, 9, 10, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = datingHomeGuest.shirtHex;
    drawRoundedRect(ctx, -7, -9 + sway * 0.3, 14, 18, 5);
    ctx.fill();

    ctx.fillStyle = datingHomeGuest.headHex;
    ctx.beginPath();
    ctx.arc(0, 0 + sway * 0.3, 6.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = datingHomeGuest.hairHex;
    ctx.beginPath();
    ctx.arc(-1, -1 + sway * 0.3, 6.2, Math.PI * 0.45, Math.PI * 1.65);
    ctx.closePath();
    ctx.fill();

    const prefixIcon = datingHomeGuest.isMarried ? '💍' : datingHomeGuest.isResident ? '🏠❤️' : '❤️';
    const rolePrefix = datingHomeGuest.isResident && datingHomeGuest.roleLabel ? `${datingHomeGuest.roleLabel}: ` : '';
    const pregSuffix =
      typeof datingHomeGuest.pregnancyWeek === 'number' && datingHomeGuest.pregnancyWeek > 0
        ? ` · 🤰 ${datingHomeGuest.pregnancyWeek}t`
        : '';
    const guestLabel = `${prefixIcon} ${rolePrefix}${datingHomeGuest.name} (${datingHomeGuest.activityLabel})${pregSuffix}`;
    const gw = Math.max(128, Math.min(280, guestLabel.length * 5.4 + 20));
    ctx.fillStyle = datingHomeGuest.isResident ? 'rgba(69, 10, 48, 0.94)' : 'rgba(76, 5, 25, 0.94)';
    drawRoundedRect(ctx, -gw / 2, -34, gw, 17, 6);
    ctx.fill();
    ctx.strokeStyle = datingHomeGuest.isMarried ? '#fcd34d' : '#fb7185';
    ctx.lineWidth = 1.25;
    ctx.stroke();
    ctx.fillStyle = '#ffe4e6';
    ctx.font = '800 8.5px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(guestLabel, 0, -23, gw - 10);
    ctx.restore();
  }

  // Helper to render family children indoors (crib / play) and outdoors (stroller / walk)
  const renderFamilyChild = (
    child: NonNullable<typeof datingHomeChildren>[number]
  ) => {
    ctx.save();
    const bob =
      child.mode === 'home_play'
        ? Math.sin(nowSec * 3.1 + child.phase) * 2.2
        : child.mode === 'walk'
          ? Math.sin(nowSec * 4.5 + child.phase) * 1.4
          : Math.sin(nowSec * 1.8 + child.phase) * 0.5;
    const wanderX =
      child.mode === 'home_play'
        ? Math.cos(nowSec * 1.15 + child.phase) * 4.5
        : 0;
    ctx.translate(child.x + wanderX, child.y + bob);

    if (child.mode === 'crib') {
      // Cozy wooden baby crib
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      drawRoundedRect(ctx, -12, -8, 26, 18, 4);
      ctx.fill();
      ctx.fillStyle = '#92400e';
      drawRoundedRect(ctx, -13, -10, 26, 18, 4);
      ctx.fill();
      ctx.fillStyle = '#fef3c7';
      drawRoundedRect(ctx, -10.5, -7.5, 21, 13, 3);
      ctx.fill();
      // Blanket
      ctx.fillStyle = child.accentHex;
      drawRoundedRect(ctx, -10.5, -1, 21, 6.5, 2.5);
      ctx.fill();
      // Tiny baby head
      ctx.fillStyle = child.headHex;
      ctx.beginPath();
      ctx.arc(0, -3.5, 3.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = child.hairHex;
      ctx.beginPath();
      ctx.arc(0, -4.6, 3.2, Math.PI, Math.PI * 2);
      ctx.fill();
      // Crib bars highlight
      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = 1;
      for (let bx = -9; bx <= 9; bx += 6) {
        ctx.beginPath();
        ctx.moveTo(bx, -9.5);
        ctx.lineTo(bx, 7.5);
        ctx.stroke();
      }
    } else if (child.mode === 'stroller') {
      // Cute outdoor baby stroller (wózek dziecięcy)
      ctx.fillStyle = 'rgba(0,0,0,0.32)';
      ctx.beginPath();
      ctx.ellipse(0, 5, 11, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      // Wheels
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(-8, 6, 3, 0, Math.PI * 2);
      ctx.arc(8, 6, 3, 0, Math.PI * 2);
      ctx.arc(-8, -4, 2.4, 0, Math.PI * 2);
      ctx.arc(8, -4, 2.4, 0, Math.PI * 2);
      ctx.fill();
      // Basket & blanket
      ctx.fillStyle = '#1e293b';
      drawRoundedRect(ctx, -9, -8, 18, 16, 6);
      ctx.fill();
      ctx.fillStyle = child.accentHex;
      drawRoundedRect(ctx, -7, -6, 14, 12, 4);
      ctx.fill();
      // Canopy hood
      ctx.fillStyle = child.shirtHex;
      ctx.beginPath();
      ctx.arc(0, -5, 7, Math.PI, Math.PI * 2);
      ctx.closePath();
      ctx.fill();
      // Baby peeking out
      ctx.fillStyle = child.headHex;
      ctx.beginPath();
      ctx.arc(0, 0.5, 3.6, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Age-scaled toddler / kid / teen
      const sc =
        child.ageYears <= 3 ? 0.62 : child.ageYears <= 7 ? 0.72 : child.ageYears <= 12 ? 0.82 : 0.92;
      ctx.strokeStyle = `rgba(251, 191, 36, ${0.42 + Math.sin(nowSec * 3.2 + child.phase) * 0.16})`;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, 0, 14 * sc + 3, 0, Math.PI * 2);
      ctx.stroke();

      ctx.save();
      ctx.scale(sc, sc);
      ctx.fillStyle = 'rgba(0,0,0,0.3)';
      ctx.beginPath();
      ctx.ellipse(1, 3, 8.5, 9.5, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = child.shirtHex;
      drawRoundedRect(ctx, -6.5, -8.5, 13, 17, 5);
      ctx.fill();

      ctx.fillStyle = child.headHex;
      ctx.beginPath();
      ctx.arc(0, 0, 6, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = child.hairHex;
      ctx.beginPath();
      ctx.arc(-0.5, -1, 6, Math.PI * 0.45, Math.PI * 1.65);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    const label = `${child.moodEmoji} ${child.name} (${child.ageLabel})`;
    const lw = Math.max(76, Math.min(165, label.length * 5.2 + 14));
    ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
    drawRoundedRect(ctx, -lw / 2, -28, lw, 14, 5);
    ctx.fill();
    ctx.strokeStyle = child.accentHex;
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 8px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(label, 0, -18.5, lw - 8);
    ctx.restore();
  };

  // Render children inside the shared home
  if (isInsideHome && datingHomeChildren.length > 0) {
    for (const child of datingHomeChildren) {
      renderFamilyChild(child);
    }
  }

  // Render children on outdoor family walks
  if (!isInsideHome && datingWalkChildren.length > 0 && !player.hiddenInVehicle) {
    for (const child of datingWalkChildren) {
      renderFamilyChild(child);
    }
  }

  // Romantic link between player and active Blisko.pl partner (animated hand-holding / hugging)
  if (!isInsideHome && datingCompanionLink && !player.hiddenInVehicle) {
    const dxLink = datingCompanionLink.x - player.x;
    const dyLink = datingCompanionLink.y - player.y;
    const dist = Math.hypot(dxLink, dyLink);
    const mx = (player.x + datingCompanionLink.x) / 2;
    const my = (player.y + datingCompanionLink.y) / 2;
    if (dist < 110 && dist > 1) {
      ctx.save();
      if (datingCompanionLink.mode === 'holding_hands') {
        const nx = dxLink / dist;
        const ny = dyLink / dist;
        const pAng = datingCompanionLink.playerAngle ?? 0;
        const fx = Math.cos(pAng);
        const fy = Math.sin(pAng);
        const isMoving = Boolean(datingCompanionLink.isMoving);
        const swingPhase = datingCompanionLink.walkPhase ?? nowSec * 4.5;
        const armSwingOffset = isMoving
          ? Math.sin(swingPhase) * 4.8 + Math.sin(nowSec * 3.2) * 0.7
          : Math.sin(nowSec * 2.1) * 1.5;
        const bobLift = isMoving ? -Math.abs(Math.cos(swingPhase)) * 1.8 : Math.sin(nowSec * 2.1) * 0.5;

        // Inner shoulder anchors on player and partner facing each other
        const px = player.x + nx * 8;
        const py = player.y + ny * 8;
        const cx = datingCompanionLink.x - nx * 8;
        const cy = datingCompanionLink.y - ny * 8;

        // Animated clasped hands midpoint swaying rhythmically with their walk
        const hx = mx + fx * (3.5 + armSwingOffset);
        const hy = my + fy * (3.5 + armSwingOffset) + bobLift;

        // Soft warm romantic aura behind clasped hands
        ctx.fillStyle = 'rgba(251, 113, 133, 0.22)';
        ctx.beginPath();
        ctx.arc(hx, hy, 8 + Math.sin(nowSec * 3.6) * 1.2, 0, Math.PI * 2);
        ctx.fill();

        // Player inner arm reaching to clasped hands
        ctx.strokeStyle = player.outfitShirtHex || '#334155';
        ctx.lineWidth = 4.2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(hx, hy);
        ctx.stroke();

        // Partner inner arm reaching to clasped hands
        ctx.strokeStyle = datingCompanionLink.partnerShirtHex || '#e11d48';
        ctx.lineWidth = 3.9;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(hx, hy);
        ctx.stroke();

        // Overlapping clasped hands
        const pSkin = player.skinHex || '#f1c27d';
        const cSkin = datingCompanionLink.partnerSkinHex || '#fde2c8';
        ctx.fillStyle = pSkin;
        ctx.beginPath();
        ctx.arc(hx - nx * 1.1, hy - ny * 1.1, 2.7, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = cSkin;
        ctx.beginPath();
        ctx.arc(hx + nx * 1.1, hy + ny * 1.1, 2.7, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#fb7185';
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.arc(hx, hy, 3.6, 0, Math.PI * 2);
        ctx.stroke();

        // Animated bobbing heart(s) over joined hands
        const heartPhase = (nowSec * 1.6) % 1;
        const hyMain = hy - 15 - (isMoving ? heartPhase * 9 : Math.abs(Math.sin(nowSec * 2.8)) * 4);
        ctx.globalAlpha = isMoving ? Math.max(0.25, 1 - heartPhase * 0.75) : 0.95;
        ctx.fillStyle = '#fb7185';
        ctx.font = '11px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('❤️', hx, hyMain);
        if (isMoving) {
          const secondPhase = (nowSec * 1.6 + 0.5) % 1;
          ctx.globalAlpha = Math.max(0.2, 1 - secondPhase * 0.8);
          ctx.font = '9px sans-serif';
          ctx.fillText('💕', hx + Math.sin(nowSec * 4) * 5, hy - 12 - secondPhase * 11);
        }
        ctx.globalAlpha = 1;
      } else if (datingCompanionLink.mode === 'hugging') {
        const pulse = 0.55 + Math.sin(nowSec * 4.5) * 0.25;
        ctx.strokeStyle = `rgba(244, 63, 94, ${pulse})`;
        ctx.fillStyle = 'rgba(244, 63, 94, 0.14)';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(mx, my, 20 + Math.sin(nowSec * 4) * 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.font = '12px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('❤️', mx, my - 20 - Math.abs(Math.sin(nowSec * 2.5)) * 6);
        ctx.font = '9px sans-serif';
        ctx.fillText('💕', mx + 12, my - 14 - Math.abs(Math.cos(nowSec * 2.1)) * 7);
      }
      ctx.restore();
    }
  }

  // ========================
  // 6. PLAYER CHARACTER (with stealth ring when hidden in an alley)
  // ========================
  if (activeHidingAlleyId && !player.hiddenInVehicle) {
    ctx.save();
    ctx.strokeStyle = `rgba(52, 211, 153, ${0.55 + Math.sin(nowSec * 5) * 0.25})`;
    ctx.lineWidth = 2.5;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.arc(player.x, player.y, 19, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }
  // Active Street Race Rival Car & Next Checkpoint Gate
  if (streetRaceVisual) {
    // Checkpoint / Finish beacon
    const pulse = 0.55 + Math.sin(nowSec * 8) * 0.25;
    ctx.save();
    ctx.translate(streetRaceVisual.checkpointX, streetRaceVisual.checkpointY);
    ctx.strokeStyle = streetRaceVisual.isFinish
      ? `rgba(250, 204, 21, ${pulse + 0.2})`
      : `rgba(244, 63, 94, ${pulse + 0.2})`;
    ctx.fillStyle = streetRaceVisual.isFinish
      ? 'rgba(250, 204, 21, 0.14)'
      : 'rgba(244, 63, 94, 0.14)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, 68 + Math.sin(nowSec * 6) * 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 12px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(
      streetRaceVisual.isFinish ? `🏁 ${streetRaceVisual.checkpointLabel}` : `🚩 ${streetRaceVisual.checkpointLabel}`,
      0,
      -78
    );
    ctx.restore();

    // Rival street racer car
    drawTopDownCar(ctx, {
      x: streetRaceVisual.rivalX,
      y: streetRaceVisual.rivalY,
      length: 58,
      width: 29,
      angle: streetRaceVisual.rivalAngle,
      paintHex: streetRaceVisual.rivalPaintHex,
      carClass: 'sport',
      headlightsOn: true,
      drlOn: true,
      braking: false,
      highlight: true,
      highlightColor: 'rgba(244, 63, 94, 0.92)',
    });
    ctx.save();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
    drawRoundedRect(ctx, streetRaceVisual.rivalX - 68, streetRaceVisual.rivalY - 46, 136, 20, 6);
    ctx.fill();
    ctx.fillStyle = '#fda4af';
    ctx.font = '800 10px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`🏎️ RYWAL · ${streetRaceVisual.rivalLabel}`, streetRaceVisual.rivalX, streetRaceVisual.rivalY - 32.5);
    ctx.restore();
  }

  // Off-City Race Track Live AI Participant Cars
  if (raceTrackVisual && raceTrackVisual.aiRacers.length > 0) {
    for (const ai of raceTrackVisual.aiRacers) {
      drawTopDownCar(ctx, {
        x: ai.x,
        y: ai.y,
        length: 58,
        width: 29,
        angle: ai.angle,
        paintHex: ai.paintHex,
        carClass: 'sport',
        headlightsOn: true,
        drlOn: true,
        braking: false,
        highlight: true,
        highlightColor: 'rgba(250, 204, 21, 0.85)',
      });
      ctx.save();
      ctx.font = '800 9.5px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      const lbl = `${ai.driverName} · Okr. ${ai.lapsCompleted + 1}`;
      const lw = Math.max(96, ctx.measureText(lbl).width + 14);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
      drawRoundedRect(ctx, ai.x - lw / 2, ai.y - 43, lw, 18, 5);
      ctx.fill();
      ctx.fillStyle = '#fde047';
      ctx.fillText(lbl, ai.x, ai.y - 30.5);
      ctx.restore();
    }
  }

  drawTopDownCharacter(ctx, player, nowSec);

  // ========================
  // 6A. WORLD PARTICLE EFFECTS (VIOLENT ROBBERY SPARKS, STEALTH TAKEDOWN RINGS, CASH BURSTS)
  // ========================
  if (worldParticles.length > 0) {
    for (const pt of worldParticles) {
      const alpha = Math.max(0, Math.min(1, pt.life / Math.max(0.01, pt.maxLife)));
      ctx.save();
      ctx.globalAlpha = alpha;
      if (pt.ring) {
        const ringRadius = pt.radius + (1 - alpha) * 28;
        ctx.strokeStyle = pt.color;
        ctx.lineWidth = Math.max(1.2, 3 * alpha);
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, ringRadius, 0, Math.PI * 2);
        ctx.stroke();
      } else if (pt.kind === 'smoke') {
        ctx.globalAlpha = alpha * 0.52;
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.radius * (1.85 - alpha * 0.85), 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.radius * (0.65 + alpha * 0.45), 0, Math.PI * 2);
        ctx.fill();
        if (pt.kind === 'gunshot' || pt.kind === 'knife' || pt.kind === 'spark') {
          ctx.strokeStyle = pt.color;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(pt.x, pt.y);
          ctx.lineTo(pt.x - pt.vx * 0.032, pt.y - pt.vy * 0.032);
          ctx.stroke();
        }
      }
      ctx.restore();
    }
  }

  // ========================
  // 6B. 2D BIRD'S-EYE DESTINATION ICONS ON MAIN MAP SCENERY
  // ========================
  if (showMapDestinationBadges) {
    for (const loc of LIVE_LOCATIONS) {
      const bx = loc.carParkSpot.x;
      const by =
        loc.carParkSpot.y < 600 + MC_DY
          ? loc.walkPoint.y - 36
          : loc.carParkSpot.y < 1020 + MC_DY
            ? loc.walkPoint.y + 32
            : loc.walkPoint.y + 34;

      const isTarget =
        activeDestination &&
        Math.hypot(activeDestination.x - loc.carParkSpot.x, activeDestination.y - loc.carParkSpot.y) < 45;

      ctx.save();
      ctx.translate(bx, by);
      const bob = Math.sin(nowSec * 3.2 + bx * 0.01) * 2;

      ctx.fillStyle = isTarget ? 'rgba(14, 165, 233, 0.95)' : 'rgba(15, 23, 42, 0.88)';
      drawRoundedRect(ctx, -54, -13 + bob, 108, 24, 12);
      ctx.fill();
      ctx.strokeStyle = isTarget ? '#fef08a' : 'rgba(56, 189, 248, 0.75)';
      ctx.lineWidth = isTarget ? 2.2 : 1.3;
      ctx.stroke();

      ctx.fillStyle = isTarget ? '#090d16' : '#f8fafc';
      ctx.font = '800 10px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const shortTitle =
        loc.name.length > 14 ? loc.name.slice(0, 13) + '…' : loc.name;
      ctx.fillText(`${loc.icon} ${shortTitle}`, 0, -1 + bob);
      ctx.restore();
    }
  }

  // ========================
  // 7. TREES (z białymi opaskami odblaskowymi na pniach przy drogach wiejskich), HECTOMETER POSTS (co 100 m) & STREETLAMPS
  // ========================
  const halfVisW = cw / (2 * Math.max(0.1, scale)) + 180;
  const halfVisH = chH / (2 * Math.max(0.1, scale)) + 180;
  const visMinX = camX - halfVisW;
  const visMaxX = camX + halfVisW;
  const visMinY = camY - halfVisH;
  const visMaxY = camY + halfVisH;

  // Road potholes removed — smooth freshly resurfaced roads across the entire world

  // Biało-czerwone słupki pikietażowe co 100 m (U-1a) z numerem drogi (wzór IMG_b3d6ecd4) — culled to viewport for 60 FPS
  const drawHectometerPost = (
    hx: number,
    hy: number,
    roadCode: string,
    badgeColor: string,
    badgeTextColor: string,
    kmNum: number,
    hectoDigit: number
  ) => {
    if (hx < visMinX || hx > visMaxX || hy < visMinY || hy > visMaxY) return;
    ctx.save();
    ctx.translate(hx, hy);
    // White U-1a post body
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(-3.5, -24, 7, 24);
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 0.6;
    ctx.strokeRect(-3.5, -24, 7, 24);
    // Diagonal red reflector stripe
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.moveTo(-3.5, -16);
    ctx.lineTo(3.5, -18.5);
    ctx.lineTo(3.5, -12.5);
    ctx.lineTo(-3.5, -10);
    ctx.closePath();
    ctx.fill();
    // Road number badge plaque at top (e.g. A2, S8, 92, 214)
    ctx.fillStyle = badgeColor;
    ctx.fillRect(-5.5, -31, 11, 7.5);
    ctx.strokeStyle = badgeTextColor === '#0f172a' ? '#0f172a' : '#ffffff';
    ctx.lineWidth = 0.7;
    ctx.strokeRect(-5.5, -31, 11, 7.5);
    ctx.fillStyle = badgeTextColor;
    ctx.font = '900 4.6px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(roadCode, 0, -27.1);
    // Km + hectometer readout on post when zoomed in
    if (scale >= 0.44) {
      ctx.fillStyle = '#0f172a';
      ctx.font = '900 3.7px monospace';
      ctx.fillText(String(kmNum), 0, -6.5);
      ctx.font = '900 5px monospace';
      ctx.fillText(String(hectoDigit), 0, -2);
    }
    ctx.restore();
  };

  // Place U-1a posts strictly every ~100 m along ALL major highways, expressways, DK & DW corridors
  for (const cor of HECTOMETER_CORRIDORS) {
    if (cor.orientation === 'h') {
      if (cor.fixedCoord < visMinY - 40 || cor.fixedCoord > visMaxY + 40) continue;
      const sx = Math.max(cor.start, Math.floor(visMinX / HECTOMETER_SPACING_PX) * HECTOMETER_SPACING_PX);
      const ex = Math.min(cor.end, visMaxX);
      for (let px = sx; px <= ex; px += HECTOMETER_SPACING_PX) {
        const idx = Math.max(0, Math.round((px - cor.start) / HECTOMETER_SPACING_PX));
        drawHectometerPost(
          px,
          cor.fixedCoord,
          cor.roadCode,
          cor.badgeColor,
          cor.badgeTextColor,
          cor.baseKm + Math.floor(idx / 10),
          idx % 10
        );
      }
    } else {
      if (cor.fixedCoord < visMinX - 40 || cor.fixedCoord > visMaxX + 40) continue;
      const sy = Math.max(cor.start, Math.floor(visMinY / HECTOMETER_SPACING_PX) * HECTOMETER_SPACING_PX);
      const ey = Math.min(cor.end, visMaxY);
      for (let py = sy; py <= ey; py += HECTOMETER_SPACING_PX) {
        const idx = Math.max(0, Math.round((py - cor.start) / HECTOMETER_SPACING_PX));
        drawHectometerPost(
          cor.fixedCoord,
          py,
          cor.roadCode,
          cor.badgeColor,
          cor.badgeTextColor,
          cor.baseKm + Math.floor(idx / 10),
          idx % 10
        );
      }
    }
  }

  for (const tree of TREES) {
    if (tree.x < visMinX || tree.x > visMaxX || tree.y < visMinY || tree.y > visMaxY) continue;
    const isRuralReflectiveTree = tree.x < MC_DX || tree.x > 6400 + MC_DX;
    const treeSeed = Math.abs(Math.round(tree.x * 7 + tree.y * 13));
    const treeBase =
      seasonPalette && seasonPalette.treeBaseColors.length > 0
        ? seasonPalette.treeBaseColors[treeSeed % seasonPalette.treeBaseColors.length]
        : '#2f6830';
    const treeHighlight =
      seasonPalette && seasonPalette.treeHighlightColors.length > 0
        ? seasonPalette.treeHighlightColors[treeSeed % seasonPalette.treeHighlightColors.length]
        : '#3f8440';

    ctx.fillStyle = weather?.season === 'winter' ? 'rgba(51,65,85,0.2)' : 'rgba(0,0,0,0.22)';
    ctx.beginPath();
    ctx.arc(tree.x + 5, tree.y + 6, tree.r, 0, Math.PI * 2);
    ctx.fill();

    // Subtle fallen autumn leaves on the ground around trees
    if (weather?.season === 'autumn') {
      ctx.fillStyle = treeHighlight;
      ctx.globalAlpha = 0.72;
      for (let li = 0; li < 3; li++) {
        const ang = ((treeSeed + li * 47) % 360) * (Math.PI / 180);
        const dist = tree.r * (0.95 + (li % 2) * 0.25);
        ctx.beginPath();
        ctx.arc(tree.x + Math.cos(ang) * dist, tree.y + Math.sin(ang) * dist, 2.3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    // Visible trunk with white reflective band on rural roads
    if (isRuralReflectiveTree) {
      ctx.fillStyle = '#5c3a21';
      ctx.fillRect(tree.x - 4, tree.y + tree.r * 0.45, 8, tree.r * 0.72);
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(tree.x - 4.5, tree.y + tree.r * 0.75, 9, 6);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(tree.x - 1.5, tree.y + tree.r * 0.75 + 2, 3, 2);
    }

    ctx.fillStyle = treeBase;
    ctx.beginPath();
    ctx.arc(tree.x, tree.y, tree.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = '#1e293b';
    ctx.stroke();

    ctx.fillStyle = treeHighlight;
    ctx.beginPath();
    ctx.arc(tree.x - tree.r * 0.22, tree.y - tree.r * 0.22, tree.r * 0.62, 0, Math.PI * 2);
    ctx.fill();

    if (weather?.season === 'winter') {
      ctx.fillStyle = 'rgba(248, 251, 255, 0.9)';
      ctx.beginPath();
      ctx.arc(tree.x - tree.r * 0.14, tree.y - tree.r * 0.22, tree.r * 0.56, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 1.1;
      ctx.strokeStyle = 'rgba(30, 41, 59, 0.42)';
      ctx.stroke();
    } else if (weather?.season === 'spring' && treeSeed % 5 >= 3) {
      ctx.fillStyle = 'rgba(255, 241, 242, 0.85)';
      ctx.beginPath();
      ctx.arc(tree.x + tree.r * 0.22, tree.y - tree.r * 0.15, tree.r * 0.2, 0, Math.PI * 2);
      ctx.arc(tree.x - tree.r * 0.18, tree.y + tree.r * 0.24, tree.r * 0.16, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  for (const lamp of STREETLAMPS) {
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.arc(lamp.x, lamp.y, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = lighting.lampIntensity > 0.1 ? '#fef08a' : '#cbd5e1';
    ctx.beginPath();
    ctx.arc(lamp.x, lamp.y, 3, 0, Math.PI * 2);
    ctx.fill();
  }

  // Walkable highway forest canopies (fade translucent when player walks right underneath)
  drawWalkableHighwayForestsCanopy(
    ctx,
    visMinX,
    visMaxX,
    visMinY,
    visMaxY,
    player.x,
    player.y
  );

  // Polish B-33 Speed Limit Signs, D-42/D-43, DW Yellow Squares, Kontrola Prędkości & Fotoradary
  drawRoadSpeedSigns(ctx, lighting, playerVehicle, nowSec);

  // ========================
  // 8. DAY / NIGHT AMBIENT & LIGHT CONES
  // ========================
  if (lighting.ambientAlpha > 0.01) {
    ctx.fillStyle = `rgba(${lighting.ambientR}, ${lighting.ambientG}, ${lighting.ambientB}, ${lighting.ambientAlpha})`;
    ctx.fillRect(
      WORLD_X_MIN - 1000,
      WORLD_Y_MIN - 1000,
      WORLD_W - WORLD_X_MIN + 2000,
      WORLD_H - WORLD_Y_MIN + 2000
    );
  }

  // Automatic woodland scenery darkening + radial canopy vignette when walking inside a forest
  if (forestDarken01 > 0.01) {
    const fd = Math.max(0, Math.min(1, forestDarken01));
    ctx.fillStyle = `rgba(3, 18, 10, ${(0.44 * fd).toFixed(3)})`;
    ctx.fillRect(visMinX - 180, visMinY - 180, visMaxX - visMinX + 360, visMaxY - visMinY + 360);

    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const pxScr = cw * 0.5 + (player.x - camX) * scale;
    const pyScr = chH * 0.5 + (player.y - camY) * scale;
    const innerR = Math.max(70, Math.min(cw, chH) * 0.16);
    const outerR = Math.max(260, Math.hypot(cw, chH) * 0.62);
    const vg = ctx.createRadialGradient(pxScr, pyScr, innerR, pxScr, pyScr, outerR);
    vg.addColorStop(0, `rgba(2, 14, 8, ${(0.06 * fd).toFixed(3)})`);
    vg.addColorStop(0.55, `rgba(2, 14, 8, ${(0.28 * fd).toFixed(3)})`);
    vg.addColorStop(1, `rgba(2, 14, 8, ${(0.54 * fd).toFixed(3)})`);
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, cw, chH);
    ctx.restore();
  }

  // Soft glow expansion around light sources during cannabis or amphetamine stimulation,
  // and subtle lamp dimming during amphetamine comedown ("zjazd")
  const lightBloomScale = (1 + cannabisCi * 0.58 + amphStim * 0.36) * (1 - amphCrash * 0.16);
  const lightBloomAlphaBoost = (1 + cannabisCi * 0.45 + amphStim * 0.42) * (1 - amphCrash * 0.34);

  if (lighting.lampIntensity > 0.05) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    for (const lamp of STREETLAMPS) {
      if (
        lamp.x < visMinX - 280 ||
        lamp.x > visMaxX + 280 ||
        lamp.y < visMinY - 280 ||
        lamp.y > visMaxY + 280
      ) {
        continue;
      }
      // Brighter dual-layer warm city streetlamp pools (wide amber halo + crisp core)
      const lampR = 205 * lightBloomScale;
      const grad = ctx.createRadialGradient(lamp.x, lamp.y, 4, lamp.x, lamp.y + 8, lampR);
      grad.addColorStop(
        0,
        `rgba(255, 242, 182, ${Math.min(0.84, 0.58 * lighting.lampIntensity * lightBloomAlphaBoost)})`
      );
      grad.addColorStop(
        0.34,
        `rgba(253, 214, 108, ${Math.min(0.5, 0.3 * lighting.lampIntensity * lightBloomAlphaBoost)})`
      );
      grad.addColorStop(
        0.7,
        `rgba(251, 191, 36, ${Math.min(0.24, 0.11 * lighting.lampIntensity * lightBloomAlphaBoost)})`
      );
      grad.addColorStop(1, 'rgba(251, 191, 36, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(lamp.x, lamp.y + 8, lampR, 0, Math.PI * 2);
      ctx.fill();
    }

    // 24h Gas Stations & Highway MOP bright canopy lighting
    for (let i = 0; i < ALL_GAS_STATION_RECTS.length; i++) {
      const gr = ALL_GAS_STATION_RECTS[i];
      const gx = gr.x + gr.w * 0.5;
      const gy = gr.y + gr.h * 0.5;
      if (gx < visMinX - 320 || gx > visMaxX + 320 || gy < visMinY - 320 || gy > visMaxY + 320) continue;
      const gR = Math.max(gr.w, gr.h) * 0.88 * lightBloomScale;
      const gg = ctx.createRadialGradient(gx, gy, 18, gx, gy, gR);
      gg.addColorStop(0, `rgba(255, 251, 235, ${Math.min(0.68, 0.48 * lighting.lampIntensity * lightBloomAlphaBoost)})`);
      gg.addColorStop(0.45, `rgba(254, 240, 138, ${Math.min(0.36, 0.22 * lighting.lampIntensity * lightBloomAlphaBoost)})`);
      gg.addColorStop(1, 'rgba(254, 240, 138, 0)');
      ctx.fillStyle = gg;
      ctx.beginPath();
      ctx.arc(gx, gy, gR, 0, Math.PI * 2);
      ctx.fill();
    }

    // Open Building storefront glows (closed buildings stay dim at night!)
    for (let i = 0; i < ENTERABLE_BUILDINGS.length; i++) {
      const b = ENTERABLE_BUILDINGS[i];
      const bx = b.doorX;
      const by = b.doorY;
      if (bx < visMinX - 280 || bx > visMaxX + 280 || by < visMinY - 280 || by > visMaxY + 280) continue;
      if (!isBuildingOpenAtMinute(b, effectiveTimeMinutes)) continue;
      const rgb =
        b.theme === 'zabka'
          ? '74, 222, 128'
          : b.theme === 'hospital' || b.theme === 'pharmacy'
            ? '186, 230, 253'
            : b.theme === 'club'
              ? '217, 70, 239'
              : b.theme === 'casino' || b.theme === 'hotel'
                ? '251, 191, 36'
                : b.theme === 'restaurant'
                  ? '253, 210, 118'
                  : '248, 250, 252';
      const bR = (b.theme === 'hotel' || b.theme === 'casino' || b.theme === 'club' ? 210 : 155) * lightBloomScale;
      const bg = ctx.createRadialGradient(bx, by, 8, bx, by, bR);
      bg.addColorStop(0, `rgba(${rgb}, ${Math.min(0.56, 0.36 * lighting.lampIntensity * lightBloomAlphaBoost)})`);
      bg.addColorStop(0.5, `rgba(${rgb}, ${Math.min(0.24, 0.14 * lighting.lampIntensity * lightBloomAlphaBoost)})`);
      bg.addColorStop(1, `rgba(${rgb}, 0)`);
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.arc(bx, by, bR, 0, Math.PI * 2);
      ctx.fill();
    }

    // Home interior lamps
    for (const [lx, ly, lr] of [
      [66 + MC_DX, 62 + MC_DY, 155],
      [346 + MC_DX, 68 + MC_DY, 130],
      [154 + MC_DX, 196 + MC_DY, 120],
    ]) {
      const rBoost = lr * lightBloomScale;
      const ig = ctx.createRadialGradient(lx, ly, 4, lx, ly, rBoost);
      ig.addColorStop(
        0,
        `rgba(253, 228, 152, ${Math.min(0.58, 0.36 * lighting.lampIntensity * lightBloomAlphaBoost)})`
      );
      ig.addColorStop(1, 'rgba(253, 224, 140, 0)');
      ctx.fillStyle = ig;
      ctx.beginPath();
      ctx.arc(lx, ly, rBoost, 0, Math.PI * 2);
      ctx.fill();
    }

    // Glowing showroom interiors at night (only when open!)
    for (const d of LIVE_DEALERSHIPS) {
      if (!isBuildingOpenAtMinute({ id: d.id, theme: 'dealership', name: '' }, effectiveTimeMinutes)) continue;
      const dR = 175 * lightBloomScale;
      const dg = ctx.createRadialGradient(
        d.rect.x + d.rect.w / 2,
        d.rect.y + 72,
        10,
        d.rect.x + d.rect.w / 2,
        d.rect.y + 72,
        dR
      );
      dg.addColorStop(
        0,
        `rgba(224, 242, 254, ${Math.min(0.52, 0.34 * lighting.lampIntensity * lightBloomAlphaBoost)})`
      );
      dg.addColorStop(1, 'rgba(224, 242, 254, 0)');
      ctx.fillStyle = dg;
      ctx.beginPath();
      ctx.arc(d.rect.x + d.rect.w / 2, d.rect.y + 72, dR, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  } else {
    // Daytime soft halation bloom around indoor lamps & bright lamps during cannabis or amphetamine stimulation
    const dayBloomStrength = Math.max(cannabisCi, amphStim * 0.85);
    if (dayBloomStrength > 0.16) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const dayBloomRgb = amphStim > cannabisCi ? '224, 242, 254' : '255, 248, 214';
      for (const lamp of STREETLAMPS) {
        if (
          lamp.x < visMinX - 140 ||
          lamp.x > visMaxX + 140 ||
          lamp.y < visMinY - 140 ||
          lamp.y > visMaxY + 140
        ) {
          continue;
        }
        const dayLampR = 46 + dayBloomStrength * 34;
        const g = ctx.createRadialGradient(lamp.x, lamp.y, 2, lamp.x, lamp.y, dayLampR);
        g.addColorStop(0, `rgba(${dayBloomRgb}, ${0.14 * dayBloomStrength})`);
        g.addColorStop(1, `rgba(${dayBloomRgb}, 0)`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(lamp.x, lamp.y, dayLampR, 0, Math.PI * 2);
        ctx.fill();
      }
      for (const [lx, ly, lr] of [
        [66, 62, 115],
        [346, 68, 95],
        [154, 196, 92],
      ]) {
        const ig = ctx.createRadialGradient(lx, ly, 4, lx, ly, lr * (0.9 + dayBloomStrength * 0.35));
        ig.addColorStop(0, `rgba(${dayBloomRgb}, ${0.18 * dayBloomStrength})`);
        ig.addColorStop(1, `rgba(${dayBloomRgb}, 0)`);
        ctx.fillStyle = ig;
        ctx.beginPath();
        ctx.arc(lx, ly, lr * (0.9 + dayBloomStrength * 0.35), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  // Unified 24h Time-of-Day Dynamic Traffic Headlights, DRL, High-Beams & Taillights (within 20 km radius, viewport-culled)
  {
    const visibleTraffic: LiveTrafficCar[] = [];
    for (let i = 0; i < trafficCars.length; i++) {
      const tc = trafficCars[i];
      if (
        tc.abandonedForPlayer ||
        tc.engineRunning === false ||
        (tc.visualAlpha ?? 1) <= 0.02 ||
        tc.x < visMinX - 360 ||
        tc.x > visMaxX + 360 ||
        tc.y < visMinY - 360 ||
        tc.y > visMaxY + 360
      ) {
        continue;
      }
      visibleTraffic.push(tc);
    }

    if (visibleTraffic.length > 0) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';

      for (let i = 0; i < visibleTraffic.length; i++) {
        const tCar = visibleTraffic[i];
        const visualAlpha = Math.max(0, Math.min(1, tCar.visualAlpha ?? 1));
        const carAngle =
          tCar.visualAngle ??
          (typeof tCar.customAngle === 'number'
            ? tCar.customAngle
            : tCar.axis === 'ns'
              ? tCar.lane === 0
                ? -Math.PI / 2
                : Math.PI / 2
              : tCar.lane === 0
                ? Math.PI
                : 0);
        const fwdX = Math.cos(carAngle);
        const fwdY = Math.sin(carAngle);

        // Check if inside illuminated urban corridor or tunnel
        const inTunnelNow =
          (tCar.x >= CITY_TUNNEL_RECT.x &&
            tCar.x <= CITY_TUNNEL_RECT.x + CITY_TUNNEL_RECT.w &&
            tCar.y >= CITY_TUNNEL_RECT.y &&
            tCar.y <= CITY_TUNNEL_RECT.y + CITY_TUNNEL_RECT.h) ||
          (tCar.x >= MOUNTAIN_TUNNEL_RECT.x &&
            tCar.x <= MOUNTAIN_TUNNEL_RECT.x + MOUNTAIN_TUNNEL_RECT.w &&
            tCar.y >= MOUNTAIN_TUNNEL_RECT.y &&
            tCar.y <= MOUNTAIN_TUNNEL_RECT.y + MOUNTAIN_TUNNEL_RECT.h);

        let isLitUrbanArea = false;
        for (let li = 0; li < STREETLAMPS.length; li++) {
          const sl = STREETLAMPS[li];
          const dxL = sl.x - tCar.x;
          const dyL = sl.y - tCar.y;
          if (dxL * dxL + dyL * dyL <= 240 * 240) {
            isLitUrbanArea = true;
            break;
          }
        }

        // Check closest vehicle/player ahead in beam cone to smoothly dip night high beams
        let oncomingDistPx = 9999;
        const pDx = (playerVehicle ? playerVehicle.x : player.x) - tCar.x;
        const pDy = (playerVehicle ? playerVehicle.y : player.y) - tCar.y;
        const pFwd = pDx * fwdX + pDy * fwdY;
        const pLat = Math.abs(-pDx * fwdY + pDy * fwdX);
        if (pFwd > 20 && pFwd < 780 && pLat < 160) {
          oncomingDistPx = pFwd;
        }
        for (let j = 0; j < visibleTraffic.length; j++) {
          if (i === j) continue;
          const other = visibleTraffic[j];
          const oDx = other.x - tCar.x;
          const oDy = other.y - tCar.y;
          const oFwd = oDx * fwdX + oDy * fwdY;
          if (oFwd > 20 && oFwd < oncomingDistPx) {
            const oLat = Math.abs(-oDx * fwdY + oDy * fwdX);
            if (oLat < 150) {
              oncomingDistPx = oFwd;
            }
          }
        }

        const isIdlingShopCar = Boolean(tCar.isShopStanding && tCar.standingKind === 'idling_unattended');
        const tLight = computeTrafficVehicleLightingState({
          currentTimeMinutes: effectiveTimeMinutes,
          vehicleKind: tCar.vehicleKind,
          carClass: tCar.carClass,
          headlightStyle: tCar.headlightStyle,
          vehicleSeed: tCar.headlightSeed,
          isInTunnel: inTunnelNow,
          isLitUrbanArea,
          oncomingDistPx,
          fogDensity: weather?.fogDensity,
          rainIntensity: weather?.rainIntensity,
          snowIntensity: weather?.snowIntensity,
          requiresHeadlights: weather?.requiresHeadlights,
          speed: tCar.speed,
          abandonedForPlayer: tCar.abandonedForPlayer,
          engineRunning: tCar.engineRunning,
          isIdlingShopCar,
        });

        const isSemi = tCar.vehicleKind === 'semi_truck';
        const isMoto = tCar.vehicleKind === 'motorcycle';
        const isPolice = tCar.vehicleKind === 'police';
        const effLen = isPolice ? Math.max(tCar.length, 84) : tCar.length;
        const frontX = isSemi ? 28.5 : isMoto ? 20 : effLen / 2 - 1;
        const rearX = isSemi ? -139 : isMoto ? -22 : -effLen / 2;
        const lightOffsets = isMoto
          ? [0]
          : isSemi
            ? [-12.6, 12.6]
            : [-tCar.width * 0.28, tCar.width * 0.28];

        ctx.save();
        ctx.translate(tCar.x, tCar.y);
        ctx.rotate(carAngle);

        // 1. Forward Headlight Cones & DRL Glints
        const mainConeAlpha = Math.min(
          0.62,
          (tLight.headlightIntensity * 0.54 + (inTunnelNow ? 0.08 : 0)) *
            visualAlpha *
            (1 + cannabisCi * 0.28 - amphCrash * 0.2)
        );
        const drlSparkAlpha = Math.min(0.45, tLight.drlIntensity * 0.26 * visualAlpha);

        for (const offset of lightOffsets) {
          if (mainConeAlpha > 0.025) {
            const reach = tLight.beamLengthPx;
            const spread = tLight.beamHalfWidthPx;
            const coneGrad = ctx.createLinearGradient(frontX, offset, frontX + reach, offset);
            coneGrad.addColorStop(0, `rgba(${tLight.beamColorRgb}, ${mainConeAlpha})`);
            coneGrad.addColorStop(0.45, `rgba(${tLight.beamColorRgb}, ${(mainConeAlpha * 0.42).toFixed(3)})`);
            coneGrad.addColorStop(1, `rgba(${tLight.beamColorRgb}, 0)`);
            ctx.fillStyle = coneGrad;
            ctx.beginPath();
            ctx.moveTo(frontX, offset - (isMoto ? 2.5 : 3.2));
            ctx.lineTo(frontX + reach, offset - spread);
            ctx.lineTo(frontX + reach, offset + spread);
            ctx.lineTo(frontX, offset + (isMoto ? 2.5 : 3.2));
            ctx.closePath();
            ctx.fill();

            // Extra center high-beam throw on dark open roads at night
            if (tLight.highBeamFactor > 0.12) {
              const hbReach = reach * 1.24;
              const hbAlpha = mainConeAlpha * 0.36 * tLight.highBeamFactor;
              const hbGrad = ctx.createLinearGradient(frontX + 12, offset, frontX + hbReach, offset);
              hbGrad.addColorStop(0, `rgba(${tLight.lensColorRgb}, ${hbAlpha.toFixed(3)})`);
              hbGrad.addColorStop(1, `rgba(${tLight.lensColorRgb}, 0)`);
              ctx.fillStyle = hbGrad;
              ctx.beginPath();
              ctx.moveTo(frontX + 12, offset - 2);
              ctx.lineTo(frontX + hbReach, offset - spread * 0.62);
              ctx.lineTo(frontX + hbReach, offset + spread * 0.62);
              ctx.lineTo(frontX + 12, offset + 2);
              ctx.closePath();
              ctx.fill();
            }
          }

          // Headlamp lens flare & daytime LED DRL sparkle
          const flareR = (isMoto ? 9 : 12) + tLight.headlightIntensity * 9 + cannabisCi * 14;
          const flareAlpha = Math.max(drlSparkAlpha, mainConeAlpha * 0.68);
          if (flareAlpha > 0.03) {
            const halo = ctx.createRadialGradient(frontX, offset, 1, frontX, offset, flareR);
            halo.addColorStop(0, `rgba(${tLight.lensColorRgb}, ${Math.min(0.65, flareAlpha)})`);
            halo.addColorStop(1, `rgba(${tLight.lensColorRgb}, 0)`);
            ctx.fillStyle = halo;
            ctx.beginPath();
            ctx.arc(frontX, offset, flareR, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        // Semi-truck roof marker lamps in dusk/night/fog
        if (isSemi && tLight.headlightIntensity > 0.28) {
          ctx.fillStyle = `rgba(253, 224, 71, ${Math.min(0.7, tLight.headlightIntensity * 0.52 * visualAlpha)})`;
          for (const my of [-10, 0, 10]) {
            ctx.beginPath();
            ctx.arc(17, my, 2.6, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        // 2. Rear Taillight & Brake Light Ground Spill
        const tailGlowAlpha = Math.min(
          0.62,
          Math.max(tLight.taillightIntensity * 0.34, tCar.braking ? 0.46 : 0) * visualAlpha
        );
        if (tailGlowAlpha > 0.03) {
          const tailOffsets = isMoto
            ? [0]
            : isSemi
              ? [-15, 15]
              : [-tCar.width * 0.3, tCar.width * 0.3];
          const tailR = tCar.braking ? (isMoto ? 12 : 17) : isMoto ? 8 : 11;
          for (const ty of tailOffsets) {
            const tg = ctx.createRadialGradient(rearX - 2, ty, 1, rearX - 4, ty, tailR);
            tg.addColorStop(0, `rgba(239, 68, 68, ${tailGlowAlpha})`);
            tg.addColorStop(1, 'rgba(239, 68, 68, 0)');
            ctx.fillStyle = tg;
            ctx.beginPath();
            ctx.arc(rearX - 4, ty, tailR, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        ctx.restore();
      }

      ctx.restore();
    }
  }

  // City Road Tunnel Canopy & Mountain Pass Tunnel Canopy
  for (const [tr, tunnelLabel] of [
    [CITY_TUNNEL_RECT, '🚇 TUNEL MIEJSKI · ŚWIATŁA MIJANIA'],
    [MOUNTAIN_TUNNEL_RECT, '🏔️ TUNEL GÓRSKI POD ŚNIEŻKĄ (DK-47 / DW-960) · ŚWIATŁA MIJANIA'],
  ] as const) {
    ctx.save();
    // Darkened semi-translucent tunnel roof so vehicles remain faintly silhouetted underneath
    ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
    drawRoundedRect(ctx, tr.x, tr.y, tr.w, tr.h, 8);
    ctx.fill();

    // Concrete portal walls (north & south shoulders)
    ctx.fillStyle = '#475569';
    ctx.fillRect(tr.x, tr.y, tr.w, 10);
    ctx.fillRect(tr.x, tr.y + tr.h - 10, tr.w, 10);
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(tr.x, tr.y, 12, tr.h);
    ctx.fillRect(tr.x + tr.w - 12, tr.y, 12, tr.h);

    // Warm sodium/LED ceiling lamp strips along tunnel ceiling
    for (let lx = tr.x + 36; lx < tr.x + tr.w - 24; lx += 56) {
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(lx, tr.y + 18, 22, 4);
      ctx.fillRect(lx, tr.y + tr.h - 22, 22, 4);
      const glow = ctx.createRadialGradient(lx + 11, tr.y + tr.h / 2, 4, lx + 11, tr.y + tr.h / 2, 54);
      glow.addColorStop(0, 'rgba(253, 224, 71, 0.16)');
      glow.addColorStop(1, 'rgba(253, 224, 71, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(lx + 11, tr.y + tr.h / 2, 54, 0, Math.PI * 2);
      ctx.fill();
    }

    // Tunnel signage badge
    const badgeW = Math.max(216, tunnelLabel.length * 6.2 + 24);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
    drawRoundedRect(ctx, tr.x + tr.w / 2 - badgeW / 2, tr.y - 26, badgeW, 20, 6);
    ctx.fill();
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.fillStyle = '#e0f2fe';
    ctx.font = '800 9.5px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(tunnelLabel, tr.x + tr.w / 2, tr.y - 12.5);
    ctx.restore();
  }

  // Player vehicle low-beam headlight cones (visible at dusk/night or inside dark tunnel)
  if (playerVehicle && (playerVehicle.headlightsMode ?? (lighting.headlightsOn ? 'low' : 'off')) === 'low') {
    const pvInsideTunnel =
      playerVehicle.x >= CITY_TUNNEL_RECT.x &&
      playerVehicle.x <= CITY_TUNNEL_RECT.x + CITY_TUNNEL_RECT.w &&
      playerVehicle.y >= CITY_TUNNEL_RECT.y &&
      playerVehicle.y <= CITY_TUNNEL_RECT.y + CITY_TUNNEL_RECT.h;
    const weatherBeamBoost =
      weather && (weather.fogDensity > 0.2 || weather.rainIntensity > 0.3 || weather.snowIntensity > 0.3)
        ? Math.max(0.36, weather.fogDensity * 0.52)
        : 0;
    const coneStrength = pvInsideTunnel
      ? 0.62
      : lighting.lampIntensity > 0.05
        ? Math.max(0.28, 0.62 * lighting.lampIntensity, weatherBeamBoost)
        : Math.max(0.14, weatherBeamBoost);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.translate(playerVehicle.x, playerVehicle.y);
    ctx.rotate(playerVehicle.angle);
    for (const offsetY of [-11, 11]) {
      const coneGrad = ctx.createLinearGradient(39, offsetY, 195, offsetY);
      coneGrad.addColorStop(0, `rgba(254, 249, 195, ${coneStrength})`);
      coneGrad.addColorStop(1, 'rgba(254, 249, 195, 0)');
      ctx.fillStyle = coneGrad;
      ctx.beginPath();
      ctx.moveTo(38, offsetY - 3.5);
      ctx.lineTo(195, offsetY - 28);
      ctx.lineTo(195, offsetY + 28);
      ctx.lineTo(38, offsetY + 3.5);
      ctx.closePath();
      ctx.fill();

      // Soft warm lens bloom on player headlights during cannabis phase
      if (cannabisCi > 0.14) {
        const pvHaloR = 20 + cannabisCi * 26;
        const pvHalo = ctx.createRadialGradient(38, offsetY, 2, 38, offsetY, pvHaloR);
        pvHalo.addColorStop(0, `rgba(255, 250, 212, ${0.32 * cannabisCi})`);
        pvHalo.addColorStop(1, 'rgba(255, 250, 212, 0)');
        ctx.fillStyle = pvHalo;
        ctx.beginPath();
        ctx.arc(38, offsetY, pvHaloR, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  // ========================
  // 9. INDOOR FOCUS MASK — DARKEN OUTSIDE STREETS WHEN PLAYER IS INSIDE A BUILDING OR HOME!
  // ========================
  const activeIndoorRect = activeInteriorBuilding
    ? activeInteriorBuilding.rect
    : enteredHomeLayout
      ? enteredHomeLayout.bounds
      : isInsideHome
        ? HOUSE_BOUNDS
        : null;

  if (activeIndoorRect) {
    ctx.save();
    ctx.fillStyle = 'rgba(2, 6, 23, 0.76)';
    ctx.beginPath();
    // Outer world rectangle (wide enough for zoomed-out centered camera near edges)
    ctx.rect(-2400, -2400, WORLD_W + 4800, WORLD_H + 4800);
    // Cutout for the brightly-lit active interior room (evenodd rule)
    ctx.rect(
      activeIndoorRect.x - 3,
      activeIndoorRect.y - 3,
      activeIndoorRect.w + 6,
      activeIndoorRect.h + 6
    );
    ctx.fill('evenodd');

    // Warm crisp highlight frame around the active interior
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.55)';
    ctx.lineWidth = 2.5;
    drawRoundedRect(
      ctx,
      activeIndoorRect.x - 2,
      activeIndoorRect.y - 2,
      activeIndoorRect.w + 4,
      activeIndoorRect.h + 4,
      8
    );
    ctx.stroke();
    ctx.restore();
  }

  // ========================
  // 9b. WORLD-ANCHORED 150m ADVANCE ROADSIDE HAZARD BOARDS (INTERSECTIONS, B-20 STOP, D-6 CROSSWALKS)
  // ========================
  if (aheadRoadHazards && !activeIndoorRect) {
    const drawWorldWarningBoard = (opts: {
      bx: number;
      by: number;
      badge: string;
      badgeBg: string;
      accentHex: string;
      title: string;
      distLabel: string;
      arrowGlyph: string;
    }) => {
      const invScale = Math.max(0.74, Math.min(1.85, 1.05 / Math.max(0.45, scale)));
      ctx.save();
      ctx.translate(opts.bx, opts.by);
      ctx.scale(invScale, invScale);

      // Pole post anchor
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(0, 14);
      ctx.lineTo(0, 28);
      ctx.stroke();

      ctx.font = '800 9.5px "Plus Jakarta Sans", sans-serif';
      const titleW = ctx.measureText(opts.title).width;
      const boxW = Math.max(134, Math.min(230, titleW + 58));
      const boxH = 34;

      ctx.fillStyle = 'rgba(9, 13, 24, 0.94)';
      drawRoundedRect(ctx, -boxW / 2, -boxH / 2, boxW, boxH, 7);
      ctx.fill();
      ctx.strokeStyle = opts.accentHex;
      ctx.lineWidth = 1.8;
      ctx.stroke();

      // Icon emblem on left
      ctx.fillStyle = opts.badgeBg;
      drawRoundedRect(ctx, -boxW / 2 + 5, -11, 22, 22, 5);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 10px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(opts.badge, -boxW / 2 + 16, 0);

      // Title + dynamic distance & directional arrow
      ctx.fillStyle = '#f8fafc';
      ctx.font = '800 9px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(opts.title, -boxW / 2 + 32, -5.5);

      ctx.fillStyle = opts.accentHex;
      ctx.font = '900 10.5px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(`${opts.arrowGlyph}  ${opts.distLabel}`, -boxW / 2 + 32, 8);
      ctx.restore();
    };

    const { intersectionWarning, stopWarning, crosswalkWarning } = aheadRoadHazards;
    if (intersectionWarning) {
      const arrowGlyph =
        intersectionWarning.arrowDirection === 'roundabout'
          ? '↺'
          : intersectionWarning.arrowDirection === 'left'
            ? '↰'
            : intersectionWarning.arrowDirection === 'right'
              ? '↱'
              : '↑';
      const isRbt = intersectionWarning.warningTitle === 'RONDO';
      const isSig = intersectionWarning.warningTitle === 'SKRZYŻOWANIE ZE ŚWIATŁAMI';
      drawWorldWarningBoard({
        bx: intersectionWarning.boardX,
        by: intersectionWarning.boardY,
        badge: isRbt ? '↺' : isSig ? '🚦' : '▲',
        badgeBg: isRbt ? '#1d4ed8' : isSig ? '#0f766e' : '#b45309',
        accentHex: isRbt ? '#38bdf8' : isSig ? '#4ade80' : '#fbbf24',
        title: intersectionWarning.warningTitle,
        distLabel: `${intersectionWarning.displayDistanceM} m`,
        arrowGlyph,
      });
    }

    if (stopWarning) {
      drawWorldWarningBoard({
        bx: stopWarning.boardX,
        by: stopWarning.boardY,
        badge: 'STOP',
        badgeBg: '#dc2626',
        accentHex: '#f87171',
        title: 'ZNAK B-20 · ZATRZYMAJ SIĘ',
        distLabel: `${stopWarning.displayDistanceM} m`,
        arrowGlyph: '↑',
      });
    }

    if (crosswalkWarning) {
      drawWorldWarningBoard({
        bx: crosswalkWarning.boardX,
        by: crosswalkWarning.boardY,
        badge: crosswalkWarning.isSchoolZone ? '🏫' : '🚶',
        badgeBg: '#1d4ed8',
        accentHex: crosswalkWarning.isSchoolZone ? '#fde047' : '#60a5fa',
        title: crosswalkWarning.isSchoolZone ? 'PRZEJŚCIE SZKOLNE D-6' : 'PRZEJŚCIE DLA PIESZYCH D-6',
        distLabel: `${crosswalkWarning.displayDistanceM} m`,
        arrowGlyph: '↑',
      });
    }
  }

  // ========================
  // 10. SCREEN-SPACE SEASONS & WEATHER ATMOSPHERE (RAIN, HEAVY RAIN, FOG, DENSE FOG, SNOW, LEAVES)
  // ========================
  if (weather && !activeIndoorRect) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Subtle seasonal ambient color cast
    if (weather.palette.ambientTintRgba) {
      ctx.fillStyle = weather.palette.ambientTintRgba;
      ctx.fillRect(0, 0, cw, chH);
    }

    // Overcast / stormy sky cast
    if (weather.condition === 'cloudy' || weather.condition === 'rain' || weather.condition === 'heavy_rain') {
      const overcastAlpha =
        weather.condition === 'heavy_rain' ? 0.22 : weather.condition === 'rain' ? 0.13 : 0.07;
      ctx.fillStyle = `rgba(30, 41, 59, ${overcastAlpha})`;
      ctx.fillRect(0, 0, cw, chH);
    }

    // Rain & Heavy Rain (falling slanted streaks + ground splash rings + occasional distant thunder flash)
    if (weather.rainIntensity > 0.01) {
      const dropCount = Math.round(75 + weather.rainIntensity * 95);
      const windDx = -10 - weather.windStrength * 16;
      const dropLen = 13 + weather.rainIntensity * 12;
      const speedY = 440 + weather.rainIntensity * 260;

      ctx.save();
      ctx.strokeStyle =
        lighting.phase === 'night'
          ? `rgba(186, 230, 253, ${0.32 + weather.rainIntensity * 0.22})`
          : `rgba(219, 234, 254, ${0.38 + weather.rainIntensity * 0.24})`;
      ctx.lineWidth = weather.rainIntensity > 0.8 ? 1.45 : 1.1;
      ctx.beginPath();
      for (let i = 0; i < dropCount; i++) {
        const seedX = (i * 197.3) % (cw + 160);
        const seedY = (i * 113.7) % (chH + 120);
        const speedMult = 0.8 + ((i * 37) % 10) * 0.05;
        const x = ((seedX + nowSec * windDx * 14 * speedMult) % (cw + 160) + (cw + 160)) % (cw + 160) - 80;
        const y = ((seedY + nowSec * speedY * speedMult) % (chH + 120)) - 60;
        ctx.moveTo(x, y);
        ctx.lineTo(x + windDx * 0.45, y + dropLen);
      }
      ctx.stroke();

      // Ground raindrop splashes
      const splashCount = Math.round(14 + weather.rainIntensity * 22);
      ctx.strokeStyle = `rgba(224, 242, 254, ${0.22 + weather.rainIntensity * 0.16})`;
      ctx.lineWidth = 0.9;
      for (let i = 0; i < splashCount; i++) {
        const phase = (nowSec * (1.8 + (i % 5) * 0.25) + i * 0.37) % 1;
        const sx = ((i * 251 + Math.floor(nowSec * 1.4 + i) * 89) % Math.max(100, Math.round(cw)));
        const sy = ((i * 163 + Math.floor(nowSec * 1.4 + i) * 71) % Math.max(100, Math.round(chH)));
        const r = 1.5 + phase * 6.5;
        ctx.globalAlpha = (1 - phase) * 0.55;
        ctx.beginPath();
        ctx.ellipse(sx, sy, r, r * 0.45, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      // Occasional subtle lightning flash during heavy_rain
      if (weather.condition === 'heavy_rain') {
        const flashPulse = Math.sin(nowSec * 1.87) * Math.sin(nowSec * 6.13);
        if (flashPulse > 0.965) {
          ctx.fillStyle = `rgba(224, 242, 254, ${(flashPulse - 0.965) * 9})`;
          ctx.fillRect(0, 0, cw, chH);
        }
      }
      ctx.restore();
    }

    // Snowfall (winter / snow weather)
    if (weather.snowIntensity > 0.01) {
      const flakeCount = Math.round(45 + weather.snowIntensity * 75);
      ctx.save();
      for (let i = 0; i < flakeCount; i++) {
        const speedMult = 0.6 + ((i * 29) % 10) * 0.07;
        const baseX = (i * 173.1) % (cw + 80);
        const baseY = (i * 97.3) % (chH + 60);
        const sway = Math.sin(nowSec * (1.1 + (i % 4) * 0.35) + i) * 22;
        const x = ((baseX + nowSec * (16 + weather.windStrength * 28) * speedMult + sway) % (cw + 80) + (cw + 80)) % (cw + 80) - 40;
        const y = ((baseY + nowSec * (46 + weather.snowIntensity * 42) * speedMult) % (chH + 60)) - 30;
        const radius = 1.4 + (i % 4) * 0.65;
        ctx.fillStyle = `rgba(248, 250, 252, ${0.55 + (i % 3) * 0.14})`;
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Drifting autumn leaves or spring petals
    if (weather.season === 'autumn' && weather.rainIntensity < 0.8) {
      const leafColors = ['#f59e0b', '#ea580c', '#dc2626', '#eab308'];
      ctx.save();
      for (let i = 0; i < 20; i++) {
        const speedMult = 0.7 + (i % 5) * 0.14;
        const x = (((i * 211 + nowSec * 38 * speedMult) % (cw + 80)) + (cw + 80)) % (cw + 80) - 40;
        const y = (((i * 137 + nowSec * 24 * speedMult + Math.sin(nowSec * 1.6 + i) * 18) % (chH + 60)) + (chH + 60)) % (chH + 60) - 30;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(nowSec * 1.4 + i);
        ctx.fillStyle = leafColors[i % leafColors.length];
        ctx.globalAlpha = 0.72;
        ctx.beginPath();
        ctx.ellipse(0, 0, 4.2, 2.2, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();
    } else if (weather.season === 'spring' && weather.rainIntensity === 0 && weather.fogDensity < 0.4) {
      ctx.save();
      for (let i = 0; i < 14; i++) {
        const speedMult = 0.65 + (i % 4) * 0.15;
        const x = (((i * 233 + nowSec * 26 * speedMult) % (cw + 60)) + (cw + 60)) % (cw + 60) - 30;
        const y = (((i * 149 + nowSec * 16 * speedMult + Math.sin(nowSec * 1.3 + i) * 14) % (chH + 50)) + (chH + 50)) % (chH + 50) - 25;
        ctx.fillStyle = i % 2 === 0 ? 'rgba(251, 207, 232, 0.72)' : 'rgba(255, 255, 255, 0.7)';
        ctx.beginPath();
        ctx.ellipse(x, y, 2.8, 1.7, nowSec + i, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Fog & Dense Fog (layered drifting mist + atmospheric visibility vignette)
    if (weather.fogDensity > 0.05) {
      const fd = weather.fogDensity;
      const isDarkSky = lighting.phase === 'night' || lighting.phase === 'dusk';
      const fogR = isDarkSky ? 148 : 226;
      const fogG = isDarkSky ? 163 : 232;
      const fogB = isDarkSky ? 184 : 240;

      ctx.save();
      // Base uniform atmospheric haze
      ctx.fillStyle = `rgba(${fogR}, ${fogG}, ${fogB}, ${fd * (isDarkSky ? 0.24 : 0.34)})`;
      ctx.fillRect(0, 0, cw, chH);

      // Slowly drifting mist banks
      for (let i = 0; i < 7; i++) {
        const driftX = (((i * 290 + nowSec * (12 + i * 3.5)) % (cw + 520)) + (cw + 520)) % (cw + 520) - 260;
        const driftY = ((i * 147) % Math.max(120, Math.round(chH))) + Math.sin(nowSec * 0.4 + i) * 26;
        const radius = 190 + (i % 3) * 85;
        const fogGrad = ctx.createRadialGradient(driftX, driftY, 16, driftX, driftY, radius);
        fogGrad.addColorStop(0, `rgba(${fogR}, ${fogG}, ${fogB}, ${fd * 0.26})`);
        fogGrad.addColorStop(0.55, `rgba(${fogR}, ${fogG}, ${fogB}, ${fd * 0.12})`);
        fogGrad.addColorStop(1, `rgba(${fogR}, ${fogG}, ${fogB}, 0)`);
        ctx.fillStyle = fogGrad;
        ctx.beginPath();
        ctx.arc(driftX, driftY, radius, 0, Math.PI * 2);
        ctx.fill();
      }

      // Visibility cone mask: keeps center around player legible while thickening fog toward edges
      const maxDim = Math.max(cw, chH);
      const innerClearR = maxDim * (fd >= 0.85 ? 0.16 : 0.26);
      const outerFogR = maxDim * (fd >= 0.85 ? 0.56 : 0.72);
      const vig = ctx.createRadialGradient(cw / 2, chH / 2, innerClearR, cw / 2, chH / 2, outerFogR);
      vig.addColorStop(0, `rgba(${fogR}, ${fogG}, ${fogB}, 0)`);
      vig.addColorStop(0.6, `rgba(${fogR}, ${fogG}, ${fogB}, ${fd * 0.32})`);
      vig.addColorStop(1, `rgba(${fogR}, ${fogG}, ${fogB}, ${Math.min(0.82, fd * 0.68)})`);
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, cw, chH);
      ctx.restore();
    }
  }

  // Lightweight realistic cannabis screen-space pass (motion smear, gentle wave, soft focus halo)
  // Applied BEFORE directional UI beacon so navigation markers stay crisp and readable.
  applyCannabisScreenPass(ctx, cw, chH, dpr, cannabisVisual);

  // Screen-space off-screen directional pointer to Dziupla when driving a stolen car
  if (showDziuplaBeacon && !activeIndoorRect) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const targetScreenX = (3308 - camX) * scale + cw / 2;
    const targetScreenY = (678 - camY) * scale + chH / 2;
    const isOffscreen =
      targetScreenX < 40 ||
      targetScreenX > cw - 40 ||
      targetScreenY < 64 ||
      targetScreenY > chH - 90;

    if (isOffscreen) {
      const dx = targetScreenX - cw / 2;
      const dy = targetScreenY - chH / 2;
      const ang = Math.atan2(dy, dx);
      const padX = Math.min(cw * 0.42, cw / 2 - 74);
      const padY = Math.min(chH * 0.34, chH / 2 - 86);
      const scaleToEdge = Math.min(
        Math.abs(Math.cos(ang)) > 0.001 ? padX / Math.abs(Math.cos(ang)) : 9999,
        Math.abs(Math.sin(ang)) > 0.001 ? padY / Math.abs(Math.sin(ang)) : 9999
      );
      const px = cw / 2 + Math.cos(ang) * scaleToEdge;
      const py = chH / 2 + Math.sin(ang) * scaleToEdge;
      const distM = Math.max(5, Math.round(Math.hypot(3308 - camX, 678 - camY) / 4.2));

      ctx.save();
      ctx.translate(px, py);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
      drawRoundedRect(ctx, -64, -15, 128, 30, 10);
      ctx.fill();
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = '#fbbf24';
      ctx.font = '800 10.5px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`🏚️ DZIUPLA · ${distM} m`, 0, 4);

      // Directional arrow tip outside pill
      ctx.rotate(ang);
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.moveTo(74, 0);
      ctx.lineTo(65, -6);
      ctx.lineTo(65, 6);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  // Screen-space off-screen directional pointer to active Uber passenger pickup / dropoff
  if (!activeIndoorRect && uberDriverRide) {
    const isPickupStage = uberDriverRide.stage === 'to_pickup';
    const tx = isPickupStage ? uberDriverRide.pickupX : uberDriverRide.dropoffX;
    const ty = isPickupStage ? uberDriverRide.pickupY : uberDriverRide.dropoffY;
    const dist = Math.hypot(tx - camX, ty - camY);

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const targetScreenX = (tx - camX) * scale + cw / 2;
    const targetScreenY = (ty - camY) * scale + chH / 2;
    const isOffscreen =
      targetScreenX < 40 ||
      targetScreenX > cw - 40 ||
      targetScreenY < 64 ||
      targetScreenY > chH - 90;

    if (isOffscreen) {
      const dx = targetScreenX - cw / 2;
      const dy = targetScreenY - chH / 2;
      const ang = Math.atan2(dy, dx);
      const padX = Math.min(cw * 0.42, cw / 2 - 90);
      const padY = Math.min(chH * 0.34, chH / 2 - 102);
      const scaleToEdge = Math.min(
        Math.abs(Math.cos(ang)) > 0.001 ? padX / Math.abs(Math.cos(ang)) : 9999,
        Math.abs(Math.sin(ang)) > 0.001 ? padY / Math.abs(Math.sin(ang)) : 9999
      );
      const px = cw / 2 + Math.cos(ang) * scaleToEdge;
      const py = chH / 2 + Math.sin(ang) * scaleToEdge;
      const distKm = Math.max(0.1, Math.round((dist / 1000) * 10) / 10);
      const accentHex = isPickupStage ? '#38bdf8' : '#10b981';

      ctx.save();
      ctx.translate(px, py);
      ctx.fillStyle = 'rgba(9, 9, 11, 0.95)';
      drawRoundedRect(ctx, -88, -16, 176, 32, 10);
      ctx.fill();
      ctx.strokeStyle = accentHex;
      ctx.lineWidth = 2.2;
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.font = '800 10px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(
        isPickupStage
          ? `🙋 UBER: ${uberDriverRide.passengerName} · ${distKm} km`
          : `🏁 CEL UBER · ${distKm} km`,
        0,
        4
      );

      ctx.rotate(ang);
      ctx.fillStyle = accentHex;
      ctx.beginPath();
      ctx.moveTo(98, 0);
      ctx.lineTo(89, -6);
      ctx.lineTo(89, 6);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  // Screen-space off-screen directional pointer to nearest undelivered InPost delivery pin
  if (!activeIndoorRect && inpostParcels.length > 0) {
    const undelivered = inpostParcels.filter((p) => !p.delivered);
    if (undelivered.length > 0) {
      let nearest = undelivered[0];
      let bestDist = Math.hypot(nearest.x - camX, nearest.y - camY);
      for (let i = 1; i < undelivered.length; i++) {
        const d = Math.hypot(undelivered[i].x - camX, undelivered[i].y - camY);
        if (d < bestDist) {
          bestDist = d;
          nearest = undelivered[i];
        }
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const targetScreenX = (nearest.x - camX) * scale + cw / 2;
      const targetScreenY = (nearest.y - camY) * scale + chH / 2;
      const isOffscreen =
        targetScreenX < 40 ||
        targetScreenX > cw - 40 ||
        targetScreenY < 64 ||
        targetScreenY > chH - 90;

      if (isOffscreen) {
        const dx = targetScreenX - cw / 2;
        const dy = targetScreenY - chH / 2;
        const ang = Math.atan2(dy, dx);
        const padX = Math.min(cw * 0.42, cw / 2 - 84);
        const padY = Math.min(chH * 0.34, chH / 2 - 96);
        const scaleToEdge = Math.min(
          Math.abs(Math.cos(ang)) > 0.001 ? padX / Math.abs(Math.cos(ang)) : 9999,
          Math.abs(Math.sin(ang)) > 0.001 ? padY / Math.abs(Math.sin(ang)) : 9999
        );
        const px = cw / 2 + Math.cos(ang) * scaleToEdge;
        const py = chH / 2 + Math.sin(ang) * scaleToEdge;
        const distM = Math.max(5, Math.round(bestDist / 4.2));

        ctx.save();
        ctx.translate(px, py);
        ctx.fillStyle = 'rgba(15, 23, 42, 0.94)';
        drawRoundedRect(ctx, -78, -16, 156, 32, 10);
        ctx.fill();
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 2.2;
        ctx.stroke();

        ctx.fillStyle = '#fde047';
        ctx.font = '800 10.5px "Plus Jakarta Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`📦 INPOST (${undelivered.length}) · ${distM} m`, 0, 4);

        ctx.rotate(ang);
        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        ctx.moveTo(88, 0);
        ctx.lineTo(79, -6);
        ctx.lineTo(79, 6);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    }
  }

  ctx.restore();
}

// ============================================================================
// 2D ZAKŁAD KARNY RENDERER (CELLS, BARS, SPACERNIAK & 4 INMATES)
// ============================================================================

export interface RenderPrisonWorldArgs {
  ctx: CanvasRenderingContext2D;
  cw: number;
  chH: number;
  dpr: number;
  scale: number;
  camX: number;
  camY: number;
  nowSec: number;
  lighting: DayNightLighting;
  player: DrawableCharacter;
  prisonState: PrisonState;
  nearbyInmateId: PrisonInmateId | null;
  selectedInmateId: PrisonInmateId | null;
  nearCellBed: boolean;
  cannabisVisual?: CannabisCanvasVisualParams;
  amphetamineIntensity?: number;
}

export function renderPrisonWorldCanvas(args: RenderPrisonWorldArgs): void {
  const {
    ctx,
    cw,
    chH,
    dpr,
    scale,
    camX,
    camY,
    nowSec,
    lighting,
    player,
    prisonState,
    nearbyInmateId,
    selectedInmateId,
    nearCellBed,
    cannabisVisual,
    amphetamineIntensity = 0,
  } = args;

  const cannabisCi = Math.max(0, Math.min(1, cannabisVisual?.intensity ?? 0));
  const amphStim = Math.max(0, Math.min(1, amphetamineIntensity));
  const amphCrash = Math.max(0, Math.min(1, -amphetamineIntensity));

  ctx.save();
  ctx.scale(dpr, dpr);

  // Dark prison backdrop outside walls
  ctx.fillStyle = '#090d16';
  ctx.fillRect(0, 0, cw, chH);

  ctx.translate(cw / 2, chH / 2);
  if (cannabisVisual && cannabisCi > 0.02) {
    if (Math.abs(cannabisVisual.cameraTiltRad) > 0.0002) {
      ctx.rotate(cannabisVisual.cameraTiltRad);
    }
    const overscan = 1 + cannabisCi * 0.022;
    ctx.scale(scale * overscan, scale * overscan);
  } else {
    ctx.scale(scale, scale);
  }
  ctx.translate(-camX, -camY);

  // 1. Concrete Cell Block Floor (left: 40..720) & Spacerniak Asphalt/Concrete (right: 736..1160)
  ctx.fillStyle = '#2b3340';
  ctx.fillRect(40, 40, 680, PRISON_WORLD_H - 80);

  // Cell block floor tile grid
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.1)';
  ctx.lineWidth = 1;
  for (let tx = 40; tx <= 720; tx += 34) {
    ctx.beginPath();
    ctx.moveTo(tx, 40);
    ctx.lineTo(tx, PRISON_WORLD_H - 40);
    ctx.stroke();
  }
  for (let ty = 40; ty <= PRISON_WORLD_H - 40; ty += 34) {
    ctx.beginPath();
    ctx.moveTo(40, ty);
    ctx.lineTo(720, ty);
    ctx.stroke();
  }

  // Corridor stripe
  ctx.fillStyle = 'rgba(245, 158, 11, 0.12)';
  ctx.fillRect(40, 295, 680, 66);

  // Spacerniak Yard Floor
  ctx.fillStyle = '#334155';
  ctx.fillRect(736, 40, PRISON_WORLD_W - 776, PRISON_WORLD_H - 80);

  // Spacerniak painted running track / court lines
  ctx.strokeStyle = 'rgba(248, 250, 252, 0.28)';
  ctx.lineWidth = 3;
  drawRoundedRect(ctx, 770, 74, 355, 295, 28);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(948, 222, 46, 0, Math.PI * 2);
  ctx.stroke();

  // Grass verge patches along yard corners
  ctx.fillStyle = '#2d4f2b';
  ctx.fillRect(746, 540, 38, 160);
  ctx.fillRect(1112, 540, 38, 160);

  // Zone floor labels
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = '800 13px "Plus Jakarta Sans", sans-serif';
  ctx.fillStyle = 'rgba(248,250,252,0.22)';
  ctx.fillText('ODDZIAŁ MIESZKALNY · KORYTARZ', 380, 333);
  ctx.fillText('ŚWIETLICA', 240, 650);
  ctx.fillText('SPACERNIAK · SIŁOWNIA', 948, 398);
  ctx.restore();

  // 2. 4 Shared Multi-Inmate Prison Cells (y: 40..255) with Dynamic Player Assignment
  const cellAssignment = getPrisonCellAssignment(prisonState);
  const assignedCellNum = cellAssignment.cell.cellNumber;

  for (const c of PRISON_CELLS_CATALOG) {
    const isPlayerCell = c.cellNumber === assignedCellNum;
    const cellmatesHere = [
      ...PRISON_INMATES_CATALOG.filter((i) => i.cellNumber === c.cellNumber).map((i) => i.name),
      ...PRISON_EXTRA_INMATES.filter((i) => i.cellNumber === c.cellNumber).map((i) => i.nickname),
    ];

    // Cell floor tint
    ctx.fillStyle = isPlayerCell ? 'rgba(56, 189, 248, 0.11)' : 'rgba(15, 23, 42, 0.16)';
    ctx.fillRect(c.rect.x, c.rect.y, c.rect.w, c.rect.h);

    if (isPlayerCell) {
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
      ctx.lineWidth = 2;
      ctx.strokeRect(c.rect.x + 1, c.rect.y + 1, c.rect.w - 2, c.rect.h - 2);
    }

    // Cell label + occupant names
    ctx.fillStyle = isPlayerCell ? '#7dd3fc' : '#94a3b8';
    ctx.font = '800 10px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(
      isPlayerCell ? `CELA ${c.cellNumber} (TWOJA · WSPÓLNA)` : `CELA ${c.cellNumber} · WIELOOSOBOWA`,
      c.rect.x + c.rect.w / 2,
      224
    );
    ctx.fillStyle = isPlayerCell ? 'rgba(186, 230, 253, 0.85)' : 'rgba(148, 163, 184, 0.72)';
    ctx.font = '600 8.5px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(cellmatesHere.join(' · '), c.rect.x + c.rect.w / 2, 237);

    // Double Bunk Bed (piętrowa prycza)
    const bedX = c.bedRect.x;
    const bedY = c.bedRect.y;
    if (isPlayerCell && nearCellBed) {
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2.5;
      drawRoundedRect(ctx, bedX - 3, bedY - 3, 90, 54, 6);
      ctx.stroke();
    }
    ctx.fillStyle = '#475569';
    drawRoundedRect(ctx, bedX, bedY, 84, 48, 4);
    ctx.fill();
    ctx.fillStyle = isPlayerCell ? '#1e3a8a' : '#334155';
    drawRoundedRect(ctx, bedX + 4, bedY + 5, 76, 38, 3);
    ctx.fill();
    // Bunk ladder rail bars
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(bedX + 60, bedY + 44, 16, 3);
    ctx.fillRect(bedX + 62, bedY + 42, 2, 6);
    ctx.fillRect(bedX + 72, bedY + 42, 2, 6);
    // Pillow
    ctx.fillStyle = '#e2e8f0';
    drawRoundedRect(ctx, bedX + 8, bedY + 10, 18, 28, 3);
    ctx.fill();

    // Sink & Toilet corner
    const sinkX = c.rect.x + c.rect.w - 42;
    ctx.fillStyle = '#cbd5e1';
    drawRoundedRect(ctx, sinkX, 54, 30, 26, 5);
    ctx.fill();
    ctx.fillStyle = '#64748b';
    ctx.beginPath();
    ctx.arc(sinkX + 15, 67, 6, 0, Math.PI * 2);
    ctx.fill();
  }

  // 3. Structural Prison Walls & Steel Cell Bars
  ctx.fillStyle = '#1e293b';
  // Outer thick concrete perimeter
  ctx.fillRect(24, 24, PRISON_WORLD_W - 48, 16);
  ctx.fillRect(24, PRISON_WORLD_H - 40, PRISON_WORLD_W - 48, 16);
  ctx.fillRect(24, 24, 16, PRISON_WORLD_H - 48);
  ctx.fillRect(PRISON_WORLD_W - 40, 24, 16, PRISON_WORLD_H - 48);

  // Cell partition walls
  ctx.fillRect(204, 40, 12, 215);
  ctx.fillRect(374, 40, 12, 215);
  ctx.fillRect(544, 40, 12, 215);

  // Yard divider wall (with wide open gate at y: 300..390)
  ctx.fillRect(720, 40, 16, 260);
  ctx.fillRect(720, 390, 16, 330);
  // Gate threshold posts
  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(718, 294, 20, 8);
  ctx.fillRect(718, 388, 20, 8);

  // Dayroom north wall
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(40, 420, 250, 14);
  ctx.fillRect(410, 420, 310, 14);

  // Steel bars on front of cells (with open door gaps!)
  const barSegments = [
    [40, 126],
    [184, 204],
    [216, 302],
    [356, 374],
    [386, 472],
    [526, 544],
    [556, 642],
    [700, 720],
  ];
  for (const [bx1, bx2] of barSegments) {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(bx1, 247, bx2 - bx1, 6);
    ctx.fillStyle = '#94a3b8';
    for (let px = bx1 + 5; px < bx2 - 3; px += 12) {
      ctx.beginPath();
      ctx.arc(px, 250, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 4. Dayroom Tables, Guard Booth & Spacerniak Gym
  // Dining tables
  for (const tx of [88, 280]) {
    ctx.fillStyle = '#64748b';
    drawRoundedRect(ctx, tx, 510, 120, 44, 5);
    ctx.fill();
    ctx.fillStyle = '#475569';
    ctx.fillRect(tx + 8, 498, 104, 8);
    ctx.fillRect(tx + 8, 558, 104, 8);
  }

  // Guard booth
  ctx.fillStyle = '#0f172a';
  drawRoundedRect(ctx, 510, 485, 150, 90, 8);
  ctx.fill();
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#7dd3fc';
  ctx.font = '700 11px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('DYŻURKA STRAŻNIKÓW', 585, 505);
  // Monitoring screens inside guard booth
  ctx.fillStyle = '#1e293b';
  drawRoundedRect(ctx, 524, 552, 34, 14, 3);
  ctx.fill();
  drawRoundedRect(ctx, 566, 552, 34, 14, 3);
  ctx.fill();
  drawRoundedRect(ctx, 608, 552, 34, 14, 3);
  ctx.fill();
  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(527, 555, 28, 8);
  ctx.fillRect(569, 555, 28, 8);
  ctx.fillRect(611, 555, 28, 8);

  // Spacerniak Gym Equipment
  // Bench Press
  ctx.fillStyle = '#1e293b';
  drawRoundedRect(ctx, 938, 428, 58, 34, 5);
  ctx.fill();
  ctx.fillStyle = '#ef4444';
  ctx.fillRect(948, 434, 38, 18);
  // Barbell bar + plates
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(928, 442, 78, 3);
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(924, 435, 6, 17);
  ctx.fillRect(1004, 435, 6, 17);

  // Pull-up bars
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 3;
  ctx.strokeRect(1042, 428, 66, 24);

  // Yard bench
  ctx.fillStyle = '#78350f';
  drawRoundedRect(ctx, 790, 632, 110, 26, 4);
  ctx.fill();

  // 5A. Draw Additional Inmates in All 4 Cells, Dayroom & Spacerniak
  for (let idx = 0; idx < PRISON_EXTRA_INMATES.length; idx++) {
    const ext = PRISON_EXTRA_INMATES[idx];
    const phase = nowSec * ext.patrolSpeed + idx * 1.7;
    const dx = Math.cos(phase) * ext.patrolRadius;
    const dy = Math.sin(phase * 0.7) * (ext.patrolRadius * 0.45);
    const ex = ext.pos.x + dx;
    const ey = ext.pos.y + dy;
    const heading = Math.atan2(
      Math.cos(phase * 0.7) * ext.patrolSpeed * 0.45,
      -Math.sin(phase) * ext.patrolSpeed
    );
    const isCellmate = ext.cellNumber !== null && ext.cellNumber === assignedCellNum;

    ctx.save();
    ctx.translate(ex, ey);

    if (isCellmate) {
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
      ctx.lineWidth = 1.6;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.arc(0, 0, 17 * ext.bodyScale, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    ctx.save();
    ctx.rotate(heading);
    ctx.scale(ext.bodyScale, ext.bodyScale);

    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.32)';
    ctx.beginPath();
    ctx.ellipse(1, 3, 10, 12, 0, 0, Math.PI * 2);
    ctx.fill();

    // Arms
    const swing = Math.sin(phase * 3.5) * 1.8;
    ctx.fillStyle = ext.skinHex;
    drawRoundedRect(ctx, -3 + swing, -12.5, 9.5, 4, 2);
    ctx.fill();
    drawRoundedRect(ctx, -3 - swing, 8.5, 9.5, 4, 2);
    ctx.fill();

    // Prison uniform shirt
    ctx.fillStyle = ext.shirtHex;
    drawRoundedRect(ctx, -6.5, -10, 13, 20, 5.5);
    ctx.fill();
    ctx.strokeStyle = 'rgba(15,23,42,0.75)';
    ctx.lineWidth = 1.1;
    ctx.stroke();

    // Head + hair
    ctx.fillStyle = ext.skinHex;
    ctx.beginPath();
    ctx.arc(1.5, 0, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = ext.hairHex;
    ctx.beginPath();
    ctx.arc(-0.8, 0, 6.5, Math.PI * 0.48, Math.PI * 1.52);
    ctx.closePath();
    ctx.fill();

    ctx.restore();

    // Compact Nameplate
    const tagText = isCellmate ? `★ ${ext.nickname} (współwięzień)` : `${ext.nickname} · więzień`;
    ctx.font = '700 8.5px "Plus Jakarta Sans", sans-serif';
    const tw = Math.max(66, ctx.measureText(tagText).width + 12);
    ctx.fillStyle = isCellmate ? 'rgba(8, 47, 73, 0.92)' : 'rgba(15, 23, 42, 0.86)';
    drawRoundedRect(ctx, -tw / 2, -32, tw, 15, 5);
    ctx.fill();
    ctx.strokeStyle = isCellmate ? 'rgba(56, 189, 248, 0.8)' : 'rgba(100, 116, 139, 0.65)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = isCellmate ? '#bae6fd' : '#e2e8f0';
    ctx.textAlign = 'center';
    ctx.fillText(tagText, 0, -21.5);

    ctx.restore();
  }

  // 5B. Draw 4 Unique Interactive Inmates (Kosa, Młody, Borys, Cichy) with Names & -100..+100 Relation Bars
  for (const spec of PRISON_INMATES_CATALOG) {
    const stateEntry = prisonState.inmates[spec.id];
    const relation = stateEntry?.relation ?? 0;
    const tier = getRelationTierInfo(relation);
    const isNear = nearbyInmateId === spec.id;
    const isSel = selectedInmateId === spec.id;
    const isCellmate = spec.cellNumber === assignedCellNum;

    ctx.save();
    ctx.translate(spec.pos.x, spec.pos.y);

    // Interactive highlight ring
    if (isNear || isSel) {
      ctx.strokeStyle = isSel ? '#fbbf24' : '#34d399';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, 22 * spec.bodyScale, 0, Math.PI * 2);
      ctx.stroke();
    } else if (isCellmate) {
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.65)';
      ctx.lineWidth = 1.8;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.arc(0, 0, 19 * spec.bodyScale, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    ctx.save();
    ctx.rotate(spec.angle);
    ctx.scale(spec.bodyScale, spec.bodyScale);

    const idleBob = Math.sin(nowSec * 2.2 + spec.pos.x * 0.02) * 0.04;
    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.34)';
    ctx.beginPath();
    ctx.ellipse(1, 3, 11, 13, 0, 0, Math.PI * 2);
    ctx.fill();

    // Arms (Borys pumps dumbbells slightly!)
    const armShift = spec.id === 'borys' ? Math.sin(nowSec * 3.8) * 3 : 0;
    ctx.fillStyle = spec.skinHex;
    drawRoundedRect(ctx, -3 + armShift, -13.5, 11, 4.5, 2);
    ctx.fill();
    drawRoundedRect(ctx, -3 + armShift, 9, 11, 4.5, 2);
    ctx.fill();

    // Torso (prison shirt)
    ctx.save();
    ctx.scale(1 + idleBob, 1 + idleBob);
    ctx.fillStyle = spec.shirtHex;
    drawRoundedRect(ctx, -7, -11, 14, 22, 6);
    ctx.fill();
    ctx.strokeStyle = 'rgba(15,23,42,0.75)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.restore();

    // Head + hair
    ctx.fillStyle = spec.skinHex;
    ctx.beginPath();
    ctx.arc(1.5, 0, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = spec.hairHex;
    ctx.beginPath();
    ctx.arc(-0.8, 0, 7, Math.PI * 0.45, Math.PI * 1.55);
    ctx.closePath();
    ctx.fill();

    ctx.restore();

    // Overhead Nameplate + -100..+100 Relation Bar (upright)
    const barW = 72;
    const boxW = isCellmate ? 104 : 88;
    const boxH = isCellmate ? 39 : 30;
    const bx = -boxW / 2;
    const by = isCellmate ? -56 : -48;

    ctx.fillStyle = 'rgba(9, 13, 22, 0.92)';
    drawRoundedRect(ctx, bx, by, boxW, boxH, 7);
    ctx.fill();
    ctx.strokeStyle =
      relation >= 60
        ? 'rgba(16, 185, 129, 0.85)'
        : isNear || isCellmate
          ? 'rgba(56, 189, 248, 0.85)'
          : 'rgba(71, 85, 105, 0.8)';
    ctx.lineWidth = relation >= 60 || isCellmate ? 1.5 : 1;
    ctx.stroke();

    // Name + numeric relation score
    ctx.font = '800 10px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#f8fafc';
    const relLabel = relation > 0 ? `+${relation}` : `${relation}`;
    ctx.fillText(`${spec.name} (${relLabel})`, 0, by + 11.5);

    if (isCellmate) {
      ctx.font = '700 8px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = '#7dd3fc';
      ctx.fillText('TWÓJ WSPÓŁWIĘZIEŃ', 0, by + 21);
    }

    // -100..+100 progress track with center 0 tick
    const trackX = -barW / 2;
    const trackY = by + (isCellmate ? 27 : 18);
    ctx.fillStyle = '#1e293b';
    drawRoundedRect(ctx, trackX, trackY, barW, 5, 2.5);
    ctx.fill();

    // Fill from center (0) or full-range proportional
    const centerX = trackX + barW / 2;
    const fillW = (Math.abs(relation) / 100) * (barW / 2);
    ctx.fillStyle = tier.barHex;
    if (relation >= 0) {
      drawRoundedRect(ctx, centerX, trackY, Math.max(2, fillW), 5, 2);
      ctx.fill();
    } else {
      drawRoundedRect(ctx, centerX - fillW, trackY, Math.max(2, fillW), 5, 2);
      ctx.fill();
    }
    // Center zero tick
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(centerX - 0.5, trackY - 1, 1, 7);

    ctx.restore();
  }

  // 5C. Draw Patrolling Uniformed Prison Guards (Strażnicy Służby Więziennej)
  for (const guard of PRISON_GUARDS_CATALOG) {
    const pose = samplePrisonGuardPose(guard, nowSec);
    ctx.save();
    ctx.translate(pose.x, pose.y);

    // Night/dusk flashlight beam ahead of patrolling guard
    if (lighting.lampIntensity > 0.12) {
      ctx.save();
      ctx.rotate(pose.angle);
      const beamGrad = ctx.createRadialGradient(12, 0, 4, 48, 0, 74);
      beamGrad.addColorStop(0, `rgba(254, 249, 195, ${0.26 * lighting.lampIntensity})`);
      beamGrad.addColorStop(1, 'rgba(254, 249, 195, 0)');
      ctx.fillStyle = beamGrad;
      ctx.beginPath();
      ctx.moveTo(8, 0);
      ctx.arc(8, 0, 82, -0.34, 0.34);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // Subtle guard authority aura ring
    ctx.strokeStyle = 'rgba(59, 130, 246, 0.45)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, 17, 0, Math.PI * 2);
    ctx.stroke();

    ctx.save();
    ctx.rotate(pose.angle);

    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.beginPath();
    ctx.ellipse(1, 3, 11.5, 13.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Animated arms + black baton in right hand
    const armSwing = pose.isMoving ? Math.sin(pose.walkPhase) * 2.8 : 0;
    ctx.fillStyle = '#1e3a8a';
    drawRoundedRect(ctx, -3 + armSwing, -14, 11, 4.6, 2);
    ctx.fill();
    drawRoundedRect(ctx, -3 - armSwing, 9.4, 11, 4.6, 2);
    ctx.fill();
    // Baton (pałka służbowa)
    ctx.fillStyle = '#09090b';
    drawRoundedRect(ctx, 5 - armSwing, 10.6, 11, 2.4, 1);
    ctx.fill();

    // Uniformed Torso (Służba Więzienna navy jacket + shoulder epaulets)
    ctx.fillStyle = '#172554';
    drawRoundedRect(ctx, -7.5, -11.5, 15, 23, 6);
    ctx.fill();
    ctx.strokeStyle = '#60a5fa';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    // Gold/silver shoulder stripes
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(-3.5, -10.5, 5, 2.2);
    ctx.fillRect(-3.5, 8.3, 5, 2.2);

    // Head + SW Officer Peaked Cap
    ctx.fillStyle = '#eab68c';
    ctx.beginPath();
    ctx.arc(1.8, 0, 6.8, 0, Math.PI * 2);
    ctx.fill();
    // Peaked cap crown
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(0.5, 0, 7.2, 0, Math.PI * 2);
    ctx.fill();
    // Cap visor pointing forward
    ctx.fillStyle = '#020617';
    drawRoundedRect(ctx, 4.5, -5.5, 4.5, 11, 2);
    ctx.fill();
    // Silver SW emblem on cap
    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath();
    ctx.arc(4.2, 0, 1.8, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();

    // Guard Badge Nameplate
    const gLabel = `👮 ${guard.rank} ${guard.name}`;
    ctx.font = '800 9px "Plus Jakarta Sans", sans-serif';
    const gw = Math.max(84, ctx.measureText(gLabel).width + 14);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.94)';
    drawRoundedRect(ctx, -gw / 2, -37, gw, 17, 5);
    ctx.fill();
    ctx.strokeStyle = 'rgba(59, 130, 246, 0.9)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.fillStyle = '#93c5fd';
    ctx.textAlign = 'center';
    ctx.fillText(gLabel, 0, -25.5);

    ctx.restore();
  }

  // 6. Draw Player Character
  drawTopDownCharacter(ctx, player, nowSec);

  // 7. Day/Night Lighting & Prison Lamps
  if (lighting.ambientAlpha > 0.01) {
    ctx.fillStyle = `rgba(${lighting.ambientR}, ${lighting.ambientG}, ${lighting.ambientB}, ${
      lighting.ambientAlpha * 0.8
    })`;
    ctx.fillRect(0, 0, PRISON_WORLD_W, PRISON_WORLD_H);
  }

  if (lighting.lampIntensity > 0.05 || cannabisCi > 0.16 || amphStim > 0.18) {
    const prisonBloomScale = (1 + cannabisCi * 0.52 + amphStim * 0.32) * (1 - amphCrash * 0.16);
    const prisonLampAlpha =
      lighting.lampIntensity > 0.05
        ? Math.min(
            0.58,
            0.32 *
              lighting.lampIntensity *
              (1 + cannabisCi * 0.45 + amphStim * 0.4) *
              (1 - amphCrash * 0.34)
          )
        : 0.16 * Math.max(cannabisCi, amphStim * 0.85);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const [lx, ly, lr] of [
      [122, 150, 120],
      [295, 150, 120],
      [465, 150, 120],
      [635, 150, 120],
      [380, 340, 160],
      [948, 220, 210],
      [960, 500, 190],
    ]) {
      const rScaled = lr * prisonBloomScale;
      const grad = ctx.createRadialGradient(lx, ly, 6, lx, ly, rScaled);
      grad.addColorStop(0, `rgba(253, 228, 150, ${prisonLampAlpha})`);
      grad.addColorStop(1, 'rgba(253, 224, 140, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(lx, ly, rScaled, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  applyCannabisScreenPass(ctx, cw, chH, dpr, cannabisVisual);

  ctx.restore();
}

