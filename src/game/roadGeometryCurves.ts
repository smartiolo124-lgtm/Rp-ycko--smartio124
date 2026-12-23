export interface CurvePoint2D {
  x: number;
  y: number;
}

/**
 * Shared world-to-meter driving scale used across GPS HUD, Canvas off-screen distance tags,
 * 150m advance road warnings, and physics braking calibration.
 * Note: matches `Math.round(distPx / 4.2)` in liveSceneCanvas.ts.
 */
export const WORLD_PX_PER_METER_DRIVING = 4.2;

export function metersToDrivingPx(meters: number): number {
  return meters * WORLD_PX_PER_METER_DRIVING;
}

export function drivingPxToMeters(px: number): number {
  return px / WORLD_PX_PER_METER_DRIVING;
}

/**
 * Maps an exact remaining distance (in meters) onto clean Polish roadside countdown milestones
 * (150 m -> 100 m -> 50 m -> 20 m -> exact meters below 20 m) while preserving monotonic countdown.
 */
export function quantizeWarningDistanceBucketM(exactMeters: number): number {
  const m = Math.max(0, exactMeters);
  if (m >= 125) return 150;
  if (m >= 75) return 100;
  if (m >= 35) return 50;
  if (m >= 18) return 20;
  return Math.max(1, Math.round(m));
}

export function normalizeAngleRad(angle: number): number {
  let a = angle;
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

/**
 * Generates smooth circular-arc corner fillet points between three consecutive points
 * (pPrev -> pCorner -> pNext) so turns at 4-way, T, Y, and skewed junctions follow realistic
 * Polish curb radii with zero sharp 90-degree snaps or corner-cutting.
 */
export function generateCornerFilletArc(
  pPrev: CurvePoint2D,
  pCorner: CurvePoint2D,
  pNext: CurvePoint2D,
  maxTrimPx = 68,
  segments = 7
): CurvePoint2D[] {
  const v1x = pPrev.x - pCorner.x;
  const v1y = pPrev.y - pCorner.y;
  const v2x = pNext.x - pCorner.x;
  const v2y = pNext.y - pCorner.y;
  const len1 = Math.hypot(v1x, v1y);
  const len2 = Math.hypot(v2x, v2y);
  if (len1 < 8 || len2 < 8) {
    return [{ x: pCorner.x, y: pCorner.y }];
  }

  const u1x = v1x / len1;
  const u1y = v1y / len1;
  const u2x = v2x / len2;
  const u2y = v2y / len2;

  const dot = Math.max(-1, Math.min(1, u1x * u2x + u1y * u2y));
  const turnSharpness = 1 + dot; // ~1 for 90 deg, ~0 for 180 deg straight, ~2 for U-turn
  // If nearly straight (> 165 deg), no fillet needed
  if (dot < -0.965) {
    return [{ x: pCorner.x, y: pCorner.y }];
  }

  const trim = Math.min(maxTrimPx, len1 * 0.42, len2 * 0.42) * Math.min(1.15, 0.72 + turnSharpness * 0.35);
  if (trim < 10) {
    return [{ x: pCorner.x, y: pCorner.y }];
  }

  const entryPt: CurvePoint2D = {
    x: pCorner.x + u1x * trim,
    y: pCorner.y + u1y * trim,
  };
  const exitPt: CurvePoint2D = {
    x: pCorner.x + u2x * trim,
    y: pCorner.y + u2y * trim,
  };

  // Quadratic Bezier fillet anchored at the geometric corner vertex gives smooth C1 tangency on both arms
  const pts: CurvePoint2D[] = [];
  const steps = Math.max(3, segments);
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const inv = 1 - t;
    pts.push({
      x: inv * inv * entryPt.x + 2 * inv * t * pCorner.x + t * t * exitPt.x,
      y: inv * inv * entryPt.y + 2 * inv * t * pCorner.y + t * t * exitPt.y,
    });
  }
  return pts;
}

/**
 * Generates smooth counterclockwise Polish roundabout circulatory carriageway waypoints
 * from entryAngle to exitAngle (radians around center), plus gentle flared entry/exit aprons.
 */
export function generateRoundaboutArcPoints(
  cx: number,
  cy: number,
  ringRadius: number,
  entryAngle: number,
  exitAngle: number,
  outerApronRadius?: number
): CurvePoint2D[] {
  // Polish traffic drives on the right and circulates COUNTERCLOCKWISE inside roundabouts.
  // Note: in screen/canvas Y-down coordinates, decreasing angle (dTheta < 0) is counterclockwise visually!
  // Let's verify:
  //   angle = 0 (+X East), angle = +PI/2 (+Y South), angle = PI (-X West), angle = -PI/2 (-Y North).
  //   From South (+PI/2) -> turning right onto ring goes East (0), then North (-PI/2), then West (-PI).
  //   Indeed: +PI/2 -> 0 -> -PI/2 -> -PI is strictly DECREASING angle!
  const pts: CurvePoint2D[] = [];
  const startA = normalizeAngleRad(entryAngle);
  const endA = normalizeAngleRad(exitAngle);

  let ccwDelta = endA - startA;
  while (ccwDelta > -0.18) {
    ccwDelta -= Math.PI * 2;
  }
  // Cap just under a full 360 loop if entry==exit so cars circulate cleanly at most ~330 deg
  if (ccwDelta < -Math.PI * 1.92) {
    ccwDelta = -Math.PI * 1.5;
  }

  const apronR = outerApronRadius ?? ringRadius + 34;

  // Entry transition point (slightly right-flared)
  const entryFlareAngle = startA + 0.14;
  pts.push({
    x: cx + Math.cos(entryFlareAngle) * apronR,
    y: cy + Math.sin(entryFlareAngle) * apronR,
  });

  const arcSteps = Math.max(4, Math.ceil((Math.abs(ccwDelta) / (Math.PI * 2)) * 16));
  for (let i = 0; i <= arcSteps; i++) {
    const frac = i / arcSteps;
    const a = startA + ccwDelta * frac;
    pts.push({
      x: cx + Math.cos(a) * ringRadius,
      y: cy + Math.sin(a) * ringRadius,
    });
  }

  // Exit transition point (smoothly flaring out onto right lane)
  const exitFlareAngle = endA - 0.14;
  pts.push({
    x: cx + Math.cos(exitFlareAngle) * apronR,
    y: cy + Math.sin(exitFlareAngle) * apronR,
  });

  return pts;
}

/**
 * Computes shortest distance from point P to line segment AB, plus clamped t [0..1].
 */
export function projectPointOntoSegment(
  px: number,
  py: number,
  ax: number,
  ay: number,
  bx: number,
  by: number
): { x: number; y: number; t: number; dist: number } {
  const vx = bx - ax;
  const vy = by - ay;
  const lenSq = vx * vx + vy * vy;
  const t = lenSq < 1e-6 ? 0 : Math.max(0, Math.min(1, ((px - ax) * vx + (py - ay) * vy) / lenSq));
  const x = ax + vx * t;
  const y = ay + vy * t;
  return { x, y, t, dist: Math.hypot(px - x, py - y) };
}
