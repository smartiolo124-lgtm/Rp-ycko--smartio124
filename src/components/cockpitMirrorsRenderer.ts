import {
  CITY_ROAD_GRID,
  MC_DX,
  MC_DY,
  MORD_LUK_CONES,
  MORD_LUK_GEOMETRY,
  MORD_PARKING_RECT,
  MORD_YARD_ENTRY_RECT,
  MORD_YARD_RECT,
  Rect,
} from '../game/liveWorld';

export interface MirrorTrafficVehicle {
  x: number;
  y: number;
  angle: number;
  paintHex?: string;
  length?: number;
  width?: number;
  isPolice?: boolean;
  isTruck?: boolean;
  isBus?: boolean;
}

export interface CockpitMirrorRenderInput {
  x: number;
  y: number;
  angle: number;
  speedKmh: number;
  isNight: boolean;
  lightingPhase: 'day' | 'dawn' | 'dusk' | 'night';
  rainIntensity: number;
  snowIntensity: number;
  isMoto: boolean;
  isTruckOrBus: boolean;
  playerPaintHex: string;
  isMordExam: boolean;
  trafficCars: MirrorTrafficVehicle[];
  policeBehind: boolean;
  nowSec: number;
}

interface MirrorCamPt {
  lat: number;
  fwd: number;
}

const MIRROR_NEAR_Z = 4.5;
const MIRROR_MAX_DIST = 540;

function clipMirrorSeg(a: MirrorCamPt, b: MirrorCamPt): [MirrorCamPt, MirrorCamPt] | null {
  if (a.fwd < MIRROR_NEAR_Z && b.fwd < MIRROR_NEAR_Z) return null;
  let p0 = a;
  let p1 = b;
  if (p0.fwd < MIRROR_NEAR_Z) {
    const t = (MIRROR_NEAR_Z - p0.fwd) / Math.max(0.0001, p1.fwd - p0.fwd);
    p0 = { lat: p0.lat + (p1.lat - p0.lat) * t, fwd: MIRROR_NEAR_Z };
  } else if (p1.fwd < MIRROR_NEAR_Z) {
    const t = (MIRROR_NEAR_Z - p1.fwd) / Math.max(0.0001, p0.fwd - p1.fwd);
    p1 = { lat: p1.lat + (p0.lat - p1.lat) * t, fwd: MIRROR_NEAR_Z };
  }
  return [p0, p1];
}

function clipMirrorPoly(pts: MirrorCamPt[]): MirrorCamPt[] {
  const out: MirrorCamPt[] = [];
  for (let i = 0; i < pts.length; i++) {
    const cur = pts[i];
    const prev = pts[(i + pts.length - 1) % pts.length];
    const curIn = cur.fwd >= MIRROR_NEAR_Z;
    const prevIn = prev.fwd >= MIRROR_NEAR_Z;
    if (curIn !== prevIn) {
      const t = (MIRROR_NEAR_Z - prev.fwd) / Math.max(0.0001, cur.fwd - prev.fwd);
      out.push({
        lat: prev.lat + (cur.lat - prev.lat) * t,
        fwd: MIRROR_NEAR_Z,
      });
    }
    if (curIn) out.push(cur);
  }
  return out;
}

