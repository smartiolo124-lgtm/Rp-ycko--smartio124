export type VehiclePhotoSlot =
  | 'cockpit'
  | 'top_down'
  | 'mirror_left'
  | 'mirror_right'
  | 'mirror_center'
  | 'steering_wheel'
  | 'gauge_cluster'
  | 'navi_screen'
  | 'extra';

export interface VehiclePhotoRecord {
  id: string;
  vehicleId: string;
  slot: VehiclePhotoSlot;
  dataUrl: string;
  fileName: string;
  width: number;
  height: number;
  updatedAt: number;
}

export interface VehiclePhotoSummary {
  total: number;
  hasCockpit: boolean;
  hasTopDown: boolean;
  previewDataUrl?: string;
}

export interface CachedVehicleSceneryMedia {
  cockpitDataUrl?: string;
  topDownDataUrl?: string;
  topDownImg?: HTMLImageElement;
  mirrorLeftDataUrl?: string;
  mirrorRightDataUrl?: string;
  mirrorCenterDataUrl?: string;
  steeringWheelDataUrl?: string;
  gaugeClusterDataUrl?: string;
  naviScreenDataUrl?: string;
}

export const VEHICLE_PHOTOS_CHANGED_EVENT = 'zyciowy:vehicle-photos-changed';

const DB_NAME = 'zyciowy_symulator_vehicle_photos_v1';
const STORE_NAME = 'photos';
const DB_VERSION = 1;
const MAX_DIMENSION_PX = 960;
const MAX_RAW_FILE_BYTES = 15 * 1024 * 1024;
const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const LOCAL_BACKUP_PREFIX = 'zs_veh_photo_bak_v1__';

// In-memory fallback + fast synchronous 60fps canvas image cache
const memoryFallbackStore = new Map<string, VehiclePhotoRecord>();
const sceneryMediaCache = new Map<string, CachedVehicleSceneryMedia>();
let persistRequested = false;

function dispatchPhotosChanged(vehicleId?: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.dispatchEvent(
      new CustomEvent(VEHICLE_PHOTOS_CHANGED_EVENT, {
        detail: { vehicleId },
      })
    );
  } catch {
    // Ignore CustomEvent issues in restricted environments
  }
}

export function requestPersistentPhotoStorage(): void {
  if (persistRequested || typeof navigator === 'undefined') return;
  persistRequested = true;
  try {
    const storageApi = navigator.storage as
      | (StorageManager & { persist?: () => Promise<boolean> })
      | undefined;
    if (storageApi && typeof storageApi.persist === 'function') {
      void storageApi.persist().catch(() => false);
    }
  } catch {
    // Ignore storage persistence errors
  }
}

export function purgeVehiclePhotoLocalBackups(): number {
  if (typeof window === 'undefined') return 0;
  let removed = 0;
  try {
    const keysToRemove: string[] = [];
    for (let i = 0; i < window.localStorage.length; i++) {
      const k = window.localStorage.key(i);
      if (k && k.startsWith(LOCAL_BACKUP_PREFIX)) {
        keysToRemove.push(k);
      }
    }
    for (const k of keysToRemove) {
      window.localStorage.removeItem(k);
      removed += 1;
    }
  } catch {
    // Ignore localStorage errors
  }
  return removed;
}

function writeLocalBackupRecord(_record: VehiclePhotoRecord): void {
  // Intentionally disabled: IndexedDB holds the full photo library.
  // Duplicating base64 image data into localStorage exhausts the ~5 MB quota
  // and causes QuotaExceededError when saving game slots.
}

function removeLocalBackupRecord(photoId: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(`${LOCAL_BACKUP_PREFIX}${photoId}`);
  } catch {
    // Ignore localStorage errors
  }
}

function readAllLocalBackupRecords(): VehiclePhotoRecord[] {
  if (typeof window === 'undefined') return [];
  const results: VehiclePhotoRecord[] = [];
  try {
    for (let i = 0; i < window.localStorage.length; i++) {
      const k = window.localStorage.key(i);
      if (!k || !k.startsWith(LOCAL_BACKUP_PREFIX)) continue;
      const raw = window.localStorage.getItem(k);
      if (!raw) continue;
      const parsed = JSON.parse(raw) as VehiclePhotoRecord;
      if (parsed && parsed.id && parsed.vehicleId && parsed.dataUrl) {
        results.push(parsed);
      }
    }
  } catch {
    // Ignore malformed localStorage backup entries
  }
  return results;
}

