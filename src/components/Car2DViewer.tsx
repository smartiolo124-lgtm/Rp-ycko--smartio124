import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  Car,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Maximize2,
  Minimize2,
  Sliders,
  Sparkles,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  fetchWikimediaPhotoForView,
  generateGeminiStudioFallback,
  getCachedPhotoForViewSync,
  invalidateBrokenWikimediaPhoto,
  prefetchAllWikimediaViewsForModel,
  resetGeminiQuotaCooldown,
  ResolvedCarPhotoEntry,
} from './carPhotoService';
import {
  CarPhotoCropSpec,
  CarViewAngle,
  getBrandAsset,
  getModelPhotoCrop,
  hasDedicatedMultiViewSheet,
  MODEL_DEDICATED_SHEETS,
} from '../assets/cars/carAssetsRegistry';
import {
  CarConfiguration,
  CarScenery,
  CarWheelSpokeStyle,
  resolveCarDescriptiveNames,
} from '../game/cars';
import {
  drawLuxuryInteriorCockpit,
  drawMultiAngleStudioCar,
  StudioExteriorAngle,
} from './carStudioViews';
import { getMotoModelById } from '../game/motoCatalog';
import { MotoVehicleVisual } from './moto/MotoVehicleVisual';

export type CameraPresetId = CarViewAngle;

const CAMERA_ANGLE_ORDER: Array<{ id: CameraPresetId; label: string }> = [
  { id: 'front_34', label: 'Zdjęcie 3/4' },
  { id: 'front', label: 'Przód' },
  { id: 'side', label: 'Bok' },
  { id: 'rear_34', label: 'Tył 3/4' },
  { id: 'rear', label: 'Tył' },
  { id: 'interior', label: 'Wnętrze' },
];

const SCENERY_LABELS: Record<CarScenery, string> = {
  showroom: 'Studio Białe',
  garage: 'Nowoczesny Garaż',
  driveway: 'Podjazd',
  parking: 'Parking',
  street: 'Ulica nocą',
};

// ============================================================================
// SHEET IMAGE CACHE (Loads each dealership photo sheet once globally)
// ============================================================================
const sheetImageCache = new Map<string, HTMLImageElement>();
const sheetPromiseCache = new Map<string, Promise<HTMLImageElement | null>>();

export function loadCarSheetImage(sheetUrl: string): Promise<HTMLImageElement | null> {
  if (!sheetUrl) return Promise.resolve(null);
  const existing = sheetImageCache.get(sheetUrl);
  if (existing && existing.complete && existing.naturalWidth > 0) {
    return Promise.resolve(existing);
  }
  const inFlight = sheetPromiseCache.get(sheetUrl);
  if (inFlight) return inFlight;

  const promise = new Promise<HTMLImageElement | null>((resolve) => {
    const img = new Image();
    img.crossOrigin = 'Anonymous';
    img.onload = () => {
      sheetImageCache.set(sheetUrl, img);
      resolve(img);
    };
    img.onerror = () => {
      sheetPromiseCache.delete(sheetUrl);
      resolve(null);
    };
    img.src = sheetUrl;
  });
  sheetPromiseCache.set(sheetUrl, promise);
  return promise;
}

export function loadCarSpriteSheet(): Promise<HTMLImageElement | null> {
  return Promise.resolve(null);
}

// ============================================================================
// COLOR HELPERS
// ============================================================================
function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const clean = (hex || '#f4f5f7').replace('#', '').trim();
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0').slice(0, 6);
  const num = parseInt(full, 16);
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

function hslToRgb(hDeg: number, s: number, l: number): { r: number; g: number; b: number } {
  const h = (((hDeg % 360) + 360) % 360) / 360;
  if (s === 0) {
    const v = Math.round(l * 255);
    return { r: v, g: v, b: v };
  }
  const hue2rgb = (p: number, q: number, t: number) => {
    if (t < 0) t += 1;
    if (t > 1) t -= 1;
    if (t < 1 / 6) return p + (q - p) * 6 * t;
    if (t < 1 / 2) return q;
    if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
    return p;
  };
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  return {
    r: Math.round(hue2rgb(p, q, h + 1 / 3) * 255),
    g: Math.round(hue2rgb(p, q, h) * 255),
    b: Math.round(hue2rgb(p, q, h - 1 / 3) * 255),
  };
}

export function resolveEffectivePaintHex(config: CarConfiguration): string {
  if (typeof config.colorHue === 'number') {
    const rgb = hslToRgb(config.colorHue, config.isMattePaint ? 0.52 : 0.76, config.isMattePaint ? 0.36 : 0.42);
    return `#${rgb.r.toString(16).padStart(2, '0')}${rgb.g.toString(16).padStart(2, '0')}${rgb.b.toString(16).padStart(2, '0')}`;
  }
  return config.paintHex || '#f4f5f7';
}

function isStandardWhitePaint(config: CarConfiguration): boolean {
  if (typeof config.colorHue === 'number') return false;
  const rgb = hexToRgb(config.paintHex || '#f4f5f7');
  const maxC = Math.max(rgb.r, rgb.g, rgb.b);
  const minC = Math.min(rgb.r, rgb.g, rgb.b);
  return minC > 225 && maxC - minC < 16 && !config.isMattePaint;
}

// ============================================================================
// PHOTO SLICER & PRECISION PAINT-ONLY SEGMENTATION / RECOLORING ENGINE
// ============================================================================
interface CarPaintSegmentation {
  W: number;
  H: number;
  basePixels: Uint8ClampedArray;
  bgMask: Uint8Array; // 1 = flood-filled studio background (alpha = 0)
  topRef: [number, number, number];
  botRef: [number, number, number];
  hasVerticalGrad: boolean;
  wheelMask: Uint8Array; // 1 = alloy wheel/rim interior (for custom rim finish option)
  effectiveSourceMode: 'white_silver' | 'chromatic_colored';
  dominantHue: number;
}

const paintSegmentationCache = new Map<string, CarPaintSegmentation>();
const MAX_SEG_CACHE_ENTRIES = 44;
const MAX_CAR_WORK_WIDTH = 960;

function rgbToHueDeg(r: number, g: number, b: number, maxC: number, minC: number): number {
  const d = maxC - minC;
  if (d <= 0) return 0;
  let h = 0;
  if (maxC === r) {
    h = ((g - b) / d) % 6;
  } else if (maxC === g) {
    h = (b - r) / d + 2;
  } else {
    h = (r - g) / d + 4;
  }
  const deg = h * 60;
  return deg < 0 ? deg + 360 : deg;
}

function circularHueDistance(a: number, b: number): number {
  const d = Math.abs(a - b) % 360;
  return d > 180 ? 360 - d : d;
}

function getBoxSum(
  integral: Int32Array,
  stride: number,
  W: number,
  H: number,
  x: number,
  y: number,
  r: number
): { sum: number; area: number } {
  const x0 = Math.max(0, x - r);
  const y0 = Math.max(0, y - r);
  const x1 = Math.min(W - 1, x + r);
  const y1 = Math.min(H - 1, y + r);
  const sum =
    integral[(y1 + 1) * stride + (x1 + 1)] -
    integral[y0 * stride + (x1 + 1)] -
    integral[(y1 + 1) * stride + x0] +
    integral[y0 * stride + x0];
  const area = (x1 - x0 + 1) * (y1 - y0 + 1);
  return { sum, area };
}

