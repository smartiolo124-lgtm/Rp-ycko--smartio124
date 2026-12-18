import {
  buildRoadDrivePath,
  INDUSTRIAL_EB_LANE_Y,
  INDUSTRIAL_WB_LANE_Y,
  MC_DX,
  MC_DY,
  type LiveTrafficCar,
  type Vec2,
} from './liveWorld';
import { getTruckingState } from './truckingEngine';
import {
  OwnedTrailer,
  OwnedTruck,
  TrailerTypeId,
  TruckBodyTypeId,
  TruckBrand,
  TruckLiveStatus,
} from './truckingTypes';
import type { SaveGame } from './types';

export interface CompanyTruckYardBay {
  id: string;
  x: number;
  y: number;
  angle: number;
}

// Structured asphalt TIR stalls flanking Centrum Logistyczne „Żerań-CARGO”
export const COMPANY_TRUCK_YARD_BAYS: CompanyTruckYardBay[] = [
  // Left yard apron (6 bays, facing South toward Industrial Ave)
  { id: 'tir_bay_1', x: MC_DX + 1705, y: MC_DY + 2475, angle: Math.PI / 2 },
  { id: 'tir_bay_2', x: MC_DX + 1770, y: MC_DY + 2475, angle: Math.PI / 2 },
  { id: 'tir_bay_3', x: MC_DX + 1835, y: MC_DY + 2475, angle: Math.PI / 2 },
  { id: 'tir_bay_4', x: MC_DX + 1900, y: MC_DY + 2475, angle: Math.PI / 2 },
  { id: 'tir_bay_5', x: MC_DX + 1965, y: MC_DY + 2475, angle: Math.PI / 2 },
  { id: 'tir_bay_6', x: MC_DX + 2030, y: MC_DY + 2475, angle: Math.PI / 2 },
  // Right yard apron (4 bays)
  { id: 'tir_bay_7', x: MC_DX + 2830, y: MC_DY + 2475, angle: Math.PI / 2 },
  { id: 'tir_bay_8', x: MC_DX + 2890, y: MC_DY + 2475, angle: Math.PI / 2 },
  { id: 'tir_bay_9', x: MC_DX + 2950, y: MC_DY + 2475, angle: Math.PI / 2 },
  { id: 'tir_bay_10', x: MC_DX + 3005, y: MC_DY + 2475, angle: Math.PI / 2 },
];

export const COMPANY_BASE_GATE_ROAD_POS: Vec2 = {
  x: MC_DX + 2440,
  y: INDUSTRIAL_WB_LANE_Y,
};

export interface LiveCompanyTruckRuntime {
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
  speedPx: number;
  speedKmh: number;
  braking: boolean;
  hazardBlink: boolean;
  blinkerDir: 'left' | 'right' | null;
  waypoints: Vec2[];
  routeKey: string;
  bayIndex: number;
}

export function getTrailerPaintHex(trailerType?: TrailerTypeId, explicitHex?: string): string {
  if (explicitHex) return explicitHex;
  switch (trailerType) {
    case 'reefer':
      return '#f8fafc';
    case 'tanker':
      return '#cbd5e1';
    case 'tipper':
      return '#94a3b8';
    case 'car_carrier':
      return '#1d4ed8';
    case 'container':
      return '#0f766e';
    case 'lowboy':
      return '#334155';
    case 'curtainsider':
    default:
      return '#e2e8f0';
  }
}

export function getTruckLiveStatusLabel(status: TruckLiveStatus): string {
  switch (status) {
    case 'w_trasie':
      return 'W trasie';
    case 'zaladunek':
      return 'Załadunek';
    case 'rozladunek':
      return 'Rozładunek';
    case 'awaria':
      return 'Awaria';
    case 'powrot_do_bazy':
      return 'Powrót do bazy';
    case 'postoj':
    default:
      return 'Postój (Baza)';
  }
}

