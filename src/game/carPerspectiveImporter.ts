import { SHOWROOM_MODELS, CarModelSpec, OwnedCar } from './cars';
import { SaveGame } from './types';
import { CarViewAngle, MODEL_VIEW_PHOTO_CROPS } from '../assets/cars/carAssetsRegistry';

export type CarPerspectiveType =
  | 'front'
  | 'front_34'
  | 'left_side'
  | 'right_side'
  | 'rear'
  | 'rear_34'
  | 'top'
  | 'interior'
  | 'seats'
  | 'steering_wheel'
  | 'screen_console'
  | 'body_details';

export const PERSPECTIVE_LABELS_PL: Record<CarPerspectiveType, string> = {
  front: 'Przód',
  front_34: 'Przód pod kątem',
  left_side: 'Lewy bok',
  right_side: 'Prawy bok',
  rear: 'Tył',
  rear_34: 'Tył pod kątem',
  top: 'Góra',
  interior: 'Wnętrze kokpitu',
  seats: 'Fotele',
  steering_wheel: 'Kierownica',
  screen_console: 'Ekran i konsola',
  body_details: 'Detale nadwozia',
};

export interface CarPerspectiveItem {
  id: string;
  perspective: CarPerspectiveType;
  label: string;
  dataUrl: string;
  width: number;
  height: number;
  box: [number, number, number, number]; // [sx, sy, sw, sh] in source pixels
  isMain: boolean; // Front photo set as main
  confidence?: number;
  description?: string;
}

export interface ImportedCarBoardResult {
  boardId: string;
  brand: string;
  modelName: string;
  versionName: string;
  matchedModelId: string | null;
  mainPhotoDataUrl: string;
  items: CarPerspectiveItem[];
  sourceImageUrl: string;
  fileName: string;
  importedAt: number;
}

const IMPORTED_BOARDS_STORAGE_KEY = 'kz_car_imported_perspective_boards_v2';
const CUSTOM_GALLERY_STORAGE_KEY = 'kz_car_custom_perspectives_gallery_v2';
const MAX_STORED_BOARDS = 4;
const boardAnalysisResultCache = new Map<string, any>();
const boardAnalysisInFlight = new Map<string, Promise<any>>();
let memoryImportedBoards: ImportedCarBoardResult[] | null = null;
let memoryCustomGallery: Record<string, ImportedCarBoardResult> | null = null;

function stripHeavyBoardFields(result: ImportedCarBoardResult): ImportedCarBoardResult {
  // Avoid persisting redundant full source sheet base64 once slices are extracted
  const slimSource =
    typeof result.sourceImageUrl === 'string' && result.sourceImageUrl.startsWith('data:')
      ? ''
      : result.sourceImageUrl;
  return {
    ...result,
    sourceImageUrl: slimSource,
  };
}

export function getStoredImportedBoards(): ImportedCarBoardResult[] {
  if (memoryImportedBoards) return memoryImportedBoards;
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(IMPORTED_BOARDS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    const list = Array.isArray(parsed) ? parsed : [];
    memoryImportedBoards = list;
    return list;
  } catch {
    return [];
  }
}

export function getCustomPerspectivesGallery(): Record<string, ImportedCarBoardResult> {
  if (memoryCustomGallery) return memoryCustomGallery;
  if (typeof window === 'undefined') return {};
  try {
    const raw = localStorage.getItem(CUSTOM_GALLERY_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    const map = parsed && typeof parsed === 'object' ? parsed : {};
    memoryCustomGallery = map;
    return map;
  } catch {
    return {};
  }
}

export function saveImportedBoardResult(result: ImportedCarBoardResult): void {
  const slimResult = stripHeavyBoardFields(result);
  const nextList = getStoredImportedBoards()
    .filter((b) => b.boardId !== slimResult.boardId);
  nextList.unshift(slimResult);
  const cappedList = nextList.slice(0, MAX_STORED_BOARDS);
  memoryImportedBoards = cappedList;

  if (slimResult.matchedModelId) {
    const nextGallery = {
      ...getCustomPerspectivesGallery(),
      [slimResult.matchedModelId]: slimResult,
    };
    memoryCustomGallery = nextGallery;
    // Also dynamically update in-memory MODEL_VIEW_PHOTO_CROPS
    updateModelPhotoCropsWithImportedResult(slimResult);
  }

  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(IMPORTED_BOARDS_STORAGE_KEY, JSON.stringify(cappedList));
    if (slimResult.matchedModelId && memoryCustomGallery) {
      localStorage.setItem(CUSTOM_GALLERY_STORAGE_KEY, JSON.stringify(memoryCustomGallery));
    }
  } catch {
    // Keep boards in runtime memory so localStorage quota remains reserved for game saves.
    try {
      localStorage.removeItem(IMPORTED_BOARDS_STORAGE_KEY);
      localStorage.removeItem(CUSTOM_GALLERY_STORAGE_KEY);
    } catch {
      // ignore
    }
  }
}