function getOrBuildPaintSegmentation(
  img: HTMLImageElement,
  crop: CarPhotoCropSpec
): CarPaintSegmentation {
  const cacheKey = `${crop.sheetUrl}|${crop.sx}|${crop.sy}|${crop.sw}|${crop.sh}|${crop.sourcePaintType}|${crop.hasArchitecturalBg ? 1 : 0}|${crop.hasCheckerboardBg ? 1 : 0}|${crop.isRoundedCard ? 1 : 0}|${crop.topFade ? 1 : 0}`;
  const cached = paintSegmentationCache.get(cacheKey);
  if (cached) return cached;

  // Clamp working resolution to max 960px wide for crisp 1:1 viewer quality + fast segmentation
  const scale = crop.sw > MAX_CAR_WORK_WIDTH ? MAX_CAR_WORK_WIDTH / crop.sw : 1;
  const W = Math.max(64, Math.round(crop.sw * scale));
  const H = Math.max(64, Math.round(crop.sh * scale));
  const totalPx = W * H;

  // Hidden HTML5 canvas for edge flood-fill background removal & bodywork mask extraction
  const workCanvas = document.createElement('canvas');
  workCanvas.width = W;
  workCanvas.height = H;
  const ctx = workCanvas.getContext('2d', { willReadFrequently: true })!;
  ctx.clearRect(0, 0, W, H);
  ctx.drawImage(img, crop.sx, crop.sy, crop.sw, crop.sh, 0, 0, W, H);

  const imgData = ctx.getImageData(0, 0, W, H);
  const data = imgData.data;

  // Step 1: Sample studio background around rounded corners (Audi & Mercedes cards) and clean dark card borders
  if (crop.isRoundedCard) {
    const R = Math.max(12, Math.round(36 * scale));
    const rLimSq = (R - 2) * (R - 2);
    const sampleInner = (sx: number, sy: number): [number, number, number] => {
      const cx = Math.max(0, Math.min(W - 1, sx));
      const cy = Math.max(0, Math.min(H - 1, sy));
      const o = (cy * W + cx) * 4;
      return [data[o], data[o + 1], data[o + 2]];
    };
    const tlFill = sampleInner(R + 6, 4);
    const trFill = sampleInner(W - 1 - (R + 6), 4);
    const blFill = sampleInner(R + 6, H - 5);
    const brFill = sampleInner(W - 1 - (R + 6), H - 5);

    for (let y = 0; y < H; y++) {
      const nearTop = y < R;
      const nearBot = y >= H - R;
      if (!nearTop && !nearBot) continue;
      for (let x = 0; x < W; x++) {
        const nearLeft = x < R;
        const nearRight = x >= W - R;
        if (!nearLeft && !nearRight) continue;
        const cx = nearLeft ? R : W - 1 - R;
        const cy = nearTop ? R : H - 1 - R;
        const dx = x - cx;
        const dy = y - cy;
        if (dx * dx + dy * dy >= rLimSq) {
          const fill = nearTop ? (nearLeft ? tlFill : trFill) : nearLeft ? blFill : brFill;
          const o = (y * W + x) * 4;
          data[o] = fill[0];
          data[o + 1] = fill[1];
          data[o + 2] = fill[2];
          data[o + 3] = 255;
        }
      }
    }
  }

  // Step 2: Lift soft dark top-fade band on top-row cards toward clean studio background tone
  if (crop.topFade) {
    const fadeH = Math.min(Math.round(72 * scale), Math.round(H * 0.2));
    const sampleRow = Math.min(H - 1, fadeH + 2);
    for (let x = 0; x < W; x++) {
      const so = (sampleRow * W + x) * 4;
      const sr = data[so];
      const sg = data[so + 1];
      const sb = data[so + 2];
      const sSat = Math.max(sr, sg, sb) - Math.min(sr, sg, sb);
      if (sSat >= 18 || sr < 155) continue;
      for (let y = 0; y < fadeH; y++) {
        const o = (y * W + x) * 4;
        const r = data[o];
        const g = data[o + 1];
        const b = data[o + 2];
        const sat = Math.max(r, g, b) - Math.min(r, g, b);
        if (sat < 16 && r > 150) {
          const strength = 1 - y / fadeH;
          data[o] = Math.round(r + (sr - r) * strength);
          data[o + 1] = Math.round(g + (sg - g) * strength);
          data[o + 2] = Math.round(b + (sb - b) * strength);
        }
      }
    }
  }

  // Precompute luma, saturation, and 2px directional gradient arrays
  const lumaArr = new Float32Array(totalPx);
  const satArr = new Uint8Array(totalPx);
  for (let i = 0; i < totalPx; i++) {
    const o = i * 4;
    const r = data[o];
    const g = data[o + 1];
    const b = data[o + 2];
    lumaArr[i] = 0.299 * r + 0.587 * g + 0.114 * b;
    satArr[i] = Math.max(r, g, b) - Math.min(r, g, b);
  }

  const gradArr = new Uint8Array(totalPx);
  for (let y = 1; y < H - 1; y++) {
    const row = y * W;
    for (let x = 1; x < W - 1; x++) {
      const idx = row + x;
      const gx = Math.abs(lumaArr[idx + 1] - lumaArr[idx - 1]);
      const gy = Math.abs(lumaArr[idx + W] - lumaArr[idx - W]);
      gradArr[idx] = Math.min(255, Math.round(gx + gy));
    }
  }

  // Step 3: Corner-sampled Euclidean RGB Flood Fill (or Checkerboard Flood Fill for PNG transparency-grid sheets)
  const sampleCornerAvg = (cx: number, cy: number): [number, number, number] => {
    let rSum = 0;
    let gSum = 0;
    let bSum = 0;
    let count = 0;
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const px = Math.max(0, Math.min(W - 1, cx + dx));
        const py = Math.max(0, Math.min(H - 1, cy + dy));
        const o = (py * W + px) * 4;
        if (data[o + 3] >= 20) {
          rSum += data[o];
          gSum += data[o + 1];
          bSum += data[o + 2];
          count++;
        }
      }
    }
    if (count === 0) return [data[0], data[1], data[2]];
    return [Math.round(rSum / count), Math.round(gSum / count), Math.round(bSum / count)];
  };

  const cTL = sampleCornerAvg(0, 0);
  const cTR = sampleCornerAvg(W - 1, 0);
  const cBL = sampleCornerAvg(0, H - 1);
  const cBR = sampleCornerAvg(W - 1, H - 1);

  const distRgb = (a: [number, number, number], b: [number, number, number]) =>
    Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

  const topDist = distRgb(cTL, cTR);
  const topRef: [number, number, number] =
    topDist <= 38
      ? [Math.round((cTL[0] + cTR[0]) / 2), Math.round((cTL[1] + cTR[1]) / 2), Math.round((cTL[2] + cTR[2]) / 2)]
      : cTL;

  const botDist = distRgb(cBL, cBR);
  const botCandidate: [number, number, number] =
    botDist <= 42
      ? [Math.round((cBL[0] + cBR[0]) / 2), Math.round((cBL[1] + cBR[1]) / 2), Math.round((cBL[2] + cBR[2]) / 2)]
      : cBL;

  const botSat = Math.max(botCandidate[0], botCandidate[1], botCandidate[2]) - Math.min(botCandidate[0], botCandidate[1], botCandidate[2]);
  const topBotDiff = distRgb(topRef, botCandidate);
  const hasVerticalGrad = !crop.hasArchitecturalBg && !crop.hasCheckerboardBg && botSat < 36 && topBotDiff > 20 && topBotDiff <= 125;
  const botRef: [number, number, number] = hasVerticalGrad ? botCandidate : topRef;

  const getRowBgRef = (y: number): [number, number, number] => {
    if (!hasVerticalGrad) return topRef;
    const t = y / Math.max(1, H - 1);
    return [
      topRef[0] + (botRef[0] - topRef[0]) * t,
      topRef[1] + (botRef[1] - topRef[1]) * t,
      topRef[2] + (botRef[2] - topRef[2]) * t,
    ];
  };

  const bgMask = new Uint8Array(totalPx);
  const queue = new Int32Array(totalPx);
  let qHead = 0;
  let qTail = 0;

  if (crop.hasCheckerboardBg) {
    // Baked gray/white checkerboard background removal while keeping 100% of white Bianco bodywork intact
    const isCheckerCore = new Uint8Array(totalPx);
    const winR = Math.max(4, Math.round(6 * scale));
    const stepPx = Math.max(1, Math.round(2 * scale));
    const minSamples = 8;

    for (let y = 0; y < H; y++) {
      const row = y * W;
      const y0 = Math.max(0, y - winR);
      const y1 = Math.min(H - 1, y + winR);
      for (let x = 0; x < W; x++) {
        const idx = row + x;
        if (satArr[idx] > 10 || lumaArr[idx] < 214) continue;
        let hasGrey = 0;
        let hasWhite = 0;
        const x0 = Math.max(0, x - winR);
        const x1 = Math.min(W - 1, x + winR);
        for (let wy = y0; wy <= y1; wy += stepPx) {
          const wRow = wy * W;
          for (let wx = x0; wx <= x1; wx += stepPx) {
            const wIdx = wRow + wx;
            if (satArr[wIdx] > 10) continue;
            const wl = lumaArr[wIdx];
            if (wl >= 216 && wl <= 239) hasGrey++;
            else if (wl >= 246) hasWhite++;
          }
        }
        if (hasGrey >= minSamples && hasWhite >= minSamples) {
          isCheckerCore[idx] = 1;
        }
      }
    }

    const seedChecker = (x: number, y: number) => {
      const idx = y * W + x;
      if (bgMask[idx] || !isCheckerCore[idx]) return;
      bgMask[idx] = 1;
      queue[qTail++] = idx;
    };

    for (let x = 0; x < W; x++) {
      seedChecker(x, 0);
      seedChecker(x, H - 1);
    }
    for (let y = 1; y < H - 1; y++) {
      seedChecker(0, y);
      seedChecker(W - 1, y);
    }

    while (qHead < qTail) {
      const cur = queue[qHead++];
      const cx = cur % W;
      const cy = (cur - cx) / W;

      if (cx > 0) {
        const n = cur - 1;
        if (!bgMask[n] && isCheckerCore[n]) {
          bgMask[n] = 1;
          queue[qTail++] = n;
        }
      }
      if (cx < W - 1) {
        const n = cur + 1;
        if (!bgMask[n] && isCheckerCore[n]) {
          bgMask[n] = 1;
          queue[qTail++] = n;
        }
      }
      if (cy > 0) {
        const n = cur - W;
        if (!bgMask[n] && isCheckerCore[n]) {
          bgMask[n] = 1;
          queue[qTail++] = n;
        }
      }
      if (cy < H - 1) {
        const n = cur + W;
        if (!bgMask[n] && isCheckerCore[n]) {
          bgMask[n] = 1;
          queue[qTail++] = n;
        }
      }
    }

    // Dilate up to 4px into remaining grey checker square corners adjacent to the car outline
    for (let pass = 0; pass < 4; pass++) {
      const toAdd: number[] = [];
      for (let y = 1; y < H - 1; y++) {
        const row = y * W;
        for (let x = 1; x < W - 1; x++) {
          const idx = row + x;
          if (bgMask[idx]) continue;
          if (satArr[idx] <= 10 && lumaArr[idx] >= 214 && lumaArr[idx] <= 240) {
            if (bgMask[idx - 1] || bgMask[idx + 1] || bgMask[idx - W] || bgMask[idx + W]) {
              toAdd.push(idx);
            }
          }
        }
      }
      for (let i = 0; i < toAdd.length; i++) {
        bgMask[toAdd[i]] = 1;
      }
    }
  } else {
    const MAX_BG_DIST = crop.hasArchitecturalBg ? 44 : 50; // Euclidean RGB distance threshold (45-55 range)

    const trySeed = (x: number, y: number) => {
      const idx = y * W + x;
      if (bgMask[idx]) return;
      const o = idx * 4;
      if (data[o + 3] < 20) {
        bgMask[idx] = 1;
        queue[qTail++] = idx;
        return;
      }
      const [rr, rg, rb] = getRowBgRef(y);
      const d = Math.hypot(data[o] - rr, data[o + 1] - rg, data[o + 2] - rb);
      if (d <= MAX_BG_DIST) {
        bgMask[idx] = 1;
        queue[qTail++] = idx;
      }
    };

    for (let x = 0; x < W; x++) {
      trySeed(x, 0);
      trySeed(x, H - 1);
    }
    for (let y = 1; y < H - 1; y++) {
      trySeed(0, y);
      trySeed(W - 1, y);
    }

    while (qHead < qTail) {
      const cur = queue[qHead++];
      const cx = cur % W;
      const cy = (cur - cx) / W;
      const co = cur * 4;
      const cr = data[co];
      const cg = data[co + 1];
      const cb = data[co + 2];

      const visit = (nx: number, ny: number) => {
        const nIdx = ny * W + nx;
        if (bgMask[nIdx]) return;
        const no = nIdx * 4;
        if (data[no + 3] < 20) {
          bgMask[nIdx] = 1;
          queue[qTail++] = nIdx;
          return;
        }

        const nr = data[no];
        const ng = data[no + 1];
        const nb = data[no + 2];
        const [rr, rg, rb] = getRowBgRef(ny);
        const refLuma = 0.299 * rr + 0.587 * rg + 0.114 * rb;
        const distFromCorner = Math.hypot(nr - rr, ng - rg, nb - rb);
        if (distFromCorner > MAX_BG_DIST) return;

        const stepDist = Math.hypot(nr - cr, ng - cg, nb - cb);
        // Protect white bodywork when background itself is nearly pure white, while sweeping smooth grey/gradient studios cleanly
        const maxGrad = crop.hasArchitecturalBg ? 14 : refLuma > 234 ? 16 : 28;
        const maxStep = crop.hasArchitecturalBg ? 15 : refLuma > 234 ? 17 : 26;
        if (gradArr[nIdx] > maxGrad || stepDist > maxStep) return;

        bgMask[nIdx] = 1;
        queue[qTail++] = nIdx;
      };

      if (cx > 0) visit(cx - 1, cy);
      if (cx < W - 1) visit(cx + 1, cy);
      if (cy > 0) visit(cx, cy - 1);
      if (cy < H - 1) visit(cx, cy + 1);
    }
  }

  // Step 4: Compute tight foreground car bounding box
  let carMinX = W;
  let carMaxX = 0;
  let carMinY = H;
  let carMaxY = 0;
  let fgCount = 0;
  for (let y = 0; y < H; y++) {
    const row = y * W;
    for (let x = 0; x < W; x++) {
      const idx = row + x;
      if (bgMask[idx]) continue;
      fgCount++;
      if (x < carMinX) carMinX = x;
      if (x > carMaxX) carMaxX = x;
      if (y < carMinY) carMinY = y;
      if (y > carMaxY) carMaxY = y;
    }
  }
  if (fgCount < 200 || carMaxX <= carMinX + 16 || carMaxY <= carMinY + 16) {
    carMinX = Math.round(W * 0.06);
    carMaxX = Math.round(W * 0.94);
    carMinY = Math.round(H * 0.14);
    carMaxY = Math.round(H * 0.86);
  }
  const carW = Math.max(1, carMaxX - carMinX);
  const carH = Math.max(1, carMaxY - carMinY);

  // Step 5: Detect effective source paint mode (chromatic colored vs white/silver) via circular hue histogram
  const hueBins = new Float32Array(36);
  let bodySampleTotal = 0;
  let chromaticSampleTotal = 0;
  const histMinX = carMinX + Math.round(carW * 0.08);
  const histMaxX = carMaxX - Math.round(carW * 0.08);
  const histMinY = carMinY + Math.round(carH * 0.22);
  const histMaxY = carMaxY - Math.round(carH * 0.22);

  for (let y = histMinY; y <= histMaxY; y += 2) {
    const row = y * W;
    for (let x = histMinX; x <= histMaxX; x += 2) {
      const idx = row + x;
      if (bgMask[idx]) continue;
      const l = lumaArr[idx];
      if (l < 22 || l > 242) continue;
      bodySampleTotal++;
      if (satArr[idx] >= 24) {
        const o = idx * 4;
        const r = data[o];
        const g = data[o + 1];
        const b = data[o + 2];
        const hDeg = rgbToHueDeg(r, g, b, Math.max(r, g, b), Math.min(r, g, b));
        const bin = Math.floor(hDeg / 10) % 36;
        hueBins[bin] += 1;
        chromaticSampleTotal++;
      }
    }
  }

  let peakBin = 0;
  let peakWindowSum = 0;
  for (let b = 0; b < 36; b++) {
    let winSum = 0;
    for (let k = -2; k <= 2; k++) {
      winSum += hueBins[(b + k + 36) % 36];
    }
    if (winSum > peakWindowSum) {
      peakWindowSum = winSum;
      peakBin = b;
    }
  }

  let sinSum = 0;
  let cosSum = 0;
  for (let k = -2; k <= 2; k++) {
    const b = (peakBin + k + 36) % 36;
    const rad = ((b * 10 + 5) * Math.PI) / 180;
    sinSum += Math.sin(rad) * hueBins[b];
    cosSum += Math.cos(rad) * hueBins[b];
  }
  const dominantHue = ((Math.atan2(sinSum, cosSum) * 180) / Math.PI + 360) % 360;
  const peakBodyRatio = peakWindowSum / Math.max(1, bodySampleTotal);
  const peakChromaticShare = peakWindowSum / Math.max(1, chromaticSampleTotal);

  const effectiveSourceMode: 'white_silver' | 'chromatic_colored' =
    crop.sourcePaintType === 'dark_colored'
      ? peakBodyRatio >= 0.035
        ? 'chromatic_colored'
        : 'white_silver'
      : peakBodyRatio >= 0.16 && peakChromaticShare >= 0.55
      ? 'chromatic_colored'
      : 'white_silver';

  // Step 6: Conservative alloy wheel/rim mask for optional custom wheel colors (black/gold/bronze rims)
  const stride = W + 1;
  const darkIntegral = new Int32Array((H + 1) * stride);
  for (let y = 0; y < H; y++) {
    let rowDark = 0;
    const row = y * W;
    const curIntRow = (y + 1) * stride;
    const prevIntRow = y * stride;
    for (let x = 0; x < W; x++) {
      const idx = row + x;
      if (lumaArr[idx] < 62 && !bgMask[idx]) rowDark++;
      darkIntegral[curIntRow + x + 1] = darkIntegral[prevIntRow + x + 1] + rowDark;
    }
  }

  const rMed = Math.max(10, Math.min(26, Math.round(carW * 0.032)));
  const wheelMask = new Uint8Array(totalPx);
  const wheelMaxRay = Math.max(18, Math.round(carH * 0.25));
  const wheelYStart = Math.max(0, carMinY + Math.round(carH * 0.46));

  const castHitsDark = (
    sx: number,
    sy: number,
    dx: number,
    dy: number,
    maxDist: number,
    darkLumaThresh: number
  ): boolean => {
    let darkRun = 0;
    for (let step = 2; step <= maxDist; step += 2) {
      const px = sx + dx * step;
      const py = sy + dy * step;
      if (px < 0 || px >= W || py < 0 || py >= H) return false;
      const pIdx = py * W + px;
      if (bgMask[pIdx]) return false;
      if (lumaArr[pIdx] < darkLumaThresh) {
        darkRun++;
        if (darkRun >= 2) return true;
      } else {
        darkRun = 0;
      }
    }
    return false;
  };

  for (let y = wheelYStart; y <= carMaxY; y += 2) {
    for (let x = carMinX; x <= carMaxX; x += 2) {
      const idx = y * W + x;
      if (bgMask[idx]) continue;
      const medDark = getBoxSum(darkIntegral, stride, W, H, x, y, rMed);
      const darkFracMed = medDark.sum / Math.max(1, medDark.area);
      if (darkFracMed >= 0.25) {
        const hitL = castHitsDark(x, y, -1, 0, wheelMaxRay, 62);
        const hitR = castHitsDark(x, y, 1, 0, wheelMaxRay, 62);
        const hitU = castHitsDark(x, y, 0, -1, wheelMaxRay, 62);
        const hitD = castHitsDark(x, y, 0, 1, wheelMaxRay, 62);
        const hitCount = (hitL ? 1 : 0) + (hitR ? 1 : 0) + (hitU ? 1 : 0) + (hitD ? 1 : 0);
        if (hitCount >= 3 && ((hitL && hitR) || (hitU && hitD))) {
          wheelMask[idx] = 1;
          if (x + 1 < W) wheelMask[idx + 1] = 1;
          if (y + 1 < H) wheelMask[idx + W] = 1;
          if (x + 1 < W && y + 1 < H) wheelMask[idx + W + 1] = 1;
        }
      }
    }
  }

  const seg: CarPaintSegmentation = {
    W,
    H,
    basePixels: new Uint8ClampedArray(data),
    bgMask,
    topRef,
    botRef,
    hasVerticalGrad,
    wheelMask,
    effectiveSourceMode,
    dominantHue,
  };

  if (paintSegmentationCache.size >= MAX_SEG_CACHE_ENTRIES) {
    const oldestKey = paintSegmentationCache.keys().next().value;
    if (oldestKey) paintSegmentationCache.delete(oldestKey);
  }
  paintSegmentationCache.set(cacheKey, seg);
  return seg;
}

