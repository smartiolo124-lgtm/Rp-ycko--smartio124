import { BUSINESS_PLOTS_CATALOG } from '../game/business';
import { FOREST_REST_AREAS } from '../game/countrysideWorld';
import {
  A2_Y_BOTTOM,
  A2_Y_TOP,
  CASINO_ROYAL_RECT,
  CHOP_SHOP_DOCK_RECT,
  CITY_PARK_RECT,
  CITY_RESIDENTIAL_BUILDINGS,
  CITY_ROAD_GRID,
  CITY_TUNNEL_RECT,
  DIRT_TRACK_RECTS,
  EAST_CITY_PARK_RECT,
  ENTERABLE_BUILDINGS,
  FAR_SOUTH_Y_BOTTOM,
  FAR_SOUTH_Y_TOP,
  GAS_STATION_COAST_RECT,
  GAS_STATION_EAST_CITY_RECT,
  GAS_STATION_MOUNTAIN_RECT,
  GAS_STATION_RECT,
  GAS_STATION_SOUTH_RECT,
  GAS_STATION_VILLAGE_RECT,
  HIGHWAY_MOP_EAST_RECT,
  HIGHWAY_MOP_RECT,
  LIVE_DEALERSHIPS,
  LUXURY_HOTEL_BUILDING_RECT,
  MAIN_REGION_X_MAX,
  MAIN_REGION_X_MIN,
  MC_DX,
  MC_DY,
  MORD_BUILDING_RECT,
  MORD_LUK_CONES,
  MORD_LUK_GEOMETRY,
  MORD_PARKING_RECT,
  MORD_YARD_ENTRY_RECT,
  MORD_YARD_RECT,
  MTN_TUNNEL_EAST_RECT,
  MTN_TUNNEL_WEST_RECT,
  NIGHTCLUB_BUILDING_RECT,
  PARENTS_HOME_WORLD_LAYOUT,
  ROAD_SPEED_SIGNS,
  Rect,
  SEA_BEACH_Y_BOTTOM,
  SEA_BEACH_Y_TOP,
  SEA_WATER_Y_BOTTOM,
  SEA_WATER_Y_TOP,
  SOUTH_BLVD_Y_BOTTOM,
  SOUTH_BLVD_Y_TOP,
  STREETLAMPS,
  STREET_Y_BOTTOM,
  STREET_Y_TOP,
  TREES,
  WORLD_BRIDGES,
  WORLD_MOCKUP_BUILDINGS,
  WORLD_MOUNTAIN_MASSIFS,
  WORLD_PARKING_BAYS,
  WORLD_POLICE_RADAR_SPOTS,
  WORLD_RIVERS,
  WORLD_ROAD_EVENTS,
  WORLD_ROADSIDE_LAYBYS,
  FORMER_ROUNDABOUT_JUNCTIONS,
  WORLD_ROUNDABOUTS,
  WORLD_SPEED_CAMERAS,
  WORLD_TOLL_BOOTHS,
  CAR_MEET_PARKING_RECT,
  CAR_MEET_ACCESS_ROAD_RECT,
  isChildPedestrian,
  isPointInCityTunnel,
} from '../game/liveWorld';
import {
  CITY_TRAFFIC_INTERSECTIONS,
  getApproachSignalState,
  getCrosswalkSignalState,
  getIntersectionPedestrianSignalState,
  getIntersectionSignalState,
  POLISH_CROSSWALKS,
  type IntersectionApproach,
} from '../game/trafficSignals';
import {
  HECTOMETER_CORRIDORS,
  HECTOMETER_SPACING_PX,
  POLISH_PAVEMENT_MARKINGS,
} from '../game/polishRoadDetails';
import { CAR_MEET_BAY_SPECS } from '../game/carMeetSystem';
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
  isPointInRaceTrackZone,
} from '../game/raceTrack';
import type { MotoVehicleCategory } from '../game/types';
import type { VehicleDamageState } from '../game/roadAccidentSystem';
import type { RenderLiveWorldArgs } from './liveSceneCanvas';

export interface Cockpit3DCameraState {
  x: number;
  y: number;
  angle: number;
  speedKmh: number;
  steerInput: number;
  braking: boolean;
  gasPressed: boolean;
  headlightsMode: 'off' | 'drl' | 'low';
  inTunnel: boolean;
  isSpeeding?: boolean;
  isMoto?: boolean;
  motoCategory?: MotoVehicleCategory;
  cameraViewMode?: 'cockpit' | 'hood' | 'exterior';
  cameraZoom?: number;
  cameraHeightOffset?: number;
  cameraDistOffset?: number;
  cameraPitchDeg?: number;
  playerCarPaintHex?: string;
  playerCarIsTruck?: boolean;
  playerCarIsBus?: boolean;
  isPassengerInterior?: boolean;
  passengerSeatId?: 'driver' | 'front_right' | 'rear_left' | 'rear_center' | 'rear_right';
  customTopDownImg?: HTMLImageElement | null;
  customTopDownRotationDeg?: 0 | 90 | 180 | 270;
  damageState?: VehicleDamageState | null;
  mordExamCheckpoint?: {
    x: number;
    y: number;
    label: string;
    isStopZone?: boolean;
  } | null;
}

interface Building3DSpec {
  id: string;
  rect: Rect;
  height: number;
  roofHex: string;
  facadeHex: string;
  facadeSideHex: string;
  accentHex: string;
  label?: string;
  hasWindows: boolean;
}

interface CamPt {
  lat: number;
  fwd: number;
}

interface ScreenPt {
  x: number;
  y: number;
}

function shadeHex(hex: string, factor: number): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return hex;
  const r = Math.max(0, Math.min(255, Math.round(parseInt(clean.slice(0, 2), 16) * factor)));
  const g = Math.max(0, Math.min(255, Math.round(parseInt(clean.slice(2, 4), 16) * factor)));
  const b = Math.max(0, Math.min(255, Math.round(parseInt(clean.slice(4, 6), 16) * factor)));
  return `rgb(${r},${g},${b})`;
}

function getEnterableColors(theme: string): {
  height: number;
  roofHex: string;
  facadeHex: string;
  accentHex: string;
} {
  switch (theme) {
    case 'zabka':
      return { height: 68, roofHex: '#15803d', facadeHex: '#166534', accentHex: '#22c55e' };
    case 'casino':
      return { height: 125, roofHex: '#4c1d95', facadeHex: '#1e1b4b', accentHex: '#facc15' };
    case 'bank':
      return { height: 138, roofHex: '#1e293b', facadeHex: '#334155', accentHex: '#38bdf8' };
    case 'hospital':
      return { height: 122, roofHex: '#cbd5e1', facadeHex: '#e2e8f0', accentHex: '#ef4444' };
    case 'police':
      return { height: 96, roofHex: '#1e3a8a', facadeHex: '#1e293b', accentHex: '#3b82f6' };
    case 'pharmacy':
    case 'clinic':
      return { height: 78, roofHex: '#e2e8f0', facadeHex: '#cbd5e1', accentHex: '#10b981' };
    case 'hotel':
      return { height: 162, roofHex: '#312e81', facadeHex: '#475569', accentHex: '#fbbf24' };
    case 'club':
      return { height: 84, roofHex: '#581c87', facadeHex: '#1f1635', accentHex: '#ec4899' };
    case 'gym':
      return { height: 88, roofHex: '#1e293b', facadeHex: '#334155', accentHex: '#f97316' };
    case 'school':
      return { height: 92, roofHex: '#9a3412', facadeHex: '#d6d3d1', accentHex: '#eab308' };
    case 'inpost':
      return { height: 76, roofHex: '#334155', facadeHex: '#475569', accentHex: '#facc15' };
    case 'mord':
      return { height: 86, roofHex: '#1e293b', facadeHex: '#334155', accentHex: '#f59e0b' };
    case 'railway_station':
      return { height: 90, roofHex: '#7c2d12', facadeHex: '#d6d3d1', accentHex: '#38bdf8' };
    case 'workshop':
      return { height: 72, roofHex: '#3f3f46', facadeHex: '#52525b', accentHex: '#f97316' };
    case 'moto_center':
      return { height: 76, roofHex: '#0f172a', facadeHex: '#1e293b', accentHex: '#f97316' };
    default:
      return { height: 82, roofHex: '#334155', facadeHex: '#64748b', accentHex: '#38bdf8' };
  }
}

const COCKPIT_BUILDINGS_3D: Building3DSpec[] = (() => {
  const list: Building3DSpec[] = [];
  const seenKeys = new Set<string>();

  const pushBuilding = (spec: Building3DSpec) => {
    const key = `${Math.round(spec.rect.x)}_${Math.round(spec.rect.y)}_${Math.round(spec.rect.w)}`;
    if (seenKeys.has(key)) return;
    seenKeys.add(key);
    list.push(spec);
  };

  for (const res of CITY_RESIDENTIAL_BUILDINGS) {
    const height =
      res.kind === 'apartment_tower'
        ? 172
        : res.kind === 'prl_block' || res.kind === 'modern_block'
          ? 116
          : res.kind === 'dirty_block' || res.kind === 'loft' || res.kind === 'townhouse'
            ? 88
            : res.kind === 'palace' || res.kind === 'villa'
              ? 68
              : 54;
    pushBuilding({
      id: res.id,
      rect: res.rect,
      height,
      roofHex: res.roofHex,
      facadeHex: res.facadeHex,
      facadeSideHex: shadeHex(res.facadeHex, 0.78),
      accentHex: res.accentHex,
      label: res.shortName,
      hasWindows: true,
    });
  }

  for (const eb of ENTERABLE_BUILDINGS) {
    const col = getEnterableColors(eb.theme);
    pushBuilding({
      id: eb.id,
      rect: eb.rect,
      height: col.height,
      roofHex: col.roofHex,
      facadeHex: col.facadeHex,
      facadeSideHex: shadeHex(col.facadeHex, 0.8),
      accentHex: col.accentHex,
      label: eb.name,
      hasWindows: true,
    });
  }

  for (const dl of LIVE_DEALERSHIPS) {
    pushBuilding({
      id: dl.id,
      rect: dl.rect,
      height: 82,
      roofHex: dl.roofHex,
      facadeHex: dl.facadeHex,
      facadeSideHex: shadeHex(dl.facadeHex, 0.8),
      accentHex: dl.accentHex,
      label: dl.title,
      hasWindows: true,
    });
  }

  for (const mb of WORLD_MOCKUP_BUILDINGS) {
    const height =
      mb.kind === 'tower'
        ? 185
        : mb.kind === 'port_crane'
          ? 145
          : mb.kind === 'factory' || mb.kind === 'warehouse'
            ? 84
            : mb.kind === 'tenement'
              ? 98
              : 58;
    pushBuilding({
      id: mb.id,
      rect: mb.rect,
      height,
      roofHex: mb.roofHex,
      facadeHex: mb.facadeHex,
      facadeSideHex: shadeHex(mb.facadeHex, 0.78),
      accentHex: mb.accentHex,
      label: mb.label,
      hasWindows: mb.kind !== 'port_crane' && mb.kind !== 'warehouse',
    });
  }

  for (const bp of BUSINESS_PLOTS_CATALOG) {
    pushBuilding({
      id: `plot_${bp.id}`,
      rect: {
        x: bp.rect.x + 28,
        y: bp.rect.y + 32,
        w: Math.round(bp.rect.w * 0.58),
        h: bp.rect.h - 64,
      },
      height: 76,
      roofHex: bp.roofHex,
      facadeHex: '#475569',
      facadeSideHex: '#334155',
      accentHex: '#f59e0b',
      label: bp.name,
      hasWindows: true,
    });
  }

  const extraLandmarks: Array<{
    id: string;
    rect: Rect;
    height: number;
    roof: string;
    facade: string;
    accent: string;
    label: string;
  }> = [
    { id: 'parents_home', rect: PARENTS_HOME_WORLD_LAYOUT.bounds, height: 64, roof: PARENTS_HOME_WORLD_LAYOUT.roofHex, facade: PARENTS_HOME_WORLD_LAYOUT.facadeHex, accent: PARENTS_HOME_WORLD_LAYOUT.accentHex, label: PARENTS_HOME_WORLD_LAYOUT.shortName },
    { id: 'gas_main', rect: GAS_STATION_RECT, height: 54, roof: '#b91c1c', facade: '#f1f5f9', accent: '#ef4444', label: 'ORLEN 24h' },
    { id: 'gas_south', rect: GAS_STATION_SOUTH_RECT, height: 54, roof: '#15803d', facade: '#f1f5f9', accent: '#22c55e', label: 'BP / Stacja' },
    { id: 'gas_vil', rect: GAS_STATION_VILLAGE_RECT, height: 50, roof: '#b91c1c', facade: '#e2e8f0', accent: '#ef4444', label: 'Stacja Paliw' },
    { id: 'gas_east', rect: GAS_STATION_EAST_CITY_RECT, height: 54, roof: '#b91c1c', facade: '#f1f5f9', accent: '#ef4444', label: 'ORLEN Bursztyn' },
    { id: 'gas_coast', rect: GAS_STATION_COAST_RECT, height: 50, roof: '#0369a1', facade: '#e2e8f0', accent: '#38bdf8', label: 'Stacja Bałtyk' },
    { id: 'gas_mtn', rect: GAS_STATION_MOUNTAIN_RECT, height: 50, roof: '#b91c1c', facade: '#e2e8f0', accent: '#ef4444', label: 'Stacja Górska' },
    { id: 'mop_w', rect: HIGHWAY_MOP_RECT, height: 48, roof: '#1d4ed8', facade: '#cbd5e1', accent: '#38bdf8', label: 'MOP Zachód' },
    { id: 'mop_e', rect: HIGHWAY_MOP_EAST_RECT, height: 48, roof: '#1d4ed8', facade: '#cbd5e1', accent: '#38bdf8', label: 'MOP Wschód' },
    { id: 'nightclub', rect: NIGHTCLUB_BUILDING_RECT, height: 84, roof: '#581c87', facade: '#1e1b4b', accent: '#ec4899', label: 'Klub Nocny' },
    { id: 'lux_hotel', rect: LUXURY_HOTEL_BUILDING_RECT, height: 165, roof: '#312e81', facade: '#475569', accent: '#facc15', label: 'Hotel Royal' },
    { id: 'casino', rect: CASINO_ROYAL_RECT, height: 132, roof: '#4c1d95', facade: '#1e1b4b', accent: '#fbbf24', label: 'Kasyno Royal' },
    { id: 'dziupla', rect: CHOP_SHOP_DOCK_RECT, height: 74, roof: '#27272a', facade: '#3f3f46', accent: '#f59e0b', label: 'Dziupla Port' },
    { id: 'mord_bld', rect: MORD_BUILDING_RECT, height: 86, roof: '#1e293b', facade: '#475569', accent: '#f59e0b', label: 'WORD / MORD' },
    { id: 'race_track_office', rect: RACE_TRACK_OFFICE_RECT, height: 68, roof: '#1e293b', facade: '#334155', accent: '#f59e0b', label: 'Biuro Toru' },
    { id: 'race_track_garage', rect: RACE_TRACK_GARAGE_RECT, height: 62, roof: '#0f172a', facade: '#1e293b', accent: '#38bdf8', label: 'Boksy Torowe' },
  ];
  for (const lm of extraLandmarks) {
    pushBuilding({
      id: lm.id,
      rect: lm.rect,
      height: lm.height,
      roofHex: lm.roof,
      facadeHex: lm.facade,
      facadeSideHex: shadeHex(lm.facade, 0.8),
      accentHex: lm.accent,
      label: lm.label,
      hasWindows: true,
    });
  }

  return list;
})();

const SPATIAL_BUCKET = 900;

function makePointGrid<T extends { x: number; y: number }>(items: T[]) {
  const map = new Map<string, T[]>();
  for (const item of items) {
    const gx = Math.floor(item.x / SPATIAL_BUCKET);
    const gy = Math.floor(item.y / SPATIAL_BUCKET);
    const k = `${gx},${gy}`;
    let arr = map.get(k);
    if (!arr) {
      arr = [];
      map.set(k, arr);
    }
    arr.push(item);
  }
  return (x: number, y: number, radius: number): T[] => {
    const minGx = Math.floor((x - radius) / SPATIAL_BUCKET);
    const maxGx = Math.floor((x + radius) / SPATIAL_BUCKET);
    const minGy = Math.floor((y - radius) / SPATIAL_BUCKET);
    const maxGy = Math.floor((y + radius) / SPATIAL_BUCKET);
    const out: T[] = [];
    for (let gx = minGx; gx <= maxGx; gx++) {
      for (let gy = minGy; gy <= maxGy; gy++) {
        const arr = map.get(`${gx},${gy}`);
        if (arr) out.push(...arr);
      }
    }
    return out;
  };
}