/**
 * Updates MODEL_VIEW_PHOTO_CROPS in runtime memory so that 2D viewer immediately renders the newly imported slices.
 */
export function updateModelPhotoCropsWithImportedResult(result: ImportedCarBoardResult): void {
  if (!result.matchedModelId) return;
  const crops = MODEL_VIEW_PHOTO_CROPS[result.matchedModelId] || {};

  for (const item of result.items) {
    let targetAngle: CarViewAngle | null = null;
    if (item.perspective === 'front') targetAngle = 'front';
    else if (item.perspective === 'front_34') targetAngle = 'front_34';
    else if (item.perspective === 'left_side' || item.perspective === 'right_side') targetAngle = 'side';
    else if (item.perspective === 'rear') targetAngle = 'rear';
    else if (item.perspective === 'rear_34') targetAngle = 'rear_34';
    else if (item.perspective === 'interior') targetAngle = 'interior';

    if (targetAngle) {
      crops[targetAngle] = {
        sheetUrl: item.dataUrl,
        sx: 0,
        sy: 0,
        sw: item.width,
        sh: item.height,
        sourcePaintType: 'white_silver',
        hasCheckerboardBg: false,
      };
    }
  }

  MODEL_VIEW_PHOTO_CROPS[result.matchedModelId] = crops;
}

export function hydrateStoredPerspectivesToMemory(): void {
  if (typeof window === 'undefined') return;
  try {
    const list = getStoredImportedBoards();
    for (const res of list) {
      updateModelPhotoCropsWithImportedResult(res);
    }
  } catch (err) {
    // ignore
  }
}

if (typeof window !== 'undefined') {
  setTimeout(() => {
    hydrateStoredPerspectivesToMemory();
  }, 50);
}

/**
 * Applies imported perspective photos to save game state:
 * - Assigns front photo as hero image (`car.config.photoUrl`)
 * - Adds other photos to the car's perspective gallery
 * - STRICTLY applies only to the matched model ID (never touches other models)
 */
export function applyImportedPerspectivesToSave(
  save: SaveGame,
  result: ImportedCarBoardResult
): SaveGame {
  if (!result.matchedModelId) return save;
  const targetModelId = result.matchedModelId;

  let anyModified = false;
  const updatedOwnedCars = (save.ownedCars || []).map((car) => {
    // Strict match to target model
    if (car.config.modelId === targetModelId || car.config.modelName.toLowerCase() === result.modelName.toLowerCase()) {
      anyModified = true;
      return {
        ...car,
        config: {
          ...car.config,
          photoUrl: result.mainPhotoDataUrl,
        },
        // Dedicated custom gallery attached to this specific car (avoid duplicating into unused perspectivesGallery)
        customPerspectives: result.items,
      };
    }
    // Do not touch other models
    return car;
  });

  // Also add items to smartphone Gallery app photos if not already present (deduplicated & capped)
  const existingGallery = save.galleryPhotos || [];
  const newIds = new Set(result.items.map((it) => `photo_${it.id}`));
  const newGalleryPhotos = result.items.map((it) => ({
    id: `photo_${it.id}`,
    title: `${result.brand} ${result.modelName} · ${it.label}`,
    date: save.currentDate,
    scenery: 'showroom' as const,
    dataUrl: it.dataUrl,
  }));

  const nextSave: SaveGame = {
    ...save,
    ownedCars: anyModified ? updatedOwnedCars : save.ownedCars,
    galleryPhotos: [
      ...newGalleryPhotos,
      ...existingGallery.filter((p) => !newIds.has(p.id)),
    ].slice(0, 25),
  };

  saveImportedBoardResult(result);
  return nextSave;
}

