import {
  DE_DX,
  MAIN_REGION_X_MIN,
  MAIN_REGION_X_MAX,
  MC_DX,
  MC_DY,
  SK_DX,
  SK_DY,
  WORLD_SETTLEMENTS,
  getResolvedLiveLocations,
  type LiveLocationSpec,
} from './liveWorld';
import type { SaveGame } from './types';

export type MinimapAnchor = 'top-right' | 'top-left' | 'bottom-right' | 'bottom-left' | 'custom';
export type MinimapBgTheme = 'dark' | 'gray' | 'light' | 'transparent';
export type MapCategoryFilterId =
  | 'small_cities'
  | 'big_cities'
  | 'countries'
  | 'fuel'
  | 'zabka'
  | 'offices';

export interface SavedMapPin {
  id: string;
  label: string;
  x: number;
  y: number;
  createdAt: string;
}

export interface MapPreferencesState {
  widthPx: number;
  heightPx: number;
  anchor: MinimapAnchor;
  customXPct: number;
  customYPct: number;
  bgTheme: MinimapBgTheme;
  bgOpacityPct: number;
  showStreetNamesOnMinimap: boolean;
  showStreetNamesInScene: boolean;
  selectedCategories: MapCategoryFilterId[];
  savedPins: SavedMapPin[];
}

export const MAP_PREFERENCES_STORAGE_KEY = 'my_life_lab_map_preferences_v1';

export const DEFAULT_MAP_PREFERENCES: MapPreferencesState = {
  widthPx: 96,
  heightPx: 96,
  anchor: 'top-right',
  customXPct: 76,
  customYPct: 14,
  bgTheme: 'dark',
  bgOpacityPct: 92,
  showStreetNamesOnMinimap: false,
  showStreetNamesInScene: false,
  selectedCategories: [],
  savedPins: [],
};

export interface MapCategoryMeta {
  id: MapCategoryFilterId;
  label: string;
  shortLabel: string;
  icon: string;
  colorHex: string;
}

export const MAP_CATEGORY_OPTIONS: MapCategoryMeta[] = [
  { id: 'small_cities', label: 'Małe miasta', shortLabel: 'Małe miasta', icon: '🏘️', colorHex: '#4ade80' },
  { id: 'big_cities', label: 'Duże miasta', shortLabel: 'Duże miasta', icon: '🏙️', colorHex: '#38bdf8' },
  { id: 'countries', label: 'Kraje', shortLabel: 'Kraje', icon: '🌍', colorHex: '#facc15' },
  { id: 'fuel', label: 'Stacje paliw', shortLabel: 'Stacje', icon: '⛽', colorHex: '#f97316' },
  { id: 'zabka', label: 'Żabka', shortLabel: 'Żabka', icon: '🐸', colorHex: '#22c55e' },
  { id: 'offices', label: 'Urzędy', shortLabel: 'Urzędy', icon: '🏛️', colorHex: '#a78bfa' },
];

export interface MapCategoryMarker {
  id: string;
  category: MapCategoryFilterId;
  label: string;
  subtitle?: string;
  icon: string;
  colorHex: string;
  x: number;
  y: number;
  locationId?: LiveLocationSpec['id'];
}

export const COUNTRY_MAP_MARKERS: MapCategoryMarker[] = [
  {
    id: 'country_pl',
    category: 'countries',
    label: 'Polska',
    subtitle: 'PL · PLN · 0,2‰',
    icon: '🇵🇱',
    colorHex: '#facc15',
    x: (MAIN_REGION_X_MIN + MAIN_REGION_X_MAX) / 2,
    y: MC_DY + 2000,
  },
  {
    id: 'country_de',
    category: 'countries',
    label: 'Niemcy',
    subtitle: 'DE · Berlin · StVO · €',
    icon: '🇩🇪',
    colorHex: '#facc15',
    x: -3800 + DE_DX,
    y: 22000,
  },
  {
    id: 'country_sk',
    category: 'countries',
    label: 'Słowacja',
    subtitle: 'SK · Bratysława · ZDP · €',
    icon: '🇸🇰',
    colorHex: '#facc15',
    x: 79900 + SK_DX,
    y: 22100 + SK_DY,
  },
];