function renderSlicedPhotoCar(
  img: HTMLImageElement,
  crop: CarPhotoCropSpec,
  config: CarConfiguration,
  _transparentBg = true
): HTMLCanvasElement {
  if (crop.noRecolor) {
    const scale = crop.sw > MAX_CAR_WORK_WIDTH ? MAX_CAR_WORK_WIDTH / crop.sw : 1;
    const W = Math.max(64, Math.round(crop.sw * scale));
    const H = Math.max(64, Math.round(crop.sh * scale));
    const out = document.createElement('canvas');
    out.width = W;
    out.height = H;
    const ctx = out.getContext('2d')!;
    ctx.drawImage(img, crop.sx, crop.sy, crop.sw, crop.sh, 0, 0, W, H);
    return out;
  }

  const seg = getOrBuildPaintSegmentation(img, crop);
  const { W, H, basePixels, bgMask, topRef, botRef, hasVerticalGrad, wheelMask, effectiveSourceMode, dominantHue } = seg;

  const out = document.createElement('canvas');
  out.width = W;
  out.height = H;
  const ctx = out.getContext('2d')!;
  const imgData = ctx.createImageData(W, H);
  const data = imgData.data;
  data.set(basePixels);

  const totalPx = W * H;

  // Step 1: Convert flood-filled studio background to full transparency (alpha = 0)
  // and apply smooth edge feathering / anti-aliasing along the cutout boundary.
  for (let idx = 0; idx < totalPx; idx++) {
    if (bgMask[idx]) {
      data[idx * 4 + 3] = 0;
    }
  }

  for (let y = 1; y < H - 1; y++) {
    const row = y * W;
    const t = y / Math.max(1, H - 1);
    const rr = hasVerticalGrad ? topRef[0] + (botRef[0] - topRef[0]) * t : topRef[0];
    const rg = hasVerticalGrad ? topRef[1] + (botRef[1] - topRef[1]) * t : topRef[1];
    const rb = hasVerticalGrad ? topRef[2] + (botRef[2] - topRef[2]) * t : topRef[2];

    for (let x = 1; x < W - 1; x++) {
      const idx = row + x;
      if (bgMask[idx]) continue;

      const bgNeighbors =
        (bgMask[idx - 1] ? 1 : 0) +
        (bgMask[idx + 1] ? 1 : 0) +
        (bgMask[idx - W] ? 1 : 0) +
        (bgMask[idx + W] ? 1 : 0) +
        (bgMask[idx - W - 1] ? 1 : 0) +
        (bgMask[idx - W + 1] ? 1 : 0) +
        (bgMask[idx + W - 1] ? 1 : 0) +
        (bgMask[idx + W + 1] ? 1 : 0);

      if (bgNeighbors === 0) continue;

      const o = idx * 4;
      const r = data[o];
      const g = data[o + 1];
      const b = data[o + 2];
      const distFromBg = Math.hypot(r - rr, g - rg, b - rb);

      if (distFromBg < 72) {
        const closeFactor = Math.max(0.18, Math.min(1, (distFromBg - 36) / 36));
        const edgeAlpha = Math.max(0.16, (1 - bgNeighbors * 0.11) * closeFactor);
        data[o + 3] = Math.round(data[o + 3] * edgeAlpha);
      } else {
        const softAlpha = Math.max(0.68, 1 - bgNeighbors * 0.055);
        data[o + 3] = Math.round(data[o + 3] * softAlpha);
      }
    }
  }

  // Step 2: Uniform luminance-multiply bodywork paint recoloring across the ENTIRE cutout car!
  // Every opaque vehicle pixel receives R_out = (Luminancja / 255) * R_lakieru (with shadows & highlights intact),
  // while keeping background 100% transparent and preserving saturated accents (orange turn signals, red calipers/taillights).
  const targetHex = resolveEffectivePaintHex(config);
  const targetRgb = hexToRgb(targetHex);
  const keepOriginalWhite = isStandardWhitePaint(config) && effectiveSourceMode === 'white_silver';
  const isMatte = Boolean(config.isMattePaint);
  const targetLuma = 0.299 * targetRgb.r + 0.587 * targetRgb.g + 0.114 * targetRgb.b;
  const targetSat =
    Math.max(targetRgb.r, targetRgb.g, targetRgb.b) -
    Math.min(targetRgb.r, targetRgb.g, targetRgb.b);
  const isBlackTarget = targetLuma < 48 && targetSat < 26;

  if (!keepOriginalWhite) {
    for (let idx = 0; idx < totalPx; idx++) {
      if (bgMask[idx]) continue;
      const o = idx * 4;
      const a = data[o + 3];
      if (a <= 4) continue;

      const r = data[o];
      const g = data[o + 1];
      const b = data[o + 2];
      const maxC = Math.max(r, g, b);
      const minC = Math.min(r, g, b);
      const sat = maxC - minC;
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;

      // Preserve genuine chromatic details (amber turn signals, red brake calipers/taillights, colored badges)
      let accentKeep = 0;
      let matchesSourceBodyHue = false;
      if (effectiveSourceMode === 'white_silver') {
        const isRedAccent = r > 95 && r - Math.max(g, b) > 26;
        const isAmberAccent = r > 115 && g > 55 && r - b > 38 && g >= b * 0.9;
        if (isRedAccent || isAmberAccent) {
          accentKeep = 1;
        } else if (sat > 24) {
          accentKeep = Math.min(1, (sat - 22) / 22);
        }
      } else {
        const hDeg = sat >= 14 ? rgbToHueDeg(r, g, b, maxC, minC) : dominantHue;
        const hDist = circularHueDistance(hDeg, dominantHue);
        matchesSourceBodyHue = sat >= 14 && hDist <= 44;
        if (!matchesSourceBodyHue && sat >= 28) {
          accentKeep = Math.min(1, (sat - 24) / 22);
        }
      }

      if (accentKeep >= 0.99) continue;

      let paintWeight = 1 - accentKeep;
      // Gently preserve pure black rubber tire tones so tires stay rich neutral black
      if (lum < 38) {
        paintWeight *= Math.max(0.25, (lum - 8) / 30);
      }

      const effLum =
        effectiveSourceMode === 'chromatic_colored' && matchesSourceBodyHue
          ? Math.min(255, lum * 1.24)
          : lum;

      const normLum = isMatte ? Math.min(0.9, (effLum / 255) * 0.94) : effLum / 255;
      const spec = !isMatte && effLum > 234 ? (effLum - 234) * (isBlackTarget ? 0.55 : 0.95) : 0;

      const pr = Math.min(255, Math.round(normLum * targetRgb.r + spec));
      const pg = Math.min(255, Math.round(normLum * targetRgb.g + spec));
      const pb = Math.min(255, Math.round(normLum * targetRgb.b + spec));

      data[o] = Math.round(r * (1 - paintWeight) + pr * paintWeight);
      data[o + 1] = Math.round(g * (1 - paintWeight) + pg * paintWeight);
      data[o + 2] = Math.round(b * (1 - paintWeight) + pb * paintWeight);
    }
  }

  // Step 3: Custom alloy wheel finish when a non-default wheel color is chosen in configurator
  const wRgb = hexToRgb(config.wheelHex || '#cbd5e1');
  const wLuma = 0.299 * wRgb.r + 0.587 * wRgb.g + 0.114 * wRgb.b;
  const wSat = Math.max(wRgb.r, wRgb.g, wRgb.b) - Math.min(wRgb.r, wRgb.g, wRgb.b);
  const isDefaultSilverWheel = wLuma >= 182 && wLuma <= 228 && wSat < 18;
  if (!isDefaultSilverWheel) {
    const isDarkWheels = wLuma < 86 && wSat < 20;
    const isBrightWhiteWheel = wLuma > 228 && wSat < 16;
    for (let idx = 0; idx < totalPx; idx++) {
      if (!wheelMask[idx] || bgMask[idx]) continue;
      const o = idx * 4;
      if (data[o + 3] <= 4) continue;
      const sr = basePixels[o];
      const sg = basePixels[o + 1];
      const sb = basePixels[o + 2];
      const sSat = Math.max(sr, sg, sb) - Math.min(sr, sg, sb);
      const sLuma = 0.299 * sr + 0.587 * sg + 0.114 * sb;
      if (sSat < 22 && sLuma > 74 && sLuma < 240) {
        const shade = Math.max(0.25, Math.min(1.25, sLuma / 172));
        if (isDarkWheels) {
          const factor = 0.34 + (wLuma / 255) * 0.48;
          data[o] = Math.round(sr * factor);
          data[o + 1] = Math.round(sg * factor);
          data[o + 2] = Math.round(sb * Math.min(1, factor + 0.02));
        } else if (isBrightWhiteWheel) {
          data[o] = Math.min(255, Math.round(sLuma * 1.15 + 22));
          data[o + 1] = Math.min(255, Math.round(sLuma * 1.15 + 22));
          data[o + 2] = Math.min(255, Math.round(sLuma * 1.15 + 24));
        } else {
          const spec = sLuma > 185 ? (sLuma - 185) * 0.85 : 0;
          const nr = Math.min(255, Math.round(wRgb.r * shade + spec));
          const ng = Math.min(255, Math.round(wRgb.g * shade + spec));
          const nb = Math.min(255, Math.round(wRgb.b * shade + spec));
          const blend = Math.min(0.88, Math.max(0.45, (sLuma - 70) / 80));
          data[o] = Math.round(sr * (1 - blend) + nr * blend);
          data[o + 1] = Math.round(sg * (1 - blend) + ng * blend);
          data[o + 2] = Math.round(sb * (1 - blend) + nb * blend);
        }
      }
    }
  }

  ctx.putImageData(imgData, 0, 0);
  return out;
}