/**
 * Advanced multi-pass background removal:
 * - Detects background color / pattern (checkerboard grid, pure white, studio grey gradient, solid)
 * - Flood-fills from outside edges inward, turning matching background pixels to 0 alpha
 * - Stops at vehicle silhouette contours (ensuring white car paint like Bianco Urus is completely preserved!)
 * - Softens edge feathering to ensure clean, high-resolution transparent PNG.
 */
export function removeBackgroundToTransparentPng(
  sourceCanvas: HTMLCanvasElement,
  sx: number,
  sy: number,
  sw: number,
  sh: number,
  tolerance = 30,
  enableBgRemoval = true
): string {
  const subCanvas = document.createElement('canvas');
  subCanvas.width = sw;
  subCanvas.height = sh;
  const subCtx = subCanvas.getContext('2d', { willReadFrequently: true });
  if (!subCtx) return '';

  subCtx.drawImage(sourceCanvas, sx, sy, sw, sh, 0, 0, sw, sh);
  if (!enableBgRemoval) {
    return subCanvas.toDataURL('image/png');
  }

  try {
    const imgData = subCtx.getImageData(0, 0, sw, sh);
    const data = imgData.data;
    const w = sw;
    const h = sh;

    // 1. Sample corner pixels to detect background pattern
    const cornerIndices = [
      0, // TL
      (w - 1) * 4, // TR
      (h - 1) * w * 4, // BL
      ((h - 1) * w + (w - 1)) * 4, // BR
    ];

    let cornerGreyCount = 0;
    let cornerWhiteCount = 0;
    const cornerColors: Array<[number, number, number]> = [];

    for (const idx of cornerIndices) {
      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];
      cornerColors.push([r, g, b]);
      if (r > 235 && g > 235 && b > 235) cornerWhiteCount++;
      if (Math.abs(r - g) <= 8 && Math.abs(g - b) <= 8 && r >= 180) cornerGreyCount++;
    }

    const isCheckerboard = cornerGreyCount >= 3;
    const isStudioWhite = cornerWhiteCount >= 3;

    // Helper to test if a pixel matches background
    const isBgPixel = (r: number, g: number, b: number): boolean => {
      if (isCheckerboard) {
        // Checkerboard transparency pattern (white ~255 and grey ~200..230)
        const isGrey = Math.abs(r - g) <= 10 && Math.abs(g - b) <= 10;
        return isGrey && r >= 185;
      }
      if (isStudioWhite) {
        // Pure studio white / off-white
        return r >= 232 - tolerance && g >= 232 - tolerance && b >= 232 - tolerance;
      }
      // Check against sampled corner colors with tolerance
      return cornerColors.some(([cr, cg, cb]) => {
        const dr = Math.abs(r - cr);
        const dg = Math.abs(g - cg);
        const db = Math.abs(b - cb);
        return dr <= tolerance && dg <= tolerance && db <= tolerance;
      });
    };

    // 2. Edge-inward Flood Fill (BFS) so internal car white paint is NEVER erased
    const visited = new Uint8Array(w * h);
    const queue: number[] = [];

    const enqueue = (x: number, y: number) => {
      const p = y * w + x;
      if (visited[p]) return;
      visited[p] = 1;
      const idx = p * 4;
      if (isBgPixel(data[idx], data[idx + 1], data[idx + 2])) {
        data[idx + 3] = 0; // Transparent
        queue.push(p);
      }
    };

    // Initialize queue from all 4 borders
    for (let x = 0; x < w; x++) {
      enqueue(x, 0);
      enqueue(x, h - 1);
    }
    for (let y = 1; y < h - 1; y++) {
      enqueue(0, y);
      enqueue(w - 1, y);
    }

    // Flood fill traversal
    let head = 0;
    while (head < queue.length) {
      const p = queue[head++];
      const x = p % w;
      const y = Math.floor(p / w);

      // Check 4 neighbors
      if (x > 0) enqueue(x - 1, y);
      if (x < w - 1) enqueue(x + 1, y);
      if (y > 0) enqueue(x, y - 1);
      if (y < h - 1) enqueue(x, y + 1);
    }

    // 3. Edge anti-aliasing feathering: soften 1-pixel boundary
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const p = y * w + x;
        const idx = p * 4;
        if (data[idx + 3] > 0) {
          // Check if adjacent to a transparent pixel
          const hasTransparentNeighbor =
            data[((y - 1) * w + x) * 4 + 3] === 0 ||
            data[((y + 1) * w + x) * 4 + 3] === 0 ||
            data[(y * w + (x - 1)) * 4 + 3] === 0 ||
            data[(y * w + (x + 1)) * 4 + 3] === 0;

          if (hasTransparentNeighbor) {
            const r = data[idx];
            const g = data[idx + 1];
            const b = data[idx + 2];
            // If near background lightness, soften alpha
            if (isBgPixel(r, g, b)) {
              data[idx + 3] = Math.round(data[idx + 3] * 0.35);
            }
          }
        }
      }
    }

    subCtx.putImageData(imgData, 0, 0);
  } catch (err) {
    console.warn('Canvas background removal fallback:', err);
  }

  return subCanvas.toDataURL('image/png');
}

