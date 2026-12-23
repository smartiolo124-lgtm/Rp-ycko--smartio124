export type SceneryQualityId = 'low' | 'medium' | 'high' | 'ultra';
export type TargetFpsOption = 30 | 60 | 90 | 120 | 0; // 0 = bez limitu

export interface GameGeneralSettings {
  sceneryQuality: SceneryQualityId;
  targetFps: TargetFpsOption;
  buttonWidthScalePct: number;
  buttonHeightScalePct: number;
  toastWidthScalePct: number;
  toastHeightScalePct: number;
}

export const GENERAL_SETTINGS_STORAGE_KEY = 'my_life_lab_general_settings_v1';

export const DEFAULT_GENERAL_SETTINGS: GameGeneralSettings = {
  sceneryQuality: 'high',
  targetFps: 60,
  buttonWidthScalePct: 100,
  buttonHeightScalePct: 100,
  toastWidthScalePct: 100,
  toastHeightScalePct: 100,
};

export interface SceneryQualityMeta {
  id: SceneryQualityId;
  label: string;
  shortDesc: string;
  dprMultiplier: number;
  maxDpr: number;
  enableHeavyEffects: boolean;
}

export const SCENERY_QUALITY_OPTIONS: SceneryQualityMeta[] = [
  {
    id: 'low',
    label: 'Niska',
    shortDesc: 'Maksymalna płynność na słabszych urządzeniach (DPR 0.75×)',
    dprMultiplier: 0.75,
    maxDpr: 0.9,
    enableHeavyEffects: false,
  },
  {
    id: 'medium',
    label: 'Średnia',
    shortDesc: 'Zbalansowana ostrość i wydajność (DPR 1.0×)',
    dprMultiplier: 1.0,
    maxDpr: 1.15,
    enableHeavyEffects: false,
  },
  {
    id: 'high',
    label: 'Wysoka',
    shortDesc: 'Wyraźna sceneria i płynna animacja (DPR 1.35×)',
    dprMultiplier: 1.35,
    maxDpr: 1.65,
    enableHeavyEffects: true,
  },
  {
    id: 'ultra',
    label: 'Ultra',
    shortDesc: 'Maksymalna ostrość ekranu Retina i pełne efekty (DPR 2.0×)',
    dprMultiplier: 2.0,
    maxDpr: 2.0,
    enableHeavyEffects: true,
  },
];

export const TARGET_FPS_OPTIONS: Array<{ value: TargetFpsOption; label: string; hint: string }> = [
  { value: 30, label: '30 FPS', hint: 'Oszczędność baterii' },
  { value: 60, label: '60 FPS', hint: 'Zalecane' },
  { value: 90, label: '90 FPS', hint: 'Bardzo płynnie' },
  { value: 120, label: '120 FPS', hint: 'Ekrany wysokiej częstotliwości' },
  { value: 0, label: 'Bez limitu', hint: 'Maksimum urządzenia' },
];

function clampScale(val: unknown, min: number, max: number, fallback: number): number {
  const n = typeof val === 'number' ? val : Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, Math.round(n)));
}

function normalizeSettings(raw: Partial<GameGeneralSettings> | null | undefined): GameGeneralSettings {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_GENERAL_SETTINGS };
  const validQuality: SceneryQualityId[] = ['low', 'medium', 'high', 'ultra'];
  const validFps: TargetFpsOption[] = [30, 60, 90, 120, 0];
  return {
    sceneryQuality: validQuality.includes(raw.sceneryQuality as SceneryQualityId)
      ? (raw.sceneryQuality as SceneryQualityId)
      : DEFAULT_GENERAL_SETTINGS.sceneryQuality,
    targetFps: validFps.includes(raw.targetFps as TargetFpsOption)
      ? (raw.targetFps as TargetFpsOption)
      : DEFAULT_GENERAL_SETTINGS.targetFps,
    buttonWidthScalePct: clampScale(raw.buttonWidthScalePct, 75, 135, 100),
    buttonHeightScalePct: clampScale(raw.buttonHeightScalePct, 75, 135, 100),
    toastWidthScalePct: clampScale(raw.toastWidthScalePct, 75, 145, 100),
    toastHeightScalePct: clampScale(raw.toastHeightScalePct, 75, 145, 100),
  };
}

function loadInitialGeneralSettings(): GameGeneralSettings {
  if (typeof window === 'undefined') return { ...DEFAULT_GENERAL_SETTINGS };
  try {
    const raw = window.localStorage.getItem(GENERAL_SETTINGS_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_GENERAL_SETTINGS };
    return normalizeSettings(JSON.parse(raw) as Partial<GameGeneralSettings>);
  } catch {
    return { ...DEFAULT_GENERAL_SETTINGS };
  }
}

let currentSettings: GameGeneralSettings = loadInitialGeneralSettings();
const listeners = new Set<(s: GameGeneralSettings) => void>();

export function getSceneryQualityMeta(id: SceneryQualityId): SceneryQualityMeta {
  return SCENERY_QUALITY_OPTIONS.find((o) => o.id === id) ?? SCENERY_QUALITY_OPTIONS[2];
}

export function applyGeneralSettingsToDocument(settings: GameGeneralSettings): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  const btnX = settings.buttonWidthScalePct / 100;
  const btnY = settings.buttonHeightScalePct / 100;
  const toastX = settings.toastWidthScalePct / 100;
  const toastY = settings.toastHeightScalePct / 100;
  root.style.setProperty('--ui-btn-scale-x', btnX.toFixed(3));
  root.style.setProperty('--ui-btn-scale-y', btnY.toFixed(3));
  root.style.setProperty('--ui-toast-scale-x', toastX.toFixed(3));
  root.style.setProperty('--ui-toast-scale-y', toastY.toFixed(3));
  root.dataset.sceneryQuality = settings.sceneryQuality;
  root.dataset.uiCustomButtons =
    settings.buttonWidthScalePct !== 100 || settings.buttonHeightScalePct !== 100 ? '1' : '0';
  root.dataset.uiCustomToasts =
    settings.toastWidthScalePct !== 100 || settings.toastHeightScalePct !== 100 ? '1' : '0';
}

function persistAndNotify(): void {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(GENERAL_SETTINGS_STORAGE_KEY, JSON.stringify(currentSettings));
    } catch {
      // ignore storage quota errors
    }
  }
  applyGeneralSettingsToDocument(currentSettings);
  const snapshot = { ...currentSettings };
  listeners.forEach((cb) => {
    try {
      cb(snapshot);
    } catch {
      // ignore listener errors
    }
  });
}

export function getGeneralSettings(): GameGeneralSettings {
  return { ...currentSettings };
}

export function updateGeneralSettings(
  patch: Partial<GameGeneralSettings>
): GameGeneralSettings {
  currentSettings = normalizeSettings({ ...currentSettings, ...patch });
  persistAndNotify();
  return { ...currentSettings };
}

export function resetGeneralSettings(): GameGeneralSettings {
  currentSettings = { ...DEFAULT_GENERAL_SETTINGS };
  persistAndNotify();
  return { ...currentSettings };
}

export function subscribeGeneralSettings(
  listener: (settings: GameGeneralSettings) => void
): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
