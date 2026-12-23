import {
  drivingPxToMeters,
  normalizeAngleRad,
  quantizeWarningDistanceBucketM,
} from './roadGeometryCurves';
import {
  ROAD_CONTROLLED_APPROACHES,
  ROAD_JUNCTION_TOPOLOGIES,
  RoadJunctionTopology,
} from './roadTopology';
import { POLISH_CROSSWALKS, PolishCrosswalkSpec } from './trafficSignals';

export type IntersectionWarningKind =
  | 'RONDO'
  | 'SKRZYŻOWANIE ZE ŚWIATŁAMI'
  | 'SKRZYŻOWANIE Z PIERWSZEŃSTWEM'
  | 'SKRZYŻOWANIE';

export interface AheadIntersectionWarning {
  id: string;
  label: string;
  warningTitle: IntersectionWarningKind;
  topologyKind: RoadJunctionTopology['kind'];
  x: number;
  y: number;
  boardX: number;
  boardY: number;
  exactDistanceM: number;
  displayDistanceM: number;
  arrowDirection: 'straight' | 'left' | 'right' | 'roundabout';
  arrowAngleRad: number;
}

export interface AheadStopWarning {
  id: string;
  junctionId: string;
  label: string;
  x: number;
  y: number;
  boardX: number;
  boardY: number;
  exactDistanceM: number;
  displayDistanceM: number;
  arrowAngleRad: number;
  axis: 'ew' | 'ns';
  dir: 1 | -1;
  stopBarCoord: number;
}

export interface AheadCrosswalkWarning {
  id: string;
  label: string;
  crosswalkKind: PolishCrosswalkSpec['kind'];
  x: number;
  y: number;
  boardX: number;
  boardY: number;
  exactDistanceM: number;
  displayDistanceM: number;
  arrowAngleRad: number;
  isSchoolZone: boolean;
}

export interface AheadRoadHazardsSnapshot {
  intersectionWarning: AheadIntersectionWarning | null;
  stopWarning: AheadStopWarning | null;
  crosswalkWarning: AheadCrosswalkWarning | null;
}

export interface DetectHazardsParams {
  x: number;
  y: number;
  angle: number;
  activeGpsWaypoints?: Array<{ x: number; y: number }>;
  maxWarningMeters?: number;
}

/**
 * Single unified hazard detector for 150m advance roadside warnings:
 * - Intersections (`SKRZYŻOWANIE`, `SKRZYŻOWANIE ZE ŚWIATŁAMI`, `RONDO`, `SKRZYŻOWANIE Z PIERWSZEŃSTWEM`)
 * - Controlled STOP (`B-20`) approaches (ONLY on matching minor-road axis & direction — NEVER on priority roads!)
 * - Pedestrian Crosswalks (`D-6`, both EW and NS road orientations)
 */