/**
 * Calibrated perspective templates for user-supplied sheets (e.g. Lamborghini Urus S Arkusz 1 & 2)
 */
function getCalibratedTemplateForImage(
  srcW: number,
  srcH: number,
  fileName: string,
  imageUrl: string
): Array<{ perspective: CarPerspectiveType; box: [number, number, number, number]; isMain?: boolean }> | null {
  const lower = (fileName + ' ' + imageUrl).toLowerCase();

  // 1. Lamborghini Urus S Sheet 1 (Views & Masks, 1536x1024 or scaled)
  const isSheet1 =
    lower.includes('b2ac820a87c6716d8a91af57') ||
    lower.includes('arkusz_1') ||
    lower.includes('arkusz 1') ||
    (lower.includes('urus') && !lower.includes('sheet2') && !lower.includes('arkusz_2') && !lower.includes('kolory'));

  if (isSheet1) {
    const scaleX = srcW / 1536;
    const scaleY = srcH / 1024;
    return [
      // 1. Przód - GŁÓWNE ZDJĘCIE MODELU (Requirement 7)
      { perspective: 'front', box: [515 * scaleX, 6 * scaleY, 310 * scaleX, 222 * scaleY], isMain: true },
      // 2. Przód pod kątem
      { perspective: 'front_34', box: [5 * scaleX, 442 * scaleY, 560 * scaleX, 262 * scaleY] },
      // 3. Lewy bok
      { perspective: 'left_side', box: [75 * scaleX, 222 * scaleY, 720 * scaleX, 228 * scaleY] },
      // 4. Prawy bok
      { perspective: 'right_side', box: [815 * scaleX, 222 * scaleY, 715 * scaleX, 228 * scaleY] },
      // 5. Tył
      { perspective: 'rear', box: [825 * scaleX, 6 * scaleY, 310 * scaleX, 222 * scaleY] },
      // 6. Tył pod kątem
      { perspective: 'rear_34', box: [1135 * scaleX, 8 * scaleY, 395 * scaleX, 222 * scaleY] },
      // 7. Góra
      { perspective: 'top', box: [0 * scaleX, 8 * scaleY, 510 * scaleX, 218 * scaleY] },
      // 8. Wnętrze kokpitu
      { perspective: 'interior', box: [1085 * scaleX, 435 * scaleY, 445 * scaleX, 160 * scaleY] },
      // 9. Fotele
      { perspective: 'seats', box: [1085 * scaleX, 595 * scaleY, 445 * scaleX, 150 * scaleY] },
      // 10. Kierownica
      { perspective: 'steering_wheel', box: [1120 * scaleX, 445 * scaleY, 190 * scaleX, 140 * scaleY] },
      // 11. Ekran i konsola
      { perspective: 'screen_console', box: [1310 * scaleX, 445 * scaleY, 215 * scaleX, 140 * scaleY] },
      // 12. Detale nadwozia (koła & emblemat)
      { perspective: 'body_details', box: [830 * scaleX, 715 * scaleY, 225 * scaleX, 295 * scaleY] },
    ];
  }

  // 2. Lamborghini Urus S Sheet 2 (Colors & Details, 1536x1024 or scaled)
  const isSheet2 =
    lower.includes('6028820aa12306da8f428e68') ||
    lower.includes('arkusz_2') ||
    lower.includes('arkusz 2') ||
    lower.includes('kolory');

  if (isSheet2) {
    const scaleX = srcW / 1536;
    const scaleY = srcH / 1024;
    return [
      { perspective: 'front_34', box: [5 * scaleX, 10 * scaleY, 255 * scaleX, 155 * scaleY], isMain: true },
      { perspective: 'left_side', box: [5 * scaleX, 165 * scaleY, 255 * scaleX, 120 * scaleY] },
      { perspective: 'rear_34', box: [5 * scaleX, 285 * scaleY, 255 * scaleX, 140 * scaleY] },
      { perspective: 'top', box: [10 * scaleX, 425 * scaleY, 120 * scaleX, 220 * scaleY] },
      { perspective: 'interior', box: [795 * scaleX, 442 * scaleY, 285 * scaleX, 160 * scaleY] },
      { perspective: 'seats', box: [1075 * scaleX, 442 * scaleY, 220 * scaleX, 160 * scaleY] },
      { perspective: 'body_details', box: [5 * scaleX, 652 * scaleY, 135 * scaleX, 135 * scaleY] }, // Reflektor LED
      { perspective: 'body_details', box: [270 * scaleX, 652 * scaleY, 135 * scaleX, 135 * scaleY] }, // Lampa tylna
      { perspective: 'body_details', box: [580 * scaleX, 652 * scaleY, 145 * scaleX, 135 * scaleY] }, // Felga i zacisk
      { perspective: 'body_details', box: [880 * scaleX, 652 * scaleY, 140 * scaleX, 135 * scaleY] }, // Lusterko
      { perspective: 'body_details', box: [1050 * scaleX, 652 * scaleY, 140 * scaleX, 135 * scaleY] }, // Klamka
      { perspective: 'body_details', box: [1310 * scaleX, 652 * scaleY, 220 * scaleX, 135 * scaleY] }, // Emblemat & Carbon
    ];
  }

  return null;
}

