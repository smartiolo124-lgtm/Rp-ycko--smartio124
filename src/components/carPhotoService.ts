import { CarViewAngle } from '../assets/cars/carAssetsRegistry';
import { CarConfiguration, CarScenery, resolveCarDescriptiveNames } from '../game/cars';

export type CarPhotoSource = 'wikimedia' | 'gemini';

export interface ResolvedCarPhotoEntry {
  url: string;
  source: CarPhotoSource;
  title?: string;
  cachedAt: number;
}

interface StoredWikimediaMapEntry {
  url: string | null; // null = checked on Wikimedia and no matching photo found
  title?: string;
  cachedAt: number;
}

const WIKIMEDIA_LS_KEY = 'kz_car_wikimedia_photos_v1';
const GEMINI_LS_KEY = 'kz_car_gemini_studio_v1';
const GEMINI_LRU_KEY = 'kz_car_gemini_studio_lru_v1';
const MAX_GEMINI_LOCALSTORAGE_ENTRIES = 8;
const WIKIMEDIA_MISS_TTL_MS = 1000 * 60 * 60 * 12; // 12h for misses; hits persist indefinitely

// In-memory fast stores + pub/sub for instant angle switching
const resolvedMemoryCache = new Map<string, ResolvedCarPhotoEntry>();
const inFlightWikimedia = new Map<string, Promise<ResolvedCarPhotoEntry | null>>();
const inFlightGemini = new Map<string, Promise<GeminiFallbackResult>>();

export interface GeminiFallbackResult {
  entry: ResolvedCarPhotoEntry | null;
  error?: string;
  quotaOrAuthBlocked?: boolean;
}

let geminiCooldownUntil = 0;
let lastGeminiBlockMessage: string | undefined = undefined;

function getSafeStorage(): Storage | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function readWikimediaStorageMap(): Record<string, StoredWikimediaMapEntry> {
  const ls = getSafeStorage();
  if (!ls) return {};
  try {
    const raw = ls.getItem(WIKIMEDIA_LS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, StoredWikimediaMapEntry>) : {};
  } catch {
    return {};
  }
}

function writeWikimediaStorageEntry(key: string, entry: StoredWikimediaMapEntry): void {
  const ls = getSafeStorage();
  if (!ls) return;
  try {
    const map = readWikimediaStorageMap();
    map[key] = entry;
    // Cap total stored keys safely at 600 entries (~90KB total)
    const keys = Object.keys(map);
    if (keys.length > 600) {
      keys
        .sort((a, b) => (map[a]?.cachedAt ?? 0) - (map[b]?.cachedAt ?? 0))
        .slice(0, keys.length - 550)
        .forEach((oldKey) => {
          delete map[oldKey];
        });
    }
    ls.setItem(WIKIMEDIA_LS_KEY, JSON.stringify(map));
  } catch {
    // ignore storage quota failures
  }
}

function removeWikimediaStorageEntry(key: string): void {
  const ls = getSafeStorage();
  if (!ls) return;
  try {
    const map = readWikimediaStorageMap();
    if (key in map) {
      delete map[key];
      ls.setItem(WIKIMEDIA_LS_KEY, JSON.stringify(map));
    }
  } catch {
    // ignore
  }
}

function getGeminiCacheKey(
  config: CarConfiguration,
  view: CarViewAngle,
  scenery: CarScenery
): string {
  const modelKey = normalizeModelCacheKey(config);
  const paintTag =
    typeof config.colorHue === 'number'
      ? `hue_${Math.round(config.colorHue)}`
      : (config.paintId || config.paintHex || 'std').replace(/[^a-zA-Z0-9_-]/g, '_');
  const wheelTag = (config.wheelFinishId || config.wheelHex || 'std').replace(/[^a-zA-Z0-9_-]/g, '_');
  const interiorTag = view === 'interior' ? `_${config.interiorId || 'std'}` : '';
  return `${modelKey}__${view}__${scenery}__${paintTag}__${wheelTag}${interiorTag}`;
}

