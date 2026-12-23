/**
 * Polish Realistic 2D Road & Sidewalk Texture Engine
 *
 * Uses the authentic top-down textures extracted into /public/assets/roads/
 * exclusively for roads, squares (rynek), and sidewalks inside POLAND.
 * Foreign road networks (Germany / Slovakia) remain untouched.
 */

export type PolishSurfaceKind =
  | 'highway_asphalt'
  | 'expressway_asphalt'
  | 'national_asphalt'
  | 'urban_asphalt'
  | 'worn_asphalt'
  | 'concrete_slabs'
  | 'cobble_granite'
  | 'gravel'
  | 'sidewalk_paving';

interface LoadedTexEntry {
  img: HTMLImageElement;
  loaded: boolean;
  seamlessCanvas: HTMLCanvasElement | null;
  pattern: CanvasPattern | null;
  patternCtxRef: WeakSet<CanvasRenderingContext2D>;
}

const TEXTURE_URLS: Record<string, string> = {
  asphalt_clean: '/assets/roads/tex_asphalt_grain.png',
  asphalt_worn: '/assets/roads/tex_asphalt_worn_grain.png',
  concrete_slabs: '/assets/roads/tex_concrete_slabs_pure.png',
  cobble_granite: '/assets/roads/road_cobble_granite.png',
  gravel: '/assets/roads/tex_gravel_grain.png',
  dirt_track: '/assets/roads/road_dirt_track.png',
  sidewalk_strip: '/assets/roads/sidewalk_strip.png',
  sidewalk_paving: '/assets/roads/sidewalk_paving_grain.png',
  sidewalk_tactile: '/assets/roads/sidewalk_tactile_strip.png',
  manhole: '/assets/roads/prop_manhole.png',
  drain: '/assets/roads/prop_drain.png',
};

const MIRROR_SEAMLESS_KEYS = new Set([
  'asphalt_clean',
  'asphalt_worn',
  'cobble_granite',
  'gravel',
]);

const FALLBACK_COLORS: Record<PolishSurfaceKind, string> = {
  highway_asphalt: '#222831',
  expressway_asphalt: '#262d37',
  national_asphalt: '#2c333d',
  urban_asphalt: '#343b45',
  worn_asphalt: '#3b3e42',
  concrete_slabs: '#8a8d8e',
  cobble_granite: '#646564',
  gravel: '#9c9282',
  sidewalk_paving: '#9ca3a8',
};

const cache: Record<string, LoadedTexEntry> = {};
let initStarted = false;

/**
 * Builds a 2x2 mirror-tiled canvas from an image so CanvasPattern repetition
 * produces zero hard seam lines across arbitrarily wide/long roads.
 */
function buildSeamlessCanvas(img: HTMLImageElement, targetW: number, targetH: number): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = targetW * 2;
  c.height = targetH * 2;
  const cx = c.getContext('2d');
  if (!cx) return null;

  // Top-left (normal)
  cx.drawImage(img, 0, 0, targetW, targetH);

  // Top-right (mirror X)
  cx.save();
  cx.translate(targetW * 2, 0);
  cx.scale(-1, 1);
  cx.drawImage(img, 0, 0, targetW, targetH);
  cx.restore();

  // Bottom-left (mirror Y)
  cx.save();
  cx.translate(0, targetH * 2);
  cx.scale(1, -1);
  cx.drawImage(img, 0, 0, targetW, targetH);
  cx.restore();

  // Bottom-right (mirror X & Y)
  cx.save();
  cx.translate(targetW * 2, targetH * 2);
  cx.scale(-1, -1);
  cx.drawImage(img, 0, 0, targetW, targetH);
  cx.restore();

  return c;
}