function updateSceneryMediaCacheFromRecord(record: VehiclePhotoRecord): void {
  if (record.slot === 'extra') return;
  const current = sceneryMediaCache.get(record.vehicleId) ?? {};
  if (record.slot === 'cockpit') {
    sceneryMediaCache.set(record.vehicleId, {
      ...current,
      cockpitDataUrl: record.dataUrl,
    });
    return;
  }

  if (record.slot === 'mirror_left') {
    sceneryMediaCache.set(record.vehicleId, {
      ...current,
      mirrorLeftDataUrl: record.dataUrl,
    });
    return;
  }

  if (record.slot === 'mirror_right') {
    sceneryMediaCache.set(record.vehicleId, {
      ...current,
      mirrorRightDataUrl: record.dataUrl,
    });
    return;
  }

  if (record.slot === 'mirror_center') {
    sceneryMediaCache.set(record.vehicleId, {
      ...current,
      mirrorCenterDataUrl: record.dataUrl,
    });
    return;
  }

  if (record.slot === 'steering_wheel') {
    sceneryMediaCache.set(record.vehicleId, {
      ...current,
      steeringWheelDataUrl: record.dataUrl,
    });
    return;
  }

  if (record.slot === 'gauge_cluster') {
    sceneryMediaCache.set(record.vehicleId, {
      ...current,
      gaugeClusterDataUrl: record.dataUrl,
    });
    return;
  }

  if (record.slot === 'navi_screen') {
    sceneryMediaCache.set(record.vehicleId, {
      ...current,
      naviScreenDataUrl: record.dataUrl,
    });
    return;
  }

  if (record.slot === 'top_down') {
    if (current.topDownDataUrl === record.dataUrl && current.topDownImg) {
      return;
    }
    const nextEntry: CachedVehicleSceneryMedia = {
      ...current,
      topDownDataUrl: record.dataUrl,
      topDownImg: current.topDownImg,
    };
    if (typeof Image !== 'undefined') {
      const img = new Image();
      img.onload = () => {
        const latest = sceneryMediaCache.get(record.vehicleId);
        if (latest && latest.topDownDataUrl === record.dataUrl) {
          sceneryMediaCache.set(record.vehicleId, {
            ...latest,
            topDownImg: img,
          });
          dispatchPhotosChanged(record.vehicleId);
        }
      };
      img.src = record.dataUrl;
      nextEntry.topDownImg = img;
    }
    sceneryMediaCache.set(record.vehicleId, nextEntry);
  }
}