// ============================================================================
// DYNAMIC 2D INTERIOR COCKPIT RENDERER (ALL 11 BRANDS + LIVE OPTIONS)
// ============================================================================
function draw2DInteriorCockpit(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  config: CarConfiguration
) {
  drawLuxuryInteriorCockpit(ctx, W, H, config, resolveEffectivePaintHex(config));
}

// ============================================================================
// SCENERY BACKDROPS (Showroom = Pure White Studio #FFFFFF)
// ============================================================================
function drawSceneryBackdrop(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  scenery: CarScenery
) {
  if (scenery === 'showroom') {
    const studioGrad = ctx.createLinearGradient(0, 0, 0, H);
    studioGrad.addColorStop(0, '#f1f5f9');
    studioGrad.addColorStop(0.58, '#f8fafc');
    studioGrad.addColorStop(0.7, '#e2e8f0');
    studioGrad.addColorStop(1, '#f8fafc');
    ctx.fillStyle = studioGrad;
    ctx.fillRect(0, 0, W, H);

    // Soft studio contact floor shadow under transparent PNG car
    ctx.save();
    ctx.translate(W * 0.5, H * 0.72);
    ctx.scale(1, 0.2);
    const floorShadow = ctx.createRadialGradient(0, 0, W * 0.05, 0, 0, W * 0.36);
    floorShadow.addColorStop(0, 'rgba(15, 23, 42, 0.16)');
    floorShadow.addColorStop(0.55, 'rgba(15, 23, 42, 0.07)');
    floorShadow.addColorStop(1, 'rgba(15, 23, 42, 0)');
    ctx.fillStyle = floorShadow;
    ctx.beginPath();
    ctx.arc(0, 0, W * 0.36, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  const horizonY = H * 0.64;
  if (scenery === 'garage') {
    const wallGrad = ctx.createLinearGradient(0, 0, 0, horizonY);
    wallGrad.addColorStop(0, '#090d14');
    wallGrad.addColorStop(1, '#1a202c');
    ctx.fillStyle = wallGrad;
    ctx.fillRect(0, 0, W, horizonY);

    ctx.strokeStyle = 'rgba(224, 242, 254, 0.7)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 3; i++) {
      const y = H * (0.1 + i * 0.09);
      ctx.beginPath();
      ctx.moveTo(W * (0.22 + i * 0.03), y);
      ctx.lineTo(W * (0.78 - i * 0.03), y);
      ctx.stroke();
    }

    const floorGrad = ctx.createLinearGradient(0, horizonY, 0, H);
    floorGrad.addColorStop(0, '#1e2430');
    floorGrad.addColorStop(1, '#0b0e14');
    ctx.fillStyle = floorGrad;
    ctx.fillRect(0, horizonY, W, H - horizonY);
  } else if (scenery === 'driveway') {
    const skyGrad = ctx.createLinearGradient(0, 0, 0, horizonY);
    skyGrad.addColorStop(0, '#1e3a5f');
    skyGrad.addColorStop(0.6, '#475569');
    skyGrad.addColorStop(1, '#f59e0b');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, W, horizonY);

    const floorGrad = ctx.createLinearGradient(0, horizonY, 0, H);
    floorGrad.addColorStop(0, '#334155');
    floorGrad.addColorStop(1, '#1e293b');
    ctx.fillStyle = floorGrad;
    ctx.fillRect(0, horizonY, W, H - horizonY);
  } else if (scenery === 'parking') {
    const skyGrad = ctx.createLinearGradient(0, 0, 0, horizonY);
    skyGrad.addColorStop(0, '#0f172a');
    skyGrad.addColorStop(1, '#334155');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, W, horizonY);

    const floorGrad = ctx.createLinearGradient(0, horizonY, 0, H);
    floorGrad.addColorStop(0, '#1e2430');
    floorGrad.addColorStop(1, '#0f131a');
    ctx.fillStyle = floorGrad;
    ctx.fillRect(0, horizonY, W, H - horizonY);
  } else {
    const skyGrad = ctx.createLinearGradient(0, 0, 0, horizonY);
    skyGrad.addColorStop(0, '#040711');
    skyGrad.addColorStop(1, '#0f172a');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, W, horizonY);

    const floorGrad = ctx.createLinearGradient(0, horizonY, 0, H);
    floorGrad.addColorStop(0, '#0f172a');
    floorGrad.addColorStop(1, '#030712');
    ctx.fillStyle = floorGrad;
    ctx.fillRect(0, horizonY, W, H - horizonY);
  }
}