export function ensurePolishRoadTexturesLoaded(): void {
  if (initStarted || typeof Image === 'undefined') return;
  initStarted = true;

  for (const [key, url] of Object.entries(TEXTURE_URLS)) {
    const img = new Image();
    img.decoding = 'async';
    const entry: LoadedTexEntry = {
      img,
      loaded: false,
      seamlessCanvas: null,
      pattern: null,
      patternCtxRef: new WeakSet(),
    };
    cache[key] = entry;
    img.onload = () => {
      entry.loaded = true;
      if (MIRROR_SEAMLESS_KEYS.has(key)) {
        // Scale down slightly for natural real-world grain size at top-down zoom
        const baseW = key === 'cobble_granite' ? 128 : key === 'gravel' ? 112 : 96;
        const ratio = img.naturalHeight / Math.max(1, img.naturalWidth);
        const baseH = Math.max(32, Math.round(baseW * ratio));
        entry.seamlessCanvas = buildSeamlessCanvas(img, baseW, baseH);
      } else if (key === 'concrete_slabs') {
        const c = document.createElement('canvas');
        c.width = 128;
        c.height = 128;
        const cx = c.getContext('2d');
        if (cx) {
          cx.drawImage(img, 0, 0, 128, 128);
          entry.seamlessCanvas = c;
        }
      } else if (key === 'sidewalk_paving') {
        const c = document.createElement('canvas');
        c.width = 256;
        c.height = 48;
        const cx = c.getContext('2d');
        if (cx) {
          cx.drawImage(img, 0, 0, 256, 48);
          entry.seamlessCanvas = c;
        }
      }
      entry.pattern = null;
    };
    img.src = url;
  }
}

function getEntry(key: string): LoadedTexEntry | null {
  ensurePolishRoadTexturesLoaded();
  const e = cache[key];
  if (!e || !e.loaded) return null;
  return e;
}

function getPattern(ctx: CanvasRenderingContext2D, key: string): CanvasPattern | null {
  const entry = getEntry(key);
  if (!entry) return null;
  if (!entry.pattern || !entry.patternCtxRef.has(ctx)) {
    const source = entry.seamlessCanvas ?? entry.img;
    entry.pattern = ctx.createPattern(source, 'repeat');
    if (entry.pattern) entry.patternCtxRef.add(ctx);
  }
  return entry.pattern;
}

function surfaceToTextureKey(surface: PolishSurfaceKind): string {
  switch (surface) {
    case 'highway_asphalt':
    case 'expressway_asphalt':
    case 'national_asphalt':
    case 'urban_asphalt':
      return 'asphalt_clean';
    case 'worn_asphalt':
      return 'asphalt_worn';
    case 'concrete_slabs':
      return 'concrete_slabs';
    case 'cobble_granite':
      return 'cobble_granite';
    case 'gravel':
      return 'gravel';
    case 'sidewalk_paving':
      return 'sidewalk_paving';
  }
}

/**
 * Fills a rectangular road/plaza area with the corresponding realistic Polish
 * surface texture (seamless CanvasPattern) plus a subtle tone tint matching
 * the road category so A-motorways, S-expressways, DK/DW, city streets, and
 * side streets are immediately distinguishable at a glance.
 */