export function getLogisticsHubPointForCity(cityName?: string | null): Vec2 {
  const c = (cityName || '').toLowerCase();
  if (!c) return { ...COMPANY_BASE_GATE_ROAD_POS };
  if (c.includes('żerań') || c.includes('zeran') || c.includes('przemysł') || c.includes('baza')) {
    return { ...COMPANY_BASE_GATE_ROAD_POS };
  }
  if (c.includes('metropolia') || c.includes('warszawa') || c.includes('centralna')) {
    return { x: MC_DX + 3513, y: MC_DY + 476 };
  }
  if (c.includes('nowe miasto') || c.includes('bursztyn')) {
    return { x: MC_DX + 21450, y: MC_DY + 476 };
  }
  if (c.includes('gdańsk') || c.includes('gdansk') || c.includes('port') || c.includes('gdynia')) {
    return { x: 22500, y: 38520 };
  }
  if (c.includes('ustka') || c.includes('szczecin') || c.includes('kołobrzeg')) {
    return { x: 6840, y: 38520 };
  }
  if (c.includes('hel')) {
    return { x: 36500, y: 38520 };
  }
  if (c.includes('katowice') || c.includes('śląsk') || c.includes('kraków') || c.includes('tychy')) {
    return { x: 34680, y: 25800 };
  }
  if (c.includes('toruń') || c.includes('torun') || c.includes('bydgoszcz')) {
    return { x: 6840, y: 25800 };
  }
  if (c.includes('złotopolice') || c.includes('zlotopolice') || c.includes('łódź') || c.includes('lodz')) {
    return { x: 14200, y: 25800 };
  }
  if (c.includes('sosnowa')) {
    return { x: 22500, y: 31800 };
  }
  if (c.includes('gryfów') || c.includes('gryfow') || c.includes('wrocław') || c.includes('wroclaw')) {
    return { x: 6840, y: 5260 };
  }
  if (c.includes('podgórzyn') || c.includes('podgorzyn')) {
    return { x: 16100, y: 5260 };
  }
  if (c.includes('zakopane') || c.includes('podhale')) {
    return { x: 36500, y: 5260 };
  }
  if (c.includes('berlin') || c.includes('amsterdam') || c.includes('antwerpia') || c.includes('poznań') || c.includes('poznan') || c.includes('niemc')) {
    return { x: 2800, y: 12580 };
  }
  if (c.includes('praga') || c.includes('wiedeń') || c.includes('wieden') || c.includes('czech') || c.includes('austri')) {
    return { x: 32960, y: 25800 };
  }
  if (c.includes('lipowa') || c.includes('brzozówka') || c.includes('słoneczna')) {
    return { x: MC_DX + 11760, y: MC_DY + 1120 };
  }
  return { x: MC_DX + 16160, y: MC_DY + 1120 };
}

function normalizeAngleDiff(target: number, current: number): number {
  let diff = target - current;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return diff;
}

export function stepTrailerArticulation(
  tractorAngle: number,
  currentTrailerAngle: number,
  signedSpeedPx: number,
  dt: number
): number {
  const absSpd = Math.abs(signedSpeedPx);
  if (absSpd < 1.5) return currentTrailerAngle;
  const maxJackknifeRad = (68 * Math.PI) / 180;
  const diff = normalizeAngleDiff(tractorAngle, currentTrailerAngle);
  // Real fifth-wheel follow response scales smoothly with travel distance
  const followRate = Math.min(1, (absSpd * dt) / 52);
  const dirFactor = signedSpeedPx >= 0 ? 1 : -0.65;
  let next = currentTrailerAngle + diff * followRate * dirFactor;
  const postDiff = normalizeAngleDiff(next, tractorAngle);
  if (Math.abs(postDiff) > maxJackknifeRad) {
    next = tractorAngle + Math.sign(postDiff) * maxJackknifeRad;
  }
  return next;
}

function resolveTruckVisualProfile(
  truck: OwnedTruck,
  trailers: OwnedTrailer[]
): {
  isSoloRigid: boolean;
  hasTrailer: boolean;
  trailerType?: TrailerTypeId;
  trailerHex: string;
} {
  if (truck.isSoloRigidTruck) {
    const rigidHex =
      truck.bodyType === 'chlodnia'
        ? '#f8fafc'
        : truck.bodyType === 'wywrotka'
          ? '#94a3b8'
          : truck.bodyType === 'plandeka'
            ? '#cbd5e1'
            : '#e2e8f0';
    return {
      isSoloRigid: true,
      hasTrailer: false,
      trailerHex: rigidHex,
    };
  }
  const attached = truck.assignedTrailerUid
    ? trailers.find((tl) => tl.uid === truck.assignedTrailerUid)
    : undefined;
  const hasTrailer = Boolean(attached || truck.hasTrailer !== false);
  const trailerType: TrailerTypeId | undefined = attached?.type || (hasTrailer ? 'curtainsider' : undefined);
  return {
    isSoloRigid: false,
    hasTrailer,
    trailerType,
    trailerHex: getTrailerPaintHex(trailerType, attached?.colorHex),
  };
}