function renderMirrorViewport(
  canvas: HTMLCanvasElement | null,
  slot: 'left' | 'center' | 'right',
  data: CockpitMirrorRenderInput
): void {
  if (!canvas) return;
  const cw = canvas.clientWidth || (slot === 'center' ? 160 : 88);
  const ch = canvas.clientHeight || (slot === 'center' ? 38 : 54);
  if (cw < 8 || ch < 8) return;

  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const targetW = Math.round(cw * dpr);
  const targetH = Math.round(ch * dpr);
  if (canvas.width !== targetW || canvas.height !== targetH) {
    canvas.width = targetW;
    canvas.height = targetH;
  }

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.save();
  ctx.scale(dpr, dpr);

  // Vehicle orientation vectors (world forward & right)
  const vfx = Math.cos(data.angle);
  const vfy = Math.sin(data.angle);
  const vrx = -vfy;
  const vry = vfx;

  // Camera placement & rear-looking yaw per mirror
  let camX = data.x;
  let camY = data.y;
  let lookAngle = data.angle + Math.PI;
  let eyeH = data.isTruckOrBus ? 18 : data.isMoto ? 14 : 11.5;

  if (slot === 'left') {
    const latOff = data.isMoto ? -7 : data.isTruckOrBus ? -14.5 : -12;
    const fwdOff = data.isMoto ? 4 : 3;
    camX = data.x + vfx * fwdOff + vrx * latOff;
    camY = data.y + vfy * fwdOff + vry * latOff;
    lookAngle = data.angle + Math.PI + 0.24; // angled slightly outward left
  } else if (slot === 'right') {
    const latOff = data.isMoto ? 7 : data.isTruckOrBus ? 14.5 : 12;
    const fwdOff = data.isMoto ? 4 : 3;
    camX = data.x + vfx * fwdOff + vrx * latOff;
    camY = data.y + vfy * fwdOff + vry * latOff;
    lookAngle = data.angle + Math.PI - 0.24; // angled slightly outward right
  } else {
    // Center rear-view mirror
    camX = data.x - vfx * 6;
    camY = data.y - vfy * 6;
    eyeH = data.isTruckOrBus ? 19 : 12.2;
  }

  // Forward unit vector of mirror view, and right vector (flipped horizontally like a real mirror!)
  const fx = Math.cos(lookAngle);
  const fy = Math.sin(lookAngle);
  // Standard camera right is (-fy, fx); mirror flips left/right so screen-right corresponds to real-world right behind driver
  const rx = fy;
  const ry = -fx;

  const focal = slot === 'center' ? cw * 0.72 : cw * 0.85;
  const horizonY = ch * (slot === 'center' ? 0.36 : 0.34);

  const toCam = (wx: number, wy: number): MirrorCamPt => {
    const dx = wx - camX;
    const dy = wy - camY;
    return {
      lat: dx * rx + dy * ry,
      fwd: dx * fx + dy * fy,
    };
  };

  const proj = (lat: number, h: number, fwd: number) => ({
    x: cw / 2 + (lat / fwd) * focal,
    y: horizonY + ((eyeH - h) / fwd) * focal,
  });

  const drawRect = (rect: Rect, fill: string, stroke?: string, lw = 1) => {
    const c0 = toCam(rect.x, rect.y);
    const c1 = toCam(rect.x + rect.w, rect.y);
    const c2 = toCam(rect.x + rect.w, rect.y + rect.h);
    const c3 = toCam(rect.x, rect.y + rect.h);
    if (
      c0.fwd < MIRROR_NEAR_Z &&
      c1.fwd < MIRROR_NEAR_Z &&
      c2.fwd < MIRROR_NEAR_Z &&
      c3.fwd < MIRROR_NEAR_Z
    ) {
      return;
    }
    const clipped = clipMirrorPoly([c0, c1, c2, c3]);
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
      ctx.lineWidth = lw;
      ctx.stroke();
    }
  };

  const drawLine = (x1: number, y1: number, x2: number, y2: number, color: string, lw = 1.5) => {
    const seg = clipMirrorSeg(toCam(x1, y1), toCam(x2, y2));
    if (!seg) return;
    const p0 = proj(seg[0].lat, 0.15, seg[0].fwd);
    const p1 = proj(seg[1].lat, 0.15, seg[1].fwd);
    ctx.strokeStyle = color;
    ctx.lineWidth = lw;
    ctx.beginPath();
    ctx.moveTo(p0.x, p0.y);
    ctx.lineTo(p1.x, p1.y);
    ctx.stroke();
  };

  // 1. Sky + Ground
  const skyGrad = ctx.createLinearGradient(0, 0, 0, horizonY);
  if (data.lightingPhase === 'night') {
    skyGrad.addColorStop(0, '#020617');
    skyGrad.addColorStop(1, '#1e293b');
  } else if (data.lightingPhase === 'dusk' || data.lightingPhase === 'dawn') {
    skyGrad.addColorStop(0, '#1e1b4b');
    skyGrad.addColorStop(1, '#c2410c');
  } else {
    skyGrad.addColorStop(0, '#2563eb');
    skyGrad.addColorStop(1, '#93c5fd');
  }
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, cw, horizonY + 2);

  ctx.fillStyle = data.isNight ? '#102014' : '#3d6b38';
  ctx.fillRect(0, horizonY, cw, ch - horizonY);

  // 2. Nearby Roads & Asphalt
  const roads = CITY_ROAD_GRID.query(camX, camY, MIRROR_MAX_DIST);
  const asphalt = data.isNight ? '#1c2330' : '#333c4a';
  const sidewalk = data.isNight ? '#334155' : '#94a3b8';

  for (const r of roads) {
    drawRect({ x: r.x - 10, y: r.y - 10, w: r.w + 20, h: r.h + 20 }, sidewalk);
  }
  for (const r of roads) {
    drawRect(r, asphalt);
    // Dashed centerline
    if (r.w > r.h && r.w > 120) {
      const cy = r.y + r.h / 2;
      const startX = Math.max(r.x + 12, Math.floor((camX - 380) / 48) * 48);
      const endX = Math.min(r.x + r.w - 12, camX + 380);
      for (let x = startX; x < endX; x += 48) {
        drawLine(x, cy, Math.min(endX, x + 22), cy, 'rgba(248, 250, 252, 0.72)', 1.2);
      }
    } else if (r.h >= r.w && r.h > 120) {
      const cx = r.x + r.w / 2;
      const startY = Math.max(r.y + 12, Math.floor((camY - 380) / 48) * 48);
      const endY = Math.min(r.y + r.h - 12, camY + 380);
      for (let y = startY; y < endY; y += 48) {
        drawLine(cx, y, cx, Math.min(endY, y + 22), 'rgba(248, 250, 252, 0.72)', 1.2);
      }
    }
  }

  // 3. MORD Parking, Entry & Maneuvering Yard + Curved Łuk lines
  const nearMord =
    Math.hypot(camX - (MORD_YARD_RECT.x + 420), camY - (MORD_YARD_RECT.y + 420)) < 1100;
  if (nearMord) {
    drawRect(MORD_PARKING_RECT, data.isNight ? '#1e2634' : '#3a4352', '#94a3b8', 1);
    drawRect(MORD_YARD_ENTRY_RECT, data.isNight ? '#1e2634' : '#3a4352');
    drawRect(MORD_YARD_RECT, data.isNight ? '#1f2836' : '#3b4554', '#facc15', 1.4);

    const g = MORD_LUK_GEOMETRY;
    const hw = g.laneHalfWidth;

    // Koperta Startowa A & Koperta B & Extra stations
    drawRect(g.startBox, 'rgba(16, 185, 129, 0.28)', '#34d399', 1.6);
    drawRect(g.endBox, 'rgba(250, 204, 21, 0.26)', '#facc15', 1.6);
    drawRect(g.skewParkBox, 'rgba(56, 189, 248, 0.2)', '#38bdf8', 1.2);
    drawRect(g.hillStartBox, 'rgba(245, 158, 11, 0.2)', '#f59e0b', 1.2);
    drawRect(g.rampDockBox, 'rgba(168, 85, 247, 0.2)', '#c084fc', 1.2);

    // White boundary lines along straight + arc + end straight
    for (const off of [-hw, hw]) {
      drawLine(g.straightStartX - off, g.straightStartYMin, g.straightStartX - off, g.straightStartYMax, '#ffffff', 2.2);
      const segs = 12;
      for (let i = 0; i < segs; i++) {
        const t0 = Math.PI - (i / segs) * (Math.PI / 2);
        const t1 = Math.PI - ((i + 1) / segs) * (Math.PI / 2);
        const r = g.arcRadius + off;
        drawLine(
          g.arcCenterX + Math.cos(t0) * r,
          g.arcCenterY + Math.sin(t0) * r,
          g.arcCenterX + Math.cos(t1) * r,
          g.arcCenterY + Math.sin(t1) * r,
          '#ffffff',
          2.2
        );
      }
      drawLine(g.straightEndXMin, g.straightEndY + off, g.straightEndXMax, g.straightEndY + off, '#ffffff', 2.2);
    }
    // Center dashed yellow guide
    drawLine(g.straightStartX, g.straightStartYMin, g.straightStartX, g.straightStartYMax, 'rgba(250,204,21,0.55)', 1.2);
    drawLine(g.straightEndXMin, g.straightEndY, g.straightEndXMax, g.straightEndY, 'rgba(250,204,21,0.55)', 1.2);
  }

  // 4. Depth-sorted 3D items (cones + vehicles behind)
  const queue: Array<{ depth: number; draw: () => void }> = [];

  if (nearMord) {
    for (const cone of MORD_LUK_CONES) {
      const c = toCam(cone.x, cone.y);
      if (c.fwd < MIRROR_NEAR_Z || c.fwd > 460) continue;
      if (Math.abs(c.lat) > c.fwd * 1.4) continue;
      queue.push({
        depth: c.fwd,
        draw: () => {
          const pBase = proj(c.lat, 0, c.fwd);
          const coneH = cone.kind === 'stop_limit' ? 14 : 9.5;
          const pTop = proj(c.lat, coneH, c.fwd);
          const hPx = Math.max(3, pBase.y - pTop.y);
          const wPx = Math.max(2.5, hPx * (cone.kind === 'stop_limit' ? 0.38 : 0.72));
          ctx.fillStyle = cone.kind === 'stop_limit' ? '#ef4444' : '#f97316';
          ctx.beginPath();
          ctx.moveTo(pBase.x - wPx / 2, pBase.y);
          ctx.lineTo(pTop.x - wPx * 0.14, pTop.y);
          ctx.lineTo(pTop.x + wPx * 0.14, pTop.y);
          ctx.lineTo(pBase.x + wPx / 2, pBase.y);
          ctx.closePath();
          ctx.fill();
          // White reflective band
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(pBase.x - wPx * 0.28, pTop.y + hPx * 0.36, wPx * 0.56, Math.max(1.2, hPx * 0.22));
        },
      });
    }
  }

  for (const tv of data.trafficCars) {
    const c = toCam(tv.x, tv.y);
    if (c.fwd < 10 || c.fwd > MIRROR_MAX_DIST) continue;
    if (Math.abs(c.lat) > c.fwd * 1.4) continue;
    queue.push({
      depth: c.fwd,
      draw: () => {
        const w = tv.width ?? 16;
        const h = tv.isTruck || tv.isBus ? 22 : 12;
        const pCenter = proj(c.lat, 0, c.fwd);
        const wPx = Math.max(5, (w / c.fwd) * focal);
        const hPx = Math.max(4, (h / c.fwd) * focal);
        ctx.fillStyle = tv.paintHex || (tv.isPolice ? '#1d4ed8' : '#64748b');
        ctx.fillRect(pCenter.x - wPx / 2, pCenter.y - hPx, wPx, hPx);
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(pCenter.x - wPx * 0.38, pCenter.y - hPx * 0.88, wPx * 0.76, hPx * 0.32);
        // Headlights / Police bar
        ctx.fillStyle = data.isNight ? '#fef08a' : '#e2e8f0';
        ctx.fillRect(pCenter.x - wPx * 0.42, pCenter.y - hPx * 0.38, wPx * 0.18, Math.max(1.5, hPx * 0.16));
        ctx.fillRect(pCenter.x + wPx * 0.24, pCenter.y - hPx * 0.38, wPx * 0.18, Math.max(1.5, hPx * 0.16));
        if (tv.isPolice) {
          const flash = Math.floor(data.nowSec * 8) % 2 === 0;
          ctx.fillStyle = flash ? '#3b82f6' : '#ef4444';
          ctx.fillRect(pCenter.x - wPx * 0.25, pCenter.y - hPx - 2.5, wPx * 0.5, 2.5);
        }
      },
    });
  }

  queue.sort((a, b) => b.depth - a.depth);
  for (const item of queue) item.draw();

  // 5. Own Vehicle Rear Flank Reference Edge inside Side Mirrors (Crucial for Łuk reversing!)
  if (!data.isMoto && slot === 'left') {
    // Own left body flank visible on the inner (right) edge of the left mirror
    ctx.fillStyle = data.playerPaintHex || '#2563eb';
    ctx.beginPath();
    ctx.moveTo(cw * 0.84, ch);
    ctx.lineTo(cw * 0.88, horizonY + 4);
    ctx.lineTo(cw, horizonY + 2);
    ctx.lineTo(cw, ch);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.lineWidth = 1;
    ctx.stroke();
    // Tail lamp hint
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(cw * 0.87, horizonY + (ch - horizonY) * 0.35, 3, 5);
  } else if (!data.isMoto && slot === 'right') {
    // Own right body flank visible on the inner (left) edge of the right mirror
    ctx.fillStyle = data.playerPaintHex || '#2563eb';
    ctx.beginPath();
    ctx.moveTo(cw * 0.16, ch);
    ctx.lineTo(cw * 0.12, horizonY + 4);
    ctx.lineTo(0, horizonY + 2);
    ctx.lineTo(0, ch);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.lineWidth = 1;
    ctx.stroke();
    // Tail lamp hint
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(cw * 0.1, horizonY + (ch - horizonY) * 0.35, 3, 5);
  }

  // Police flashing tint in mirror if police is behind
  if (data.policeBehind) {
    const pulse = Math.floor(data.nowSec * 6) % 2 === 0;
    ctx.fillStyle = pulse ? 'rgba(59,130,246,0.22)' : 'rgba(239,68,68,0.22)';
    ctx.fillRect(0, 0, cw, ch);
  }

  // Subtle mirror glass reflection
  const glass = ctx.createLinearGradient(0, 0, cw, ch);
  glass.addColorStop(0, 'rgba(255,255,255,0.12)');
  glass.addColorStop(0.45, 'rgba(255,255,255,0)');
  glass.addColorStop(1, 'rgba(15,23,42,0.16)');
  ctx.fillStyle = glass;
  ctx.fillRect(0, 0, cw, ch);

  ctx.restore();
}

export function renderCockpitMirrors(
  canvases: {
    left: HTMLCanvasElement | null;
    center: HTMLCanvasElement | null;
    right: HTMLCanvasElement | null;
  },
  data: CockpitMirrorRenderInput
): void {
  renderMirrorViewport(canvases.left, 'left', data);
  renderMirrorViewport(canvases.right, 'right', data);
  if (!data.isMoto) {
    renderMirrorViewport(canvases.center, 'center', data);
  }
}