export function detectAheadRoadHazards(params: DetectHazardsParams): AheadRoadHazardsSnapshot {
  const { x, y, angle, activeGpsWaypoints } = params;
  const maxWarnM = params.maxWarningMeters ?? 155;
  const fwdX = Math.cos(angle);
  const fwdY = Math.sin(angle);
  const rightX = -fwdY;
  const rightY = fwdX;
  const dominantAxis: 'ew' | 'ns' = Math.abs(fwdX) >= Math.abs(fwdY) ? 'ew' : 'ns';
  const dominantDir: 1 | -1 = dominantAxis === 'ew' ? (fwdX >= 0 ? 1 : -1) : fwdY >= 0 ? 1 : -1;

  // 1. Closest intersection within ~150m ahead on the player's road course
  let bestInt: AheadIntersectionWarning | null = null;
  let bestIntDistPx = Infinity;

  for (const jn of ROAD_JUNCTION_TOPOLOGIES) {
    const dx = jn.x - x;
    const dy = jn.y - y;
    const fwdProj = dx * fwdX + dy * fwdY;
    const latOffset = Math.abs(dx * rightX + dy * rightY);

    // Must be ahead of junction entry / center and within the same road corridor
    const clearanceDistPx = fwdProj - (dominantAxis === 'ew' ? jn.halfW : jn.halfH) * 0.45;
    if (clearanceDistPx < 8) continue;
    const maxLat = Math.max(88, (dominantAxis === 'ew' ? jn.halfH : jn.halfW) + 28);
    if (latOffset > maxLat) continue;

    const exactM = drivingPxToMeters(clearanceDistPx);
    if (exactM > maxWarnM) continue;

    if (clearanceDistPx < bestIntDistPx) {
      bestIntDistPx = clearanceDistPx;

      let warningTitle: IntersectionWarningKind = 'SKRZYŻOWANIE';
      if (jn.kind === 'roundabout') {
        warningTitle = 'RONDO';
      } else if (jn.hasTrafficSignals) {
        warningTitle = 'SKRZYŻOWANIE ZE ŚWIATŁAMI';
      } else if (jn.priorityAxis === dominantAxis) {
        warningTitle = 'SKRZYŻOWANIE Z PIERWSZEŃSTWEM';
      }

      // Inspect GPS route past the junction if present to determine directional arrow
      let arrowDir: AheadIntersectionWarning['arrowDirection'] =
        jn.kind === 'roundabout' ? 'roundabout' : 'straight';
      let arrowAng = Math.atan2(dy, dx);

      if (activeGpsWaypoints && activeGpsWaypoints.length > 0) {
        const afterJctWp = activeGpsWaypoints.find(
          (wp) => Math.hypot(wp.x - jn.x, wp.y - jn.y) > Math.max(jn.halfW, jn.halfH) + 35
        );
        if (afterJctWp) {
          const outAng = Math.atan2(afterJctWp.y - jn.y, afterJctWp.x - jn.x);
          const turnDiff = normalizeAngleRad(outAng - angle);
          if (jn.kind !== 'roundabout') {
            if (turnDiff > 0.45) arrowDir = 'right';
            else if (turnDiff < -0.45) arrowDir = 'left';
            else arrowDir = 'straight';
          }
          arrowAng = outAng;
        }
      }

      const boardDistAlong = Math.min(clearanceDistPx, Math.max(76, Math.min(155, clearanceDistPx * 0.32)));
      bestInt = {
        id: jn.id,
        label: jn.label,
        warningTitle,
        topologyKind: jn.kind,
        x: jn.x,
        y: jn.y,
        boardX: x + fwdX * boardDistAlong + rightX * 82,
        boardY: y + fwdY * boardDistAlong + rightY * 82,
        exactDistanceM: Math.round(exactM),
        displayDistanceM: quantizeWarningDistanceBucketM(exactM),
        arrowDirection: arrowDir,
        arrowAngleRad: arrowAng,
      };
    }
  }

  // 2. Closest B-20 STOP controlled approach matching exact road corridor, axis & travel direction
  let bestStop: AheadStopWarning | null = null;
  let bestStopDistPx = Infinity;

  for (const app of ROAD_CONTROLLED_APPROACHES) {
    if (app.signKind !== 'stop_b20') continue;
    // Strict directional alignment: must be travelling on the minor controlled approach!
    const dirAlign = app.axis === 'ew' ? fwdX * app.dir : fwdY * app.dir;
    if (dirAlign < 0.68) continue;

    const perpCoord = app.axis === 'ew' ? y : x;
    if (perpCoord < app.perpMin - 22 || perpCoord > app.perpMax + 22) continue;

    const along = app.axis === 'ew' ? x : y;
    const distToBarPx = (app.stopBarCoord - along) * app.dir;
    if (distToBarPx < 8) continue;

    const exactM = drivingPxToMeters(distToBarPx);
    if (exactM > maxWarnM) continue;

    if (distToBarPx < bestStopDistPx) {
      bestStopDistPx = distToBarPx;
      const boardDistAlong = Math.min(distToBarPx, Math.max(68, Math.min(142, distToBarPx * 0.28)));
      bestStop = {
        id: app.id,
        junctionId: app.junctionId,
        label: app.label,
        x: app.stopX,
        y: app.stopY,
        boardX: x + fwdX * boardDistAlong + rightX * 78,
        boardY: y + fwdY * boardDistAlong + rightY * 78,
        exactDistanceM: Math.round(exactM),
        displayDistanceM: quantizeWarningDistanceBucketM(exactM),
        arrowAngleRad: Math.atan2(app.stopY - y, app.stopX - x),
        axis: app.axis,
        dir: app.dir,
        stopBarCoord: app.stopBarCoord,
      };
    }
  }

  // 3. Closest Pedestrian Crosswalk (D-6) within ~150m ahead on BOTH EW & NS roads
  let bestCw: AheadCrosswalkWarning | null = null;
  let bestCwDistPx = Infinity;

  for (const cw of POLISH_CROSSWALKS) {
    const matchesAxis =
      (dominantAxis === 'ew' && cw.orientation === 'ns') ||
      (dominantAxis === 'ns' && cw.orientation === 'ew');
    if (!matchesAxis) continue;

    let distToEdgePx = Infinity;
    let cwTargetX = cw.x;
    let cwTargetY = (cw.yTop + cw.yBot) / 2;

    if (dominantAxis === 'ew') {
      if (y < cw.yTop - 28 || y > cw.yBot + 28) continue;
      const edgeX = dominantDir === 1 ? cw.x - cw.width / 2 : cw.x + cw.width / 2;
      distToEdgePx = (edgeX - x) * dominantDir;
      cwTargetY = y;
    } else {
      const halfW = cw.width / 2;
      if (x < cw.x - halfW - 28 || x > cw.x + halfW + 28) continue;
      const edgeY = dominantDir === 1 ? cw.yTop : cw.yBot;
      distToEdgePx = (edgeY - y) * dominantDir;
      cwTargetX = x;
    }

    if (distToEdgePx < 8) continue;
    const exactM = drivingPxToMeters(distToEdgePx);
    if (exactM > maxWarnM) continue;

    if (distToEdgePx < bestCwDistPx) {
      bestCwDistPx = distToEdgePx;
      const boardDistAlong = Math.min(distToEdgePx, Math.max(74, Math.min(152, distToEdgePx * 0.31)));
      // Offset right shoulder anchor slightly past stop/intersection board if near same along-distance
      const sameDistBump =
        bestStop && Math.abs(boardDistAlong - Math.min(bestStopDistPx, Math.max(68, Math.min(142, bestStopDistPx * 0.28)))) < 42
          ? 36
          : 0;
      bestCw = {
        id: cw.id,
        label: cw.label,
        crosswalkKind: cw.kind,
        x: cwTargetX,
        y: cwTargetY,
        boardX: x + fwdX * (boardDistAlong + sameDistBump) + rightX * 84,
        boardY: y + fwdY * (boardDistAlong + sameDistBump) + rightY * 84,
        exactDistanceM: Math.round(exactM),
        displayDistanceM: quantizeWarningDistanceBucketM(exactM),
        arrowAngleRad: Math.atan2(cwTargetY - y, cwTargetX - x),
        isSchoolZone: Boolean(cw.isSchoolZone),
      };
    }
  }

  return {
    intersectionWarning: bestInt,
    stopWarning: bestStop,
    crosswalkWarning: bestCw,
  };
}