export function syncAndStepCompanyLiveTrucks(params: {
  runtimeMap: Map<string, LiveCompanyTruckRuntime>;
  save: SaveGame;
  excludeLinkedCarId?: string | null;
  trafficCars: LiveTrafficCar[];
  playerPos?: Vec2 | null;
  dt: number;
}): LiveCompanyTruckRuntime[] {
  const { runtimeMap, save, excludeLinkedCarId, trafficCars, playerPos, dt } = params;
  const trucking = getTruckingState(save);
  const trucks = trucking.ownedTrucks || [];
  const trailers = trucking.company?.trailers || [];
  const drivers = trucking.company?.drivers || [];
  const dispatches = trucking.company?.activeDispatches || [];

  const activeTruckUids = new Set<string>();
  const results: LiveCompanyTruckRuntime[] = [];

  for (let idx = 0; idx < trucks.length; idx++) {
    const truck = trucks[idx];
    // Never duplicate the vehicle currently represented by playerVehicle
    if (excludeLinkedCarId && truck.linkedOwnedCarId === excludeLinkedCarId) {
      continue;
    }
    activeTruckUids.add(truck.uid);

    const dispatch = dispatches.find((ad) => ad.truckUid === truck.uid);
    const driver = drivers.find((d) => d.id === truck.assignedDriverId || d.assignedTruckUid === truck.uid);
    const vis = resolveTruckVisualProfile(truck, trailers);
    const bayIdx = idx % COMPANY_TRUCK_YARD_BAYS.length;
    const bay = COMPANY_TRUCK_YARD_BAYS[bayIdx];

    let liveStatus: TruckLiveStatus = truck.liveStatus || 'postoj';
    let routeSummary = 'Baza firmy (Żerań-Logistyk)';
    const activeTrailerType = dispatch?.order.trailerType || vis.trailerType;
    const activeHasTrailer = vis.isSoloRigid ? false : Boolean(dispatch || vis.hasTrailer);
    const activeTrailerHex = dispatch
      ? getTrailerPaintHex(dispatch.order.trailerType)
      : vis.trailerHex;

    if (dispatch) {
      if (dispatch.phase === 'loading') liveStatus = 'zaladunek';
      else if (dispatch.phase === 'unloading') liveStatus = 'rozladunek';
      else if (dispatch.phase === 'breakdown') liveStatus = 'awaria';
      else if (dispatch.phase === 'returning') liveStatus = 'powrot_do_bazy';
      else liveStatus = 'w_trasie';
      routeSummary = `${dispatch.order.originCity} → ${dispatch.order.destinationCity} (${dispatch.order.cargoLabel})`;
    }

    let rt = runtimeMap.get(truck.uid);
    if (!rt) {
      let initX = bay.x;
      let initY = bay.y;
      let initAngle = bay.angle;
      let initWps: Vec2[] = [];
      let routeKey = 'idle_bay';

      if (dispatch) {
        const fromPt = getLogisticsHubPointForCity(dispatch.order.originCity);
        const toPt = getLogisticsHubPointForCity(dispatch.order.destinationCity);
        const routeFrac = Math.min(
          0.95,
          Math.max(0.05, dispatch.progressKm / Math.max(1, dispatch.totalDistanceKm))
        );
        if (dispatch.phase === 'loading') {
          initX = fromPt.x;
          initY = fromPt.y;
          routeKey = `${dispatch.id}_loading`;
        } else if (dispatch.phase === 'unloading') {
          initX = toPt.x;
          initY = toPt.y;
          routeKey = `${dispatch.id}_unloading`;
        } else if (dispatch.phase === 'returning') {
          const fullBack = buildRoadDrivePath(toPt, COMPANY_BASE_GATE_ROAD_POS);
          const frac = Math.min(0.95, Math.max(0.05, dispatch.returningProgressPct / 100));
          const wpIdx = Math.min(fullBack.length - 1, Math.floor(frac * fullBack.length));
          const curPt = fullBack[wpIdx] || toPt;
          initX = curPt.x;
          initY = curPt.y;
          initWps = fullBack.slice(wpIdx + 1);
          routeKey = `${dispatch.id}_returning`;
        } else {
          const fullRoute = buildRoadDrivePath(fromPt, toPt);
          const wpIdx = Math.min(fullRoute.length - 1, Math.floor(routeFrac * fullRoute.length));
          const curPt = fullRoute[wpIdx] || fromPt;
          const nextPt = fullRoute[wpIdx + 1] || toPt;
          initX = curPt.x;
          initY = curPt.y;
          initAngle = Math.atan2(nextPt.y - curPt.y, nextPt.x - curPt.x);
          initWps = fullRoute.slice(wpIdx + 1);
          routeKey = `${dispatch.id}_${dispatch.phase}`;
        }
      }

      rt = {
        truckUid: truck.uid,
        brand: truck.brand,
        model: truck.model,
        plateNumber: truck.plate,
        paintHex: truck.paintHex || trucking.company?.companyColorHex || '#2563eb',
        isSoloRigid: vis.isSoloRigid,
        hasTrailer: activeHasTrailer,
        trailerType: activeTrailerType,
        trailerHex: activeTrailerHex,
        truckBodyType: truck.bodyType,
        bodyTypeLabel: truck.bodyTypeLabel,
        companyLiveryLabel: truck.companyLiveryLabel || (trucking.company?.founded ? trucking.company.name : undefined),
        driverName: driver?.fullName ?? null,
        liveStatus,
        statusLabel: getTruckLiveStatusLabel(liveStatus),
        routeSummary,
        x: initX,
        y: initY,
        angle: initAngle,
        trailerAngle: initAngle,
        speedPx: 0,
        speedKmh: 0,
        braking: false,
        hazardBlink: liveStatus === 'awaria' || liveStatus === 'zaladunek' || liveStatus === 'rozladunek',
        blinkerDir: null,
        waypoints: initWps,
        routeKey,
        bayIndex: bayIdx,
      };
      runtimeMap.set(truck.uid, rt);
    }

    // Keep synced metadata fresh
    rt.paintHex = truck.paintHex || trucking.company?.companyColorHex || '#2563eb';
    rt.isSoloRigid = vis.isSoloRigid;
    rt.hasTrailer = activeHasTrailer;
    rt.trailerType = activeTrailerType;
    rt.trailerHex = activeTrailerHex;
    rt.truckBodyType = truck.bodyType;
    rt.bodyTypeLabel = truck.bodyTypeLabel;
    rt.companyLiveryLabel = truck.companyLiveryLabel || (trucking.company?.founded ? trucking.company.name : undefined);
    rt.driverName = driver?.fullName ?? null;
    rt.liveStatus = liveStatus;
    rt.statusLabel = getTruckLiveStatusLabel(liveStatus);
    rt.routeSummary = routeSummary;
    rt.bayIndex = bayIdx;

    if (!dispatch) {
      // Idle parked at company base bay
      if (rt.routeKey !== 'idle_bay') {
        rt.routeKey = 'idle_bay';
        rt.x = bay.x;
        rt.y = bay.y;
        rt.angle = bay.angle;
        rt.trailerAngle = bay.angle;
        rt.waypoints = [];
      }
      rt.speedPx = 0;
      rt.speedKmh = 0;
      rt.braking = false;
      rt.hazardBlink = false;
      rt.blinkerDir = null;
      results.push(rt);
      continue;
    }

    const fromPt = getLogisticsHubPointForCity(dispatch.order.originCity);
    const toPt = getLogisticsHubPointForCity(dispatch.order.destinationCity);

    if (dispatch.phase === 'loading') {
      rt.routeKey = `${dispatch.id}_loading`;
      rt.x = fromPt.x;
      rt.y = fromPt.y;
      rt.speedPx = 0;
      rt.speedKmh = 0;
      rt.braking = true;
      rt.hazardBlink = true;
      rt.blinkerDir = null;
      results.push(rt);
      continue;
    }

    if (dispatch.phase === 'unloading') {
      rt.routeKey = `${dispatch.id}_unloading`;
      rt.x = toPt.x;
      rt.y = toPt.y;
      rt.speedPx = 0;
      rt.speedKmh = 0;
      rt.braking = true;
      rt.hazardBlink = true;
      rt.blinkerDir = null;
      results.push(rt);
      continue;
    }

    if (dispatch.phase === 'breakdown') {
      rt.speedPx = 0;
      rt.speedKmh = 0;
      rt.braking = true;
      rt.hazardBlink = true;
      rt.blinkerDir = null;
      results.push(rt);
      continue;
    }

    // Driving along real roads ('en_route' or 'returning')
    const desiredKey = `${dispatch.id}_${dispatch.phase}`;
    if (rt.routeKey !== desiredKey) {
      rt.routeKey = desiredKey;
      const targetPt = dispatch.phase === 'returning' ? COMPANY_BASE_GATE_ROAD_POS : toPt;
      rt.waypoints = buildRoadDrivePath({ x: rt.x, y: rt.y }, targetPt);
      if (rt.waypoints.length === 0) {
        rt.waypoints = [targetPt];
      }
    } else if (rt.waypoints.length === 0) {
      // Loop smoothly if dispatch is still active in engine
      const targetPt = dispatch.phase === 'returning' ? COMPANY_BASE_GATE_ROAD_POS : toPt;
      const distGoal = Math.hypot(targetPt.x - rt.x, targetPt.y - rt.y);
      if (distGoal > 120) {
        rt.waypoints = buildRoadDrivePath({ x: rt.x, y: rt.y }, targetPt);
      } else {
        rt.speedPx = 0;
        rt.speedKmh = 0;
        rt.braking = true;
        rt.hazardBlink = false;
        rt.blinkerDir = null;
        results.push(rt);
        continue;
      }
    }

    const targetWp = rt.waypoints[0];
    const dx = targetWp.x - rt.x;
    const dy = targetWp.y - rt.y;
    const dist = Math.hypot(dx, dy);

    if (dist <= 24) {
      rt.x = targetWp.x;
      rt.y = targetWp.y;
      rt.waypoints.shift();
    }

    const desiredAngle = dist > 1 ? Math.atan2(dy, dx) : rt.angle;
    const angleDiff = normalizeAngleDiff(desiredAngle, rt.angle);

    // Check obstacles / traffic ahead (player, traffic cars, other company trucks)
    let mustYield = false;
    const fwdX = Math.cos(rt.angle);
    const fwdY = Math.sin(rt.angle);

    if (playerPos) {
      const pdx = playerPos.x - rt.x;
      const pdy = playerPos.y - rt.y;
      const pForward = pdx * fwdX + pdy * fwdY;
      const pSide = Math.abs(-pdx * fwdY + pdy * fwdX);
      if (pForward > 36 && pForward < 165 && pSide < 34) {
        mustYield = true;
      }
    }

    if (!mustYield) {
      for (const tc of trafficCars) {
        const tdx = tc.x - rt.x;
        const tdy = tc.y - rt.y;
        const tForward = tdx * fwdX + tdy * fwdY;
        const tSide = Math.abs(-tdx * fwdY + tdy * fwdX);
        if (tForward > 36 && tForward < 160 && tSide < 32) {
          mustYield = true;
          break;
        }
      }
    }

    if (!mustYield) {
      for (const otherRt of results) {
        const odx = otherRt.x - rt.x;
        const ody = otherRt.y - rt.y;
        const oForward = odx * fwdX + ody * fwdY;
        const oSide = Math.abs(-odx * fwdY + ody * fwdX);
        if (oForward > 40 && oForward < 185 && oSide < 34) {
          mustYield = true;
          break;
        }
      }
    }

    const turningSlow = Math.abs(angleDiff) > 0.35 ? 165 : 320;
    const maxCruisePx = dispatch.phase === 'returning' ? 280 : turningSlow;
    const targetSpeedPx = mustYield ? 0 : maxCruisePx;

    const accelRate = targetSpeedPx < rt.speedPx ? 260 : 95;
    if (rt.speedPx < targetSpeedPx) {
      rt.speedPx = Math.min(targetSpeedPx, rt.speedPx + accelRate * dt);
    } else {
      rt.speedPx = Math.max(targetSpeedPx, rt.speedPx - accelRate * dt);
    }

    rt.braking = mustYield || targetSpeedPx < rt.speedPx - 25;
    rt.hazardBlink = false;
    rt.blinkerDir = angleDiff > 0.22 ? 'right' : angleDiff < -0.22 ? 'left' : null;

    if (rt.speedPx > 1 && dist > 1) {
      const turnRate = Math.min(1, dt * 3.6);
      rt.angle += angleDiff * turnRate;
      const step = Math.min(dist, rt.speedPx * dt);
      rt.x += Math.cos(rt.angle) * step;
      rt.y += Math.sin(rt.angle) * step;
      rt.trailerAngle = stepTrailerArticulation(rt.angle, rt.trailerAngle, rt.speedPx, dt);
    }
    rt.speedKmh = Math.round(rt.speedPx * 0.25);

    results.push(rt);
  }

  // Prune sold or returned trucks
  for (const key of Array.from(runtimeMap.keys())) {
    if (!activeTruckUids.has(key)) {
      runtimeMap.delete(key);
    }
  }

  return results;
}

export function buildRoadLaneAnchorNear(x: number, y: number): Vec2 {
  return { x, y: Math.min(INDUSTRIAL_EB_LANE_Y, Math.max(INDUSTRIAL_WB_LANE_Y, y)) };
}