/**
 * Main function: loads board, calls AI vision endpoint (or fallback CV),
 * crops each vehicle photo without clipping any elements, removes background to transparent PNG,
 * assigns front photo as main, and returns result ready for user review.
 */
export async function processCarPerspectiveBoard(
  imageUrl: string,
  fileName = ''
): Promise<ImportedCarBoardResult> {
  // 1. Load image onto canvas to get natural dimensions
  const img = new Image();
  img.crossOrigin = 'anonymous';

  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve();
    img.onerror = () => reject(new Error('Nie udało się załadować pliku planszy samochodowej.'));
    img.src = imageUrl;
  });

  const srcW = img.naturalWidth || 1536;
  const srcH = img.naturalHeight || 1024;

  const canvas = document.createElement('canvas');
  canvas.width = srcW;
  canvas.height = srcH;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) {
    throw new Error('Brak kontekstu 2D canvas do przetwarzania obrazu.');
  }
  ctx.drawImage(img, 0, 0, srcW, srcH);

  let brand = 'Lamborghini';
  let modelName = 'Urus S';
  let versionName = 'Super-SUV Urus · Carbon · 4.0 V8 Twin-Turbo 666 KM AWD';
  let matchedModelId: string | null = 'lam_urus_s';

  let cuts: Array<{
    perspective: CarPerspectiveType;
    box: [number, number, number, number];
    isMain: boolean;
    description?: string;
  }> = [];

  // Try Server-side AI Vision endpoint
  let aiSuccess = false;
  try {
    const isLocalUrl = imageUrl.startsWith('/') || imageUrl.startsWith('public/');
    const payload = isLocalUrl
      ? { localPath: imageUrl, fileName }
      : { imageDataUrl: imageUrl.startsWith('data:') ? imageUrl : canvas.toDataURL('image/jpeg', 0.85), fileName };

    const boardCacheKey = isLocalUrl
      ? `local:${imageUrl}`
      : `data:${fileName}:${payload.imageDataUrl?.length || 0}:${payload.imageDataUrl?.slice(0, 64)}:${payload.imageDataUrl?.slice(-64)}`;

    let data: any = boardAnalysisResultCache.get(boardCacheKey);
    if (!data) {
      let pending = boardAnalysisInFlight.get(boardCacheKey);
      if (!pending) {
        pending = fetch('/api/car-board-analyze', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        }).then(async (response) => {
          if (!response.ok) return null;
          return response.json();
        });
        boardAnalysisInFlight.set(boardCacheKey, pending);
      }
      try {
        data = await pending;
        if (data && data.brand && Array.isArray(data.detectedItems) && data.detectedItems.length >= 4) {
          boardAnalysisResultCache.set(boardCacheKey, data);
        }
      } finally {
        boardAnalysisInFlight.delete(boardCacheKey);
      }
    }

    if (data) {
      if (data && data.brand && Array.isArray(data.detectedItems) && data.detectedItems.length >= 4) {
        brand = data.brand;
        modelName = data.modelName || modelName;
        versionName = data.versionName || versionName;

        cuts = data.detectedItems.map((item: any) => {
          // Normalized 0..1000 coordinates to source image pixels with 3% safety margin
          const ymin = Math.max(0, Math.min(1000, Number(item.ymin) || 0));
          const xmin = Math.max(0, Math.min(1000, Number(item.xmin) || 0));
          const ymax = Math.max(ymin + 10, Math.min(1000, Number(item.ymax) || 1000));
          const xmax = Math.max(xmin + 10, Math.min(1000, Number(item.xmax) || 1000));

          const rawX = (xmin / 1000) * srcW;
          const rawY = (ymin / 1000) * srcH;
          const rawW = ((xmax - xmin) / 1000) * srcW;
          const rawH = ((ymax - ymin) / 1000) * srcH;

          // Add safety margin so no spoiler or mirror is cut
          const padX = rawW * 0.04;
          const padY = rawH * 0.04;

          const sx = Math.max(0, rawX - padX);
          const sy = Math.max(0, rawY - padY);
          const sw = Math.min(srcW - sx, rawW + padX * 2);
          const sh = Math.min(srcH - sy, rawH + padY * 2);

          const validPerspective: CarPerspectiveType =
            item.perspective in PERSPECTIVE_LABELS_PL ? item.perspective : 'front_34';

          return {
            perspective: validPerspective,
            box: [sx, sy, sw, sh] as [number, number, number, number],
            isMain: Boolean(item.isMain),
            description: item.label,
          };
        });

        aiSuccess = true;
      }
    }
  } catch (aiErr) {
    console.warn('AI Board Analysis endpoint unavailable, using high-precision calibrated fallback:', aiErr);
  }

  // Fallback to high-precision calibrated templates or CV grid
  if (!aiSuccess || cuts.length === 0) {
    const calibrated = getCalibratedTemplateForImage(srcW, srcH, fileName, imageUrl);
    if (calibrated) {
      cuts = calibrated.map((c) => ({
        perspective: c.perspective,
        box: c.box,
        isMain: Boolean(c.isMain),
      }));
    } else {
      // Default 4x3 automotive sheet layout with padding
      const gridW = srcW / 4;
      const gridH = srcH / 3;
      const genericDefs: Array<{ perspective: CarPerspectiveType; box: [number, number, number, number]; isMain?: boolean }> = [
        { perspective: 'front', box: [gridW * 1.02, gridH * 0.02, gridW * 0.96, gridH * 0.3], isMain: true },
        { perspective: 'front_34', box: [gridW * 0.02, gridH * 0.02, gridW * 0.96, gridH * 0.3] },
        { perspective: 'rear', box: [gridW * 2.02, gridH * 0.02, gridW * 0.96, gridH * 0.3] },
        { perspective: 'rear_34', box: [gridW * 3.02, gridH * 0.02, gridW * 0.96, gridH * 0.3] },
        { perspective: 'left_side', box: [gridW * 0.02, gridH * 0.35, gridW * 1.94, gridH * 0.3] },
        { perspective: 'right_side', box: [gridW * 2.02, gridH * 0.35, gridW * 1.94, gridH * 0.3] },
        { perspective: 'top', box: [gridW * 0.02, gridH * 0.68, gridW * 0.96, gridH * 0.3] },
        { perspective: 'interior', box: [gridW * 1.02, gridH * 0.68, gridW * 0.96, gridH * 0.3] },
        { perspective: 'seats', box: [gridW * 2.02, gridH * 0.68, gridW * 0.96, gridH * 0.3] },
        { perspective: 'steering_wheel', box: [gridW * 3.02, gridH * 0.68, gridW * 0.96, gridH * 0.15] },
        { perspective: 'screen_console', box: [gridW * 3.02, gridH * 0.83, gridW * 0.96, gridH * 0.15] },
        { perspective: 'body_details', box: [gridW * 3.48, gridH * 0.35, gridW * 0.48, gridH * 0.3] },
      ];
      cuts = genericDefs.map((d) => ({
        perspective: d.perspective,
        box: d.box,
        isMain: Boolean(d.isMain),
      }));
    }
  }

  // Ensure front photo is marked as isMain (Requirement 7)
  const hasMain = cuts.some((c) => c.isMain);
  if (!hasMain) {
    const frontIdx = cuts.findIndex((c) => c.perspective === 'front');
    if (frontIdx >= 0) {
      cuts[frontIdx].isMain = true;
    } else {
      const front34Idx = cuts.findIndex((c) => c.perspective === 'front_34');
      if (front34Idx >= 0) {
        cuts[front34Idx].isMain = true;
      } else if (cuts[0]) {
        cuts[0].isMain = true;
      }
    }
  }

  // Match to vehicle in catalog
  const foundCatalogModel = SHOWROOM_MODELS.find(
    (m) =>
      m.brand.toLowerCase() === brand.toLowerCase() &&
      (m.model.toLowerCase() === modelName.toLowerCase() ||
        m.model.toLowerCase().includes(modelName.toLowerCase().split(' ')[0]))
  );

  if (foundCatalogModel) {
    matchedModelId = foundCatalogModel.id;
    brand = foundCatalogModel.brand;
    modelName = foundCatalogModel.model;
    versionName = foundCatalogModel.powertrain;
  }

  // Slice each crop at full natural resolution and remove background to transparent PNG
  const items: CarPerspectiveItem[] = cuts.map((cut, idx) => {
    const [sx, sy, sw, sh] = cut.box;
    const cleanSx = Math.max(0, Math.min(srcW - 20, sx));
    const cleanSy = Math.max(0, Math.min(srcH - 20, sy));
    const cleanSw = Math.max(40, Math.min(srcW - cleanSx, sw));
    const cleanSh = Math.max(40, Math.min(srcH - cleanSy, sh));

    // Transparent PNG generation
    const transparentPng = removeBackgroundToTransparentPng(
      canvas,
      cleanSx,
      cleanSy,
      cleanSw,
      cleanSh,
      30,
      true
    );

    return {
      id: `slice_${idx}_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      perspective: cut.perspective,
      label: PERSPECTIVE_LABELS_PL[cut.perspective] || 'Perspektywa',
      dataUrl: transparentPng,
      width: Math.round(cleanSw),
      height: Math.round(cleanSh),
      box: [cleanSx, cleanSy, cleanSw, cleanSh],
      isMain: cut.isMain,
      description: cut.description,
    };
  });

  // Find main photo URL
  const mainItem = items.find((it) => it.isMain) || items[0];
  const mainPhotoDataUrl = mainItem ? mainItem.dataUrl : imageUrl;

  const result: ImportedCarBoardResult = {
    boardId: `board_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`,
    brand,
    modelName,
    versionName,
    matchedModelId,
    mainPhotoDataUrl,
    items,
    sourceImageUrl: imageUrl,
    fileName,
    importedAt: Date.now(),
  };

  return result;
}