export function fillPolishSurface(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  surface: PolishSurfaceKind,
  visMinX?: number,
  visMaxX?: number,
  visMinY?: number,
  visMaxY?: number
): void {
  if (w <= 0 || h <= 0) return;
  // Viewport culling for massive 68 km corridors
  let dx = x;
  let dy = y;
  let dw = w;
  let dh = h;
  if (visMinX !== undefined && visMaxX !== undefined && visMinY !== undefined && visMaxY !== undefined) {
    const x1 = Math.max(x, visMinX - 80);
    const y1 = Math.max(y, visMinY - 80);
    const x2 = Math.min(x + w, visMaxX + 80);
    const y2 = Math.min(y + h, visMaxY + 80);
    if (x2 <= x1 || y2 <= y1) return;
    dx = x1;
    dy = y1;
    dw = x2 - x1;
    dh = y2 - y1;
  }

  const key = surfaceToTextureKey(surface);
  const pat = getPattern(ctx, key);

  if (pat) {
    ctx.fillStyle = pat;
    ctx.fillRect(dx, dy, dw, dh);
    // Subtle road-class darkness/tone differentiation so road hierarchy reads cleanly
    if (surface === 'highway_asphalt') {
      ctx.fillStyle = 'rgba(12, 18, 28, 0.34)';
      ctx.fillRect(dx, dy, dw, dh);
    } else if (surface === 'expressway_asphalt') {
      ctx.fillStyle = 'rgba(18, 26, 38, 0.24)';
      ctx.fillRect(dx, dy, dw, dh);
    } else if (surface === 'national_asphalt') {
      ctx.fillStyle = 'rgba(22, 28, 36, 0.16)';
      ctx.fillRect(dx, dy, dw, dh);
    } else if (surface === 'urban_asphalt') {
      ctx.fillStyle = 'rgba(30, 36, 44, 0.10)';
      ctx.fillRect(dx, dy, dw, dh);
    } else if (surface === 'cobble_granite') {
      ctx.fillStyle = 'rgba(56, 52, 46, 0.08)';
      ctx.fillRect(dx, dy, dw, dh);
    }
  } else {
    ctx.fillStyle = FALLBACK_COLORS[surface];
    ctx.fillRect(dx, dy, dw, dh);
  }
}

/**
 * Draws realistic Polish urban sidewalk with concrete paving slabs, raised curb,
 * and grass verge using the user's attached sidewalk strip texture.
 * curbSide='bottom' -> grass on top, curb touches bottom edge (north sidewalk).
 * curbSide='top' -> curb touches top edge, grass on bottom (south sidewalk).
 */
export function drawPolishSidewalkHorizontal(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  curbSide: 'top' | 'bottom',
  visMinX: number,
  visMaxX: number,
  visMinY: number,
  visMaxY: number,
  withGrassEdge = true
): void {
  if (w <= 0 || h <= 0) return;
  if (y + h < visMinY - 40 || y > visMaxY + 40 || x + w < visMinX - 80 || x > visMaxX + 80) {
    return;
  }

  const startX = Math.max(x, Math.floor(visMinX / 256) * 256 - 256);
  const endX = Math.min(x + w, visMaxX + 256);
  const stripEntry = getEntry(withGrassEdge ? 'sidewalk_strip' : 'sidewalk_paving');

  if (stripEntry) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(Math.max(x, visMinX - 40), y, Math.min(x + w, visMaxX + 40) - Math.max(x, visMinX - 40), h);
    ctx.clip();

    const tileW = withGrassEdge ? Math.max(180, Math.round(h * 3.8)) : 220;
    const firstTile = x + Math.floor(Math.max(0, startX - x) / tileW) * tileW;

    if (withGrassEdge) {
      if (curbSide === 'top') {
        ctx.translate(0, y + h);
        ctx.scale(1, -1);
        for (let tx = firstTile; tx < endX; tx += tileW) {
          ctx.drawImage(stripEntry.img, tx, 0, tileW, h);
        }
      } else {
        for (let tx = firstTile; tx < endX; tx += tileW) {
          ctx.drawImage(stripEntry.img, tx, y, tileW, h);
        }
      }
    } else {
      for (let tx = firstTile; tx < endX; tx += tileW) {
        ctx.drawImage(stripEntry.img, tx, y, tileW, h);
      }
    }
    ctx.restore();

    // Subtle crisp curb shadow line touching asphalt
    ctx.fillStyle = 'rgba(15, 23, 42, 0.35)';
    if (curbSide === 'bottom') {
      ctx.fillRect(Math.max(x, visMinX - 40), y + h - 2, Math.min(x + w, visMaxX + 40) - Math.max(x, visMinX - 40), 2);
    } else {
      ctx.fillRect(Math.max(x, visMinX - 40), y, Math.min(x + w, visMaxX + 40) - Math.max(x, visMinX - 40), 2);
    }
  } else {
    fillPolishSurface(ctx, x, y, w, h, 'sidewalk_paving', visMinX, visMaxX, visMinY, visMaxY);
    ctx.fillStyle = '#9aa8b6';
    ctx.fillRect(x, curbSide === 'bottom' ? y + h - 5 : y, w, 5);
  }
}

