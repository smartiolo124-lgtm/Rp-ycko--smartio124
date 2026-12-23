import {
  generateCornerFilletArc,
  generateRoundaboutArcPoints,
  normalizeAngleRad,
} from './roadGeometryCurves';
import {
  CORRIDOR_BY_ID,
  findConnectedOutgoingTurns,
  OutgoingTurnCandidate,
  ROAD_CONTROLLED_APPROACHES,
} from './roadTopology';
import {
  LivePedestrianNpc,
  LiveTrafficCar,
  LiveTrafficVehicleKind,
  TrafficRoadId,
  WORLD_ROUNDABOUTS,
  WorldRoundaboutSpec,
} from './liveWorld';
import {
  CITY_TRAFFIC_INTERSECTIONS,
  CityTrafficIntersection,
  getApproachSignalState,
  getCrosswalkSignalState,
  IntersectionApproach,
  POLISH_CROSSWALKS,
} from './trafficSignals';

export interface VehicleBrakingProfile {
  comfortDecelPxPerSec2: number;
  maxDecelPxPerSec2: number;
  accelPxPerSec2: number;
  stopMarginPx: number;
}

export function getTrafficVehicleBrakingProfile(
  vehicleKind?: LiveTrafficVehicleKind
): VehicleBrakingProfile {
  switch (vehicleKind) {
    case 'semi_truck':
      return {
        comfortDecelPxPerSec2: 155,
        maxDecelPxPerSec2: 340,
        accelPxPerSec2: 115,
        stopMarginPx: 42,
      };
    case 'bus':
      return {
        comfortDecelPxPerSec2: 185,
        maxDecelPxPerSec2: 390,
        accelPxPerSec2: 135,
        stopMarginPx: 36,
      };
    case 'van':
    case 'municipal':
      return {
        comfortDecelPxPerSec2: 230,
        maxDecelPxPerSec2: 460,
        accelPxPerSec2: 165,
        stopMarginPx: 30,
      };
    case 'motorcycle':
      return {
        comfortDecelPxPerSec2: 330,
        maxDecelPxPerSec2: 620,
        accelPxPerSec2: 245,
        stopMarginPx: 22,
      };
    case 'sport':
      return {
        comfortDecelPxPerSec2: 310,
        maxDecelPxPerSec2: 590,
        accelPxPerSec2: 235,
        stopMarginPx: 24,
      };
    case 'suv':
      return {
        comfortDecelPxPerSec2: 245,
        maxDecelPxPerSec2: 485,
        accelPxPerSec2: 175,
        stopMarginPx: 28,
      };
    default:
      return {
        comfortDecelPxPerSec2: 270,
        maxDecelPxPerSec2: 520,
        accelPxPerSec2: 190,
        stopMarginPx: 26,
      };
  }
}

/**
 * Computes realistic physics stopping distance (v^2 / (2 * a_comfort) + margin).
 * E.g. at 50 km/h (200 px/s) for a standard car (a=270): 40000/540 + 26 ≈ 100 px,
 * triggering smooth progressive braking well before the hazard.
 */
export function computePhysicsStoppingDistancePx(
  speedPxPerSec: number,
  vehicleKind?: LiveTrafficVehicleKind,
  extraMarginPx = 0
): number {
  const prof = getTrafficVehicleBrakingProfile(vehicleKind);
  const v = Math.max(0, speedPxPerSec);
  return (v * v) / (2 * prof.comfortDecelPxPerSec2) + prof.stopMarginPx + extraMarginPx;
}

/**
 * Returns a progressive, smooth target speed [px/s] for approaching a stationary stop bar
 * at `distToStopPx` ahead of the vehicle center. Uses v = sqrt(2 * a * d) so deceleration
 * starts early and eases smoothly to zero right before the line (no sudden 112px slams).
 */