// ============================================================================
// CORE EXPORTED CANVAS RENDERER (Used by Viewer, Thumbnails, DrivingSceneAI)
// ============================================================================
export interface DrawCustomizedCarOptions {
  wheelRotationRad?: number;
  withShadow?: boolean;
  view?: CarViewAngle;
  transparentBg?: boolean;
}

export interface RenderedCarResult {
  canvas: HTMLCanvasElement;
  spec: {
    sw: number;
    sh: number;
    label: string;
  };
}

export function renderCustomizedCarToCanvas(
  img: HTMLImageElement | null,
  config: CarConfiguration,
  options: DrawCustomizedCarOptions = {}
): RenderedCarResult {
  const view: CarViewAngle = options.view ?? 'front_34';
  const brandAsset = getBrandAsset(config.brand);
  const crop = getModelPhotoCrop(config.modelId, view);

  const directCrop: CarPhotoCropSpec | null =
    !crop && view === 'front_34' && config.photoUrl && img && img.naturalWidth > 0
      ? {
          sheetUrl: config.photoUrl,
          sx: 0,
          sy: 0,
          sw: img.naturalWidth,
          sh: img.naturalHeight,
          sourcePaintType: 'white_silver',
        }
      : null;

  const effectiveCrop = crop ?? directCrop;
  const cachedImg = (effectiveCrop ? sheetImageCache.get(effectiveCrop.sheetUrl) : undefined) ?? img;
  if (effectiveCrop && cachedImg && cachedImg.complete && cachedImg.naturalWidth > 0) {
    try {
      const sliced = renderSlicedPhotoCar(
        cachedImg,
        effectiveCrop,
        config,
        options.transparentBg ?? true
      );
      return {
        canvas: sliced,
        spec: {
          sw: sliced.width,
          sh: sliced.height,
          label:
            view === 'interior'
              ? `${brandAsset.displayName} ${config.modelName} (Wnętrze)`
              : `${brandAsset.displayName} ${config.modelName}`,
        },
      };
    } catch {
      // Safe fallback if external image lacks CORS permission
    }
  }

  if (view === 'interior') {
    const W = 640;
    const H = 400;
    const out = document.createElement('canvas');
    out.width = W;
    out.height = H;
    draw2DInteriorCockpit(out.getContext('2d')!, W, H, config);
    return {
      canvas: out,
      spec: { sw: W, sh: H, label: `${brandAsset.displayName} ${config.modelName} (Wnętrze)` },
    };
  }

  if (view === 'front' || view === 'side' || view === 'rear_34' || view === 'rear') {
    const W = 960;
    const H = 560;
    const out = document.createElement('canvas');
    out.width = W;
    out.height = H;
    const ctx = out.getContext('2d')!;
    if (!options.transparentBg) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, W, H);
    }
    drawMultiAngleStudioCar(ctx, W, H, view, config, resolveEffectivePaintHex(config));
    return {
      canvas: out,
      spec: { sw: W, sh: H, label: `${brandAsset.displayName} ${config.modelName}` },
    };
  }

  // Crisp fallback transparent canvas while sheet image finishes loading
  const W = 480;
  const H = 360;
  const out = document.createElement('canvas');
  out.width = W;
  out.height = H;
  const ctx = out.getContext('2d')!;
  if (options.transparentBg === false) {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, W, H);
  }
  ctx.fillStyle = '#94a3b8';
  ctx.font = '600 13px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${brandAsset.displayName} ${config.modelName}`, W / 2, H / 2);
  return {
    canvas: out,
    spec: { sw: W, sh: H, label: `${brandAsset.displayName} ${config.modelName}` },
  };
}

const processedCarPngCache = new Map<string, string>();
const MAX_PNG_CACHE_ENTRIES = 96;

export function processCarToTransparentPngUrl(
  img: HTMLImageElement | null,
  config: CarConfiguration,
  view: CarViewAngle = 'front_34'
): string | null {
  if (!img || !img.complete || img.naturalWidth <= 0) return null;
  const sourceKey = config.photoUrl || config.modelId;
  const cacheKey = `${sourceKey}|${view}|${config.paintId}|${config.paintHex}|${config.colorHue ?? 'n'}|${config.isMattePaint ? 1 : 0}|${config.wheelHex}|${config.wheelStyle}|${config.spoilerStyle ?? 'none'}|${config.windowTintPct ?? 0}`;
  const cached = processedCarPngCache.get(cacheKey);
  if (cached) return cached;

  const { canvas } = renderCustomizedCarToCanvas(img, config, {
    view,
    transparentBg: true,
  });
  try {
    const pngUrl = canvas.toDataURL('image/png');
    if (processedCarPngCache.size >= MAX_PNG_CACHE_ENTRIES) {
      const oldest = processedCarPngCache.keys().next().value;
      if (oldest) processedCarPngCache.delete(oldest);
    }
    processedCarPngCache.set(cacheKey, pngUrl);
    return pngUrl;
  } catch {
    return null;
  }
}