/**
 * Draws realistic Polish vertical sidewalk (along N-S city cross streets).
 * Rotates the user's sidewalk paving texture so curb always faces the road.
 */
export function drawPolishSidewalkVertical(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  curbSide: 'left' | 'right',
  visMinX: number,
  visMaxX: number,
  visMinY: number,
  visMaxY: number
): void {
  if (w <= 0 || h <= 0) return;
  if (x + w < visMinX - 40 || x > visMaxX + 40 || y + h < visMinY - 80 || y > visMaxY + 80) {
    return;
  }

  const clipY1 = Math.max(y, visMinY - 40);
  const clipY2 = Math.min(y + h, visMaxY + 40);
  const stripEntry = getEntry('sidewalk_strip');

  if (stripEntry) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, clipY1, w, clipY2 - clipY1);
    ctx.clip();

    const tileLen = Math.max(120, Math.round(w * 4.2));
    const firstTile = y + Math.floor(Math.max(0, clipY1 - y) / tileLen) * tileLen;

    for (let ty = firstTile; ty < clipY2; ty += tileLen) {
      ctx.save();
      ctx.translate(x + w / 2, ty + tileLen / 2);
      // In sidewalk_strip.png, grass is top (-y) and curb is bottom (+y).
      // Rotating +90° puts bottom (+y) on LEFT (-x); rotating -90° puts bottom (+y) on RIGHT (+x).
      ctx.rotate(curbSide === 'left' ? Math.PI / 2 : -Math.PI / 2);
      ctx.drawImage(stripEntry.img, -tileLen / 2, -w / 2, tileLen, w);
      ctx.restore();
    }
    ctx.restore();

    ctx.fillStyle = 'rgba(15, 23, 42, 0.32)';
    ctx.fillRect(curbSide === 'left' ? x : x + w - 2, clipY1, 2, clipY2 - clipY1);
  } else {
    fillPolishSurface(ctx, x, y, w, h, 'sidewalk_paving', visMinX, visMaxX, visMinY, visMaxY);
    ctx.fillStyle = '#9aa8b6';
    ctx.fillRect(curbSide === 'left' ? x : x + w - 4, clipY1, 4, clipY2 - clipY1);
  }
}

/**
 * Draws realistic dirt farm track (droga polna / gruntowa) with tire ruts
 * and central grass strip aligned along the driving direction.
 */
export function drawPolishDirtRoad(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  horizontal: boolean
): void {
  const dirt = getEntry('dirt_track');
  if (!dirt) {
    ctx.fillStyle = '#8b6843';
    ctx.fillRect(x, y, w, h);
    return;
  }

  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();

  if (horizontal) {
    const segLen = Math.max(120, Math.round(h * 1.15));
    for (let tx = x; tx < x + w; tx += segLen) {
      ctx.save();
      ctx.translate(tx + segLen / 2, y + h / 2);
      ctx.rotate(Math.PI / 2);
      ctx.drawImage(dirt.img, -h / 2, -segLen / 2, h, segLen);
      ctx.restore();
    }
  } else {
    const segLen = Math.max(120, Math.round(w * 0.9));
    for (let ty = y; ty < y + h; ty += segLen) {
      ctx.drawImage(dirt.img, x, ty, w, segLen);
    }
  }
  ctx.restore();
}

/**
 * Adds subtle real-world Polish road wear: wheel tire tracks, occasional tar
 * repair patches, and hairline cracks (strictly viewport-culled for 60 FPS).
 */