export function computePhysicsApproachTargetSpeedPx(params: {
  distToStopPx: number;
  currentSpeedPx: number;
  maxSpeedPx: number;
  vehicleKind?: LiveTrafficVehicleKind;
  stopBufferPx?: number;
}): { targetSpeedPx: number; braking: boolean; triggerLookaheadPx: number } {
  const prof = getTrafficVehicleBrakingProfile(params.vehicleKind);
  const buffer = params.stopBufferPx ?? prof.stopMarginPx * 0.72;
  const triggerLookaheadPx = Math.max(
    185,
    computePhysicsStoppingDistancePx(Math.max(params.currentSpeedPx, params.maxSpeedPx), params.vehicleKind, 95)
  );

  if (params.distToStopPx <= buffer) {
    return { targetSpeedPx: 0, braking: true, triggerLookaheadPx };
  }
  if (params.distToStopPx >= triggerLookaheadPx) {
    return { targetSpeedPx: params.maxSpeedPx, braking: false, triggerLookaheadPx };
  }

  const effectiveD = Math.max(0, params.distToStopPx - buffer);
  const comfortableV = Math.sqrt(2 * prof.comfortDecelPxPerSec2 * effectiveD);
  const targetSpeedPx = Math.min(params.maxSpeedPx, comfortableV);
  const braking = targetSpeedPx < params.currentSpeedPx - 4 || targetSpeedPx < params.maxSpeedPx * 0.92;
  return { targetSpeedPx, braking, triggerLookaheadPx };
}

export function getApproachFromAxisDir(axis: 'ew' | 'ns', dir: 1 | -1): IntersectionApproach {
  if (axis === 'ew') return dir === 1 ? 'W' : 'E';
  return dir === 1 ? 'N' : 'S';
}

export function isTrafficLightRedForMovement(params: {
  jn: CityTrafficIntersection;
  nowSec: number;
  approach: IntersectionApproach;
  intendedTurn: 'straight' | 'left' | 'right';
  distToStopPx: number;
  speedPxPerSec: number;
}): boolean {
  const st = getApproachSignalState(params.jn, params.nowSec, params.approach);
  const sig =
    params.intendedTurn === 'left'
      ? st.left
      : params.intendedTurn === 'right'
        ? st.right
        : st.straight;

  if (params.intendedTurn === 'right' && st.s2RightArrow && sig === 'red') {
    // Conditional right turn arrow S-2: requires brief low-speed caution but may proceed
    return params.distToStopPx > 26 && params.speedPxPerSec > 75;
  }

  if (sig === 'red' || sig === 'red_yellow') return true;
  if (sig === 'yellow') {
    // If vehicle is too close to brake comfortably, allow clearing intersection on yellow; otherwise stop
    const minBrakeDist = Math.max(36, (params.speedPxPerSec * params.speedPxPerSec) / (2 * 380));
    return params.distToStopPx > minBrakeDist;
  }
  return false;
}

export interface PlannedTurnOptions {
  allowRandomTurn?: boolean;
  forcedTurnKind?: 'left' | 'right' | 'straight';
  junctionSearchRadiusPx?: number;
}

/**
 * Checks whether an AI car is approaching an intersection or roundabout on its active lane,
 * and builds a smooth curved `turnPlan` (circular corner fillet or counterclockwise roundabout ring)
 * without teleporting or cutting corners.
 */
