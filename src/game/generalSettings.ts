export type SceneryQualityId = 'low' | 'medium' | 'high' | 'ultra';
export type TargetFpsOption = 30 | 60 | 90 | 120 | 0; // 0 = bez limitu
export type CockpitMirrorsMode = 'full' | 'eco' | 'off';

export interface GameGeneralSettings {
  sceneryQuality: SceneryQualityId;
  targetFps: TargetFpsOption;
  /** Show compact FPS counter in top-left corner of the viewport. */
  showFpsCounter: boolean;
  /** Internal canvas resolution scale (50% - 100%) for faster rendering on weaker GPUs. */
  resolutionScalePct: number;
  /** Disable expensive canvas shadowBlur glow/shadow passes. */
  disableShadowsGlow: boolean;
  /** Disable visual rain, snow, drifting leaves/petals, and fog mist layers. */
  disableWeatherEffects: boolean;
  /** Limit world particles (smoke/sparks) and disable tire skid marks. */
  reduceParticlesAndSkids: boolean;
  /** Disable full-screen post-processing overlays (visual filters & vignette passes). */
  disablePostProcessing: boolean;
  /** Cockpit 3D live mirrors update mode: full (every frame), eco (every 3rd), off. */
  cockpitMirrorsMode: CockpitMirrorsMode;
  /** Disable bilinear image smoothing on the main canvas for faster pixel blits. */
  disableImageSmoothing: boolean;
  buttonWidthScalePct: number;
  buttonHeightScalePct: number;
  toastWidthScalePct: number;
  toastHeightScalePct: number;
  /** Multiplier (%) for proximity interaction prompt distances (e.g. Wejdź do sklepu / samochodu). */
  promptDistancePct: number;
}

export const GENERAL_SETTINGS_STORAGE_KEY = 'my_life_lab_general_settings_v1';

export const DEFAULT_GENERAL_SETTINGS: GameGeneralSettings = {
  sceneryQuality: 'high',
  targetFps: 60,
  showFpsCounter: false,
  resolutionScalePct: 100,
  disableShadowsGlow: false,
  disableWeatherEffects: false,
  reduceParticlesAndSkids: false,
  disablePostProcessing: false,
  cockpitMirrorsMode: 'full',
  disableImageSmoothing: false,
  buttonWidthScalePct: 100,
  buttonHeightScalePct: 100,
  toastWidthScalePct: 100,
  toastHeightScalePct: 100,
  promptDistancePct: 100,
};

export const GRAPHICS_PRESETS: Array<{
  id: 'turbo' | 'balanced' | 'full';
  label: string;
  hint: string;
  patch: Partial<GameGeneralSettings>;
}> = [
  {
    id: 'turbo',
    label: 'Turbo FPS',
    hint: 'Maks. płynność na słabszych urządzeniach',
    patch: {
      sceneryQuality: 'low',
      resolutionScalePct: 70,
      targetFps: 60,
      disableShadowsGlow: true,
      disableWeatherEffects: true,
      reduceParticlesAndSkids: true,
      disablePostProcessing: true,
      cockpitMirrorsMode: 'off',
      disableImageSmoothing: true,
    },
  },
  {
    id: 'balanced',
    label: 'Zbalansowane',
    hint: 'Więcej FPS przy dobrej ostrości',
    patch: {
      sceneryQuality: 'medium',
      resolutionScalePct: 85,
      targetFps: 60,
      disableShadowsGlow: true,
      disableWeatherEffects: false,
      reduceParticlesAndSkids: true,
      disablePostProcessing: false,
      cockpitMirrorsMode: 'eco',
      disableImageSmoothing: false,
    },
  },
  {
    id: 'full',
    label: 'Pełna jakość',
    hint: 'Wszystkie efekty i pełna rozdzielczość',
    patch: {
      sceneryQuality: 'high',
      resolutionScalePct: 100,
      targetFps: 60,
      disableShadowsGlow: false,
      disableWeatherEffects: false,
      reduceParticlesAndSkids: false,
      disablePostProcessing: false,
      cockpitMirrorsMode: 'full',
      disableImageSmoothing: false,
    },
  },
];

export const COCKPIT_MIRRORS_MODE_OPTIONS: Array<{
  value: CockpitMirrorsMode;
  label: string;
  hint: string;
}> = [
  { value: 'full', label: 'Pełne', hint: 'Każda klatka' },
  { value: 'eco', label: 'Oszczędne', hint: 'Co 3 klatki' },
  { value: 'off', label: 'Wyłączone', hint: 'Maks. FPS' },
];

export const PROMPT_DISTANCE_PRESETS: Array<{ value: number; label: string; hint: string }> = [
  { value: 70, label: 'Blisko', hint: '70%' },
  { value: 100, label: 'Standard', hint: '100%' },
  { value: 140, label: 'Daleko', hint: '140%' },
  { value: 180, label: 'B. daleko', hint: '180%' },
];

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
  const validMirrors: CockpitMirrorsMode[] = ['full', 'eco', 'off'];
  return {
    sceneryQuality: validQuality.includes(raw.sceneryQuality as SceneryQualityId)
      ? (raw.sceneryQuality as SceneryQualityId)
      : DEFAULT_GENERAL_SETTINGS.sceneryQuality,
    targetFps: validFps.includes(raw.targetFps as TargetFpsOption)
      ? (raw.targetFps as TargetFpsOption)
      : DEFAULT_GENERAL_SETTINGS.targetFps,
    showFpsCounter: Boolean(raw.showFpsCounter),
    resolutionScalePct: clampScale(raw.resolutionScalePct, 50, 100, 100),
    disableShadowsGlow: Boolean(raw.disableShadowsGlow),
    disableWeatherEffects: Boolean(raw.disableWeatherEffects),
    reduceParticlesAndSkids: Boolean(raw.reduceParticlesAndSkids),
    disablePostProcessing: Boolean(raw.disablePostProcessing),
    cockpitMirrorsMode: validMirrors.includes(raw.cockpitMirrorsMode as CockpitMirrorsMode)
      ? (raw.cockpitMirrorsMode as CockpitMirrorsMode)
      : DEFAULT_GENERAL_SETTINGS.cockpitMirrorsMode,
    disableImageSmoothing: Boolean(raw.disableImageSmoothing),
    buttonWidthScalePct: clampScale(raw.buttonWidthScalePct, 75, 135, 100),
    buttonHeightScalePct: clampScale(raw.buttonHeightScalePct, 75, 135, 100),
    toastWidthScalePct: clampScale(raw.toastWidthScalePct, 75, 145, 100),
    toastHeightScalePct: clampScale(raw.toastHeightScalePct, 75, 145, 100),
    promptDistancePct: clampScale(raw.promptDistancePct, 50, 200, 100),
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