export function drawPolishRoadWearOverlay(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  horizontal: boolean,
  intensity: 'light' | 'medium' | 'heavy',
  visMinX: number,
  visMaxX: number,
  visMinY: number,
  visMaxY: number
): void {
  const x1 = Math.max(x, visMinX - 80);
  const y1 = Math.max(y, visMinY - 80);
  const x2 = Math.min(x + w, visMaxX + 80);
  const y2 = Math.min(y + h, visMaxY + 80);
  if (x2 <= x1 || y2 <= y1) return;

  ctx.save();

  // Tire-track polishing along active lanes
  const rutAlpha = intensity === 'light' ? 0.08 : intensity === 'medium' ? 0.13 : 0.18;
  ctx.fillStyle = `rgba(10, 14, 22, ${rutAlpha})`;
  if (horizontal) {
    const laneTop = y + h * 0.25;
    const laneBot = y + h * 0.75;
    ctx.fillRect(x1, laneTop - 9, x2 - x1, 6);
    ctx.fillRect(x1, laneTop + 5, x2 - x1, 6);
    ctx.fillRect(x1, laneBot - 9, x2 - x1, 6);
    ctx.fillRect(x1, laneBot + 5, x2 - x1, 6);
  } else {
    const laneL = x + w * 0.25;
    const laneR = x + w * 0.75;
    ctx.fillRect(laneL - 9, y1, 6, y2 - y1);
    ctx.fillRect(laneL + 5, y1, 6, y2 - y1);
    ctx.fillRect(laneR - 9, y1, 6, y2 - y1);
    ctx.fillRect(laneR + 5, y1, 6, y2 - y1);
  }

  // Deterministic tar repair patches & cracks on worn/urban/regional roads
  if (intensity === 'medium' || intensity === 'heavy') {
    const spacing = intensity === 'heavy' ? 280 : 520;
    if (horizontal) {
      const first = x + Math.floor(Math.max(0, x1 - x) / spacing) * spacing;
      for (let px = first; px < x2; px += spacing) {
        const hash = Math.abs(Math.sin(px * 0.0173 + y * 0.0291) * 10000) % 1;
        if (hash < (intensity === 'heavy' ? 0.62 : 0.34)) {
          const pw = 24 + Math.round(hash * 38);
          const ph = 12 + Math.round(((hash * 7) % 1) * 16);
          const py = y + 12 + Math.round(((hash * 13) % 1) * Math.max(8, h - ph - 24));
          ctx.fillStyle = 'rgba(20, 24, 31, 0.38)';
          ctx.fillRect(px, py, pw, ph);
          ctx.strokeStyle = 'rgba(15, 20, 28, 0.55)';
          ctx.lineWidth = 1;
          ctx.strokeRect(px, py, pw, ph);
        }
        if (intensity === 'heavy' && hash > 0.35 && hash < 0.85) {
          ctx.strokeStyle = 'rgba(15, 19, 25, 0.52)';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          const cy = y + 16 + ((hash * 19) % 1) * Math.max(10, h - 32);
          ctx.moveTo(px + 60, cy);
          ctx.lineTo(px + 82, cy + 7);
          ctx.lineTo(px + 96, cy - 3);
          ctx.stroke();
        }
      }
    } else {
      const first = y + Math.floor(Math.max(0, y1 - y) / spacing) * spacing;
      for (let py = first; py < y2; py += spacing) {
        const hash = Math.abs(Math.sin(py * 0.0173 + x * 0.0291) * 10000) % 1;
        if (hash < (intensity === 'heavy' ? 0.62 : 0.34)) {
          const ph = 24 + Math.round(hash * 38);
          const pw = 12 + Math.round(((hash * 7) % 1) * 16);
          const px = x + 12 + Math.round(((hash * 13) % 1) * Math.max(8, w - pw - 24));
          ctx.fillStyle = 'rgba(20, 24, 31, 0.38)';
          ctx.fillRect(px, py, pw, ph);
          ctx.strokeStyle = 'rgba(15, 20, 28, 0.55)';
          ctx.lineWidth = 1;
          ctx.strokeRect(px, py, pw, ph);
        }
      }
    }
  }

  ctx.restore();
}