export function maybePlanAiTurnAtJunction(
  car: LiveTrafficCar,
  options: PlannedTurnOptions = {}
): LiveTrafficCar['turnPlan'] {
  if (car.turnPlan || car.isShopStanding || car.forcedRideActive || car.abandonedForPlayer) {
    return car.turnPlan ?? null;
  }

  const roadId = (car.roadId ?? 'main') as TrafficRoadId;
  const axis: 'ew' | 'ns' = car.axis ?? 'ew';
  const dir: 1 | -1 = car.lane === 0 ? -1 : 1;

  // Locate nearest ahead roundabout or intersection
  let bestJunction: {
    id: string;
    x: number;
    y: number;
    distAlong: number;
    isRoundabout: boolean;
    rbt?: WorldRoundaboutSpec;
  } | null = null;

  for (const rbt of WORLD_ROUNDABOUTS) {
    const perpDist = axis === 'ew' ? Math.abs(car.y - rbt.y) : Math.abs(car.x - rbt.x);
    if (perpDist > Math.max(125, rbt.outerRadius)) continue;
    const distAlong = axis === 'ew' ? (rbt.x - car.x) * dir : (rbt.y - car.y) * dir;
    if (distAlong > 75 && distAlong < 210 && (!bestJunction || distAlong < bestJunction.distAlong)) {
      bestJunction = {
        id: rbt.id,
        x: rbt.x,
        y: rbt.y,
        distAlong,
        isRoundabout: true,
        rbt,
      };
    }
  }

  for (const jn of CITY_TRAFFIC_INTERSECTIONS) {
    const perpDist = axis === 'ew' ? Math.abs(car.y - jn.yCenter) : Math.abs(car.x - jn.xCenter);
    const maxHalfSpan = axis === 'ew' ? (jn.yBot - jn.yTop) * 0.5 + 12 : (jn.xRight - jn.xLeft) * 0.5 + 12;
    if (perpDist > Math.max(105, maxHalfSpan)) continue;
    const distAlong = axis === 'ew' ? (jn.xCenter - car.x) * dir : (jn.yCenter - car.y) * dir;
    if (distAlong > 75 && distAlong < 190 && (!bestJunction || distAlong < bestJunction.distAlong)) {
      bestJunction = {
        id: jn.id,
        x: jn.xCenter,
        y: jn.yCenter,
        distAlong,
        isRoundabout: false,
      };
    }
  }

  // Also detect corridor ends / T-junctions where current road ends on an intersecting perpendicular road
  if (!bestJunction) {
    const curCorridor = CORRIDOR_BY_ID.get(roadId);
    if (curCorridor) {
      const endCoord = dir === 1 ? curCorridor.max : curCorridor.min;
      const along = axis === 'ew' ? car.x : car.y;
      const distToEnd = (endCoord - along) * dir;
      if (distToEnd > 60 && distToEnd < 240) {
        const jx = axis === 'ew' ? endCoord : car.x;
        const jy = axis === 'ew' ? car.y : endCoord;
        const cands = findConnectedOutgoingTurns(roadId, axis, car.lane, jx, jy, false);
        const turnCands = cands.filter((c) => c.turnKind !== 'straight');
        if (turnCands.length > 0) {
          bestJunction = {
            id: `t_end_${roadId}_${dir}`,
            x: jx,
            y: jy,
            distAlong: distToEnd,
            isRoundabout: false,
          };
        }
      }
    }
  }

  if (!bestJunction) return null;

  const candidates = findConnectedOutgoingTurns(
    roadId,
    axis,
    car.lane,
    bestJunction.x,
    bestJunction.y,
    bestJunction.isRoundabout
  );
  if (candidates.length === 0) return null;

  let chosen: OutgoingTurnCandidate | undefined;
  if (options.forcedTurnKind) {
    chosen = candidates.find((c) => c.turnKind === options.forcedTurnKind);
  }
  if (!chosen) {
    if (bestJunction.isRoundabout) {
      // Roundabouts MUST always build a circulatory path even if going straight across
      chosen = candidates[Math.floor(Math.random() * candidates.length)];
    } else {
      const straightCand = candidates.find((c) => c.turnKind === 'straight');
      const turningCands = candidates.filter((c) => c.turnKind === 'left' || c.turnKind === 'right');
      const allowRandom = options.allowRandomTurn ?? true;
      if (!straightCand && turningCands.length > 0) {
        // Mandatory T-junction turn
        chosen = turningCands[Math.floor(Math.random() * turningCands.length)];
      } else if (allowRandom && turningCands.length > 0 && Math.random() < 0.34) {
        chosen = turningCands[Math.floor(Math.random() * turningCands.length)];
      } else {
        // Continue straight — no turnPlan needed on flat intersections
        return null;
      }
    }
  }

  if (!chosen) return null;

  let waypoints: Array<{ x: number; y: number }> = [];
  if (bestJunction.isRoundabout && bestJunction.rbt) {
    const rbt = bestJunction.rbt;
    const entryAngle =
      axis === 'ew'
        ? dir === 1
          ? Math.PI
          : 0
        : dir === 1
          ? -Math.PI / 2
          : Math.PI / 2;
    const tDir = chosen.targetLane === 0 ? -1 : 1;
    const exitAngle =
      chosen.targetAxis === 'ew'
        ? tDir === 1
          ? 0
          : Math.PI
        : tDir === 1
          ? Math.PI / 2
          : -Math.PI / 2;
    const ringRadius = (rbt.islandRadius + rbt.outerRadius) * 0.5;
    waypoints = generateRoundaboutArcPoints(
      rbt.x,
      rbt.y,
      ringRadius,
      entryAngle,
      exitAngle,
      rbt.outerRadius - 12
    );
    waypoints.push(chosen.exitPoint);
  } else {
    const cornerPivot =
      axis === 'ew'
        ? { x: chosen.exitLaneCoord, y: axis === 'ew' ? car.y : chosen.exitLaneCoord }
        : { x: car.x, y: chosen.exitLaneCoord };
    // Exact geometric intersection of incoming lane line and outgoing lane line!
    const exactCorner =
      axis === 'ew'
        ? { x: chosen.exitLaneCoord, y: car.y }
        : { x: car.x, y: chosen.exitLaneCoord };
    void cornerPivot;
    const fillet = generateCornerFilletArc(
      { x: car.x, y: car.y },
      exactCorner,
      chosen.exitPoint,
      86,
      8
    );
    waypoints = [...fillet, chosen.exitPoint];
  }

  return {
    id: `tp_${bestJunction.id}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
    waypoints,
    wpIndex: 0,
    targetRoadId: chosen.targetRoadId,
    targetAxis: chosen.targetAxis,
    targetLane: chosen.targetLane,
    turnKind: chosen.turnKind,
    junctionId: bestJunction.id,
    junctionX: bestJunction.x,
    junctionY: bestJunction.y,
    waitingYieldSec: 0,
  };
}

/**
 * Checks whether an AI car waiting to enter a roundabout or perform an unprotected left turn
 * must yield to conflicting circulating or oncoming traffic.
 */
export function shouldAiYieldForTurnConflict(
  car: LiveTrafficCar,
  allTraffic: LiveTrafficCar[],
  playerDrv?: { x: number; y: number; speed: number; angle: number } | null
): boolean {
  const plan = car.turnPlan;
  if (!plan) return false;
  // Deadlock safety guard: after waiting 4.5s, allow cautious completion
  if ((plan.waitingYieldSec ?? 0) >= 4.5) return false;

  if (plan.turnKind === 'roundabout') {
    const distFromCenter = Math.hypot(car.x - plan.junctionX, car.y - plan.junctionY);
    // Only check yield right before entering the circulatory ring (outside outerRadius-12)
    const rbt = WORLD_ROUNDABOUTS.find((r) => r.id === plan.junctionId);
    const outerR = rbt?.outerRadius ?? 130;
    if (distFromCenter < outerR - 14 || distFromCenter > outerR + 75) {
      return false;
    }

    const myEntryAngle = Math.atan2(car.y - plan.junctionY, car.x - plan.junctionX);
    const checkIntruder = (ox: number, oy: number, oSpeed: number) => {
      if (oSpeed < 12) return false;
      const d = Math.hypot(ox - plan.junctionX, oy - plan.junctionY);
      if (d > outerR + 8 || d < 24) return false;
      // In Y-down counterclockwise roundabouts, traffic approaching our entry from the left has angle slightly > myEntryAngle
      const oAng = Math.atan2(oy - plan.junctionY, ox - plan.junctionX);
      let diff = normalizeAngleRad(oAng - myEntryAngle);
      if (diff < 0) diff += Math.PI * 2;
      return diff > 0.08 && diff < 1.55;
    };

    for (const other of allTraffic) {
      if (other.id === car.id) continue;
      if (checkIntruder(other.x, other.y, other.speed)) return true;
    }
    if (playerDrv && checkIntruder(playerDrv.x, playerDrv.y, Math.abs(playerDrv.speed))) {
      return true;
    }
    return false;
  }

  if (plan.turnKind === 'left') {
    const distToCenter = Math.hypot(car.x - plan.junctionX, car.y - plan.junctionY);
    if (distToCenter > 95 || distToCenter < 22) return false;
    const axis = car.axis ?? 'ew';
    const dir = car.lane === 0 ? -1 : 1;
    const oppDir = -dir;

    const isOncomingConflict = (ox: number, oy: number, oAxis: 'ew' | 'ns', oDir: number, oSpeed: number) => {
      if (oAxis !== axis || oDir !== oppDir || oSpeed < 18) return false;
      const alongFromJct = axis === 'ew' ? (plan.junctionX - ox) * oppDir : (plan.junctionY - oy) * oppDir;
      const perp = axis === 'ew' ? Math.abs(oy - plan.junctionY) : Math.abs(ox - plan.junctionX);
      return perp < 85 && alongFromJct > 10 && alongFromJct < 210;
    };

    for (const other of allTraffic) {
      if (other.id === car.id || other.turnPlan?.turnKind === 'left') continue;
      const oAxis = other.axis ?? 'ew';
      const oDir = other.lane === 0 ? -1 : 1;
      if (isOncomingConflict(other.x, other.y, oAxis, oDir, other.speed)) {
        return true;
      }
    }
    if (playerDrv) {
      const pAxis: 'ew' | 'ns' = Math.abs(Math.cos(playerDrv.angle)) >= Math.abs(Math.sin(playerDrv.angle)) ? 'ew' : 'ns';
      const pDir = pAxis === 'ew' ? (Math.cos(playerDrv.angle) >= 0 ? 1 : -1) : Math.sin(playerDrv.angle) >= 0 ? 1 : -1;
      if (isOncomingConflict(playerDrv.x, playerDrv.y, pAxis, pDir, Math.abs(playerDrv.speed))) {
        return true;
      }
    }
  }

  return false;
}

/**
 * Advances an AI vehicle smoothly along its curved `turnPlan` waypoints without teleporting.
 * Returns true if the vehicle is actively executing a curved maneuver this frame.
 */
export function stepAiTurnPlanMotion(car: LiveTrafficCar, dt: number): boolean {
  const plan = car.turnPlan;
  if (!plan) return false;

  if (plan.wpIndex >= plan.waypoints.length) {
    car.roadId = plan.targetRoadId;
    car.axis = plan.targetAxis;
    car.lane = plan.targetLane;
    car.customAngle = undefined;
    car.turnPlan = null;
    car.blinkerDir = null;
    return false;
  }

  let remainingMove = Math.max(0, car.speed * dt);
  let targetWp = plan.waypoints[plan.wpIndex];

  while (targetWp && remainingMove > 0.0001) {
    const dx = targetWp.x - car.x;
    const dy = targetWp.y - car.y;
    const dist = Math.hypot(dx, dy);
    if (dist <= 0.5) {
      car.x = targetWp.x;
      car.y = targetWp.y;
      plan.wpIndex++;
      targetWp = plan.waypoints[plan.wpIndex];
      continue;
    }
    const desiredAngle = Math.atan2(dy, dx);
    const curAngle = car.customAngle ?? car.visualAngle ?? desiredAngle;
    const diff = normalizeAngleRad(desiredAngle - curAngle);
    car.customAngle = curAngle + diff * Math.min(1, dt * 11);
    car.visualAngle = car.customAngle;
    if (dist <= remainingMove) {
      car.x = targetWp.x;
      car.y = targetWp.y;
      remainingMove -= dist;
      plan.wpIndex++;
      targetWp = plan.waypoints[plan.wpIndex];
    } else {
      car.x += (dx / dist) * remainingMove;
      car.y += (dy / dist) * remainingMove;
      remainingMove = 0;
    }
  }

  if (plan.turnKind === 'roundabout') {
    car.blinkerDir = plan.wpIndex >= plan.waypoints.length - 2 ? 'right' : null;
  } else if (plan.turnKind === 'left' || plan.turnKind === 'right') {
    car.blinkerDir = plan.turnKind;
  }

  if (plan.wpIndex >= plan.waypoints.length) {
    car.roadId = plan.targetRoadId;
    car.axis = plan.targetAxis;
    car.lane = plan.targetLane;
    car.customAngle = undefined;
    car.visualAngle =
      plan.targetAxis === 'ns'
        ? plan.targetLane === 0
          ? -Math.PI / 2
          : Math.PI / 2
        : plan.targetLane === 0
          ? Math.PI
          : 0;
    car.turnPlan = null;
    car.blinkerDir = null;
  }

  return true;
}

export interface CrosswalkHazardEvaluation {
  mustYield: boolean;
  distToStopPx: number;
  targetSpeedPx: number;
  reason: 'signal_red' | 'npc_pedestrian' | 'player_pedestrian' | 'none';
}

/**
 * Evaluates all Polish crosswalks ahead of a vehicle on EITHER EW or NS roads,
 * checking signalized lights + BOTH NPC pedestrians and player on-foot approaching/crossing.
 */
export function evaluateAiCrosswalkHazard(params: {
  x: number;
  y: number;
  axis: 'ew' | 'ns';
  dir: 1 | -1;
  currentSpeedPx: number;
  maxSpeedPx: number;
  vehicleKind?: LiveTrafficVehicleKind;
  nowSec: number;
  pushButtons: Record<string, number>;
  pedestrians: LivePedestrianNpc[];
  playerPed?: { x: number; y: number; activeOnFoot: boolean } | null;
}): CrosswalkHazardEvaluation {
  const { x, y, axis, dir, currentSpeedPx, maxSpeedPx, vehicleKind, nowSec, pushButtons, pedestrians, playerPed } =
    params;

  let closestStopDist = Infinity;
  let bestTargetSpeed = maxSpeedPx;
  let reason: CrosswalkHazardEvaluation['reason'] = 'none';
  const prof = getTrafficVehicleBrakingProfile(vehicleKind);
  const maxLookAhead = Math.max(
    180,
    computePhysicsStoppingDistancePx(Math.max(currentSpeedPx, maxSpeedPx), vehicleKind, 95)
  );

  for (const cw of POLISH_CROSSWALKS) {
    // EW-bound vehicles (axis==='ew') encounter NS crosswalks (`cw.orientation === 'ns'`)
    // NS-bound vehicles (axis==='ns') encounter EW crosswalks (`cw.orientation === 'ew'`)
    const matchesAxis =
      (axis === 'ew' && cw.orientation === 'ns') || (axis === 'ns' && cw.orientation === 'ew');
    if (!matchesAxis) continue;

    let stopDist = Infinity;
    if (axis === 'ew') {
      if (y < cw.yTop - 18 || y > cw.yBot + 18) continue;
      const stopEdge = dir === 1 ? cw.x - cw.width / 2 - 14 : cw.x + cw.width / 2 + 14;
      stopDist = (stopEdge - x) * dir;
    } else {
      const halfW = cw.width / 2;
      if (x < cw.x - halfW - 18 || x > cw.x + halfW + 18) continue;
      const stopEdge = dir === 1 ? cw.yTop - 14 : cw.yBot + 14;
      stopDist = (stopEdge - y) * dir;
    }

    if (stopDist < -4 || stopDist > maxLookAhead) continue;

    let hazardReason: CrosswalkHazardEvaluation['reason'] = 'none';
    if (cw.kind === 'signalized') {
      const sig = getCrosswalkSignalState(cw, nowSec, pushButtons[cw.id] ?? null);
      if (
        sig.vehicleSignal === 'red' ||
        sig.vehicleSignal === 'red_yellow' ||
        (sig.vehicleSignal === 'yellow' && stopDist > Math.max(32, prof.stopMarginPx))
      ) {
        hazardReason = 'signal_red';
      }
    }

    // Check NPC pedestrians currently on or waiting/approaching this crosswalk
    if (hazardReason === 'none') {
      const halfSpan = cw.width / 2 + 38;
      for (let i = 0; i < pedestrians.length; i++) {
        const ped = pedestrians[i];
        if (ped.injuredState) continue;
        const nearX = Math.abs(ped.x - cw.x) <= (cw.orientation === 'ns' ? halfSpan : cw.width / 2 + 44);
        const nearY = ped.y >= cw.yTop - 44 && ped.y <= cw.yBot + 44;
        if (nearX && nearY) {
          hazardReason = 'npc_pedestrian';
          break;
        }
      }
    }

    // Check on-foot player at this crosswalk
    if (hazardReason === 'none' && playerPed?.activeOnFoot) {
      const halfSpan = cw.width / 2 + 38;
      const nearX = Math.abs(playerPed.x - cw.x) <= (cw.orientation === 'ns' ? halfSpan : cw.width / 2 + 44);
      const nearY = playerPed.y >= cw.yTop - 44 && playerPed.y <= cw.yBot + 44;
      if (nearX && nearY) {
        hazardReason = 'player_pedestrian';
      }
    }

    if (hazardReason !== 'none' && stopDist < closestStopDist) {
      closestStopDist = stopDist;
      const res = computePhysicsApproachTargetSpeedPx({
        distToStopPx: Math.max(0, stopDist),
        currentSpeedPx,
        maxSpeedPx,
        vehicleKind,
      });
      bestTargetSpeed = res.targetSpeedPx;
      reason = hazardReason;
    }
  }

  return {
    mustYield: reason !== 'none',
    distToStopPx: closestStopDist,
    targetSpeedPx: bestTargetSpeed,
    reason,
  };
}

export interface StopSignControlEvaluation {
  stopApproachId: string | null;
  distToStopPx: number;
  targetSpeedPx: number;
  holdingAtStop: boolean;
}

/**
 * Evaluates B-20 STOP lines strictly for matching `(axis, dir)` approaches in `ROAD_CONTROLLED_APPROACHES`.
 * Priority roads do NOT trigger B-20 STOP pauses.
 */
export function evaluateAiStopSignControl(
  car: LiveTrafficCar,
  dt: number
): StopSignControlEvaluation {
  if (car.isShopStanding || car.forcedRideActive || car.abandonedForPlayer || car.fleeingAfterRobbery) {
    return { stopApproachId: null, distToStopPx: Infinity, targetSpeedPx: car.maxSpeed, holdingAtStop: false };
  }

  const axis = car.axis ?? 'ew';
  const dir: 1 | -1 = car.lane === 0 ? -1 : 1;
  const cleared = car.clearedStopIds ?? [];
  const lookAhead = computePhysicsStoppingDistancePx(car.maxSpeed, car.vehicleKind, 95);

  for (const app of ROAD_CONTROLLED_APPROACHES) {
    if (app.signKind !== 'stop_b20') continue;
    if (app.axis !== axis || app.dir !== dir) continue;
    if (cleared.includes(app.id)) continue;

    const perpCoord = axis === 'ew' ? car.y : car.x;
    if (perpCoord < app.perpMin || perpCoord > app.perpMax) continue;

    const along = axis === 'ew' ? car.x : car.y;
    const stopDist = (app.stopBarCoord - along) * dir;
    if (stopDist < -12 || stopDist > lookAhead) continue;

    // If holding timer is already running or vehicle arrived right at the P-12 stop bar:
    if (stopDist <= 28 && car.speed <= 16) {
      const rem = (car.stopHoldTimerSec ?? 1.05) - dt;
      car.stopHoldTimerSec = rem;
      if (rem <= 0) {
        car.stopHoldTimerSec = undefined;
        car.clearedStopIds = [...cleared.slice(-6), app.id];
        return {
          stopApproachId: null,
          distToStopPx: Infinity,
          targetSpeedPx: car.maxSpeed,
          holdingAtStop: false,
        };
      }
      return {
        stopApproachId: app.id,
        distToStopPx: stopDist,
        targetSpeedPx: 0,
        holdingAtStop: true,
      };
    }

    const res = computePhysicsApproachTargetSpeedPx({
      distToStopPx: Math.max(0, stopDist),
      currentSpeedPx: car.speed,
      maxSpeedPx: car.maxSpeed,
      vehicleKind: car.vehicleKind,
      stopBufferPx: 14,
    });
    return {
      stopApproachId: app.id,
      distToStopPx: stopDist,
      targetSpeedPx: res.targetSpeedPx,
      holdingAtStop: false,
    };
  }

  return {
    stopApproachId: null,
    distToStopPx: Infinity,
    targetSpeedPx: car.maxSpeed,
    holdingAtStop: false,
  };
}

/**
 * Enables ambient sidewalk pedestrians to wait at S-5 signalized curbs and actively cross
 * Polish crosswalks (`orientation === 'ns'` and `'ew'`), returning true if crosswalk movement took over.
 */
export function stepAmbientPedestrianCrosswalk(
  ped: LivePedestrianNpc,
  nowSec: number,
  pushButtons: Record<string, number>,
  dt: number
): boolean {
  if (ped.injuredState || ped.isDatingNpc || ped.isCarMeetNpc || ped.kind === 'weirdo') {
    return false;
  }

  if (ped.crosswalkState?.phase === 'cooldown') {
    ped.crosswalkState.cooldownSec -= dt;
    if (ped.crosswalkState.cooldownSec <= 0) {
      ped.crosswalkState = undefined;
    }
    return false;
  }

  if (ped.crosswalkState) {
    const st = ped.crosswalkState;
    const cw = POLISH_CROSSWALKS.find((c) => c.id === st.crosswalkId);
    if (!cw) {
      ped.crosswalkState = undefined;
      return false;
    }
    if (st.phase === 'waiting') {
      if (cw.kind === 'signalized') {
        const sig = getCrosswalkSignalState(cw, nowSec, pushButtons[cw.id] ?? null, true);
        if (cw.hasPushButton && !sig.ped.pushButtonQueued && sig.ped.color === 'red' && pushButtons[cw.id] == null) {
          pushButtons[cw.id] = nowSec;
        }
        if (sig.ped.color === 'red') {
          // Wait stationary at the curb facing the crossing
          return true;
        }
      }
      st.phase = 'crossing';
    }
    if (st.phase === 'crossing') {
      const dx = st.targetX - ped.x;
      const dy = st.targetY - ped.y;
      const dist = Math.hypot(dx, dy);
      const step = Math.max(18, ped.speedPxPerSec * 1.15) * dt;
      if (dist <= Math.max(4, step)) {
        ped.x = st.targetX;
        ped.y = st.targetY;
        ped.baseY = st.targetY;
        ped.crosswalkState = {
          crosswalkId: cw.id,
          phase: 'cooldown',
          targetX: ped.x,
          targetY: ped.y,
          resumeY: st.targetY,
          cooldownSec: 18,
        };
      } else {
        ped.x += (dx / dist) * step;
        ped.y += (dy / dist) * step;
      }
      return true;
    }
  }

  // Trigger a realistic crossing (~30% probability when passing directly beside a zebra edge)
  for (let i = 0; i < POLISH_CROSSWALKS.length; i++) {
    const cw = POLISH_CROSSWALKS[i];
    if (cw.orientation !== 'ns') continue;
    if (Math.abs(ped.x - cw.x) <= 8 && ped.y >= cw.yTop - 34 && ped.y <= cw.yBot + 34) {
      const midY = (cw.yTop + cw.yBot) / 2;
      const isTopSide = ped.y < midY;
      // Deterministic lightweight seed so only ~35% of passing pedestrians cross
      const seed = ((ped.id.charCodeAt(ped.id.length - 1) || 7) + i) % 10;
      if (seed < 4) {
        const targetY = isTopSide ? cw.yBot + 18 : cw.yTop - 18;
        ped.crosswalkState = {
          crosswalkId: cw.id,
          phase: cw.kind === 'signalized' ? 'waiting' : 'crossing',
          targetX: cw.x,
          targetY,
          resumeY: targetY,
          cooldownSec: 0,
        };
        return true;
      }
    }
  }

  return false;
}