function readGeminiFromLocalStorage(geminiKey: string): ResolvedCarPhotoEntry | null {
  const mem = resolvedMemoryCache.get(`gem:${geminiKey}`);
  if (mem) return mem;
  const ls = getSafeStorage();
  if (!ls) return null;
  try {
    const raw = ls.getItem(`${GEMINI_LS_KEY}:${geminiKey}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as ResolvedCarPhotoEntry;
    if (parsed && typeof parsed.url === 'string' && parsed.url.startsWith('data:image/')) {
      resolvedMemoryCache.set(`gem:${geminiKey}`, parsed);
      return parsed;
    }
  } catch {
    // ignore
  }
  return null;
}

function writeGeminiToLocalStorage(geminiKey: string, entry: ResolvedCarPhotoEntry): void {
  resolvedMemoryCache.set(`gem:${geminiKey}`, entry);
  const ls = getSafeStorage();
  if (!ls) return;
  try {
    let lru: string[] = [];
    try {
      const rawLru = ls.getItem(GEMINI_LRU_KEY);
      if (rawLru) lru = JSON.parse(rawLru) as string[];
    } catch {
      lru = [];
    }
    lru = lru.filter((k) => k !== geminiKey);
    while (lru.length >= MAX_GEMINI_LOCALSTORAGE_ENTRIES) {
      const oldest = lru.shift();
      if (oldest) ls.removeItem(`${GEMINI_LS_KEY}:${oldest}`);
    }
    const serialized = JSON.stringify(entry);
    try {
      ls.setItem(`${GEMINI_LS_KEY}:${geminiKey}`, serialized);
    } catch {
      // Evict older base64 renders on QuotaExceededError so Wikimedia URLs stay untouched
      while (lru.length > 0) {
        const evicted = lru.shift();
        if (evicted) ls.removeItem(`${GEMINI_LS_KEY}:${evicted}`);
        try {
          ls.setItem(`${GEMINI_LS_KEY}:${geminiKey}`, serialized);
          break;
        } catch {
          // continue evicting
        }
      }
    }
    lru.push(geminiKey);
    try {
      ls.setItem(GEMINI_LRU_KEY, JSON.stringify(lru));
    } catch {
      // ignore
    }
  } catch {
    // ignore
  }
}

export function normalizeModelCacheKey(config: Pick<CarConfiguration, 'modelId' | 'brand' | 'modelName'>): string {
  const base = config.modelId?.trim() || `${config.brand}_${config.modelName}`;
  return base.toLowerCase().replace(/[^a-z0-9_-]+/g, '_');
}

export function getWikimediaCacheKey(
  config: Pick<CarConfiguration, 'modelId' | 'brand' | 'modelName'>,
  view: CarViewAngle
): string {
  return `${normalizeModelCacheKey(config)}__${view}`;
}

/**
 * Translates Polish/catalog vehicle names (e.g. "Klasa C (W206)", "Seria 3 (G20)", "911 Carrera / S")
 * into international Wikimedia Commons search terms so real automotive photos are found reliably.
 */
function buildSearchNameCandidates(brand: string, modelName: string): string[] {
  const cleanBrand = (brand || '').trim();
  let primary = (modelName || '').trim();

  // Take first variant when model name has slash options e.g. "A3 Sportback / Sedan" -> "A3 Sportback"
  if (primary.includes(' / ')) {
    primary = primary.split(' / ')[0].trim();
  }
  // Remove bracketed Polish hints / long parentheticals while keeping useful chassis codes if needed
  primary = primary
    .replace(/\bKlasa\s+([A-Z]+)\b/gi, '$1-Class')
    .replace(/\bSeria\s+([0-9]+)\b/gi, '$1 Series')
    .replace(/\([^)]*\)/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  const fullPrimary = `${cleanBrand} ${primary}`.replace(/\s+/g, ' ').trim();
  const candidates: string[] = [fullPrimary];

  // Fallback shorter core model name (e.g. "Porsche 911 Carrera" -> "Porsche 911", "Audi A3 Sportback" -> "Audi A3")
  const tokens = primary.split(' ').filter(Boolean);
  if (tokens.length >= 2) {
    const shortName =
      tokens[1].toLowerCase() === 'series'
        ? `${tokens[0]} ${tokens[1]}`
        : tokens[0];
    const broader = `${cleanBrand} ${shortName}`.trim();
    if (broader && !candidates.includes(broader)) {
      candidates.push(broader);
    }
  }

  return candidates;
}

const VIEW_SEARCH_DESCRIPTORS: Record<CarViewAngle, string[]> = {
  front_34: ['front', ''],
  front: ['front', 'front view', ''],
  side: ['side', 'profile', ''],
  rear_34: ['rear', 'three quarter rear', ''],
  rear: ['rear', 'back', ''],
  interior: ['interior', 'cockpit', 'dashboard'],
};

interface WikimediaPage {
  pageid?: number;
  title?: string;
  imageinfo?: Array<{
    url?: string;
    thumburl?: string;
    mime?: string;
    width?: number;
    height?: number;
  }>;
}

const REJECT_TITLE_REGEX =
  /\b(logo|emblem|wordmark|badge|icon|flag|map|diagram|schematic|blueprint|patent|drawing|wireframe|sketch|key|fob|wheel_only|hubcap|engine_bay|wreck|crash|accident|police|polizei|policja|taxi|ambulance|svg)\b/i;

function scoreCandidateForView(
  title: string,
  view: CarViewAngle,
  width: number,
  height: number
): number {
  const lower = title.toLowerCase();
  if (REJECT_TITLE_REGEX.test(lower)) return -999;

  const ratio = width / Math.max(1, height);
  if (ratio < 0.95 || ratio > 2.7) return -999;

  let score = 0;

  if (view === 'interior') {
    const hasInterior =
      /(interior|cockpit|dashboard|cabin|innenraum|wnętrze|wnetrze|salon|steering|seats|console)/i.test(
        lower
      );
    const hasExteriorOnly =
      /(front|rear|heck|side|profile|exterior|img_|street|parked)/i.test(lower) && !hasInterior;
    if (hasInterior) score += 45;
    if (hasExteriorOnly) score -= 50;
  } else if (view === 'side') {
    if (/(side|profile|seitlich|lateral)/i.test(lower)) score += 35;
    if (/(interior|cockpit|dashboard|innenraum)/i.test(lower)) score -= 80;
  } else if (view === 'rear' || view === 'rear_34') {
    if (/(rear|back|heck|tył|tyl|taillight)/i.test(lower)) score += 35;
    if (/(interior|cockpit|dashboard|innenraum)/i.test(lower)) score -= 80;
    if (view === 'rear' && /(straight|direct|rear_view)/i.test(lower)) score += 10;
  } else {
    // front_34 or front
    if (/(front|vorne|przód|przod)/i.test(lower)) score += 25;
    if (/(interior|cockpit|dashboard|innenraum)/i.test(lower)) score -= 80;
    if (view === 'front_34' && /(3\/4|three.?quarter|quarter|1x7a)/i.test(lower)) score += 12;
  }

  // Prefer higher-resolution landscape photos
  if (width >= 900) score += 8;
  if (ratio >= 1.25 && ratio <= 1.95) score += 6;

  return score;
}

async function queryWikimediaCommonsOnce(
  searchQuery: string,
  view: CarViewAngle,
  avoidUrls: Set<string>
): Promise<{ url: string; title: string } | null> {
  const params = new URLSearchParams({
    action: 'query',
    generator: 'search',
    gsrnamespace: '6',
    gsrlimit: '15',
    prop: 'imageinfo',
    iiprop: 'url|mime|size',
    iiurlwidth: '1200',
    format: 'json',
    origin: '*',
    gsrsearch: searchQuery,
  });

  const apiUrl = `https://commons.wikimedia.org/w/api.php?${params.toString()}`;
  const res = await fetch(apiUrl, { signal: AbortSignal.timeout(9000) });
  if (!res.ok) return null;

  const json = (await res.json()) as {
    query?: { pages?: Record<string, WikimediaPage> };
  };
  const pages = Object.values(json?.query?.pages || {});
  if (pages.length === 0) return null;

  const scored: Array<{ url: string; title: string; score: number }> = [];

  for (const page of pages) {
    const info = page.imageinfo?.[0];
    if (!info) continue;
    const mime = (info.mime || '').toLowerCase();
    if (mime !== 'image/jpeg' && mime !== 'image/png' && mime !== 'image/webp') continue;
    const w = info.width ?? 0;
    const h = info.height ?? 0;
    if (w < 500 || h < 300) continue;

    const imageUrl = info.thumburl || info.url;
    if (!imageUrl) continue;

    const title = page.title || '';
    const score = scoreCandidateForView(title, view, w, h);
    if (score < (view === 'interior' ? 10 : -10)) continue;

    // Slight penalty if another view of the same car already claimed this exact URL
    const dedupePenalty = avoidUrls.has(imageUrl) ? -35 : 0;
    scored.push({ url: imageUrl, title, score: score + dedupePenalty });
  }

  if (scored.length === 0) return null;
  scored.sort((a, b) => b.score - a.score);
  return { url: scored[0].url, title: scored[0].title };
}

/**
 * Checks localStorage + memory synchronously for an already-cached Wikimedia URL or Gemini studio render.
 */
export function getCachedPhotoForViewSync(
  config: CarConfiguration,
  view: CarViewAngle,
  scenery: CarScenery = 'showroom'
): { entry: ResolvedCarPhotoEntry | null; knownWikimediaMiss: boolean } {
  const wmKey = getWikimediaCacheKey(config, view);
  const memWm = resolvedMemoryCache.get(`wm:${wmKey}`);
  if (memWm) {
    return { entry: memWm, knownWikimediaMiss: false };
  }

  const wmMap = readWikimediaStorageMap();
  const storedWm = wmMap[wmKey];
  if (storedWm) {
    if (storedWm.url) {
      const entry: ResolvedCarPhotoEntry = {
        url: storedWm.url,
        source: 'wikimedia',
        title: storedWm.title,
        cachedAt: storedWm.cachedAt,
      };
      resolvedMemoryCache.set(`wm:${wmKey}`, entry);
      return { entry, knownWikimediaMiss: false };
    }
    // Stored negative miss (still fresh) -> check cached Gemini render directly
    if (Date.now() - storedWm.cachedAt < WIKIMEDIA_MISS_TTL_MS) {
      const gemKey = getGeminiCacheKey(config, view, scenery);
      const cachedGem = readGeminiFromLocalStorage(gemKey);
      return { entry: cachedGem, knownWikimediaMiss: true };
    }
  }

  const gemKey = getGeminiCacheKey(config, view, scenery);
  const cachedGem = readGeminiFromLocalStorage(gemKey);
  if (cachedGem) {
    return { entry: cachedGem, knownWikimediaMiss: false };
  }

  return { entry: null, knownWikimediaMiss: false };
}

/**
 * Searches Wikimedia Commons for `[Marka] [Model] [widok]` and caches found URL in localStorage.
 */
export async function fetchWikimediaPhotoForView(
  config: CarConfiguration,
  view: CarViewAngle
): Promise<ResolvedCarPhotoEntry | null> {
  const wmKey = getWikimediaCacheKey(config, view);
  const mem = resolvedMemoryCache.get(`wm:${wmKey}`);
  if (mem) return mem;

  const wmMap = readWikimediaStorageMap();
  const stored = wmMap[wmKey];
  if (stored) {
    if (stored.url) {
      const entry: ResolvedCarPhotoEntry = {
        url: stored.url,
        source: 'wikimedia',
        title: stored.title,
        cachedAt: stored.cachedAt,
      };
      resolvedMemoryCache.set(`wm:${wmKey}`, entry);
      return entry;
    }
    if (Date.now() - stored.cachedAt < WIKIMEDIA_MISS_TTL_MS) {
      return null;
    }
  }

  const existingReq = inFlightWikimedia.get(wmKey);
  if (existingReq) return existingReq;

  const task = (async (): Promise<ResolvedCarPhotoEntry | null> => {
    try {
      // Collect URLs already used by sibling views of this same model so Przód/3/4 and Tył/Tył 3/4 get distinct angles
      const avoidUrls = new Set<string>();
      const latestMap = readWikimediaStorageMap();
      const siblingViews: CarViewAngle[] = ['front_34', 'front', 'side', 'rear_34', 'rear', 'interior'];
      for (const sv of siblingViews) {
        if (sv === view) continue;
        const sib = latestMap[getWikimediaCacheKey(config, sv)];
        if (sib?.url) avoidUrls.add(sib.url);
      }

      const nameCandidates = buildSearchNameCandidates(config.brand, config.modelName);
      const viewTerms = VIEW_SEARCH_DESCRIPTORS[view] || ['front'];

      for (const baseModel of nameCandidates) {
        for (const vTerm of viewTerms) {
          const query = vTerm ? `${baseModel} ${vTerm}` : baseModel;
          const hit = await queryWikimediaCommonsOnce(query, view, avoidUrls);
          if (hit) {
            const entry: ResolvedCarPhotoEntry = {
              url: hit.url,
              source: 'wikimedia',
              title: hit.title,
              cachedAt: Date.now(),
            };
            resolvedMemoryCache.set(`wm:${wmKey}`, entry);
            writeWikimediaStorageEntry(wmKey, {
              url: hit.url,
              title: hit.title,
              cachedAt: entry.cachedAt,
            });
            return entry;
          }
        }
      }

      // Cache miss briefly so we don't spam Wikimedia repeatedly when opening again
      writeWikimediaStorageEntry(wmKey, {
        url: null,
        cachedAt: Date.now(),
      });
      return null;
    } catch {
      return null;
    } finally {
      inFlightWikimedia.delete(wmKey);
    }
  })();

  inFlightWikimedia.set(wmKey, task);
  return task;
}

export function resetGeminiQuotaCooldown(): void {
  geminiCooldownUntil = 0;
  lastGeminiBlockMessage = undefined;
}

/**
 * Generates a cohesive studio render via Gemini API (`/api/car-image`) as fallback
 * when a specific angle is unavailable on Wikimedia Commons.
 */
export async function generateGeminiStudioFallback(
  config: CarConfiguration,
  view: CarViewAngle,
  scenery: CarScenery = 'showroom',
  year = 2026,
  plateNumber = 'SALON PL',
  bypassCooldown = false
): Promise<GeminiFallbackResult> {
  const gemKey = getGeminiCacheKey(config, view, scenery);
  const existing = readGeminiFromLocalStorage(gemKey);
  if (existing) return { entry: existing };

  if (!bypassCooldown && Date.now() < geminiCooldownUntil) {
    return {
      entry: null,
      error: lastGeminiBlockMessage,
      quotaOrAuthBlocked: true,
    };
  }

  const pending = inFlightGemini.get(gemKey);
  if (pending) return pending;

  const task = (async (): Promise<GeminiFallbackResult> => {
    try {
      const names = resolveCarDescriptiveNames(config);
      const res = await fetch('/api/car-image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          brand: config.brand,
          modelName: config.modelName,
          year,
          trimName: config.trimName || 'Standard',
          trimLevel: config.trimLevel ?? 0,
          bodyType: config.bodyType,
          engineLabel: config.engineLabel,
          drive: config.drive,
          hp: config.hp,
          paintName: names.paintName,
          paintHex: config.paintHex || '#f4f5f7',
          paintRoughness: config.isMattePaint ? 0.55 : 0.2,
          paintMetalness: config.isMattePaint ? 0.3 : 0.72,
          wheelName: names.wheelName,
          wheelHex: config.wheelHex || '#cbd5e1',
          wheelStyle: config.wheelStyle || 'sport',
          wheelSizeInch: config.wheelSizeInch ?? 19,
          blackPack: Boolean(config.blackPack),
          caliperName: names.caliperName,
          caliperHex: config.caliperHex || '#94a3b8',
          interiorName: names.interiorName,
          interiorHex: config.interiorHex || '#1e293b',
          interiorAccentHex: config.interiorAccentHex || '#64748b',
          plateNumber,
          scenery,
          angle: view,
        }),
      });

      if (!res.ok) {
        let serverError = `Błąd generatora obrazów (${res.status}).`;
        try {
          const errJson = (await res.json()) as { error?: string };
          if (errJson?.error) serverError = errJson.error;
        } catch {
          // ignore parse failure
        }
        const isQuotaOrAuth = res.status === 429 || res.status === 403 || res.status === 503;
        if (isQuotaOrAuth) {
          geminiCooldownUntil = Date.now() + 1000 * 60 * 5;
          lastGeminiBlockMessage = serverError;
        }
        return {
          entry: null,
          error: serverError,
          quotaOrAuthBlocked: isQuotaOrAuth,
        };
      }

      const json = (await res.json()) as { imageDataUrl?: string };
      if (!json.imageDataUrl || !json.imageDataUrl.startsWith('data:image/')) {
        return { entry: null, error: 'Brak obrazu z serwera.' };
      }

      const entry: ResolvedCarPhotoEntry = {
        url: json.imageDataUrl,
        source: 'gemini',
        title: `${config.brand} ${config.modelName} (${view})`,
        cachedAt: Date.now(),
      };
      writeGeminiToLocalStorage(gemKey, entry);
      return { entry };
    } catch {
      return { entry: null, error: 'Błąd połączenia z serwerem generowania obrazów.' };
    } finally {
      inFlightGemini.delete(gemKey);
    }
  })();

  inFlightGemini.set(gemKey, task);
  return task;
}

export function invalidateBrokenWikimediaPhoto(config: CarConfiguration, view: CarViewAngle): void {
  const wmKey = getWikimediaCacheKey(config, view);
  resolvedMemoryCache.delete(`wm:${wmKey}`);
  removeWikimediaStorageEntry(wmKey);
  writeWikimediaStorageEntry(wmKey, { url: null, cachedAt: Date.now() });
}

/**
 * Light background prefetch of Wikimedia Commons photos across the remaining 5 angles
 * of the selected model (free public read-only API; never fires Gemini speculatively).
 */
export async function prefetchAllWikimediaViewsForModel(
  config: CarConfiguration,
  activeView: CarViewAngle
): Promise<void> {
  const views: CarViewAngle[] = ['front_34', 'front', 'side', 'rear_34', 'rear', 'interior'];
  for (const v of views) {
    if (v === activeView) continue;
    const { entry, knownWikimediaMiss } = getCachedPhotoForViewSync(config, v);
    if (entry || knownWikimediaMiss) continue;
    await fetchWikimediaPhotoForView(config, v);
  }
}