/**
 * Draws steel W-beam roadside guardrail (bariera energochłonna) along highways,
 * expressways, and Polish national roads.
 */
export function drawPolishGuardrail(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  horizontal: boolean
): void {
  if (horizontal) {
    const len = x2 - x1;
    if (len < 20) return;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.45)';
    ctx.fillRect(x1, y1 + 2, len, 4);
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(x1, y1 - 1.5, len, 3);
    ctx.fillStyle = '#64748b';
    ctx.fillRect(x1, y1 + 0.5, len, 1.5);
    ctx.fillStyle = '#475569';
    for (let px = x1 + 12; px < x2 - 8; px += 44) {
      ctx.fillRect(px - 1.5, y1 - 3, 3, 6);
    }
  } else {
    const len = y2 - y1;
    if (len < 20) return;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.45)';
    ctx.fillRect(x1 + 2, y1, 4, len);
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(x1 - 1.5, y1, 3, len);
    ctx.fillStyle = '#64748b';
    ctx.fillRect(x1 + 0.5, y1, 1.5, len);
    ctx.fillStyle = '#475569';
    for (let py = y1 + 12; py < y2 - 8; py += 44) {
      ctx.fillRect(x1 - 3, py - 1.5, 6, 3);
    }
  }
}

/**
 * Draws authentic Polish manhole covers (studzienki kanalizacyjne) and
 * roadside storm drain grates (kratki odpływowe) on urban city streets.
 */
export function drawPolishUrbanDrainage(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  horizontal: boolean,
  visMinX: number,
  visMaxX: number,
  visMinY: number,
  visMaxY: number
): void {
  const manhole = getEntry('manhole');
  const drain = getEntry('drain');
  if (!manhole && !drain) return;

  const spacing = 360;
  if (horizontal) {
    if (y + h < visMinY - 20 || y > visMaxY + 20) return;
    const startX = Math.max(x + 90, Math.floor(visMinX / spacing) * spacing);
    const endX = Math.min(x + w - 90, visMaxX + spacing);
    for (let mx = startX; mx < endX; mx += spacing) {
      if (manhole && mx <= x + w - 24) {
        const laneOffset = ((Math.round(mx / spacing) % 2) === 0 ? 0.28 : 0.72) * h;
        ctx.drawImage(manhole.img, mx - 9, y + laneOffset - 9, 18, 18);
      }
      if (drain) {
        if (mx + 140 <= x + w - 24) {
          ctx.drawImage(drain.img, mx + 140 - 11, y + 3, 22, 9);
        }
        if (mx + 220 <= x + w - 24) {
          ctx.save();
          ctx.translate(mx + 220, y + h - 7.5);
          ctx.scale(1, -1);
          ctx.drawImage(drain.img, -11, -4.5, 22, 9);
          ctx.restore();
        }
      }
    }
  } else {
    if (x + w < visMinX - 20 || x > visMaxX + 20) return;
    const startY = Math.max(y + 90, Math.floor(visMinY / spacing) * spacing);
    const endY = Math.min(y + h - 90, visMaxY + spacing);
    for (let my = startY; my < endY; my += spacing) {
      if (manhole && my <= y + h - 24) {
        const laneOffset = ((Math.round(my / spacing) % 2) === 0 ? 0.30 : 0.70) * w;
        ctx.drawImage(manhole.img, x + laneOffset - 9, my - 9, 18, 18);
      }
      if (drain && my + 120 <= y + h - 24) {
        ctx.save();
        ctx.translate(x + 7.5, my + 120);
        ctx.rotate(Math.PI / 2);
        ctx.drawImage(drain.img, -11, -4.5, 22, 9);
        ctx.restore();
      }
    }
  }
}