function clampNum(v: unknown, min: number, max: number, fallback: number): number {
  const n = typeof v === 'number' ? v : Number(v);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

function normalizeState(raw: Partial<MapPreferencesState> | null | undefined): MapPreferencesState {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_MAP_PREFERENCES };
  const validAnchors: MinimapAnchor[] = ['top-right', 'top-left', 'bottom-right', 'bottom-left', 'custom'];
  const validThemes: MinimapBgTheme[] = ['dark', 'gray', 'light', 'transparent'];
  const validCategories = new Set<MapCategoryFilterId>(MAP_CATEGORY_OPTIONS.map((c) => c.id));
  const selectedCategories = Array.isArray(raw.selectedCategories)
    ? raw.selectedCategories.filter((c): c is MapCategoryFilterId => validCategories.has(c as MapCategoryFilterId))
    : [];
  const savedPins = Array.isArray(raw.savedPins)
    ? raw.savedPins
        .filter(
          (p): p is SavedMapPin =>
            Boolean(p) &&
            typeof p.id === 'string' &&
            typeof p.label === 'string' &&
            typeof p.x === 'number' &&
            typeof p.y === 'number'
        )
        .slice(0, 40)
    : [];

  return {
    widthPx: Math.round(clampNum(raw.widthPx, 72, 240, DEFAULT_MAP_PREFERENCES.widthPx)),
    heightPx: Math.round(clampNum(raw.heightPx, 72, 220, DEFAULT_MAP_PREFERENCES.heightPx)),
    anchor: validAnchors.includes(raw.anchor as MinimapAnchor)
      ? (raw.anchor as MinimapAnchor)
      : DEFAULT_MAP_PREFERENCES.anchor,
    customXPct: clampNum(raw.customXPct, 2, 92, DEFAULT_MAP_PREFERENCES.customXPct),
    customYPct: clampNum(raw.customYPct, 6, 86, DEFAULT_MAP_PREFERENCES.customYPct),
    bgTheme: validThemes.includes(raw.bgTheme as MinimapBgTheme)
      ? (raw.bgTheme as MinimapBgTheme)
      : DEFAULT_MAP_PREFERENCES.bgTheme,
    bgOpacityPct: Math.round(clampNum(raw.bgOpacityPct, 0, 100, DEFAULT_MAP_PREFERENCES.bgOpacityPct)),
    showStreetNamesOnMinimap: Boolean(raw.showStreetNamesOnMinimap),
    showStreetNamesInScene: Boolean(raw.showStreetNamesInScene),
    selectedCategories,
    savedPins,
  };
}

function loadInitial(): MapPreferencesState {
  if (typeof window === 'undefined') return { ...DEFAULT_MAP_PREFERENCES };
  try {
    const raw = window.localStorage.getItem(MAP_PREFERENCES_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_MAP_PREFERENCES };
    return normalizeState(JSON.parse(raw) as Partial<MapPreferencesState>);
  } catch {
    return { ...DEFAULT_MAP_PREFERENCES };
  }
}

let currentPrefs: MapPreferencesState = loadInitial();
const listeners = new Set<(state: MapPreferencesState) => void>();

function notify(): void {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(MAP_PREFERENCES_STORAGE_KEY, JSON.stringify(currentPrefs));
    } catch {
      // ignore quota errors
    }
  }
  const snap: MapPreferencesState = {
    ...currentPrefs,
    selectedCategories: [...currentPrefs.selectedCategories],
    savedPins: currentPrefs.savedPins.map((p) => ({ ...p })),
  };
  listeners.forEach((cb) => {
    try {
      cb(snap);
    } catch {
      // ignore listener errors
    }
  });
}

export function getMapPreferences(): MapPreferencesState {
  return {
    ...currentPrefs,
    selectedCategories: [...currentPrefs.selectedCategories],
    savedPins: currentPrefs.savedPins.map((p) => ({ ...p })),
  };
}

export function updateMapPreferences(patch: Partial<MapPreferencesState>): MapPreferencesState {
  currentPrefs = normalizeState({ ...currentPrefs, ...patch });
  notify();
  return getMapPreferences();
}

export function toggleMapCategory(catId: MapCategoryFilterId): MapPreferencesState {
  const exists = currentPrefs.selectedCategories.includes(catId);
  const next = exists
    ? currentPrefs.selectedCategories.filter((c) => c !== catId)
    : [...currentPrefs.selectedCategories, catId];
  return updateMapPreferences({ selectedCategories: next });
}

export function clearMapCategories(): MapPreferencesState {
  return updateMapPreferences({ selectedCategories: [] });
}