export interface PlayerStopComplianceState {
  satisfiedIds: Record<string, number>;
  violatedCooldowns: Record<string, number>;
}

/**
 * Evaluates whether a player vehicle stopped cleanly at an active B-20 STOP line
 * or ran through the stop line without stopping.
 */
export function evaluatePlayerStopSignCompliance(params: {
  x: number;
  y: number;
  angle: number;
  speedKmh: number;
  nowMs: number;
  state: PlayerStopComplianceState;
}): { violatedApproach: { id: string; label: string } | null; satisfiedApproachId: string | null } {
  const { x, y, angle, speedKmh, nowMs, state } = params;
  const fwdX = Math.cos(angle);
  const fwdY = Math.sin(angle);
  let violatedApproach: { id: string; label: string } | null = null;
  let satisfiedApproachId: string | null = null;

  for (const app of ROAD_CONTROLLED_APPROACHES) {
    if (app.signKind !== 'stop_b20') continue;
    const dirAlign = app.axis === 'ew' ? fwdX * app.dir : fwdY * app.dir;
    if (dirAlign < 0.7) continue;

    const perp = app.axis === 'ew' ? y : x;
    if (perp < app.perpMin - 18 || perp > app.perpMax + 18) continue;

    const along = app.axis === 'ew' ? x : y;
    const signedDistToBar = (app.stopBarCoord - along) * app.dir; // >0 = before bar, <0 = past bar

    // Player came to a proper stop within [-14 .. +68 px] of the stop bar
    if (signedDistToBar >= -14 && signedDistToBar <= 68 && speedKmh <= 2.5) {
      state.satisfiedIds[app.id] = nowMs;
      satisfiedApproachId = app.id;
      continue;
    }

    // Player crossed well past the P-12 stop bar without having stopped in the last 18 seconds
    if (signedDistToBar < -22 && signedDistToBar > -78 && speedKmh > 14) {
      const satMs = state.satisfiedIds[app.id] ?? 0;
      const lastViolMs = state.violatedCooldowns[app.id] ?? 0;
      if (nowMs - satMs > 18000 && nowMs - lastViolMs > 28000) {
        state.violatedCooldowns[app.id] = nowMs;
        violatedApproach = { id: app.id, label: app.label };
      }
    }
  }

  return { violatedApproach, satisfiedApproachId };
}
