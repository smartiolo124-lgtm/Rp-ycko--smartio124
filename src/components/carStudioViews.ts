import { CarBodyType, CarConfiguration, CarWheelSpokeStyle } from '../game/cars';

export type StudioExteriorAngle = 'front' | 'side' | 'rear_34' | 'rear';

// ============================================================================
// COLOR & SHADING UTILITIES
// ============================================================================
function parseHex(hex: string): { r: number; g: number; b: number } {
  const clean = (hex || '#e2e8f0').replace('#', '').trim();
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0').slice(0, 6);
  const n = parseInt(full, 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

function shadeHex(hex: string, factor: number, add = 0): string {
  const { r, g, b } = parseHex(hex);
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  return `rgb(${clamp(r * factor + add)}, ${clamp(g * factor + add)}, ${clamp(b * factor + add)})`;
}

function rgbaHex(hex: string, alpha: number): string {
  const { r, g, b } = parseHex(hex);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function isDarkHex(hex: string): boolean {
  const { r, g, b } = parseHex(hex);
  return 0.299 * r + 0.587 * g + 0.114 * b < 72;
}

function isElectricModel(config: CarConfiguration): boolean {
  const txt = `${config.modelId} ${config.modelName} ${config.engineLabel}`.toLowerCase();
  return (
    txt.includes('e-tron') ||
    txt.includes('etron') ||
    txt.includes('taycan') ||
    txt.includes('folgore') ||
    txt.includes('spectre') ||
    txt.includes('bz4x') ||
    txt.includes('e-tech') ||
    txt.includes('eqa') ||
    txt.includes('eqb') ||
    txt.includes('eqe') ||
    txt.includes('eqs') ||
    txt.includes('id.') ||
    txt.includes('id_') ||
    txt.includes('ix') ||
    txt.includes('i4') ||
    txt.includes('i5') ||
    txt.includes('i7') ||
    txt.includes('electric') ||
    txt.includes('elektry')
  );
}

function hasSportRearWing(config: CarConfiguration): boolean {
  if (config.spoilerStyle && config.spoilerStyle !== 'none') return true;
  const id = `${config.modelId} ${config.modelName}`.toLowerCase();
  const extras = new Set(config.extraIds ?? []);
  return (
    id.includes('gt3') ||
    id.includes('xx') ||
    id.includes('f80') ||
    id.includes('fenomeno') ||
    id.includes('mcxtrema') ||
    id.includes('gt2') ||
    id.includes('performante') ||
    id.includes('clubsport') ||
    id.includes('gr_') ||
    id.includes('gr ') ||
    extras.has('por_pkg_weissach') ||
    extras.has('fer_assetto_fiorano') ||
    extras.has('lam_alleggerita')
  );
}

function resolveSpoilerStyle(config: CarConfiguration): 'none' | 'lip' | 'sport' | 'gt_wing' {
  if (config.spoilerStyle) return config.spoilerStyle;
  return hasSportRearWing(config) ? 'gt_wing' : 'none';
}

function getWindowTintOverlayAlpha(config: CarConfiguration): number {
  const pct = config.windowTintPct ?? 0;
  if (pct >= 90) return 0.78;
  if (pct >= 65) return 0.56;
  if (pct >= 35) return 0.34;
  return 0;
}

function makeBodyPaintGradient(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  bodyHex: string,
  isMatte: boolean
): CanvasGradient {
  const grad = ctx.createLinearGradient(x0, y0, x1, y1);
  if (isMatte) {
    grad.addColorStop(0, shadeHex(bodyHex, 1.08, 10));
    grad.addColorStop(0.32, shadeHex(bodyHex, 0.98, 2));
    grad.addColorStop(0.68, shadeHex(bodyHex, 0.84));
    grad.addColorStop(1, shadeHex(bodyHex, 0.66));
  } else {
    const dark = isDarkHex(bodyHex);
    grad.addColorStop(0, shadeHex(bodyHex, 1.18, dark ? 52 : 34));
    grad.addColorStop(0.24, shadeHex(bodyHex, 1.06, dark ? 20 : 12));
    grad.addColorStop(0.52, bodyHex);
    grad.addColorStop(0.78, shadeHex(bodyHex, 0.78));
    grad.addColorStop(1, shadeHex(bodyHex, 0.56));
  }
  return grad;
}

function drawPolishPlate(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  w: number,
  h: number,
  plateNumber: string
) {
  ctx.save();
  const x = cx - w / 2;
  const y = cy - h / 2;
  ctx.fillStyle = '#f8fafc';
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = Math.max(1.2, h * 0.07);
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, Math.max(2, h * 0.14));
  ctx.fill();
  ctx.stroke();

  // Blue EU band
  const bandW = w * 0.14;
  ctx.fillStyle = '#1d4ed8';
  ctx.beginPath();
  ctx.roundRect(x + 1, y + 1, bandW, h - 2, [Math.max(1.5, h * 0.12), 0, 0, Math.max(1.5, h * 0.12)]);
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.font = `700 ${Math.max(6, Math.round(h * 0.34))}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('PL', x + bandW / 2 + 0.5, cy + h * 0.14);

  const label = (plateNumber && plateNumber !== 'INDYWIDUALNY' ? plateNumber : 'SALON PL').slice(0, 9);
  ctx.fillStyle = '#0f172a';
  ctx.font = `800 ${Math.max(8, Math.round(h * 0.56))}px monospace`;
  ctx.fillText(label, x + bandW + (w - bandW) / 2, cy + 0.5);
  ctx.restore();
}

// ============================================================================
// HIGH-PRECISION LIVE ALLOY WHEEL RENDERER (Used in Side & Rear 3/4 Views)
// ============================================================================
function drawLiveAlloyWheel(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerRx: number,
  outerRy: number,
  sizeInch: number,
  wheelStyle: CarWheelSpokeStyle,
  wheelHex: string,
  caliperHex: string,
  caliperSide: 'left' | 'right' = 'right'
) {
  ctx.save();
  ctx.translate(cx, cy);
  const scaleX = outerRx / Math.max(1, outerRy);
  ctx.scale(scaleX, 1);

  const R = outerRy;
  // Larger inch sizes visually shrink the tire sidewall and enlarge the alloy rim!
  const rimRatio = 0.64 + Math.max(0, Math.min(6, (sizeInch || 19) - 16)) * 0.032;
  const rimR = R * rimRatio;

  // Tire contact shadow
  ctx.fillStyle = 'rgba(15, 23, 42, 0.25)';
  ctx.beginPath();
  ctx.ellipse(0, R * 0.96, R * 1.04, R * 0.14, 0, 0, Math.PI * 2);
  ctx.fill();

  // Rubber tire
  const tireGrad = ctx.createRadialGradient(-R * 0.2, -R * 0.2, rimR * 0.85, 0, 0, R);
  tireGrad.addColorStop(0, '#272a32');
  tireGrad.addColorStop(0.72, '#14171f');
  tireGrad.addColorStop(1, '#090b10');
  ctx.fillStyle = tireGrad;
  ctx.beginPath();
  ctx.arc(0, 0, R, 0, Math.PI * 2);
  ctx.fill();

  // Tire sidewall highlight ring
  ctx.strokeStyle = 'rgba(255,255,255,0.08)';
  ctx.lineWidth = Math.max(1.2, R * 0.04);
  ctx.beginPath();
  ctx.arc(0, 0, R * 0.88, -Math.PI * 0.85, -Math.PI * 0.15);
  ctx.stroke();

  // Inner wheel barrel cavity
  ctx.fillStyle = '#090b10';
  ctx.beginPath();
  ctx.arc(0, 0, rimR, 0, Math.PI * 2);
  ctx.fill();

  // Ventilated brake rotor disc
  const discGrad = ctx.createRadialGradient(0, 0, rimR * 0.2, 0, 0, rimR * 0.74);
  discGrad.addColorStop(0, '#475569');
  discGrad.addColorStop(0.65, '#94a3b8');
  discGrad.addColorStop(1, '#64748b');
  ctx.fillStyle = discGrad;
  ctx.beginPath();
  ctx.arc(0, 0, rimR * 0.73, 0, Math.PI * 2);
  ctx.fill();

  // Cross-drilled rotor rings
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.35)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(0, 0, rimR * 0.56, 0, Math.PI * 2);
  ctx.stroke();

  // Live Brake Caliper in exact caliperHex!
  ctx.save();
  ctx.strokeStyle = caliperHex || '#dc2626';
  ctx.lineWidth = Math.max(4, rimR * 0.22);
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (caliperSide === 'right') {
    ctx.arc(0, 0, rimR * 0.62, -Math.PI * 0.26, Math.PI * 0.26);
  } else {
    ctx.arc(0, 0, rimR * 0.62, Math.PI * 0.74, Math.PI * 1.26);
  }
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.lineWidth = Math.max(1.2, rimR * 0.05);
  ctx.stroke();
  ctx.restore();

  const spokeColor = wheelStyle === 'chrome' ? '#f1f5f9' : wheelHex || '#cbd5e1';
  const spokeHighlight = shadeHex(spokeColor, 1.22, 32);
  const spokeShadow = shadeHex(spokeColor, 0.62);

  // Outer alloy rim barrel lip
  ctx.strokeStyle = spokeColor;
  ctx.lineWidth = Math.max(3, R * 0.095);
  ctx.beginPath();
  ctx.arc(0, 0, rimR * 0.96, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = spokeHighlight;
  ctx.lineWidth = Math.max(1.2, R * 0.032);
  ctx.beginPath();
  ctx.arc(0, 0, rimR * 0.99, -Math.PI * 0.8, -Math.PI * 0.15);
  ctx.stroke();

  // Spokes by exact wheelStyle
  const count =
    wheelStyle === 'multispoke' || wheelStyle === 'chrome'
      ? 12
      : wheelStyle === 'mesh' || wheelStyle === 'motorsport'
      ? 7
      : 5;

  for (let i = 0; i < count; i++) {
    ctx.save();
    ctx.rotate((i * Math.PI * 2) / count + 0.15);
    ctx.lineCap = 'round';

    const drawPattern = (stroke: string, widthMul: number) => {
      ctx.strokeStyle = stroke;
      ctx.lineWidth =
        (wheelStyle === 'sport'
          ? rimR * 0.15
          : wheelStyle === 'multispoke'
          ? rimR * 0.075
          : rimR * 0.1) * widthMul;
      ctx.beginPath();
      if (wheelStyle === 'mesh' || wheelStyle === 'motorsport') {
        ctx.moveTo(0, rimR * 0.2);
        ctx.lineTo(-rimR * 0.24, rimR * 0.92);
        ctx.moveTo(0, rimR * 0.2);
        ctx.lineTo(rimR * 0.24, rimR * 0.92);
      } else if (wheelStyle === 'sport') {
        ctx.moveTo(-rimR * 0.06, rimR * 0.2);
        ctx.lineTo(-rimR * 0.12, rimR * 0.92);
        ctx.moveTo(rimR * 0.06, rimR * 0.2);
        ctx.lineTo(rimR * 0.12, rimR * 0.92);
      } else {
        ctx.moveTo(0, rimR * 0.2);
        ctx.lineTo(0, rimR * 0.93);
      }
      ctx.stroke();
    };

    drawPattern(spokeShadow, 1.25);
    drawPattern(spokeColor, 1.0);
    drawPattern(spokeHighlight, 0.35);
    ctx.restore();
  }

  // Center hub cap & lug bolts
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(0, 0, rimR * 0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = spokeColor;
  ctx.lineWidth = 1.6;
  ctx.stroke();

  ctx.fillStyle = caliperHex === '#facc15' ? '#facc15' : '#e2e8f0';
  ctx.beginPath();
  ctx.arc(0, 0, rimR * 0.1, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

// ============================================================================
// BRAND EMBLEM & GRILLE / LIGHT HELPERS
// ============================================================================
function drawBrandBadge(
  ctx: CanvasRenderingContext2D,
  brandKey: string,
  cx: number,
  cy: number,
  size: number,
  darkTrim: boolean
) {
  ctx.save();
  const metal = darkTrim ? '#1f2937' : '#e2e8f0';
  const hi = darkTrim ? '#475569' : '#ffffff';

  if (brandKey === 'audi') {
    ctx.strokeStyle = hi;
    ctx.lineWidth = Math.max(1.5, size * 0.16);
    const r = size * 0.42;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.arc(cx + (i - 1.5) * (r * 1.45), cy, r, 0, Math.PI * 2);
      ctx.stroke();
    }
  } else if (brandKey === 'mercedes-benz') {
    ctx.strokeStyle = hi;
    ctx.lineWidth = Math.max(1.5, size * 0.14);
    ctx.beginPath();
    ctx.arc(cx, cy, size * 0.72, 0, Math.PI * 2);
    ctx.stroke();
    for (let i = 0; i < 3; i++) {
      const a = -Math.PI / 2 + (i * Math.PI * 2) / 3;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(a) * size * 0.68, cy + Math.sin(a) * size * 0.68);
      ctx.stroke();
    }
  } else if (brandKey === 'bmw') {
    const r = size * 0.68;
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = hi;
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.fillStyle = '#2563eb';
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, r * 0.62, Math.PI, Math.PI * 1.5);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, r * 0.62, 0, Math.PI * 0.5);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, r * 0.62, -Math.PI * 0.5, 0);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, r * 0.62, Math.PI * 0.5, Math.PI);
    ctx.closePath();
    ctx.fill();
  } else if (brandKey === 'ferrari') {
    ctx.fillStyle = '#facc15';
    ctx.strokeStyle = '#111827';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(cx - size * 0.48, cy - size * 0.66, size * 0.96, size * 1.32, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#111827';
    ctx.font = `900 ${Math.max(7, Math.round(size * 0.72))}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('SF', cx, cy + 0.5);
  } else if (brandKey === 'lamborghini') {
    ctx.fillStyle = '#111827';
    ctx.strokeStyle = '#eab308';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(cx - size * 0.54, cy - size * 0.62);
    ctx.lineTo(cx + size * 0.54, cy - size * 0.62);
    ctx.lineTo(cx + size * 0.44, cy + size * 0.24);
    ctx.lineTo(cx, cy + size * 0.72);
    ctx.lineTo(cx - size * 0.44, cy + size * 0.24);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#eab308';
    ctx.beginPath();
    ctx.arc(cx, cy, size * 0.22, 0, Math.PI * 2);
    ctx.fill();
  } else if (brandKey === 'porsche') {
    ctx.fillStyle = '#d97706';
    ctx.strokeStyle = '#111827';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(cx - size * 0.48, cy - size * 0.6);
    ctx.lineTo(cx + size * 0.48, cy - size * 0.6);
    ctx.lineTo(cx + size * 0.4, cy + size * 0.25);
    ctx.lineTo(cx, cy + size * 0.66);
    ctx.lineTo(cx - size * 0.4, cy + size * 0.25);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#b91c1c';
    ctx.fillRect(cx - size * 0.32, cy - size * 0.25, size * 0.64, size * 0.35);
  } else if (brandKey === 'maserati') {
    ctx.strokeStyle = hi;
    ctx.lineWidth = Math.max(1.6, size * 0.16);
    ctx.beginPath();
    ctx.moveTo(cx, cy - size * 0.72);
    ctx.lineTo(cx, cy + size * 0.68);
    ctx.moveTo(cx - size * 0.45, cy - size * 0.45);
    ctx.quadraticCurveTo(cx - size * 0.45, cy + size * 0.15, cx, cy + size * 0.15);
    ctx.quadraticCurveTo(cx + size * 0.45, cy + size * 0.15, cx + size * 0.45, cy - size * 0.45);
    ctx.stroke();
  } else if (brandKey === 'rolls-royce') {
    ctx.fillStyle = darkTrim ? '#18181b' : '#f8fafc';
    ctx.strokeStyle = darkTrim ? '#71717a' : '#334155';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.roundRect(cx - size * 0.52, cy - size * 0.7, size * 1.04, size * 1.4, 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = darkTrim ? '#e4e4e7' : '#0f172a';
    ctx.font = `700 ${Math.max(8, Math.round(size * 0.85))}px serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('RR', cx, cy + 0.5);
  } else if (brandKey === 'renault') {
    ctx.strokeStyle = hi;
    ctx.lineWidth = Math.max(1.8, size * 0.18);
    ctx.beginPath();
    ctx.moveTo(cx, cy - size * 0.72);
    ctx.lineTo(cx + size * 0.5, cy);
    ctx.lineTo(cx, cy + size * 0.72);
    ctx.lineTo(cx - size * 0.5, cy);
    ctx.closePath();
    ctx.stroke();
  } else if (brandKey === 'volkswagen') {
    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = hi;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(cx, cy, size * 0.68, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = hi;
    ctx.font = `800 ${Math.max(7, Math.round(size * 0.72))}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('VW', cx, cy + 0.5);
  } else {
    // Toyota & default
    ctx.strokeStyle = metal;
    ctx.lineWidth = Math.max(1.5, size * 0.16);
    ctx.beginPath();
    ctx.ellipse(cx, cy, size * 0.85, size * 0.55, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(cx, cy, size * 0.28, size * 0.52, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(cx, cy - size * 0.16, size * 0.55, size * 0.18, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

// ============================================================================
// BODY-TYPE PROPORTION PROFILES
// ============================================================================
interface BodyMetrics {
  widthRatio: number; // Front/Rear width relative to canvas W
  heightRatio: number; // Overall roof height relative to canvas H
  groundYRatio: number; // Ground plane Y
  rideHeight: number; // Clearance under bumper
  cabinTopRatio: number; // Width of cabin roof vs body width
  shoulderYRatio: number; // Beltline height
  wheelRadiusRatio: number; // Wheel radius in side profile
}

function getBodyMetrics(bodyType: CarBodyType, brandKey: string): BodyMetrics {
  const isRR = brandKey === 'rolls-royce';
  switch (bodyType) {
    case 'supercar':
      return {
        widthRatio: 0.62,
        heightRatio: 0.42,
        groundYRatio: 0.82,
        rideHeight: 0.06,
        cabinTopRatio: 0.56,
        shoulderYRatio: 0.56,
        wheelRadiusRatio: 0.145,
      };
    case 'coupe':
      return {
        widthRatio: 0.58,
        heightRatio: 0.48,
        groundYRatio: 0.82,
        rideHeight: 0.075,
        cabinTopRatio: 0.62,
        shoulderYRatio: 0.53,
        wheelRadiusRatio: 0.142,
      };
    case 'suv':
      return {
        widthRatio: 0.60,
        heightRatio: 0.59,
        groundYRatio: 0.83,
        rideHeight: 0.115,
        cabinTopRatio: 0.72,
        shoulderYRatio: 0.50,
        wheelRadiusRatio: 0.158,
      };
    case 'boxy_suv':
      return {
        widthRatio: 0.58,
        heightRatio: 0.64,
        groundYRatio: 0.83,
        rideHeight: 0.125,
        cabinTopRatio: 0.82,
        shoulderYRatio: 0.48,
        wheelRadiusRatio: 0.162,
      };
    case 'hatchback':
      return {
        widthRatio: 0.54,
        heightRatio: 0.52,
        groundYRatio: 0.82,
        rideHeight: 0.085,
        cabinTopRatio: 0.72,
        shoulderYRatio: 0.52,
        wheelRadiusRatio: 0.138,
      };
    case 'sedan':
    default:
      return {
        widthRatio: isRR ? 0.62 : 0.57,
        heightRatio: isRR ? 0.55 : 0.50,
        groundYRatio: 0.82,
        rideHeight: 0.085,
        cabinTopRatio: isRR ? 0.72 : 0.66,
        shoulderYRatio: 0.52,
        wheelRadiusRatio: isRR ? 0.15 : 0.14,
      };
  }
}

// ============================================================================
// 1. FRONT ELEVATION VIEW ("Przód")
// ============================================================================
function drawFrontView(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  config: CarConfiguration,
  bodyHex: string,
  plateNumber: string
) {
  const brandKey = (config.brand || '').toLowerCase();
  const isMatte = Boolean(config.isMattePaint);
  const darkTrim = Boolean(config.blackPack) || brandKey === 'lamborghini' || config.modelId.includes('_bb_');
  const m = getBodyMetrics(config.bodyType, brandKey);

  const cx = W * 0.5;
  const groundY = H * m.groundYRatio;
  const carW = W * m.widthRatio;
  const carH = H * m.heightRatio;
  const topY = groundY - carH;
  const bumperBotY = groundY - H * m.rideHeight;
  const beltY = topY + carH * (1 - m.shoulderYRatio);
  const halfW = carW / 2;
  const roofHalfW = halfW * m.cabinTopRatio;

  // Ground studio shadow
  const shGrad = ctx.createRadialGradient(cx, groundY + 4, carW * 0.12, cx, groundY + 4, carW * 0.64);
  shGrad.addColorStop(0, 'rgba(15, 23, 42, 0.36)');
  shGrad.addColorStop(0.65, 'rgba(15, 23, 42, 0.12)');
  shGrad.addColorStop(1, 'rgba(15, 23, 42, 0)');
  ctx.fillStyle = shGrad;
  ctx.beginPath();
  ctx.ellipse(cx, groundY + 4, carW * 0.64, H * 0.055, 0, 0, Math.PI * 2);
  ctx.fill();

  // Front tires peeking under bumper
  const tireW = carW * 0.145;
  const tireH = H * (m.rideHeight + 0.085);
  ctx.fillStyle = '#111318';
  ctx.beginPath();
  ctx.roundRect(cx - halfW + carW * 0.02, groundY - tireH, tireW, tireH, 10);
  ctx.roundRect(cx + halfW - carW * 0.02 - tireW, groundY - tireH, tireW, tireH, 10);
  ctx.fill();

  // Side mirrors (body-colored or black pack)
  const mirrorY = beltY - carH * 0.07;
  ctx.fillStyle = darkTrim ? '#111827' : bodyHex;
  ctx.strokeStyle = 'rgba(15,23,42,0.28)';
  ctx.lineWidth = 1.5;
  for (const dir of [-1, 1]) {
    ctx.beginPath();
    ctx.roundRect(
      cx + dir * (roofHalfW + carW * 0.095) - (dir === 1 ? 0 : carW * 0.08),
      mirrorY,
      carW * 0.08,
      carH * 0.095,
      10
    );
    ctx.fill();
    ctx.stroke();
  }

  // Upper cabin & windshield silhouette
  ctx.fillStyle = makeBodyPaintGradient(ctx, cx, topY, cx, beltY + 12, bodyHex, isMatte);
  ctx.beginPath();
  ctx.moveTo(cx - roofHalfW, topY + 6);
  ctx.quadraticCurveTo(cx, topY - 8, cx + roofHalfW, topY + 6);
  ctx.lineTo(cx + halfW * 0.87, beltY + 8);
  ctx.lineTo(cx - halfW * 0.87, beltY + 8);
  ctx.closePath();
  ctx.fill();

  // Windshield glass with visible interior headrest accents in interiorHex!
  const wsGrad = ctx.createLinearGradient(cx, topY + 10, cx, beltY);
  wsGrad.addColorStop(0, '#1e293b');
  wsGrad.addColorStop(0.45, '#334155');
  wsGrad.addColorStop(1, '#0f172a');
  ctx.fillStyle = wsGrad;
  ctx.beginPath();
  ctx.moveTo(cx - roofHalfW * 0.88, topY + 14);
  ctx.quadraticCurveTo(cx, topY + 5, cx + roofHalfW * 0.88, topY + 14);
  ctx.lineTo(cx + halfW * 0.78, beltY);
  ctx.lineTo(cx - halfW * 0.78, beltY);
  ctx.closePath();
  ctx.fill();

  // Subtle interior seats visible through windshield in exact config.interiorHex!
  ctx.fillStyle = rgbaHex(config.interiorHex || '#1e293b', 0.72);
  ctx.beginPath();
  ctx.roundRect(cx - roofHalfW * 0.58, beltY - carH * 0.16, roofHalfW * 0.42, carH * 0.15, 10);
  ctx.roundRect(cx + roofHalfW * 0.16, beltY - carH * 0.16, roofHalfW * 0.42, carH * 0.15, 10);
  ctx.fill();

  const frontTintAlpha = getWindowTintOverlayAlpha(config);
  if (frontTintAlpha > 0) {
    ctx.fillStyle = `rgba(4, 7, 15, ${Math.min(0.62, frontTintAlpha * 0.75)})`;
    ctx.beginPath();
    ctx.moveTo(cx - roofHalfW * 0.88, topY + 14);
    ctx.quadraticCurveTo(cx, topY + 5, cx + roofHalfW * 0.88, topY + 14);
    ctx.lineTo(cx + halfW * 0.78, beltY);
    ctx.lineTo(cx - halfW * 0.78, beltY);
    ctx.closePath();
    ctx.fill();
  }

  // Windshield specular sky diagonal reflection
  ctx.fillStyle = 'rgba(255,255,255,0.13)';
  ctx.beginPath();
  ctx.moveTo(cx - roofHalfW * 0.62, topY + 14);
  ctx.lineTo(cx - roofHalfW * 0.12, topY + 14);
  ctx.lineTo(cx - halfW * 0.44, beltY);
  ctx.lineTo(cx - halfW * 0.68, beltY);
  ctx.closePath();
  ctx.fill();

  // Main front body & sculpted fenders
  ctx.fillStyle = makeBodyPaintGradient(ctx, cx, beltY - 6, cx, bumperBotY, bodyHex, isMatte);
  ctx.beginPath();
  ctx.moveTo(cx - halfW * 0.87, beltY);
  ctx.quadraticCurveTo(cx - halfW * 1.02, beltY + carH * 0.14, cx - halfW, bumperBotY - 18);
  ctx.quadraticCurveTo(cx - halfW, bumperBotY, cx - halfW + 24, bumperBotY);
  ctx.lineTo(cx + halfW - 24, bumperBotY);
  ctx.quadraticCurveTo(cx + halfW, bumperBotY, cx + halfW, bumperBotY - 18);
  ctx.quadraticCurveTo(cx + halfW * 1.02, beltY + carH * 0.14, cx + halfW * 0.87, beltY);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.18)';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Hood specular highlight & sculpted character creases
  if (!isMatte) {
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.32)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(cx - halfW * 0.62, beltY + 8);
    ctx.quadraticCurveTo(cx, beltY + 2, cx + halfW * 0.62, beltY + 8);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.14)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(cx - halfW * 0.48, beltY + 4);
  ctx.lineTo(cx - halfW * 0.34, beltY + carH * 0.24);
  ctx.moveTo(cx + halfW * 0.48, beltY + 4);
  ctx.lineTo(cx + halfW * 0.34, beltY + carH * 0.24);
  ctx.stroke();

  // Lower splitter / carbon lip
  const splitterH = Math.max(8, carH * 0.05);
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.roundRect(cx - halfW * 0.92, bumperBotY - splitterH + 2, carW * 0.92, splitterH, 4);
  ctx.fill();

  // Brand-signature Front Grille & Side Air Intakes
  const grilleTopY = beltY + carH * 0.16;
  const grilleH = bumperBotY - grilleTopY - splitterH - 8;
  const frameStroke = darkTrim ? '#1f2937' : '#cbd5e1';

  // Side bumper intakes
  ctx.fillStyle = '#0b0e14';
  for (const dir of [-1, 1]) {
    ctx.beginPath();
    const ix = dir === -1 ? cx - halfW * 0.88 : cx + halfW * 0.56;
    ctx.roundRect(ix, grilleTopY + grilleH * 0.36, halfW * 0.32, grilleH * 0.54, 8);
    ctx.fill();
  }

  if (brandKey === 'rolls-royce') {
    // Iconic monumental Pantheon vertical chrome/black grille + Spirit of Ecstasy
    const gw = carW * 0.30;
    const gTop = beltY + carH * 0.08;
    const gH = bumperBotY - gTop - splitterH - 6;
    ctx.fillStyle = '#090b10';
    ctx.strokeStyle = darkTrim ? '#3f3f46' : '#e2e8f0';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(cx - gw / 2, gTop, gw, gH, 4);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = darkTrim ? '#52525b' : '#f1f5f9';
    ctx.lineWidth = 2.6;
    const slats = 14;
    for (let i = 1; i < slats; i++) {
      const sx = cx - gw / 2 + (gw * i) / slats;
      ctx.beginPath();
      ctx.moveTo(sx, gTop + 4);
      ctx.lineTo(sx, gTop + gH - 4);
      ctx.stroke();
    }
    // Spirit of Ecstasy figurine on top of grille
    ctx.fillStyle = darkTrim ? '#3f3f46' : '#e2e8f0';
    ctx.beginPath();
    ctx.moveTo(cx, gTop - 22);
    ctx.lineTo(cx - 8, gTop - 10);
    ctx.lineTo(cx - 2, gTop - 2);
    ctx.lineTo(cx + 2, gTop - 2);
    ctx.lineTo(cx + 8, gTop - 10);
    ctx.closePath();
    ctx.fill();
  } else if (brandKey === 'bmw') {
    // Twin Kidney Grilles
    const kw = carW * 0.155;
    const kh = Math.max(26, grilleH * 0.66);
    for (const dir of [-1, 1]) {
      const kx = cx + dir * (kw * 0.58) - kw / 2;
      ctx.fillStyle = '#0b0e14';
      ctx.strokeStyle = frameStroke;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.roundRect(kx, grilleTopY, kw, kh, 12);
      ctx.fill();
      ctx.stroke();
      // Vertical kidney bars
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 1.6;
      for (let i = 1; i <= 5; i++) {
        const bx = kx + (kw * i) / 6;
        ctx.beginPath();
        ctx.moveTo(bx, grilleTopY + 5);
        ctx.lineTo(bx, grilleTopY + kh - 5);
        ctx.stroke();
      }
    }
    drawBrandBadge(ctx, brandKey, cx, grilleTopY - 14, 15, darkTrim);
  } else if (brandKey === 'audi') {
    // Hexagonal Singleframe Honeycomb Grille
    const gw = carW * 0.44;
    ctx.fillStyle = '#0b0e14';
    ctx.strokeStyle = frameStroke;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx - gw * 0.44, grilleTopY);
    ctx.lineTo(cx + gw * 0.44, grilleTopY);
    ctx.lineTo(cx + gw * 0.5, grilleTopY + grilleH * 0.48);
    ctx.lineTo(cx + gw * 0.36, grilleTopY + grilleH);
    ctx.lineTo(cx - gw * 0.36, grilleTopY + grilleH);
    ctx.lineTo(cx - gw * 0.5, grilleTopY + grilleH * 0.48);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    drawBrandBadge(ctx, brandKey, cx, grilleTopY + 18, 16, darkTrim);
  } else if (brandKey === 'mercedes-benz') {
    // Panamericana vertical slats or wide diamond grille
    const gw = carW * 0.42;
    const gh = Math.max(26, grilleH * 0.62);
    ctx.fillStyle = '#0b0e14';
    ctx.strokeStyle = frameStroke;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(cx - gw / 2, grilleTopY, gw, gh, 16);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = darkTrim ? '#3f3f46' : '#cbd5e1';
    ctx.lineWidth = 2;
    for (let i = 1; i < 12; i++) {
      const sx = cx - gw / 2 + (gw * i) / 12;
      ctx.beginPath();
      ctx.moveTo(sx, grilleTopY + 4);
      ctx.lineTo(sx, grilleTopY + gh - 4);
      ctx.stroke();
    }
    drawBrandBadge(ctx, brandKey, cx, grilleTopY + gh / 2, 18, darkTrim);
  } else if (brandKey === 'maserati') {
    // Concave Maserati oval vertical-slat grille + Trident
    const gw = carW * 0.42;
    const gh = Math.max(28, grilleH * 0.68);
    ctx.fillStyle = '#090b10';
    ctx.strokeStyle = frameStroke;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(cx - gw / 2, grilleTopY + 6, gw, gh, 20);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = darkTrim ? '#334155' : '#94a3b8';
    ctx.lineWidth = 1.8;
    for (let i = 1; i < 10; i++) {
      const sx = cx - gw / 2 + (gw * i) / 10;
      ctx.beginPath();
      ctx.moveTo(sx, grilleTopY + 10);
      ctx.lineTo(sx, grilleTopY + gh + 2);
      ctx.stroke();
    }
    drawBrandBadge(ctx, brandKey, cx, grilleTopY + 6 + gh / 2, 18, darkTrim);
  } else if (brandKey === 'porsche') {
    // Clean sculpted low nose + wide lower air intake + hood crest
    const gw = carW * 0.48;
    ctx.fillStyle = '#0b0e14';
    ctx.beginPath();
    ctx.roundRect(cx - gw / 2, grilleTopY + grilleH * 0.38, gw, grilleH * 0.56, 8);
    ctx.fill();
    drawBrandBadge(ctx, brandKey, cx, beltY + carH * 0.14, 14, darkTrim);
  } else if (brandKey === 'ferrari' || brandKey === 'lamborghini') {
    // Low aggressive supercar mouth & sculpted nose badge
    const gw = carW * 0.52;
    ctx.fillStyle = '#090b10';
    ctx.beginPath();
    ctx.moveTo(cx - gw * 0.48, grilleTopY + grilleH * 0.3);
    ctx.lineTo(cx + gw * 0.48, grilleTopY + grilleH * 0.3);
    ctx.lineTo(cx + gw * 0.54, bumperBotY - splitterH - 2);
    ctx.lineTo(cx - gw * 0.54, bumperBotY - splitterH - 2);
    ctx.closePath();
    ctx.fill();
    drawBrandBadge(ctx, brandKey, cx, beltY + carH * 0.16, 15, darkTrim);
  } else {
    // Volkswagen, Renault, Toyota
    const gw = carW * 0.46;
    ctx.fillStyle = '#0b0e14';
    ctx.beginPath();
    ctx.roundRect(cx - gw / 2, grilleTopY + grilleH * 0.25, gw, grilleH * 0.68, 10);
    ctx.fill();
    if (brandKey === 'volkswagen') {
      // Full-width VW LED light strip across nose
      ctx.strokeStyle = '#e0f2fe';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(cx - halfW * 0.72, grilleTopY + 6);
      ctx.lineTo(cx + halfW * 0.72, grilleTopY + 6);
      ctx.stroke();
      if (config.modelId.includes('gti')) {
        ctx.strokeStyle = '#dc2626';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(cx - halfW * 0.72, grilleTopY + 12);
        ctx.lineTo(cx + halfW * 0.72, grilleTopY + 12);
        ctx.stroke();
      } else if (config.modelId.includes('_r')) {
        ctx.strokeStyle = '#2563eb';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(cx - halfW * 0.72, grilleTopY + 12);
        ctx.lineTo(cx + halfW * 0.72, grilleTopY + 12);
        ctx.stroke();
      }
    }
    drawBrandBadge(ctx, brandKey, cx, grilleTopY + 8, 15, darkTrim);
  }

  // Brand-signature Headlights + LED DRLs
  const hlY = beltY + carH * 0.14;
  const hlW = carW * 0.20;
  const hlH = Math.max(16, carH * 0.105);

  for (const dir of [-1, 1]) {
    ctx.save();
    const hx = dir === -1 ? cx - halfW * 0.87 : cx + halfW * 0.87 - hlW;

    // Dark headlight housing
    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    if (brandKey === 'porsche') {
      ctx.ellipse(hx + hlW / 2, hlY + hlH * 0.35, hlW * 0.44, hlH * 0.65, dir * -0.25, 0, Math.PI * 2);
    } else {
      ctx.roundRect(hx, hlY, hlW, hlH, 8);
    }
    ctx.fill();
    ctx.stroke();

    // Glowing LED DRL signature
    ctx.shadowColor = '#e0f2fe';
    ctx.shadowBlur = 10;
    ctx.strokeStyle = '#f8fafc';
    ctx.fillStyle = '#f8fafc';
    ctx.lineWidth = 2.8;

    if (brandKey === 'lamborghini') {
      // Iconic Y-shaped LED DRL
      const ix = dir === -1 ? hx + hlW * 0.85 : hx + hlW * 0.15;
      const ox = dir === -1 ? hx + hlW * 0.15 : hx + hlW * 0.85;
      const midX = (ix + ox) / 2;
      ctx.beginPath();
      ctx.moveTo(ix, hlY + hlH * 0.5);
      ctx.lineTo(midX, hlY + hlH * 0.5);
      ctx.lineTo(ox, hlY + hlH * 0.18);
      ctx.moveTo(midX, hlY + hlH * 0.5);
      ctx.lineTo(ox, hlY + hlH * 0.86);
      ctx.stroke();
    } else if (brandKey === 'porsche') {
      // 4-point Porsche Matrix LED dots
      const pcx = hx + hlW / 2;
      const pcy = hlY + hlH * 0.35;
      for (const [dx, dy] of [[-7, -5], [7, -5], [-7, 5], [7, 5]]) {
        ctx.beginPath();
        ctx.arc(pcx + dx, pcy + dy, 2.3, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (brandKey === 'bmw') {
      // Twin Angel Eye L-shapes
      for (const off of [0.28, 0.68]) {
        ctx.beginPath();
        ctx.moveTo(hx + hlW * off, hlY + hlH * 0.25);
        ctx.lineTo(hx + hlW * off, hlY + hlH * 0.78);
        ctx.lineTo(hx + hlW * (off + (dir === -1 ? 0.16 : -0.16)), hlY + hlH * 0.78);
        ctx.stroke();
      }
    } else if (brandKey === 'renault') {
      // C-shaped vertical LED fangs
      const fangX = dir === -1 ? hx + hlW * 0.18 : hx + hlW * 0.82;
      ctx.beginPath();
      ctx.moveTo(hx + hlW * 0.12, hlY + hlH * 0.5);
      ctx.lineTo(hx + hlW * 0.88, hlY + hlH * 0.5);
      ctx.moveTo(fangX, hlY + hlH * 0.5);
      ctx.lineTo(fangX, hlY + hlH * 2.1);
      ctx.stroke();
    } else {
      // Crisp horizontal matrix LED blade + projector lens
      ctx.beginPath();
      ctx.moveTo(hx + 6, hlY + hlH * 0.72);
      ctx.lineTo(hx + hlW - 6, hlY + hlH * 0.72);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(hx + hlW * (dir === -1 ? 0.38 : 0.62), hlY + hlH * 0.42, hlH * 0.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Front License Plate
  drawPolishPlate(ctx, cx, bumperBotY - splitterH - 18, Math.max(96, carW * 0.24), 22, plateNumber);
}

// ============================================================================
// 2. REAR ELEVATION VIEW ("Tył")
// ============================================================================
function drawRearView(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  config: CarConfiguration,
  bodyHex: string,
  plateNumber: string
) {
  const brandKey = (config.brand || '').toLowerCase();
  const isMatte = Boolean(config.isMattePaint);
  const darkTrim = Boolean(config.blackPack) || brandKey === 'lamborghini' || config.modelId.includes('_bb_');
  const isEV = isElectricModel(config);
  const hasWing = hasSportRearWing(config);
  const m = getBodyMetrics(config.bodyType, brandKey);

  const cx = W * 0.5;
  const groundY = H * m.groundYRatio;
  const carW = W * m.widthRatio;
  const carH = H * m.heightRatio;
  const topY = groundY - carH;
  const bumperBotY = groundY - H * m.rideHeight;
  const beltY = topY + carH * (1 - m.shoulderYRatio);
  const halfW = carW / 2;
  const roofHalfW = halfW * m.cabinTopRatio;

  // Ground shadow
  const shGrad = ctx.createRadialGradient(cx, groundY + 4, carW * 0.14, cx, groundY + 4, carW * 0.66);
  shGrad.addColorStop(0, 'rgba(15, 23, 42, 0.38)');
  shGrad.addColorStop(0.65, 'rgba(15, 23, 42, 0.13)');
  shGrad.addColorStop(1, 'rgba(15, 23, 42, 0)');
  ctx.fillStyle = shGrad;
  ctx.beginPath();
  ctx.ellipse(cx, groundY + 4, carW * 0.66, H * 0.055, 0, 0, Math.PI * 2);
  ctx.fill();

  // Wide rear tires (extra wide on supercars & performance models!)
  const tireW = carW * (config.bodyType === 'supercar' ? 0.175 : 0.15);
  const tireH = H * (m.rideHeight + 0.09);
  ctx.fillStyle = '#0f1117';
  ctx.beginPath();
  ctx.roundRect(cx - halfW + carW * 0.015, groundY - tireH, tireW, tireH, 10);
  ctx.roundRect(cx + halfW - carW * 0.015 - tireW, groundY - tireH, tireW, tireH, 10);
  ctx.fill();

  // Side mirrors peeking from rear view
  const mirrorY = beltY - carH * 0.07;
  ctx.fillStyle = darkTrim ? '#111827' : bodyHex;
  for (const dir of [-1, 1]) {
    ctx.beginPath();
    ctx.roundRect(
      cx + dir * (roofHalfW + carW * 0.09) - (dir === 1 ? 0 : carW * 0.075),
      mirrorY,
      carW * 0.075,
      carH * 0.09,
      9
    );
    ctx.fill();
  }

  // Optional Performance Carbon Rear Wing / Spoiler
  const spoiler = resolveSpoilerStyle(config);
  if (spoiler === 'gt_wing') {
    const wingY = topY + carH * 0.18;
    ctx.fillStyle = '#18181b';
    ctx.fillRect(cx - halfW * 0.42, wingY, 7, beltY - wingY + 8);
    ctx.fillRect(cx + halfW * 0.42 - 7, wingY, 7, beltY - wingY + 8);
    ctx.beginPath();
    ctx.roundRect(cx - halfW * 0.88, wingY - 8, carW * 0.88, 12, 5);
    ctx.fill();
    ctx.fillRect(cx - halfW * 0.89, wingY - 14, 6, 24);
    ctx.fillRect(cx + halfW * 0.89 - 6, wingY - 14, 6, 24);
  } else if (spoiler === 'sport') {
    const wingY = beltY - carH * 0.08;
    ctx.fillStyle = '#18181b';
    ctx.fillRect(cx - halfW * 0.36, wingY + 4, 6, 12);
    ctx.fillRect(cx + halfW * 0.36 - 6, wingY + 4, 6, 12);
    ctx.beginPath();
    ctx.roundRect(cx - halfW * 0.78, wingY - 2, carW * 0.78, 9, 4);
    ctx.fill();
  } else if (spoiler === 'lip') {
    ctx.fillStyle = '#111827';
    ctx.beginPath();
    ctx.roundRect(cx - halfW * 0.70, beltY - 5, carW * 0.70, 7, 3);
    ctx.fill();
  }

  // Rear greenhouse & C-pillars
  ctx.fillStyle = makeBodyPaintGradient(ctx, cx, topY, cx, beltY + 12, bodyHex, isMatte);
  ctx.beginPath();
  ctx.moveTo(cx - roofHalfW, topY + 6);
  ctx.quadraticCurveTo(cx, topY - 6, cx + roofHalfW, topY + 6);
  ctx.lineTo(cx + halfW * 0.88, beltY + 8);
  ctx.lineTo(cx - halfW * 0.88, beltY + 8);
  ctx.closePath();
  ctx.fill();

  // Rear window glass (dark tinted)
  const rwGrad = ctx.createLinearGradient(cx, topY + 12, cx, beltY);
  rwGrad.addColorStop(0, '#0f172a');
  rwGrad.addColorStop(0.55, '#1e293b');
  rwGrad.addColorStop(1, '#090d16');
  ctx.fillStyle = rwGrad;
  ctx.beginPath();
  ctx.moveTo(cx - roofHalfW * 0.84, topY + 14);
  ctx.quadraticCurveTo(cx, topY + 7, cx + roofHalfW * 0.84, topY + 14);
  ctx.lineTo(cx + halfW * 0.74, beltY - 2);
  ctx.lineTo(cx - halfW * 0.74, beltY - 2);
  ctx.closePath();
  ctx.fill();
  const rearTintAlpha = getWindowTintOverlayAlpha(config);
  if (rearTintAlpha > 0) {
    ctx.fillStyle = `rgba(3, 6, 14, ${rearTintAlpha})`;
    ctx.fill();
  }

  // High-mounted 3rd brake light strip
  ctx.fillStyle = '#ef4444';
  ctx.fillRect(cx - roofHalfW * 0.24, topY + 15, roofHalfW * 0.48, 3.5);

  // Rear sculpted body & wide muscular rear fenders
  ctx.fillStyle = makeBodyPaintGradient(ctx, cx, beltY - 6, cx, bumperBotY, bodyHex, isMatte);
  ctx.beginPath();
  ctx.moveTo(cx - halfW * 0.88, beltY);
  ctx.quadraticCurveTo(cx - halfW * 1.03, beltY + carH * 0.16, cx - halfW, bumperBotY - 18);
  ctx.quadraticCurveTo(cx - halfW, bumperBotY, cx - halfW + 24, bumperBotY);
  ctx.lineTo(cx + halfW - 24, bumperBotY);
  ctx.quadraticCurveTo(cx + halfW, bumperBotY, cx + halfW, bumperBotY - 18);
  ctx.quadraticCurveTo(cx + halfW * 1.03, beltY + carH * 0.16, cx + halfW * 0.88, beltY);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.18)';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Subtle trunk shut-line crease
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.16)';
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(cx - halfW * 0.68, beltY + 4);
  ctx.lineTo(cx - halfW * 0.62, bumperBotY - carH * 0.22);
  ctx.lineTo(cx + halfW * 0.62, bumperBotY - carH * 0.22);
  ctx.lineTo(cx + halfW * 0.68, beltY + 4);
  ctx.stroke();

  // ========================================================================
  // BRAND-SIGNATURE REAR LED TAILLIGHTS
  // ========================================================================
  const tlY = beltY + carH * 0.09;
  const tlH = Math.max(15, carH * 0.088);

  ctx.save();
  ctx.shadowColor = '#ef4444';
  ctx.shadowBlur = 14;

  if (brandKey === 'porsche' || brandKey === 'audi' || brandKey === 'volkswagen' || brandKey === 'toyota') {
    // Full-width sculpted LED lightbar
    ctx.fillStyle = '#18181b';
    ctx.beginPath();
    ctx.roundRect(cx - halfW * 0.88, tlY, carW * 0.88, tlH, 6);
    ctx.fill();

    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = brandKey === 'porsche' ? 4.5 : 3.5;
    ctx.beginPath();
    ctx.moveTo(cx - halfW * 0.84, tlY + tlH * 0.5);
    ctx.lineTo(cx + halfW * 0.84, tlY + tlH * 0.5);
    ctx.stroke();

    // Bright outer LED segments
    ctx.fillStyle = '#f87171';
    for (const dir of [-1, 1]) {
      const sx = dir === -1 ? cx - halfW * 0.85 : cx + halfW * 0.52;
      ctx.beginPath();
      ctx.roundRect(sx, tlY + tlH * 0.24, halfW * 0.33, tlH * 0.52, 3);
      ctx.fill();
    }
    if (brandKey === 'porsche') {
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#f8fafc';
      ctx.font = '700 10px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('P O R S C H E', cx, tlY + tlH * 0.5);
    }
  } else if (brandKey === 'ferrari') {
    // Iconic Ferrari quad-round / twin-blade Maranello taillights
    for (const dir of [-1, 1]) {
      for (const offset of [0.56, 0.77]) {
        const lx = cx + dir * halfW * offset;
        const ly = tlY + tlH * 0.52;
        ctx.fillStyle = '#111827';
        ctx.beginPath();
        ctx.arc(lx, ly, tlH * 0.62, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.arc(lx, ly, tlH * 0.44, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  } else if (brandKey === 'lamborghini') {
    // Iconic Lamborghini triple Y-LED rear blades
    for (const dir of [-1, 1]) {
      const bx = dir === -1 ? cx - halfW * 0.88 : cx + halfW * 0.46;
      ctx.fillStyle = '#090b10';
      ctx.beginPath();
      ctx.roundRect(bx, tlY, halfW * 0.42, tlH * 1.1, 4);
      ctx.fill();
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 3.2;
      for (let k = 0; k < 3; k++) {
        const yx = bx + halfW * 0.08 + k * (halfW * 0.12);
        ctx.beginPath();
        ctx.moveTo(yx, tlY + tlH * 0.2);
        ctx.lineTo(yx + dir * 6, tlY + tlH * 0.55);
        ctx.lineTo(yx, tlY + tlH * 0.9);
        ctx.stroke();
      }
    }
  } else if (brandKey === 'rolls-royce') {
    // Vertical jewel-like chrome-bezel Rolls-Royce tail lamps
    for (const dir of [-1, 1]) {
      const lx = dir === -1 ? cx - halfW * 0.86 : cx + halfW * 0.72;
      ctx.fillStyle = '#991b1b';
      ctx.strokeStyle = darkTrim ? '#52525b' : '#f1f5f9';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.roundRect(lx, tlY - 2, halfW * 0.14, tlH * 2.5, 6);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#f87171';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.roundRect(lx + 4, tlY + 4, halfW * 0.14 - 8, tlH * 2.5 - 12, 4);
      ctx.stroke();
    }
  } else {
    // BMW L-blades, Mercedes twin-prism, Maserati boomerangs, Renault crystalline blades
    for (const dir of [-1, 1]) {
      const bx = dir === -1 ? cx - halfW * 0.88 : cx + halfW * 0.36;
      const bw = halfW * 0.52;
      ctx.fillStyle = '#18181b';
      ctx.beginPath();
      ctx.roundRect(bx, tlY, bw, tlH * 1.15, 7);
      ctx.fill();
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 3.6;
      ctx.beginPath();
      if (brandKey === 'bmw') {
        ctx.moveTo(dir === -1 ? bx + 6 : bx + bw - 6, tlY + 4);
        ctx.lineTo(dir === -1 ? bx + 6 : bx + bw - 6, tlY + tlH * 0.82);
        ctx.lineTo(dir === -1 ? bx + bw - 6 : bx + 6, tlY + tlH * 0.82);
      } else {
        ctx.moveTo(bx + 6, tlY + tlH * 0.42);
        ctx.lineTo(bx + bw - 6, tlY + tlH * 0.42);
        ctx.moveTo(bx + 12, tlY + tlH * 0.78);
        ctx.lineTo(bx + bw - 12, tlY + tlH * 0.78);
      }
      ctx.stroke();
    }
  }
  ctx.restore();

  // Rear brand emblem + model badge
  if (brandKey !== 'porsche') {
    drawBrandBadge(ctx, brandKey, cx, tlY + tlH * 0.5, 14, darkTrim);
  }

  // Rear License Plate
  drawPolishPlate(ctx, cx, tlY + tlH + 26, Math.max(100, carW * 0.25), 23, plateNumber);

  // Lower Rear Diffuser & Brand-Authentic Exhaust Outlets
  const diffH = Math.max(24, carH * 0.17);
  const diffY = bumperBotY - diffH;
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.moveTo(cx - halfW * 0.88, bumperBotY);
  ctx.lineTo(cx - halfW * 0.80, diffY);
  ctx.lineTo(cx + halfW * 0.80, diffY);
  ctx.lineTo(cx + halfW * 0.88, bumperBotY);
  ctx.closePath();
  ctx.fill();

  // Vertical diffuser aero fins
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 2.2;
  for (let i = -3; i <= 3; i++) {
    const fx = cx + i * (carW * 0.08);
    ctx.beginPath();
    ctx.moveTo(fx, diffY + 4);
    ctx.lineTo(fx, bumperBotY - 2);
    ctx.stroke();
  }

  // Exhaust Pipes (respects custom tuning exhaustStyle!)
  if (!isEV || (config.exhaustStyle && config.exhaustStyle !== 'stock')) {
    const pipeY = diffY + diffH * 0.52;
    const isTitanium = config.exhaustStyle === 'titanium_quad';
    const isPerformance = config.exhaustStyle === 'performance';
    const isSportPipe =
      config.exhaustStyle === 'sport' ||
      config.exhaustStyle === 'sport_muffler' ||
      config.exhaustStyle === 'tips' ||
      isPerformance ||
      isTitanium;
    const pipeRing = isTitanium
      ? '#38bdf8'
      : isPerformance
        ? '#f59e0b'
        : darkTrim
          ? '#52525b'
          : '#cbd5e1';
    const isCenterExhaust =
      brandKey === 'lamborghini' ||
      (brandKey === 'ferrari' && config.bodyType === 'supercar') ||
      config.modelId.includes('gt3');

    ctx.strokeStyle = pipeRing;
    ctx.fillStyle = '#020617';
    ctx.lineWidth = isTitanium || isPerformance ? 3.5 : 3;

    if (isCenterExhaust) {
      for (const ox of [-22, 22]) {
        ctx.beginPath();
        ctx.ellipse(cx + ox, pipeY, 13, 9, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    } else if (isSportPipe || config.trimLevel >= 2 || config.hp >= 350) {
      const quadPipes = isTitanium || isPerformance || config.exhaustStyle === 'sport' || config.trimLevel >= 2 || config.hp >= 350;
      for (const dir of [-1, 1]) {
        const offs = quadPipes ? [0.56, 0.70] : [0.62];
        for (const off of offs) {
          ctx.beginPath();
          ctx.ellipse(
            cx + dir * halfW * off,
            pipeY,
            isTitanium || isPerformance ? 12 : config.exhaustStyle === 'sport_muffler' ? 11.5 : 10.5,
            isTitanium || isPerformance ? 9 : 8,
            0,
            0,
            Math.PI * 2
          );
          ctx.fill();
          ctx.stroke();
        }
      }
    } else {
      for (const dir of [-1, 1]) {
        ctx.beginPath();
        ctx.roundRect(cx + dir * halfW * 0.64 - 16, pipeY - 7, 32, 14, 5);
        ctx.fill();
        ctx.stroke();
      }
    }
  }
}

// ============================================================================
// 3. SIDE PROFILE VIEW ("Bok" — Full Live Alloy Wheels, Paint & Visible Interior!)
// ============================================================================
function drawSideProfileView(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  config: CarConfiguration,
  bodyHex: string
) {
  const brandKey = (config.brand || '').toLowerCase();
  const isMatte = Boolean(config.isMattePaint);
  const darkTrim = Boolean(config.blackPack) || brandKey === 'lamborghini' || config.modelId.includes('_bb_');
  const hasWing = hasSportRearWing(config);
  const bt = config.bodyType;
  const m = getBodyMetrics(bt, brandKey);

  const groundY = H * 0.81;
  const wheelR = H * m.wheelRadiusRatio;
  const wheelY = groundY - wheelR;
  const frontX = W * 0.255; // Car faces LEFT (matching front_34 studio direction!)
  const rearX = W * 0.745;

  const noseX = W * 0.11;
  const tailX = W * 0.89;
  const loweredDrop = config.isLowered ? 12 : 0;
  const sillY = groundY - H * m.rideHeight + loweredDrop;
  const roofY =
    (bt === 'supercar'
      ? H * 0.37
      : bt === 'coupe'
      ? H * 0.33
      : bt === 'boxy_suv'
      ? H * 0.21
      : bt === 'suv'
      ? H * 0.24
      : H * 0.30) + loweredDrop * 0.7;
  const hoodY =
    (bt === 'supercar'
      ? H * 0.56
      : bt === 'coupe'
      ? H * 0.51
      : bt === 'boxy_suv'
      ? H * 0.43
      : bt === 'suv'
      ? H * 0.45
      : H * 0.49) + loweredDrop * 0.7;

  // Ground studio shadow
  const shGrad = ctx.createRadialGradient(W * 0.5, groundY + 4, W * 0.14, W * 0.5, groundY + 4, W * 0.43);
  shGrad.addColorStop(0, 'rgba(15, 23, 42, 0.38)');
  shGrad.addColorStop(0.7, 'rgba(15, 23, 42, 0.12)');
  shGrad.addColorStop(1, 'rgba(15, 23, 42, 0)');
  ctx.fillStyle = shGrad;
  ctx.beginPath();
  ctx.ellipse(W * 0.5, groundY + 4, W * 0.43, H * 0.045, 0, 0, Math.PI * 2);
  ctx.fill();

  // Rear carbon wing / spoiler in side profile
  const sideSpoiler = resolveSpoilerStyle(config);
  if (sideSpoiler === 'gt_wing') {
    ctx.fillStyle = '#18181b';
    ctx.beginPath();
    ctx.moveTo(tailX - 28, hoodY - 12);
    ctx.lineTo(tailX - 18, roofY + 18);
    ctx.lineTo(tailX + 10, roofY + 12);
    ctx.lineTo(tailX + 8, roofY + 26);
    ctx.lineTo(tailX - 14, hoodY - 8);
    ctx.closePath();
    ctx.fill();
  } else if (sideSpoiler === 'sport') {
    ctx.fillStyle = '#18181b';
    ctx.beginPath();
    ctx.moveTo(tailX - 24, hoodY - 4);
    ctx.lineTo(tailX - 10, hoodY - 22);
    ctx.lineTo(tailX + 5, hoodY - 24);
    ctx.lineTo(tailX + 2, hoodY - 14);
    ctx.lineTo(tailX - 14, hoodY - 2);
    ctx.closePath();
    ctx.fill();
  } else if (sideSpoiler === 'lip') {
    ctx.fillStyle = '#111827';
    ctx.beginPath();
    ctx.moveTo(tailX - 20, hoodY - 2);
    ctx.lineTo(tailX - 4, hoodY - 10);
    ctx.lineTo(tailX + 1, hoodY - 4);
    ctx.closePath();
    ctx.fill();
  }

  // Main Sculpted Bodywork Silhouette (facing LEFT)
  ctx.save();
  ctx.fillStyle = makeBodyPaintGradient(ctx, W * 0.5, roofY, W * 0.5, sillY, bodyHex, isMatte);
  ctx.beginPath();
  ctx.moveTo(noseX + 10, sillY);
  // Front bumper nose
  ctx.quadraticCurveTo(noseX - 6, (sillY + hoodY) * 0.55, noseX + 12, hoodY + 12);
  // Hood line
  if (bt === 'supercar') {
    ctx.quadraticCurveTo(W * 0.24, hoodY - 8, W * 0.35, hoodY - 12);
    // Low swept windshield & teardrop supercar roofline
    ctx.lineTo(W * 0.52, roofY);
    ctx.quadraticCurveTo(W * 0.67, roofY + 4, tailX - 12, hoodY - 6);
  } else if (bt === 'boxy_suv') {
    ctx.lineTo(W * 0.33, hoodY - 2);
    ctx.lineTo(W * 0.39, roofY);
    ctx.lineTo(tailX - 22, roofY);
    ctx.lineTo(tailX - 6, hoodY + 6);
  } else if (bt === 'suv' || bt === 'hatchback') {
    ctx.quadraticCurveTo(W * 0.24, hoodY - 4, W * 0.33, hoodY - 6);
    ctx.lineTo(W * 0.46, roofY);
    ctx.lineTo(W * 0.74, roofY + 4);
    ctx.quadraticCurveTo(tailX - 22, roofY + 12, tailX - 6, hoodY + 10);
  } else if (bt === 'coupe') {
    ctx.quadraticCurveTo(W * 0.25, hoodY - 4, W * 0.37, hoodY - 6);
    ctx.lineTo(W * 0.51, roofY);
    ctx.quadraticCurveTo(W * 0.68, roofY + 2, tailX - 12, hoodY + 2);
  } else {
    // Sedan / luxury limousine
    ctx.quadraticCurveTo(W * 0.24, hoodY - 4, W * 0.35, hoodY - 6);
    ctx.lineTo(W * 0.47, roofY);
    ctx.lineTo(W * 0.68, roofY);
    ctx.lineTo(W * 0.79, hoodY - 2);
    ctx.lineTo(tailX - 6, hoodY + 4);
  }
  // Rear bumper & diffuser curve down to sill
  ctx.quadraticCurveTo(tailX + 4, (hoodY + sillY) * 0.58, tailX - 16, sillY);
  ctx.lineTo(noseX + 10, sillY);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.22)';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Studio body shoulder highlight reflection & crisp crease line
  if (!isMatte) {
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.36)';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(noseX + 34, hoodY + 14);
    ctx.quadraticCurveTo(W * 0.5, hoodY + 6, tailX - 28, hoodY + 10);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.16)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(frontX + wheelR * 1.15, sillY - 20);
  ctx.lineTo(rearX - wheelR * 1.15, sillY - 24);
  ctx.stroke();

  // Carbon / Black side skirt
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.roundRect(frontX + wheelR * 1.05, sillY - 8, rearX - frontX - wheelR * 2.1, 10, 4);
  ctx.fill();

  // Side Window Greenhouse + Live Visible Interior Seats in config.interiorHex!
  const winTopY = roofY + 11;
  const winBotY = hoodY - 2;
  const winFrontX = bt === 'supercar' ? W * 0.37 : W * 0.35;
  const winPeakX = bt === 'supercar' ? W * 0.52 : bt === 'boxy_suv' ? W * 0.41 : W * 0.48;
  const winBackTopX =
    bt === 'boxy_suv'
      ? tailX - 30
      : bt === 'suv' || bt === 'hatchback'
      ? W * 0.74
      : bt === 'supercar'
      ? W * 0.65
      : W * 0.67;
  const winBackBotX =
    bt === 'boxy_suv'
      ? tailX - 24
      : bt === 'suv' || bt === 'hatchback'
      ? W * 0.81
      : bt === 'supercar'
      ? W * 0.72
      : W * 0.76;

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(winFrontX, winBotY);
  ctx.lineTo(winPeakX, winTopY);
  ctx.lineTo(winBackTopX, winTopY + 2);
  ctx.lineTo(winBackBotX, winBotY);
  ctx.closePath();
  ctx.clip();

  // Tinted side glass fill
  const glassGrad = ctx.createLinearGradient(0, winTopY, 0, winBotY);
  glassGrad.addColorStop(0, '#1e293b');
  glassGrad.addColorStop(0.5, '#334155');
  glassGrad.addColorStop(1, '#0f172a');
  ctx.fillStyle = glassGrad;
  ctx.fillRect(winFrontX - 10, winTopY - 10, W, winBotY - winTopY + 20);

  // Visible interior seats & headrests in exact config.interiorHex!
  ctx.fillStyle = rgbaHex(config.interiorHex || '#1e293b', 0.85);
  ctx.beginPath();
  ctx.roundRect(W * 0.48, winTopY + (winBotY - winTopY) * 0.25, W * 0.06, winBotY - winTopY, 10);
  if (bt !== 'supercar' && bt !== 'coupe') {
    ctx.roundRect(W * 0.62, winTopY + (winBotY - winTopY) * 0.25, W * 0.06, winBotY - winTopY, 10);
  }
  ctx.fill();

  // Accent seat stitching stripe visible through glass
  ctx.strokeStyle = rgbaHex(config.interiorAccentHex || '#dc2626', 0.75);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(W * 0.50, winTopY + (winBotY - winTopY) * 0.32);
  ctx.lineTo(W * 0.50, winBotY);
  ctx.stroke();

  // Glass diagonal reflection highlight
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.beginPath();
  ctx.moveTo(W * 0.42, winTopY);
  ctx.lineTo(W * 0.50, winTopY);
  ctx.lineTo(W * 0.44, winBotY);
  ctx.lineTo(W * 0.36, winBotY);
  ctx.closePath();
  ctx.fill();

  const sideTintAlpha = getWindowTintOverlayAlpha(config);
  if (sideTintAlpha > 0) {
    ctx.fillStyle = `rgba(3, 6, 14, ${sideTintAlpha})`;
    ctx.fillRect(winFrontX - 10, winTopY - 10, W, winBotY - winTopY + 20);
  }

  // B-pillar
  ctx.fillStyle = '#0b0e14';
  ctx.fillRect(W * 0.555, winTopY - 2, 9, winBotY - winTopY + 6);
  ctx.restore();

  // Aero bodykit lower front splitter & rear diffuser lip in side view
  if (config.aeroBodyKit) {
    ctx.fillStyle = '#090b10';
    ctx.beginPath();
    ctx.roundRect(noseX + 4, sillY - 4, 48, 8, 3);
    ctx.roundRect(tailX - 48, sillY - 4, 34, 8, 3);
    ctx.fill();
  }

  // Window surround trim (Chrome vs Black Pack!)
  ctx.strokeStyle = darkTrim ? '#0f172a' : '#e2e8f0';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(winFrontX, winBotY);
  ctx.lineTo(winPeakX, winTopY);
  ctx.lineTo(winBackTopX, winTopY + 2);
  ctx.lineTo(winBackBotX, winBotY);
  ctx.closePath();
  ctx.stroke();

  // Side mirror & flush door handle
  ctx.fillStyle = darkTrim ? '#111827' : bodyHex;
  ctx.strokeStyle = 'rgba(15,23,42,0.28)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(W * 0.375, winBotY - 8, 28, 16, 7);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = darkTrim ? '#1e293b' : '#cbd5e1';
  ctx.beginPath();
  ctx.roundRect(W * 0.51, hoodY + 18, 22, 5, 2.5);
  if (bt !== 'supercar' && bt !== 'coupe') {
    ctx.roundRect(W * 0.66, hoodY + 18, 22, 5, 2.5);
  }
  ctx.fill();

  // Supercar side air intake scoop
  if (bt === 'supercar') {
    ctx.fillStyle = '#0b0e14';
    ctx.beginPath();
    ctx.moveTo(W * 0.60, hoodY + 14);
    ctx.lineTo(W * 0.66, hoodY + 10);
    ctx.lineTo(W * 0.64, sillY - 18);
    ctx.lineTo(W * 0.58, sillY - 18);
    ctx.closePath();
    ctx.fill();
  }

  // Side headlight & taillight wraps
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.roundRect(noseX + 10, hoodY + 12, 34, 11, 5);
  ctx.fill();
  ctx.fillStyle = '#ef4444';
  ctx.beginPath();
  ctx.roundRect(tailX - 40, hoodY + 10, 32, 12, 5);
  ctx.fill();

  // Fender emblem (Ferrari Scuderia shield / brand badge)
  if (brandKey === 'ferrari' || brandKey === 'lamborghini' || brandKey === 'porsche') {
    drawBrandBadge(ctx, brandKey, W * 0.34, hoodY + 26, 9, darkTrim);
  }

  // Wheel arch cutouts
  ctx.fillStyle = '#090b10';
  for (const wx of [frontX, rearX]) {
    ctx.beginPath();
    ctx.arc(wx, wheelY, wheelR * 1.13, Math.PI, Math.PI * 2);
    ctx.lineTo(wx + wheelR * 1.13, sillY + 6);
    ctx.lineTo(wx - wheelR * 1.13, sillY + 6);
    ctx.closePath();
    ctx.fill();
  }

  // FULL LIVE ALLOY WHEELS (Exact Size, Pattern, Color & Caliper!)
  drawLiveAlloyWheel(
    ctx,
    frontX,
    wheelY,
    wheelR,
    wheelR,
    config.wheelSizeInch ?? 19,
    config.wheelStyle,
    config.wheelHex,
    config.caliperHex,
    'right'
  );
  drawLiveAlloyWheel(
    ctx,
    rearX,
    wheelY,
    wheelR,
    wheelR,
    config.wheelSizeInch ?? 19,
    config.wheelStyle,
    config.wheelHex,
    config.caliperHex,
    'left'
  );

  ctx.restore();
}

// ============================================================================
// 4. REAR 3/4 PERSPECTIVE STUDIO VIEW ("Tył 3/4" — Rear + Side + Live Wheels!)
// ============================================================================
function drawRear34View(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  config: CarConfiguration,
  bodyHex: string,
  plateNumber: string
) {
  const brandKey = (config.brand || '').toLowerCase();
  const isMatte = Boolean(config.isMattePaint);
  const darkTrim = Boolean(config.blackPack) || brandKey === 'lamborghini' || config.modelId.includes('_bb_');
  const isEV = isElectricModel(config);
  const hasWing = hasSportRearWing(config);
  const bt = config.bodyType;

  const groundY = H * 0.82;
  const roofY =
    bt === 'supercar'
      ? H * 0.35
      : bt === 'coupe'
      ? H * 0.31
      : bt === 'boxy_suv'
      ? H * 0.21
      : bt === 'suv'
      ? H * 0.24
      : H * 0.29;
  const beltY = bt === 'supercar' ? H * 0.54 : bt === 'boxy_suv' ? H * 0.44 : H * 0.48;
  const sillY = groundY - H * (bt === 'supercar' ? 0.065 : bt === 'suv' || bt === 'boxy_suv' ? 0.115 : 0.085);

  // Ground studio shadow
  const shGrad = ctx.createRadialGradient(W * 0.5, groundY + 4, W * 0.14, W * 0.5, groundY + 4, W * 0.42);
  shGrad.addColorStop(0, 'rgba(15, 23, 42, 0.38)');
  shGrad.addColorStop(0.68, 'rgba(15, 23, 42, 0.12)');
  shGrad.addColorStop(1, 'rgba(15, 23, 42, 0)');
  ctx.fillStyle = shGrad;
  ctx.beginPath();
  ctx.ellipse(W * 0.5, groundY + 4, W * 0.42, H * 0.052, 0, 0, Math.PI * 2);
  ctx.fill();

  // Far-side rear tire peek on right
  ctx.fillStyle = '#0f1117';
  ctx.beginPath();
  ctx.roundRect(W * 0.77, groundY - H * 0.16, W * 0.085, H * 0.16, 8);
  ctx.fill();

  // Rear carbon wing / spoiler in 3/4 view
  const r34Spoiler = resolveSpoilerStyle(config);
  if (r34Spoiler === 'gt_wing') {
    ctx.fillStyle = '#18181b';
    ctx.fillRect(W * 0.62, roofY + 18, 7, beltY - roofY);
    ctx.fillRect(W * 0.76, roofY + 22, 7, beltY - roofY);
    ctx.beginPath();
    ctx.moveTo(W * 0.53, roofY + 14);
    ctx.lineTo(W * 0.87, roofY + 26);
    ctx.lineTo(W * 0.85, roofY + 37);
    ctx.lineTo(W * 0.51, roofY + 24);
    ctx.closePath();
    ctx.fill();
  } else if (r34Spoiler === 'sport') {
    ctx.fillStyle = '#18181b';
    ctx.beginPath();
    ctx.moveTo(W * 0.55, beltY - 6);
    ctx.lineTo(W * 0.83, beltY + 2);
    ctx.lineTo(W * 0.81, beltY + 12);
    ctx.lineTo(W * 0.53, beltY + 4);
    ctx.closePath();
    ctx.fill();
  } else if (r34Spoiler === 'lip') {
    ctx.fillStyle = '#111827';
    ctx.beginPath();
    ctx.moveTo(W * 0.57, beltY);
    ctx.lineTo(W * 0.81, beltY + 4);
    ctx.lineTo(W * 0.80, beltY + 10);
    ctx.lineTo(W * 0.56, beltY + 6);
    ctx.closePath();
    ctx.fill();
  }

  // Left Side + Rear 3/4 Sculpted Body Shell
  ctx.fillStyle = makeBodyPaintGradient(ctx, W * 0.4, roofY, W * 0.6, sillY, bodyHex, isMatte);
  ctx.beginPath();
  // Front-left nose (further away on left)
  ctx.moveTo(W * 0.14, sillY - 12);
  ctx.quadraticCurveTo(W * 0.13, beltY + 12, W * 0.18, beltY + 4);
  // Left fender & A-pillar rising to roof
  ctx.lineTo(W * 0.29, beltY - 4);
  ctx.lineTo(W * 0.39, roofY);
  // Roofline across rear window top
  ctx.lineTo(W * 0.68, roofY + 4);
  // Right C-pillar dropping to rear-right corner
  ctx.lineTo(W * 0.82, beltY + 4);
  // Rear-right quarter down to bumper
  ctx.quadraticCurveTo(W * 0.87, (beltY + sillY) * 0.55, W * 0.84, sillY - 4);
  // Rear bumper across to rear-left corner
  ctx.lineTo(W * 0.54, sillY + 6);
  // Left rocker sill forward to front wheel
  ctx.lineTo(W * 0.14, sillY - 12);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.22)';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Rear fascia subtle tonal separation (gives crisp 3D depth between side & rear planes!)
  ctx.fillStyle = rgbaHex(shadeHex(bodyHex, 0.82), 0.42);
  ctx.beginPath();
  ctx.moveTo(W * 0.54, beltY + 6);
  ctx.lineTo(W * 0.82, beltY + 4);
  ctx.quadraticCurveTo(W * 0.86, (beltY + sillY) * 0.56, W * 0.84, sillY - 4);
  ctx.lineTo(W * 0.54, sillY + 6);
  ctx.closePath();
  ctx.fill();

  // Side window greenhouse (left flank) with visible interior upholstery!
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(W * 0.29, beltY - 2);
  ctx.lineTo(W * 0.39, roofY + 10);
  ctx.lineTo(W * 0.53, roofY + 12);
  ctx.lineTo(W * 0.50, beltY + 4);
  ctx.closePath();
  ctx.clip();
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(W * 0.28, roofY, W * 0.26, beltY - roofY + 12);
  ctx.fillStyle = rgbaHex(config.interiorHex || '#1e293b', 0.82);
  ctx.beginPath();
  ctx.roundRect(W * 0.37, roofY + (beltY - roofY) * 0.38, W * 0.055, beltY - roofY, 8);
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = darkTrim ? '#0f172a' : '#e2e8f0';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(W * 0.29, beltY - 2);
  ctx.lineTo(W * 0.39, roofY + 10);
  ctx.lineTo(W * 0.53, roofY + 12);
  ctx.lineTo(W * 0.50, beltY + 4);
  ctx.closePath();
  ctx.stroke();

  // Rear windshield glass (3/4 angled)
  const rwGrad = ctx.createLinearGradient(W * 0.56, roofY + 10, W * 0.78, beltY + 4);
  rwGrad.addColorStop(0, '#0f172a');
  rwGrad.addColorStop(0.5, '#273449');
  rwGrad.addColorStop(1, '#090d16');
  ctx.fillStyle = rwGrad;
  ctx.beginPath();
  ctx.moveTo(W * 0.56, roofY + 10);
  ctx.lineTo(W * 0.69, roofY + 12);
  ctx.lineTo(W * 0.80, beltY + 4);
  ctx.lineTo(W * 0.56, beltY + 6);
  ctx.closePath();
  ctx.fill();
  const r34TintAlpha = getWindowTintOverlayAlpha(config);
  if (r34TintAlpha > 0) {
    ctx.fillStyle = `rgba(3, 6, 14, ${r34TintAlpha})`;
    ctx.fill();
  }

  // Rear 3/4 LED Taillights
  ctx.save();
  ctx.shadowColor = '#ef4444';
  ctx.shadowBlur = 12;
  const tlY = beltY + 14;
  ctx.fillStyle = '#18181b';
  ctx.beginPath();
  ctx.roundRect(W * 0.55, tlY, W * 0.28, 22, 6);
  ctx.fill();
  ctx.strokeStyle = '#ef4444';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(W * 0.565, tlY + 11);
  ctx.lineTo(W * 0.815, tlY + 11);
  ctx.stroke();
  ctx.restore();

  // Rear badge + angled license plate
  drawBrandBadge(ctx, brandKey, W * 0.70, tlY + 11, 11, darkTrim);
  drawPolishPlate(ctx, W * 0.70, tlY + 42, 86, 20, plateNumber);

  // Rear 3/4 Diffuser & Exhausts
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.moveTo(W * 0.57, sillY + 4);
  ctx.lineTo(W * 0.60, sillY - 22);
  ctx.lineTo(W * 0.82, sillY - 24);
  ctx.lineTo(W * 0.83, sillY - 4);
  ctx.closePath();
  ctx.fill();

  if (!isEV) {
    ctx.strokeStyle = darkTrim ? '#52525b' : '#cbd5e1';
    ctx.fillStyle = '#020617';
    ctx.lineWidth = 2.6;
    for (const ex of [W * 0.63, W * 0.77]) {
      ctx.beginPath();
      ctx.ellipse(ex, sillY - 12, 10, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  // Foreshortened Live Front & Rear Alloy Wheels (showing exact wheelHex, wheelStyle, sizeInch, caliperHex!)
  const rearWheelR = H * 0.145;
  const frontWheelR = H * 0.118;
  const rearWheelX = W * 0.455;
  const rearWheelY = groundY - rearWheelR + 4;
  const frontWheelX = W * 0.215;
  const frontWheelY = groundY - frontWheelR - 8;

  // Wheel arch cutouts
  ctx.fillStyle = '#090b10';
  ctx.beginPath();
  ctx.ellipse(frontWheelX, frontWheelY, frontWheelR * 0.86, frontWheelR * 1.12, 0, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(rearWheelX, rearWheelY, rearWheelR * 0.9, rearWheelR * 1.12, 0, Math.PI, Math.PI * 2);
  ctx.fill();

  drawLiveAlloyWheel(
    ctx,
    frontWheelX,
    frontWheelY,
    frontWheelR * 0.72,
    frontWheelR,
    config.wheelSizeInch ?? 19,
    config.wheelStyle,
    config.wheelHex,
    config.caliperHex,
    'right'
  );
  drawLiveAlloyWheel(
    ctx,
    rearWheelX,
    rearWheelY,
    rearWheelR * 0.78,
    rearWheelR,
    config.wheelSizeInch ?? 19,
    config.wheelStyle,
    config.wheelHex,
    config.caliperHex,
    'left'
  );
}

// ============================================================================
// PUBLIC MULTI-ANGLE EXTERIOR ENTRYPOINT
// ============================================================================
export function drawMultiAngleStudioCar(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  view: StudioExteriorAngle,
  config: CarConfiguration,
  bodyHex: string,
  plateNumber = 'SALON PL'
) {
  ctx.save();
  if (view === 'front') {
    drawFrontView(ctx, W, H, config, bodyHex, plateNumber);
  } else if (view === 'rear') {
    drawRearView(ctx, W, H, config, bodyHex, plateNumber);
  } else if (view === 'side') {
    drawSideProfileView(ctx, W, H, config, bodyHex);
  } else {
    drawRear34View(ctx, W, H, config, bodyHex, plateNumber);
  }
  ctx.restore();
}

// ============================================================================
// UPGRADED 11-BRAND INTERACTIVE INTERIOR COCKPIT RENDERER
// ============================================================================
export function drawLuxuryInteriorCockpit(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  config: CarConfiguration,
  bodyHex: string
) {
  const brandKey = (config.brand || '').toLowerCase();
  const extras = new Set(config.extraIds ?? []);

  const isRollsRoyce = brandKey === 'rolls-royce';
  const isFerrari = brandKey === 'ferrari';
  const isLambo = brandKey === 'lamborghini';
  const isMaserati = brandKey === 'maserati';
  const isPorsche = brandKey === 'porsche';

  const hasStarlight =
    isRollsRoyce &&
    (extras.has('rr_starlight') ||
      config.modelId.includes('phantom') ||
      config.modelId.includes('spectre') ||
      config.modelId.includes('nightingale') ||
      config.trimLevel >= 2);
  const hasBlackHeadliner =
    hasStarlight ||
    isFerrari ||
    isLambo ||
    extras.has('audi_headliner_black') ||
    config.interiorId.includes('black_trim') ||
    config.trimLevel >= 2;
  const hasPanoRoof =
    !hasStarlight &&
    (extras.has('mb_pano_roof') ||
      extras.has('bmw_pano_roof') ||
      extras.has('bmw_sky_lounge') ||
      extras.has('vw_pano_roof') ||
      extras.has('vw_id_smart_glass') ||
      extras.has('ren_pano_roof') ||
      extras.has('ren_solarbay') ||
      extras.has('ren_ev_pano') ||
      extras.has('por_pano_roof') ||
      extras.has('toy_pano_roof') ||
      extras.has('mas_pano_roof'));
  const hasCarbonTrim =
    isFerrari ||
    isLambo ||
    extras.has('audi_trim_carbon') ||
    extras.has('mb_carbon') ||
    extras.has('bmw_pkg_carbon') ||
    extras.has('por_int_carbon') ||
    extras.has('fer_int_carbon') ||
    extras.has('lam_int_carbon') ||
    extras.has('mas_int_carbon');
  const hasWoodTrim =
    isRollsRoyce || extras.has('audi_trim_wood') || extras.has('rr_bespoke_veneer');
  const hasAluTrim = extras.has('audi_trim_alu');
  const hasAmbient =
    true; // Always render live subtle ambient strip using selected interiorAccentHex!
  const hasSportWheel =
    isFerrari ||
    isLambo ||
    isPorsche ||
    extras.has('audi_sport_wheel') ||
    extras.has('bmw_m_wheel') ||
    extras.has('vw_sport_wheel') ||
    extras.has('ren_sport_wheel') ||
    extras.has('por_wheel_gt') ||
    config.trimLevel >= 2;
  const hasSportSeats =
    isFerrari ||
    isLambo ||
    extras.has('audi_sport_seats') ||
    extras.has('mb_sport_seats') ||
    extras.has('bmw_m_seats') ||
    extras.has('por_seats_sport') ||
    extras.has('por_seats_18way') ||
    config.trimLevel >= 2;
  const hasPremiumAudio =
    isRollsRoyce ||
    extras.has('mb_burmester') ||
    extras.has('bmw_bw') ||
    extras.has('bmw_harman') ||
    extras.has('vw_harman') ||
    extras.has('vw_id_audio_prem') ||
    extras.has('ren_harman') ||
    extras.has('ren_ev_audio_prem') ||
    extras.has('por_burmester') ||
    extras.has('por_bose') ||
    extras.has('fer_jbl') ||
    extras.has('lam_sensonum') ||
    extras.has('mas_sonus_faber') ||
    extras.has('toy_jbl');
  const hasHud =
    extras.has('bmw_hud') ||
    extras.has('vw_hud') ||
    extras.has('ren_hud') ||
    extras.has('por_hud') ||
    extras.has('toy_hud') ||
    isRollsRoyce;
  const hasSportChrono = extras.has('por_pkg_chrono') || isPorsche;

  const uphHex = config.interiorHex || '#1e2229';
  const accentHex = config.interiorAccentHex || '#dc2626';

  // 1. Exterior sky through windshield
  const sky = ctx.createLinearGradient(0, 0, 0, H * 0.52);
  sky.addColorStop(0, '#cbd5e1');
  sky.addColorStop(0.65, '#e2e8f0');
  sky.addColorStop(1, '#f8fafc');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  // Hood visible through windshield in EXACT selected exterior paint color!
  const hoodGrad = makeBodyPaintGradient(ctx, W * 0.5, H * 0.42, W * 0.5, H * 0.56, bodyHex, Boolean(config.isMattePaint));
  ctx.fillStyle = hoodGrad;
  ctx.beginPath();
  ctx.moveTo(W * 0.14, H * 0.50);
  ctx.quadraticCurveTo(W * 0.5, H * 0.42, W * 0.86, H * 0.50);
  ctx.lineTo(W * 0.94, H * 0.58);
  ctx.lineTo(W * 0.06, H * 0.58);
  ctx.closePath();
  ctx.fill();

  // Miniature Spirit of Ecstasy on hood for Rolls-Royce
  if (isRollsRoyce) {
    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath();
    ctx.moveTo(W * 0.5, H * 0.40);
    ctx.lineTo(W * 0.488, H * 0.432);
    ctx.lineTo(W * 0.512, H * 0.432);
    ctx.closePath();
    ctx.fill();
  }

  // 2. Roof headliner & A-pillars
  ctx.fillStyle = hasBlackHeadliner ? '#101218' : '#d6d9df';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(W, 0);
  ctx.lineTo(W, H * 0.54);
  ctx.lineTo(W * 0.91, H * 0.54);
  ctx.lineTo(W * 0.84, H * 0.12);
  ctx.lineTo(W * 0.16, H * 0.12);
  ctx.lineTo(W * 0.09, H * 0.54);
  ctx.lineTo(0, H * 0.54);
  ctx.closePath();
  ctx.fill();

  // Rolls-Royce Starlight Headliner (fiber-optic stars!)
  if (hasStarlight) {
    ctx.save();
    for (let i = 0; i < 42; i++) {
      const sx = W * (0.14 + ((i * 73) % 72) / 100);
      const sy = H * (0.015 + ((i * 37) % 9) / 100);
      const sr = i % 4 === 0 ? 1.8 : 1.1;
      ctx.fillStyle = i % 5 === 0 ? accentHex : '#f8fafc';
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  } else if (hasPanoRoof) {
    const roofGrad = ctx.createLinearGradient(W * 0.25, 0, W * 0.75, H * 0.1);
    roofGrad.addColorStop(0, '#0ea5e9');
    roofGrad.addColorStop(0.5, '#38bdf8');
    roofGrad.addColorStop(1, '#0284c7');
    ctx.fillStyle = roofGrad;
    ctx.beginPath();
    ctx.roundRect(W * 0.24, H * 0.015, W * 0.52, H * 0.08, 12);
    ctx.fill();
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 3;
    ctx.stroke();
  }

  // Head-Up Display projection on windshield
  if (hasHud) {
    ctx.save();
    ctx.fillStyle = 'rgba(14, 165, 233, 0.22)';
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.85)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(W * 0.25, H * 0.33, W * 0.14, H * 0.08, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#0369a1';
    ctx.font = 'bold 12px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('HUD · 0 km/h', W * 0.32, H * 0.38);
    ctx.restore();
  }

  // 3. Sculpted Side Door Panels & Front Seat Bolsters (show EXACT interiorHex leather + accent stitching!)
  const seatGrad = ctx.createLinearGradient(0, H * 0.52, 0, H);
  seatGrad.addColorStop(0, shadeHex(uphHex, 1.14, 12));
  seatGrad.addColorStop(0.55, uphHex);
  seatGrad.addColorStop(1, shadeHex(uphHex, 0.58));
  ctx.fillStyle = seatGrad;
  ctx.beginPath();
  ctx.roundRect(W * 0.01, H * 0.54, W * 0.21, H * 0.46, 24);
  ctx.roundRect(W * 0.78, H * 0.54, W * 0.21, H * 0.46, 24);
  ctx.fill();

  // Quilted leather bolster piping in exact accentHex
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = hasSportSeats ? 3 : 2;
  ctx.beginPath();
  ctx.roundRect(W * 0.035, H * 0.60, W * 0.16, H * 0.36, 16);
  ctx.roundRect(W * 0.805, H * 0.60, W * 0.16, H * 0.36, 16);
  ctx.stroke();

  // 4. Main Dashboard Upper & Lower Shell (clearly showcases upholstery color!)
  const dashGrad = ctx.createLinearGradient(0, H * 0.48, 0, H);
  dashGrad.addColorStop(0, '#161922');
  dashGrad.addColorStop(0.28, shadeHex(uphHex, 1.06, 8));
  dashGrad.addColorStop(0.75, uphHex);
  dashGrad.addColorStop(1, shadeHex(uphHex, 0.48));
  ctx.fillStyle = dashGrad;
  ctx.beginPath();
  ctx.moveTo(0, H * 0.55);
  ctx.quadraticCurveTo(W * 0.3, H * 0.48, W * 0.5, H * 0.52);
  ctx.quadraticCurveTo(W * 0.75, H * 0.48, W, H * 0.54);
  ctx.lineTo(W, H);
  ctx.lineTo(0, H);
  ctx.closePath();
  ctx.fill();

  // Dashboard Trim Inlay Strip (Carbon / Wood Veneer / Aluminum / Piano)
  const inlayGrad = ctx.createLinearGradient(0, H * 0.58, W, H * 0.64);
  if (hasCarbonTrim) {
    inlayGrad.addColorStop(0, '#18181b');
    inlayGrad.addColorStop(0.5, '#27272a');
    inlayGrad.addColorStop(1, '#111114');
  } else if (hasWoodTrim) {
    inlayGrad.addColorStop(0, '#5c3317');
    inlayGrad.addColorStop(0.5, '#854d27');
    inlayGrad.addColorStop(1, '#4a2610');
  } else if (hasAluTrim) {
    inlayGrad.addColorStop(0, '#94a3b8');
    inlayGrad.addColorStop(0.5, '#e2e8f0');
    inlayGrad.addColorStop(1, '#64748b');
  } else {
    inlayGrad.addColorStop(0, '#1e293b');
    inlayGrad.addColorStop(0.5, '#334155');
    inlayGrad.addColorStop(1, '#1e293b');
  }
  ctx.fillStyle = inlayGrad;
  ctx.beginPath();
  ctx.roundRect(W * 0.04, H * 0.59, W * 0.92, H * 0.055, 8);
  ctx.fill();

  if (hasCarbonTrim) {
    ctx.strokeStyle = 'rgba(255,255,255,0.09)';
    ctx.lineWidth = 1.5;
    for (let cx = W * 0.05; cx < W * 0.95; cx += 10) {
      ctx.beginPath();
      ctx.moveTo(cx, H * 0.59);
      ctx.lineTo(cx + 8, H * 0.645);
      ctx.stroke();
    }
  }

  // Contrasting dashboard leather stitching line in exact accentHex
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 2.4;
  ctx.setLineDash([7, 4]);
  ctx.beginPath();
  ctx.moveTo(W * 0.04, H * 0.574);
  ctx.quadraticCurveTo(W * 0.5, H * 0.534, W * 0.96, H * 0.574);
  ctx.stroke();
  ctx.setLineDash([]);

  // Ambient LED lighting strip in exact selected accentHex!
  if (hasAmbient) {
    ctx.save();
    ctx.shadowColor = accentHex;
    ctx.shadowBlur = 16;
    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(W * 0.05, H * 0.652);
    ctx.lineTo(W * 0.95, H * 0.652);
    ctx.stroke();
    ctx.restore();
  }

  // Premium Audio speaker grilles on doors
  if (hasPremiumAudio) {
    ctx.fillStyle = '#cbd5e1';
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(W * 0.04, H * 0.69, W * 0.055, H * 0.09, 8);
    ctx.roundRect(W * 0.905, H * 0.69, W * 0.055, H * 0.09, 8);
    ctx.fill();
    ctx.stroke();
  }

  // Central Dashboard Clock / Sport Chrono (Porsche / Maserati / Rolls-Royce)
  if (hasSportChrono || isMaserati || isRollsRoyce) {
    ctx.fillStyle = isMaserati ? '#1e3a8a' : '#0f172a';
    ctx.strokeStyle = isRollsRoyce ? '#f1f5f9' : '#94a3b8';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(W * 0.5, H * 0.495, H * 0.038, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = isPorsche ? '#dc2626' : '#f8fafc';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(W * 0.5, H * 0.495);
    ctx.lineTo(W * 0.5 + 8, H * 0.482);
    ctx.moveTo(W * 0.5, H * 0.495);
    ctx.lineTo(W * 0.5 - 4, H * 0.478);
    ctx.stroke();
  }

  // 5. Digital Instrument Cluster (Brand-authentic dial theme!)
  ctx.fillStyle = '#020617';
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(W * 0.18, H * 0.58, W * 0.28, H * 0.18, 12);
  ctx.fill();
  ctx.stroke();

  const dialAccent = isFerrari
    ? '#facc15'
    : isLambo
    ? '#f97316'
    : isMaserati
    ? '#38bdf8'
    : isRollsRoyce
    ? '#e2e8f0'
    : isPorsche
    ? '#facc15'
    : brandKey === 'audi'
    ? '#ef4444'
    : brandKey === 'bmw'
    ? '#38bdf8'
    : brandKey === 'mercedes-benz'
    ? '#c084fc'
    : accentHex;

  if (isFerrari) {
    // Iconic Ferrari big yellow central rev counter
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(W * 0.32, H * 0.67, H * 0.062, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(W * 0.32, H * 0.67, H * 0.055, -Math.PI * 0.25, Math.PI * 0.15);
    ctx.stroke();
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 12px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`${config.hp} KM`, W * 0.32, H * 0.675);
  } else {
    ctx.strokeStyle = dialAccent;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(W * 0.25, H * 0.67, H * 0.052, Math.PI * 0.75, Math.PI * 2.25);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(W * 0.39, H * 0.67, H * 0.052, Math.PI * 0.75, Math.PI * 2.25);
    ctx.stroke();
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 13px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`${config.hp} KM`, W * 0.32, H * 0.68);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '10px sans-serif';
    ctx.fillText(config.drive, W * 0.32, H * 0.72);
  }

  // 6. Center Infotainment Screen
  const screenW = brandKey === 'mercedes-benz' || brandKey === 'bmw' ? W * 0.28 : W * 0.23;
  ctx.fillStyle = '#090d16';
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(W * 0.51, H * 0.56, screenW, H * 0.17, 10);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 12px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${config.brand} ${config.modelName}`, W * 0.51 + screenW / 2, H * 0.625);
  ctx.fillStyle = '#94a3b8';
  ctx.font = '10px sans-serif';
  ctx.fillText(config.interiorName || 'Tapicerka fabryczna', W * 0.51 + screenW / 2, H * 0.665);
  ctx.fillStyle = dialAccent;
  ctx.font = 'bold 10px sans-serif';
  ctx.fillText(
    `${config.wheelSizeInch ?? 19}" · ${config.engineLabel}`,
    W * 0.51 + screenW / 2,
    H * 0.702
  );

  // 7. Center Console & Gear Selector (trimmed in upholstery + accent stitching!)
  ctx.fillStyle = shadeHex(uphHex, 0.55);
  ctx.beginPath();
  ctx.moveTo(W * 0.47, H * 0.76);
  ctx.lineTo(W * 0.78, H * 0.76);
  ctx.lineTo(W * 0.84, H);
  ctx.lineTo(W * 0.42, H);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 2;
  ctx.stroke();

  // Lamborghini iconic red flip-up jet-fighter Start button
  if (isLambo) {
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.roundRect(W * 0.58, H * 0.81, 34, 24, 5);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 8px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('START', W * 0.58 + 17, H * 0.81 + 15);
  }

  // 8. Steering Wheel + Brand Emblem + Ferrari Manettino & LED Shift Lights
  const swX = W * 0.32;
  const swY = H * 0.82;
  const swR = H * 0.21;

  ctx.save();
  ctx.strokeStyle = '#111318';
  ctx.lineWidth = isRollsRoyce ? 13 : hasSportWheel ? 20 : 16;
  ctx.beginPath();
  if (hasSportWheel && !isRollsRoyce) {
    ctx.arc(swX, swY, swR, Math.PI * 0.22, Math.PI * 0.78, true);
    ctx.closePath();
  } else {
    ctx.arc(swX, swY, swR, 0, Math.PI * 2);
  }
  ctx.stroke();

  // 12 o'clock sport marker / Ferrari LED shift strip
  if (isFerrari) {
    for (let i = -2; i <= 2; i++) {
      const a = -Math.PI / 2 + i * 0.08;
      ctx.fillStyle = i >= 1 ? '#ef4444' : '#22c55e';
      ctx.beginPath();
      ctx.arc(swX + Math.cos(a) * swR, swY + Math.sin(a) * swR, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (hasSportWheel && !isRollsRoyce) {
    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 20;
    ctx.beginPath();
    ctx.arc(swX, swY, swR, -Math.PI * 0.54, -Math.PI * 0.46);
    ctx.stroke();
  }

  // Steering spokes
  ctx.strokeStyle = isRollsRoyce ? '#cbd5e1' : '#272a32';
  ctx.lineWidth = isRollsRoyce ? 8 : 12;
  ctx.beginPath();
  ctx.moveTo(swX - swR * 0.88, swY);
  ctx.lineTo(swX + swR * 0.88, swY);
  ctx.moveTo(swX, swY);
  ctx.lineTo(swX, swY + swR * 0.82);
  ctx.stroke();

  // Ferrari Manettino red switch + Engine Start button on steering wheel
  if (isFerrari) {
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.arc(swX - swR * 0.48, swY + swR * 0.28, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(swX + swR * 0.48, swY + swR * 0.28, 7, 0, Math.PI * 2);
    ctx.fill();
  }

  // Center Airbag Hub + Brand Logo Mark (ALL 11 BRANDS!)
  ctx.fillStyle = shadeHex(uphHex, 0.45);
  ctx.strokeStyle = isRollsRoyce ? '#cbd5e1' : '#475569';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(swX, swY, swR * 0.34, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = isFerrari ? '#facc15' : '#f8fafc';
  ctx.font = 'bold 10px sans-serif';
  ctx.textAlign = 'center';
  const hubLabel =
    brandKey === 'mercedes-benz'
      ? '✦'
      : brandKey === 'audi'
      ? '○○○○'
      : brandKey === 'bmw'
      ? 'BMW'
      : brandKey === 'volkswagen'
      ? 'VW'
      : brandKey === 'renault'
      ? '◆'
      : brandKey === 'porsche'
      ? 'PORSCHE'
      : brandKey === 'ferrari'
      ? 'FERRARI'
      : brandKey === 'lamborghini'
      ? 'LAMBO'
      : brandKey === 'maserati'
      ? 'Ψ'
      : brandKey === 'toyota'
      ? 'TOYOTA'
      : brandKey === 'rolls-royce'
      ? 'RR'
      : (config.brand || 'AUTO').toUpperCase();
  ctx.fillText(hubLabel, swX, swY + 4);
  ctx.restore();
}
