import type { TripVisualMode } from '../game/psychoactiveVisuals';

export interface TripWorldRenderParams {
  ctx: CanvasRenderingContext2D;
  w: number;
  h: number;
  nowSec: number;
  speed: number;
  mode: TripVisualMode;
  meltStrength: number; // 0..1
  dimensionStrength: number; // 0..1
  paradiseStrength: number; // 0..1
  pinkSunGlow: number; // 0..1
  accentHex: string;
  secondaryHex: string;
  compact: boolean;
}

const pos = (v: number, min = 0.5) => Math.max(min, Number.isFinite(v) ? v : min);

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  if (clean.length === 6) {
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    if (Number.isFinite(r) && Number.isFinite(g) && Number.isFinite(b)) {
      return `rgba(${r}, ${g}, ${b}, ${Math.max(0, Math.min(1, alpha)).toFixed(3)})`;
    }
  }
  return `rgba(244, 114, 182, ${Math.max(0, Math.min(1, alpha)).toFixed(3)})`;
}

function drawSunAndRays(
  ctx: CanvasRenderingContext2D,
  sunX: number,
  sunY: number,
  sunR: number,
  nowSec: number,
  speed: number,
  alpha: number,
  rayCount: number,
  maxR: number
) {
  ctx.save();
  // Soft rose-gold atmospheric halo
  const halo = ctx.createRadialGradient(sunX, sunY, sunR * 0.25, sunX, sunY, pos(sunR * 5.2));
  halo.addColorStop(0, `rgba(255, 251, 235, ${0.95 * alpha})`);
  halo.addColorStop(0.22, `rgba(254, 240, 138, ${0.65 * alpha})`);
  halo.addColorStop(0.5, `rgba(251, 207, 232, ${0.38 * alpha})`);
  halo.addColorStop(1, 'rgba(251, 207, 232, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(sunX, sunY, pos(sunR * 5.2), 0, Math.PI * 2);
  ctx.fill();

  // Rotating high-contrast sunlit rays
  ctx.translate(sunX, sunY);
  ctx.rotate(nowSec * 0.055 * speed);
  for (let i = 0; i < rayCount; i++) {
    const a = (i / rayCount) * Math.PI * 2;
    const width = 0.09 + 0.04 * Math.sin(nowSec * 0.8 + i * 1.7);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, pos(maxR * 1.15), a - width * 0.5, a + width * 0.5);
    ctx.closePath();
    ctx.fillStyle =
      i % 2 === 0
        ? `rgba(255, 247, 237, ${0.2 * alpha})`
        : `rgba(249, 168, 212, ${0.14 * alpha})`;
    ctx.fill();
  }
  ctx.restore();

  // Crisp glowing sun disc
  ctx.save();
  const disc = ctx.createRadialGradient(sunX, sunY, sunR * 0.1, sunX, sunY, pos(sunR));
  disc.addColorStop(0, `rgba(255, 255, 255, ${0.98 * alpha})`);
  disc.addColorStop(0.68, `rgba(254, 243, 199, ${0.92 * alpha})`);
  disc.addColorStop(1, `rgba(253, 164, 175, ${0.72 * alpha})`);
  ctx.fillStyle = disc;
  ctx.beginPath();
  ctx.arc(sunX, sunY, pos(sunR), 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawPastelClouds(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  nowSec: number,
  speed: number,
  alpha: number,
  compact: boolean
) {
  const count = compact ? 3 : 5;
  ctx.save();
  for (let i = 0; i < count; i++) {
    const baseSpeed = 8 + i * 3.5;
    const x = ((i * (w / count) + nowSec * baseSpeed * speed) % (w + 260)) - 130;
    const y = h * (0.14 + (i % 3) * 0.085) + Math.sin(nowSec * 0.4 + i) * 4;
    const rw = (compact ? 48 : 88) + (i % 2) * 26;
    const rh = rw * 0.28;

    const grad = ctx.createLinearGradient(x, y - rh, x, y + rh);
    grad.addColorStop(0, `rgba(255, 251, 235, ${0.82 * alpha})`);
    grad.addColorStop(0.58, `rgba(252, 231, 243, ${0.68 * alpha})`);
    grad.addColorStop(1, `rgba(244, 114, 182, ${0.28 * alpha})`);
    ctx.fillStyle = grad;

    ctx.beginPath();
    ctx.ellipse(x, y, rw * 0.65, rh * 0.72, 0, 0, Math.PI * 2);
    ctx.ellipse(x - rw * 0.36, y + rh * 0.16, rw * 0.38, rh * 0.56, 0, 0, Math.PI * 2);
    ctx.ellipse(x + rw * 0.36, y + rh * 0.18, rw * 0.42, rh * 0.58, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawSunMotes(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  nowSec: number,
  speed: number,
  alpha: number,
  count: number,
  pinkPetals: boolean
) {
  ctx.save();
  for (let i = 0; i < count; i++) {
    const seed = i * 37.31;
    const px = ((Math.sin(seed) * 0.5 + 0.5) * w + nowSec * (14 + (i % 5) * 6) * speed) % (w + 20) - 10;
    const py =
      ((Math.cos(seed * 1.3) * 0.5 + 0.5) * h +
        Math.sin(nowSec * (0.9 + (i % 4) * 0.3) * speed + i) * 24 +
        (pinkPetals ? nowSec * (10 + (i % 3) * 5) * speed : -nowSec * 5 * speed) +
        h * 4) %
      h;
    const r = pinkPetals ? 2.8 + (i % 3) * 1.4 : 1.8 + (i % 3) * 1.1;
    ctx.save();
    ctx.translate(px, py);
    if (pinkPetals) {
      ctx.rotate(nowSec * (1.2 + (i % 3) * 0.4) * speed + i);
      ctx.fillStyle =
        i % 3 === 0
          ? `rgba(255, 251, 235, ${0.88 * alpha})`
          : i % 3 === 1
            ? `rgba(251, 207, 232, ${0.9 * alpha})`
            : `rgba(244, 114, 182, ${0.78 * alpha})`;
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 1.5, r * 0.85, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      const g = ctx.createRadialGradient(0, 0, 0.3, 0, 0, r * 2.5);
      g.addColorStop(0, `rgba(255, 251, 235, ${0.9 * alpha})`);
      g.addColorStop(0.5, `rgba(249, 168, 212, ${0.55 * alpha})`);
      g.addColorStop(1, 'rgba(249, 168, 212, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, r * 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
  ctx.restore();
}

function renderParadiseSkyBackdrop(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  alpha: number,
  variant: 'mountains' | 'forest' | 'sea'
) {
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  if (variant === 'mountains') {
    sky.addColorStop(0, `rgba(253, 242, 248, ${alpha * 0.94})`);
    sky.addColorStop(0.28, `rgba(252, 207, 232, ${alpha * 0.9})`);
    sky.addColorStop(0.56, `rgba(249, 168, 212, ${alpha * 0.85})`);
    sky.addColorStop(0.76, `rgba(254, 243, 199, ${alpha * 0.88})`);
    sky.addColorStop(1, `rgba(255, 228, 230, ${alpha * 0.82})`);
  } else if (variant === 'forest') {
    sky.addColorStop(0, `rgba(254, 249, 195, ${alpha * 0.88})`);
    sky.addColorStop(0.32, `rgba(252, 231, 243, ${alpha * 0.86})`);
    sky.addColorStop(0.62, `rgba(249, 168, 212, ${alpha * 0.72})`);
    sky.addColorStop(1, `rgba(220, 252, 231, ${alpha * 0.75})`);
  } else {
    sky.addColorStop(0, `rgba(255, 241, 242, ${alpha * 0.92})`);
    sky.addColorStop(0.25, `rgba(251, 207, 232, ${alpha * 0.9})`);
    sky.addColorStop(0.5, `rgba(254, 240, 138, ${alpha * 0.84})`);
    sky.addColorStop(0.65, `rgba(244, 114, 182, ${alpha * 0.74})`);
    sky.addColorStop(1, `rgba(251, 207, 232, ${alpha * 0.78})`);
  }
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);
}

/** Sunlit, high-contrast softly pink mountain range vista */
function renderParadiseMountains(p: TripWorldRenderParams, alpha: number) {
  const { ctx, w, h, nowSec, speed, compact } = p;
  if (alpha <= 0.02) return;
  const maxR = Math.hypot(w / 2, h / 2);

  ctx.save();
  ctx.globalAlpha = Math.min(0.9, alpha * 0.88);
  renderParadiseSkyBackdrop(ctx, w, h, 1, 'mountains');

  const sunX = w * (0.5 + 0.06 * Math.sin(nowSec * 0.16 * speed));
  const sunY = h * 0.27;
  drawSunAndRays(ctx, sunX, sunY, Math.min(w, h) * 0.1, nowSec, speed, 0.95, compact ? 10 : 16, maxR);
  drawPastelClouds(ctx, w, h, nowSec, speed, 0.85, compact);

  // 3 crisp high-contrast layered mountain ranges with sunlit pink-gold ridges
  const ranges = [
    { baseY: h * 0.64, amp: h * 0.18, freq: 2.3, shift: 0.4, fillTop: '#f9a8d4', fillBot: '#c084fc', ridge: '#fffbeb', speed: 0.02 },
    { baseY: h * 0.74, amp: h * 0.21, freq: 3.1, shift: 1.9, fillTop: '#fb7185', fillBot: '#9d174d', ridge: '#fef3c7', speed: 0.04 },
    { baseY: h * 0.86, amp: h * 0.18, freq: 3.8, shift: 3.3, fillTop: '#881337', fillBot: '#4c0519', ridge: '#fda4af', speed: 0.065 },
  ];

  const step = compact ? 14 : 10;
  for (let r = 0; r < ranges.length; r++) {
    const cfg = ranges[r];
    const pts: Array<{ x: number; y: number }> = [];
    for (let x = -step; x <= w + step; x += step) {
      const t = (x / w) * Math.PI * cfg.freq + cfg.shift + nowSec * cfg.speed * speed;
      const peak =
        Math.abs(Math.sin(t)) * 0.62 +
        Math.abs(Math.sin(t * 2.13 + 0.7)) * 0.28 +
        Math.abs(Math.cos(t * 3.7)) * 0.1;
      pts.push({ x, y: cfg.baseY - peak * cfg.amp });
    }

    const grad = ctx.createLinearGradient(0, cfg.baseY - cfg.amp, 0, h);
    grad.addColorStop(0, cfg.fillTop);
    grad.addColorStop(1, cfg.fillBot);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(-step, h);
    for (const pt of pts) ctx.lineTo(pt.x, pt.y);
    ctx.lineTo(w + step, h);
    ctx.closePath();
    ctx.fill();

    // Sunlit high-contrast pink-gold crest edge
    ctx.strokeStyle = cfg.ridge;
    ctx.lineWidth = r === 2 ? 2.4 : 1.9;
    ctx.beginPath();
    pts.forEach((pt, idx) => (idx === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
    ctx.stroke();

    // Soft valley mist between layers
    if (r < 2) {
      const mist = ctx.createLinearGradient(0, cfg.baseY - 26, 0, cfg.baseY + 26);
      mist.addColorStop(0, 'rgba(255, 241, 242, 0)');
      mist.addColorStop(0.5, 'rgba(255, 241, 242, 0.36)');
      mist.addColorStop(1, 'rgba(255, 241, 242, 0)');
      ctx.fillStyle = mist;
      ctx.fillRect(0, cfg.baseY - 26, w, 52);
    }
  }

  drawSunMotes(ctx, w, h, nowSec, speed, 0.92, compact ? 12 : 24, true);
  ctx.restore();
}

/** Sunlit, high-contrast softly pink blossom forest with diagonal golden sunbeams */
function renderParadiseForest(p: TripWorldRenderParams, alpha: number) {
  const { ctx, w, h, nowSec, speed, compact } = p;
  if (alpha <= 0.02) return;
  const maxR = Math.hypot(w / 2, h / 2);

  ctx.save();
  ctx.globalAlpha = Math.min(0.9, alpha * 0.86);
  renderParadiseSkyBackdrop(ctx, w, h, 1, 'forest');

  const sunX = w * 0.24;
  const sunY = h * 0.19;
  drawSunAndRays(ctx, sunX, sunY, Math.min(w, h) * 0.095, nowSec, speed, 0.92, compact ? 9 : 14, maxR);

  // Diagonal crepuscular sunlit beams filtering through forest canopy
  ctx.save();
  for (let i = 0; i < (compact ? 4 : 6); i++) {
    const bx = w * (0.06 + i * 0.16) + Math.sin(nowSec * 0.25 + i) * 14;
    const bw = 38 + (i % 2) * 26;
    const beam = ctx.createLinearGradient(bx, 0, bx + h * 0.35, h);
    beam.addColorStop(0, 'rgba(255, 251, 235, 0.34)');
    beam.addColorStop(0.55, 'rgba(252, 231, 243, 0.18)');
    beam.addColorStop(1, 'rgba(252, 231, 243, 0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(bx, 0);
    ctx.lineTo(bx + bw, 0);
    ctx.lineTo(bx + h * 0.38 + bw * 1.4, h);
    ctx.lineTo(bx + h * 0.38, h);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Rolling sunlit meadow hills
  const hills = [
    { y: h * 0.72, amp: 24, colA: '#f9a8d4', colB: '#10b981' },
    { y: h * 0.84, amp: 18, colA: '#34d399', colB: '#065f46' },
  ];
  hills.forEach((hl, idx) => {
    const g = ctx.createLinearGradient(0, hl.y - hl.amp, 0, h);
    g.addColorStop(0, hl.colA);
    g.addColorStop(1, hl.colB);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(0, h);
    for (let x = 0; x <= w; x += 24) {
      const y = hl.y + Math.sin((x / w) * Math.PI * (2 + idx) + idx * 1.3 + nowSec * 0.08 * speed) * hl.amp;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();
  });

  // Layered pines & pink blossom canopies swaying gently
  const treeCount = compact ? 7 : 13;
  for (let i = 0; i < treeCount; i++) {
    const frac = i / Math.max(1, treeCount - 1);
    const tx = w * (0.04 + frac * 0.92);
    const depth = i % 3;
    const baseY = h * (depth === 0 ? 0.74 : depth === 1 ? 0.82 : 0.92);
    const treeH = h * (depth === 0 ? 0.3 : depth === 1 ? 0.42 : 0.56);
    const sway = Math.sin(nowSec * 0.8 * speed + i * 1.7) * (depth + 1) * 2.2;

    if (i % 2 === 0) {
      // Sunlit evergreen pine silhouette with rose-gold highlight
      const pineGrad = ctx.createLinearGradient(tx, baseY - treeH, tx, baseY);
      pineGrad.addColorStop(0, depth === 0 ? '#f472b6' : depth === 1 ? '#047857' : '#064e3b');
      pineGrad.addColorStop(1, depth === 0 ? '#065f46' : '#022c22');
      ctx.fillStyle = pineGrad;
      for (let tier = 0; tier < 3; tier++) {
        const ty = baseY - treeH * (0.35 + tier * 0.25);
        const tw = treeH * (0.28 - tier * 0.06);
        const th = treeH * 0.34;
        ctx.beginPath();
        ctx.moveTo(tx + sway * (tier + 1) * 0.4, ty - th);
        ctx.lineTo(tx - tw + sway * tier * 0.2, ty);
        ctx.lineTo(tx + tw + sway * tier * 0.2, ty);
        ctx.closePath();
        ctx.fill();
      }
      ctx.fillStyle = '#500724';
      ctx.fillRect(tx - 3, baseY - treeH * 0.22, 6, treeH * 0.22);
    } else {
      // Blossom tree with crisp sunlit pink canopy
      ctx.fillStyle = '#4c0519';
      ctx.fillRect(tx - 3.5, baseY - treeH * 0.48, 7, treeH * 0.48);
      const canopyR = treeH * 0.26;
      const cx = tx + sway * 0.7;
      const cy = baseY - treeH * 0.52;
      const cg = ctx.createRadialGradient(cx - canopyR * 0.25, cy - canopyR * 0.25, 2, cx, cy, pos(canopyR));
      cg.addColorStop(0, '#fff1f2');
      cg.addColorStop(0.55, '#f9a8d4');
      cg.addColorStop(1, '#be185d');
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.arc(cx, cy, pos(canopyR), 0, Math.PI * 2);
      ctx.arc(cx - canopyR * 0.65, cy + canopyR * 0.22, pos(canopyR * 0.68), 0, Math.PI * 2);
      ctx.arc(cx + canopyR * 0.62, cy + canopyR * 0.18, pos(canopyR * 0.64), 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawSunMotes(ctx, w, h, nowSec, speed, 0.95, compact ? 14 : 30, true);
  ctx.restore();
}

/** Sunlit, high-contrast softly pink sparkling sea with golden sun reflection path */
function renderParadiseSea(p: TripWorldRenderParams, alpha: number) {
  const { ctx, w, h, nowSec, speed, compact } = p;
  if (alpha <= 0.02) return;
  const maxR = Math.hypot(w / 2, h / 2);
  const horizonY = h * 0.56;

  ctx.save();
  ctx.globalAlpha = Math.min(0.92, alpha * 0.88);
  renderParadiseSkyBackdrop(ctx, w, h, 1, 'sea');

  const sunX = w * (0.52 + 0.05 * Math.sin(nowSec * 0.18 * speed));
  const sunY = horizonY - h * 0.14;
  drawSunAndRays(ctx, sunX, sunY, Math.min(w, h) * 0.11, nowSec, speed, 0.96, compact ? 10 : 18, maxR);
  drawPastelClouds(ctx, w, h, nowSec, speed, 0.85, compact);

  // Sparkling high-contrast turquoise-rose sea body
  const seaGrad = ctx.createLinearGradient(0, horizonY, 0, h);
  seaGrad.addColorStop(0, '#fbcfe8');
  seaGrad.addColorStop(0.24, '#f472b6');
  seaGrad.addColorStop(0.55, '#0ea5e9');
  seaGrad.addColorStop(1, '#0c4a6e');
  ctx.fillStyle = seaGrad;
  ctx.fillRect(0, horizonY, w, h - horizonY);

  // Crisp glowing horizon highlight line
  ctx.fillStyle = 'rgba(255, 251, 235, 0.88)';
  ctx.fillRect(0, horizonY - 1.5, w, 3);

  // Shimmering golden-pink sun reflection path across waves
  const stripCount = compact ? 14 : 26;
  for (let i = 0; i < stripCount; i++) {
    const t = i / stripCount;
    const wy = horizonY + t * t * (h - horizonY);
    const sw = (24 + t * w * 0.34) * (0.85 + 0.25 * Math.sin(nowSec * 2.8 * speed + i * 1.4));
    const sx = sunX + Math.sin(nowSec * 1.6 * speed + i * 0.9) * (6 + t * 18);
    ctx.fillStyle =
      i % 2 === 0
        ? `rgba(255, 251, 235, ${0.72 - t * 0.3})`
        : `rgba(253, 164, 175, ${0.58 - t * 0.24})`;
    ctx.fillRect(sx - sw / 2, wy, sw, 2 + t * 4.5);
  }

  // Rolling crisp animated wave crests
  for (let band = 0; band < 5; band++) {
    const bt = band / 4;
    const baseY = horizonY + 14 + bt * bt * (h - horizonY - 22);
    const amp = 3 + bt * 11;
    ctx.strokeStyle =
      band % 2 === 0 ? `rgba(255, 241, 242, ${0.65 + bt * 0.22})` : `rgba(254, 240, 138, 0.52)`;
    ctx.lineWidth = 1.6 + bt * 1.8;
    ctx.beginPath();
    for (let x = 0; x <= w; x += 18) {
      const y =
        baseY +
        Math.sin(x * (0.018 - bt * 0.005) + nowSec * (1.2 + band * 0.28) * speed + band) * amp;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  // Distant seabird silhouettes gliding gently in sunlight
  if (!compact) {
    ctx.strokeStyle = 'rgba(136, 19, 55, 0.72)';
    ctx.lineWidth = 1.6;
    for (let b = 0; b < 4; b++) {
      const bx = ((w * 0.15 + b * w * 0.2 + nowSec * (18 + b * 4) * speed) % (w + 40)) - 20;
      const by = h * (0.22 + (b % 2) * 0.09) + Math.sin(nowSec * 2 + b) * 5;
      const flap = Math.sin(nowSec * 5.2 * speed + b * 1.9) * 5;
      ctx.beginPath();
      ctx.moveTo(bx - 10, by - flap);
      ctx.quadraticCurveTo(bx - 4, by - 4, bx, by);
      ctx.quadraticCurveTo(bx + 4, by - 4, bx + 10, by - flap);
      ctx.stroke();
    }
  }

  drawSunMotes(ctx, w, h, nowSec, speed, 0.9, compact ? 10 : 20, false);
  ctx.restore();
}

/** Liquid melting scenery curtains, sine heat ripples, and dripping paint blobs */
function renderSceneryMeltOverlay(p: TripWorldRenderParams, alpha: number) {
  const { ctx, w, h, nowSec, speed, accentHex, secondaryHex, compact } = p;
  if (alpha <= 0.02) return;
  const s = Math.min(1, alpha);

  ctx.save();
  // Luminous liquid drip curtain pouring from top edge of the screen
  const dripGrad = ctx.createLinearGradient(0, 0, 0, h * 0.68);
  dripGrad.addColorStop(0, hexToRgba(accentHex, 0.5 * s));
  dripGrad.addColorStop(0.55, hexToRgba(secondaryHex, 0.28 * s));
  dripGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = dripGrad;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  const cols = compact ? 18 : 34;
  for (let i = 0; i <= cols; i++) {
    const x = (i / cols) * w;
    const drop =
      h *
      (0.16 +
        0.24 * Math.pow(0.5 + 0.5 * Math.sin(i * 1.7 + nowSec * 1.1 * speed), 1.6) +
        0.1 * Math.cos(i * 3.1 - nowSec * 0.7 * speed)) *
      s;
    ctx.lineTo(x, drop);
  }
  ctx.lineTo(w, 0);
  ctx.closePath();
  ctx.fill();

  // Horizontal liquid heat-mirage shimmer bands across the live scenery
  const bandCount = compact ? 5 : 9;
  for (let i = 0; i < bandCount; i++) {
    const by = ((i / bandCount) * h + nowSec * 22 * speed) % h;
    ctx.strokeStyle =
      i % 2 === 0 ? hexToRgba(accentHex, 0.34 * s) : hexToRgba(secondaryHex, 0.3 * s);
    ctx.lineWidth = (compact ? 4 : 7) * (0.6 + 0.4 * Math.sin(nowSec * 1.8 + i));
    ctx.beginPath();
    for (let x = 0; x <= w; x += 24) {
      const y = by + Math.sin(x * 0.015 + nowSec * 2.2 * speed + i) * (10 + 8 * s);
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  // Glossy rising/dripping melted liquid beads
  const orbCount = compact ? 6 : 12;
  for (let i = 0; i < orbCount; i++) {
    const ox = ((i * 97.3 + Math.sin(nowSec * 0.7 + i) * 35) % w + w) % w;
    const oy = ((nowSec * (28 + (i % 4) * 12) * speed + i * 71) % (h + 40)) - 20;
    const r = (compact ? 5 : 9) + (i % 3) * 4;
    const grad = ctx.createRadialGradient(ox, oy - r * 0.3, 1, ox, oy, r * 1.8);
    grad.addColorStop(0, `rgba(255, 255, 255, ${0.72 * s})`);
    grad.addColorStop(0.45, hexToRgba(i % 2 === 0 ? accentHex : secondaryHex, 0.46 * s));
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(ox, oy, r * 0.85, r * 1.55, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

/** Hyperspace portals, cosmic rifts, and nested dimensional mirrors */
function renderOtherDimensionsOverlay(p: TripWorldRenderParams, alpha: number) {
  const { ctx, w, h, nowSec, speed, accentHex, secondaryHex, compact } = p;
  if (alpha <= 0.02) return;
  const s = Math.min(1, alpha);
  const cx = w / 2;
  const cy = h / 2;
  const maxR = Math.hypot(cx, cy);

  ctx.save();
  // Deep prismatic dimensional wash around perimeter so center stays readable
  const wash = ctx.createRadialGradient(cx, cy, maxR * 0.08, cx, cy, maxR);
  wash.addColorStop(0, 'rgba(255, 241, 242, 0.08)');
  wash.addColorStop(0.55, hexToRgba(accentHex, 0.24 * s));
  wash.addColorStop(1, hexToRgba(secondaryHex, 0.56 * s));
  ctx.fillStyle = wash;
  ctx.fillRect(0, 0, w, h);

  // Perspective hyperspace floor/ceiling grid converging into center portal
  ctx.strokeStyle = hexToRgba(secondaryHex, 0.38 * s);
  ctx.lineWidth = 1.2;
  const spokes = compact ? 8 : 14;
  for (let i = 0; i < spokes; i++) {
    const a = (i / spokes) * Math.PI * 2 + nowSec * 0.14 * speed;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 18, cy + Math.sin(a) * 18);
    ctx.lineTo(cx + Math.cos(a) * maxR * 1.1, cy + Math.sin(a) * maxR * 1.1);
    ctx.stroke();
  }

  // Nested rotating dimensional polygons receding into hyperspace
  const rings = compact ? 4 : 7;
  for (let i = 0; i < rings; i++) {
    const phase = ((i / rings + nowSec * 0.22 * speed) % 1);
    const radius = pos(phase * phase * maxR * 1.08, 6);
    const sides = i % 2 === 0 ? 6 : 8;
    const rot = nowSec * (i % 2 === 0 ? 0.55 : -0.45) * speed + i * 0.6;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot);
    ctx.strokeStyle = i % 2 === 0 ? hexToRgba(accentHex, (1 - phase * 0.55) * 0.85 * s) : `rgba(255, 247, 237, ${(1 - phase * 0.6) * 0.72 * s})`;
    ctx.lineWidth = 1.8 + phase * 2.4;
    ctx.beginPath();
    for (let k = 0; k <= sides; k++) {
      const ang = (k / sides) * Math.PI * 2;
      const vx = Math.cos(ang) * radius;
      const vy = Math.sin(ang) * radius;
      if (k === 0) ctx.moveTo(vx, vy);
      else ctx.lineTo(vx, vy);
    }
    ctx.closePath();
    ctx.stroke();
    ctx.restore();
  }

  // Prismatic dimensional rift cracks revealing starry cosmic space
  const rifts = compact ? 2 : 3;
  for (let r = 0; r < rifts; r++) {
    const rx = r === 0 ? w * 0.16 : r === 1 ? w * 0.84 : w * 0.5;
    const ry = r === 2 ? h * 0.14 : h * (0.38 + r * 0.16);
    const rLen = (compact ? 42 : 76) * (0.85 + 0.18 * Math.sin(nowSec * 1.4 + r));
    ctx.save();
    ctx.translate(rx, ry);
    ctx.rotate((r === 0 ? -0.35 : r === 1 ? 0.35 : 0.08) + Math.sin(nowSec * 0.4 + r) * 0.08);
    ctx.beginPath();
    ctx.moveTo(-rLen, 0);
    ctx.quadraticCurveTo(0, -18 * s, rLen, 0);
    ctx.quadraticCurveTo(0, 18 * s, -rLen, 0);
    ctx.closePath();
    ctx.fillStyle = `rgba(15, 23, 42, ${0.72 * s})`;
    ctx.fill();
    ctx.strokeStyle = `rgba(253, 224, 71, ${0.85 * s})`;
    ctx.lineWidth = 2;
    ctx.stroke();
    // Little cosmic stars inside rift
    for (let st = 0; st < 5; st++) {
      const sx = -rLen * 0.65 + (st / 4) * rLen * 1.3;
      const sy = Math.sin(st * 2.7 + nowSec * 2) * 5 * s;
      ctx.fillStyle = '#fffbeb';
      ctx.beginPath();
      ctx.arc(sx, sy, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  ctx.restore();
}

/** Pastel aurora ribbons for euphoric / crystal phases */
function renderCrystalAurora(p: TripWorldRenderParams, alpha: number) {
  const { ctx, w, h, nowSec, speed, accentHex, secondaryHex } = p;
  if (alpha <= 0.02) return;
  const s = Math.min(1, alpha);
  ctx.save();
  for (let i = 0; i < 3; i++) {
    const baseY = h * (0.2 + i * 0.16);
    const g = ctx.createLinearGradient(0, baseY - 40, w, baseY + 40);
    g.addColorStop(0, 'rgba(255,255,255,0)');
    g.addColorStop(0.35, hexToRgba(i % 2 === 0 ? accentHex : secondaryHex, 0.34 * s));
    g.addColorStop(0.7, 'rgba(255, 251, 235, 0.28)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.strokeStyle = g;
    ctx.lineWidth = 28 - i * 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (let x = -20; x <= w + 20; x += 28) {
      const y = baseY + Math.sin(x * 0.008 + nowSec * (0.7 + i * 0.2) * speed + i) * 26;
      if (x === -20) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  ctx.restore();
}

/** Gentle luminous haze drift for calm/opioid/cannabis/benzo sub-phases */
function renderDreamDrift(p: TripWorldRenderParams, alpha: number) {
  const { ctx, w, h, nowSec, speed, accentHex, secondaryHex } = p;
  if (alpha <= 0.02) return;
  const s = Math.min(1, alpha);
  ctx.save();
  const cx = w * (0.5 + 0.18 * Math.sin(nowSec * 0.35 * speed));
  const cy = h * (0.45 + 0.14 * Math.cos(nowSec * 0.28 * speed));
  const grad = ctx.createRadialGradient(cx, cy, 10, cx, cy, pos(Math.hypot(w, h) * 0.6));
  grad.addColorStop(0, hexToRgba(accentHex, 0.2 * s));
  grad.addColorStop(0.6, hexToRgba(secondaryHex, 0.12 * s));
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
}

export function renderTripVisualMode(p: TripWorldRenderParams): void {
  const { mode, meltStrength, dimensionStrength, paradiseStrength } = p;

  if (mode === 'paradise_mountains' && paradiseStrength > 0.04) {
    renderParadiseMountains(p, paradiseStrength);
  } else if (mode === 'paradise_forest' && paradiseStrength > 0.04) {
    renderParadiseForest(p, paradiseStrength);
  } else if (mode === 'paradise_sea' && paradiseStrength > 0.04) {
    renderParadiseSea(p, paradiseStrength);
  } else if (mode === 'crystal_aurora') {
    renderCrystalAurora(p, Math.max(0.35, p.pinkSunGlow));
  } else if (mode === 'dream_drift') {
    renderDreamDrift(p, Math.max(0.28, meltStrength));
  }

  // Layer liquid scenery melting and other-dimensional portals smoothly when active
  if (meltStrength > 0.12) {
    renderSceneryMeltOverlay(p, meltStrength * (mode === 'scenery_melt' ? 1.0 : 0.45));
  }
  if (dimensionStrength > 0.15) {
    renderOtherDimensionsOverlay(
      p,
      dimensionStrength * (mode === 'other_dimensions' ? 1.0 : 0.42)
    );
  }
}