function makeRectGrid<T extends { rect: Rect }>(items: T[]) {
  const map = new Map<string, T[]>();
  for (const item of items) {
    const r = item.rect;
    const minGx = Math.floor(r.x / SPATIAL_BUCKET);
    const maxGx = Math.floor((r.x + r.w) / SPATIAL_BUCKET);
    const minGy = Math.floor(r.y / SPATIAL_BUCKET);
    const maxGy = Math.floor((r.y + r.h) / SPATIAL_BUCKET);
    for (let gx = minGx; gx <= maxGx; gx++) {
      for (let gy = minGy; gy <= maxGy; gy++) {
        const k = `${gx},${gy}`;
        let arr = map.get(k);
        if (!arr) {
          arr = [];
          map.set(k, arr);
        }
        arr.push(item);
      }
    }
  }
  return (x: number, y: number, radius: number): T[] => {
    const minGx = Math.floor((x - radius) / SPATIAL_BUCKET);
    const maxGx = Math.floor((x + radius) / SPATIAL_BUCKET);
    const minGy = Math.floor((y - radius) / SPATIAL_BUCKET);
    const maxGy = Math.floor((y + radius) / SPATIAL_BUCKET);
    const seen = new Set<T>();
    const out: T[] = [];
    for (let gx = minGx; gx <= maxGx; gx++) {
      for (let gy = minGy; gy <= maxGy; gy++) {
        const arr = map.get(`${gx},${gy}`);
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
  };
}

const queryBuildings3D = makeRectGrid(COCKPIT_BUILDINGS_3D);
const queryTrees3D = makePointGrid(TREES);
const queryStreetlamps3D = makePointGrid(STREETLAMPS);
const querySpeedSigns3D = makePointGrid(ROAD_SPEED_SIGNS);
const querySpeedCameras3D = makePointGrid(WORLD_SPEED_CAMERAS);

const NEAR_Z = 10;
const MAX_VIEW_DIST = 1520;
const EYE_HEIGHT = 13.2;

function clipPolygonNearZ(pts: CamPt[], nearZ = NEAR_Z): CamPt[] {
  if (pts.length === 0) return [];
  const out: CamPt[] = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    const aIn = a.fwd >= nearZ;
    const bIn = b.fwd >= nearZ;
    if (aIn && bIn) {
      out.push(b);
    } else if (aIn && !bIn) {
      const t = (nearZ - a.fwd) / (b.fwd - a.fwd);
      out.push({ lat: a.lat + (b.lat - a.lat) * t, fwd: nearZ });
    } else if (!aIn && bIn) {
      const t = (nearZ - a.fwd) / (b.fwd - a.fwd);
      out.push({ lat: a.lat + (b.lat - a.lat) * t, fwd: nearZ });
      out.push(b);
    }
  }
  return out;
}

function clipSegmentNearZ(a: CamPt, b: CamPt, nearZ = NEAR_Z): [CamPt, CamPt] | null {
  const aIn = a.fwd >= nearZ;
  const bIn = b.fwd >= nearZ;
  if (!aIn && !bIn) return null;
  if (aIn && bIn) return [a, b];
  const t = (nearZ - a.fwd) / (b.fwd - a.fwd);
  const inter: CamPt = { lat: a.lat + (b.lat - a.lat) * t, fwd: nearZ };
  return aIn ? [a, inter] : [inter, b];
}

export function renderLiveWorldCockpit3D(
  args: RenderLiveWorldArgs,
  camState: Cockpit3DCameraState
): void {
  const {
    ctx,
    cw,
    chH,
    dpr,
    nowSec,
    lighting,
    weather,
    parkedCars,
    trafficCars,
    policePatrol,
    uber,
    pedestrians = [],
    crosswalkPushButtons = {},
    cyclists = [],
    cityBuses = [],
    parkedBikes = [],
    activeDriveWaypoints = [],
    activeDestination,
    uberDriverRide,
    liveTrains = [],
    carMeetPhase = 'daytime',
    streetRaceVisual = null,
    raceTrackVisual = null,
    accidentSceneVisual = null,
  } = args;

  const angle = camState.angle;
  const fx = Math.cos(angle);
  const fy = Math.sin(angle);
  const rx = -fy;
  const ry = fx;

  const viewMode = camState.cameraViewMode ?? 'cockpit';
  const zoomMult = Math.max(0.75, Math.min(1.45, camState.cameraZoom ?? 1));
  const hOff = Math.max(-3.0, Math.min(4.5, camState.cameraHeightOffset ?? 0));
  const dOff = Math.max(-5.0, Math.min(6.0, camState.cameraDistOffset ?? 0));
  const pitchDeg = Math.max(-8.0, Math.min(10.0, camState.cameraPitchDeg ?? 0));

  // Position camera strictly within anti-clipping bounds per view mode (KOKPIT / MASKA / ZEWNĘTRZNY)
  let headFwdOffset: number;
  let headLatOffset: number;
  let eyeHeight: number;
  if (viewMode === 'exterior') {
    const isTruck = Boolean(camState.playerCarIsTruck);
    if (camState.isMoto) {
      const isQuad = camState.motoCategory === 'quad';
      headFwdOffset = Math.max(
        isQuad ? -90 : -84,
        Math.min(isQuad ? -40 : -36, (isQuad ? -52 : -47) - dOff * 3.2)
      );
      headLatOffset = 0;
      eyeHeight = Math.max(15, Math.min(34, (isQuad ? 22.5 : 21) + hOff * 1.4));
    } else {
      const minChaseBack = isTruck ? -74 : -58;
      headFwdOffset = Math.max(-118, Math.min(minChaseBack, -74 - dOff * 4.5));
      headLatOffset = 0;
      eyeHeight = Math.max(20, Math.min(42, 28 + hOff * 1.8));
    }
  } else if (viewMode === 'hood') {
    headFwdOffset = camState.isMoto
      ? Math.max(8, Math.min(18, 12.5 - dOff * 0.45))
      : Math.max(14, Math.min(25, 18.5 - dOff * 0.55));
    headLatOffset = 0;
    eyeHeight = camState.isMoto
      ? Math.max(11.5, Math.min(20, 14.8 + hOff))
      : Math.max(12.2, Math.min(22, 15.8 + hOff));
  } else {
    headFwdOffset = camState.isMoto
      ? Math.max(2, Math.min(10, 5.5 - dOff * 0.5))
      : camState.isPassengerInterior &&
          (camState.passengerSeatId === 'rear_left' ||
            camState.passengerSeatId === 'rear_center' ||
            camState.passengerSeatId === 'rear_right')
        ? Math.max(-2, Math.min(10, 3.2 - dOff * 0.6))
        : Math.max(4.5, Math.min(17.5, 10.5 - dOff * 0.75));
    headLatOffset = camState.isMoto
      ? 0
      : camState.isPassengerInterior
        ? camState.passengerSeatId === 'front_right' || camState.passengerSeatId === 'rear_right'
          ? 2.6
          : camState.passengerSeatId === 'rear_center'
            ? 0
            : -2.6
        : -2.6;
    eyeHeight = Math.max(9.8, Math.min(19.5, EYE_HEIGHT + hOff));
  }

  const camX = camState.x + fx * headFwdOffset + rx * headLatOffset;
  const camY = camState.y + fy * headFwdOffset + ry * headLatOffset;

  const absSpeed = Math.abs(camState.speedKmh);
  const speedNorm = Math.min(1, absSpeed / 160);
  // Calibrated focal length for both portrait phones (Galaxy A27) and desktop viewports, scaled by ZOOM
  const isPortrait = cw < chH;
  const baseFocal = isPortrait
    ? Math.max(cw * 0.52, Math.min(cw * 0.62, chH * 0.38))
    : Math.max(cw * 0.47, Math.min(cw * 0.54, chH * 0.58));
  const focal = baseFocal * (1 + speedNorm * 0.02) * zoomMult;
  const baseHorizonRatio =
    viewMode === 'exterior'
      ? isPortrait ? 0.35 : 0.32
      : viewMode === 'hood'
        ? isPortrait ? 0.38 : 0.355
        : isPortrait ? 0.37 : 0.345;
  const userPitchPx = pitchDeg * (chH * 0.011);
  const pitchShift =
    (camState.braking ? 4.2 : camState.gasPressed ? -2.2 : 0) +
    Math.sin(nowSec * (6 + speedNorm * 8)) * (absSpeed > 4 ? 0.25 * speedNorm : 0) +
    userPitchPx;
  const horizonY = Math.max(
    Math.max(46, chH * 0.15),
    Math.min(chH * 0.6, chH * baseHorizonRatio + pitchShift)
  );
  const rollRad =
    -camState.steerInput *
    Math.min(1, absSpeed / 70) *
    (viewMode === 'exterior' ? 0.01 : 0.015);

  const toCam = (wx: number, wy: number): CamPt => {
    const dx = wx - camX;
    const dy = wy - camY;
    return {
      lat: dx * rx + dy * ry,
      fwd: dx * fx + dy * fy,
    };
  };

  const proj = (lat: number, h: number, fwd: number): ScreenPt => ({
    x: cw / 2 + (lat / fwd) * focal,
    y: horizonY + ((eyeHeight - h) / fwd) * focal,
  });

  const drawGroundRect = (rect: Rect, fill: string, stroke?: string, lineWidth = 1) => {
    const c0 = toCam(rect.x, rect.y);
    const c1 = toCam(rect.x + rect.w, rect.y);
    const c2 = toCam(rect.x + rect.w, rect.y + rect.h);
    const c3 = toCam(rect.x, rect.y + rect.h);
    if (c0.fwd < NEAR_Z && c1.fwd < NEAR_Z && c2.fwd < NEAR_Z && c3.fwd < NEAR_Z) return;
    const clipped = clipPolygonNearZ([c0, c1, c2, c3]);
    if (clipped.length < 3) return;
    ctx.beginPath();
    for (let i = 0; i < clipped.length; i++) {
      const p = proj(clipped[i].lat, 0, clipped[i].fwd);
      if (i === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    }
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = lineWidth;
      ctx.stroke();
    }
  };

  const drawGroundLine = (
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    color: string,
    widthPx: number
  ) => {
    const seg = clipSegmentNearZ(toCam(x1, y1), toCam(x2, y2));
    if (!seg) return;
    const p0 = proj(seg[0].lat, 0.15, seg[0].fwd);
    const p1 = proj(seg[1].lat, 0.15, seg[1].fwd);
    ctx.strokeStyle = color;
    ctx.lineWidth = widthPx;
    ctx.beginPath();
    ctx.moveTo(p0.x, p0.y);
    ctx.lineTo(p1.x, p1.y);
    ctx.stroke();
  };

  const seasonPalette = weather?.palette;
  const isRainOrFog =
    Boolean(weather) &&
    ((weather?.rainIntensity ?? 0) > 0.15 ||
      (weather?.fogDensity ?? 0) > 0.25 ||
      (weather?.snowIntensity ?? 0) > 0.15);

  const inTunnel =
    camState.inTunnel ||
    isPointInCityTunnel(camX, camY) ||
    (camX >= MTN_TUNNEL_WEST_RECT.x &&
      camX <= MTN_TUNNEL_WEST_RECT.x + MTN_TUNNEL_WEST_RECT.w &&
      camY >= MTN_TUNNEL_WEST_RECT.y &&
      camY <= MTN_TUNNEL_WEST_RECT.y + MTN_TUNNEL_WEST_RECT.h) ||
    (camX >= MTN_TUNNEL_EAST_RECT.x &&
      camX <= MTN_TUNNEL_EAST_RECT.x + MTN_TUNNEL_EAST_RECT.w &&
      camY >= MTN_TUNNEL_EAST_RECT.y &&
      camY <= MTN_TUNNEL_EAST_RECT.y + MTN_TUNNEL_EAST_RECT.h);

  ctx.save();
  ctx.scale(dpr, dpr);

  // Subtle camera roll pivot around horizon center
  ctx.save();
  if (Math.abs(rollRad) > 0.0004) {
    ctx.translate(cw / 2, horizonY);
    ctx.rotate(rollRad);
    ctx.translate(-cw / 2, -horizonY);
  }

  // 1. SKY DOME & HORIZON
  const skyGrad = ctx.createLinearGradient(0, 0, 0, horizonY + 18);
  if (inTunnel) {
    skyGrad.addColorStop(0, '#090d16');
    skyGrad.addColorStop(1, '#1e293b');
  } else if (lighting.phase === 'night') {
    skyGrad.addColorStop(0, '#020617');
    skyGrad.addColorStop(0.6, '#0b132b');
    skyGrad.addColorStop(1, '#1e293b');
  } else if (lighting.phase === 'dusk' || lighting.phase === 'dawn') {
    skyGrad.addColorStop(0, '#1e1b4b');
    skyGrad.addColorStop(0.55, '#7c2d12');
    skyGrad.addColorStop(1, '#f97316');
  } else if (isRainOrFog) {
    skyGrad.addColorStop(0, '#334155');
    skyGrad.addColorStop(0.7, '#64748b');
    skyGrad.addColorStop(1, '#94a3b8');
  } else {
    skyGrad.addColorStop(0, '#1d4ed8');
    skyGrad.addColorStop(0.6, '#60a5fa');
    skyGrad.addColorStop(1, '#bae6fd');
  }
  ctx.fillStyle = skyGrad;
  ctx.fillRect(-40, -40, cw + 80, horizonY + 60);

  // Night stars & sun/moon orb
  if (!inTunnel) {
    if (lighting.phase === 'night') {
      ctx.fillStyle = 'rgba(248, 250, 252, 0.72)';
      for (let i = 0; i < 42; i++) {
        const starAngle = (i * 0.41) % (Math.PI * 2);
        const relA = Math.atan2(Math.sin(starAngle - angle), Math.cos(starAngle - angle));
        if (Math.abs(relA) > 1.05) continue;
        const sx = cw / 2 + Math.tan(relA) * focal;
        const sy = ((i * 67) % Math.max(40, Math.round(horizonY * 0.78))) + 12;
        ctx.fillRect(sx, sy, i % 3 === 0 ? 2 : 1.3, i % 3 === 0 ? 2 : 1.3);
      }
      // Moon
      const moonRel = Math.atan2(Math.sin(-1.1 - angle), Math.cos(-1.1 - angle));
      if (Math.abs(moonRel) < 0.9) {
        const mx = cw / 2 + Math.tan(moonRel) * focal;
        ctx.fillStyle = '#fef9c3';
        ctx.beginPath();
        ctx.arc(mx, horizonY * 0.28, 16, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (!isRainOrFog) {
      const sunAngle = lighting.phase === 'dawn' ? -0.4 : lighting.phase === 'dusk' ? Math.PI + 0.35 : -0.9;
      const sunRel = Math.atan2(Math.sin(sunAngle - angle), Math.cos(sunAngle - angle));
      if (Math.abs(sunRel) < 1.05) {
        const sx = cw / 2 + Math.tan(sunRel) * focal;
        const sy = lighting.phase === 'day' ? horizonY * 0.24 : horizonY * 0.72;
        const glow = ctx.createRadialGradient(sx, sy, 4, sx, sy, 68);
        glow.addColorStop(0, 'rgba(254, 249, 195, 0.98)');
        glow.addColorStop(0.3, 'rgba(253, 224, 71, 0.42)');
        glow.addColorStop(1, 'rgba(253, 224, 71, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(sx, sy, 68, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Distant horizon mountain ridge parallax (scales stronger when closer to southern mountain massifs!)
    const nearMassif = WORLD_MOUNTAIN_MASSIFS.some(
      (m) => Math.hypot(m.rect.x + m.rect.w / 2 - camX, m.rect.y + m.rect.h / 2 - camY) < 9500
    );
    const mtnFactor = nearMassif || camY > 34000 ? 1.55 : 0.72;
    ctx.fillStyle =
      lighting.phase === 'night'
        ? '#0f172a'
        : isRainOrFog
          ? '#475569'
          : lighting.phase === 'dusk' || lighting.phase === 'dawn'
            ? '#3b263c'
            : '#3f5a6e';
    ctx.beginPath();
    ctx.moveTo(-40, horizonY + 4);
    const stepPx = 28;
    for (let sx = -40; sx <= cw + 60; sx += stepPx) {
      const rayA = angle + Math.atan2(sx - cw / 2, focal);
      const ridge =
        (Math.sin(rayA * 5.0) * 14 +
          Math.cos(rayA * 11.0 + 1.1) * 9 +
          Math.sin(rayA * 23.0) * 4 +
          22) *
        mtnFactor;
      ctx.lineTo(sx, horizonY - Math.max(4, ridge));
    }
    ctx.lineTo(cw + 60, horizonY + 4);
    ctx.closePath();
    ctx.fill();
  }

  // 2. GROUND BASE PLANE
  const groundTopHex =
    inTunnel
      ? '#1f2937'
      : lighting.phase === 'night'
        ? '#142617'
        : seasonPalette?.countryGrassHex ?? '#3d6936';
  const groundNearHex =
    inTunnel
      ? '#111827'
      : lighting.phase === 'night'
        ? '#0b160d'
        : seasonPalette?.cityGrassHex ?? '#4a7a42';

  const groundGrad = ctx.createLinearGradient(0, horizonY, 0, chH + 40);
  groundGrad.addColorStop(0, groundTopHex);
  groundGrad.addColorStop(1, groundNearHex);
  ctx.fillStyle = groundGrad;
  ctx.fillRect(-40, horizonY, cw + 80, chH - horizonY + 80);

  // Baltic Sea & Beach on northern coast
  if (camY < 8500) {
    drawGroundRect(
      { x: MAIN_REGION_X_MIN, y: SEA_BEACH_Y_TOP, w: MAIN_REGION_X_MAX - MAIN_REGION_X_MIN, h: SEA_BEACH_Y_BOTTOM - SEA_BEACH_Y_TOP },
      lighting.phase === 'night' ? '#474337' : '#d6c192'
    );
    drawGroundRect(
      { x: MAIN_REGION_X_MIN, y: SEA_WATER_Y_TOP, w: MAIN_REGION_X_MAX - MAIN_REGION_X_MIN, h: SEA_WATER_Y_BOTTOM - SEA_WATER_Y_TOP },
      lighting.phase === 'night' ? '#082f49' : '#0284c7'
    );
  }

  // Regional Rivers
  for (const rv of WORLD_RIVERS) {
    if (Math.abs(rv.rect.y + rv.rect.h / 2 - camY) > MAX_VIEW_DIST + rv.rect.h) continue;
    drawGroundRect(rv.rect, lighting.phase === 'night' ? '#0c2a44' : '#0ea5e9');
  }

  // City parks green lawns
  if (Math.hypot(camX - (CITY_PARK_RECT.x + 200), camY - (CITY_PARK_RECT.y + 130)) < MAX_VIEW_DIST + 300) {
    drawGroundRect(CITY_PARK_RECT, '#2f6d34');
  }
  if (Math.hypot(camX - (EAST_CITY_PARK_RECT.x + 200), camY - (EAST_CITY_PARK_RECT.y + 130)) < MAX_VIEW_DIST + 300) {
    drawGroundRect(EAST_CITY_PARK_RECT, '#2f6d34');
  }

  // 3. DIRT TRACKS & ASPHALT ROADS (Queried in O(1) via CITY_ROAD_GRID)
  for (const dr of DIRT_TRACK_RECTS) {
    const cx = dr.x + dr.w / 2;
    const cy = dr.y + dr.h / 2;
    if (Math.abs(cx - camX) > dr.w / 2 + MAX_VIEW_DIST) continue;
    if (Math.abs(cy - camY) > dr.h / 2 + MAX_VIEW_DIST) continue;
    drawGroundRect(dr, lighting.phase === 'night' ? '#3d3022' : '#856544');
  }

  const nearbyRoads = CITY_ROAD_GRID.query(camX, camY, MAX_VIEW_DIST);
  const asphaltColor = lighting.phase === 'night' ? '#1c2330' : '#2f3745';
  const sidewalkColor = lighting.phase === 'night' ? '#475569' : '#cbd5e1';
  const curbBorderColor = lighting.phase === 'night' ? '#64748b' : '#e2e8f0';

  // Sidewalks & road curbs along city avenues and all nearby roads (drawn before asphalt so intersections stay clean)
  if (camX >= MC_DX - 400 && camX <= MC_DX + 6400 && camY >= MC_DY - 400 && camY <= MC_DY + 2900) {
    drawGroundRect({ x: MC_DX + 8, y: STREET_Y_TOP - 42, w: 6200, h: 42 }, sidewalkColor, curbBorderColor, 1);
    drawGroundRect({ x: MC_DX + 8, y: STREET_Y_BOTTOM, w: 6200, h: 42 }, sidewalkColor, curbBorderColor, 1);
    drawGroundRect({ x: MC_DX + 8, y: SOUTH_BLVD_Y_TOP - 36, w: 6200, h: 36 }, sidewalkColor, curbBorderColor, 1);
    drawGroundRect({ x: MC_DX + 8, y: SOUTH_BLVD_Y_BOTTOM, w: 6200, h: 36 }, sidewalkColor, curbBorderColor, 1);
    drawGroundRect({ x: MC_DX + 8, y: FAR_SOUTH_Y_TOP - 34, w: 6200, h: 34 }, sidewalkColor, curbBorderColor, 1);
    drawGroundRect({ x: MC_DX + 8, y: FAR_SOUTH_Y_BOTTOM, w: 6200, h: 34 }, sidewalkColor, curbBorderColor, 1);
    drawGroundRect({ x: MC_DX + 3670, y: MC_DY + 2564, w: 580, h: 74 }, sidewalkColor, curbBorderColor, 1);
  }

  for (const rd of nearbyRoads) {
    const isCityOrVillageStreet = rd.w < 5400 && rd.h < 5400;
    const curbPad = isCityOrVillageStreet ? 22 : 8;
    drawGroundRect(
      { x: rd.x - curbPad, y: rd.y - curbPad, w: rd.w + curbPad * 2, h: rd.h + curbPad * 2 },
      isCityOrVillageStreet ? sidewalkColor : lighting.phase === 'night' ? '#334155' : '#64748b',
      isCityOrVillageStreet ? curbBorderColor : undefined,
      isCityOrVillageStreet ? 1 : 0
    );
  }

  for (const rd of nearbyRoads) {
    drawGroundRect(rd, asphaltColor, '#94a3b8', 1.6);
  }

  for (const lb of WORLD_ROADSIDE_LAYBYS) {
    if (Math.hypot(lb.x - camX, lb.y - camY) < MAX_VIEW_DIST + 200) {
      drawGroundRect(lb, '#3b4454', '#94a3b8', 1);
    }
  }
  for (const pb of WORLD_PARKING_BAYS) {
    if (Math.hypot(pb.x - camX, pb.y - camY) < MAX_VIEW_DIST + 250) {
      drawGroundRect(pb, '#333d4b', '#64748b', 1);
    }
  }
  for (let i = 0; i < FOREST_REST_AREAS.length; i++) {
    const fra = FOREST_REST_AREAS[i];
    const cx = fra.bayRect.x + fra.bayRect.w * 0.5;
    const cy = fra.bayRect.y + fra.bayRect.h * 0.5;
    if (Math.hypot(cx - camX, cy - camY) < MAX_VIEW_DIST + 420) {
      if (fra.trailRect) {
        drawGroundRect(fra.trailRect, '#8b6f4e', '#6f5638', 0.8);
      }
      drawGroundRect(fra.accessRect, '#2a3342', '#94a3b8', 1.1);
      drawGroundRect(
        fra.bayRect,
        '#283242',
        fra.kind === 'zajazd_lesny' ? 'rgba(251, 191, 36, 0.72)' : 'rgba(74, 222, 128, 0.65)',
        1.6
      );
    }
  }
  for (const br of WORLD_BRIDGES) {
    if (Math.hypot(br.rect.x - camX, br.rect.y - camY) < MAX_VIEW_DIST + 300) {
      drawGroundRect(br.rect, '#374151', '#cbd5e1', 2);
    }
  }

  // Huge Suburban Car Meet Parking Lot (S8 East)
  if (
    Math.hypot(
      camX - (CAR_MEET_PARKING_RECT.x + CAR_MEET_PARKING_RECT.w / 2),
      camY - (CAR_MEET_PARKING_RECT.y + CAR_MEET_PARKING_RECT.h / 2)
    ) <
    MAX_VIEW_DIST + 900
  ) {
    const isMeet = carMeetPhase !== 'daytime';
    const isPeak = carMeetPhase === 'weekend_peak';
    drawGroundRect(CAR_MEET_ACCESS_ROAD_RECT, '#2a3342', '#94a3b8', 1.4);
    drawGroundRect(
      CAR_MEET_PARKING_RECT,
      isMeet ? '#1b2434' : '#2d3748',
      isPeak ? '#f59e0b' : isMeet ? '#38bdf8' : '#64748b',
      2.4
    );
    for (const bay of CAR_MEET_BAY_SPECS) {
      const r: Rect = {
        x: bay.x - bay.w / 2 - 4,
        y: bay.y - bay.h / 2 - 3,
        w: bay.w + 8,
        h: bay.h + 6,
      };
      if (Math.hypot(bay.x - camX, bay.y - camY) < MAX_VIEW_DIST) {
        drawGroundRect(
          r,
          isMeet ? '#202b3d' : '#313d4f',
          bay.isVipCenterRow && isMeet ? 'rgba(251, 191, 36, 0.72)' : 'rgba(226, 232, 240, 0.45)',
          1.2
        );
      }
    }
  }

  // Off-City Race Track („Bursztyn Ring”) 3D circuit, gravel traps, kerbs & paddock
  if (isPointInRaceTrackZone(camX, camY, MAX_VIEW_DIST + 200)) {
    drawGroundRect(RACE_TRACK_ACCESS_ROAD_RECT, asphaltColor, '#94a3b8', 1.4);
    drawGroundRect(RACE_TRACK_PADDOCK_RECT, '#293242', '#f59e0b', 2);
    drawGroundRect(RACE_TRACK_PIT_APRON_RECT, '#2e3748', '#94a3b8', 1.2);

    const drawQuadPts = (
      ax: number,
      ay: number,
      bx: number,
      by: number,
      cx: number,
      cy: number,
      dx: number,
      dy: number,
      fill: string,
      stroke?: string
    ) => {
      const c0 = toCam(ax, ay);
      const c1 = toCam(bx, by);
      const c2 = toCam(cx, cy);
      const c3 = toCam(dx, dy);
      if (c0.fwd < NEAR_Z && c1.fwd < NEAR_Z && c2.fwd < NEAR_Z && c3.fwd < NEAR_Z) return;
      const clipped = clipPolygonNearZ([c0, c1, c2, c3]);
      if (clipped.length < 3) return;
      ctx.beginPath();
      for (let k = 0; k < clipped.length; k++) {
        const p = proj(clipped[k].lat, 0, clipped[k].fwd);
        if (k === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      }
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
      if (stroke) {
        ctx.strokeStyle = stroke;
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }
    };

    const nSamples = RACE_TRACK_SAMPLES.length;
    const visibleSegs: Array<{
      i: number;
      p0: (typeof RACE_TRACK_SAMPLES)[number];
      p1: (typeof RACE_TRACK_SAMPLES)[number];
      n0x: number;
      n0y: number;
      n1x: number;
      n1y: number;
    }> = [];
    for (let i = 0; i < nSamples; i++) {
      const p0 = RACE_TRACK_SAMPLES[i];
      const p1 = RACE_TRACK_SAMPLES[(i + 1) % nSamples];
      const d0 = Math.hypot(p0.x - camX, p0.y - camY);
      const d1 = Math.hypot(p1.x - camX, p1.y - camY);
      if (d0 > MAX_VIEW_DIST + 260 && d1 > MAX_VIEW_DIST + 260) continue;
      visibleSegs.push({
        i,
        p0,
        p1,
        n0x: -Math.sin(p0.angle),
        n0y: Math.cos(p0.angle),
        n1x: -Math.sin(p1.angle),
        n1y: Math.cos(p1.angle),
      });
    }

    const drawSegStrip = (
      seg: (typeof visibleSegs)[number],
      halfW: number,
      fill: string
    ) => {
      const { p0, p1, n0x, n0y, n1x, n1y } = seg;
      drawQuadPts(
        p0.x + n0x * halfW,
        p0.y + n0y * halfW,
        p0.x - n0x * halfW,
        p0.y - n0y * halfW,
        p1.x - n1x * halfW,
        p1.y - n1y * halfW,
        p1.x + n1x * halfW,
        p1.y + n1y * halfW,
        fill
      );
    };

    const gravelColor = lighting.phase === 'night' ? '#4b463d' : '#a89f91';
    const trackAsphaltColor = lighting.phase === 'night' ? '#181e29' : '#242c38';
    const edgeColor = lighting.phase === 'night' ? 'rgba(226,232,240,0.5)' : 'rgba(248,250,252,0.75)';

    for (const seg of visibleSegs) {
      drawSegStrip(seg, RACE_TRACK_GRAVEL_HALF_W, gravelColor);
    }
    for (const seg of visibleSegs) {
      drawSegStrip(seg, RACE_TRACK_KERB_HALF_W, seg.i % 2 === 0 ? '#dc2626' : '#f8fafc');
    }
    for (const seg of visibleSegs) {
      drawSegStrip(seg, RACE_TRACK_ASPHALT_HALF_W, trackAsphaltColor);
    }
    for (const seg of visibleSegs) {
      const { i, p0, p1, n0x, n0y, n1x, n1y } = seg;
      const edgeW = RACE_TRACK_ASPHALT_HALF_W - 2;
      drawGroundLine(
        p0.x + n0x * edgeW,
        p0.y + n0y * edgeW,
        p1.x + n1x * edgeW,
        p1.y + n1y * edgeW,
        edgeColor,
        2
      );
      drawGroundLine(
        p0.x - n0x * edgeW,
        p0.y - n0y * edgeW,
        p1.x - n1x * edgeW,
        p1.y - n1y * edgeW,
        edgeColor,
        2
      );
      if (i === 0) {
        drawSegStrip(seg, RACE_TRACK_ASPHALT_HALF_W - 4, '#f8fafc');
      }
    }
  }

  // MORD Parking, Entry Gate & Maneuvering Yard (Łuk + Koperta A/B + C/CE Stations)
  const nearMordYard =
    Math.hypot(camX - (MORD_YARD_RECT.x + 440), camY - (MORD_YARD_RECT.y + 440)) <
    MAX_VIEW_DIST + 900;
  if (nearMordYard) {
    const yardAsphalt = lighting.phase === 'night' ? '#242d3d' : '#3a4454';
    drawGroundRect(MORD_PARKING_RECT, yardAsphalt, '#94a3b8', 1.6);
    drawGroundRect(MORD_YARD_ENTRY_RECT, yardAsphalt, '#facc15', 1.5);
    drawGroundRect(MORD_YARD_RECT, yardAsphalt, '#facc15', 2.4);

    const g = MORD_LUK_GEOMETRY;
    drawGroundRect(g.waitingAreaRect, '#1e3a8a', '#facc15', 1.8);

    // Draw Łuk lane dark strip + continuous white outer/inner borders & yellow center dashes
    const hw = g.laneHalfWidth;
    const drawLukCurveLine = (offset: number, color: string, widthPx: number, dashed = false) => {
      if (!dashed) {
        drawGroundLine(
          g.straightStartX - offset,
          g.straightStartYMin,
          g.straightStartX - offset,
          g.straightStartYMax,
          color,
          widthPx
        );
        const segs = 16;
        for (let i = 0; i < segs; i++) {
          const t0 = Math.PI - (i / segs) * (Math.PI / 2);
          const t1 = Math.PI - ((i + 1) / segs) * (Math.PI / 2);
          const r = g.arcRadius + offset;
          drawGroundLine(
            g.arcCenterX + Math.cos(t0) * r,
            g.arcCenterY + Math.sin(t0) * r,
            g.arcCenterX + Math.cos(t1) * r,
            g.arcCenterY + Math.sin(t1) * r,
            color,
            widthPx
          );
        }
        drawGroundLine(
          g.straightEndXMin,
          g.straightEndY + offset,
          g.straightEndXMax,
          g.straightEndY + offset,
          color,
          widthPx
        );
      } else {
        for (let y = g.straightStartYMin; y < g.straightStartYMax; y += 26) {
          drawGroundLine(g.straightStartX, y, g.straightStartX, Math.min(g.straightStartYMax, y + 13), color, widthPx);
        }
        const segs = 16;
        for (let i = 0; i < segs; i += 2) {
          const t0 = Math.PI - (i / segs) * (Math.PI / 2);
          const t1 = Math.PI - ((i + 1) / segs) * (Math.PI / 2);
          drawGroundLine(
            g.arcCenterX + Math.cos(t0) * g.arcRadius,
            g.arcCenterY + Math.sin(t0) * g.arcRadius,
            g.arcCenterX + Math.cos(t1) * g.arcRadius,
            g.arcCenterY + Math.sin(t1) * g.arcRadius,
            color,
            widthPx
          );
        }
        for (let x = g.straightEndXMin; x < g.straightEndXMax; x += 26) {
          drawGroundLine(x, g.straightEndY, Math.min(g.straightEndXMax, x + 13), g.straightEndY, color, widthPx);
        }
      }
    };

    // Shaded track floor along straight & arc segments
    drawGroundRect(
      {
        x: g.straightStartX - hw,
        y: g.straightStartYMin,
        w: hw * 2,
        h: g.straightStartYMax - g.straightStartYMin,
      },
      'rgba(15, 23, 42, 0.36)'
    );
    drawGroundRect(
      {
        x: g.straightEndXMin,
        y: g.straightEndY - hw,
        w: g.straightEndXMax - g.straightEndXMin,
        h: hw * 2,
      },
      'rgba(15, 23, 42, 0.36)'
    );

    drawLukCurveLine(0, 'rgba(250, 204, 21, 0.45)', 1.6, true);
    drawLukCurveLine(hw, '#f8fafc', 3.4, false);
    drawLukCurveLine(-hw, '#f8fafc', 3.4, false);

    // Koperta Startowa A, Koperta Stop B, and Category C/CE/D Stations
    drawGroundRect(g.startBox, 'rgba(16, 185, 129, 0.22)', '#34d399', 2.4);
    drawGroundRect(g.endBox, 'rgba(250, 204, 21, 0.22)', '#facc15', 2.4);
    drawGroundRect(g.skewParkBox, 'rgba(56, 189, 248, 0.18)', '#38bdf8', 2.0);
    drawGroundRect(g.hillStartBox, 'rgba(245, 158, 11, 0.18)', '#f59e0b', 2.0);
    drawGroundRect(g.rampDockBox, 'rgba(168, 85, 247, 0.18)', '#c084fc', 2.0);
  }

  // Former roundabouts rendered as flat signalized intersection asphalt aprons (zero central islands!)
  for (const jn of FORMER_ROUNDABOUT_JUNCTIONS) {
    if (Math.hypot(jn.x - camX, jn.y - camY) > MAX_VIEW_DIST + jn.outerRadius) continue;
    const half = Math.round(jn.outerRadius * 0.92);
    drawGroundRect(
      { x: jn.x - half, y: jn.y - half, w: half * 2, h: half * 2 },
      asphaltColor,
      'rgba(226, 232, 240, 0.5)',
      1.6
    );
  }

  // Operational roundabouts rendered in 3D ground perspective (circular ring + granite apron + central green island)
  for (const rbt of WORLD_ROUNDABOUTS) {
    if (Math.hypot(rbt.x - camX, rbt.y - camY) > MAX_VIEW_DIST + rbt.outerRadius + 60) continue;
    const cp = toCam(rbt.x, rbt.y);
    if (cp.fwd < -rbt.outerRadius || cp.fwd > MAX_VIEW_DIST + rbt.outerRadius) continue;
    const drawCircleGround = (radiusPx: number, fill: string, stroke: string, lw = 1.6) => {
      ctx.save();
      ctx.beginPath();
      let started = false;
      const segs = 28;
      for (let i = 0; i <= segs; i++) {
        const a = (i / segs) * Math.PI * 2;
        const wx = rbt.x + Math.cos(a) * radiusPx;
        const wy = rbt.y + Math.sin(a) * radiusPx;
        const p = toCam(wx, wy);
        if (p.fwd < 10) continue;
        const sp = proj(p.lat, 0, p.fwd);
        if (!started) {
          ctx.moveTo(sp.x, sp.y);
          started = true;
        } else {
          ctx.lineTo(sp.x, sp.y);
        }
      }
      if (started) {
        ctx.closePath();
        ctx.fillStyle = fill;
        ctx.fill();
        ctx.strokeStyle = stroke;
        ctx.lineWidth = lw;
        ctx.stroke();
      }
      ctx.restore();
    };
    drawCircleGround(rbt.outerRadius, asphaltColor, 'rgba(226, 232, 240, 0.55)', 1.8);
    drawCircleGround(rbt.islandRadius + 14, '#475569', '#cbd5e1', 1.4);
    drawCircleGround(rbt.islandRadius, '#15803d', '#e2e8f0', 2.0);
  }

  // 3D Polish Traffic Light Poles at nearby signalized intersections (CITY_TRAFFIC_INTERSECTIONS)
  for (const jn of CITY_TRAFFIC_INTERSECTIONS) {
    if (Math.hypot(jn.xCenter - camX, jn.yCenter - camY) > 1350) continue;
    const sig = getIntersectionSignalState(jn, nowSec);
    const sigW = getApproachSignalState(jn, nowSec, 'W');
    const sigE = getApproachSignalState(jn, nowSec, 'E');
    const sigN = getApproachSignalState(jn, nowSec, 'N');
    const sigS = getApproachSignalState(jn, nowSec, 'S');
    const pedEw = getIntersectionPedestrianSignalState(jn, nowSec, 'ew', crosswalkPushButtons[`${jn.id}_ew`]);
    const pedNs = getIntersectionPedestrianSignalState(jn, nowSec, 'ns', crosswalkPushButtons[`${jn.id}_ns`]);
    const corners: Array<{
      x: number;
      y: number;
      approach: IntersectionApproach;
      color: 'green' | 'yellow' | 'red' | 'red_yellow';
      s2Active: boolean;
      pedColor: 'red' | 'green' | 'green_blink';
    }> = [
      { x: jn.xLeft - 14, y: jn.yBot + 14, approach: 'W', color: sigW.straight, s2Active: sigW.s2RightArrow, pedColor: pedEw.color },
      { x: jn.xRight + 14, y: jn.yTop - 14, approach: 'E', color: sigE.straight, s2Active: sigE.s2RightArrow, pedColor: pedEw.color },
      { x: jn.xLeft - 14, y: jn.yTop - 14, approach: 'N', color: sigN.straight, s2Active: sigN.s2RightArrow, pedColor: pedNs.color },
      { x: jn.xRight + 14, y: jn.yBot + 14, approach: 'S', color: sigS.straight, s2Active: sigS.s2RightArrow, pedColor: pedNs.color },
    ];
    for (const c of corners) {
      const cp = toCam(c.x, c.y);
      if (cp.fwd < 28 || cp.fwd > 1250) continue;
      const base = proj(cp.lat, 0, cp.fwd);
      const top = proj(cp.lat, 68, cp.fwd);
      const poleH = Math.max(10, base.y - top.y);
      const boxW = Math.max(4, poleH * 0.14);
      const boxH = Math.max(10, poleH * 0.34);
      ctx.save();
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = Math.max(1.2, boxW * 0.35);
      ctx.beginPath();
      ctx.moveTo(base.x, base.y);
      ctx.lineTo(top.x, top.y);
      ctx.stroke();

      // Yellow pedestrian push-button box on pole lower third
      ctx.fillStyle = '#facc15';
      ctx.fillRect(base.x - boxW * 0.35, base.y - poleH * 0.35, boxW * 0.7, poleH * 0.1);

      // S-5 pedestrian light mid-pole
      const s5Y = top.y + poleH * 0.42;
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(base.x - boxW * 0.42, s5Y, boxW * 0.84, boxH * 0.55);
      const s5GreenOn = c.pedColor === 'green' || (c.pedColor === 'green_blink' && Math.floor(nowSec * 5) % 2 === 1);
      ctx.fillStyle = c.pedColor === 'red' ? '#ef4444' : '#3b0707';
      ctx.beginPath();
      ctx.arc(base.x, s5Y + boxH * 0.16, Math.max(1.1, boxW * 0.22), 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = s5GreenOn ? '#22c55e' : '#052e16';
      ctx.beginPath();
      ctx.arc(base.x, s5Y + boxH * 0.4, Math.max(1.1, boxW * 0.22), 0, Math.PI * 2);
      ctx.fill();

      // Main S-1 / S-3 signal head
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(top.x - boxW / 2, top.y, boxW, boxH);
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 0.8;
      ctx.strokeRect(top.x - boxW / 2, top.y, boxW, boxH);
      const r = Math.max(1.3, boxW * 0.32);
      const isRed = c.color === 'red' || c.color === 'red_yellow';
      const isYel = c.color === 'yellow' || c.color === 'red_yellow';
      const isGrn = c.color === 'green';
      ctx.fillStyle = isRed ? '#ef4444' : '#3b0707';
      ctx.beginPath();
      ctx.arc(top.x, top.y + boxH * 0.22, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = isYel ? '#facc15' : '#3f2e05';
      ctx.beginPath();
      ctx.arc(top.x, top.y + boxH * 0.5, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = isGrn ? '#22c55e' : '#052e16';
      ctx.beginPath();
      ctx.arc(top.x, top.y + boxH * 0.78, r, 0, Math.PI * 2);
      ctx.fill();

      // S-2 conditional green right-arrow side module
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(top.x + boxW * 0.55, top.y + boxH * 0.64, boxW * 0.7, boxW * 0.7);
      ctx.fillStyle = c.s2Active ? '#22c55e' : '#052e16';
      ctx.beginPath();
      ctx.arc(top.x + boxW * 0.9, top.y + boxH * 0.64 + boxW * 0.35, r * 0.85, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Cantilevered horizontal overhead S-1 gantry bar
    if (jn.hasOverheadGantry) {
      const gp = toCam(jn.xLeft - 14, jn.yCenter - 26);
      if (gp.fwd > 32 && gp.fwd < 1100) {
        const gBase = proj(gp.lat, 84, gp.fwd);
        const boxW = Math.max(10, (140 / gp.fwd) * 18);
        const boxH = Math.max(4, boxW * 0.38);
        ctx.save();
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(gBase.x - boxW / 2, gBase.y - boxH / 2, boxW, boxH);
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 0.8;
        ctx.strokeRect(gBase.x - boxW / 2, gBase.y - boxH / 2, boxW, boxH);
        const lr = Math.max(1.2, boxH * 0.32);
        const ewR = sig.ew === 'red' || sig.ew === 'red_yellow';
        const ewY = sig.ew === 'yellow' || sig.ew === 'red_yellow';
        const ewG = sig.ew === 'green';
        ctx.fillStyle = ewR ? '#ef4444' : '#3b0707';
        ctx.beginPath();
        ctx.arc(gBase.x - boxW * 0.3, gBase.y, lr, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = ewY ? '#facc15' : '#3f2e05';
        ctx.beginPath();
        ctx.arc(gBase.x, gBase.y, lr, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = ewG ? '#22c55e' : '#052e16';
        ctx.beginPath();
        ctx.arc(gBase.x + boxW * 0.3, gBase.y, lr, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
  }

  // 3D Roadside Polish U-1a Hectometer Posts every ~100 m
  for (const cor of HECTOMETER_CORRIDORS) {
    if (cor.orientation === 'h') {
      if (Math.abs(cor.fixedCoord - camY) > 900) continue;
      const s = Math.max(cor.start, Math.floor((camX - 900) / HECTOMETER_SPACING_PX) * HECTOMETER_SPACING_PX);
      const e = Math.min(cor.end, camX + 900);
      for (let px = s; px <= e; px += HECTOMETER_SPACING_PX) {
        const cp = toCam(px, cor.fixedCoord);
        if (cp.fwd < 28 || cp.fwd > 950) continue;
        const b = proj(cp.lat, 0, cp.fwd);
        const t = proj(cp.lat, 20, cp.fwd);
        const ph = Math.max(4, b.y - t.y);
        const pw = Math.max(2, ph * 0.28);
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(b.x - pw / 2, t.y, pw, ph);
        ctx.fillStyle = cor.badgeColor;
        ctx.fillRect(b.x - pw * 0.75, t.y - pw * 0.9, pw * 1.5, pw * 0.95);
        ctx.fillStyle = '#dc2626';
        ctx.fillRect(b.x - pw / 2, t.y + ph * 0.28, pw, ph * 0.22);
      }
    } else {
      if (Math.abs(cor.fixedCoord - camX) > 900) continue;
      const s = Math.max(cor.start, Math.floor((camY - 900) / HECTOMETER_SPACING_PX) * HECTOMETER_SPACING_PX);
      const e = Math.min(cor.end, camY + 900);
      for (let py = s; py <= e; py += HECTOMETER_SPACING_PX) {
        const cp = toCam(cor.fixedCoord, py);
        if (cp.fwd < 28 || cp.fwd > 950) continue;
        const b = proj(cp.lat, 0, cp.fwd);
        const t = proj(cp.lat, 20, cp.fwd);
        const ph = Math.max(4, b.y - t.y);
        const pw = Math.max(2, ph * 0.28);
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(b.x - pw / 2, t.y, pw, ph);
        ctx.fillStyle = cor.badgeColor;
        ctx.fillRect(b.x - pw * 0.75, t.y - pw * 0.9, pw * 1.5, pw * 0.95);
        ctx.fillStyle = '#dc2626';
        ctx.fillRect(b.x - pw / 2, t.y + ph * 0.28, pw, ph * 0.22);
      }
    }
  }

  // P-10 crosswalks, P-14 stop bars & P-4 double solid approach lines at nearby signalized intersections
  for (const jn of CITY_TRAFFIC_INTERSECTIONS) {
    if (Math.hypot(jn.xCenter - camX, jn.yCenter - camY) > 1200) continue;
    const halfW = (jn.xRight - jn.xLeft) / 2;
    const halfH = (jn.yBot - jn.yTop) / 2;
    // P-14 white stop bars
    drawGroundRect({ x: jn.xLeft - 14, y: jn.yTop + 8, w: 4.5, h: halfH - 12 }, 'rgba(248,250,252,0.92)');
    drawGroundRect({ x: jn.xRight + 10, y: jn.yCenter + 4, w: 4.5, h: halfH - 12 }, 'rgba(248,250,252,0.92)');
    drawGroundRect({ x: jn.xLeft + 8, y: jn.yTop - 14, w: halfW - 12, h: 4.5 }, 'rgba(248,250,252,0.92)');
    drawGroundRect({ x: jn.xCenter + 4, y: jn.yBot + 10, w: halfW - 12, h: 4.5 }, 'rgba(248,250,252,0.92)');
    // P-4 double solid centerlines on approaches
    drawGroundRect({ x: jn.xLeft - 110, y: jn.yCenter - 3.5, w: 68, h: 2 }, 'rgba(248,250,252,0.9)');
    drawGroundRect({ x: jn.xLeft - 110, y: jn.yCenter + 1.5, w: 68, h: 2 }, 'rgba(248,250,252,0.9)');
    drawGroundRect({ x: jn.xRight + 42, y: jn.yCenter - 3.5, w: 68, h: 2 }, 'rgba(248,250,252,0.9)');
    drawGroundRect({ x: jn.xRight + 42, y: jn.yCenter + 1.5, w: 68, h: 2 }, 'rgba(248,250,252,0.9)');
    drawGroundRect({ x: jn.xCenter - 3.5, y: jn.yTop - 110, w: 2, h: 68 }, 'rgba(248,250,252,0.9)');
    drawGroundRect({ x: jn.xCenter + 1.5, y: jn.yTop - 110, w: 2, h: 68 }, 'rgba(248,250,252,0.9)');
    drawGroundRect({ x: jn.xCenter - 3.5, y: jn.yBot + 42, w: 2, h: 68 }, 'rgba(248,250,252,0.9)');
    drawGroundRect({ x: jn.xCenter + 1.5, y: jn.yBot + 42, w: 2, h: 68 }, 'rgba(248,250,252,0.9)');
    // P-10 zebra crosswalks
    for (let py = jn.yTop + 12; py < jn.yBot - 12; py += 22) {
      drawGroundRect({ x: jn.xLeft - 36, y: py, w: 20, h: 9 }, 'rgba(248,250,252,0.8)');
      drawGroundRect({ x: jn.xRight + 16, y: py, w: 20, h: 9 }, 'rgba(248,250,252,0.8)');
    }
    for (let px = jn.xLeft + 12; px < jn.xRight - 12; px += 22) {
      drawGroundRect({ x: px, y: jn.yTop - 36, w: 9, h: 20 }, 'rgba(248,250,252,0.8)');
      drawGroundRect({ x: px, y: jn.yBot + 16, w: 9, h: 20 }, 'rgba(248,250,252,0.8)');
    }
  }

  // Lane markings (true 3D perspective dashed/solid center lines & crisp edge lines) for nearby roads
  const lineCol = lighting.phase === 'night' ? 'rgba(241, 245, 249, 0.82)' : 'rgba(248, 250, 252, 0.92)';
  const edgeLineCol = lighting.phase === 'night' ? 'rgba(226, 232, 240, 0.56)' : 'rgba(241, 245, 249, 0.72)';
  for (const rd of nearbyRoads) {
    const isEw = rd.w >= rd.h;
    if (isEw) {
      const midY = rd.y + rd.h / 2;
      const startX = Math.max(rd.x, Math.floor((camX - MAX_VIEW_DIST) / 70) * 70);
      const endX = Math.min(rd.x + rd.w, camX + MAX_VIEW_DIST);
      for (let x = startX; x < endX; x += 70) {
        const dashW = Math.min(34, endX - x);
        if (dashW <= 1) continue;
        if (Math.hypot(x + dashW * 0.5 - camX, midY - camY) < 760) {
          drawGroundRect({ x, y: midY - 1.3, w: dashW, h: 2.6 }, lineCol);
        } else {
          drawGroundLine(x, midY, x + dashW, midY, lineCol, 2.2);
        }
      }
      drawGroundLine(startX, rd.y + 4, endX, rd.y + 4, edgeLineCol, 1.8);
      drawGroundLine(startX, rd.y + rd.h - 4, endX, rd.y + rd.h - 4, edgeLineCol, 1.8);
    } else {
      const midX = rd.x + rd.w / 2;
      const startY = Math.max(rd.y, Math.floor((camY - MAX_VIEW_DIST) / 70) * 70);
      const endY = Math.min(rd.y + rd.h, camY + MAX_VIEW_DIST);
      for (let y = startY; y < endY; y += 70) {
        const dashH = Math.min(34, endY - y);
        if (dashH <= 1) continue;
        if (Math.hypot(midX - camX, y + dashH * 0.5 - camY) < 760) {
          drawGroundRect({ x: midX - 1.3, y, w: 2.6, h: dashH }, lineCol);
        } else {
          drawGroundLine(midX, y, midX, y + dashH, lineCol, 2.2);
        }
      }
      drawGroundLine(rd.x + 4, startY, rd.x + 4, endY, edgeLineCol, 1.8);
      drawGroundLine(rd.x + rd.w - 4, startY, rd.x + rd.w - 4, endY, edgeLineCol, 1.8);
    }
  }

  // Nowe polskie malowania poziome w widoku 3D (P-5, P-13, P-20 koperty, P-21 wyspy, P-22 BUS, P-25 progi, linie żółte)
  for (const pm of POLISH_PAVEMENT_MARKINGS) {
    if (Math.hypot(pm.x + pm.w * 0.5 - camX, pm.y + pm.h * 0.5 - camY) > MAX_VIEW_DIST + 200) {
      continue;
    }
    if (pm.kind === 'bus_lane') {
      drawGroundRect({ x: pm.x, y: pm.y, w: pm.w, h: pm.h }, 'rgba(180, 83, 9, 0.18)');
      drawGroundRect({ x: pm.x, y: pm.y - 1.5, w: pm.w, h: 2.2 }, 'rgba(250, 204, 21, 0.92)');
      drawGroundRect({ x: pm.x, y: pm.y + 2.8, w: pm.w, h: 2.2 }, 'rgba(250, 204, 21, 0.92)');
    } else if (pm.kind === 'no_stopping_yellow') {
      drawGroundRect({ x: pm.x, y: pm.y, w: pm.w, h: pm.h }, 'rgba(250, 204, 21, 0.1)', 'rgba(250, 204, 21, 0.9)', 2);
      drawGroundLine(pm.x, pm.y, pm.x + pm.w, pm.y + pm.h, 'rgba(250, 204, 21, 0.9)', 2);
      drawGroundLine(pm.x + pm.w, pm.y, pm.x, pm.y + pm.h, 'rgba(250, 204, 21, 0.9)', 2);
    } else if (pm.kind === 'disabled_koperta') {
      drawGroundRect({ x: pm.x, y: pm.y, w: pm.w, h: pm.h }, 'rgba(37, 99, 235, 0.22)', 'rgba(248, 250, 252, 0.9)', 1.8);
      drawGroundLine(pm.x, pm.y, pm.x + pm.w, pm.y + pm.h, 'rgba(248, 250, 252, 0.85)', 1.8);
      drawGroundLine(pm.x + pm.w, pm.y, pm.x, pm.y + pm.h, 'rgba(248, 250, 252, 0.85)', 1.8);
      drawGroundRect({ x: pm.x + pm.w / 2 - 8, y: pm.y + pm.h / 2 - 8, w: 16, h: 16 }, '#1d4ed8');
    } else if (
      pm.kind === 'hatch_diagonal' ||
      pm.kind === 'hatch_vertical' ||
      pm.kind === 'island_wedge' ||
      pm.kind === 'island_rounded'
    ) {
      drawGroundRect(
        { x: pm.x, y: pm.y, w: pm.w, h: pm.h },
        'rgba(30, 41, 59, 0.42)',
        'rgba(248, 250, 252, 0.88)',
        2
      );
      const step = 16;
      for (let hx = pm.x + 6; hx < pm.x + pm.w - 6; hx += step) {
        drawGroundLine(hx, pm.y + pm.h - 2, Math.min(pm.x + pm.w - 2, hx + 18), pm.y + 2, 'rgba(248,250,252,0.86)', 2.4);
      }
    } else if (pm.kind === 'speed_bump') {
      drawGroundRect({ x: pm.x, y: pm.y, w: pm.w, h: pm.h }, 'rgba(185, 28, 28, 0.48)');
      for (let ty = pm.y + 6; ty < pm.y + pm.h - 8; ty += 16) {
        drawGroundRect({ x: pm.x + 4, y: ty, w: pm.w - 8, h: 5 }, 'rgba(248, 250, 252, 0.92)');
      }
    } else if (pm.kind === 'yield_triangles') {
      for (let tx = pm.x + 4; tx < pm.x + pm.w - 10; tx += 15) {
        drawGroundRect({ x: tx, y: pm.y + 2, w: 8, h: 8 }, 'rgba(248, 250, 252, 0.9)');
      }
    } else if (pm.kind === 'double_dashed') {
      for (let dx = pm.x; dx < pm.x + pm.w; dx += 28) {
        const wSeg = Math.min(16, pm.x + pm.w - dx);
        drawGroundRect({ x: dx, y: pm.y - 3, w: wSeg, h: 2 }, 'rgba(248, 250, 252, 0.88)');
        drawGroundRect({ x: dx, y: pm.y + 1, w: wSeg, h: 2 }, 'rgba(248, 250, 252, 0.88)');
      }
    } else if (pm.kind === 'temp_yellow') {
      for (let dx = pm.x; dx < pm.x + pm.w; dx += 34) {
        const wSeg = Math.min(20, pm.x + pm.w - dx);
        drawGroundRect({ x: dx, y: pm.y - 1.5, w: wSeg, h: 3 }, 'rgba(250, 204, 21, 0.95)');
      }
    }
  }

  // Polskie przejścia dla pieszych w 3D (sygnalizowane S-1/S-5, aktywne LED z czerwoną warstwą & wysepką, szkolne biało-żółte P-10, klasyczne D-6)
  for (const cw of POLISH_CROSSWALKS) {
    if (Math.hypot(cw.x - camX, (cw.yTop + cw.yBot) * 0.5 - camY) > MAX_VIEW_DIST + 160) continue;
    const rt = getCrosswalkSignalState(cw, nowSec, crosswalkPushButtons[cw.id], false);
    const roadH = cw.yBot - cw.yTop;
    const midY = (cw.yTop + cw.yBot) / 2;
    const halfW = cw.width / 2;

    if (cw.kind === 'unsignalized_smart') {
      drawGroundRect(
        { x: cw.x - halfW - 6, y: cw.yTop + 4, w: cw.width + 12, h: roadH - 8 },
        'rgba(220, 38, 38, 0.84)'
      );
    }

    // P-4 double solid approaches
    drawGroundRect({ x: cw.x - halfW - 56, y: midY - 3.5, w: 42, h: 2 }, 'rgba(248,250,252,0.88)');
    drawGroundRect({ x: cw.x - halfW - 56, y: midY + 1.5, w: 42, h: 2 }, 'rgba(248,250,252,0.88)');
    drawGroundRect({ x: cw.x + halfW + 14, y: midY - 3.5, w: 42, h: 2 }, 'rgba(248,250,252,0.88)');
    drawGroundRect({ x: cw.x + halfW + 14, y: midY + 1.5, w: 42, h: 2 }, 'rgba(248,250,252,0.88)');

    let stripeIdx = 0;
    for (let zy = cw.yTop + 12; zy < cw.yBot - 12; zy += 21) {
      const col =
        cw.kind === 'school' && stripeIdx % 2 === 0
          ? 'rgba(250, 204, 21, 0.96)'
          : 'rgba(248, 250, 252, 0.9)';
      drawGroundRect({ x: cw.x - halfW, y: zy, w: cw.width, h: 10.5 }, col);
      stripeIdx++;
    }

    if (cw.hasSpeedCushions) {
      drawGroundRect({ x: cw.x - halfW - 42, y: cw.yTop + roadH * 0.24 - 10, w: 24, h: 20 }, '#b91c1c', 'rgba(255,255,255,0.45)', 1);
      drawGroundRect({ x: cw.x + halfW + 18, y: cw.yTop + roadH * 0.62 - 10, w: 24, h: 20 }, '#b91c1c', 'rgba(255,255,255,0.45)', 1);
    }

    if (cw.hasLedStuds) {
      const pulse = rt.activeDetection ? 0.95 : 0.72;
      for (let ly = cw.yTop + 10; ly <= cw.yBot - 10; ly += 22) {
        drawGroundRect({ x: cw.x - halfW - 4, y: ly - 2, w: 4, h: 4 }, `rgba(255,255,255,${pulse})`);
        drawGroundRect({ x: cw.x + halfW, y: ly - 2, w: 4, h: 4 }, `rgba(255,255,255,${pulse})`);
      }
    }

    if (cw.kind === 'signalized') {
      drawGroundRect({ x: cw.x - halfW - 14, y: cw.yTop + 8, w: 4.5, h: roadH * 0.5 - 12 }, 'rgba(248,250,252,0.94)');
      drawGroundRect({ x: cw.x + halfW + 10, y: midY + 4, w: 4.5, h: roadH * 0.5 - 12 }, 'rgba(248,250,252,0.94)');
    }

    // 3D Roadside poles (S-1/S-5 for signalized OR D-6 fluorescent / solar radar OR refuge island bollard)
    const cwPosts: Array<{ x: number; y: number; mode: 'signal' | 'd6' | 'island' }> = cw.kind === 'signalized'
      ? [
          { x: cw.x - halfW - 14, y: cw.yTop - 10, mode: 'signal' },
          { x: cw.x + halfW + 14, y: cw.yBot + 10, mode: 'signal' },
        ]
      : [
          { x: cw.x - halfW - 8, y: cw.yTop - 8, mode: 'd6' },
          { x: cw.x + halfW + 8, y: cw.yBot + 8, mode: 'd6' },
        ];
    if (cw.hasRefugeIsland) {
      cwPosts.push({ x: cw.x, y: midY, mode: 'island' });
    }

    for (const post of cwPosts) {
      const cp = toCam(post.x, post.y);
      if (cp.fwd < 18 || cp.fwd > 950) continue;
      const base = proj(cp.lat, 0, cp.fwd);
      if (post.mode === 'island') {
        const top = proj(cp.lat, 24, cp.fwd);
        const hPx = Math.max(5, base.y - top.y);
        const wPx = Math.max(3, hPx * 0.45);
        ctx.fillStyle = '#f59e0b';
        ctx.fillRect(top.x - wPx / 2, top.y, wPx, hPx);
        ctx.fillStyle = '#1d4ed8';
        ctx.beginPath();
        ctx.arc(top.x, top.y + hPx * 0.35, Math.max(2, wPx * 0.48), 0, Math.PI * 2);
        ctx.fill();
      } else if (post.mode === 'signal') {
        const top = proj(cp.lat, 62, cp.fwd);
        const poleH = Math.max(8, base.y - top.y);
        const bw = Math.max(4, poleH * 0.14);
        const bh = Math.max(9, poleH * 0.32);
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = Math.max(1.2, bw * 0.32);
        ctx.beginPath();
        ctx.moveTo(base.x, base.y);
        ctx.lineTo(top.x, top.y);
        ctx.stroke();
        ctx.fillStyle = '#facc15';
        ctx.fillRect(base.x - bw * 0.35, base.y - poleH * 0.34, bw * 0.7, poleH * 0.1);
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(top.x - bw / 2, top.y, bw, bh);
        const r = Math.max(1.2, bw * 0.3);
        ctx.fillStyle = rt.vehicleSignal === 'red' || rt.vehicleSignal === 'red_yellow' ? '#ef4444' : '#3b0707';
        ctx.beginPath();
        ctx.arc(top.x, top.y + bh * 0.22, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = rt.vehicleSignal === 'yellow' || rt.vehicleSignal === 'red_yellow' ? '#facc15' : '#3f2e05';
        ctx.beginPath();
        ctx.arc(top.x, top.y + bh * 0.5, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = rt.vehicleSignal === 'green' ? '#22c55e' : '#052e16';
        ctx.beginPath();
        ctx.arc(top.x, top.y + bh * 0.78, r, 0, Math.PI * 2);
        ctx.fill();
      } else {
        const top = proj(cp.lat, 54, cp.fwd);
        const poleH = Math.max(8, base.y - top.y);
        const sw = Math.max(5, poleH * 0.28);
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = Math.max(1, sw * 0.18);
        ctx.beginPath();
        ctx.moveTo(base.x, base.y);
        ctx.lineTo(top.x, top.y);
        ctx.stroke();
        // Fluorescent yellow-green D-6 plaque
        ctx.fillStyle = '#eaff00';
        ctx.fillRect(top.x - sw / 2, top.y, sw, sw);
        ctx.fillStyle = '#1d4ed8';
        ctx.fillRect(top.x - sw * 0.38, top.y + sw * 0.12, sw * 0.76, sw * 0.76);
        // Solar radar amber flasher bar above D-6 on smart crossings
        if (cw.hasRadarBeacons) {
          const blink = Math.sin(nowSec * 6.5 + cw.phaseOffsetSec) >= 0;
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(top.x - sw * 0.45, top.y - sw * 0.32, sw * 0.9, sw * 0.28);
          ctx.fillStyle = blink ? '#facc15' : '#422006';
          ctx.beginPath();
          ctx.arc(top.x - sw * 0.22, top.y - sw * 0.18, Math.max(1.1, sw * 0.11), 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = !blink ? '#facc15' : '#422006';
          ctx.beginPath();
          ctx.arc(top.x + sw * 0.22, top.y - sw * 0.18, Math.max(1.1, sw * 0.11), 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }

  // Active GPS Route projected onto the 3D road ahead
  if (activeDriveWaypoints.length > 0) {
    let prevX = camX;
    let prevY = camY;
    for (let i = 0; i < activeDriveWaypoints.length; i++) {
      const wp = activeDriveWaypoints[i];
      const seg = clipSegmentNearZ(toCam(prevX, prevY), toCam(wp.x, wp.y), 24);
      if (seg) {
        const p0 = proj(seg[0].lat, 1.5, seg[0].fwd);
        const p1 = proj(seg[1].lat, 1.5, seg[1].fwd);
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.72)';
        ctx.lineWidth = Math.max(3, Math.min(14, 180 / Math.max(25, seg[0].fwd)));
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(p1.x, p1.y);
        ctx.stroke();
      }
      prevX = wp.x;
      prevY = wp.y;
      if (Math.hypot(wp.x - camX, wp.y - camY) > MAX_VIEW_DIST) break;
    }
  }

  // Headlight ground beams when lights are ON (anchored to vehicle front bumper regardless of chase camera offset)
  if (camState.headlightsMode !== 'off') {
    const beamStrength = lighting.isNight || inTunnel ? 0.28 : lighting.phase === 'day' ? 0.04 : 0.16;
    const bumperFwd = Math.max(18, 25 - headFwdOffset);
    const reach = bumperFwd + (camState.headlightsMode === 'low' ? 500 : 260);
    const beamGrad = ctx.createLinearGradient(0, chH, 0, horizonY + 12);
    beamGrad.addColorStop(
      0,
      camState.headlightsMode === 'low'
        ? `rgba(224, 242, 254, ${beamStrength})`
        : `rgba(254, 249, 195, ${beamStrength * 0.75})`
    );
    beamGrad.addColorStop(1, 'rgba(224, 242, 254, 0)');
    const bPts = [
      proj(-12, 1, bumperFwd),
      proj(-68, 1, reach),
      proj(68, 1, reach),
      proj(12, 1, bumperFwd),
    ];
    ctx.fillStyle = beamGrad;
    ctx.beginPath();
    ctx.moveTo(bPts[0].x, bPts[0].y);
    ctx.lineTo(bPts[1].x, bPts[1].y);
    ctx.lineTo(bPts[2].x, bPts[2].y);
    ctx.lineTo(bPts[3].x, bPts[3].y);
    ctx.closePath();
    ctx.fill();
  }

  // 4. COLLECT ALL 3D OBJECTS & SORT BACK-TO-FRONT (PAINTER'S ALGORITHM)
  interface Renderable3D {
    depth: number;
    draw: () => void;
  }
  const queue: Renderable3D[] = [];

  const drawExtrudedRect3D = (
    rect: Rect,
    height: number,
    roofHex: string,
    facadeHex: string,
    facadeSideHex: string,
    accentHex: string,
    label?: string,
    hasWindows = true,
    centerDist = 500
  ) => {
    const worldPts: [number, number][] = [
      [rect.x, rect.y],
      [rect.x + rect.w, rect.y],
      [rect.x + rect.w, rect.y + rect.h],
      [rect.x, rect.y + rect.h],
    ];
    const camCorners = worldPts.map(([wx, wy]) => toCam(wx, wy));
    const darkFactor = lighting.phase === 'night' ? 0.44 : lighting.phase === 'dusk' || lighting.phase === 'dawn' ? 0.72 : 1;

    // Draw visible vertical faces (where edge outward normal points toward camera)
    const edges: Array<[number, number, boolean]> = [
      [0, 1, true],
      [1, 2, false],
      [2, 3, true],
      [3, 0, false],
    ];
    for (const [i0, i1, isHorizontalWall] of edges) {
      const a = camCorners[i0];
      const b = camCorners[i1];
      // 2D cross product checks winding relative to origin (0, 0)
      // Since corners are clockwise in world (+x right, +y down), front-facing edge satisfies:
      // (b.lat - a.lat) * (-a.fwd) - (b.fwd - a.fwd) * (-a.lat) < 0
      const cross = (b.lat - a.lat) * a.fwd - (b.fwd - a.fwd) * a.lat;
      if (cross >= 0) continue;

      const seg = clipSegmentNearZ(a, b, NEAR_Z);
      if (!seg) continue;
      const b0 = proj(seg[0].lat, 0, seg[0].fwd);
      const b1 = proj(seg[1].lat, 0, seg[1].fwd);
      const t1 = proj(seg[1].lat, height, seg[1].fwd);
      const t0 = proj(seg[0].lat, height, seg[0].fwd);

      ctx.beginPath();
      ctx.moveTo(b0.x, b0.y);
      ctx.lineTo(b1.x, b1.y);
      ctx.lineTo(t1.x, t1.y);
      ctx.lineTo(t0.x, t0.y);
      ctx.closePath();
      ctx.fillStyle = shadeHex(isHorizontalWall ? facadeHex : facadeSideHex, darkFactor);
      ctx.fill();
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.35)';
      ctx.lineWidth = 1;
      ctx.stroke();

      // Accent top trim / roof cornice
      const trimH = Math.max(2, Math.min(7, height * 0.08));
      const tr0 = proj(seg[0].lat, height - trimH, seg[0].fwd);
      const tr1 = proj(seg[1].lat, height - trimH, seg[1].fwd);
      ctx.beginPath();
      ctx.moveTo(t0.x, t0.y);
      ctx.lineTo(t1.x, t1.y);
      ctx.lineTo(tr1.x, tr1.y);
      ctx.lineTo(tr0.x, tr0.y);
      ctx.closePath();
      ctx.fillStyle = accentHex;
      ctx.fill();

      // Window rows on buildings when within reasonable distance
      if (hasWindows && centerDist < 980) {
        const floors = Math.max(1, Math.min(5, Math.floor(height / 32)));
        const cols = 3;
        for (let fl = 0; fl < floors; fl++) {
          const wh0 = 10 + fl * ((height - 22) / floors);
          const wh1 = wh0 + Math.min(12, (height - 24) / floors * 0.55);
          for (let cl = 0; cl < cols; cl++) {
            const u0 = (cl + 0.18) / cols;
            const u1 = (cl + 0.82) / cols;
            const wLat0 = seg[0].lat + (seg[1].lat - seg[0].lat) * u0;
            const wFwd0 = seg[0].fwd + (seg[1].fwd - seg[0].fwd) * u0;
            const wLat1 = seg[0].lat + (seg[1].lat - seg[0].lat) * u1;
            const wFwd1 = seg[0].fwd + (seg[1].fwd - seg[0].fwd) * u1;
            const wb0 = proj(wLat0, wh0, wFwd0);
            const wb1 = proj(wLat1, wh0, wFwd1);
            const wt1 = proj(wLat1, wh1, wFwd1);
            const wt0 = proj(wLat0, wh1, wFwd0);
            const lit = lighting.phase === 'night' && ((fl + cl + rect.x) % 3 !== 0);
            ctx.beginPath();
            ctx.moveTo(wb0.x, wb0.y);
            ctx.lineTo(wb1.x, wb1.y);
            ctx.lineTo(wt1.x, wt1.y);
            ctx.lineTo(wt0.x, wt0.y);
            ctx.closePath();
            ctx.fillStyle = lit
              ? 'rgba(253, 224, 71, 0.82)'
              : lighting.phase === 'night'
                ? 'rgba(15, 23, 42, 0.85)'
                : 'rgba(148, 197, 240, 0.55)';
            ctx.fill();
          }
        }
      }
    }

    // Roof cap (visible if eye is above building height)
    if (height < eyeHeight) {
      const clippedRoof = clipPolygonNearZ(camCorners, NEAR_Z);
      if (clippedRoof.length >= 3) {
        ctx.beginPath();
        clippedRoof.forEach((pt, idx) => {
          const sp = proj(pt.lat, height, pt.fwd);
          if (idx === 0) ctx.moveTo(sp.x, sp.y);
          else ctx.lineTo(sp.x, sp.y);
        });
        ctx.closePath();
        ctx.fillStyle = shadeHex(roofHex, darkFactor);
        ctx.fill();
      }
    }

    // Floating crisp building name badge when close
    if (label && centerDist < 720) {
      const centerCam = toCam(rect.x + rect.w / 2, rect.y + rect.h / 2);
      if (centerCam.fwd >= 40) {
        const sp = proj(centerCam.lat, height + 10, centerCam.fwd);
        if (sp.x > -40 && sp.x < cw + 40 && sp.y > 12 && sp.y < horizonY + 80) {
          ctx.save();
          ctx.font = '700 10px "Plus Jakarta Sans", sans-serif';
          const tw = Math.min(150, ctx.measureText(label).width + 12);
          ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
          ctx.fillRect(sp.x - tw / 2, sp.y - 10, tw, 15);
          ctx.strokeStyle = accentHex;
          ctx.lineWidth = 1;
          ctx.strokeRect(sp.x - tw / 2, sp.y - 10, tw, 15);
          ctx.fillStyle = '#f8fafc';
          ctx.textAlign = 'center';
          ctx.fillText(label.slice(0, 22), sp.x, sp.y + 1);
          ctx.restore();
        }
      }
    }
  };

  // Buildings within view frustum
  const candBuildings = queryBuildings3D(camX, camY, MAX_VIEW_DIST + 260);
  for (const b of candBuildings) {
    const cx = b.rect.x + b.rect.w / 2;
    const cy = b.rect.y + b.rect.h / 2;
    const cCam = toCam(cx, cy);
    const halfDiag = Math.hypot(b.rect.w, b.rect.h) * 0.5;
    if (cCam.fwd + halfDiag < NEAR_Z || cCam.fwd - halfDiag > MAX_VIEW_DIST) continue;
    if (Math.abs(cCam.lat) - halfDiag > (cCam.fwd + halfDiag) * 1.15) continue;
    queue.push({
      depth: cCam.fwd,
      draw: () =>
        drawExtrudedRect3D(
          b.rect,
          b.height,
          b.roofHex,
          b.facadeHex,
          b.facadeSideHex,
          b.accentHex,
          b.label,
          b.hasWindows,
          cCam.fwd
        ),
    });
  }

  // Trees
  const candTrees = queryTrees3D(camX, camY, MAX_VIEW_DIST);
  const treeColors = seasonPalette?.treeBaseColors ?? ['#2f6830', '#275c28', '#357336'];
  const treeHighlights = seasonPalette?.treeHighlightColors ?? ['#3f8440', '#4b944c'];
  for (let i = 0; i < candTrees.length; i++) {
    const tr = candTrees[i];
    const c = toCam(tr.x, tr.y);
    if (c.fwd < 22 || c.fwd > MAX_VIEW_DIST) continue;
    if (Math.abs(c.lat) > c.fwd * 1.15) continue;
    const baseHex = treeColors[Math.abs(Math.round(tr.x)) % treeColors.length];
    const hiHex = treeHighlights[Math.abs(Math.round(tr.y)) % treeHighlights.length];
    queue.push({
      depth: c.fwd,
      draw: () => {
        const trunkW = Math.max(2, (5 / c.fwd) * focal);
        const pBase = proj(c.lat, 0, c.fwd);
        const pTopTrunk = proj(c.lat, tr.r * 1.15, c.fwd);
        const pCrown = proj(c.lat, tr.r * 2.15, c.fwd);
        const crownR = Math.max(4, ((tr.r * 1.05) / c.fwd) * focal);
        // Trunk
        ctx.fillStyle = lighting.phase === 'night' ? '#271a12' : '#5c3d28';
        ctx.fillRect(pBase.x - trunkW / 2, pTopTrunk.y, trunkW, pBase.y - pTopTrunk.y);
        // Canopy
        ctx.fillStyle = lighting.phase === 'night' ? shadeHex(baseHex, 0.45) : baseHex;
        ctx.beginPath();
        ctx.arc(pCrown.x, pCrown.y, crownR, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = lighting.phase === 'night' ? shadeHex(hiHex, 0.45) : hiHex;
        ctx.beginPath();
        ctx.arc(pCrown.x - crownR * 0.2, pCrown.y - crownR * 0.22, crownR * 0.62, 0, Math.PI * 2);
        ctx.fill();
      },
    });
  }

  // Streetlamps
  const candLamps = queryStreetlamps3D(camX, camY, MAX_VIEW_DIST);
  for (const sl of candLamps) {
    const c = toCam(sl.x, sl.y);
    if (c.fwd < 22 || c.fwd > MAX_VIEW_DIST) continue;
    if (Math.abs(c.lat) > c.fwd * 1.1) continue;
    queue.push({
      depth: c.fwd,
      draw: () => {
        const pBase = proj(c.lat, 0, c.fwd);
        const pTop = proj(c.lat, 46, c.fwd);
        const w = Math.max(1.2, (2.2 / c.fwd) * focal);
        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = w;
        ctx.beginPath();
        ctx.moveTo(pBase.x, pBase.y);
        ctx.lineTo(pTop.x, pTop.y);
        ctx.stroke();
        if (lighting.lampIntensity > 0.1 || inTunnel) {
          const glowR = Math.max(4, (14 / c.fwd) * focal);
          const g = ctx.createRadialGradient(pTop.x, pTop.y, 1, pTop.x, pTop.y, glowR);
          g.addColorStop(0, 'rgba(254, 240, 138, 0.95)');
          g.addColorStop(1, 'rgba(254, 240, 138, 0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(pTop.x, pTop.y, glowR, 0, Math.PI * 2);
          ctx.fill();
        }
      },
    });
  }

  // 3D Forest Rest Area Picnic Shelters & Kiosks
  for (let i = 0; i < FOREST_REST_AREAS.length; i++) {
    const fra = FOREST_REST_AREAS[i];
    const d = Math.hypot(fra.shelterPos.x - camX, fra.shelterPos.y - camY);
    if (d > MAX_VIEW_DIST + 120) continue;
    const c = toCam(fra.shelterPos.x, fra.shelterPos.y);
    if (c.fwd < 10 || Math.abs(c.lat) > c.fwd * 1.35 + 120) continue;
    const isShelter = fra.kind === 'zajazd_lesny';
    const wHalf = isShelter ? 32 : 17;
    const hHalf = isShelter ? 20 : 10;
    const sRect: Rect = {
      x: fra.shelterPos.x - wHalf,
      y: fra.shelterPos.y - hHalf,
      w: wHalf * 2,
      h: hHalf * 2,
    };
    queue.push({
      depth: c.fwd,
      draw: () => {
        drawExtrudedRect3D(
          sRect,
          isShelter ? 44 : 34,
          isShelter ? '#9a3412' : '#78350f',
          '#5c3a21',
          '#452a16',
          isShelter ? '#fbbf24' : '#4ade80',
          isShelter ? `Zajazd Leśny` : `Parking Leśny`,
          false,
          d
        );
      },
    });
  }

  // Speed Limit Signs
  const candSigns = querySpeedSigns3D(camX, camY, MAX_VIEW_DIST);
  for (const sg of candSigns) {
    const c = toCam(sg.x, sg.y);
    if (c.fwd < 20 || c.fwd > 1050) continue;
    if (Math.abs(c.lat) > c.fwd * 1.1) continue;
    queue.push({
      depth: c.fwd,
      draw: () => {
        const pBase = proj(c.lat, 0, c.fwd);
        const pSign = proj(c.lat, 25, c.fwd);
        const rPx = Math.max(4, (7.5 / c.fwd) * focal);
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = Math.max(1, rPx * 0.22);
        ctx.beginPath();
        ctx.moveTo(pBase.x, pBase.y);
        ctx.lineTo(pSign.x, pSign.y);
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = '#dc2626';
        ctx.lineWidth = Math.max(1.5, rPx * 0.26);
        ctx.beginPath();
        ctx.arc(pSign.x, pSign.y, rPx, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        if (rPx >= 6.5) {
          ctx.fillStyle = '#0f172a';
          ctx.font = `900 ${Math.round(rPx * 0.95)}px monospace`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(String(sg.limitKmh), pSign.x, pSign.y + 0.5);
        }
      },
    });
  }

  // Speed Cameras (Fotoradary)
  const candCams = querySpeedCameras3D(camX, camY, MAX_VIEW_DIST);
  for (const sc of candCams) {
    const c = toCam(sc.x, sc.y);
    if (c.fwd < 20 || c.fwd > 1100) continue;
    if (Math.abs(c.lat) > c.fwd * 1.1) continue;
    queue.push({
      depth: c.fwd,
      draw: () => {
        const pBase = proj(c.lat, 0, c.fwd);
        const pBox = proj(c.lat, 28, c.fwd);
        const bw = Math.max(5, (10 / c.fwd) * focal);
        const bh = Math.max(7, (14 / c.fwd) * focal);
        ctx.strokeStyle = '#475569';
        ctx.lineWidth = Math.max(1.5, bw * 0.25);
        ctx.beginPath();
        ctx.moveTo(pBase.x, pBase.y);
        ctx.lineTo(pBox.x, pBox.y);
        ctx.stroke();
        ctx.fillStyle = '#facc15';
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 1;
        ctx.fillRect(pBox.x - bw / 2, pBox.y - bh / 2, bw, bh);
        ctx.strokeRect(pBox.x - bw / 2, pBox.y - bh / 2, bw, bh);
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.arc(pBox.x, pBox.y, Math.max(1.5, bw * 0.22), 0, Math.PI * 2);
        ctx.fill();
      },
    });
  }

  // Highway Toll Booths (Bramki A1/A2)
  for (const tb of WORLD_TOLL_BOOTHS) {
    const cx = tb.rect.x + tb.rect.w / 2;
    const cy = tb.rect.y + tb.rect.h / 2;
    const c = toCam(cx, cy);
    if (c.fwd < 25 || c.fwd > MAX_VIEW_DIST) continue;
    if (Math.abs(c.lat) > c.fwd * 1.25) continue;
    queue.push({
      depth: c.fwd,
      draw: () => {
        drawExtrudedRect3D(
          tb.rect,
          44,
          '#1e3a8a',
          '#1e40af',
          '#172554',
          '#facc15',
          `BRAMKA ${tb.highway} · ${tb.feePln} zł`,
          false,
          c.fwd
        );
      },
    });
  }

  // Road Events (Roboty / Awaria)
  for (const ev of WORLD_ROAD_EVENTS) {
    const c = toCam(ev.x, ev.y);
    if (c.fwd < 22 || c.fwd > 1050) continue;
    if (Math.abs(c.lat) > c.fwd * 1.1) continue;
    queue.push({
      depth: c.fwd,
      draw: () => {
        const p = proj(c.lat, 5, c.fwd);
        const s = Math.max(4, (11 / c.fwd) * focal);
        ctx.fillStyle = '#f97316';
        ctx.beginPath();
        ctx.moveTo(p.x, p.y - s);
        ctx.lineTo(p.x + s * 0.7, p.y + s * 0.5);
        ctx.lineTo(p.x - s * 0.7, p.y + s * 0.5);
        ctx.closePath();
        ctx.fill();
      },
    });
  }

  // Helper to render any 3D vehicle oriented by its true world angle
  const pushVehicle3D = (opts: {
    x: number;
    y: number;
    vehAngle: number;
    length: number;
    width: number;
    height: number;
    paintHex: string;
    braking?: boolean;
    isPolice?: boolean;
    isAmbulance?: boolean;
    isFireTruck?: boolean;
    sirenActive?: boolean;
    isBus?: boolean;
    busLine?: string;
    isTruck?: boolean;
    damageState?: VehicleDamageState | null;
  }) => {
    const c = toCam(opts.x, opts.y);
    if (c.fwd < 22 || c.fwd > MAX_VIEW_DIST) return;
    if (Math.abs(c.lat) > c.fwd * 1.18 + opts.length) return;

    queue.push({
      depth: c.fwd,
      draw: () => {
        const cosV = Math.cos(opts.vehAngle);
        const sinV = Math.sin(opts.vehAngle);
        const hl = opts.length * 0.5;
        const hw = opts.width * 0.5;
        const fCrush = Math.max(0, Math.min(100, opts.damageState?.frontCrushPct ?? 0)) / 100;
        const rCrush = Math.max(0, Math.min(100, opts.damageState?.rearCrushPct ?? 0)) / 100;
        const sCrush = Math.max(0, Math.min(100, opts.damageState?.sideCrushPct ?? 0)) / 100;
        const hitLeft = opts.damageState?.sideHitSide !== 'right';

        const frFwd = hl * (1 - fCrush * 0.55);
        const flFwd = hl * (1 - fCrush * 0.45);
        const rlFwd = -hl * (1 - rCrush * 0.5);
        const rrFwd = -hl * (1 - rCrush * 0.42);
        const frLat = hw * (1 - (!hitLeft ? sCrush * 0.65 : 0));
        const rrLat = hw * (1 - (!hitLeft ? sCrush * 0.55 : 0));
        const flLat = -hw * (1 - (hitLeft ? sCrush * 0.65 : 0));
        const rlLat = -hw * (1 - (hitLeft ? sCrush * 0.55 : 0));

        // 4 world base corners: front-right, front-left, rear-left, rear-right (with proportional crush)
        const cornersWorld: [number, number][] = [
          [opts.x + cosV * frFwd - sinV * frLat, opts.y + sinV * frFwd + cosV * frLat],
          [opts.x + cosV * flFwd - sinV * flLat, opts.y + sinV * flFwd + cosV * flLat],
          [opts.x + cosV * rlFwd - sinV * rlLat, opts.y + sinV * rlFwd + cosV * rlLat],
          [opts.x + cosV * rrFwd - sinV * rrLat, opts.y + sinV * rrFwd + cosV * rrLat],
        ];
        const camC = cornersWorld.map(([wx, wy]) => toCam(wx, wy));
        if (camC.some((pt) => pt.fwd < NEAR_Z)) return;

        // Ground shadow
        const shPts = camC.map((pt) => proj(pt.lat, 0.2, pt.fwd));
        ctx.fillStyle = 'rgba(0, 0, 0, 0.36)';
        ctx.beginPath();
        ctx.moveTo(shPts[0].x, shPts[0].y);
        ctx.lineTo(shPts[1].x, shPts[1].y);
        ctx.lineTo(shPts[2].x, shPts[2].y);
        ctx.lineTo(shPts[3].x, shPts[3].y);
        ctx.closePath();
        ctx.fill();

        const bodyH = opts.isBus || opts.isTruck ? opts.height * 0.85 : opts.height * 0.56;
        const darkF = lighting.phase === 'night' ? 0.58 : 1;
        const bodyPaint = shadeHex(opts.paintHex, darkF);
        const sidePaint = shadeHex(opts.paintHex, darkF * 0.78);

        // Side faces (0-1 = front, 1-2 = left side, 2-3 = rear, 3-0 = right side)
        const faces: Array<{ i0: number; i1: number; kind: 'front' | 'rear' | 'side' }> = [
          { i0: 0, i1: 1, kind: 'front' },
          { i0: 1, i1: 2, kind: 'side' },
          { i0: 2, i1: 3, kind: 'rear' },
          { i0: 3, i1: 0, kind: 'side' },
        ];

        for (const f of faces) {
          const a = camC[f.i0];
          const b = camC[f.i1];
          const cross = (b.lat - a.lat) * a.fwd - (b.fwd - a.fwd) * a.lat;
          // Note winding here: front-right -> front-left -> rear-left -> rear-right is CCW in screen coords;
          // let's check both signs via vector from center to face midpoint!
          const midLat = (a.lat + b.lat) * 0.5;
          const midFwd = (a.fwd + b.fwd) * 0.5;
          const edgeLat = b.lat - a.lat;
          const edgeFwd = b.fwd - a.fwd;
          // Check dot between outward normal and view vector (from cam to midpoint)
          const toCenterLat = c.lat - midLat;
          const toCenterFwd = c.fwd - midFwd;
          // Normal is perpendicular to edge; pick normal pointing away from vehicle center
          let nLat = -edgeFwd;
          let nFwd = edgeLat;
          if (nLat * toCenterLat + nFwd * toCenterFwd > 0) {
            nLat = -nLat;
            nFwd = -nFwd;
          }
          // Face is visible if normal points toward camera (0, 0)
          if (nLat * -midLat + nFwd * -midFwd <= 0 || Math.abs(cross) < 0.01) continue;

          const pB0 = proj(a.lat, 1.5, a.fwd);
          const pB1 = proj(b.lat, 1.5, b.fwd);
          const pT1 = proj(b.lat, bodyH, b.fwd);
          const pT0 = proj(a.lat, bodyH, a.fwd);

          ctx.beginPath();
          ctx.moveTo(pB0.x, pB0.y);
          ctx.lineTo(pB1.x, pB1.y);
          ctx.lineTo(pT1.x, pT1.y);
          ctx.lineTo(pT0.x, pT0.y);
          ctx.closePath();
          ctx.fillStyle = f.kind === 'side' ? sidePaint : bodyPaint;
          ctx.fill();
          ctx.strokeStyle = 'rgba(15, 23, 42, 0.45)';
          ctx.lineWidth = 1;
          ctx.stroke();

          // Upper cabin / glass for non-trucks
          if (!opts.isBus && !opts.isTruck) {
            const cT1 = proj(b.lat * 0.99 + c.lat * 0.01, opts.height, b.fwd * 0.99 + c.fwd * 0.01);
            const cT0 = proj(a.lat * 0.99 + c.lat * 0.01, opts.height, a.fwd * 0.99 + c.fwd * 0.01);
            ctx.beginPath();
            ctx.moveTo(pT0.x, pT0.y);
            ctx.lineTo(pT1.x, pT1.y);
            ctx.lineTo(cT1.x, cT1.y);
            ctx.lineTo(cT0.x, cT0.y);
            ctx.closePath();
            ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
            ctx.fill();
          }

          // Headlights on front, brake/tail lights on rear
          if (f.kind === 'front') {
            const hlL = proj(a.lat + (b.lat - a.lat) * 0.2, bodyH * 0.52, a.fwd + (b.fwd - a.fwd) * 0.2);
            const hlR = proj(a.lat + (b.lat - a.lat) * 0.8, bodyH * 0.52, a.fwd + (b.fwd - a.fwd) * 0.8);
            const lr = Math.max(1.8, (3.2 / c.fwd) * focal);
            ctx.fillStyle = '#fef9c3';
            ctx.beginPath();
            ctx.arc(hlL.x, hlL.y, lr, 0, Math.PI * 2);
            ctx.arc(hlR.x, hlR.y, lr, 0, Math.PI * 2);
            ctx.fill();
          } else if (f.kind === 'rear') {
            const tlL = proj(a.lat + (b.lat - a.lat) * 0.2, bodyH * 0.56, a.fwd + (b.fwd - a.fwd) * 0.2);
            const tlR = proj(a.lat + (b.lat - a.lat) * 0.8, bodyH * 0.56, a.fwd + (b.fwd - a.fwd) * 0.8);
            const lr = Math.max(1.8, (opts.braking ? 3.8 : 2.6) / c.fwd * focal);
            ctx.fillStyle = opts.braking ? '#ff2d2d' : '#dc2626';
            ctx.beginPath();
            ctx.arc(tlL.x, tlL.y, lr, 0, Math.PI * 2);
            ctx.arc(tlR.x, tlR.y, lr, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        // Roof cap
        const rPts = camC.map((pt) => proj(pt.lat, opts.isBus || opts.isTruck || opts.isAmbulance || opts.isFireTruck ? bodyH : opts.height, pt.fwd));
        ctx.fillStyle = opts.isPolice || opts.isAmbulance ? '#f8fafc' : opts.isFireTruck ? '#dc2626' : bodyPaint;
        ctx.beginPath();
        ctx.moveTo(rPts[0].x, rPts[0].y);
        ctx.lineTo(rPts[1].x, rPts[1].y);
        ctx.lineTo(rPts[2].x, rPts[2].y);
        ctx.lineTo(rPts[3].x, rPts[3].y);
        ctx.closePath();
        ctx.fill();

        // Emergency roof lightbar (Police / Ambulance ZRM / Fire Truck)
        if (opts.isPolice || opts.isAmbulance || opts.isFireTruck) {
          const roofY = opts.isAmbulance || opts.isFireTruck ? bodyH + 3 : opts.height + 3;
          const pRoof = proj(c.lat, roofY, c.fwd);
          const barR = Math.max(2.5, (5 / c.fwd) * focal);
          if (opts.sirenActive) {
            const flash = Math.floor(nowSec * 12) % 2 === 0;
            ctx.fillStyle = flash ? '#3b82f6' : opts.isPolice ? '#ef4444' : '#93c5fd';
            ctx.beginPath();
            ctx.arc(pRoof.x - barR * 0.6, pRoof.y, barR * 0.9, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = flash ? (opts.isPolice ? '#ef4444' : '#93c5fd') : '#3b82f6';
            ctx.beginPath();
            ctx.arc(pRoof.x + barR * 0.6, pRoof.y, barR * 0.9, 0, Math.PI * 2);
            ctx.fill();
          } else {
            ctx.fillStyle = 'rgba(29, 78, 216, 0.75)';
            ctx.fillRect(pRoof.x - barR * 1.15, pRoof.y - barR * 0.38, barR * 2.3, barR * 0.76);
            ctx.fillStyle = '#e2e8f0';
            ctx.fillRect(pRoof.x - barR * 0.45, pRoof.y - barR * 0.32, barR * 0.9, barR * 0.64);
          }
          if (opts.isAmbulance && c.fwd < 640) {
            ctx.font = '800 9px monospace';
            ctx.fillStyle = '#ef4444';
            ctx.textAlign = 'center';
            ctx.fillText('KARETKA ZRM', pRoof.x, pRoof.y - barR - 3);
          } else if (opts.isFireTruck && c.fwd < 640) {
            ctx.font = '800 9px monospace';
            ctx.fillStyle = '#fed7aa';
            ctx.textAlign = 'center';
            ctx.fillText('STRAŻ 998', pRoof.x, pRoof.y - barR - 3);
          }
        }

        // Bus route badge
        if (opts.isBus && opts.busLine && c.fwd < 620) {
          const pTop = proj(c.lat, opts.height + 6, c.fwd);
          ctx.font = '800 10px monospace';
          ctx.fillStyle = '#facc15';
          ctx.textAlign = 'center';
          ctx.fillText(`BUS ${opts.busLine}`, pTop.x, pTop.y);
        }
      },
    });
  };

  // Helper to render any 3D Motorcycle / Quad / E-Scooter with wheels, handlebars & helmeted rider
  const pushMotoOrQuad3D = (opts: {
    x: number;
    y: number;
    vehAngle: number;
    paintHex: string;
    motoCategory: MotoVehicleCategory;
    braking?: boolean;
    headlightsOn?: boolean;
    steerInput?: number;
    occupied?: boolean;
  }) => {
    const c = toCam(opts.x, opts.y);
    if (c.fwd < 18 || c.fwd > MAX_VIEW_DIST) return;
    if (Math.abs(c.lat) > c.fwd * 1.18 + 26) return;

    queue.push({
      depth: c.fwd,
      draw: () => {
        const cf = Math.cos(opts.vehAngle);
        const sf = Math.sin(opts.vehAngle);
        const cr = -sf;
        const sr = cf;
        const steer = Math.max(-1, Math.min(1, opts.steerInput ?? 0));
        const darkF = lighting.phase === 'night' ? 0.62 : 1;
        const paintMain = shadeHex(opts.paintHex || '#ef4444', darkF);
        const paintDark = shadeHex(opts.paintHex || '#ef4444', darkF * 0.72);
        const paintBright = shadeHex(opts.paintHex || '#ef4444', Math.min(1.15, darkF * 1.12));

        const lp = (fwd: number, lat: number, h: number): ScreenPt | null => {
          const wx = opts.x + cf * fwd + cr * lat;
          const wy = opts.y + sf * fwd + sr * lat;
          const cp = toCam(wx, wy);
          if (cp.fwd < NEAR_Z) return null;
          return proj(cp.lat, h, cp.fwd);
        };

        const fillPolyPts = (pts: Array<ScreenPt | null>, fill: string, stroke?: string, lw = 1) => {
          if (pts.some((p) => p === null)) return;
          const valid = pts as ScreenPt[];
          if (valid.length < 3) return;
          ctx.beginPath();
          ctx.moveTo(valid[0].x, valid[0].y);
          for (let i = 1; i < valid.length; i++) ctx.lineTo(valid[i].x, valid[i].y);
          ctx.closePath();
          ctx.fillStyle = fill;
          ctx.fill();
          if (stroke) {
            ctx.strokeStyle = stroke;
            ctx.lineWidth = lw;
            ctx.stroke();
          }
        };

        const drawBox3D = (
          f0: number,
          f1: number,
          l0: number,
          l1: number,
          h0: number,
          h1: number,
          topFill: string,
          sideFill: string,
          frontRearFill: string
        ) => {
          const bFR = lp(f1, l1, h0);
          const bFL = lp(f1, l0, h0);
          const bRL = lp(f0, l0, h0);
          const bRR = lp(f0, l1, h0);
          const tFR = lp(f1, l1, h1);
          const tFL = lp(f1, l0, h1);
          const tRL = lp(f0, l0, h1);
          const tRR = lp(f0, l1, h1);
          // Determine side visibility using local cam coords
          const cCenter = toCam(
            opts.x + cf * ((f0 + f1) * 0.5),
            opts.y + sf * ((f0 + f1) * 0.5)
          );
          const fFront = toCam(opts.x + cf * f1, opts.y + sf * f1);
          const fRear = toCam(opts.x + cf * f0, opts.y + sf * f0);
          const fLeft = toCam(opts.x + cr * l0, opts.y + sr * l0);
          const fRight = toCam(opts.x + cr * l1, opts.y + sr * l1);
          if (fFront.fwd < cCenter.fwd) fillPolyPts([bFR, bFL, tFL, tFR], frontRearFill);
          if (fRear.fwd < cCenter.fwd) fillPolyPts([bRL, bRR, tRR, tRL], frontRearFill);
          if (fLeft.fwd < cCenter.fwd) fillPolyPts([bFL, bRL, tRL, tFL], sideFill);
          if (fRight.fwd < cCenter.fwd) fillPolyPts([bRR, bFR, tFR, tRR], sideFill);
          fillPolyPts([tFR, tFL, tRL, tRR], topFill, 'rgba(15,23,42,0.35)', 0.9);
        };

        const drawLine3D = (
          a: ScreenPt | null,
          b: ScreenPt | null,
          color: string,
          widthPx: number
        ) => {
          if (!a || !b) return;
          ctx.strokeStyle = color;
          ctx.lineWidth = widthPx;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        };

        const scalePx = Math.max(0.5, focal / Math.max(18, c.fwd));

        if (opts.motoCategory === 'quad') {
          // 1. Ground shadow
          fillPolyPts(
            [lp(18, 12.5, 0.2), lp(18, -12.5, 0.2), lp(-18, -12.5, 0.2), lp(-18, 12.5, 0.2)],
            'rgba(0,0,0,0.38)'
          );

          // 2. 4 Wide knobby ATV wheels (drawn in depth order)
          const wheelOrder: Array<{ wf: number; wl: number; isFront: boolean }> = [
            { wf: 11, wl: -9.5, isFront: true },
            { wf: 11, wl: 9.5, isFront: true },
            { wf: -11, wl: -9.5, isFront: false },
            { wf: -11, wl: 9.5, isFront: false },
          ].sort((a, b) => {
            const ca = toCam(opts.x + cf * a.wf + cr * a.wl, opts.y + sf * a.wf + sr * a.wl);
            const cb = toCam(opts.x + cf * b.wf + cr * b.wl, opts.y + sf * b.wf + sr * b.wl);
            return cb.fwd - ca.fwd;
          });
          for (const w of wheelOrder) {
            const steerShift = w.isFront ? steer * 0.9 : 0;
            // Suspension wishbone arm
            drawLine3D(
              lp(w.wf, 0, 5.2),
              lp(w.wf, w.wl, 4.2),
              '#334155',
              Math.max(1.5, 1.4 * scalePx)
            );
            drawBox3D(
              w.wf - 4.2,
              w.wf + 4.2,
              w.wl - 2.3 + steerShift,
              w.wl + 2.3 + steerShift,
              0,
              8.4,
              '#111827',
              '#1e293b',
              '#090d16'
            );
          }

          // 3. Lower chassis / engine block
          drawBox3D(-12, 12, -5.2, 5.2, 3.6, 8.6, '#1e293b', '#0f172a', '#0f172a');

          // 4. Painted Flared ATV Fenders & Nose Shroud
          drawBox3D(-16, -4, -10.5, 10.5, 7.6, 10.4, paintMain, paintDark, paintDark); // rear fenders
          drawBox3D(-4, 9, -5.0, 5.0, 8.6, 11.8, paintMain, paintDark, paintMain); // central tank/shroud
          drawBox3D(6, 16.5, -10.5, 10.5, 7.6, 10.8, paintMain, paintDark, paintMain); // front fenders

          // 5. Steel Front Bullbar & Rear Cargo Rack
          const rackW = Math.max(1.4, 1.2 * scalePx);
          drawLine3D(lp(-16, -8.5, 10.8), lp(-16, 8.5, 10.8), '#475569', rackW);
          drawLine3D(lp(-16, -8.5, 10.8), lp(-10, -8.5, 10.8), '#475569', rackW);
          drawLine3D(lp(-16, 8.5, 10.8), lp(-10, 8.5, 10.8), '#475569', rackW);
          drawLine3D(lp(16.5, -7.2, 6.2), lp(18.2, -7.2, 9.8), '#334155', rackW);
          drawLine3D(lp(16.5, 7.2, 6.2), lp(18.2, 7.2, 9.8), '#334155', rackW);
          drawLine3D(lp(18.2, -7.2, 9.8), lp(18.2, 7.2, 9.8), '#64748b', rackW);

          // 6. Straddle Saddle
          drawBox3D(-10, 2.5, -3.5, 3.5, 11.2, 13.0, '#18181b', '#090d16', '#090d16');

          // 7. Twin Front Headlights & Rear Brake/Tail Light
          if (opts.headlightsOn) {
            const hlL = lp(16.8, -5.5, 9.2);
            const hlR = lp(16.8, 5.5, 9.2);
            const hr = Math.max(1.8, 1.5 * scalePx);
            ctx.fillStyle = '#fef9c3';
            if (hlL) {
              ctx.beginPath();
              ctx.arc(hlL.x, hlL.y, hr, 0, Math.PI * 2);
              ctx.fill();
            }
            if (hlR) {
              ctx.beginPath();
              ctx.arc(hlR.x, hlR.y, hr, 0, Math.PI * 2);
              ctx.fill();
            }
          }
          const tailPt = lp(-16.4, 0, 9.2);
          if (tailPt) {
            const tw = Math.max(3, 3.2 * scalePx);
            const th = Math.max(1.8, 1.5 * scalePx);
            ctx.fillStyle = opts.braking ? '#ff2d2d' : '#dc2626';
            ctx.fillRect(tailPt.x - tw * 0.5, tailPt.y - th * 0.5, tw, th);
          }

          // 8. Steering Stem & Wide ATV Handlebars
          const barL = lp(7.5 - steer * 1.4, -9.2, 15.8);
          const barC = lp(7.8, 0, 15.5);
          const barR = lp(7.5 + steer * 1.4, 9.2, 15.8);
          drawLine3D(lp(7.8, 0, 11.5), barC, '#64748b', Math.max(1.8, 1.5 * scalePx));
          drawLine3D(barL, barC, '#e2e8f0', Math.max(2.0, 1.6 * scalePx));
          drawLine3D(barC, barR, '#e2e8f0', Math.max(2.0, 1.6 * scalePx));

          // 9. ATV Rider with Helmet
          if (opts.occupied !== false) {
            // Legs straddling chassis
            drawLine3D(lp(-2, -3.5, 12.2), lp(1, -6.5, 5.5), '#0f172a', Math.max(2.5, 2.2 * scalePx));
            drawLine3D(lp(-2, 3.5, 12.2), lp(1, 6.5, 5.5), '#0f172a', Math.max(2.5, 2.2 * scalePx));
            // Torso jacket
            drawBox3D(-5, 0.5, -4.4, 4.4, 12.6, 19.6, '#1e293b', '#0f172a', '#1e293b');
            // Arms to grips
            drawLine3D(lp(-0.5, -4.4, 18.6), barL, '#334155', Math.max(2, 1.8 * scalePx));
            drawLine3D(lp(-0.5, 4.4, 18.6), barR, '#334155', Math.max(2, 1.8 * scalePx));
            // Helmet
            const hPt = lp(0.2, steer * 0.8, 22.0);
            if (hPt) {
              const hr = Math.max(3.5, 2.9 * scalePx);
              ctx.fillStyle = paintBright;
              ctx.beginPath();
              ctx.arc(hPt.x, hPt.y, hr, 0, Math.PI * 2);
              ctx.fill();
              ctx.strokeStyle = '#0f172a';
              ctx.lineWidth = 1.1;
              ctx.stroke();
              // Visor band
              ctx.fillStyle = '#020617';
              ctx.fillRect(hPt.x - hr * 0.65, hPt.y - hr * 0.2, hr * 1.3, hr * 0.45);
            }
          }
          return;
        }

        if (opts.motoCategory === 'escooter') {
          fillPolyPts(
            [lp(13, 4, 0.2), lp(13, -4, 0.2), lp(-13, -4, 0.2), lp(-13, 4, 0.2)],
            'rgba(0,0,0,0.32)'
          );
          drawBox3D(-13, -8, -1.3, 1.3, 0, 4.2, '#090d16', '#090d16', '#090d16');
          drawBox3D(7, 12, -1.3, 1.3, 0, 4.2, '#090d16', '#090d16', '#090d16');
          drawBox3D(-10, 9, -2.2, 2.2, 2.2, 3.6, paintMain, '#1e293b', '#0f172a');
          const stemTop = lp(8.5, 0, 16.5);
          drawLine3D(lp(9.5, 0, 3.6), stemTop, '#cbd5e1', Math.max(1.8, 1.4 * scalePx));
          drawLine3D(
            lp(8.5 - steer * 0.8, -5.2, 16.5),
            lp(8.5 + steer * 0.8, 5.2, 16.5),
            '#e2e8f0',
            Math.max(1.8, 1.4 * scalePx)
          );
          if (opts.occupied !== false) {
            drawBox3D(-2.5, 2.0, -3.0, 3.0, 3.6, 20.0, '#1e293b', '#0f172a', '#1e293b');
            const hPt = lp(0.5, 0, 22.5);
            if (hPt) {
              const hr = Math.max(3, 2.4 * scalePx);
              ctx.fillStyle = paintBright;
              ctx.beginPath();
              ctx.arc(hPt.x, hPt.y, hr, 0, Math.PI * 2);
              ctx.fill();
            }
          }
          return;
        }

        // Motorcycle / Motocross / Enduro / E-Cross
        const leanLat = Math.max(-2.6, Math.min(2.6, steer * 2.3));
        const isElectricMoto = opts.motoCategory === 'electric_cross';
        const isOffroad =
          opts.motoCategory === 'motocross' ||
          opts.motoCategory === 'enduro' ||
          opts.motoCategory === 'electric_cross';

        // 1. Ground shadow
        fillPolyPts(
          [lp(17, 5.2, 0.2), lp(17, -5.2, 0.2), lp(-17, -5.2, 0.2), lp(-17, 5.2, 0.2)],
          'rgba(0,0,0,0.36)'
        );

        // 2. Rear & Front Tires
        drawBox3D(-15, -5.5, -1.8, 1.8, 0, 8.6, '#090d16', '#18181b', '#090d16'); // rear tire
        drawBox3D(
          6,
          15.5,
          -1.5 + steer * 0.9,
          1.5 + steer * 0.9,
          0,
          8.6,
          '#090d16',
          '#18181b',
          '#090d16'
        ); // front tire

        // 3. Exhaust Muffler (ICE bikes)
        if (!isElectricMoto) {
          drawBox3D(-13, -1, 2.1, 3.4, 4.0, 6.0, '#94a3b8', '#64748b', '#475569');
        }

        // 4. Frame & Engine Core
        drawBox3D(-6, 7, -2.5 + leanLat * 0.25, 2.5 + leanLat * 0.25, 3.5, 9.6, '#1e293b', '#0f172a', '#111827');

        // 5. Tail Cowl, Painted Fuel Tank & Front Fairing / Mudguard
        drawBox3D(
          -14.5,
          -5.5,
          -2.4 + leanLat * 0.4,
          2.4 + leanLat * 0.4,
          8.8,
          11.8,
          paintMain,
          paintDark,
          paintDark
        ); // rear tail
        drawBox3D(
          -1.5,
          7.5,
          -3.1 + leanLat * 0.45,
          3.1 + leanLat * 0.45,
          9.6,
          13.4,
          paintMain,
          paintDark,
          paintMain
        ); // sculpted fuel tank
        drawBox3D(
          6.5,
          13.5,
          -2.6 + leanLat * 0.45,
          2.6 + leanLat * 0.45,
          8.6,
          isOffroad ? 12.2 : 14.2,
          paintMain,
          paintDark,
          paintMain
        ); // front cowl/fender

        // Aero Windscreen on street motorcycles
        if (!isOffroad) {
          drawBox3D(
            7.5,
            10.5,
            -2.1 + leanLat * 0.55,
            2.1 + leanLat * 0.55,
            14.2,
            16.8,
            'rgba(15,23,42,0.85)',
            'rgba(30,41,59,0.85)',
            'rgba(15,23,42,0.9)'
          );
        }

        // 6. Rider Saddle
        drawBox3D(
          -9.5,
          -1.0,
          -2.2 + leanLat * 0.4,
          2.2 + leanLat * 0.4,
          10.8,
          12.4,
          '#18181b',
          '#090d16',
          '#090d16'
        );

        // 7. Front Fork Tubes & Wide Handlebars
        drawLine3D(
          lp(9.5, -1.7 + leanLat * 0.3, 4.2),
          lp(7.8, -1.7 + leanLat * 0.55, 14.6),
          '#cbd5e1',
          Math.max(1.4, 1.1 * scalePx)
        );
        drawLine3D(
          lp(9.5, 1.7 + leanLat * 0.3, 4.2),
          lp(7.8, 1.7 + leanLat * 0.55, 14.6),
          '#cbd5e1',
          Math.max(1.4, 1.1 * scalePx)
        );
        const mBarL = lp(7.2 - steer * 1.3, -7.2 + leanLat * 0.58, 14.8);
        const mBarC = lp(7.6, leanLat * 0.58, 14.8);
        const mBarR = lp(7.2 + steer * 1.3, 7.2 + leanLat * 0.58, 14.8);
        drawLine3D(mBarL, mBarC, '#e2e8f0', Math.max(2, 1.5 * scalePx));
        drawLine3D(mBarC, mBarR, '#e2e8f0', Math.max(2, 1.5 * scalePx));

        // 8. Rear Brake/Tail Light + License Plate + Headlight
        const mTail = lp(-14.7, leanLat * 0.4, 10.6);
        if (mTail) {
          const tw = Math.max(2.6, 2.4 * scalePx);
          const th = Math.max(1.6, 1.4 * scalePx);
          ctx.fillStyle = opts.braking ? '#ff2d2d' : '#dc2626';
          ctx.fillRect(mTail.x - tw * 0.5, mTail.y - th * 0.5, tw, th);
        }
        const mPlate = lp(-14.9, leanLat * 0.35, 8.2);
        if (mPlate) {
          const pw = Math.max(2.6, 2.3 * scalePx);
          const ph = Math.max(1.8, 1.6 * scalePx);
          ctx.fillStyle = '#f8fafc';
          ctx.fillRect(mPlate.x - pw * 0.5, mPlate.y - ph * 0.5, pw, ph);
        }
        if (opts.headlightsOn) {
          const mHead = lp(13.8, leanLat * 0.45, 11.4);
          if (mHead) {
            ctx.fillStyle = '#fef9c3';
            ctx.beginPath();
            ctx.arc(mHead.x, mHead.y, Math.max(2.0, 1.7 * scalePx), 0, Math.PI * 2);
            ctx.fill();
          }
        }

        // 9. Rider with Helmet
        if (opts.occupied !== false) {
          // Legs gripping tank
          drawLine3D(
            lp(-3.5, -2.5 + leanLat * 0.4, 11.5),
            lp(-1.5, -3.2 + leanLat * 0.2, 5.2),
            '#0f172a',
            Math.max(2.3, 2.0 * scalePx)
          );
          drawLine3D(
            lp(-3.5, 2.5 + leanLat * 0.4, 11.5),
            lp(-1.5, 3.2 + leanLat * 0.2, 5.2),
            '#0f172a',
            Math.max(2.3, 2.0 * scalePx)
          );
          // Armored riding jacket torso
          drawBox3D(
            -6.2,
            -0.5,
            -3.6 + leanLat * 0.72,
            3.6 + leanLat * 0.72,
            11.8,
            19.2,
            '#1e293b',
            '#0f172a',
            '#1e293b'
          );
          // Arms reaching to handlebar grips
          drawLine3D(
            lp(-1.2, -3.6 + leanLat * 0.72, 18.2),
            mBarL,
            '#334155',
            Math.max(2, 1.7 * scalePx)
          );
          drawLine3D(
            lp(-1.2, 3.6 + leanLat * 0.72, 18.2),
            mBarR,
            '#334155',
            Math.max(2, 1.7 * scalePx)
          );
          // Full-face / MX Helmet
          const helmPt = lp(0.2, leanLat * 0.92, 21.4);
          if (helmPt) {
            const hr = Math.max(3.4, 2.8 * scalePx);
            ctx.fillStyle = paintBright;
            ctx.beginPath();
            ctx.arc(helmPt.x, helmPt.y, hr, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#0f172a';
            ctx.lineWidth = 1.1;
            ctx.stroke();
            ctx.fillStyle = '#020617';
            ctx.fillRect(helmPt.x - hr * 0.65, helmPt.y - hr * 0.2, hr * 1.3, hr * 0.45);
          }
        }
      },
    });
  };

  // Player's own 3D vehicle when in Exterior (ZEWNĘTRZNY) chase camera mode
  if (viewMode === 'exterior') {
    const customExtImg = camState.customTopDownImg;
    if (customExtImg && customExtImg.complete && customExtImg.naturalWidth > 0) {
      const c = toCam(camState.x, camState.y);
      if (c.fwd >= NEAR_Z) {
        queue.push({
          depth: c.fwd,
          draw: () => {
            const pBase = proj(c.lat, 0.2, c.fwd);
            const halfWorldW = camState.isMoto ? 14 : 26;
            const pSide = proj(c.lat + halfWorldW, 0.2, c.fwd);
            const rotDeg = camState.customTopDownRotationDeg ?? 0;
            const isQuarterTurn = rotDeg % 180 !== 0;
            const natW = Math.max(1, customExtImg.naturalWidth);
            const natH = Math.max(1, customExtImg.naturalHeight);
            const effW = isQuarterTurn ? natH : natW;
            const effH = isQuarterTurn ? natW : natH;
            const screenW = Math.max(54, Math.abs(pSide.x - pBase.x) * 2);
            const screenH = Math.max(36, Math.min(chH * 0.44, screenW * (effH / effW)));
            const drawW = isQuarterTurn ? screenH : screenW;
            const drawH = isQuarterTurn ? screenW : screenH;
            const centerX = pBase.x;
            const centerY = pBase.y - screenH * 0.44;

            // Soft ground contact shadow beneath the photo vehicle
            ctx.save();
            ctx.translate(centerX, pBase.y + 4);
            ctx.scale(1, 0.34);
            const shGrad = ctx.createRadialGradient(0, 0, screenW * 0.1, 0, 0, screenW * 0.62);
            shGrad.addColorStop(0, 'rgba(0, 0, 0, 0.42)');
            shGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
            ctx.fillStyle = shGrad;
            ctx.beginPath();
            ctx.arc(0, 0, screenW * 0.62, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();

            ctx.save();
            ctx.translate(centerX, centerY);
            if (rotDeg !== 0) {
              ctx.rotate((rotDeg * Math.PI) / 180);
            }
            ctx.drawImage(customExtImg, -drawW / 2, -drawH / 2, drawW, drawH);
            ctx.restore();

            if (camState.braking) {
              ctx.fillStyle = 'rgba(239, 68, 68, 0.42)';
              ctx.beginPath();
              ctx.arc(centerX - screenW * 0.32, centerY + screenH * 0.24, 9, 0, Math.PI * 2);
              ctx.arc(centerX + screenW * 0.32, centerY + screenH * 0.24, 9, 0, Math.PI * 2);
              ctx.fill();
            }
          },
        });
      }
    } else if (camState.isMoto) {
      pushMotoOrQuad3D({
        x: camState.x,
        y: camState.y,
        vehAngle: camState.angle,
        paintHex: camState.playerCarPaintHex || '#ef4444',
        motoCategory: camState.motoCategory || 'motorcycle_brand',
        braking: camState.braking,
        headlightsOn: camState.headlightsMode !== 'off',
        steerInput: camState.steerInput,
        occupied: true,
      });
    } else {
      const isTruck = Boolean(camState.playerCarIsTruck);
      pushVehicle3D({
        x: camState.x,
        y: camState.y,
        vehAngle: camState.angle + camState.steerInput * 0.04,
        length: isTruck ? 74 : 52,
        width: isTruck ? 26 : 24,
        height: isTruck ? 29 : 16,
        paintHex: camState.playerCarPaintHex || '#ef4444',
        braking: camState.braking,
        isTruck,
        damageState: camState.damageState ?? null,
      });
    }
  }

  // Traffic cars & motorcycles
  for (const tc of trafficCars) {
    const tAngle =
      typeof tc.customAngle === 'number'
        ? tc.customAngle
        : tc.axis === 'ns'
          ? tc.lane === 0
            ? -Math.PI / 2
            : Math.PI / 2
          : tc.lane === 0
            ? Math.PI
            : 0;
    if (tc.vehicleKind === 'motorcycle') {
      pushMotoOrQuad3D({
        x: tc.x,
        y: tc.y,
        vehAngle: tAngle,
        paintHex: tc.paintHex || '#ef4444',
        motoCategory: 'motorcycle_brand',
        braking: tc.braking,
        headlightsOn: lighting.headlightsOn,
        occupied: !tc.abandonedForPlayer,
      });
      continue;
    }
    const isTruck =
      Boolean(tc.trailerHex) ||
      (tc.length || 0) >= 68 ||
      tc.vehicleKind === 'bus' ||
      tc.vehicleKind === 'van' ||
      tc.vehicleKind === 'municipal';
    pushVehicle3D({
      x: tc.x,
      y: tc.y,
      vehAngle: tAngle,
      length: tc.length || 52,
      width: tc.width || 24,
      height: isTruck ? 28 : 15.5,
      paintHex: tc.paintHex || '#64748b',
      braking: tc.braking,
      isTruck,
      damageState: tc.damageState ?? null,
    });
  }

  // City buses
  for (const bus of cityBuses) {
    pushVehicle3D({
      x: bus.x,
      y: bus.y,
      vehAngle: bus.angle,
      length: 98,
      width: 28,
      height: 31,
      paintHex: bus.paintHex || '#eab308',
      braking: bus.doorsOpen,
      isBus: true,
      busLine: bus.lineNumber,
    });
  }

  // Police patrol
  if (policePatrol.active) {
    const pAngle =
      policePatrol.angle ??
      (policePatrol.lane === 0 ? Math.PI : 0);
    pushVehicle3D({
      x: policePatrol.x,
      y: policePatrol.y,
      vehAngle: pAngle,
      length:
        policePatrol.vehicleVariant === 'man_tge'
          ? 64
          : policePatrol.vehicleVariant === 'crafter'
            ? 59
            : 54,
      width:
        policePatrol.vehicleVariant === 'man_tge' || policePatrol.vehicleVariant === 'crafter'
          ? 26
          : 24,
      height:
        policePatrol.vehicleVariant === 'man_tge' || policePatrol.vehicleVariant === 'crafter'
          ? 21
          : 16,
      paintHex: '#1e3a8a',
      isPolice: true,
      sirenActive: Boolean(policePatrol.sirenActive),
    });
  }

  // Stationary Police Radar Patrol Cars
  for (const spot of WORLD_POLICE_RADAR_SPOTS) {
    pushVehicle3D({
      x: spot.carX,
      y: spot.carY,
      vehAngle: spot.carAngle,
      length: 54,
      width: 24,
      height: 16,
      paintHex: '#1e3a8a',
      isPolice: true,
      sirenActive: false,
    });
  }

  // Uber / Partner / Family / Private Chauffeur vehicle
  if (uber.active) {
    pushVehicle3D({
      x: uber.x,
      y: uber.y,
      vehAngle: uber.angle,
      length: uber.isChauffeurRide ? 58 : 50,
      width: uber.isChauffeurRide ? 25 : 23,
      height: 15.5,
      paintHex: uber.isChauffeurRide
        ? uber.paintHex || '#0f172a'
        : uber.isPartnerRide
          ? uber.paintHex || '#9f1239'
          : uber.isFamilyRide
            ? uber.paintHex || '#334155'
            : '#e2e8f0',
    });
  }

  // Parked cars
  for (const pc of parkedCars) {
    pushVehicle3D({
      x: pc.x,
      y: pc.y,
      vehAngle: pc.facingAngle,
      length: Math.max(pc.w, pc.h),
      width: Math.min(pc.w, pc.h),
      height: 15,
      paintHex: pc.paintHex || '#475569',
    });
  }

  // Active Street Race Rival Car
  if (streetRaceVisual) {
    pushVehicle3D({
      x: streetRaceVisual.rivalX,
      y: streetRaceVisual.rivalY,
      vehAngle: streetRaceVisual.rivalAngle,
      length: 58,
      width: 29,
      height: 15,
      paintHex: streetRaceVisual.rivalPaintHex || '#ef4444',
    });
  }

  // Off-City Race Track AI Participant Cars
  if (raceTrackVisual && raceTrackVisual.aiRacers.length > 0) {
    for (const ai of raceTrackVisual.aiRacers) {
      pushVehicle3D({
        x: ai.x,
        y: ai.y,
        vehAngle: ai.angle,
        length: 58,
        width: 29,
        height: 15,
        paintHex: ai.paintHex || '#f59e0b',
      });
    }
  }

  // PKP Trains
  for (const tr of liveTrains) {
    for (const car of tr.cars) {
      pushVehicle3D({
        x: car.x,
        y: car.y,
        vehAngle: car.angle,
        length: car.length,
        width: car.width,
        height: 36,
        paintHex: car.isLead ? '#1d4ed8' : '#e2e8f0',
        isTruck: true,
      });
    }
  }

  // Live Road Accident Emergency Services & Witnesses in 3D
  if (accidentSceneVisual) {
    for (const resp of accidentSceneVisual.responders) {
      if (resp.kind === 'police' && accidentSceneVisual.policeCalled) {
        pushVehicle3D({
          x: resp.x,
          y: resp.y,
          vehAngle: resp.angle,
          length: 54,
          width: 24,
          height: 16,
          paintHex: '#1e3a8a',
          isPolice: true,
          sirenActive: true,
        });
      } else if (resp.kind === 'ambulance' && accidentSceneVisual.ambulanceCalled) {
        pushVehicle3D({
          x: resp.x,
          y: resp.y,
          vehAngle: resp.angle,
          length: 62,
          width: 26,
          height: 24,
          paintHex: '#f8fafc',
          isAmbulance: true,
          sirenActive: true,
        });
      } else if (resp.kind === 'fire' && accidentSceneVisual.fireCalled) {
        pushVehicle3D({
          x: resp.x,
          y: resp.y,
          vehAngle: resp.angle,
          length: 78,
          width: 28,
          height: 30,
          paintHex: '#dc2626',
          isFireTruck: true,
          sirenActive: true,
        });
      }
    }

    for (const wit of accidentSceneVisual.witnesses) {
      const cw = toCam(wit.x, wit.y);
      if (cw.fwd < 18 || cw.fwd > 760) continue;
      if (Math.abs(cw.lat) > cw.fwd * 1.1) continue;
      queue.push({
        depth: cw.fwd,
        draw: () => {
          const pFoot = proj(cw.lat, 0, cw.fwd);
          const pHead = proj(cw.lat, 14, cw.fwd);
          const hPx = Math.max(3.5, pFoot.y - pHead.y);
          const wPx = Math.max(2, hPx * 0.36);
          ctx.fillStyle = wit.shirtHex;
          ctx.fillRect(pHead.x - wPx / 2, pHead.y + hPx * 0.25, wPx, hPx * 0.45);
          ctx.fillStyle = '#1e293b';
          ctx.fillRect(pHead.x - wPx * 0.4, pHead.y + hPx * 0.7, wPx * 0.8, hPx * 0.3);
          ctx.fillStyle = wit.headHex;
          ctx.beginPath();
          ctx.arc(pHead.x, pHead.y + hPx * 0.14, Math.max(1.4, wPx * 0.42), 0, Math.PI * 2);
          ctx.fill();
        },
      });
    }
  }

  // Pedestrians (adults & daytime walking children with school backpacks)
  for (const ped of pedestrians) {
    const c = toCam(ped.x, ped.y);
    if (c.fwd < 18 || c.fwd > 760) continue;
    if (Math.abs(c.lat) > c.fwd * 1.1) continue;
    const isChild = isChildPedestrian(ped);
    const heightUnits = isChild ? 9.4 : 14;
    queue.push({
      depth: c.fwd,
      draw: () => {
        const pFoot = proj(c.lat, 0, c.fwd);
        const pHead = proj(c.lat, heightUnits, c.fwd);
        const hPx = Math.max(3.5, pFoot.y - pHead.y);
        const wPx = Math.max(2, hPx * (isChild ? 0.39 : 0.36));
        if (isChild) {
          ctx.fillStyle = ped.backpackHex || '#f97316';
          ctx.fillRect(pHead.x - wPx * 0.65, pHead.y + hPx * 0.27, wPx * 0.32, hPx * 0.34);
        }
        // Body
        ctx.fillStyle = ped.shirtHex || '#38bdf8';
        ctx.fillRect(pHead.x - wPx / 2, pHead.y + hPx * 0.25, wPx, hPx * 0.45);
        // Legs
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(pHead.x - wPx * 0.4, pHead.y + hPx * 0.7, wPx * 0.8, hPx * 0.3);
        // Head
        ctx.fillStyle = ped.headHex || '#f1c27d';
        ctx.beginPath();
        ctx.arc(pHead.x, pHead.y + hPx * 0.14, Math.max(1.4, wPx * 0.42), 0, Math.PI * 2);
        ctx.fill();
      },
    });
  }

  // Cyclists & Parked Bikes
  for (const cyc of cyclists) {
    const c = toCam(cyc.x, cyc.y);
    if (c.fwd < 18 || c.fwd > 820) continue;
    if (Math.abs(c.lat) > c.fwd * 1.1) continue;
    queue.push({
      depth: c.fwd,
      draw: () => {
        const pFoot = proj(c.lat, 0, c.fwd);
        const pTop = proj(c.lat, 14.5, c.fwd);
        const hPx = Math.max(4, pFoot.y - pTop.y);
        ctx.fillStyle = cyc.frameColor || '#10b981';
        ctx.fillRect(pTop.x - hPx * 0.22, pTop.y + hPx * 0.45, hPx * 0.44, hPx * 0.45);
        ctx.fillStyle = cyc.helmetHex || '#e2e8f0';
        ctx.beginPath();
        ctx.arc(pTop.x, pTop.y + hPx * 0.16, Math.max(1.8, hPx * 0.16), 0, Math.PI * 2);
        ctx.fill();
      },
    });
  }
  for (const pb of parkedBikes) {
    if (pb.stolen) continue;
    const c = toCam(pb.x, pb.y);
    if (c.fwd < 20 || c.fwd > 520) continue;
    if (Math.abs(c.lat) > c.fwd * 1.1) continue;
    queue.push({
      depth: c.fwd,
      draw: () => {
        const pFoot = proj(c.lat, 0, c.fwd);
        const pTop = proj(c.lat, 9, c.fwd);
        const hPx = Math.max(3, pFoot.y - pTop.y);
        ctx.strokeStyle = pb.frameColor || '#38bdf8';
        ctx.lineWidth = Math.max(1.5, hPx * 0.18);
        ctx.beginPath();
        ctx.moveTo(pFoot.x - hPx * 0.3, pFoot.y);
        ctx.lineTo(pFoot.x + hPx * 0.3, pTop.y);
        ctx.stroke();
      },
    });
  }

  // MORD 3D Traffic Cones & Limit Poles (Sorted in painter queue)
  if (nearMordYard) {
    for (const cone of MORD_LUK_CONES) {
      const c = toCam(cone.x, cone.y);
      if (c.fwd < NEAR_Z || c.fwd > 760) continue;
      if (Math.abs(c.lat) > c.fwd * 1.35) continue;
      queue.push({
        depth: c.fwd,
        draw: () => {
          const pBase = proj(c.lat, 0, c.fwd);
          const coneH = cone.kind === 'stop_limit' ? 15.5 : 10.5;
          const pTop = proj(c.lat, coneH, c.fwd);
          const hPx = Math.max(4, pBase.y - pTop.y);
          const wPx = Math.max(3.5, hPx * (cone.kind === 'stop_limit' ? 0.34 : 0.78));
          // Ground shadow
          ctx.fillStyle = 'rgba(0,0,0,0.35)';
          ctx.beginPath();
          ctx.ellipse(pBase.x, pBase.y + 1, wPx * 0.68, Math.max(1.5, wPx * 0.24), 0, 0, Math.PI * 2);
          ctx.fill();
          // Cone body
          ctx.fillStyle = cone.kind === 'stop_limit' ? '#ef4444' : '#f97316';
          ctx.beginPath();
          ctx.moveTo(pBase.x - wPx / 2, pBase.y);
          ctx.lineTo(pTop.x - wPx * 0.14, pTop.y);
          ctx.lineTo(pTop.x + wPx * 0.14, pTop.y);
          ctx.lineTo(pBase.x + wPx / 2, pBase.y);
          ctx.closePath();
          ctx.fill();
          // Reflective white stripe
          ctx.fillStyle = '#f8fafc';
          ctx.fillRect(
            pBase.x - wPx * 0.28,
            pTop.y + hPx * 0.36,
            wPx * 0.56,
            Math.max(1.5, hPx * 0.22)
          );
        },
      });
    }
  }

  // Active Street Race Checkpoint / Finish Beacon in 3D view
  if (streetRaceVisual) {
    const c = toCam(streetRaceVisual.checkpointX, streetRaceVisual.checkpointY);
    if (c.fwd >= 14 && c.fwd <= MAX_VIEW_DIST + 750 && Math.abs(c.lat) < c.fwd * 1.45) {
      queue.push({
        depth: c.fwd,
        draw: () => {
          const pB = proj(c.lat, 0, c.fwd);
          const pT = proj(c.lat, 170, c.fwd);
          const colRgb = streetRaceVisual.isFinish ? '250, 204, 21' : '244, 63, 94';
          const grad = ctx.createLinearGradient(0, pB.y, 0, pT.y);
          grad.addColorStop(0, `rgba(${colRgb}, 0.88)`);
          grad.addColorStop(1, `rgba(${colRgb}, 0)`);
          ctx.fillStyle = grad;
          const bw = Math.max(7, (26 / c.fwd) * focal);
          ctx.fillRect(pB.x - bw / 2, pT.y, bw, pB.y - pT.y);
          const ringRx = Math.max(12, (48 / c.fwd) * focal);
          const ringRy = Math.max(5, ringRx * 0.35);
          ctx.strokeStyle = streetRaceVisual.isFinish ? '#facc15' : '#fb7185';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.ellipse(pB.x, pB.y, ringRx, ringRy, 0, 0, Math.PI * 2);
          ctx.stroke();
          if (c.fwd < 800) {
            ctx.font = 'bold 11px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillStyle = streetRaceVisual.isFinish ? '#fef08a' : '#ffe4e6';
            ctx.fillText(
              streetRaceVisual.isFinish ? `🏁 ${streetRaceVisual.checkpointLabel}` : `🚩 ${streetRaceVisual.checkpointLabel}`,
              pB.x,
              Math.max(24, pB.y - Math.max(24, (40 / c.fwd) * focal))
            );
          }
        },
      });
    }
  }

  // Active MORD Exam Route / Yard Target Beacon
  if (camState.mordExamCheckpoint) {
    const cp = camState.mordExamCheckpoint;
    const c = toCam(cp.x, cp.y);
    if (c.fwd >= 14 && c.fwd <= MAX_VIEW_DIST + 450 && Math.abs(c.lat) < c.fwd * 1.45) {
      queue.push({
        depth: c.fwd,
        draw: () => {
          const pB = proj(c.lat, 0, c.fwd);
          const pT = proj(c.lat, 145, c.fwd);
          const colRgb = cp.isStopZone ? '250, 204, 21' : '56, 189, 248';
          const grad = ctx.createLinearGradient(0, pB.y, 0, pT.y);
          grad.addColorStop(0, `rgba(${colRgb}, 0.82)`);
          grad.addColorStop(1, `rgba(${colRgb}, 0)`);
          ctx.fillStyle = grad;
          const bw = Math.max(5, (18 / c.fwd) * focal);
          ctx.fillRect(pB.x - bw / 2, pT.y, bw, pB.y - pT.y);
          // Ground ring
          const ringRx = Math.max(10, (34 / c.fwd) * focal);
          const ringRy = Math.max(4, ringRx * 0.35);
          ctx.strokeStyle = cp.isStopZone ? '#facc15' : '#38bdf8';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.ellipse(pB.x, pB.y, ringRx, ringRy, 0, 0, Math.PI * 2);
          ctx.stroke();
          if (c.fwd < 620) {
            ctx.font = 'bold 11px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillStyle = cp.isStopZone ? '#fef08a' : '#e0f2fe';
            ctx.fillText(cp.label, pB.x, Math.max(24, pB.y - Math.max(24, (36 / c.fwd) * focal)));
          }
        },
      });
    }
  }

  // Destination Beacon Pillar
  if (activeDestination) {
    const c = toCam(activeDestination.x, activeDestination.y);
    if (c.fwd >= 24 && c.fwd <= MAX_VIEW_DIST + 200 && Math.abs(c.lat) < c.fwd * 1.2) {
      queue.push({
        depth: c.fwd,
        draw: () => {
          const pB = proj(c.lat, 0, c.fwd);
          const pT = proj(c.lat, 180, c.fwd);
          const grad = ctx.createLinearGradient(0, pB.y, 0, pT.y);
          grad.addColorStop(0, 'rgba(16, 185, 129, 0.75)');
          grad.addColorStop(1, 'rgba(16, 185, 129, 0)');
          ctx.fillStyle = grad;
          const bw = Math.max(4, (14 / c.fwd) * focal);
          ctx.fillRect(pB.x - bw / 2, pT.y, bw, pB.y - pT.y);
        },
      });
    }
  }

  // Waiting Uber Passenger & Pickup/Dropoff Zone in 3D perspective
  if (uberDriverRide) {
    const isPickup = uberDriverRide.stage === 'to_pickup';
    const ux = isPickup ? uberDriverRide.pickupX : uberDriverRide.dropoffX;
    const uy = isPickup ? uberDriverRide.pickupY : uberDriverRide.dropoffY;
    const c = toCam(ux, uy);
    if (c.fwd >= 18 && c.fwd <= MAX_VIEW_DIST + 200 && Math.abs(c.lat) < c.fwd * 1.2) {
      queue.push({
        depth: c.fwd - 0.2,
        draw: () => {
          const pFoot = proj(c.lat, 0, c.fwd);
          const pTop = proj(c.lat, 150, c.fwd);
          const grad = ctx.createLinearGradient(0, pFoot.y, 0, pTop.y);
          grad.addColorStop(0, isPickup ? 'rgba(56, 189, 248, 0.85)' : 'rgba(16, 185, 129, 0.85)');
          grad.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = grad;
          const bw = Math.max(5, (16 / c.fwd) * focal);
          ctx.fillRect(pFoot.x - bw / 2, pTop.y, bw, pFoot.y - pTop.y);

          if (isPickup && c.fwd < 760) {
            const pHead = proj(c.lat, 15, c.fwd);
            const hPx = Math.max(6, pFoot.y - pHead.y);
            const wPx = Math.max(3, hPx * 0.38);
            ctx.fillStyle = uberDriverRide.shirtHex || '#38bdf8';
            ctx.fillRect(pHead.x - wPx / 2, pHead.y + hPx * 0.25, wPx, hPx * 0.45);
            ctx.fillStyle = '#0f172a';
            ctx.fillRect(pHead.x - wPx * 0.4, pHead.y + hPx * 0.7, wPx * 0.8, hPx * 0.3);
            ctx.fillStyle = uberDriverRide.avatarColorHex || '#f1c27d';
            ctx.beginPath();
            ctx.arc(pHead.x, pHead.y + hPx * 0.14, Math.max(2, wPx * 0.45), 0, Math.PI * 2);
            ctx.fill();
            if (c.fwd < 340) {
              ctx.font = 'bold 10px sans-serif';
              ctx.textAlign = 'center';
              ctx.fillStyle = '#e0f2fe';
              ctx.fillText(`🙋 ${uberDriverRide.passengerName}`, pHead.x, pHead.y - 6);
            }
          }
        },
      });
    }
  }

  // Sort back-to-front and draw all 3D entities
  queue.sort((a, b) => b.depth - a.depth);
  for (const item of queue) {
    item.draw();
  }

  // 5. TUNNEL ARCH / CEILING WHEN DRIVING INSIDE TUNNELS
  if (inTunnel) {
    ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
    ctx.fillRect(-40, -40, cw + 80, Math.max(60, horizonY - 24));
    ctx.fillStyle = 'rgba(30, 41, 59, 0.85)';
    ctx.fillRect(-40, 0, Math.round(cw * 0.11), chH);
    ctx.fillRect(cw - Math.round(cw * 0.11), 0, Math.round(cw * 0.11) + 40, chH);
    // Warm sodium tunnel ceiling lights scrolling with speed
    const scrollPhase = ((camX + camY) * 0.025) % 1;
    for (let i = 0; i < 6; i++) {
      const t = (i + (1 - scrollPhase)) / 6;
      const ly = 16 + t * (horizonY - 38);
      const lw = 38 * (1 - t * 0.72);
      ctx.fillStyle = `rgba(251, 191, 36, ${0.85 * (1 - t * 0.55)})`;
      ctx.fillRect(cw / 2 - lw / 2, ly, lw, Math.max(2, 6 * (1 - t * 0.65)));
    }
  }

  // 6. HORIZON ATMOSPHERIC HAZE & WEATHER FOG (kept subtle at horizon so foreground road stays crisp)
  const fogDensity = weather?.fogDensity ?? 0;
  const hazeAlpha = Math.min(0.68, 0.08 + fogDensity * 0.45 + (lighting.phase === 'night' ? 0.06 : 0));
  const hazeColor =
    inTunnel
      ? `rgba(15, 23, 42, ${Math.min(0.45, hazeAlpha)})`
      : lighting.phase === 'night'
        ? `rgba(15, 23, 42, ${hazeAlpha})`
        : isRainOrFog
          ? `rgba(148, 163, 184, ${hazeAlpha})`
          : `rgba(186, 230, 253, ${hazeAlpha * 0.45})`;
  const hazeGrad = ctx.createLinearGradient(0, horizonY - 16, 0, horizonY + 28);
  hazeGrad.addColorStop(0, 'rgba(0,0,0,0)');
  hazeGrad.addColorStop(0.5, hazeColor);
  hazeGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = hazeGrad;
  ctx.fillRect(-40, horizonY - 18, cw + 80, 48);

  ctx.restore(); // End roll transform

  // 7. 3D PERSPECTIVE RAIN / SNOW PARTICLES IN FRONT OF WINDSHIELD
  const rainInt = weather?.rainIntensity ?? 0;
  const snowInt = weather?.snowIntensity ?? 0;
  if (rainInt > 0.04 && !inTunnel) {
    const count = Math.round(35 + rainInt * 85);
    ctx.strokeStyle = `rgba(186, 230, 253, ${0.24 + rainInt * 0.22})`;
    ctx.lineWidth = 1.1;
    for (let i = 0; i < count; i++) {
      const rxP = ((i * 197 + Math.floor(nowSec * (480 + absSpeed * 3))) % (cw + 120)) - 60;
      const ryP = ((i * 313 + Math.floor(nowSec * (920 + absSpeed * 5))) % (chH + 80)) - 40;
      const dxStreak = (rxP - cw / 2) * 0.05;
      ctx.beginPath();
      ctx.moveTo(rxP, ryP);
      ctx.lineTo(rxP + dxStreak, ryP + 16 + rainInt * 14);
      ctx.stroke();
    }
  }
  if (snowInt > 0.04 && !inTunnel) {
    const count = Math.round(30 + snowInt * 70);
    ctx.fillStyle = `rgba(248, 250, 252, ${0.4 + snowInt * 0.35})`;
    for (let i = 0; i < count; i++) {
      const sxP = ((i * 223 + Math.sin(nowSec + i) * 35 + nowSec * 40) % cw + cw) % cw;
      const syP = ((i * 149 + nowSec * (140 + absSpeed * 2.5)) % chH + chH) % chH;
      const sr = 1.4 + (i % 3) * 0.8;
      ctx.beginPath();
      ctx.arc(sxP, syP, sr, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Light subtle edge darkening only inside tunnels (never blocks road clarity)
  if (inTunnel) {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.08)';
    ctx.fillRect(0, 0, cw, chH);
  }
  const forestDk3D = Math.max(0, Math.min(1, args.forestDarken01 ?? 0));
  if (forestDk3D > 0.01) {
    ctx.fillStyle = `rgba(3, 18, 10, ${(0.28 * forestDk3D).toFixed(3)})`;
    ctx.fillRect(0, 0, cw, chH);
  }

  // 8. 3D COCKPIT 150m ADVANCE HAZARD BOARDS (aligned with 2D world warnings)
  const hazards3D = args.aheadRoadHazards;
  if (hazards3D) {
    const cards: Array<{ title: string; dist: number; accent: string; badge: string }> = [];
    if (hazards3D.stopWarning) {
      cards.push({
        title: 'ZNAK B-20 · STOP',
        dist: hazards3D.stopWarning.displayDistanceM,
        accent: '#f87171',
        badge: '🛑',
      });
    }
    if (hazards3D.crosswalkWarning) {
      cards.push({
        title: hazards3D.crosswalkWarning.isSchoolZone ? 'PRZEJŚCIE SZKOLNE' : 'PRZEJŚCIE D-6',
        dist: hazards3D.crosswalkWarning.displayDistanceM,
        accent: hazards3D.crosswalkWarning.isSchoolZone ? '#fde047' : '#60a5fa',
        badge: hazards3D.crosswalkWarning.isSchoolZone ? '🏫' : '🚶',
      });
    }
    if (hazards3D.intersectionWarning) {
      cards.push({
        title: hazards3D.intersectionWarning.warningTitle,
        dist: hazards3D.intersectionWarning.displayDistanceM,
        accent: hazards3D.intersectionWarning.warningTitle === 'RONDO' ? '#38bdf8' : '#4ade80',
        badge: hazards3D.intersectionWarning.warningTitle === 'RONDO' ? '↺' : '▲',
      });
    }
    for (let ci = 0; ci < cards.length; ci++) {
      const c = cards[ci];
      const bx = cw - 196;
      const by = Math.max(82, horizonY - 26) + ci * 36;
      ctx.save();
      ctx.fillStyle = 'rgba(9, 13, 24, 0.9)';
      ctx.strokeStyle = c.accent;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(bx, by, 180, 30, 6);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#f8fafc';
      ctx.font = '800 10px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${c.badge} ${c.title}`, bx + 8, by + 15);
      ctx.fillStyle = c.accent;
      ctx.textAlign = 'right';
      ctx.font = '900 11px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(`${c.dist} m`, bx + 172, by + 15);
      ctx.restore();
    }
  }

  ctx.restore();
}