export function addSavedMapPin(label: string, x: number, y: number): SavedMapPin {
  const cleanLabel = label.trim() || 'Zapisana pinezka';
  const pin: SavedMapPin = {
    id: `pin_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    label: cleanLabel.slice(0, 64),
    x: Math.round(x),
    y: Math.round(y),
    createdAt: new Date().toISOString(),
  };
  currentPrefs = normalizeState({
    ...currentPrefs,
    savedPins: [pin, ...currentPrefs.savedPins].slice(0, 40),
  });
  notify();
  return pin;
}

export function removeSavedMapPin(pinId: string): void {
  currentPrefs = normalizeState({
    ...currentPrefs,
    savedPins: currentPrefs.savedPins.filter((p) => p.id !== pinId),
  });
  notify();
}

export function resetMinimapAppearance(): MapPreferencesState {
  return updateMapPreferences({
    widthPx: DEFAULT_MAP_PREFERENCES.widthPx,
    heightPx: DEFAULT_MAP_PREFERENCES.heightPx,
    anchor: DEFAULT_MAP_PREFERENCES.anchor,
    customXPct: DEFAULT_MAP_PREFERENCES.customXPct,
    customYPct: DEFAULT_MAP_PREFERENCES.customYPct,
    bgTheme: DEFAULT_MAP_PREFERENCES.bgTheme,
    bgOpacityPct: DEFAULT_MAP_PREFERENCES.bgOpacityPct,
    showStreetNamesOnMinimap: DEFAULT_MAP_PREFERENCES.showStreetNamesOnMinimap,
    showStreetNamesInScene: DEFAULT_MAP_PREFERENCES.showStreetNamesInScene,
  });
}

export function shortenStreetLabel(rawName: string): string {
  const cleaned = rawName
    .replace(/[\u{1F1E6}-\u{1F1FF}]/gu, '')
    .replace(/\([^)]*\)/g, '')
    .replace(/·/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!cleaned) return '';
  if (cleaned.length <= 22) return cleaned;
  return `${cleaned.slice(0, 21).trimEnd()}…`;
}

export function subscribeMapPreferences(
  listener: (state: MapPreferencesState) => void
): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function classifyLocationCategories(loc: LiveLocationSpec): MapCategoryFilterId[] {
  const hay = `${loc.id} ${loc.name} ${loc.shortName}`.toLowerCase();
  const out: MapCategoryFilterId[] = [];
  if (hay.includes('żabka') || hay.includes('zabka')) {
    out.push('zabka');
  }
  if (
    hay.includes('orlen') ||
    hay.includes('stacj') ||
    hay.includes('paliw') ||
    hay.includes('lotos') ||
    hay.includes('bp ') ||
    hay.includes('shell') ||
    hay.includes('ładowark') ||
    hay.includes('supercharger') ||
    hay.includes('fuel')
  ) {
    out.push('fuel');
  }
  if (
    hay.includes('urząd') ||
    hay.includes('urzad') ||
    hay.includes('sąd') ||
    hay.includes('sad') ||
    hay.includes('mord') ||
    hay.includes('komend') ||
    hay.includes('komisariat') ||
    hay.includes('policj') ||
    hay.includes('poczt') ||
    hay.includes('bank') ||
    hay.includes('szpital') ||
    hay.includes('ratusz') ||
    hay.includes('starostw') ||
    hay.includes('granic') ||
    hay.includes('szkoł')
  ) {
    out.push('offices');
  }
  return out;
}

export function getAllCategoryMarkers(save?: SaveGame): MapCategoryMarker[] {
  const markers: MapCategoryMarker[] = [...COUNTRY_MAP_MARKERS];

  for (const s of WORLD_SETTLEMENTS) {
    const kind = String(s.kind || '').toLowerCase();
    const isBig =
      kind === 'capital' ||
      kind === 'city' ||
      kind === 'metro' ||
      s.radiusPx >= 1900;
    markers.push({
      id: `settlement_${s.id}`,
      category: isBig ? 'big_cities' : 'small_cities',
      label: s.name,
      subtitle: isBig ? 'Duże miasto' : 'Małe miasto / wieś',
      icon: isBig ? '🏙️' : '🏘️',
      colorHex: isBig ? '#38bdf8' : '#4ade80',
      x: s.x,
      y: s.y,
    });
  }

  const locations = getResolvedLiveLocations(save);
  for (const loc of locations) {
    const cats = classifyLocationCategories(loc);
    for (const cat of cats) {
      const meta = MAP_CATEGORY_OPTIONS.find((c) => c.id === cat)!;
      markers.push({
        id: `poi_${loc.id}_${cat}`,
        category: cat,
        label: loc.name,
        subtitle: loc.shortName,
        icon: loc.icon || meta.icon,
        colorHex: meta.colorHex,
        x: loc.carParkSpot.x,
        y: loc.carParkSpot.y,
        locationId: loc.id,
      });
    }
  }

  return markers;
}

export function getMinimapCategoryDots(
  selectedCategories: MapCategoryFilterId[],
  save?: SaveGame
): MapCategoryMarker[] {
  if (selectedCategories.length === 0) return [];
  const allowed = new Set(selectedCategories);
  return getAllCategoryMarkers(save).filter((m) => allowed.has(m.category));
}