// ============================================================================
// MINI WHEEL 2D PREVIEW COMPONENT (Used in Configurator Wheel Selector)
// ============================================================================
export const Wheel2DPreview: React.FC<{
  sizeInch: number;
  wheelStyle: CarWheelSpokeStyle;
  wheelHex: string;
  caliperHex?: string;
  isSportAccent?: boolean;
  sizePx?: number;
}> = ({ sizeInch, wheelStyle, wheelHex, caliperHex = '#94a3b8', isSportAccent = false, sizePx = 56 }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = 2;
    canvas.width = sizePx * dpr;
    canvas.height = sizePx * dpr;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, sizePx, sizePx);

    const cx = sizePx / 2;
    const cy = sizePx / 2;
    const outerR = sizePx * 0.46;
    // Larger inch sizes visually shrink the tire sidewall and enlarge the alloy rim!
    const rimRatio = 0.68 + Math.max(0, Math.min(6, sizeInch - 16)) * 0.03;
    const rimR = outerR * rimRatio;

    // Tire
    ctx.beginPath();
    ctx.arc(cx, cy, outerR, 0, Math.PI * 2);
    ctx.fillStyle = '#14171f';
    ctx.fill();

    // Inner cavity
    ctx.beginPath();
    ctx.arc(cx, cy, rimR, 0, Math.PI * 2);
    ctx.fillStyle = '#090b10';
    ctx.fill();

    // Brake disc
    ctx.beginPath();
    ctx.arc(cx, cy, rimR * 0.72, 0, Math.PI * 2);
    ctx.fillStyle = '#64748b';
    ctx.fill();

    // Caliper
    ctx.beginPath();
    ctx.arc(cx, cy, rimR * 0.64, -Math.PI * 0.25, Math.PI * 0.25);
    ctx.lineWidth = Math.max(3, sizePx * 0.08);
    ctx.strokeStyle = isSportAccent && caliperHex === '#94a3b8' ? '#dc2626' : caliperHex;
    ctx.lineCap = 'round';
    ctx.stroke();

    // Outer rim ring
    ctx.beginPath();
    ctx.arc(cx, cy, rimR, 0, Math.PI * 2);
    ctx.lineWidth = 2.4;
    ctx.strokeStyle = wheelStyle === 'chrome' ? '#f8fafc' : wheelHex;
    ctx.stroke();

    // Spokes
    ctx.save();
    ctx.translate(cx, cy);
    const spokeColor = wheelStyle === 'chrome' ? '#f1f5f9' : wheelHex;
    const count =
      wheelStyle === 'multispoke' || wheelStyle === 'chrome'
        ? 12
        : wheelStyle === 'mesh' || wheelStyle === 'motorsport'
        ? 7
        : 5;

    for (let i = 0; i < count; i++) {
      ctx.save();
      ctx.rotate((i * Math.PI * 2) / count);
      ctx.strokeStyle = spokeColor;
      ctx.lineWidth = wheelStyle === 'sport' ? 3.2 : wheelStyle === 'multispoke' ? 1.5 : 2.1;
      ctx.lineCap = 'round';
      ctx.beginPath();
      if (wheelStyle === 'mesh' || wheelStyle === 'motorsport') {
        ctx.moveTo(0, rimR * 0.22);
        ctx.lineTo(-rimR * 0.2, rimR * 0.94);
        ctx.moveTo(0, rimR * 0.22);
        ctx.lineTo(rimR * 0.2, rimR * 0.94);
      } else {
        ctx.moveTo(0, rimR * 0.22);
        ctx.lineTo(0, rimR * 0.95);
      }
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();

    // Center cap
    ctx.beginPath();
    ctx.arc(cx, cy, rimR * 0.24, 0, Math.PI * 2);
    ctx.fillStyle = '#0f172a';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx, cy, rimR * 0.1, 0, Math.PI * 2);
    ctx.fillStyle = isSportAccent ? '#dc2626' : '#cbd5e1';
    ctx.fill();

    ctx.restore();
  }, [sizeInch, wheelStyle, wheelHex, caliperHex, isSportAccent, sizePx]);

  return (
    <canvas
      ref={canvasRef}
      style={{ width: sizePx, height: sizePx }}
      className="shrink-0 pointer-events-none select-none"
    />
  );
};

// ============================================================================
// COMPACT 2D THUMBNAIL (Processed Transparent PNG — Showroom, Garage, OLX)
// ============================================================================
export const Car2DThumbnail: React.FC<{
  config: CarConfiguration;
  view?: CarViewAngle;
  className?: string;
}> = ({ config, view = 'front_34', className = '' }) => {
  if (getMotoModelById(config.modelId) || config.photoUrl?.startsWith('/assets/moto/')) {
    return (
      <MotoVehicleVisual
        modelId={config.modelId}
        colorHex={config.paintHex}
        showAngles={false}
        className={`rounded-lg ${className}`}
      />
    );
  }

  const directPhotoUrl = config.photoUrl ?? '';
  const crop = getModelPhotoCrop(config.modelId, view);
  const sourceUrl = directPhotoUrl || crop?.sheetUrl || '';

  const [loadedImg, setLoadedImg] = useState<HTMLImageElement | null>(() => {
    return sourceUrl ? sheetImageCache.get(sourceUrl) ?? null : null;
  });
  const [pngSrc, setPngSrc] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    if (!sourceUrl) {
      setLoadedImg(null);
      return;
    }
    const cached = sheetImageCache.get(sourceUrl);
    if (cached && cached.complete && cached.naturalWidth > 0) {
      setLoadedImg(cached);
      return;
    }
    loadCarSheetImage(sourceUrl).then((img) => {
      if (active) setLoadedImg(img);
    });
    return () => {
      active = false;
    };
  }, [sourceUrl]);

  useEffect(() => {
    const url = processCarToTransparentPngUrl(loadedImg, config, view);
    setPngSrc(url);
  }, [
    loadedImg,
    config.brand,
    config.modelId,
    config.modelName,
    config.photoUrl,
    config.paintId,
    config.paintHex,
    config.colorHue,
    config.isMattePaint,
    config.wheelHex,
    config.wheelStyle,
    config.wheelFinishId,
    config.interiorId,
    config.interiorHex,
    config.windowTintPct,
    config.spoilerStyle,
    config.extraIds,
    view,
  ]);

  if (pngSrc) {
    return (
      <img
        src={pngSrc}
        alt={`${config.brand} ${config.modelName}`}
        className={`object-contain pointer-events-none select-none bg-transparent ${crop?.noRecolor ? 'rounded-lg' : ''} ${className}`}
      />
    );
  }

  return (
    <div
      className={`flex items-center justify-center text-[10px] font-semibold text-slate-400 pointer-events-none select-none ${className}`}
    >
      {config.brand} {config.modelName}
    </div>
  );
};

// ============================================================================
// MAIN INTERACTIVE CAR 2D VIEWER (White Studio Showroom + Dynamic Cockpit)
// ============================================================================
interface Car2DViewerProps {
  config: CarConfiguration;
  scenery: CarScenery;
  onChangeScenery?: (s: CarScenery) => void;
  plateNumber?: string;
  year?: number;
  compact?: boolean;
  onCapturePhoto?: (dataUrl: string, title: string) => void;
}