function openPhotoDb(): Promise<IDBDatabase | null> {
  requestPersistentPhotoStorage();
  if (typeof window === 'undefined' || !('indexedDB' in window)) {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    try {
      const req = window.indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
          store.createIndex('vehicleId', 'vehicleId', { unique: false });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function readAllRawRecords(): Promise<VehiclePhotoRecord[]> {
  const db = await openPhotoDb();
  const dbRecords: VehiclePhotoRecord[] = !db
    ? Array.from(memoryFallbackStore.values())
    : await new Promise((resolve) => {
        try {
          const tx = db.transaction(STORE_NAME, 'readonly');
          const store = tx.objectStore(STORE_NAME);
          const req = store.getAll();
          req.onsuccess = () =>
            resolve((Array.isArray(req.result) ? req.result : []) as VehiclePhotoRecord[]);
          req.onerror = () => resolve([]);
          tx.oncomplete = () => db.close();
        } catch {
          db.close();
          resolve([]);
        }
      });

  const merged = new Map<string, VehiclePhotoRecord>();
  for (const rec of readAllLocalBackupRecords()) {
    merged.set(rec.id, rec);
  }
  for (const rec of memoryFallbackStore.values()) {
    merged.set(rec.id, rec);
  }
  for (const rec of dbRecords) {
    merged.set(rec.id, rec);
  }
  return Array.from(merged.values());
}

export async function processVehiclePhotoFile(
  file: File
): Promise<{ dataUrl: string; width: number; height: number; fileName: string }> {
  const lowerName = file.name.toLowerCase();
  const hasAllowedExt =
    lowerName.endsWith('.jpg') ||
    lowerName.endsWith('.jpeg') ||
    lowerName.endsWith('.png') ||
    lowerName.endsWith('.webp');

  if (!ALLOWED_MIME_TYPES.has(file.type) && !hasAllowedExt) {
    throw new Error('Dozwolone są wyłącznie zdjęcia JPG, PNG lub WebP.');
  }

  if (file.size > MAX_RAW_FILE_BYTES) {
    throw new Error('Plik jest za duży (maksymalny rozmiar to 15 MB).');
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Nie udało się odczytać wybranego pliku obrazu.'));
      el.src = objectUrl;
    });

    const srcW = Math.max(1, img.naturalWidth || img.width || 640);
    const srcH = Math.max(1, img.naturalHeight || img.height || 480);
    const scale = Math.min(1, MAX_DIMENSION_PX / Math.max(srcW, srcH));
    const targetW = Math.max(1, Math.round(srcW * scale));
    const targetH = Math.max(1, Math.round(srcH * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Przeglądarka nie obsługuje przetwarzania obrazu.');
    }
    ctx.drawImage(img, 0, 0, targetW, targetH);

    // Keep alpha transparency intact for PNG/WebP top-down cutouts when supported
    let dataUrl = canvas.toDataURL('image/webp', 0.85);
    if (!dataUrl.startsWith('data:image/webp')) {
      dataUrl = canvas.toDataURL('image/png');
    }

    return {
      dataUrl,
      width: targetW,
      height: targetH,
      fileName: file.name,
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export async function getVehiclePhotos(vehicleId: string): Promise<VehiclePhotoRecord[]> {
  const all = await readAllRawRecords();
  const filtered = all
    .filter((p) => p.vehicleId === vehicleId)
    .sort((a, b) => b.updatedAt - a.updatedAt);
  for (const rec of filtered) {
    updateSceneryMediaCacheFromRecord(rec);
  }
  return filtered;
}

export async function getAllVehiclePhotoSummaries(): Promise<
  Record<string, VehiclePhotoSummary>
> {
  const records = await readAllRawRecords();
  const summaries: Record<string, VehiclePhotoSummary> = {};
  const sorted = [...records].sort((a, b) => b.updatedAt - a.updatedAt);
  for (const rec of sorted) {
    updateSceneryMediaCacheFromRecord(rec);
    const cur = summaries[rec.vehicleId] ?? {
      total: 0,
      hasCockpit: false,
      hasTopDown: false,
      previewDataUrl: undefined,
    };
    cur.total += 1;
    if (rec.slot === 'cockpit') cur.hasCockpit = true;
    if (rec.slot === 'top_down') cur.hasTopDown = true;
    if (!cur.previewDataUrl || rec.slot === 'top_down' || (rec.slot === 'cockpit' && !cur.hasTopDown)) {
      cur.previewDataUrl = rec.dataUrl;
    }
    summaries[rec.vehicleId] = cur;
  }
  return summaries;
}

export async function preloadAllVehicleSceneryMedia(): Promise<
  Map<string, CachedVehicleSceneryMedia>
> {
  const records = await readAllRawRecords();
  for (const rec of records) {
    updateSceneryMediaCacheFromRecord(rec);
  }
  return sceneryMediaCache;
}

export function getCachedVehicleSceneryMedia(
  vehicleId: string
): CachedVehicleSceneryMedia | undefined {
  return sceneryMediaCache.get(vehicleId);
}

export async function saveVehiclePhoto(params: {
  vehicleId: string;
  slot: VehiclePhotoSlot;
  dataUrl: string;
  fileName: string;
  width: number;
  height: number;
}): Promise<VehiclePhotoRecord> {
  const id =
    params.slot === 'extra'
      ? `${params.vehicleId}__extra__${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`
      : `${params.vehicleId}__${params.slot}`;

  const record: VehiclePhotoRecord = {
    id,
    vehicleId: params.vehicleId,
    slot: params.slot,
    dataUrl: params.dataUrl,
    fileName: params.fileName,
    width: params.width,
    height: params.height,
    updatedAt: Date.now(),
  };

  memoryFallbackStore.set(record.id, record);
  writeLocalBackupRecord(record);
  updateSceneryMediaCacheFromRecord(record);

  const db = await openPhotoDb();
  if (!db) {
    dispatchPhotosChanged(params.vehicleId);
    return record;
  }

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.put(record);
      req.onsuccess = () => {
        dispatchPhotosChanged(params.vehicleId);
        resolve(record);
      };
      req.onerror = () => {
        dispatchPhotosChanged(params.vehicleId);
        resolve(record);
      };
      tx.oncomplete = () => db.close();
    } catch {
      db.close();
      dispatchPhotosChanged(params.vehicleId);
      resolve(record);
    }
  });
}

export async function ensureVehiclePhotosPersisted(vehicleId: string): Promise<number> {
  const photos = await getVehiclePhotos(vehicleId);
  if (photos.length === 0) return 0;
  requestPersistentPhotoStorage();

  const db = await openPhotoDb();
  for (const rec of photos) {
    memoryFallbackStore.set(rec.id, rec);
    writeLocalBackupRecord(rec);
    updateSceneryMediaCacheFromRecord(rec);
  }
  if (db) {
    await new Promise<void>((resolve) => {
      try {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        const store = tx.objectStore(STORE_NAME);
        for (const rec of photos) {
          store.put(rec);
        }
        tx.oncomplete = () => {
          db.close();
          resolve();
        };
        tx.onerror = () => {
          db.close();
          resolve();
        };
      } catch {
        db.close();
        resolve();
      }
    });
  }
  dispatchPhotosChanged(vehicleId);
  return photos.length;
}

export async function deleteVehiclePhoto(photoId: string): Promise<void> {
  const existing = memoryFallbackStore.get(photoId);
  memoryFallbackStore.delete(photoId);
  removeLocalBackupRecord(photoId);

  let targetVehicleId = existing?.vehicleId;
  let targetSlot: VehiclePhotoSlot | undefined = existing?.slot;
  if (!targetVehicleId || !targetSlot) {
    if (photoId.endsWith('__cockpit')) {
      targetVehicleId = photoId.slice(0, -'__cockpit'.length);
      targetSlot = 'cockpit';
    } else if (photoId.endsWith('__top_down')) {
      targetVehicleId = photoId.slice(0, -'__top_down'.length);
      targetSlot = 'top_down';
    } else if (photoId.endsWith('__mirror_left')) {
      targetVehicleId = photoId.slice(0, -'__mirror_left'.length);
      targetSlot = 'mirror_left';
    } else if (photoId.endsWith('__mirror_right')) {
      targetVehicleId = photoId.slice(0, -'__mirror_right'.length);
      targetSlot = 'mirror_right';
    } else if (photoId.endsWith('__mirror_center')) {
      targetVehicleId = photoId.slice(0, -'__mirror_center'.length);
      targetSlot = 'mirror_center';
    } else if (photoId.endsWith('__steering_wheel')) {
      targetVehicleId = photoId.slice(0, -'__steering_wheel'.length);
      targetSlot = 'steering_wheel';
    } else if (photoId.endsWith('__gauge_cluster')) {
      targetVehicleId = photoId.slice(0, -'__gauge_cluster'.length);
      targetSlot = 'gauge_cluster';
    } else if (photoId.endsWith('__navi_screen')) {
      targetVehicleId = photoId.slice(0, -'__navi_screen'.length);
      targetSlot = 'navi_screen';
    }
  }

  if (targetVehicleId && targetSlot && targetSlot !== 'extra') {
    const prev = sceneryMediaCache.get(targetVehicleId);
    if (prev) {
      if (targetSlot === 'cockpit') {
        sceneryMediaCache.set(targetVehicleId, {
          ...prev,
          cockpitDataUrl: undefined,
        });
      } else if (targetSlot === 'mirror_left') {
        sceneryMediaCache.set(targetVehicleId, {
          ...prev,
          mirrorLeftDataUrl: undefined,
        });
      } else if (targetSlot === 'mirror_right') {
        sceneryMediaCache.set(targetVehicleId, {
          ...prev,
          mirrorRightDataUrl: undefined,
        });
      } else if (targetSlot === 'mirror_center') {
        sceneryMediaCache.set(targetVehicleId, {
          ...prev,
          mirrorCenterDataUrl: undefined,
        });
      } else if (targetSlot === 'steering_wheel') {
        sceneryMediaCache.set(targetVehicleId, {
          ...prev,
          steeringWheelDataUrl: undefined,
        });
      } else if (targetSlot === 'gauge_cluster') {
        sceneryMediaCache.set(targetVehicleId, {
          ...prev,
          gaugeClusterDataUrl: undefined,
        });
      } else if (targetSlot === 'navi_screen') {
        sceneryMediaCache.set(targetVehicleId, {
          ...prev,
          naviScreenDataUrl: undefined,
        });
      } else {
        sceneryMediaCache.set(targetVehicleId, {
          ...prev,
          topDownDataUrl: undefined,
          topDownImg: undefined,
        });
      }
    }
  }

  const db = await openPhotoDb();
  if (!db) {
    dispatchPhotosChanged(targetVehicleId);
    return;
  }

  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.delete(photoId);
      req.onsuccess = () => resolve();
      req.onerror = () => resolve();
      tx.oncomplete = () => db.close();
    } catch {
      db.close();
      resolve();
    }
  });
  dispatchPhotosChanged(targetVehicleId);
}