export const Car2DViewer: React.FC<Car2DViewerProps> = ({
  config,
  scenery,
  onChangeScenery,
  plateNumber = 'INDYWIDUALNY',
  year = 2026,
  compact = false,
  onCapturePhoto,
}) => {
  if (getMotoModelById(config.modelId) || config.photoUrl?.startsWith('/assets/moto/')) {
    return (
      <div className="w-full h-full min-h-[220px] rounded-xl overflow-hidden border border-slate-700 bg-white">
        <MotoVehicleVisual
          modelId={config.modelId}
          colorHex={config.paintHex}
          showAngles={!compact}
          className="w-full h-full min-h-[220px]"
        />
      </div>
    );
  }

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [cameraPreset, setCameraPreset] = useState<CameraPresetId>('front_34');
  const [activeSheetUrl, setActiveSheetUrl] = useState<string | null>(null);
  const [zoom, setZoom] = useState<number>(1);
  const [panOffset, setPanOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const dragStartRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [photoFlash, setPhotoFlash] = useState(false);

  const hasMultiViewSheet = hasDedicatedMultiViewSheet(config.modelId);
  const dedicatedSheets = MODEL_DEDICATED_SHEETS[config.modelId] ?? [];

  // Automatic Wikimedia Commons photo + localStorage cache + Gemini studio fallback
  const [resolvedPhoto, setResolvedPhoto] = useState<ResolvedCarPhotoEntry | null>(() => {
    if (hasDedicatedMultiViewSheet(config.modelId)) return null;
    const sync = getCachedPhotoForViewSync(config, 'front_34', scenery);
    return sync.entry;
  });
  const [photoLoadPhase, setPhotoLoadPhase] = useState<'idle' | 'wikimedia' | 'gemini'>('idle');
  const [forceGeminiStudio, setForceGeminiStudio] = useState(false);
  const [geminiNotice, setGeminiNotice] = useState<string | null>(null);

  const directPhotoUrl = config.photoUrl ?? '';
  const crop = getModelPhotoCrop(config.modelId, cameraPreset);
  const sheetUrl = directPhotoUrl || crop?.sheetUrl || '';
  const [loadedImg, setLoadedImg] = useState<HTMLImageElement | null>(() =>
    sheetUrl ? sheetImageCache.get(sheetUrl) ?? null : null
  );

  useEffect(() => {
    let active = true;
    if (!sheetUrl) {
      setLoadedImg(null);
      return;
    }
    const cached = sheetImageCache.get(sheetUrl);
    if (cached && cached.complete && cached.naturalWidth > 0) {
      setLoadedImg(cached);
      return;
    }
    loadCarSheetImage(sheetUrl).then((img) => {
      if (active) setLoadedImg(img);
    });
    return () => {
      active = false;
    };
  }, [sheetUrl]);

  useEffect(() => {
    setPanOffset({ x: 0, y: 0 });
    setZoom(1);
  }, [cameraPreset, config.modelId, activeSheetUrl]);

  useEffect(() => {
    setForceGeminiStudio(false);
    setGeminiNotice(null);
    setActiveSheetUrl(null);
  }, [config.modelId]);

  useEffect(() => {
    setForceGeminiStudio(false);
    setGeminiNotice(null);
  }, [
    cameraPreset,
    scenery,
    config.paintId,
    config.paintHex,
    config.colorHue,
    config.isMattePaint,
    config.wheelFinishId,
    config.wheelHex,
    config.wheelStyle,
    config.interiorId,
    config.blackPack,
  ]);

  // Background Wikimedia Commons prefetch for remaining 5 angles of the active model
  useEffect(() => {
    if (!config.brand || !config.modelName || hasMultiViewSheet) return;
    prefetchAllWikimediaViewsForModel(config, cameraPreset);
  }, [config.modelId, config.brand, config.modelName, hasMultiViewSheet]);

  // Resolve real photo for active model + view:
  // 1) Instant localStorage / memory check
  // 2) Wikimedia Commons public API ("[Marka] [Model] [widok]") -> save URL in localStorage
  // 3) Gemini API cohesive studio render fallback when view is unavailable
  useEffect(() => {
    let cancelled = false;
    let timerId: number | null = null;

    const resolveActiveView = async () => {
      setGeminiNotice(null);

      if (!forceGeminiStudio) {
        if (hasMultiViewSheet) {
          if (!cancelled) {
            setResolvedPhoto(null);
            setPhotoLoadPhase('idle');
          }
          return;
        }

        const { entry, knownWikimediaMiss } = getCachedPhotoForViewSync(
          config,
          cameraPreset,
          scenery
        );
        if (entry) {
          if (!cancelled) {
            setResolvedPhoto(entry);
            setPhotoLoadPhase('idle');
          }
          return;
        }

        if (!cancelled) {
          setResolvedPhoto(null);
        }

        if (!knownWikimediaMiss) {
          if (!cancelled) setPhotoLoadPhase('wikimedia');
          const wmHit = await fetchWikimediaPhotoForView(config, cameraPreset);
          if (cancelled) return;
          if (wmHit) {
            setResolvedPhoto(wmHit);
            setPhotoLoadPhase('idle');
            return;
          }
        }

        if (!cancelled) {
          setPhotoLoadPhase('idle');
        }
        return;
      }

      if (!cancelled) {
        setResolvedPhoto(null);
      }

      const runGemini = async () => {
        if (cancelled) return;
        setPhotoLoadPhase('gemini');
        const geminiRes = await generateGeminiStudioFallback(
          config,
          cameraPreset,
          scenery,
          year,
          plateNumber,
          true
        );
        if (cancelled) return;
        if (geminiRes.entry) {
          setResolvedPhoto(geminiRes.entry);
        } else if (geminiRes.error) {
          setGeminiNotice(geminiRes.error);
        }
        setPhotoLoadPhase('idle');
      };

      const debounceMs = typeof config.colorHue === 'number' ? 350 : 0;
      if (debounceMs > 0) {
        timerId = window.setTimeout(runGemini, debounceMs);
      } else {
        await runGemini();
      }
    };

    resolveActiveView();

    return () => {
      cancelled = true;
      if (timerId !== null) window.clearTimeout(timerId);
    };
  }, [
    config.modelId,
    config.brand,
    config.modelName,
    config.paintId,
    config.paintHex,
    config.colorHue,
    config.isMattePaint,
    config.wheelFinishId,
    config.wheelHex,
    config.wheelStyle,
    config.interiorId,
    config.blackPack,
    cameraPreset,
    scenery,
    year,
    plateNumber,
    forceGeminiStudio,
    hasMultiViewSheet,
  ]);

  const handleResolvedImageError = () => {
    if (resolvedPhoto?.source === 'wikimedia') {
      invalidateBrokenWikimediaPhoto(config, cameraPreset);
    }
    setResolvedPhoto(null);
    setPhotoLoadPhase('idle');
  };

  const names = resolveCarDescriptiveNames(config);
  const isWhiteStudio =
    Boolean(activeSheetUrl) ||
    ((scenery === 'showroom' || Boolean(resolvedPhoto)) && cameraPreset !== 'interior');
  const showFallbackCanvas = !resolvedPhoto && !activeSheetUrl;

  useEffect(() => {
    if (!showFallbackCanvas) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const W = 960;
    const H = 560;
    if (canvas.width !== W || canvas.height !== H) {
      canvas.width = W;
      canvas.height = H;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, W, H);

    // If this model lacks a dedicated photo crop for interior/multi-angle views, use the procedural studio renderers
    if (!crop && cameraPreset === 'interior') {
      draw2DInteriorCockpit(ctx, W, H, config);
      return;
    }

    if (
      !crop &&
      (cameraPreset === 'front' ||
        cameraPreset === 'side' ||
        cameraPreset === 'rear_34' ||
        cameraPreset === 'rear')
    ) {
      drawSceneryBackdrop(ctx, W, H, scenery);
      ctx.save();
      ctx.translate(W * 0.5 + panOffset.x, H * 0.5 + panOffset.y);
      ctx.scale(zoom, zoom);
      ctx.translate(-W * 0.5, -H * 0.5);
      drawMultiAngleStudioCar(
        ctx,
        W,
        H,
        cameraPreset as StudioExteriorAngle,
        config,
        resolveEffectivePaintHex(config),
        plateNumber
      );
      ctx.restore();
      return;
    }

    if (cameraPreset === 'interior' && crop?.noRecolor) {
      ctx.fillStyle = '#090d14';
      ctx.fillRect(0, 0, W, H);
    } else {
      drawSceneryBackdrop(ctx, W, H, scenery);
    }

    const { canvas: carCanvas, spec: carSpec } = renderCustomizedCarToCanvas(loadedImg, config, {
      view: cameraPreset,
      transparentBg: true,
    });

    ctx.save();
    const fitW = cameraPreset === 'interior' && crop?.noRecolor ? W * 0.96 : W * 0.86;
    const fitH = cameraPreset === 'interior' && crop?.noRecolor ? H * 0.92 : H * 0.78;
    const baseScale = Math.min(fitW / carSpec.sw, fitH / carSpec.sh);
    const effectiveScale = baseScale * zoom;
    const focusX = carSpec.sw * 0.5;
    const focusY = carSpec.sh * 0.5;

    ctx.translate(W * 0.5 + panOffset.x, H * 0.52 + panOffset.y);
    ctx.scale(effectiveScale, effectiveScale);
    ctx.translate(-focusX, -focusY);
    ctx.drawImage(carCanvas, 0, 0);
    ctx.restore();
  }, [
    showFallbackCanvas,
    directPhotoUrl,
    loadedImg,
    crop,
    config,
    scenery,
    cameraPreset,
    zoom,
    panOffset,
    plateNumber,
  ]);

  const handleCapture = () => {
    if (!onCapturePhoto) return;
    const title = `${config.brand} ${config.modelName}`;
    if (activeSheetUrl) {
      setPhotoFlash(true);
      onCapturePhoto(activeSheetUrl, title);
      setTimeout(() => setPhotoFlash(false), 450);
      return;
    }
    if (resolvedPhoto?.url) {
      setPhotoFlash(true);
      onCapturePhoto(resolvedPhoto.url, title);
      setTimeout(() => setPhotoFlash(false), 450);
      return;
    }
    if (!canvasRef.current) return;
    try {
      const dataUrl = canvasRef.current.toDataURL('image/jpeg', 0.92);
      setPhotoFlash(true);
      onCapturePhoto(dataUrl, title);
      setTimeout(() => setPhotoFlash(false), 450);
    } catch {
      // ignore canvas capture failure
    }
  };

  const brandAsset = getBrandAsset(config.brand);

  return (
    <div
      className={
        isFullscreen
          ? `fixed inset-0 z-[120] ${isWhiteStudio ? 'bg-slate-100' : 'bg-slate-950'} flex flex-col justify-between select-none`
          : `relative w-full overflow-hidden rounded-2xl border ${
              isWhiteStudio
                ? 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900'
                : 'border-slate-800/80 bg-slate-950'
            } select-none ${compact ? 'h-64' : 'h-[360px] sm:h-[440px]'}`
      }
    >
      {/* Interactive Stage: Dedicated Sheet / Real Wikimedia Photo / Gemini Studio Fallback / Local Preview */}
      <div
        className={`relative w-full h-full flex items-center justify-center overflow-hidden cursor-grab active:cursor-grabbing ${
          resolvedPhoto || activeSheetUrl ? 'bg-white' : ''
        }`}
        onMouseDown={(e) => {
          setIsDragging(true);
          dragStartRef.current = { x: e.clientX - panOffset.x, y: e.clientY - panOffset.y };
        }}
        onMouseMove={(e) => {
          if (!isDragging) return;
          setPanOffset({
            x: Math.max(-220, Math.min(220, e.clientX - dragStartRef.current.x)),
            y: Math.max(-130, Math.min(130, e.clientY - dragStartRef.current.y)),
          });
        }}
        onMouseUp={() => setIsDragging(false)}
        onMouseLeave={() => setIsDragging(false)}
      >
        {activeSheetUrl ? (
          <div
            className="w-full h-full flex items-center justify-center"
            style={{
              transform: `translate(${panOffset.x}px, ${panOffset.y}px) scale(${zoom})`,
              transformOrigin: 'center center',
            }}
          >
            <img
              src={activeSheetUrl}
              alt={`${config.brand} ${config.modelName} (Arkusz studyjny)`}
              className="w-full h-full object-contain bg-white pointer-events-none select-none"
            />
          </div>
        ) : resolvedPhoto ? (
          <div
            className="w-full h-full flex items-center justify-center"
            style={{
              transform: `translate(${panOffset.x}px, ${panOffset.y}px) scale(${zoom})`,
              transformOrigin: 'center center',
            }}
          >
            <img
              src={resolvedPhoto.url}
              alt={`${config.brand} ${config.modelName} (${cameraPreset})`}
              onError={handleResolvedImageError}
              className="w-full h-full object-contain bg-white pointer-events-none select-none"
            />
          </div>
        ) : (
          <canvas ref={canvasRef} className="w-full h-full object-contain" />
        )}
      </div>

      {/* Subtle Loading Indicator during Wikimedia Search or Gemini Studio Fallback */}
      {photoLoadPhase !== 'idle' && (
        <div className="pointer-events-none absolute bottom-16 right-3 z-20 inline-flex items-center gap-1.5 rounded-xl bg-slate-950/80 text-white px-2.5 py-1.5 text-[11px] font-medium shadow-md backdrop-blur-xs">
          <Loader2 className="w-3.5 h-3.5 animate-spin text-sky-400" />
          <span>
            {photoLoadPhase === 'wikimedia'
              ? 'Pobieranie zdjęcia modelu...'
              : 'Generowanie renderu studyjnego...'}
          </span>
        </div>
      )}

      {/* Non-blocking Quota Notice if user explicitly requested 3D Gemini Render on Free Tier */}
      {geminiNotice && photoLoadPhase === 'idle' && (
        <div className="pointer-events-auto absolute bottom-16 right-3 left-3 sm:left-auto sm:max-w-sm z-20 flex items-center justify-between gap-2 rounded-xl bg-amber-950/90 border border-amber-500/40 text-amber-100 px-3 py-1.5 text-[11px] shadow-md backdrop-blur-xs">
          <span>{geminiNotice}</span>
          <button
            type="button"
            onClick={() => {
              setGeminiNotice(null);
              setForceGeminiStudio(false);
            }}
            className="shrink-0 rounded px-1.5 py-0.5 bg-amber-500/20 hover:bg-amber-500/35 text-[10px] font-semibold cursor-pointer"
          >
            OK
          </button>
        </div>
      )}

      {photoFlash && (
        <div className="pointer-events-none absolute inset-0 z-30 bg-white/80 animate-pulse" />
      )}

      {/* Top Minimal Overlay Bar */}
      <div className="absolute top-3 left-3 right-3 z-20 flex flex-wrap items-start justify-between gap-2 pointer-events-none">
        <div
          className={`pointer-events-auto rounded-xl px-3 py-2 border shadow-sm flex items-center gap-2.5 ${
            isWhiteStudio
              ? 'bg-white/95 border-slate-200 text-slate-900'
              : 'bg-slate-950/90 border-slate-800 text-white'
          }`}
        >
          {brandAsset.logoUrl && (
            <div className="w-8 h-8 rounded-lg bg-white border border-slate-200 flex items-center justify-center p-1 shrink-0 overflow-hidden">
              <img
                src={brandAsset.logoUrl}
                alt={config.brand}
                className="w-full h-full object-contain"
              />
            </div>
          )}
          <div className="min-w-0">
            <div className="text-xs sm:text-sm font-bold leading-tight truncate">
              {config.brand} {config.modelName}
            </div>
            <div
              className={`text-[11px] truncate ${
                isWhiteStudio ? 'text-slate-600' : 'text-slate-300'
              }`}
            >
              {year} · {config.hp} KM{config.chipTuningStage ? ` (Stage ${config.chipTuningStage})` : ''} · {config.drive} · {names.paintName}
              {config.windowTintPct ? ` · Szyby ${config.windowTintPct}%` : ''}
              {config.spoilerStyle && config.spoilerStyle !== 'none' ? ` · Spoiler` : ''}
            </div>
          </div>
        </div>

        {/* Right Quick Controls */}
        <div
          className={`pointer-events-auto flex flex-wrap items-center gap-1 rounded-xl p-1 border shadow-sm ${
            isWhiteStudio
              ? 'bg-white/95 border-slate-200 text-slate-700'
              : 'bg-slate-950/90 border-slate-800 text-slate-200'
          }`}
        >
          {onChangeScenery &&
            (['showroom', 'garage', 'driveway', 'parking', 'street'] as CarScenery[]).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => onChangeScenery(s)}
                className={`px-2 py-1 rounded-lg text-[11px] font-semibold transition-all cursor-pointer ${
                  scenery === s
                    ? 'bg-slate-900 text-white dark:bg-amber-500 dark:text-slate-950'
                    : isWhiteStudio
                    ? 'text-slate-600 hover:bg-slate-100'
                    : 'text-slate-300 hover:bg-slate-800'
                }`}
              >
                {SCENERY_LABELS[s]}
              </button>
            ))}

          <button
            type="button"
            onClick={() => {
              setGeminiNotice(null);
              resetGeminiQuotaCooldown();
              setForceGeminiStudio((prev) => !prev);
            }}
            title={
              forceGeminiStudio
                ? 'Wróć do prawdziwego zdjęcia'
                : 'Wygeneruj spójny render studyjny auta w wybranej konfiguracji'
            }
            className={`px-2 py-1 rounded-lg flex items-center gap-1 text-[11px] font-semibold cursor-pointer transition-colors ${
              forceGeminiStudio
                ? 'bg-indigo-600 text-white'
                : isWhiteStudio
                ? 'text-slate-700 hover:bg-slate-100'
                : 'text-slate-200 hover:bg-slate-800'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">
              {forceGeminiStudio ? 'Prawdziwe fot.' : 'Render 3D Studio'}
            </span>
          </button>

          {onCapturePhoto && (
            <button
              type="button"
              onClick={handleCapture}
              title="Zrób zdjęcie do galerii w smartfonie"
              className="px-2 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white flex items-center gap-1 text-[11px] font-semibold cursor-pointer"
            >
              <Camera className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Zdjęcie</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setIsFullscreen((f) => !f)}
            title={isFullscreen ? 'Zamknij pełny ekran' : 'Pełny ekran'}
            className={`p-1.5 rounded-lg cursor-pointer ${
              isWhiteStudio ? 'hover:bg-slate-100 text-slate-700' : 'hover:bg-slate-800 text-slate-200'
            }`}
          >
            {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* Bottom Bar: Exterior / Interior Switcher, Dedicated Sheets, Zoom & Plate */}
      {!compact && (
        <div className="absolute bottom-3 left-3 right-3 z-20 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
          <div
            className={`pointer-events-auto flex flex-wrap items-center gap-0.5 rounded-xl p-1 border shadow-sm ${
              isWhiteStudio
                ? 'bg-white/95 border-slate-200'
                : 'bg-slate-950/90 border-slate-800'
            }`}
          >
            <button
              type="button"
              onClick={() => {
                setActiveSheetUrl(null);
                const idx = CAMERA_ANGLE_ORDER.findIndex((a) => a.id === cameraPreset);
                const prev = CAMERA_ANGLE_ORDER[(idx - 1 + CAMERA_ANGLE_ORDER.length) % CAMERA_ANGLE_ORDER.length];
                setCameraPreset(prev.id);
              }}
              title="Poprzednie ujęcie"
              className={`p-1.5 rounded-lg cursor-pointer ${
                isWhiteStudio ? 'text-slate-600 hover:bg-slate-100' : 'text-slate-300 hover:bg-slate-800'
              }`}
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            {CAMERA_ANGLE_ORDER.map((angle) => {
              const active = !activeSheetUrl && cameraPreset === angle.id;
              return (
                <button
                  key={angle.id}
                  type="button"
                  onClick={() => {
                    setActiveSheetUrl(null);
                    setCameraPreset(angle.id);
                  }}
                  className={`px-2 sm:px-2.5 py-1.5 rounded-lg text-[11px] font-semibold flex items-center gap-1 transition-all cursor-pointer ${
                    active
                      ? 'bg-slate-900 text-white shadow-sm'
                      : isWhiteStudio
                      ? 'text-slate-600 hover:bg-slate-100'
                      : 'text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  {angle.id === 'front_34' && <Car className="w-3 h-3 hidden sm:inline" />}
                  {angle.id === 'interior' && <Sliders className="w-3 h-3 hidden sm:inline" />}
                  {angle.label}
                </button>
              );
            })}
            {dedicatedSheets.map((sheet, idx) => {
              const isSheetActive = activeSheetUrl === sheet.url;
              return (
                <button
                  key={sheet.url}
                  type="button"
                  onClick={() => setActiveSheetUrl(isSheetActive ? null : sheet.url)}
                  title={sheet.label}
                  className={`px-2 py-1.5 rounded-lg text-[11px] font-semibold transition-all cursor-pointer ${
                    isSheetActive
                      ? 'bg-amber-500 text-slate-950 shadow-sm'
                      : isWhiteStudio
                      ? 'text-amber-700 hover:bg-amber-50'
                      : 'text-amber-300 hover:bg-slate-800'
                  }`}
                >
                  Arkusz {idx + 1}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => {
                setActiveSheetUrl(null);
                const idx = CAMERA_ANGLE_ORDER.findIndex((a) => a.id === cameraPreset);
                const next = CAMERA_ANGLE_ORDER[(idx + 1) % CAMERA_ANGLE_ORDER.length];
                setCameraPreset(next.id);
              }}
              title="Następne ujęcie"
              className={`p-1.5 rounded-lg cursor-pointer ${
                isWhiteStudio ? 'text-slate-600 hover:bg-slate-100' : 'text-slate-300 hover:bg-slate-800'
              }`}
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="pointer-events-auto flex items-center gap-2">
            {resolvedPhoto && !activeSheetUrl && (
              <span className="hidden md:inline-flex items-center rounded-lg bg-slate-900/75 text-white px-2 py-1 text-[10px] font-medium backdrop-blur-xs">
                {resolvedPhoto.source === 'wikimedia' ? 'Wikimedia Commons' : 'Studio Gemini'}
              </span>
            )}

            {(cameraPreset !== 'interior' || Boolean(crop) || Boolean(activeSheetUrl)) && (
              <div
                className={`flex items-center gap-1 rounded-xl p-1 border shadow-sm ${
                  isWhiteStudio
                    ? 'bg-white/95 border-slate-200 text-slate-700'
                    : 'bg-slate-950/90 border-slate-800 text-slate-200'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.max(0.85, Number((z - 0.15).toFixed(2))))}
                  className={`p-1 rounded-lg cursor-pointer ${
                    isWhiteStudio ? 'hover:bg-slate-100' : 'hover:bg-slate-800'
                  }`}
                  title="Oddal"
                >
                  <ZoomOut className="w-3.5 h-3.5" />
                </button>
                <span className="text-[11px] font-mono tabular-nums px-1">
                  {Math.round(zoom * 100)}%
                </span>
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.min(2.0, Number((z + 0.15).toFixed(2))))}
                  className={`p-1 rounded-lg cursor-pointer ${
                    isWhiteStudio ? 'hover:bg-slate-100' : 'hover:bg-slate-800'
                  }`}
                  title="Przybliż"
                >
                  <ZoomIn className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {plateNumber && plateNumber !== 'INDYWIDUALNY' && (
              <div className="hidden sm:flex items-center bg-white text-slate-950 rounded-md border border-slate-400 overflow-hidden shadow-sm font-mono font-bold text-xs tracking-wider">
                <span className="bg-blue-700 text-white px-1.5 py-0.5 text-[9px] font-bold">PL</span>
                <span className="px-2 py-0.5">{plateNumber}</span>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
